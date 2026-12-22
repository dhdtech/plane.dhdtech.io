/**
 * Tree-grid core (§48): a paginated-table variant that adds the tree built from each row's
 * childrenField (or loadChildren), the expanded set, parent roll-up and tri-state selection.
 * Every base action goes to tableReduce unchanged. Pure: the binding runs loadChildren on
 * '$loadChildren' and dispatches 'childrenLoaded' / 'childrenFailed'.
 */
import { CONTRACT_VERSION, hostStates, step, storageKey, type Core, type Emit, type Env, type PartAttrs, type Step } from '../_kit/core';
import {
  aggregateValue, cardLayout, core as table, formatCell, formatTotal, pagerOf, phoneFrame, rangeOf, tableInit, tableReduce, tableStates,
  type Column, type ColumnAggregate, type PTAction, type PTProps, type PTState,
} from '../paginated-table/core';

const MESSAGES = {"range": "Displaying {from}–{to} of {total} rows", "pageIndicator": "Page {page} of {pages}", "rowsPerPage": "Rows per page", "goTo": "Go to page", "previous": "Previous", "next": "Next", "columns": "Columns", "clearFilters": "Clear filters", "retry": "Retry", "total": "Total", "rollUp": "Subtotal of children", "empty": "No rows", "error": "Could not load rows.", "expand": "Expand", "collapse": "Collapse", "children": "{count} rows", "selected": "{count} rows selected", "sorted": "Sorted by {column}"} as const;

type Row = Readonly<Record<string, unknown>>;
export type Children = Readonly<Record<string, readonly string[]>>;
/**
 * Return the ids in id's subtree, id included, depth-first.
 *
 * @param t - Child map keyed by row id.
 * @param id - Root row id.
 * @returns Ids in the subtree.
 */
const subtree = (t: Children, id: string): string[] => [id, ...(t[id] ?? []).flatMap((c) => subtree(t, c))];
/**
 * Compute the tri-state check state of a row and its descendants.
 *
 * @param t - Child map keyed by row id.
 * @param checked - Checked row ids.
 * @param id - Row id to inspect.
 * @returns 'checked', 'unchecked' or 'mixed'.
 */
export function triState(t: Children, checked: readonly string[], id: string): 'checked' | 'unchecked' | 'mixed' {
  const kids = t[id] ?? [];
  if (!kids.length) return checked.includes(id) ? 'checked' : 'unchecked';
  const states = kids.map((k) => triState(t, checked, k));
  return states.every((s) => s === 'checked') ? 'checked' : states.every((s) => s === 'unchecked') ? 'unchecked' : 'mixed';
}
/**
 * Toggle id's whole subtree to the opposite of its current tri-state, then re-derive every parent.
 *
 * @param t - Child map keyed by row id.
 * @param checked - Checked row ids.
 * @param id - Row id whose subtree toggles.
 * @returns Updated checked row ids.
 */
export function cascade(t: Children, checked: readonly string[], id: string): string[] {
  const to = triState(t, checked, id) !== 'checked';
  const set = new Set(checked);
  for (const x of subtree(t, id)) { if (to) set.add(x); else set.delete(x); }
  for (const p of Object.keys(t)) {
    if (!(t[p] ?? []).length) continue;
    if (triState(t, [...set], p) === 'checked') set.add(p); else set.delete(p);
  }
  return [...set];
}

/**
 * A column of a tree grid. `tree: true` names the ONE column the hierarchy is drawn in — the expander,
 * the depth guides and the child count. Exactly one column carries it, and when none does the first
 * visible column is used, so a project whose tree column is not first has somewhere to say so.
 */
export interface TreeColumn extends Column { tree?: boolean }
export interface TGProps extends PTProps {
  columns: readonly TreeColumn[];
  rowKey: string; childrenField?: string;
  loadChildren?: ((row: Row) => Promise<readonly Row[]>) | null;
  selectionMode?: 'none' | 'single' | 'cascade' | null; editable?: boolean; loading?: boolean; error?: string | null;
}
export interface TGState extends PTState {
  expanded: readonly string[]; checked: readonly string[]; loaded: Readonly<Record<string, readonly Row[]>>; pending: readonly string[]; editing: string | null;
}
export type TGAction = PTAction
  | { type: 'toggle'; id: string } | { type: 'childrenLoaded'; id: string; rows: readonly Row[] } | { type: 'childrenFailed'; id: string }
  | { type: 'check'; id: string } | { type: 'enterCell'; id: string } | { type: 'cellChange'; id: string; column: string; value: unknown };

export interface Tree { children: Children; parent: Readonly<Record<string, string | null>>; rows: Readonly<Record<string, Row>>; roots: readonly string[]; lazy: readonly string[] }
/**
 * The tree of the loaded page. A second row sharing a rowKey value is skipped with its whole subtree.
 *
 * @param s - Tree-grid state.
 * @param p - Tree-grid props.
 * @returns The derived tree.
 */
export function treeOf(s: TGState, p: TGProps): Tree {
  const cf = p.childrenField ?? 'children';
  const children: Record<string, string[]> = {}; const parent: Record<string, string | null> = {}; const rows: Record<string, Row> = {}; const lazy: string[] = [];
  const walk = (list: readonly Row[], par: string | null): string[] => list.flatMap((r) => {
    const id = String(r[p.rowKey]);
    if (id in rows) return [];
    rows[id] = r; parent[id] = par;
    const own = r[cf];
    const kids = Array.isArray(own) ? (own as readonly Row[]) : s.loaded[id];
    // Only a page row can be lazy; nested childrenField rows are leaves.
    if (par === null && !Array.isArray(own) && p.loadChildren && !s.loaded[id]) lazy.push(id);
    children[id] = kids ? walk(kids, id) : [];
    return [id];
  });
  const roots = walk(s.rows, null);
  return { children, parent, rows, roots, lazy };
}
/**
 * Return whether the row has children or can load them lazily.
 *
 * @param t - Derived tree.
 * @param id - Row id.
 * @returns True when the row is a parent.
 */
export const isParent = (t: Tree, id: string): boolean => (t.children[id]?.length ?? 0) > 0 || t.lazy.includes(id);
/**
 * Compute the row's nesting depth.
 *
 * @param t - Derived tree.
 * @param id - Row id.
 * @returns Zero-based depth.
 */
export const depthOf = (t: Tree, id: string): number => { let d = 0; for (let x = t.parent[id]; x; x = t.parent[x]) d++; return d; };
/**
 * Return the ancestor ids of the row, root first.
 *
 * @param t - Derived tree.
 * @param id - Row id.
 * @returns Ancestor ids from root to parent.
 */
export const ancestorsOf = (t: Tree, id: string): string[] => { const out: string[] = []; for (let x = t.parent[id]; x; x = t.parent[x]) out.unshift(x); return out; };
/**
 * Rows in render order whose ancestors are all expanded.
 *
 * @param t - Derived tree.
 * @param expanded - Expanded row ids.
 * @returns Visible row ids in order.
 */
export function visibleIds(t: Tree, expanded: readonly string[]): string[] {
  const walk = (ids: readonly string[]): string[] => ids.flatMap((id) => [id, ...(expanded.includes(id) ? walk(t.children[id] ?? []) : [])]);
  return walk(t.roots);
}

/**
 * Convert a value to a finite number, or null.
 *
 * @param v - Raw cell value.
 * @returns The number when finite, otherwise null.
 */
const num = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null);
/**
 * Aggregate the column values with the requested operation.
 *
 * @param op - Aggregate operation.
 * @param raw - Raw cell values.
 * @returns The aggregate number, or null when undefined.
 */
function aggregate(op: ColumnAggregate['op'], raw: readonly unknown[]): number | null {
  if (op === 'count') return raw.length;
  if (op === 'countDistinct') return new Set(raw).size;
  const xs = raw.map(num).filter((x): x is number => x !== null).sort((a, b) => a - b);
  if (!xs.length) return null;
  const sum = xs.reduce((a, b) => a + b, 0); const avg = sum / xs.length;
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
/**
 * A parent's roll-up: the column's aggregate over its own children, distinct from its own value.
 *
 * @param t - Derived tree.
 * @param p - Tree-grid props.
 * @param id - Parent row id.
 * @param col - Column key.
 * @returns Formatted roll-up text, or null when none.
 */
export function subtotalOf(t: Tree, p: TGProps, id: string, col: string): string | null {
  const c = p.columns.find((x) => x.key === col);
  const kids = t.children[id] ?? [];
  if (!c?.aggregate || !kids.length) return null;
  return formatTotal(c, aggregate(c.aggregate.op, kids.map((k) => t.rows[k]?.[col])), p.locale);
}
/**
 * Whether the roll-up has anything the row's own value does not already say. A parent whose own value IS
 * the sum of its children is the ordinary case, and printing both made one cell carry the same number
 * twice. When they ARE the same number the caller shows the value alone; when they differ the roll-up is
 * a second, genuinely different measure and is shown as one.
 *
 * @param t - Derived tree.
 * @param p - Tree-grid props.
 * @param id - Parent row id.
 * @param col - Column key.
 * @returns True when the roll-up differs from the row's own value.
 */
export function rollupDiffers(t: Tree, p: TGProps, id: string, col: string): boolean {
  const c = p.columns.find((x) => x.key === col);
  const kids = t.children[id] ?? [];
  if (!c?.aggregate || !kids.length) return false;
  const own = t.rows[id]?.[col];
  const rolled = aggregateValue(c.aggregate.op, kids.map((k) => t.rows[k]?.[col]));
  if (typeof own === 'number' && typeof rolled === 'number') return Math.abs(own - rolled) > 1e-9;
  if (own === null || own === undefined) return rolled !== null;
  return true; // non-numeric own value vs numeric roll-up is a different measure
}
/**
 * The column the hierarchy is drawn in: the one column that declares `tree`, else the first visible one.
 *
 * @param p - Tree-grid props.
 * @param visible - Visible column keys.
 * @returns The tree column key.
 */
export const treeColumnKey = (p: TGProps, visible: readonly string[]): string =>
  p.columns.find((c) => c.tree && visible.includes(c.key))?.key ?? visible[0] ?? p.columns[0]?.key ?? '';
/**
 * A parent cell whose children are present is read-only, so a roll-up is never typed over.
 *
 * @param t - Derived tree.
 * @param p - Tree-grid props.
 * @param id - Row id.
 * @returns True when the cell is editable.
 */
export const cellEditable = (t: Tree, p: TGProps, id: string): boolean => !!p.editable && id in t.rows && !(t.children[id]?.length);

/**
 * Return the focused row id, when focus is on a row.
 *
 * @param s - Tree-grid state.
 * @returns Focused row id or null.
 */
const focusedId = (s: TGState): string | null => (s.focus?.kind === 'row' ? s.focus.id : null);
/**
 * Build a focus action for a row id.
 *
 * @param id - Row id, or undefined to clear focus.
 * @returns Focus action, or null when undefined.
 */
const focusTo = (id: string | undefined): TGAction | null => (id === undefined ? null : { type: 'focus', focus: { kind: 'row', id } });
const KEY = 'ui:tree-grid:expanded:<tree-grid id>';
const DECLARED = ['expanded', 'collapsed', 'checked', 'mixed', 'selected', 'read-only', 'loading', 'empty', 'error'] as const;

/**
 * Initial tree-grid state: every row starts collapsed.
 *
 * @param p - Tree-grid props.
 * @returns Initial state.
 */
export function treeInit(p: TGProps): TGState {
  // never seeded: every row starts collapsed
  return { ...tableInit(p), expanded: [], checked: [], loaded: {}, pending: [], editing: null };
}

/**
 * Reduce one action into the next tree-grid state and emissions.
 *
 * @param s - Current state.
 * @param a - Action to apply.
 * @param p - Tree-grid props.
 * @returns State step with emissions.
 */
export function treeReduce(s: TGState, a: TGAction, p: TGProps): Step<TGState> {
  switch (a.type) {
    case 'toggle': {
      const t = treeOf(s, p);
      if (!isParent(t, a.id)) return step(s);
      const open = !s.expanded.includes(a.id);
      const emit: Emit[] = [{ name: 'onToggle', payload: { rowKey: a.id, expanded: open } }];
      let pending = s.pending;
      if (open && t.lazy.includes(a.id) && !pending.includes(a.id)) { pending = [...pending, a.id]; emit.push({ name: '$loadChildren', payload: { rowKey: a.id } }); }
      const f = focusedId(s);
      // focus returns to the collapsed row
      const focus = !open && f !== null && ancestorsOf(t, f).includes(a.id) ? { kind: 'row' as const, id: a.id } : s.focus;
      return step({ ...s, expanded: open ? [...s.expanded, a.id] : s.expanded.filter((x) => x !== a.id), pending, focus }, ...emit);
    }
    case 'childrenLoaded':
      return s.pending.includes(a.id) ? step({ ...s, loaded: { ...s.loaded, [a.id]: a.rows }, pending: s.pending.filter((x) => x !== a.id) }) : step(s);
    case 'childrenFailed':
      return step({ ...s, pending: s.pending.filter((x) => x !== a.id), expanded: s.expanded.filter((x) => x !== a.id) });
    case 'check': {
      const mode = p.selectionMode ?? 'none';
      const t = treeOf(s, p);
      if (mode === 'none' || !(a.id in t.rows)) return step(s);
      const checked = mode === 'cascade' ? cascade(t.children, s.checked, a.id) : s.checked.includes(a.id) ? [] : [a.id];
      return step({ ...s, checked }, { name: 'onSelectionChange', payload: checked });
    }
    case 'enterCell': return cellEditable(treeOf(s, p), p, a.id) ? step({ ...s, editing: a.id }) : step(s);
    case 'cellChange':
      return cellEditable(treeOf(s, p), p, a.id) ? step(s, { name: 'onCellChange', payload: { rowKey: a.id, column: a.column, value: a.value } }) : step(s);
    default: {
      const r = tableReduce(s, a, p);
      let next: TGState = { ...s, ...r.state };
      const emit = [...r.emit];
      if ((a.type === 'sort' || a.type === 'filter') && r.emit.some((e) => e.name === 'onQueryChange') && s.checked.length) {
        // the base rule: a new sort / filter clears the selection
        next = { ...next, checked: [] };
        emit.push({ name: 'onSelectionChange', payload: [] });
      }
      if (a.type === 'loaded' && r.state !== s) {
        const t = treeOf(next, p);
        // an expanded key absent from the current rows is dropped
        const expanded = next.expanded.filter((id) => id in t.rows);
        const load = expanded.filter((id) => t.lazy.includes(id) && !next.pending.includes(id));
        next = { ...next, expanded, pending: [...next.pending, ...load] };
        emit.push(...load.map((id) => ({ name: '$loadChildren', payload: { rowKey: id } })));
      }
      return step(next, ...emit);
    }
  }
}

/**
 * Compute the declared states of the tree grid.
 *
 * @param s - Tree-grid state.
 * @param p - Tree-grid props.
 * @returns Active state names.
 */
export function treeStates(s: TGState, p: TGProps): string[] {
  const out = new Set<string>(tableStates(s, p).filter((x) => x === 'loading' || x === 'empty' || x === 'error'));
  if (p.loading) out.add('loading');
  if (p.error) { out.add('error'); out.delete('empty'); }
  const t = treeOf(s, p);
  const parents = Object.keys(t.rows).filter((id) => isParent(t, id));
  if (parents.some((id) => s.expanded.includes(id))) out.add('expanded');
  if (parents.some((id) => !s.expanded.includes(id))) out.add('collapsed');
  const mode = p.selectionMode ?? 'none';
  if (mode === 'cascade' && s.checked.length) out.add('checked');
  if (mode === 'cascade' && parents.some((id) => triState(t.children, s.checked, id) === 'mixed')) out.add('mixed');
  if (mode === 'single' && s.checked.length) out.add('selected');
  if (!p.editable) out.add('read-only');
  for (const h of hostStates(p, DECLARED)) out.add(h);
  return [...out];
}

/**
 * Return the card title text for a row.
 *
 * @param s - Tree-grid state.
 * @param p - Tree-grid props.
 * @param row - Row data.
 * @returns Title text.
 */
const titleOf = (s: TGState, p: TGProps, row: Row): string => {
  const k = cardLayout(p, s.visible).title; const c = k ? p.columns.find((x) => x.key === k) : undefined;
  return c ? formatCell(c, row) : String(row[p.rowKey]);
};
/**
 * The parts of one row: row, the expander control (parents only), the selection indicator, and the phone
 * card's ancestors breadcrumb.
 *
 * @param s - Tree-grid state.
 * @param p - Tree-grid props.
 * @param id - Row id.
 * @returns Part attributes for the row.
 */
export function rowAttrs(s: TGState, p: TGProps, id: string): PartAttrs {
  const t = treeOf(s, p);
  const row = t.rows[id];
  if (!row) return {};
  const parent = isParent(t, id);
  const open = s.expanded.includes(id);
  const mode = p.selectionMode ?? 'none';
  const tri = triState(t.children, s.checked, id);
  const path = ancestorsOf(t, id).map((a) => titleOf(s, p, t.rows[a]!));
  return {
    row: { role: 'row', 'aria-level': String(depthOf(t, id) + 1), 'aria-expanded': parent ? String(open) : undefined,
      'aria-selected': mode === 'single' ? String(s.checked.includes(id)) : undefined, 'aria-busy': s.pending.includes(id) ? 'true' : undefined },
    ...(parent ? { control: { 'aria-expanded': String(open), 'aria-label': titleOf(s, p, row) } } : {}),
    ...(mode === 'cascade' ? { indicator: { role: 'checkbox', 'aria-checked': tri === 'mixed' ? 'mixed' : String(tri === 'checked'), 'aria-label': titleOf(s, p, row) } } : {}),
    ...(phoneFrame(p) && path.length ? { ancestors: { 'aria-label': path.join(' / ') } } : {}),
  };
}
/**
 * Skeleton rows while loadChildren runs, at the loading row's own indent (aria-level of its children).
 *
 * @param s - Tree-grid state.
 * @param p - Tree-grid props.
 * @returns Pending skeleton row descriptors.
 */
export const pendingRows = (s: TGState, p: TGProps): { rowKey: string; level: number }[] => {
  const t = treeOf(s, p);
  return s.pending.filter((id) => id in t.rows).map((id) => ({ rowKey: id, level: depthOf(t, id) + 2 }));
};
/**
 * Resolve the localized texts for the tree grid.
 *
 * @param s - Tree-grid state.
 * @param p - Tree-grid props.
 * @param env - Translation environment.
 * @returns Text key/value map.
 */
export function texts(s: TGState, p: TGProps, env: Env): Readonly<Record<string, string>> {
  const st = treeStates(s, p);
  const pg = pagerOf(s);
  return {
    range: env.t('range', rangeOf(s.query, s.fetch.result?.count ?? 0)),
    'page-indicator': env.t('pageIndicator', { page: pg.page, pages: pg.pages }),
    'rollup-label': env.t('rollUp'),
    ...(st.includes('error') ? { error: p.error || env.t('error'), retry: env.t('retry') } : {}),
    ...(st.includes('empty') ? { empty: env.t('empty') } : {}),
  };
}

export const core: Core<TGProps, TGState, TGAction> = {
  id: 'tree-grid', contractVersion: CONTRACT_VERSION,
  messages: MESSAGES,
  init: treeInit,
  reduce: treeReduce,
  states: treeStates,
  keyboard: {
    ArrowDown: (s, p) => { const v = visibleIds(treeOf(s, p), s.expanded); const f = focusedId(s); return focusTo(v[f === null ? 0 : v.indexOf(f) + 1]); },
    ArrowUp: (s, p) => { const v = visibleIds(treeOf(s, p), s.expanded); const f = focusedId(s); const i = f === null ? -1 : v.indexOf(f); return i > 0 ? focusTo(v[i - 1]) : null; },
    Home: (s, p) => focusTo(visibleIds(treeOf(s, p), s.expanded)[0]),
    End: (s, p) => { const v = visibleIds(treeOf(s, p), s.expanded); return focusTo(v[v.length - 1]); },
    ArrowRight: (s, p) => {
      const f = focusedId(s); const t = treeOf(s, p);
      if (f === null || !isParent(t, f)) return null;
      return s.expanded.includes(f) ? focusTo(t.children[f]?.[0]) : { type: 'toggle', id: f };
    },
    ArrowLeft: (s, p) => {
      const f = focusedId(s); const t = treeOf(s, p);
      if (f === null) return null;
      if (isParent(t, f) && s.expanded.includes(f)) return { type: 'toggle', id: f };
      return focusTo(t.parent[f] ?? undefined);
    },
    Space: (s, p) => { const f = focusedId(s); return f !== null && (p.selectionMode ?? 'none') !== 'none' ? { type: 'check', id: f } : null; },
    Enter: (s, p) => { const f = focusedId(s); return f !== null && cellEditable(treeOf(s, p), p, f) ? { type: 'enterCell', id: f } : null; },
  },
  attrs(s, p): PartAttrs {
    const st = treeStates(s, p);
    const f = focusedId(s);
    const failed = st.includes('error');
    const loading = st.includes('loading');
    const lazy = pendingRows(s, p)[0];
    return {
      root: { role: 'treegrid', 'aria-busy': loading ? 'true' : 'false', 'data-state': st.join(' '), 'data-frame': phoneFrame(p) ? (p.narrow?.layout ?? 'card') : 'grid' },
      header: { role: 'rowgroup' },
      ...(failed ? { error: { role: 'alert' } } : { body: { role: 'rowgroup' } }),
      ...(loading && !failed ? { skeleton: { 'aria-hidden': 'true' } } : lazy ? { skeleton: { 'aria-hidden': 'true', 'data-level': String(lazy.level) } } : {}),
      ...(st.includes('empty') ? { empty: { role: 'status' } } : {}),
      ...(f !== null ? rowAttrs(s, p, f) : {}),
      ...(f !== null && s.editing === f ? { cell: { role: 'gridcell', 'aria-readonly': 'false' } } : {}),
    };
  },
  persistKeys: (p) => [storageKey(KEY, p.id)],
  // Also saves and restores the base table's keys unchanged.
  persist: {
    save: (s, p) => ({ ...table.persist?.save(s, p), [storageKey(KEY, p.id)]: [...s.expanded] }),
    restore(s, p, stored) {
      const b = { ...s, ...table.persist?.restore(s, p, stored) };
      const v = stored[storageKey(KEY, p.id)];
      // corrupt: nothing expanded
      if (!Array.isArray(v) || !v.every((x): x is string => typeof x === 'string')) return b;
      return { ...b, expanded: v.filter((x, i) => v.indexOf(x) === i) };
    },
  },
};
