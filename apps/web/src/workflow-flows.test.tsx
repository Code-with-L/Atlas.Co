import { render, screen, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, expect, test, vi } from 'vitest';
import { AuthProvider } from './auth-context.js';
import { WorkflowExecutionPage, WorkflowListPage } from './workflow-pages.js';

afterEach(() => {
  vi.unstubAllGlobals();
});

function json(body: unknown, ok = true, status = 200) {
  return { ok, status, text: async () => JSON.stringify(body) };
}

const definition = {
  id: 'wf-1',
  organization_id: 'org-1',
  workspace_id: 'ws-1',
  name: 'Lead follow-up',
  description: 'Creates a follow-up task.',
  enabled: true,
  created_by: 'u1',
  created_at: '2026-12-07T09:00:00Z',
  updated_at: '2026-12-07T09:00:00Z',
};

const instance = {
  id: 'inst-1',
  definition_id: 'wf-1',
  version_id: 'ver-3',
  trigger_type: 'record_event',
  trigger_event_id: 'crm.record.created:1',
  requested_by: 'u1',
  status: 'waiting',
  current_position: 1,
  attempt: 0,
  failure_class: null,
  outcome: { approvalId: 'appr-1' },
  replayed_from_id: null,
  created_at: '2026-12-07T09:00:00Z',
  updated_at: '2026-12-07T09:00:00Z',
  completed_at: null,
};

function mockApi(denied = false) {
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: string | URL | Request) => {
      const url = String(input);
      if (url.includes('/auth/session')) return json({ hasSession: true });
      if (url.includes('/auth/me'))
        return json({ userId: 'u1', email: 'a@b.test', displayName: 'Owner' });
      if (url.includes('/me/access'))
        return json({
          areas: [{ id: 'workflows', label: 'Workflows', path: '/workflows' }],
          scope: { organizationId: 'org-1', workspaceId: 'ws-1' },
        });
      if (url.includes('/workspaces'))
        return json({
          workspaces: [{ id: 'ws-1', organizationId: 'org-1', name: 'Primary', slug: 'primary' }],
        });
      if (url.includes('/organizations') && !url.includes('/me/access'))
        return json({ organizations: [{ id: 'org-1', name: 'Acme', slug: 'acme' }] });
      if (url.includes('/workflows/actions')) return json({ actions: [] });
      if (url.includes('/workflows/executions/inst-1'))
        return json({
          instance,
          version: {
            id: 'ver-3',
            definition_id: 'wf-1',
            version: 3,
            state: 'published',
            trigger_type: 'record_event',
            trigger_config: {},
            checksum: 'a'.repeat(64),
            created_at: '2026-12-07T09:00:00Z',
            published_at: '2026-12-07T09:00:00Z',
          },
          definition,
          steps: [],
          stepRuns: [
            {
              id: 'sr-1',
              step_key: 'approve',
              position: 1,
              attempt: 1,
              status: 'waiting_approval',
              input: {},
              output: null,
              failure_class: null,
              error_code: null,
              approval_id: 'appr-1',
              d6_execution_id: null,
              started_at: '2026-12-07T09:00:00Z',
              completed_at: null,
            },
          ],
          events: [
            {
              id: 'ev-1',
              sequence: 1,
              event_type: 'approval.requested',
              from_status: 'running',
              to_status: 'waiting',
              actor_id: 'u1',
              detail: {},
              created_at: '2026-12-07T09:00:00Z',
            },
          ],
          approvals: [
            {
              id: 'appr-1',
              status: 'pending',
              operation_fingerprint: 'b'.repeat(64),
              fingerprint_input: { operationType: 'crm.update', resourceId: 'rec-1' },
              expires_at: '2026-12-07T10:00:00Z',
              requested_by: 'u1',
              decision_by: null,
              decision_reason: null,
            },
          ],
        });
      if (url.includes('/workflows/executions')) return json({ executions: [instance] });
      if (url.endsWith('/v1/workflows'))
        return denied
          ? json({ error: 'forbidden', message: 'Access denied.' }, false, 403)
          : json({ workflows: [definition] });
      return json({});
    }),
  );
}

function renderPage(path: string, element: ReactNode) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <AuthProvider>
        <Routes>
          <Route path="/workflows" element={element} />
          <Route path="/workflows/executions/:id" element={element} />
        </Routes>
      </AuthProvider>
    </MemoryRouter>,
  );
}

test('workflow list renders persisted definitions and executions', async () => {
  mockApi();
  renderPage('/workflows', <WorkflowListPage />);
  await waitFor(() => expect(screen.getByText('Lead follow-up')).toBeDefined());
  expect(screen.getByText('Enabled')).toBeDefined();
  expect(screen.getAllByText('waiting').length).toBeGreaterThan(0);
  expect(screen.getByRole('heading', { level: 1 }).textContent).toContain('Workflows');
  expect(screen.getByRole('navigation', { name: 'Primary navigation' })).toBeDefined();
  expect(screen.getByRole('main')).toBeDefined();
});

test('workflow execution shows the exact operation awaiting approval', async () => {
  mockApi();
  renderPage('/workflows/executions/inst-1', <WorkflowExecutionPage />);
  await waitFor(() => expect(screen.getByText('Exact proposed operation')).toBeDefined());
  expect(screen.getByText('Approve exact operation')).toBeDefined();
  expect(screen.getByText(/operationType/)).toBeDefined();
  expect(screen.getByText('Pinned definition version 3')).toBeDefined();
});

test('denied workflow list shows an opaque denied state', async () => {
  mockApi(true);
  renderPage('/workflows', <WorkflowListPage />);
  await waitFor(() => expect(screen.getByText('Access denied')).toBeDefined());
});
