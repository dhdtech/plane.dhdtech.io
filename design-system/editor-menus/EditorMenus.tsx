/**
 * EditorMenus: slash command, block context, selection bubble, floating formatting and AI
 * menu surfaces with filtering, keyboard selection, open/loading/error/empty states,
 * overlay positioning and focus return.
 */
import { forwardRef, useEffect, useMemo, useRef, useState, type HTMLAttributes, type KeyboardEvent } from 'react';
import type { SlashCommand } from '../editor-shell/model';
import { useTranslator } from '../messages';
import { FIELD, GHOST, PANEL, ROOT, TARGET } from '../editor-shell/styles';

export interface EditorMenusProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onSelect'> {
  kind?: 'slash' | 'block' | 'bubble' | 'floating' | 'ai';
  open?: boolean;
  loading?: boolean;
  error?: string | null;
  empty?: boolean;
  query?: string;
  commands?: Array<SlashCommand>;
  activeIndex?: number;
  placement?: 'below' | 'above';
  onCommand?: (command: string) => void;
  onOpenChange?: (open: boolean) => void;
  onQueryChange?: (query: string) => void;
  onRetry?: () => void;
  ariaLabel?: string;
  triggerLabel?: string;
  placeholder?: string;
}

export const EditorMenus = forwardRef<HTMLDivElement, EditorMenusProps>(function EditorMenus(
  {
    kind = 'slash',
    open = true,
    loading = false,
    error = null,
    empty = false,
    query,
    commands = [],
    activeIndex = 0,
    placement = 'below',
    onCommand,
    onOpenChange,
    onQueryChange,
    onRetry,
    ariaLabel,
    triggerLabel,
    placeholder,
    className,
    ...rest
  },
  ref,
) {
  const t = useTranslator('editor-menus');
  const [innerOpen, setInnerOpen] = useState(open);
  const [draft, setDraft] = useState(query ?? '');
  const [active, setActive] = useState(activeIndex);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => setInnerOpen(open), [open]);
  useEffect(() => {
    if (query !== undefined) setDraft(query);
  }, [query]);
  useEffect(() => setActive(activeIndex), [activeIndex]);
  useEffect(() => {
    if (innerOpen) panelRef.current?.focus();
  }, [innerOpen]);

  const filtered = useMemo(() => {
    const needle = draft.trim().toLowerCase();
    if (!needle) return commands;
    return commands.filter(
      (command) =>
        command.label.toLowerCase().includes(needle) ||
        command.description.toLowerCase().includes(needle) ||
        command.group.toLowerCase().includes(needle),
    );
  }, [commands, draft]);

  const grouped = useMemo(() => {
    const map = new Map<string, Array<SlashCommand>>();
    for (const command of filtered) {
      const bucket = map.get(command.group) ?? [];
      bucket.push(command);
      map.set(command.group, bucket);
    }
    return Array.from(map.entries());
  }, [filtered]);

  const isEmpty = empty || (!loading && !error && filtered.length === 0);
  const isOpen = innerOpen;
  const states = [
    isOpen ? 'open' : '',
    loading ? 'loading' : '',
    error ? 'error' : '',
    isEmpty ? 'empty' : '',
  ]
    .filter(Boolean)
    .join(' ');
  const label = ariaLabel ?? t('ariaLabel');

  const close = () => {
    setInnerOpen(false);
    onOpenChange?.(false);
    triggerRef.current?.focus();
  };

  const pick = (command: SlashCommand) => {
    onCommand?.(command.id);
  };

  const onPanelKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      close();
      return;
    }
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (filtered.length) setActive((index) => (index + 1) % filtered.length);
      return;
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault();
      if (filtered.length) setActive((index) => (index - 1 + filtered.length) % filtered.length);
      return;
    }
    if (event.key === 'Enter') {
      const command = filtered[active];
      if (command) {
        event.preventDefault();
        pick(command);
      }
      return;
    }
    if (event.key === 'Tab') {
      const panel = panelRef.current;
      if (!panel) return;
      const focusables = Array.from(panel.querySelectorAll<HTMLElement>('button:not([disabled]), input:not([disabled]), [tabindex="0"]'));
      if (!focusables.length) return;
      const first = focusables[0]!;
      const last = focusables[focusables.length - 1]!;
      if (event.shiftKey && (document.activeElement === first || document.activeElement === panel)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
  };

  return (
    <div
      {...rest}
      ref={ref}
      role="region"
      aria-label={label}
      data-ui="editor-menus"
      data-part="root"
      data-kind={kind}
      data-state={states || undefined}
      className={[ROOT, className].filter(Boolean).join(' ')}
    >
      <button
        ref={triggerRef}
        type="button"
        data-part="trigger"
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        aria-label={triggerLabel ?? t('trigger')}
        className={GHOST}
        onClick={() => {
          const next = !innerOpen;
          setInnerOpen(next);
          onOpenChange?.(next);
        }}
      >
        <span aria-hidden="true">{kind === 'ai' ? '✦' : kind === 'slash' ? '/' : '⋯'}</span>
        <span>{triggerLabel ?? t('trigger')}</span>
      </button>
      {isOpen ? (
        <div
          ref={panelRef}
          data-part="panel"
          role="dialog"
          aria-label={label}
          aria-modal="false"
          tabIndex={-1}
          onKeyDown={onPanelKeyDown}
          className={[
            PANEL,
            'absolute z-20 flex w-full min-w-0 max-w-full flex-col gap-2 p-2',
            placement === 'above' ? 'bottom-full mb-1' : 'top-full mt-1',
          ].join(' ')}
        >
          {kind === 'ai' ? (
            <div data-part="group-heading" className="text-[length:var(--font-size-xs)] font-semibold uppercase tracking-wide text-text-muted">
              {t('aiTitle')}
            </div>
          ) : null}
          <input
            data-part="field"
            type="search"
            value={draft}
            aria-label={t('filterLabel')}
            placeholder={placeholder ?? t('filterPlaceholder')}
            className={FIELD}
            onChange={(event) => {
              const next = event.target.value;
              setDraft(next);
              onQueryChange?.(next);
            }}
          />
          {loading ? (
            <div data-part="status" role="status" aria-live="polite" className="px-1 py-2 text-[length:var(--font-size-sm)] text-text-muted">
              {t('loading')}
            </div>
          ) : null}
          {error ? (
            <div data-part="error" role="alert" className="flex w-full min-w-0 items-center justify-between gap-2 px-1 py-2 text-[length:var(--font-size-sm)] text-error">
              <span className="min-w-0 flex-1">{typeof error === 'string' ? error : t('error')}</span>
              <button type="button" data-part="retry" className={GHOST} onClick={() => onRetry?.()}>
                {t('retry')}
              </button>
            </div>
          ) : null}
          {isEmpty ? (
            <div data-part="empty" role="status" className="px-1 py-2 text-[length:var(--font-size-sm)] text-text-muted">
              {t('empty')}
            </div>
          ) : null}
          <div data-part="list" role="listbox" aria-label={label} className="flex w-full min-w-0 flex-col gap-1">
            {grouped.map(([group, groupCommands]) => (
              <div key={group} data-part="group" role="group" aria-label={group} className="flex w-full min-w-0 flex-col gap-0.5">
                <div data-part="group-heading" className="px-1 text-[length:var(--font-size-xs)] font-semibold uppercase tracking-wide text-text-muted">
                  {group}
                </div>
                {groupCommands.map((command) => {
                  const index = filtered.indexOf(command);
                  const selected = index === active;
                  return (
                    <button
                      key={command.id}
                      type="button"
                      role="option"
                      aria-selected={selected}
                      data-part="item"
                      data-state={selected ? 'selected' : undefined}
                      className={[
                        'flex w-full min-w-0 items-center gap-2 rounded-[var(--radius-sm)] px-2 py-1 text-left cursor-pointer',
                        selected ? 'bg-surface-selected' : 'hover:bg-surface-hover',
                        TARGET,
                      ].join(' ')}
                      onMouseEnter={() => setActive(index)}
                      onClick={() => pick(command)}
                    >
                      <span aria-hidden="true" className="inline-flex size-[var(--icon-size-md)] shrink-0 items-center justify-center rounded-[var(--radius-sm)] bg-surface-sunken text-[length:var(--font-size-xs)]">
                        {command.icon ?? (command.id === 'duplicate' ? '⎘' : command.id === 'delete' ? '\u{1F5D1}' : command.id === 'options' ? '⋯' : command.id === 'generate' ? '✦' : '□')}
                      </span>
                      <span className="flex min-w-0 flex-1 flex-col">
                        <span className="truncate text-[length:var(--font-size-sm)] font-medium text-text-body">{command.label}</span>
                        <span className="truncate text-[length:var(--font-size-xs)] text-text-muted">{command.description}</span>
                      </span>
                      {command.shortcut ? (
                        <span data-part="shortcut" className="shrink-0 font-mono text-[length:var(--font-size-xs)] text-text-muted">
                          {command.shortcut}
                        </span>
                      ) : null}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
});
