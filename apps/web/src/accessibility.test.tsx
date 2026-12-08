import { fireEvent, render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { Button, DataTable, Dialog, Field, StatePanel } from './components/ui.js';

test('data tables expose a caption and scoped column headers', () => {
  render(
    <DataTable
      caption="Workflows"
      columns={[{ key: 'name', label: 'Name', render: (row: { name: string }) => row.name }]}
      rows={[{ name: 'Lead follow-up' }]}
    />,
  );
  expect(screen.getByRole('table', { name: 'Workflows' })).toBeDefined();
  expect(screen.getByRole('columnheader', { name: 'Name' }).getAttribute('scope')).toBe('col');
});

test('form fields associate their label with the control', () => {
  render(
    <Field id="agent-name" label="Agent name">
      <input id="agent-name" />
    </Field>,
  );
  expect(screen.getByLabelText('Agent name')).toBeDefined();
});

test('state panels announce status and show an opaque reference', () => {
  render(
    <StatePanel
      kind="denied"
      title="Access denied"
      message="No details are shown."
      reference="ref-1"
    />,
  );
  const panel = screen.getByText('Access denied').closest('[aria-live]');
  expect(panel?.getAttribute('aria-live')).toBe('polite');
  expect(screen.getByText('Reference: ref-1')).toBeDefined();
});

test('dialogs are modal, labelled and close on Escape', () => {
  let closed = false;
  render(
    <Dialog open title="Switch workspace" onClose={() => (closed = true)}>
      <Button>Primary workspace</Button>
    </Dialog>,
  );
  const dialog = screen.getByRole('dialog', { name: 'Switch workspace' });
  expect(dialog.getAttribute('aria-modal')).toBe('true');
  fireEvent.keyDown(document, { key: 'Escape' });
  expect(closed).toBe(true);
});

test('buttons keep their accessible name and honour disabled state', () => {
  render(<Button variant="primary">Publish workflow</Button>);
  expect(screen.getByRole('button', { name: 'Publish workflow' })).toBeDefined();
  render(<Button disabled>Disabled action</Button>);
  expect(
    (screen.getByRole('button', { name: 'Disabled action' }) as HTMLButtonElement).disabled,
  ).toBe(true);
});
