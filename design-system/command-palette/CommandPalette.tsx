/**
 * CommandPalette: grouped commands and results, active selection, filter control, shortcut badges
 * and sequences, context header, selection page stack with back, workspace scope toggle, loading,
 * first-use empty and no-results states, and combobox/listbox keyboard navigation.
 */
import {
  forwardRef,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ComponentPropsWithRef,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
} from 'react';
import { LoaderCircle } from 'lucide-react';
import { Icon } from '../icon/Icon';
import { translatorFor } from '../messages';

export type CommandPaletteScope = 'all' | 'workspace';

export interface CommandPaletteCommand {
  id: string;
  label: string;
  group?: string;
  icon?: string | null;
  shortcut?: string | null;
  shortcutSequence?: Array<string> | null;
  keywords?: Array<string>;
  workspace?: boolean;
  disabled?: boolean;
  children?: Array<CommandPaletteCommand>;
}

export interface CommandPaletteProps extends Omit<ComponentPropsWithRef<'div'>, 'onSelect'> {
  /** Controlled open state. */
  open?: boolean;
  /** The command tree; grouped by each command's group, and nested through children. */
  commands?: Array<CommandPaletteCommand>;
  /** The palette's accessible name. */
  label?: string;
  /** The context header naming the current page or record. */
  context?: string;
  /** Search input placeholder. */
  placeholder?: string;
  /** Loading state: shows the busy indication and retains the search input. */
  loading?: boolean;
  /** Error message; shows the failure with a retry control when onRetry is supplied. */
  error?: string | null;
  /** Forces the no-results state. */
  empty?: boolean;
  /** Workspace scope toggle value; `workspace` narrows results to workspace commands. */
  scope?: CommandPaletteScope;
  /** Fires when the palette opens or closes. */
  onOpenChange?: (open: boolean) => void;
  /** Fires as the filter query changes. */
  onQueryChange?: (query: string) => void;
  /** Fires when the workspace scope toggle changes. */
  onScopeChange?: (scope: CommandPaletteScope) => void;
  /** Fires when a leaf command executes. */
  onSelect?: (command: CommandPaletteCommand) => void;
  /** Fires when a page pops back to the previous page. */
  onBack?: () => void;
  /** Fires when the error retry control activates. */
  onRetry?: () => void;
}

interface PageFrame {
  id: string;
  label: string;
  commands: Array<CommandPaletteCommand>;
  selection: number;
  query: string;
}

const ROOT =
  'relative z-[var(--layer-dialog)] flex w-[min(var(--component-popover-width-max),calc(100vw-var(--space-4)))] min-w-[min(100%,20rem)] ' +
  'flex-col overflow-hidden rounded-[var(--component-panel-radius)] border-[length:var(--border-width-hairline)] border-border-default ' +
  'bg-[var(--color-surface-overlay)] text-text-body shadow-lg focus-visible:outline-none';
const HEADER = 'flex items-center gap-2 border-b-[length:var(--border-width-hairline)] border-border-default px-3 py-2';
const ROW =
  'flex min-h-[var(--component-field-height)] w-full cursor-pointer items-center gap-3 whitespace-nowrap rounded-md px-3 text-body text-text-body ' +
  'data-[active]:bg-surface-hover data-[state~=disabled]:cursor-not-allowed data-[state~=disabled]:text-text-muted';
const RING =
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring ' +
  'focus-visible:ring-offset-[length:var(--focus-ring-offset)] focus-visible:ring-offset-surface-default';
const FOCUSABLE = 'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])';

/**
 * Whether a command matches the query on label, id or keywords.
 *
 * @param command - Command to test.
 * @param query - Lowercased trimmed query.
 * @returns True when it matches.
 */
function matches(command: CommandPaletteCommand, query: string): boolean {
  if (!query) return true;
  const haystack = [command.label, command.id, ...(command.keywords ?? [])].join(' ').toLowerCase();
  return haystack.includes(query);
}

export const CommandPalette = forwardRef<HTMLDivElement, CommandPaletteProps>(function CommandPalette(
  {
    open,
    commands = [],
    label,
    context,
    placeholder,
    loading = false,
    error,
    empty = false,
    scope: scopeProp = 'all',
    onOpenChange,
    onQueryChange,
    onScopeChange,
    onSelect,
    onBack,
    onRetry,
    className,
    ...rest
  },
  ref,
) {
  const [uncontrolled, setUncontrolled] = useState(open === true);
  const isOpen = uncontrolled;
  const [query, setQuery] = useState('');
  const [scope, setScope] = useState<CommandPaletteScope>(scopeProp);
  const [pages, setPages] = useState<Array<PageFrame>>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const baseId = useId();
  const listId = `${baseId}-list`;
  const rootRef = useRef<HTMLDivElement | null>(null);
  const searchRef = useRef<HTMLInputElement | null>(null);
  const openerRef = useRef<HTMLElement | null>(null);
  const wasOpenRef = useRef(false);
  const onOpenChangeRef = useRef(onOpenChange);
  onOpenChangeRef.current = onOpenChange;
  const t = useMemo(() => translatorFor('command-palette'), []);

  useEffect(() => {
    if (open !== undefined) setUncontrolled(open);
  }, [open]);

  useEffect(() => {
    setScope(scopeProp);
  }, [scopeProp]);

  const change = useCallback((next: boolean) => {
    setUncontrolled(next);
    onOpenChangeRef.current?.(next);
  }, []);

  const currentPage = pages.length > 0 ? pages[pages.length - 1]! : null;
  const source = currentPage ? currentPage.commands : commands;
  const lowered = query.trim().toLowerCase();

  // Group filtered commands, preserving declaration order; workspace scope narrows to workspace commands.
  const { groups, flat, navItems } = useMemo(() => {
    const scoped = source.filter((cmd) => (scope === 'workspace' ? cmd.workspace === true : true));
    const filtered = scoped.filter((cmd) => matches(cmd, lowered));
    const map = new Map<string, Array<CommandPaletteCommand>>();
    for (const cmd of filtered) {
      const group = cmd.group ?? (currentPage ? currentPage.label : t('groupsDefault'));
      const list = map.get(group) ?? [];
      list.push(cmd);
      map.set(group, list);
    }
    const grouped = [...map.entries()].map(([group, items]) => ({ group, items }));
    const all = filtered;
    const navigable = filtered.filter((cmd) => !cmd.disabled);
    return { groups: grouped, flat: all, navItems: navigable };
  }, [source, scope, lowered, currentPage, t]);

  const active = navItems[Math.min(activeIndex, Math.max(0, navItems.length - 1))] ?? null;
  const showError = Boolean(error) && !loading;
  const showEmpty = !loading && !showError && (empty || flat.length === 0);
  const emptyText = query.trim().length > 0 || empty ? t('noResults') : t('firstUse');
  const states = [
    isOpen ? 'open' : 'closed',
    isOpen && loading ? 'loading' : null,
    isOpen && showEmpty ? 'empty' : null,
    isOpen && showError ? 'error' : null,
  ].filter(Boolean) as string[];

  // Clamp the active selection whenever the filtered list changes.
  useEffect(() => {
    setActiveIndex((index) => Math.min(index, Math.max(0, navItems.length - 1)));
  }, [navItems.length]);

  // Focus the search input on open; closing returns focus to the opener.
  useEffect(() => {
    if (isOpen) {
      openerRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      searchRef.current?.focus({ preventScroll: true });
    }
    if (wasOpenRef.current && !isOpen) {
      const activeEl = document.activeElement;
      const lost = !activeEl || activeEl === document.body || !activeEl.isConnected;
      if (lost) openerRef.current?.focus({ preventScroll: true });
    }
    wasOpenRef.current = isOpen;
  }, [isOpen]);

  const updateQuery = (next: string) => {
    setQuery(next);
    onQueryChange?.(next);
    setActiveIndex(0);
  };

  const toggleScope = () => {
    const next: CommandPaletteScope = scope === 'workspace' ? 'all' : 'workspace';
    setScope(next);
    onScopeChange?.(next);
    setActiveIndex(0);
  };

  const pushPage = (command: CommandPaletteCommand) => {
    setPages((prev) => [
      ...prev,
      {
        id: command.id,
        label: command.label,
        commands: command.children ?? [],
        selection: activeIndex,
        query,
      },
    ]);
    setQuery('');
    onQueryChange?.('');
    setActiveIndex(0);
  };

  const popPage = (): boolean => {
    if (pages.length === 0) return false;
    const last = pages[pages.length - 1]!;
    setPages((prev) => prev.slice(0, -1));
    setQuery(last.query);
    setActiveIndex(last.selection);
    onBack?.();
    return true;
  };

  const execute = (command: CommandPaletteCommand | null) => {
    if (!command || command.disabled) return;
    if (command.children && command.children.length > 0) {
      pushPage(command);
      return;
    }
    onSelect?.(command);
    change(false);
  };

  const move = (delta: number) => {
    if (navItems.length === 0) return;
    const current = Math.min(activeIndex, navItems.length - 1);
    const next = (current + delta + navItems.length) % navItems.length;
    setActiveIndex(next);
  };

  const onKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (!isOpen) return;
    const target = event.target as HTMLElement;
    const onButton = target.tagName === 'BUTTON';
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      move(1);
      return;
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault();
      move(-1);
      return;
    }
    if (event.key === 'Enter' && !onButton) {
      event.preventDefault();
      execute(active);
      return;
    }
    if (event.key === 'Escape') {
      event.preventDefault();
      change(false);
      return;
    }
    if (event.key === 'Backspace' && target === searchRef.current && query.length === 0) {
      if (popPage()) event.preventDefault();
      return;
    }
    if (event.key === 'Tab') {
      const root = rootRef.current;
      if (!root) return;
      const controls = [...root.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((el) => !el.hasAttribute('disabled'));
      if (controls.length === 0) return;
      const first = controls[0]!;
      const last = controls[controls.length - 1]!;
      if (event.shiftKey && (document.activeElement === first || !root.contains(document.activeElement))) {
        event.preventDefault();
        last.focus({ preventScroll: true });
      } else if (!event.shiftKey && (document.activeElement === last || !root.contains(document.activeElement))) {
        event.preventDefault();
        first.focus({ preventScroll: true });
      }
    }
  };

  const activeId = active ? `${baseId}-opt-${active.id}` : undefined;
  const statusText = loading
    ? t('loading')
    : active
      ? t('activeAnnouncement', {
          label: active.label,
          position: navItems.indexOf(active) + 1,
          total: navItems.length,
        })
      : '';

  const groupsNode: ReactNode =
    showError || showEmpty || loading ? null : (
      <div
        id={listId}
        data-ui="command-palette"
        data-part="list"
        data-state={states.join(' ')}
        role="listbox"
        aria-label={label ?? context ?? t('defaultContext')}
        className="max-h-[var(--component-sheet-height-max)] overflow-y-auto p-1"
      >
        {groups.map(({ group, items }) => {
          const headingId = `${baseId}-group-${group.replace(/[^a-zA-Z0-9_-]/g, '-')}`;
          return (
            <div key={group} role="group" data-ui="command-palette" data-part="group" aria-labelledby={headingId}>
              <div
                id={headingId}
                data-ui="command-palette"
                data-part="group-heading"
                className="px-3 py-1 text-caption font-semibold text-text-muted"
              >
                {group}
              </div>
              {items.map((cmd) => {
                const id = `${baseId}-opt-${cmd.id}`;
                const isActive = active?.id === cmd.id;
                return (
                  <div
                    key={cmd.id}
                    id={id}
                    role="option"
                    aria-selected={isActive}
                    aria-disabled={cmd.disabled ? true : undefined}
                    tabIndex={-1}
                    data-ui="command-palette"
                    data-part="item"
                    data-state={cmd.disabled ? 'disabled' : isActive ? 'active' : 'closed'}
                    data-active={isActive ? '' : undefined}
                    className={`${ROW} ${RING}`}
                    onMouseEnter={() => {
                      const idx = navItems.findIndex((c) => c.id === cmd.id);
                      if (idx >= 0) setActiveIndex(idx);
                    }}
                    onClick={() => execute(cmd)}
                  >
                    {cmd.icon ? <Icon name={cmd.icon} size="md" /> : null}
                    <span className="min-w-0 flex-1 whitespace-nowrap text-start">{cmd.label}</span>
                    {cmd.shortcutSequence && cmd.shortcutSequence.length > 0
                      ? cmd.shortcutSequence.map((step, i) => (
                          <span
                            key={`${cmd.id}-seq-${i}`}
                            data-ui="command-palette"
                            data-part="shortcut"
                            className="ms-auto rounded border-[length:var(--border-width-hairline)] border-border-default px-1.5 text-caption text-text-muted"
                          >
                            {step}
                          </span>
                        ))
                      : cmd.shortcut
                        ? (
                            <span
                              data-ui="command-palette"
                              data-part="shortcut"
                              className="ms-auto rounded border-[length:var(--border-width-hairline)] border-border-default px-1.5 text-caption text-text-muted"
                            >
                              {cmd.shortcut}
                            </span>
                          )
                        : null}
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>
    );

  return (
    <div
      {...rest}
      ref={(node) => {
        rootRef.current = node;
        if (typeof ref === 'function') ref(node);
        else if (ref) (ref as { current: HTMLDivElement | null }).current = node;
      }}
      data-ui="command-palette"
      data-part="root"
      data-state={states.join(' ')}
      data-scope={scope}
      role="dialog"
      aria-modal={isOpen || undefined}
      aria-label={label ?? context ?? t('defaultContext')}
      aria-busy={loading || undefined}
      className={[ROOT, className].filter(Boolean).join(' ')}
      onKeyDown={onKeyDown}
    >
      {isOpen ? (
        <>
          <div data-ui="command-palette" data-part="header" className={HEADER}>
            <button
              type="button"
              data-ui="command-palette"
              data-part="back"
              aria-label={t('back')}
              aria-disabled={pages.length === 0 ? true : undefined}
              disabled={pages.length === 0}
              onClick={() => popPage()}
              className={`inline-flex min-h-[var(--component-field-height)] min-w-[var(--component-field-height)] items-center justify-center rounded-md text-text-body disabled:opacity-[var(--opacity-disabled)] ${RING}`}
            >
              <Icon name="chevron-left" size="md" />
            </button>
            <span
              data-ui="command-palette"
              data-part="title"
              className="min-w-0 flex-1 overflow-hidden text-ellipsis whitespace-nowrap text-caption font-semibold text-text-heading"
            >
              {context ?? currentPage?.label ?? t('defaultContext')}
            </span>
            <button
              type="button"
              data-ui="command-palette"
              data-part="toggle"
              aria-pressed={scope === 'workspace'}
              onClick={toggleScope}
              className={`inline-flex min-h-[var(--component-field-height)] items-center gap-2 rounded-md border-[length:var(--border-width-hairline)] border-border-default px-3 text-caption text-text-body ${RING}`}
            >
              {scope === 'workspace' ? t('workspaceOnly') : t('allWorkspaces')}
            </button>
          </div>

          <div className="flex items-center gap-2 px-3 py-2">
            <Icon name="search" size="sm" className="text-text-muted" />
            <input
              ref={searchRef}
              data-ui="command-palette"
              data-part="search"
              data-state={states.join(' ')}
              type="text"
              role="combobox"
              aria-expanded={true}
              aria-controls={listId}
              aria-activedescendant={activeId}
              aria-autocomplete="list"
              aria-label={label ?? t('search')}
              aria-busy={loading || undefined}
              placeholder={placeholder ?? t('placeholder')}
              value={query}
              onChange={(event) => updateQuery(event.target.value)}
              className="min-h-[var(--component-field-height)] min-w-0 flex-1 bg-transparent px-1 text-body text-text-body focus-visible:outline-none"
            />
            {loading ? (
              <LoaderCircle aria-hidden="true" className="size-[var(--icon-size-md)] shrink-0 ds-spin text-text-muted" />
            ) : null}
          </div>

          <div
            data-ui="command-palette"
            data-part="status"
            role="status"
            aria-live="polite"
            className="sr-only"
          >
            {statusText}
          </div>

          {showError ? (
            <div
              data-ui="command-palette"
              data-part="error"
              data-state={states.join(' ')}
              role="alert"
              className="flex flex-col gap-2 px-3 py-3 text-body text-error"
            >
              <span className="break-words">{error}</span>
              {onRetry ? (
                <button
                  type="button"
                  data-ui="command-palette"
                  data-part="retry"
                  onClick={() => onRetry()}
                  className={`inline-flex min-h-[var(--component-field-height)] min-w-[var(--component-field-height)] items-center justify-center self-start rounded-md border-[length:var(--border-width-hairline)] border-border-default px-3 text-body text-text-body ${RING}`}
                >
                  {t('retry')}
                </button>
              ) : null}
            </div>
          ) : null}

          {showEmpty ? (
            <div
              data-ui="command-palette"
              data-part="empty"
              data-state={states.join(' ')}
              role="status"
              aria-live="polite"
              className="break-words px-3 py-4 text-body text-text-muted"
            >
              {emptyText}
            </div>
          ) : null}

          {!showError && !showEmpty && !loading ? groupsNode : null}
          {loading ? (
            <div className="px-3 py-4 text-body text-text-muted">{t('loading')}</div>
          ) : null}
        </>
      ) : null}
    </div>
  );
});
