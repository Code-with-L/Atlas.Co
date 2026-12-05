import { appendAudit } from '../authorization/audit.js';
import type {
  Scope as GatewayScope,
  ScopedDecision,
  TrustGateway,
} from '../authorization/gateway.js';
import type { Action } from '../authorization/policy.js';
import type { Database, Queryable } from '../db/database.js';
import { conflict, forbidden, notFound } from '../http/errors.js';
import { SYSTEM_PRINCIPAL_ID, WORKER_PRINCIPAL_ID, type Principal } from '../identity/principal.js';
import { operationFingerprint, type OperationSpec } from './fingerprint.js';
import {
  claimExecution,
  claimInbox,
  claimOutbox,
  completeInbox,
  consumeApproval,
  decideApproval,
  enqueueOutbox,
  expireApprovals,
  failInbox,
  failOutbox,
  getApproval,
  getExecution,
  insertApproval,
  insertExecution,
  insertReconciliation,
  listApprovals,
  listExecutions,
  listTransitions,
  markOutboxPublished,
  receiveInbox,
  resolveReconciliation,
  TERMINAL_STATUSES,
  transitionExecution,
  type ApprovalRow,
  type ExecutionRow,
  type ExecutionStatus,
  type Scope,
} from './repository.js';

export interface D6Context {
  principal?: Principal | undefined;
  scope: GatewayScope;
  correlationId: string;
}

const TRANSITIONS: Record<ExecutionStatus, readonly ExecutionStatus[]> = {
  created: ['awaiting_approval', 'approved', 'queued', 'cancelled', 'unknown'],
  awaiting_approval: ['approved', 'cancelled', 'unknown'],
  approved: ['queued', 'running', 'cancelled', 'unknown'],
  queued: ['running', 'cancel_requested', 'cancelled', 'dead_letter'],
  running: ['completed', 'failed', 'cancel_requested', 'unknown', 'dead_letter'],
  cancel_requested: ['cancelled', 'completed', 'failed', 'unknown', 'dead_letter'],
  unknown: ['completed', 'failed', 'cancelled', 'dead_letter'],
  completed: [],
  failed: [],
  cancelled: [],
  dead_letter: [],
};

const OPERATION_ACTIONS: Readonly<Record<string, Action>> = {
  'crm.read': 'crm.read',
  'crm.create': 'crm.create',
  'crm.update': 'crm.update',
  'work.read': 'work.read',
  'work.create': 'work.create',
  'work.update': 'work.update',
  'approval.request': 'approval.request',
};

function requireScope(ctx: D6Context): Scope {
  if (!ctx.scope.organizationId || !ctx.scope.workspaceId) throw forbidden(ctx.correlationId);
  return {
    organizationId: ctx.scope.organizationId,
    workspaceId: ctx.scope.workspaceId,
  };
}

function clientContext(ctx: D6Context, actorId: string) {
  return { actorId, correlationId: ctx.correlationId, ...requireScope(ctx) };
}

function principalFromApproval(approval: ApprovalRow): Principal {
  return {
    userId: approval.requested_by,
    sessionId: '',
    issuer: '',
    subject: '',
    email: null,
    displayName: null,
    credentialVersion: 0,
  };
}

function specFromJson(value: Record<string, unknown>): OperationSpec {
  return value as unknown as OperationSpec;
}

async function writeAudit(
  client: Queryable,
  ctx: D6Context,
  actorId: string,
  action: string,
  resourceType: string,
  resourceId: string,
  decisionReference: string,
  detail: Record<string, unknown>,
): Promise<void> {
  await appendAudit(client, {
    ...requireScope(ctx),
    actorUserId: actorId,
    action,
    resourceType,
    resourceId,
    correlationId: ctx.correlationId,
    decisionReference,
    detail,
  });
}

export class DurableService {
  constructor(
    private readonly database: Database,
    private readonly gateway: TrustGateway,
  ) {}

  private async human(ctx: D6Context, action: Action, resource: string): Promise<ScopedDecision> {
    if (!ctx.principal) throw forbidden(ctx.correlationId);
    return this.gateway.authorize(ctx.principal, ctx.scope, action, resource, ctx.correlationId);
  }

  private async worker(
    ctx: D6Context,
    action: 'execution.manage' | 'durable.manage',
  ): Promise<ScopedDecision> {
    return this.gateway.authorizeSystem(WORKER_PRINCIPAL_ID, action, ctx.scope, ctx.correlationId);
  }

  async requestApproval(
    ctx: D6Context,
    input: { operation: OperationSpec; idempotencyKey: string; reason?: string | undefined },
  ): Promise<ApprovalRow> {
    const decision = await this.human(ctx, 'approval.request', 'wf_approval');
    const spec: OperationSpec = {
      ...input.operation,
      principalId: ctx.principal?.userId ?? '',
      tenantId: requireScope(ctx).organizationId,
      workspaceId: requireScope(ctx).workspaceId,
      decisionReference: `approval:${input.idempotencyKey}`,
    };
    const fingerprint = operationFingerprint(spec);
    const scope = requireScope(ctx);
    const result = await this.database.withTenant(
      scope.organizationId,
      clientContext(ctx, spec.principalId),
      async (client) => {
        let approval = await insertApproval(client, scope, {
          requestedBy: spec.principalId,
          delegation: { decisionReference: decision.reference, scopedDecision: decision },
          operationType: spec.operationType,
          fingerprint,
          fingerprintInput: spec as unknown as Record<string, unknown>,
          resourceType: spec.resourceType,
          resourceId: spec.resourceId,
          resourceVersion: spec.resourceVersion,
          decisionReference: decision.reference,
          expiresAt: spec.expiresAt,
          idempotencyKey: input.idempotencyKey,
        });
        if (!approval) {
          approval = await getApprovalByKey(client, scope, input.idempotencyKey);
          if (!approval) throw conflict('Approval idempotency conflict.');
          if (approval.operation_fingerprint !== fingerprint) {
            throw conflict('Idempotency key is bound to a different operation.');
          }
          return { row: approval, created: false };
        }
        await writeAudit(
          client,
          ctx,
          spec.principalId,
          'approval.requested',
          'wf_approval',
          approval.id,
          decision.reference,
          {
            operationType: spec.operationType,
            fingerprint,
            reason: input.reason ?? null,
          },
        );
        return { row: approval, created: true };
      },
    );
    return result.row;
  }

  async getApproval(ctx: D6Context, id: string): Promise<ApprovalRow> {
    await this.human(ctx, 'approval.read', 'wf_approval');
    const scope = requireScope(ctx);
    return this.database.withTenant(
      scope.organizationId,
      clientContext(ctx, ctx.principal?.userId ?? SYSTEM_PRINCIPAL_ID),
      async (client) => {
        const approval = await getApproval(client, scope, id);
        if (!approval) throw notFound();
        return approval;
      },
    );
  }

  async listApprovals(ctx: D6Context): Promise<ApprovalRow[]> {
    await this.human(ctx, 'approval.read', 'wf_approval');
    const scope = requireScope(ctx);
    return this.database.withTenant(
      scope.organizationId,
      clientContext(ctx, ctx.principal?.userId ?? SYSTEM_PRINCIPAL_ID),
      (client) => listApprovals(client, scope, 100),
    );
  }

  async decideApproval(
    ctx: D6Context,
    id: string,
    decision: 'approved' | 'rejected',
    reason: string | undefined,
  ): Promise<ApprovalRow> {
    const auth = await this.human(ctx, 'approval.decide', 'wf_approval');
    const scope = requireScope(ctx);
    const actorId = ctx.principal?.userId ?? '';
    return this.database.withTenant(
      scope.organizationId,
      clientContext(ctx, actorId),
      async (client) => {
        await expireApprovals(client);
        const updated = await decideApproval(client, scope, id, decision, actorId, reason ?? null);
        if (!updated) throw conflict('Approval is no longer pending or has expired.');
        await writeAudit(
          client,
          ctx,
          actorId,
          'approval.decided',
          'wf_approval',
          id,
          auth.reference,
          {
            decision,
            reason: reason ?? null,
          },
        );
        return updated;
      },
    );
  }

  async initiateExecution(
    ctx: D6Context,
    input: { operation: OperationSpec; idempotencyKey: string; approvalId?: string | undefined },
  ): Promise<ExecutionRow> {
    if (ctx.principal) await this.human(ctx, 'execution.manage', 'wf_execution');
    const auth = await this.worker(ctx, 'execution.manage');
    const scope = requireScope(ctx);
    return this.database.withTenant(
      scope.organizationId,
      clientContext(ctx, WORKER_PRINCIPAL_ID),
      async (client) => {
        const approval = input.approvalId
          ? await getApproval(client, scope, input.approvalId)
          : null;
        if (input.approvalId && !approval) throw notFound();
        const spec: OperationSpec = {
          ...input.operation,
          principalId: approval?.requested_by ?? WORKER_PRINCIPAL_ID,
          tenantId: scope.organizationId,
          workspaceId: scope.workspaceId,
        };
        const fingerprint = operationFingerprint(spec);
        if (approval) {
          if (approval.operation_fingerprint !== fingerprint) {
            throw conflict(
              'Approved operation fingerprint does not match the requested execution.',
            );
          }
          if (approval.status !== 'approved' || !approval.execution_token) {
            throw conflict('Approval is not available for consumption.');
          }
          const principal = principalFromApproval(approval);
          const action = OPERATION_ACTIONS[approval.operation_type];
          if (!action || !(await this.gateway.can(principal, scope, action, ctx.correlationId))) {
            throw forbidden(ctx.correlationId);
          }
          const consumed = await consumeApproval(client, scope, approval.execution_token);
          if (!consumed) throw conflict('Approval has already been consumed.');
        }

        let execution = await insertExecution(client, scope, {
          principalId: spec.principalId,
          operationType: input.operation.operationType,
          fingerprint,
          fingerprintInput: spec as unknown as Record<string, unknown>,
          idempotencyKey: input.idempotencyKey,
          approvalId: input.approvalId ?? null,
          status: input.approvalId ? 'approved' : 'created',
        });
        if (!execution) {
          execution = await getExecutionByKey(client, scope, input.idempotencyKey);
          if (!execution) throw conflict('Execution idempotency conflict.');
          if (execution.operation_fingerprint !== fingerprint) {
            throw conflict('Idempotency key is bound to a different operation.');
          }
          return execution;
        }
        await enqueueOutbox(client, scope, {
          aggregateType: 'execution',
          aggregateId: execution.id,
          eventType: 'execution.created',
          eventId: `execution-created:${execution.id}`,
          payload: { executionId: execution.id, fingerprint },
        });
        await writeAudit(
          client,
          ctx,
          WORKER_PRINCIPAL_ID,
          'execution.created',
          'wf_execution',
          execution.id,
          auth.reference,
          {
            operationType: input.operation.operationType,
            fingerprint,
            approvalId: input.approvalId ?? null,
          },
        );
        return execution;
      },
    );
  }

  async getExecution(
    ctx: D6Context,
    id: string,
  ): Promise<{
    execution: ExecutionRow;
    transitions: Awaited<ReturnType<typeof listTransitions>>;
  }> {
    await this.human(ctx, 'execution.read', 'wf_execution');
    const scope = requireScope(ctx);
    return this.database.withTenant(
      scope.organizationId,
      clientContext(ctx, ctx.principal?.userId ?? SYSTEM_PRINCIPAL_ID),
      async (client) => {
        const execution = await getExecution(client, scope, id);
        if (!execution) throw notFound();
        return { execution, transitions: await listTransitions(client, scope, id) };
      },
    );
  }

  async listExecutions(ctx: D6Context): Promise<ExecutionRow[]> {
    await this.human(ctx, 'execution.read', 'wf_execution');
    const scope = requireScope(ctx);
    return this.database.withTenant(
      scope.organizationId,
      clientContext(ctx, ctx.principal?.userId ?? SYSTEM_PRINCIPAL_ID),
      (client) => listExecutions(client, scope, 100),
    );
  }

  async transitionExecution(
    ctx: D6Context,
    id: string,
    input: {
      toStatus: ExecutionStatus;
      reason?: string | undefined;
      failureClass?: 'transient' | 'permanent' | undefined;
      outcome?: Record<string, unknown> | undefined;
    },
  ): Promise<ExecutionRow> {
    const auth = await this.worker(ctx, 'execution.manage');
    const scope = requireScope(ctx);
    return this.database.withTenant(
      scope.organizationId,
      clientContext(ctx, WORKER_PRINCIPAL_ID),
      async (client) => {
        const execution = await getExecution(client, scope, id);
        if (!execution) throw notFound();
        if (!TRANSITIONS[execution.status].includes(input.toStatus)) {
          throw conflict(`Illegal execution transition ${execution.status} -> ${input.toStatus}.`);
        }
        if (TERMINAL_STATUSES.includes(execution.status)) {
          throw conflict('Execution is already terminal.');
        }
        const updated = await transitionExecution(
          client,
          scope,
          id,
          input.toStatus,
          [execution.status],
          WORKER_PRINCIPAL_ID,
          input.reason ?? null,
          input.failureClass ?? null,
          input.outcome ?? null,
        );
        if (!updated) throw conflict('Execution changed concurrently.');
        if (input.toStatus === 'unknown' || input.toStatus === 'dead_letter') {
          await insertReconciliation(client, scope, id, input.toStatus, null);
        }
        await enqueueOutbox(client, scope, {
          aggregateType: 'execution',
          aggregateId: id,
          eventType: `execution.${input.toStatus}`,
          eventId: `execution:${id}:${input.toStatus}:${updated.attempt}`,
          payload: {
            executionId: id,
            status: input.toStatus,
            failureClass: input.failureClass ?? null,
          },
        });
        await writeAudit(
          client,
          ctx,
          WORKER_PRINCIPAL_ID,
          'execution.transition',
          'wf_execution',
          id,
          auth.reference,
          {
            from: execution.status,
            to: input.toStatus,
            failureClass: input.failureClass ?? null,
          },
        );
        return updated;
      },
    );
  }

  async cancelExecution(ctx: D6Context, id: string): Promise<ExecutionRow> {
    const auth = await this.human(ctx, 'execution.manage', 'wf_execution');
    const scope = requireScope(ctx);
    const actorId = ctx.principal?.userId ?? '';
    return this.database.withTenant(
      scope.organizationId,
      clientContext(ctx, actorId),
      async (client) => {
        const execution = await getExecution(client, scope, id);
        if (!execution) throw notFound();
        if (TERMINAL_STATUSES.includes(execution.status))
          throw conflict('Execution is already terminal.');
        if (execution.status === 'cancel_requested') return execution;
        const updated = await transitionExecution(
          client,
          scope,
          id,
          'cancel_requested',
          [execution.status],
          actorId,
          'Cancellation requested',
          null,
          null,
        );
        if (!updated) throw conflict('Execution changed concurrently.');
        await writeAudit(
          client,
          ctx,
          actorId,
          'execution.cancellation_requested',
          'wf_execution',
          id,
          auth.reference,
          {},
        );
        return updated;
      },
    );
  }

  async claimExecution(
    ctx: D6Context,
    leaseOwner: string,
    leaseSeconds: number,
  ): Promise<ExecutionRow | null> {
    await this.worker(ctx, 'execution.manage');
    const scope = requireScope(ctx);
    return this.database.withTenant(
      scope.organizationId,
      clientContext(ctx, WORKER_PRINCIPAL_ID),
      (client) => claimExecution(client, scope, leaseOwner, leaseSeconds),
    );
  }

  async publishOutbox(ctx: D6Context, leaseOwner: string, leaseSeconds: number, limit = 10) {
    await this.worker(ctx, 'durable.manage');
    const scope = requireScope(ctx);
    return this.database.withTenant(
      scope.organizationId,
      clientContext(ctx, WORKER_PRINCIPAL_ID),
      (client) => claimOutbox(client, leaseOwner, leaseSeconds, limit),
    );
  }

  async markPublished(ctx: D6Context, id: string): Promise<void> {
    await this.worker(ctx, 'durable.manage');
    const scope = requireScope(ctx);
    await this.database.withTenant(
      scope.organizationId,
      clientContext(ctx, WORKER_PRINCIPAL_ID),
      (client) => markOutboxPublished(client, id),
    );
  }

  async failPublish(ctx: D6Context, id: string, error: string): Promise<void> {
    await this.worker(ctx, 'durable.manage');
    const scope = requireScope(ctx);
    await this.database.withTenant(
      scope.organizationId,
      clientContext(ctx, WORKER_PRINCIPAL_ID),
      (client) => failOutbox(client, id, error),
    );
  }

  async receiveInbox(
    ctx: D6Context,
    input: {
      eventId: string;
      consumer: string;
      executionId?: string | undefined;
      payload: Record<string, unknown>;
    },
  ) {
    await this.worker(ctx, 'durable.manage');
    const scope = requireScope(ctx);
    return this.database.withTenant(
      scope.organizationId,
      clientContext(ctx, WORKER_PRINCIPAL_ID),
      (client) =>
        receiveInbox(client, scope, {
          eventId: input.eventId,
          consumer: input.consumer,
          executionId: input.executionId ?? null,
          payload: input.payload,
        }),
    );
  }

  async claimInbox(ctx: D6Context, consumer: string, leaseOwner: string, leaseSeconds: number) {
    await this.worker(ctx, 'durable.manage');
    const scope = requireScope(ctx);
    return this.database.withTenant(
      scope.organizationId,
      clientContext(ctx, WORKER_PRINCIPAL_ID),
      (client) => claimInbox(client, scope, consumer, leaseOwner, leaseSeconds),
    );
  }

  async completeInbox(ctx: D6Context, id: string): Promise<void> {
    await this.worker(ctx, 'durable.manage');
    const scope = requireScope(ctx);
    await this.database.withTenant(
      scope.organizationId,
      clientContext(ctx, WORKER_PRINCIPAL_ID),
      (client) => completeInbox(client, id),
    );
  }

  async failInbox(ctx: D6Context, id: string, error: string): Promise<void> {
    await this.worker(ctx, 'durable.manage');
    const scope = requireScope(ctx);
    await this.database.withTenant(
      scope.organizationId,
      clientContext(ctx, WORKER_PRINCIPAL_ID),
      (client) => failInbox(client, id, error),
    );
  }

  async reconcile(
    ctx: D6Context,
    executionId: string,
    resolution: 'reconciled' | 'needs_review',
    detail: Record<string, unknown>,
  ) {
    await this.human(ctx, 'execution.manage', 'wf_reconciliation');
    const scope = requireScope(ctx);
    const actorId = ctx.principal?.userId ?? '';
    return this.database.withTenant(
      scope.organizationId,
      clientContext(ctx, actorId),
      async (client) => {
        const record = await client.query<{ id: string }>(
          `SELECT id FROM wf_reconciliation WHERE organization_id = $1 AND workspace_id = $2
         AND execution_id = $3 AND status = 'unknown' ORDER BY created_at DESC LIMIT 1`,
          [scope.organizationId, scope.workspaceId, executionId],
        );
        const id = record.rows[0]?.id;
        if (!id) throw notFound();
        const resolved = await resolveReconciliation(
          client,
          scope,
          id,
          resolution,
          actorId,
          detail,
        );
        if (!resolved) throw conflict('Reconciliation is already resolved.');
        return resolved;
      },
    );
  }
}

async function getApprovalByKey(
  client: Queryable,
  scope: Scope,
  key: string,
): Promise<ApprovalRow | null> {
  const result = await client.query<ApprovalRow>(
    `SELECT * FROM wf_approval WHERE organization_id = $1 AND workspace_id = $2 AND idempotency_key = $3`,
    [scope.organizationId, scope.workspaceId, key],
  );
  return result.rows[0] ?? null;
}

async function getExecutionByKey(
  client: Queryable,
  scope: Scope,
  key: string,
): Promise<ExecutionRow | null> {
  const result = await client.query<ExecutionRow>(
    `SELECT * FROM wf_execution WHERE organization_id = $1 AND workspace_id = $2 AND idempotency_key = $3`,
    [scope.organizationId, scope.workspaceId, key],
  );
  return result.rows[0] ?? null;
}

export { specFromJson, OPERATION_ACTIONS, TRANSITIONS };
