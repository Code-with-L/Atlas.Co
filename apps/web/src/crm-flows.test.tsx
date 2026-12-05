import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { AuthProvider } from './auth-context.js';
import { CrmListsPage, CrmRecordDetailPage, CrmRecordsPage, PipelinesPage } from './crm-pages.js';

afterEach(() => {
  vi.unstubAllGlobals();
});

function json(body: unknown, ok = true, status = 200) {
  return { ok, status, text: async () => JSON.stringify(body) };
}

const customer = {
  id: 'rec-1',
  organization_id: 'org-1',
  workspace_id: 'ws-1',
  record_type: 'customer',
  name: 'Northwind',
  email: 'ops@northwind.example',
  phone: null,
  company: null,
  amount: null,
  stage: null,
  close_date: null,
  lead_status: null,
};

const opportunity = {
  ...customer,
  id: 'rec-2',
  record_type: 'opportunity',
  name: 'Renewal',
  amount: '12000.00',
  stage: 'Negotiation',
};

function mockApi(options: { records?: unknown[]; denied?: boolean } = {}) {
  const records = options.records ?? [customer];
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
    if (url.includes('/me/access')) {
      return json({
        areas: [
          { id: 'crm', label: 'CRM', path: '/crm' },
          { id: 'pipelines', label: 'Pipelines', path: '/pipelines' },
          { id: 'account', label: 'Account', path: '/account' },
        ],
        scope: { organizationId: 'org-1', workspaceId: 'ws-1' },
      });
    }
    if (url.includes('/workspaces')) {
      return json({
        workspaces: [{ id: 'ws-1', organizationId: 'org-1', name: 'Primary', slug: 'primary' }],
      });
    }
    if (url.includes('/crm/pipeline-stages')) {
      return json({ stages: [{ id: 'stage-1', name: 'Negotiation', position: 1 }] });
    }
    if (url.includes('/crm/lists')) {
      if (init.method === 'POST')
        return json(
          { id: 'list-1', name: 'Onboarding', kind: 'managed', filter_definition: {} },
          true,
          201,
        );
      if (url.includes('/records')) {
        return json({
          list: { id: 'list-1', name: 'Onboarding', kind: 'managed', filter_definition: {} },
          records: [{ record: customer, listOnlyAttributes: { stage: 'Implementation' } }],
        });
      }
      return json({
        lists: [{ id: 'list-1', name: 'Onboarding', kind: 'managed', filter_definition: {} }],
      });
    }
    if (url.includes('/work/records')) return json({ activities: [] });
    if (url.includes('/work/activities')) return json({ activities: [] });
    if (url.includes('/crm/records')) {
      if (options.denied)
        return json(
          { error: 'forbidden', message: 'Access denied.', reference: 'decision:1' },
          false,
          403,
        );
      if (
        init.method === 'POST' &&
        !url.includes('/associations') &&
        !url.includes('/convert-to-opportunity')
      ) {
        const body = JSON.parse(String(init.body ?? '{}')) as { name?: string };
        return json({ ...customer, name: body.name ?? customer.name }, true, 201);
      }
      if (url.includes('/convert-to-opportunity')) return json(opportunity, true, 201);
      if (url.includes('/associations') && init.method === 'POST') {
        return json({ status: 'created' }, true, 201);
      }
      if (/\/(rec-1|rec-2)$/.test(url)) {
        return json({
          record: customer,
          associations: [
            {
              id: 'a1',
              from_record_id: 'rec-1',
              to_record_id: 'rec-2',
              relationship_type: 'related_to',
              label: 'Decision Maker',
            },
          ],
        });
      }
      return json({ records, total: records.length });
    }
    return json({});
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

function renderPage(page: ReactNode, path = '/crm') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <AuthProvider>
        <Routes>
          <Route path="/crm" element={page} />
          <Route path="/crm/records/:id" element={page} />
          <Route path="/crm/lists" element={page} />
          <Route path="/pipelines" element={page} />
        </Routes>
      </AuthProvider>
    </MemoryRouter>,
  );
}

describe('D.4 CRM journeys', () => {
  test('lists permitted records and creates a typed record', async () => {
    const fetchMock = mockApi();
    renderPage(<CrmRecordsPage />);
    expect(await screen.findByRole('link', { name: 'Northwind' })).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'New Customer' } });
    fireEvent.click(screen.getByRole('button', { name: 'Create record' }));
    await waitFor(() =>
      expect(fetchMock).toHaveBeenCalledWith(
        '/v1/crm/records',
        expect.objectContaining({ method: 'POST' }),
      ),
    );
  });

  test('shows an accurate empty state and opaque denial', async () => {
    mockApi({ records: [] });
    renderPage(<CrmRecordsPage />);
    expect(await screen.findByText('No permitted records match this view.')).toBeTruthy();

    vi.unstubAllGlobals();
    mockApi({ denied: true });
    renderPage(<CrmRecordsPage />);
    expect(await screen.findByText('Access denied')).toBeTruthy();
  });

  test('shows typed detail fields and labelled associations', async () => {
    mockApi();
    renderPage(<CrmRecordDetailPage />, '/crm/records/rec-1');
    expect(await screen.findByText('ops@northwind.example')).toBeTruthy();
    expect(await screen.findByText('Decision Maker')).toBeTruthy();
  });

  test('pipeline groups opportunities by stage', async () => {
    mockApi({ records: [opportunity] });
    renderPage(<PipelinesPage />, '/pipelines');
    expect(await screen.findByRole('heading', { name: 'Negotiation' })).toBeTruthy();
    expect(await screen.findByText('Renewal')).toBeTruthy();
  });

  test('managed lists show list-only attributes without mutating masters', async () => {
    mockApi();
    renderPage(<CrmListsPage />, '/crm/lists');
    expect(await screen.findByText(/Implementation/)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Remove' })).toBeTruthy();
  });
});
