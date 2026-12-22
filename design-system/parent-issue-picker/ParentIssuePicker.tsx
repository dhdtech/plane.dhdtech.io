/** Parent issue search and picker modal with 500ms debounce, hierarchy filtering and safe links. */
import { forwardRef, useEffect, useId, useRef, useState, type HTMLAttributes } from 'react';
import { Icon } from '../icon/Icon';
import { useTranslator } from '../messages';

export interface ParentIssue {
  id: string;
  identifier: string;
  title: string;
  state: string;
  stateColor?: string | null;
  url?: string | null;
  parentId?: string | null;
}

export interface ParentIssuePickerProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onSelect' | 'results' | 'search' | 'value' | 'open' | 'label' | 'mode' | 'onClose' | 'disabled' | 'loading' | 'error' | 'context' | 'empty'> {
  open?: boolean;
  mode?: 'select' | 'add-existing';
  context?: 'project' | 'workspace';
  label?: string | null;
  results?: Array<ParentIssue> | null;
  search?: ((query: string) => Promise<Array<ParentIssue>>) | null;
  debounceMs?: number;
  currentIssueId?: string | null;
  excludedIds?: Array<string> | null;
  value?: string | null;
  disabled?: boolean;
  loading?: boolean;
  empty?: boolean;
  error?: string | null;
  onSelect?: (issue: ParentIssue) => void;
  onClose?: () => void;
}

const ROOT = 'flex w-full min-w-0 max-w-full flex-col gap-2 rounded-md border-[length:var(--border-width-hairline)] border-border-card bg-surface-raised p-4 text-text-body';
const HEADER = 'flex w-full min-w-0 items-center justify-between gap-2';
const TITLE = 'm-0 text-caption font-medium text-text-heading';
const CLOSE =
  'inline-flex min-h-[var(--component-field-height)] min-w-[var(--component-field-height)] cursor-pointer items-center justify-center rounded-md border-0 bg-transparent text-text-body ' +
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring disabled:cursor-not-allowed disabled:opacity-[var(--opacity-disabled)]';
const SEARCH =
  'block w-full min-w-0 rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-sunken px-3 py-2 min-h-[var(--component-field-height)] text-body text-text-body outline-none';
const RESULTS = 'flex max-h-[var(--component-field-list-max-height)] w-full min-w-0 flex-col gap-1 overflow-y-auto overscroll-contain';
const RESULT =
  'flex min-h-[var(--component-field-height)] w-full cursor-pointer items-center gap-2 rounded-sm px-2 text-start text-body text-text-body hover:bg-surface-hover disabled:cursor-not-allowed disabled:opacity-[var(--opacity-disabled)] ' +
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring';
const DOT = 'inline-block size-[var(--size-4)] shrink-0 rounded-full';
const IDENTIFIER = 'shrink-0 whitespace-nowrap font-mono text-caption text-text-muted';
const RESULT_TITLE = 'min-w-0 flex-1 truncate';
const LINK = 'shrink-0 text-caption text-text-link';
const MESSAGE = 'm-0 text-caption text-text-muted';
const ERROR = 'm-0 text-caption text-error';

function isSafeHref(href: string | null | undefined): boolean {
  if (!href) return false;
  if (href.startsWith('//')) return false;
  return /^(https?:|mailto:|tel:)/i.test(href);
}

export const ParentIssuePicker = forwardRef<HTMLDivElement, ParentIssuePickerProps>(function ParentIssuePicker(
  {
    open = false,
    mode = 'select',
    context = 'project',
    label = null,
    results = null,
    search = null,
    debounceMs = 500,
    currentIssueId = null,
    excludedIds = null,
    value = null,
    disabled = false,
    loading = false,
    empty = false,
    error = null,
    onSelect,
    onClose,
    className,
    ...rest
  },
  ref,
) {
  const t = useTranslator('parent-issue-picker');
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const searchRef = useRef<HTMLInputElement | null>(null);
  const [source, setSource] = useState<Array<ParentIssue>>(results ?? []);
  const [query, setQuery] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => { if (results !== null) setSource(results); }, [results]);

  // 500ms debounce: no results appear before the timer elapses; a newer query cancels the previous call.
  useEffect(() => {
    if (!search) return undefined;
    if (query.trim() === '') { setSource([]); setBusy(false); return undefined; }
    setSource([]);
    setBusy(true);
    let cancelled = false;
    const timer = window.setTimeout(() => {
      search(query)
        .then((rows) => { if (!cancelled) setSource(rows); })
        .catch(() => { if (!cancelled) setNotice(t('searchFailed')); })
        .finally(() => { if (!cancelled) setBusy(false); });
    }, debounceMs);
    return () => { cancelled = true; window.clearTimeout(timer); };
  }, [query, search, debounceMs, t]);

  const isCyclic = (issue: ParentIssue, all: Array<ParentIssue>): boolean => {
    if (currentIssueId === null) return false;
    let cursor: string | null | undefined = issue.parentId ?? null;
    const seen = new Set<string>();
    while (cursor) {
      if (cursor === currentIssueId) return true;
      if (seen.has(cursor)) return false;
      seen.add(cursor);
      cursor = all.find((row) => row.id === cursor)?.parentId ?? null;
    }
    return false;
  };

  const valid = source.filter((issue) => {
    if (currentIssueId !== null && issue.id === currentIssueId) return false;
    if (excludedIds?.includes(issue.id)) return false;
    if (isCyclic(issue, source)) return false;
    return true;
  });
  const isBusy = busy || loading;
  const sealed = disabled || isBusy;
  const isEmpty = empty || (!isBusy && valid.length === 0);
  const bad = Boolean(error || notice);
  const states = [open ? 'open' : '', sealed ? 'disabled' : '', isBusy ? 'loading' : '', bad ? 'error' : '', isEmpty ? 'empty' : ''].filter(Boolean).join(' ');
  const titleId = `${uid}-title`;
  const listId = `${uid}-list`;

  useEffect(() => {
    if (open && !sealed) searchRef.current?.focus();
  }, [open, sealed]);

  const close = () => { onClose?.(); searchRef.current?.focus(); };

  return (
    <div
      {...rest}
      ref={ref}
      data-ui="parent-issue-picker"
      data-part="root"
      data-state={states || undefined}
      data-mode={mode}
      data-context={context}
      role="dialog"
      aria-modal="false"
      aria-labelledby={titleId}
      aria-busy={isBusy ? 'true' : undefined}
      className={[ROOT, className].filter(Boolean).join(' ')}
    >
      <div className={HEADER}>
        <h2 id={titleId} data-part="label" className={TITLE}>{label ?? t(mode === 'add-existing' ? 'addTitle' : 'title')}</h2>
        <button type="button" data-part="close" className={CLOSE} aria-label={t('close')} onClick={close}>
          <Icon name="x" size="md" aria-hidden="true" />
        </button>
      </div>
      <input
        ref={searchRef}
        data-part="search"
        type="search"
        inputMode="search"
        aria-label={t('searchLabel')}
        aria-controls={listId}
        placeholder={t('searchPlaceholder')}
        className={SEARCH}
        value={query}
        disabled={sealed}
        onChange={(event) => { setQuery(event.target.value); setNotice(null); }}
        onKeyDown={(event) => { if (event.key === 'Escape') { event.preventDefault(); close(); } }}
      />
      <div id={listId} data-part="results" role="listbox" aria-label={t('resultsLabel')} className={RESULTS} hidden={!open}>
        {valid.map((issue) => {
          const safe = isSafeHref(issue.url);
          return (
            <div key={issue.id} role="presentation" className="flex w-full min-w-0 items-center gap-2">
              <button
                type="button"
                role="option"
                aria-selected={issue.id === value}
                data-part="result"
                data-value={issue.id}
                className={RESULT}
                disabled={sealed}
                onClick={() => onSelect?.(issue)}
              >
                <span data-part="state-dot" className={DOT} style={{ backgroundColor: issue.stateColor ?? 'var(--color-state-neutral)' }} aria-hidden="true" />
                <span data-part="identifier" className={IDENTIFIER}>{issue.identifier}</span>
                <span data-part="title" className={RESULT_TITLE} title={issue.title}>{issue.title}</span>
                <span className="shrink-0 text-caption text-text-muted">{issue.state}</span>
              </button>
              {issue.url ? (
                <a
                  data-part="link"
                  className={LINK}
                  href={safe ? issue.url : undefined}
                  target={safe ? '_blank' : undefined}
                  rel={safe ? 'noopener noreferrer' : undefined}
                  aria-disabled={safe ? undefined : 'true'}
                  aria-label={t('externalLink', { identifier: issue.identifier })}
                  onClick={(event) => { if (!safe) event.preventDefault(); }}
                >
                  <Icon name="external-link" size="sm" aria-hidden="true" />
                </a>
              ) : null}
            </div>
          );
        })}
      </div>
      <p data-part="empty" role="status" hidden={!isEmpty} className={MESSAGE}>
        {isBusy ? t('loading') : query.trim() === '' ? t('firstUseEmpty') : t('noResults')}
      </p>
      <p data-part="error" role={bad ? 'alert' : undefined} hidden={!bad} className={ERROR}>{notice ?? error ?? ''}</p>
    </div>
  );
});
