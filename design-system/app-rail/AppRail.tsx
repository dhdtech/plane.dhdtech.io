/** Extended sidebar app rail: icon/label modes, drag and keyboard reorder, persisted order and pin. */
import {
  forwardRef,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type DragEvent,
  type HTMLAttributes,
  type KeyboardEvent,
} from 'react';
import { Pin, RotateCcw } from 'lucide-react';
import { Icon } from '../icon/Icon';
import { useTranslator } from '../messages';
import { clearPreference, readPreference, writePreference } from '../resizable-sidebar/preferences';

/** One rail item: destination, icon, label, active state, label visibility and host access flag. */
export interface AppRailItem {
  id: string;
  label: string;
  icon: string | null;
  href: string | null;
  active: boolean;
  labelVisible: boolean;
  access: boolean;
  pinned: boolean;
  disabled: boolean;
}

export type AppRailMode = 'icons' | 'labels';
export type AppRailAccessMode = 'hidden' | 'disabled';

export interface AppRailProps extends Omit<HTMLAttributes<HTMLElement>, 'id'> {
  /** Stable rail id; interpolates the persisted order and pin keys. */
  id: string;
  items?: Array<AppRailItem>;
  mode?: AppRailMode;
  docked?: boolean;
  pinned?: boolean;
  disabled?: boolean;
  /** How an item the host marked `access: false` renders: absent, or present and disabled. */
  accessMode?: AppRailAccessMode;
  onReorder?: (ids: Array<string>) => void;
  onPinChange?: (pinned: boolean) => void;
  onActivate?: (id: string) => void;
  onRetryStorage?: () => void;
}

const DEFAULT_ITEMS: Array<AppRailItem> = [];
const FOCUS =
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring focus-visible:ring-offset-[length:var(--focus-ring-offset)] focus-visible:ring-offset-surface-default';
const TARGET = 'min-h-[var(--component-field-height)] min-w-[var(--component-field-height)]';
const ITEM = `relative flex w-full min-w-0 cursor-pointer items-center gap-2 rounded-md px-2 text-body text-text-body hover:bg-surface-hover aria-current:bg-surface-selected aria-current:font-medium aria-current:text-text-heading data-[dragover=true]:ring-2 data-[dragover=true]:ring-focus-ring aria-disabled:cursor-not-allowed aria-disabled:[opacity:var(--opacity-disabled)] ${TARGET} ${FOCUS}`;
const CONTROL = `inline-flex ${TARGET} cursor-pointer items-center justify-center gap-2 rounded-md px-2 text-caption text-text-muted hover:bg-surface-hover disabled:cursor-not-allowed disabled:[opacity:var(--opacity-disabled)] ${FOCUS}`;
const NOTICE =
  'flex min-w-0 flex-wrap items-center gap-2 rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised px-2 py-1 text-caption text-text-muted';

/**
 * Accept only safe destinations: relative paths and http(s)/mailto/tel.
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
 * Validate a stored id list.
 *
 * @param raw - Parsed storage value.
 * @returns The string list or null.
 */
function validateIds(raw: unknown): Array<string> | null {
  return Array.isArray(raw) && raw.every((entry) => typeof entry === 'string') ? (raw as Array<string>) : null;
}

/**
 * §NAV-02 — the app rail: icon-only or icon+label, docked or undocked, with pointer drag reorder and an
 * Alt+Arrow keyboard alternative, persisted order and pin keys, and host-supplied access flags. The rail
 * never evaluates permissions: an inaccessible item is hidden or disabled exactly as `accessMode` says.
 */
export const AppRail = forwardRef<HTMLElement, AppRailProps>(function AppRail(
  {
    id,
    items = DEFAULT_ITEMS,
    mode = 'icons',
    docked = true,
    pinned,
    disabled = false,
    accessMode = 'hidden',
    onReorder,
    onPinChange,
    onActivate,
    onRetryStorage,
    className,
    ...rest
  },
  ref,
) {
  const t = useTranslator('app-rail');
  const orderKey = `ui:app-rail:order:${id}`;
  const pinnedKey = `ui:app-rail:pinned:${id}`;

  const initialOrder = useMemo(() => readPreference(orderKey, validateIds), [orderKey]);
  const initialPinned = useMemo(
    () => readPreference<boolean>(pinnedKey, (raw) => (typeof raw === 'boolean' ? raw : null)),
    [pinnedKey],
  );

  const [order, setOrder] = useState<Array<string>>(() => {
    const available = items.map((item) => item.id);
    const stored = (initialOrder.value ?? []).filter((entry) => available.includes(entry));
    return [...stored, ...available.filter((entry) => !stored.includes(entry))];
  });
  const [internalPinned, setInternalPinned] = useState<boolean>(initialPinned.value ?? false);
  const [failed, setFailed] = useState<boolean>(initialOrder.failed || initialPinned.failed);
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [overId, setOverId] = useState<string | null>(null);
  const [live, setLive] = useState('');
  const rootRef = useRef<HTMLElement | null>(null);

  const pinnedNow = pinned !== undefined ? pinned : internalPinned;
  const disabledNow = disabled;
  const ordered = useMemo(() => {
    const byId = new Map(items.map((item) => [item.id, item]));
    const listed = order.map((entry) => byId.get(entry)).filter((item): item is AppRailItem => item !== undefined);
    const missing = items.filter((item) => !order.includes(item.id));
    return [...listed, ...missing];
  }, [items, order]);
  const visible = ordered.filter((item) => item.access || accessMode === 'disabled');

  const persistOrder = useCallback(
    (ids: Array<string>) => {
      if (!writePreference(orderKey, ids)) setFailed(true);
    },
    [orderKey],
  );

  const persistPinned = useCallback(
    (value: boolean) => {
      if (!writePreference(pinnedKey, value)) setFailed(true);
    },
    [pinnedKey],
  );

  const commitOrder = useCallback(
    (next: Array<string>, movedId: string) => {
      setOrder(next);
      persistOrder(next);
      onReorder?.(next);
      const position = next.indexOf(movedId) + 1;
      const label = items.find((item) => item.id === movedId)?.label ?? movedId;
      setLive(t('orderAnnounced', { label, position }));
    },
    [persistOrder, onReorder, items, t],
  );

  const moveItem = useCallback(
    (sourceId: string, targetId: string) => {
      const visibleIds = visible.map((item) => item.id);
      const from = visibleIds.indexOf(sourceId);
      const to = visibleIds.indexOf(targetId);
      if (from < 0 || to < 0 || from === to) return;
      const nextVisible = [...visibleIds];
      const [moved] = nextVisible.splice(from, 1);
      nextVisible.splice(to, 0, moved);
      // Hidden items keep their relative slots after the visible ordering.
      const hiddenIds = order.filter((entry) => !visibleIds.includes(entry));
      commitOrder([...nextVisible, ...hiddenIds], sourceId);
    },
    [visible, order, commitOrder],
  );

  const retryStorage = () => {
    const nextOrder = readPreference(orderKey, validateIds);
    const nextPinned = readPreference<boolean>(pinnedKey, (raw) => (typeof raw === 'boolean' ? raw : null));
    onRetryStorage?.();
    if (nextOrder.failed || nextPinned.failed) {
      setFailed(true);
      setLive(t('retryFailed'));
      return;
    }
    setFailed(false);
    if (nextOrder.value) {
      const available = items.map((item) => item.id);
      const stored = nextOrder.value.filter((entry) => available.includes(entry));
      setOrder([...stored, ...available.filter((entry) => !stored.includes(entry))]);
    }
    if (nextPinned.value !== null) setInternalPinned(nextPinned.value);
    setLive(t('retried'));
  };

  const resetRail = () => {
    setOrder(items.map((item) => item.id));
    setInternalPinned(false);
    clearPreference(orderKey);
    clearPreference(pinnedKey);
    setFailed(false);
    onPinChange?.(false);
    setLive(t('resetDone'));
  };

  const togglePin = () => {
    const next = !pinnedNow;
    if (pinned === undefined) setInternalPinned(next);
    persistPinned(next);
    onPinChange?.(next);
    setLive(next ? t('pinnedAnnounce') : t('unpinnedAnnounce'));
  };

  const onKeyDown = (event: KeyboardEvent<HTMLAnchorElement>, item: AppRailItem) => {
    if (!event.altKey || disabledNow) return;
    if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
    event.preventDefault();
    const visibleIds = visible.map((entry) => entry.id);
    const index = visibleIds.indexOf(item.id);
    const targetIndex = event.key === 'ArrowUp' ? index - 1 : index + 1;
    if (index < 0 || targetIndex < 0 || targetIndex >= visibleIds.length) return;
    moveItem(item.id, visibleIds[targetIndex]);
  };

  const onDragStart = (event: DragEvent<HTMLAnchorElement>, item: AppRailItem) => {
    if (disabledNow) {
      event.preventDefault();
      return;
    }
    setDraggedId(item.id);
    setLive(t('dragStarted', { label: item.label }));
    try {
      event.dataTransfer.setData('text/plain', item.id);
      event.dataTransfer.effectAllowed = 'move';
    } catch {
      /* dataTransfer is unavailable in some environments; the pressed id is held in state */
    }
  };

  const onDrop = (event: DragEvent<HTMLAnchorElement>, target: AppRailItem) => {
    event.preventDefault();
    let source = draggedId;
    try {
      const transferred = event.dataTransfer.getData('text/plain');
      if (transferred) source = transferred;
    } catch {
      /* fall back to the dragged id held in state */
    }
    if (source && source !== target.id) moveItem(source, target.id);
    setDraggedId(null);
    setOverId(null);
  };

  const states = [
    !disabled && visible.some((item) => item.active) ? 'active' : null,
    pinnedNow ? 'pinned' : null,
    disabled ? 'disabled' : null,
  ]
    .filter(Boolean)
    .join(' ');
  const labelsShown = mode === 'labels';

  return (
    <nav
      {...rest}
      ref={(node) => {
        rootRef.current = node;
        if (typeof ref === 'function') ref(node);
        else if (ref) ref.current = node;
      }}
      data-ui="app-rail"
      data-part="root"
      data-state={states || undefined}
      role="navigation"
      aria-label={(rest['aria-label'] as string | undefined) ?? t('label')}
      className={[
        'relative flex min-h-full w-full flex-col gap-1 p-2',
        docked ? 'bg-surface-raised' : 'rounded-lg border-[length:var(--border-width-hairline)] border-border-default bg-surface-overlay shadow-md',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <div className="flex items-center justify-between gap-1">
        <button
          type="button"
          data-part="lock"
          aria-label={pinnedNow ? t('unpin') : t('pin')}
          aria-pressed={pinnedNow}
          disabled={disabled}
          onClick={togglePin}
          className={CONTROL}
        >
          <Pin aria-hidden="true" className="size-[var(--icon-size-md)] shrink-0" />
          <span>{pinnedNow ? t('unpin') : t('pin')}</span>
        </button>
        <button
          type="button"
          data-part="reset"
          aria-label={t('reset')}
          disabled={disabled}
          onClick={resetRail}
          className={CONTROL}
        >
          <RotateCcw aria-hidden="true" className="size-[var(--icon-size-md)] shrink-0" />
          <span>{t('reset')}</span>
        </button>
      </div>

      <div role="status" data-part="notice" hidden={!failed} className={NOTICE}>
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

      {visible.map((item) => {
        const inert = disabledNow || !item.access;
        const href = inert ? undefined : safeHref(item.href);
        const showLabel = labelsShown && item.labelVisible && !inert;
        return (
          <a
            key={item.id}
            data-part="item"
            data-state={[item.active ? 'active' : null, inert ? 'disabled' : null].filter(Boolean).join(' ') || undefined}
            data-dragover={overId === item.id && draggedId && draggedId !== item.id ? 'true' : undefined}
            href={href}
            draggable={!inert}
            aria-label={item.label}
            aria-current={item.active && !inert ? 'page' : undefined}
            aria-disabled={inert ? true : undefined}
            aria-keyshortcuts="Alt+ArrowUp Alt+ArrowDown"
            tabIndex={inert ? -1 : 0}
            title={showLabel ? undefined : item.label}
            onClick={(event) => {
              if (inert || !href) event.preventDefault();
              if (inert) return;
              onActivate?.(item.id);
            }}
            onKeyDown={(event) => onKeyDown(event, item)}
            onDragStart={(event) => onDragStart(event, item)}
            onDragOver={(event) => {
              if (inert || !draggedId || draggedId === item.id) return;
              event.preventDefault();
              setOverId(item.id);
            }}
            onDrop={(event) => onDrop(event, item)}
            onDragEnd={() => {
              const wasDragging = draggedId !== null;
              setDraggedId(null);
              setOverId(null);
              if (wasDragging) setLive(t('cancelled'));
            }}
            className={ITEM}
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
            <span data-part="label" className={showLabel ? 'min-w-0 flex-1 truncate' : 'sr-only'}>
              {item.label}
            </span>
            {item.pinned ? (
              <span aria-hidden="true" className="ms-auto size-[var(--icon-size-sm)] shrink-0 rounded-full bg-surface-brand" />
            ) : null}
          </a>
        );
      })}

      <span data-part="status" role="status" aria-live="polite" className="sr-only">
        {live}
      </span>
    </nav>
  );
});
