/**
 * The `mode="process"` core for the graph component: longest-path layering, run state and folding.
 */
import { CONTRACT_VERSION, hostStates, step, type Attrs, type Core, type Env, type Host, type PartAttrs, type Step } from '../_kit/core';
import { panInit, panReduce, type PanAction, type PanState } from '../_shared/pan/core';
import type { GraphEdge } from './core';

// Both modes share one catalogue; the process empty word stays `noSteps`.
const MESSAGES = { "notStarted": "Not started", "running": "Running", "done": "Done", "retry": "Retry", "collapsed": "{count} steps", "after": "after: {predecessor}", "noSteps": "No steps", "failed": "Failed" } as const;

export type RunState = 'queued' | 'running' | 'succeeded' | 'failed';
export type Orientation = 'horizontal' | 'vertical';
/** `nodes` is `Array<object>` in the contract; the binding narrows each entry to this shape.
 *  `type` is a key of the `types` map the host supplies: the component owns no step vocabulary. */
export interface ProcessNode { id: string; label: string; type: string; state?: RunState | null; dependsOn?: readonly string[]; childCount?: number | null; error?: string | null }
export interface ProcessProps extends Host {
  id: string; nodes: readonly ProcessNode[]; edges: readonly GraphEdge[];
  currentNodeId?: string | null; orientation?: Orientation; showRunPath?: boolean;
  /** undefined means the graph holds its own selection; a value means the host owns it. */
  selectedId?: string | null;
  /** undefined means the expanded set is internal: every sub-process starts folded. */
  expandedIds?: readonly string[] | null;
}
export interface ProcessState { selected: string | null; expanded: readonly string[]; focus: string | null; pan: PanState }
export type ProcessAction =
  | { type: 'focus'; id: string } | { type: 'select'; id: string } | { type: 'close' }
  | { type: 'toggle'; id: string; open?: boolean } | { type: 'pan'; a: PanAction } | { type: 'retry' };
export type EdgeState = 'solid' | 'idle' | 'dashed';

const DECLARED = ['queued', 'running', 'succeeded', 'failed', 'current', 'selected', 'collapsed', 'loading', 'empty'] as const;
const PAN = { min: 0.25, max: 4 };
const WORD: Readonly<Record<RunState, keyof typeof MESSAGES | null>> = { queued: 'notStarted', running: 'running', succeeded: 'done', failed: null };

/**
 * Longest-path layering. An edge whose endpoint is absent is dropped (and reported in `unknown`),
 * never rendered as a dangling node; a cycle's back edge is drawn but ignored for layering.
 * Vertical is one column: every node its own row, in dependency order.
 *
 * @param nodes - Nodes to lay out.
 * @param ts - Edges between nodes.
 * @param orientation - Horizontal or vertical layout.
 * @returns The layered graph.
 */
export function layOut(nodes: readonly { id: string }[], ts: readonly GraphEdge[], orientation: Orientation) {
  const ids = new Set(nodes.map((n) => n.id));
  const edges = ts.filter((t) => ids.has(t.from) && ids.has(t.to));
  const unknown = [...new Set(ts.flatMap((t) => [t.from, t.to]).filter((id) => !ids.has(id)))];
  const mark = new Map<string, 1 | 2>(); const back = new Set<number>();
  const visit = (id: string): void => {
    mark.set(id, 1);
    edges.forEach((e, i) => { if (e.from !== id) return; const m = mark.get(e.to); if (m === 1) back.add(i); else if (!m) visit(e.to); });
    mark.set(id, 2);
  };
  nodes.forEach((n) => { if (!mark.has(n.id)) visit(n.id); });
  const dag = edges.filter((_, i) => !back.has(i));
  const layer = new Map<string, number>(nodes.map((n) => [n.id, 0]));
  const at = (id: string) => layer.get(id)!;
  for (let pass = 0; pass < nodes.length; pass++) {
    let changed = false;
    for (const e of dag) if (at(e.to) < at(e.from) + 1) { layer.set(e.to, at(e.from) + 1); changed = true; }
    if (!changed) break;
  }
  const count = new Map<number, number>();
  const placed = nodes.map((n) => { const l = at(n.id); const index = count.get(l) ?? 0; count.set(l, index + 1); return { id: n.id, layer: l, index }; });
  const column = [...placed].sort((a, b) => a.layer - b.layer).map((n, row) => ({ id: n.id, layer: row, index: 0 }));
  return { orientation, edges, unknown, nodes: orientation === 'vertical' ? column : placed };
}

/**
 * The given edges plus every node's dependency list, deduplicated: the edges the graph draws.
 *
 * @param p - Process props.
 * @returns The deduplicated edges.
 */
export function edgesOf(p: ProcessProps): GraphEdge[] {
  const seen = new Set<string>(); const out: GraphEdge[] = [];
  const add = (t: GraphEdge) => { const k = `${t.from}>${t.to}`; if (!seen.has(k)) { seen.add(k); out.push(t); } };
  p.edges.forEach(add);
  p.nodes.forEach((n) => (n.dependsOn ?? []).forEach((d) => add({ from: d, to: n.id, type: null, label: null })));
  return out;
}
/**
 * Lay out the graph from props.
 *
 * @param p - Process props.
 * @returns The layered graph.
 */
export const graph = (p: ProcessProps) => layOut(p.nodes, edgesOf(p), p.orientation ?? 'horizontal');

/**
 * A node's incoming edges, earliest layer first (dependency order).
 *
 * @param p - Process props.
 * @param id - Node id.
 * @returns Predecessor node ids.
 */
export function predecessors(p: ProcessProps, id: string): string[] {
  const g = graph(p); const layer = new Map(g.nodes.map((n) => [n.id, n.layer]));
  return g.edges.filter((e) => e.to === id && e.from !== id).map((e) => e.from)
    .sort((a, b) => layer.get(a)! - layer.get(b)!);
}

/**
 * Find one node by id.
 *
 * @param p - Process props.
 * @param id - Node id or null.
 * @returns The node, or null.
 */
const node = (p: ProcessProps, id: string | null) => p.nodes.find((n) => n.id === id) ?? null;
/**
 * The run is at one node: currentNodeId, else the first node the data reports running.
 *
 * @param p - Process props.
 * @returns The current node id, or null.
 */
export const currentOf = (p: ProcessProps): string | null =>
  node(p, p.currentNodeId ?? null)?.id ?? p.nodes.find((n) => n.state === 'running')?.id ?? null;
/**
 * Two nodes are never both running: only the current node carries it.
 *
 * @param p - Process props.
 * @param id - Node id.
 * @returns The node run state.
 */
export function nodeState(p: ProcessProps, id: string): RunState {
  if (id === currentOf(p)) return 'running';
  const s = node(p, id)?.state ?? 'queued';
  return s === 'running' ? 'queued' : s;
}

/**
 * Collect a node and all its transitive ancestors.
 *
 * @param p - Process props.
 * @param id - Node id.
 * @returns The node id and its ancestor ids.
 */
function ancestors(p: ProcessProps, id: string): Set<string> {
  const edges = graph(p).edges; const out = new Set<string>([id]); const queue = [id];
  for (let i = 0; i < queue.length; i++) for (const e of edges) if (e.to === queue[i] && !out.has(e.from)) { out.add(e.from); queue.push(e.from); }
  return out;
}
/**
 * Failed sources are dashed; with showRunPath, edges to the current node are solid; the rest idle.
 *
 * @param p - Process props.
 * @param e - Edge to classify.
 * @returns The edge state.
 */
export function edgeState(p: ProcessProps, e: GraphEdge): EdgeState {
  if (nodeState(p, e.from) === 'failed') return 'dashed';
  const cur = currentOf(p);
  if (cur === null || p.showRunPath === false) return 'idle';
  const path = ancestors(p, cur);
  return path.has(e.from) && path.has(e.to) ? 'solid' : 'idle';
}

/**
 * Whether a node can fold: it has children.
 *
 * @param p - Process props.
 * @param id - Node id.
 * @returns True when the node has children.
 */
const collapsible = (p: ProcessProps, id: string) => (node(p, id)?.childCount ?? 0) > 0;
/**
 * The expanded set the graph is drawing: the host's when it owns one, else the graph's own.
 *
 * @param s - Process state.
 * @param p - Process props.
 * @returns Expanded node ids.
 */
export const openSet = (s: ProcessState, p: ProcessProps): readonly string[] => p.expandedIds ?? s.expanded;
/**
 * The selected node's id: the host's when it owns one, else the graph's own.
 *
 * @param s - Process state.
 * @param p - Process props.
 * @returns The selected node id, or null.
 */
export const selectedOf = (s: ProcessState, p: ProcessProps): string | null =>
  (p.selectedId !== undefined ? p.selectedId : s.selected) ?? null;
/**
 * A sub-process is folded while its id is not in the expanded set.
 *
 * @param s - Process state.
 * @param p - Process props.
 * @param id - Node id.
 * @returns True when the node is folded.
 */
export const folded = (s: ProcessState, p: ProcessProps, id: string) => collapsible(p, id) && !openSet(s, p).includes(id);

/**
 * The node's own text: its state word, its folded count, and one 'after:' per predecessor.
 *
 * @param s - Process state.
 * @param p - Process props.
 * @param env - Translation environment.
 * @param id - Node id.
 * @returns The state word, collapsed label and predecessor labels.
 */
export function nodeText(s: ProcessState, p: ProcessProps, env: Env, id: string): { state: string | null; collapsed: string | null; after: string[] } {
  const w = WORD[nodeState(p, id)];
  const label = (x: string) => node(p, x)?.label ?? x;
  return {
    state: w ? env.t(w) : null,
    collapsed: folded(s, p, id) ? env.t('collapsed', { count: node(p, id)!.childCount! }) : null,
    after: predecessors(p, id).map((x) => env.t('after', { predecessor: label(x) })),
  };
}

/**
 * Build the ARIA and data attributes for a node card and its retry control.
 *
 * @param s - Process state.
 * @param p - Process props.
 * @param env - Translation environment.
 * @param id - Node id.
 * @returns Node attributes and optional retry attributes.
 */
export function nodeAttrs(s: ProcessState, p: ProcessProps, env: Env, id: string): { node: Attrs; retry: Attrs | null } {
  const st = nodeState(p, id); const cur = currentOf(p) === id;
  const open = openSet(s, p).includes(id);
  return {
    node: {
      id: `${env.baseId}-node-${id}`, role: 'group', 'aria-label': node(p, id)?.label,
      'aria-current': cur ? 'step' : undefined, 'aria-expanded': collapsible(p, id) ? String(open) : undefined,
      tabindex: s.focus === id ? '0' : '-1',
      'data-state': [st, cur ? 'current' : '', selectedOf(s, p) === id ? 'selected' : '', folded(s, p, id) ? 'collapsed' : ''].filter(Boolean).join(' '),
    },
    retry: st === 'failed' ? { type: 'button' } : null,
  };
}

/**
 * The node that takes initial focus.
 *
 * @param p - Process props.
 * @returns The entry node id, or null.
 */
const entry = (p: ProcessProps) => currentOf(p) ?? p.nodes[0]?.id ?? null;

/**
 * The reading order the arrows walk: the layered order, earliest layer first, so a keyboard reader
 * moves along the run instead of down the array.
 *
 * @param p - Process props.
 * @returns Node ids in reading order.
 */
const walk = (p: ProcessProps): string[] =>
  [...graph(p).nodes].sort((a, b) => a.layer - b.layer || a.index - b.index).map((n) => n.id);

/**
 * The roving tab stop's move: the next (or previous) card in reading order.
 *
 * @param s - Process state.
 * @param p - Process props.
 * @param by - Direction step.
 * @returns The focus action, or null when it cannot move.
 */
function nudgeFocus(s: ProcessState, p: ProcessProps, by: 1 | -1): ProcessAction | null {
  const ids = walk(p);
  if (ids.length === 0) return null;
  const at = ids.indexOf(s.focus ?? '');
  const i = at < 0 ? (by > 0 ? 0 : ids.length - 1) : Math.min(ids.length - 1, Math.max(0, at + by));
  const id = ids[i];
  return id === undefined || id === s.focus ? null : { type: 'focus', id };
}

/**
 * Reduce one action into the next process state and emitted events.
 *
 * @param s - Process state.
 * @param a - Action to apply.
 * @param p - Process props.
 * @returns The state step.
 */
function reduce(s: ProcessState, a: ProcessAction, p: ProcessProps): Step<ProcessState> {
  switch (a.type) {
    case 'focus': return node(p, a.id) ? step({ ...s, focus: a.id }) : step(s);
    case 'select': return node(p, a.id) ? step({ ...s, selected: a.id, focus: a.id }, { name: 'onSelect', payload: a.id }) : step(s);
    case 'close': return step({ ...s, selected: null, pan: panReduce(s.pan, { type: 'deactivate' }, PAN) }, { name: 'onSelect', payload: null });
    case 'toggle': {
      if (!collapsible(p, a.id)) return step(s);
      const open = openSet(s, p);
      const expanded = a.open ?? !open.includes(a.id);
      if (expanded === open.includes(a.id)) return step(s);
      const emit = { name: 'onToggle', payload: { id: a.id, expanded } };
      if (p.expandedIds != null) return step(s, emit); // controlled by owner
      return step({ ...s, expanded: expanded ? [...open, a.id] : open.filter((x) => x !== a.id) }, emit);
    }
    case 'pan': return step({ ...s, pan: panReduce(s.pan, a.a, PAN) });
    case 'retry': return step(s, { name: 'onRetry' });
  }
}

/**
 * List the active state tokens for the frame.
 *
 * @param s - Process state.
 * @param p - Process props.
 * @returns Active state tokens.
 */
function states(s: ProcessState, p: ProcessProps): string[] {
  if (p.nodes.length === 0) return ['empty', ...hostStates(p, DECLARED)];
  const run = new Set(p.nodes.map((n) => nodeState(p, n.id)));
  const out: string[] = (['queued', 'running', 'succeeded', 'failed'] as const).filter((x) => run.has(x));
  if (currentOf(p)) out.push('current');
  if (selectedOf(s, p)) out.push('selected');
  if (p.nodes.some((n) => folded(s, p, n.id))) out.push('collapsed');
  return [...out, ...hostStates(p, DECLARED)];
}

/**
 * Build the part attributes for the process frame.
 *
 * @param s - Process state.
 * @param p - Process props.
 * @param env - Translation environment.
 * @returns Part attributes.
 */
function attrs(s: ProcessState, p: ProcessProps, env: Env): PartAttrs {
  const st = states(s, p); const has = (x: string) => st.includes(x);
  const cur = currentOf(p);
  const out: Record<string, Attrs> = {
    // No role=list or listitem: cards sit inside role=application wrappers.
    root: { 'aria-busy': has('loading') ? 'true' : undefined, 'data-state': st.join(' '),
      'data-orientation': p.orientation ?? 'horizontal', 'data-pan': s.pan.active ? 'active' : 'idle' },
    summary: { id: `${env.baseId}-summary`, role: 'status', 'data-state': has('failed') ? 'failed' : undefined },
    'run-marker': { 'aria-hidden': 'true', 'data-at': cur ?? 'summary' },
  };
  if (selectedOf(s, p)) out.inspector = { 'aria-labelledby': `${env.baseId}-node-${selectedOf(s, p)}`, 'data-state': 'selected' };
  // The empty region carries no role: its composed root already provides status.
  if (has('loading')) out.skeleton = { 'aria-hidden': 'true' };
  return out;
}

export const core: Core<ProcessProps, ProcessState, ProcessAction> = {
  id: 'lineage-graph', contractVersion: CONTRACT_VERSION,
  messages: MESSAGES,
  // Without expandedIds the graph owns the set, seeded with every collapsible node.
  init: (p) => ({ selected: null, expanded: p.nodes.filter((n) => (n.childCount ?? 0) > 0).map((n) => n.id), focus: entry(p), pan: panInit() }),
  reduce,
  states,
  keyboard: {
    ArrowDown: (s, p) => nudgeFocus(s, p, 1),
    ArrowUp: (s, p) => nudgeFocus(s, p, -1),
    Enter: (s) => (s.focus ? { type: 'select', id: s.focus } : null),
    Escape: (s, p) => (selectedOf(s, p) || s.pan.active ? { type: 'close' } : null),
  },
  attrs,
  // The graph persists nothing: selection and expansion belong to the host.
  persistKeys: () => [],
};
