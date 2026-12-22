/** Story data for PaginatedTable used by the generated stories. */
import { createElement } from 'react';
import { HttpResponse, delay, http } from 'msw';
// Import the own file, never the barrel: 123 re-exports broke collection.
import { Button } from '../button/Button';
import type { Column, PageResult, Query, RowAction, Selection } from '../types';

export const apiBase = '/api';

/** Every query the mounted table issued, in order: the plays read it, the fixtures reset it. */
export const issued: Array<Query> = [];
/** Every selection the table emitted, in order. */
export const selections: Array<unknown> = [];
/** Every export the table emitted, in order: the query, the format and the selection it resolved. */
export const exports: Array<{ query: Query; format: 'pdf' | 'csv'; selection: Selection }> = [];
/** Every row action the table emitted, in order. */
export const actions: Array<{ action: string; rowId: string }> = [];
/**
 * Clear every recorded table interaction.
 *
 * @returns Nothing.
 */
export const reset = () => {
  issued.length = 0;
  selections.length = 0;
  exports.length = 0;
  actions.length = 0;
};

/**
 * Fetch one page of rows from the mocked API.
 *
 * @param query - Table query to submit.
 * @param signal - Optional abort signal.
 * @returns The paginated result.
 */
export const dataSource = async (query: Query, signal?: AbortSignal): Promise<PageResult> => {
  issued.push(query);
  const response = await fetch(`${apiBase}/rows`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(query),
    signal,
  });
  if (!response.ok) throw new Error('Could not load the rows.');
  return (await response.json()) as PageResult;
};

/**
 * The local-mode caller's own dataSource: one request for the whole set, and `results` holds every row of it.
 *
 * @param query - Table query to submit.
 * @param signal - Optional abort signal.
 * @returns The paginated result with all rows.
 */
export const dataSourceLocal = (query: Query, signal?: AbortSignal): Promise<PageResult> =>
  dataSource({ ...query, page: 1, pageSize: 1000 }, signal);

const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
/**
 * Format an ISO date as a short en-US date.
 *
 * @param iso - ISO date string.
 * @returns The formatted date.
 */
const day = (iso: string) => new Intl.DateTimeFormat('en-US', { dateStyle: 'short' }).format(new Date(iso));

const CUSTOMERS = ['Alex Moreau', 'Bianca Reis', 'Chidi Okonkwo', 'Dana Petrova', 'Emil Sorensen', 'Farah Haddad'];
const STATUSES = ['Paid', 'Pending', 'Overdue', 'Draft'];
const CHANNELS = ['Web', 'Phone', 'Partner', 'Field'];

/** 24 records: three pages of ten, so the pager, the sentinel and the totals all have something to say. */
const ROWS: Array<Record<string, unknown>> = Array.from({ length: 24 }, (_, i) => {
  const n = i + 1;
  return {
    reference: `ORD-${String(n).padStart(4, '0')}`,
    customer: CUSTOMERS[i % CUSTOMERS.length],
    amount: 1200 + n * 137.45,
    hours: 4 + (n % 17),
    status: STATUSES[i % STATUSES.length],
    channel: CHANNELS[i % CHANNELS.length],
    due: new Date(Date.UTC(2026, 2, 1 + n)).toISOString().slice(0, 10),
    created: new Date(Date.UTC(2026, 0, 2 + n)).toISOString().slice(0, 10),
  };
});

export const columns: Array<Column> = [
  { key: 'reference', header: 'Reference', sortable: true, filterable: true, narrow: 'title', width: 160 },
  { key: 'customer', header: 'Customer', sortable: true, filterable: true, narrow: 'value' },
  // Columns cover every filter type: text, selects, ranges, number, date.
  { key: 'status', header: 'Status', sortable: true, filterable: true, filterType: 'multiSelect', options: STATUSES, narrow: 'inline' },
  { key: 'channel', header: 'Channel', sortable: true, filterable: true, filterType: 'select', options: CHANNELS, narrow: 'inline' },
  { key: 'amount', header: 'Amount', sortable: true, filterable: true, filterType: 'moneyRange', formatter: (raw) => (raw === null || raw === undefined ? '' : money.format(Number(raw))), aggregate: { op: 'sum', precision: 2 }, align: 'right' },
  { key: 'hours', header: 'Hours', sortable: true, filterable: true, filterType: 'numberRange', aggregate: { op: 'avg', precision: 1 }, align: 'right' },
  { key: 'due', header: 'Due', sortable: true, filterable: true, filterType: 'dateRange', formatter: (raw) => (raw ? day(String(raw)) : ''), align: 'right', narrow: 'value' },
  { key: 'created', header: 'Created', sortable: true, filterable: true, filterType: 'date', formatter: (raw) => (raw ? day(String(raw)) : ''), align: 'right', narrow: 'value' },
];

export const rowActions: Array<RowAction> = [
  { id: 'open', label: 'Open' },
  { id: 'duplicate', label: 'Duplicate' },
  { id: 'archive', label: 'Archive' },
];

/**
 * Filter, sort and paginate the fixture rows for a query.
 *
 * @param query - Table query.
 * @returns The paginated result.
 */
const applyQuery = (query: Query): PageResult => {
  let matching = [...ROWS];
  for (const filter of query.filters ?? []) {
    const value = String(filter.value ?? '').toLowerCase();
    if (filter.op === 'contains') matching = matching.filter((r) => String(r[filter.field] ?? '').toLowerCase().includes(value));
    else if (filter.op === 'eq') matching = matching.filter((r) => String(r[filter.field] ?? '').toLowerCase() === value);
  }
  if (query.sort) {
    const { field, dir } = query.sort;
    matching.sort((a, b) => {
      const x = a[field];
      const y = b[field];
      const order = typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y));
      return dir === 'asc' ? order : -order;
    });
  }
  // DRF paginated envelope: filtered count, next/previous links and page rows.
  const start = (query.page - 1) * query.pageSize;
  const lastPage = Math.max(1, Math.ceil(matching.length / query.pageSize));
  return {
    count: matching.length,
    next: query.page < lastPage ? `${apiBase}/rows?page=${query.page + 1}` : null,
    previous: query.page > 1 ? `${apiBase}/rows?page=${query.page - 1}` : null,
    results: matching.slice(start, start + query.pageSize),
  };
};

const rowsHandler = http.post(`${apiBase}/rows`, async ({ request }) => {
  const query = (await request.json()) as Query;
  // A second page is slow on purpose: the in-flight window is loading-more.
  if (query.page > 1) await delay(1500);
  return HttpResponse.json(applyQuery(query));
});

/** The page's own toolbar controls, injected through the `toolbarActions` slot: two of the library's
 *  `Button`s, built here the way a consuming page builds them. The table carries them and never
 *  inspects them -- where they sit is the table's, what they do is the page's. */
export const toolbarActions = [
  createElement(Button, { key: 'page-actions', size: 'sm', variant: 'outline' }, 'Page actions'),
  createElement(Button, { key: 'page-note', size: 'sm', variant: 'outline' }, 'Page note'),
];

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: {
    id: 'orders',
    columns,
    dataSource,
    rowKey: 'reference',
    // Selection is part of the contract: every state shows select-all and row boxes.
    selectable: true,
    // Rows stay dimmed under aria-busy while React resolves the next page in place.
    staleRows: 'dim',
    pageSizeOptions: [10, 25, 50],
    narrow: { layout: 'card', breakpoint: 'breakpoint.sm', labels: true },
    rowActions,
    // The page's side of the contract: the plays read what these recorded.
    onSelectionChange: (selection: unknown) => selections.push(selection),
    onRowAction: (event: { action: string; rowId: string }) => actions.push(event),
    onExport: (query: Query, format: 'pdf' | 'csv', selection: Selection) => {
      issued.push(query);
      // Record what the control was handed so a play can read the export wiring.
      exports.push({ query, format, selection });
    },
  },
  loading: { id: 'orders-loading' },
  empty: { id: 'orders-empty' },
  error: { id: 'orders-error' },
  'sorted-asc': { id: 'orders-asc' },
  'sorted-desc': { id: 'orders-desc' },
  filtered: { id: 'orders-filtered' },
  // loading-more and end are infinite-mode states: mode is the arg that reaches them.
  'loading-more': { id: 'orders-more', mode: 'infinite' },
  // One page of 25 holds all 24 records, so the first fetch ends the run.
  end: { id: 'orders-end', mode: 'infinite', pageSizeOptions: [25] },
  // Selection is part of the contract (select: many); every story shows select-all.
  selected: { id: 'orders-selected', selectable: true },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};

export const countriesArgs: Record<string, Record<string, unknown>> = {};

export const stressArgs: Record<string, Record<string, unknown>> = {
  columns: { ...stateArgs.default, columns: columns.slice(0, 1) },
  'long-text': {
    ...stateArgs.default,
    id: 'orders-long',
    columns: columns.map((c) => ({ ...c, header: `${c.header} — a considerably longer heading that has to give way` })),
  },
  emoji: { ...stateArgs.default, id: 'orders-emoji', columns: columns.map((c) => ({ ...c, header: `✅ ${c.header}` })) },
  diacritics: { ...stateArgs.default, id: 'orders-diacritics', columns: columns.map((c) => ({ ...c, header: `Ação ${c.header}` })) },
  rtl: { ...stateArgs.default, id: 'orders-rtl', columns: columns.map((c) => ({ ...c, header: `${c.header} — اتجاه` })) },
};

// MSW handlers per frame: data, loading, empty, error; others use shared fixtures.
export const handlers: Record<string, unknown[]> = {
  data: [rowsHandler],
  // In flight for the whole story: the Loading frame is the wait itself.
  loading: [http.post(`${apiBase}/rows`, () => new Promise<never>(() => {}))],
  empty: [
    http.post(`${apiBase}/rows`, () =>
      HttpResponse.json({ count: 0, next: null, previous: null, results: [] } satisfies PageResult),
    ),
  ],
  error: [],
};
