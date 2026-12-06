import { render, screen, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, expect, test, vi } from 'vitest';
import { AuthProvider } from './auth-context.js';
import { AgentDetailPage, AgentsPage } from './agent-pages.js';

afterEach(() => {
  vi.unstubAllGlobals();
});

function json(body: unknown, ok = true, status = 200) {
  return { ok, status, text: async () => JSON.stringify(body) };
}

const agent = {
  id: 'agent-1',
  organization_id: 'org-1',
  workspace_id: 'ws-1',
  name: 'Accounts Agent',
  description: 'Finds permitted records.',
  status: 'enabled',
  agent_principal_id: 'principal-1',
  created_at: '2026-12-06T09:00:00Z',
  updated_at: '2026-12-06T09:00:00Z',
};

const version = {
  id: 'version-1',
  agent_id: 'agent-1',
  version: 1,
  instructions: 'Use registered tools only.',
  tool_keys: ['crm.record.lookup'],
  budget: { maxSteps: 6, maxToolCalls: 6, maxProviderCalls: 2 },
  provider_adapter: 'mock-deterministic',
  created_at: '2026-12-06T09:00:00Z',
};

function mockApi(denied = false) {
  const fetchMock = vi.fn(async (input: string | URL | Request) => {
    const url = String(input);
    if (url.includes('/auth/session')) return json({ hasSession: true });
    if (url.includes('/auth/me'))
      return json({ userId: 'u1', email: 'a@b.test', displayName: 'Owner' });
    if (url.includes('/me/access'))
      return json({
        areas: [
          { id: 'agents', label: 'Agents', path: '/agents' },
          { id: 'account', label: 'Account', path: '/account' },
        ],
        scope: { organizationId: 'org-1', workspaceId: 'ws-1' },
      });
    if (url.includes('/workspaces'))
      return json({
        workspaces: [{ id: 'ws-1', organizationId: 'org-1', name: 'Primary', slug: 'primary' }],
      });
    if (url.includes('/organizations') && !url.includes('/me/access'))
      return json({ organizations: [{ id: 'org-1', name: 'Acme', slug: 'acme' }] });
    if (url.includes('/agents/tools'))
      return json({
        tools: [
          {
            key: 'crm.record.lookup',
            version: '1.0.0',
            description: 'Find records',
            requiredAction: 'crm.read',
            riskTier: 'read_only',
            approvalRequired: false,
            idempotent: true,
          },
        ],
      });
    if (url.includes('/agents/runs')) return json({ runs: [] });
    if (url.endsWith('/v1/agents'))
      return denied
        ? json({ error: 'forbidden', message: 'Access denied.' }, false, 403)
        : json({ agents: [agent] });
    if (url.includes('/agents/agent-1')) return json({ agent, versions: [version] });
    return json({});
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

function renderPage(path: string, element: ReactNode) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <AuthProvider>
        <Routes>
          <Route path="/agents" element={element} />
          <Route path="/agents/:id" element={element} />
        </Routes>
      </AuthProvider>
    </MemoryRouter>,
  );
}

test('agent list renders persisted agents and registered tools', async () => {
  mockApi();
  renderPage('/agents', <AgentsPage />);
  await waitFor(() => expect(screen.getAllByText('Accounts Agent').length).toBeGreaterThan(0));
  expect(screen.getByText(/crm.record.lookup/)).toBeDefined();
  expect(screen.getByText('No executions')).toBeDefined();
});

test('agent detail renders immutable version and named principal', async () => {
  mockApi();
  renderPage('/agents/agent-1', <AgentDetailPage />);
  await waitFor(() => expect(screen.getByText('Immutable versions')).toBeDefined());
  expect(screen.getByText('principal-1')).toBeDefined();
  expect(screen.getByText('mock-deterministic')).toBeDefined();
});

test('denied agent list shows an opaque denied state', async () => {
  mockApi(true);
  renderPage('/agents', <AgentsPage />);
  await waitFor(() => expect(screen.getByText('Access denied')).toBeDefined());
});
