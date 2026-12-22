/**
 * MentionPicker: editor-wide mention autocomplete with delayed async search, grouped
 * sections, loading/no-results states and avatar/icon rows.
 */
import { forwardRef, useEffect, useMemo, useRef, useState, type HTMLAttributes, type KeyboardEvent } from 'react';
import type { MentionOption } from '../editor-shell/model';
import { useMentionSearch } from '../editor-shell/useMentionSearch';
import { useTranslator } from '../messages';
import { FIELD, PANEL, ROOT, TARGET } from '../editor-shell/styles';

export interface MentionPickerProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange'> {
  query?: string;
  items?: Array<MentionOption>;
  adapter?: (query: string) => Promise<Array<MentionOption>>;
  delay?: number;
  loading?: boolean;
  error?: string | null;
  empty?: boolean;
  open?: boolean;
  lockScroll?: boolean;
  activeIndex?: number;
  kind?: 'user' | 'entity' | 'work-item';
  onPick?: (option: MentionOption) => void;
  onQueryChange?: (query: string) => void;
  ariaLabel?: string;
  placeholder?: string;
}

const SECTIONS: Array<{ kind: MentionOption['kind']; labelKey: string }> = [
  { kind: 'user', labelKey: 'sectionUsers' },
  { kind: 'entity', labelKey: 'sectionEntities' },
  { kind: 'work-item', labelKey: 'sectionWorkItems' },
];

export const MentionPicker = forwardRef<HTMLDivElement, MentionPickerProps>(function MentionPicker(
  {
    query,
    items,
    adapter,
    delay = 180,
    loading = false,
    error = null,
    empty = false,
    open = true,
    lockScroll = false,
    activeIndex = 0,
    kind,
    onPick,
    onQueryChange,
    ariaLabel,
    placeholder,
    className,
    ...rest
  },
  ref,
) {
  const t = useTranslator('mention-picker');
  const [draft, setDraft] = useState(query ?? '');
  const [active, setActive] = useState(activeIndex);
  const rootRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    if (query !== undefined) setDraft(query);
  }, [query]);
  useEffect(() => {
    setActive(activeIndex);
  }, [activeIndex]);
  useEffect(() => {
    if (typeof document === 'undefined') return undefined;
    if (!lockScroll || !open) return undefined;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, [lockScroll, open]);

  const search = useMentionSearch({ adapter, query: draft, delay, enabled: open && Boolean(adapter) });
  const source = adapter ? search.items : items ?? [];
  const filtered = useMemo(() => {
    const byKind = kind ? source.filter((item) => item.kind === kind) : source;
    if (adapter) return byKind;
    const needle = draft.trim().toLowerCase();
    if (!needle) return byKind;
    return byKind.filter((item) => item.title.toLowerCase().includes(needle) || item.subtitle.toLowerCase().includes(needle));
  }, [adapter, draft, kind, source]);
  const isBusy = loading || search.loading;
  const hasError = Boolean(error ?? search.error);
  const isEmpty = empty || (!isBusy && !hasError && filtered.length === 0);
  const states = [
    open ? 'open' : '',
    isBusy ? 'loading' : '',
    hasError ? 'error' : '',
    isEmpty ? 'empty' : '',
  ]
    .filter(Boolean)
    .join(' ');

  useEffect(() => {
    if (active >= filtered.length) setActive(filtered.length > 0 ? 0 : 0);
  }, [active, filtered.length]);

  const pick = (option: MentionOption) => {
    onPick?.(option);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!open) return;
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (filtered.length) setActive((index) => (index + 1) % filtered.length);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      if (filtered.length) setActive((index) => (index - 1 + filtered.length) % filtered.length);
    } else if (event.key === 'Enter') {
      const option = filtered[active];
      if (option) {
        event.preventDefault();
        pick(option);
      }
    }
  };

  return (
    <div
      {...rest}
      ref={(node) => {
        rootRef.current = node;
        if (typeof ref === 'function') ref(node);
        else if (ref) (ref as { current: HTMLDivElement | null }).current = node;
      }}
      role="region"
      aria-label={ariaLabel ?? t('ariaLabel')}
      data-ui="mention-picker"
      data-part="root"
      data-state={states || undefined}
      hidden={!open}
      className={[ROOT, PANEL, 'p-2', className].filter(Boolean).join(' ')}
    >
      <input
        data-part="field"
        type="search"
        value={draft}
        aria-label={t('searchLabel')}
        placeholder={placeholder ?? t('placeholder')}
        className={FIELD}
        onChange={(event) => {
          const next = event.target.value;
          setDraft(next);
          onQueryChange?.(next);
        }}
        onKeyDown={onKeyDown}
      />
      {isBusy ? (
        <div data-part="status" role="status" aria-live="polite" className="px-1 py-2 text-[length:var(--font-size-sm)] text-text-muted">
          {t('loading')}
        </div>
      ) : null}
      {hasError ? (
        <div data-part="error" role="alert" className="px-1 py-2 text-[length:var(--font-size-sm)] text-error">
          {typeof error === 'string' ? error : t('searchError')}
        </div>
      ) : null}
      {isEmpty ? (
        <div data-part="empty" role="status" className="px-1 py-2 text-[length:var(--font-size-sm)] text-text-muted">
          {t('empty')}
        </div>
      ) : null}
      <div data-part="list" role="listbox" aria-label={ariaLabel ?? t('ariaLabel')} className="flex w-full min-w-0 flex-col gap-1">
        {!isBusy && !hasError
          ? SECTIONS.map((section) => {
              const rows = filtered.filter((item) => item.kind === section.kind);
              if (!rows.length) return null;
              return (
                <div key={section.kind} data-part="group" role="group" aria-label={t(section.labelKey)} className="flex w-full min-w-0 flex-col gap-0.5">
                  <div data-part="group-heading" className="px-1 text-[length:var(--font-size-xs)] font-semibold uppercase tracking-wide text-text-muted">
                    {t(section.labelKey)}
                  </div>
                  {rows.map((option) => {
                    const index = filtered.indexOf(option);
                    const selected = index === active;
                    return (
                      <button
                        key={option.id}
                        type="button"
                        role="option"
                        aria-selected={selected}
                        data-part="item"
                        data-kind={option.kind}
                        data-state={selected ? 'selected' : undefined}
                        className={[
                          'flex w-full min-w-0 items-center gap-2 rounded-[var(--radius-sm)] px-2 py-1 text-left cursor-pointer',
                          selected ? 'bg-surface-selected' : 'hover:bg-surface-hover',
                          TARGET,
                        ].join(' ')}
                        onMouseEnter={() => setActive(index)}
                        onClick={() => pick(option)}
                      >
                        {option.avatar ? (
                          <span data-part="avatar" className="inline-flex size-[var(--icon-size-lg)] shrink-0 items-center justify-center overflow-hidden rounded-full bg-surface-sunken text-[length:var(--font-size-xs)] text-text-body">
                            <img src={option.avatar} alt="" className="size-full object-cover" />
                          </span>
                        ) : (
                          <span data-part="icon" aria-hidden="true" className="inline-flex size-[var(--icon-size-lg)] shrink-0 items-center justify-center rounded-full bg-surface-sunken text-text-body">
                            {option.kind === 'work-item' ? '▦' : option.kind === 'entity' ? '◈' : option.title.slice(0, 1)}
                          </span>
                        )}
                        <span className="flex min-w-0 flex-1 flex-col">
                          <span data-part="title" className="truncate text-[length:var(--font-size-sm)] font-medium text-text-body">
                            {option.title}
                          </span>
                          <span data-part="description" className="truncate text-[length:var(--font-size-xs)] text-text-muted">
                            {option.subtitle}
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              );
            })
          : null}
      </div>
    </div>
  );
});
