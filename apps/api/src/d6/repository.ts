import type { Queryable } from '../db/database.js';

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
  principal_id: string;
  operation_type: string;
  operation_fingerprint: string;
  fingerprint_input: Record<string, unknown>;
  idempotency_key: string;
  approval_id: string | null;
  status: ExecutionStatus;
  failure_class: 'transient' | 'permanent' | null;
  attempt: number;
  lease_owner: string | null;
  lease_expires_at: Date | null;
  last_error: string | null;
  outcome: Record<string, unknown> | null;
  created_at: Date;
  updated_at: Date;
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
  lease_expires_at: Date | null;
  published_at: Date | null;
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
       organization_id, workspace_id, principal_id, operation_type, operation_fingerprint,
       fingerprint_input, idempotency_key, approval_id, status
     ) VALUES ($1,$2,$3,$4,$5,$6::jsonb,$7,$8,$9)
     ON CONFLICT (organization_id, workspace_id, idempotency_key) DO NOTHING
     RETURNING *`,
    [
      scope.organizationId,
      scope.workspaceId,
      input.principalId,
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
): Promise<ExecutionRow | null> {
  const before = await getExecution(client, scope, id);
  const conditions = ['organization_id = $1', 'workspace_id = $2', 'id = $3'];
  const values: unknown[] = [scope.organizationId, scope.workspaceId, id];
  if (expected && expected.length) {
    values.push(expected);
    conditions.push(`status = ANY($${values.length}::text[])`);
  }
  values.push(to, failureClass, outcome ? JSON.stringify(outcome) : null, reason, actorId);
  const result = await client.query<ExecutionRow>(
    `UPDATE wf_execution SET status = $${values.length - 4},
       failure_class = $${values.length - 3},
       outcome = COALESCE($${values.length - 2}::jsonb, outcome),
       last_error = COALESCE($${values.length - 1}, last_error),
       updated_at = now(),
       started_at = CASE WHEN $${values.length - 4} = 'running' AND started_at IS NULL THEN now() ELSE started_at END,
       completed_at = CASE WHEN $${values.length - 4} IN ('completed','failed','cancelled','dead_letter') THEN now() ELSE completed_at END
     WHERE ${conditions.join(' AND ')} RETURNING *`,
    values,
  );
  const row = result.rows[0] ?? null;
  if (row) {
    await client.query(
      `INSERT INTO wf_execution_transition
         (organization_id, workspace_id, execution_id, from_status, to_status, actor_id, reason, detail)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8::jsonb)`,
      [
        scope.organizationId,
        scope.workspaceId,
        id,
        before?.status ?? row.status,
        to,
        actorId,
        reason,
        JSON.stringify({ failureClass }),
      ],
    );
  }
  return row;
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

export async function claimExecution(
  client: Queryable,
  scope: Scope,
  leaseOwner: string,
  leaseSeconds: number,
): Promise<ExecutionRow | null> {
  const result = await client.query<ExecutionRow>(
    `UPDATE wf_execution SET status = 'running', lease_owner = $3,
       lease_expires_at = now() + ($4 * interval '1 second'), attempt = attempt + 1,
       started_at = COALESCE(started_at, now()), updated_at = now()
     WHERE id = (
       SELECT id FROM wf_execution
       WHERE organization_id = $1 AND workspace_id = $2
         AND status IN ('queued','approved')
         AND status <> 'cancel_requested'
         AND (lease_expires_at IS NULL OR lease_expires_at <= now())
       ORDER BY created_at, id FOR UPDATE SKIP LOCKED LIMIT 1
     ) RETURNING *`,
    [scope.organizationId, scope.workspaceId, leaseOwner, leaseSeconds],
  );
  const row = result.rows[0] ?? null;
  if (row) {
    await client.query(
      `INSERT INTO wf_execution_transition
         (organization_id, workspace_id, execution_id, from_status, to_status, actor_id, reason, detail)
       VALUES ($1,$2,$3,'queued','running',$4,NULL,$5::jsonb)`,
      [
        scope.organizationId,
        scope.workspaceId,
        row.id,
        '00000000-0000-0000-0000-000000000001',
        JSON.stringify({ leaseOwner }),
      ],
    );
  }
  return row;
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
): Promise<OutboxRow[]> {
  const result = await client.query<OutboxRow>(
    `UPDATE wf_outbox SET status = 'claimed', lease_owner = $1,
       lease_expires_at = now() + ($2 * interval '1 second'), attempts = attempts + 1
     WHERE id IN (
       SELECT id FROM wf_outbox
       WHERE status IN ('pending','claimed')
         AND available_at <= now()
         AND (lease_expires_at IS NULL OR lease_expires_at <= now())
         AND attempts < 5
       ORDER BY available_at, id FOR UPDATE SKIP LOCKED LIMIT $3
     ) RETURNING *`,
    [leaseOwner, leaseSeconds, limit],
  );
  return result.rows;
}

export async function markOutboxPublished(client: Queryable, id: string): Promise<void> {
  await client.query(
    `UPDATE wf_outbox SET status = 'published', published_at = now(), lease_owner = NULL, lease_expires_at = NULL
     WHERE id = $1`,
    [id],
  );
}

export async function failOutbox(client: Queryable, id: string, error: string): Promise<void> {
  await client.query(
    `UPDATE wf_outbox SET status = CASE WHEN attempts >= 5 THEN 'dead_letter' ELSE 'pending' END,
       lease_owner = NULL, lease_expires_at = NULL, last_error = $2,
       available_at = now() + (LEAST(attempts, 4) * interval '1 second')
     WHERE id = $1`,
    [id, error],
  );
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

export async function completeInbox(client: Queryable, id: string): Promise<void> {
  await client.query(
    `UPDATE wf_inbox SET status = 'completed', completed_at = now(), lease_owner = NULL,
       lease_expires_at = NULL WHERE id = $1`,
    [id],
  );
}

export async function failInbox(client: Queryable, id: string, error: string): Promise<void> {
  await client.query(
    `UPDATE wf_inbox SET status = CASE WHEN attempts >= 5 THEN 'dead_letter' ELSE 'failed' END,
       lease_owner = NULL, lease_expires_at = NULL, last_error = $2 WHERE id = $1`,
    [id, error],
  );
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
