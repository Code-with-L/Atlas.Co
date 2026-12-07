import type { Queryable } from '../db/database.js';

export interface Scope {
  organizationId: string;
  workspaceId: string;
}

export type AgentStatus = 'enabled' | 'disabled';
export type RunStatus =
  'queued' | 'running' | 'awaiting_approval' | 'completed' | 'failed' | 'halted' | 'unresolved';

export interface AgentRow {
  id: string;
  organization_id: string;
  workspace_id: string;
  name: string;
  description: string;
  status: AgentStatus;
  agent_principal_id: string;
  created_by: string;
  created_at: Date;
  updated_at: Date;
}

export interface AgentVersionRow {
  id: string;
  organization_id: string;
  workspace_id: string;
  agent_id: string;
  version: number;
  instructions: string;
  configuration: Record<string, unknown>;
  tool_keys: string[];
  budget: Record<string, unknown>;
  provider_adapter: string;
  created_by: string;
  created_at: Date;
}

export interface AgentRunRow {
  id: string;
  organization_id: string;
  workspace_id: string;
  agent_id: string;
  agent_version_id: string;
  agent_principal_id: string;
  requested_by: string;
  d6_execution_id: string | null;
  status: RunStatus;
  outcome: Record<string, unknown> | null;
  halt_reason: string | null;
  budget: Record<string, unknown>;
  budget_consumed: Record<string, number>;
  created_at: Date;
  updated_at: Date;
  completed_at: Date | null;
}

export interface TraceRow {
  id: string;
  run_id: string;
  sequence: number;
  event_type: string;
  actor_id: string;
  principal_id: string | null;
  detail: Record<string, unknown>;
  created_at: Date;
}

export const AGENT_ISSUER = 'atlas-agent';

export async function insertAgentPrincipal(
  client: Queryable,
  input: { id: string; agentId: string },
): Promise<void> {
  await client.query(
    `INSERT INTO atlas_user (id, issuer, subject, email, display_name)
     VALUES ($1, $2, $3, NULL, NULL)
     ON CONFLICT (issuer, subject) DO NOTHING`,
    [input.id, AGENT_ISSUER, `agent:${input.agentId}`],
  );
}

export async function insertAgent(
  client: Queryable,
  scope: Scope,
  input: {
    id: string;
    name: string;
    description: string;
    agentPrincipalId: string;
    createdBy: string;
  },
): Promise<AgentRow> {
  const result = await client.query<AgentRow>(
    `INSERT INTO ai_agent
       (id, organization_id, workspace_id, name, description, agent_principal_id, created_by)
     VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
    [
      input.id,
      scope.organizationId,
      scope.workspaceId,
      input.name,
      input.description,
      input.agentPrincipalId,
      input.createdBy,
    ],
  );
  const row = result.rows[0];
  if (!row) throw new Error('Agent insert returned no row.');
  return row;
}

export async function getAgent(
  client: Queryable,
  scope: Scope,
  id: string,
): Promise<AgentRow | null> {
  const result = await client.query<AgentRow>(
    `SELECT * FROM ai_agent WHERE organization_id = $1 AND workspace_id = $2 AND id = $3`,
    [scope.organizationId, scope.workspaceId, id],
  );
  return result.rows[0] ?? null;
}

export async function listAgents(client: Queryable, scope: Scope): Promise<AgentRow[]> {
  const result = await client.query<AgentRow>(
    `SELECT * FROM ai_agent WHERE organization_id = $1 AND workspace_id = $2
     ORDER BY created_at DESC, id DESC`,
    [scope.organizationId, scope.workspaceId],
  );
  return result.rows;
}

export async function setAgentStatus(
  client: Queryable,
  scope: Scope,
  id: string,
  status: AgentStatus,
): Promise<AgentRow | null> {
  const result = await client.query<AgentRow>(
    `UPDATE ai_agent SET status = $3, updated_at = now()
     WHERE organization_id = $1 AND workspace_id = $2 AND id = $4 RETURNING *`,
    [scope.organizationId, scope.workspaceId, status, id],
  );
  return result.rows[0] ?? null;
}

export async function insertVersion(
  client: Queryable,
  scope: Scope,
  input: {
    id: string;
    agentId: string;
    version: number;
    instructions: string;
    configuration: Record<string, unknown>;
    toolKeys: string[];
    budget: Record<string, unknown>;
    providerAdapter: string;
    createdBy: string;
  },
): Promise<AgentVersionRow> {
  const result = await client.query<AgentVersionRow>(
    `INSERT INTO ai_agent_version (
       id, organization_id, workspace_id, agent_id, version, instructions,
       configuration, tool_keys, budget, provider_adapter, created_by
     ) VALUES ($1,$2,$3,$4,$5,$6,$7::jsonb,$8,$9::jsonb,$10,$11) RETURNING *`,
    [
      input.id,
      scope.organizationId,
      scope.workspaceId,
      input.agentId,
      input.version,
      input.instructions,
      JSON.stringify(input.configuration),
      input.toolKeys,
      JSON.stringify(input.budget),
      input.providerAdapter,
      input.createdBy,
    ],
  );
  const row = result.rows[0];
  if (!row) throw new Error('Agent version insert returned no row.');
  return row;
}

export async function getVersion(
  client: Queryable,
  scope: Scope,
  id: string,
): Promise<AgentVersionRow | null> {
  const result = await client.query<AgentVersionRow>(
    `SELECT * FROM ai_agent_version WHERE organization_id = $1 AND workspace_id = $2 AND id = $3`,
    [scope.organizationId, scope.workspaceId, id],
  );
  return result.rows[0] ?? null;
}

export async function latestVersion(
  client: Queryable,
  scope: Scope,
  agentId: string,
): Promise<AgentVersionRow | null> {
  const result = await client.query<AgentVersionRow>(
    `SELECT * FROM ai_agent_version WHERE organization_id = $1 AND workspace_id = $2
       AND agent_id = $3 ORDER BY version DESC LIMIT 1`,
    [scope.organizationId, scope.workspaceId, agentId],
  );
  return result.rows[0] ?? null;
}

export async function listVersions(
  client: Queryable,
  scope: Scope,
  agentId: string,
): Promise<AgentVersionRow[]> {
  const result = await client.query<AgentVersionRow>(
    `SELECT * FROM ai_agent_version WHERE organization_id = $1 AND workspace_id = $2
       AND agent_id = $3 ORDER BY version DESC`,
    [scope.organizationId, scope.workspaceId, agentId],
  );
  return result.rows;
}

export async function insertRun(
  client: Queryable,
  scope: Scope,
  input: {
    id: string;
    agentId: string;
    versionId: string;
    principalId: string;
    requestedBy: string;
    budget: Record<string, unknown>;
  },
): Promise<AgentRunRow> {
  const result = await client.query<AgentRunRow>(
    `INSERT INTO ai_agent_run (
       id, organization_id, workspace_id, agent_id, agent_version_id,
       agent_principal_id, requested_by, budget, status
     ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8::jsonb,'queued') RETURNING *`,
    [
      input.id,
      scope.organizationId,
      scope.workspaceId,
      input.agentId,
      input.versionId,
      input.principalId,
      input.requestedBy,
      JSON.stringify(input.budget),
    ],
  );
  const row = result.rows[0];
  if (!row) throw new Error('Agent run insert returned no row.');
  return row;
}

export type BudgetCounter = 'steps' | 'toolCalls' | 'providerCalls';

const BUDGET_LIMIT_KEYS: Readonly<Record<BudgetCounter, string>> = {
  steps: 'maxSteps',
  toolCalls: 'maxToolCalls',
  providerCalls: 'maxProviderCalls',
};
const BUDGET_DEFAULT_LIMITS: Readonly<Record<BudgetCounter, number>> = {
  steps: 6,
  toolCalls: 6,
  providerCalls: 2,
};

/**
 * Atomic persistent budget reservation. The limit check and increment happen
 * in one UPDATE on the locked run row, so concurrent resumes cannot overspend.
 * Terminal or halted runs cannot consume further budget. Only authorized tool
 * calls are counted by the runtime; rejected proposals never reach this call.
 */
export async function consumeBudget(
  client: Queryable,
  scope: Scope,
  id: string,
  counter: BudgetCounter,
): Promise<AgentRunRow | null> {
  const result = await client.query<AgentRunRow>(
    `UPDATE ai_agent_run
     SET budget_consumed = jsonb_set(
           budget_consumed,
           ARRAY[$4::text],
           to_jsonb(COALESCE((budget_consumed ->> $4)::int, 0) + 1)
         ),
         updated_at = now()
     WHERE organization_id = $1 AND workspace_id = $2 AND id = $3
       AND status IN ('queued','running','awaiting_approval')
       AND COALESCE((budget_consumed ->> $4)::int, 0)
         < COALESCE((budget ->> $5)::int, $6)
     RETURNING *`,
    [
      scope.organizationId,
      scope.workspaceId,
      id,
      counter,
      BUDGET_LIMIT_KEYS[counter],
      BUDGET_DEFAULT_LIMITS[counter],
    ],
  );
  return result.rows[0] ?? null;
}

export async function getRun(
  client: Queryable,
  scope: Scope,
  id: string,
): Promise<AgentRunRow | null> {
  const result = await client.query<AgentRunRow>(
    `SELECT * FROM ai_agent_run WHERE organization_id = $1 AND workspace_id = $2 AND id = $3`,
    [scope.organizationId, scope.workspaceId, id],
  );
  return result.rows[0] ?? null;
}

export async function listRuns(
  client: Queryable,
  scope: Scope,
  agentId?: string | undefined,
): Promise<AgentRunRow[]> {
  const result = await client.query<AgentRunRow>(
    `SELECT * FROM ai_agent_run WHERE organization_id = $1 AND workspace_id = $2
       AND ($3::uuid IS NULL OR agent_id = $3::uuid)
     ORDER BY created_at DESC, id DESC LIMIT 100`,
    [scope.organizationId, scope.workspaceId, agentId ?? null],
  );
  return result.rows;
}

export async function updateRun(
  client: Queryable,
  scope: Scope,
  id: string,
  patch: {
    status?: RunStatus | undefined;
    outcome?: Record<string, unknown> | null | undefined;
    haltReason?: string | null | undefined;
    d6ExecutionId?: string | null | undefined;
  },
): Promise<AgentRunRow | null> {
  const result = await client.query<AgentRunRow>(
    `UPDATE ai_agent_run SET
       status = COALESCE($4, status),
       outcome = CASE WHEN $5::boolean THEN $6::jsonb ELSE outcome END,
       halt_reason = CASE WHEN $7::boolean THEN $8 ELSE halt_reason END,
       d6_execution_id = CASE WHEN $9::boolean THEN $10::uuid ELSE d6_execution_id END,
       updated_at = now(),
       completed_at = CASE WHEN $4 IN ('completed','failed','halted','unresolved') THEN now() ELSE completed_at END
     WHERE organization_id = $1 AND workspace_id = $2 AND id = $3 RETURNING *`,
    [
      scope.organizationId,
      scope.workspaceId,
      id,
      patch.status ?? null,
      patch.outcome !== undefined,
      patch.outcome ? JSON.stringify(patch.outcome) : null,
      patch.haltReason !== undefined,
      patch.haltReason ?? null,
      patch.d6ExecutionId !== undefined,
      patch.d6ExecutionId ?? null,
    ],
  );
  return result.rows[0] ?? null;
}

export async function appendTrace(
  client: Queryable,
  scope: Scope,
  input: {
    runId: string;
    sequence: number;
    eventType: string;
    actorId: string;
    principalId?: string | undefined;
    detail: Record<string, unknown>;
  },
): Promise<TraceRow> {
  const result = await client.query<TraceRow>(
    `INSERT INTO ai_agent_trace (
       organization_id, workspace_id, run_id, sequence, event_type, actor_id, principal_id, detail
     ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8::jsonb) RETURNING *`,
    [
      scope.organizationId,
      scope.workspaceId,
      input.runId,
      input.sequence,
      input.eventType,
      input.actorId,
      input.principalId ?? null,
      JSON.stringify(input.detail),
    ],
  );
  const row = result.rows[0];
  if (!row) throw new Error('Trace insert returned no row.');
  return row;
}

export async function listTrace(
  client: Queryable,
  scope: Scope,
  runId: string,
): Promise<TraceRow[]> {
  const result = await client.query<TraceRow>(
    `SELECT * FROM ai_agent_trace WHERE organization_id = $1 AND workspace_id = $2
       AND run_id = $3 ORDER BY sequence`,
    [scope.organizationId, scope.workspaceId, runId],
  );
  return result.rows;
}

export async function nextTraceSequence(
  client: Queryable,
  scope: Scope,
  runId: string,
): Promise<number> {
  const result = await client.query<{ next: string }>(
    `SELECT COALESCE(max(sequence), 0) + 1 AS next FROM ai_agent_trace
     WHERE organization_id = $1 AND workspace_id = $2 AND run_id = $3`,
    [scope.organizationId, scope.workspaceId, runId],
  );
  return Number(result.rows[0]?.next ?? '1');
}
