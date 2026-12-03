import { useEffect, useState, type JSX } from 'react';
import { Route, Routes } from 'react-router-dom';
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
        </section>
      </main>
    </div>
  );
}

export function App(): JSX.Element {
  return (
    <Routes>
      <Route path={APP_ROUTES.foundation} element={<FoundationPage />} />
      <Route path="*" element={<FoundationPage />} />
    </Routes>
  );
}
