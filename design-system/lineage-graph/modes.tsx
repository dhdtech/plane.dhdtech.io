/**
 * The two graph modes as data: what a node is, what an edge means and which colour carries it.
 */
import { createElement } from 'react';
import { AlertTriangle, Check, Circle, Loader, Star } from 'lucide-react';
import {
  core as lineageCore, nodeAttrs as lineageNodeAttrs, openSet as lineageOpenSet, reachable,
  relations, selectedOf as lineageSelectedOf,
  type LGAction, type LGProps, type LGState, type LineageNode,
} from '../core/lineage-graph/core';
import {
  core as processCore, currentOf, edgeState, folded, graph, nodeAttrs as processNodeAttrs,
  nodeState, nodeText, selectedOf as processSelectedOf,
  type ProcessAction, type ProcessNode, type ProcessProps, type ProcessState, type RunState,
} from '../core/lineage-graph/process';
import type { CardFacts, GraphMode, Placed } from './mode';
import type { GraphEdge, LineageGraphProps, ProcessModeProps } from './props';

/* --- mode="lineage" --- */

/** The size of the type pool: `tokens.css` declares `--color-graph-type-1..6`. The seventh drawn type and
 *  every one after it reuses the sixth: a colour the tokens already carry, because a generated colour
 *  would be a literal. The family is kept off every `--color-state-*` value, so a node type never wears
 *  the colour of a run state. */
const TYPE_POOL = 6;

/** The trace: a walk from a root over a host-supplied type map, coloured by TYPE. */
export const LINEAGE_MODE: GraphMode<LGProps, LGState, LGAction> = {
  core: lineageCore,

  coreProps(props, _wide) {
    const p = props as Extract<LineageGraphProps, { mode?: 'lineage' }>;
    const root = p.rootId ?? '';
    // Loading when the origin has no nodes; failed when nodes exist without the origin.
    const loading = root !== '' && p.nodes.length === 0;
    const failed = root !== '' && p.nodes.length > 0 && !p.nodes.some((n) => n.id === root);
    return {
      id: p.id, nodes: p.nodes, edges: p.edges, rootId: root, traversal: p.traversal ?? 'in',
      selectedId: p.selectedId, expandedIds: p.expandedIds,
      status: [...(loading ? ['loading'] : []), ...(failed ? ['error'] : [])],
    };
  },

  // Fit on wide frames; narrow frames draw at zoom 1 and scroll to keep targets usable.
  fits: (wide) => wide,

  layout(p, s) {
    const view = reachable(p, lineageOpenSet(s, p));
    return { nodes: view.nodes.map((n): Placed => ({ id: n.id, col: n.depth, row: n.row })), edges: view.edges };
  },

  // Type tokens follow the map's key order over all types, not just the drawn ones.
  accent(p, _s, _env, drawn, types) {
    const typeOf = (id: string) => p.nodes.find((n) => n.id === id)?.type;
    const known = new Set(p.nodes.map((n) => n.type));
    const present = new Set(drawn.map((n) => typeOf(n.id)));
    const keys = Object.keys(types).filter((k) => known.has(k));
    const rows = keys.filter((k) => present.has(k)).map((key) => ({
      key, label: types[key]?.label ?? key,
      token: `color.graph.type-${Math.min(keys.indexOf(key) + 1, TYPE_POOL)}`,
    }));
    return { rows, keyOf: (id) => typeOf(id) ?? null };
  },

  card(p, s, env, id, types): CardFacts {
    const node = p.nodes.find((n) => n.id === id) as LineageNode | undefined;
    const a = lineageNodeAttrs(s, p, env, id);
    const { tabindex, ...attrs } = a.node;
    const rel = relations(p, id);
    const typeLabel = types[node?.type ?? '']?.label ?? node?.type ?? '';
    const selected = lineageSelectedOf(s, p) === id;
    return {
      attrs,
      tabIndex: tabindex === '0' ? 0 : -1,
      label: node?.label ?? id,
      // The accessible name includes label, type, relations and selection.
      name: [
        node?.label ?? id, typeLabel,
        rel.in.length ? `${env.t('in')}: ${rel.in.join(', ')}` : null,
        rel.out.length ? `${env.t('out')}: ${rel.out.join(', ')}` : null,
        selected ? env.t('selected') : null,
      ].filter(Boolean).join(' — '),
      glyph: types[node?.type ?? '']?.glyph ?? null,
      glyphTone: '',
      badge: typeLabel,
      marker: id === p.rootId ? createElement(Star, { 'aria-hidden': true }) : null,
      detail: node?.detail != null ? { text: node.detail, tone: '', part: 'quality-flag' } : null,
      disclosure: node?.hasChildren
        ? { open: lineageOpenSet(s, p).includes(id), label: env.t(lineageOpenSet(s, p).includes(id) ? 'collapse' : 'expand', { name: node.label }), controls: `${p.id}-pane`, text: null }
        : null,
      link: node?.href != null ? { href: node.href, label: env.t('navigate', { name: node.label }) } : null,
      after: [],
      error: null,
      retry: null,
      // The root uses the current role token, never the run's state colour.
      border: id === p.rootId ? 'border-border-current' : 'border-border-default',
    };
  },

  edge(p, e, types) {
    return {
      // Edge lines use a graphics colour that clears 3:1 against the canvas.
      stroke: { stroke: 'var(--color-text-muted)' },
      marker: null,
      label: e.label ?? types[e.type ?? '']?.label,
    };
  },

  header: (p: LGProps) => p.nodes.find((n) => n.id === p.rootId)?.label ?? null,

  // The toolbar states the traversal direction so traversal="out" is visible.
  toolbar: (p, _s, env) => (
    <span className="whitespace-nowrap text-caption text-text-muted">{env.t('traversal')}: {env.t(p.traversal)}</span>
  ),

  rootAttrs: () => ({}),
  rootLabel: (p, fallback) => p.nodes.find((n) => n.id === p.rootId)?.label ?? fallback,
  paneLabel: (p) => p.nodes.find((n) => n.id === p.rootId)?.label ?? '',
  emptyMessage: 'empty',
  error: true,
};

/* --- mode="process" --- */

const GLYPH = { queued: Circle, running: Loader, succeeded: Check, failed: AlertTriangle } as const;
/** The run state's own colour channel. Each state is a declared token, and the key decodes it. */
const TONE: Record<RunState, string> = {
  queued: 'text-state-queued', running: 'text-state-running', succeeded: 'text-state-succeeded', failed: 'text-state-failed',
};
const STATE_TOKEN: Record<RunState, string> = {
  queued: 'color.state.queued', running: 'color.state.running', succeeded: 'color.state.succeeded', failed: 'color.state.failed',
};
/** The order the key lists the run's states in: the lifecycle, not the draw order. */
const STATES: readonly RunState[] = ['queued', 'running', 'succeeded', 'failed'];
const WORD: Record<RunState, string> = { queued: 'notStarted', running: 'running', succeeded: 'done', failed: 'failed' };

/** The run: a definition and the state each step is in, coloured by that STATE -- the process mode's own
 *  channel, never the type's. Its cards carry the same shell the trace's do, and its key is derived the
 *  same way, from the colours its own cards actually paint. */
export const PROCESS_MODE: GraphMode<ProcessProps, ProcessState, ProcessAction> = {
  core: processCore,

  coreProps(props, wide) {
    const p = props as ProcessModeProps;
    // Below the breakpoint the graph becomes a vertical dependency-ordered column.
    const axis = p.orientation === 'vertical' || !wide ? 'vertical' : 'horizontal';
    // The run has a current node but no definition yet: keep the graph's own shape.
    const loading = p.nodes.length === 0 && (p.currentNodeId ?? null) !== null;
    return {
      id: p.id, nodes: p.nodes, edges: p.edges, currentNodeId: p.currentNodeId ?? null,
      orientation: axis, showRunPath: p.showRunPath ?? true,
      selectedId: p.selectedId, expandedIds: p.expandedIds,
      status: loading ? ['loading'] : [],
    };
  },

  fits: (wide) => wide,

  layout(p) {
    const g = graph(p);
    return {
      nodes: g.nodes.map((n): Placed => ({ id: n.id, col: p.orientation === 'vertical' ? 0 : n.layer, row: p.orientation === 'vertical' ? n.layer : n.index })),
      edges: g.edges,
    };
  },

  accent(p, _s, env, drawn) {
    const of = new Map(drawn.map((n) => [n.id, nodeState(p, n.id)] as const));
    const present = new Set(of.values());
    const rows = STATES.filter((st) => present.has(st)).map((st) => ({
      key: st, label: env.t(WORD[st]), token: STATE_TOKEN[st],
    }));
    return { rows, keyOf: (id) => of.get(id) ?? null };
  },

  card(p, s, env, id, types): CardFacts {
    const node = p.nodes.find((n) => n.id === id) as ProcessNode | undefined;
    const a = processNodeAttrs(s, p, env, id);
    const { tabindex, ...attrs } = a.node;
    const own = nodeState(p, id);
    const text = nodeText(s, p, env, id);
    const isFolded = folded(s, p, id);
    const count = node?.childCount ?? 0;
    const word = own === 'failed' ? '' : text.state ?? '';
    const current = currentOf(p) === id;
    const typeLabel = types[node?.type ?? '']?.label ?? node?.type ?? '';
    return {
      attrs,
      tabIndex: tabindex === '0' ? 0 : -1,
      label: node?.label ?? id,
      // The name states label and run state, so the frame is never colour alone.
      name: [node?.label ?? id, word, isFolded ? text.collapsed : null, node?.error ?? null].filter((x) => x !== null && x !== '').join(' — '),
      // The glyph is the RUN STATE's, and it is drawn in the state's own tone.
      glyph: createElement(GLYPH[own], { 'aria-hidden': true, className: own === 'running' ? 'ds-spin' : undefined }),
      glyphTone: TONE[own],
      badge: typeLabel,
      marker: null,
      detail: word !== '' || isFolded
        ? { text: isFolded ? text.collapsed ?? env.t('collapsed', { count }) : word, tone: isFolded ? '' : TONE[own], part: 'state' }
        : null,
      disclosure: count > 0
        ? { open: !isFolded, label: `${node?.label ?? id}: ${env.t('collapsed', { count })}`, controls: null, text: env.t('collapsed', { count }) }
        : null,
      link: null,
      after: isFolded ? [] : text.after,
      error: isFolded ? null : node?.error ?? null,
      retry: !isFolded && own === 'failed' ? { label: env.t('retry') } : null,
      // Current uses the current role token; the running step keeps its state colour.
      border: current || own === 'running' ? 'border-border-current' : 'border-border-default',
    };
  },

  edge(p, e, types) {
    const st = edgeState(p, e);
    return {
      className: st === 'solid' ? 'text-state-succeeded' : st === 'dashed' ? 'text-state-failed' : 'text-text-muted',
      stroke: {
        stroke: 'currentColor',
        strokeWidth: st === 'solid' ? 2.5 : 1.5,
        strokeDasharray: st === 'dashed' ? '6 4' : undefined,
      },
      marker: st === 'dashed' ? 'failure' : null,
      label: e.label ?? (e.type ? types[e.type]?.label : undefined),
    };
  },

  // The run's own readout: counts per state in the frame's toolbar.
  toolbar(p, _s, env) {
    const counts: Record<RunState, number> = { queued: 0, running: 0, succeeded: 0, failed: 0 };
    const cur = currentOf(p);
    for (const n of p.nodes) {
      const own: RunState = n.id === cur ? 'running' : (n.state ?? 'queued') === 'running' ? 'queued' : (n.state ?? 'queued');
      counts[own] += 1;
    }
    // Reuse this component's one WORD catalogue, never a second copy written here.
    const words = STATES.filter((st) => counts[st] > 0).map((st) => `${env.t(WORD[st])} ${counts[st]}`);
    return <span data-part="summary" className="min-w-0 truncate text-caption text-text-muted" title={words.join(' · ')} aria-label={words.join(' · ')}>{words.join(' · ')}</span>;
  },

  rootAttrs: () => ({}),
  rootLabel: (p, fallback) => p.nodes[0]?.label ?? fallback,
  paneLabel: (p) => p.nodes[0]?.label ?? '',
  emptyMessage: 'noSteps',
  marker: (p) => currentOf(p),
  error: false,
};
