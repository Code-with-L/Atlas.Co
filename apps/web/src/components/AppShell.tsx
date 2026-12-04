import { useEffect, useState, type JSX, type ReactNode } from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../auth-context.js';
import { APP_ROUTES } from '../routes.js';
import { Button, Dialog, Notice, StatePanel } from './ui.js';

export function AppShell({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: ReactNode;
}): JSX.Element {
  const {
    session,
    organizations,
    workspaces,
    activeOrganizationId,
    activeWorkspaceId,
    access,
    accessLoading,
    accessError,
    error,
    reference,
    selectWorkspace,
    signOut,
  } = useAuth();
  const [navOpen, setNavOpen] = useState(false);
  const [contextOpen, setContextOpen] = useState(false);
  const [pendingWorkspaceId, setPendingWorkspaceId] = useState<string | null>(null);
  const [signOutError, setSignOutError] = useState('');

  const organization = organizations.find((item) => item.id === activeOrganizationId);
  const workspace = workspaces.find((item) => item.id === activeWorkspaceId);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') setNavOpen(false);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, []);

  const closeNav = (): void => setNavOpen(false);

  const confirmWorkspaceSwitch = (): void => {
    if (pendingWorkspaceId) selectWorkspace(pendingWorkspaceId);
    setPendingWorkspaceId(null);
    setContextOpen(false);
  };

  return (
    <div className="app-shell">
      <a className="skip-link" href="#main-content">
        Skip to main content
      </a>
      <header className="mobile-header">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">
            A
          </span>
          <span>ATLAS</span>
        </div>
        <button
          className="button nav-toggle"
          type="button"
          aria-expanded={navOpen}
          aria-controls="atlas-sidebar"
          onClick={() => setNavOpen((open) => !open)}
        >
          Navigation
        </button>
      </header>
      <aside
        className={`app-sidebar${navOpen ? ' is-open' : ''}`}
        id="atlas-sidebar"
        aria-label="ATLAS navigation"
      >
        <div className="brand sidebar-brand">
          <span className="brand-mark" aria-hidden="true">
            A
          </span>
          <span>ATLAS</span>
        </div>
        <nav className="side-nav" aria-label="Primary navigation" aria-busy={accessLoading}>
          {accessLoading && !access ? (
            <p className="side-nav-loading">Loading navigation…</p>
          ) : (
            (access?.areas ?? []).map((area) => (
              <NavLink
                key={area.id}
                to={area.path}
                className={({ isActive }) => `side-nav-link${isActive ? ' is-active' : ''}`}
                onClick={closeNav}
              >
                {area.label}
              </NavLink>
            ))
          )}
        </nav>
        <div className="sidebar-account">
          <p className="account-email">{session?.email ?? 'Account'}</p>
          <Button
            variant="text"
            onClick={() => {
              void signOut()
                .then(() => window.location.assign(APP_ROUTES.signIn))
                .catch(() => setSignOutError('Sign-out could not be completed.'));
            }}
          >
            Sign out
          </Button>
          {signOutError ? <Notice variant="error" message={signOutError} /> : null}
        </div>
      </aside>
      <div className="app-content">
        <div className="topbar">
          <nav className="breadcrumbs" aria-label="Context">
            <span>{organization?.name ?? 'No organisation selected'}</span>
            <span aria-hidden="true"> / </span>
            <button className="context-button" type="button" onClick={() => setContextOpen(true)}>
              {workspace?.name ?? (activeWorkspaceId ? 'Workspace' : 'Select workspace')}
            </button>
            <span aria-hidden="true"> / </span>
            <span aria-current="page">{title}</span>
          </nav>
        </div>
        <main className="app-main" id="main-content">
          <header className="page-header">
            <h1 className="page-title">{title}</h1>
            {description ? <p className="page-note">{description}</p> : null}
          </header>
          <div className="global-feedback" aria-live="polite">
            {error ? <Notice variant="error" message={error} reference={reference} /> : null}
            {accessError ? <Notice variant="error" message={accessError} /> : null}
          </div>
          {children}
        </main>
      </div>

      <Dialog
        open={contextOpen}
        title="Change workspace"
        onClose={() => {
          setContextOpen(false);
          setPendingWorkspaceId(null);
        }}
      >
        <p className="page-note">
          Switching workspace changes what you can see. Unsaved work is not carried into the new
          context.
        </p>
        {workspaces.length === 0 ? (
          <StatePanel
            kind="empty"
            title="No workspaces"
            message="No workspaces are available to you."
          />
        ) : (
          <ul className="workspace-list" aria-label="Workspaces you can access">
            {workspaces.map((item) => (
              <li key={item.id}>
                <button
                  className="workspace-option"
                  type="button"
                  aria-pressed={item.id === activeWorkspaceId}
                  onClick={() => setPendingWorkspaceId(item.id)}
                >
                  <span className="workspace-option-name">{item.name}</span>
                  <span className="workspace-option-action">
                    {item.id === activeWorkspaceId ? 'Active' : 'Choose'}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
        <div className="button-row">
          <Button variant="primary" onClick={confirmWorkspaceSwitch} disabled={!pendingWorkspaceId}>
            Switch workspace
          </Button>
          <Button
            onClick={() => {
              setContextOpen(false);
              setPendingWorkspaceId(null);
            }}
          >
            Cancel
          </Button>
        </div>
      </Dialog>
    </div>
  );
}
