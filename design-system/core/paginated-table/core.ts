/**
 * Paginated-table core (§11): query, fetch lifecycle, selection, column visibility, pager, totals, narrow
 * frame. Pure: the binding runs dataSource on '$fetch', dispatches 'loaded'/'failed' with the same seq,
 * and reads storage.
 */
import { CONTRACT_VERSION, fetchDone, fetchFail, fetchInit, fetchStart, hostStates, step, storageKey, type Core, type Emit, type Env, type Fetch, type Host, type PartAttrs, type Step } from '../_kit/core';
import { formatNumber } from '../_shared/locale/core';
import { isPhone } from '../_shared/phone-sheet/core';

const MESSAGES = {"range": "Displaying {from}–{to} of {total} rows", "pageIndicator": "Page {page} of {pages}", "pageIndicatorShort": "{page} / {pages}", "rowsPerPage": "Rows per page", "goTo": "Go to page", "previous": "Previous", "next": "Next", "more": "More", "allRowsLoaded": "All {total} rows loaded", "selectAllMatching": "Select all {total} rows", "selectAllPage": "Select all {count} rows on this page", "selectionCleared": "Selection cleared", "total": "Total", "columns": "Columns", "filterTitle": "Filter {column}", "apply": "Apply", "clear": "Clear", "sort": "Sort by", "filter": "Filter", "noResults": "No results", "clearFilters": "Clear filters", "retry": "Retry", "loadingMore": "Loading more…", "rowActions": "Row actions", "export": "Export", "exportPdf": "Export PDF", "exportCsv": "Export CSV", "from": "From", "to": "To"} as const;

// multiSelect is a closed-vocabulary column kind the public Column already carried.
export type FilterType = 'text' | 'money' | 'moneyRange' | 'percentage' | 'percentageRange' | 'number' | 'numberRange' | 'date' | 'dateRange' | 'datetime' | 'datetimeRange' | 'select' | 'multiSelect';
export type ColumnText = 'whole' | 'single' | 'wrap' | `clamp:${number}`;
export interface ColumnAggregate { op: 'sum' | 'avg' | 'min' | 'max' | 'count' | 'countDistinct' | 'median' | 'stddev'; precision: number | null; label: string | null; formatter?: ((v: number | null, c: Column) => string | null) | null }
// options is the declared vocabulary of a select / multiSelect column.
export interface ColumnTruncate { desktop?: number | 'none' | null; min?: number | null; mobile?: number | 'none' | null }
export interface Column { key: string; header: string; sortable?: boolean; filterable?: boolean; filterType?: FilterType; options?: readonly string[]; width?: number | string | null; align?: 'left' | 'right' | 'center'; formatter?: ((raw: unknown) => string | null) | null; aggregate?: ColumnAggregate | null; hiddenByDefault?: boolean; text?: ColumnText; narrow?: 'title' | 'value' | 'inline' | 'hidden'; truncate?: ColumnTruncate | null }
export interface SortSpec { field: string; dir: 'asc' | 'desc' }
export interface FilterSpec { field: string; op: string; value?: unknown }
/** The request a dataSource receives. The totals band is the table's own, so no aggregation travels here. */
export interface Query { page: number; pageSize: number; sort: SortSpec | null; filters: readonly FilterSpec[] }
/** Django REST Framework's paginated envelope, and nothing else. */
export interface PageResult { count: number; next: string | null; previous: string | null; results: readonly Record<string, unknown>[] }
export interface Selection { ids: readonly string[] | null; all: boolean; query: Query | null }
export interface RowAction { id: string; label: string; icon: string | null }
export interface PTProps extends Host {
  id: string; columns: readonly Column[]; rowKey?: string; pageSizeOptions?: readonly number[]; columnsVersion?: number; staleRows?: 'replace' | 'dim';
  narrow?: { layout?: 'card' | 'list'; breakpoint?: string; labels?: boolean } | null; selectable?: boolean; rowActions?: readonly RowAction[] | null; mode?: 'paged' | 'infinite';
  /** `server` pages, sorts and filters through dataSource; `local` takes every row once and does the same work in memory, with no pager. */
  tableAction?: 'server' | 'local';
  // passed by the binding (breakpointPx: the resolved narrow.breakpoint token)
  locale: string; viewportWidth?: number | undefined; breakpointPx?: number | undefined;
}
export type Focus = { kind: 'header'; key: string } | { kind: 'row'; id: string } | null;
export interface PTState {
  query: Query; fetch: Fetch<Query, PageResult>; rows: readonly Record<string, unknown>[]; visible: readonly string[];
  selection: Selection; focus: Focus; filterPanel: string | null; pagerSheet: boolean; announce: 'selectionCleared' | null;
}
export type PTAction =
  | { type: 'load' } | { type: 'reload' } | { type: 'loaded'; seq: number; result: PageResult } | { type: 'failed'; seq: number; error: string }
  | { type: 'sort'; field: string } | { type: 'filter'; filters: readonly FilterSpec[] } | { type: 'page'; page: number } | { type: 'pageSize'; pageSize: number }
  | { type: 'loadMore' } | { type: 'toggleRow'; id: string } | { type: 'toggleAll' } | { type: 'selectAllMatching' } | { type: 'toggleColumn'; key: string }
  | { type: 'rowAction'; action: string; rowId: string } | { type: 'export' } | { type: 'focus'; focus: Focus }
  | { type: 'openFilter'; field: string } | { type: 'closeFilter' } | { type: 'openPagerSheet' } | { type: 'closePagerSheet' };

const DECLARED = ['loading', 'empty', 'error', 'sorted-asc', 'sorted-desc', 'filtered', 'loading-more', 'end', 'selected'] as const;
const KEYS = ['ui:table:columns:<table id>', 'ui:table:pageSize:<table id>'] as const;
const WHOLE: readonly FilterType[] = ['money', 'moneyRange', 'number', 'numberRange', 'percentage', 'percentageRange', 'date', 'dateRange', 'datetime', 'datetimeRange'];
const RIGHT: readonly FilterType[] = ['money', 'moneyRange', 'number', 'numberRange', 'percentage', 'percentageRange'];

/** Resolves a column's text mode from its declaration and filter type.
 *
 * @param c - Column definition.
 * @returns The effective column text mode.
 */
export const defaultText = (c: Column): ColumnText => c.text ?? (WHOLE.includes(c.filterType ?? 'text') ? 'whole' : 'single');
/** Resolves a column's alignment from its declaration and filter type.
 *
 * @param c - Column definition.
 * @returns The effective column alignment.
 */
export const defaultAlign = (c: Column): 'left' | 'right' | 'center' => c.align ?? (RIGHT.includes(c.filterType ?? 'text') ? 'right' : 'left');
/** Formats a cell value from a row with the column formatter or string conversion.
 *
 * @param c - Column definition.
 * @param row - Row record being rendered.
 * @returns The formatted cell text.
 */
export const formatCell = (c: Column, row: Readonly<Record<string, unknown>>): string => {
  const raw = row[c.key];
  if (c.formatter) return c.formatter(raw) ?? '';
  return raw === null || raw === undefined ? '' : String(raw);
};
/** aggregate.formatter -> the column formatter (sum/avg/min/max/median) -> a locale number; count ops are locale integers; null is an em dash.
 *
 * @param c - Column definition carrying the aggregate.
 * @param value - Aggregated numeric value, or null.
 * @param locale - Locale used for number formatting.
 * @returns The formatted total text.
 */
export function formatTotal(c: Column, value: number | null, locale: string): string {
  const a = c.aggregate;
  if (a?.formatter) { const s = a.formatter(value, c); if (s !== null) return s; }
  if (value === null) return '—';
  if (a && (a.op === 'count' || a.op === 'countDistinct')) return formatNumber(value, locale, 0);
  if (c.formatter && a && ['sum', 'avg', 'min', 'max', 'median'].includes(a.op)) { const s = c.formatter(value); if (s !== null) return s; }
  return formatNumber(value, locale, a?.precision ?? 0);
}
/** Returns the total page count for a row total and page size.
 *
 * @param total - Total number of rows.
 * @param pageSize - Rows per page.
 * @returns At least one page.
 */
export const pageCount = (total: number, pageSize: number): number => Math.max(1, Math.ceil(total / pageSize));
/** Computes the inclusive row range displayed for a query.
 *
 * @param q - Current query.
 * @param total - Total number of rows.
 * @returns Range boundaries and total rows.
 */
export function rangeOf(q: Query, total: number): { from: number; to: number; total: number } {
  if (total === 0) return { from: 0, to: 0, total: 0 };
  const from = (q.page - 1) * q.pageSize + 1;
  return { from, to: Math.min(total, from + q.pageSize - 1), total };
}
/** One of the eight ops over one column's raw values. `count` counts the non-null values and
 *  `countDistinct` the distinct non-null ones; an all-null column is null for every op, never 0.
 *  @param op - Aggregation operation to apply.
 *  @param values - Raw column values.
 *  @returns Aggregated number, or null when no numeric values apply. */
export function aggregateValue(op: ColumnAggregate['op'], values: readonly unknown[]): number | null {
  if (op === 'count') return values.filter((v) => v !== null && v !== undefined).length;
  if (op === 'countDistinct') return new Set(values.filter((v) => v !== null && v !== undefined)).size;
  const xs = values.filter((v): v is number => typeof v === 'number' && Number.isFinite(v)).sort((a, b) => a - b);
  if (!xs.length) return null;
  const sum = xs.reduce((a, b) => a + b, 0);
  const avg = sum / xs.length;
  const mid = Math.floor(xs.length / 2);
  switch (op) {
    case 'sum': return sum;
    case 'avg': return avg;
    case 'min': return xs[0]!;
    case 'max': return xs[xs.length - 1]!;
    case 'median': return xs.length % 2 ? xs[mid]! : (xs[mid - 1]! + xs[mid]!) / 2;
    case 'stddev': return Math.sqrt(xs.reduce((a, x) => a + (x - avg) ** 2, 0) / xs.length);
  }
}

/** Returns the property key identifying each row.
 *
 * @param p - Table props.
 * @returns The resolved row key name.
 */
export const rowKeyOf = (p: PTProps): string => p.rowKey ?? p.columns[0]?.key ?? '';
/** Returns the stable row id for a row record.
 *
 * @param p - Table props.
 * @param row - Row record.
 * @returns The string row identifier.
 */
export const rowIdOf = (p: PTProps, row: Readonly<Record<string, unknown>>): string => String(row[rowKeyOf(p)]);
/** Returns whether the table uses paged mode.
 *
 * @param p - Table props.
 * @returns True for paged mode.
 */
export const isPaged = (p: PTProps): boolean => (p.mode ?? 'paged') === 'paged';
/** Returns whether the table operates on local in-memory rows.
 *
 * @param p - Table props.
 * @returns True for local table action.
 */
export const isLocal = (p: PTProps): boolean => p.tableAction === 'local';
/** The pager exists for the server alone: a table holding every row has no page to move to and no page size to pick.
 *
 * @param p - Table props.
 * @returns Whether the table renders a pager.
 */
export const hasPager = (p: PTProps): boolean => isPaged(p) && !isLocal(p);
/** Returns whether the table should render its phone frame.
 *
 * @param p - Table props.
 * @returns True when viewport is at the phone breakpoint.
 */
export const phoneFrame = (p: PTProps): boolean =>
  p.viewportWidth !== undefined && p.breakpointPx !== undefined && isPhone(p.viewportWidth, p.breakpointPx);
/** Returns the initial page size for a table.
 *
 * @param p - Table props.
 * @returns The first declared page size option or ten.
 */
const defaultPageSize = (p: PTProps): number => p.pageSizeOptions?.[0] ?? 10;
/** Finds a column definition by key.
 *
 * @param p - Table props.
 * @param key - Column key.
 * @returns The matching column, or undefined.
 */
const colOf = (p: PTProps, key: string): Column | undefined => p.columns.find((c) => c.key === key);

/** The narrow frame, driven only by each column's `narrow` field: one title, inline values beside it, the rest as label/value pairs.
 *
 * @param p - Table props.
 * @param visible - Visible column keys.
 * @returns Title key, inline keys and labelled field descriptors.
 */
export function cardLayout(p: PTProps, visible: readonly string[]): { title: string | null; inline: string[]; fields: { key: string; label: string | null }[] } {
  const cols = visible.map((k) => colOf(p, k)).filter((c): c is Column => c !== undefined && c.narrow !== 'hidden');
  const title = (cols.find((c) => c.narrow === 'title') ?? cols[0])?.key ?? null;
  const labels = p.narrow?.labels ?? true;
  return {
    title,
    inline: cols.filter((c) => c.key !== title && c.narrow === 'inline').map((c) => c.key),
    fields: cols.filter((c) => c.key !== title && c.narrow !== 'inline').map((c) => ({ key: c.key, label: labels ? c.header : null })),
  };
}

const EMPTY: Selection = { ids: [], all: false, query: null };
/** Returns whether a selection has any selected rows.
 *
 * @param s - Selection state.
 * @returns True when rows or all-match are selected.
 */
export const hadSelection = (s: Selection): boolean => s.all || (s.ids?.length ?? 0) > 0;
/** Returns whether a row id is selected.
 *
 * @param s - Selection state.
 * @param id - Row identifier.
 * @returns True when the row is selected.
 */
export const isSelected = (s: Selection, id: string): boolean => s.all || (s.ids ?? []).includes(id);
/** Updates selection state and emits the selection change event.
 *
 * @param s - Current table state.
 * @param selection - Next selection state.
 * @returns The next table state step.
 */
const select = (s: PTState, selection: Selection): Step<PTState> => step({ ...s, selection }, { name: 'onSelectionChange', payload: selection });

/** Issue `query` as a new request that notifies the page (onQueryChange then $fetch).
 *
 * @param s - Current table state.
 * @param query - Query to issue.
 * @param before - Events emitted before the query change.
 * @returns The next table state step.
 */
function issue(s: PTState, query: Query, before: readonly Emit[] = []): Step<PTState> {
  const f = fetchStart(s.fetch, query);
  return step({ ...s, query, fetch: f.fetch }, ...before, { name: 'onQueryChange', payload: query }, f.emit);
}
/** A sort / filter / page-size / aggregation change: page 1; infinite restarts its rows. Only sort and filter
 *  (`clears`) clear a non-empty selection, and the clear is announced (decision 7).
 *  @param s - Current table state.
 *  @param p - Table props.
 *  @param patch - Query fields to patch.
 *  @param clears - Whether the change clears selection.
 *  @returns The next table state step. */
function requery(s: PTState, p: PTProps, patch: Partial<Query>, clears: boolean): Step<PTState> {
  const clear = clears && hadSelection(s.selection);
  const next = { ...s, rows: isPaged(p) ? s.rows : [], selection: clear ? EMPTY : s.selection, announce: clear ? 'selectionCleared' as const : s.announce };
  const before: Emit[] = clear ? [{ name: 'onSelectionChange', payload: EMPTY }, { name: '$announce', payload: 'selectionCleared' }] : [];
  // Local mode patches in-memory rows; nothing is fetched.
  if (isLocal(p)) { const query = { ...s.query, ...patch, page: 1 }; return step({ ...next, query }, ...before, { name: 'onQueryChange', payload: query }); }
  return issue(next, { ...s.query, ...patch, page: 1 }, before);
}
/** A field carries at most one active filter: the last one given for a field wins.
 *
 * @param fs - Filter specifications.
 * @returns Filters with one entry per field.
 */
const oneFilterPerField = (fs: readonly FilterSpec[]): FilterSpec[] =>
  fs.filter((f, i) => !fs.slice(i + 1).some((g) => g.field === f.field));
/** Returns the row ids on the current page.
 *
 * @param s - Current table state.
 * @param p - Table props.
 * @returns Row identifiers in display order.
 */
const pageIds = (s: PTState, p: PTProps): string[] => s.rows.map((r) => rowIdOf(p, r));

/** Builds the initial table state from the props.
 *
 * @param p - Table props.
 * @returns Initial table state.
 */
export function tableInit(p: PTProps): PTState {
  if (p.selectable && !p.rowKey) throw new Error(`paginated-table ${p.id}: a selectable table needs rowKey`);
  if (isLocal(p) && p.mode !== undefined) throw new Error(`paginated-table ${p.id}: tableAction 'local' and mode are exclusive: a table holding every row has no page for mode to drive`);
  if (p.columns.filter((c) => c.narrow === 'title').length > 1) throw new Error(`paginated-table ${p.id}: exactly one column may be narrow 'title'`);
  const visible = p.columns.filter((c) => !c.hiddenByDefault || c.key === rowKeyOf(p)).map((c) => c.key);
  return {
    query: { page: 1, pageSize: defaultPageSize(p), sort: null, filters: [] },
    fetch: fetchInit(), rows: [], visible, selection: EMPTY, focus: null, filterPanel: null, pagerSheet: false, announce: null,
  };
}

/** Reduces a table action into the next state.
 *
 * @param s - Current table state.
 * @param a - Action to apply.
 * @param p - Table props.
 * @returns The next table state step.
 */
export function tableReduce(s: PTState, a: PTAction, p: PTProps): Step<PTState> {
  const result = s.fetch.result;
  switch (a.type) {
    case 'load': return issue(s, s.query);
    // also the error state's Retry
    case 'reload': { const f = fetchStart(s.fetch, s.query); return step({ ...s, fetch: f.fetch }, f.emit); }
    case 'loaded': {
      // an older response never overwrites a newer one
      if (a.seq !== s.fetch.seq) return step(s);
      const keep = isPaged(p) ? [] : s.rows.slice(0, (s.query.page - 1) * s.query.pageSize);
      return step({ ...s, fetch: fetchDone(s.fetch, a.seq, a.result), rows: [...keep, ...a.result.results], announce: null });
    }
    case 'failed': return step({ ...s, fetch: fetchFail(s.fetch, a.seq, a.error) });
    case 'sort': {
      if (!colOf(p, a.field)?.sortable) return step(s);
      const cur = s.query.sort;
      const sort: SortSpec | null = cur?.field !== a.field ? { field: a.field, dir: 'asc' } : cur.dir === 'asc' ? { field: a.field, dir: 'desc' } : null;
      return requery(s, p, { sort }, true);
    }
    case 'filter': return requery({ ...s, filterPanel: null }, p, { filters: oneFilterPerField(a.filters) }, true);
    case 'page': {
      if (!hasPager(p)) return step(s);
      const page = Math.min(pageCount(result?.count ?? 0, s.query.pageSize), Math.max(1, Math.trunc(a.page)));
      return page === s.query.page ? step(s) : issue({ ...s, pagerSheet: false }, { ...s.query, page });
    }
    case 'pageSize': {
      if (!hasPager(p) || !(p.pageSizeOptions ?? [defaultPageSize(p)]).includes(a.pageSize) || a.pageSize === s.query.pageSize) return step(s);
      return requery({ ...s, pagerSheet: false }, p, { pageSize: a.pageSize }, false);
    }
    case 'loadMore': {
      if (isPaged(p) || s.fetch.loading || s.fetch.error || !result || s.rows.length >= result.count) return step(s);
      const query = { ...s.query, page: s.query.page + 1 };
      const f = fetchStart(s.fetch, query);
      return step({ ...s, query, fetch: f.fetch }, f.emit);
    }
    case 'toggleRow': {
      if (!p.selectable) return step(s);
      const base = s.selection.all ? pageIds(s, p) : [...(s.selection.ids ?? [])];
      const ids = base.includes(a.id) ? base.filter((x) => x !== a.id) : [...base, a.id];
      return select(s, { ids, all: false, query: null });
    }
    case 'toggleAll': {
      if (!p.selectable) return step(s);
      const ids = pageIds(s, p);
      return select(s, ids.every((id) => isSelected(s.selection, id)) ? EMPTY : { ids, all: false, query: null });
    }
    case 'selectAllMatching': return p.selectable ? select(s, { ids: null, all: true, query: s.query }) : step(s);
    case 'toggleColumn': {
      // the rowKey column is always visible
      if (!colOf(p, a.key) || a.key === rowKeyOf(p)) return step(s);
      // Visibility is the table's own; totals recompute locally, so no request moves.
      return step({ ...s, visible: s.visible.includes(a.key) ? s.visible.filter((k) => k !== a.key) : [...s.visible, a.key] });
    }
    case 'rowAction':
      return (p.rowActions ?? []).some((x) => x.id === a.action) ? step(s, { name: 'onRowAction', payload: { action: a.action, rowId: a.rowId } }) : step(s);
    case 'export': return step(s, { name: 'onExport', payload: s.query });
    case 'focus': return step({ ...s, focus: a.focus });
    case 'openFilter': return step(colOf(p, a.field)?.filterable ? { ...s, filterPanel: a.field, pagerSheet: false } : s);
    case 'closeFilter': return step({ ...s, filterPanel: null });
    case 'openPagerSheet': return step(hasPager(p) ? { ...s, pagerSheet: true, filterPanel: null } : s);
    case 'closePagerSheet': return step({ ...s, pagerSheet: false });
  }
}

/** Collects the contract states the current table state declares.
 *
 * @param s - Current table state.
 * @param p - Table props.
 * @returns Declared state names.
 */
export function tableStates(s: PTState, p: PTProps): string[] {
  const out = new Set<string>();
  const r = s.fetch.result;
  const more = !isPaged(p) && s.query.page > 1;
  if (s.fetch.loading) out.add(more ? 'loading-more' : 'loading');
  if (s.fetch.error) out.add('error');
  if (!s.fetch.loading && !s.fetch.error && r) {
    if (r.count === 0) out.add('empty');
    else if (!isPaged(p) && s.rows.length >= r.count) out.add('end');
  }
  if (s.query.sort) out.add(s.query.sort.dir === 'asc' ? 'sorted-asc' : 'sorted-desc');
  if (s.query.filters.length) out.add('filtered');
  if (hadSelection(s.selection)) out.add('selected');
  for (const h of hostStates(p, DECLARED)) out.add(h);
  return [...out];
}

/** Body rows to render: staleRows 'replace' (the default) shows the skeleton instead of rows while a page loads.
 *
 * @param s - Current table state.
 * @param p - Table props.
 * @returns Rows to render in the body.
 */
export const bodyRows = (s: PTState, p: PTProps): readonly Record<string, unknown>[] =>
  isPaged(p) && s.fetch.loading && p.staleRows !== 'dim' ? [] : s.rows;
/** Computes pager state from the current query and result count.
 *
 * @param s - Current table state.
 * @returns Current page, page count and navigation flags.
 */
export const pagerOf = (s: PTState): { page: number; pages: number; prev: boolean; next: boolean } => {
  const pages = pageCount(s.fetch.result?.count ?? 0, s.query.pageSize);
  return { page: s.query.page, pages, prev: s.query.page > 1, next: s.query.page < pages };
};
/** One band / tfoot cell per visible aggregated column, only when rows loaded (never empty or error). The
 *  value is the table's own, computed over the rows on screen -- the page in server mode, the whole set in local.
 *  @param s - Current table state.
 *  @param p - Table props.
 *  @returns Aggregate cells with key, label and formatted value. */
export function totalsOf(s: PTState, p: PTProps): { key: string; label: string; value: string }[] {
  const r = s.fetch.result;
  if (!r || r.count === 0 || s.fetch.error) return [];
  return s.visible.map((k) => colOf(p, k)).filter((c): c is Column => !!c?.aggregate)
    .map((c) => ({ key: c.key, label: c.aggregate?.label ?? c.header, value: formatTotal(c, aggregateValue(c.aggregate!.op, s.rows.map((row) => row[c.key])), p.locale) }));
}
/** Text content per part (attrs carries attributes only).
 *
 * @param s - Current table state.
 * @param p - Table props.
 * @param env - Environment providing the translator.
 * @returns Part name to text content map.
 */
export function texts(s: PTState, p: PTProps, env: Env): Readonly<Record<string, string>> {
  const pg = pagerOf(s);
  const st = tableStates(s, p);
  const total = s.fetch.result?.count ?? 0;
  const status = s.announce ? env.t(s.announce) : st.includes('loading-more') ? env.t('loadingMore') : st.includes('end') ? env.t('allRowsLoaded', { total }) : '';
  return {
    range: env.t('range', rangeOf(s.query, total)),
    ...(hasPager(p) ? { 'page-indicator': env.t(phoneFrame(p) ? 'pageIndicatorShort' : 'pageIndicator', { page: pg.page, pages: pg.pages }) } : {}),
    status,
    ...(st.includes('empty') ? { empty: env.t('noResults') } : {}),
  };
}
/** Builds attributes for one header cell.
 *
 * @param s - Current table state.
 * @param p - Table props.
 * @param key - Column key.
 * @returns Header attributes for the column.
 */
export function headerAttrs(s: PTState, p: PTProps, key: string): Readonly<Record<string, string | undefined>> {
  const c = colOf(p, key);
  const dir = s.query.sort?.field === key ? (s.query.sort.dir === 'asc' ? 'ascending' : 'descending') : 'none';
  return { scope: 'col', 'data-align': c ? defaultAlign(c) : undefined, 'data-text': c ? defaultText(c) : undefined,
    ...(c?.sortable ? { 'aria-sort': dir, tabindex: '0' } : {}) };
}
/** Builds attributes for a row selection checkbox.
 *
 * @param s - Current table state.
 * @param p - Table props.
 * @param row - Row record.
 * @returns Checkbox attributes for the row.
 */
export const selectAttrs = (s: PTState, p: PTProps, row: Readonly<Record<string, unknown>>): Readonly<Record<string, string>> => {
  const t = cardLayout(p, s.visible).title; const tc = t ? colOf(p, t) : undefined;
  return { type: 'checkbox', 'aria-checked': isSelected(s.selection, rowIdOf(p, row)) ? 'true' : 'false', 'aria-label': tc ? formatCell(tc, row) : rowIdOf(p, row) };
};

/** Resolves a storage key for a table-scoped template.
 *
 * @param p - Table props.
 * @param template - Storage key template.
 * @returns The resolved storage key.
 */
function keyOf(p: PTProps, template: string): string { return storageKey(template, p.id); }

export const core: Core<PTProps, PTState, PTAction> = {
  id: 'paginated-table', contractVersion: CONTRACT_VERSION,
  messages: MESSAGES,
  init: tableInit,
  reduce: tableReduce,
  states: tableStates,
  keyboard: {
    Enter: (s, p) => (s.focus?.kind === 'header' && colOf(p, s.focus.key)?.sortable ? { type: 'sort', field: s.focus.key } : null),
    Space: (s, p) => (s.focus?.kind === 'header' && colOf(p, s.focus.key)?.sortable ? { type: 'sort', field: s.focus.key }
      : s.focus?.kind === 'row' && p.selectable ? { type: 'toggleRow', id: s.focus.id } : null),
    Escape: (s) => (s.filterPanel ? { type: 'closeFilter' } : s.pagerSheet ? { type: 'closePagerSheet' } : null),
  },
  attrs(s, p, env): PartAttrs {
    const st = tableStates(s, p);
    const loading = s.fetch.loading;
    const phone = phoneFrame(p);
    const f = s.focus;
    const focusedRow = f?.kind === 'row' ? s.rows.find((r) => rowIdOf(p, r) === f.id) : undefined;
    const panel = s.filterPanel !== null || s.pagerSheet;
    return {
      root: { 'data-state': st.join(' '), 'data-frame': phone ? (p.narrow?.layout ?? 'card') : 'grid' },
      table: { 'aria-busy': loading ? 'true' : 'false' },
      body: { 'data-dimmed': loading && p.staleRows === 'dim' && isPaged(p) ? 'true' : undefined },
      ...(loading && bodyRows(s, p).length === 0 && !st.includes('loading-more') ? { skeleton: { 'aria-hidden': 'true' } } : {}),
      ...(f?.kind === 'header' ? { 'column-header': headerAttrs(s, p, f.key) } : {}),
      ...(focusedRow && f?.kind === 'row' ? { row: { 'data-state': isSelected(s.selection, f.id) ? 'selected' : undefined }, ...(p.selectable ? { select: selectAttrs(s, p, focusedRow) } : {}) } : {}),
      ...(p.rowActions?.length ? { 'row-actions': { 'aria-label': env.t('rowActions'), 'aria-haspopup': 'dialog' } } : {}),
      ...(hasPager(p) ? {
        pager: { 'aria-label': env.t('pageIndicator', { page: pagerOf(s).page, pages: pagerOf(s).pages }) },
        ...(phone ? { 'pager-more': { 'aria-label': env.t('more'), 'aria-haspopup': 'dialog', 'aria-expanded': s.pagerSheet ? 'true' : 'false' } } : {}),
      } : {}),
      ...(s.filterPanel ? { trigger: { 'aria-label': env.t('filterTitle', { column: colOf(p, s.filterPanel)?.header ?? s.filterPanel }), 'aria-haspopup': 'dialog', 'aria-expanded': 'true' } } : {}),
      ...(panel ? { panel: { role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': `${env.baseId}-panel-title` }, 'panel-title': { id: `${env.baseId}-panel-title` } } : {}),
      status: { role: 'status', 'aria-live': 'polite' },
      ...(st.includes('error') ? { error: { role: 'alert' } } : {}),
    };
  },
  persistKeys: (p) => KEYS.map((k) => keyOf(p, k)),
  persist: {
    save: (s, p) => ({ [keyOf(p, KEYS[0])]: { version: p.columnsVersion ?? 1, columns: [...s.visible] }, [keyOf(p, KEYS[1])]: s.query.pageSize }),
    restore(s, p, stored) {
      let visible = s.visible;
      const cols = stored[keyOf(p, KEYS[0])] as { version?: unknown; columns?: unknown } | null | undefined;
      if (cols && typeof cols === 'object' && cols.version === (p.columnsVersion ?? 1) && Array.isArray(cols.columns)) {
        const known = new Set(p.columns.map((c) => c.key));
        const keys = cols.columns.filter((k, i, all): k is string => typeof k === 'string' && known.has(k) && all.indexOf(k) === i);
        visible = keys.includes(rowKeyOf(p)) || !known.has(rowKeyOf(p)) ? keys : [rowKeyOf(p), ...keys];
      }
      const size = stored[keyOf(p, KEYS[1])];
      const pageSize = typeof size === 'number' && (p.pageSizeOptions ?? []).includes(size) ? size : s.query.pageSize;
      return { ...s, visible, query: { ...s.query, pageSize } };
    },
  },
};
