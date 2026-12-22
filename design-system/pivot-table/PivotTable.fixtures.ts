/** Story data for PivotTable consumed by the generated stories. */
// Story data for PivotTable; every value matches what the API computes.
import type { AxisEntry, PivotCell, PivotMeasure, PivotQuery, PivotResult } from '../core/pivot-table/core';
import type { PivotDimension } from '../types';
import type { PivotTableProps } from './PivotTable';

export const DIMENSIONS: PivotDimension[] = [
  { key: 'project', label: 'Project', field: 'project' },
  { key: 'priority', label: 'Priority', field: 'priority' },
];

export const MEASURES: PivotMeasure[] = [
  { key: 'estimate', label: 'Estimate points', field: 'estimate', op: 'sum', precision: 0 },
  { key: 'items', label: 'Work items', field: 'id', op: 'count', precision: 0 },
];

const GROUPS = [
  { key: 'website', label: 'Website Redesign', estimate: [100, 200] as const, items: [2, 3] as const },
  { key: 'mobile', label: 'Mobile App', estimate: [300, 0] as const, items: [4, 0] as const },
];
const PRIORITIES = [{ key: 'urgent', label: 'Urgent' }, { key: 'high', label: 'High' }];

/**
 * Build the whole cross-tab so the story is deterministic.
 * @returns Pivot result containing axes and cells.
 */
export function pivotFor(): PivotResult {
  const rowAxis: AxisEntry[] = [];
  const columnAxis: AxisEntry[] = [
    ...PRIORITIES.map((q) => ({ path: [q.key], label: q.label, level: 0, isSubtotal: false })),
    { path: ['__sub'], label: 'Subtotal', level: 1, isSubtotal: true },
  ];
  const cells: PivotCell[] = [];
  const at = (rowPath: readonly string[], columnPath: readonly string[], values: Record<string, number | null>, isSubtotal: boolean) =>
    cells.push({ rowPath, columnPath, values, isSubtotal });
  const sum = (xs: readonly number[]): number => xs.reduce((a, b) => a + b, 0);

  let estimate = 0;
  let items = 0;
  for (const g of GROUPS) {
    const groupEstimate = sum(g.estimate);
    const groupItems = sum(g.items);
    estimate += groupEstimate;
    items += groupItems;
    rowAxis.push({ path: [g.key], label: g.label, level: 0, isSubtotal: false });
    rowAxis.push({ path: [g.key, '__sub'], label: 'Subtotal', level: 1, isSubtotal: true });
    PRIORITIES.forEach((q, i) => {
      // A priority with no rows behind it is an absence, never a zero.
      const rv = g.estimate[i] || null;
      const od = g.items[i] || null;
      at([g.key], [q.key], { estimate: rv, items: od }, false);
      at([g.key, '__sub'], [q.key], { estimate: rv, items: od }, true);
    });
    at([g.key], ['__sub'], { estimate: groupEstimate, items: groupItems }, true);
    at([g.key, '__sub'], ['__sub'], { estimate: groupEstimate, items: groupItems }, true);
  }
  for (const q of columnAxis) {
    // The subtotal column's total is the grand total, not a sum of subtotal cells.
    if (q.isSubtotal) { at([], q.path, { estimate, items }, true); continue; }
    const column = cells.filter((c) => c.rowPath.length === 1 && c.columnPath[0] === q.path[0] && !c.isSubtotal);
    at([], q.path, {
      estimate: column.length ? sum(column.map((c) => c.values.estimate ?? 0)) : null,
      items: column.length ? sum(column.map((c) => c.values.items ?? 0)) : null,
    }, true);
  }
  at([], [], { estimate, items }, true);
  return { rowAxis, columnAxis, cells };
}

/**
 * Return the default pivot result for any query.
 * @param _query - Pivot query (ignored).
 * @returns Pivot result containing axes and cells.
 */
export const dataSource = async (_query: PivotQuery): Promise<PivotResult> => pivotFor();
/**
 * Return an empty pivot result.
 * @returns Empty pivot result.
 */
export const emptySource = async (): Promise<PivotResult> => ({ rowAxis: [], columnAxis: [], cells: [] });
/**
 * Return a rejected pivot request with a 503 error.
 * @returns Never resolves; rejects with a 503 error.
 */
export const failingSource = async (): Promise<PivotResult> => { throw new Error('503'); };
/**
 * Return a promise that never resolves so the frame stays loading.
 * @returns Never-resolving pivot result promise.
 */
export const pendingSource = (): Promise<PivotResult> => new Promise<PivotResult>(() => {});
/** The first load lands (so the grid renders); the group's re-fetch does not, so the frame is `stale`. */
let staleCalls = 0;
/**
 * Return the default result on first load and delay later calls.
 * @returns Pivot result.
 */
export const delayedSource = async (): Promise<PivotResult> => {
  staleCalls += 1;
  if (staleCalls > 1) await new Promise((r) => setTimeout(r, 8000));
  return pivotFor();
};

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: { id: 'pv-default', dimensions: DIMENSIONS, measures: MEASURES, dataSource } satisfies Partial<PivotTableProps>,
  // A distinct id per frame: the configuration persists under `ui:pivot:config:<id>`.
  'loading': { id: 'pv-loading', dataSource: pendingSource },
  'empty': { id: 'pv-empty', dataSource: emptySource },
  'error': { id: 'pv-error', dataSource: failingSource },
  'expanded': { id: 'pv-expanded' },
  'collapsed': { id: 'pv-collapsed' },
  // Sorting and filtering are API-side; the page reports them through the host channel.
  'sorted-asc': { id: 'pv-sorted-asc', status: ['sorted-asc'] },
  'sorted-desc': { id: 'pv-sorted-desc', status: ['sorted-desc'] },
  'filtered': { id: 'pv-filtered', status: ['filtered'] },
  'selected': { id: 'pv-selected' },
  'stale': { id: 'pv-stale', dataSource: delayedSource },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};
export const countriesArgs: Record<string, Record<string, unknown>> = {};
export const stressArgs: Record<string, Record<string, unknown>> = {};
// The fixture API base; the pivot's data source is a function, so this stays unused.
export const apiBase = '/api';
export const handlers: Record<string, unknown[]> = { data: [], loading: [], empty: [], error: [] };

/** The same cross-tab the API computes when `showSubtotals` is false: no subtotal rows/columns.
 *  @returns Pivot result without subtotals. */
export function pivotWithoutSubtotals(): PivotResult {
  const full = pivotFor();
  return {
    rowAxis: full.rowAxis.filter((e) => !e.isSubtotal),
    columnAxis: full.columnAxis.filter((e) => !e.isSubtotal),
    cells: full.cells.filter((c) => !c.isSubtotal),
  };
}
/**
 * Return the pivot result without subtotals for any query.
 * @param _query - Pivot query (ignored).
 * @returns Pivot result without subtotals.
 */
export const noSubtotalsSource = async (_query: PivotQuery): Promise<PivotResult> => pivotWithoutSubtotals();

/** The frames the generated stories cannot carry: `showSubtotals=false` and a narrow cross-tab, each a
 *  declared effect with no generated story -- the generated set renders only the resting frame. */
export const moreArgs: Record<string, PivotTableProps> = {
  noSubtotals: { id: 'pv-no-subtotals', dimensions: DIMENSIONS, measures: MEASURES, dataSource: noSubtotalsSource, showSubtotals: false },
  narrow: { id: 'pv-narrow', dimensions: DIMENSIONS, measures: MEASURES, dataSource, narrow: { dimension: 'priority' } },
};
