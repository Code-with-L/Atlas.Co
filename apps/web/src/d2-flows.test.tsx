import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { AuthProvider } from './auth-context.js';
import { APP_ROUTES } from './routes.js';
import {
  AccessDeniedPage,
  OrganizationRegistrationPage,
  SignInPage,
  WorkspaceContextPage,
} from './pages.js';

afterEach(() => {
  vi.unstubAllGlobals();
});

function json(body: unknown, ok = true, status = 200) {
  return { ok, status, text: async () => JSON.stringify(body) };
}

function mockFetch(handler: (url: string, init: RequestInit) => Promise<unknown>) {
  const fetchMock = vi.fn((input: string | URL | Request, init: RequestInit = {}) =>
    handler(String(input), init),
  );
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

const AUTHED_AREAS = [
  { id: 'context', label: 'Context', path: '/context' },
  { id: 'workspaces', label: 'Workspaces', path: '/workspaces' },
  { id: 'organization-access', label: 'Organisation & access', path: '/organization/access' },
  { id: 'account', label: 'Account', path: '/account' },
];

function accessBody(areas = AUTHED_AREAS) {
  return {
    areas,
    scope: { organizationId: 'org-1', workspaceId: null },
  };
}

function authedFetch(workspaces: unknown[] = []) {
  return mockFetch(async (url) => {
    if (url.includes('/auth/session')) return json({ hasSession: true });
    if (url.includes('/auth/me'))
      return json({ userId: 'user-1', email: 'owner@example.test', displayName: 'Owner' });
    if (url.includes('/me/access')) return json(accessBody());
    if (url.includes('/organizations') && !url.includes('/workspaces')) {
      return json({ organizations: [{ id: 'org-1', name: 'Acme', slug: 'acme' }] });
    }
    if (url.includes('/workspaces')) return json({ workspaces });
    return json({});
  });
}

describe('D.2 sign-in entry (S-01)', () => {
  test('starts the OIDC flow through the versioned API', async () => {
    const fetchMock = mockFetch(async () =>
      json({ authorizeUrl: 'https://idp.example/authorize?state=1' }),
    );
    render(
      <MemoryRouter>
        <AuthProvider>
          <SignInPage />
        </AuthProvider>
      </MemoryRouter>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    await waitFor(() =>
      expect(fetchMock).toHaveBeenCalledWith('/v1/auth/login', expect.anything()),
    );
  });

  test('explains an expired session without showing tenant data', () => {
    mockFetch(async () => json({}));
    render(
      <MemoryRouter initialEntries={['/signin?expired=1']}>
        <AuthProvider>
          <SignInPage />
        </AuthProvider>
      </MemoryRouter>,
    );
    expect(screen.getByText(/session expired/i)).toBeTruthy();
  });
});

describe('D.2 organisation registration (S-02)', () => {
  test('validates the name and shows a loading and success state', async () => {
    const fetchMock = authedFetch();
    fetchMock.mockImplementation(async (input: string | URL | Request, init: RequestInit = {}) => {
      const url = String(input);
      if (url.includes('/auth/session')) return json({ hasSession: true });
      if (url.includes('/auth/me'))
        return json({ userId: 'user-1', email: 'owner@example.test', displayName: 'Owner' });
      if (url.includes('/me/access'))
        return json(
          accessBody([
            { id: 'onboarding', label: 'Register organisation', path: '/onboarding/organization' },
          ]),
        );
      if (url === '/v1/organizations' && init.method === 'POST') {
        return json({
          organization: { id: 'org-2', name: 'New Org', slug: 'new-org' },
          workspace: { id: 'ws-2' },
        });
      }
      return json({ organizations: [] });
    });
    render(
      <MemoryRouter initialEntries={[APP_ROUTES.organizationOnboarding]}>
        <AuthProvider>
          <Routes>
            <Route
              path={APP_ROUTES.organizationOnboarding}
              element={<OrganizationRegistrationPage />}
            />
            <Route path={APP_ROUTES.workspaces} element={<p>Workspace context</p>} />
          </Routes>
        </AuthProvider>
      </MemoryRouter>,
    );
    fireEvent.click(screen.getByRole('button', { name: /register organisation/i }));
    expect(await screen.findByText(/between 1 and 120 characters/i)).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Organisation name'), { target: { value: 'New Org' } });
    fireEvent.click(screen.getByRole('button', { name: /register organisation/i }));
    expect(await screen.findByText(/registering/i)).toBeTruthy();
    expect(await screen.findByText(/organisation registered/i)).toBeTruthy();
    expect(await screen.findByText('Workspace context')).toBeTruthy();
  });
});

describe('D.2 workspace context selection (S-03)', () => {
  test('lists only permitted workspaces and shows the active context', async () => {
    authedFetch([
      { id: 'ws-1', organizationId: 'org-1', name: 'Primary', slug: 'primary' },
      { id: 'ws-2', organizationId: 'org-1', name: 'Research', slug: 'research' },
    ]);
    render(
      <MemoryRouter>
        <AuthProvider>
          <WorkspaceContextPage />
        </AuthProvider>
      </MemoryRouter>,
    );
    const primary = await screen.findByRole('button', { name: /Primary/i });
    fireEvent.click(primary);
    expect(await screen.findByText(/Active workspace: Primary/i)).toBeTruthy();
    expect(screen.getAllByText('Acme').length).toBeGreaterThan(0);
  });

  test('shows an empty state when no workspaces are accessible', async () => {
    authedFetch([]);
    render(
      <MemoryRouter>
        <AuthProvider>
          <WorkspaceContextPage />
        </AuthProvider>
      </MemoryRouter>,
    );
    expect(await screen.findByText(/no workspaces are available/i)).toBeTruthy();
  });
});

describe('D.2 access denied (S-21)', () => {
  test('shows only an opaque reference and no policy reasoning', () => {
    render(
      <MemoryRouter initialEntries={['/access/denied?reference=decision%3Aabc-123']}>
        <AccessDeniedPage />
      </MemoryRouter>,
    );
    expect(screen.getByText(/reference: decision:abc-123/i)).toBeTruthy();
    expect(screen.queryByText(/explicit_deny|no_grant|reason/i)).toBeNull();
  });
});
