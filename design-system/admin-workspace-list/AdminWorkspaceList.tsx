/** Workspace list with empty state and create form; new workspaces appear and focus returns to the list. */
import { forwardRef, useEffect, useId, useRef, useState, type HTMLAttributes } from 'react';
import { translatorFor } from '../messages';

/** One workspace row. */
export interface AdminWorkspace {
  id: string;
  name: string;
  description: string | null;
}

export interface AdminWorkspaceListProps extends Omit<HTMLAttributes<HTMLElement>, 'title' | 'children'> {
  workspaces?: Array<AdminWorkspace> | null;
  title?: string | null;
  description?: string | null;
  initialName?: string | null;
  empty?: boolean;
  onCreate?: (name: string) => void;
}

const FOCUS =
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring ' +
  'focus-visible:ring-offset-[length:var(--focus-ring-offset)] focus-visible:ring-offset-surface-default';
const CONTROL =
  'block min-h-[var(--component-field-height)] w-full min-w-0 max-w-full rounded-md border-[length:var(--border-width-hairline)] ' +
  'border-border-control bg-surface-raised px-3 text-body text-text-body ' +
  'aria-[invalid=true]:border-error disabled:cursor-not-allowed disabled:opacity-[var(--opacity-disabled)] ' + FOCUS;
const SUBMIT =
  `inline-flex min-h-[var(--component-field-height)] min-w-[var(--component-field-height)] items-center justify-center rounded-md ` +
  `border-[length:var(--border-width-hairline)] border-transparent bg-surface-brand px-4 text-body font-medium text-text-on-brand ${FOCUS} ` +
  'disabled:cursor-not-allowed disabled:opacity-[var(--opacity-disabled)]';

export const AdminWorkspaceList = forwardRef<HTMLElement, AdminWorkspaceListProps>(function AdminWorkspaceList(
  { workspaces = null, title = null, description = null, initialName = null, empty = false, onCreate, className, ...rest },
  ref,
) {
  const t = translatorFor('admin-workspace-list');
  const baseId = useId().replace(/[^a-zA-Z0-9]/g, '');
  const titleId = `${baseId}-title`;
  const controlId = `${baseId}-name`;
  const errorId = `${baseId}-error`;
  const [items, setItems] = useState<Array<AdminWorkspace>>(() => workspaces ?? []);
  const [name, setName] = useState(initialName ?? '');
  const [error, setError] = useState<string | null>(null);
  const [focusList, setFocusList] = useState(false);
  const listRef = useRef<HTMLUListElement | null>(null);

  useEffect(() => {
    if (!focusList) return;
    setFocusList(false);
    listRef.current?.focus({ preventScroll: true });
  }, [focusList]);

  const create = () => {
    const trimmed = name.trim();
    if (!trimmed) {
      setError(t('requiredName'));
      return;
    }
    setError(null);
    const next: AdminWorkspace = { id: `ws-${items.length + 1}`, name: trimmed, description: null };
    setItems((current) => [...current, next]);
    setName('');
    setFocusList(true);
    onCreate?.(trimmed);
  };

  const isEmpty = empty === true || items.length === 0;

  return (
    <section
      {...rest}
      ref={ref}
      role="region"
      aria-labelledby={titleId}
      data-ui="admin-workspace-list"
      data-part="root"
      data-state={isEmpty ? 'empty' : undefined}
      className={[
        'flex w-full min-w-0 flex-col gap-[var(--space-3)] rounded-lg border-[length:var(--border-width-hairline)] border-border-card bg-surface-default p-[var(--space-4)] text-text-body',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <h2 data-part="title" id={titleId} className="m-0 break-words text-heading font-semibold">
        {title ?? t('title')}
      </h2>
      <p data-part="description" hidden={!description} className="m-0 break-words text-body text-text-muted">
        {description}
      </p>

      <div className="flex min-w-0 flex-wrap items-end gap-[var(--space-2)]">
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <label data-part="label" htmlFor={controlId} className="flex min-w-0 items-baseline gap-1 text-caption font-medium text-text-heading">
            <span className="min-w-0 break-words">{t('nameLabel')}</span>
          </label>
          <input
            id={controlId}
            data-part="control"
            type="text"
            value={name}
            aria-invalid={error ? 'true' : undefined}
            aria-describedby={error ? errorId : undefined}
            onChange={(event) => setName(event.target.value)}
            className={CONTROL}
          />
        </div>
        <button
          type="button"
          data-part="submit"
          onClick={create}
          className={SUBMIT}
        >
          <span className="whitespace-nowrap">{t('create')}</span>
        </button>
      </div>
      <p data-part="error" id={errorId} role={error ? 'alert' : undefined} hidden={!error} className="m-0 block w-full max-w-full break-words text-caption text-error">
        {error}
      </p>

      {isEmpty ? (
        <div data-part="empty" className="flex min-w-0 flex-col gap-1 rounded-md bg-surface-sunken p-[var(--space-4)]">
          <p className="m-0 break-words text-body font-medium">{t('emptyTitle')}</p>
          <p className="m-0 break-words text-body text-text-muted">{t('emptyDescription')}</p>
        </div>
      ) : null}

      <ul
        ref={listRef}
        data-part="list"
        tabIndex={-1}
        aria-label={t('listLabel')}
        className="m-0 flex min-w-0 list-none flex-col gap-[var(--space-2)] p-0 outline-none"
      >
        {items.map((workspace) => (
          <li
            key={workspace.id}
            data-part="item"
            className="flex min-w-0 flex-col gap-1 rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised p-[var(--space-3)]"
          >
            <span className="min-w-0 break-words text-body font-medium">{workspace.name}</span>
            {workspace.description ? (
              <span className="min-w-0 break-words text-caption text-text-muted">{workspace.description}</span>
            ) : null}
          </li>
        ))}
      </ul>
    </section>
  );
});
