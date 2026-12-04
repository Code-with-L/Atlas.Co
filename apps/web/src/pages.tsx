import { useEffect, useState, type FormEvent, type JSX, type ReactNode } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ApiError, api, type WorkspaceSummary } from './api.js';
import { useAuth, useContextHeaders } from './auth-context.js';
import { APP_ROUTES } from './routes.js';

function Shell({ title, children }: { title: string; children: ReactNode }): JSX.Element {
  const { session, activeOrganizationId, organizations, activeWorkspaceId } = useAuth();
  const organization = organizations.find((item) => item.id === activeOrganizationId);
  return (
    <div className="app-shell">
      <a className="skip-link" href="#main-content">
        Skip to main content
      </a>
      <aside className="app-sidebar" aria-label="ATLAS">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">
            A
          </span>
          <span>ATLAS</span>
        </div>
        <nav className="side-nav" aria-label="Primary">
          <Link to={APP_ROUTES.context}>Context</Link>
          <Link to={APP_ROUTES.workspaces}>Workspaces</Link>
          <Link to={APP_ROUTES.account}>Account</Link>
        </nav>
      </aside>
      <main className="app-main" id="main-content">
        <p className="context-line">
          <span>{organization?.name ?? 'No organisation selected'}</span>
          <span aria-hidden="true"> / </span>
          <span>{activeWorkspaceId ? 'Workspace selected' : 'No workspace selected'}</span>
          {session?.email ? <span className="context-email">{session.email}</span> : null}
        </p>
        <h1 className="page-title">{title}</h1>
        {children}
      </main>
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
  return (
    <div className="notice notice-error" role="alert">
      <p>{error}</p>
      {reference ? <p className="notice-reference">Reference: {reference}</p> : null}
    </div>
  );
}

export function SignInPage(): JSX.Element {
  const [status, setStatus] = useState<'idle' | 'loading' | 'error'>('idle');
  const [error, setError] = useState('');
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
      const ref = caught instanceof ApiError ? caught.reference : null;
      setError('Sign-in is unavailable. Try again.');
      setStatus('error');
      if (ref) {
        setReferenceForNotice(ref);
      }
    }
  };

  const [noticeReference, setReferenceForNotice] = useState<string | null>(null);

  return (
    <div className="auth-layout">
      <div className="brand brand-large">
        <span className="brand-mark" aria-hidden="true">
          A
        </span>
        <span>ATLAS</span>
      </div>
      <section className="foundation-card" aria-labelledby="signin-heading">
        <h1 className="page-title" id="signin-heading">
          Sign in to ATLAS
        </h1>
        <p className="page-note">
          Authentication is handled by your organisation&apos;s identity provider. ATLAS then
          applies its own access rules.
        </p>
        {expired ? (
          <div className="notice" role="status">
            Your session expired. Sign in again to continue.
          </div>
        ) : null}
        <ErrorNotice error={error || contextError} reference={noticeReference ?? reference} />
        <button
          className="button button-primary"
          type="button"
          onClick={() => void signIn()}
          disabled={status === 'loading'}
        >
          {status === 'loading' ? 'Redirecting…' : 'Sign in'}
        </button>
      </section>
    </div>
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
          {
            replace: true,
          },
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
    <div className="auth-layout">
      <section className="foundation-card" aria-labelledby="callback-heading">
        <h1 className="page-title" id="callback-heading">
          Completing sign-in
        </h1>
        <p className="page-note" aria-live="polite">
          Verifying your identity with ATLAS.
        </p>
        <ErrorNotice error={error} reference={reference} />
        {error ? <Link to={APP_ROUTES.signIn}>Return to sign-in</Link> : null}
      </section>
    </div>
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

  return (
    <Shell title="Register your organisation">
      <p className="page-note">
        Create the tenant root for your workspace. You become its first owner.
      </p>
      <section className="foundation-card" aria-labelledby="org-form-heading">
        <h2 id="org-form-heading">Organisation details</h2>
        <ErrorNotice error={error} reference={reference} />
        {success ? (
          <div className="notice notice-success" role="status">
            Organisation registered. Opening your workspace context…
          </div>
        ) : null}
        <form onSubmit={(event) => void submit(event)} noValidate>
          <div className="field">
            <label htmlFor="organization-name">Organisation name</label>
            <input
              id="organization-name"
              name="organizationName"
              value={name}
              onChange={(event) => setName(event.target.value)}
              autoComplete="organization"
              required
              aria-describedby="organization-name-help"
            />
            <p className="field-help" id="organization-name-help">
              Used only as the name of your own tenant.
            </p>
          </div>
          <button className="button button-primary" type="submit" disabled={submitting}>
            {submitting ? 'Registering…' : 'Register organisation'}
          </button>
        </form>
      </section>
    </Shell>
  );
}

export function WorkspaceContextPage(): JSX.Element {
  const { activeOrganizationId, organizations } = useAuth();
  const headers = useContextHeaders();
  const { selectWorkspace } = useAuth();
  const [workspaces, setWorkspaces] = useState<WorkspaceSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reference, setReference] = useState<string | null>(null);
  const [newName, setNewName] = useState('');
  const [success, setSuccess] = useState('');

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
        window.location.assign(APP_ROUTES.signIn + '?expired=1');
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

  const [submittingWorkspace, setSubmittingWorkspace] = useState(false);

  return (
    <Shell title="Choose a workspace">
      <p className="page-note">
        Your active organisation is <strong>{organization?.name ?? 'not selected'}</strong>.
        Selecting a workspace changes what you can see; it never widens your permissions.
      </p>
      <section className="foundation-card" aria-labelledby="workspace-heading">
        <h2 id="workspace-heading">Available workspaces</h2>
        <ErrorNotice error={error} reference={reference} />
        {success ? (
          <div className="notice notice-success" role="status">
            {success}
          </div>
        ) : null}
        {loading ? (
          <p className="loading-note" aria-live="polite">
            Loading workspaces…
          </p>
        ) : null}
        {!loading && workspaces.length === 0 ? (
          <p className="empty-note">No workspaces are available to you in this organisation.</p>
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
      </section>
      <section
        className="foundation-card secondary-card"
        aria-labelledby="create-workspace-heading"
      >
        <h2 id="create-workspace-heading">Create a workspace</h2>
        <form onSubmit={(event) => void create(event)} noValidate>
          <div className="field">
            <label htmlFor="workspace-name">Workspace name</label>
            <input
              id="workspace-name"
              name="workspaceName"
              value={newName}
              onChange={(event) => setNewName(event.target.value)}
              required
            />
          </div>
          <button className="button" type="submit" disabled={submittingWorkspace}>
            {submittingWorkspace ? 'Creating…' : 'Create workspace'}
          </button>
        </form>
      </section>
    </Shell>
  );
}

export function ContextPage(): JSX.Element {
  const { activeOrganizationId, activeWorkspaceId, organizations, session, signOut } = useAuth();
  const navigate = useNavigate();
  const organization = organizations.find((item) => item.id === activeOrganizationId);
  const [error, setError] = useState('');

  return (
    <Shell title="Your access context">
      <section className="foundation-card" aria-labelledby="context-heading">
        <h2 id="context-heading">Active context</h2>
        <div className="status-row">
          <span className="status-label">Organisation</span>
          <span className="status-value">{organization?.name ?? 'None'}</span>
        </div>
        <div className="status-row">
          <span className="status-label">Workspace</span>
          <span className="status-value">{activeWorkspaceId ? 'Selected' : 'Not selected'}</span>
        </div>
        <div className="status-row">
          <span className="status-label">Signed in as</span>
          <span className="status-value">{session?.email ?? 'Unknown'}</span>
        </div>
        <ErrorNotice error={error} reference={null} />
        <div className="button-row">
          <Link className="button" to={APP_ROUTES.workspaces}>
            Change workspace
          </Link>
          <button
            className="button"
            type="button"
            onClick={() => {
              void signOut()
                .then(() => navigate(APP_ROUTES.signIn))
                .catch(() => setError('Sign-out could not be completed.'));
            }}
          >
            Sign out
          </button>
        </div>
      </section>
    </Shell>
  );
}

export function AccessDeniedPage(): JSX.Element {
  const [params] = useSearchParams();
  const reference = params.get('reference');
  return (
    <div className="auth-layout">
      <section className="foundation-card" aria-labelledby="denied-heading">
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
          <Link className="button" to={APP_ROUTES.signIn}>
            Sign in again
          </Link>
        </div>
      </section>
    </div>
  );
}
