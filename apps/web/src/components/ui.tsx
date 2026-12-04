import { useEffect, useRef, type JSX, type ReactNode } from 'react';

export type ButtonVariant = 'primary' | 'secondary' | 'text' | 'destructive';

export function Button({
  children,
  variant = 'secondary',
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant }): JSX.Element {
  return (
    <button className={`button button-${variant}`} type="button" {...props}>
      {children}
    </button>
  );
}

export function Card({
  title,
  children,
  labelledBy,
}: {
  title?: string;
  children: ReactNode;
  labelledBy?: string;
}): JSX.Element {
  return (
    <section className="card" aria-labelledby={labelledBy}>
      {title ? <h2 className="card-title">{title}</h2> : null}
      {children}
    </section>
  );
}

export function Field({
  id,
  label,
  help,
  error,
  children,
}: {
  id: string;
  label: string;
  help?: string;
  error?: string | null;
  children: ReactNode;
}): JSX.Element {
  return (
    <div className={`field${error ? ' field-invalid' : ''}`}>
      <label htmlFor={id}>{label}</label>
      {children}
      {help ? (
        <p className="field-help" id={`${id}-help`}>
          {help}
        </p>
      ) : null}
      {error ? (
        <p className="field-error" id={`${id}-error`}>
          {error}
        </p>
      ) : null}
    </div>
  );
}

export function Notice({
  variant = 'neutral',
  message,
  reference,
}: {
  variant?: 'neutral' | 'success' | 'error';
  message: string;
  reference?: string | null;
}): JSX.Element {
  return (
    <div className={`notice notice-${variant}`} role={variant === 'error' ? 'alert' : 'status'}>
      <p>{message}</p>
      {reference ? <p className="notice-reference">Reference: {reference}</p> : null}
    </div>
  );
}

export type StateKind = 'loading' | 'empty' | 'error' | 'denied';

export function StatePanel({
  kind,
  title,
  message,
  reference,
  action,
}: {
  kind: StateKind;
  title: string;
  message: string;
  reference?: string | null;
  action?: ReactNode;
}): JSX.Element {
  return (
    <div className={`state-panel state-${kind}`} data-state={kind} aria-live="polite">
      <h3 className="state-title">{title}</h3>
      <p className="state-message">{message}</p>
      {reference ? <p className="notice-reference">Reference: {reference}</p> : null}
      {action ? <div className="button-row">{action}</div> : null}
    </div>
  );
}

export interface Column<T> {
  key: string;
  label: string;
  render: (row: T) => ReactNode;
}

export function DataTable<T>({
  caption,
  columns,
  rows,
}: {
  caption: string;
  columns: Array<Column<T>>;
  rows: T[];
}): JSX.Element {
  return (
    <div className="table-scroll">
      <table className="data-table">
        <caption>{caption}</caption>
        <thead>
          <tr>
            {columns.map((column) => (
              <th key={column.key} scope="col">
                {column.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={index}>
              {columns.map((column) => (
                <td key={column.key}>{column.render(row)}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Dialog({
  open,
  title,
  onClose,
  children,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
}): JSX.Element | null {
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    panelRef.current?.querySelector<HTMLElement>('button, a, input')?.focus();
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      previouslyFocused?.focus();
    };
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="dialog-backdrop" onMouseDown={onClose}>
      <div
        className="dialog"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        ref={panelRef}
        onMouseDown={(event) => event.stopPropagation()}
      >
        <h2 className="dialog-title">{title}</h2>
        {children}
      </div>
    </div>
  );
}
