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
import {
  approvalBindingReference,
  buildCanonicalOperation,
  executionBindingReference,
  operationFingerprint,
  type CanonicalOperation,
  type OperationIntent,
} from './fingerprint.js';
import {
  claimExecution,
  claimExecutionById,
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
  getApprovalByKey,
  getExecution,
  getExecutionByKey,
  insertApproval,
  insertExecution,
  insertReconciliation,
  listApprovals,
  listExecutions,
  listTransitions,
  markOutboxPublished,
  receiveInbox,
  recoverExpiredExecutions,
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

/** D.6 infrastructure default for server-owned approval expiry; not a product numeric decision. */
export const APPROVAL_LIFETIME_MS = 60 * 60 * 1000;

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

function assertExecutionMatch(
  execution: ExecutionRow,
  fingerprint: string,
  approvalId: string | null,
  requesterId: string,
): void {
  if (execution.operation_fingerprint !== fingerprint) {
    throw conflict('Idempotency key is bound to a different operation.');
  }
  if ((execution.approval_id ?? null) !== approvalId) {
    throw conflict('Idempotency key is bound to a different approval.');
  }
  if (execution.requested_by !== requesterId) {
    throw conflict('Idempotency key is bound to a different requesting principal.');
  }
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
    input: {
      operation: OperationIntent;
      idempotencyKey: string;
      reason?: string | undefined;
    },
  ): Promise<ApprovalRow> {
    const decision = await this.human(ctx, 'approval.request', 'wf_approval');
    const scope = requireScope(ctx);
    const requesterId = ctx.principal?.userId ?? '';
    const expiresAt = new Date(Date.now() + APPROVAL_LIFETIME_MS).toISOString();
    const canonical = buildCanonicalOperation(input.operation, {
      principalId: requesterId,
      tenantId: scope.organizationId,
      workspaceId: scope.workspaceId,
      decisionReference: approvalBindingReference(input.idempotencyKey),
      expiresAt,
    });
    const fingerprint = operationFingerprint(canonical);
    return this.database.withTenant(
      scope.organizationId,
      clientContext(ctx, requesterId),
      async (client) => {
        let approval = await insertApproval(client, scope, {
          requestedBy: requesterId,
          delegation: { decisionReference: decision.reference, scopedDecision: decision },
          operationType: input.operation.operationType,
          fingerprint,
          fingerprintInput: canonical as unknown as Record<string, unknown>,
          resourceType: input.operation.resourceType,
          resourceId: input.operation.resourceId,
          resourceVersion: input.operation.resourceVersion,
          decisionReference: decision.reference,
          expiresAt,
          idempotencyKey: input.idempotencyKey,
        });
        if (!approval) {
          approval = await getApprovalByKey(client, scope, input.idempotencyKey);
          if (!approval) throw conflict('Approval idempotency conflict.');
          if (approval.requested_by !== requesterId) {
            throw conflict('Idempotency key is bound to a different requesting principal.');
          }
          const replay = buildCanonicalOperation(input.operation, {
            principalId: approval.requested_by,
            tenantId: scope.organizationId,
            workspaceId: scope.workspaceId,
            decisionReference: approvalBindingReference(approval.idempotency_key),
            expiresAt: approval.expires_at.toISOString(),
          });
          if (approval.operation_fingerprint !== operationFingerprint(replay)) {
            throw conflict('Idempotency key is bound to a different operation.');
          }
          return approval;
        }
        await writeAudit(
          client,
          ctx,
          requesterId,
          'approval.requested',
          'wf_approval',
          approval.id,
          decision.reference,
          {
            operationType: input.operation.operationType,
            fingerprint,
            reason: input.reason ?? null,
            requesterId,
            gatewayDecisionReference: decision.reference,
          },
        );
        return approval;
      },
    );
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
            requesterId: updated.requested_by,
          },
        );
        return updated;
      },
    );
  }

  async initiateExecution(
    ctx: D6Context,
    input: {
      operation: OperationIntent;
      idempotencyKey: string;
      approvalId?: string | undefined;
    },
  ): Promise<ExecutionRow> {
    if (ctx.principal) await this.human(ctx, 'execution.manage', 'wf_execution');
    const auth = await this.worker(ctx, 'execution.manage');
    const scope = requireScope(ctx);
    return this.database.withTenant(
      scope.organizationId,
      clientContext(ctx, WORKER_PRINCIPAL_ID),
      async (client) => {
        // 1. Resolve the authoritative operation fingerprint from server-owned context.
        const approval = input.approvalId
          ? await getApproval(client, scope, input.approvalId)
          : null;
        if (input.approvalId && !approval) throw notFound();
        const canonical: CanonicalOperation = approval
          ? buildCanonicalOperation(input.operation, {
              principalId: approval.requested_by,
              tenantId: scope.organizationId,
              workspaceId: scope.workspaceId,
              decisionReference: approvalBindingReference(approval.idempotency_key),
              expiresAt: approval.expires_at.toISOString(),
            })
          : buildCanonicalOperation(input.operation, {
              principalId: ctx.principal?.userId ?? WORKER_PRINCIPAL_ID,
              tenantId: scope.organizationId,
              workspaceId: scope.workspaceId,
              decisionReference: executionBindingReference(input.idempotencyKey),
            });
        const fingerprint = operationFingerprint(canonical);
        const approvalId = approval?.id ?? null;

        // 2. Idempotency lookup precedes consumption: a replay of a completed
        //    approved initiation returns the original execution.
        const existing = await getExecutionByKey(client, scope, input.idempotencyKey);
        if (existing) {
          assertExecutionMatch(existing, fingerprint, approvalId, canonical.principalId);
          return existing;
        }

        // 3. Only a genuinely new request may consume the approval, atomically.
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
          if (!consumed) {
            // A concurrent identical request may have committed first; surface
            // its execution rather than creating a duplicate business effect.
            const winner = await getExecutionByKey(client, scope, input.idempotencyKey);
            if (winner) {
              assertExecutionMatch(winner, fingerprint, approval.id, canonical.principalId);
              return winner;
            }
            throw conflict('Approval has already been consumed.');
          }
        }

        // 4. Insert execution and durable outbox event in the same transaction.
        let execution = await insertExecution(client, scope, {
          requestedBy: canonical.principalId,
          principalId: canonical.principalId,
          operationType: input.operation.operationType,
          fingerprint,
          fingerprintInput: canonical as unknown as Record<string, unknown>,
          idempotencyKey: input.idempotencyKey,
          approvalId,
          status: approval ? 'approved' : 'created',
        });
        if (!execution) {
          execution = await getExecutionByKey(client, scope, input.idempotencyKey);
          if (!execution) throw conflict('Execution idempotency conflict.');
          assertExecutionMatch(execution, fingerprint, approvalId, canonical.principalId);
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
          canonical.principalId,
          'execution.created',
          'wf_execution',
          execution.id,
          auth.reference,
          {
            operationType: input.operation.operationType,
            fingerprint,
            approvalId,
            requesterId: canonical.principalId,
            executorId: null,
            approvalDecisionReference: approval?.auth_decision_reference ?? null,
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
      leaseToken?: string | undefined;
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
        const before = await getExecution(client, scope, id);
        if (!before) throw notFound();
        if (!TRANSITIONS[before.status].includes(input.toStatus)) {
          throw conflict(`Illegal execution transition ${before.status} -> ${input.toStatus}.`);
        }
        if (TERMINAL_STATUSES.includes(before.status)) {
          throw conflict('Execution is already terminal.');
        }
        if (before.status === 'running') {
          if (
            !input.leaseToken ||
            before.lease_token !== input.leaseToken ||
            !before.lease_expires_at ||
            before.lease_expires_at.getTime() <= Date.now()
          ) {
            throw conflict('A valid, unexpired execution lease token is required.');
          }
        }
        const updated = await transitionExecution(
          client,
          scope,
          id,
          input.toStatus,
          [before.status],
          WORKER_PRINCIPAL_ID,
          input.reason ?? null,
          input.failureClass ?? null,
          input.outcome ?? null,
          { enforce: true, token: input.leaseToken ?? null },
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
            from: updated.from_status ?? before.status,
            to: input.toStatus,
            failureClass: input.failureClass ?? null,
            requesterId: before.requested_by,
            executorId: before.executor_id ?? WORKER_PRINCIPAL_ID,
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
          { enforce: false, token: undefined },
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
          { requesterId: execution.requested_by, executorId: execution.executor_id ?? null },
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
    const auth = await this.worker(ctx, 'execution.manage');
    const scope = requireScope(ctx);
    return this.database.withTenant(
      scope.organizationId,
      clientContext(ctx, WORKER_PRINCIPAL_ID),
      async (client) => {
        const row = await claimExecution(client, scope, leaseOwner, leaseSeconds);
        if (row) {
          await writeAudit(
            client,
            ctx,
            WORKER_PRINCIPAL_ID,
            'execution.claimed',
            'wf_execution',
            row.id,
            auth.reference,
            {
              from: row.from_status ?? null,
              to: 'running',
              requesterId: row.requested_by,
              executorId: WORKER_PRINCIPAL_ID,
              leaseOwner,
              leaseToken: row.lease_token,
            },
          );
        }
        return row;
      },
    );
  }

  /** Explicit recovery; never retries an uncertain external operation. */
  async recoverExpiredExecutions(ctx: D6Context, limit = 10): Promise<ExecutionRow[]> {
    const auth = await this.worker(ctx, 'execution.manage');
    const scope = requireScope(ctx);
    return this.database.withTenant(
      scope.organizationId,
      clientContext(ctx, WORKER_PRINCIPAL_ID),
      async (client) => {
        const rows = await recoverExpiredExecutions(client, scope, WORKER_PRINCIPAL_ID, limit);
        for (const row of rows) {
          await enqueueOutbox(client, scope, {
            aggregateType: 'execution',
            aggregateId: row.id,
            eventType: 'execution.unknown',
            eventId: `execution:${row.id}:recovered:${row.attempt}`,
            payload: { executionId: row.id, status: 'unknown', reason: 'lease_expired' },
          });
          await writeAudit(
            client,
            ctx,
            WORKER_PRINCIPAL_ID,
            'execution.recovered',
            'wf_execution',
            row.id,
            auth.reference,
            {
              from: 'running',
              to: 'unknown',
              reason: 'lease_expired',
              requesterId: row.requested_by,
              executorId: WORKER_PRINCIPAL_ID,
            },
          );
        }
        return rows;
      },
    );
  }

  /** Targeted worker claim for a caller that already holds a specific execution id. */
  async claimExecutionById(
    ctx: D6Context,
    id: string,
    leaseOwner: string,
    leaseSeconds: number,
  ): Promise<ExecutionRow | null> {
    const auth = await this.worker(ctx, 'execution.manage');
    const scope = requireScope(ctx);
    return this.database.withTenant(
      scope.organizationId,
      clientContext(ctx, WORKER_PRINCIPAL_ID),
      async (client) => {
        const row = await claimExecutionById(client, scope, id, leaseOwner, leaseSeconds);
        if (row) {
          await writeAudit(
            client,
            ctx,
            WORKER_PRINCIPAL_ID,
            'execution.claimed',
            'wf_execution',
            row.id,
            auth.reference,
            {
              from: row.from_status ?? null,
              to: 'running',
              requesterId: row.requested_by,
              executorId: WORKER_PRINCIPAL_ID,
              leaseOwner,
              leaseToken: row.lease_token,
              targeted: true,
            },
          );
        }
        return row;
      },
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

  async markPublished(ctx: D6Context, id: string, leaseToken: string): Promise<void> {
    await this.worker(ctx, 'durable.manage');
    const scope = requireScope(ctx);
    const ok = await this.database.withTenant(
      scope.organizationId,
      clientContext(ctx, WORKER_PRINCIPAL_ID),
      (client) => markOutboxPublished(client, id, leaseToken),
    );
    if (!ok) throw conflict('Outbox lease is stale; acknowledgement rejected.');
  }

  async failPublish(ctx: D6Context, id: string, leaseToken: string, error: string): Promise<void> {
    await this.worker(ctx, 'durable.manage');
    const scope = requireScope(ctx);
    const ok = await this.database.withTenant(
      scope.organizationId,
      clientContext(ctx, WORKER_PRINCIPAL_ID),
      (client) => failOutbox(client, id, leaseToken, error),
    );
    if (!ok) throw conflict('Outbox lease is stale; failure report rejected.');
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

  async completeInbox(ctx: D6Context, id: string, leaseToken: string): Promise<void> {
    await this.worker(ctx, 'durable.manage');
    const scope = requireScope(ctx);
    const ok = await this.database.withTenant(
      scope.organizationId,
      clientContext(ctx, WORKER_PRINCIPAL_ID),
      (client) => completeInbox(client, id, leaseToken),
    );
    if (!ok) throw conflict('Inbox lease is stale; completion rejected.');
  }

  async failInbox(ctx: D6Context, id: string, leaseToken: string, error: string): Promise<void> {
    await this.worker(ctx, 'durable.manage');
    const scope = requireScope(ctx);
    const ok = await this.database.withTenant(
      scope.organizationId,
      clientContext(ctx, WORKER_PRINCIPAL_ID),
      (client) => failInbox(client, id, leaseToken, error),
    );
    if (!ok) throw conflict('Inbox lease is stale; failure report rejected.');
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
        await writeAudit(
          client,
          ctx,
          actorId,
          'execution.reconciled',
          'wf_reconciliation',
          executionId,
          `reconciliation:${id}`,
          { resolution, executionId },
        );
        return resolved;
      },
    );
  }
}

export { OPERATION_ACTIONS, TRANSITIONS };
