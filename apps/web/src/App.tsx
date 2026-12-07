import { useEffect, useState, type JSX, type ReactNode } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './auth-context.js';
import { CrmListsPage, CrmRecordDetailPage, CrmRecordsPage, PipelinesPage } from './crm-pages.js';
import { DashboardPage, TaskDetailPage, TasksPage } from './work-pages.js';
import { AgentDetailPage, AgentRunDetailPage, AgentsPage } from './agent-pages.js';
import { WorkflowDetailPage, WorkflowExecutionPage, WorkflowListPage } from './workflow-pages.js';
import {
  AccessDeniedPage,
  AccountPage,
  CallbackPage,
  ContextPage,
  OrganizationAccessPage,
  OrganizationRegistrationPage,
  SignInPage,
  WorkspaceContextPage,
} from './pages.js';
import { APP_ROUTES } from './routes.js';

type ApiStatus = 'checking' | 'online' | 'offline';

const API_STATUS_LABEL: Record<ApiStatus, string> = {
  checking: 'Checking',
  online: 'Online',
  offline: 'Unavailable',
};

export function FoundationPage(): JSX.Element {
  const [apiStatus, setApiStatus] = useState<ApiStatus>('checking');

  useEffect(() => {
    const controller = new AbortController();
    fetch('/v1', { signal: controller.signal })
      .then((response) => {
        setApiStatus(response.ok ? 'online' : 'offline');
      })
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === 'AbortError') {
          return;
        }
        setApiStatus('offline');
      });
    return () => controller.abort();
  }, []);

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
      </aside>
      <main className="app-main" id="main-content">
        <h1 className="page-title">Application foundation</h1>
        <p className="page-note">
          This screen verifies the approved web application foundation. Business capabilities are
          introduced in later implementation phases.
        </p>
        <section className="foundation-card" aria-labelledby="foundation-status-heading">
          <h2 id="foundation-status-heading">Foundation status</h2>
          <div className="status-row">
            <span className="status-label">Web application</span>
            <span className="status-value success">Running</span>
          </div>
          <div className="status-row">
            <span className="status-label">Versioned API</span>
            <span
              className={`status-value${apiStatus === 'online' ? ' success' : ''}`}
              aria-live="polite"
              data-testid="api-status"
            >
              {API_STATUS_LABEL[apiStatus]}
            </span>
          </div>
          <p className="placeholder-note">
            No organisation, tenant, CRM, task, agent, workflow or dashboard data is present in this
            phase.
          </p>
          <div className="button-row">
            <a className="button button-primary" href={APP_ROUTES.signIn}>
              Sign in
            </a>
          </div>
        </section>
      </main>
    </div>
  );
}

function RequireAuth({ children }: { children: ReactNode }): JSX.Element {
  const { status } = useAuth();
  if (status === 'loading') {
    return (
      <div className="auth-layout">
        <section className="foundation-card" aria-live="polite">
          <h1 className="page-title">Checking your session</h1>
          <p className="page-note">Verifying your organisation and workspace access…</p>
        </section>
      </div>
    );
  }
  if (status === 'anonymous') {
    return <Navigate to={`${APP_ROUTES.signIn}?expired=1`} replace />;
  }
  return <>{children}</>;
}

export function App(): JSX.Element {
  return (
    <AuthProvider>
      <Routes>
        <Route path={APP_ROUTES.foundation} element={<FoundationPage />} />
        <Route path={APP_ROUTES.signIn} element={<SignInPage />} />
        <Route path={APP_ROUTES.callback} element={<CallbackPage />} />
        <Route path={APP_ROUTES.accessDenied} element={<AccessDeniedPage />} />
        <Route
          path={APP_ROUTES.organizationOnboarding}
          element={
            <RequireAuth>
              <OrganizationRegistrationPage />
            </RequireAuth>
          }
        />
        <Route
          path={APP_ROUTES.workspaces}
          element={
            <RequireAuth>
              <WorkspaceContextPage />
            </RequireAuth>
          }
        />
        <Route
          path={APP_ROUTES.context}
          element={
            <RequireAuth>
              <ContextPage />
            </RequireAuth>
          }
        />
        <Route
          path={APP_ROUTES.crm}
          element={
            <RequireAuth>
              <CrmRecordsPage />
            </RequireAuth>
          }
        />
        <Route
          path={APP_ROUTES.crmRecord}
          element={
            <RequireAuth>
              <CrmRecordDetailPage />
            </RequireAuth>
          }
        />
        <Route
          path={APP_ROUTES.crmLists}
          element={
            <RequireAuth>
              <CrmListsPage />
            </RequireAuth>
          }
        />
        <Route
          path={APP_ROUTES.pipelines}
          element={
            <RequireAuth>
              <PipelinesPage />
            </RequireAuth>
          }
        />
        <Route
          path={APP_ROUTES.dashboard}
          element={
            <RequireAuth>
              <DashboardPage />
            </RequireAuth>
          }
        />
        <Route
          path={APP_ROUTES.agents}
          element={
            <RequireAuth>
              <AgentsPage />
            </RequireAuth>
          }
        />
        <Route
          path={APP_ROUTES.workflows}
          element={
            <RequireAuth>
              <WorkflowListPage />
            </RequireAuth>
          }
        />
        <Route
          path="/workflows/executions/:id"
          element={
            <RequireAuth>
              <WorkflowExecutionPage />
            </RequireAuth>
          }
        />
        <Route
          path="/workflows/:id"
          element={
            <RequireAuth>
              <WorkflowDetailPage />
            </RequireAuth>
          }
        />
        <Route
          path="/agents/runs/:id"
          element={
            <RequireAuth>
              <AgentRunDetailPage />
            </RequireAuth>
          }
        />
        <Route
          path="/agents/:id"
          element={
            <RequireAuth>
              <AgentDetailPage />
            </RequireAuth>
          }
        />
        <Route
          path={APP_ROUTES.tasks}
          element={
            <RequireAuth>
              <TasksPage />
            </RequireAuth>
          }
        />
        <Route
          path={APP_ROUTES.taskDetail}
          element={
            <RequireAuth>
              <TaskDetailPage />
            </RequireAuth>
          }
        />
        <Route
          path={APP_ROUTES.organizationAccess}
          element={
            <RequireAuth>
              <OrganizationAccessPage />
            </RequireAuth>
          }
        />
        <Route
          path={APP_ROUTES.account}
          element={
            <RequireAuth>
              <AccountPage />
            </RequireAuth>
          }
        />
        <Route path="*" element={<FoundationPage />} />
      </Routes>
    </AuthProvider>
  );
}
