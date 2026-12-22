/**
 * Story data for TreeGrid -- the model fills it; generated stories read only these exports.
 * The data source is in-memory: frame shape comes from args, never a request.
 */
import type { PageResult, Query } from '../types';
import type { TreeColumn } from '../core/tree-grid/core';
import type { TreeGridProps } from './TreeGrid';

type Row = Record<string, unknown>;

/** The base table's own formatter for money, verbatim: a currency `Intl.NumberFormat`, not a bare number.
 *  Nothing in the core formats money — `formatCell` is `formatter ?? String(raw)` and `filterType: 'money'`
 *  buys alignment and the text rule — so this formatter IS the mechanism, and `precision: 2` on the
 *  aggregate is what the roll-up and the footer read through. */
const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
/** A closed vocabulary, declared ONCE: the column's `options` and every row's value are the same list. */
const STATUSES = ['Paid', 'Pending', 'Overdue', 'Draft'];

/** Roots carry `children`; a row that arrived nested and declares none is a LEAF, and only a page-level
 *  row with no `childrenField` is the lazy parent `loadChildren` answers for — `Store 40`.
 *
 *  Every parent's own value IS the sum of its children, so the frame a reader opens first never shows a
 *  roll-up contradicting the value beside it. The one frame where the two differ on purpose is `RollUp`
 *  in `TreeGrid.more.stories.ts`, where the data says so. */
export const ROWS: Row[] = [
  {
    id: 'north', order: 'North region', amount: 1200.5, status: STATUSES[1],
    children: [
      { id: 'north-14', order: 'Store 14', amount: 700.25, status: STATUSES[0] },
      { id: 'north-22', order: 'Store 22', amount: 500.25, status: STATUSES[2] },
    ],
  },
  {
    id: 'south', order: 'South region', amount: 900, status: STATUSES[0],
    children: [{ id: 'south-31', order: 'Store 31', amount: 900, status: STATUSES[0] }],
  },
  { id: 'store-40', order: 'Store 40', amount: 250.75, status: STATUSES[3] },
];

export const COLUMNS: TreeColumn[] = [
  // tree: true names the hierarchy column: expander, depth guides and count.
  { key: 'order', header: 'Order', sortable: true, narrow: 'title', tree: true },
  // moneyRange aligns end; money formatter; sum precision 2 feeds roll-up and footer.
  { key: 'amount', header: 'Amount', sortable: true, align: 'right', filterType: 'moneyRange',
    // A numeric width exercises the column's unitless 200 -> 200px case.
    width: 160,
    formatter: (raw) => (raw === null || raw === undefined ? '' : money.format(Number(raw))),
    aggregate: { op: 'sum', precision: 2, label: null } },
  // Closed vocabulary as options; narrow value labels the card pair "Status Paid".
  { key: 'status', header: 'Status', sortable: true, filterType: 'multiSelect', options: STATUSES, narrow: 'value' },
];

/**
 * Flatten rows and their nested children into one list.
 *
 * @param rows - Rows to flatten.
 * @returns Flattened rows including nested children.
 */
const flatten = (rows: readonly Row[]): Row[] =>
  rows.flatMap((r) => [r, ...flatten(Array.isArray(r.children) ? (r.children as Row[]) : [])]);

/**
 * The REST envelope: count is the whole filtered set, results is this page.
 *
 * @param query - Requested page query.
 * @param rows - Full row set.
 * @returns Paged result envelope.
 */
function page(query: Query, rows: readonly Row[]): PageResult {
  const start = (query.page - 1) * query.pageSize;
  const lastPage = Math.max(1, Math.ceil(rows.length / query.pageSize));
  return {
    count: rows.length,
    next: query.page < lastPage ? `?page=${query.page + 1}` : null,
    previous: query.page > 1 ? `?page=${query.page - 1}` : null,
    results: [...rows].slice(start, start + query.pageSize),
  };
}

/**
 * The page's data source: the Query in, a PageResult out.
 *
 * @param query - Page query.
 * @returns Page result with root rows.
 */
export const dataSource = async (query: Query): Promise<PageResult> => page(query, ROWS);
/**
 * The genuinely empty dataset, so the Empty frame needs no network.
 *
 * @param query - Page query.
 * @returns Empty page result.
 */
export const emptySource = async (query: Query): Promise<PageResult> => page(query, []);

/** A subtree that was not in the page. A row with no `childrenField` is a lazy parent: expanding it
 *  renders skeleton rows at its own indent until this promise lands, then the subtree it fetched.
 *  The fetched child carries its parent's own amount, so the `Expanded` frame — a half-loaded subtree —
 *  shows no roll-up either. A roll-up appears there the moment the data is inconsistent, and a reader has
 *  no way to tell a half-loaded subtree from a wrong one.
 *
 * @returns A lazily loaded subtree.
 */
export const loadChildren = async (): Promise<readonly Row[]> => {
  await new Promise((r) => setTimeout(r, 250));
  return [{ id: 'lazy-55', order: 'Store 55', amount: 250.75, status: STATUSES[0] }];
};

export const stateArgs: Record<string, Record<string, unknown>> = {
  // aria-label is the table's accessible name and the frame title.
  default: { id: 'tg-default', columns: COLUMNS, dataSource, rowKey: 'id', selectionMode: 'cascade', 'aria-label': 'Orders by region' } satisfies Partial<TreeGridProps>,
  // A distinct id per frame: expanded state persists per id, so frames never clash.
  'expanded': { id: 'tg-expanded', loadChildren },
  'collapsed': { id: 'tg-collapsed' },
  'checked': { id: 'tg-checked' },
  'mixed': { id: 'tg-mixed' },
  'selected': { id: 'tg-selected', selectionMode: 'single' },
  'read-only': { id: 'tg-read-only', editable: false },
  // editable: a leaf row's cells author values; a parent roll-up is never typed over.
  'editable': { id: 'tg-editable', editable: true },
  'loading': { id: 'tg-loading', loading: true },
  'empty': { id: 'tg-empty', dataSource: emptySource },
  'error': { id: 'tg-error', error: 'Could not load rows.' },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};
export const countriesArgs: Record<string, Record<string, unknown>> = {};
export const stressArgs: Record<string, Record<string, unknown>> = {};
// Fixture API base; an Error story with no handler answers there with a 500 from MSW.
export const apiBase = '/api';
// No request is issued: every frame is driven by args, so handler sets stay empty.
export const handlers: Record<string, unknown[]> = { data: [], loading: [], empty: [], error: [] };
