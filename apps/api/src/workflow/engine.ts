import { randomUUID } from 'node:crypto';
import { appendAudit } from '../authorization/audit.js';
import type { TrustGateway } from '../authorization/gateway.js';
import type { CrmService } from '../crm/service.js';
import type { Database, Queryable } from '../db/database.js';
import type { DurableService } from '../d6/service.js';
import type { OperationIntent } from '../d6/fingerprint.js';
import { AppError, conflict, notFound } from '../http/errors.js';

import { WORKER_PRINCIPAL_ID, type Principal } from '../identity/principal.js';
import type { WorkService } from '../work/service.js';
import {
  advanceInstance,
  appendInstanceEvent,
  claimDueInstance,
  claimInstanceById,
  getInstance,
  getStepRunInStatus,
  insertStepRun,
  listStepRuns,
  listSteps,
  markInstanceRetrying,
  markInstanceRunning,
  markInstanceTerminal,
  markInstanceWaiting,
  maxStepAttempt,
  recoverExpiredInstance,
  updateStepRun,
  type InstanceRow,
  type InstanceStatus,
  type Scope,
  type StepRow,
  type StepRunRow,
  type VersionRow,
} from './repository.js';
import {
  evaluateCondition,
  parseActionInput,
  validateActionOutput,
  WORKFLOW_ACTIONS,
  conditionSchema,
  type WorkflowActionDeclaration,
} from './registry.js';

export const WORKFLOW_LEASE_SECONDS = 300;
export const DEFAULT_MAX_ATTEMPTS = 5;
export const DEFAULT_BACKOFF_BASE_MS = 1_000;
export const DEFAULT_BACKOFF_CAP_MS = 60_000;
const MAX_INSTANCE_LOOP = 100;

/** A named system principal for workflow execution; never a browser identity. */
export function workflowPrincipal(userId: string): Principal {
  return {
    userId,
    sessionId: '',
    issuer: '',
    subject: '',
    email: null,
    displayName: null,
    credentialVersion: 1,
  };
}

export interface WorkflowHandlerContext {
  principal: Principal;
  scope: Scope;
  correlationId: string;
  parameters: Record<string, unknown>;
}

export type WorkflowHandler = (context: WorkflowHandlerContext) => Promise<unknown>;

export interface WorkflowRuntimeOptions {
  actions?: ReadonlyMap<string, WorkflowActionDeclaration> | undefined;
  handlers?: ReadonlyMap<string, WorkflowHandler> | undefined;
  random?: (() => number) | undefined;
  now?: (() => Date) | undefined;
  maxAttempts?: number | undefined;
  backoffBaseMs?: number | undefined;
  backoffCapMs?: number | undefined;
}

export interface WorkflowEngineDeps {
  database: Database;
  gateway: TrustGateway;
  durable: DurableService;
  crm: CrmService | undefined;
  work: WorkService | undefined;
  options?: WorkflowRuntimeOptions | undefined;
}

const TERMINAL: readonly InstanceStatus[] = [
  'completed',
  'cancelled',
  'failed',
  'dead_letter',
  'unresolved',
];

function isTerminal(status: InstanceStatus): boolean {
  return TERMINAL.includes(status);
}

function toRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function resolvePath(source: unknown, path: string[]): unknown {
  let current = source;
  for (const key of path) {
    if (current === null || current === undefined || typeof current !== 'object') return undefined;
    current = (current as Record<string, unknown>)[key];
  }
  return current;
}

/**
 * Resolve `$ref:trigger.<path>` and `$ref:steps.<stepKey>.output.<path>`.
 * Values are data only; a reference can never select a tool or policy.
 */
export function resolveConfig(value: unknown, references: Record<string, unknown>): unknown {
  if (typeof value === 'string' && value.startsWith('$ref:')) {
    const path = value.slice(5).split('.');
    const root = path.shift();
    if (root !== 'trigger' && root !== 'steps') throw new Error('Unsupported reference root.');
    return resolvePath(root === 'trigger' ? references.trigger : references.steps, path);
  }
  if (Array.isArray(value)) return value.map((item) => resolveConfig(item, references));
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>).map(([key, item]) => [
        key,
        resolveConfig(item, references),
      ]),
    );
  }
  return value;
}

export function classifyFailure(error: unknown): 'transient' | 'permanent' {
  const pgCode = (error as { code?: unknown } | null)?.code;
  if (typeof pgCode === 'string') {
    if (['40001', '40P01', '57014', '55P03', '57P01', '08006', '08003'].includes(pgCode)) {
      return 'transient';
    }
  }
  if (error instanceof AppError) {
    return error.status === 503 ? 'transient' : 'permanent';
  }
  if (
    error instanceof Error &&
    /ECONNRESET|ETIMEDOUT|EPIPE|timeout|connection/i.test(error.message)
  ) {
    return 'transient';
  }
  return 'permanent';
}

/** Full-jitter capped exponential backoff (AWS Builders' Library guidance). */
export function backoffDelayMs(
  attempt: number,
  random: () => number,
  baseMs = DEFAULT_BACKOFF_BASE_MS,
  capMs = DEFAULT_BACKOFF_CAP_MS,
): number {
  const ceiling = Math.min(capMs, baseMs * 2 ** Math.max(0, attempt - 1));
  return Math.floor(random() * ceiling);
}

export class WorkflowEngine {
  private readonly actions: ReadonlyMap<string, WorkflowActionDeclaration>;
  private readonly handlers: ReadonlyMap<string, WorkflowHandler> | undefined;
  private readonly random: () => number;
  private readonly now: () => Date;
  private readonly maxAttempts: number;
  private readonly backoffBaseMs: number;
  private readonly backoffCapMs: number;

  constructor(private readonly deps: WorkflowEngineDeps) {
    this.actions = deps.options?.actions ?? WORKFLOW_ACTIONS;
    this.handlers = deps.options?.handlers;
    this.random = deps.options?.random ?? Math.random;
    this.now = deps.options?.now ?? (() => new Date());
    this.maxAttempts = deps.options?.maxAttempts ?? DEFAULT_MAX_ATTEMPTS;
    this.backoffBaseMs = deps.options?.backoffBaseMs ?? DEFAULT_BACKOFF_BASE_MS;
    this.backoffCapMs = deps.options?.backoffCapMs ?? DEFAULT_BACKOFF_CAP_MS;
  }

  private tx<T>(
    scope: Scope,
    correlationId: string,
    fn: (client: Queryable) => Promise<T>,
  ): Promise<T> {
    return this.deps.database.withTenant(
      scope.organizationId,
      { actorId: WORKER_PRINCIPAL_ID, correlationId, workspaceId: scope.workspaceId },
      fn,
    );
  }

  private action(key: string | null): WorkflowActionDeclaration | undefined {
    return key ? this.actions.get(key) : undefined;
  }

  private async references(scope: Scope, instance: InstanceRow, correlationId: string) {
    const runs = await this.tx(scope, correlationId, (client) =>
      listStepRuns(client, scope, instance.id),
    );
    const steps: Record<string, unknown> = {};
    for (const run of runs) {
      if (run.status === 'completed' && run.output) {
        steps[run.step_key] = { output: run.output };
      }
    }
    return { trigger: instance.trigger_payload, steps };
  }

  /** Drive one instance until it waits, retries or reaches a terminal state. */
  async runInstance(scope: Scope, instanceId: string, correlationId: string): Promise<InstanceRow> {
    const current = await this.tx(scope, correlationId, (client) =>
      getInstance(client, scope, instanceId),
    );
    if (!current) throw notFound();
    if (isTerminal(current.status)) return current;
    if (current.cancel_requested_at) return this.cancelNow(scope, current, correlationId);
    if (current.status === 'waiting') return current;
    const claimed = await this.tx(scope, correlationId, (client) =>
      claimInstanceById(client, scope, instanceId, 'workflow-engine', WORKFLOW_LEASE_SECONDS),
    );
    if (!claimed) return current;
    return this.drive(scope, claimed, correlationId);
  }

  /** Execute steps while holding the single lease taken by the caller. */
  private async drive(
    scope: Scope,
    claimed: InstanceRow,
    correlationId: string,
  ): Promise<InstanceRow> {
    for (let guard = 0; guard < MAX_INSTANCE_LOOP; guard++) {
      const current = await this.tx(scope, correlationId, (client) =>
        getInstance(client, scope, claimed.id),
      );
      if (!current) throw notFound();
      if (isTerminal(current.status)) return current;
      if (current.cancel_requested_at) return this.cancelNow(scope, current, correlationId);
      if (current.status === 'waiting') return current;

      const steps = await this.tx(scope, correlationId, (client) =>
        listSteps(client, scope, current.version_id),
      );
      const next = steps.find((step) => step.position >= current.current_position);
      if (!next) {
        return this.complete(scope, current, correlationId, { reason: 'all_steps_completed' });
      }
      const result = await this.executeStep(scope, current, next, correlationId);
      if (result !== 'continue') return result;
    }
    throw conflict('Workflow exceeded its bounded step loop.');
  }

  private async executeStep(
    scope: Scope,
    instance: InstanceRow,
    step: StepRow,
    correlationId: string,
  ): Promise<'continue' | InstanceRow> {
    const requester = workflowPrincipal(instance.requested_by);
    const references = await this.references(scope, instance, correlationId);

    // A prior attempt of this step that is still marked running means a worker
    // may have performed an effect. Never start a parallel attempt.
    const inFlight = await this.tx(scope, correlationId, (client) =>
      getStepRunInStatus(client, scope, instance.id, 'running'),
    );
    if (inFlight && inFlight.step_key === step.step_key) {
      if (inFlight.lease_expires_at && inFlight.lease_expires_at.getTime() > this.now().getTime()) {
        return instance;
      }
      return this.unresolve(scope, instance, step, inFlight, correlationId, 'worker_lease_expired');
    }
    const waitingApproval = await this.tx(scope, correlationId, (client) =>
      getStepRunInStatus(client, scope, instance.id, 'waiting_approval'),
    );
    if (waitingApproval && waitingApproval.step_key === step.step_key) {
      return instance;
    }

    let config: Record<string, unknown>;
    try {
      config = toRecord(resolveConfig(step.config, references));
    } catch {
      return this.failStep(scope, instance, step, correlationId, 'invalid_mapping', 'permanent');
    }

    if (step.step_type === 'condition') {
      return this.runCondition(scope, instance, step, correlationId, references);
    }
    if (step.step_type === 'stop') {
      return this.runStop(scope, instance, step, correlationId, config);
    }

    const action = this.action(step.action_key);
    if (!action) {
      return this.failStep(
        scope,
        instance,
        step,
        correlationId,
        'unregistered_action',
        'permanent',
      );
    }
    let input: Record<string, unknown>;
    try {
      input = parseActionInput(action, config);
    } catch {
      return this.failStep(scope, instance, step, correlationId, 'invalid_parameters', 'permanent');
    }

    const attempt =
      (await this.tx(scope, correlationId, (client) =>
        maxStepAttempt(client, scope, instance.id, step.step_key),
      )) + 1;
    const stepRun = await this.tx(scope, correlationId, (client) =>
      insertStepRun(client, scope, {
        id: randomUUID(),
        instanceId: instance.id,
        stepKey: step.step_key,
        position: step.position,
        attempt,
        actorId: WORKER_PRINCIPAL_ID,
        input,
        leaseSeconds: WORKFLOW_LEASE_SECONDS,
      }),
    );
    if (!stepRun) return 'continue';

    try {
      await this.deps.gateway.authorize(
        requester,
        scope,
        action.requiredAction,
        `workflow_step:${action.key}`,
        correlationId,
      );
    } catch {
      return this.failStep(
        scope,
        instance,
        step,
        correlationId,
        'tool_denied',
        'permanent',
        stepRun,
      );
    }

    if (step.step_type === 'approval') {
      return this.awaitApproval(
        scope,
        instance,
        step,
        action,
        input,
        stepRun,
        requester,
        correlationId,
      );
    }
    if (action.approvalRequired) {
      return this.failStep(
        scope,
        instance,
        step,
        correlationId,
        'approval_step_required',
        'permanent',
        stepRun,
      );
    }
    return this.executeAction(
      scope,
      instance,
      step,
      action,
      input,
      stepRun,
      requester,
      correlationId,
    );
  }

  private async runCondition(
    scope: Scope,
    instance: InstanceRow,
    step: StepRow,
    correlationId: string,
    references: Record<string, unknown>,
  ): Promise<'continue' | InstanceRow> {
    const parsed = conditionSchema.safeParse(step.condition);
    if (!parsed.success) {
      return this.failStep(scope, instance, step, correlationId, 'invalid_condition', 'permanent');
    }
    const fieldPath = parsed.data.field.split('.');
    const root = fieldPath.shift();
    const resolved =
      root === 'trigger'
        ? resolvePath(references.trigger, fieldPath)
        : root === 'steps'
          ? resolvePath(references.steps, fieldPath)
          : undefined;
    const matched = evaluateCondition(parsed.data, resolved);
    await this.tx(scope, correlationId, async (client) => {
      await appendInstanceEvent(client, scope, instance.id, {
        eventType: 'condition.evaluated',
        fromStatus: instance.status,
        toStatus: instance.status,
        actorId: WORKER_PRINCIPAL_ID,
        detail: { stepKey: step.step_key, matched },
      });
    });
    if (!matched) {
      return this.complete(scope, instance, correlationId, {
        reason: 'condition_not_met',
        stepKey: step.step_key,
      });
    }
    await this.tx(scope, correlationId, (client) =>
      advanceInstance(client, scope, instance.id, step.position + 1),
    );
    return 'continue';
  }

  private async runStop(
    scope: Scope,
    instance: InstanceRow,
    step: StepRow,
    correlationId: string,
    config: Record<string, unknown>,
  ): Promise<InstanceRow> {
    await this.tx(scope, correlationId, async (client) => {
      await advanceInstance(client, scope, instance.id, step.position + 1);
      await appendInstanceEvent(client, scope, instance.id, {
        eventType: 'workflow.stop',
        fromStatus: instance.status,
        toStatus: 'completed',
        actorId: WORKER_PRINCIPAL_ID,
        detail: { stepKey: step.step_key },
      });
    });
    return this.complete(scope, instance, correlationId, {
      reason: 'stop_step',
      stepKey: step.step_key,
      ...(typeof config.message === 'string' ? { message: config.message } : {}),
    });
  }

  private async awaitApproval(
    scope: Scope,
    instance: InstanceRow,
    step: StepRow,
    action: WorkflowActionDeclaration,
    input: Record<string, unknown>,
    stepRun: StepRunRow,
    requester: Principal,
    correlationId: string,
  ): Promise<InstanceRow> {
    let resourceId = scope.workspaceId;
    let resourceType = 'workspace';
    let resourceVersion = '1';
    if (action.key === 'crm.record.update' && typeof input.recordId === 'string') {
      try {
        const record = await this.deps.crm?.getRecord(
          { principal: requester, scope, correlationId },
          input.recordId,
        );
        if (!record) throw notFound();
        resourceId = record.record.id;
        resourceType = 'crm_record';
        resourceVersion = record.record.updated_at.toISOString();
      } catch {
        return this.failStep(
          scope,
          instance,
          step,
          correlationId,
          'target_unavailable',
          'permanent',
          stepRun,
        );
      }
    }
    const version = await this.tx(scope, correlationId, async (client) => {
      const result = await client.query<VersionRow>(
        `SELECT * FROM workflow_version WHERE organization_id = $1 AND workspace_id = $2 AND id = $3`,
        [scope.organizationId, scope.workspaceId, instance.version_id],
      );
      return result.rows[0] ?? null;
    });
    if (!version)
      return this.failStep(
        scope,
        instance,
        step,
        correlationId,
        'version_missing',
        'permanent',
        stepRun,
      );

    const intent: OperationIntent = {
      operationType: action.requiredAction,
      parameters: {
        ...input,
        workflowId: instance.definition_id,
        workflowVersion: version.version,
        workflowVersionId: version.id,
        stepKey: step.step_key,
        stepRunId: stepRun.id,
        actionKey: action.key,
        requestedBy: instance.requested_by,
      },
      resourceType,
      resourceId,
      resourceVersion,
      toolVersion: `${action.key}@${action.version}`,
    };

    try {
      const approval = await this.deps.durable.requestApproval(
        { principal: requester, scope, correlationId },
        {
          operation: intent,
          idempotencyKey: `workflow-approval:${instance.id}:${step.step_key}`,
          reason: `Workflow step ${step.step_key} requested ${action.key}`,
        },
      );
      await this.tx(scope, correlationId, async (client) => {
        await updateStepRun(client, scope, stepRun.id, {
          status: 'waiting_approval',
          approvalId: approval.id,
          input: { ...input, operationIntent: intent, actionKey: action.key },
          clearLease: true,
        });
        const waiting = await markInstanceWaiting(client, scope, instance.id);
        await appendInstanceEvent(client, scope, instance.id, {
          eventType: 'approval.requested',
          fromStatus: instance.status,
          toStatus: 'waiting',
          actorId: requester.userId,
          detail: {
            stepKey: step.step_key,
            approvalId: approval.id,
            fingerprint: approval.operation_fingerprint,
            requesterId: instance.requested_by,
          },
        });
        void waiting;
      });
      return (await this.tx(scope, correlationId, (client) =>
        getInstance(client, scope, instance.id),
      ))!;
    } catch {
      return this.failStep(
        scope,
        instance,
        step,
        correlationId,
        'approval_request_failed',
        'permanent',
        stepRun,
      );
    }
  }

  private async executeAction(
    scope: Scope,
    instance: InstanceRow,
    step: StepRow,
    action: WorkflowActionDeclaration,
    input: Record<string, unknown>,
    stepRun: StepRunRow,
    requester: Principal,
    correlationId: string,
  ): Promise<'continue' | InstanceRow> {
    const write = action.riskTier !== 'read_only';
    let executionId: string | undefined;
    let leaseToken: string | undefined;

    if (write) {
      const intent: OperationIntent = {
        operationType: action.requiredAction,
        parameters: {
          ...input,
          workflowId: instance.definition_id,
          workflowVersionId: instance.version_id,
          stepKey: step.step_key,
          stepRunId: stepRun.id,
          actionKey: action.key,
          requestedBy: instance.requested_by,
        },
        resourceType: typeof input.recordId === 'string' ? 'crm_record' : 'workspace',
        resourceId: typeof input.recordId === 'string' ? input.recordId : scope.workspaceId,
        resourceVersion: '1',
        toolVersion: `${action.key}@${action.version}`,
      };
      try {
        const execution = await this.deps.durable.initiateExecution(
          { scope, correlationId },
          { operation: intent, idempotencyKey: `workflow-execution:${stepRun.id}` },
        );
        executionId = execution.id;
        await this.deps.durable.transitionExecution({ scope, correlationId }, execution.id, {
          toStatus: 'queued',
        });
        const claimed = await this.deps.durable.claimExecutionById(
          { scope, correlationId },
          execution.id,
          'workflow-engine',
          WORKFLOW_LEASE_SECONDS,
        );
        if (!claimed?.lease_token) {
          return this.failStep(
            scope,
            instance,
            step,
            correlationId,
            'execution_claim_failed',
            'permanent',
            stepRun,
          );
        }
        leaseToken = claimed.lease_token;
      } catch {
        return this.failStep(
          scope,
          instance,
          step,
          correlationId,
          'execution_start_failed',
          'permanent',
          stepRun,
        );
      }
    }

    try {
      const result = await this.invokeHandler(action, input, requester, scope, correlationId);
      validateActionOutput(action, result);
      if (executionId && leaseToken) {
        await this.deps.durable.transitionExecution({ scope, correlationId }, executionId, {
          toStatus: 'completed',
          leaseToken,
          outcome: { action: action.key },
        });
      }
      await this.completeStep(scope, instance, step, stepRun, correlationId, {
        output: toRecord(result),
        executionId,
      });
      return 'continue';
    } catch (error) {
      const failureClass = classifyFailure(error);
      // A transient failure after a write may have committed the effect. Leave
      // the D.6 execution running for lease recovery and never retry blindly.
      if (write && failureClass === 'transient') {
        return this.unresolve(
          scope,
          instance,
          step,
          stepRun,
          correlationId,
          'action_outcome_uncertain',
        );
      }
      if (executionId && leaseToken) {
        try {
          await this.deps.durable.transitionExecution({ scope, correlationId }, executionId, {
            toStatus: 'failed',
            failureClass: 'permanent',
            leaseToken,
            reason: 'Workflow action failed.',
          });
        } catch {
          // The step failure below remains the authoritative record.
        }
      }
      return this.failStep(
        scope,
        instance,
        step,
        correlationId,
        'action_failed',
        failureClass,
        stepRun,
      );
    }
  }

  private async invokeHandler(
    action: WorkflowActionDeclaration,
    parameters: Record<string, unknown>,
    principal: Principal,
    scope: Scope,
    correlationId: string,
  ): Promise<unknown> {
    const override = this.handlers?.get(action.handlerKey);
    if (override) return override({ principal, scope, correlationId, parameters });
    const ctx = { principal, scope, correlationId };
    switch (action.handlerKey) {
      case 'crm.record.lookup': {
        if (!this.deps.crm) throw new Error('CRM service unavailable.');
        if (typeof parameters.recordId === 'string') {
          const record = await this.deps.crm.getRecord(ctx, parameters.recordId);
          return record
            ? [{ id: record.record.id, name: record.record.name, type: record.record.record_type }]
            : [];
        }
        const page = await this.deps.crm.listRecords(ctx, {
          limit: typeof parameters.limit === 'number' ? parameters.limit : 10,
          offset: 0,
          sort: 'name',
          search: typeof parameters.search === 'string' ? parameters.search : undefined,
        });
        return page.records.map((record) => ({
          id: record.id,
          name: record.name,
          type: record.record_type,
        }));
      }
      case 'work.task.create': {
        if (!this.deps.work) throw new Error('Work service unavailable.');
        const task = await this.deps.work.createTask(ctx, {
          title: parameters.title as string,
          description:
            typeof parameters.description === 'string' ? parameters.description : undefined,
          relatedRecordId:
            typeof parameters.relatedRecordId === 'string' ? parameters.relatedRecordId : undefined,
          dueDate: typeof parameters.dueDate === 'string' ? parameters.dueDate : undefined,
        });
        return { id: task.id, title: task.title };
      }
      case 'work.activity.record': {
        if (!this.deps.work) throw new Error('Work service unavailable.');
        const activity = await this.deps.work.createActivity(ctx, {
          activityType: parameters.activityType as 'note' | 'call' | 'meeting' | 'email_logged',
          summary: parameters.summary as string,
          relatedRecordId:
            typeof parameters.relatedRecordId === 'string' ? parameters.relatedRecordId : undefined,
        });
        return { id: activity.id, activityType: activity.activity_type };
      }
      case 'crm.record.update': {
        if (!this.deps.crm) throw new Error('CRM service unavailable.');
        const updated = await this.deps.crm.updateRecord(
          ctx,
          parameters.recordId as string,
          parameters.patch as Record<string, never>,
        );
        return { id: updated.id, updated: true };
      }
      default:
        throw new Error(`No ATLAS handler for ${action.handlerKey}.`);
    }
  }

  private async completeStep(
    scope: Scope,
    instance: InstanceRow,
    step: { step_key: string; position: number; action_key?: string | null },
    stepRun: StepRunRow,
    correlationId: string,
    input: { output: Record<string, unknown>; executionId?: string | undefined },
  ): Promise<void> {
    await this.tx(scope, correlationId, async (client) => {
      await updateStepRun(client, scope, stepRun.id, {
        status: 'completed',
        output: input.output,
        d6ExecutionId: input.executionId ?? null,
        clearLease: true,
      });
      const advanced = await advanceInstance(client, scope, instance.id, step.position + 1);
      await markInstanceRunning(client, scope, instance.id);
      await appendInstanceEvent(client, scope, instance.id, {
        eventType: 'step.completed',
        fromStatus: instance.status,
        toStatus: advanced?.status ?? instance.status,
        actorId: WORKER_PRINCIPAL_ID,
        detail: { stepKey: step.step_key, actionKey: step.action_key ?? null },
      });
      await appendAudit(client, {
        ...scope,
        actorUserId: WORKER_PRINCIPAL_ID,
        action: 'workflow.step.completed',
        resourceType: 'workflow_step_run',
        resourceId: stepRun.id,
        correlationId,
        detail: {
          instanceId: instance.id,
          stepKey: step.step_key,
          requesterId: instance.requested_by,
          executorId: WORKER_PRINCIPAL_ID,
        },
      });
    });
  }

  private async failStep(
    scope: Scope,
    instance: InstanceRow,
    step: { step_key: string; action_key?: string | null },
    correlationId: string,
    errorCode: string,
    failureClass: 'transient' | 'permanent',
    stepRun?: StepRunRow | undefined,
  ): Promise<InstanceRow> {
    const attempt = stepRun?.attempt ?? instance.attempt + 1;
    const exhausted = failureClass === 'transient' && attempt >= this.maxAttempts;
    const terminalStatus: InstanceStatus =
      failureClass === 'permanent' ? 'failed' : exhausted ? 'dead_letter' : 'retrying';
    const delay = backoffDelayMs(attempt, this.random, this.backoffBaseMs, this.backoffCapMs);
    const availableAt = new Date(this.now().getTime() + delay);

    return this.tx(scope, correlationId, async (client) => {
      if (stepRun) {
        await updateStepRun(client, scope, stepRun.id, {
          status: exhausted || failureClass === 'permanent' ? 'failed' : 'retrying',
          errorCode,
          errorMessage: 'The workflow step could not complete.',
          failureClass,
          clearLease: true,
        });
      }
      const updated =
        terminalStatus === 'retrying'
          ? await markInstanceRetrying(client, scope, instance.id, availableAt, 'transient')
          : await markInstanceTerminal(
              client,
              scope,
              instance.id,
              terminalStatus as 'failed' | 'dead_letter',
              { reason: errorCode },
              failureClass === 'transient' ? 'transient' : 'permanent',
            );
      await appendInstanceEvent(client, scope, instance.id, {
        eventType: exhausted ? 'step.dead_letter' : `step.${terminalStatus}`,
        fromStatus: instance.status,
        toStatus: terminalStatus,
        actorId: WORKER_PRINCIPAL_ID,
        detail: { stepKey: step.step_key, errorCode, failureClass, attempt },
      });
      await appendAudit(client, {
        ...scope,
        actorUserId: WORKER_PRINCIPAL_ID,
        action: exhausted ? 'workflow.step.dead_letter' : `workflow.step.${terminalStatus}`,
        resourceType: 'workflow_instance',
        resourceId: instance.id,
        correlationId,
        detail: {
          stepKey: step.step_key,
          errorCode,
          failureClass,
          attempt,
          requesterId: instance.requested_by,
          executorId: WORKER_PRINCIPAL_ID,
        },
      });
      return updated ?? (await getInstance(client, scope, instance.id))!;
    });
  }

  private async unresolve(
    scope: Scope,
    instance: InstanceRow,
    step: { step_key: string },
    stepRun: StepRunRow,
    correlationId: string,
    reason: string,
  ): Promise<InstanceRow> {
    return this.tx(scope, correlationId, async (client) => {
      await updateStepRun(client, scope, stepRun.id, {
        status: 'unknown',
        errorCode: reason,
        errorMessage: 'The external outcome is uncertain; reconciliation is required.',
        failureClass: 'transient',
        clearLease: true,
      });
      const updated = await markInstanceTerminal(client, scope, instance.id, 'unresolved', {
        reason,
        stepKey: step.step_key,
        stepRunId: stepRun.id,
        d6ExecutionId: stepRun.d6_execution_id,
      });
      await appendInstanceEvent(client, scope, instance.id, {
        eventType: 'step.unresolved',
        fromStatus: instance.status,
        toStatus: 'unresolved',
        actorId: WORKER_PRINCIPAL_ID,
        detail: { stepKey: step.step_key, reason },
      });
      await appendAudit(client, {
        ...scope,
        actorUserId: WORKER_PRINCIPAL_ID,
        action: 'workflow.instance.unresolved',
        resourceType: 'workflow_instance',
        resourceId: instance.id,
        correlationId,
        detail: { stepKey: step.step_key, reason, requesterId: instance.requested_by },
      });
      return updated ?? (await getInstance(client, scope, instance.id))!;
    });
  }

  private async complete(
    scope: Scope,
    instance: InstanceRow,
    correlationId: string,
    outcome: Record<string, unknown>,
  ): Promise<InstanceRow> {
    return this.tx(scope, correlationId, async (client) => {
      const updated = await markInstanceTerminal(client, scope, instance.id, 'completed', outcome);
      if (!updated) return (await getInstance(client, scope, instance.id))!;
      await appendInstanceEvent(client, scope, instance.id, {
        eventType: 'instance.completed',
        fromStatus: instance.status,
        toStatus: 'completed',
        actorId: WORKER_PRINCIPAL_ID,
        detail: outcome,
      });
      await appendAudit(client, {
        ...scope,
        actorUserId: WORKER_PRINCIPAL_ID,
        action: 'workflow.instance.completed',
        resourceType: 'workflow_instance',
        resourceId: instance.id,
        correlationId,
        detail: { requesterId: instance.requested_by, definitionId: instance.definition_id },
      });
      return updated;
    });
  }

  private async cancelNow(
    scope: Scope,
    instance: InstanceRow,
    correlationId: string,
  ): Promise<InstanceRow> {
    const running = await this.tx(scope, correlationId, (client) =>
      getStepRunInStatus(client, scope, instance.id, 'running'),
    );
    if (running) {
      return (await this.tx(scope, correlationId, (client) =>
        getInstance(client, scope, instance.id),
      ))!;
    }
    return this.tx(scope, correlationId, async (client) => {
      const updated = await markInstanceTerminal(client, scope, instance.id, 'cancelled', {
        reason: 'cancelled_by_request',
      });
      await appendInstanceEvent(client, scope, instance.id, {
        eventType: 'instance.cancelled',
        fromStatus: instance.status,
        toStatus: 'cancelled',
        actorId: WORKER_PRINCIPAL_ID,
        detail: {},
      });
      await appendAudit(client, {
        ...scope,
        actorUserId: WORKER_PRINCIPAL_ID,
        action: 'workflow.instance.cancelled',
        resourceType: 'workflow_instance',
        resourceId: instance.id,
        correlationId,
        detail: { requesterId: instance.requested_by },
      });
      return updated ?? (await getInstance(client, scope, instance.id))!;
    });
  }

  /** Resume a run waiting on an approved D.6 operation. */
  async resumeApproval(
    scope: Scope,
    instanceId: string,
    correlationId: string,
  ): Promise<InstanceRow> {
    const instance = await this.tx(scope, correlationId, (client) =>
      getInstance(client, scope, instanceId),
    );
    if (!instance) throw notFound();
    if (instance.status !== 'waiting') throw conflict('The workflow is not waiting for approval.');
    if (instance.cancel_requested_at) return this.cancelNow(scope, instance, correlationId);
    const stepRun = await this.tx(scope, correlationId, (client) =>
      getStepRunInStatus(client, scope, instanceId, 'waiting_approval'),
    );
    if (!stepRun?.approval_id) throw conflict('No waiting approval is linked to this workflow.');
    const requester = workflowPrincipal(instance.requested_by);
    const approval = await this.deps.durable.getApproval(
      { principal: requester, scope, correlationId },
      stepRun.approval_id,
    );
    if (approval.status !== 'approved') throw conflict('The approval is not approved.');
    const action = this.action(String(stepRun.input?.actionKey ?? ''));
    if (!action) throw conflict('The approved action is no longer registered.');
    await this.deps.gateway.authorize(
      requester,
      scope,
      action.requiredAction,
      `workflow_step:${action.key}`,
      correlationId,
    );
    const intent = stepRun.input?.operationIntent as unknown as OperationIntent | undefined;
    if (!intent) throw conflict('The approved operation is unavailable.');

    // Material change detection: the approval is bound to the resource version
    // at request time; a changed target invalidates it before admission.
    if (intent.resourceType === 'crm_record' && typeof intent.resourceId === 'string') {
      try {
        const current = await this.deps.crm?.getRecord(
          { principal: requester, scope, correlationId },
          intent.resourceId,
        );
        if (!current || current.record.updated_at.toISOString() !== intent.resourceVersion) {
          throw conflict('The target resource changed since the approval was requested.');
        }
      } catch (error) {
        if (error instanceof AppError) throw error;
        throw conflict('The target resource could not be revalidated.');
      }
    }

    const execution = await this.deps.durable.initiateExecution(
      { scope, correlationId },
      {
        operation: intent,
        idempotencyKey: `workflow-approval-execution:${stepRun.id}`,
        approvalId: stepRun.approval_id,
      },
    );
    await this.deps.durable.transitionExecution({ scope, correlationId }, execution.id, {
      toStatus: 'queued',
    });
    const claimed = await this.deps.durable.claimExecutionById(
      { scope, correlationId },
      execution.id,
      'workflow-engine',
      WORKFLOW_LEASE_SECONDS,
    );
    if (!claimed?.lease_token) throw conflict('The approved execution could not be claimed.');

    try {
      const parameters = toRecord(intent.parameters);
      const clean = { ...parameters };
      delete clean.workflowId;
      delete clean.workflowVersion;
      delete clean.workflowVersionId;
      delete clean.stepKey;
      delete clean.stepRunId;
      delete clean.actionKey;
      delete clean.requestedBy;
      const input = parseActionInput(action, clean);
      const result = await this.invokeHandler(action, input, requester, scope, correlationId);
      validateActionOutput(action, result);
      await this.deps.durable.transitionExecution({ scope, correlationId }, execution.id, {
        toStatus: 'completed',
        leaseToken: claimed.lease_token,
        outcome: { action: action.key },
      });
      await this.completeStep(
        scope,
        instance,
        { step_key: stepRun.step_key, position: stepRun.position, action_key: action.key },
        stepRun,
        correlationId,
        { output: toRecord(result), executionId: execution.id },
      );
      return this.runInstance(scope, instanceId, correlationId);
    } catch (error) {
      if (classifyFailure(error) === 'transient') {
        return this.unresolve(
          scope,
          instance,
          { step_key: stepRun.step_key },
          stepRun,
          correlationId,
          'approved_action_outcome_uncertain',
        );
      }
      await this.deps.durable.transitionExecution({ scope, correlationId }, execution.id, {
        toStatus: 'failed',
        failureClass: 'permanent',
        leaseToken: claimed.lease_token,
        reason: 'Approved workflow action failed.',
      });
      return this.failStep(
        scope,
        instance,
        { step_key: stepRun.step_key, action_key: action.key },
        correlationId,
        'approved_action_failed',
        'permanent',
        stepRun,
      );
    }
  }

  /** Recover expired worker leases without ever retrying an uncertain effect. */
  async recoverExpired(scope: Scope, correlationId: string): Promise<InstanceRow[]> {
    const rows = await this.tx(scope, correlationId, async (client) => {
      const result = await client.query<InstanceRow>(
        `SELECT * FROM workflow_instance
         WHERE organization_id = $1 AND workspace_id = $2 AND status = 'running'
           AND lease_expires_at IS NOT NULL AND lease_expires_at <= now()
         ORDER BY lease_expires_at, id FOR UPDATE SKIP LOCKED LIMIT 20`,
        [scope.organizationId, scope.workspaceId],
      );
      return result.rows;
    });
    const recovered: InstanceRow[] = [];
    for (const instance of rows) {
      const running = await this.tx(scope, correlationId, (client) =>
        getStepRunInStatus(client, scope, instance.id, 'running'),
      );
      const updated = await this.tx(scope, correlationId, async (client) => {
        const row = await recoverExpiredInstance(
          client,
          scope,
          instance.id,
          running ? 'unresolved' : 'retrying',
        );
        if (!row) return null;
        if (running) {
          await updateStepRun(client, scope, running.id, {
            status: 'unknown',
            errorCode: 'worker_lease_expired',
            failureClass: 'transient',
            clearLease: true,
          });
        }
        await appendInstanceEvent(client, scope, instance.id, {
          eventType: running ? 'instance.unresolved' : 'instance.recovered',
          fromStatus: 'running',
          toStatus: row.status,
          actorId: WORKER_PRINCIPAL_ID,
          detail: { reason: 'worker_lease_expired', stepRunId: running?.id ?? null },
        });
        await appendAudit(client, {
          ...scope,
          actorUserId: WORKER_PRINCIPAL_ID,
          action: running ? 'workflow.instance.unresolved' : 'workflow.instance.recovered',
          resourceType: 'workflow_instance',
          resourceId: instance.id,
          correlationId,
          detail: { reason: 'worker_lease_expired', requesterId: instance.requested_by },
        });
        return row;
      });
      if (updated) recovered.push(updated);
    }
    return recovered;
  }

  /** Process the next due instance, if any. */
  async processDue(scope: Scope, correlationId: string): Promise<InstanceRow | null> {
    const claimed = await this.tx(scope, correlationId, (client) =>
      claimDueInstance(client, scope, 'workflow-engine', WORKFLOW_LEASE_SECONDS),
    );
    if (!claimed) return null;
    return this.drive(scope, claimed, correlationId);
  }
}
