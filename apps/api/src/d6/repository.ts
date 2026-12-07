import type { Queryable } from '../db/database.js';
import { WORKER_PRINCIPAL_ID } from '../identity/principal.js';

export interface Scope {
  organizationId: string;
  workspaceId: string;
}

export type ApprovalStatus =
  'pending' | 'approved' | 'rejected' | 'expired' | 'consumed' | 'cancelled';
export type ExecutionStatus =
  | 'created'
  | 'awaiting_approval'
  | 'approved'
  | 'queued'
  | 'running'
  | 'completed'
  | 'failed'
  | 'cancelled'
  | 'cancel_requested'
  | 'unknown'
  | 'dead_letter';

export interface ApprovalRow {
  id: string;
  requested_by: string;
  operation_type: string;
  operation_fingerprint: string;
  fingerprint_input: Record<string, unknown>;
  resource_type: string;
  resource_id: string;
  resource_version: string;
  auth_decision_reference: string | null;
  expires_at: Date;
  status: ApprovalStatus;
  decision_by: string | null;
  decision_reason: string | null;
  decided_at: Date | null;
  execution_token: string | null;
  consumed_at: Date | null;
  idempotency_key: string;
  created_at: Date;
}

export interface ExecutionRow {
  id: string;
  organization_id: string;
  workspace_id: string;
  principal_id: string;
  requested_by: string;
  executor_id: string | null;
  operation_type: string;
  operation_fingerprint: string;
  fingerprint_input: Record<string, unknown>;
  idempotency_key: string;
  approval_id: string | null;
  status: ExecutionStatus;
  failure_class: 'transient' | 'permanent' | null;
  attempt: number;
  lease_owner: string | null;
  lease_token: string | null;
  lease_expires_at: Date | null;
  last_error: string | null;
  outcome: Record<string, unknown> | null;
  from_status?: ExecutionStatus;
  created_at: Date;
  updated_at: Date;
  started_at: Date | null;
  completed_at: Date | null;
}

export interface OutboxRow {
  id: string;
  event_id: string;
  event_type: string;
  aggregate_type: string;
  aggregate_id: string;
  payload: Record<string, unknown>;
  status: 'pending' | 'claimed' | 'published' | 'dead_letter';
  attempts: number;
  lease_owner: string | null;
  lease_token: string | null;
  lease_expires_at: Date | null;
  published_at: Date | null;
  created_at: Date;
}

export interface InboxRow {
  id: string;
  event_id: string;
  consumer: string;
  execution_id: string | null;
  payload: Record<string, unknown>;
  status: 'received' | 'processing' | 'completed' | 'failed' | 'dead_letter';
  attempts: number;
  lease_owner: string | null;
  lease_token: string | null;
  lease_expires_at: Date | null;
  completed_at: Date | null;
}

export interface ReconciliationRow {
  id: string;
  execution_id: string;
  reason: string;
  status: 'unknown' | 'reconciled' | 'needs_review';
  external_key: string | null;
  detail: Record<string, unknown>;
  resolved_by: string | null;
  resolved_at: Date | null;
}

export async function insertApproval(
  client: Queryable,
  scope: Scope,
  input: {
    requestedBy: string;
    delegation: Record<string, unknown>;
    operationType: string;
    fingerprint: string;
    fingerprintInput: Record<string, unknown>;
    resourceType: string;
    resourceId: string;
    resourceVersion: string;
    decisionReference: string | null;
    expiresAt: string;
    idempotencyKey: string;
  },
): Promise<ApprovalRow | null> {
  const result = await client.query<ApprovalRow>(
    `INSERT INTO wf_approval (
       organization_id, workspace_id, requested_by, delegation, operation_type,
       operation_fingerprint, fingerprint_input, resource_type, resource_id,
       resource_version, auth_decision_reference, expires_at, idempotency_key, execution_token
     ) VALUES ($1,$2,$3,$4::jsonb,$5,$6,$7::jsonb,$8,$9,$10,$11,$12,$13,gen_random_uuid())
     ON CONFLICT (organization_id, workspace_id, idempotency_key) DO NOTHING
     RETURNING *`,
    [
      scope.organizationId,
      scope.workspaceId,
      input.requestedBy,
      JSON.stringify(input.delegation),
      input.operationType,
      input.fingerprint,
      JSON.stringify(input.fingerprintInput),
      input.resourceType,
      input.resourceId,
      input.resourceVersion,
      input.decisionReference,
      input.expiresAt,
      input.idempotencyKey,
    ],
  );
  return result.rows[0] ?? null;
}

export async function getApproval(
  client: Queryable,
  scope: Scope,
  id: string,
): Promise<ApprovalRow | null> {
  const result = await client.query<ApprovalRow>(
    `SELECT * FROM wf_approval
     WHERE organization_id = $1 AND workspace_id = $2 AND id = $3`,
    [scope.organizationId, scope.workspaceId, id],
  );
  return result.rows[0] ?? null;
}

export async function getApprovalByKey(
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

export async function listApprovals(
  client: Queryable,
  scope: Scope,
  limit: number,
): Promise<ApprovalRow[]> {
  const result = await client.query<ApprovalRow>(
    `SELECT * FROM wf_approval WHERE organization_id = $1 AND workspace_id = $2
     ORDER BY created_at DESC, id DESC LIMIT $3`,
    [scope.organizationId, scope.workspaceId, limit],
  );
  return result.rows;
}

export async function decideApproval(
  client: Queryable,
  scope: Scope,
  id: string,
  decision: 'approved' | 'rejected',
  decidedBy: string,
  reason: string | null,
): Promise<ApprovalRow | null> {
  const status = decision === 'approved' ? 'approved' : 'rejected';
  const result = await client.query<ApprovalRow>(
    `UPDATE wf_approval SET status = $3, decision_by = $4, decision_reason = $5,
       decided_at = now(), updated_at = now()
     WHERE organization_id = $1 AND workspace_id = $2 AND id = $6
       AND status = 'pending' AND now() <= expires_at
     RETURNING *`,
    [scope.organizationId, scope.workspaceId, status, decidedBy, reason, id],
  );
  return result.rows[0] ?? null;
}

export async function consumeApproval(
  client: Queryable,
  scope: Scope,
  token: string,
): Promise<ApprovalRow | null> {
  const result = await client.query<ApprovalRow>(
    `UPDATE wf_approval SET status = 'consumed', consumed_at = now(), updated_at = now()
     WHERE organization_id = $1 AND workspace_id = $2 AND execution_token = $3
       AND status = 'approved' AND now() <= expires_at
     RETURNING *`,
    [scope.organizationId, scope.workspaceId, token],
  );
  return result.rows[0] ?? null;
}

export async function expireApprovals(client: Queryable): Promise<number> {
  const result = await client.query(
    `UPDATE wf_approval SET status = 'expired', updated_at = now()
     WHERE status = 'pending' AND expires_at <= now()`,
  );
  return result.rowCount ?? 0;
}

export async function insertExecution(
  client: Queryable,
  scope: Scope,
  input: {
    requestedBy: string;
    principalId: string;
    operationType: string;
    fingerprint: string;
    fingerprintInput: Record<string, unknown>;
    idempotencyKey: string;
    approvalId: string | null;
    status: ExecutionStatus;
  },
): Promise<ExecutionRow | null> {
  const result = await client.query<ExecutionRow>(
    `INSERT INTO wf_execution (
       organization_id, workspace_id, principal_id, requested_by, operation_type,
       operation_fingerprint, fingerprint_input, idempotency_key, approval_id, status
     ) VALUES ($1,$2,$3,$4,$5,$6,$7::jsonb,$8,$9,$10)
     ON CONFLICT (organization_id, workspace_id, idempotency_key) DO NOTHING
     RETURNING *`,
    [
      scope.organizationId,
      scope.workspaceId,
      input.principalId,
      input.requestedBy,
      input.operationType,
      input.fingerprint,
      JSON.stringify(input.fingerprintInput),
      input.idempotencyKey,
      input.approvalId,
      input.status,
    ],
  );
  return result.rows[0] ?? null;
}

export async function getExecution(
  client: Queryable,
  scope: Scope,
  id: string,
): Promise<ExecutionRow | null> {
  const result = await client.query<ExecutionRow>(
    `SELECT * FROM wf_execution WHERE organization_id = $1 AND workspace_id = $2 AND id = $3`,
    [scope.organizationId, scope.workspaceId, id],
  );
  return result.rows[0] ?? null;
}

export async function getExecutionByKey(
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

export async function listExecutions(
  client: Queryable,
  scope: Scope,
  limit: number,
): Promise<ExecutionRow[]> {
  const result = await client.query<ExecutionRow>(
    `SELECT * FROM wf_execution WHERE organization_id = $1 AND workspace_id = $2
     ORDER BY created_at DESC, id DESC LIMIT $3`,
    [scope.organizationId, scope.workspaceId, limit],
  );
  return result.rows;
}

export const TERMINAL_STATUSES: readonly ExecutionStatus[] = [
  'completed',
  'failed',
  'cancelled',
  'dead_letter',
];

/**
 * Worker fencing for a transition out of `running`. `enforce` distinguishes a
 * worker transition (must present a live token) from human cancellation, which
 * deliberately has no worker lease.
 */
export interface WorkerLeaseGuard {
  enforce: boolean;
  token: string | null | undefined;
}

/**
 * Atomic update + history. The previous status is captured by a locked CTE in
 * the same statement, so the recorded transition cannot drift from the update.
 * When a worker transitions out of `running`, the UPDATE itself verifies the
 * exact lease token and an unexpired lease in PostgreSQL time — not in the
 * service layer — so a lease that expires or is superseded after the service
 * check cannot mutate the execution.
 */
export async function transitionExecution(
  client: Queryable,
  scope: Scope,
  id: string,
  to: ExecutionStatus,
  expected: ExecutionStatus[] | null,
  actorId: string,
  reason: string | null,
  failureClass: 'transient' | 'permanent' | null,
  outcome: Record<string, unknown> | null,
  workerLease: WorkerLeaseGuard = { enforce: false, token: undefined },
): Promise<ExecutionRow | null> {
  const result = await client.query<ExecutionRow>(
    `WITH current AS (
       SELECT id, status AS from_status
       FROM wf_execution
       WHERE organization_id = $1 AND workspace_id = $2 AND id = $3
         AND (cardinality($4::text[]) = 0 OR status = ANY($4::text[]))
       FOR UPDATE
     ),
     updated AS (
       UPDATE wf_execution e
       SET status = $5,
           failure_class = $6,
           outcome = COALESCE($7::jsonb, e.outcome),
           last_error = COALESCE($8, e.last_error),
           updated_at = now(),
           started_at = CASE WHEN $5 = 'running' AND e.started_at IS NULL THEN now() ELSE e.started_at END,
           completed_at = CASE WHEN $5 IN ('completed','failed','cancelled','dead_letter') THEN now() ELSE e.completed_at END,
           lease_owner = CASE WHEN $5 IN ('completed','failed','cancelled','dead_letter','unknown') THEN NULL ELSE e.lease_owner END,
           lease_token = CASE WHEN $5 IN ('completed','failed','cancelled','dead_letter','unknown') THEN NULL ELSE e.lease_token END,
           lease_expires_at = CASE WHEN $5 IN ('completed','failed','cancelled','dead_letter','unknown') THEN NULL ELSE e.lease_expires_at END
       FROM current c
       WHERE e.id = c.id
         AND (
           NOT $10::boolean
           OR c.from_status <> 'running'
           OR (
             $11::text IS NOT NULL
             AND e.lease_token::text = $11::text
             AND e.lease_expires_at > now()
           )
         )
       RETURNING e.*, c.from_status
     ),
     history AS (
       INSERT INTO wf_execution_transition
         (organization_id, workspace_id, execution_id, from_status, to_status, actor_id, reason, detail)
       SELECT $1, $2, id, from_status, $5, $9::uuid, $8, jsonb_build_object('failureClass', $6)
       FROM updated
       RETURNING id
     )
     SELECT * FROM updated`,
    [
      scope.organizationId,
      scope.workspaceId,
      id,
      expected ?? [],
      to,
      failureClass,
      outcome ? JSON.stringify(outcome) : null,
      reason,
      actorId,
      workerLease.enforce,
      workerLease.token ?? null,
    ],
  );
  return result.rows[0] ?? null;
}

export async function listTransitions(
  client: Queryable,
  scope: Scope,
  executionId: string,
): Promise<Array<{ from_status: string; to_status: string; actor_id: string; created_at: Date }>> {
  const result = await client.query(
    `SELECT from_status, to_status, actor_id, created_at FROM wf_execution_transition
     WHERE organization_id = $1 AND workspace_id = $2 AND execution_id = $3
     ORDER BY created_at, id`,
    [scope.organizationId, scope.workspaceId, executionId],
  );
  return result.rows;
}

/** Claim with an atomic, unique lease token and the real previous status. */
export async function claimExecution(
  client: Queryable,
  scope: Scope,
  leaseOwner: string,
  leaseSeconds: number,
): Promise<ExecutionRow | null> {
  const result = await client.query<ExecutionRow>(
    `WITH candidate AS (
       SELECT id, status AS from_status
       FROM wf_execution
       WHERE organization_id = $1 AND workspace_id = $2
         AND status IN ('queued','approved')
         AND (lease_expires_at IS NULL OR lease_expires_at <= now())
       ORDER BY created_at, id
       FOR UPDATE SKIP LOCKED LIMIT 1
     ),
     claimed AS (
       UPDATE wf_execution e
       SET status = 'running',
           lease_owner = $3,
           lease_token = gen_random_uuid(),
           lease_expires_at = now() + ($4 * interval '1 second'),
           attempt = e.attempt + 1,
           executor_id = $5::uuid,
           started_at = COALESCE(e.started_at, now()),
           updated_at = now()
       FROM candidate c
       WHERE e.id = c.id
       RETURNING e.*, c.from_status
     ),
     history AS (
       INSERT INTO wf_execution_transition
         (organization_id, workspace_id, execution_id, from_status, to_status, actor_id, reason, detail)
       SELECT $1, $2, id, from_status, 'running', $5::uuid, NULL,
              jsonb_build_object('leaseOwner', $3, 'leaseToken', e.lease_token)
       FROM claimed e
       RETURNING id
     )
     SELECT * FROM claimed`,
    [scope.organizationId, scope.workspaceId, leaseOwner, leaseSeconds, WORKER_PRINCIPAL_ID],
  );
  return result.rows[0] ?? null;
}

/** Targeted claim used when the caller already owns a specific execution id. */
export async function claimExecutionById(
  client: Queryable,
  scope: Scope,
  id: string,
  leaseOwner: string,
  leaseSeconds: number,
): Promise<ExecutionRow | null> {
  const result = await client.query<ExecutionRow>(
    `WITH candidate AS (
       SELECT id, status AS from_status
       FROM wf_execution
       WHERE organization_id = $1 AND workspace_id = $2 AND id = $3
         AND status IN ('queued','approved')
         AND (lease_expires_at IS NULL OR lease_expires_at <= now())
       FOR UPDATE SKIP LOCKED LIMIT 1
     ),
     claimed AS (
       UPDATE wf_execution e
       SET status = 'running', lease_owner = $4, lease_token = gen_random_uuid(),
           lease_expires_at = now() + ($5 * interval '1 second'),
           attempt = e.attempt + 1, updated_at = now()
       FROM candidate c
       WHERE e.id = c.id
       RETURNING e.*, c.from_status
     ),
     history AS (
       INSERT INTO wf_execution_transition
         (organization_id, workspace_id, execution_id, from_status, to_status, actor_id, reason, detail)
       SELECT $1, $2, id, from_status, 'running', $6::uuid, NULL,
              jsonb_build_object('leaseOwner', $4, 'targeted', true)
       FROM claimed
       RETURNING id
     )
     SELECT * FROM claimed`,
    [scope.organizationId, scope.workspaceId, id, leaseOwner, leaseSeconds, WORKER_PRINCIPAL_ID],
  );
  return result.rows[0] ?? null;
}

/**
 * Move expired running executions to UNKNOWN with durable reconciliation and
 * history. Active leases are never selected; duplicate recovery is a no-op.
 */
export async function recoverExpiredExecutions(
  client: Queryable,
  scope: Scope,
  actorId: string,
  limit: number,
): Promise<ExecutionRow[]> {
  const candidates = await client.query<{ id: string }>(
    `SELECT id FROM wf_execution
     WHERE organization_id = $1 AND workspace_id = $2
       AND status = 'running'
       AND lease_expires_at IS NOT NULL
       AND lease_expires_at <= now()
     ORDER BY lease_expires_at, id
     FOR UPDATE SKIP LOCKED LIMIT $3`,
    [scope.organizationId, scope.workspaceId, limit],
  );
  const recovered: ExecutionRow[] = [];
  for (const candidate of candidates.rows) {
    const result = await client.query<ExecutionRow>(
      `WITH updated AS (
         UPDATE wf_execution
         SET status = 'unknown',
             lease_owner = NULL,
             lease_token = NULL,
             lease_expires_at = NULL,
             updated_at = now()
         WHERE organization_id = $1 AND workspace_id = $2 AND id = $3
           AND status = 'running'
           AND lease_expires_at IS NOT NULL AND lease_expires_at <= now()
         RETURNING *
       ),
       history AS (
         INSERT INTO wf_execution_transition
           (organization_id, workspace_id, execution_id, from_status, to_status, actor_id, reason, detail)
         SELECT $1, $2, id, 'running', 'unknown', $4::uuid, 'lease_expired',
                jsonb_build_object('recovery', true)
         FROM updated
         RETURNING id
       ),
       reconciliation AS (
         INSERT INTO wf_reconciliation
           (organization_id, workspace_id, execution_id, reason)
         SELECT $1, $2, id, 'lease_expired' FROM updated
         ON CONFLICT (organization_id, workspace_id, execution_id, reason) DO NOTHING
         RETURNING id
       )
       SELECT * FROM updated`,
      [scope.organizationId, scope.workspaceId, candidate.id, actorId],
    );
    const row = result.rows[0];
    if (row) recovered.push(row);
  }
  return recovered;
}

export async function enqueueOutbox(
  client: Queryable,
  scope: Scope,
  input: {
    aggregateType: string;
    aggregateId: string;
    eventType: string;
    eventId: string;
    payload: Record<string, unknown>;
    availableAt?: string | undefined;
  },
): Promise<OutboxRow | null> {
  const result = await client.query<OutboxRow>(
    `INSERT INTO wf_outbox (
       organization_id, workspace_id, aggregate_type, aggregate_id, event_type, event_id, payload, available_at
     ) VALUES ($1,$2,$3,$4,$5,$6,$7::jsonb,COALESCE($8,now()))
     ON CONFLICT (organization_id, workspace_id, event_id) DO NOTHING RETURNING *`,
    [
      scope.organizationId,
      scope.workspaceId,
      input.aggregateType,
      input.aggregateId,
      input.eventType,
      input.eventId,
      JSON.stringify(input.payload),
      input.availableAt ?? null,
    ],
  );
  return result.rows[0] ?? null;
}

export async function claimOutbox(
  client: Queryable,
  leaseOwner: string,
  leaseSeconds: number,
  limit: number,
  eventTypes?: string[] | null,
): Promise<OutboxRow[]> {
  const result = await client.query<OutboxRow>(
    `UPDATE wf_outbox SET status = 'claimed', lease_owner = $1,
       lease_token = gen_random_uuid(),
       lease_expires_at = now() + ($2 * interval '1 second'), attempts = attempts + 1
     WHERE id IN (
       SELECT id FROM wf_outbox
       WHERE status IN ('pending','claimed')
         AND available_at <= now()
         AND (lease_expires_at IS NULL OR lease_expires_at <= now())
         AND attempts < 5
         AND ($4::text[] IS NULL OR event_type = ANY($4::text[]))
       ORDER BY available_at, id FOR UPDATE SKIP LOCKED LIMIT $3
     ) RETURNING *`,
    [leaseOwner, leaseSeconds, limit, eventTypes ?? null],
  );
  return result.rows;
}

/** Fenced acknowledgement: only the current, unexpired claim owner may mutate. */
export async function markOutboxPublished(
  client: Queryable,
  id: string,
  leaseToken: string,
): Promise<boolean> {
  const result = await client.query(
    `UPDATE wf_outbox SET status = 'published', published_at = now(),
       lease_owner = NULL, lease_token = NULL, lease_expires_at = NULL
     WHERE id = $1 AND lease_token = $2::uuid AND lease_expires_at > now() AND status = 'claimed'`,
    [id, leaseToken],
  );
  return (result.rowCount ?? 0) === 1;
}

export async function failOutbox(
  client: Queryable,
  id: string,
  leaseToken: string,
  error: string,
): Promise<boolean> {
  const result = await client.query(
    `UPDATE wf_outbox SET status = CASE WHEN attempts >= 5 THEN 'dead_letter' ELSE 'pending' END,
       lease_owner = NULL, lease_token = NULL, lease_expires_at = NULL, last_error = $3,
       available_at = now() + (LEAST(attempts, 4) * interval '1 second')
     WHERE id = $1 AND lease_token = $2::uuid AND lease_expires_at > now() AND status = 'claimed'`,
    [id, leaseToken, error],
  );
  return (result.rowCount ?? 0) === 1;
}

export async function receiveInbox(
  client: Queryable,
  scope: Scope,
  input: {
    eventId: string;
    consumer: string;
    executionId: string | null;
    payload: Record<string, unknown>;
  },
): Promise<InboxRow | null> {
  const result = await client.query<InboxRow>(
    `INSERT INTO wf_inbox (organization_id, workspace_id, event_id, consumer, execution_id, payload)
     VALUES ($1,$2,$3,$4,$5,$6::jsonb)
     ON CONFLICT (organization_id, workspace_id, consumer, event_id) DO NOTHING RETURNING *`,
    [
      scope.organizationId,
      scope.workspaceId,
      input.eventId,
      input.consumer,
      input.executionId,
      JSON.stringify(input.payload),
    ],
  );
  return result.rows[0] ?? null;
}

export async function getInbox(
  client: Queryable,
  scope: Scope,
  consumer: string,
  eventId: string,
): Promise<InboxRow | null> {
  const result = await client.query<InboxRow>(
    `SELECT * FROM wf_inbox WHERE organization_id = $1 AND workspace_id = $2
       AND consumer = $3 AND event_id = $4`,
    [scope.organizationId, scope.workspaceId, consumer, eventId],
  );
  return result.rows[0] ?? null;
}

export async function claimInbox(
  client: Queryable,
  scope: Scope,
  consumer: string,
  leaseOwner: string,
  leaseSeconds: number,
): Promise<InboxRow | null> {
  const result = await client.query<InboxRow>(
    `UPDATE wf_inbox SET status = 'processing', lease_owner = $4,
       lease_token = gen_random_uuid(),
       lease_expires_at = now() + ($5 * interval '1 second'), attempts = attempts + 1
     WHERE id = (
       SELECT id FROM wf_inbox
       WHERE organization_id = $1 AND workspace_id = $2 AND consumer = $3
         AND status IN ('received','processing','failed')
         AND attempts < 5 AND (lease_expires_at IS NULL OR lease_expires_at <= now())
       ORDER BY created_at, id FOR UPDATE SKIP LOCKED LIMIT 1
     ) RETURNING *`,
    [scope.organizationId, scope.workspaceId, consumer, leaseOwner, leaseSeconds],
  );
  return result.rows[0] ?? null;
}

export async function completeInbox(
  client: Queryable,
  id: string,
  leaseToken: string,
): Promise<boolean> {
  const result = await client.query(
    `UPDATE wf_inbox SET status = 'completed', completed_at = now(),
       lease_owner = NULL, lease_token = NULL, lease_expires_at = NULL
     WHERE id = $1 AND lease_token = $2::uuid AND lease_expires_at > now() AND status = 'processing'`,
    [id, leaseToken],
  );
  return (result.rowCount ?? 0) === 1;
}

export async function failInbox(
  client: Queryable,
  id: string,
  leaseToken: string,
  error: string,
): Promise<boolean> {
  const result = await client.query(
    `UPDATE wf_inbox SET status = CASE WHEN attempts >= 5 THEN 'dead_letter' ELSE 'failed' END,
       lease_owner = NULL, lease_token = NULL, lease_expires_at = NULL, last_error = $3
     WHERE id = $1 AND lease_token = $2::uuid AND lease_expires_at > now() AND status = 'processing'`,
    [id, leaseToken, error],
  );
  return (result.rowCount ?? 0) === 1;
}

export async function insertReconciliation(
  client: Queryable,
  scope: Scope,
  executionId: string,
  reason: string,
  externalKey: string | null,
): Promise<ReconciliationRow | null> {
  const result = await client.query<ReconciliationRow>(
    `INSERT INTO wf_reconciliation
       (organization_id, workspace_id, execution_id, reason, external_key)
     VALUES ($1,$2,$3,$4,$5)
     ON CONFLICT (organization_id, workspace_id, execution_id, reason) DO NOTHING RETURNING *`,
    [scope.organizationId, scope.workspaceId, executionId, reason, externalKey],
  );
  return result.rows[0] ?? null;
}

export async function resolveReconciliation(
  client: Queryable,
  scope: Scope,
  id: string,
  resolution: 'reconciled' | 'needs_review',
  resolvedBy: string,
  detail: Record<string, unknown>,
): Promise<ReconciliationRow | null> {
  const result = await client.query<ReconciliationRow>(
    `UPDATE wf_reconciliation SET status = $3, resolved_by = $4, resolved_at = now(), detail = $5::jsonb
     WHERE organization_id = $1 AND workspace_id = $2 AND id = $6 AND status = 'unknown' RETURNING *`,
    [scope.organizationId, scope.workspaceId, resolution, resolvedBy, JSON.stringify(detail), id],
  );
  return result.rows[0] ?? null;
}
