/** Project header: identity, tabs with width-driven overflow, accordion mode and customize dialog. */
import {
  forwardRef,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type HTMLAttributes,
  type ReactNode,
} from 'react';
import { ChevronDown, ChevronUp, MoreHorizontal, Settings2 } from 'lucide-react';
import { Accordion } from '../accordion/Accordion';
import { Dialog } from '../dialog/Dialog';
import { Icon } from '../icon/Icon';
import { useTranslator } from '../messages';
import { clearPreference, readPreference, writePreference } from '../resizable-sidebar/preferences';
import type { MenuItem } from '../types';

/** One project navigation tab and its customize preferences. */
export interface ProjectTab {
  id: string;
  label: string;
  icon: string | null;
  href: string | null;
  pinned: boolean;
  hidden: boolean;
  disabled: boolean;
  content: ReactNode;
}

export type ProjectNavigationMode = 'tabs' | 'accordion';

export interface ProjectHeaderProps extends Omit<HTMLAttributes<HTMLElement>, 'id' | 'title'> {
  /** Stable project header id; interpolates the persisted customize key. */
  id: string;
  projectName: string;
  projectKey?: string | null;
  /** Host-supplied project logo node; initials of projectKey stand in when absent. */
  logo?: ReactNode;
  tabs?: Array<ProjectTab>;
  activeTab?: string | null;
  mode?: ProjectNavigationMode;
  actions?: Array<MenuItem>;
  customizeOpen?: boolean;
  loading?: boolean;
  error?: boolean;
  disabled?: boolean;
  onActiveTabChange?: (id: string) => void;
  onModeChange?: (mode: ProjectNavigationMode) => void;
  onProjectAction?: (id: string) => void;
  onCustomizeOpenChange?: (open: boolean) => void;
  onRetry?: () => void;
}

interface TabPrefs {
  v: 1;
  order: Array<string>;
  pinned: Array<string>;
  hidden: Array<string>;
}

const DEFAULT_TABS: Array<ProjectTab> = [];
const DEFAULT_ACTIONS: Array<MenuItem> = [];
const FOCUS =
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring focus-visible:ring-offset-[length:var(--focus-ring-offset)] focus-visible:ring-offset-surface-default';
const TARGET = 'min-h-[var(--component-field-height)] min-w-[var(--component-field-height)]';
const CONTROL = `inline-flex ${TARGET} min-w-0 cursor-pointer items-center justify-center gap-2 rounded-md px-2 text-body text-text-body hover:bg-surface-hover disabled:cursor-not-allowed disabled:[opacity:var(--opacity-disabled)] ${FOCUS}`;
const TAB = `relative inline-flex max-w-full shrink-0 cursor-pointer items-center gap-1 rounded-md px-3 text-body text-text-body hover:bg-surface-hover aria-selected:bg-surface-selected aria-selected:font-medium aria-selected:text-text-heading disabled:cursor-not-allowed disabled:[opacity:var(--opacity-disabled)] ${TARGET} ${FOCUS}`;
const PANEL =
  'absolute end-0 top-full z-[var(--layer-popover)] flex min-w-[var(--size-widget-min)] flex-col gap-1 rounded-md border-[length:var(--border-width-hairline)] border-border-card bg-surface-overlay p-1 shadow-lg';
const MENU_ITEM = `flex w-full min-w-0 cursor-pointer items-center gap-2 rounded-md px-2 text-start text-body text-text-body hover:bg-surface-hover disabled:cursor-not-allowed disabled:[opacity:var(--opacity-disabled)] ${TARGET} ${FOCUS}`;

/**
 * Validate stored project navigation preferences.
 *
 * @param raw - Parsed storage value.
 * @returns Accepted preferences or null.
 */
function validatePrefs(raw: unknown): TabPrefs | null {
  if (!raw || typeof raw !== 'object') return null;
  const value = raw as Record<string, unknown>;
  if (value.v !== 1) return null;
  const strings = (input: unknown): Array<string> | null =>
    Array.isArray(input) && input.every((entry) => typeof entry === 'string') ? (input as Array<string>) : null;
  const order = strings(value.order);
  const pinned = strings(value.pinned);
  const hidden = strings(value.hidden);
  if (!order || !pinned || !hidden) return null;
  return { v: 1, order, pinned, hidden };
}

/**
 * Apply stored order and flags to the host's tabs; unknown ids are ignored.
 *
 * @param tabs - Host tabs.
 * @param prefs - Stored preferences or null.
 * @returns The resolved tabs.
 */
function applyPrefs(tabs: Array<ProjectTab>, prefs: TabPrefs | null): Array<ProjectTab> {
  if (!prefs) return tabs;
  const byId = new Map(tabs.map((tab) => [tab.id, tab]));
  const ordered: Array<ProjectTab> = [];
  for (const id of prefs.order) {
    const tab = byId.get(id);
    if (tab && !ordered.includes(tab)) ordered.push(tab);
  }
  for (const tab of tabs) if (!ordered.includes(tab)) ordered.push(tab);
  return ordered.map((tab) => ({
    ...tab,
    pinned: prefs.pinned.includes(tab.id),
    hidden: prefs.hidden.includes(tab.id),
  }));
}

/**
 * §NAV-06 — the project header: identity, project actions menu, tab strip with a width-driven overflow more
 * menu, a tabbed/accordion navigation mode switch and a customize-navigation dialog that reorders, pins and
 * shows/hides tabs with persisted preferences and reset to the default project navigation.
 */
export const ProjectHeader = forwardRef<HTMLElement, ProjectHeaderProps>(function ProjectHeader(
  {
    id,
    projectName,
    projectKey = null,
    logo = null,
    tabs: tabsProp = DEFAULT_TABS,
    activeTab,
    mode,
    actions = DEFAULT_ACTIONS,
    customizeOpen,
    loading = false,
    error = false,
    disabled = false,
    onActiveTabChange,
    onModeChange,
    onProjectAction,
    onCustomizeOpenChange,
    onRetry,
    className,
    ...rest
  },
  ref,
) {
  const t = useTranslator('project-header');
  const prefsKey = `ui:project-header:tabs:${id}`;
  const base = useId();
  const bodyId = `${base}-body`;
  const initial = useMemo(() => readPreference(prefsKey, validatePrefs), [prefsKey]);

  const [tabs, setTabs] = useState<Array<ProjectTab>>(() => applyPrefs(tabsProp, initial.value));
  const [failed, setFailed] = useState<boolean>(initial.failed);
  const [internalMode, setInternalMode] = useState<ProjectNavigationMode>('tabs');
  const [internalActive, setInternalActive] = useState<string>(() => {
    const first = applyPrefs(tabsProp, initial.value).find((tab) => !tab.hidden && !tab.disabled);
    return first?.id ?? tabsProp[0]?.id ?? '';
  });
  const [visibleCount, setVisibleCount] = useState<number>(Number.POSITIVE_INFINITY);
  const [overflowOpen, setOverflowOpen] = useState(false);
  const [actionsOpen, setActionsOpen] = useState(false);
  const [customOpen, setCustomOpen] = useState(false);
  const [draft, setDraft] = useState<Array<ProjectTab>>([]);
  const [accordionOpen, setAccordionOpen] = useState<Array<string>>([]);
  const [live, setLive] = useState('');
  const rootRef = useRef<HTMLElement | null>(null);
  const tablistRef = useRef<HTMLDivElement | null>(null);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const widthCache = useRef<Map<string, number>>(new Map());
  const cacheKey = useRef('');
  const customizeRef = useRef<HTMLButtonElement | null>(null);
  const actionsRef = useRef<HTMLButtonElement | null>(null);
  const overflowRef = useRef<HTMLButtonElement | null>(null);

  const modeNow = mode ?? internalMode;
  const activeNow = activeTab ?? internalActive;
  const visibleTabs = useMemo(() => tabs.filter((tab) => !tab.hidden), [tabs]);
  const shownTabs = visibleTabs.slice(0, Math.max(0, Math.min(visibleCount, visibleTabs.length)));
  const overflowTabs = visibleTabs.slice(shownTabs.length);
  const customizeVisible = customizeOpen !== undefined ? customizeOpen : customOpen;
  const tabSignature = `${visibleTabs.map((tab) => `${tab.id}:${tab.label}`).join('|')}#${modeNow}`;

  const persistPrefs = useCallback(
    (next: Array<ProjectTab>) => {
      const prefs: TabPrefs = {
        v: 1,
        order: next.map((tab) => tab.id),
        pinned: next.filter((tab) => tab.pinned).map((tab) => tab.id),
        hidden: next.filter((tab) => tab.hidden).map((tab) => tab.id),
      };
      if (!writePreference(prefsKey, prefs)) setFailed(true);
    },
    [prefsKey],
  );

  useLayoutEffect(() => {
    const measure = () => {
      const container = tablistRef.current;
      if (!container || modeNow !== 'tabs') {
        setVisibleCount(visibleTabs.length);
        return;
      }
      const view = container.ownerDocument.defaultView;
      const available = container.getBoundingClientRect().width || container.clientWidth || 0;
      const labels = visibleTabs.map((tab) => `${tab.id}:${tab.label}`).join('|');
      if (cacheKey.current !== labels) {
        cacheKey.current = labels;
        widthCache.current.clear();
      }
      shownTabs.forEach((tab, index) => {
        const measured = tabRefs.current[index]?.scrollWidth ?? 0;
        if (measured > 0) widthCache.current.set(tab.id, measured);
      });
      const widths = visibleTabs.map((tab) => widthCache.current.get(tab.id) ?? 0);
      if (!view || !(available > 0) || widths.some((width) => !(width > 0))) {
        setVisibleCount(visibleTabs.length);
        return;
      }
      const gap = Number.parseFloat(view.getComputedStyle(container).getPropertyValue('--space-1')) || 0;
      const total = widths.reduce((sum, width) => sum + width, 0) + gap * Math.max(0, widths.length - 1);
      if (total <= available) {
        setVisibleCount(visibleTabs.length);
        return;
      }
      const reserve = 44 + gap;
      let used = 0;
      let count = 0;
      for (let index = 0; index < widths.length; index += 1) {
        const need = used + (index > 0 ? gap : 0) + widths[index];
        if (count > 0 && need + reserve > available) break;
        if (need > available) break;
        used = need;
        count = index + 1;
      }
      setVisibleCount(Math.max(1, count));
    };
    measure();
    const container = tablistRef.current;
    if (!container) return;
    if (typeof ResizeObserver === 'function') {
      const observer = new ResizeObserver(measure);
      observer.observe(container);
      return () => observer.disconnect();
    }
    const view = container.ownerDocument.defaultView;
    view?.addEventListener('resize', measure);
    return () => view?.removeEventListener('resize', measure);
  }, [tabSignature, modeNow, visibleTabs, shownTabs]);

  useEffect(() => {
    if (!overflowOpen && !actionsOpen) return;
    const onDown = (event: Event) => {
      const target = event.target as Node | null;
      if (target && rootRef.current?.contains(target)) return;
      setOverflowOpen(false);
      setActionsOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      if (overflowOpen) {
        setOverflowOpen(false);
        overflowRef.current?.focus({ preventScroll: true });
      }
      if (actionsOpen) {
        setActionsOpen(false);
        actionsRef.current?.focus({ preventScroll: true });
      }
    };
    document.addEventListener('pointerdown', onDown, true);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown, true);
      document.removeEventListener('keydown', onKey);
    };
  }, [overflowOpen, actionsOpen]);

  const selectTab = (tab: ProjectTab) => {
    if (disabled || tab.disabled) return;
    if (activeTab === undefined) setInternalActive(tab.id);
    onActiveTabChange?.(tab.id);
    setOverflowOpen(false);
  };

  const chooseMode = (next: ProjectNavigationMode) => {
    if (disabled) return;
    if (mode === undefined) setInternalMode(next);
    onModeChange?.(next);
    if (next === 'accordion' && accordionOpen.length === 0 && activeNow) setAccordionOpen([activeNow]);
  };

  const openCustomize = () => {
    if (disabled) return;
    setDraft(tabs.map((tab) => ({ ...tab })));
    if (customizeOpen === undefined) setCustomOpen(true);
    onCustomizeOpenChange?.(true);
  };

  const closeCustomize = () => {
    if (customizeOpen === undefined) setCustomOpen(false);
    onCustomizeOpenChange?.(false);
    window.requestAnimationFrame(() => customizeRef.current?.focus({ preventScroll: true }));
  };

  const saveCustomize = () => {
    setTabs(draft);
    persistPrefs(draft);
    setLive(t('customizeSaved'));
    closeCustomize();
  };

  const resetTabs = () => {
    setTabs(tabsProp);
    clearPreference(prefsKey);
    setFailed(false);
    setDraft(tabsProp.map((tab) => ({ ...tab })));
    setLive(t('resetDone'));
    closeCustomize();
  };

  const retry = () => {
    onRetry?.();
    if (!failed) return;
    const next = readPreference(prefsKey, validatePrefs);
    if (next.failed) {
      setFailed(true);
      setLive(t('retryFailed'));
      return;
    }
    setFailed(false);
    setTabs(applyPrefs(tabsProp, next.value));
    setLive(t('retried'));
  };

  const moveDraft = (index: number, delta: number) => {
    const target = index + delta;
    if (target < 0 || target >= draft.length) return;
    const next = [...draft];
    const moved = next[index];
    next[index] = next[target];
    next[target] = moved;
    setDraft(next);
  };

  const toggleDraft = (index: number, field: 'pinned' | 'hidden') => {
    setDraft((previous) => previous.map((tab, i) => (i === index ? { ...tab, [field]: !tab[field] } : tab)));
  };

  const states = [loading ? 'loading' : null, error ? 'error' : null, disabled ? 'disabled' : null]
    .filter(Boolean)
    .join(' ');
  const initials = (projectKey ?? projectName).slice(0, 2).toUpperCase();

  return (
    <header
      {...rest}
      ref={(node) => {
        rootRef.current = node;
        if (typeof ref === 'function') ref(node);
        else if (ref) ref.current = node;
      }}
      data-ui="project-header"
      data-part="root"
      data-state={states || undefined}
      data-mode={modeNow}
      role="banner"
      aria-label={(rest['aria-label'] as string | undefined) ?? t('label', { project: projectName })}
      className={['relative flex w-full flex-col gap-2 border-b border-border-default bg-surface-overlay px-3 py-2', className]
        .filter(Boolean)
        .join(' ')}
    >
      <div className="flex flex-wrap items-center gap-2">
        <div data-part="brand" className="flex min-w-0 items-center gap-2">
          <span
            data-part="logo"
            aria-hidden="true"
            className="inline-flex size-[var(--component-field-height)] shrink-0 items-center justify-center rounded-md bg-surface-raised text-caption font-semibold text-text-heading"
          >
            {logo ?? initials}
          </span>
          <span data-part="label" className="min-w-0 truncate text-heading font-semibold text-text-heading">
            {projectName}
          </span>
        </div>

        <div role="group" aria-label={t('mode')} className="flex items-center gap-1">
          <button
            type="button"
            data-part="choice"
            aria-pressed={modeNow === 'tabs'}
            disabled={disabled}
            onClick={() => chooseMode('tabs')}
            className={CONTROL}
          >
            {t('tabsMode')}
          </button>
          <button
            type="button"
            data-part="choice"
            aria-pressed={modeNow === 'accordion'}
            disabled={disabled}
            onClick={() => chooseMode('accordion')}
            className={CONTROL}
          >
            {t('accordionMode')}
          </button>
        </div>

        <div className="ms-auto flex items-center gap-1">
          <button
            ref={customizeRef}
            type="button"
            data-part="action"
            aria-label={t('customize')}
            aria-haspopup="dialog"
            aria-expanded={customizeVisible}
            disabled={disabled}
            onClick={openCustomize}
            className={CONTROL}
          >
            <Settings2 data-part="icon" aria-hidden="true" className="size-[var(--icon-size-md)] shrink-0" />
            <span>{t('customize')}</span>
          </button>
          <button
            ref={actionsRef}
            type="button"
            data-part="toggle"
            aria-label={t('actions')}
            aria-haspopup="menu"
            aria-expanded={actionsOpen}
            disabled={disabled}
            onClick={() => setActionsOpen((open) => !open)}
            className={CONTROL}
          >
            <MoreHorizontal data-part="icon" aria-hidden="true" className="size-[var(--icon-size-md)] shrink-0" />
          </button>
        </div>
      </div>

      <div data-part="notice" role="status" hidden={!failed} className="rounded-md border border-border-default px-2 py-1 text-caption text-text-muted">
        {t('notice')}
      </div>
      <div data-part="error" role="alert" hidden={!error} className="rounded-md border border-border-default px-2 py-1 text-caption text-error">
        {t('error')}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" data-part="retry" hidden={!(error || failed)} onClick={retry} className={CONTROL}>
          {t('retry')}
        </button>
        <button type="button" data-part="reset" hidden={!failed} onClick={resetTabs} className={CONTROL}>
          {t('reset')}
        </button>
      </div>

      <div data-part="skeleton" hidden={!loading} aria-hidden="true" className="flex gap-2">
        <span className="h-[var(--component-field-height)] w-24 rounded-md bg-surface-raised" />
        <span className="h-[var(--component-field-height)] w-24 rounded-md bg-surface-raised" />
        <span className="h-[var(--component-field-height)] w-24 rounded-md bg-surface-raised" />
      </div>

      <div className="flex min-w-0 items-center gap-2">
        <div
          ref={tablistRef}
          role="tablist"
          aria-label={t('tabs')}
          hidden={modeNow !== 'tabs'}
          className="flex min-w-0 flex-1 items-center gap-1 overflow-hidden"
        >
          {shownTabs.map((tab, index) => {
            const active = tab.id === activeNow;
            return (
              <button
                key={tab.id}
                ref={(node) => {
                  tabRefs.current[index] = node;
                }}
                type="button"
                id={`${base}-tab-${tab.id}`}
                data-part="trigger"
                role="tab"
                aria-selected={active}
                aria-controls={bodyId}
                aria-disabled={disabled || tab.disabled ? true : undefined}
                disabled={disabled || tab.disabled}
                tabIndex={active ? 0 : -1}
                onClick={() => selectTab(tab)}
                className={TAB}
              >
                {tab.icon ? (
                  <Icon name={tab.icon} size="sm" data-part="icon" aria-hidden="true" className="shrink-0" />
                ) : null}
                <span data-part="label" className="min-w-0 truncate">
                  {tab.label}
                </span>
              </button>
            );
          })}
          <button
            ref={overflowRef}
            type="button"
            data-part="overflow"
            hidden={overflowTabs.length === 0}
            aria-label={t('more')}
            aria-haspopup="menu"
            aria-expanded={overflowOpen}
            disabled={disabled}
            onClick={() => setOverflowOpen((open) => !open)}
            className={CONTROL}
          >
            <MoreHorizontal data-part="icon" aria-hidden="true" className="size-[var(--icon-size-md)] shrink-0" />
          </button>
        </div>

        {modeNow === 'accordion' ? (
          <div className="min-w-0 flex-1">
            <Accordion
              headingLevel={3}
              openNodes={accordionOpen.length > 0 ? accordionOpen : activeNow ? [activeNow] : []}
              onOpenChange={setAccordionOpen}
              disabled={disabled}
            >
              {visibleTabs.map((tab) => ({
                id: tab.id,
                title: tab.label,
                disabled: tab.disabled,
                content: (
                  <span aria-current={tab.id === activeNow ? 'page' : undefined}>
                    {tab.content ?? tab.label}
                  </span>
                ),
              }))}
            </Accordion>
          </div>
        ) : null}
      </div>

      <div id={bodyId} data-part="body" role="tabpanel" hidden={modeNow !== 'tabs' || loading || error} className="w-full text-body text-text-body">
        {visibleTabs.find((tab) => tab.id === activeNow)?.content ?? null}
      </div>

      <div data-part="panel" role="menu" aria-label={t('actions')} hidden={!actionsOpen} className={PANEL}>
        {actions.map((action) => (
          <button
            key={action.id}
            type="button"
            role="menuitem"
            data-part="item"
            disabled={action.disabled || disabled}
            onClick={() => {
              setActionsOpen(false);
              actionsRef.current?.focus({ preventScroll: true });
              onProjectAction?.(action.id);
            }}
            className={MENU_ITEM}
          >
            {action.icon ? (
              <Icon name={action.icon} size="md" data-part="icon" aria-hidden="true" className="shrink-0" />
            ) : null}
            <span data-part="label" className="min-w-0 flex-1 truncate">
              {action.label}
            </span>
          </button>
        ))}
      </div>

      <div data-part="panel" role="menu" aria-label={t('more')} hidden={!overflowOpen} className={PANEL}>
        {overflowTabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="menuitem"
            data-part="item"
            disabled={tab.disabled || disabled}
            aria-current={tab.id === activeNow ? 'page' : undefined}
            onClick={() => selectTab(tab)}
            className={MENU_ITEM}
          >
            {tab.icon ? (
              <Icon name={tab.icon} size="md" data-part="icon" aria-hidden="true" className="shrink-0" />
            ) : null}
            <span data-part="label" className="min-w-0 flex-1 truncate">
              {tab.label}
            </span>
          </button>
        ))}
      </div>

      <span data-part="status" role="status" aria-live="polite" className="sr-only">
        {live}
      </span>

      {customizeVisible ? (
        <Dialog
          open
          title={t('customizeTitle')}
          size="md"
          confirmLabel={t('save')}
          cancelLabel={t('cancel')}
          onConfirm={saveCustomize}
          onOpenChange={(next) => {
            if (!next) closeCustomize();
          }}
          content={
            <div className="flex flex-col gap-2">
              {draft.map((tab, index) => (
                <div
                  key={tab.id}
                  className="flex min-h-[var(--component-field-height)] items-center gap-2 rounded-md border-[length:var(--border-width-hairline)] border-border-default px-2 py-1"
                >
                  <span className="min-w-0 flex-1 truncate text-body text-text-body">{tab.label}</span>
                  <button
                    type="button"
                    aria-label={t('moveUp', { label: tab.label })}
                    disabled={index === 0}
                    onClick={() => moveDraft(index, -1)}
                    className={CONTROL}
                  >
                    <ChevronUp aria-hidden="true" className="size-[var(--icon-size-sm)]" />
                  </button>
                  <button
                    type="button"
                    aria-label={t('moveDown', { label: tab.label })}
                    disabled={index === draft.length - 1}
                    onClick={() => moveDraft(index, 1)}
                    className={CONTROL}
                  >
                    <ChevronDown aria-hidden="true" className="size-[var(--icon-size-sm)]" />
                  </button>
                  <button
                    type="button"
                    aria-label={t('pin', { label: tab.label })}
                    aria-pressed={tab.pinned}
                    onClick={() => toggleDraft(index, 'pinned')}
                    className={CONTROL}
                  >
                    {tab.pinned ? t('unpin') : t('pinAction')}
                  </button>
                  <button
                    type="button"
                    aria-label={t('show', { label: tab.label })}
                    aria-pressed={!tab.hidden}
                    onClick={() => toggleDraft(index, 'hidden')}
                    className={CONTROL}
                  >
                    {tab.hidden ? t('showAction') : t('hideAction')}
                  </button>
                </div>
              ))}
              <button type="button" onClick={resetTabs} className={CONTROL}>
                {t('reset')}
              </button>
            </div>
          }
        />
      ) : null}
    </header>
  );
});
