import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  api,
  ApiError,
  type Agent,
  type AgentRun,
  type AgentTool,
  type AgentVersion,
} from './api.js';
import { AppShell } from './components/AppShell.js';
import { Button, Card, DataTable, Field, Notice, StatePanel } from './components/ui.js';
import { useContextHeaders } from './auth-context.js';

interface Feedback {
  message: string;
  reference: string | null;
  denied: boolean;
}

function useFailure(navigate: ReturnType<typeof useNavigate>) {
  return useCallback(
    (error: unknown): Feedback | null => {
      if (error instanceof ApiError && error.status === 401) {
        navigate('/signin?expired=1');
        return null;
      }
      if (error instanceof ApiError && error.status === 403) {
        return { message: 'Access denied.', reference: error.reference ?? null, denied: true };
      }
      return {
        message: error instanceof Error ? error.message : 'The request could not be completed.',
        reference: error instanceof ApiError ? (error.reference ?? null) : null,
        denied: false,
      };
    },
    [navigate],
  );
}

function feedbackPanel(feedback: Feedback | null) {
  if (!feedback) return null;
  return (
    <StatePanel
      kind={feedback.denied ? 'denied' : 'error'}
      title={feedback.denied ? 'Access denied' : 'Request failed'}
      message={feedback.message}
      reference={feedback.reference}
    />
  );
}

function statusLabel(status: string): string {
  return status.replaceAll('_', ' ');
}

export function AgentsPage() {
  const context = useContextHeaders();
  const navigate = useNavigate();
  const failure = useFailure(navigate);
  const [agents, setAgents] = useState<Agent[]>([]);
  const [tools, setTools] = useState<AgentTool[]>([]);
  const [runs, setRuns] = useState<AgentRun[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [instructions, setInstructions] = useState('');
  const [selectedTools, setSelectedTools] = useState<string[]>([]);
  const [prompt, setPrompt] = useState('');
  const [activeAgent, setActiveAgent] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setFeedback(null);
    try {
      const [agentData, toolData, runData] = await Promise.all([
        api.agents(context),
        api.agentTools(context),
        api.agentRuns(context),
      ]);
      setAgents(agentData.agents);
      setTools(toolData.tools);
      setRuns(runData.runs);
    } catch (error) {
      setFeedback(failure(error));
    } finally {
      setLoading(false);
    }
  }, [context, failure]);

  useEffect(() => {
    void load();
  }, [load]);

  const createAgent = async () => {
    if (!name.trim() || !instructions.trim()) return;
    setBusy(true);
    setSuccess(null);
    try {
      await api.createAgent(
        { name: name.trim(), instructions: instructions.trim(), toolKeys: selectedTools },
        context,
      );
      setName('');
      setInstructions('');
      setSelectedTools([]);
      setSuccess('Agent created with an immutable version 1.');
      await load();
    } catch (error) {
      setFeedback(failure(error));
    } finally {
      setBusy(false);
    }
  };

  const startRun = async () => {
    if (!activeAgent || !prompt.trim()) return;
    setBusy(true);
    setSuccess(null);
    try {
      const result = await api.startAgentRun(
        activeAgent,
        { input: prompt.trim(), idempotencyKey: `web-${Date.now()}` },
        context,
      );
      setPrompt('');
      setSuccess(`Execution ${result.run.status}: ${statusLabel(result.run.status)}.`);
      await load();
    } catch (error) {
      setFeedback(failure(error));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AppShell
      title="Agents"
      description="Managed agents with governed tools and inspectable executions."
    >
      {feedbackPanel(feedback)}
      {success && <Notice variant="success" message={success} />}
      <Card title="Configured agents" labelledBy="agents-list-heading">
        {loading ? (
          <StatePanel
            kind="loading"
            title="Loading agents"
            message="Retrieving permitted agents…"
          />
        ) : agents.length === 0 ? (
          <StatePanel
            kind="empty"
            title="No agents"
            message="Create an agent to begin a governed execution."
          />
        ) : (
          <DataTable
            caption="Configured agents"
            columns={[
              {
                key: 'name',
                label: 'Agent',
                render: (agent) => <Link to={`/agents/${agent.id}`}>{agent.name}</Link>,
              },
              { key: 'status', label: 'Status', render: (agent) => statusLabel(agent.status) },
              {
                key: 'principal',
                label: 'Agent principal',
                render: (agent) => (
                  <span className="atlas-mono">{agent.agent_principal_id.slice(0, 8)}…</span>
                ),
              },
            ]}
            rows={agents}
          />
        )}
      </Card>

      <Card title="Register an agent" labelledBy="agents-create-heading">
        <Field id="agent-name" label="Name">
          <input
            id="agent-name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            maxLength={120}
          />
        </Field>
        <Field id="agent-instructions" label="Instructions">
          <textarea
            id="agent-instructions"
            value={instructions}
            onChange={(event) => setInstructions(event.target.value)}
            maxLength={4000}
            rows={3}
          />
        </Field>
        <fieldset className="atlas-tool-list">
          <legend>Registered tools</legend>
          {tools.length === 0 ? (
            <p>No registered tools are available.</p>
          ) : (
            tools.map((tool) => (
              <label key={tool.key}>
                <input
                  type="checkbox"
                  checked={selectedTools.includes(tool.key)}
                  onChange={(event) =>
                    setSelectedTools((current) =>
                      event.target.checked
                        ? [...current, tool.key]
                        : current.filter((key) => key !== tool.key),
                    )
                  }
                />
                {tool.key}{' '}
                <span className="atlas-meta">
                  ({tool.riskTier}
                  {tool.approvalRequired ? ', approval required' : ''})
                </span>
              </label>
            ))
          )}
        </fieldset>
        <div className="button-row">
          <Button variant="primary" onClick={() => void createAgent()} disabled={busy}>
            Create agent
          </Button>
        </div>
      </Card>

      <Card title="Start an execution" labelledBy="agents-run-heading">
        <Field id="run-agent" label="Enabled agent">
          <select
            id="run-agent"
            value={activeAgent}
            onChange={(event) => setActiveAgent(event.target.value)}
          >
            <option value="">Select an agent</option>
            {agents
              .filter((agent) => agent.status === 'enabled')
              .map((agent) => (
                <option key={agent.id} value={agent.id}>
                  {agent.name}
                </option>
              ))}
          </select>
        </Field>
        <Field id="run-input" label="Request">
          <textarea
            id="run-input"
            value={prompt}
            onChange={(event) => setPrompt(event.target.value)}
            maxLength={4000}
            rows={3}
          />
        </Field>
        <div className="button-row">
          <Button
            variant="primary"
            onClick={() => void startRun()}
            disabled={busy || !activeAgent || !prompt.trim()}
          >
            Start execution
          </Button>
        </div>
      </Card>

      <Card title="Recent executions" labelledBy="agents-runs-heading">
        {runs.length === 0 ? (
          <StatePanel
            kind="empty"
            title="No executions"
            message="Executions appear here after an agent run."
          />
        ) : (
          <DataTable
            caption="Recent agent executions"
            columns={[
              { key: 'status', label: 'Status', render: (run) => statusLabel(run.status) },
              {
                key: 'agent',
                label: 'Agent',
                render: (run) => agents.find((a) => a.id === run.agent_id)?.name ?? run.agent_id,
              },
              {
                key: 'detail',
                label: 'Detail',
                render: (run) => <Link to={`/agents/runs/${run.id}`}>Inspect run</Link>,
              },
            ]}
            rows={runs}
          />
        )}
      </Card>
    </AppShell>
  );
}

export function AgentDetailPage() {
  const context = useContextHeaders();
  const navigate = useNavigate();
  const { id = '' } = useParams();
  const failure = useFailure(navigate);
  const [detail, setDetail] = useState<{ agent: Agent; versions: AgentVersion[] } | null>(null);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [instructions, setInstructions] = useState('');
  const [toolKeys, setToolKeys] = useState<string[]>([]);
  const [tools, setTools] = useState<AgentTool[]>([]);

  const load = useCallback(async () => {
    setLoading(true);
    setFeedback(null);
    try {
      const [agentDetail, toolData] = await Promise.all([
        api.agent(id, context),
        api.agentTools(context),
      ]);
      setDetail(agentDetail);
      setTools(toolData.tools);
      setInstructions(agentDetail.versions[0]?.instructions ?? '');
      setToolKeys(agentDetail.versions[0]?.tool_keys ?? []);
    } catch (error) {
      setFeedback(failure(error));
    } finally {
      setLoading(false);
    }
  }, [id, context, failure]);

  useEffect(() => {
    void load();
  }, [load]);

  const changeStatus = async (status: 'enabled' | 'disabled') => {
    try {
      await api.setAgentStatus(id, status, context);
      await load();
    } catch (error) {
      setFeedback(failure(error));
    }
  };

  const addVersion = async () => {
    if (!instructions.trim()) return;
    try {
      await api.createAgentVersion(id, { instructions: instructions.trim(), toolKeys }, context);
      await load();
    } catch (error) {
      setFeedback(failure(error));
    }
  };

  if (loading) {
    return (
      <AppShell title="Agent">
        <StatePanel
          kind="loading"
          title="Loading agent"
          message="Retrieving the permitted agent…"
        />
      </AppShell>
    );
  }
  if (!detail) {
    return (
      <AppShell title="Agent">
        {feedbackPanel(feedback)}
        <StatePanel kind="empty" title="Agent not found" message="This agent is unavailable." />
      </AppShell>
    );
  }

  return (
    <AppShell title={detail.agent.name} description={detail.agent.description || undefined}>
      {feedbackPanel(feedback)}
      <Card title="Identity and lifecycle" labelledBy="agent-identity-heading">
        <dl className="atlas-details">
          <dt>Status</dt>
          <dd>{statusLabel(detail.agent.status)}</dd>
          <dt>Agent principal</dt>
          <dd className="atlas-mono">{detail.agent.agent_principal_id}</dd>
          <dt>Named identity</dt>
          <dd>ATLAS agent principal — no user credentials or session are reused.</dd>
        </dl>
        <div className="button-row">
          <Button
            onClick={() => void changeStatus('enabled')}
            disabled={detail.agent.status === 'enabled'}
          >
            Enable
          </Button>
          <Button
            onClick={() => void changeStatus('disabled')}
            disabled={detail.agent.status === 'disabled'}
          >
            Disable
          </Button>
          <Link to="/agents">View executions</Link>
        </div>
      </Card>

      <Card title="Immutable versions" labelledBy="agent-versions-heading">
        <DataTable
          caption="Agent versions"
          columns={[
            { key: 'version', label: 'Version', render: (version) => version.version },
            { key: 'adapter', label: 'Adapter', render: (version) => version.provider_adapter },
            {
              key: 'tools',
              label: 'Tools',
              render: (version) => version.tool_keys.join(', ') || 'None',
            },
          ]}
          rows={detail.versions}
        />
      </Card>

      <Card title="Create a new version" labelledBy="agent-version-create-heading">
        <Field id="version-instructions" label="Instructions">
          <textarea
            id="version-instructions"
            value={instructions}
            onChange={(event) => setInstructions(event.target.value)}
            rows={3}
          />
        </Field>
        <fieldset className="atlas-tool-list">
          <legend>Tool allowlist</legend>
          {tools.map((tool) => (
            <label key={tool.key}>
              <input
                type="checkbox"
                checked={toolKeys.includes(tool.key)}
                onChange={(event) =>
                  setToolKeys((current) =>
                    event.target.checked
                      ? [...current, tool.key]
                      : current.filter((key) => key !== tool.key),
                  )
                }
              />
              {tool.key}
            </label>
          ))}
        </fieldset>
        <div className="button-row">
          <Button variant="primary" onClick={() => void addVersion()}>
            Create immutable version
          </Button>
        </div>
      </Card>
    </AppShell>
  );
}

export function AgentRunDetailPage() {
  const context = useContextHeaders();
  const navigate = useNavigate();
  const { id = '' } = useParams();
  const failure = useFailure(navigate);
  const [detail, setDetail] = useState<Awaited<ReturnType<typeof api.agentRun>> | null>(null);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [loading, setLoading] = useState(true);
  const [prompt, setPrompt] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setFeedback(null);
    try {
      setDetail(await api.agentRun(id, context));
    } catch (error) {
      setFeedback(failure(error));
    } finally {
      setLoading(false);
    }
  }, [id, context, failure]);

  useEffect(() => {
    void load();
  }, [load]);

  const decide = async (decision: 'approved' | 'rejected') => {
    const approvalId = (detail?.approval as { id?: string } | null)?.id;
    if (!approvalId) return;
    try {
      await api.decideApproval(approvalId, decision, context);
      await load();
    } catch (error) {
      setFeedback(failure(error));
    }
  };

  const resume = async () => {
    const operation = detail?.approval as {
      fingerprint_input?: { parameters?: Record<string, unknown> };
    } | null;
    const toolKey = operation?.fingerprint_input?.parameters?.toolKey;
    const recordId = operation?.fingerprint_input?.parameters?.recordId;
    if (!toolKey || !recordId || !prompt.trim()) return;
    try {
      await api.resumeAgentRun(
        id,
        {
          input: prompt.trim(),
          tool: {
            key: toolKey,
            parameters: {
              recordId,
              patch:
                (operation?.fingerprint_input?.parameters?.patch as Record<string, string>) ?? {},
            },
          },
          idempotencyKey: `web-resume-${Date.now()}`,
        },
        context,
      );
      setPrompt('');
      await load();
    } catch (error) {
      setFeedback(failure(error));
    }
  };

  const halt = async () => {
    try {
      await api.cancelAgentRun(id, context);
      await load();
    } catch (error) {
      setFeedback(failure(error));
    }
  };

  if (loading) {
    return (
      <AppShell title="Execution">
        <StatePanel
          kind="loading"
          title="Loading execution"
          message="Retrieving the permitted trace…"
        />
      </AppShell>
    );
  }
  if (!detail) {
    return (
      <AppShell title="Execution">
        {feedbackPanel(feedback)}
        <StatePanel
          kind="empty"
          title="Execution not found"
          message="This execution is unavailable."
        />
      </AppShell>
    );
  }

  const outcome = detail.run.outcome ?? {};
  const approval = detail.approval as {
    id?: string;
    status?: string;
    operation_fingerprint?: string;
    fingerprint_input?: Record<string, unknown>;
    expires_at?: string;
  } | null;

  return (
    <AppShell title="Agent execution" description={`Agent version ${detail.version.version}`}>
      {feedbackPanel(feedback)}
      <Card title="Outcome" labelledBy="run-outcome-heading">
        <dl className="atlas-details">
          <dt>Status</dt>
          <dd>{statusLabel(detail.run.status)}</dd>
          <dt>Agent version</dt>
          <dd>{detail.version.version}</dd>
          <dt>Agent principal</dt>
          <dd className="atlas-mono">{detail.run.agent_principal_id}</dd>
          <dt>Requesting principal</dt>
          <dd className="atlas-mono">{detail.run.requested_by}</dd>
          <dt>Halt reason</dt>
          <dd>{detail.run.halt_reason ?? 'None'}</dd>
          <dt>Result</dt>
          <dd>{typeof outcome.reason === 'string' ? outcome.reason : JSON.stringify(outcome)}</dd>
        </dl>
        {detail.run.status !== 'completed' &&
          detail.run.status !== 'failed' &&
          detail.run.status !== 'halted' && (
            <div className="button-row">
              <Button onClick={() => void halt()}>Halt execution</Button>
            </div>
          )}
      </Card>

      {approval && (
        <Card title="Exact proposed operation" labelledBy="run-approval-heading">
          <dl className="atlas-details">
            <dt>Approval</dt>
            <dd>{approval.status ?? 'pending'}</dd>
            <dt>Fingerprint</dt>
            <dd className="atlas-mono">{approval.operation_fingerprint ?? 'unavailable'}</dd>
            <dt>Expires</dt>
            <dd>{approval.expires_at ?? 'unavailable'}</dd>
          </dl>
          <pre className="atlas-operation">
            {JSON.stringify(approval.fingerprint_input ?? {}, null, 2)}
          </pre>
          {approval.status === 'pending' && (
            <div className="button-row">
              <Button variant="primary" onClick={() => void decide('approved')}>
                Approve exact operation
              </Button>
              <Button onClick={() => void decide('rejected')}>Reject</Button>
            </div>
          )}
          {approval.status === 'approved' && detail.run.status === 'awaiting_approval' && (
            <div>
              <Field id="resume-input" label="Confirmation request">
                <input
                  id="resume-input"
                  value={prompt}
                  onChange={(event) => setPrompt(event.target.value)}
                />
              </Field>
              <div className="button-row">
                <Button variant="primary" onClick={() => void resume()} disabled={!prompt.trim()}>
                  Execute with one-time approval
                </Button>
              </div>
            </div>
          )}
        </Card>
      )}

      <Card title="Trace" labelledBy="run-trace-heading">
        {detail.trace.length === 0 ? (
          <StatePanel
            kind="empty"
            title="No trace events"
            message="No durable trace events were recorded."
          />
        ) : (
          <DataTable
            caption="Agent trace"
            columns={[
              { key: 'sequence', label: '#', render: (event) => event.sequence },
              { key: 'event', label: 'Event', render: (event) => event.event_type },
              {
                key: 'actor',
                label: 'Actor',
                render: (event) => (
                  <span className="atlas-mono">{event.actor_id.slice(0, 8)}…</span>
                ),
              },
              { key: 'at', label: 'Recorded', render: (event) => event.created_at },
            ]}
            rows={detail.trace}
          />
        )}
      </Card>
    </AppShell>
  );
}

export function agentRunPath(id: string): string {
  return `/agents/runs/${id}`;
}
