import { useCallback, useEffect, useState, type FormEvent, type JSX } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ApiError,
  api,
  type CrmRecord,
  type DashboardSummary,
  type OrganizationMembership,
  type Task,
} from './api.js';
import { useAuth, useContextHeaders } from './auth-context.js';
import { AppShell } from './components/AppShell.js';
import { Button, Card, DataTable, Field, StatePanel } from './components/ui.js';
import { APP_ROUTES } from './routes.js';

type Feedback = { message: string; reference: string | null } | null;

function useFailure(navigate: ReturnType<typeof useNavigate>) {
  return useCallback(
    (caught: unknown, fallback: string): Feedback => {
      if (caught instanceof ApiError && caught.status === 401) {
        navigate(`${APP_ROUTES.signIn}?expired=1`);
        return null;
      }
      return {
        message: caught instanceof ApiError && caught.status === 403 ? 'Access denied.' : fallback,
        reference: caught instanceof ApiError ? (caught.reference ?? null) : null,
      };
    },
    [navigate],
  );
}

function feedbackPanel(feedback: Feedback): JSX.Element | null {
  if (!feedback) return null;
  const denied = feedback.message === 'Access denied.';
  return (
    <StatePanel
      kind={denied ? 'denied' : 'error'}
      title={denied ? 'Access denied' : 'Request failed'}
      message={feedback.message}
      reference={feedback.reference}
    />
  );
}

function useAssignees(context: ReturnType<typeof useContextHeaders>) {
  const { activeOrganizationId } = useAuth();
  const [members, setMembers] = useState<OrganizationMembership[]>([]);
  useEffect(() => {
    if (!activeOrganizationId) return;
    void api
      .organizationMembers(activeOrganizationId, context)
      .then((result) => setMembers(result.memberships.filter((item) => item.status === 'active')))
      .catch(() => setMembers([]));
  }, [activeOrganizationId, context]);
  return members;
}

function useRecords(context: ReturnType<typeof useContextHeaders>) {
  const [records, setRecords] = useState<CrmRecord[]>([]);
  useEffect(() => {
    void api
      .crmRecords(context, { limit: 100 })
      .then((result) => setRecords(result.records))
      .catch(() => setRecords([]));
  }, [context]);
  return records;
}

export function TasksPage(): JSX.Element {
  const context = useContextHeaders();
  const navigate = useNavigate();
  const fail = useFailure(navigate);
  const members = useAssignees(context);
  const records = useRecords(context);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<Feedback>(null);
  const [status, setStatus] = useState('');
  const [overdue, setOverdue] = useState('');
  const [form, setForm] = useState({
    title: '',
    description: '',
    assigneeUserId: '',
    dueDate: '',
    relatedRecordId: '',
  });

  const load = useCallback(async () => {
    setLoading(true);
    const query: Record<string, string | number | boolean> = { limit: 50 };
    if (status) query.status = status;
    if (overdue) query.overdue = overdue === 'true';
    try {
      const result = await api.tasks(context, query);
      setTasks(result.tasks);
      setTotal(result.total);
      setFeedback(null);
    } catch (caught) {
      setFeedback(fail(caught, 'Tasks could not be loaded.'));
    } finally {
      setLoading(false);
    }
  }, [context, fail, overdue, status]);

  useEffect(() => {
    void load();
  }, [load]);

  const create = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    const body: Record<string, unknown> = { title: form.title.trim() };
    if (form.description) body.description = form.description;
    if (form.assigneeUserId) body.assigneeUserId = form.assigneeUserId;
    if (form.dueDate) body.dueDate = form.dueDate;
    if (form.relatedRecordId) body.relatedRecordId = form.relatedRecordId;
    try {
      await api.createTask(body, context);
      setForm({ title: '', description: '', assigneeUserId: '', dueDate: '', relatedRecordId: '' });
      await load();
    } catch (caught) {
      setFeedback(fail(caught, 'The task could not be created.'));
    }
  };

  const complete = async (id: string): Promise<void> => {
    try {
      await api.completeTask(id, context);
      await load();
    } catch (caught) {
      setFeedback(fail(caught, 'The task could not be completed.'));
    }
  };

  return (
    <AppShell
      title="Tasks & Activities"
      description="PD-09 tasks and manually recorded interactions."
    >
      {feedbackPanel(feedback)}
      <Card title="Tasks" labelledBy="tasks-heading">
        <form className="filter-row" onSubmit={(event) => event.preventDefault()}>
          <label>
            Status
            <select value={status} onChange={(event) => setStatus(event.target.value)}>
              <option value="">All</option>
              <option value="open">Open</option>
              <option value="completed">Completed</option>
            </select>
          </label>
          <label>
            Overdue
            <select value={overdue} onChange={(event) => setOverdue(event.target.value)}>
              <option value="">All</option>
              <option value="true">Overdue</option>
              <option value="false">Not overdue</option>
            </select>
          </label>
          <Button onClick={() => void load()}>Apply</Button>
        </form>
        {loading ? (
          <StatePanel kind="loading" title="Loading tasks" message="Retrieving permitted tasks…" />
        ) : null}
        {!loading && tasks.length === 0 ? (
          <StatePanel kind="empty" title="No tasks" message="No permitted tasks match this view." />
        ) : null}
        {!loading && tasks.length > 0 ? (
          <DataTable
            caption="Permitted tasks"
            columns={[
              {
                key: 'title',
                label: 'Title',
                render: (row) => <Link to={`/tasks/${row.id}`}>{row.title}</Link>,
              },
              { key: 'status', label: 'Status', render: (row) => row.status },
              {
                key: 'overdue',
                label: 'Overdue',
                render: (row) => (row.overdue ? 'Yes' : 'No'),
              },
              { key: 'due', label: 'Due date', render: (row) => row.due_date ?? '—' },
              {
                key: 'assignee',
                label: 'Assignee',
                render: (row) => row.assignee_user_id ?? 'Unassigned',
              },
              {
                key: 'complete',
                label: 'Action',
                render: (row) =>
                  row.status === 'open' ? (
                    <Button variant="text" onClick={() => void complete(row.id)}>
                      Complete
                    </Button>
                  ) : (
                    '—'
                  ),
              },
            ]}
            rows={tasks}
          />
        ) : null}
        <p className="page-note">{total} tasks</p>
      </Card>
      <Card title="Create task" labelledBy="task-create-heading">
        <form onSubmit={(event) => void create(event)}>
          <Field id="task-title" label="Title">
            <input
              id="task-title"
              value={form.title}
              onChange={(event) => setForm({ ...form, title: event.target.value })}
            />
          </Field>
          <Field id="task-description" label="Description" help="Optional">
            <textarea
              id="task-description"
              value={form.description}
              onChange={(event) => setForm({ ...form, description: event.target.value })}
            />
          </Field>
          <Field
            id="task-assignee"
            label="Assignee"
            help="Optional; unassigned tasks are permitted"
          >
            <select
              id="task-assignee"
              value={form.assigneeUserId}
              onChange={(event) => setForm({ ...form, assigneeUserId: event.target.value })}
            >
              <option value="">Unassigned</option>
              {members.map((member) => (
                <option key={member.user_id} value={member.user_id}>
                  {member.user_id}
                </option>
              ))}
            </select>
          </Field>
          <Field id="task-due" label="Due date" help="Optional calendar date">
            <input
              id="task-due"
              type="date"
              value={form.dueDate}
              onChange={(event) => setForm({ ...form, dueDate: event.target.value })}
            />
          </Field>
          <Field id="task-record" label="Related record" help="Optional">
            <select
              id="task-record"
              value={form.relatedRecordId}
              onChange={(event) => setForm({ ...form, relatedRecordId: event.target.value })}
            >
              <option value="">None</option>
              {records.map((record) => (
                <option key={record.id} value={record.id}>
                  {record.name}
                </option>
              ))}
            </select>
          </Field>
          <Button variant="primary" type="submit">
            Create task
          </Button>
        </form>
      </Card>
    </AppShell>
  );
}

export function TaskDetailPage(): JSX.Element {
  const { id = '' } = useParams();
  const context = useContextHeaders();
  const navigate = useNavigate();
  const fail = useFailure(navigate);
  const members = useAssignees(context);
  const [task, setTask] = useState<Task | null>(null);
  const [form, setForm] = useState({ title: '', description: '', assigneeUserId: '', dueDate: '' });
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<Feedback>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const result = await api.task(id, context);
      setTask(result);
      setForm({
        title: result.title,
        description: result.description ?? '',
        assigneeUserId: result.assignee_user_id ?? '',
        dueDate: result.due_date ?? '',
      });
      setFeedback(null);
    } catch (caught) {
      setFeedback(fail(caught, 'The task could not be loaded.'));
    } finally {
      setLoading(false);
    }
  }, [context, fail, id]);

  useEffect(() => {
    void load();
  }, [load]);

  const save = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    const body: Record<string, unknown> = {
      title: form.title.trim(),
      description: form.description,
    };
    body.assigneeUserId = form.assigneeUserId || null;
    body.dueDate = form.dueDate || null;
    try {
      await api.updateTask(id, body, context);
      await load();
    } catch (caught) {
      setFeedback(fail(caught, 'The task could not be saved.'));
    }
  };

  return (
    <AppShell title={task?.title ?? 'Task'} description="View, edit and complete a permitted task.">
      {feedbackPanel(feedback)}
      {loading ? (
        <StatePanel kind="loading" title="Loading task" message="Retrieving the permitted task…" />
      ) : null}
      {!loading && !task && !feedback ? (
        <StatePanel kind="empty" title="Task not found" message="This task is unavailable." />
      ) : null}
      {task ? (
        <Card title="Task details" labelledBy="task-details-heading">
          <DataTable
            caption="Task status"
            columns={[
              { key: 'field', label: 'Field', render: (row) => row.field },
              { key: 'value', label: 'Value', render: (row) => row.value },
            ]}
            rows={[
              { field: 'Status', value: task.status },
              { field: 'Overdue', value: task.overdue ? 'Yes' : 'No' },
              { field: 'Due date', value: task.due_date ?? '—' },
              { field: 'Assignee', value: task.assignee_user_id ?? 'Unassigned' },
              {
                field: 'Related record',
                value: task.related_record_id ? (
                  <Link to={`/crm/records/${task.related_record_id}`}>Open related record</Link>
                ) : (
                  'None'
                ),
              },
            ]}
          />
          <form onSubmit={(event) => void save(event)}>
            <Field id="edit-task-title" label="Title">
              <input
                id="edit-task-title"
                value={form.title}
                onChange={(event) => setForm({ ...form, title: event.target.value })}
              />
            </Field>
            <Field id="edit-task-description" label="Description">
              <textarea
                id="edit-task-description"
                value={form.description}
                onChange={(event) => setForm({ ...form, description: event.target.value })}
              />
            </Field>
            <Field id="edit-task-assignee" label="Assignee">
              <select
                id="edit-task-assignee"
                value={form.assigneeUserId}
                onChange={(event) => setForm({ ...form, assigneeUserId: event.target.value })}
              >
                <option value="">Unassigned</option>
                {members.map((member) => (
                  <option key={member.user_id} value={member.user_id}>
                    {member.user_id}
                  </option>
                ))}
              </select>
            </Field>
            <Field id="edit-task-due" label="Due date">
              <input
                id="edit-task-due"
                type="date"
                value={form.dueDate}
                onChange={(event) => setForm({ ...form, dueDate: event.target.value })}
              />
            </Field>
            <Button variant="primary" type="submit">
              Save
            </Button>
            {task.status === 'open' ? (
              <Button
                onClick={() => {
                  void api
                    .completeTask(id, context)
                    .then(() => load())
                    .catch((caught: unknown) =>
                      setFeedback(fail(caught, 'The task could not be completed.')),
                    );
                }}
              >
                Complete task
              </Button>
            ) : null}
          </form>
        </Card>
      ) : null}
    </AppShell>
  );
}

export function DashboardPage(): JSX.Element {
  const context = useContextHeaders();
  const navigate = useNavigate();
  const fail = useFailure(navigate);
  const [data, setData] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<Feedback>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setData(await api.dashboard(context));
      setFeedback(null);
    } catch (caught) {
      setFeedback(fail(caught, 'Dashboard could not be loaded.'));
    } finally {
      setLoading(false);
    }
  }, [context, fail]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <AppShell
      title="Dashboard"
      description="Live, permission-filtered view of open work and recent activity."
    >
      {feedbackPanel(feedback)}
      {loading ? (
        <StatePanel
          kind="loading"
          title="Loading dashboard"
          message="Retrieving live dashboard data…"
        />
      ) : null}
      {data ? (
        <>
          <Card title="Pipeline" labelledBy="dashboard-pipeline-heading">
            {data.pipeline.denied ? (
              <StatePanel
                kind="denied"
                title="Access denied"
                message="Pipeline data is unavailable."
              />
            ) : data.pipeline.stages.length === 0 ? (
              <StatePanel
                kind="empty"
                title="No pipeline stages"
                message="No stages are configured."
              />
            ) : (
              <DataTable
                caption="Open opportunities by stage"
                columns={[
                  { key: 'stage', label: 'Stage', render: (row) => row.stage },
                  { key: 'count', label: 'Open opportunities', render: (row) => row.count },
                ]}
                rows={data.pipeline.stages}
              />
            )}
          </Card>
          <Card title="Tasks" labelledBy="dashboard-tasks-heading">
            {data.tasks.denied ? (
              <StatePanel
                kind="denied"
                title="Access denied"
                message="Task counts are unavailable."
              />
            ) : (
              <DataTable
                caption="Open and overdue tasks"
                columns={[
                  { key: 'label', label: 'Measure', render: (row) => row.label },
                  { key: 'value', label: 'Count', render: (row) => row.value },
                ]}
                rows={[
                  { label: 'Open tasks', value: data.tasks.open },
                  { label: 'Overdue tasks', value: data.tasks.overdue },
                ]}
              />
            )}
          </Card>
          <Card title="Latest activity" labelledBy="dashboard-activity-heading">
            {data.activities.denied ? (
              <StatePanel
                kind="denied"
                title="Access denied"
                message="Activity history is unavailable."
              />
            ) : data.activities.items.length === 0 ? (
              <StatePanel
                kind="empty"
                title="No activity"
                message="No activity entries have been recorded."
              />
            ) : (
              <DataTable
                caption="Latest activities"
                columns={[
                  { key: 'type', label: 'Type', render: (row) => row.activity_type },
                  { key: 'summary', label: 'Summary', render: (row) => row.summary },
                  {
                    key: 'actor',
                    label: 'Actor',
                    render: (row) => row.actor_email ?? row.actor_user_id,
                  },
                  { key: 'time', label: 'Time', render: (row) => row.occurred_at },
                ]}
                rows={data.activities.items}
              />
            )}
          </Card>
          <Card title="Agent outcomes" labelledBy="dashboard-executions-heading">
            {data.executions.denied ? (
              <StatePanel
                kind="denied"
                title="Access denied"
                message="Agent executions are unavailable."
              />
            ) : data.executions.executions.length === 0 ? (
              <StatePanel
                kind="empty"
                title="No executions"
                message="No agent executions have been recorded."
              />
            ) : (
              <DataTable
                caption="Recent agent executions"
                columns={[
                  {
                    key: 'status',
                    label: 'Status',
                    render: (item) => item.status.replaceAll('_', ' '),
                  },
                  { key: 'source', label: 'Source', render: (item) => item.label },
                  {
                    key: 'detail',
                    label: 'Detail',
                    render: (item) => (
                      <Link
                        to={
                          item.source === 'workflow'
                            ? `/workflows/executions/${item.id}`
                            : `/agents/runs/${item.id}`
                        }
                      >
                        Inspect run
                      </Link>
                    ),
                  },
                ]}
                rows={data.executions.executions}
              />
            )}
          </Card>
        </>
      ) : null}
    </AppShell>
  );
}

export function ActivityCard({
  recordId,
  context,
}: {
  recordId: string;
  context: ReturnType<typeof useContextHeaders>;
}): JSX.Element {
  const navigate = useNavigate();
  const fail = useFailure(navigate);
  const [activities, setActivities] = useState<ActivityView[]>([]);
  const [feedback, setFeedback] = useState<Feedback>(null);
  const [form, setForm] = useState({ activityType: 'note', summary: '' });

  type ActivityView = {
    id: string;
    activity_type: string;
    summary: string;
    actor_user_id: string;
    occurred_at: string;
  };

  const load = useCallback(async () => {
    try {
      const result = await api.recordActivities(recordId, context);
      setActivities(result.activities as ActivityView[]);
    } catch (caught) {
      setFeedback(fail(caught, 'Activity history could not be loaded.'));
    }
  }, [context, fail, recordId]);

  useEffect(() => {
    void load();
  }, [load]);

  const record = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    try {
      await api.createActivity(
        {
          activityType: form.activityType,
          summary: form.summary.trim(),
          relatedRecordId: recordId,
        },
        context,
      );
      setForm({ activityType: 'note', summary: '' });
      await load();
    } catch (caught) {
      setFeedback(fail(caught, 'The activity could not be recorded.'));
    }
  };

  return (
    <Card title="Activity history" labelledBy="activity-history-heading">
      {feedbackPanel(feedback)}
      {activities.length === 0 ? (
        <StatePanel
          kind="empty"
          title="No activity"
          message="No interactions have been recorded."
        />
      ) : (
        <DataTable
          caption="Chronological activity"
          columns={[
            { key: 'type', label: 'Type', render: (row) => row.activity_type },
            { key: 'summary', label: 'Summary', render: (row) => row.summary },
            { key: 'actor', label: 'Actor', render: (row) => row.actor_user_id },
            { key: 'time', label: 'Time', render: (row) => row.occurred_at },
          ]}
          rows={activities}
        />
      )}
      <form onSubmit={(event) => void record(event)}>
        <Field id="activity-type" label="Activity type">
          <select
            id="activity-type"
            value={form.activityType}
            onChange={(event) => setForm({ ...form, activityType: event.target.value })}
          >
            <option value="note">Note</option>
            <option value="call">Call</option>
            <option value="meeting">Meeting</option>
            <option value="email_logged">Email interaction (logged only)</option>
          </select>
        </Field>
        <Field id="activity-summary" label="Summary">
          <input
            id="activity-summary"
            value={form.summary}
            onChange={(event) => setForm({ ...form, summary: event.target.value })}
          />
        </Field>
        <Button variant="primary" type="submit">
          Record activity
        </Button>
      </form>
      <p className="page-note">Activity history is separate from the immutable audit trail.</p>
    </Card>
  );
}
