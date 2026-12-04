import { useEffect, useState, type FormEvent, type JSX, type ReactNode } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ApiError,
  api,
  type OrganizationMembership,
  type OrganizationSummary,
  type WorkspaceSummary,
} from './api.js';
import { useAuth, useContextHeaders } from './auth-context.js';
import { AppShell } from './components/AppShell.js';
import { Button, Card, DataTable, Field, Notice, StatePanel } from './components/ui.js';
import { APP_ROUTES } from './routes.js';

function AuthLayout({ children }: { children: ReactNode }): JSX.Element {
  return (
    <div className="auth-layout">
      <div className="brand brand-large">
        <span className="brand-mark" aria-hidden="true">
          A
        </span>
        <span>ATLAS</span>
      </div>
      <Card>{children}</Card>
    </div>
  );
}

function ErrorNotice({
  error,
  reference,
}: {
  error: string | null;
  reference: string | null;
}): JSX.Element | null {
  if (!error) return null;
  return <Notice variant="error" message={error} reference={reference} />;
}

export function SignInPage(): JSX.Element {
  const [status, setStatus] = useState<'idle' | 'loading' | 'error'>('idle');
  const [error, setError] = useState('');
  const [noticeReference, setNoticeReference] = useState<string | null>(null);
  const [params] = useSearchParams();
  const expired = params.get('expired') === '1';
  const { error: contextError, reference } = useAuth();

  const signIn = async (): Promise<void> => {
    setStatus('loading');
    setError('');
    try {
      const result = await api.login();
      window.location.assign(result.authorizeUrl);
    } catch (caught) {
      setError('Sign-in is unavailable. Try again.');
      setNoticeReference(caught instanceof ApiError ? (caught.reference ?? null) : null);
      setStatus('error');
    }
  };

  return (
    <AuthLayout>
      <h1 className="page-title" id="signin-heading">
        Sign in to ATLAS
      </h1>
      <p className="page-note">
        Authentication is handled by your organisation&apos;s identity provider. ATLAS then applies
        its own access rules.
      </p>
      {expired ? (
        <Notice variant="neutral" message="Your session expired. Sign in again to continue." />
      ) : null}
      <ErrorNotice error={error || contextError} reference={noticeReference ?? reference} />
      <Button variant="primary" onClick={() => void signIn()} disabled={status === 'loading'}>
        {status === 'loading' ? 'Redirecting…' : 'Sign in'}
      </Button>
    </AuthLayout>
  );
}

export function CallbackPage(): JSX.Element {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { adoptAuthContext } = useAuth();
  const [error, setError] = useState('');
  const [reference, setReference] = useState<string | null>(null);

  useEffect(() => {
    const code = params.get('code');
    const state = params.get('state');
    if (!code || !state) {
      setError('The sign-in response could not be verified.');
      return;
    }
    let active = true;
    void api
      .callback(code, state)
      .then((context) => {
        if (!active) return;
        adoptAuthContext(context);
        navigate(
          context.hasOrganization ? APP_ROUTES.workspaces : APP_ROUTES.organizationOnboarding,
          { replace: true },
        );
      })
      .catch((caught: unknown) => {
        if (!active) return;
        setError('Sign-in could not be completed.');
        setReference(caught instanceof ApiError ? (caught.reference ?? null) : null);
      });
    return () => {
      active = false;
    };
  }, [params, adoptAuthContext, navigate]);

  return (
    <AuthLayout>
      <h1 className="page-title" id="callback-heading">
        Completing sign-in
      </h1>
      <p className="page-note" aria-live="polite">
        Verifying your identity with ATLAS.
      </p>
      <ErrorNotice error={error} reference={reference} />
      {error ? <Link to={APP_ROUTES.signIn}>Return to sign-in</Link> : null}
    </AuthLayout>
  );
}

export function OrganizationRegistrationPage(): JSX.Element {
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [reference, setReference] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const { refresh } = useAuth();
  const navigate = useNavigate();

  const submit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    const trimmed = name.trim();
    if (trimmed.length < 1 || trimmed.length > 120) {
      setError('Enter an organisation name between 1 and 120 characters.');
      return;
    }
    setSubmitting(true);
    setError('');
    setReference(null);
    try {
      await api.createOrganization(trimmed);
      setSuccess(true);
      await refresh();
      navigate(APP_ROUTES.workspaces);
    } catch (caught) {
      if (caught instanceof ApiError && caught.status === 401) {
        navigate(`${APP_ROUTES.signIn}?expired=1`);
        return;
      }
      setError('The organisation could not be registered.');
      setReference(caught instanceof ApiError ? (caught.reference ?? null) : null);
    } finally {
      setSubmitting(false);
    }
  };

  const validationError = error.includes('characters') ? error : null;
  const noticeError = validationError ? null : error;

  return (
    <AppShell
      title="Register your organisation"
      description="Create the tenant root for your workspace. You become its first owner."
    >
      <Card title="Organisation details" labelledBy="org-form-heading">
        <ErrorNotice error={noticeError} reference={reference} />
        {success ? (
          <Notice
            variant="success"
            message="Organisation registered. Opening your workspace context…"
          />
        ) : null}
        <form onSubmit={(event) => void submit(event)} noValidate>
          <Field
            id="organization-name"
            label="Organisation name"
            help="Used only as the name of your own tenant."
            error={validationError}
          >
            <input
              id="organization-name"
              name="organizationName"
              value={name}
              onChange={(event) => setName(event.target.value)}
              autoComplete="organization"
              required
              aria-describedby="organization-name-help"
            />
          </Field>
          <Button variant="primary" type="submit" disabled={submitting}>
            {submitting ? 'Registering…' : 'Register organisation'}
          </Button>
        </form>
      </Card>
    </AppShell>
  );
}

export function WorkspaceContextPage(): JSX.Element {
  const { activeOrganizationId, organizations, selectWorkspace } = useAuth();
  const headers = useContextHeaders();
  const [workspaces, setWorkspaces] = useState<WorkspaceSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reference, setReference] = useState<string | null>(null);
  const [newName, setNewName] = useState('');
  const [success, setSuccess] = useState('');
  const [submittingWorkspace, setSubmittingWorkspace] = useState(false);

  const organization = organizations.find((item) => item.id === activeOrganizationId);

  const load = async (): Promise<void> => {
    if (!activeOrganizationId) {
      setWorkspaces([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const result = await api.workspaces(headers);
      setWorkspaces(result.workspaces);
    } catch (caught) {
      if (caught instanceof ApiError && caught.status === 401) {
        window.location.assign(`${APP_ROUTES.signIn}?expired=1`);
        return;
      }
      setError('Your workspaces could not be loaded.');
      setReference(caught instanceof ApiError ? (caught.reference ?? null) : null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, [activeOrganizationId]);

  const create = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed || trimmed.length > 120) {
      setError('Enter a workspace name between 1 and 120 characters.');
      return;
    }
    setSubmittingWorkspace(true);
    setError('');
    try {
      const workspace = await api.createWorkspace(trimmed, headers);
      setNewName('');
      setSuccess(`Workspace “${workspace.name}” created.`);
      await load();
      selectWorkspace(workspace.id);
    } catch (caught) {
      setError('The workspace could not be created.');
      setReference(caught instanceof ApiError ? (caught.reference ?? null) : null);
    } finally {
      setSubmittingWorkspace(false);
    }
  };

  return (
    <AppShell
      title="Choose a workspace"
      description={`Your active organisation is ${organization?.name ?? 'not selected'}. Selecting a workspace changes what you can see; it never widens your permissions.`}
    >
      <Card title="Available workspaces" labelledBy="workspace-heading">
        <ErrorNotice error={error.includes('characters') ? null : error} reference={reference} />
        {success ? <Notice variant="success" message={success} /> : null}
        {loading ? (
          <StatePanel
            kind="loading"
            title="Loading workspaces"
            message="Retrieving your permitted workspaces…"
          />
        ) : null}
        {!loading && workspaces.length === 0 ? (
          <StatePanel
            kind="empty"
            title="No workspaces"
            message="No workspaces are available to you in this organisation."
          />
        ) : null}
        <ul className="workspace-list" aria-label="Workspaces you can access">
          {workspaces.map((workspace) => (
            <li key={workspace.id}>
              <button
                className="workspace-option"
                type="button"
                onClick={() => {
                  selectWorkspace(workspace.id);
                  setSuccess(`Active workspace: ${workspace.name}`);
                }}
              >
                <span className="workspace-option-name">{workspace.name}</span>
                <span className="workspace-option-action">Select</span>
              </button>
            </li>
          ))}
        </ul>
      </Card>
      <Card title="Create a workspace" labelledBy="create-workspace-heading">
        <form onSubmit={(event) => void create(event)} noValidate>
          <Field
            id="workspace-name"
            label="Workspace name"
            error={error.includes('characters') ? error : null}
          >
            <input
              id="workspace-name"
              name="workspaceName"
              value={newName}
              onChange={(event) => setNewName(event.target.value)}
              required
            />
          </Field>
          <Button onClick={() => undefined} type="submit" disabled={submittingWorkspace}>
            {submittingWorkspace ? 'Creating…' : 'Create workspace'}
          </Button>
        </form>
      </Card>
    </AppShell>
  );
}

export function OrganizationAccessPage(): JSX.Element {
  const { activeOrganizationId, organizations } = useAuth();
  const headers = useContextHeaders();
  const [organization, setOrganization] = useState<OrganizationSummary | null>(null);
  const [members, setMembers] = useState<OrganizationMembership[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reference, setReference] = useState<string | null>(null);
  const active = organizations.find((item) => item.id === activeOrganizationId);

  useEffect(() => {
    if (!activeOrganizationId) {
      setOrganization(null);
      setMembers([]);
      setLoading(false);
      return;
    }
    let current = true;
    setLoading(true);
    setError('');
    Promise.all([
      api.organization(activeOrganizationId, headers),
      api.organizationMembers(activeOrganizationId, headers),
    ])
      .then(([org, membershipResult]) => {
        if (!current) return;
        setOrganization(org);
        setMembers(membershipResult.memberships);
      })
      .catch((caught: unknown) => {
        if (!current) return;
        if (caught instanceof ApiError && caught.status === 401) {
          window.location.assign(`${APP_ROUTES.signIn}?expired=1`);
          return;
        }
        setError('Organisation access details could not be loaded.');
        setReference(caught instanceof ApiError ? (caught.reference ?? null) : null);
      })
      .finally(() => {
        if (current) setLoading(false);
      });
    return () => {
      current = false;
    };
  }, [activeOrganizationId]);

  return (
    <AppShell
      title="Organisation & access"
      description="Review the active organisation and the memberships ATLAS has recorded."
    >
      <Card title="Organisation" labelledBy="organisation-detail-heading">
        <ErrorNotice error={error} reference={reference} />
        {loading ? (
          <StatePanel
            kind="loading"
            title="Loading access"
            message="Retrieving organisation details…"
          />
        ) : null}
        {!loading && !error && !organization ? (
          <StatePanel
            kind="empty"
            title="No organisation"
            message="Register an organisation to view access details."
            action={
              <Link className="button button-primary" to={APP_ROUTES.organizationOnboarding}>
                Register organisation
              </Link>
            }
          />
        ) : null}
        {organization ? (
          <DataTable
            caption="Active organisation"
            columns={[
              { key: 'name', label: 'Name', render: (row) => row.name },
              { key: 'slug', label: 'Identifier', render: (row) => row.slug },
            ]}
            rows={[organization]}
          />
        ) : null}
      </Card>
      <Card title="Members" labelledBy="members-heading">
        {!loading && members.length === 0 ? (
          <StatePanel
            kind="empty"
            title="No members"
            message="No membership information is available."
          />
        ) : null}
        <DataTable
          caption="Organisation members"
          columns={[
            { key: 'user', label: 'User', render: (row) => row.user_id },
            { key: 'role', label: 'Role', render: (row) => row.role },
            { key: 'status', label: 'Status', render: (row) => row.status },
          ]}
          rows={members}
        />
      </Card>
      <p className="page-note">{active?.name ?? ''}</p>
    </AppShell>
  );
}

export function ContextPage(): JSX.Element {
  const { activeOrganizationId, activeWorkspaceId, organizations, session } = useAuth();
  const organization = organizations.find((item) => item.id === activeOrganizationId);
  return (
    <AppShell
      title="Your access context"
      description="Current organisation and workspace selection."
    >
      <Card title="Active context" labelledBy="context-heading">
        <DataTable
          caption="Active context"
          columns={[
            { key: 'label', label: 'Field', render: (row) => row.label },
            { key: 'value', label: 'Value', render: (row) => row.value },
          ]}
          rows={[
            { label: 'Organisation', value: organization?.name ?? 'None' },
            { label: 'Workspace', value: activeWorkspaceId ? 'Selected' : 'Not selected' },
            { label: 'Signed in as', value: session?.email ?? 'Unknown' },
          ]}
        />
        <div className="button-row">
          <Link className="button button-secondary" to={APP_ROUTES.workspaces}>
            Change workspace
          </Link>
          <Link className="button button-secondary" to={APP_ROUTES.account}>
            Account controls
          </Link>
        </div>
      </Card>
    </AppShell>
  );
}

export function AccountPage(): JSX.Element {
  const { session } = useAuth();
  return (
    <AppShell title="Account" description="Identity and session controls for the current user.">
      <Card title="Session" labelledBy="session-heading">
        <DataTable
          caption="Current session"
          columns={[
            { key: 'label', label: 'Field', render: (row) => row.label },
            { key: 'value', label: 'Value', render: (row) => row.value },
          ]}
          rows={[
            { label: 'Signed in as', value: session?.email ?? 'Unknown' },
            { label: 'Display name', value: session?.displayName ?? 'Not provided' },
          ]}
        />
        <p className="page-note">Use the Sign out control in the navigation to end this session.</p>
      </Card>
    </AppShell>
  );
}

export function AccessDeniedPage(): JSX.Element {
  const [params] = useSearchParams();
  const reference = params.get('reference');
  return (
    <AuthLayout>
      <h1 className="page-title" id="denied-heading">
        Access denied
      </h1>
      <p className="page-note">
        You do not have access to that area. No details about the resource are shown.
      </p>
      {reference ? <p className="notice-reference">Reference: {reference}</p> : null}
      <div className="button-row">
        <Link className="button button-primary" to={APP_ROUTES.context}>
          Return to a permitted area
        </Link>
        <Link className="button button-secondary" to={APP_ROUTES.signIn}>
          Sign in again
        </Link>
      </div>
    </AuthLayout>
  );
}
