/** Document-browser core: folder navigation, selection, filters, and paged document rows. */
import { CONTRACT_VERSION, fetchDone, fetchFail, fetchInit, fetchStart, hostStates, step, type Attrs, type Core, type Fetch, type Host } from '../_kit/core';

const MESSAGES = {"back": "Back", "folders": "Folders", "clearFilters": "Clear filters", "retry": "Retry", "empty": "No documents", "error": "Could not load documents."} as const;

export interface NavNode { id: string; label: string; icon: string | null; href: string | null; disabled: boolean; children: readonly NavNode[] }
export interface FilterSpec { field: string; op: string; value?: unknown }
export interface Query { page: number; pageSize: number; sort: { field: string; dir: 'asc' | 'desc' } | null; filters: readonly FilterSpec[]; aggregations: readonly unknown[] }
export interface PageResult { rows: readonly Record<string, unknown>[]; total: number; page: number; pageSize: number; aggregations: Readonly<Record<string, number | null>> }
/** treeId is forwarded to the folder tree (Section 40); this core owns no tree state and no tree key. */
export interface DBProps extends Host { treeId: string; nodes: readonly NavNode[]; selectionMode: 'single' | 'multiple'; onOpenDocument?: unknown }
export interface DBState { folder: string | null; blocked: string | null; fetch: Fetch<Query, PageResult>; shown: PageResult | null; selection: readonly string[]; focus: string | null; filters: readonly FilterSpec[] }
export type DBAction =
  | { type: 'folder'; id: string } | { type: 'up' } | { type: 'loaded'; seq: number; result: PageResult } | { type: 'failed'; seq: number; error: string }
  | { type: 'toggle'; id: string } | { type: 'focus'; id: string } | { type: 'open'; id: string } | { type: 'filter'; filters: readonly FilterSpec[] };

const DECLARED = ['loading', 'empty', 'error', 'selected', 'current', 'disabled', 'read-only', 'stale', 'filtered', 'expanded', 'collapsed'] as const;

/**
 * The nodes from a root down to `id`; empty when `id` is not in the tree.
 *
 * @param nodes - Nav tree nodes to search.
 * @param id - Target node id.
 * @returns Chain of nodes from the root to the matching node.
 */
export function openChain(nodes: readonly NavNode[], id: string): NavNode[] {
  for (const n of nodes) {
    if (n.id === id) return [n];
    const sub = openChain(n.children, id);
    if (sub.length) return [n, ...sub];
  }
  return [];
}

// No URL here: core.ts compiles against ES2022 without the DOM lib.
/**
 * Only http:, https: and same-origin relative paths; anything else (javascript:, data:, //host) is null.
 *
 * @param href - Candidate URL.
 * @returns Safe URL or null when rejected.
 */
export function safeHref(href: string | null | undefined): string | null {
  if (!href) return null;
  if (href.startsWith('/') && !href.startsWith('//') && !href.startsWith('/\\')) return href;
  return /^https?:\/\/[^\s/?#\\]+(?:[/?#]\S*)?$/i.test(href) ? href : null;
}

/** The folder travels in the query's filters, as the contract's dataSource effect names it. */
export const FOLDER_FIELD = 'folder';
/**
 * Build the first-page query scoped to a folder.
 *
 * @param folderId - Folder id to filter by.
 * @param filters - Additional active filters.
 * @returns Query object for the folder.
 */
const query = (folderId: string, filters: readonly FilterSpec[]): Query =>
  ({ page: 1, pageSize: 25, sort: null, filters: [{ field: FOLDER_FIELD, op: 'eq', value: folderId }, ...filters], aggregations: [] });

/**
 * Open a folder by id, resetting selection and firing the folder change event.
 *
 * @param s - Current state.
 * @param p - Component props.
 * @param id - Folder id to enter.
 * @returns Next state step.
 */
function enter(s: DBState, p: DBProps, id: string) {
  const n = openChain(p.nodes, id).at(-1);
  if (!n) return step(s);
  if (n.disabled) return step({ ...s, blocked: id }); // disabled never entered
  const f = fetchStart(s.fetch, query(id, s.filters));
  // Clear shown: the previous folder's tiles never mask the new folder.
  return step({ ...s, folder: id, blocked: null, fetch: f.fetch, shown: null, selection: [], focus: null }, { name: 'onFolderChange', payload: n }, f.emit);
}

/**
 * Per-row attributes of a doc-item (a many part).
 *
 * @param s - Current state.
 * @param id - Document item id.
 * @returns Row ARIA and focus attributes.
 */
export const docItemAttrs = (s: DBState, id: string): Attrs => ({
  'aria-selected': s.selection.includes(id) ? 'true' : 'false',
  'data-focused': s.focus === id ? '' : undefined,
});

export const core: Core<DBProps, DBState, DBAction> = {
  id: 'document-browser', contractVersion: CONTRACT_VERSION,
  messages: MESSAGES,
  init: () => ({ folder: null, blocked: null, fetch: fetchInit(), shown: null, selection: [], focus: null, filters: [] }),
  reduce(s, a, p) {
    switch (a.type) {
      case 'folder': return enter(s, p, a.id);
      case 'up': { const chain = s.folder ? openChain(p.nodes, s.folder) : []; const parent = chain.at(-2); return parent ? enter(s, p, parent.id) : step(s); }
      case 'loaded': { const fetch = fetchDone(s.fetch, a.seq, a.result); return step(fetch === s.fetch ? s : { ...s, fetch, shown: a.result }); }
      case 'failed': { const fetch = fetchFail(s.fetch, a.seq, a.error); return step(fetch === s.fetch ? s : { ...s, fetch }); }
      case 'toggle': return step({ ...s, selection: p.selectionMode === 'single' ? (s.selection[0] === a.id ? [] : [a.id])
        : s.selection.includes(a.id) ? s.selection.filter((x) => x !== a.id) : [...s.selection, a.id] });
      case 'focus': return step({ ...s, focus: a.id });
      case 'open': {
        const row = s.shown?.rows.find((r) => r.id === a.id);
        return row ? step(s, { name: 'onOpenDocument', payload: { id: String(row.id), title: String(row.title ?? ''), href: safeHref(String(row.href ?? '')) } }) : step(s);
      }
      case 'filter': {
        if (!s.folder) return step({ ...s, filters: a.filters });
        const f = fetchStart(s.fetch, query(s.folder, a.filters));
        return step({ ...s, filters: a.filters, fetch: f.fetch, selection: [] }, f.emit);
      }
    }
  },
  states(s, p) {
    const out = new Set<string>(hostStates(p, DECLARED));
    if (s.fetch.loading) out.add('loading');
    if (s.fetch.loading && s.shown) out.add('stale'); // refetch keeps rows
    if (s.fetch.error) out.add('error');
    if (!s.fetch.loading && !s.fetch.error && s.shown && s.shown.rows.length === 0) out.add('empty');
    if (s.selection.length) out.add('selected');
    if (s.folder) { out.add('current'); out.add('expanded'); } else out.add('collapsed');
    if (s.filters.length) out.add('filtered');
    if (s.blocked) out.add('disabled');
    return [...out];
  },
  keyboard: {
    Enter: (s) => (s.focus ? { type: 'open', id: s.focus } : null),
    Space: (s) => (s.focus ? { type: 'open', id: s.focus } : null),
    Backspace: (s) => (s.folder ? { type: 'up' } : null),
  },
  attrs: (s, p, env) => ({
    root: { 'data-state': core.states(s, p).join(' '), 'aria-busy': s.fetch.loading ? 'true' : undefined },
    pane: { 'aria-busy': s.fetch.loading ? 'true' : undefined },
    back: { 'aria-label': env.t('back'), hidden: s.folder ? undefined : true },
    'folders-trigger': { 'aria-label': env.t('folders') },
    ...(s.fetch.error ? { error: { role: 'alert' } } : {}),
    ...(p.onOpenDocument ? { control: { type: 'button' } } : {}),
  }),
  persistKeys: () => [],
};
