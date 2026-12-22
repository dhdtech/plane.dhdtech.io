/** Org-chart core: tidy-tree layout, navigation, selection and pan for the org chart. */
import { CONTRACT_VERSION, hostStates, step, type Attrs, type Core, type Env, type Host, type PartAttrs, type Step } from '../_kit/core';
import { formatNumber, resolveLocale } from '../_shared/locale/core';
import { panInit, panReduce, type PanAction, type PanState } from '../_shared/pan/core';

const MESSAGES = {"reports": "{count} reports", "zoomIn": "Zoom in", "zoomOut": "Zoom out", "fit": "Fit", "empty": "No people", "error": "Could not load the chart.", "retry": "Retry"} as const;

export type Direction = 'vertical' | 'horizontal';
/** `type` is a key of the `types` map the host supplies: the chart owns no node vocabulary. */
export interface OrgNode { id: string; name: string; title: string; type: string; parentId: string | null; avatar: string | null; children: readonly OrgNode[]; headcount: number | null }
export interface Box { w: number; h: number; gapX: number; gapY: number }
export interface Size { w: number; h: number }
/** Sizes the binding measures at scale 1: the toggle's box and the label's rendered and token font size. */
export interface Measure { toggle: number; label: number; labelToken: number }
export interface OCProps extends Host {
  id: string; nodes: readonly OrgNode[]; selectedId?: string | null; expandedIds?: readonly string[] | null;
  direction?: Direction; summary?: string | null; force_locale?: string | null; stored?: string | null; browser?: string | null;
  /** at or below breakpoint.sm */ narrow?: boolean; canvas?: Size | null; measure?: Measure | null;
  /** The node box the layout steps by. The BINDING resolves it from tokens and always supplies it. */
  box: Box;
}
export interface OCState { expanded: readonly string[]; selected: string | null; focus: string | null; pan: PanState }
export type OCAction =
  | { type: 'focus'; id: string } | { type: 'select'; id: string } | { type: 'toggle'; id: string; open?: boolean }
  | { type: 'fit' } | { type: 'pan'; a: PanAction } | { type: 'retry' };
export interface Placed { id: string; depth: number; x: number; y: number }
interface Row { node: OrgNode; depth: number; parent: string | null }

const DECLARED = ['selected', 'expanded', 'collapsed', 'loading', 'empty', 'error'] as const;
const MAX_SCALE = 4;

type T = { id: string; depth: number; kids: T[]; rel: number };
/**
 * Contour-based tidy tree (Reingold-Tilford family): each subtree is pushed right just far enough
 * that no level overlaps its left siblings, and each parent is centred over its first and last child.
 *
 * @param root - The root node of the tree.
 * @param expanded - Ids of nodes whose children are shown.
 * @param box - The node box dimensions and gaps.
 * @param direction - The layout direction.
 * @returns The placed nodes.
 */
export function tidyTree(root: OrgNode, expanded: ReadonlySet<string>, box: Box, direction: Direction): Placed[] {
  const sep = box.w + box.gapX;
  const build = (n: OrgNode, d: number): T => ({ id: n.id, depth: d, rel: 0, kids: expanded.has(n.id) ? n.children.map((c) => build(c, d + 1)) : [] });
  const place = (v: T): Map<number, [number, number]> => {
    if (!v.kids.length) return new Map([[v.depth, [0, 0]]]);
    const cs = v.kids.map(place);
    const acc = new Map(cs[0]); const offs = [0];
    for (let i = 1; i < cs.length; i++) {
      const c = cs[i] as Map<number, [number, number]>;
      let shift = 0;
      for (const [d, [lo]] of c) { const a = acc.get(d); if (a) shift = Math.max(shift, a[1] + sep - lo); }
      offs.push(shift);
      for (const [d, [lo, hi]] of c) { const a = acc.get(d); acc.set(d, a ? [Math.min(a[0], lo + shift), Math.max(a[1], hi + shift)] : [lo + shift, hi + shift]); }
    }
    const mid = (offs[0]! + offs.at(-1)!) / 2;
    v.kids.forEach((k, i) => { k.rel = offs[i]! - mid; });
    const out = new Map<number, [number, number]>([[v.depth, [0, 0]]]);
    for (const [d, [lo, hi]] of acc) out.set(d, [lo - mid, hi - mid]);
    return out;
  };
  const t = build(root, 0); place(t);
  const flat: Placed[] = [];
  const walk = (v: T, x: number) => { flat.push({ id: v.id, depth: v.depth, x, y: v.depth * (box.h + box.gapY) }); v.kids.forEach((k) => walk(k, x + k.rel)); };
  walk(t, 0);
  const minX = Math.min(...flat.map((p) => p.x));
  return flat.map((p) => (direction === 'vertical' ? { ...p, x: p.x - minX }
    : { ...p, x: p.depth * (box.w + box.gapY), y: ((p.x - minX) / sep) * (box.h + box.gapX) }));
}

/**
 * The expanded ids the state resolves to, or the prop's controlled value.
 *
 * @param s - The org-chart state.
 * @param p - The org-chart props.
 * @returns The expanded node ids.
 */
export const openOf = (s: OCState, p: OCProps): readonly string[] => p.expandedIds ?? s.expanded;
/**
 * The selected id the state resolves to, or the prop's controlled value.
 *
 * @param s - The org-chart state.
 * @param p - The org-chart props.
 * @returns The selected node id, or null.
 */
export const selectedOf = (s: OCState, p: OCProps): string | null => (p.selectedId !== undefined ? p.selectedId : s.selected);
/**
 * The narrow frame always renders vertical.
 *
 * @param p - The org-chart props.
 * @returns The resolved direction.
 */
export const directionOf = (p: OCProps): Direction => (p.narrow ? 'vertical' : p.direction ?? 'vertical');

/**
 * Visible org-nodes in tree order: a node's children show only while it is expanded.
 *
 * @param p - The org-chart props.
 * @param open - The expanded node ids.
 * @returns The visible rows in tree order.
 */
export function visible(p: OCProps, open: readonly string[]): Row[] {
  const out: Row[] = [];
  const walk = (list: readonly OrgNode[], depth: number, parent: string | null) => {
    for (const n of list) { out.push({ node: n, depth, parent }); if (n.children.length && open.includes(n.id)) walk(n.children, depth + 1, n.id); }
  };
  walk(p.nodes, 0, null);
  return out;
}
/**
 * One edge per visible child.
 *
 * @param p - The org-chart props.
 * @param open - The expanded node ids.
 * @returns The visible parent-child edges.
 */
export const edges = (p: OCProps, open: readonly string[]) =>
  visible(p, open).flatMap((r) => (r.parent === null ? [] : [{ from: r.parent, to: r.node.id }]));

/**
 * The forest laid out side by side: one tidy tree under a virtual root that is then removed.
 *
 * @param p - The org-chart props.
 * @param open - The expanded node ids.
 * @returns The placed nodes.
 */
export function chart(p: OCProps, open: readonly string[]): Placed[] {
  const box = p.box; const dir = directionOf(p);
  const top: OrgNode = { id: '\u0000', name: '', title: '', type: '', parentId: null, avatar: null, children: p.nodes, headcount: null };
  const step = dir === 'vertical' ? box.h + box.gapY : box.w + box.gapY;
  return tidyTree(top, new Set([top.id, ...open]), box, dir).filter((x) => x.id !== top.id)
    .map((x) => (dir === 'vertical' ? { ...x, depth: x.depth - 1, y: x.y - step } : { ...x, depth: x.depth - 1, x: x.x - step }));
}
/**
 * The bounding size of the laid-out chart.
 *
 * @param p - The org-chart props.
 * @param open - The expanded node ids.
 * @returns The chart width and height.
 */
export function bounds(p: OCProps, open: readonly string[]): Size {
  const box = p.box; const pts = chart(p, open);
  if (!pts.length) return { w: 0, h: 0 };
  const minX = Math.min(...pts.map((q) => q.x)); const minY = Math.min(...pts.map((q) => q.y));
  return { w: Math.max(...pts.map((q) => q.x)) - minX + box.w, h: Math.max(...pts.map((q) => q.y)) - minY + box.h };
}

/**
 * The lowest scale at which the toggle still measures 44x44 on screen and the label stays at its token size.
 *
 * @param m - The measured sizes, or null when unmeasured.
 * @returns The minimum scale.
 */
export const minScale = (m: Measure | null | undefined): number => (m ? Math.max(44 / m.toggle, m.labelToken / m.label) : 1);
/**
 * The allowed pan scale limits.
 *
 * @param p - The org-chart props.
 * @returns The allowed pan scale limits.
 */
const limits = (p: OCProps) => { const min = minScale(p.measure); return { min, max: Math.max(min, MAX_SCALE) }; };
/**
 * Fit: every visible node inside the canvas, never below the minimum scale and never above 1.
 *
 * @param p - The org-chart props.
 * @param open - The expanded node ids.
 * @returns The fitted scale.
 */
export function fitScale(p: OCProps, open: readonly string[]): number {
  const b = bounds(p, open); const c = p.canvas; const min = minScale(p.measure);
  if (!c || !b.w || !b.h) return Math.max(min, 1);
  return Math.max(min, Math.min(1, c.w / b.w, c.h / b.h));
}
/**
 * The node ancestry from the roots down to `id`, or null when no such node exists.
 *
 * @param p - The org-chart props.
 * @param id - The node id to trace.
 * @returns The ancestry path, or null when absent.
 */
function trail(p: OCProps, id: string): OrgNode[] | null {
  const walk = (list: readonly OrgNode[], up: OrgNode[]): OrgNode[] | null => {
    for (const n of list) { if (n.id === id) return [...up, n]; const r = walk(n.children, [...up, n]); if (r) return r; }
    return null;
  };
  return walk(p.nodes, []);
}
/**
 * Find a node by id, or null when absent.
 *
 * @param p - The org-chart props.
 * @param id - The node id, or null.
 * @returns The node, or null.
 */
const find = (p: OCProps, id: string | null): OrgNode | null => (id === null ? null : trail(p, id)?.at(-1) ?? null);

/**
 * "{count} reports", the count in the resolved locale's number format.
 *
 * @param p - The org-chart props.
 * @param env - The environment providing translations.
 * @param id - The node id.
 * @returns The formatted report text, or null when the node has none.
 */
export function reportsText(p: OCProps, env: Env, id: string): string | null {
  const n = find(p, id);
  if (!n || (!n.children.length && !n.headcount)) return null;
  const locale = resolveLocale({ prop: p.force_locale ?? null, stored: p.stored ?? null, browser: p.browser ?? null });
  return env.t('reports', { count: formatNumber(n.headcount ?? n.children.length, locale, 0) });
}

/**
 * Build the attributes for one org-chart node and its toggle.
 *
 * @param s - The org-chart state.
 * @param p - The org-chart props.
 * @param env - The environment providing the base id.
 * @param id - The node id.
 * @returns The node attributes and optional toggle attributes.
 */
export function nodeAttrs(s: OCState, p: OCProps, env: Env, id: string): { 'org-node': Attrs; toggle: Attrs | null } {
  const row = visible(p, openOf(s, p)).find((r) => r.node.id === id);
  const n = row?.node; const open = openOf(s, p).includes(id); const parent = !!n?.children.length;
  return {
    'org-node': {
      id: `${env.baseId}-node-${id}`, role: 'treeitem', 'aria-label': n?.name, 'aria-level': row ? String(row.depth + 1) : undefined,
      'aria-selected': selectedOf(s, p) === id ? 'true' : 'false', 'aria-expanded': parent ? String(open) : undefined,
      tabindex: s.focus === id ? '0' : '-1',
      'data-state': [selectedOf(s, p) === id ? 'selected' : '', parent ? (open ? 'expanded' : 'collapsed') : ''].filter(Boolean).join(' ') || undefined,
    },
    toggle: parent ? { type: 'button', 'aria-expanded': String(open), 'aria-controls': `${env.baseId}-node-${id}` } : null,
  };
}

/**
 * Reduce one org-chart action into the next state.
 *
 * @param s - The org-chart state.
 * @param a - The org-chart action.
 * @param p - The org-chart props.
 * @returns The next state and emitted events.
 */
function reduce(s: OCState, a: OCAction, p: OCProps): Step<OCState> {
  switch (a.type) {
    case 'focus': return find(p, a.id) ? step({ ...s, focus: a.id }) : step(s);
    case 'select': return find(p, a.id) ? step({ ...s, selected: a.id, focus: a.id }, { name: 'onSelect', payload: a.id }) : step(s);
    case 'toggle': {
      const n = find(p, a.id);
      if (!n?.children.length) return step(s);
      const was = openOf(s, p).includes(a.id); const next = a.open ?? !was;
      if (next === was) return step(s);
      const emit = { name: 'onToggle', payload: { id: a.id, expanded: next } };
      // Controlled: the owner applies it.
      if (p.expandedIds) return step(s, emit);
      return step({ ...s, expanded: next ? [...s.expanded, a.id] : s.expanded.filter((x) => x !== a.id) }, emit);
    }
    case 'fit': {
      const sc = fitScale(p, openOf(s, p)); const b = bounds(p, openOf(s, p)); const c = p.canvas ?? b;
      return step({ ...s, pan: { ...s.pan, scale: sc, x: (c.w - b.w * sc) / 2, y: Math.max(0, (c.h - b.h * sc) / 2) } });
    }
    case 'pan': return step({ ...s, pan: panReduce(s.pan, a.a, limits(p)) });
    case 'retry': return step(s, { name: 'onRetry' });
  }
}

/**
 * Compute the org-chart states from nodes, selection, expansion and host state.
 *
 * @param s - The org-chart state.
 * @param p - The org-chart props.
 * @returns The state tokens.
 */
function states(s: OCState, p: OCProps): string[] {
  if (!p.nodes.length) return ['empty', ...hostStates(p, DECLARED)];
  const open = openOf(s, p); const out: string[] = [];
  if (selectedOf(s, p)) out.push('selected');
  const parents = visible(p, open).filter((r) => r.node.children.length);
  if (parents.some((r) => open.includes(r.node.id))) out.push('expanded');
  if (parents.some((r) => !open.includes(r.node.id))) out.push('collapsed');
  return [...out, ...hostStates(p, DECLARED)];
}

/**
 * Build the org-chart part attributes from state and props.
 *
 * @param s - The org-chart state.
 * @param p - The org-chart props.
 * @param env - The environment providing the base id.
 * @returns Attributes keyed by part name.
 */
function attrs(s: OCState, p: OCProps, env: Env): PartAttrs {
  const st = states(s, p); const has = (x: string) => st.includes(x); const sel = selectedOf(s, p);
  const out: Record<string, Attrs> = {
    root: { role: 'tree', 'aria-label': p.summary ?? undefined, 'aria-description': p.summary ?? undefined, 'aria-busy': has('loading') ? 'true' : undefined,
      'data-state': st.join(' '), 'data-direction': directionOf(p), 'data-pan': s.pan.active ? 'active' : 'idle' },
  };
  if (has('empty')) { out.empty = { role: 'status' }; return out; }
  if (has('error')) { out.retry = { type: 'button' }; return out; }
  out.toolbar = { role: 'toolbar' };
  if (sel) out.inspector = { 'aria-labelledby': `${env.baseId}-node-${sel}`, 'data-state': 'selected' };
  return out;
}

/**
 * Pick a visible row relative to the focused row and return a focus action.
 *
 * @param s - The org-chart state.
 * @param p - The org-chart props.
 * @param pick - Selects the target row from the visible rows and focus index.
 * @returns The focus action, or null.
 */
const move = (s: OCState, p: OCProps, pick: (rows: Row[], i: number) => Row | undefined): OCAction | null => {
  const rows = visible(p, openOf(s, p)); const r = pick(rows, rows.findIndex((x) => x.node.id === s.focus));
  return r ? { type: 'focus', id: r.node.id } : null;
};
/**
 * The focused node in the org chart, or null.
 *
 * @param s - The org-chart state.
 * @param p - The org-chart props.
 * @returns The focused node in the org chart, or null.
 */
const focused = (s: OCState, p: OCProps) => find(p, s.focus);

export const core: Core<OCProps, OCState, OCAction> = {
  id: 'org-chart', contractVersion: CONTRACT_VERSION,
  messages: MESSAGES,
  init: (p) => ({ expanded: p.nodes.map((n) => n.id), selected: p.selectedId ?? null, focus: p.nodes[0]?.id ?? null, pan: panInit() }),
  reduce,
  states,
  keyboard: {
    ArrowDown: (s, p) => move(s, p, (r, i) => r[i + 1]),
    ArrowUp: (s, p) => move(s, p, (r, i) => (i > 0 ? r[i - 1] : undefined)),
    ArrowRight: (s, p) => {
      const n = focused(s, p);
      if (!n?.children.length) return null;
      return openOf(s, p).includes(n.id) ? { type: 'focus', id: (n.children[0] as OrgNode).id } : { type: 'toggle', id: n.id, open: true };
    },
    ArrowLeft: (s, p) => {
      const n = focused(s, p);
      if (!n) return null;
      if (n.children.length && openOf(s, p).includes(n.id)) return { type: 'toggle', id: n.id, open: false };
      const up = visible(p, openOf(s, p)).find((r) => r.node.id === n.id)?.parent;
      return up ? { type: 'focus', id: up } : null;
    },
    Home: (s, p) => move(s, p, (r) => r[0]),
    End: (s, p) => move(s, p, (r) => r.at(-1)),
    Enter: (s) => (s.focus ? { type: 'select', id: s.focus } : null),
    Space: (s, p) => (focused(s, p)?.children.length ? { type: 'toggle', id: s.focus as string } : null),
    '+': (s, p) => (focused(s, p)?.children.length && !openOf(s, p).includes(s.focus as string) ? { type: 'toggle', id: s.focus as string, open: true } : null),
    '-': (s, p) => (focused(s, p)?.children.length && openOf(s, p).includes(s.focus as string) ? { type: 'toggle', id: s.focus as string, open: false } : null),
  },
  attrs,
  // Nothing persists: selection and expansion belong to the host.
  persistKeys: () => [],
};
