export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly reference?: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export interface OrganizationSummary {
  id: string;
  name: string;
  slug: string;
}

export interface WorkspaceSummary {
  id: string;
  organizationId: string;
  name: string;
  slug: string;
}

export interface SessionInfo {
  userId: string;
  email: string | null;
  displayName: string | null;
}

export interface AuthContextInfo {
  hasOrganization: boolean;
  organizations: Array<{
    id: string;
    name: string;
    workspaces: Array<{ id: string; name: string }>;
  }>;
}

export interface ContextHeaders {
  organizationId?: string;
  workspaceId?: string;
}

export interface NavArea {
  id: string;
  label: string;
  path: string;
}

export interface AccessSummary {
  areas: NavArea[];
  scope: { organizationId: string | null; workspaceId: string | null };
}

export interface CrmRecord {
  id: string;
  organization_id: string;
  workspace_id: string;
  record_type: 'customer' | 'company' | 'lead' | 'opportunity';
  name: string;
  email: string | null;
  phone: string | null;
  company: string | null;
  amount: string | null;
  stage: string | null;
  close_date: string | null;
  lead_status: 'open' | 'converted' | null;
}

export interface CrmAssociation {
  id: string;
  from_record_id: string;
  to_record_id: string;
  relationship_type: string;
  label: string;
}

export interface PipelineStage {
  id: string;
  name: string;
  position: number;
}

export interface CrmList {
  id: string;
  name: string;
  kind: 'managed' | 'filtered';
  filter_definition: { recordType?: string; stage?: string; search?: string };
}

export interface Task {
  id: string;
  title: string;
  description: string | null;
  assignee_user_id: string | null;
  due_date: string | null;
  status: 'open' | 'completed';
  related_record_id: string | null;
  created_at: string;
  updated_at: string;
  completed_at: string | null;
  overdue: boolean;
}

export interface Activity {
  id: string;
  activity_type: 'note' | 'call' | 'meeting' | 'email_logged';
  summary: string;
  actor_user_id: string;
  occurred_at: string;
  related_record_id: string | null;
  actor_email?: string | null;
  related_record_name?: string | null;
}

export interface DashboardSummary {
  pipeline: {
    available: boolean;
    denied: boolean;
    stages: Array<{ stage: string; count: number }>;
  };
  tasks: { available: boolean; denied: boolean; open: number; overdue: number };
  activities: { available: boolean; denied: boolean; items: Activity[] };
  executions: {
    available: boolean;
    denied: boolean;
    executions: Array<{
      id: string;
      source: 'agent' | 'workflow';
      status: string;
      label: string;
      requestedBy: string;
      createdAt: string;
    }>;
  };
}

export interface Agent {
  id: string;
  organization_id: string;
  workspace_id: string;
  name: string;
  description: string;
  status: 'enabled' | 'disabled';
  agent_principal_id: string;
  created_at: string;
  updated_at: string;
}

export interface AgentVersion {
  id: string;
  agent_id: string;
  version: number;
  instructions: string;
  tool_keys: string[];
  budget: Record<string, number>;
  provider_adapter: string;
  created_at: string;
}

export interface AgentTool {
  key: string;
  version: string;
  description: string;
  requiredAction: string;
  riskTier: string;
  approvalRequired: boolean;
  idempotent: boolean;
}

export interface AgentRun {
  id: string;
  agent_id: string;
  agent_version_id: string;
  agent_principal_id: string;
  requested_by: string;
  d6_execution_id: string | null;
  status:
    'queued' | 'running' | 'awaiting_approval' | 'completed' | 'failed' | 'halted' | 'unresolved';
  outcome: Record<string, unknown> | null;
  halt_reason: string | null;
  budget_consumed: { steps: number; toolCalls: number; providerCalls: number };
  created_at: string;
}

export interface AgentTraceEvent {
  id: string;
  sequence: number;
  event_type: string;
  actor_id: string;
  created_at: string;
  detail: Record<string, unknown>;
}

export interface AgentRunDetail {
  run: AgentRun;
  trace: AgentTraceEvent[];
  agent: Agent;
  version: AgentVersion;
  approval: Record<string, unknown> | null;
}

export interface WorkflowDefinition {
  id: string;
  organization_id: string;
  workspace_id: string;
  name: string;
  description: string;
  enabled: boolean;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface WorkflowVersion {
  id: string;
  definition_id: string;
  version: number;
  state: 'draft' | 'published';
  trigger_type: 'manual' | 'record_event' | 'schedule' | 'internal_event';
  trigger_config: Record<string, unknown>;
  checksum: string | null;
  created_at: string;
  published_at: string | null;
}

export interface WorkflowActionDefinition {
  key: string;
  version: string;
  description: string;
  requiredAction: string;
  riskTier: string;
  approvalRequired: boolean;
  idempotent: boolean;
}

export interface WorkflowInstance {
  id: string;
  definition_id: string;
  version_id: string;
  trigger_type: string;
  trigger_event_id: string;
  requested_by: string;
  status:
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
  current_position: number;
  attempt: number;
  failure_class: 'transient' | 'permanent' | null;
  halt_reason?: string | null;
  outcome: Record<string, unknown> | null;
  replayed_from_id: string | null;
  created_at: string;
  updated_at: string;
  completed_at: string | null;
}

export interface WorkflowStepRun {
  id: string;
  step_key: string;
  position: number;
  attempt: number;
  status: string;
  input: Record<string, unknown> | null;
  output: Record<string, unknown> | null;
  failure_class: string | null;
  error_code: string | null;
  approval_id: string | null;
  d6_execution_id: string | null;
  started_at: string | null;
  completed_at: string | null;
}

export interface WorkflowEvent {
  id: string;
  sequence: number;
  event_type: string;
  from_status: string | null;
  to_status: string | null;
  actor_id: string;
  detail: Record<string, unknown>;
  created_at: string;
}

export interface WorkflowExecutionDetail {
  instance: WorkflowInstance;
  version: WorkflowVersion;
  definition: WorkflowDefinition;
  steps: Array<{
    id: string;
    step_key: string;
    position: number;
    step_type: string;
    action_key: string | null;
    config: Record<string, unknown>;
    condition: Record<string, unknown> | null;
  }>;
  stepRuns: WorkflowStepRun[];
  events: WorkflowEvent[];
  approvals: Array<{
    id: string;
    status: string;
    operation_fingerprint: string;
    fingerprint_input: Record<string, unknown>;
    expires_at: string;
    requested_by: string;
    decision_by: string | null;
    decision_reason: string | null;
  }>;
}

export interface OrganizationMembership {
  organization_id: string;
  user_id: string;
  role: 'owner' | 'admin' | 'member';
  status: 'active' | 'revoked';
}

async function request<T>(
  path: string,
  init: RequestInit = {},
  context: ContextHeaders = {},
): Promise<T> {
  const headers = new Headers(init.headers);
  headers.set('accept', 'application/json');
  if (init.body) headers.set('content-type', 'application/json');
  if (context.organizationId) headers.set('x-atlas-organization', context.organizationId);
  if (context.workspaceId) headers.set('x-atlas-workspace', context.workspaceId);

  const response = await fetch(`/v1${path}`, { ...init, headers, credentials: 'include' });
  const text = await response.text();
  let body: Record<string, unknown>;
  try {
    body = text ? (JSON.parse(text) as Record<string, unknown>) : {};
  } catch {
    body = {};
  }
  if (!response.ok) {
    throw new ApiError(
      response.status,
      typeof body.error === 'string' ? body.error : 'request_failed',
      typeof body.message === 'string' ? body.message : 'The request could not be completed.',
      typeof body.reference === 'string' ? body.reference : undefined,
    );
  }
  return body as T;
}

export const api = {
  session: () => request<{ hasSession: boolean }>('/auth/session'),
  me: () => request<SessionInfo>('/auth/me'),
  login: () => request<{ authorizeUrl: string }>('/auth/login'),
  callback: (code: string, state: string) =>
    request<AuthContextInfo & { status: string }>(
      `/auth/callback?code=${encodeURIComponent(code)}&state=${encodeURIComponent(state)}`,
    ),
  logout: () => request<{ status: string }>('/auth/logout', { method: 'POST' }),
  access: (context: ContextHeaders) =>
    request<AccessSummary>(
      '/me/access',
      {},
      {
        organizationId: context.organizationId,
        workspaceId: context.workspaceId,
      },
    ),
  organizations: () => request<{ organizations: OrganizationSummary[] }>('/organizations'),
  organization: (id: string, context: ContextHeaders) =>
    request<OrganizationSummary>(
      `/organizations/${id}`,
      {},
      {
        organizationId: context.organizationId,
      },
    ),
  organizationMembers: (id: string, context: ContextHeaders) =>
    request<{ memberships: OrganizationMembership[] }>(
      `/organizations/${id}/memberships`,
      {},
      {
        organizationId: context.organizationId,
      },
    ),
  createOrganization: (name: string) =>
    request<{ organization: OrganizationSummary; workspace: WorkspaceSummary }>('/organizations', {
      method: 'POST',
      body: JSON.stringify({ name }),
    }),
  workspaces: (context: ContextHeaders) =>
    request<{ workspaces: WorkspaceSummary[] }>(
      '/workspaces',
      {},
      {
        organizationId: context.organizationId,
      },
    ),
  createWorkspace: (name: string, context: ContextHeaders) =>
    request<WorkspaceSummary>(
      `/organizations/${context.organizationId}/workspaces`,
      { method: 'POST', body: JSON.stringify({ name }) },
      { organizationId: context.organizationId },
    ),

  crmRecords: (context: ContextHeaders, query: Record<string, string | number> = {}) => {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(query)) params.set(key, String(value));
    const suffix = params.size ? `?${params.toString()}` : '';
    return request<{ records: CrmRecord[]; total: number }>(`/crm/records${suffix}`, {}, context);
  },
  crmRecord: (id: string, context: ContextHeaders) =>
    request<{ record: CrmRecord; associations: CrmAssociation[] }>(
      `/crm/records/${id}`,
      {},
      context,
    ),
  createCrmRecord: (body: Record<string, unknown>, context: ContextHeaders) =>
    request<CrmRecord>('/crm/records', { method: 'POST', body: JSON.stringify(body) }, context),
  updateCrmRecord: (id: string, body: Record<string, unknown>, context: ContextHeaders) =>
    request<CrmRecord>(
      `/crm/records/${id}`,
      { method: 'PATCH', body: JSON.stringify(body) },
      context,
    ),
  createAssociation: (id: string, body: Record<string, unknown>, context: ContextHeaders) =>
    request<{ status: string }>(
      `/crm/records/${id}/associations`,
      {
        method: 'POST',
        body: JSON.stringify(body),
      },
      context,
    ),
  convertLead: (id: string, context: ContextHeaders) =>
    request<CrmRecord>(`/crm/records/${id}/convert-to-opportunity`, { method: 'POST' }, context),
  moveStage: (id: string, stageId: string, context: ContextHeaders) =>
    request<CrmRecord>(
      `/crm/records/${id}/stage`,
      {
        method: 'POST',
        body: JSON.stringify({ stageId }),
      },
      context,
    ),
  pipelineStages: (context: ContextHeaders) =>
    request<{ stages: PipelineStage[] }>('/crm/pipeline-stages', {}, context),
  createPipelineStage: (body: { name: string; position: number }, context: ContextHeaders) =>
    request<PipelineStage>(
      '/crm/pipeline-stages',
      { method: 'POST', body: JSON.stringify(body) },
      context,
    ),
  crmLists: (context: ContextHeaders) => request<{ lists: CrmList[] }>('/crm/lists', {}, context),
  createCrmList: (body: Record<string, unknown>, context: ContextHeaders) =>
    request<CrmList>('/crm/lists', { method: 'POST', body: JSON.stringify(body) }, context),
  crmListRecords: (id: string, context: ContextHeaders) =>
    request<{
      list: CrmList;
      records: Array<{ record: CrmRecord; listOnlyAttributes?: Record<string, unknown> }>;
    }>(`/crm/lists/${id}/records`, {}, context),
  addListEntry: (id: string, body: Record<string, unknown>, context: ContextHeaders) =>
    request<{ status: string }>(
      `/crm/lists/${id}/entries`,
      {
        method: 'POST',
        body: JSON.stringify(body),
      },
      context,
    ),
  removeListEntry: (id: string, recordId: string, context: ContextHeaders) =>
    request<{ status: string }>(
      `/crm/lists/${id}/entries/${recordId}`,
      { method: 'DELETE' },
      context,
    ),

  tasks: (context: ContextHeaders, query: Record<string, string | number | boolean> = {}) => {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(query)) params.set(key, String(value));
    const suffix = params.size ? `?${params.toString()}` : '';
    return request<{ tasks: Task[]; total: number }>(`/work/tasks${suffix}`, {}, context);
  },
  task: (id: string, context: ContextHeaders) => request<Task>(`/work/tasks/${id}`, {}, context),
  createTask: (body: Record<string, unknown>, context: ContextHeaders) =>
    request<Task>('/work/tasks', { method: 'POST', body: JSON.stringify(body) }, context),
  updateTask: (id: string, body: Record<string, unknown>, context: ContextHeaders) =>
    request<Task>(`/work/tasks/${id}`, { method: 'PATCH', body: JSON.stringify(body) }, context),
  completeTask: (id: string, context: ContextHeaders) =>
    request<Task>(`/work/tasks/${id}/complete`, { method: 'POST' }, context),
  activities: (context: ContextHeaders, relatedRecordId?: string) => {
    const suffix = relatedRecordId ? `?relatedRecordId=${encodeURIComponent(relatedRecordId)}` : '';
    return request<{ activities: Activity[] }>(`/work/activities${suffix}`, {}, context);
  },
  recordActivities: (recordId: string, context: ContextHeaders) =>
    request<{ activities: Activity[] }>(`/work/records/${recordId}/activities`, {}, context),
  createActivity: (body: Record<string, unknown>, context: ContextHeaders) =>
    request<Activity>('/work/activities', { method: 'POST', body: JSON.stringify(body) }, context),
  dashboard: (context: ContextHeaders) => request<DashboardSummary>('/dashboard', {}, context),

  agents: (context: ContextHeaders) => request<{ agents: Agent[] }>('/agents', {}, context),
  agent: (id: string, context: ContextHeaders) =>
    request<{ agent: Agent; versions: AgentVersion[] }>(`/agents/${id}`, {}, context),
  createAgent: (body: Record<string, unknown>, context: ContextHeaders) =>
    request<{ agent: Agent; version: AgentVersion }>(
      '/agents',
      { method: 'POST', body: JSON.stringify(body) },
      context,
    ),
  createAgentVersion: (id: string, body: Record<string, unknown>, context: ContextHeaders) =>
    request<AgentVersion>(
      `/agents/${id}/versions`,
      { method: 'POST', body: JSON.stringify(body) },
      context,
    ),
  setAgentStatus: (id: string, status: 'enabled' | 'disabled', context: ContextHeaders) =>
    request<Agent>(`/agents/${id}/${status}`, { method: 'POST' }, context),
  agentTools: (context: ContextHeaders) =>
    request<{ tools: AgentTool[] }>('/agents/tools', {}, context),
  agentRuns: (context: ContextHeaders) =>
    request<{ runs: AgentRun[] }>('/agents/runs', {}, context),
  agentRun: (id: string, context: ContextHeaders) =>
    request<AgentRunDetail>(`/agents/runs/${id}`, {}, context),
  startAgentRun: (agentId: string, body: Record<string, unknown>, context: ContextHeaders) =>
    request<{ run: AgentRun; outcome: Record<string, unknown>; trace: AgentTraceEvent[] }>(
      `/agents/${agentId}/runs`,
      { method: 'POST', body: JSON.stringify(body) },
      context,
    ),
  resumeAgentRun: (runId: string, body: Record<string, unknown>, context: ContextHeaders) =>
    request<{ run: AgentRun; outcome: Record<string, unknown>; trace: AgentTraceEvent[] }>(
      `/agents/runs/${runId}/resume`,
      { method: 'POST', body: JSON.stringify(body) },
      context,
    ),
  cancelAgentRun: (runId: string, context: ContextHeaders) =>
    request<AgentRun>(`/agents/runs/${runId}/cancel`, { method: 'POST' }, context),
  decideApproval: (id: string, decision: 'approved' | 'rejected', context: ContextHeaders) =>
    request<{ id: string; status: string }>(
      `/durable/approvals/${id}/decide`,
      { method: 'POST', body: JSON.stringify({ decision }) },
      context,
    ),

  workflows: (context: ContextHeaders) =>
    request<{ workflows: WorkflowDefinition[] }>('/workflows', {}, context),
  workflow: (id: string, context: ContextHeaders) =>
    request<{
      definition: WorkflowDefinition;
      versions: WorkflowVersion[];
      executions: WorkflowInstance[];
      draft: {
        version: WorkflowVersion;
        steps: Array<{
          step_key: string;
          step_type: 'action' | 'condition' | 'approval' | 'stop';
          action_key: string | null;
          config: Record<string, unknown>;
          condition: Record<string, unknown> | null;
        }>;
      } | null;
    }>(`/workflows/${id}`, {}, context),
  createWorkflow: (body: Record<string, unknown>, context: ContextHeaders) =>
    request<{ definition: WorkflowDefinition; version: WorkflowVersion }>(
      '/workflows',
      { method: 'POST', body: JSON.stringify(body) },
      context,
    ),
  saveWorkflowDraft: (id: string, body: Record<string, unknown>, context: ContextHeaders) =>
    request<{ version: WorkflowVersion }>(
      `/workflows/${id}/draft`,
      {
        method: 'PUT',
        body: JSON.stringify(body),
      },
      context,
    ),
  publishWorkflow: (id: string, versionId: string, context: ContextHeaders) =>
    request<WorkflowVersion>(
      `/workflows/${id}/versions/${versionId}/publish`,
      { method: 'POST' },
      context,
    ),
  setWorkflowEnabled: (id: string, enabled: boolean, context: ContextHeaders) =>
    request<WorkflowDefinition>(
      `/workflows/${id}/${enabled ? 'enable' : 'disable'}`,
      { method: 'POST' },
      context,
    ),
  workflowActions: (context: ContextHeaders) =>
    request<{ actions: WorkflowActionDefinition[] }>('/workflows/actions', {}, context),
  workflowExecutions: (context: ContextHeaders) =>
    request<{ executions: WorkflowInstance[] }>('/workflows/executions', {}, context),
  workflowExecution: (id: string, context: ContextHeaders) =>
    request<WorkflowExecutionDetail>(`/workflows/executions/${id}`, {}, context),
  runWorkflow: (id: string, body: Record<string, unknown>, context: ContextHeaders) =>
    request<WorkflowExecutionDetail>(
      `/workflows/${id}/run`,
      {
        method: 'POST',
        body: JSON.stringify(body),
      },
      context,
    ),
  resumeWorkflowExecution: (id: string, context: ContextHeaders) =>
    request<WorkflowExecutionDetail>(
      `/workflows/executions/${id}/resume`,
      { method: 'POST' },
      context,
    ),
  cancelWorkflowExecution: (id: string, context: ContextHeaders) =>
    request<WorkflowInstance>(
      `/workflows/executions/${id}/cancel`,
      {
        method: 'POST',
        body: JSON.stringify({}),
      },
      context,
    ),
  replayWorkflowExecution: (id: string, body: Record<string, unknown>, context: ContextHeaders) =>
    request<WorkflowExecutionDetail>(
      `/workflows/executions/${id}/replay`,
      {
        method: 'POST',
        body: JSON.stringify(body),
      },
      context,
    ),
  reconcileWorkflowExecution: (
    id: string,
    body: Record<string, unknown>,
    context: ContextHeaders,
  ) =>
    request<WorkflowInstance>(
      `/workflows/executions/${id}/reconcile`,
      {
        method: 'POST',
        body: JSON.stringify(body),
      },
      context,
    ),
};
