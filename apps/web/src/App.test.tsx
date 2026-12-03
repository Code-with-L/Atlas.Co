import { render, screen } from '@testing-library/react';
import { describe, expect, test, vi } from 'vitest';
import { FoundationPage } from './App.js';

describe('ATLAS foundation entry', () => {
  test('renders the application foundation without business data', () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true }));
    render(<FoundationPage />);

    expect(screen.getByRole('heading', { name: 'Application foundation' })).toBeTruthy();
    expect(screen.getByText(/No organisation, tenant, CRM/)).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Skip to main content' })).toBeTruthy();
  });

  test('reports the versioned API status', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true }));
    render(<FoundationPage />);

    const status = screen.getByTestId('api-status');
    expect(await screen.findByText('Online')).toBe(status);
  });

  test('reports API unavailability without fabricating a retry', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')));
    render(<FoundationPage />);

    expect(await screen.findByText('Unavailable')).toBeTruthy();
  });
});
