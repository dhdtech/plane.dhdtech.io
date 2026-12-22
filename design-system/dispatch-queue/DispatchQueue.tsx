/**
 * DispatchQueue hands a selected set of rows to one owner in a single act.
 */
import {
  forwardRef,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type HTMLAttributes,
  type ReactNode,
} from 'react';
import { bodyPortal } from '../core/_shared/anchored/portal';
import { translatorFor } from '../messages';
import { Button } from '../button/Button';
import { Icon } from '../icon/Icon';
import { InputSearch } from '../input-search/InputSearch';
import { PaginatedTable, type PaginatedTableHandle } from '../paginated-table/PaginatedTable';
import type { Column, DispatchTarget, FilterSpec, PageResult, Query, Selection } from '../types';

/** §66 -- a variant of §11 with an assignment column: a set of rows is handed to one owner in a single act. */
export interface DispatchQueueNarrow {
  layout?: 'card' | 'list';
  breakpoint?: string;
  labels?: boolean;
}

/** The act the panel commits: the whole set at once, never a per-row loop. `rowIds` is `null` alongside
 *  `all: true` when the set is every row the query matches -- a set larger than one page, which this
 *  component cannot name as ids and hands over as the scope the table reported. */
export interface DispatchQueueAssign {
  rowIds: Array<string> | null;
  targetId: string;
  load: number;
  all?: boolean;
  query?: Query | null;
}

/** The absence act: a target's rows moved off it in one go. */
export interface DispatchQueueReassign {
  rowIds: Array<string> | null;
  fromTargetId: string | null;
  all?: boolean;
  query?: Query | null;
}

export interface DispatchQueueProps extends Omit<HTMLAttributes<HTMLDivElement>, 'id' | 'onChange'> {
  /** The persistence key, shared with §11: page size, never a row key. */
  id: string;
  columns: Array<Column>;
  dataSource: (query: Query, signal?: AbortSignal) => Promise<PageResult>;
  /** The column that carries the owner; its cells render the assignment control. */
  assigneeKey: string;
  targets: Array<DispatchTarget>;
  /** The ratio of capacity a post-assignment load may reach before the target is at-risk. */
  loadCeiling?: number;
  allowOverload?: boolean;
  narrow?: DispatchQueueNarrow;
  /** §11's own selection, handed through unchanged. A page-scoped selection is a list of identities; an
   *  `all: true` selection is every row the query matches, which is a set this component cannot name from
   *  one page -- so the scope travels as `{ ids: null, all: true, query }` and the page resolves it. */
  onSelectionChange?: (selection: Selection) => void;
  onAssign?: (event: DispatchQueueAssign) => void;
  onReassign?: (event: DispatchQueueReassign) => void;
  onQueryChange?: (query: Query) => void;
  onRetry?: () => void;
}

type Row = Record<string, unknown>;
type Status = 'idle' | 'loading' | 'success' | 'error';

/**
 * The root's scoped motion: an ambient opacity breath (the anchored panel is `fixed` and is drawn
 * INSIDE this wrapper, so a transform here would become its containing block).
 */
const ROOT_MOTION =
  'ds-flag-breathe';
type PanelMode = 'closed' | 'assign';
/** The three acts the picker commits, each named by its own message key, never by a label written here. */
type ActLabel = 'assignSelected' | 'reassign' | 'reassignAll';
/** The set an open panel will commit: the ids the table named, or -- when the selection is `all: true` --
 *  the whole query it handed over, a set larger than one page that only the page can resolve. */
type ActSet = { rowIds: Array<string>; fromTargetId: string | null; allScope: Query | null };

/**
 * The §11 one-line rule, read by a column's header in the picker's own copy and by the card's value slot.
 * @param column - Column definition for formatting.
 * @param raw - Raw cell value.
 * @returns Formatted display string.
 */
function displayValue(column: Column, raw: unknown): string {
  if (column.formatter) {
    try {
      return column.formatter(raw) ?? '';
    } catch {
      return '';
    }
  }
  return raw === null || raw === undefined ? '' : String(raw);
}

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;
/** A date-only value is a calendar day the page named: it is never shifted by the reader's offset.
 * @param iso - ISO date string to format.
 * @returns Formatted calendar date.
 */
const day = (iso: string): string => {
  const at = new Date(DATE_ONLY.test(iso) ? `${iso}T00:00:00` : iso);
  return Number.isNaN(at.getTime()) ? iso : new Intl.DateTimeFormat('en-US', { dateStyle: 'medium' }).format(at);
};

/** A declared offset, read from the token layer so the panel's spacing lives with the rest of the system
 *  rather than in a literal here. `fallback` is the value the token carries, for a non-DOM render.
 * @param name - CSS custom property name.
 * @param fallback - Value used when the token cannot be read.
 * @returns Resolved pixel value.
 */
const tokenPx = (name: string, fallback: number): number => {
  if (typeof document === 'undefined') return fallback;
  const read = parseFloat(getComputedStyle(document.documentElement).getPropertyValue(name));
  return Number.isFinite(read) ? read : fallback;
};
/** The panel's anchor offset below its trigger -- the system's anchored-panel gap. */
const PANEL_GAP_TOKEN = '--component-nav-panel-offset';
/** The margin the panel keeps from the viewport's edge. */
const PANEL_EDGE_TOKEN = '--space-2';

export const DispatchQueue = forwardRef<HTMLDivElement, DispatchQueueProps>(function DispatchQueue(
  {
    id,
    columns,
    dataSource,
    assigneeKey,
    targets,
    loadCeiling = 1,
    allowOverload = false,
    narrow,
    onSelectionChange,
    onAssign,
    onReassign,
    onQueryChange,
    onRetry,
    className,
    ...rest
  },
  ref,
) {
  const t = useMemo(() => translatorFor('dispatch-queue'), []);
  const identityKey = columns[0]?.key ?? 'id';
  const titleColumn = columns.find((c) => c.narrow === 'title') ?? columns[0];

  // §11 owns fetch, paging, sorting, filters and selection; the queue owns assignment.
  const [status, setStatus] = useState<Status>('idle');
  const [rows, setRows] = useState<Array<Row>>([]);
  const [total, setTotal] = useState(0);
  const [filters, setFilters] = useState<Array<FilterSpec>>([]);
  const [selected, setSelected] = useState<Array<string>>([]);
  const [panel, setPanel] = useState<PanelMode>('closed');
  const [act, setAct] = useState<ActSet>({ rowIds: [], fromTargetId: null, allScope: null });
  /** The scope §11 reported when the selection is `all: true`: every row the query matches. This component
   *  cannot name that set as ids, so the acts stay offered against it and it is emitted as it arrived. */
  const [allScope, setAllScope] = useState<Query | null>(null);
  const [highlight, setHighlight] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [actLabel, setActLabel] = useState<ActLabel>('assignSelected');
  /** The row that opened the panel, when a row act did: the dialog is named by it, not by the act alone. */
  const [panelRowName, setPanelRowName] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState('');
  /** Where the panel is drawn, in viewport coordinates: set from the control that opened it. */
  const [panelPos, setPanelPos] = useState<{ top: number; left: number } | null>(null);

  const tableRef = useRef<PaginatedTableHandle | null>(null);
  const triggerRef = useRef<HTMLElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);
  // Refs carry the element the handlers used to read off event.currentTarget.
  const rowControlRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const reassignRef = useRef<HTMLButtonElement | null>(null);
  const assignRef = useRef<HTMLButtonElement | null>(null);
  const reassignAllRef = useRef<HTMLButtonElement | null>(null);
  const live = useRef({ onSelectionChange, onAssign, onReassign, onQueryChange, dataSource });
  live.current = { onSelectionChange, onAssign, onReassign, onQueryChange, dataSource };

  const rowId = useCallback((row: Row) => String(row[identityKey] ?? ''), [identityKey]);
  const rowName = useCallback((row: Row) => displayValue(titleColumn, row[titleColumn?.key ?? '']), [titleColumn]);

  /**
   * The queue's view of the page §11 fetched. It calls §11's dataSource rather than issuing a second
   * request, so the assignment column is never painted ahead of the server's answer and there is exactly
   * one fetch per query.
   */
  const pageSource = useCallback((query: Query, signal?: AbortSignal): Promise<PageResult> => {
    setStatus('loading');
    setAnnouncement('');
    return live.current
      .dataSource(query, signal)
      .then((result: PageResult) => {
        // A superseded request is neither this page's rows nor its failure.
        if (!signal?.aborted) {
          setRows((result.results ?? []) as Array<Row>);
          setTotal(result.count ?? 0);
          setStatus('success');
        }
        return result;
      })
      .catch((err: unknown) => {
        if (!signal?.aborted) setStatus('error');
        throw err;
      });
  }, []);

  const handleSelection = useCallback((selection: Selection) => {
    // all:true names the query, not ids; keep it so acts stay offered for wide sets.
    const ids = selection.ids ?? [];
    setSelected(ids);
    setAllScope(selection.all && selection.query ? selection.query : null);
    live.current.onSelectionChange?.(selection);
  }, []);

  const handleQueryChange = useCallback((query: Query) => {
    setFilters(query.filters ?? []);
    live.current.onQueryChange?.(query);
  }, []);

  const activeFilters = filters.filter((f) => columns.some((c) => c.key === f.field));
  /** The projection §66 declares: the post-assignment load against the ceiling, never a measured value. */
  const crosses = useCallback(
    (target: DispatchTarget, setSize: number) => target.load + setSize > target.capacity * loadCeiling,
    [loadCeiling],
  );

  const pickable = useCallback(
    (target: DispatchTarget, setSize: number) => target.available && (allowOverload || !crosses(target, setSize)),
    [allowOverload, crosses],
  );

  // An unavailable target that still holds rows is the Reassign-all subject.
  const absentOwner =
    targets.find((target) => !target.available && rows.some((row) => String(row[assigneeKey] ?? '') === target.id)) ?? null;

  /** The size of the set this panel will hand over: the ids it can name, or the whole filtered total. */
  const setSize = act.allScope ? total : act.rowIds.length;
  /** The acts are offered while either the table named ids or the page reported a whole-query scope. */
  const hasSet = selected.length > 0 || allScope !== null;
  const candidates = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return needle === '' ? targets : targets.filter((x) => x.name.toLowerCase().includes(needle));
  }, [search, targets]);
  const highlighted = candidates.find((x) => x.id === highlight) ?? candidates[0] ?? null;

  const owners = useMemo(() => {
    const found = new Set<string>();
    for (const key of selected) {
      const row = rows.find((r) => rowId(r) === key);
      found.add(String(row?.[assigneeKey] ?? ''));
    }
    return found;
  }, [assigneeKey, rowId, rows, selected]);

  const assignedCount = useMemo(
    () =>
      selected.filter((key) => {
        const row = rows.find((r) => rowId(r) === key);
        return String(row?.[assigneeKey] ?? '') !== '';
      }).length,
    [assigneeKey, rowId, rows, selected],
  );
  const partial = selected.length > 1 && owners.size > 1;

  const ownerOf = useCallback(
    (row: Row) => targets.find((x) => x.id === String(row[assigneeKey] ?? '')) ?? null,
    [assigneeKey, targets],
  );

  const openPanel = useCallback(
    // rowTitle names the dialog for a row act; bulk acts use the act message key.
    (el: HTMLElement | null, next: ActSet, label: ActLabel, rowTitle: string | null = null) => {
      triggerRef.current = el;
      setAct(next);
      setActLabel(label);
      setPanelRowName(rowTitle);
      setHighlight(null);
      setSearch('');
      // Place from trigger before paint so focus lands; layout effect refines size.
      const box = el?.getBoundingClientRect();
      setPanelPos(box ? { top: box.bottom + tokenPx(PANEL_GAP_TOKEN, 6), left: box.left } : null);
      setPanel('assign');
    },
    [],
  );

  // Outside pointer detaches the layer; Escape closes it and restores focus.
  useEffect(() => {
    if (panel === 'closed') return;
    const doc = document;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.stopPropagation();
      setPanel('closed');
      triggerRef.current?.focus();
    };
    const onDown = (event: MouseEvent) => {
      const node = event.target as Node;
      if (panelRef.current?.contains(node) || triggerRef.current?.contains(node)) return;
      setPanel('closed');
    };
    doc.addEventListener('keydown', onKey, true);
    doc.addEventListener('pointerdown', onDown, true);
    return () => {
      doc.removeEventListener('keydown', onKey, true);
      doc.removeEventListener('pointerdown', onDown, true);
    };
  }, [panel]);

  // focus.entry: the first target in an opened assignment panel.
  useEffect(() => {
    if (panel === 'closed') return;
    panelRef.current?.querySelector<HTMLElement>('ul button')?.focus();
  }, [panel]);

  /**
   * The panel is anchored to the control that opened it, never to the table's own corner: below that
   * control, and right-aligned to it when a left edge would run off the viewport, flipped above it when
   * it would run off the bottom. It is `fixed`, so no ancestor's `overflow` clips it and the table's own
   * scroller cannot cut it off.
   *
   * No dependency list: the panel's own size is only known after it renders, and the positioning is a
   * measurement of it. The equality guard is what makes running after every render safe.
   */
  useLayoutEffect(() => {
    if (panel === 'closed') {
      setPanelPos(null);
      return;
    }
    const trigger = triggerRef.current;
    const el = panelRef.current;
    if (!trigger || !el) return;
    const box = trigger.getBoundingClientRect();
    const size = el.getBoundingClientRect();
    const gap = tokenPx(PANEL_GAP_TOKEN, 6);
    const edge = tokenPx(PANEL_EDGE_TOKEN, 8);
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    let left = box.left;
    if (left + size.width > vw - edge) left = box.right - size.width;
    left = Math.max(edge, Math.min(left, vw - size.width - edge));
    let top = box.bottom + gap;
    if (top + size.height > vh - edge) top = Math.max(edge, box.top - size.height - gap);
    setPanelPos((prev) => (prev && prev.top === top && prev.left === left ? prev : { top, left }));
  });

  const commitAssign = useCallback(() => {
    const target = highlighted;
    if (!target || setSize === 0) return;
    // One emission for the set; a whole-query scope travels as { rowIds: null }.
    live.current.onAssign?.({
      rowIds: act.allScope ? null : act.rowIds,
      targetId: target.id,
      load: target.load + setSize,
      all: act.allScope !== null,
      query: act.allScope,
    });
    setAnnouncement(t('selected', { count: setSize }));
    setPanel('closed');
    // Clear selection and reload the table instead of painting ahead of response.
    tableRef.current?.clearSelection();
    tableRef.current?.reload();
    triggerRef.current?.focus();
  }, [act, highlighted, setSize, t]);

  const beginReassignAll = useCallback(
    (el: HTMLElement | null) => {
      if (!absentOwner) return;
      const rowIds = rows.filter((row) => String(row[assigneeKey] ?? '') === absentOwner.id).map(rowId);
      const next: ActSet = { rowIds, fromTargetId: absentOwner.id, allScope: null };
      // The absence act is named on the toolbar, before the new owner is chosen.
      live.current.onReassign?.(next);
      openPanel(el, next, 'reassignAll');
    },
    [absentOwner, assigneeKey, openPanel, rowId, rows],
  );

  const showSkeleton = status === 'idle' || status === 'loading';

  const anyAtRisk = candidates.some((x) => x.available && crosses(x, setSize) && !allowOverload);
  const anyAbsent = candidates.some((x) => !x.available);

  const frameStates = [
    showSkeleton ? 'loading' : null,
    status === 'success' && total === 0 ? 'empty' : null,
    status === 'error' ? 'error' : null,
    activeFilters.length ? 'filtered' : null,
    hasSet ? 'selected' : null,
    partial ? 'partial' : null,
    anyAtRisk ? 'at-risk' : null,
    anyAbsent ? 'disabled' : null,
  ].filter(Boolean) as Array<string>;

  /**
   * The assignment column's own cell, drawn by §11 through `renderCell`: the owner control that opens the
   * picker for that one row. Every other column is the table's own value cell, which is why this returns
   * null for them rather than a node.
   */
  const renderAssignee = useCallback(
    (column: Column, row: Row): ReactNode => {
      if (column.key !== assigneeKey) return null;
      const owner = ownerOf(row);
      const key = rowId(row);
      return (
        <Button
          ref={(node) => { rowControlRefs.current[key] = node; }}
          variant="ghost"
          size="sm"
          data-part="control"
          // Control fills row height minus 1px border (43px of 44).
          className="max-w-full cursor-pointer justify-start px-1 text-start min-h-[calc(var(--component-table-row-height)-1px)] motion-safe:transition-transform motion-safe:duration-[var(--duration-base)] ease-[var(--easing-standard)] motion-safe:active:scale-[var(--motion-press-scale)]"
          aria-haspopup="dialog"
          aria-label={owner?.name || `${column.header}: ${rowName(row)}`}
          title={owner?.name ?? ''}
          onActivate={() => openPanel(rowControlRefs.current[key], { rowIds: [key], fromTargetId: owner?.id ?? null, allScope: null }, 'assignSelected', rowName(row))}
        >
          {/* single: one line with the full name in the accessible name above. */}
          <span className="block truncate">{owner?.name ?? '—'}</span>
        </Button>
      );
    },
    [assigneeKey, openPanel, ownerOf, rowId, rowName],
  );

  /**
   * The three acts, drawn in §11's own END group beside the columns menu and the export triggers: the
   * table places them in the group it already owns, so the toolbar row is the table's and the queue adds
   * no styling of its own to it.
   */
  const toolbarActions = (
    // §11's END group does not wrap; these acts carry flex-wrap at 320px.
    <span className="flex min-w-0 flex-wrap items-center gap-2">
      <Button
        ref={assignRef}
        variant="outline"
        size="sm"
        data-part="control"
        className="min-h-[var(--component-table-row-height)] min-w-[var(--component-field-height)] cursor-pointer motion-safe:transition-transform motion-safe:duration-[var(--duration-base)] ease-[var(--easing-standard)] motion-safe:active:scale-[var(--motion-press-scale)]"
        disabled={!hasSet}
        aria-haspopup="dialog"
        onActivate={() => openPanel(assignRef.current, { rowIds: selected, fromTargetId: null, allScope }, 'assignSelected')}
      >
        <Icon name="user" size="sm" aria-hidden="true" focusable="false" />
        <span className="whitespace-nowrap">{t('assignSelected')}</span>
      </Button>
      <Button
        ref={reassignRef}
        variant="outline"
        size="sm"
        data-part="control"
        className="min-h-[var(--component-table-row-height)] min-w-[var(--component-field-height)] cursor-pointer motion-safe:transition-transform motion-safe:duration-[var(--duration-base)] ease-[var(--easing-standard)] motion-safe:active:scale-[var(--motion-press-scale)]"
        disabled={!hasSet}
        aria-haspopup="dialog"
        onActivate={() => openPanel(reassignRef.current, { rowIds: selected, fromTargetId: null, allScope }, 'reassign')}
      >
        <Icon name="arrow-left-right" size="sm" aria-hidden="true" focusable="false" />
        <span className="whitespace-nowrap">{t('reassign')}</span>
      </Button>
      {/* One act over the absent target's whole row set -- never a per-row loop. */}
      <Button
        ref={reassignAllRef}
        variant="outline"
        size="sm"
        data-part="control"
        className="min-h-[var(--component-table-row-height)] min-w-[var(--component-field-height)] cursor-pointer motion-safe:transition-transform motion-safe:duration-[var(--duration-base)] ease-[var(--easing-standard)] motion-safe:active:scale-[var(--motion-press-scale)]"
        hidden={absentOwner === null}
        aria-haspopup="dialog"
        aria-label={absentOwner ? `${t('reassignAll')} — ${absentOwner.name}` : t('reassignAll')}
        onActivate={() => beginReassignAll(reassignAllRef.current)}
      >
        <Icon name="clock" size="sm" aria-hidden="true" focusable="false" />
        <span className="whitespace-nowrap">{t('reassignAll')}</span>
      </Button>
      <span
        key={selected.length || total}
        data-part="badge"
        className="inline-flex min-h-[var(--component-table-row-height)] items-center rounded-[var(--component-badge-radius)] bg-surface-hover px-3 whitespace-nowrap text-caption text-text-body ds-flag-pop"
        hidden={!hasSet}
      >
        {t('selected', { count: selected.length || total })}
      </span>
    </span>
  );

  const absentTarget = highlighted && !highlighted.available ? highlighted : absentOwner;
  const absentDate = absentTarget?.absentUntil ?? null;

  const panelNode = (
    // Re-key on open state so the travel replays each time the panel opens.
    <div
      key={panel}
      ref={panelRef}
      data-part="panel"
      role="dialog"
      // Dialog labelled by row name or act key in the sr-only span; not modal.
      aria-labelledby={`${id}-panel-name`}
      hidden={panel === 'closed'}
      // Fixed from trigger, hidden for the first measurement render, to avoid clipping.
      style={panelPos ? { top: panelPos.top, left: panelPos.left } : { top: 0, left: 0, visibility: 'hidden' }}
      className="fixed z-[var(--layer-popover)] flex w-[min(100vw-1rem,var(--component-popover-width-max))] flex-col gap-3 rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-[var(--component-panel-bg)] p-3 shadow-lg ds-menu-drop"
    >
      <span id={`${id}-panel-name`} className="sr-only">
        {panelRowName ? `${titleColumn?.header ?? ''}: ${panelRowName}` : t(actLabel)}
      </span>
      <div className="flex flex-col gap-1">
        <span data-part="target-name" className="block truncate text-caption font-semibold text-text-heading" title={highlighted?.name ?? ''}>
          {highlighted?.name ?? ''}
        </span>
        <span className="flex flex-wrap items-center gap-2">
          <span data-part="count" className="whitespace-nowrap text-caption text-text-body">
            {t('willReceive', { count: setSize })}
          </span>
          <span data-part="load" className="whitespace-nowrap text-caption text-text-muted">
            {/* allowOverload states the load the act will produce before commit. */}
            {highlighted ? `${highlighted.load + (allowOverload ? setSize : 0)} / ${highlighted.capacity}` : ''}
          </span>
        </span>
        {/* Absence is supplied by the page; the queue never infers it. */}
        <p data-part="absent-reason" className="whitespace-normal break-words text-caption text-warning" hidden={absentTarget === null}>
          {absentTarget ? t('absentUntil', { date: absentDate ? day(absentDate) : '' }) : ''}
        </p>
        <time data-part="return-date" dateTime={absentDate ?? undefined} className="whitespace-nowrap text-caption text-text-muted" hidden={absentDate === null}>
          {absentDate ? day(absentDate) : ''}
        </time>
      </div>

      {/* §InputSearch owns the box, magnifier and clear control for this field. */}
      <InputSearch
        className="w-full"
        label={t('search')}
        placeholder={t('search')}
        value={search}
        onSearch={setSearch}
      />
      <ul className="flex max-h-[50vh] flex-col gap-2 overflow-y-auto overscroll-contain">
        {candidates.map((target, index) => {
          const atRisk = crosses(target, setSize);
          return (
            <li key={target.id} className="ds-node-enter" style={{ '--i': Math.min(index, 8) } as Record<string, number>}>
              <Button
                bare
                type="button"
                data-part="control"
                data-state={!target.available ? 'disabled' : atRisk ? 'at-risk' : undefined}
                disabled={!pickable(target, setSize)}
                aria-pressed={highlighted?.id === target.id}
                aria-describedby={`${id}-target-${target.id}-status`}
                className="flex w-full cursor-pointer flex-col gap-1 rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised p-2 text-start focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring focus-visible:ring-offset-[length:var(--focus-ring-offset)] focus-visible:ring-offset-surface-default disabled:cursor-not-allowed disabled:opacity-[var(--opacity-disabled)]"
                onFocus={() => setHighlight(target.id)}
                onClick={() => setHighlight(target.id)}
              >
                <span className="flex items-center justify-between gap-2">
                  <span data-part="candidate-name" className="block truncate text-caption text-text-body" title={target.name}>
                    {target.name}
                  </span>
                  <span data-part="candidate-load" className="whitespace-nowrap text-caption text-text-muted">
                    {`${target.load} / ${target.capacity}`}
                  </span>
                </span>
                <span
                  data-part="capacity-bar"
                  className="h-[var(--component-capacity-bar-height)] w-full overflow-hidden rounded-sm bg-surface-mask"
                >
                  <span
                    // Hatch uses surface-raised, not the fill token, to stay visible.
                    className={`block h-full w-full [transform-origin:var(--origin-inline-start)] motion-safe:transition-transform motion-safe:duration-[var(--duration-slow)] ease-[var(--easing-standard)] ${
                      atRisk
                        ? 'bg-state-at-risk [background-image:repeating-linear-gradient(45deg,transparent_0_3px,var(--color-surface-raised)_3px_6px)]'
                        : 'bg-surface-brand'
                    }`}
                    style={{ transform: `scaleX(${Math.min(1, target.load / Math.max(1, target.capacity))})` }}
                  />
                </span>
                <span className="flex flex-wrap items-center gap-2">
                  {atRisk && target.available ? (
                    <span data-part="badge" className="rounded-[var(--component-badge-radius)] bg-surface-alert px-2 whitespace-nowrap text-caption text-state-at-risk-ink">
                      {t('overCapacity')}
                    </span>
                  ) : null}
                  <span id={`${id}-target-${target.id}-status`} className="whitespace-normal break-words text-caption text-text-muted">
                    {target.available
                      ? ''
                      : t('absentUntil', { date: target.absentUntil ? day(target.absentUntil) : '' })}
                  </span>
                </span>
              </Button>
            </li>
          );
        })}
      </ul>
      <div className="flex flex-wrap justify-end gap-2">
        {/* One control for the act; Escape and outside pointer are its cancel. */}
        <Button
          variant="primary"
          size="sm"
          data-part="control"
          className="min-h-[var(--component-table-row-height)] min-w-[var(--component-field-height)] cursor-pointer motion-safe:transition-transform motion-safe:duration-[var(--duration-base)] ease-[var(--easing-standard)] motion-safe:active:scale-[var(--motion-press-scale)]"
          disabled={!highlighted || setSize === 0 || !pickable(highlighted, setSize)}
          onActivate={commitAssign}
        >
          {t(actLabel)}
        </Button>
      </div>
    </div>
  );

  return (
    <div
      {...rest}
      ref={ref}
      data-ui="dispatch-queue"
      data-part="root"
      data-state={frameStates.length ? frameStates.join(' ') : undefined}
      aria-busy={showSkeleton || undefined}
      className={`w-full text-text-body ${className ?? ''}`}
    >
      {/* §11 draws the frame; the queue adds the assignment column and acts. */}
      <PaginatedTable
        ref={tableRef}
        id={id}
        columns={columns}
        dataSource={pageSource}
        rowKey={identityKey}
        selectable
        narrow={narrow}
        renderCell={renderAssignee}
        toolbarActions={toolbarActions}
        onSelectionChange={handleSelection}
        onQueryChange={handleQueryChange}
        onRetry={onRetry}
        emptyIcon="inbox"
        emptyTitle="Nothing to assign"
        emptyDescription="Items appear here when they are ready to assign."
      />

      {bodyPortal(panelNode)}

      <div data-part="summary" className="pt-2" hidden={!hasSet}>
        <span className="whitespace-nowrap text-caption text-text-body">
          {t('counts', { assigned: assignedCount, unassigned: selected.length - assignedCount })}
        </span>
      </div>

      {/* The live region has no declared part; page-indicator is in the band. */}
      <span role="status" aria-live="polite" className="sr-only">
        {announcement}
      </span>
    </div>
  );
});
