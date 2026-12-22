/**
 * BaseLayout — generic shared shell for the board and list planning layouts (PLAN-01).
 * Renders grouped work items with item/group headers, controlled collapsed groups, load-more,
 * drag enablement/restrictions, group drop targets, auto-scroll, drag-over overlay and
 * cross-group item-only drops. Data comes from props; nothing fetches.
 */
import { ChevronDown, ChevronRight, LayoutGrid, List as ListIcon, Plus } from 'lucide-react';
import {
  forwardRef, useCallback, useEffect, useMemo, useRef, useState,
  type DragEvent as ReactDragEvent, type HTMLAttributes, type KeyboardEvent as ReactKeyboardEvent, type ReactNode,
} from 'react';
import { translatorFor } from '../messages';

export interface LayoutItem {
  id: string;
  label: string;
  description?: string | null;
  meta?: string | null;
}

export interface LayoutGroup {
  id: string;
  label: string;
  items: ReadonlyArray<LayoutItem>;
  collapsed?: boolean;
  disabled?: boolean;
  count?: number | null;
  hasMore?: boolean;
}

export interface BaseLayoutProps extends Omit<HTMLAttributes<HTMLDivElement>, 'id' | 'onSelect'> {
  id: string;
  groups: ReadonlyArray<LayoutGroup>;
  layout?: 'board' | 'list';
  collapsedGroups?: ReadonlyArray<string>;
  dragEnabled?: boolean;
  dragAllowed?: boolean;
  disabledGroups?: ReadonlyArray<string>;
  groupDropTargets?: boolean;
  autoScroll?: boolean;
  selectedItemId?: string | null;
  hasMore?: boolean;
  loadingMore?: boolean;
  loading?: boolean;
  error?: string | null;
  label?: string | null;
  onLayoutChange?: (layout: string) => void;
  onToggleGroup?: (payload: { groupId: string; collapsed: boolean }) => void;
  onMove?: (payload: { itemId: string; fromGroupId: string; toGroupId: string; index: number }) => void;
  onLoadMore?: (payload: { groupId: string }) => void;
  onSelect?: (itemId: string) => void;
}

const FOCUS =
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring focus-visible:ring-offset-[length:var(--focus-ring-offset)] focus-visible:ring-offset-surface-default';
const TOUCH = `inline-flex min-h-[var(--component-field-height)] min-w-[var(--component-field-height)] shrink-0 cursor-pointer items-center justify-center gap-2 rounded-md ${FOCUS}`;

interface MoveRecord {
  itemId: string;
  toGroupId: string;
  index: number;
}

/**
 * Apply recorded moves onto the host's groups for optimistic rendering.
 *
 * @param groups - Source groups.
 * @param moves - Moves applied this session.
 * @returns Groups with moved items relocated.
 */
function applyMoves(groups: ReadonlyArray<LayoutGroup>, moves: ReadonlyArray<MoveRecord>): LayoutGroup[] {
  let out = groups.map((g) => ({ ...g, items: [...g.items] }));
  for (const move of moves) {
    let item: LayoutItem | undefined;
    out = out.map((g) => {
      const at = g.items.findIndex((x) => x.id === move.itemId);
      if (at < 0) return g;
      item = g.items[at];
      return { ...g, items: g.items.filter((x) => x.id !== move.itemId) };
    });
    if (!item) continue;
    const moved = item;
    out = out.map((g) => {
      if (g.id !== move.toGroupId) return g;
      const items = [...g.items];
      items.splice(Math.max(0, Math.min(items.length, move.index)), 0, moved);
      return { ...g, items };
    });
  }
  return out;
}

export const BaseLayout = forwardRef<HTMLDivElement, BaseLayoutProps>(function BaseLayout(
  {
    id, groups, layout = 'board', collapsedGroups, dragEnabled = true, dragAllowed = true,
    disabledGroups = [], groupDropTargets = false, autoScroll = true, selectedItemId = null,
    hasMore = false, loadingMore = false, loading = false, error = null, label = null,
    onLayoutChange, onToggleGroup, onMove, onLoadMore, onSelect, className, ...rest
  },
  ref,
) {
  const t = translatorFor('base-layout');
  const [activeLayout, setActiveLayout] = useState<'board' | 'list'>(layout);
  useEffect(() => setActiveLayout(layout), [layout]);
  const [collapsed, setCollapsed] = useState<ReadonlySet<string>>(() => new Set(collapsedGroups ?? []));
  useEffect(() => setCollapsed(new Set(collapsedGroups ?? [])), [collapsedGroups]);
  const [moves, setMoves] = useState<ReadonlyArray<MoveRecord>>([]);
  useEffect(() => setMoves([]), [groups]);
  const [drag, setDrag] = useState<{ itemId: string; fromGroupId: string } | null>(null);
  const [overGroup, setOverGroup] = useState<string | null>(null);
  const [denial, setDenial] = useState<string | null>(null);
  const [announce, setAnnounce] = useState('');
  const [picked, setPicked] = useState<string | null>(selectedItemId);
  useEffect(() => setPicked(selectedItemId), [selectedItemId]);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const attach = useCallback((node: HTMLDivElement | null) => {
    rootRef.current = node;
    if (typeof ref === 'function') ref(node);
    else if (ref) (ref as { current: HTMLDivElement | null }).current = node;
  }, [ref]);

  const shown = useMemo(() => applyMoves(groups, moves), [groups, moves]);
  const disabledSet = useMemo(() => new Set([
    ...disabledGroups,
    ...groups.filter((g) => g.disabled === true).map((g) => g.id),
  ]), [disabledGroups, groups]);
  const canDrag = dragEnabled && dragAllowed && !loading;

  // Auto-scroll: a drag near the container's vertical edge scrolls the nearest scroller.
  useEffect(() => {
    if (!autoScroll || drag === null) return;
    const onOver = (e: DragEvent) => {
      const el = rootRef.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      let scroller: HTMLElement | null = el.parentElement;
      while (scroller && !['auto', 'scroll'].includes(getComputedStyle(scroller).overflowY)) scroller = scroller.parentElement;
      const target = scroller ?? (document.scrollingElement as HTMLElement | null);
      if (!target) return;
      if (e.clientY < r.top + 24) target.scrollBy(0, -8);
      else if (e.clientY > r.bottom - 24) target.scrollBy(0, 8);
    };
    window.addEventListener('dragover', onOver);
    return () => window.removeEventListener('dragover', onOver);
  }, [autoScroll, drag]);

  const say = (text: string): void => { setAnnounce(text); };

  const pickLayout = (next: 'board' | 'list'): void => {
    setActiveLayout(next);
    onLayoutChange?.(next);
  };

  const toggleGroup = (groupId: string): void => {
    const nextCollapsed = !collapsed.has(groupId);
    const next = new Set(collapsed);
    if (nextCollapsed) next.add(groupId); else next.delete(groupId);
    setCollapsed(next);
    onToggleGroup?.({ groupId, collapsed: nextCollapsed });
  };

  const land = (toGroupId: string, index: number, itemId: string, fromGroupId: string): void => {
    setDrag(null);
    setOverGroup(null);
    if (disabledSet.has(toGroupId)) {
      const labelText = groups.find((g) => g.id === toGroupId)?.label ?? toGroupId;
      setDenial(t('denied', { group: labelText }));
      say(t('denied', { group: labelText }));
      return;
    }
    setDenial(null);
    setMoves((m) => [...m, { itemId, toGroupId, index }]);
    onMove?.({ itemId, fromGroupId, toGroupId, index });
    const labelText = groups.find((g) => g.id === toGroupId)?.label ?? toGroupId;
    const item = groups.flatMap((g) => g.items).find((x) => x.id === itemId);
    say(t('moved', { item: item?.label ?? itemId, group: labelText }));
  };

  const moveByKeyboard = (item: LayoutItem, from: LayoutGroup, key: string): void => {
    if (!canDrag) return;
    const groupIndex = shown.findIndex((g) => g.id === from.id);
    const at = from.items.findIndex((x) => x.id === item.id);
    if (key === 'Alt+ArrowUp' && at > 0) {
      setMoves((m) => [...m, { itemId: item.id, toGroupId: from.id, index: at - 1 }]);
      onMove?.({ itemId: item.id, fromGroupId: from.id, toGroupId: from.id, index: at - 1 });
      say(t('reordered', { item: item.label, index: at }));
    } else if (key === 'Alt+ArrowDown' && at >= 0 && at < from.items.length - 1) {
      setMoves((m) => [...m, { itemId: item.id, toGroupId: from.id, index: at + 1 }]);
      onMove?.({ itemId: item.id, fromGroupId: from.id, toGroupId: from.id, index: at + 1 });
      say(t('reordered', { item: item.label, index: at + 2 }));
    } else if (key === 'Alt+ArrowLeft' || key === 'Alt+ArrowRight') {
      const nextIndex = groupIndex + (key === 'Alt+ArrowRight' ? 1 : -1);
      const target = shown[nextIndex];
      if (!target) return;
      if (disabledSet.has(target.id)) {
        setDenial(t('denied', { group: target.label }));
        say(t('denied', { group: target.label }));
        return;
      }
      land(target.id, target.items.length, item.id, from.id);
    }
  };

  const onItemKey = (e: ReactKeyboardEvent<HTMLButtonElement>, item: LayoutItem, from: LayoutGroup): void => {
    if (e.altKey && e.key.startsWith('Arrow')) {
      e.preventDefault();
      moveByKeyboard(item, from, `Alt+${e.key}`);
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      setPicked(item.id);
      onSelect?.(item.id);
    }
  };

  const startDrag = (e: ReactDragEvent<HTMLElement>, item: LayoutItem, from: LayoutGroup): void => {
    if (!canDrag) { e.preventDefault(); return; }
    setDrag({ itemId: item.id, fromGroupId: from.id });
    try { e.dataTransfer?.setData('text/plain', item.id); e.dataTransfer.effectAllowed = 'move'; } catch { /* jsdom */ }
  };

  const dropOnGroup = (e: ReactDragEvent<HTMLElement>, group: LayoutGroup, index: number): void => {
    e.preventDefault();
    const itemId = drag?.itemId ?? (() => { try { return e.dataTransfer?.getData('text/plain') ?? ''; } catch { return ''; } })();
    const fromGroupId = drag?.fromGroupId ?? groups.find((g) => g.items.some((x) => x.id === itemId))?.id ?? '';
    if (itemId === '') return;
    land(group.id, index, itemId, fromGroupId);
  };

  const showEmpty = shown.length === 0 || shown.every((g) => g.items.length === 0);
  const states = [
    collapsed.size > 0 ? 'collapsed' : null,
    picked !== null ? 'selected' : null,
    loading ? 'loading' : null,
    showEmpty && !loading ? 'empty' : null,
    error !== null ? 'error' : null,
    !dragEnabled || !dragAllowed || disabledSet.size > 0 ? 'disabled' : null,
    drag !== null ? 'drop-target' : null,
    loadingMore ? 'loading-more' : null,
  ].filter((s): s is string => s !== null);

  const itemNode = (item: LayoutItem, group: LayoutGroup): ReactNode => {
    const isSelected = picked === item.id;
    const disabled = disabledSet.has(group.id);
    return (
      <article
        key={item.id}
        data-part="item"
        data-item-id={item.id}
        data-state={isSelected ? 'selected' : undefined}
        draggable={canDrag && !disabled}
        onDragStart={(e) => startDrag(e, item, group)}
        onDragOver={(e) => { if (drag !== null) { e.preventDefault(); setOverGroup(group.id); } }}
        onDrop={(e) => dropOnGroup(e, group, group.items.findIndex((x) => x.id === item.id))}
        className={`flex min-w-0 flex-col gap-1 rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-card p-2 shadow-sm motion-safe:transition-colors ${isSelected ? 'bg-surface-selected ring-[length:var(--focus-ring-width)] ring-focus-ring' : ''}`}
      >
        <button
          type="button"
          data-part="item-trigger"
          aria-pressed={isSelected}
          aria-disabled={disabled || undefined}
          onClick={() => { setPicked(item.id); onSelect?.(item.id); }}
          onKeyDown={(e) => onItemKey(e, item, group)}
          className={`${TOUCH} w-full min-w-0 justify-start rounded-sm px-2 text-start text-body text-text-body ${FOCUS}`}
        >
          <span data-part="item-title" className="min-w-0 flex-1 truncate">{item.label}</span>
        </button>
        {item.description ? (
          <span data-part="item-meta" className="break-words px-2 text-caption text-text-muted">{item.description}</span>
        ) : null}
        {item.meta ? (
          <span data-part="item-meta" className="px-2 text-caption text-text-muted">{item.meta}</span>
        ) : null}
      </article>
    );
  };

  const groupNode = (group: LayoutGroup): ReactNode => {
    const isCollapsed = collapsed.has(group.id);
    const isDisabled = disabledSet.has(group.id);
    const count = group.count ?? group.items.length;
    return (
      <section
        key={group.id}
        data-part="group"
        data-group-id={group.id}
        data-state={[isDisabled ? 'disabled' : null, overGroup === group.id ? 'drop-target' : null].filter(Boolean).join(' ') || undefined}
        aria-disabled={isDisabled || undefined}
        onDragOver={(e) => {
          if (drag === null || !groupDropTargets) return;
          e.preventDefault();
          setOverGroup(group.id);
        }}
        onDragLeave={() => { if (overGroup === group.id) setOverGroup(null); }}
        onDrop={(e) => { if (groupDropTargets) dropOnGroup(e, group, group.items.length); }}
        className={[
          'flex min-w-0 flex-col gap-2 rounded-md border-[length:var(--border-width-hairline)] bg-surface-raised p-2',
          overGroup === group.id ? 'border-focus-ring bg-surface-selected' : 'border-border-default',
          activeLayout === 'board' ? 'w-[var(--component-board-lane-width)] shrink-0' : 'w-full',
        ].join(' ')}
      >
        <div data-part="group-header" className="flex min-w-0 items-center gap-2">
          <button
            type="button"
            data-part="group-toggle"
            aria-expanded={!isCollapsed}
            aria-controls={`${id}-${group.id}-body`}
            onClick={() => toggleGroup(group.id)}
            className={`${TOUCH} shrink-0 rounded-sm px-1 text-text-body ${FOCUS}`}
          >
            {isCollapsed
              ? <ChevronRight aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)] shrink-0" />
              : <ChevronDown aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)] shrink-0" />}
            <span data-part="group-title" className="min-w-0 max-w-[12rem] truncate text-heading text-text-heading">{group.label}</span>
          </button>
          <span data-part="group-count" className="ms-auto rounded-full bg-surface-hover px-2 text-caption tabular-nums text-text-body">{count}</span>
        </div>
        {!isCollapsed && (
          <div
            id={`${id}-${group.id}-body`}
            data-part="group-body"
            className={`flex min-w-0 flex-col gap-2 ${activeLayout === 'board' ? '' : 'sm:flex-row sm:flex-wrap'}`}
          >
            {group.items.map((item) => itemNode(item, group))}
            {group.items.length === 0 && (
              <div data-part="empty" data-text="wrap" className="break-words text-caption text-text-muted">{t('emptyGroup')}</div>
            )}
            {group.hasMore === true && (
              <button
                type="button"
                data-part="load-more"
                disabled={loadingMore}
                onClick={() => onLoadMore?.({ groupId: group.id })}
                className={`${TOUCH} w-full justify-center rounded-md border-[length:var(--border-width-hairline)] border-border-default px-2 text-caption text-text-body ${FOCUS}`}
              >
                <Plus aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)] shrink-0" />
                <span>{loadingMore ? t('loadingMore') : t('loadMore')}</span>
              </button>
            )}
          </div>
        )}
      </section>
    );
  };

  return (
    <div
      {...rest}
      ref={attach}
      id={id}
      role="region"
      aria-label={label ?? t('layout')}
      data-ui="base-layout"
      data-part="root"
      data-layout={activeLayout}
      data-state={states.join(' ')}
      aria-busy={loading ? 'true' : undefined}
      aria-disabled={!dragEnabled || !dragAllowed ? 'true' : undefined}
      className={`flex w-full min-w-0 flex-col gap-2 rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-default p-3 text-text-body ${className ?? ''}`}
    >
      <div data-part="toolbar" role="toolbar" aria-label={t('layout')} className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          data-part="layout-switch"
          data-layout="board"
          aria-pressed={activeLayout === 'board'}
          data-state={activeLayout === 'board' ? 'selected' : undefined}
          onClick={() => pickLayout('board')}
          className={`${TOUCH} rounded-md border-[length:var(--border-width-hairline)] border-border-default px-2 text-caption ${activeLayout === 'board' ? 'bg-surface-selected text-text-heading' : 'text-text-body'} ${FOCUS}`}
        >
          <LayoutGrid aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)] shrink-0" />
          <span>{t('board')}</span>
        </button>
        <button
          type="button"
          data-part="layout-switch"
          data-layout="list"
          aria-pressed={activeLayout === 'list'}
          data-state={activeLayout === 'list' ? 'selected' : undefined}
          onClick={() => pickLayout('list')}
          className={`${TOUCH} rounded-md border-[length:var(--border-width-hairline)] border-border-default px-2 text-caption ${activeLayout === 'list' ? 'bg-surface-selected text-text-heading' : 'text-text-body'} ${FOCUS}`}
        >
          <ListIcon aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)] shrink-0" />
          <span>{t('list')}</span>
        </button>
        {hasMore && (
          <button
            type="button"
            data-part="load-more"
            disabled={loadingMore}
            onClick={() => onLoadMore?.({ groupId: '' })}
            className={`${TOUCH} ms-auto rounded-md border-[length:var(--border-width-hairline)] border-border-default px-2 text-caption text-text-body ${FOCUS}`}
          >
            {loadingMore ? t('loadingMore') : t('loadMore')}
          </button>
        )}
      </div>

      {loading ? (
        <div aria-hidden="true" className="flex flex-wrap gap-2">
          {[0, 1, 2].map((i) => (
            <span key={i} data-part="skeleton" className="block h-[var(--component-field-height)] w-48 rounded-md bg-surface-sunken opacity-[var(--opacity-surface-faint)] ds-pulse" />
          ))}
        </div>
      ) : (
        <div className={`flex min-w-0 ${activeLayout === 'board' ? 'flex-row flex-wrap' : 'flex-col'} gap-2`}>
          {shown.map((g) => groupNode(g))}
        </div>
      )}

      {shown.length === 0 && !loading && (
        <div data-part="empty" data-text="wrap" className="break-words rounded-md border-[length:var(--border-width-hairline)] border-dashed border-border-default p-4 text-center text-body text-text-muted">
          {t('empty')}
        </div>
      )}

      {error !== null && (
        <div data-part="error" role="alert" data-text="wrap" className="break-words rounded-sm bg-surface-alert p-2 text-body text-error">
          {error}
        </div>
      )}

      {denial !== null && (
        <div data-part="denial" role="alert" data-text="wrap" className="break-words rounded-sm bg-surface-alert p-2 text-caption text-error">
          {denial}
        </div>
      )}

      {drag !== null && (
        <div data-part="drop-overlay" aria-hidden="true" className="pointer-events-none rounded-sm border-[length:var(--border-width-thin)] border-dashed border-focus-ring bg-surface-selected p-2 text-caption text-text-body">
          {t('dropHint')}
        </div>
      )}

      <span data-part="status" role="status" aria-live="polite" className="sr-only">{announce}</span>
    </div>
  );
});
