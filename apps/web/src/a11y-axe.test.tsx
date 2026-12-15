import { render, screen, waitFor } from '@testing-library/react';
import axe from 'axe-core';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeAll, expect, test, vi } from 'vitest';
import { AuthProvider } from './auth-context.js';
import { Button, DataTable, Dialog, Field, Notice, StatePanel } from './components/ui.js';
import { WorkflowListPage } from './workflow-pages.js';

beforeAll(() => {
  document.documentElement.lang = 'en';
});

afterEach(() => {
  vi.unstubAllGlobals();
});

async function expectNoViolations(container: HTMLElement) {
  const results = await axe.run(container, {
    // jsdom cannot compute rendered colour contrast; the design-token audit
    // covers palette contrast separately.
    rules: { 'color-contrast': { enabled: false } },
  });
  const violations = results.violations.map(
    (violation) => `${violation.id}: ${violation.help} (${violation.nodes.length} node(s))`,
  );
  expect(violations).toEqual([]);
}

test('shared UI primitives have no automated axe violations', async () => {
  const { container } = render(
    <div>
      <h1>Operational surface</h1>
      <Button variant="primary">Publish workflow</Button>
      <Field id="name" label="Workflow name">
        <input id="name" />
      </Field>
      <DataTable
        caption="Workflows"
        columns={[{ key: 'name', label: 'Name', render: (row: { name: string }) => row.name }]}
        rows={[{ name: 'Lead follow-up' }]}
      />
      <h2>States</h2>
      <StatePanel kind="empty" title="No executions" message="Nothing has run yet." />
      <Notice variant="success" message="Workflow published." />
    </div>,
  );
  await expectNoViolations(container);
});

test('an open dialog has no automated axe violations', async () => {
  const { container } = render(
    <Dialog open title="Switch workspace" onClose={() => undefined}>
      <Button>Primary workspace</Button>
    </Dialog>,
  );
  await expectNoViolations(container);
});

function json(body: unknown, ok = true, status = 200) {
  return { ok, status, text: async () => JSON.stringify(body) };
}

function mockShellApi() {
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
      if (url.includes('/organizations'))
        return json({ organizations: [{ id: 'org-1', name: 'Acme', slug: 'acme' }] });
      if (url.includes('/workflows/actions')) return json({ actions: [] });
      if (url.includes('/workflows/executions')) return json({ executions: [] });
      if (url.endsWith('/v1/workflows')) return json({ workflows: [] });
      return json({});
    }),
  );
}

test('the workflow workspace has no automated axe violations', async () => {
  mockShellApi();
  const { container } = render(
    <MemoryRouter initialEntries={['/workflows']}>
      <AuthProvider>
        <Routes>
          <Route path="/workflows" element={<WorkflowListPage />} />
        </Routes>
      </AuthProvider>
    </MemoryRouter>,
  );
  await waitFor(() => expect(screen.getByText('No workflows')).toBeDefined());
  await expectNoViolations(container);
});
