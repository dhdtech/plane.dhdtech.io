/**
 * WorkItemList — grouped planning list layout (PLAN-03).
 * Grouped rows with selection, keyboard navigation, tree move (above/below/inside), hover actions,
 * inline quick-add and add-existing, persisted group collapse, lazy rows, max-nesting peek fallback,
 * load more and a responsive mobile reflow.
 */
import { ChevronDown, ChevronRight, CornerDownRight, Eye, Plus } from 'lucide-react';
import {
  forwardRef, useCallback, useEffect, useMemo, useRef, useState,
  type DragEvent as ReactDragEvent, type FormEvent, type HTMLAttributes, type KeyboardEvent as ReactKeyboardEvent,
} from 'react';
import { translatorFor } from '../messages';

export interface WorkItemRow {
  id: string;
  label: string;
  parentId?: string | null;
  done?: boolean;
  meta?: string | null;
}

export interface WorkItemGroup {
  id: string;
  label: string;
  items: ReadonlyArray<WorkItemRow>;
  hasMore?: boolean;
}

export interface WorkItemListProps extends Omit<HTMLAttributes<HTMLDivElement>, 'id' | 'onSelect'> {
  id: string;
  groups: ReadonlyArray<WorkItemGroup>;
  selectedIds?: ReadonlyArray<string>;
  collapsedGroups?: ReadonlyArray<string>;
  maxDepth?: number;
  quickAdd?: boolean;
  addExisting?: boolean;
  existingItems?: ReadonlyArray<WorkItemRow>;
  hoverActions?: boolean;
  lazyRows?: number;
  hasMore?: boolean;
  loadingMore?: boolean;
  loadMoreError?: string | null;
  loading?: boolean;
  error?: string | null;
  readOnly?: boolean;
  label?: string | null;
  onToggleGroup?: (payload: { groupId: string; collapsed: boolean }) => void;
  onSelectionChange?: (ids: ReadonlyArray<string>) => void;
  onMove?: (payload: { itemId: string; targetId: string; position: string }) => void;
  onQuickAdd?: (payload: { groupId: string; label: string; parentId: string | null }) => void;
  onAddExisting?: (payload: { groupId: string; itemId: string }) => void;
  onLoadMore?: (payload: { groupId: string }) => void;
  onPeek?: (payload: { itemId: string }) => void;
  onRowOpen?: (payload: { itemId: string }) => void;
}

type DropPosition = 'above' | 'below' | 'inside';

const FOCUS =
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring focus-visible:ring-offset-[length:var(--focus-ring-offset)] focus-visible:ring-offset-surface-default';
const TOUCH = `inline-flex min-h-[var(--component-field-height)] min-w-[var(--component-field-height)] shrink-0 cursor-pointer items-center justify-center gap-2 rounded-sm ${FOCUS}`;

/**
 * Persist the collapsed group ids under the declared key.
 *
 * @param id - List instance id.
 * @param collapsed - Collapsed group ids.
 */
function persistCollapsed(id: string, collapsed: ReadonlyArray<string>): void {
  try { window.localStorage.setItem(`ui:work-item-list:collapsed:${id}`, JSON.stringify([...collapsed])); } catch { /* no storage */ }
}

/**
 * Read previously persisted collapsed group ids.
 *
 * @param id - List instance id.
 * @returns Stored group ids, or null.
 */
function readCollapsed(id: string): string[] | null {
  try {
    const raw = window.localStorage.getItem(`ui:work-item-list:collapsed:${id}`);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.every((x) => typeof x === 'string') ? parsed : null;
  } catch { return null; }
}

/**
 * Compute a row's nesting depth from its parent chain.
 *
 * @param items - Group rows.
 * @param id - Row id.
 * @returns Depth, root rows at 0.
 */
function depthOf(items: ReadonlyArray<WorkItemRow>, id: string): number {
  let depth = 0;
  let cursor = items.find((r) => r.id === id);
  const seen = new Set<string>();
  while (cursor?.parentId && !seen.has(cursor.parentId)) {
    seen.add(cursor.parentId);
    cursor = items.find((r) => r.id === cursor?.parentId);
    if (cursor) depth += 1;
  }
  return depth;
}

/**
 * Determine whether a row has children.
 *
 * @param items - Group rows.
 * @param id - Row id.
 * @returns True when any row names it as parent.
 */
const hasChildren = (items: ReadonlyArray<WorkItemRow>, id: string): boolean => items.some((r) => r.parentId === id);

/**
 * Determine whether any ancestor of a row is collapsed.
 *
 * @param items - Group rows.
 * @param id - Row id.
 * @param collapsedRows - Collapsed row ids.
 * @returns True when a hidden ancestor exists.
 */
function hiddenByCollapse(items: ReadonlyArray<WorkItemRow>, id: string, collapsedRows: ReadonlySet<string>): boolean {
  let cursor = items.find((r) => r.id === id);
  const seen = new Set<string>();
  while (cursor?.parentId && !seen.has(cursor.parentId)) {
    seen.add(cursor.parentId);
    if (collapsedRows.has(cursor.parentId)) return true;
    cursor = items.find((r) => r.id === cursor?.parentId);
  }
  return false;
}

export const WorkItemList = forwardRef<HTMLDivElement, WorkItemListProps>(function WorkItemList(
  {
    id, groups, selectedIds, collapsedGroups, maxDepth = 3, quickAdd = true, addExisting = true,
    existingItems = [], hoverActions = true, lazyRows = 0, hasMore = false, loadingMore = false,
    loadMoreError = null, loading = false, error = null, readOnly = false, label = null,
    onToggleGroup, onSelectionChange, onMove, onQuickAdd, onAddExisting, onLoadMore, onPeek,
    onRowOpen, className, ...rest
  },
  ref,
) {
  const t = translatorFor('work-item-list');
  const [local, setLocal] = useState<WorkItemGroup[]>(() => groups.map((g) => ({ ...g, items: [...g.items] })));
  useEffect(() => setLocal(groups.map((g) => ({ ...g, items: [...g.items] }))), [groups]);

  const [collapsed, setCollapsed] = useState<ReadonlySet<string>>(() => {
    const stored = readCollapsed(id);
    return new Set(collapsedGroups ?? stored ?? []);
  });
  useEffect(() => {
    const stored = readCollapsed(id);
    if (collapsedGroups) setCollapsed(new Set(collapsedGroups));
    else if (stored) setCollapsed(new Set(stored));
  }, [id, collapsedGroups]);

  const [collapsedRows, setCollapsedRows] = useState<ReadonlySet<string>>(() => new Set());
  const [selection, setSelection] = useState<ReadonlySet<string>>(() => new Set(selectedIds ?? []));
  useEffect(() => { if (selectedIds) setSelection(new Set(selectedIds)); }, [selectedIds]);

  const [drag, setDrag] = useState<{ itemId: string; fromGroupId: string } | null>(null);
  const [dropTarget, setDropTarget] = useState<{ itemId: string; position: DropPosition } | null>(null);
  const [quick, setQuick] = useState<{ groupId: string; parentId: string | null; label: string } | null>(null);
  const [existingFor, setExistingFor] = useState<string | null>(null);
  const [peekId, setPeekId] = useState<string | null>(null);
  const [announce, setAnnounce] = useState('');
  const [expandedLazy, setExpandedLazy] = useState(lazyRows);
  useEffect(() => setExpandedLazy(lazyRows), [lazyRows]);

  const rootRef = useRef<HTMLDivElement | null>(null);
  const rowRefs = useRef(new Map<string, HTMLButtonElement>());
  const attach = useCallback((node: HTMLDivElement | null) => {
    rootRef.current = node;
    if (typeof ref === 'function') ref(node);
    else if (ref) (ref as { current: HTMLDivElement | null }).current = node;
  }, [ref]);

  const say = (text: string): void => { setAnnounce(text); };
  const editable = !readOnly;
  const peekRow = peekId === null ? null : local.flatMap((g) => g.items).find((r) => r.id === peekId) ?? null;

  const toggleGroup = (groupId: string): void => {
    const next = new Set(collapsed);
    if (next.has(groupId)) next.delete(groupId); else next.add(groupId);
    setCollapsed(next);
    persistCollapsed(id, [...next]);
    onToggleGroup?.({ groupId, collapsed: next.has(groupId) });
  };

  const toggleSelection = (itemId: string): void => {
    if (!editable) return;
    const next = new Set(selection);
    if (next.has(itemId)) next.delete(itemId); else next.add(itemId);
    setSelection(next);
    onSelectionChange?.([...next]);
  };

  const applyTreeMove = (itemId: string, targetId: string, position: DropPosition): void => {
    if (itemId === targetId) return;
    const sourceGroup = local.find((g) => g.items.some((r) => r.id === itemId));
    const targetGroup = local.find((g) => g.items.some((r) => r.id === targetId));
    if (!sourceGroup || !targetGroup) return;
    const item = sourceGroup.items.find((r) => r.id === itemId)!;
    const target = targetGroup.items.find((r) => r.id === targetId)!;
    if (position === 'inside') {
      const targetDepth = depthOf(targetGroup.items, targetId);
      if (targetDepth + 1 > maxDepth) {
        setPeekId(targetId);
        onPeek?.({ itemId: targetId });
        say(t('maxNesting', { item: target.label }));
        return;
      }
      if (itemId === targetId || depthOf(targetGroup.items, targetId) > depthOf(sourceGroup.items, itemId)) {
        // Moving a parent inside its own descendant would make a cycle; refuse and announce.
        say(t('moveDenied', { item: item.label }));
        return;
      }
    }
    const withoutItem = sourceGroup.items.filter((r) => r.id !== itemId);
    const parentId = position === 'inside' ? targetId : (target.parentId ?? null);
    const moved: WorkItemRow = { ...item, parentId };
    const targetItems = sourceGroup.id === targetGroup.id ? withoutItem : targetGroup.items;
    const at = targetItems.findIndex((r) => r.id === targetId);
    const insertAt = position === 'above' ? at : position === 'inside' ? at + 1 : at + 1;
    const nextItems = [...targetItems];
    nextItems.splice(Math.max(0, insertAt), 0, moved);
    setLocal((prev) => prev.map((g) => {
      if (g.id === targetGroup.id && g.id === sourceGroup.id) return { ...g, items: nextItems };
      if (g.id === targetGroup.id) return { ...g, items: nextItems };
      if (g.id === sourceGroup.id) return { ...g, items: withoutItem };
      return g;
    }));
    onMove?.({ itemId, targetId, position });
    say(t('moved', { item: item.label, position }));
  };

  const positionFor = (e: ReactDragEvent<HTMLElement>): DropPosition => {
    if (e.altKey) return 'inside';
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.height <= 0) return 'below';
    const ratio = (e.clientY - rect.top) / rect.height;
    return ratio < 0.34 ? 'above' : ratio > 0.66 ? 'below' : 'inside';
  };

  const addRow = (groupId: string, row: WorkItemRow, parentId: string | null): void => {
    setLocal((prev) => prev.map((g) => {
      if (g.id !== groupId) return g;
      const items = [...g.items];
      if (parentId === null) { items.push(row); return { ...g, items }; }
      const at = items.findIndex((r) => r.id === parentId);
      const insertAt = at < 0 ? items.length : at + 1;
      items.splice(insertAt, 0, row);
      return { ...g, items };
    }));
  };

  const submitQuick = (e: FormEvent): void => {
    e.preventDefault();
    if (!quick) return;
    const text = quick.label.trim();
    if (text === '') return;
    if (quick.parentId !== null) {
      const group = local.find((g) => g.id === quick.groupId);
      const parent = group?.items.find((r) => r.id === quick.parentId);
      if (group && parent && depthOf(group.items, parent.id) >= maxDepth) {
        setPeekId(parent.id);
        onPeek?.({ itemId: parent.id });
        setQuick(null);
        say(t('maxNesting', { item: parent.label }));
        return;
      }
    }
    const row: WorkItemRow = { id: `${id}-new-${Date.now()}`, label: text, parentId: quick.parentId, meta: null };
    addRow(quick.groupId, row, quick.parentId);
    onQuickAdd?.({ groupId: quick.groupId, label: text, parentId: quick.parentId });
    setQuick(null);
    say(t('added', { item: text }));
  };

  const startChildAdd = (group: WorkItemGroup, row: WorkItemRow): void => {
    if (!editable) return;
    if (depthOf(group.items, row.id) >= maxDepth) {
      setPeekId(row.id);
      onPeek?.({ itemId: row.id });
      say(t('maxNesting', { item: row.label }));
      return;
    }
    setQuick({ groupId: group.id, parentId: row.id, label: '' });
  };

  const openRow = (row: WorkItemRow): void => { onRowOpen?.({ itemId: row.id }); };

  const onRowKey = (e: ReactKeyboardEvent<HTMLButtonElement>, row: WorkItemRow, group: WorkItemGroup, visible: WorkItemRow[]): void => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      if (e.altKey) {
        e.preventDefault();
        if (!editable) return;
        const at = visible.findIndex((r) => r.id === row.id);
        const target = visible[at + (e.key === 'ArrowDown' ? 1 : -1)];
        if (target) applyTreeMove(row.id, target.id, e.key === 'ArrowDown' ? 'below' : 'above');
        return;
      }
      e.preventDefault();
      const at = visible.findIndex((r) => r.id === row.id);
      const nextRow = visible[at + (e.key === 'ArrowDown' ? 1 : -1)];
      if (nextRow) rowRefs.current.get(nextRow.id)?.focus();
      return;
    }
    if (e.key === 'ArrowRight' && e.altKey) {
      e.preventDefault();
      if (!editable) return;
      const at = visible.findIndex((r) => r.id === row.id);
      const prev = visible[at - 1];
      if (prev) applyTreeMove(row.id, prev.id, 'inside');
      return;
    }
    if (e.key === 'ArrowLeft' && e.altKey) {
      e.preventDefault();
      if (!editable) return;
      const parent = group.items.find((r) => r.id === row.parentId);
      if (parent) applyTreeMove(row.id, parent.id, 'below');
      return;
    }
    if (e.key === ' ' || e.key === 'Space') {
      e.preventDefault();
      toggleSelection(row.id);
      return;
    }
    if (e.key === 'Enter') {
      e.preventDefault();
      openRow(row);
    }
  };

  const visibleRows = useMemo(() => {
    const map = new Map<string, WorkItemRow[]>();
    for (const g of local) {
      map.set(g.id, g.items.filter((r) => {
        if (!r.parentId) return true;
        if (!g.items.some((p) => p.id === r.parentId)) return true;
        return !hiddenByCollapse(g.items, r.id, collapsedRows);
      }));
    }
    return map;
  }, [local, collapsedRows]);

  const totalRows = local.reduce((n, g) => n + g.items.length, 0);
  const states = [
    selection.size > 0 ? 'selected' : null,
    loading ? 'loading' : null,
    totalRows === 0 && !loading ? 'empty' : null,
    error !== null ? 'error' : null,
    readOnly ? 'read-only' : null,
    loadingMore ? 'loading-more' : null,
    drag !== null ? 'drop-target' : null,
  ].filter((s): s is string => s !== null);

  return (
    <div
      {...rest}
      ref={attach}
      id={id}
      role="region"
      aria-label={label ?? t('list')}
      aria-busy={loading ? 'true' : undefined}
      aria-readonly={readOnly || undefined}
      data-ui="work-item-list"
      data-part="root"
      data-state={states.join(' ')}
      className={`flex w-full min-w-0 flex-col gap-2 rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-default p-3 text-text-body ${className ?? ''}`}
    >
      <div data-part="toolbar" role="toolbar" aria-label={t('list')} className="flex flex-wrap items-center gap-2">
        <span className="text-heading text-text-heading">{t('title')}</span>
        <span data-part="badge" className="ms-auto rounded-full bg-surface-hover px-2 text-caption tabular-nums text-text-body">{totalRows}</span>
        {hasMore && (
          <button
            type="button"
            data-part="load-more"
            disabled={loadingMore}
            onClick={() => onLoadMore?.({ groupId: '' })}
            className={`${TOUCH} rounded-md border-[length:var(--border-width-hairline)] border-border-default px-2 text-caption text-text-body ${FOCUS}`}
          >
            {loadingMore ? t('loadingMore') : t('loadMore')}
          </button>
        )}
      </div>

      {loading ? (
        <div aria-hidden="true" className="flex flex-col gap-2">
          {[0, 1, 2].map((i) => (
            <span key={i} data-part="skeleton" className="block h-[var(--component-field-height)] w-full rounded-md bg-surface-sunken opacity-[var(--opacity-surface-faint)] ds-pulse" />
          ))}
        </div>
      ) : null}

      <div className="flex flex-col gap-2">
        {local.map((group) => {
          const isCollapsed = collapsed.has(group.id);
          const rows = visibleRows.get(group.id) ?? [];
          const limited = lazyRows > 0 ? rows.slice(0, expandedLazy) : rows;
          const remaining = rows.length - limited.length;
          const candidates = existingItems.filter((x) => !group.items.some((r) => r.id === x.id));
          return (
            <section key={group.id} data-part="group" data-group-id={group.id} className="flex min-w-0 flex-col gap-1 rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised p-2">
              <div data-part="group-header" className="flex min-w-0 items-center gap-2">
                <button
                  type="button"
                  data-part="group-toggle"
                  aria-expanded={!isCollapsed}
                  aria-controls={`${id}-${group.id}-rows`}
                  onClick={() => toggleGroup(group.id)}
                  className={`${TOUCH} px-1 ${FOCUS}`}
                >
                  {isCollapsed
                    ? <ChevronRight aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)] shrink-0" />
                    : <ChevronDown aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)] shrink-0" />}
                  <span data-part="group-title" className="min-w-0 max-w-[12rem] truncate text-heading text-text-heading">{group.label}</span>
                </button>
                <span data-part="group-count" className="rounded-full bg-surface-hover px-2 text-caption tabular-nums text-text-body">{group.items.length}</span>
                <div className="ms-auto flex flex-wrap items-center gap-1">
                  {quickAdd && editable && (
                    <button
                      type="button"
                      data-part="quick-add"
                      onClick={() => setQuick({ groupId: group.id, parentId: null, label: '' })}
                      className={`${TOUCH} rounded-md border-[length:var(--border-width-hairline)] border-border-default px-2 text-caption text-text-body ${FOCUS}`}
                    >
                      <Plus aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)] shrink-0" />
                      <span>{t('quickAdd')}</span>
                    </button>
                  )}
                  {addExisting && editable && candidates.length > 0 && (
                    <button
                      type="button"
                      data-part="add-existing"
                      aria-expanded={existingFor === group.id}
                      onClick={() => setExistingFor(existingFor === group.id ? null : group.id)}
                      className={`${TOUCH} rounded-md border-[length:var(--border-width-hairline)] border-border-default px-2 text-caption text-text-body ${FOCUS}`}
                    >
                      {t('addExisting')}
                    </button>
                  )}
                </div>
              </div>

              {existingFor === group.id && (
                <select
                  data-part="add-existing-select"
                  aria-label={t('addExisting')}
                  defaultValue=""
                  onChange={(e) => {
                    const value = e.target.value;
                    if (value === '') return;
                    const existing = candidates.find((x) => x.id === value);
                    if (existing) {
                      addRow(group.id, { ...existing, parentId: null }, null);
                      onAddExisting?.({ groupId: group.id, itemId: value });
                      say(t('added', { item: existing.label }));
                    }
                    setExistingFor(null);
                  }}
                  className={`${TOUCH} w-full rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised px-2 text-caption text-text-body ${FOCUS}`}
                >
                  <option value="">{t('chooseExisting')}</option>
                  {candidates.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}
                </select>
              )}

              {!isCollapsed && (
                <ul id={`${id}-${group.id}-rows`} data-part="list" className="flex min-w-0 flex-col">
                  {limited.map((row) => {
                    const depth = depthOf(group.items, row.id);
                    const selected = selection.has(row.id);
                    const hasKids = hasChildren(group.items, row.id);
                    const rowCollapsed = collapsedRows.has(row.id);
                    const isDrop = dropTarget?.itemId === row.id;
                    return (
                      <li
                        key={row.id}
                        data-part="row"
                        data-item-id={row.id}
                        data-depth={depth}
                        data-state={[selected ? 'selected' : null, isDrop ? 'drop-target' : null].filter(Boolean).join(' ') || undefined}
                        onDragOver={(e) => {
                          if (drag === null || !editable) return;
                          e.preventDefault();
                          setDropTarget({ itemId: row.id, position: positionFor(e) });
                        }}
                        onDrop={(e) => {
                          e.preventDefault();
                          if (drag === null || !editable) return;
                          applyTreeMove(drag.itemId, row.id, dropTarget?.position ?? 'below');
                          setDrag(null);
                          setDropTarget(null);
                        }}
                        className={[
                          'group relative flex min-w-0 flex-col rounded-sm border-b-[length:var(--border-width-hairline)] border-border-default sm:flex-row sm:items-center',
                          selected ? 'bg-surface-selected' : 'bg-surface-raised hover:bg-surface-hover',
                          isDrop ? 'outline outline-[length:var(--border-width-thin)] outline-focus-ring' : '',
                        ].join(' ')}
                      >
                        {isDrop && (
                          <div
                            data-part="drop-indicator"
                            data-position={dropTarget?.position}
                            aria-hidden="true"
                            className={`pointer-events-none absolute inset-x-0 h-[var(--border-width-thin)] bg-focus-ring ${dropTarget?.position === 'above' ? 'top-0' : dropTarget?.position === 'below' ? 'bottom-0' : 'top-1/2'}`}
                          />
                        )}
                        <div className="flex min-w-0 flex-1 items-center gap-1" style={{ paddingInlineStart: `${depth * 16}px` }}>
                          {hasKids ? (
                            <button
                              type="button"
                              data-part="row-toggle"
                              aria-expanded={!rowCollapsed}
                              aria-label={rowCollapsed ? t('expandRow') : t('collapseRow')}
                              onClick={() => {
                                const next = new Set(collapsedRows);
                                if (next.has(row.id)) next.delete(row.id); else next.add(row.id);
                                setCollapsedRows(next);
                              }}
                              className={`${TOUCH} shrink-0 px-0 ${FOCUS}`}
                            >
                              {rowCollapsed
                                ? <ChevronRight aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />
                                : <ChevronDown aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />}
                            </button>
                          ) : <span className="inline-block w-[var(--component-field-height)] shrink-0" aria-hidden="true" />}
                          <input
                            type="checkbox"
                            data-part="select"
                            aria-label={t('selectRow', { item: row.label })}
                            checked={selected}
                            disabled={!editable}
                            onChange={() => toggleSelection(row.id)}
                            className={`${FOCUS} h-[var(--icon-size-md)] w-[var(--icon-size-md)] shrink-0`}
                          />
                          <button
                            type="button"
                            data-part="row-trigger"
                            ref={(node) => {
                              if (node) rowRefs.current.set(row.id, node); else rowRefs.current.delete(row.id);
                            }}
                            aria-disabled={readOnly || undefined}
                            draggable={editable}
                            onDragStart={(e) => {
                              if (!editable) { e.preventDefault(); return; }
                              setDrag({ itemId: row.id, fromGroupId: group.id });
                              try { e.dataTransfer?.setData('text/plain', row.id); e.dataTransfer.effectAllowed = 'move'; } catch { /* jsdom */ }
                            }}
                            onDragEnd={() => { setDrag(null); setDropTarget(null); }}
                            onClick={() => openRow(row)}
                            onKeyDown={(e) => onRowKey(e, row, group, limited)}
                            className={`${TOUCH} min-w-0 flex-1 justify-start truncate px-2 text-start text-body text-text-body ${row.done ? 'line-through' : ''} ${FOCUS}`}
                          >
                            {depth > 0 && <CornerDownRight aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)] shrink-0 text-text-muted" />}
                            <span data-part="row-title" className="min-w-0 flex-1 truncate">{row.label}</span>
                            {row.meta ? <span data-part="row-meta" className="shrink-0 text-caption text-text-muted">{row.meta}</span> : null}
                          </button>
                        </div>
                        {hoverActions && (
                          <div role="toolbar" data-part="row-actions" aria-label={t('rowActions')} className={`flex shrink-0 items-center gap-1 px-1 opacity-100 motion-safe:transition-opacity sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100`}>
                            {editable && (
                              <button
                                type="button"
                                data-part="row-action"
                                data-action="add-child"
                                aria-label={t('addChild', { item: row.label })}
                                onClick={() => startChildAdd(group, row)}
                                className={`${TOUCH} rounded-sm px-1 text-text-muted ${FOCUS}`}
                              >
                                {depthOf(group.items, row.id) >= maxDepth
                                  ? <Eye aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />
                                  : <Plus aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />}
                              </button>
                            )}
                          </div>
                        )}
                        {quick?.parentId === row.id && (
                          <form data-part="quick-add-form" onSubmit={submitQuick} className="flex min-w-0 flex-1 flex-wrap items-center gap-1 p-1 sm:ps-[calc(var(--component-field-height)*2)]">
                            <input
                              data-part="quick-add-input"
                              aria-label={t('newChild')}
                              value={quick.label}
                              placeholder={t('newChildPlaceholder')}
                              onChange={(e) => setQuick({ ...quick, label: e.target.value })}
                              className={`${TOUCH} min-w-0 flex-1 rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised px-2 text-body ${FOCUS}`}
                            />
                            <button type="submit" data-part="quick-add-submit" className={`${TOUCH} rounded-md bg-surface-brand px-2 text-caption text-text-on-brand ${FOCUS}`}>{t('add')}</button>
                          </form>
                        )}
                      </li>
                    );
                  })}
                  {remaining > 0 && (
                    <li data-part="row" data-lazy-more="true">
                      <button
                        type="button"
                        data-part="lazy-more"
                        onClick={() => setExpandedLazy((n) => n + (lazyRows || 10))}
                        className={`${TOUCH} w-full justify-center rounded-md border-[length:var(--border-width-hairline)] border-border-default px-2 text-caption text-text-body ${FOCUS}`}
                      >
                        {t('showMore', { count: remaining })}
                      </button>
                    </li>
                  )}
                  {rows.length === 0 && (
                    <li data-part="empty" data-text="wrap" className="break-words p-2 text-caption text-text-muted">{t('emptyGroup')}</li>
                  )}
                </ul>
              )}

              {quick?.groupId === group.id && quick.parentId === null && (
                <form data-part="quick-add-form" onSubmit={submitQuick} className="flex min-w-0 flex-wrap items-center gap-1">
                  <input
                    data-part="quick-add-input"
                    aria-label={t('newItem')}
                    value={quick.label}
                    placeholder={t('newItemPlaceholder')}
                    onChange={(e) => setQuick({ ...quick, label: e.target.value })}
                    className={`${TOUCH} min-w-0 flex-1 rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised px-2 text-body ${FOCUS}`}
                  />
                  <button type="submit" data-part="quick-add-submit" className={`${TOUCH} rounded-md bg-surface-brand px-2 text-caption text-text-on-brand ${FOCUS}`}>{t('add')}</button>
                </form>
              )}

              {group.hasMore === true && (
                <button
                  type="button"
                  data-part="load-more"
                  disabled={loadingMore}
                  onClick={() => onLoadMore?.({ groupId: group.id })}
                  className={`${TOUCH} w-full justify-center rounded-md border-[length:var(--border-width-hairline)] border-border-default px-2 text-caption text-text-body ${FOCUS}`}
                >
                  {loadingMore ? t('loadingMore') : t('loadMore')}
                </button>
              )}
            </section>
          );
        })}
      </div>

      {loadMoreError !== null && (
        <div data-part="error" role="alert" className="flex flex-wrap items-center gap-2 rounded-sm bg-surface-alert p-2 text-caption text-error">
          <span data-text="wrap" className="break-words">{loadMoreError}</span>
          {onLoadMore && (
            <button
              type="button"
              data-part="retry"
              onClick={() => onLoadMore?.({ groupId: '' })}
              className={`${TOUCH} rounded-md border-[length:var(--border-width-hairline)] border-border-default px-2 text-caption text-text-body ${FOCUS}`}
            >
              {t('retry')}
            </button>
          )}
        </div>
      )}

      {error !== null && error !== loadMoreError && (
        <div data-part="error" role="alert" data-text="wrap" className="break-words rounded-sm bg-surface-alert p-2 text-body text-error">{error}</div>
      )}

      {totalRows === 0 && !loading && (
        <div data-part="empty" data-text="wrap" className="break-words p-4 text-center text-body text-text-muted">{t('empty')}</div>
      )}

      {peekRow !== null && (
        <div data-part="peek" role="dialog" aria-modal="false" aria-label={t('peekTitle')} className="rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-overlay p-3 shadow-md">
          <div className="flex items-center justify-between gap-2">
            <span data-part="peek-title" className="text-heading text-text-heading">{t('peekTitle')}</span>
            <button
              type="button"
              data-part="peek-close"
              onClick={() => setPeekId(null)}
              className={`${TOUCH} rounded-md border-[length:var(--border-width-hairline)] border-border-default px-2 text-caption text-text-body ${FOCUS}`}
            >
              {t('close')}
            </button>
          </div>
          <p className="mt-1 break-words text-body text-text-body">{t('peekBody', { item: peekRow.label, depth: maxDepth })}</p>
        </div>
      )}

      <span data-part="status" role="status" aria-live="polite" className="sr-only">{announce}</span>
    </div>
  );
});
