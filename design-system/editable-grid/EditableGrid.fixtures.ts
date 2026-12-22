/** Story data for EditableGrid; the generated stories read these exports. */
import { createElement } from 'react';
import type { PageResult, Query, Selection } from '../types';
import type { Column } from '../core/paginated-table/core';
import type { EditableGridProps } from './EditableGrid';
import { Button } from '../index';

export const COLUMNS: Column[] = [
  { key: 'order', header: 'Order', sortable: true, narrow: 'title' },
  { key: 'amount', header: 'Amount', sortable: true, align: 'right', filterType: 'number', aggregate: { op: 'sum', precision: 0, label: null } },
  { key: 'status', header: 'Status', narrow: 'inline' },
];

export const ROWS: Readonly<Record<string, unknown>>[] = [
  { id: 'o-1', order: 'Store 14', amount: 700, status: 'open' },
  { id: 'o-2', order: 'Store 22', amount: 500, status: 'paid' },
  { id: 'o-3', order: 'Store 31', amount: 900, status: 'open' },
];

/**
 * The Django REST Framework envelope. The grid aggregates its own rows now, so the page carries no sums.
 *
 * @param query - The requested page and page size.
 * @param rows - The rows to page.
 * @returns The page result.
 */
function page(query: Query, rows: readonly Readonly<Record<string, unknown>>[]): PageResult {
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
 * Answer the grid with its rows.
 *
 * @param query - The requested page and page size.
 * @returns The page result.
 */
export const dataSource = async (query: Query): Promise<PageResult> => page(query, ROWS);
/**
 * Answer the grid with no rows.
 *
 * @param query - The requested page and page size.
 * @returns The empty page result.
 */
export const emptySource = async (query: Query): Promise<PageResult> => page(query, []);
/**
 * The first load never lands: the frame is the loading state, and no row is painted from nothing.
 *
 * @returns A promise that never resolves.
 */
export const pendingSource = (): Promise<PageResult> => new Promise<PageResult>(() => {});

/**
 * An invalid cell blocks the commit and says why.
 *
 * @param _row - The row being edited.
 * @param columnKey - The edited column key.
 * @param value - The proposed value.
 * @returns The validation message, or null when valid.
 */
export const validateCell = (_row: Readonly<Record<string, unknown>>, columnKey: string, value: unknown): string | null =>
  columnKey === 'amount' && (typeof value !== 'number' || value < 0) ? 'Amount must be zero or more' : null;

/** The page's write. A frame that must stay `saving` passes the never-resolving one below instead. */
export const onRowCommit = async (): Promise<void> => {};
/** A commit that never resolves, so the frame stays in the saving state. */
export const pendingCommit = (): Promise<void> => new Promise<void>(() => {});

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: {
    id: 'eg-default', columns: COLUMNS, dataSource, rowKey: 'id',
    editableColumns: ['amount', 'status'], validateCell, commitPolicy: 'per-cell', onRowCommit,
  } satisfies Partial<EditableGridProps>,
  // A distinct id per frame: the frozen set persists under `ui:grid:frozen:<id>`.
  'dirty': { id: 'eg-dirty' },
  'invalid': { id: 'eg-invalid' },
  'saving': { id: 'eg-saving', onRowCommit: pendingCommit },
  'committed': { id: 'eg-committed' },
  'read-only': { id: 'eg-read-only', editableColumns: [] },
  'loading': { id: 'eg-loading', dataSource: pendingSource },
  'empty': { id: 'eg-empty', dataSource: emptySource },
  // Failed needs a rejecting write; .more.stories draws the same state by hand.
  'failed': { id: 'eg-failed', onRowCommit: () => Promise.reject(new Error('The server refused the save.')) },
  // per-row and always edit paths; distinct ids keep frozen-set keys apart.
  'per-row': { id: 'eg-per-row', commitPolicy: 'per-row' },
  'always': { id: 'eg-always', rowEditMode: 'always' },
  // A frozen column can pin only inside a scrollport: this frame tests the pin.
  'frozen': { id: 'eg-frozen', frozenColumns: 1 },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};
export const countriesArgs: Record<string, Record<string, unknown>> = {};
export const stressArgs: Record<string, Record<string, unknown>> = {};
// Fixture API base; unanswered requests answer 500 in Error. None issued here.
export const apiBase = '/api';
export const handlers: Record<string, unknown[]> = { data: [], loading: [], empty: [], error: [] };

/** Every export the grid's own icon controls emitted, in order: the plays read it, the story resets it. */
export const exported: Array<{ format: string; ids: Array<string> }> = [];
/**
 * Record one export emitted by the grid's own icon controls.
 *
 * @param _query - The current query.
 * @param format - The chosen export format.
 * @param selection - The current selection.
 */
export const onExport = (_query: Query, format: 'pdf' | 'csv', selection: Selection): void => {
  exported.push({ format, ids: selection.ids ?? [] });
};

/** The page's own toolbar controls, injected through the `toolbarActions` slot: two of the library's
 *  `Button`s, built here the way a consuming page builds them. The grid places them and never inspects
 *  them -- where they sit is the grid's, what they do is the page's. */
export const toolbarActions = [
  createElement(Button, { key: 'grid-actions', size: 'sm', variant: 'outline' }, 'Grid actions'),
  createElement(Button, { key: 'grid-note', size: 'sm', variant: 'outline' }, 'Grid note'),
];

/** Every row key the page's commit was called with, in order: the retry play reads it, the story resets it. */
export const commits: Array<string> = [];
/**
 * A commit the server refuses: the frame that paints the failure, the drafts it keeps and the retry.
 *
 * @param row - The row being committed.
 * @returns A promise rejected with the server error.
 */
export const rejectingCommit = (row: Record<string, unknown>): Promise<void> => {
  commits.push(String(row.id));
  return Promise.reject(new Error('The server refused the save.'));
};

/** One editable money column, so the control the grid renders for it can be read off the tree. */
export const MONEY_COLUMNS: Column[] = [
  { key: 'order', header: 'Order', narrow: 'title' },
  { key: 'total', header: 'Total', align: 'right', filterType: 'money' },
];
export const MONEY_ROWS: Readonly<Record<string, unknown>>[] = [
  { id: 'm-1', order: 'Store 14', total: 700 },
  { id: 'm-2', order: 'Store 22', total: 500 },
];
/**
 * Answer the grid with the money rows.
 *
 * @param query - The requested page and page size.
 * @returns The page result.
 */
export const moneySource = async (query: Query): Promise<PageResult> => page(query, MONEY_ROWS);
export const moneyArgs: Record<string, unknown> = {
  id: 'eg-money', columns: MONEY_COLUMNS, dataSource: moneySource, rowKey: 'id', editableColumns: ['total'],
} satisfies Partial<EditableGridProps>;
