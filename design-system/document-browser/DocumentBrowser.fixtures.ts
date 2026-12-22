/** Story data for DocumentBrowser -- the model fills it. Generated stories read these exports only. */
import { HttpResponse, delay, http } from 'msw';
import type { NavNode, PageResult, Query, RecordRef } from '../types';

export const apiBase = '/api';

/** Every query the pane issued, every document the page was asked to open. */
export const issued: Array<Query> = [];
export const opened: Array<RecordRef> = [];
/**
 * Clear the recorded queries and opened documents.
 * @returns Nothing.
 */
export const reset = () => {
  issued.length = 0;
  opened.length = 0;
};

/** The tree: two roots, one of them nested one level, and a leaf per folder. */
export const nodes: Array<NavNode> = [
  {
    id: 'f-contracts',
    label: 'Contracts',
    icon: null,
    href: null,
    children: [
      {
        id: 'f-2026',
        label: '2026',
        icon: null,
        href: null,
        children: [{ id: 'd3', label: 'MSA — Northwind', href: '/docs/d3', children: [] }],
      },
      {
        id: 'f-2025',
        label: '2025',
        icon: null,
        href: null,
        children: [{ id: 'd4', label: 'NDA — Contoso', href: '/docs/d4', children: [] }],
      },
    ],
  },
  {
    id: 'f-invoices',
    label: 'Invoices',
    icon: null,
    href: null,
    children: [{ id: 'd5', label: 'INV-0007', href: '/docs/d5', children: [] }],
  },
];

/** The same tree with the root pointing at a saved view: the pane is narrowed by the page, not the client. */
export const viewNodes: Array<NavNode> = nodes.map((node) =>
  node.id === 'f-contracts' ? { ...node, href: '/views/recent' } : node,
);

const DOCS: Record<string, Array<Record<string, unknown>>> = {
  'f-contracts': [
    { id: 'd1', label: 'MSA — Northwind', kind: 'contract', href: '/docs/d1' },
    { id: 'd2', label: 'SOW — Fabrikam', kind: 'contract', href: '/docs/d2' },
    { id: 'd3', label: 'Amendment 3 — Northwind', kind: 'contract', href: '/docs/d3' },
  ],
  'f-2026': [
    { id: 'd3', label: 'MSA — Northwind', kind: 'contract', href: '/docs/d3' },
    { id: 'd6', label: 'SOW — Adatum', kind: 'contract', href: '/docs/d6' },
  ],
  'f-2025': [
    { id: 'd4', label: 'NDA — Contoso', kind: 'contract', href: '/docs/d4' },
    { id: 'd7', label: 'MSA — Proseware', kind: 'contract', href: '/docs/d7' },
  ],
  'f-invoices': [{ id: 'd5', label: 'INV-0007', kind: 'invoice', href: '/docs/d5' }],
};

/**
 * Wrap rows in a single-page result envelope.
 *
 * @param rows - Result rows.
 * @returns A page result with no next or previous links.
 */
const pageOf = (rows: Array<Record<string, unknown>>): PageResult => ({
  count: rows.length,
  next: null,
  previous: null,
  results: rows,
});

/**
 * The folder travels in the query's filters; the client filters nothing itself.
 *
 * @param query - Query issued by the pane.
 * @returns The folder's page result.
 */
const rowsFor = (query: Query): PageResult => {
  const folder = query.filters.find((filter) => filter.field === 'folder');
  return pageOf(DOCS[String(folder?.value ?? 'f-contracts')] ?? []);
};

/**
 * Fetch documents from the fixture API.
 *
 * @param query - Query issued by the pane.
 * @param signal - Optional abort signal.
 * @returns The fetched page result.
 */
export const dataSource = async (query: Query, signal?: AbortSignal): Promise<PageResult> => {
  issued.push(query);
  const response = await fetch(`${apiBase}/documents`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(query),
    signal,
  });
  if (!response.ok) throw new Error('Could not load documents.');
  return (await response.json()) as PageResult;
};

/**
 * The same fetch, slow enough that a folder switch is observable as the pane's own `stale` frame.
 *
 * @param query - Query issued by the pane.
 * @param signal - Optional abort signal.
 * @returns The fetched page result after a delay.
 */
export const slowSource = async (query: Query, signal?: AbortSignal): Promise<PageResult> => {
  await delay(400);
  return dataSource(query, signal);
};

const base = {
  treeId: 'browser-default',
  nodes,
  dataSource,
  selectionMode: 'single' as const,
  onOpenDocument: (record: RecordRef) => {
    opened.push(record);
  },
};

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: base,
  // The three frames MSW drives.
  loading: { ...base, treeId: 'browser-loading' },
  empty: { ...base, treeId: 'browser-empty' },
  error: { ...base, treeId: 'browser-error' },
  // The six the play drives from the resting args.
  selected: { ...base, treeId: 'browser-selected' },
  // The one mode where the reader holds a multi-selection: every row adds a checkbox.
  multiple: { ...base, treeId: 'browser-multiple', selectionMode: 'multiple' as const },
  current: { ...base, treeId: 'browser-current' },
  expanded: { ...base, treeId: 'browser-expanded' },
  // `collapsed` is the resting tree: no folder is open until the reader opens one.
  collapsed: { ...base, treeId: 'browser-collapsed' },
  stale: { ...base, treeId: 'browser-stale', dataSource: slowSource },
  // The pane points at a saved view; Clear filters is the pane's own act.
  filtered: { ...base, treeId: 'browser-filtered', nodes: viewNodes },
  // A document the page may not open renders disabled, never dropped from the folder.
  disabled: {
    ...base,
    treeId: 'browser-disabled',
    dataSource: async (query: Query, signal?: AbortSignal): Promise<PageResult> => {
      const result = await dataSource(query, signal);
      return { ...result, results: result.results.map((row, index) => (index === 0 ? { ...row, disabled: true } : row)) };
    },
  },
  // Without an open act there is no control to open anything; the browser is read-only.
  'read-only': { ...base, treeId: 'browser-readonly', onOpenDocument: undefined },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};

export const countriesArgs: Record<string, Record<string, unknown>> = {};

export const stressArgs: Record<string, Record<string, unknown>> = {
  nodes: { ...base, treeId: 'browser-one-node', nodes: nodes.slice(0, 1) },
  'long-text': {
    ...base,
    treeId: 'browser-long',
    nodes: nodes.map((node) => ({ ...node, label: `${node.label} — a considerably longer folder name that has to give way` })),
  },
  emoji: { ...base, treeId: 'browser-emoji', nodes: nodes.map((node) => ({ ...node, label: `✅ ${node.label}` })) },
  diacritics: { ...base, treeId: 'browser-diacritics', nodes: nodes.map((node) => ({ ...node, label: `Ação ${node.label}` })) },
  rtl: { ...base, treeId: 'browser-rtl', nodes: nodes.map((node) => ({ ...node, label: `${node.label} — اتجاه` })) },
};

// The component's MSW handlers, one set per frame: data, loading, empty and error.
export const handlers: Record<string, unknown[]> = {
  data: [
    http.post(`${apiBase}/documents`, async ({ request }) => {
      const query = (await request.json()) as Query;
      return HttpResponse.json(rowsFor(query));
    }),
  ],
  // In flight for the whole story: the Loading frame is the wait itself.
  loading: [http.post(`${apiBase}/documents`, () => new Promise<never>(() => {}))],
  empty: [http.post(`${apiBase}/documents`, () => HttpResponse.json(pageOf([])))],
  error: [],
};
