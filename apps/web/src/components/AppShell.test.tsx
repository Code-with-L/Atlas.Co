import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { AuthProvider } from '../auth-context.js';
import { AppShell } from './AppShell.js';

afterEach(() => {
  vi.unstubAllGlobals();
});

function mockApi() {
  const fetchMock = vi.fn(async (input: string | URL | Request) => {
    const url = String(input);
    if (url.includes('/auth/session')) return { ok: true, text: async () => '{"hasSession":true}' };
    if (url.includes('/auth/me'))
      return {
        ok: true,
        text: async () => '{"userId":"u1","email":"owner@example.test","displayName":"Owner"}',
      };
    if (url.includes('/me/access'))
      return {
        ok: true,
        text: async () =>
          '{"areas":[{"id":"context","label":"Context","path":"/context"},{"id":"workspaces","label":"Workspaces","path":"/workspaces"},{"id":"organization-access","label":"Organisation & access","path":"/organization/access"},{"id":"account","label":"Account","path":"/account"}],"scope":{"organizationId":"org-1","workspaceId":null}}',
      };
    if (url.includes('/organizations'))
      return {
        ok: true,
        text: async () => '{"organizations":[{"id":"org-1","name":"Acme","slug":"acme"}]}',
      };
    if (url.includes('/workspaces'))
      return {
        ok: true,
        text: async () =>
          '{"workspaces":[{"id":"ws-1","organizationId":"org-1","name":"Primary","slug":"primary"}]}',
      };
    return { ok: true, text: async () => '{}' };
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

function renderShell() {
  return render(
    <MemoryRouter>
      <AuthProvider>
        <AppShell title="Context" description="Shared shell test">
          <p>Page content</p>
        </AppShell>
      </AuthProvider>
    </MemoryRouter>,
  );
}

describe('D.3 shared application shell', () => {
  test('renders server-provided navigation, context control and account controls', async () => {
    mockApi();
    renderShell();
    expect(await screen.findByRole('link', { name: 'Workspaces' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Organisation & access' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Account' })).toBeTruthy();
    expect(screen.queryByRole('link', { name: 'CRM' })).toBeNull();
    expect(screen.getByRole('button', { name: /Select workspace|Primary/ })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Sign out' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Skip to main content' })).toBeTruthy();
    expect(screen.getByRole('navigation', { name: 'Primary navigation' })).toBeTruthy();
  });

  test('context control uses a modal workspace switch dialogue', async () => {
    mockApi();
    renderShell();
    const control = await screen.findByRole('button', { name: /Select workspace|Primary/ });
    fireEvent.click(control);
    expect(await screen.findByRole('dialog', { name: 'Change workspace' })).toBeTruthy();
    fireEvent.keyDown(document, { key: 'Escape' });
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  test('mobile navigation toggle exposes expanded state', async () => {
    mockApi();
    renderShell();
    const toggle = screen.getByRole('button', { name: 'Navigation' });
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(toggle);
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
  });
});
