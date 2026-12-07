import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  api,
  ApiError,
  type WorkflowActionDefinition,
  type WorkflowDefinition,
  type WorkflowExecutionDetail,
  type WorkflowInstance,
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

export function statusText(status: string): string {
  return status.replaceAll('_', ' ');
}

interface DraftStep {
  stepKey: string;
  stepType: 'action' | 'condition' | 'approval' | 'stop';
  actionKey?: string;
  config: Record<string, unknown>;
  condition?: { field: string; operator: string; value?: string };
}

const ACTION_FIELDS: Record<string, Array<{ key: string; label: string; nested?: string }>> = {
  'crm.record.lookup': [
    { key: 'search', label: 'Search text' },
    { key: 'recordId', label: 'Record ID (optional)' },
  ],
  'work.task.create': [
    { key: 'title', label: 'Task title' },
    { key: 'relatedRecordId', label: 'Related record ID (optional)' },
  ],
  'work.activity.record': [
    { key: 'summary', label: 'Activity summary' },
    { key: 'relatedRecordId', label: 'Related record ID (optional)' },
  ],
  'crm.record.update': [
    { key: 'recordId', label: 'Record ID' },
    { key: 'name', label: 'New record name', nested: 'patch' },
  ],
};

function configValue(
  config: Record<string, unknown>,
  field: { key: string; nested?: string },
): string {
  const value = field.nested
    ? (config[field.nested] as Record<string, unknown> | undefined)?.[field.key]
    : config[field.key];
  return typeof value === 'string' ? value : '';
}

function setConfigValue(
  config: Record<string, unknown>,
  field: { key: string; nested?: string },
  value: string,
): Record<string, unknown> {
  if (!field.nested) return { ...config, [field.key]: value };
  const nested = { ...((config[field.nested] as Record<string, unknown>) ?? {}) };
  nested[field.key] = value;
  return { ...config, [field.nested]: nested };
}

function StepEditor({
  steps,
  actions,
  onChange,
}: {
  steps: DraftStep[];
  actions: WorkflowActionDefinition[];
  onChange: (steps: DraftStep[]) => void;
}) {
  const update = (index: number, patch: Partial<DraftStep>) =>
    onChange(steps.map((step, i) => (i === index ? { ...step, ...patch } : step)));
  return (
    <div>
      {steps.map((step, index) => (
        <div key={index} className="step-editor">
          <div className="step-editor-head">
            <strong>Step {index + 1}</strong>
            <Button
              variant="text"
              onClick={() => onChange(steps.filter((_, i) => i !== index))}
              aria-label={`Remove step ${index + 1}`}
            >
              Remove
            </Button>
          </div>
          <div className="filter-row">
            <Field id={`step-key-${index}`} label="Step key">
              <input
                id={`step-key-${index}`}
                value={step.stepKey}
                onChange={(event) => update(index, { stepKey: event.target.value })}
              />
            </Field>
            <Field id={`step-type-${index}`} label="Type">
              <select
                id={`step-type-${index}`}
                value={step.stepType}
                onChange={(event) =>
                  update(index, {
                    stepType: event.target.value as DraftStep['stepType'],
                    actionKey: undefined,
                    config: {},
                  })
                }
              >
                <option value="action">Action</option>
                <option value="approval">Approval-required action</option>
                <option value="condition">Condition</option>
                <option value="stop">Stop</option>
              </select>
            </Field>
            {(step.stepType === 'action' || step.stepType === 'approval') && (
              <Field id={`step-action-${index}`} label="Registered action">
                <select
                  id={`step-action-${index}`}
                  value={step.actionKey ?? ''}
                  onChange={(event) => update(index, { actionKey: event.target.value, config: {} })}
                >
                  <option value="">Select an action</option>
                  {actions
                    .filter((action) =>
                      step.stepType === 'approval'
                        ? action.approvalRequired
                        : !action.approvalRequired,
                    )
                    .map((action) => (
                      <option key={action.key} value={action.key}>
                        {action.key} ({action.riskTier})
                      </option>
                    ))}
                </select>
              </Field>
            )}
          </div>
          {step.stepType === 'condition' && (
            <div className="filter-row">
              <Field id={`cond-field-${index}`} label="Field">
                <input
                  id={`cond-field-${index}`}
                  placeholder="trigger.recordId"
                  value={step.condition?.field ?? ''}
                  onChange={(event) =>
                    update(index, {
                      condition: {
                        field: event.target.value,
                        operator: step.condition?.operator ?? 'exists',
                        value: step.condition?.value,
                      },
                    })
                  }
                />
              </Field>
              <Field id={`cond-op-${index}`} label="Operator">
                <select
                  id={`cond-op-${index}`}
                  value={step.condition?.operator ?? 'exists'}
                  onChange={(event) =>
                    update(index, {
                      condition: {
                        field: step.condition?.field ?? '',
                        operator: event.target.value,
                        value: step.condition?.value,
                      },
                    })
                  }
                >
                  {['exists', 'equals', 'not_equals', 'in', 'greater_than', 'less_than'].map(
                    (operator) => (
                      <option key={operator} value={operator}>
                        {operator}
                      </option>
                    ),
                  )}
                </select>
              </Field>
              <Field id={`cond-value-${index}`} label="Value">
                <input
                  id={`cond-value-${index}`}
                  value={step.condition?.value ?? ''}
                  onChange={(event) =>
                    update(index, {
                      condition: {
                        field: step.condition?.field ?? '',
                        operator: step.condition?.operator ?? 'exists',
                        value: event.target.value,
                      },
                    })
                  }
                />
              </Field>
            </div>
          )}
          {step.actionKey &&
            step.stepType !== 'condition' &&
            (ACTION_FIELDS[step.actionKey] ?? []).map((field) => (
              <Field key={field.key} id={`cfg-${index}-${field.key}`} label={field.label}>
                <input
                  id={`cfg-${index}-${field.key}`}
                  value={configValue(step.config, field)}
                  onChange={(event) =>
                    update(index, {
                      config: setConfigValue(step.config, field, event.target.value),
                    })
                  }
                />
              </Field>
            ))}
          {step.stepType === 'stop' && (
            <Field id={`stop-msg-${index}`} label="Stop message (optional)">
              <input
                id={`stop-msg-${index}`}
                value={typeof step.config.message === 'string' ? step.config.message : ''}
                onChange={(event) => update(index, { config: { message: event.target.value } })}
              />
            </Field>
          )}
        </div>
      ))}
      <Button
        onClick={() =>
          onChange([
            ...steps,
            { stepKey: `step-${steps.length + 1}`, stepType: 'action', config: {} },
          ])
        }
      >
        Add step
      </Button>
    </div>
  );
}

function toDraftSteps(
  steps: Array<{
    step_key: string;
    step_type: 'action' | 'condition' | 'approval' | 'stop';
    action_key: string | null;
    config: Record<string, unknown>;
    condition: Record<string, unknown> | null;
  }>,
): DraftStep[] {
  return steps.map((step) => ({
    stepKey: step.step_key,
    stepType: step.step_type,
    actionKey: step.action_key ?? undefined,
    config: step.config,
    condition: step.condition
      ? {
          field: String(step.condition.field ?? ''),
          operator: String(step.condition.operator ?? 'exists'),
          value: step.condition.value === undefined ? undefined : String(step.condition.value),
        }
      : undefined,
  }));
}

function draftBody(
  steps: DraftStep[],
  triggerType: string,
  triggerConfig: Record<string, unknown>,
) {
  return {
    triggerType,
    triggerConfig,
    steps: steps.map((step) => ({
      stepKey: step.stepKey,
      stepType: step.stepType,
      actionKey: step.actionKey,
      config: step.config,
      condition: step.condition
        ? {
            field: step.condition.field,
            operator: step.condition.operator,
            ...(step.condition.value === undefined || step.condition.value === ''
              ? {}
              : { value: step.condition.value }),
          }
        : undefined,
    })),
  };
}

function TriggerFields({
  triggerType,
  setTriggerType,
  triggerConfig,
  setTriggerConfig,
}: {
  triggerType: string;
  setTriggerType: (value: string) => void;
  triggerConfig: Record<string, unknown>;
  setTriggerConfig: (value: Record<string, unknown>) => void;
}) {
  return (
    <div className="filter-row">
      <Field id="trigger-type" label="Trigger">
        <select
          id="trigger-type"
          value={triggerType}
          onChange={(event) => {
            setTriggerType(event.target.value);
            setTriggerConfig({});
          }}
        >
          <option value="manual">Manual</option>
          <option value="record_event">Record event</option>
          <option value="schedule">Schedule</option>
          <option value="internal_event">Internal event</option>
        </select>
      </Field>
      {triggerType === 'record_event' && (
        <>
          <Field id="trigger-record-type" label="Record type">
            <select
              id="trigger-record-type"
              value={String(triggerConfig.recordType ?? '')}
              onChange={(event) =>
                setTriggerConfig({ ...triggerConfig, recordType: event.target.value || undefined })
              }
            >
              <option value="">Any</option>
              <option value="customer">Customer</option>
              <option value="company">Company</option>
              <option value="lead">Lead</option>
              <option value="opportunity">Opportunity</option>
            </select>
          </Field>
          <Field id="trigger-event" label="Event">
            <select
              id="trigger-event"
              value={String(triggerConfig.event ?? '')}
              onChange={(event) =>
                setTriggerConfig({ ...triggerConfig, event: event.target.value || undefined })
              }
            >
              <option value="">Any</option>
              <option value="created">Created</option>
              <option value="updated">Updated</option>
            </select>
          </Field>
        </>
      )}
      {triggerType === 'schedule' && (
        <Field id="trigger-cron" label="Cron (UTC, five fields)">
          <input
            id="trigger-cron"
            placeholder="*/10 * * * *"
            value={String(triggerConfig.cron ?? '')}
            onChange={(event) => setTriggerConfig({ ...triggerConfig, cron: event.target.value })}
          />
        </Field>
      )}
      {triggerType === 'internal_event' && (
        <Field id="trigger-internal" label="Internal event">
          <select
            id="trigger-internal"
            value={String(triggerConfig.event ?? '')}
            onChange={(event) => setTriggerConfig({ ...triggerConfig, event: event.target.value })}
          >
            <option value="workflow.instance.completed">workflow.instance.completed</option>
            <option value="agent.run.completed">agent.run.completed</option>
          </select>
        </Field>
      )}
    </div>
  );
}

export function WorkflowListPage() {
  const context = useContextHeaders();
  const navigate = useNavigate();
  const failure = useFailure(navigate);
  const [workflows, setWorkflows] = useState<WorkflowDefinition[]>([]);
  const [actions, setActions] = useState<WorkflowActionDefinition[]>([]);
  const [executions, setExecutions] = useState<WorkflowInstance[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [triggerType, setTriggerType] = useState('manual');
  const [triggerConfig, setTriggerConfig] = useState<Record<string, unknown>>({});
  const [steps, setSteps] = useState<DraftStep[]>([
    { stepKey: 'step-1', stepType: 'action', config: {} },
  ]);

  const load = useCallback(async () => {
    setLoading(true);
    setFeedback(null);
    try {
      const [workflowData, actionData, executionData] = await Promise.all([
        api.workflows(context),
        api.workflowActions(context),
        api.workflowExecutions(context),
      ]);
      setWorkflows(workflowData.workflows);
      setActions(actionData.actions);
      setExecutions(executionData.executions);
    } catch (error) {
      setFeedback(failure(error));
    } finally {
      setLoading(false);
    }
  }, [context, failure]);

  useEffect(() => {
    void load();
  }, [load]);

  const create = async () => {
    if (!name.trim() || steps.length === 0) return;
    setSuccess(null);
    try {
      const created = await api.createWorkflow(
        {
          name: name.trim(),
          description: description.trim() || undefined,
          draft: draftBody(steps, triggerType, triggerConfig),
        },
        context,
      );
      setName('');
      setDescription('');
      setSteps([{ stepKey: 'step-1', stepType: 'action', config: {} }]);
      setSuccess('Workflow created. Publish its draft to make it executable.');
      navigate(`/workflows/${created.definition.id}`);
    } catch (error) {
      setFeedback(failure(error));
    }
  };

  return (
    <AppShell
      title="Workflows"
      description="Versioned, durable business processes. Published versions are immutable; running instances keep their pinned version."
    >
      {feedbackPanel(feedback)}
      {success && <Notice variant="success" message={success} />}
      <Card title="Configured workflows" labelledBy="workflows-list-heading">
        {loading ? (
          <StatePanel
            kind="loading"
            title="Loading workflows"
            message="Retrieving permitted workflows…"
          />
        ) : workflows.length === 0 ? (
          <StatePanel
            kind="empty"
            title="No workflows"
            message="Create a workflow to automate a business process."
          />
        ) : (
          <DataTable
            caption="Configured workflows"
            columns={[
              {
                key: 'name',
                label: 'Workflow',
                render: (workflow) => (
                  <div>
                    <Link to={`/workflows/${workflow.id}`}>{workflow.name}</Link>
                    <div className="atlas-meta">{workflow.description}</div>
                  </div>
                ),
              },
              {
                key: 'enabled',
                label: 'State',
                render: (workflow) => (
                  <span className={`badge ${workflow.enabled ? 'badge-success' : 'badge-ink'}`}>
                    {workflow.enabled ? 'Enabled' : 'Disabled'}
                  </span>
                ),
              },
              {
                key: 'executions',
                label: 'Executions',
                render: (workflow) =>
                  String(executions.filter((run) => run.definition_id === workflow.id).length),
              },
            ]}
            rows={workflows}
          />
        )}
      </Card>

      <Card title="Create a workflow" labelledBy="workflows-create-heading">
        <Field id="workflow-name" label="Name">
          <input
            id="workflow-name"
            value={name}
            maxLength={120}
            onChange={(event) => setName(event.target.value)}
          />
        </Field>
        <Field id="workflow-description" label="Description (optional)">
          <input
            id="workflow-description"
            value={description}
            maxLength={500}
            onChange={(event) => setDescription(event.target.value)}
          />
        </Field>
        <TriggerFields
          triggerType={triggerType}
          setTriggerType={setTriggerType}
          triggerConfig={triggerConfig}
          setTriggerConfig={setTriggerConfig}
        />
        <h3>Typed steps</h3>
        <StepEditor steps={steps} actions={actions} onChange={setSteps} />
        <div className="button-row">
          <Button variant="primary" onClick={() => void create()} disabled={!name.trim()}>
            Create draft workflow
          </Button>
        </div>
      </Card>

      <Card title="Recent executions" labelledBy="workflows-executions-heading">
        {executions.length === 0 ? (
          <StatePanel
            kind="empty"
            title="No executions"
            message="Executions appear here after a workflow runs."
          />
        ) : (
          <DataTable
            caption="Recent workflow executions"
            columns={[
              {
                key: 'status',
                label: 'Status',
                render: (run) => statusText(run.status),
              },
              { key: 'trigger', label: 'Trigger', render: (run) => statusText(run.trigger_type) },
              {
                key: 'detail',
                label: 'Detail',
                render: (run) => (
                  <Link to={`/workflows/executions/${run.id}`}>Inspect execution</Link>
                ),
              },
            ]}
            rows={executions}
          />
        )}
      </Card>
    </AppShell>
  );
}

export function WorkflowDetailPage() {
  const context = useContextHeaders();
  const navigate = useNavigate();
  const { id = '' } = useParams();
  const failure = useFailure(navigate);
  const [detail, setDetail] = useState<Awaited<ReturnType<typeof api.workflow>> | null>(null);
  const [actions, setActions] = useState<WorkflowActionDefinition[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [triggerType, setTriggerType] = useState('manual');
  const [triggerConfig, setTriggerConfig] = useState<Record<string, unknown>>({});
  const [steps, setSteps] = useState<DraftStep[]>([]);
  const [runParameters, setRunParameters] = useState('{}');
  const [runKey, setRunKey] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setFeedback(null);
    try {
      const [workflowDetail, actionData] = await Promise.all([
        api.workflow(id, context),
        api.workflowActions(context),
      ]);
      setDetail(workflowDetail);
      setActions(actionData.actions);
      const draft = workflowDetail.draft;
      if (draft) {
        setTriggerType(draft.version.trigger_type);
        setTriggerConfig(draft.version.trigger_config);
        setSteps(toDraftSteps(draft.steps));
      } else if (workflowDetail.versions[0]) {
        setTriggerType(workflowDetail.versions[0].trigger_type);
        setTriggerConfig(workflowDetail.versions[0].trigger_config);
        setSteps([]);
      }
    } catch (error) {
      setFeedback(failure(error));
    } finally {
      setLoading(false);
    }
  }, [id, context, failure]);

  useEffect(() => {
    void load();
  }, [load]);

  const saveDraft = async () => {
    setSuccess(null);
    try {
      await api.saveWorkflowDraft(id, draftBody(steps, triggerType, triggerConfig), context);
      setSuccess('Draft saved.');
      await load();
    } catch (error) {
      setFeedback(failure(error));
    }
  };

  const publish = async (versionId: string) => {
    setSuccess(null);
    try {
      await api.publishWorkflow(id, versionId, context);
      setSuccess('Version published. It is now immutable.');
      await load();
    } catch (error) {
      setFeedback(failure(error));
    }
  };

  const toggle = async (enabled: boolean) => {
    try {
      await api.setWorkflowEnabled(id, enabled, context);
      await load();
    } catch (error) {
      setFeedback(failure(error));
    }
  };

  const run = async () => {
    setSuccess(null);
    try {
      let parameters: Record<string, unknown> = {};
      try {
        parameters = JSON.parse(runParameters || '{}') as Record<string, unknown>;
      } catch {
        setFeedback({
          message: 'Run parameters must be valid JSON.',
          reference: null,
          denied: false,
        });
        return;
      }
      const result = await api.runWorkflow(
        id,
        { parameters, idempotencyKey: runKey.trim() || `web-${Date.now()}` },
        context,
      );
      setRunKey('');
      navigate(`/workflows/executions/${result.instance.id}`);
    } catch (error) {
      setFeedback(failure(error));
    }
  };

  if (loading) {
    return (
      <AppShell title="Workflow">
        <StatePanel
          kind="loading"
          title="Loading workflow"
          message="Retrieving the permitted workflow…"
        />
      </AppShell>
    );
  }
  if (!detail) {
    return (
      <AppShell title="Workflow">
        {feedbackPanel(feedback)}
        <StatePanel
          kind="empty"
          title="Workflow not found"
          message="This workflow is unavailable."
        />
      </AppShell>
    );
  }

  const draft = detail.draft;
  return (
    <AppShell
      title={detail.definition.name}
      description={detail.definition.description || undefined}
    >
      {feedbackPanel(feedback)}
      {success && <Notice variant="success" message={success} />}
      <Card title="Definition" labelledBy="workflow-definition-heading">
        <dl className="atlas-details">
          <dt>State</dt>
          <dd>{detail.definition.enabled ? 'Enabled' : 'Disabled'}</dd>
          <dt>Versions</dt>
          <dd>{detail.versions.length}</dd>
          <dt>Executions</dt>
          <dd>{detail.executions.length}</dd>
        </dl>
        <div className="button-row">
          <Button onClick={() => void toggle(!detail.definition.enabled)}>
            {detail.definition.enabled ? 'Disable' : 'Enable'}
          </Button>
        </div>
      </Card>

      <Card title="Version history" labelledBy="workflow-versions-heading">
        <DataTable
          caption="Workflow versions"
          columns={[
            { key: 'version', label: 'Version', render: (version) => version.version },
            { key: 'state', label: 'State', render: (version) => version.state },
            {
              key: 'trigger',
              label: 'Trigger',
              render: (version) => statusText(version.trigger_type),
            },
            {
              key: 'checksum',
              label: 'Checksum',
              render: (version) => (
                <span className="atlas-mono">{version.checksum?.slice(0, 12) ?? '—'}</span>
              ),
            },
            {
              key: 'publish',
              label: 'Action',
              render: (version) =>
                version.state === 'draft' ? (
                  <Button onClick={() => void publish(version.id)}>Publish</Button>
                ) : (
                  'Immutable'
                ),
            },
          ]}
          rows={detail.versions}
        />
      </Card>

      <Card
        title={draft ? `Edit draft v${draft.version.version}` : 'Create a new draft'}
        labelledBy="workflow-draft-heading"
      >
        <TriggerFields
          triggerType={triggerType}
          setTriggerType={setTriggerType}
          triggerConfig={triggerConfig}
          setTriggerConfig={setTriggerConfig}
        />
        <StepEditor steps={steps} actions={actions} onChange={setSteps} />
        <div className="button-row">
          <Button variant="primary" onClick={() => void saveDraft()}>
            Save draft
          </Button>
        </div>
      </Card>

      <Card title="Start manually" labelledBy="workflow-run-heading">
        <Field id="run-parameters" label="Trigger parameters (JSON)">
          <textarea
            id="run-parameters"
            rows={3}
            value={runParameters}
            onChange={(event) => setRunParameters(event.target.value)}
          />
        </Field>
        <Field id="run-key" label="Idempotency key (optional)">
          <input id="run-key" value={runKey} onChange={(event) => setRunKey(event.target.value)} />
        </Field>
        <div className="button-row">
          <Button variant="primary" onClick={() => void run()}>
            Start workflow
          </Button>
        </div>
      </Card>

      <Card title="Executions" labelledBy="workflow-executions-heading">
        {detail.executions.length === 0 ? (
          <StatePanel kind="empty" title="No executions" message="This workflow has not run yet." />
        ) : (
          <DataTable
            caption="Workflow executions"
            columns={[
              { key: 'status', label: 'Status', render: (run) => statusText(run.status) },
              {
                key: 'version',
                label: 'Pinned version',
                render: (run) => run.version_id.slice(0, 8),
              },
              {
                key: 'detail',
                label: 'Detail',
                render: (run) => <Link to={`/workflows/executions/${run.id}`}>Inspect</Link>,
              },
            ]}
            rows={detail.executions}
          />
        )}
      </Card>
    </AppShell>
  );
}

export function WorkflowExecutionPage() {
  const context = useContextHeaders();
  const navigate = useNavigate();
  const { id = '' } = useParams();
  const failure = useFailure(navigate);
  const [detail, setDetail] = useState<WorkflowExecutionDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [replayReason, setReplayReason] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setFeedback(null);
    try {
      setDetail(await api.workflowExecution(id, context));
    } catch (error) {
      setFeedback(failure(error));
    } finally {
      setLoading(false);
    }
  }, [id, context, failure]);

  useEffect(() => {
    void load();
  }, [load]);

  const act = async (action: () => Promise<unknown>) => {
    try {
      await action();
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
          message="Retrieving the permitted execution…"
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

  const { instance, version, approvals, stepRuns, events } = detail;
  const approvedApproval = approvals.find((approval) => approval.status === 'approved');
  const terminal = ['completed', 'cancelled', 'failed', 'dead_letter'].includes(instance.status);

  return (
    <AppShell
      title="Workflow execution"
      description={`Pinned definition version ${version.version}`}
    >
      {feedbackPanel(feedback)}
      <Card title="Execution state" labelledBy="execution-state-heading">
        <dl className="atlas-details">
          <dt>Status</dt>
          <dd>{statusText(instance.status)}</dd>
          <dt>Instance</dt>
          <dd className="atlas-mono">{instance.id}</dd>
          <dt>Trigger</dt>
          <dd>{statusText(instance.trigger_type)}</dd>
          <dt>Requested by</dt>
          <dd className="atlas-mono">{instance.requested_by}</dd>
          <dt>Attempt</dt>
          <dd>{instance.attempt}</dd>
          <dt>Outcome</dt>
          <dd>{instance.outcome ? JSON.stringify(instance.outcome) : 'Not recorded'}</dd>
        </dl>
        <div className="button-row">
          {!terminal && (
            <Button
              variant="destructive"
              onClick={() => void act(() => api.cancelWorkflowExecution(id, context))}
            >
              Cancel workflow
            </Button>
          )}
          {approvedApproval && instance.status === 'waiting' && (
            <Button
              variant="primary"
              onClick={() => void act(() => api.resumeWorkflowExecution(id, context))}
            >
              Execute with one-time approval
            </Button>
          )}
          {['failed', 'dead_letter', 'unresolved'].includes(instance.status) && (
            <Button
              onClick={() =>
                void act(() =>
                  api.replayWorkflowExecution(
                    id,
                    {
                      idempotencyKey: `web-replay-${Date.now()}`,
                      reason: replayReason || 'operator replay',
                    },
                    context,
                  ),
                )
              }
            >
              Replay with current authority
            </Button>
          )}
          {instance.status === 'unresolved' && (
            <Button
              onClick={() =>
                void act(() =>
                  api.reconcileWorkflowExecution(
                    id,
                    { resolution: 'confirmed', detail: { source: 'operator review' } },
                    context,
                  ),
                )
              }
            >
              Reconcile uncertain outcome
            </Button>
          )}
        </div>
        {['failed', 'dead_letter', 'unresolved'].includes(instance.status) && (
          <Field id="replay-reason" label="Replay reason">
            <input
              id="replay-reason"
              value={replayReason}
              onChange={(event) => setReplayReason(event.target.value)}
            />
          </Field>
        )}
      </Card>

      {approvals.length > 0 && (
        <Card title="Approval" labelledBy="execution-approval-heading">
          {approvals.map((approval) => (
            <div key={approval.id} className="approval-block">
              <dl className="atlas-details">
                <dt>Status</dt>
                <dd>{approval.status}</dd>
                <dt>Requested by</dt>
                <dd className="atlas-mono">{approval.requested_by}</dd>
                <dt>Expires</dt>
                <dd>{approval.expires_at}</dd>
                <dt>Fingerprint</dt>
                <dd className="atlas-mono">{approval.operation_fingerprint}</dd>
              </dl>
              <h3>Exact proposed operation</h3>
              <pre className="atlas-operation">
                {JSON.stringify(approval.fingerprint_input, null, 2)}
              </pre>
              {approval.status === 'pending' && (
                <div className="button-row">
                  <Button
                    variant="primary"
                    onClick={() =>
                      void act(() => api.decideApproval(approval.id, 'approved', context))
                    }
                  >
                    Approve exact operation
                  </Button>
                  <Button
                    onClick={() =>
                      void act(() => api.decideApproval(approval.id, 'rejected', context))
                    }
                  >
                    Reject
                  </Button>
                </div>
              )}
            </div>
          ))}
        </Card>
      )}

      <Card title="Step history" labelledBy="execution-steps-heading">
        {stepRuns.length === 0 ? (
          <StatePanel kind="empty" title="No steps" message="No step has executed yet." />
        ) : (
          <DataTable
            caption="Step runs"
            columns={[
              { key: 'step', label: 'Step', render: (run) => run.step_key },
              { key: 'attempt', label: 'Attempt', render: (run) => run.attempt },
              { key: 'status', label: 'Status', render: (run) => statusText(run.status) },
              {
                key: 'output',
                label: 'Output',
                render: (run) => (
                  <span className="atlas-mono">
                    {run.output ? JSON.stringify(run.output).slice(0, 80) : '—'}
                  </span>
                ),
              },
              { key: 'error', label: 'Failure', render: (run) => run.error_code ?? '—' },
            ]}
            rows={stepRuns}
          />
        )}
      </Card>

      <Card title="Operational history" labelledBy="execution-events-heading">
        <ol className="atlas-timeline">
          {events.map((event) => (
            <li key={event.id}>
              <strong>{event.event_type}</strong>
              <span className="atlas-meta">
                {' '}
                {event.from_status ? `${event.from_status} → ` : ''}
                {event.to_status ?? ''} · {event.created_at}
              </span>
            </li>
          ))}
        </ol>
        <p className="atlas-meta">
          Operational history is separate from the immutable audit trail.
        </p>
      </Card>
    </AppShell>
  );
}

export function workflowLink(id: string): string {
  return `/workflows/${id}`;
}
