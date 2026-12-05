import { useCallback, useEffect, useState, type FormEvent, type JSX } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ApiError, api, type CrmList, type CrmRecord, type PipelineStage } from './api.js';
import { useContextHeaders } from './auth-context.js';
import { AppShell } from './components/AppShell.js';
import { Button, Card, DataTable, Field, StatePanel } from './components/ui.js';
import { APP_ROUTES } from './routes.js';
import { ActivityCard } from './work-pages.js';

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

function failurePanel(feedback: Feedback): JSX.Element | null {
  if (!feedback) return null;
  const denied = feedback.message === 'Access denied.';
  return (
    <StatePanel
      kind={denied ? 'denied' : 'error'}
      title={denied ? 'Access denied' : 'Could not complete the request'}
      message={feedback.message}
      reference={feedback.reference}
    />
  );
}

const RECORD_TYPES = ['customer', 'company', 'lead', 'opportunity'] as const;

export function CrmRecordsPage(): JSX.Element {
  const context = useContextHeaders();
  const navigate = useNavigate();
  const fail = useFailure(navigate);
  const [records, setRecords] = useState<CrmRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<Feedback>(null);
  const [recordType, setRecordType] = useState('');
  const [search, setSearch] = useState('');
  const [offset, setOffset] = useState(0);
  const [form, setForm] = useState({ recordType: 'customer', name: '', email: '', amount: '' });

  const load = useCallback(async () => {
    setLoading(true);
    const query: Record<string, string | number> = { limit: 50, offset };
    if (recordType) query.recordType = recordType;
    if (search) query.search = search;
    try {
      const result = await api.crmRecords(context, query);
      setRecords(result.records);
      setTotal(result.total);
      setFeedback(null);
    } catch (caught) {
      setFeedback(fail(caught, 'Records could not be loaded.'));
    } finally {
      setLoading(false);
    }
  }, [context, fail, offset, recordType, search]);

  useEffect(() => {
    void load();
  }, [load]);

  const create = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    const body: Record<string, unknown> = { recordType: form.recordType, name: form.name.trim() };
    if (!body.name) return;
    if (form.email && form.recordType !== 'opportunity') body.email = form.email.trim();
    if (form.amount && form.recordType === 'opportunity') body.amount = Number(form.amount);
    try {
      await api.createCrmRecord(body, context);
      setForm({ recordType: 'customer', name: '', email: '', amount: '' });
      await load();
    } catch (caught) {
      setFeedback(fail(caught, 'The record could not be created.'));
    }
  };

  return (
    <AppShell title="CRM" description="Typed customer, company, lead and opportunity records.">
      <Card title="Records" labelledBy="crm-records-heading">
        {failurePanel(feedback)}
        <form className="filter-row" onSubmit={(event) => event.preventDefault()}>
          <label>
            Type
            <select value={recordType} onChange={(event) => setRecordType(event.target.value)}>
              <option value="">All</option>
              {RECORD_TYPES.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
          </label>
          <label>
            Search
            <input value={search} onChange={(event) => setSearch(event.target.value)} />
          </label>
          <Button onClick={() => void load()}>Apply</Button>
        </form>
        {loading ? (
          <StatePanel
            kind="loading"
            title="Loading records"
            message="Retrieving permitted records…"
          />
        ) : null}
        {!loading && records.length === 0 ? (
          <StatePanel
            kind="empty"
            title="No records"
            message="No permitted records match this view."
          />
        ) : null}
        {!loading && records.length > 0 ? (
          <DataTable
            caption="Permitted CRM records"
            columns={[
              {
                key: 'name',
                label: 'Name',
                render: (row) => <Link to={`/crm/records/${row.id}`}>{row.name}</Link>,
              },
              { key: 'type', label: 'Type', render: (row) => row.record_type },
              {
                key: 'company',
                label: 'Company',
                render: (row) => row.company ?? row.email ?? '—',
              },
              {
                key: 'stage',
                label: 'Stage',
                render: (row) => row.stage ?? row.lead_status ?? '—',
              },
            ]}
            rows={records}
          />
        ) : null}
        <div className="button-row">
          <Button disabled={offset === 0} onClick={() => setOffset(Math.max(0, offset - 50))}>
            Previous
          </Button>
          <span>{total} records</span>
          <Button disabled={offset + 50 >= total} onClick={() => setOffset(offset + 50)}>
            Next
          </Button>
        </div>
      </Card>
      <Card title="Create record" labelledBy="crm-create-heading">
        <form onSubmit={(event) => void create(event)}>
          <Field id="crm-type" label="Type">
            <select
              id="crm-type"
              value={form.recordType}
              onChange={(event) => setForm({ ...form, recordType: event.target.value })}
            >
              {RECORD_TYPES.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
          </Field>
          <Field id="crm-name" label="Name">
            <input
              id="crm-name"
              value={form.name}
              onChange={(event) => setForm({ ...form, name: event.target.value })}
            />
          </Field>
          {form.recordType === 'opportunity' ? (
            <Field id="crm-amount" label="Amount">
              <input
                id="crm-amount"
                type="number"
                min="0"
                step="0.01"
                value={form.amount}
                onChange={(event) => setForm({ ...form, amount: event.target.value })}
              />
            </Field>
          ) : (
            <Field id="crm-email" label="Email">
              <input
                id="crm-email"
                type="email"
                value={form.email}
                onChange={(event) => setForm({ ...form, email: event.target.value })}
              />
            </Field>
          )}
          <Button variant="primary" type="submit">
            Create record
          </Button>
        </form>
      </Card>
    </AppShell>
  );
}

export function CrmRecordDetailPage(): JSX.Element {
  const { id = '' } = useParams();
  const context = useContextHeaders();
  const navigate = useNavigate();
  const fail = useFailure(navigate);
  const [record, setRecord] = useState<CrmRecord | null>(null);
  const [associations, setAssociations] = useState<ApiAssociation[]>([]);
  const [stages, setStages] = useState<PipelineStage[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<Feedback>(null);
  const [name, setName] = useState('');

  type ApiAssociation = {
    from_record_id: string;
    to_record_id: string;
    relationship_type: string;
    label: string;
  };

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [detail, stageResult] = await Promise.all([
        api.crmRecord(id, context),
        api.pipelineStages(context),
      ]);
      setRecord(detail.record);
      setAssociations(detail.associations);
      setName(detail.record.name);
      setStages(stageResult.stages);
      setFeedback(null);
    } catch (caught) {
      setFeedback(fail(caught, 'The record could not be loaded.'));
    } finally {
      setLoading(false);
    }
  }, [context, fail, id]);

  useEffect(() => {
    void load();
  }, [load]);

  const save = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    try {
      await api.updateCrmRecord(id, { name: name.trim() }, context);
      await load();
    } catch (caught) {
      setFeedback(fail(caught, 'The record could not be saved.'));
    }
  };

  return (
    <AppShell
      title={record?.name ?? 'Record'}
      description="Permitted typed fields and labelled associations."
    >
      {failurePanel(feedback)}
      {loading ? (
        <StatePanel
          kind="loading"
          title="Loading record"
          message="Retrieving the permitted record…"
        />
      ) : null}
      {!loading && !record && !feedback ? (
        <StatePanel kind="empty" title="Record not found" message="This record is unavailable." />
      ) : null}
      {record ? (
        <>
          <Card title="Details" labelledBy="record-details-heading">
            <DataTable
              caption="Typed fields"
              columns={[
                { key: 'field', label: 'Field', render: (row) => row.field },
                { key: 'value', label: 'Value', render: (row) => row.value },
              ]}
              rows={[
                { field: 'Type', value: record.record_type },
                { field: 'Name', value: record.name },
                { field: 'Email', value: record.email ?? '—' },
                { field: 'Phone', value: record.phone ?? '—' },
                { field: 'Company', value: record.company ?? '—' },
                { field: 'Amount', value: record.amount ?? '—' },
                { field: 'Stage', value: record.stage ?? '—' },
                { field: 'Lead status', value: record.lead_status ?? '—' },
                { field: 'Close date', value: record.close_date ?? '—' },
              ]}
            />
            <form onSubmit={(event) => void save(event)}>
              <Field id="record-name" label="Name">
                <input
                  id="record-name"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                />
              </Field>
              <Button variant="primary" type="submit">
                Save
              </Button>
            </form>
            {record.record_type === 'lead' ? (
              <div className="button-row">
                <Button
                  onClick={() => {
                    void api
                      .convertLead(id, context)
                      .then((opportunity) => navigate(`/crm/records/${opportunity.id}`))
                      .catch((caught: unknown) =>
                        setFeedback(fail(caught, 'The lead could not be progressed.')),
                      );
                  }}
                >
                  Progress to opportunity
                </Button>
              </div>
            ) : null}
            {record.record_type === 'opportunity' ? (
              <Field id="stage-select" label="Pipeline stage">
                <select
                  id="stage-select"
                  defaultValue=""
                  onChange={(event) => {
                    if (!event.target.value) return;
                    void api
                      .moveStage(id, event.target.value, context)
                      .then(() => load())
                      .catch((caught: unknown) =>
                        setFeedback(fail(caught, 'The stage could not be changed.')),
                      );
                  }}
                >
                  <option value="">Select stage…</option>
                  {stages.map((stage) => (
                    <option key={stage.id} value={stage.id}>
                      {stage.name}
                    </option>
                  ))}
                </select>
              </Field>
            ) : null}
          </Card>
          <Card title="Associations" labelledBy="associations-heading">
            {associations.length === 0 ? (
              <StatePanel
                kind="empty"
                title="No associations"
                message="No labelled relationships are recorded."
              />
            ) : (
              <DataTable
                caption="Labelled associations"
                columns={[
                  { key: 'label', label: 'Label', render: (row) => row.label },
                  { key: 'type', label: 'Type', render: (row) => row.relationship_type },
                  {
                    key: 'related',
                    label: 'Related record',
                    render: (row) =>
                      row.from_record_id === id ? (
                        <Link to={`/crm/records/${row.to_record_id}`}>Open related record</Link>
                      ) : (
                        <Link to={`/crm/records/${row.from_record_id}`}>Open related record</Link>
                      ),
                  },
                ]}
                rows={associations}
              />
            )}
          </Card>
          <ActivityCard recordId={id} context={context} />
        </>
      ) : null}
    </AppShell>
  );
}

export function PipelinesPage(): JSX.Element {
  const context = useContextHeaders();
  const navigate = useNavigate();
  const fail = useFailure(navigate);
  const [stages, setStages] = useState<PipelineStage[]>([]);
  const [opportunities, setOpportunities] = useState<CrmRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<Feedback>(null);
  const [stageName, setStageName] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [stageResult, recordResult] = await Promise.all([
        api.pipelineStages(context),
        api.crmRecords(context, { recordType: 'opportunity', limit: 100 }),
      ]);
      setStages(stageResult.stages);
      setOpportunities(recordResult.records);
      setFeedback(null);
    } catch (caught) {
      setFeedback(fail(caught, 'Pipeline could not be loaded.'));
    } finally {
      setLoading(false);
    }
  }, [context, fail]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <AppShell title="Pipelines" description="Opportunities grouped by configured pipeline stage.">
      {failurePanel(feedback)}
      {loading ? (
        <StatePanel
          kind="loading"
          title="Loading pipeline"
          message="Retrieving stages and opportunities…"
        />
      ) : null}
      {!loading && stages.length === 0 ? (
        <StatePanel
          kind="empty"
          title="No stages"
          message="Create a stage to organise opportunities."
        />
      ) : null}
      <div className="pipeline-board">
        {stages.map((stage) => {
          const items = opportunities.filter((record) => record.stage === stage.name);
          return (
            <section className="pipeline-column" key={stage.id} aria-label={stage.name}>
              <h2 className="card-title">{stage.name}</h2>
              {items.length === 0 ? (
                <p className="page-note">No opportunities in this stage.</p>
              ) : null}
              {items.map((record) => (
                <article className="card pipeline-card" key={record.id}>
                  <Link to={`/crm/records/${record.id}`}>{record.name}</Link>
                  <p className="page-note">{record.amount ?? 'Amount not set'}</p>
                  <select
                    aria-label={`Stage for ${record.name}`}
                    defaultValue=""
                    onChange={(event) => {
                      if (!event.target.value) return;
                      void api
                        .moveStage(record.id, event.target.value, context)
                        .then(() => load())
                        .catch((caught: unknown) =>
                          setFeedback(fail(caught, 'The stage could not be changed.')),
                        );
                    }}
                  >
                    <option value="">Move to…</option>
                    {stages.map((option) => (
                      <option key={option.id} value={option.id}>
                        {option.name}
                      </option>
                    ))}
                  </select>
                </article>
              ))}
            </section>
          );
        })}
      </div>
      <Card title="Create stage" labelledBy="stage-create-heading">
        <form
          onSubmit={(event) => {
            event.preventDefault();
            void api
              .createPipelineStage({ name: stageName.trim(), position: stages.length }, context)
              .then(() => {
                setStageName('');
                return load();
              })
              .catch((caught: unknown) =>
                setFeedback(fail(caught, 'The stage could not be created.')),
              );
          }}
        >
          <Field id="stage-name" label="Stage name">
            <input
              id="stage-name"
              value={stageName}
              onChange={(event) => setStageName(event.target.value)}
            />
          </Field>
          <Button variant="primary" type="submit">
            Create stage
          </Button>
        </form>
      </Card>
    </AppShell>
  );
}

export function CrmListsPage(): JSX.Element {
  const context = useContextHeaders();
  const navigate = useNavigate();
  const fail = useFailure(navigate);
  const [lists, setLists] = useState<CrmList[]>([]);
  const [selectedId, setSelectedId] = useState('');
  const [members, setMembers] = useState<
    Array<{ record: CrmRecord; listOnlyAttributes?: Record<string, unknown> }>
  >([]);
  const [records, setRecords] = useState<CrmRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<Feedback>(null);
  const [form, setForm] = useState({ name: '', kind: 'managed' });

  const loadLists = useCallback(async () => {
    setLoading(true);
    try {
      const [listResult, recordResult] = await Promise.all([
        api.crmLists(context),
        api.crmRecords(context, { limit: 100 }),
      ]);
      setLists(listResult.lists);
      setRecords(recordResult.records);
      setSelectedId((current) => current || listResult.lists[0]?.id || '');
      setFeedback(null);
    } catch (caught) {
      setFeedback(fail(caught, 'Lists could not be loaded.'));
    } finally {
      setLoading(false);
    }
  }, [context, fail]);

  useEffect(() => {
    void loadLists();
  }, [loadLists]);

  useEffect(() => {
    if (!selectedId) return;
    void api
      .crmListRecords(selectedId, context)
      .then((result) => setMembers(result.records))
      .catch((caught: unknown) =>
        setFeedback(fail(caught, 'List membership could not be loaded.')),
      );
  }, [context, fail, selectedId]);

  const selected = lists.find((list) => list.id === selectedId);

  return (
    <AppShell
      title="Lists & views"
      description="Managed process lists and filtered views remain distinct."
    >
      {failurePanel(feedback)}
      {loading ? (
        <StatePanel
          kind="loading"
          title="Loading lists"
          message="Retrieving permitted lists and views…"
        />
      ) : null}
      {!loading && lists.length === 0 ? (
        <StatePanel
          kind="empty"
          title="No lists"
          message="Create a managed list or filtered view."
        />
      ) : null}
      <Card title="Lists" labelledBy="crm-list-heading">
        <ul className="workspace-list">
          {lists.map((list) => (
            <li key={list.id}>
              <button
                className="workspace-option"
                type="button"
                aria-pressed={list.id === selectedId}
                onClick={() => setSelectedId(list.id)}
              >
                <span className="workspace-option-name">{list.name}</span>
                <span className="workspace-option-action">{list.kind}</span>
              </button>
            </li>
          ))}
        </ul>
      </Card>
      {selected ? (
        <Card title={selected.name} labelledBy="crm-list-members-heading">
          <DataTable
            caption="List membership"
            columns={[
              {
                key: 'name',
                label: 'Record',
                render: (row) => (
                  <Link to={`/crm/records/${row.record.id}`}>{row.record.name}</Link>
                ),
              },
              {
                key: 'attributes',
                label: 'List-only attributes',
                render: (row) =>
                  row.listOnlyAttributes ? JSON.stringify(row.listOnlyAttributes) : '—',
              },
              {
                key: 'remove',
                label: 'Action',
                render: (row) =>
                  selected.kind === 'managed' ? (
                    <Button
                      variant="text"
                      onClick={() => {
                        void api
                          .removeListEntry(selected.id, row.record.id, context)
                          .then(() => api.crmListRecords(selected.id, context))
                          .then((result) => setMembers(result.records))
                          .catch((caught: unknown) =>
                            setFeedback(fail(caught, 'The member could not be removed.')),
                          );
                      }}
                    >
                      Remove
                    </Button>
                  ) : (
                    'Computed by filter'
                  ),
              },
            ]}
            rows={members}
          />
          {selected.kind === 'managed' ? (
            <Field id="list-record" label="Add record">
              <select
                id="list-record"
                defaultValue=""
                onChange={(event) => {
                  if (!event.target.value) return;
                  void api
                    .addListEntry(
                      selected.id,
                      {
                        recordId: event.target.value,
                        attributes: { source: 'crm-list' },
                      },
                      context,
                    )
                    .then(() => api.crmListRecords(selected.id, context))
                    .then((result) => setMembers(result.records))
                    .catch((caught: unknown) =>
                      setFeedback(fail(caught, 'The record could not be added.')),
                    );
                }}
              >
                <option value="">Select record…</option>
                {records.map((record) => (
                  <option key={record.id} value={record.id}>
                    {record.name}
                  </option>
                ))}
              </select>
            </Field>
          ) : null}
        </Card>
      ) : null}
      <Card title="Create list or view" labelledBy="crm-list-create-heading">
        <form
          onSubmit={(event) => {
            event.preventDefault();
            void api
              .createCrmList({ name: form.name.trim(), kind: form.kind }, context)
              .then(() => loadLists())
              .catch((caught: unknown) =>
                setFeedback(fail(caught, 'The list could not be created.')),
              );
          }}
        >
          <Field id="list-name" label="Name">
            <input
              id="list-name"
              value={form.name}
              onChange={(event) => setForm({ ...form, name: event.target.value })}
            />
          </Field>
          <Field id="list-kind" label="Kind">
            <select
              id="list-kind"
              value={form.kind}
              onChange={(event) => setForm({ ...form, kind: event.target.value })}
            >
              <option value="managed">Managed list</option>
              <option value="filtered">Filtered view</option>
            </select>
          </Field>
          <Button variant="primary" type="submit">
            Create
          </Button>
        </form>
      </Card>
    </AppShell>
  );
}
