/**
 * Lineage graph core: breadth-first traversal, selection, expansion and attributes.
 */
import { CONTRACT_VERSION, hostStates, step, type Attrs, type Core, type Env, type Host, type PartAttrs, type Step } from '../_kit/core';
import { panInit, panReduce, type PanAction, type PanState } from '../_shared/pan/core';

const MESSAGES = {"traversal": "Traversal", "depth": "Depth", "reset": "Reset", "in": "Inputs", "out": "Outputs", "selected": "Selected", "navigate": "Open {name}", "loading": "Loading…", "empty": "No lineage", "error": "Could not load lineage.", "retry": "Retry", "expand": "Expand {name}", "collapse": "Collapse {name}"} as const;

/** The axis the trace walks. `in` follows a node's sources, `out` its consumers; the label is the host's. */
export type Traversal = 'in' | 'out';
/** One row of the graph's selection panel: the host chooses both the label and the value. */
export interface SelectionRow { label: string; value: string }
/** A node carries no vocabulary of its own: `type` is a key of the `types` map the host supplies. */
export interface LineageNode { id: string; label: string; type: string; detail: string | null; href: string | null; hasChildren: boolean }
/** ONE edge type for both modes. `from`/`to` name nodes; `type` is a key of the `types` map. `id` is the
 *  lineage mode's own edge id -- absent, `from>to` names it -- and `label` is the process mode's own word
 *  for the move, drawn on the edge; the lineage mode prints its type's word when it carries none. */
export interface GraphEdge { id?: string; from: string; to: string; type?: string | null; label?: string | null }
export interface LGProps extends Host {
  id: string; nodes: readonly LineageNode[]; edges: readonly GraphEdge[]; rootId: string; traversal: Traversal;
  /** undefined means the graph holds its own selection; a value means the host owns it. */
  selectedId?: string | null;
  /** undefined means the expanded set is internal, seeded at the rootId alone. */
  expandedIds?: readonly string[] | null;
}
export interface LGState { expanded: readonly string[]; selected: string | null; focus: string | null; pan: PanState }
export type LGAction =
  | { type: 'focus'; id: string } | { type: 'step'; by: 1 | -1 } | { type: 'toggle'; id: string }
  | { type: 'select'; id: string } | { type: 'clear' } | { type: 'navigate'; href: string }
  | { type: 'pan'; a: PanAction } | { type: 'retry' };
export interface Placed { id: string; depth: number; row: number }

const DECLARED = ['expanded', 'collapsed', 'selected', 'current', 'loading', 'empty', 'error'] as const;
const PAN = { min: 0.25, max: 4 };

/**
 * Breadth-first from the root, through expanded nodes only. The root is always DRAWN -- it is where the
 * walk starts -- but it is no longer always open: once the root leaves the expanded set the trace
 * collapses to its own card alone, which is what collapsing means on every other node.
 * An edge renders only while both ends are reachable. `traversal` picks the axis the walk follows.
 *
 * @param p - Lineage graph props.
 * @param expanded - Ids currently expanded.
 * @returns Reachable nodes with placement and the edges between them.
 */
export function reachable(p: LGProps, expanded: readonly string[]): { nodes: Placed[]; edges: GraphEdge[] } {
  const known = new Set(p.nodes.map((x) => x.id));
  if (!known.has(p.rootId)) return { nodes: [], edges: [] };
  const inbound = p.traversal === 'in';
  const depth = new Map<string, number>([[p.rootId, 0]]);
  const queue = [p.rootId];
  for (let i = 0; i < queue.length; i++) {
    const id = queue[i] as string;
    if (!expanded.includes(id)) continue;
    const d = depth.get(id)! + 1;
    for (const e of p.edges) {
      const next = inbound ? (e.to === id ? e.from : null) : (e.from === id ? e.to : null);
      if (next !== null && known.has(next) && !depth.has(next)) { depth.set(next, d); queue.push(next); }
    }
  }
  const rows = new Map<number, number>();
  const nodes = [...depth].map(([id, d]) => { const row = rows.get(d) ?? 0; rows.set(d, row + 1); return { id, depth: d, row }; });
  return { nodes, edges: p.edges.filter((e) => depth.has(e.from) && depth.has(e.to)) };
}

/**
 * The expanded set the graph is drawing: the host's when it owns one, else the graph's own.
 *
 * @param s - Component state.
 * @param p - Lineage graph props.
 * @returns Expanded node ids.
 */
export const openSet = (s: LGState, p: LGProps): readonly string[] => p.expandedIds ?? s.expanded;
/**
 * The selected node's id: the host's when it owns one, else the graph's own.
 *
 * @param s - Component state.
 * @param p - Lineage graph props.
 * @returns Selected node id, or null.
 */
export const selectedOf = (s: LGState, p: LGProps): string | null =>
  (p.selectedId !== undefined ? p.selectedId : s.selected) ?? null;

/**
 * Node ids in traversal order for the current selection and expanded set.
 *
 * @param p - Lineage graph props.
 * @param s - Component state.
 * @returns Ordered node ids.
 */
const order = (p: LGProps, s: LGState) => reachable(p, openSet(s, p)).nodes.map((x) => x.id);
/**
 * Find one node by id.
 *
 * @param p - Lineage graph props.
 * @param id - Node id to find.
 * @returns The node, or null when absent.
 */
const node = (p: LGProps, id: string | null) => p.nodes.find((x) => x.id === id) ?? null;
/**
 * Produce a state with a new expanded id set.
 *
 * @param s - Component state.
 * @param p - Lineage graph props.
 * @param ids - Expanded node ids.
 * @returns Updated component state.
 */
const setOpen = (s: LGState, p: LGProps, ids: readonly string[]): LGState => ({ ...s, expanded: ids });

/**
 * A node's relationship text, so the graph carries its connectivity and not just named cards (W7).
 *
 * @param p - Lineage graph props.
 * @param id - Node id to describe.
 * @returns Incoming and outgoing neighbour labels.
 */
export function relations(p: LGProps, id: string): { out: string[]; in: string[] } {
  const label = (x: string) => p.nodes.find((n) => n.id === x)?.label ?? x;
  return {
    out: p.edges.filter((e) => e.from === id).map((e) => label(e.to)),
    in: p.edges.filter((e) => e.to === id).map((e) => label(e.from)),
  };
}

/**
 * Apply one lineage graph action to the state.
 *
 * @param s - Component state.
 * @param a - Action to apply.
 * @param p - Lineage graph props.
 * @returns Updated state and any emitted event.
 */
function reduce(s: LGState, a: LGAction, p: LGProps): Step<LGState> {
  switch (a.type) {
    case 'focus': return step({ ...s, focus: a.id });
    case 'step': {
      const ids = order(p, s); const i = ids.indexOf(s.focus ?? '');
      return step({ ...s, focus: ids[Math.min(ids.length - 1, Math.max(0, i + a.by))] ?? s.focus });
    }
    case 'toggle': {
      const n = node(p, a.id);
      if (!n?.hasChildren) return step(s);
      const open = openSet(s, p);
      const expanded = !open.includes(a.id);
      const emit = { name: 'onToggle', payload: { id: a.id, expanded } };
      if (p.expandedIds != null) return step(s, emit); // controlled: owner applies
      return step(setOpen(s, p, expanded ? [...open, a.id] : open.filter((x) => x !== a.id)), emit);
    }
    case 'select': {
      const n = node(p, a.id);
      return n ? step({ ...s, selected: n.id, focus: n.id }, { name: 'onSelect', payload: n.id }) : step(s);
    }
    case 'clear': // Escape: ask the owner to close the panel
      return step({ ...s, selected: null, focus: s.focus, pan: panReduce(s.pan, { type: 'deactivate' }, PAN) },
        { name: 'onSelect', payload: null });
    case 'navigate': return step(s, { name: 'onNavigate', payload: a.href });
    case 'pan': return step({ ...s, pan: panReduce(s.pan, a.a, PAN) });
    case 'retry': return step(s, { name: 'onRetry' });
  }
}

/**
 * Declare the current state vocabulary of the lineage graph.
 *
 * @param s - Component state.
 * @param p - Lineage graph props.
 * @returns Active state names.
 */
function states(s: LGState, p: LGProps): string[] {
  if (p.nodes.length === 0) return ['empty', ...hostStates(p, DECLARED)];
  const open = openSet(s, p);
  const vis = reachable(p, open).nodes.map((x) => x.id);
  const out: string[] = [];
  if (vis.includes(p.rootId)) out.push('current');
  if (open.some((x) => x !== p.rootId && vis.includes(x))) out.push('expanded');
  // Off the set, not the root: any node with children outside it reads collapsed.
  if (vis.some((id) => node(p, id)?.hasChildren && !open.includes(id))) out.push('collapsed');
  if (selectedOf(s, p)) out.push('selected');
  return [...out, ...hostStates(p, DECLARED)];
}

/**
 * Attributes for one instance of the `node` part, and for its separate disclosure control, named Expand/Collapse <label>.
 *
 * @param s - Component state.
 * @param p - Lineage graph props.
 * @param env - Render environment with base id and translator.
 * @param id - Node id.
 * @returns Node attributes and optional disclosure attributes.
 */
export function nodeAttrs(s: LGState, p: LGProps, env: Env, id: string): { node: Attrs; disclosure: Attrs | null } {
  const n = node(p, id);
  // The root's disclosure and aria-expanded follow the expanded set, not a free pass.
  const open = openSet(s, p).includes(id);
  const st = [id === p.rootId ? 'current' : '', n?.hasChildren ? (open ? 'expanded' : 'collapsed') : '', selectedOf(s, p) === id ? 'selected' : ''].filter(Boolean).join(' ');
  return {
    // role=group allows no aria-selected; selection lives in aria-label and data-state.
    node: {
      id: `${env.baseId}-node-${id}`, role: 'group', 'aria-label': n?.label,
      'aria-current': id === p.rootId ? 'true' : undefined,
      tabindex: s.focus === id ? '0' : '-1', 'data-state': st || undefined,
    },
    disclosure: n?.hasChildren ? { 'aria-expanded': open ? 'true' : 'false', 'aria-controls': `${env.baseId}-pane`, 'aria-label': env.t(open ? 'collapse' : 'expand', { name: n.label }) } : null,
  };
}
/**
 * Attributes for one edge of the graph.
 *
 * @param e - Edge to describe.
 * @returns Edge attributes.
 */
export const edgeAttrs = (e: GraphEdge): Attrs => ({ 'aria-hidden': 'true', 'data-type': e.type ?? undefined });

/**
 * Attributes for every part of the lineage graph.
 *
 * @param s - Component state.
 * @param p - Lineage graph props.
 * @param env - Render environment with base id and translator.
 * @returns Attributes keyed by part name.
 */
function attrs(s: LGState, p: LGProps, env: Env): PartAttrs {
  const st = states(s, p);
  const has = (x: string) => st.includes(x);
  const sel = selectedOf(s, p);
  const out: Record<string, Attrs> = {
    root: { 'aria-labelledby': `${env.baseId}-header`, 'aria-busy': has('loading') ? 'true' : undefined, 'data-state': st.join(' ') },
    header: { id: `${env.baseId}-header` },
    toolbar: { role: 'toolbar', 'aria-label': env.t('traversal') },
    pane: { id: `${env.baseId}-pane`, role: 'group', 'aria-label': env.t('traversal'), 'data-pan': s.pan.active ? 'active' : 'idle' },
  };
  if (sel) out.inspector = { 'aria-labelledby': `${env.baseId}-node-${sel}`, 'data-state': 'selected' };
  // empty/error are composed frames with own live roots; a role here would nest two.
  if (has('loading')) out.skeleton = { 'aria-hidden': 'true' };
  return out;
}

export const core: Core<LGProps, LGState, LGAction> = {
  id: 'lineage-graph', contractVersion: CONTRACT_VERSION,
  messages: MESSAGES,
  init: (p) => ({ expanded: [p.rootId], selected: null, focus: p.rootId, pan: panInit() }),
  reduce,
  states,
  keyboard: {
    ArrowDown: () => ({ type: 'step', by: 1 }),
    ArrowUp: () => ({ type: 'step', by: -1 }),
    Enter: (s) => (s.focus ? { type: 'select', id: s.focus } : null),
    Space: (s) => (s.focus ? { type: 'select', id: s.focus } : null),
    Escape: (s, p) => (selectedOf(s, p) || s.pan.active ? { type: 'clear' } : null),
  },
  attrs,
  // Graph persists nothing: selection and expansion belong to the host.
  persistKeys: () => [],
};
