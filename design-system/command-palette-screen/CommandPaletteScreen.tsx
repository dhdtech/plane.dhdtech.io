/** Self-contained command palette screen: global shortcuts, sequences, groups, pages/back stack, search scope and states. */
import { forwardRef, useEffect, useMemo, useRef, useState, type HTMLAttributes, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from 'react';
import { ArrowLeft, Building2, Check, ChevronDown, ChevronRight, Command, X } from 'lucide-react';
import { Button } from '../button/Button';
import { InputSearch } from '../input-search/InputSearch';
import { translatorFor } from '../messages';
import './CommandPaletteScreen.css';

export type CommandScope = 'workspace' | 'current';
export type CommandPaletteVariant = 'classic' | 'search';

export interface CommandItem {
  id: string;
  label: string;
  group?: string;
  shortcut?: string | null;
  keywords?: Array<string>;
  visible?: boolean;
  enabled?: boolean;
  context?: string;
  page?: string | null;
  description?: string | null;
  icon?: ReactNode;
}

export interface CommandPage {
  id: string;
  title: string;
  commands: Array<CommandItem>;
}

export interface CommandResultBadge {
  label: string;
  tone?: 'neutral' | 'info' | 'success' | 'warning' | 'error' | 'brand';
}

export interface CommandResult {
  id: string;
  title: string;
  subtitle?: string | null;
  kind?: 'item' | 'project';
  key?: string | null;
  description?: string | null;
  icon?: ReactNode;
  badges?: Array<CommandResultBadge>;
  meta?: Array<string>;
  color?: string | null;
}

export interface CommandResultSection {
  id: string;
  title: string;
  hint?: string | null;
  results: Array<CommandResult>;
}

export interface CommandScopeProject {
  name: string;
  identifier: string;
  color?: string | null;
}

export interface CommandSequence {
  id: string;
  keys: Array<string>;
  label?: string;
}

export interface CommandPaletteScreenProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onSelect' | 'results'> {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  context?: string;
  query?: string;
  onQueryChange?: (query: string) => void;
  commands?: Array<CommandItem>;
  pages?: Array<CommandPage>;
  scope?: CommandScope;
  onScopeChange?: (scope: CommandScope) => void;
  results?: Array<CommandResult>;
  onSelectResult?: (id: string) => void;
  onSelectCommand?: (id: string) => void;
  onBack?: () => void;
  onClose?: () => void;
  sequences?: Array<CommandSequence>;
  onSequence?: (id: string) => void;
  loading?: boolean;
  error?: boolean;
  disabled?: boolean;
  /** `search` renders the full-screen mobile / centered desktop "Search + commands" layout. */
  variant?: CommandPaletteVariant;
  title?: string;
  placeholder?: string;
  logo?: ReactNode;
  scopeProject?: CommandScopeProject | null;
  recentSection?: CommandResultSection | null;
  resultSections?: Array<CommandResultSection>;
  resultsLoading?: boolean;
  resultsError?: boolean;
}

const EN: Record<string, string> = {
  palette: 'Command palette',
  searchCommands: 'Type a command or search',
  contextLabel: 'Context: {context}',
  defaultContext: 'Workspace',
  scopeWorkspace: 'Workspace search',
  scopeCurrent: 'Current page',
  back: 'Back',
  close: 'Close',
  commands: 'Commands',
  noResults: 'No results for "{query}"',
  noResultsHint: 'Try a ticket key, title, project or a shorter word.',
  empty: 'No commands available in this context.',
  results: 'Workspace search results',
  loading: 'Loading commands',
  error: 'Could not load commands.',
  hintNavigate: '↑↓ navigate',
  hintOpen: 'Enter select',
  hintClose: 'Esc close',
  pageTitleFallback: 'Commands',
  disabledCommand: 'Disabled',
  searchTitle: 'Search & commands',
  searchPlaceholder: 'Search items, commands…',
  scopeTrigger: 'Search scope: {scope}',
  scopeMenu: 'Search in',
  scopeCurrentProject: 'Current project',
  scopeAllProjects: 'All projects',
  scopeSearchAcross: 'Search across the workspace',
  clearSearch: 'Clear search',
  loadingResults: 'Loading work items',
  errorResults: 'Could not load work items.',
  noRecent: 'No recent work items.',
};

const FOCUS =
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring focus-visible:ring-offset-[length:var(--focus-ring-offset)] focus-visible:ring-offset-surface-default';
const ROOT = 'relative flex w-full min-w-0 max-w-full flex-col gap-3 text-text-body';
const SCRIM = 'fixed inset-0 z-[var(--layer-dialog)] bg-scrim opacity-[var(--opacity-scrim)]';
const PANEL =
  'relative z-[var(--layer-dialog)] flex w-full min-w-0 max-w-xl flex-col gap-3 rounded-lg border-[length:var(--border-width-hairline)] border-border-card bg-[var(--color-surface-overlay)] p-4 text-text-body shadow-lg';
const HEADER = 'flex w-full min-w-0 flex-wrap items-center gap-2';
const CONTEXT = 'min-w-0 flex-1 truncate text-caption text-text-muted';
const BODY = 'flex max-h-[70vh] w-full min-w-0 flex-col gap-3 overflow-y-auto';
const GROUP = 'flex w-full min-w-0 flex-col gap-1';
const GROUP_HEADING = 'm-0 text-caption font-semibold uppercase text-text-muted';
const ITEM = `flex min-h-[var(--component-field-height)] w-full min-w-0 items-center justify-between gap-2 rounded-md px-2 text-start text-body text-text-body hover:bg-surface-hover aria-[current=true]:bg-surface-selected ${FOCUS}`;
const ITEM_LABEL = 'min-w-0 flex-1 truncate';
const DESC = 'min-w-0 truncate text-caption text-text-muted';
const SHORTCUT = 'shrink-0 rounded-sm bg-surface-hover px-2 py-1 font-mono text-caption text-text-muted';
const RESULTS = 'flex w-full min-w-0 flex-col gap-1';
const EMPTY = 'flex w-full min-w-0 flex-col items-center gap-2 p-4 text-center text-body text-text-muted';
const FOOTER = 'flex w-full min-w-0 flex-wrap items-center gap-3 border-t-[length:var(--border-width-hairline)] border-border-default pt-2 text-caption text-text-muted';
const HINT = 'inline-flex min-h-[var(--component-field-height)] items-center';
const SEARCH_ROW = 'flex min-w-0 flex-1 items-end gap-2';

interface SearchEntry {
  key: string;
  result?: CommandResult;
  command?: CommandItem;
}

/**
 * Command palette screen with global shortcut toggling and selection page back stack.
 */
export const CommandPaletteScreen = forwardRef<HTMLDivElement, CommandPaletteScreenProps>(function CommandPaletteScreen(
  {
    open,
    onOpenChange,
    context,
    query: initialQuery = '',
    onQueryChange,
    commands = [],
    pages = [],
    scope: initialScope = 'workspace',
    onScopeChange,
    results = [],
    onSelectResult,
    onSelectCommand,
    onBack,
    onClose,
    sequences = [],
    onSequence,
    loading = false,
    error = false,
    disabled = false,
    variant = 'classic',
    title,
    placeholder,
    logo,
    scopeProject = null,
    recentSection = null,
    resultSections = [],
    resultsLoading = false,
    resultsError = false,
    className,
    ...rest
  },
  ref,
) {
  const isSearch = variant === 'search';
  const source = translatorFor('command-palette-screen');
  const t = (key: string, params?: Record<string, string | number>) => {
    const v = source(key);
    if (v !== key) return source(key, params);
    let out = EN[key] ?? key;
    if (params) for (const [k, val] of Object.entries(params)) out = out.replaceAll(`{${k}}`, String(val));
    return out;
  };
  const [innerOpen, setInnerOpen] = useState(open ?? true);
  const [query, setQuery] = useState(initialQuery);
  const [scope, setScope] = useState<CommandScope>(initialScope);
  const [pageStack, setPageStack] = useState<Array<string>>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [popoverOpen, setPopoverOpen] = useState(false);
  const sequenceBuffer = useRef<Array<string>>([]);
  const callbacks = useRef({ onOpenChange, onSequence });
  callbacks.current = { onOpenChange, onSequence };
  const fieldWrapRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);

  const isOpen = open === undefined ? innerOpen : open;
  const states = [isOpen && 'open', loading && 'loading', error && 'error', disabled && 'disabled'].filter(Boolean).join(' ');

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handler = (event: KeyboardEvent) => {
      const mod = event.metaKey || event.ctrlKey;
      if (mod && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setInnerOpen((prev) => {
          const next = open === undefined ? !prev : !open;
          callbacks.current.onOpenChange?.(next);
          return open === undefined ? next : prev;
        });
        return;
      }
      if (mod || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (target && typeof target.closest === 'function' && target.closest('input, textarea, select, [contenteditable="true"]')) return;
      const key = event.key.toLowerCase();
      if (key.length !== 1) return;
      const buffer = [...sequenceBuffer.current, key].slice(-8);
      sequenceBuffer.current = buffer;
      const matched = sequences.find((seq) => seq.keys.length === buffer.length && seq.keys.every((k, i) => k.toLowerCase() === buffer[i]));
      if (matched) {
        sequenceBuffer.current = [];
        callbacks.current.onSequence?.(matched.id);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [open, sequences]);

  const currentPageId = pageStack[pageStack.length - 1] ?? null;
  const currentPage = currentPageId ? pages.find((p) => p.id === currentPageId) ?? null : null;
  const sourceCommands = currentPage ? currentPage.commands : commands;
  const lowered = query.trim().toLowerCase();
  const visibleCommands = useMemo(
    () =>
      sourceCommands.filter((cmd) => {
        if (cmd.visible === false) return false;
        if (!lowered) return true;
        if (isSearch) {
          return [cmd.label, cmd.description ?? '', cmd.group ?? '', ...(cmd.keywords ?? [])].some((value) =>
            value.toLowerCase().includes(lowered),
          );
        }
        if (cmd.label.toLowerCase().includes(lowered)) return true;
        if ((cmd.keywords ?? []).some((k) => k.toLowerCase().includes(lowered))) return true;
        return false;
      }),
    [sourceCommands, lowered, isSearch],
  );
  const scopedResults = lowered && scope === 'workspace' ? results : [];
  const groups: Array<{ name: string; items: Array<CommandItem> }> = [];
  for (const cmd of visibleCommands) {
    const name = cmd.group ?? t('commands');
    const existing = groups.find((g) => g.name === name);
    if (existing) existing.items.push(cmd);
    else groups.push({ name, items: [cmd] });
  }
  const flat = visibleCommands;
  const active = flat[Math.min(activeIndex, Math.max(flat.length - 1, 0))] ?? null;

  useEffect(() => {
    setActiveIndex(0);
  }, [query, pageStack.length, scope]);

  const searchResultSections = isSearch && !currentPage ? (lowered ? resultSections : recentSection ? [recentSection] : []) : [];
  const shownResultSections = searchResultSections.filter((section) => section.results.length > 0 || !lowered);
  const searchEntries: Array<SearchEntry> = [];
  if (isSearch) {
    for (const section of shownResultSections) {
      for (const result of section.results) searchEntries.push({ key: `result:${section.id}:${result.id}`, result });
    }
    for (const cmd of visibleCommands) searchEntries.push({ key: `command:${cmd.id}`, command: cmd });
  }
  const searchActiveIndex = Math.min(activeIndex, Math.max(searchEntries.length - 1, 0));
  const activeEntry = searchEntries[searchActiveIndex] ?? null;
  const searchHasResults = shownResultSections.some((section) => section.results.length > 0);
  const searchNoResults =
    lowered !== '' && visibleCommands.length === 0 && !searchHasResults && !resultsLoading && !resultsError;
  const searchIsEmpty =
    lowered === '' && visibleCommands.length === 0 && !recentSection && !resultsLoading && !resultsError;

  useEffect(() => {
    if (!isSearch || !popoverOpen) return;
    const onPointerDown = (event: MouseEvent | TouchEvent) => {
      if (fieldWrapRef.current && !fieldWrapRef.current.contains(event.target as Node)) setPopoverOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('touchstart', onPointerDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('touchstart', onPointerDown);
    };
  }, [isSearch, popoverOpen]);

  useEffect(() => {
    if (!isSearch || !isOpen) return;
    searchInputRef.current?.focus({ preventScroll: true });
  }, [isSearch, isOpen]);

  useEffect(() => {
    if (!isSearch) return;
    const node = listRef.current?.querySelector<HTMLElement>('[data-current="true"]');
    if (node && typeof node.scrollIntoView === 'function') node.scrollIntoView({ block: 'nearest' });
  }, [isSearch, activeIndex, lowered, scope, activeEntry?.key]);

  const setOpen = (next: boolean) => {
    if (open === undefined) setInnerOpen(next);
    onOpenChange?.(next);
  };

  const close = () => {
    setPopoverOpen(false);
    setOpen(false);
    onClose?.();
  };

  const changeScope = (next: CommandScope) => {
    setScope(next);
    onScopeChange?.(next);
  };

  const choose = (cmd: CommandItem) => {
    if (cmd.enabled === false || disabled) return;
    if (cmd.page && pages.some((p) => p.id === cmd.page)) {
      setPageStack((prev) => [...prev, cmd.page as string]);
      return;
    }
    onSelectCommand?.(cmd.id);
  };

  const goBack = () => {
    onBack?.();
    setPageStack((prev) => prev.slice(0, -1));
  };

  const changeQuery = (value: string) => {
    setQuery(value);
    onQueryChange?.(value);
  };

  const clearQuery = () => {
    changeQuery('');
    searchInputRef.current?.focus({ preventScroll: true });
  };

  const onPanelKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (!isOpen) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      close();
      return;
    }
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (isSearch) {
        const max = Math.max(searchEntries.length - 1, 0);
        setActiveIndex((i) => Math.min(Math.min(i, max) + 1, max));
      } else {
        setActiveIndex((i) => Math.min(i + 1, Math.max(flat.length - 1, 0)));
      }
      return;
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault();
      if (isSearch) {
        const max = Math.max(searchEntries.length - 1, 0);
        setActiveIndex((i) => Math.max(Math.min(i, max) - 1, 0));
      } else {
        setActiveIndex((i) => Math.max(i - 1, 0));
      }
      return;
    }
    if (event.key === 'Enter') {
      if (isSearch) {
        if (!activeEntry) return;
        event.preventDefault();
        if (activeEntry.result) onSelectResult?.(activeEntry.result.id);
        else if (activeEntry.command) choose(activeEntry.command);
      } else if (active) {
        event.preventDefault();
        choose(active);
      }
    }
  };

  const noResults = lowered !== '' && flat.length === 0 && scopedResults.length === 0;
  const isEmpty = !loading && !error && lowered === '' && flat.length === 0;

  const selectSearchEntry = (entry: SearchEntry) => {
    const index = searchEntries.findIndex((candidate) => candidate.key === entry.key);
    setActiveIndex(index >= 0 ? index : 0);
    if (entry.result) onSelectResult?.(entry.result.id);
    else if (entry.command) choose(entry.command);
  };

  const renderSearchResult = (section: CommandResultSection, result: CommandResult) => {
    const entryKey = `result:${section.id}:${result.id}`;
    const isActive = activeEntry?.key === entryKey;
    const entry: SearchEntry = { key: entryKey, result };
    const currentProps = isActive ? { 'data-current': 'true', 'aria-current': 'true' as const } : {};
    const shared = {
      type: 'button' as const,
      'data-part': 'result',
      disabled: disabled,
      className: 'cmdk-row',
      onClick: () => selectSearchEntry(entry),
    };
    if (result.kind === 'item') {
      return (
        <button key={entryKey} {...shared} {...currentProps} data-result-kind="item">
          <span className="cmdk-result-icon" aria-hidden="true">
            {result.icon}
          </span>
          <span className="cmdk-result-copy">
            <span className="cmdk-result-top">
              {result.key ? <span className="cmdk-key">{result.key}</span> : null}
              {(result.badges ?? []).map((badge, index) => (
                <span
                  key={`${badge.label}-${index}`}
                  className={['cmdk-badge', badge.tone && badge.tone !== 'neutral' ? `cmdk-badge--${badge.tone}` : '']
                    .filter(Boolean)
                    .join(' ')}
                >
                  {badge.label}
                </span>
              ))}
            </span>
            <span className="cmdk-result-title">{result.title}</span>
            {(result.meta ?? []).length > 0 ? (
              <span className="cmdk-result-meta">
                {(result.meta ?? []).map((item, index) => (
                  <span key={`${item}-${index}`}>{item}</span>
                ))}
              </span>
            ) : null}
          </span>
          <ChevronRight size={15} aria-hidden="true" className="cmdk-chevron" />
        </button>
      );
    }
    if (result.kind === 'project') {
      return (
        <button key={entryKey} {...shared} {...currentProps} data-result-kind="project">
          <span className="cmdk-project-mark" style={{ background: result.color ?? undefined }} aria-hidden="true">
            {result.key ?? result.title.slice(0, 2).toUpperCase()}
          </span>
          <span className="cmdk-result-copy">
            <span className="cmdk-result-title">{result.title}</span>
            {result.description ?? result.subtitle ? (
              <span className="cmdk-result-meta">
                <span>{result.description ?? result.subtitle}</span>
              </span>
            ) : null}
          </span>
          <ChevronRight size={15} aria-hidden="true" className="cmdk-chevron" />
        </button>
      );
    }
    return (
      <button key={entryKey} {...shared} {...currentProps}>
        <span className="cmdk-result-copy">
          <span className="cmdk-result-title">{result.title}</span>
          {result.subtitle ? (
            <span className="cmdk-result-meta">
              <span>{result.subtitle}</span>
            </span>
          ) : null}
        </span>
        <ChevronRight size={15} aria-hidden="true" className="cmdk-chevron" />
      </button>
    );
  };

  if (isSearch) {
    const searchTriggerLabel = scope === 'current' ? (scopeProject?.name ?? t('scopeCurrentProject')) : t('scopeAllProjects');
    const projectInitials = (scopeProject?.identifier ?? '').trim().slice(0, 3).toUpperCase() || 'PR';
    const selectScope = (next: CommandScope) => {
      setPopoverOpen(false);
      changeScope(next);
    };
    const searchPlaceholder = placeholder ?? t('searchPlaceholder');
    const searchTitle = title ?? t('searchTitle');
    return (
      <div
        {...rest}
        ref={ref}
        data-ui="command-palette-screen"
        data-part="root"
        data-variant="search"
        data-state={states || undefined}
        role="region"
        aria-label={t('palette')}
        aria-busy={loading || resultsLoading || undefined}
        aria-disabled={disabled || undefined}
        className={['cmdk-root', 'cmdk-root--search', className].filter(Boolean).join(' ')}
      >
        <div data-part="scrim" aria-hidden="true" hidden={!isOpen} className={[SCRIM, 'cmdk-scrim'].join(' ')} />
        <div
          data-part="panel"
          hidden={!isOpen}
          role="dialog"
          aria-modal={isOpen ? 'true' : undefined}
          aria-label={searchTitle}
          className="cmdk-panel cmdk-panel--search"
          onKeyDown={onPanelKeyDown}
        >
          <div data-part="header" className="cmdk-topbar">
            {logo ? <span className="cmdk-logo">{logo}</span> : null}
            <span className="cmdk-title">{searchTitle}</span>
            {pageStack.length > 0 ? (
              <button type="button" data-part="back" className="cmdk-back" disabled={disabled} onClick={goBack}>
                <ArrowLeft size={15} aria-hidden="true" /> {t('back')}
              </button>
            ) : null}
            <button
              type="button"
              data-part="close"
              className="cmdk-close"
              aria-label={t('close')}
              disabled={disabled}
              onClick={close}
            >
              <X size={18} aria-hidden="true" />
            </button>
          </div>

          <div className="cmdk-fields">
            <div className="cmdk-field-wrap" ref={fieldWrapRef}>
              <div className="cmdk-field" data-part="search-field">
                <button
                  type="button"
                  data-part="scope-trigger"
                  className="cmdk-scope-trigger"
                  aria-haspopup="menu"
                  aria-expanded={popoverOpen}
                  aria-label={t('scopeTrigger', { scope: searchTriggerLabel })}
                  disabled={disabled}
                  onClick={() => setPopoverOpen((openPopover) => !openPopover)}
                >
                  {scope === 'current' ? (
                    <span
                      className="cmdk-mini-proj"
                      style={{ background: scopeProject?.color ?? undefined }}
                      aria-hidden="true"
                    >
                      {projectInitials}
                    </span>
                  ) : (
                    <Building2 size={13} aria-hidden="true" />
                  )}
                  <span className="cmdk-scope-label">{searchTriggerLabel}</span>
                  <ChevronDown size={12} aria-hidden="true" className="cmdk-chevron-trigger" />
                </button>
                <input
                  ref={searchInputRef}
                  data-part="search-input"
                  className="cmdk-input"
                  type="search"
                  value={query}
                  placeholder={searchPlaceholder}
                  aria-label={searchPlaceholder}
                  autoComplete="off"
                  spellCheck={false}
                  disabled={disabled}
                  onChange={(event) => changeQuery(event.target.value)}
                />
                {query !== '' ? (
                  <button
                    type="button"
                    data-part="clear-query"
                    className="cmdk-field-clear"
                    aria-label={t('clearSearch')}
                    disabled={disabled}
                    onClick={clearQuery}
                  >
                    <X size={15} aria-hidden="true" />
                  </button>
                ) : null}
              </div>
              {popoverOpen ? (
                <div className="cmdk-popover" data-part="scope-popover" role="menu" aria-label={t('scopeMenu')}>
                  <div className="cmdk-pop-head">{t('scopeMenu')}</div>
                  <button
                    type="button"
                    data-part="scope-option"
                    data-scope="current"
                    role="menuitemradio"
                    aria-checked={scope === 'current'}
                    className="cmdk-pop-option"
                    onClick={() => selectScope('current')}
                  >
                    <span
                      className="cmdk-pop-icon cmdk-pop-icon--project"
                      style={{ background: scopeProject?.color ?? undefined }}
                      aria-hidden="true"
                    >
                      {projectInitials}
                    </span>
                    <span className="cmdk-pop-copy">
                      <strong>{scopeProject?.name ?? t('scopeCurrentProject')}</strong>
                      <span>{t('scopeCurrentProject')}</span>
                    </span>
                    {scope === 'current' ? (
                      <span className="cmdk-pop-check">
                        <Check size={14} aria-hidden="true" />
                      </span>
                    ) : null}
                  </button>
                  <button
                    type="button"
                    data-part="scope-option"
                    data-scope="workspace"
                    role="menuitemradio"
                    aria-checked={scope === 'workspace'}
                    className="cmdk-pop-option"
                    onClick={() => selectScope('workspace')}
                  >
                    <span className="cmdk-pop-icon" aria-hidden="true">
                      <Building2 size={15} aria-hidden="true" />
                    </span>
                    <span className="cmdk-pop-copy">
                      <strong>{t('scopeAllProjects')}</strong>
                      <span>{t('scopeSearchAcross')}</span>
                    </span>
                    {scope === 'workspace' ? (
                      <span className="cmdk-pop-check">
                        <Check size={14} aria-hidden="true" />
                      </span>
                    ) : null}
                  </button>
                </div>
              ) : null}
            </div>
          </div>

          <div data-part="content" className="cmdk-scroll" ref={listRef}>
            {loading ? (
              <div data-part="loading-indicator" role="status" className="cmdk-inline-state">
                {t('loading')}
              </div>
            ) : null}
            {error ? (
              <div data-part="error" role="alert" className="cmdk-inline-state cmdk-inline-error">
                {t('error')}
              </div>
            ) : null}
            {currentPage ? (
              <h3 data-part="page-title" className="cmdk-section-title cmdk-page-title">
                {currentPage.title}
              </h3>
            ) : null}

            {shownResultSections.map((section) => (
              <div key={section.id} data-part="result-set" className="cmdk-section">
                <div className="cmdk-section-head">
                  <h4 data-part="group-heading" className="cmdk-section-title">
                    {section.title}
                  </h4>
                  {section.hint ? <span className="cmdk-section-hint">{section.hint}</span> : null}
                </div>
                {section.results.length > 0 ? (
                  <div className="cmdk-list">{section.results.map((result) => renderSearchResult(section, result))}</div>
                ) : !lowered ? (
                  resultsLoading ? (
                    <div data-part="loading-indicator" role="status" className="cmdk-inline-state">
                      {t('loadingResults')}
                    </div>
                  ) : resultsError ? (
                    <div data-part="error" role="alert" className="cmdk-inline-state cmdk-inline-error">
                      {t('errorResults')}
                    </div>
                  ) : (
                    <div className="cmdk-inline-state">{t('noRecent')}</div>
                  )
                ) : null}
              </div>
            ))}

            {lowered && resultsLoading && !searchHasResults ? (
              <div data-part="loading-indicator" role="status" className="cmdk-inline-state">
                {t('loadingResults')}
              </div>
            ) : null}
            {lowered && resultsError && !searchHasResults ? (
              <div data-part="error" role="alert" className="cmdk-inline-state cmdk-inline-error">
                {t('errorResults')}
              </div>
            ) : null}

            {groups.map((group) => (
              <div key={group.name} data-part="group" className="cmdk-section">
                <div className="cmdk-section-head">
                  <h4 data-part="group-heading" className="cmdk-section-title">
                    {group.name}
                  </h4>
                </div>
                <div className="cmdk-list">
                  {group.items.map((cmd) => {
                    const entryKey = `command:${cmd.id}`;
                    const isActive = activeEntry?.key === entryKey;
                    return (
                      <button
                        key={cmd.id}
                        type="button"
                        data-part="item"
                        data-current={isActive ? 'true' : undefined}
                        aria-current={isActive ? 'true' : undefined}
                        disabled={disabled || cmd.enabled === false}
                        className="cmdk-row cmdk-command-row"
                        onClick={() => selectSearchEntry({ key: entryKey, command: cmd })}
                      >
                        <span className="cmdk-command-icon" aria-hidden="true">
                          {cmd.icon ?? <Command size={16} aria-hidden="true" />}
                        </span>
                        <span className="cmdk-row-copy">
                          <span data-part="item-label" className="cmdk-row-title">
                            {cmd.label}
                          </span>
                          {cmd.description ? (
                            <span data-part="description" className="cmdk-row-desc">
                              {cmd.description}
                            </span>
                          ) : null}
                        </span>
                        <ChevronRight size={15} aria-hidden="true" className="cmdk-chevron" />
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}

            {searchNoResults ? (
              <div data-part="no-results" role="status" className="cmdk-empty">
                <strong>{t('noResults', { query })}</strong>
                <span>{t('noResultsHint')}</span>
              </div>
            ) : null}
            {searchIsEmpty ? (
              <div data-part="empty" role="status" className="cmdk-empty">
                {t('empty')}
              </div>
            ) : null}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      {...rest}
      ref={ref}
      data-ui="command-palette-screen"
      data-part="root"
      data-state={states || undefined}
      role="region"
      aria-label={t('palette')}
      aria-busy={loading || undefined}
      aria-disabled={disabled || undefined}
      className={[ROOT, className].filter(Boolean).join(' ')}
    >
      <div data-part="scrim" aria-hidden="true" hidden={!isOpen} className={SCRIM} />
      <div
        data-part="panel"
        hidden={!isOpen}
        role="dialog"
        aria-modal={isOpen ? 'true' : undefined}
        aria-label={t('palette')}
        className={PANEL}
        onKeyDown={onPanelKeyDown}
      >
        <div data-part="header" className={HEADER}>
          <div className={SEARCH_ROW}>
            <InputSearch label={t('searchCommands')} value={query} disabled={disabled} onSearch={changeQuery} />
          </div>
          <span data-part="context" className={CONTEXT}>{t('contextLabel', { context: context ?? t('defaultContext') })}</span>
          <Button
            variant="secondary"
            data-part="scope-toggle"
            aria-pressed={scope === 'workspace'}
            disabled={disabled}
            onClick={() => changeScope(scope === 'workspace' ? 'current' : 'workspace')}
          >
            {scope === 'workspace' ? t('scopeWorkspace') : t('scopeCurrent')}
          </Button>
          <Button variant="ghost" data-part="back" hidden={pageStack.length === 0} disabled={disabled} onClick={goBack}>
            {t('back')}
          </Button>
          <Button variant="ghost" data-part="close" disabled={disabled} onClick={close}>
            {t('close')}
          </Button>
        </div>

        <div data-part="content" className={BODY}>
          {loading ? <div data-part="loading-indicator" role="status" className={EMPTY}>{t('loading')}</div> : null}
          {error ? <div data-part="error" role="alert" className={EMPTY}>{t('error')}</div> : null}
          {currentPage ? <h3 data-part="page-title" className="m-0 text-body font-semibold text-text-heading">{currentPage.title}</h3> : null}

          {groups.map((group) => (
            <div key={group.name} data-part="group" className={GROUP}>
              <h4 data-part="group-heading" className={GROUP_HEADING}>{group.name}</h4>
              {group.items.map((cmd, index) => {
                const isActive = active?.id === cmd.id;
                return (
                  <button
                    key={cmd.id}
                    type="button"
                    data-part="item"
                    data-current={isActive}
                    aria-current={isActive ? 'true' : undefined}
                    disabled={disabled || cmd.enabled === false}
                    className={ITEM}
                    onClick={() => {
                      setActiveIndex(flat.findIndex((c) => c.id === cmd.id) >= 0 ? flat.findIndex((c) => c.id === cmd.id) : index);
                      choose(cmd);
                    }}
                  >
                    <span data-part="item-label" className={ITEM_LABEL}>{cmd.label}</span>
                    {cmd.description ? <span data-part="description" className={DESC}>{cmd.description}</span> : null}
                    {cmd.shortcut ? <span data-part="shortcut" className={SHORTCUT}>{cmd.shortcut}</span> : null}
                  </button>
                );
              })}
            </div>
          ))}

          {scopedResults.length > 0 ? (
            <div data-part="result-set" className={RESULTS}>
              <h4 data-part="group-heading" className={GROUP_HEADING}>{t('results')}</h4>
              {scopedResults.map((result) => (
                <button
                  key={result.id}
                  type="button"
                  data-part="result"
                  disabled={disabled}
                  className={ITEM}
                  onClick={() => onSelectResult?.(result.id)}
                >
                  <span className={ITEM_LABEL}>{result.title}</span>
                  {result.subtitle ? <span className={DESC}>{result.subtitle}</span> : null}
                </button>
              ))}
            </div>
          ) : null}

          {noResults ? <div data-part="no-results" role="status" className={EMPTY}>{t('noResults', { query })}</div> : null}
          {isEmpty ? <div data-part="empty" role="status" className={EMPTY}>{t('empty')}</div> : null}
        </div>

        <footer data-part="footer" className={FOOTER}>
          <span data-part="hint" className={HINT}>{t('hintNavigate')}</span>
          <span data-part="hint" className={HINT}>{t('hintOpen')}</span>
          <span data-part="hint" className={HINT}>{t('hintClose')}</span>
        </footer>
      </div>
    </div>
  );
});
