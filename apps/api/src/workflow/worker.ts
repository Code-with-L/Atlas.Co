import type { TrustGateway } from '../authorization/gateway.js';
import type { Database } from '../db/database.js';
import type { DurableService } from '../d6/service.js';
import { serviceUnavailable } from '../http/errors.js';
import { WORKER_PRINCIPAL_ID } from '../identity/principal.js';
import type { Scope } from './repository.js';
import type { WorkflowService } from './service.js';

export const WORKFLOW_QUEUE = 'atlas.workflow.instance';
export const WORKFLOW_CONSUMER = 'workflow.engine';

/** The narrow pg-boss surface ATLAS uses; transport state is never business truth. */
export interface WorkflowBoss {
  createQueue(name: string): Promise<void>;
  send(name: string, data: object, options?: { id?: string }): Promise<string | null>;
  work(
    name: string,
    handler: (jobs: Array<{ id: string; data: Record<string, unknown> }>) => Promise<void>,
  ): Promise<string>;
}

export interface WorkflowJobData {
  instanceId: string;
  organizationId: string;
  workspaceId: string;
}

export interface WorkflowWorkerDeps {
  database: Database;
  gateway: TrustGateway;
  durable: DurableService;
  workflows: WorkflowService;
  boss?: WorkflowBoss | undefined;
}

/**
 * Background execution role. pg-boss only delivers a request to run an
 * instance; the ATLAS instance state, step history and leases remain
 * authoritative. Jobs are deduplicated through the existing D.6 inbox.
 */
export class WorkflowWorker {
  constructor(private readonly deps: WorkflowWorkerDeps) {}

  private async authorize(scope: Scope, correlationId: string): Promise<void> {
    await this.deps.gateway.authorizeSystem(
      WORKER_PRINCIPAL_ID,
      'workflow.manage',
      scope,
      correlationId,
    );
  }

  /**
   * Publish due instances to pg-boss with deterministic job ids. The lease is
   * not taken here: the job handler claims it, so a failed publication merely
   * delays work until the next dispatch.
   */
  async enqueueDue(scope: Scope, correlationId: string): Promise<string[]> {
    await this.authorize(scope, correlationId);
    if (!this.deps.boss) throw serviceUnavailable('Workflow transport is not configured.');
    const due = await this.deps.database.withTenant(
      scope.organizationId,
      { actorId: WORKER_PRINCIPAL_ID, correlationId, ...scope },
      async (client) => {
        const result = await client.query<{ id: string; attempt: number }>(
          `SELECT id, attempt FROM workflow_instance
           WHERE organization_id = $1 AND workspace_id = $2
             AND status IN ('created','retrying')
             AND available_at <= now()
             AND (lease_expires_at IS NULL OR lease_expires_at <= now())
           ORDER BY available_at, created_at, id LIMIT 50`,
          [scope.organizationId, scope.workspaceId],
        );
        return result.rows;
      },
    );
    const published: string[] = [];
    for (const instance of due) {
      const jobId = `workflow:${instance.id}:${instance.attempt}`;
      await this.deps.boss.send(
        WORKFLOW_QUEUE,
        {
          instanceId: instance.id,
          organizationId: scope.organizationId,
          workspaceId: scope.workspaceId,
        },
        { id: jobId },
      );
      published.push(jobId);
    }
    return published;
  }

  /**
   * One delivery. Duplicate deliveries are harmless: the D.6 inbox unique key
   * makes the second delivery a no-op before any business effect.
   */
  async handleJob(
    scope: Scope,
    jobId: string,
    instanceId: string,
    correlationId: string,
  ): Promise<{ status: 'processed' | 'duplicate' | 'busy' }> {
    await this.authorize(scope, correlationId);
    const d6 = { scope, correlationId };
    const received = await this.deps.durable.receiveInbox(d6, {
      eventId: jobId,
      consumer: WORKFLOW_CONSUMER,
      payload: { instanceId },
    });
    if (!received) return { status: 'duplicate' };
    const claimed = await this.deps.durable.claimInbox(
      d6,
      WORKFLOW_CONSUMER,
      'workflow-worker',
      120,
    );
    if (!claimed?.lease_token) return { status: 'busy' };
    try {
      await this.deps.workflows.runInstance(scope, instanceId, correlationId);
      await this.deps.durable.completeInbox(d6, claimed.id, claimed.lease_token);
      return { status: 'processed' };
    } catch (error) {
      try {
        await this.deps.durable.failInbox(
          d6,
          claimed.id,
          claimed.lease_token,
          'workflow job failed',
        );
      } catch {
        // The original failure remains authoritative; the lease will expire.
      }
      throw error;
    }
  }

  /** Register the pg-boss consumer. The API/worker process calls this once. */
  async start(correlationId: string): Promise<void> {
    const boss = this.deps.boss;
    if (!boss) throw serviceUnavailable('Workflow transport is not configured.');
    await boss.createQueue(WORKFLOW_QUEUE);
    await boss.work(WORKFLOW_QUEUE, async (jobs) => {
      for (const job of jobs) {
        const data = job.data as unknown as WorkflowJobData;
        if (
          typeof data.organizationId !== 'string' ||
          typeof data.workspaceId !== 'string' ||
          typeof data.instanceId !== 'string'
        ) {
          continue;
        }
        await this.handleJob(
          { organizationId: data.organizationId, workspaceId: data.workspaceId },
          job.id,
          data.instanceId,
          `${correlationId}:${job.id}`,
        );
      }
    });
  }
}
