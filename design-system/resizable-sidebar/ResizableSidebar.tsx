/** Resizable main sidebar shell: adjustable width, peek/extended modes, auto-collapse and customize dialog. */
import {
  forwardRef,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type HTMLAttributes,
  type KeyboardEvent,
  type PointerEvent,
} from 'react';
import { ChevronDown, ChevronUp, PanelLeftClose, PanelLeftOpen, RotateCcw, Settings2 } from 'lucide-react';
import { Dialog } from '../dialog/Dialog';
import { Icon } from '../icon/Icon';
import { useTranslator } from '../messages';
import { clearPreference, readPreference, writePreference } from './preferences';

/** One sidebar navigation entry: destination, icon, label, active state, pin/show flags and host access flag. */
export interface SidebarItem {
  id: string;
  label: string;
  icon: string | null;
  href: string | null;
  active: boolean;
  pinned: boolean;
  hidden: boolean;
  access: boolean;
}

export type ResizableSidebarMode = 'extended' | 'peek';

export interface ResizableSidebarProps extends Omit<HTMLAttributes<HTMLDivElement>, 'id'> {
  /** Stable instance id; interpolates the persisted width and layout keys. */
  id: string;
  /** Navigation entries offered by the host. */
  items?: Array<SidebarItem>;
  /** Controlled width in CSS pixels; omit for the persisted internal width. */
  width?: number | null;
  /** Width used when nothing is persisted and by reset. */
  defaultWidth?: number;
  minWidth?: number;
  maxWidth?: number;
  /** `extended` keeps the width; `peek` shows the rail and expands on hover or focus. */
  mode?: ResizableSidebarMode;
  collapsed?: boolean;
  open?: boolean;
  disabled?: boolean;
  /** A locked sidebar ignores outside-click auto collapse. */
  locked?: boolean;
  /** Collapse on an outside pointer press when expanded. */
  autoCollapse?: boolean;
  /** Forces the non-blocking persistence-failure notice. */
  storageUnavailable?: boolean;
  customizeOpen?: boolean | null;
  onWidthChange?: (width: number) => void;
  onCollapsedChange?: (collapsed: boolean) => void;
  onOpenChange?: (open: boolean) => void;
  onCustomize?: () => void;
  onCustomizeOpenChange?: (open: boolean) => void;
  onRetryStorage?: () => void;
}

interface SidebarPrefs {
  v: 1;
  order: Array<string>;
  pinned: Array<string>;
  hidden: Array<string>;
}

const DEFAULT_ITEMS: Array<SidebarItem> = [];
const DEFAULT_WIDTH = 256;
const DEFAULT_MIN = 200;
const DEFAULT_MAX = 420;
const STEP = 16;

const FOCUS =
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring focus-visible:ring-offset-[length:var(--focus-ring-offset)] focus-visible:ring-offset-surface-default';
const TARGET = 'min-h-[var(--component-field-height)] min-w-[var(--component-field-height)]';
const CONTROL = `inline-flex ${TARGET} cursor-pointer items-center justify-center gap-2 rounded-md px-2 text-body text-text-body hover:bg-surface-hover disabled:cursor-not-allowed disabled:[opacity:var(--opacity-disabled)] ${FOCUS}`;
const ITEM = `flex w-full min-w-0 cursor-pointer items-center gap-2 rounded-md px-2 text-body text-text-body hover:bg-surface-hover aria-current:bg-surface-selected aria-current:font-medium aria-current:text-text-heading ${TARGET} ${FOCUS}`;
const NOTICE =
  'flex min-w-0 flex-wrap items-center gap-2 rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised px-2 py-1 text-caption text-text-muted';
const PANEL = 'relative flex shrink-0 flex-col overflow-hidden border-e border-border-default bg-surface-raised motion-safe:transition-[width] motion-safe:duration-base motion-safe:ease-standard';

/**
 * Validate a stored sidebar layout: a versioned record of ordered, pinned and hidden ids.
 *
 * @param raw - Parsed storage value.
 * @returns Accepted preferences or null.
 */
function validatePrefs(raw: unknown): SidebarPrefs | null {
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
 * Apply stored order and flags to the host's items; unknown stored ids are ignored.
 *
 * @param items - Host items.
 * @param prefs - Stored preferences, or null.
 * @returns The resolved item list.
 */
function applyPrefs(items: Array<SidebarItem>, prefs: SidebarPrefs | null): Array<SidebarItem> {
  if (!prefs) return items;
  const byId = new Map(items.map((item) => [item.id, item]));
  const ordered: Array<SidebarItem> = [];
  for (const id of prefs.order) {
    const item = byId.get(id);
    if (item && !ordered.includes(item)) ordered.push(item);
  }
  for (const item of items) if (!ordered.includes(item)) ordered.push(item);
  return ordered.map((item) => ({
    ...item,
    pinned: prefs.pinned.includes(item.id),
    hidden: prefs.hidden.includes(item.id),
  }));
}

/**
 * Accept only safe link destinations: relative paths and http(s)/mailto/tel.
 *
 * @param href - Caller destination.
 * @returns The destination or undefined when rejected.
 */
function safeHref(href: string | null): string | undefined {
  if (!href) return undefined;
  if (/^[/#?]/.test(href)) return href;
  try {
    const url = new URL(href);
    return ['http:', 'https:', 'mailto:', 'tel:'].includes(url.protocol) ? href : undefined;
  } catch {
    return undefined;
  }
}

/**
 * §NAV-01 — the resizable main sidebar shell: a drag/keyboard width handle with a persisted width key,
 * peek and extended modes, outside-click auto collapse, an overlay frame and a customize-navigation dialog
 * that reorders, pins and hides items. Storage failures fall back to defaults and announce a notice.
 */
export const ResizableSidebar = forwardRef<HTMLDivElement, ResizableSidebarProps>(function ResizableSidebar(
  {
    id,
    items = DEFAULT_ITEMS,
    width,
    defaultWidth = DEFAULT_WIDTH,
    minWidth = DEFAULT_MIN,
    maxWidth = DEFAULT_MAX,
    mode = 'extended',
    collapsed,
    open = false,
    disabled = false,
    locked = false,
    autoCollapse = false,
    storageUnavailable = false,
    customizeOpen,
    onWidthChange,
    onCollapsedChange,
    onOpenChange,
    onCustomize,
    onCustomizeOpenChange,
    onRetryStorage,
    className,
    ...rest
  },
  ref,
) {
  const t = useTranslator('resizable-sidebar');
  const widthKey = `ui:resizable-sidebar:width:${id}`;
  const prefsKey = `ui:resizable-sidebar:customize:${id}`;
  const lo = Math.max(40, Math.min(minWidth, maxWidth));
  const hi = Math.max(lo, maxWidth);
  const clamp = useCallback((value: number) => Math.min(hi, Math.max(lo, Math.round(value))), [lo, hi]);

  const initialPrefs = useMemo(() => readPreference(prefsKey, validatePrefs), [prefsKey]);
  const initialWidth = useMemo(
    () => readPreference<number>(widthKey, (raw) => (typeof raw === 'number' && Number.isFinite(raw) ? raw : null)),
    [widthKey],
  );

  const [internalWidth, setInternalWidth] = useState<number>(() =>
    width != null ? clamp(width) : clamp(initialWidth.value ?? defaultWidth),
  );
  const [internalCollapsed, setInternalCollapsed] = useState(false);
  const [list, setList] = useState<Array<SidebarItem>>(() => applyPrefs(items, initialPrefs.value));
  const [failed, setFailed] = useState<boolean>(
    storageUnavailable || initialPrefs.failed || initialWidth.failed,
  );
  const [peeking, setPeeking] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [dialogInternal, setDialogInternal] = useState(false);
  const [draft, setDraft] = useState<Array<SidebarItem>>([]);
  const [live, setLive] = useState('');
  const rootRef = useRef<HTMLDivElement | null>(null);
  const customizeRef = useRef<HTMLButtonElement | null>(null);
  const dragStart = useRef({ x: 0, width: 0 });
  const prefsRef = useRef<SidebarPrefs | null>(initialPrefs.value);

  const shownWidth = clamp(width != null ? width : internalWidth);
  const isCollapsed = collapsed !== undefined ? collapsed : internalCollapsed;
  const collapsedNow = mode === 'peek' ? !peeking : isCollapsed;
  const openOverlay = open;
  const dialogOpen = customizeOpen !== undefined && customizeOpen !== null ? customizeOpen : dialogInternal;

  const persistWidth = useCallback(
    (next: number) => {
      const ok = writePreference(widthKey, next);
      if (!ok) setFailed(true);
    },
    [widthKey],
  );

  const persistPrefs = useCallback(
    (next: Array<SidebarItem>) => {
      const prefs: SidebarPrefs = {
        v: 1,
        order: next.map((item) => item.id),
        pinned: next.filter((item) => item.pinned).map((item) => item.id),
        hidden: next.filter((item) => item.hidden).map((item) => item.id),
      };
      prefsRef.current = prefs;
      if (!writePreference(prefsKey, prefs)) setFailed(true);
    },
    [prefsKey],
  );

  const setCollapsedValue = useCallback(
    (next: boolean) => {
      if (collapsed === undefined) setInternalCollapsed(next);
      onCollapsedChange?.(next);
    },
    [collapsed, onCollapsedChange],
  );

  const commitWidth = useCallback(
    (next: number, announce: boolean) => {
      const clamped = clamp(next);
      if (width == null) setInternalWidth(clamped);
      persistWidth(clamped);
      onWidthChange?.(clamped);
      if (announce) setLive(t('widthAnnounced', { width: clamped }));
    },
    [clamp, width, persistWidth, onWidthChange, t],
  );

  // Pointer drag on the handle; persist and announce on release.
  useEffect(() => {
    if (!dragging) return;
    const move = (event: globalThis.PointerEvent) => {
      const next = clamp(dragStart.current.width + (event.clientX - dragStart.current.x));
      if (width == null) setInternalWidth(next);
      setLive(t('widthAnnounced', { width: next }));
    };
    const up = (event: globalThis.PointerEvent) => {
      const next = clamp(dragStart.current.width + (event.clientX - dragStart.current.x));
      setDragging(false);
      commitWidth(next, true);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    return () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
    };
  }, [dragging, clamp, width, commitWidth, t]);

  // Outside interaction: peek mode closes, and auto-collapse closes an unlocked expanded rail.
  useEffect(() => {
    if (disabled) return;
    const onDown = (event: Event) => {
      const target = event.target as Node | null;
      if (!target || rootRef.current?.contains(target)) return;
      if (mode === 'peek') {
        setPeeking(false);
        return;
      }
      if (autoCollapse && !locked && !isCollapsed) setCollapsedValue(true);
    };
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      if (openOverlay) {
        onOpenChange?.(false);
        return;
      }
      if (mode === 'peek' && peeking) setPeeking(false);
    };
    document.addEventListener('pointerdown', onDown, true);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown, true);
      document.removeEventListener('keydown', onKey);
    };
  }, [disabled, mode, autoCollapse, locked, isCollapsed, setCollapsedValue, openOverlay, onOpenChange, peeking]);

  const openDialog = () => {
    setDraft(list.map((item) => ({ ...item })));
    if (customizeOpen === undefined || customizeOpen === null) setDialogInternal(true);
    onCustomize?.();
    onCustomizeOpenChange?.(true);
  };

  const closeDialog = () => {
    if (customizeOpen === undefined || customizeOpen === null) setDialogInternal(false);
    onCustomizeOpenChange?.(false);
    window.requestAnimationFrame(() => customizeRef.current?.focus({ preventScroll: true }));
  };

  const saveDialog = () => {
    setList(draft);
    persistPrefs(draft);
    setLive(t('customized'));
    closeDialog();
  };

  const resetAll = () => {
    const next = clamp(defaultWidth);
    if (width == null) setInternalWidth(next);
    setList(items);
    prefsRef.current = null;
    persistWidth(next);
    clearPreference(prefsKey);
    setFailed(false);
    onWidthChange?.(next);
    setLive(t('resetDone'));
  };

  const retryStorage = () => {
    const nextPrefs = readPreference(prefsKey, validatePrefs);
    const nextWidth = readPreference<number>(widthKey, (raw) =>
      typeof raw === 'number' && Number.isFinite(raw) ? raw : null,
    );
    onRetryStorage?.();
    if (nextPrefs.failed || nextWidth.failed) {
      setFailed(true);
      setLive(t('retryFailed'));
      return;
    }
    setFailed(false);
    setList(applyPrefs(items, nextPrefs.value));
    if (width == null) setInternalWidth(clamp(nextWidth.value ?? defaultWidth));
    setLive(t('retried'));
  };

  const onHandleKey = (event: KeyboardEvent<HTMLDivElement>) => {
    if (disabled) return;
    let next: number | null = null;
    if (event.key === 'ArrowLeft') next = shownWidth - STEP;
    else if (event.key === 'ArrowRight') next = shownWidth + STEP;
    else if (event.key === 'Home') next = lo;
    else if (event.key === 'End') next = hi;
    if (next === null) return;
    event.preventDefault();
    commitWidth(next, true);
  };

  const onHandleDown = (event: PointerEvent<HTMLDivElement>) => {
    if (disabled) return;
    event.preventDefault();
    dragStart.current = { x: event.clientX, width: shownWidth };
    setDragging(true);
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
    setDraft((previous) => previous.map((item, i) => (i === index ? { ...item, [field]: !item[field] } : item)));
  };

  const rootStates = [
    collapsedNow ? 'collapsed' : null,
    openOverlay ? 'open' : null,
    disabled ? 'disabled' : null,
  ]
    .filter(Boolean)
    .join(' ');
  const labelsVisible = mode === 'extended' ? !isCollapsed : peeking;
  const visibleItems = list.filter((item) => !item.hidden && item.access);
  const panelWidth: CSSProperties = collapsedNow
    ? { width: 'var(--component-sidebar-size-collapsed)' }
    : { width: `${shownWidth}px` };

  return (
    <div
      {...rest}
      ref={(node) => {
        rootRef.current = node;
        if (typeof ref === 'function') ref(node);
        else if (ref) ref.current = node;
      }}
      data-ui="resizable-sidebar"
      data-part="root"
      data-state={rootStates || undefined}
      role="navigation"
      aria-label={(rest['aria-label'] as string | undefined) ?? t('label')}
      className={['relative flex min-h-full w-full items-stretch', className].filter(Boolean).join(' ')}
    >
      <aside
        data-part="panel"
        style={panelWidth}
        onMouseEnter={() => {
          if (mode === 'peek') setPeeking(true);
        }}
        onMouseLeave={() => {
          if (mode === 'peek') setPeeking(false);
        }}
        onFocus={() => {
          if (mode === 'peek') setPeeking(true);
        }}
        onBlur={(event) => {
          if (mode === 'peek' && !event.currentTarget.contains(event.relatedTarget as Node | null)) setPeeking(false);
        }}
        className={[
          PANEL,
          openOverlay ? 'fixed inset-y-0 start-0 z-[var(--layer-drawer)] shadow-lg' : '',
          mode === 'peek' && peeking ? 'z-[var(--layer-popover)] shadow-lg' : '',
        ]
          .filter(Boolean)
          .join(' ')}
      >
        <div data-part="header" className="flex shrink-0 flex-wrap items-center gap-1 border-b border-border-default p-2">
          <button
            type="button"
            data-part="toggle"
            aria-label={collapsedNow ? t('expand') : t('collapse')}
            aria-expanded={!collapsedNow}
            disabled={disabled}
            onClick={() => {
              if (mode === 'peek') {
                setPeeking((was) => !was);
                return;
              }
              setCollapsedValue(!isCollapsed);
            }}
            className={CONTROL}
          >
            {collapsedNow ? (
              <PanelLeftOpen aria-hidden="true" className="size-[var(--icon-size-md)] shrink-0" />
            ) : (
              <PanelLeftClose aria-hidden="true" className="size-[var(--icon-size-md)] shrink-0" />
            )}
            <span className={labelsVisible ? '' : 'sr-only'}>{collapsedNow ? t('expand') : t('collapse')}</span>
          </button>
          <button
            ref={customizeRef}
            type="button"
            data-part="action"
            aria-label={t('customize')}
            aria-haspopup="dialog"
            aria-expanded={dialogOpen}
            disabled={disabled}
            onClick={openDialog}
            className={CONTROL}
          >
            <Settings2 aria-hidden="true" className="size-[var(--icon-size-md)] shrink-0" />
            <span className={labelsVisible ? '' : 'sr-only'}>{t('customize')}</span>
          </button>
          <button
            type="button"
            data-part="reset"
            aria-label={t('reset')}
            disabled={disabled}
            onClick={resetAll}
            className={CONTROL}
          >
            <RotateCcw aria-hidden="true" className="size-[var(--icon-size-md)] shrink-0" />
            <span className={labelsVisible ? '' : 'sr-only'}>{t('reset')}</span>
          </button>
        </div>

        <div role="status" data-part="notice" hidden={!failed} className={`${NOTICE} m-2`}>
          <span className="min-w-0 flex-1">{t('notice')}</span>
          <button
            type="button"
            data-part="retry"
            aria-label={t('retry')}
            onClick={retryStorage}
            className={`${CONTROL} shrink-0`}
          >
            {t('retry')}
          </button>
        </div>

        <nav className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto overflow-x-hidden p-2">
          {visibleItems.map((item) => {
            const href = safeHref(item.href);
            return (
              <a
                key={item.id}
                data-part="item"
                href={href}
                aria-current={item.active ? 'page' : undefined}
                aria-disabled={disabled ? true : undefined}
                title={item.label}
                tabIndex={disabled ? -1 : 0}
                onClick={(event) => {
                  if (disabled || !href) event.preventDefault();
                }}
                className={`${ITEM} ${item.pinned ? 'bg-surface-raised' : ''}`}
              >
                {item.icon ? (
                  <Icon
                    name={item.icon}
                    size="md"
                    data-part="icon"
                    aria-hidden="true"
                    className="shrink-0"
                  />
                ) : null}
                <span data-part="label" className={labelsVisible ? 'min-w-0 flex-1 truncate' : 'sr-only'}>
                  {item.label}
                </span>
              </a>
            );
          })}
        </nav>
      </aside>

      <div
        data-part="separator"
        role="separator"
        aria-orientation="vertical"
        aria-label={t('resize')}
        aria-valuenow={Math.round(shownWidth)}
        aria-valuemin={lo}
        aria-valuemax={hi}
        aria-disabled={disabled ? true : undefined}
        aria-hidden={collapsedNow && mode !== 'peek' ? true : undefined}
        hidden={collapsedNow && mode !== 'peek'}
        tabIndex={disabled || (collapsedNow && mode !== 'peek') ? -1 : 0}
        onPointerDown={onHandleDown}
        onKeyDown={onHandleKey}
        className={`relative flex w-[var(--component-field-height)] shrink-0 touch-none cursor-col-resize items-center justify-center ${FOCUS}`}
      >
        <span aria-hidden="true" className="h-full w-px bg-border-default" />
      </div>

      <span data-part="status" role="status" aria-live="polite" className="sr-only">
        {live}
      </span>

      <div
        data-part="scrim"
        hidden={!openOverlay}
        aria-hidden="true"
        onClick={() => onOpenChange?.(false)}
        className="fixed inset-0 z-[var(--layer-sticky)] bg-scrim opacity-[var(--opacity-scrim)]"
      />

      {dialogOpen ? (
        <Dialog
          open
          title={t('customizeTitle')}
          size="sm"
          confirmLabel={t('save')}
          cancelLabel={t('cancel')}
          onConfirm={saveDialog}
          onOpenChange={(next) => {
            if (!next) closeDialog();
          }}
          content={
            <div className="flex flex-col gap-2">
              {draft.map((item, index) => (
                <div
                  key={item.id}
                  className="flex min-h-[var(--component-field-height)] items-center gap-2 rounded-md border-[length:var(--border-width-hairline)] border-border-default px-2 py-1"
                >
                  <span className="min-w-0 flex-1 truncate text-body text-text-body">{item.label}</span>
                  <button
                    type="button"
                    aria-label={t('moveUp', { label: item.label })}
                    disabled={index === 0}
                    onClick={() => moveDraft(index, -1)}
                    className={CONTROL}
                  >
                    <ChevronUp aria-hidden="true" className="size-[var(--icon-size-sm)]" />
                  </button>
                  <button
                    type="button"
                    aria-label={t('moveDown', { label: item.label })}
                    disabled={index === draft.length - 1}
                    onClick={() => moveDraft(index, 1)}
                    className={CONTROL}
                  >
                    <ChevronDown aria-hidden="true" className="size-[var(--icon-size-sm)]" />
                  </button>
                  <button
                    type="button"
                    aria-label={t('pin', { label: item.label })}
                    aria-pressed={item.pinned}
                    onClick={() => toggleDraft(index, 'pinned')}
                    className={CONTROL}
                  >
                    {item.pinned ? t('unpin') : t('pinAction')}
                  </button>
                  <button
                    type="button"
                    aria-label={t('show', { label: item.label })}
                    aria-pressed={!item.hidden}
                    onClick={() => toggleDraft(index, 'hidden')}
                    className={CONTROL}
                  >
                    {item.hidden ? t('showAction') : t('hideAction')}
                  </button>
                </div>
              ))}
            </div>
          }
        />
      ) : null}

    </div>
  );
});
