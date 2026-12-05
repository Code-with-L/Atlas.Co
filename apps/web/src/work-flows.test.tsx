import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { AuthProvider } from './auth-context.js';
import { ActivityCard, DashboardPage, TaskDetailPage, TasksPage } from './work-pages.js';

afterEach(() => {
  vi.unstubAllGlobals();
});

function json(body: unknown, ok = true, status = 200) {
  return { ok, status, text: async () => JSON.stringify(body) };
}

const task = {
  id: 'task-1',
  title: 'Follow up',
  description: 'Call back',
  assignee_user_id: null,
  due_date: '2026-11-01',
  status: 'open',
  related_record_id: 'rec-1',
  created_at: '2026-11-01T10:00:00Z',
  updated_at: '2026-11-01T10:00:00Z',
  completed_at: null,
  overdue: true,
};

const activity = {
  id: 'act-1',
  activity_type: 'call',
  summary: 'Call happened',
  actor_user_id: 'u1',
  occurred_at: '2026-11-02T10:00:00Z',
  related_record_id: 'rec-1',
};

function mockApi(options: { denied?: boolean } = {}) {
  const fetchMock = vi.fn(async (input: string | URL | Request, init: RequestInit = {}) => {
    const url = String(input);
    if (url.includes('/auth/session')) return json({ hasSession: true });
    if (url.includes('/auth/me'))
      return json({ userId: 'u1', email: 'owner@example.test', displayName: 'Owner' });
    if (
      url.includes('/organizations') &&
      !url.includes('/me/access') &&
      !url.includes('/workspaces')
    ) {
      return json({ organizations: [{ id: 'org-1', name: 'Acme', slug: 'acme' }] });
    }
    if (url.includes('/me/access'))
      return json({
        areas: [
          { id: 'dashboard', label: 'Dashboard', path: '/dashboard' },
          { id: 'tasks', label: 'Tasks & Activities', path: '/tasks' },
          { id: 'account', label: 'Account', path: '/account' },
        ],
        scope: { organizationId: 'org-1', workspaceId: 'ws-1' },
      });
    if (url.includes('/workspaces'))
      return json({
        workspaces: [{ id: 'ws-1', organizationId: 'org-1', name: 'Primary', slug: 'primary' }],
      });
    if (url.includes('/organizations/org-1/memberships'))
      return json({
        memberships: [{ organization_id: 'org-1', user_id: 'u1', role: 'owner', status: 'active' }],
      });
    if (url.includes('/crm/records'))
      return json({
        records: [
          {
            id: 'rec-1',
            organization_id: 'org-1',
            workspace_id: 'ws-1',
            record_type: 'customer',
            name: 'Northwind',
            email: null,
            phone: null,
            company: null,
            amount: null,
            stage: null,
            close_date: null,
            lead_status: null,
          },
        ],
        total: 1,
      });
    if (url.includes('/dashboard'))
      return json({
        pipeline: { available: true, denied: false, stages: [{ stage: 'Negotiation', count: 2 }] },
        tasks: { available: true, denied: false, open: 1, overdue: 1 },
        activities: { available: true, denied: false, items: [activity] },
        executions: {
          available: false,
          reason: 'No agent or workflow execution records exist in this release.',
          executions: [],
        },
      });
    if (url.includes('/work/records')) return json({ activities: [activity] });
    if (url.includes('/work/tasks')) {
      if (options.denied)
        return json(
          { error: 'forbidden', message: 'Access denied.', reference: 'decision:1' },
          false,
          403,
        );
      if (url.includes('/complete')) return json({ ...task, status: 'completed', overdue: false });
      if (init.method === 'POST') return json(task, true, 201);
      if (/\/task-1$/.test(url)) return json(task);
      return json({ tasks: [task], total: 1 });
    }
    if (url.includes('/work/activities')) {
      if (init.method === 'POST') return json(activity, true, 201);
      return json({ activities: [activity] });
    }
    return json({});
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

function renderPage(page: ReactNode, path = '/tasks') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <AuthProvider>
        <Routes>
          <Route path="/tasks" element={page} />
          <Route path="/tasks/:id" element={page} />
          <Route path="/dashboard" element={page} />
          <Route path="/record" element={page} />
        </Routes>
      </AuthProvider>
    </MemoryRouter>,
  );
}

describe('D.5 work journeys', () => {
  test('lists tasks with derived overdue and completes a task', async () => {
    const fetchMock = mockApi();
    renderPage(<TasksPage />);
    expect(await screen.findByRole('link', { name: 'Follow up' })).toBeTruthy();
    expect(screen.getAllByText('Yes').length).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole('button', { name: 'Complete' }));
    await waitFor(() =>
      expect(fetchMock).toHaveBeenCalledWith(
        '/v1/work/tasks/task-1/complete',
        expect.objectContaining({ method: 'POST' }),
      ),
    );
  });

  test('task detail shows status and related record navigation', async () => {
    mockApi();
    renderPage(<TaskDetailPage />, '/tasks/task-1');
    expect(await screen.findByRole('heading', { name: 'Follow up' })).toBeTruthy();
    expect(await screen.findByRole('link', { name: 'Open related record' })).toBeTruthy();
  });

  test('dashboard renders four PD-10 areas with truthful unavailable executions', async () => {
    mockApi();
    renderPage(<DashboardPage />, '/dashboard');
    expect(await screen.findByText('Negotiation')).toBeTruthy();
    expect(screen.getByText('Overdue tasks')).toBeTruthy();
    expect(screen.getByText('Call happened')).toBeTruthy();
    expect(await screen.findByText(/No agent or workflow execution records/)).toBeTruthy();
  });

  test('activity timeline records a note and shows chronological history', async () => {
    mockApi();
    renderPage(
      <ActivityCard recordId="rec-1" context={{ organizationId: 'org-1', workspaceId: 'ws-1' }} />,
      '/record',
    );
    expect(await screen.findByText('Call happened')).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Summary'), { target: { value: 'New note' } });
    fireEvent.click(screen.getByRole('button', { name: 'Record activity' }));
    await waitFor(() => expect(screen.getByLabelText('Summary')).toHaveProperty('value', ''));
  });

  test('denied task access shows opaque denial without leaking data', async () => {
    mockApi({ denied: true });
    renderPage(<TasksPage />);
    expect(await screen.findByText('Access denied')).toBeTruthy();
    expect(screen.queryByRole('link', { name: 'Follow up' })).toBeNull();
  });
});
