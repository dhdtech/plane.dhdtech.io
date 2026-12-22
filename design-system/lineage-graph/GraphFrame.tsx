/** Shared graph frame for the lineage and process modes. */
import {
  Handle, MarkerType, Position, ReactFlow, ReactFlowProvider, ViewportPortal,
  type Edge as FlowEdge, type Node as FlowNode, type NodeChange, type NodeProps,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import './GraphFrame.css';
import { Crosshair } from 'lucide-react';
import {
  forwardRef, useCallback, useEffect, useMemo, useRef, useState,
  type CSSProperties, type HTMLAttributes, type KeyboardEvent as ReactKeyboardEvent, type ReactNode, type Ref,
} from 'react';
import type { Attrs, Env } from '../core/_kit/core';
import { keyName, tokenPx } from '../core/_kit/react';
import { useCore } from '../core/_kit/use-store';
import type { LGAction, LGProps, LGState } from '../core/lineage-graph/core';
import type { ProcessAction, ProcessProps, ProcessState } from '../core/lineage-graph/process';
import { Button } from '../button/Button';
import { Divider } from '../divider/Divider';
import { EmptyState } from '../empty-state/EmptyState';
import { ErrorState } from '../error-state/ErrorState';
import { Icon } from '../icon/Icon';
import { Legend } from '../legend/Legend';
import { Link } from '../link/Link';
import { translatorFor } from '../messages';
import { Skeleton } from '../skeleton/Skeleton';
import type { LegendItem } from '../types';
import { FitToView } from './FitToView';
import type { CardFacts, GraphMode, Placed } from './mode';
import type { GraphEdge, LineageGraphProps, LineageLegendItem } from './props';

const FOCUS = 'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring focus-visible:ring-offset-[length:var(--focus-ring-offset)]';
const TOUCH = `inline-flex min-h-[var(--component-field-height)] min-w-[var(--component-field-height)] items-center justify-center gap-2 rounded-sm px-2 text-caption ${FOCUS}`;
const NODE_WIDTH = 'w-[var(--component-graph-node-width)]';
/** The pane's own floor, so a host that gives no box still gets a canvas React Flow can measure. The
 *  scroll mode is the frame's: a fitted pane CLIPS (the fit is the whole graph at zoom <= 1), and a pane
 *  whose own layout is taller than its box -- the narrow process column -- SCROLLS to the whole of it. */
const PANE = 'relative min-h-[var(--component-graph-height)] w-full min-w-0 flex-1';
const PANE_FIT = 'overflow-hidden';
/** The narrow pane SCROLLS both ways: the graph is drawn at zoom 1, so a four-column trace is wider than
 *  the phone and the reader reaches it by panning the frame, never by a fit that halves every touch target. */
const PANE_SCROLL = 'overflow-auto';
/** A node's height is its content's. This is the step a node takes in a row before the library has
 *  measured it -- the FIRST frame only; from the first dimension report the row step is the measured
 *  height plus the gap token, so two rows never overlap however tall a card's content grows. */
const ROW_FALLBACK = 96;
/** The run's own marker: a state, not a decoration, and only the process mode draws one. */
const MARKER = 'pointer-events-none h-[var(--component-graph-marker-size)] w-[var(--component-graph-marker-size)] rounded-full bg-state-running ds-marker-pulse';

/** React's DOM types carry no `data-*` index signature, so an edge is typed with the one attribute its
 *  own escape hatch is there for. */
type SpannedEdge = FlowEdge & { domAttributes: { 'data-part': string } };

/** What the frame's ONE card needs. It is data, not props: React Flow's custom-node mechanism hands a
 *  node component its own node and nothing else, so everything the card reads is pushed in here. */
type NodeData = CardFacts & {
  nodeId: string;
  card: string;
  /** The leading-edge stripe, in the card's own accent token. */
  accent: CSSProperties;
  onSelect: () => void;
  onToggle: () => void;
  onNavigate: () => void;
  onFocus: () => void;
  onRetry: () => void;
};

/**
 * THE card: one implementation, both modes. Its shell -- the accent stripe, the glyph slot, the label,
 * the type badge, the disclosure and the trailing link -- is the frame's; every word and glyph inside it
 * is the mode's answer. A mode that wanted a different shell would be a second frame, which is what this
 * refactor deleted.
 *
 * @param props - React Flow node props carrying the card data.
 * @returns The rendered card element.
 */
function GraphNodeCard({ data }: NodeProps) {
  const d = data as unknown as NodeData;
  return (
    <div
      data-part="node"
      data-part-label=""
      {...d.attrs}
      tabIndex={d.tabIndex}
      data-node-id={d.nodeId}
      aria-label={d.name}
      // A press on a button or link is that control's act; the node ignores it.
      onClick={(event) => {
        if ((event.target as Element).closest('button, a')) return;
        d.onSelect();
      }}
      onFocus={d.onFocus}
      // Accent as an inline var(): Tailwind cannot emit runtime-computed classes.
      style={d.accent}
      className={d.card}
    >
      {/* Edge anchors on both sides let a connector leave toward the node it joins. */}
      <Handle type="target" position={Position.Left} id="tl" isConnectable={false} className="opacity-0" />
      <Handle type="source" position={Position.Left} id="sl" isConnectable={false} className="opacity-0" />
      <div className="flex items-start gap-2">
        {/* One-line slot aligns icon and label centres at any font size. */}
        <span data-part="icon"
          className={`inline-flex size-[var(--icon-size-md)] shrink-0 items-center justify-center [&>svg]:size-[var(--icon-size-sm)] ${d.glyphTone}`}>
          {d.glyph}
        </span>
        {/* Label clamps to two lines; undeclared names wrap unexpectedly. */}
        <span data-text="clamp:2" className="line-clamp-2 min-w-0 flex-1 text-body text-text-body" title={d.label}>{d.label}</span>
        {d.marker !== null && (
          <span data-part="icon" className="inline-flex size-[var(--icon-size-md)] shrink-0 items-center justify-center text-state-running [&>svg]:size-[var(--icon-size-sm)]">
            {d.marker}
          </span>
        )}
        {d.disclosure !== null && (
          // bare: keep the 44px target inside card padding; nodrag blocks dragging.
          <Button
            bare
            data-part-label=""
            aria-expanded={d.disclosure.open}
            aria-controls={d.disclosure.controls ?? undefined}
            aria-label={d.disclosure.label}
            className={`nodrag inline-flex min-h-[var(--component-field-height)] min-w-[var(--component-field-height)] shrink-0 items-center justify-center rounded-sm text-caption text-text-muted ${FOCUS}`}
            onActivate={d.onToggle}
          >
            {d.disclosure.text !== null
              ? <span className="whitespace-nowrap">{d.disclosure.text}</span>
              : <Icon name={d.disclosure.open ? 'chevron-down' : 'chevron-right'} />}
          </Button>
        )}
      </div>
      {/* Badge states the host's word for the node type; it is on every card. */}
      <span data-part="badge" className="mt-1 inline-flex items-center gap-1 whitespace-nowrap text-caption text-text-muted">
        {d.badge}
      </span>
      {/* Mode word under the badge; tone paints it, never colour alone. */}
      {d.detail !== null && (
        <span
          data-part={d.detail.part}
          className={`max-w-full truncate text-caption ${d.detail.tone === '' ? 'inline-block align-middle text-text-muted' : `block py-1 font-medium ${d.detail.tone}`}`}
          title={d.detail.text}
        >
          {d.detail.text}
        </span>
      )}
      {d.after.map((after, i) => (
        <span key={i} data-part="predecessor" className="block truncate py-0.5 text-caption text-text-muted" title={after}>{after}</span>
      ))}
      {d.error !== null && (
        <p data-part="node-error" className="py-1 text-caption text-state-failed">{d.error}</p>
      )}
      {/* Navigation is separate so inspect and navigate do not exclude. */}
      {d.link !== null && (
        <Link
          href={d.link.href}
          data-part-label=""
          aria-label={d.link.label}
          className={`nodrag ${TOUCH} mt-1 text-text-link underline`}
          onClick={(event) => { event.preventDefault(); d.onNavigate(); }}
        >
          <span className="min-w-0 max-w-full truncate">{d.link.label}</span>
        </Link>
      )}
      {d.retry !== null && (
        <Button
          size="sm"
          data-part="retry"
          aria-label={d.retry.label}
          onActivate={d.onRetry}
          className={`${TOUCH} mt-1 border-[length:var(--border-width-hairline)] border-border-default text-text-body hover:bg-surface-hover`}
        >
          {d.retry.label}
        </Button>
      )}
      <Handle type="source" position={Position.Right} id="sr" isConnectable={false} className="opacity-0" />
      <Handle type="target" position={Position.Right} id="tr" isConnectable={false} className="opacity-0" />
    </div>
  );
}

/** Module scope, so the map's identity is stable across renders -- React Flow warns on a fresh one. */
const NODE_TYPES = { graph: GraphNodeCard };

/**
 * The toolbar's Reset: it drops every drag override, so the graph returns to the layout the core
 * computed, and asks the pane to fit that layout again -- a drag is an override, never a replacement.
 *
 * @param props - The reset label and activation handler.
 * @returns The rendered toolbar button.
 */
function ResetControl({ label, onReset }: { label: string; onReset: () => void }) {
  return (
    <Button variant="ghost" size="sm" aria-label={label} onActivate={onReset}>
      <Crosshair aria-hidden="true" className="size-[var(--icon-size-sm)] motion-safe:active:[animation:ds-spin-search_var(--duration-aggressive)_ease-standard_both]" />
      <span className="whitespace-nowrap">{label}</span>
    </Button>
  );
}

/**
 * The one narrow boundary the shape of the graph changes at: below it, the process mode draws a column.
 *
 * @returns True when the viewport is wider than 640 px.
 */
function useWide(): boolean {
  const [wide, setWide] = useState(() => (typeof window === 'undefined' ? true : window.innerWidth > 640));
  useEffect(() => {
    const on = () => setWide(window.innerWidth > 640);
    on();
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, []);
  return wide;
}

type FrameProps = {
  id: string;
  nodes: Array<{ id: string; label: string; type?: string }>;
  edges: Array<GraphEdge>;
  selectedId?: string | null;
  status?: readonly string[];
};
type FrameState = {
  selected?: string | null;
  focus?: string | null;
};
type FrameAction =
  | { type: 'select'; id: string }
  | { type: 'toggle'; id: string }
  | { type: 'navigate'; href: string }
  | { type: 'focus'; id: string }
  | { type: 'retry' };

export interface GraphFrameProps {
  mode: GraphMode<LGProps, LGState, LGAction> | GraphMode<ProcessProps, ProcessState, ProcessAction>;
  graph: LineageGraphProps;
}

/**
 * THE frame. One implementation of every mechanic the component has -- the layout and its measured
 * column step, the drag override and Reset, the side-facing edge handles, the fit, the pane, the composed
 * loading and empty (and, where the mode declares one, error) frames, the ONE card, the accent channel
 * and the key derived from it, the toolbar and the footer readout. A mode is data handed to it; there is
 * no second frame anywhere, and the modes differ only in what their semantics answer.
 */
export const GraphFrame = forwardRef<HTMLElement, GraphFrameProps>(function GraphFrame({ mode: rawMode, graph }, ref) {
  const mode = rawMode as unknown as GraphMode<FrameProps, FrameState, FrameAction>;
  const t = useMemo(() => translatorFor('lineage-graph'), []);
  const host = useRef<HTMLElement | null>(null);
  const paneRef = useRef<HTMLDivElement | null>(null);
  const wide = useWide();
  const props = useMemo(() => mode.coreProps(graph, wide), [mode, graph, wide]);
  // Strip non-DOM props so only HTML attributes spread onto the section element.
  const { id, types, selection, legend, onSelect, onToggle, onNavigate, onRetry, className, ...all } = graph;
  const {
    nodes: _nodes, edges: _edges, mode: _mode, rootId: _rootId, traversal: _traversal,
    currentNodeId: _currentNodeId, orientation: _orientation, showRunPath: _showRunPath,
    selectedId: _selectedId, expandedIds: _expandedIds,
    ...rest
  } = all as unknown as Record<string, unknown>;
  const status = (props as { status?: readonly string[] }).status ?? [];
  const loading = status.includes('loading');
  const env: Env = { baseId: id, t };

  const emits = useCallback((e: { name: string; payload?: unknown }) => {
    if (e.name === 'onSelect') onSelect?.((e.payload as string | null) ?? null);
    else if (e.name === 'onToggle') onToggle?.(e.payload as { id: string; expanded: boolean });
    else if (e.name === 'onNavigate') onNavigate?.(String(e.payload));
    else if (e.name === 'onRetry') onRetry?.();
  }, [onSelect, onToggle, onNavigate, onRetry]);

  const store = useCore(mode.core, props, env, emits);
  const state = store.get();
  const attrs = store.attrs();
  // Loading is not empty; a failed trace reports error and never empty.
  const words = store.states().filter((w) => !(loading && w === 'empty'));
  const isError = mode.error && words.includes('error');

  const view = useMemo(() => mode.layout(props, state), [mode, props, state]);
  const allNodes = props.nodes as Array<{ id: string; label: string; type?: string }>;
  const nodeOf = useCallback((nodeId: string) => allNodes.find((n) => n.id === nodeId), [allNodes]);

  /* ---------- the accent channel, once ---------- */

  // Ask the colour channel once for the drawn set; card and key share its mappings.
  const accent = useMemo(() => mode.accent(props, state, env, view.nodes, types), [mode, props, state, env, view.nodes]);
  const accentView = useMemo(() => {
    const token = new Map(accent.rows.map((r) => [r.key, `var(--${r.token.replace(/\./g, '-')})`]));
    const counts = new Map<string, number>();
    const stripe = new Map<string, CSSProperties>();
    for (const place of view.nodes) {
      const k = accent.keyOf(place.id);
      if (k === null) continue;
      counts.set(k, (counts.get(k) ?? 0) + 1);
      const colour = token.get(k);
      if (colour !== undefined) stripe.set(place.id, { borderInlineStartWidth: 'var(--space-1)', borderInlineStartColor: colour });
    }
    return { token, counts, stripe };
  }, [accent, view.nodes]);

  // Build the key from that mapping so swatches and cards share the same token.
  const legendItems = useMemo<Array<LegendItem>>(() => {
    const count = (key: string) => accentView.counts.get(key) ?? 0;
    const rows = accent.rows.map((r) => ({ label: r.label, color: r.token, value: count(r.key) }));
    if (!legend || legend.length === 0) return rows;
    const named = new Set<string>();
    const out: Array<LegendItem> = [];
    for (const host of legend as Array<LineageLegendItem>) {
      // A row is addressed by its type key, else its label; otherwise dropped.
      const hit = accent.rows.find((r) => r.key === (host.type ?? '')) ?? accent.rows.find((r) => r.label === host.label);
      if (!hit || named.has(hit.key)) continue;
      named.add(hit.key);
      out.push({ label: host.label || hit.label, color: hit.token, value: count(hit.key) });
    }
    for (const r of accent.rows) if (!named.has(r.key)) out.push({ label: r.label, color: r.token, value: count(r.key) });
    return out;
  }, [legend, accent, accentView]);

  /* ---------- the layout, once ---------- */

  // Column step and row gap come from contract tokens, never literals.
  const nodeW = tokenPx(host.current, 'component.graph.node.width', 200);
  const gapX = tokenPx(host.current, 'space.4', 16);
  const gapY = tokenPx(host.current, 'space.6', 24);
  const pad = tokenPx(host.current, 'space.2', 8);

  // Measure edge labels with the canvas API against the live font, never assume width.
  const [labelBox, setLabelBox] = useState<{ w: number; h: number }>({ w: 0, h: 0 });
  useEffect(() => {
    const el = host.current;
    if (!el || typeof document === 'undefined') return;
    const ctx2d = document.createElement('canvas').getContext('2d');
    if (!ctx2d) return;
    const cs = getComputedStyle(el);
    const rootPx = Number.parseFloat(getComputedStyle(el.ownerDocument.documentElement).fontSize) || 16;
    const raw = cs.getPropertyValue('--type-caption-size').trim() || cs.getPropertyValue('--font-size-sm').trim();
    const unitless = Number.parseFloat(raw);
    const size = !Number.isFinite(unitless) || unitless <= 0 ? 14
      : /(rem|em)$/.test(raw) ? unitless * rootPx : unitless;
    const family = cs.fontFamily.trim() || cs.getPropertyValue('--font-family-sans').trim() || 'sans-serif';
    ctx2d.font = `${size}px ${family}`;
    let w = 0, h = 0;
    for (const e of view.edges) {
      const text = mode.edge(props, e, types).label;
      if (!text) continue;
      const m = ctx2d.measureText(text);
      w = Math.max(w, m.width);
      h = Math.max(h, (m.actualBoundingBoxAscent ?? 0) + (m.actualBoundingBoxDescent ?? 0));
    }
    const next = { w: Math.ceil(w), h: Math.ceil(h) || Math.ceil(size * 1.2) };
    setLabelBox((prev) => (prev.w === next.w && prev.h === next.h ? prev : next));
  }, [view.edges, mode, props, types]);

  // Step carries the widest message plus padding, at least the gap token.
  const columnStep = nodeW + Math.max(gapX, labelBox.w + 2 * pad);
  const rowGap = Math.max(gapY, labelBox.h + 2 * pad);

  // Stack rows from measured node heights so a taller card pushes the next down.
  const [sizes, setSizes] = useState<Record<string, { w: number; h: number }>>({});
  // Drags are per-node overrides on top of the computed layout.
  const [dragged, setDragged] = useState<Record<string, { x: number; y: number }>>({});
  const onNodesChange = useCallback((changes: Array<NodeChange<FlowNode>>) => {
    const next: Record<string, { w: number; h: number }> = {};
    const moved: Record<string, { x: number; y: number }> = {};
    for (const c of changes) {
      if (c.type === 'dimensions' && c.dimensions) next[c.id] = { w: c.dimensions.width, h: c.dimensions.height };
      else if (c.type === 'position' && c.position) moved[c.id] = { x: c.position.x, y: c.position.y };
    }
    const sizeIds = Object.keys(next);
    if (sizeIds.length) setSizes((prev) => (sizeIds.every((i) => prev[i]?.w === next[i].w && prev[i]?.h === next[i].h) ? prev : { ...prev, ...next }));
    const moveIds = Object.keys(moved);
    if (moveIds.length) setDragged((prev) => (moveIds.every((i) => prev[i]?.x === moved[i]?.x && prev[i]?.y === moved[i]?.y) ? prev : { ...prev, ...moved }));
  }, []);

  // A content change clears drag overrides; compare content by value, not identity.
  const contentKey = `${allNodes.length}:${props.edges.length}:${status.join(',')}:${view.nodes.map((n) => n.id).join(',')}`;
  const lastContent = useRef(contentKey);
  useEffect(() => {
    if (lastContent.current === contentKey) return;
    lastContent.current = contentKey;
    setDragged({});
  }, [contentKey]);

  const placed = useMemo(() => {
    const at: Record<string, { x: number; y: number }> = {};
    const rows = new Map<number, number>();
    for (const place of [...view.nodes].sort((a, b) => a.col - b.col || a.row - b.row)) {
      const y = rows.get(place.col) ?? 0;
      rows.set(place.col, y + (sizes[place.id]?.h ?? ROW_FALLBACK) + rowGap);
      at[place.id] = { x: place.col * columnStep, y };
    }
    return at;
  }, [view, sizes, columnStep, rowGap]);

  // Fit bounds use this component layout, with dragged cards at their left position.
  const bounds = useMemo(() => {
    let right = 0, bottom = 0;
    for (const place of view.nodes) {
      const p = dragged[place.id] ?? placed[place.id]!;
      right = Math.max(right, p.x + nodeW);
      bottom = Math.max(bottom, p.y + (sizes[place.id]?.h ?? ROW_FALLBACK));
    }
    return { x: 0, w: right, h: bottom };
  }, [view, placed, sizes, nodeW, dragged]);

  const factsOf = useCallback((nodeId: string) => mode.card(props, state, env, nodeId, types), [mode, props, state, env, types]);

  const flowNodes = useMemo<Array<FlowNode>>(() => view.nodes.map((place, nodeIndex) => {
    const f = factsOf(place.id);
    const size = sizes[place.id] ?? { w: nodeW, h: ROW_FALLBACK };
    return {
      id: place.id,
      type: 'graph',
      // Computed layout is default; a dragged card keeps where it was left.
      position: dragged[place.id] ?? placed[place.id]!,
      // State no node box or handles: the library must measure handles for edges.
      data: {
        ...f,
        nodeId: place.id,
        // The accent is the card token; uncoloured nodes wear no stripe.
        accent: { ...(accentView.stripe.get(place.id) ?? {}), '--i': Math.min(nodeIndex, 8) } as CSSProperties,
        onSelect: () => store.dispatch({ type: 'select', id: place.id }),
        onToggle: () => store.dispatch({ type: 'toggle', id: place.id }),
        onNavigate: () => store.dispatch({ type: 'navigate', href: f.link?.href ?? '' }),
        onFocus: () => store.dispatch({ type: 'focus', id: place.id }),
        onRetry: () => store.dispatch({ type: 'retry' }),
        // pointer-events-auto makes the card a target inside React Flow's wrapper.
        card: `${NODE_WIDTH} ds-node-enter motion-safe:active:[animation:ds-row-confirm_var(--duration-base)_var(--easing-standard)_both] pointer-events-auto shrink-0 cursor-pointer rounded-md border-[length:var(--border-width-hairline)] bg-surface-card p-2 shadow-sm ${FOCUS} ${
          (props.selectedId !== undefined ? props.selectedId : (state as { selected?: string | null }).selected) === place.id ? 'ring-[length:var(--focus-ring-width)] ring-focus-ring' : ''
        } ${f.border}`,
      },
    };
  }), [view, placed, dragged, sizes, nodeW, factsOf, accentView, store, props, state]);

  // One edge per drawn edge; the mode supplies tone, weight and word.
  const flowEdges = useMemo<Array<SpannedEdge>>(() => view.edges.map((e) => {
    const labelOf = (nodeId: string) => allNodes.find((n) => n.id === nodeId)?.label ?? nodeId;
    const meaning = mode.edge(props, e, types);
    // Route each edge through the facing card sides so connectors skip the gap.
    const back = (placed[e.from]?.x ?? 0) > (placed[e.to]?.x ?? 0);
    return {
      id: e.id ?? `${e.from}>${e.to}`,
      source: e.from,
      target: e.to,
      sourceHandle: back ? 'sl' : 'sr',
      targetHandle: back ? 'tr' : 'tl',
      className: meaning.className,
      ariaLabel: `${labelOf(e.from)} → ${labelOf(e.to)}`,
      label: meaning.label,
      labelShowBg: false,
      // Label colour and weight are separate from the stroke and use tokens.
      labelStyle: { fill: 'var(--color-text-body)', fontSize: 'var(--type-caption-size)', fontWeight: 'var(--type-caption-weight)' },
      style: meaning.stroke,
      markerEnd: meaning.marker === 'failure'
        ? { type: MarkerType.ArrowClosed, color: 'var(--color-state-failed)', width: 14, height: 14 }
        : undefined,
      domAttributes: { 'data-part': 'edge' },
    };
  }), [view.edges, placed, mode, props, allNodes]);

  // Keyboard map: Enter/Space select, arrows walk edges, Escape closes the panel.
  const onKeyDown = (e: ReactKeyboardEvent<HTMLElement>) => {
    // keyName translates DOM keys to contract names; unmapped keys pass through.
    const name = keyName(e.key) ?? e.key;
    if (store.key(name)) { focusFollowsKey.current = true; e.preventDefault(); }
  };
  // Move DOM focus with key-driven focus changes; pointer focus changes never steal it.
  const focusFollowsKey = useRef(false);
  const focusId = (state as { focus?: string | null }).focus ?? null;
  useEffect(() => {
    if (!focusFollowsKey.current) return;
    focusFollowsKey.current = false;
    if (focusId === null) return;
    let frame = 0;
    let tries = 0;
    const follow = () => {
      const hostEl = host.current;
      const node = hostEl?.querySelector<HTMLElement>(`[data-node-id="${focusId}"]`);
      node?.focus();
      if (node && hostEl?.ownerDocument.activeElement === node) return;
      if (hostEl && tries < 30) {
        tries += 1;
        frame = requestAnimationFrame(follow);
      }
    };
    follow();
    return () => cancelAnimationFrame(frame);
  }, [focusId]);

  // Fit signature includes measured sizes and label width, never drags; Reset bumps it.
  const [fitNonce, setFitNonce] = useState(0);
  const signature = `${view.nodes.length}:${view.edges.length}:${Object.keys(sizes).length}:${Math.round(Math.max(0, ...Object.values(sizes).map((s) => s.h)))}:${labelBox.w}:${fitNonce}`;
  const fits = mode.fits(wide);
  const selectedId = props.selectedId !== undefined ? props.selectedId : (state as { selected?: string | null }).selected ?? null;
  const selectedFacts = selectedId == null || nodeOf(selectedId) === undefined ? null : factsOf(selectedId);
  const typeKeys = [...new Set([...allNodes.map((n) => n.type), ...(props.edges as GraphEdge[]).map((e) => e.type)].filter((x): x is string => x != null))];
  const markerAt = mode.marker ? mode.marker(props, state) : null;
  const header = mode.header?.(props, state) ?? null;

  return (
    <ReactFlowProvider>
      <section
        {...(rest as HTMLAttributes<HTMLElement>)}
        ref={(node) => { host.current = node; if (typeof ref === 'function') ref(node); else if (ref) (ref as { current: HTMLElement | null }).current = node; }}
        id={id}
        data-ui="lineage-graph"
        data-part="root"
        data-mode={graph.mode ?? 'lineage'}
        {...attrs.root}
        {...mode.rootAttrs(props)}
        data-state={words.join(' ')}
        aria-labelledby={header !== null ? (attrs.root['aria-labelledby'] as string | undefined) : undefined}
        aria-label={mode.rootLabel(props, isError ? t('error') : loading ? t('loading') : t(mode.emptyMessage))}
        onKeyDown={onKeyDown}
        className={`relative flex h-full min-h-0 w-full min-w-0 flex-col rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-canvas text-text-body ds-suspends motion-safe:transition-transform motion-safe:duration-base motion-safe:ease-standard ${className ?? ''}`}
      >
        {header !== null && (
          <header data-part="header" {...attrs.header} className="flex items-center gap-2 border-b-[length:var(--border-width-hairline)] border-border-default px-3 py-2">
            <span className="min-w-0 max-w-full truncate text-body font-medium text-text-heading" title={typeof header === 'string' ? header : ''}>
              {header}
            </span>
          </header>
        )}

        {
          <div data-part="toolbar" {...attrs.toolbar} className="flex flex-wrap items-center gap-2 border-b-[length:var(--border-width-hairline)] border-border-default px-3 py-2">
            {mode.toolbar?.(props, state, env)}
            {/* With no current node the run marker docks beside the summary word. */}
            {mode.marker !== undefined && markerAt === null ? (
              <div data-part="run-marker" {...(attrs['run-marker'] ?? {})} className={MARKER} />
            ) : null}
            <ResetControl label={t('reset')} onReset={() => { setDragged({}); setFitNonce((n) => n + 1); }} />
          </div>
        }

        {/* Canvas owns pan, zoom and pinch; fitted panes clip, narrow panes scroll. */}
        {
          <div
            data-part="pane"
            {...attrs.pane}
            role="region"
            aria-label={mode.paneLabel(props) || (isError ? t('error') : loading ? t('loading') : t(mode.emptyMessage))}
            ref={paneRef}
            className={`${PANE} ${fits ? PANE_FIT : PANE_SCROLL}`}
            // A scrolling pane pans to overflow; the attribute declares scroll.
            data-scroll-container={fits ? undefined : ''}
            data-scroll={fits ? undefined : ''}
            style={fits ? undefined : { height: Math.max(bounds.h, tokenPx(host.current, 'component.graph.height', 288)) }}
          >
            <ReactFlow
              nodes={flowNodes}
              edges={flowEdges}
              nodeTypes={NODE_TYPES}
              onNodesChange={onNodesChange}
              // Nodes drag only; the core owns selection and tab order.
              nodesDraggable
              nodesConnectable={false}
              nodesFocusable={false}
              edgesFocusable={false}
              elementsSelectable={false}
              deleteKeyCode={null}
              selectionKeyCode={null}
              preventScrolling={false}
              style={{ minHeight: 'var(--component-graph-height)' }}
              // Fit every drawn node at zoom <= 1 when the mode fits.
              fitView={fits}
              minZoom={0.1}
              fitViewOptions={{ padding: 0.2, maxZoom: 1 }}
              proOptions={{ hideAttribution: true }}
            >
              {/* Run marker rides the viewport so it stays on its node at any zoom. */}
              {markerAt !== null && placed[markerAt] !== undefined ? (
                <ViewportPortal>
                  <div
                    data-part="run-marker"
                    {...(attrs['run-marker'] ?? {})}
                    style={{
                      left: placed[markerAt].x + (sizes[markerAt]?.w ?? nodeW) + 4,
                      top: placed[markerAt].y + (sizes[markerAt]?.h ?? ROW_FALLBACK) / 2 - 3,
                    }}
                    className={`absolute ${MARKER}`}
                  />
                </ViewportPortal>
              ) : null}
            </ReactFlow>
            {fits ? <FitToView signature={signature} bounds={bounds} hostRef={paneRef} /> : null}
            <div data-part="annotation" aria-hidden="true" className="pointer-events-none absolute inset-0" />

            {/* Loading draws the graph shape where the graph will appear. */}
            <div data-part="skeleton" {...attrs.skeleton} hidden={!loading} className="absolute inset-0 overflow-hidden bg-surface-canvas p-4">
              <Skeleton variant="graph" />
            </div>

            {/* Empty overlays the pane centred, carrying the mode's empty words. */}
            <div data-part="empty" hidden={!words.includes('empty')} className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-surface-raised p-4 ds-list-enter">
              <EmptyState title={t(mode.emptyMessage)} />
            </div>

            {/* Error overlays the pane only in the mode that declares error. */}
            {mode.error ? (
              <div data-part="error" hidden={!isError} className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-surface-raised p-4 ds-list-enter">
                <ErrorState
                  icon="TriangleAlert"
                  message={t('error')}
                  retryPart="retry"
                  onRetry={() => store.dispatch({ type: 'retry' })}
                />
              </div>
            ) : null}
          </div>
        }

        {/* The panel is generic: the host supplies every row. */}
        <aside
          data-part="inspector"
          {...attrs.inspector}
          hidden={selectedFacts === null}
          className="border-t-[length:var(--border-width-hairline)] border-border-default"
        >
          <div data-part="panel" className="flex flex-col gap-1 bg-surface-card p-2 text-caption text-text-body">
            <span className="min-w-0 max-w-full truncate font-medium text-text-heading" title={selectedFacts?.label ?? ''}>
              {selectedFacts?.label ?? ''}
            </span>
            <span className="min-w-0 max-w-full truncate text-text-muted">{selectedFacts?.badge ?? ''}</span>
            {selection && selection.length > 0 ? (
              <dl className="m-0 mt-1 flex flex-wrap gap-x-3 gap-y-1">
                {selection.map((row) => (
                  <div key={row.label} className="inline-flex min-w-0 items-baseline gap-1">
                    <dt data-part="field" className="text-text-muted">{row.label}</dt>
                    <dd data-part="value" className="m-0 min-w-0 max-w-full truncate">{row.value}</dd>
                  </div>
                ))}
              </dl>
            ) : null}
            {selectedFacts?.link ? (
              <>
                <Divider data-part="separator" className="w-full" />
                <Link
                  href={selectedFacts.link.href}
                  className={`${TOUCH} self-start text-text-link underline`}
                  onClick={(e) => { e.preventDefault(); store.dispatch({ type: 'navigate', href: selectedFacts.link?.href ?? '' }); }}
                >
                  <span className="truncate" title={selectedFacts.link.href}>{selectedFacts.link.href}</span>
                </Link>
              </>
            ) : null}
          </div>
        </aside>

        {/* Key: each card leading-edge colour, its word and count, in both modes. */}
        {legendItems.length > 0
          ? (
            <div className="border-t-[length:var(--border-width-hairline)] border-border-default px-3 py-2">
              <Legend items={legendItems} />
            </div>
          )
          : null}

        {/* Skeleton legend while loading: swatch and word per row at key geometry. */}
        {
          <div data-part="skeleton" aria-hidden="true" hidden={!loading} className="border-t-[length:var(--border-width-hairline)] border-border-default px-3 py-2">
            <Skeleton variant="legend" />
          </div>
        }

        {/* Type readout: every type as host word beside glyph, with no colours. */}
        {
          <div className="flex flex-wrap items-center gap-2 border-t-[length:var(--border-width-hairline)] border-border-default px-3 py-2">
            {typeKeys.map((k) => (
              <span key={k} data-part="group" className="inline-flex items-center gap-1 whitespace-nowrap text-caption text-text-muted">
                {types[k]?.glyph ? <span aria-hidden="true" className="inline-flex size-[var(--icon-size-md)] items-center justify-center [&>svg]:size-[var(--icon-size-sm)]">{types[k].glyph}</span> : null}
                {types[k]?.label ?? k}
              </span>
            ))}
          </div>
        }
      </section>
    </ReactFlowProvider>
  );
});
