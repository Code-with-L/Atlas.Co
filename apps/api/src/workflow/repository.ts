import type { Queryable } from '../db/database.js';

export interface Scope {
  organizationId: string;
  workspaceId: string;
}

export type InstanceStatus =
  | 'created'
  | 'running'
  | 'waiting'
  | 'retrying'
  | 'cancel_requested'
  | 'completed'
  | 'cancelled'
  | 'failed'
  | 'dead_letter'
  | 'unresolved';

export type StepRunStatus =
  | 'pending'
  | 'running'
  | 'waiting_approval'
  | 'completed'
  | 'failed'
  | 'retrying'
  | 'skipped'
  | 'cancelled'
  | 'dead_letter'
  | 'unknown';

export type TriggerType = 'manual' | 'record_event' | 'schedule' | 'internal_event';
export type StepType = 'action' | 'condition' | 'approval' | 'stop';

export interface DefinitionRow {
  id: string;
  organization_id: string;
  workspace_id: string;
  name: string;
  description: string;
  enabled: boolean;
  created_by: string;
  created_at: Date;
  updated_at: Date;
}

export interface VersionRow {
  id: string;
  organization_id: string;
  workspace_id: string;
  definition_id: string;
  version: number;
  state: 'draft' | 'published';
  trigger_type: TriggerType;
  trigger_config: Record<string, unknown>;
  checksum: string | null;
  created_by: string;
  created_at: Date;
  published_by: string | null;
  published_at: Date | null;
}

export interface StepRow {
  id: string;
  organization_id: string;
  workspace_id: string;
  version_id: string;
  step_key: string;
  position: number;
  step_type: StepType;
  action_key: string | null;
  config: Record<string, unknown>;
  condition: Record<string, unknown> | null;
  created_at: Date;
}

export interface InstanceRow {
  id: string;
  organization_id: string;
  workspace_id: string;
  definition_id: string;
  version_id: string;
  trigger_type: TriggerType;
  trigger_event_id: string;
  trigger_payload: Record<string, unknown>;
  requested_by: string;
  status: InstanceStatus;
  current_position: number;
  chain_depth: number;
  attempt: number;
  failure_class: 'transient' | 'permanent' | null;
  available_at: Date;
  cancel_requested_at: Date | null;
  lease_owner: string | null;
  lease_token: string | null;
  lease_expires_at: Date | null;
  correlation_id: string;
  idempotency_key: string;
  outcome: Record<string, unknown> | null;
  replayed_from_id: string | null;
  created_at: Date;
  updated_at: Date;
  completed_at: Date | null;
}

export interface StepRunRow {
  id: string;
  organization_id: string;
  workspace_id: string;
  instance_id: string;
  step_key: string;
  position: number;
  attempt: number;
  status: StepRunStatus;
  actor_id: string;
  input: Record<string, unknown> | null;
  output: Record<string, unknown> | null;
  failure_class: 'transient' | 'permanent' | null;
  error_code: string | null;
  error_message: string | null;
  approval_id: string | null;
  d6_execution_id: string | null;
  lease_token: string | null;
  lease_expires_at: Date | null;
  started_at: Date | null;
  completed_at: Date | null;
  created_at: Date;
}

export interface InstanceEventRow {
  id: string;
  instance_id: string;
  sequence: number;
  event_type: string;
  from_status: string | null;
  to_status: string | null;
  actor_id: string;
  detail: Record<string, unknown>;
  created_at: Date;
}

export interface ScheduleRow {
  id: string;
  organization_id: string;
  workspace_id: string;
  definition_id: string;
  version_id: string;
  cron_expression: string;
  next_run_at: Date;
  last_enqueued_at: Date | null;
  enabled: boolean;
}

// ---------------------------------------------------------------------------
// Definitions
// ---------------------------------------------------------------------------

export async function insertDefinition(
  client: Queryable,
  scope: Scope,
  input: { id: string; name: string; description: string; createdBy: string },
): Promise<DefinitionRow | null> {
  const result = await client.query<DefinitionRow>(
    `INSERT INTO workflow_definition (id, organization_id, workspace_id, name, description, created_by)
     VALUES ($1,$2,$3,$4,$5,$6)
     ON CONFLICT (organization_id, workspace_id, name) DO NOTHING
     RETURNING *`,
    [
      input.id,
      scope.organizationId,
      scope.workspaceId,
      input.name,
      input.description,
      input.createdBy,
    ],
  );
  return result.rows[0] ?? null;
}

export async function getDefinition(
  client: Queryable,
  scope: Scope,
  id: string,
): Promise<DefinitionRow | null> {
  const result = await client.query<DefinitionRow>(
    `SELECT * FROM workflow_definition WHERE organization_id = $1 AND workspace_id = $2 AND id = $3`,
    [scope.organizationId, scope.workspaceId, id],
  );
  return result.rows[0] ?? null;
}

export async function listDefinitions(client: Queryable, scope: Scope): Promise<DefinitionRow[]> {
  const result = await client.query<DefinitionRow>(
    `SELECT * FROM workflow_definition WHERE organization_id = $1 AND workspace_id = $2
     ORDER BY created_at DESC, id DESC`,
    [scope.organizationId, scope.workspaceId],
  );
  return result.rows;
}

export async function updateDefinitionMeta(
  client: Queryable,
  scope: Scope,
  id: string,
  input: { name?: string | undefined; description?: string | undefined },
): Promise<DefinitionRow | null> {
  const result = await client.query<DefinitionRow>(
    `UPDATE workflow_definition SET
       name = COALESCE($4, name),
       description = COALESCE($5, description),
       updated_at = now()
     WHERE organization_id = $1 AND workspace_id = $2 AND id = $3 RETURNING *`,
    [scope.organizationId, scope.workspaceId, id, input.name ?? null, input.description ?? null],
  );
  return result.rows[0] ?? null;
}

export async function setDefinitionEnabled(
  client: Queryable,
  scope: Scope,
  id: string,
  enabled: boolean,
): Promise<DefinitionRow | null> {
  const result = await client.query<DefinitionRow>(
    `UPDATE workflow_definition SET enabled = $3, updated_at = now()
     WHERE organization_id = $1 AND workspace_id = $2 AND id = $4 RETURNING *`,
    [scope.organizationId, scope.workspaceId, enabled, id],
  );
  return result.rows[0] ?? null;
}

// ---------------------------------------------------------------------------
// Versions and steps
// ---------------------------------------------------------------------------

export async function insertVersion(
  client: Queryable,
  scope: Scope,
  input: {
    id: string;
    definitionId: string;
    triggerType: TriggerType;
    triggerConfig: Record<string, unknown>;
    createdBy: string;
  },
): Promise<VersionRow> {
  const result = await client.query<VersionRow>(
    `INSERT INTO workflow_version (
       id, organization_id, workspace_id, definition_id, version,
       trigger_type, trigger_config, created_by
     )
     SELECT $1,$2,$3,$4,
            COALESCE((SELECT max(version) FROM workflow_version WHERE definition_id = $4), 0) + 1,
            $5,$6::jsonb,$7
     RETURNING *`,
    [
      input.id,
      scope.organizationId,
      scope.workspaceId,
      input.definitionId,
      input.triggerType,
      JSON.stringify(input.triggerConfig),
      input.createdBy,
    ],
  );
  const row = result.rows[0];
  if (!row) throw new Error('Workflow version insert returned no row.');
  return row;
}

export async function getVersion(
  client: Queryable,
  scope: Scope,
  id: string,
): Promise<VersionRow | null> {
  const result = await client.query<VersionRow>(
    `SELECT * FROM workflow_version WHERE organization_id = $1 AND workspace_id = $2 AND id = $3`,
    [scope.organizationId, scope.workspaceId, id],
  );
  return result.rows[0] ?? null;
}

export async function latestVersion(
  client: Queryable,
  scope: Scope,
  definitionId: string,
): Promise<VersionRow | null> {
  const result = await client.query<VersionRow>(
    `SELECT * FROM workflow_version WHERE organization_id = $1 AND workspace_id = $2
       AND definition_id = $3 ORDER BY version DESC LIMIT 1`,
    [scope.organizationId, scope.workspaceId, definitionId],
  );
  return result.rows[0] ?? null;
}

export async function latestPublishedVersion(
  client: Queryable,
  scope: Scope,
  definitionId: string,
): Promise<VersionRow | null> {
  const result = await client.query<VersionRow>(
    `SELECT * FROM workflow_version WHERE organization_id = $1 AND workspace_id = $2
       AND definition_id = $3 AND state = 'published' ORDER BY version DESC LIMIT 1`,
    [scope.organizationId, scope.workspaceId, definitionId],
  );
  return result.rows[0] ?? null;
}

export async function listVersions(
  client: Queryable,
  scope: Scope,
  definitionId: string,
): Promise<VersionRow[]> {
  const result = await client.query<VersionRow>(
    `SELECT * FROM workflow_version WHERE organization_id = $1 AND workspace_id = $2
       AND definition_id = $3 ORDER BY version DESC`,
    [scope.organizationId, scope.workspaceId, definitionId],
  );
  return result.rows;
}

export async function updateVersionConfig(
  client: Queryable,
  scope: Scope,
  id: string,
  input: { triggerType: TriggerType; triggerConfig: Record<string, unknown> },
): Promise<VersionRow | null> {
  const result = await client.query<VersionRow>(
    `UPDATE workflow_version SET trigger_type = $3, trigger_config = $4::jsonb
     WHERE organization_id = $1 AND workspace_id = $2 AND id = $5 AND state = 'draft'
     RETURNING *`,
    [
      scope.organizationId,
      scope.workspaceId,
      input.triggerType,
      JSON.stringify(input.triggerConfig),
      id,
    ],
  );
  return result.rows[0] ?? null;
}

export interface PublishedDefinitionRow extends DefinitionRow {
  version_id: string;
  version: number;
  trigger_type: TriggerType;
  trigger_config: Record<string, unknown>;
  published_by: string | null;
  published_at: Date | null;
}

export async function listPublishedDefinitions(
  client: Queryable,
  scope: Scope,
): Promise<PublishedDefinitionRow[]> {
  const result = await client.query<PublishedDefinitionRow>(
    `SELECT d.*, v.id AS version_id, v.version, v.trigger_type, v.trigger_config,
            v.published_by, v.published_at
     FROM workflow_definition d
     JOIN LATERAL (
       SELECT * FROM workflow_version v2
       WHERE v2.organization_id = d.organization_id AND v2.workspace_id = d.workspace_id
         AND v2.definition_id = d.id AND v2.state = 'published'
       ORDER BY v2.version DESC LIMIT 1
     ) v ON true
     WHERE d.organization_id = $1 AND d.workspace_id = $2 AND d.enabled = true
     ORDER BY d.id`,
    [scope.organizationId, scope.workspaceId],
  );
  return result.rows;
}

export async function publishVersion(
  client: Queryable,
  scope: Scope,
  id: string,
  checksum: string,
  publishedBy: string,
): Promise<VersionRow | null> {
  const result = await client.query<VersionRow>(
    `UPDATE workflow_version SET state = 'published', checksum = $3,
       published_by = $4, published_at = now()
     WHERE organization_id = $1 AND workspace_id = $2 AND id = $5 AND state = 'draft'
     RETURNING *`,
    [scope.organizationId, scope.workspaceId, checksum, publishedBy, id],
  );
  return result.rows[0] ?? null;
}

export async function insertStep(
  client: Queryable,
  scope: Scope,
  input: {
    id: string;
    versionId: string;
    stepKey: string;
    position: number;
    stepType: StepType;
    actionKey: string | null;
    config: Record<string, unknown>;
    condition: Record<string, unknown> | null;
  },
): Promise<StepRow> {
  const result = await client.query<StepRow>(
    `INSERT INTO workflow_step (
       id, organization_id, workspace_id, version_id, step_key, position,
       step_type, action_key, config, condition
     ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9::jsonb,$10::jsonb) RETURNING *`,
    [
      input.id,
      scope.organizationId,
      scope.workspaceId,
      input.versionId,
      input.stepKey,
      input.position,
      input.stepType,
      input.actionKey,
      JSON.stringify(input.config),
      input.condition ? JSON.stringify(input.condition) : null,
    ],
  );
  const row = result.rows[0];
  if (!row) throw new Error('Workflow step insert returned no row.');
  return row;
}

export async function listSteps(
  client: Queryable,
  scope: Scope,
  versionId: string,
): Promise<StepRow[]> {
  const result = await client.query<StepRow>(
    `SELECT * FROM workflow_step WHERE organization_id = $1 AND workspace_id = $2
       AND version_id = $3 ORDER BY position`,
    [scope.organizationId, scope.workspaceId, versionId],
  );
  return result.rows;
}

export async function deleteSteps(
  client: Queryable,
  scope: Scope,
  versionId: string,
): Promise<void> {
  await client.query(
    `DELETE FROM workflow_step WHERE organization_id = $1 AND workspace_id = $2 AND version_id = $3`,
    [scope.organizationId, scope.workspaceId, versionId],
  );
}

// ---------------------------------------------------------------------------
// Instances
// ---------------------------------------------------------------------------

export async function insertInstance(
  client: Queryable,
  scope: Scope,
  input: {
    id: string;
    definitionId: string;
    versionId: string;
    triggerType: TriggerType;
    triggerEventId: string;
    triggerPayload: Record<string, unknown>;
    requestedBy: string;
    correlationId: string;
    idempotencyKey: string;
    chainDepth: number;
    replayedFromId?: string | null | undefined;
  },
): Promise<InstanceRow | null> {
  const result = await client.query<InstanceRow>(
    `INSERT INTO workflow_instance (
       id, organization_id, workspace_id, definition_id, version_id,
       trigger_type, trigger_event_id, trigger_payload, requested_by,
       correlation_id, idempotency_key, chain_depth, replayed_from_id
     ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8::jsonb,$9,$10,$11,$12,$13)
     ON CONFLICT (organization_id, workspace_id, definition_id, trigger_event_id) DO NOTHING
     RETURNING *`,
    [
      input.id,
      scope.organizationId,
      scope.workspaceId,
      input.definitionId,
      input.versionId,
      input.triggerType,
      input.triggerEventId,
      JSON.stringify(input.triggerPayload),
      input.requestedBy,
      input.correlationId,
      input.idempotencyKey,
      input.chainDepth,
      input.replayedFromId ?? null,
    ],
  );
  return result.rows[0] ?? null;
}

export async function getInstance(
  client: Queryable,
  scope: Scope,
  id: string,
): Promise<InstanceRow | null> {
  const result = await client.query<InstanceRow>(
    `SELECT * FROM workflow_instance WHERE organization_id = $1 AND workspace_id = $2 AND id = $3`,
    [scope.organizationId, scope.workspaceId, id],
  );
  return result.rows[0] ?? null;
}

export async function getInstanceByKey(
  client: Queryable,
  scope: Scope,
  key: string,
): Promise<InstanceRow | null> {
  const result = await client.query<InstanceRow>(
    `SELECT * FROM workflow_instance WHERE organization_id = $1 AND workspace_id = $2
       AND idempotency_key = $3`,
    [scope.organizationId, scope.workspaceId, key],
  );
  return result.rows[0] ?? null;
}

export async function listInstances(
  client: Queryable,
  scope: Scope,
  limit: number,
): Promise<InstanceRow[]> {
  const result = await client.query<InstanceRow>(
    `SELECT * FROM workflow_instance WHERE organization_id = $1 AND workspace_id = $2
     ORDER BY created_at DESC, id DESC LIMIT $3`,
    [scope.organizationId, scope.workspaceId, limit],
  );
  return result.rows;
}

export async function claimInstanceById(
  client: Queryable,
  scope: Scope,
  id: string,
  leaseOwner: string,
  leaseSeconds: number,
): Promise<InstanceRow | null> {
  const result = await client.query<InstanceRow>(
    `UPDATE workflow_instance SET
       status = 'running', lease_owner = $4, lease_token = gen_random_uuid(),
       lease_expires_at = now() + ($5 * interval '1 second'), updated_at = now()
     WHERE organization_id = $1 AND workspace_id = $2 AND id = $3
       AND status IN ('created','running','retrying')
       AND available_at <= now()
       AND (lease_expires_at IS NULL OR lease_expires_at <= now())
     RETURNING *`,
    [scope.organizationId, scope.workspaceId, id, leaseOwner, leaseSeconds],
  );
  return result.rows[0] ?? null;
}

export async function claimDueInstance(
  client: Queryable,
  scope: Scope,
  leaseOwner: string,
  leaseSeconds: number,
): Promise<InstanceRow | null> {
  const result = await client.query<InstanceRow>(
    `UPDATE workflow_instance SET
       status = 'running', lease_owner = $3, lease_token = gen_random_uuid(),
       lease_expires_at = now() + ($4 * interval '1 second'), updated_at = now()
     WHERE id = (
       SELECT id FROM workflow_instance
       WHERE organization_id = $1 AND workspace_id = $2
         AND status IN ('created','running','retrying')
         AND available_at <= now()
         AND (lease_expires_at IS NULL OR lease_expires_at <= now())
       ORDER BY available_at, created_at, id
       FOR UPDATE SKIP LOCKED LIMIT 1
     ) RETURNING *`,
    [scope.organizationId, scope.workspaceId, leaseOwner, leaseSeconds],
  );
  return result.rows[0] ?? null;
}

export async function markInstanceRunning(
  client: Queryable,
  scope: Scope,
  id: string,
): Promise<InstanceRow | null> {
  const result = await client.query<InstanceRow>(
    `UPDATE workflow_instance SET status = 'running', updated_at = now()
     WHERE organization_id = $1 AND workspace_id = $2 AND id = $3
       AND status NOT IN ('completed','cancelled','failed','dead_letter','unresolved')
     RETURNING *`,
    [scope.organizationId, scope.workspaceId, id],
  );
  return result.rows[0] ?? null;
}

export async function advanceInstance(
  client: Queryable,
  scope: Scope,
  id: string,
  position: number,
): Promise<InstanceRow | null> {
  const result = await client.query<InstanceRow>(
    `UPDATE workflow_instance SET current_position = $4, updated_at = now()
     WHERE organization_id = $1 AND workspace_id = $2 AND id = $3 RETURNING *`,
    [scope.organizationId, scope.workspaceId, id, position],
  );
  return result.rows[0] ?? null;
}

export async function markInstanceWaiting(
  client: Queryable,
  scope: Scope,
  id: string,
): Promise<InstanceRow | null> {
  const result = await client.query<InstanceRow>(
    `UPDATE workflow_instance SET status = 'waiting', lease_owner = NULL,
       lease_token = NULL, lease_expires_at = NULL, updated_at = now()
     WHERE organization_id = $1 AND workspace_id = $2 AND id = $3 RETURNING *`,
    [scope.organizationId, scope.workspaceId, id],
  );
  return result.rows[0] ?? null;
}

export async function markInstanceRetrying(
  client: Queryable,
  scope: Scope,
  id: string,
  availableAt: Date,
  failureClass: 'transient',
): Promise<InstanceRow | null> {
  const result = await client.query<InstanceRow>(
    `UPDATE workflow_instance SET status = 'retrying', failure_class = $4,
       available_at = $5, lease_owner = NULL, lease_token = NULL,
       lease_expires_at = NULL, updated_at = now()
     WHERE organization_id = $1 AND workspace_id = $2 AND id = $3 RETURNING *`,
    [scope.organizationId, scope.workspaceId, id, failureClass, availableAt],
  );
  return result.rows[0] ?? null;
}

export async function markInstanceTerminal(
  client: Queryable,
  scope: Scope,
  id: string,
  status: 'completed' | 'cancelled' | 'failed' | 'dead_letter' | 'unresolved',
  outcome: Record<string, unknown> | null,
  failureClass: 'transient' | 'permanent' | null = null,
): Promise<InstanceRow | null> {
  const result = await client.query<InstanceRow>(
    `UPDATE workflow_instance SET status = $4, outcome = COALESCE($5::jsonb, outcome),
       failure_class = COALESCE($6, failure_class), lease_owner = NULL, lease_token = NULL,
       lease_expires_at = NULL, updated_at = now(),
       completed_at = CASE WHEN $4 = 'unresolved' THEN completed_at ELSE now() END
     WHERE organization_id = $1 AND workspace_id = $2 AND id = $3
       AND status NOT IN ('completed','cancelled','failed','dead_letter')
     RETURNING *`,
    [
      scope.organizationId,
      scope.workspaceId,
      id,
      status,
      outcome ? JSON.stringify(outcome) : null,
      failureClass,
    ],
  );
  return result.rows[0] ?? null;
}

export async function requestInstanceCancel(
  client: Queryable,
  scope: Scope,
  id: string,
): Promise<InstanceRow | null> {
  const result = await client.query<InstanceRow>(
    `UPDATE workflow_instance SET cancel_requested_at = COALESCE(cancel_requested_at, now()),
       status = CASE WHEN status IN ('completed','cancelled','failed','dead_letter','unresolved')
                     THEN status ELSE 'cancel_requested' END,
       updated_at = now()
     WHERE organization_id = $1 AND workspace_id = $2 AND id = $3 RETURNING *`,
    [scope.organizationId, scope.workspaceId, id],
  );
  return result.rows[0] ?? null;
}

export async function recoverExpiredInstance(
  client: Queryable,
  scope: Scope,
  id: string,
  toStatus: 'unresolved' | 'retrying',
): Promise<InstanceRow | null> {
  const result = await client.query<InstanceRow>(
    `UPDATE workflow_instance SET status = $4,
       lease_owner = NULL, lease_token = NULL, lease_expires_at = NULL,
       available_at = now(), updated_at = now()
     WHERE organization_id = $1 AND workspace_id = $2 AND id = $3
       AND status = 'running' AND lease_expires_at IS NOT NULL AND lease_expires_at <= now()
     RETURNING *`,
    [scope.organizationId, scope.workspaceId, id, toStatus],
  );
  return result.rows[0] ?? null;
}

// ---------------------------------------------------------------------------
// Step runs
// ---------------------------------------------------------------------------

export async function insertStepRun(
  client: Queryable,
  scope: Scope,
  input: {
    id: string;
    instanceId: string;
    stepKey: string;
    position: number;
    attempt: number;
    actorId: string;
    input: Record<string, unknown> | null;
    leaseSeconds: number;
  },
): Promise<StepRunRow | null> {
  const result = await client.query<StepRunRow>(
    `INSERT INTO workflow_step_run (
       id, organization_id, workspace_id, instance_id, step_key, position, attempt,
       status, actor_id, input, lease_token, lease_expires_at, started_at
     ) VALUES ($1,$2,$3,$4,$5,$6,$7,'running',$8,$9::jsonb,gen_random_uuid(),
               now() + ($10 * interval '1 second'), now())
     ON CONFLICT (instance_id, step_key, attempt) DO NOTHING
     RETURNING *`,
    [
      input.id,
      scope.organizationId,
      scope.workspaceId,
      input.instanceId,
      input.stepKey,
      input.position,
      input.attempt,
      input.actorId,
      input.input ? JSON.stringify(input.input) : null,
      input.leaseSeconds,
    ],
  );
  return result.rows[0] ?? null;
}

export async function updateStepRun(
  client: Queryable,
  scope: Scope,
  id: string,
  patch: {
    status: StepRunStatus;
    output?: Record<string, unknown> | null | undefined;
    errorCode?: string | null | undefined;
    errorMessage?: string | null | undefined;
    failureClass?: 'transient' | 'permanent' | null | undefined;
    approvalId?: string | null | undefined;
    d6ExecutionId?: string | null | undefined;
    clearLease?: boolean | undefined;
    input?: Record<string, unknown> | null | undefined;
  },
): Promise<StepRunRow | null> {
  const result = await client.query<StepRunRow>(
    `UPDATE workflow_step_run SET
       status = $4,
       output = CASE WHEN $5::boolean THEN $6::jsonb ELSE output END,
       error_code = CASE WHEN $7::boolean THEN $8 ELSE error_code END,
       error_message = CASE WHEN $9::boolean THEN $10 ELSE error_message END,
       failure_class = CASE WHEN $11::boolean THEN $12 ELSE failure_class END,
       approval_id = CASE WHEN $13::boolean THEN $14::uuid ELSE approval_id END,
       d6_execution_id = CASE WHEN $15::boolean THEN $16::uuid ELSE d6_execution_id END,
       lease_token = CASE WHEN $17::boolean THEN NULL ELSE lease_token END,
       lease_expires_at = CASE WHEN $17::boolean THEN NULL ELSE lease_expires_at END,
       input = CASE WHEN $18::boolean THEN $19::jsonb ELSE input END,
       completed_at = CASE WHEN $4 IN ('completed','failed','skipped','cancelled','dead_letter','unknown')
                          THEN now() ELSE completed_at END
     WHERE organization_id = $1 AND workspace_id = $2 AND id = $3 RETURNING *`,
    [
      scope.organizationId,
      scope.workspaceId,
      id,
      patch.status,
      patch.output !== undefined,
      patch.output ? JSON.stringify(patch.output) : null,
      patch.errorCode !== undefined,
      patch.errorCode ?? null,
      patch.errorMessage !== undefined,
      patch.errorMessage ?? null,
      patch.failureClass !== undefined,
      patch.failureClass ?? null,
      patch.approvalId !== undefined,
      patch.approvalId ?? null,
      patch.d6ExecutionId !== undefined,
      patch.d6ExecutionId ?? null,
      patch.clearLease === true,
      patch.input !== undefined,
      patch.input ? JSON.stringify(patch.input) : null,
    ],
  );
  return result.rows[0] ?? null;
}

export async function getStepRun(
  client: Queryable,
  scope: Scope,
  id: string,
): Promise<StepRunRow | null> {
  const result = await client.query<StepRunRow>(
    `SELECT * FROM workflow_step_run WHERE organization_id = $1 AND workspace_id = $2 AND id = $3`,
    [scope.organizationId, scope.workspaceId, id],
  );
  return result.rows[0] ?? null;
}

export async function listStepRuns(
  client: Queryable,
  scope: Scope,
  instanceId: string,
): Promise<StepRunRow[]> {
  const result = await client.query<StepRunRow>(
    `SELECT * FROM workflow_step_run WHERE organization_id = $1 AND workspace_id = $2
       AND instance_id = $3 ORDER BY position, attempt`,
    [scope.organizationId, scope.workspaceId, instanceId],
  );
  return result.rows;
}

export async function maxStepAttempt(
  client: Queryable,
  scope: Scope,
  instanceId: string,
  stepKey: string,
): Promise<number> {
  const result = await client.query<{ max: number | null }>(
    `SELECT max(attempt) AS max FROM workflow_step_run
     WHERE organization_id = $1 AND workspace_id = $2 AND instance_id = $3 AND step_key = $4`,
    [scope.organizationId, scope.workspaceId, instanceId, stepKey],
  );
  return result.rows[0]?.max ?? 0;
}

export async function getStepRunInStatus(
  client: Queryable,
  scope: Scope,
  instanceId: string,
  status: StepRunStatus,
): Promise<StepRunRow | null> {
  const result = await client.query<StepRunRow>(
    `SELECT * FROM workflow_step_run WHERE organization_id = $1 AND workspace_id = $2
       AND instance_id = $3 AND status = $4 ORDER BY attempt DESC LIMIT 1`,
    [scope.organizationId, scope.workspaceId, instanceId, status],
  );
  return result.rows[0] ?? null;
}

// ---------------------------------------------------------------------------
// Operational history
// ---------------------------------------------------------------------------

export async function appendInstanceEvent(
  client: Queryable,
  scope: Scope,
  instanceId: string,
  input: {
    eventType: string;
    fromStatus?: string | null | undefined;
    toStatus?: string | null | undefined;
    actorId: string;
    detail?: Record<string, unknown> | undefined;
  },
): Promise<void> {
  await client.query(
    `WITH locked AS (
       SELECT id FROM workflow_instance
       WHERE organization_id = $1 AND workspace_id = $2 AND id = $3 FOR UPDATE
     )
     INSERT INTO workflow_instance_event
       (organization_id, workspace_id, instance_id, sequence, event_type, from_status, to_status, actor_id, detail)
     SELECT $1, $2, $3,
            COALESCE((SELECT max(sequence) FROM workflow_instance_event WHERE instance_id = $3), 0) + 1,
            $4, $5, $6, $7, $8::jsonb
     FROM locked`,
    [
      scope.organizationId,
      scope.workspaceId,
      instanceId,
      input.eventType,
      input.fromStatus ?? null,
      input.toStatus ?? null,
      input.actorId,
      JSON.stringify(input.detail ?? {}),
    ],
  );
}

export async function listInstanceEvents(
  client: Queryable,
  scope: Scope,
  instanceId: string,
): Promise<InstanceEventRow[]> {
  const result = await client.query<InstanceEventRow>(
    `SELECT * FROM workflow_instance_event
     WHERE organization_id = $1 AND workspace_id = $2 AND instance_id = $3 ORDER BY sequence`,
    [scope.organizationId, scope.workspaceId, instanceId],
  );
  return result.rows;
}

// ---------------------------------------------------------------------------
// Schedules
// ---------------------------------------------------------------------------

export async function upsertSchedule(
  client: Queryable,
  scope: Scope,
  input: { definitionId: string; versionId: string; cronExpression: string; nextRunAt: Date },
): Promise<ScheduleRow> {
  const result = await client.query<ScheduleRow>(
    `INSERT INTO workflow_schedule
       (organization_id, workspace_id, definition_id, version_id, cron_expression, next_run_at)
     VALUES ($1,$2,$3,$4,$5,$6)
     ON CONFLICT (definition_id) DO UPDATE SET
       version_id = EXCLUDED.version_id,
       cron_expression = EXCLUDED.cron_expression,
       next_run_at = EXCLUDED.next_run_at,
       enabled = true,
       updated_at = now()
     RETURNING *`,
    [
      scope.organizationId,
      scope.workspaceId,
      input.definitionId,
      input.versionId,
      input.cronExpression,
      input.nextRunAt,
    ],
  );
  const row = result.rows[0];
  if (!row) throw new Error('Schedule upsert returned no row.');
  return row;
}

export async function listDueSchedules(
  client: Queryable,
  scope: Scope,
  limit: number,
): Promise<ScheduleRow[]> {
  const result = await client.query<ScheduleRow>(
    `SELECT * FROM workflow_schedule
     WHERE organization_id = $1 AND workspace_id = $2 AND enabled = true AND next_run_at <= now()
     ORDER BY next_run_at, id FOR UPDATE SKIP LOCKED LIMIT $3`,
    [scope.organizationId, scope.workspaceId, limit],
  );
  return result.rows;
}

export async function advanceSchedule(
  client: Queryable,
  scope: Scope,
  id: string,
  nextRunAt: Date,
): Promise<void> {
  await client.query(
    `UPDATE workflow_schedule SET next_run_at = $4, last_enqueued_at = now(), updated_at = now()
     WHERE organization_id = $1 AND workspace_id = $2 AND id = $3`,
    [scope.organizationId, scope.workspaceId, id, nextRunAt],
  );
}
