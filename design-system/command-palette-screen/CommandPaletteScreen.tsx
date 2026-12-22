/** Self-contained command palette screen: global shortcuts, sequences, groups, pages/back stack, search scope and states. */
import { forwardRef, useEffect, useMemo, useRef, useState, type HTMLAttributes } from 'react';
import { Button } from '../button/Button';
import { InputSearch } from '../input-search/InputSearch';
import { translatorFor } from '../messages';

export type CommandScope = 'workspace' | 'current';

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
}

export interface CommandPage {
  id: string;
  title: string;
  commands: Array<CommandItem>;
}

export interface CommandResult {
  id: string;
  title: string;
  subtitle?: string | null;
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
  empty: 'No commands available in this context.',
  results: 'Workspace search results',
  loading: 'Loading commands',
  error: 'Could not load commands.',
  hintNavigate: '↑↓ navigate',
  hintOpen: 'Enter select',
  hintClose: 'Esc close',
  pageTitleFallback: 'Commands',
  disabledCommand: 'Disabled',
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
    className,
    ...rest
  },
  ref,
) {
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
  const sequenceBuffer = useRef<Array<string>>([]);
  const callbacks = useRef({ onOpenChange, onSequence });
  callbacks.current = { onOpenChange, onSequence };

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
        if (cmd.label.toLowerCase().includes(lowered)) return true;
        if ((cmd.keywords ?? []).some((k) => k.toLowerCase().includes(lowered))) return true;
        return false;
      }),
    [sourceCommands, lowered],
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
  }, [query, pageStack.length]);

  const setOpen = (next: boolean) => {
    if (open === undefined) setInnerOpen(next);
    onOpenChange?.(next);
  };

  const close = () => {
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

  const noResults = lowered !== '' && flat.length === 0 && scopedResults.length === 0;
  const isEmpty = !loading && !error && lowered === '' && flat.length === 0;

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
        onKeyDown={(event) => {
          if (!isOpen) return;
          if (event.key === 'Escape') {
            event.preventDefault();
            close();
          } else if (event.key === 'ArrowDown') {
            event.preventDefault();
            setActiveIndex((i) => Math.min(i + 1, Math.max(flat.length - 1, 0)));
          } else if (event.key === 'ArrowUp') {
            event.preventDefault();
            setActiveIndex((i) => Math.max(i - 1, 0));
          } else if (event.key === 'Enter' && active) {
            event.preventDefault();
            choose(active);
          }
        }}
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
