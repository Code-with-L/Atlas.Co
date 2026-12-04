import { afterEach, describe, expect, test, vi } from 'vitest';
import { ApiError, api } from './api.js';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('D.3 versioned API client', () => {
  test('sends tenant context headers and credentials', async () => {
    const fetchMock = vi.fn(async (input: string | URL | Request, init?: RequestInit) => {
      void input;
      void init;
      return {
        ok: true,
        text: async () => '{"areas":[],"scope":{"organizationId":null,"workspaceId":null}}',
      };
    });
    vi.stubGlobal('fetch', fetchMock);
    await api.access({ organizationId: 'org-1', workspaceId: 'ws-1' });
    const [url, init] = fetchMock.mock.calls[0] ?? [];
    expect(url).toBe('/v1/me/access');
    const headers = init?.headers as Headers;
    expect(headers.get('x-atlas-organization')).toBe('org-1');
    expect(headers.get('x-atlas-workspace')).toBe('ws-1');
    expect(init?.credentials).toBe('include');
  });

  test('preserves opaque references on API errors', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({
        ok: false,
        status: 403,
        text: async () =>
          '{"error":"forbidden","message":"Access denied.","reference":"decision:xyz"}',
      })),
    );
    try {
      await api.organizations();
      throw new Error('Expected ApiError');
    } catch (caught) {
      expect(caught).toBeInstanceOf(ApiError);
      expect((caught as ApiError).status).toBe(403);
      expect((caught as ApiError).reference).toBe('decision:xyz');
    }
  });
});
