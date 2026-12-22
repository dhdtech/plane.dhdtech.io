/** Story data for DispatchQueue; generated stories read these exports and nothing else. */
import { HttpResponse, delay, http } from 'msw';
import type { Column, DispatchTarget, PageResult, Query, Selection } from '../types';

export const apiBase = '/api';

/** Every query the mounted queue issued, in order; and every act it emitted. */
export const issued: Array<Query> = [];
export const selections: Array<Selection> = [];
export const assigns: Array<{ rowIds: Array<string> | null; targetId: string; load: number; all?: boolean; query?: Query | null }> = [];
export const reassigns: Array<{ rowIds: Array<string> | null; fromTargetId: string | null; all?: boolean; query?: Query | null }> = [];
export const retries = { count: 0 };
/**
 * Clear every recorded queue interaction.
 *
 * @returns nothing.
 */
export const reset = () => {
  issued.length = 0;
  selections.length = 0;
  assigns.length = 0;
  reassigns.length = 0;
  retries.count = 0;
};

/**
 * Fetch one page of queue rows from the MSW-backed endpoint.
 *
 * @param query - queue query to send.
 * @param signal - optional abort signal.
 * @returns the page result for the query.
 */
export const dataSource = async (query: Query, signal?: AbortSignal): Promise<PageResult> => {
  issued.push(query);
  const response = await fetch(`${apiBase}/queue`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(query),
    signal,
  });
  if (!response.ok) throw new Error('Could not load the queue.');
  return (await response.json()) as PageResult;
};

export const columns: Array<Column> = [
  { key: 'reference', header: 'Reference', sortable: true, filterable: true, narrow: 'title', width: 140 },
  { key: 'customer', header: 'Customer', sortable: true, filterable: true, narrow: 'value' },
  { key: 'priority', header: 'Priority', filterType: 'select', narrow: 'inline' },
  { key: 'assignee', header: 'Assignee' },
  { key: 'minutes', header: 'Minutes left', filterType: 'number', aggregate: { op: 'sum' }, align: 'right' },
];

/** The page's own set: one person away, so absence is a property the page supplies and never an inference. */
export const targets: Array<DispatchTarget> = [
  { id: 'ana', name: 'Ana Ribeiro', load: 4, capacity: 10, unit: 'count', available: true, skills: ['support', 'billing'] },
  { id: 'bruno', name: 'Bruno Salgado', load: 7, capacity: 10, unit: 'count', available: true, skills: ['support'] },
  { id: 'carla', name: 'Carla Nunes', load: 2, capacity: 8, unit: 'count', available: true, skills: ['billing'] },
  { id: 'diego', name: 'Diego Matos', load: 8, capacity: 10, unit: 'count', available: true, skills: ['support', 'billing'] },
  { id: 'erica', name: 'Érica Belmonte', load: 6, capacity: 10, unit: 'count', available: true, skills: ['support'] },
];

const PRIORITIES = ['Low', 'Normal', 'High'];
// The seventh slot is unassigned; the away target holds three of the first page's ten.
const OWNERS = ['ana', 'bruno', 'erica', 'carla', 'diego', 'erica', null];
const CUSTOMERS = ['Alex Moreau', 'Bianca Reis', 'Chidi Okonkwo', 'Dana Petrova', 'Emil Sorensen', 'Farah Haddad'];

/** Twelve tickets: enough for a second page at ten, and two of them sit with the away target's owner id. */
export const ROWS: Array<Record<string, unknown>> = Array.from({ length: 12 }, (_, i) => {
  const n = i + 1;
  return {
    reference: `TKT-${String(n).padStart(4, '0')}`,
    customer: CUSTOMERS[i % CUSTOMERS.length],
    priority: PRIORITIES[i % PRIORITIES.length],
    assignee: OWNERS[i % OWNERS.length],
    minutes: 15 + n * 5,
  };
});

/**
 * Apply filtering, sorting and pagination to the fixture rows.
 *
 * @param query - queue query to apply.
 * @returns the paginated page result.
 */
const applyQuery = (query: Query): PageResult => {
  let matching = [...ROWS];
  for (const filter of query.filters ?? []) {
    const value = String(filter.value ?? '').toLowerCase();
    if (value === '') continue;
    if (filter.op === 'contains') matching = matching.filter((r) => String(r[filter.field] ?? '').toLowerCase().includes(value));
    else if (filter.op === 'eq') matching = matching.filter((r) => String(r[filter.field] ?? '').toLowerCase() === value);
  }
  if (query.sort) {
    const { field, dir } = query.sort;
    matching.sort((a, b) => {
      const x = a[field];
      const y = b[field];
      const order = typeof x === 'number' && typeof y === 'number' ? x - y : String(x ?? '').localeCompare(String(y ?? ''));
      return dir === 'asc' ? order : -order;
    });
  }
  // DRF paginated envelope: filtered count, page links, and the page's own rows.
  const start = (query.page - 1) * query.pageSize;
  const lastPage = Math.max(1, Math.ceil(matching.length / query.pageSize));
  return {
    count: matching.length,
    next: query.page < lastPage ? `${apiBase}/queue?page=${query.page + 1}` : null,
    previous: query.page > 1 ? `${apiBase}/queue?page=${query.page - 1}` : null,
    results: matching.slice(start, start + query.pageSize),
  };
};

const queueHandler = http.post(`${apiBase}/queue`, async ({ request }) => {
  const query = (await request.json()) as Query;
  return HttpResponse.json(applyQuery(query));
});

/**
 * The same set with one target declared away.
 *
 * @returns targets with one target unavailable.
 */
const awayTargets = (): Array<DispatchTarget> =>
  targets.map((x) => (x.id === 'erica' ? { ...x, available: false, absentUntil: '2026-10-14' } : x));

/**
 * One target already at its ceiling.
 *
 * @returns targets with one target at full load.
 */
const tightTargets = (): Array<DispatchTarget> => targets.map((x) => (x.id === 'diego' ? { ...x, load: 10 } : x));

const base = {
  id: 'dispatch-default',
  columns,
  dataSource,
  assigneeKey: 'assignee',
  targets,
  narrow: { layout: 'card', breakpoint: 'breakpoint.sm', labels: true },
  onSelectionChange: (selection: Selection) => selections.push(selection),
  onAssign: (event: { rowIds: Array<string> | null; targetId: string; load: number; all?: boolean; query?: Query | null }) => assigns.push(event),
  onReassign: (event: { rowIds: Array<string> | null; fromTargetId: string | null; all?: boolean; query?: Query | null }) => reassigns.push(event),
  onQueryChange: (query: Query) => issued.push(query),
  onRetry: () => {
    retries.count += 1;
  },
};

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: base,
  // The three frames MSW drives: the request itself is the state, never an arg.
  loading: { ...base, id: 'dispatch-loading' },
  empty: { ...base, id: 'dispatch-empty' },
  error: { ...base, id: 'dispatch-error' },
  // The five frames the play drives, each from the resting args.
  filtered: { ...base, id: 'dispatch-filtered' },
  selected: { ...base, id: 'dispatch-selected' },
  partial: { ...base, id: 'dispatch-partial' },
  'at-risk': { ...base, id: 'dispatch-at-risk', targets: tightTargets() },
  disabled: { ...base, id: 'dispatch-disabled', targets: awayTargets() },
  // Over-capacity frame: ceiling target selectable, panel states produced load.
  overload: { ...base, id: 'dispatch-overload', allowOverload: true, targets: tightTargets() },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};

export const countriesArgs: Record<string, Record<string, unknown>> = {};

export const stressArgs: Record<string, Record<string, unknown>> = {
  columns: { ...base, id: 'dispatch-one-column', columns: columns.slice(0, 2) },
  'long-text': {
    ...base,
    id: 'dispatch-long',
    columns: columns.map((c) => ({ ...c, header: `${c.header} — a considerably longer heading that has to give way` })),
    targets: targets.map((x) => ({ ...x, name: `${x.name} — and a much longer surname that will not fit the picker` })),
  },
  emoji: { ...base, id: 'dispatch-emoji', targets: targets.map((x) => ({ ...x, name: `✅ ${x.name}` })) },
  diacritics: { ...base, id: 'dispatch-diacritics', targets: targets.map((x) => ({ ...x, name: `Ação ${x.name}` })) },
  rtl: {
    ...base,
    id: 'dispatch-rtl',
    columns: columns.map((c) => ({ ...c, header: `${c.header} — اتجاه` })),
    targets: targets.map((x) => ({ ...x, name: `${x.name} — اتجاه` })),
  },
  many: { ...base, id: 'dispatch-many', targets: [...targets, ...targets.map((x) => ({ ...x, id: `${x.id}-2`, name: `${x.name} (2)` }))] },
};

// MSW handlers per frame: data, loading, empty, error; empty uses shared fixtures.
export const handlers: Record<string, unknown[]> = {
  data: [queueHandler],
  // In flight for the whole story: the Loading frame is the wait itself.
  loading: [http.post(`${apiBase}/queue`, () => new Promise<never>(() => {}))],
  empty: [
    http.post(`${apiBase}/queue`, () =>
      HttpResponse.json({ count: 0, next: null, previous: null, results: [] } satisfies PageResult),
    ),
  ],
  error: [],
};

// A slow handler the pagination play can mount for one frame, beside the sets above.
export const slowHandler = http.post(`${apiBase}/queue`, async ({ request }) => {
  const query = (await request.json()) as Query;
  await delay(1200);
  return HttpResponse.json(applyQuery(query));
});
