/**
 * Pivot-table core (§60): two dimensions crossed, many measures computed by the API.
 * Phone first (M14): row groups as a stack and the column dimension picked from a filter-chip.
 */
import {
  CONTRACT_VERSION, fetchDone, fetchFail, fetchInit, fetchStart, hostStates, step, storageKey,
  type Core, type Env, type Fetch, type Host, type PartAttrs,
} from '../_kit/core';
import { FALLBACK_LOCALE, formatNumber } from '../_shared/locale/core';
import { isPhone } from '../_shared/phone-sheet/core';

export interface PivotDimension { key: string; label: string; field: string }
export interface PivotMeasure { key: string; label: string; field: string; op: 'sum' | 'avg' | 'min' | 'max' | 'count' | 'countDistinct' | 'median' | 'stddev'; precision: number | null }
export interface SortSpec { field: string; dir: 'asc' | 'desc' }
export interface FilterSpec { field: string; op: string; value?: unknown }
export interface AggregationSpec { field: string; op: PivotMeasure['op']; precision: number | null }
/** The contract Query, plus the axes the pivot asks the API to cross. */
export interface PivotQuery {
  page: number; pageSize: number; sort: SortSpec | null; filters: readonly FilterSpec[]; aggregations: readonly AggregationSpec[];
  rows: readonly string[]; columns: readonly string[]; expanded: readonly string[]; subtotals: boolean;
}
export interface AxisEntry { path: readonly string[]; label: string; level: number; isSubtotal: boolean }
export interface PivotCell { rowPath: readonly string[]; columnPath: readonly string[]; values: Readonly<Record<string, number | null>>; isSubtotal: boolean }
export interface PivotResult { rowAxis: readonly AxisEntry[]; columnAxis: readonly AxisEntry[]; cells: readonly PivotCell[] }

export interface PVProps extends Host {
  id: string;
  dimensions: readonly PivotDimension[];
  measures: readonly PivotMeasure[];
  showSubtotals?: boolean;
  /** The column value (its path key) the phone form starts on. */
  narrow?: { dimension?: string; breakpoint?: string } | null;
  locale?: string;
  // passed by the binding (breakpointPx: the resolved narrow.breakpoint)
  viewportWidth?: number | undefined; breakpointPx?: number | undefined;
}
export interface Config { rows: readonly string[]; columns: readonly string[]; measures: readonly string[] }
export interface PVState {
  config: Config;
  expanded: readonly string[];          // pathKey of every open row group
  sort: SortSpec | null;
  filters: readonly FilterSpec[];
  fetch: Fetch<PivotQuery, PivotResult>;
  focus: string | null;                 // pathKey of the focused group
  /** Phone: picked column value (pathKey), null until the page or reader names one. */
  column: string | null;
}
export type PVAction =
  | { type: 'load' } | { type: 'retry' }
  | { type: 'toggleGroup'; path: readonly string[]; level: number }
  | { type: 'focus'; path: readonly string[] | null }
  | { type: 'sort'; field: string }
  | { type: 'filter'; filters: readonly FilterSpec[] }
  | { type: 'measures'; keys: readonly string[] }
  | { type: 'pickColumn'; path: readonly string[] }
  | { type: 'loaded'; seq: number; result: PivotResult }
  | { type: 'failed'; seq: number; error: string };

const MESSAGES = {"subtotal": "Subtotal", "grandTotal": "Grand total", "measures": "Measures", "retry": "Retry", "empty": "No data", "error": "Could not load the pivot."} as const;
const STATES = ['loading', 'empty', 'error', 'expanded', 'collapsed', 'sorted-asc', 'sorted-desc', 'filtered', 'selected', 'stale'] as const;
const KEY = 'ui:pivot:config:<id>';
/** A null or missing value is the absence of a measurement: a dash, never 0. */
export const DASH = '—';

/**
 * Encodes a row or column path into a stable key.
 *
 * @param path - The path segments.
 * @returns The encoded path key.
 */
export const pathKey = (path: readonly string[]): string => path.map(encodeURIComponent).join('/');
/**
 * Reports whether one path is a prefix of another.
 *
 * @param a - The candidate prefix.
 * @param b - The full path.
 * @returns True when a prefixes b.
 */
export const isPrefix = (a: readonly string[], b: readonly string[]): boolean => a.length <= b.length && a.every((x, i) => x === b[i]);
/**
 * Reports whether subtotal rows and columns are shown.
 *
 * @param p - The pivot props.
 * @returns True unless showSubtotals is false.
 */
const subtotals = (p: PVProps) => p.showSubtotals !== false;
/**
 * Reports whether the pivot renders its phone frame.
 *
 * @param p - The pivot props.
 * @returns True when the viewport is phone-sized.
 */
export const phoneFrame = (p: PVProps): boolean =>
  p.viewportWidth !== undefined && p.breakpointPx !== undefined && isPhone(p.viewportWidth, p.breakpointPx);

/**
 * Builds the default pivot configuration from the props.
 *
 * @param p - The pivot props.
 * @returns The default rows, columns and measures config.
 */
export function defaultConfig(p: PVProps): Config {
  return { rows: p.dimensions[0] ? [p.dimensions[0].key] : [], columns: p.dimensions[1] ? [p.dimensions[1].key] : [], measures: p.measures.map((m) => m.key) };
}
/**
 * A stored config is applied whole or not at all: every id must still exist, and the shape must be legal.
 *
 * @param raw - The stored raw config.
 * @param p - The pivot props.
 * @returns The valid config or null.
 */
export function validateConfig(raw: unknown, p: PVProps): Config | null {
  if (!raw || typeof raw !== 'object') return null;
  const c = raw as Record<string, unknown>;
  const dims = new Set(p.dimensions.map((d) => d.key)), meas = new Set(p.measures.map((m) => m.key));
  const list = (v: unknown, known: Set<string>, max: number) =>
    Array.isArray(v) && v.length <= max && v.every((x) => typeof x === 'string' && known.has(x)) && new Set(v).size === v.length ? (v as string[]) : null;
  const rows = list(c.rows, dims, 1), columns = list(c.columns, dims, 1), measures = list(c.measures, meas, p.measures.length);
  if (!rows || !columns || !measures || !rows.length || !measures.length || rows.some((r) => columns.includes(r))) return null;
  return { rows, columns, measures };
}
/**
 * Builds the API query for the current state and props.
 *
 * @param s - The config, expansion, sort and filter state.
 * @param p - The pivot props.
 * @returns The pivot query.
 */
export function queryOf(s: Pick<PVState, 'config' | 'expanded' | 'sort' | 'filters'>, p: PVProps): PivotQuery {
  const aggregations = p.measures.filter((m) => s.config.measures.includes(m.key)).map((m) => ({ field: m.field, op: m.op, precision: m.precision }));
  return { page: 1, pageSize: 0, sort: s.sort, filters: s.filters, aggregations, rows: s.config.rows, columns: s.config.columns, expanded: s.expanded, subtotals: subtotals(p) };
}
/**
 * Starts a new fetch for the state's query, emitting any preceding events.
 *
 * @param s - The pivot state.
 * @param p - The pivot props.
 * @param pre - Events to emit before the fetch events.
 * @returns The next state step.
 */
const refetch = (s: PVState, p: PVProps, ...pre: { name: string; payload?: unknown }[]) => {
  const q = queryOf(s, p);
  const f = fetchStart(s.fetch, q);
  return step({ ...s, fetch: f.fetch }, ...pre, f.emit);
};

/**
 * Formats a value cell, rendering a dash for missing values.
 *
 * @param v - The value to format.
 * @param m - The measure owning the value.
 * @param locale - The resolved locale.
 * @returns The formatted value or dash.
 */
export function valueText(v: number | null | undefined, m: PivotMeasure, locale: string): string {
  return v === null || v === undefined ? DASH : formatNumber(v, locale, m.precision ?? 0);
}
/**
 * Row groups the reader can open or close (a subtotal row is not a group).
 *
 * @param r - The pivot result.
 * @returns The non-subtotal row groups.
 */
const groups = (r: PivotResult | null) => (r?.rowAxis ?? []).filter((x) => !x.isSubtotal);

/** The column a value sits under when the row dimension is the only axis: a cell with no column path. */
const NO_COLUMN: AxisEntry = { path: [], label: '', level: 0, isSubtotal: false };

/**
 * One value column per (measure x column value) -- the cross the API computed, one number per column, each
 * under its own measure's header band. A single `row · row` cell was the old shape: it forced the reader to
 * remember which measure was which from a control at the top of the page, and it put a measure's total in a
 * slot the header called a quarter.
 */
export interface ValueColumn { key: string; measure: PivotMeasure; column: AxisEntry; isSubtotalColumn: boolean }
/**
 * Builds one value column per measure and column value.
 *
 * @param ms - The active measures.
 * @param columns - The column axis entries.
 * @returns The value columns.
 */
export function valueColumnsOf(ms: readonly PivotMeasure[], columns: readonly AxisEntry[]): ValueColumn[] {
  const cols = columns.length ? columns : [NO_COLUMN];
  return ms.flatMap((m) => cols.map((c) => ({ key: `${m.key}|${pathKey(c.path)}`, measure: m, column: c, isSubtotalColumn: c.isSubtotal })));
}

/**
 * The wide cross-tab, exactly as the API sent it; subtotal rows, columns and the corner total
 * drop when showSubtotals=false.
 *
 * @param s - The pivot state.
 * @param p - The pivot props.
 * @returns The grid model, or null while loading.
 */
export function grid(s: PVState, p: PVProps) {
  // stale: the prior cells are never kept under the new level
  const r = s.fetch.loading ? null : s.fetch.result;
  if (!r) return null;
  const loc = p.locale ?? FALLBACK_LOCALE;
  const ms = p.measures.filter((m) => s.config.measures.includes(m.key));
  const keep = (x: { isSubtotal: boolean }) => subtotals(p) || !x.isSubtotal;
  const find = (rp: readonly string[], cp: readonly string[]) => r.cells.find((c) => pathKey(c.rowPath) === pathKey(rp) && pathKey(c.columnPath) === pathKey(cp));
  const axis = r.rowAxis.filter(keep);
  const columns = r.columnAxis.filter(keep);
  const valueColumns = valueColumnsOf(ms, columns);
  // A subtotal band under a closed group repeats it; show it once the group opens.
  const rows: (AxisEntry & { values: string[] })[] = [];
  let lastLeaf: string | null = null;
  for (const row of axis) {
    if (row.isSubtotal && row.path.length > 1) {
      const parent = pathKey(row.path.slice(0, -1));
      if (lastLeaf === parent && !s.expanded.includes(parent)) continue;
    }
    if (!row.isSubtotal) lastLeaf = pathKey(row.path);
    rows.push({ ...row, values: valueColumns.map((v) => valueText(find(row.path, v.column.path)?.values[v.measure.key], v.measure, loc)) });
  }
  return {
    columns,
    valueColumns,
    groups: ms.map((m) => ({ measure: m, span: Math.max(1, columns.length) })),
    rows,
    total: subtotals(p) ? valueColumns.map((v) => valueText(find([], v.column.path)?.values[v.measure.key], v.measure, loc)) : null,
    // Counts are data, not bands: a subtotal row is not a region.
    counts: { rows: r.rowAxis.filter((x) => !x.isSubtotal).length, columns: r.columnAxis.filter((x) => !x.isSubtotal).length },
    measureSelector: ms.length > 1 || p.measures.length > 1,
  };
}
/**
 * The phone stack: each row group as label/value rows for the one picked column value; the group's own total
 * in its footer. With no column value picked yet -- `narrow.dimension` unset, and the component never guesses
 * it -- the cards still carry every group and its total, so the frame answers the reader instead of saying
 * "No data" over a result that has rows in it.
 *
 * @param s - The pivot state.
 * @param p - The pivot props.
 * @returns The phone groups model, or null while loading.
 */
export function phoneGroups(s: PVState, p: PVProps) {
  const r = s.fetch.loading ? null : s.fetch.result;
  if (!r) return null;
  const loc = p.locale ?? FALLBACK_LOCALE;
  const ms = p.measures.filter((m) => s.config.measures.includes(m.key));
  const col = r.columnAxis.find((c) => pathKey(c.path) === s.column && !c.isSubtotal);
  // The group's own total lives at the column axis subtotal band, not the empty path.
  const sub = r.columnAxis.find((c) => c.isSubtotal);
  const cell = (rp: readonly string[], cp: readonly string[]) => r.cells.find((c) => pathKey(c.rowPath) === pathKey(rp) && pathKey(c.columnPath) === pathKey(cp));
  const axis = subtotals(p) ? r.rowAxis : r.rowAxis.filter((x) => !x.isSubtotal);
  // The band under a closed group repeats it; the footer already carries those numbers.
  const rows = axis.filter((row, i) => {
    if (!row.isSubtotal) return true;
    const prev = axis[i - 1];
    return !(prev && !prev.isSubtotal && pathKey(prev.path) === pathKey(row.path.slice(0, -1)));
  });
  return {
    chips: r.columnAxis.filter((c) => !c.isSubtotal && c.level === 0).map((c) => ({ path: c.path, label: c.label, pressed: pathKey(c.path) === s.column })),
    groups: rows.map((row) => ({
      path: row.path, label: row.label, isSubtotal: row.isSubtotal,
      fields: col ? ms.map((m) => ({ label: m.label, value: valueText(cell(row.path, col.path)?.values[m.key], m, loc) })) : [],
      footer: subtotals(p) ? ms.map((m) => ({ label: m.label, value: valueText(cell(row.path, sub ? sub.path : [])?.values[m.key], m, loc) })) : null,
    })),
  };
}

export const core: Core<PVProps, PVState, PVAction> = {
  id: 'pivot-table',
  contractVersion: CONTRACT_VERSION,
  messages: MESSAGES,
  init: (p) => ({ config: defaultConfig(p), expanded: [], sort: null, filters: [], fetch: fetchInit(), focus: null, column: p.narrow?.dimension ?? null }),
  reduce(s, a, p) {
    switch (a.type) {
      case 'load': return refetch(s, p);
      // the error state's Retry: re-run the failed query
      case 'retry': return refetch(s, p, { name: 'onRetry' });
      case 'toggleGroup': {
        const k = pathKey(a.path);
        const open = !s.expanded.includes(k);
        const expanded = open ? [...s.expanded, k] : s.expanded.filter((x) => !isPrefix(a.path, x.split('/').map(decodeURIComponent)));
        return refetch({ ...s, expanded, focus: k }, p, { name: 'onGroupToggle', payload: { path: [...a.path], level: a.level, expanded: open } });
      }
      case 'focus': return step({ ...s, focus: a.path ? pathKey(a.path) : null });
      case 'sort': {
        const dir = s.sort?.field === a.field && s.sort.dir === 'asc' ? 'desc' : 'asc';
        const next = { ...s, sort: { field: a.field, dir } as SortSpec };
        return refetch(next, p, { name: 'onQueryChange', payload: queryOf(next, p) });
      }
      case 'filter': {
        const next = { ...s, filters: a.filters };
        return refetch(next, p, { name: 'onQueryChange', payload: queryOf(next, p) });
      }
      case 'measures': {
        const keys = p.measures.map((m) => m.key).filter((k) => a.keys.includes(k));
        if (!keys.length) return step(s);
        const next = { ...s, config: { ...s.config, measures: keys } };
        return refetch(next, p, { name: 'onQueryChange', payload: queryOf(next, p) });
      }
      case 'pickColumn': return step({ ...s, column: pathKey(a.path) });
      case 'loaded': return step({ ...s, fetch: fetchDone(s.fetch, a.seq, a.result) });
      case 'failed': return step({ ...s, fetch: fetchFail(s.fetch, a.seq, a.error) });
    }
  },
  states(s, p) {
    const out = hostStates(p, STATES);
    const r = s.fetch.result;
    if (s.fetch.loading) out.push(r ? 'stale' : 'loading');
    if (s.fetch.error) out.push('error');
    if (!s.fetch.loading && !s.fetch.error && r && !r.cells.length && !r.rowAxis.length) out.push('empty');
    if (s.expanded.length) out.push('expanded');
    if (groups(r).some((g) => !s.expanded.includes(pathKey(g.path)))) out.push('collapsed');
    if (s.sort) out.push(s.sort.dir === 'asc' ? 'sorted-asc' : 'sorted-desc');
    if (s.filters.length) out.push('filtered');
    if (s.focus !== null) out.push('selected');
    return [...new Set(out)];
  },
  keyboard: {
    Enter: (s) => focused(s),
    Space: (s) => focused(s),
    // Roving stop: arrows move ONE tab stop across groups; Home/End jump to ends.
    ArrowDown: (s) => moveFocus(s, 1),
    ArrowUp: (s) => moveFocus(s, -1),
    Home: (s) => moveFocus(s, 'first'),
    End: (s) => moveFocus(s, 'last'),
    ArrowLeft: (s) => (s.focus !== null && s.expanded.includes(s.focus) ? focused(s) : null),
    ArrowRight: (s) => (s.focus !== null && !s.expanded.includes(s.focus) ? focused(s) : null),
  },
  attrs(s, p, env) {
    const st = core.states(s, p);
    const flag = (on: boolean) => (on ? undefined : true);
    const phone = phoneFrame(p);
    const r = s.fetch.result;
    const loc = p.locale ?? FALLBACK_LOCALE;
    const focusRow = s.focus === null ? undefined : groups(r).find((g) => pathKey(g.path) === s.focus);
    const g = grid(s, p);
    const firstMeasure = p.measures.find((m) => s.config.measures.includes(m.key));
    const sub = subtotals(p) && !phone && r && !s.fetch.loading
      ? r.cells.find((c) => c.isSubtotal && c.rowPath.length > 0 && c.columnPath.length === 0) : undefined;
    return {
      root: { role: 'table', 'data-state': st.join(' '), 'data-frame': phone ? 'stack' : 'grid', 'aria-busy': s.fetch.loading ? 'true' : undefined },
      toolbar: { role: 'toolbar' },
      'column-header': g?.measureSelector ? { 'aria-haspopup': 'listbox' } : {},
      ...(focusRow ? { row: { 'aria-expanded': s.expanded.includes(s.focus!) ? 'true' : 'false', 'aria-level': String(focusRow.level + 1), tabindex: '0' } } : {}),
      ...(sub && firstMeasure ? { subtotal: { 'aria-label': env.t('subtotal'), 'data-value': valueText(sub.values[firstMeasure.key], firstMeasure, loc) } } : {}),
      ...(g?.total && subtotals(p) ? { total: { 'aria-label': env.t('grandTotal'), 'data-value': g.total[0] } } : {}),
      ...(phone ? { 'filter-chip': { 'aria-pressed': s.column === null ? 'false' : 'true' } } : {}),
      empty: { hidden: flag(!st.includes('empty')), role: 'status' },
      error: { hidden: flag(!st.includes('error')), role: 'alert' },
      retry: { hidden: flag(!st.includes('error')) },
      skeleton: { hidden: flag(!s.fetch.loading), 'aria-hidden': 'true' },
    } satisfies PartAttrs;
  },
  persistKeys: (p) => [storageKey(KEY, p.id)],
  persist: {
    save: (s, p) => ({ [storageKey(KEY, p.id)]: { rows: [...s.config.rows], columns: [...s.config.columns], measures: [...s.config.measures] } }),
    restore(s, p, stored) {
      const c = validateConfig(stored[storageKey(KEY, p.id)], p);
      return c ? { ...s, config: c } : s;
    },
  },
};

/**
 * Builds the toggle action for the focused group.
 *
 * @param s - The pivot state.
 * @returns The toggle action or null.
 */
function focused(s: PVState): PVAction | null {
  if (s.focus === null) return null;
  const path = s.focus.split('/').map(decodeURIComponent);
  return { type: 'toggleGroup', path, level: path.length - 1 };
}

/**
 * The expandable group headers in rendered order -- the rows a roving tab stop may land on.
 *
 * @param s - The pivot state.
 * @returns The group keys in rendered order.
 */
function groupOrder(s: PVState): string[] {
  return groups(s.fetch.loading ? null : s.fetch.result).map((g) => pathKey(g.path));
}
/**
 * Move the roving tab stop to the first, last, next or previous expandable group header.
 *
 * @param s - The pivot state.
 * @param to - Target position or direction.
 * @returns The focus action or null.
 */
function moveFocus(s: PVState, to: 'first' | 'last' | 1 | -1): PVAction | null {
  const order = groupOrder(s);
  if (!order.length) return null;
  const from = s.focus === null ? -1 : order.indexOf(s.focus);
  const at = to === 'first' ? 0
    : to === 'last' ? order.length - 1
      : from === -1 ? 0
        : Math.min(order.length - 1, Math.max(0, from + to));
  return { type: 'focus', path: order[at]!.split('/').map(decodeURIComponent) };
}
