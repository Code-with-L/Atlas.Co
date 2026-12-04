import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, test, vi } from 'vitest';
import { Button, DataTable, Dialog, Field, Notice, StatePanel } from './ui.js';

describe('shared D.3 controls', () => {
  test('buttons expose variants and disabled state', () => {
    render(
      <Button variant="primary" disabled>
        Continue
      </Button>,
    );
    const button = screen.getByRole('button', { name: 'Continue' });
    expect(button.className).toContain('button-primary');
    expect(button).toHaveProperty('disabled', true);
  });

  test('fields associate labels, help and errors', () => {
    render(
      <Field id="name" label="Name" help="Your name" error="Required">
        <input id="name" aria-describedby="name-help name-error" />
      </Field>,
    );
    expect(screen.getByLabelText('Name')).toBeTruthy();
    expect(screen.getByText('Your name')).toBeTruthy();
    expect(screen.getByText('Required')).toBeTruthy();
  });

  test('feedback exposes status and opaque references', () => {
    render(<Notice variant="error" message="Access denied." reference="decision:abc" />);
    expect(screen.getByRole('alert').textContent).toContain('Reference: decision:abc');
  });

  test('state panels cover loading, empty, error and denied states', () => {
    const kinds = ['loading', 'empty', 'error', 'denied'] as const;
    const { unmount } = render(<StatePanel kind="loading" title="Loading" message="Please wait" />);
    expect(screen.getByText('Loading')).toBeTruthy();
    unmount();
    for (const kind of kinds) {
      render(<StatePanel kind={kind} title={kind} message="Message" />);
      expect(screen.getByText(kind)).toBeTruthy();
      screen.getByText('Message');
      document.body.innerHTML = '';
    }
  });

  test('tables are semantic and captioned', () => {
    render(
      <DataTable
        caption="Members"
        columns={[
          { key: 'name', label: 'Name', render: (row: { name: string }) => row.name },
          { key: 'role', label: 'Role', render: (row: { role: string }) => row.role },
        ]}
        rows={[{ name: 'Owner', role: 'owner' }]}
      />,
    );
    expect(screen.getByRole('table', { name: 'Members' })).toBeTruthy();
    expect(screen.getByRole('columnheader', { name: 'Name' })).toBeTruthy();
    expect(screen.getByRole('cell', { name: 'owner' })).toBeTruthy();
  });

  test('dialogs are modal, focus an action and close on Escape', () => {
    const onClose = vi.fn();
    render(
      <Dialog open title="Change workspace" onClose={onClose}>
        <Button variant="primary" onClick={() => undefined}>
          Confirm
        </Button>
      </Dialog>,
    );
    const dialog = screen.getByRole('dialog', { name: 'Change workspace' });
    expect(dialog.getAttribute('aria-modal')).toBe('true');
    expect(document.activeElement?.textContent).toBe('Confirm');
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledOnce();
  });
});
