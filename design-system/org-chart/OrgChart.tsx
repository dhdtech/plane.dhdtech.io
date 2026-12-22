/** OrgChart renders a tidy reporting tree with pan, zoom, selection and legend. */
import {
  forwardRef,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
  type HTMLAttributes,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import { Tree, hierarchy } from '@visx/hierarchy';
import { LinkHorizontalStep, LinkVerticalStep } from '@visx/shape';
import {
  core,
  nodeAttrs,
  visible,
  directionOf,
  reportsText,
  type Direction,
  type Measure,
  type OCProps,
  type OrgNode as CoreOrgNode,
} from '../core/org-chart/core';
import { Button, type ButtonProps } from '../button/Button';
import { EmptyState } from '../empty-state/EmptyState';
import { ErrorState } from '../error-state/ErrorState';
import { IconButton, type IconButtonProps } from '../icon-button/IconButton';
import { Legend } from '../legend/Legend';
import { Skeleton } from '../skeleton/Skeleton';
import { LOCALE_KEY } from '../core/_shared/locale/core';
import { keyName, readStored, tokenPx, useCore, useEmits, useWidth } from '../core/_kit/react';
import type { LegendItem, OrgNode } from '../types';

/**
 * Who reports to whom. The chart is a real tidy tree over the data, its edges are orthogonal connectors
 * between the boxes the layout produced, and the whole thing is a `tree` with roving focus because the
 * keys ARE bound. It draws the reporting shape only -- it is not a permission matrix and it is not a
 * report.
 */
export interface OrgChartProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onSelect' | 'onToggle'> {
  id: string;
  nodes: Array<OrgNode>;
  /** Every node's `type` is a key of this map. An absent key prints the raw key and draws no glyph. */
  types: Record<string, { label: string; glyph?: React.ReactNode }>;
  selectedId?: string | null;
  expandedIds?: Array<string> | null;
  direction?: Direction;
  summary?: string | null;
  /** The rows the selection panel renders for the current selection. The host supplies label and value. */
  selection?: Array<{ label: string; value: string }> | null;
  force_locale?: string | null;
  onSelect?: (id: string) => void;
  onToggle?: (payload: { id: string; expanded: boolean }) => void;
  onRetry?: () => void;
  /** Optional, and the page's: the chart renders exactly these rows, in this order. `color` is a
   *  token name and `value` is the count the legend prints after the label. */
  legend?: LegendItem[];
}

/** The layout geometry a token may override: the node box and its gaps come off the live cascade, and
 *  this is only the floor a frame with no such token lays out at. */
const GEO_FALLBACK = { w: 200, h: 72, gapX: 16, gapY: 48 };
const ZOOM = 1.25;
/** The virtual root the forest hangs under: `@visx/hierarchy` lays out one tree, and the page may hand
 *  several top-level people, so they are laid out under this and it is dropped from what is drawn. */
const FOREST = '\u0000';
/**
 * d3's own separation accessor, at the minimum one slot: two nodes are one node-width apart, which is the
 * tightest layout `tree()` will produce and the spacing this chart has always drawn. Its default (1 between
 * siblings, 2 between cousins) spreads the tree wider than the boxes need, and the fit this chart's core
 * computes comes off `bounds()` over the SAME box -- measured against the hand-rolled tidy tree this file
 * replaces, the fit's extent is identical (worst delta 0 px over 600 random trees x both orientations) only
 * at this separation, so it is what keeps Fit fitting the tree that is actually drawn.
 *
 * @returns The d3 separation accessor.
 */
const SEPARATION = () => 1;
/** A node's disclosure is the `toggle`. */
const TOGGLE_PART = { 'data-part': 'toggle' } as ButtonProps;
/** The toolbar's controls carry the toolbar they belong to. Left unset, the Button primitive defaults
 *  `data-part` to `root` (button/Button.tsx:119), and the toolbar is rendered ABOVE the tree -- so three
 *  unset controls put three `[data-part="root"]` ahead of the chart's own root, and every lookup of the
 *  root (`OrgChart.plays.ts` `root()`, the generated geometry play, the contract suite) reads a zoom button
 *  instead of the chart. `toolbar` is the declared part they sit in; the chart's own root stays the first. */
const TOOLBAR_PART = { 'data-part': 'toolbar' } as ButtonProps;
/**
 * Return whether a parent chain closes on itself.
 *
 * @param nodes - Top-level org nodes.
 * @returns True when a cycle is reachable.
 */
function hasCycle(nodes: Array<OrgNode>): boolean {
  const seen = new Set<string>();
  const trail = new Set<string>();
  const walk = (list: Array<OrgNode>): boolean =>
    list.some((node) => {
      if (trail.has(node.id)) return true;
      if (seen.has(node.id)) return false;
      seen.add(node.id);
      trail.add(node.id);
      const hit = walk(node.children ?? []);
      trail.delete(node.id);
      return hit;
    });
  return walk(nodes);
}

export const OrgChart = forwardRef<HTMLDivElement, OrgChartProps>(function OrgChart(
  { id, nodes, types, selectedId, expandedIds, direction = 'vertical', summary, selection, force_locale, onSelect, onToggle, onRetry, legend, className, style, ...rest },
  ref,
) {
  const host = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLDivElement | null>(null);
  const measured = useRef<HTMLDivElement | null>(null);
  const nodesRef = useRef<HTMLDivElement | null>(null);
  /** Set the moment the reader pans or zooms: the load fit never fights a reader who has moved the view. */
  const userMoved = useRef(false);
  const [box, setBox] = useState<{ w: number; h: number } | null>(null);
  const [measure, setMeasure] = useState<Measure | null>(null);
  // Node box and gaps come from contract tokens on the live cascade, not literals.
  const [geo, setGeo] = useState(GEO_FALLBACK);
  // Node height is the tallest measured node; the token is the floor.
  const [nodeH, setNodeH] = useState(GEO_FALLBACK.h);
  const { ref: widthRef, width } = useWidth<HTMLDivElement>();
  const broken = useMemo(() => hasCycle(nodes), [nodes]);
  const stored = useMemo(() => readStored([LOCALE_KEY]), []);
  const storedLocale = (stored[LOCALE_KEY] as string | null) ?? null;
  const browserLocale = typeof navigator === 'undefined' ? null : navigator.language;
  const narrow = width !== undefined && width <= tokenPx(host.current, 'breakpoint.sm', 640);

  // Memoised props push a new store frame only when a dependency moved.
  const props: OCProps = useMemo(() => ({
    id,
    nodes: nodes as unknown as Array<CoreOrgNode>,
    // Undefined when the host gives neither; chart state is the fallback.
    selectedId,
    expandedIds,
    direction,
    summary: summary ?? null,
    force_locale: force_locale ?? null,
    stored: storedLocale,
    browser: browserLocale,
    narrow,
    canvas: box,
    box: { w: geo.w, h: nodeH, gapX: geo.gapX, gapY: geo.gapY },
    measure,
    // Host states the core cannot derive from its props: the binding reports them.
    status: broken ? ['error'] : box && box.w > 0 && box.h > 0 ? [] : ['loading'],
  }), [id, nodes, selectedId, expandedIds, direction, summary, force_locale, storedLocale, browserLocale, narrow, box, measure, broken, geo, nodeH]);

  const { store, state, attrs, states, baseId, t } = useCore(core, props);
  useEmits(store, {
    onSelect: (id) => onSelect?.(String(id)),
    onToggle: (payload) => onToggle?.(payload as { id: string; expanded: boolean }),
    onRetry: () => onRetry?.(),
  });

  // Store updates arriving only through props need one settle re-render.
  const [, settle] = useReducer((n: number) => n + 1, 0);
  useEffect(() => {
    // Compare rendered frame to store; call settle only while they differ.
    const rendered = JSON.stringify([states, attrs]);
    if (rendered !== JSON.stringify([store.states(), store.attrs()])) settle();
  }, [store, props, states, attrs]);

  useEffect(() => {
    const el = canvasRef.current!;
    const read = () => setBox({ w: Math.round(el.clientWidth), h: Math.round(el.clientHeight) });
    read();
    // Re-read once via rAF in case the first layout read was 0x0.
    const raf = typeof requestAnimationFrame === 'function' ? requestAnimationFrame(read) : 0;
    if (typeof ResizeObserver !== 'function') return () => { if (raf) cancelAnimationFrame(raf); };
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => { if (raf) cancelAnimationFrame(raf); ro.disconnect(); };
  }, []);

  // Measure the toggle floor and label size at scale 1 instead of assuming.
  useEffect(() => {
    const probe = measured.current!;
    const toggle = probe.querySelector('[data-part="toggle"]') as HTMLElement;
    const label = probe.querySelector('[data-part="label"]') as HTMLElement;
    const rect = toggle.getBoundingClientRect();
    const size = parseFloat(getComputedStyle(label).fontSize);
    const box = Math.max(rect.width, rect.height);
    if (!(box > 0) || !(size > 0)) return; // an unmeasured frame has no floor to report
    setMeasure({ toggle: box, label: size, labelToken: tokenPx(label, 'type.body.size', 16) });
  }, []);

  const open = state.expanded;
  const openList = useMemo(() => (expandedIds ?? open) as Array<string>, [expandedIds, open]);
  const rows = useMemo(() => (broken ? [] : visible(props, openList)), [props, openList, broken]);
  const pan = state.pan;
  const selected = selectedId !== undefined && selectedId !== null ? selectedId : state.selected;

  // Resolve node box and gap tokens from the live cascade once mounted.
  useEffect(() => {
    const el = host.current;
    setGeo({
      w: tokenPx(el, 'component.graph.node.width', GEO_FALLBACK.w),
      h: tokenPx(el, 'component.org.node.height', GEO_FALLBACK.h),
      gapX: tokenPx(el, 'component.org.node.gap', GEO_FALLBACK.gapX),
      gapY: tokenPx(el, 'component.org.node.gap.y', GEO_FALLBACK.gapY),
    });
  }, []);

  // Layout steps by the tallest measured node so boxes and edges agree.
  useEffect(() => {
    const layer = nodesRef.current;
    if (!layer) return undefined;
    const read = () => {
      let max = 0;
      layer.querySelectorAll('[data-part="org-node"]').forEach((el) => {
        max = Math.max(max, (el as HTMLElement).offsetHeight);
      });
      if (max > 0) setNodeH((prev) => (Math.abs(prev - max) <= 1 ? prev : max));
    };
    read();
    if (typeof ResizeObserver !== 'function') return undefined;
    const ro = new ResizeObserver(read);
    layer.querySelectorAll('[data-part="org-node"]').forEach((el) => ro.observe(el));
    return () => ro.disconnect();
  }, [rows.length, geo.w, box]);

  // Fit on load until the reader moves the view; not a toolbar-only act.
  const lastFit = useRef('');
  useEffect(() => {
    if (userMoved.current || !box || box.w <= 0 || box.h <= 0 || !measure) return;
    const key = `${geo.w}x${nodeH}`;
    if (lastFit.current === key) return;
    lastFit.current = key;
    store.dispatch({ type: 'fit' });
  }, [box, measure, geo.w, nodeH, store]);

  // d3 tidy tree via @visx/hierarchy; a cycle skips layout entirely.
  const forest = useMemo(
    () =>
      broken
        ? null
        : hierarchy<OrgNode>(
            { id: FOREST, name: '', title: '', type: '', parentId: null, avatar: null, headcount: null, children: nodes },
            (d) => (d.id === FOREST || openList.includes(d.id) ? d.children : []),
          ),
    [broken, nodes, openList],
  );

  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const name = keyName(event.key) ?? (event.key === '+' || event.key === '-' ? event.key : undefined);
    if (!name) return;
    if (store.key(name)) event.preventDefault();
  };

  const drag = useRef<{ x: number; y: number; pointers: number } | null>(null);
  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    userMoved.current = true;
    drag.current = { x: event.clientX, y: event.clientY, pointers: event.pointerType === 'touch' ? 2 : 1 };
  };
  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const start = drag.current;
    if (!start) return;
    store.dispatch({
      type: 'pan',
      a: { type: 'drag', dx: event.clientX - start.x, dy: event.clientY - start.y, pointers: start.pointers, touch: event.pointerType === 'touch' },
    });
    drag.current = { ...start, x: event.clientX, y: event.clientY };
  };
  const endDrag = () => {
    drag.current = null;
  };
  // Only a modifier wheel zooms; a non-passive listener suppresses the default.
  useEffect(() => {
    const el = canvasRef.current!;
    const wheel = (event: WheelEvent) => {
      if (!(event.ctrlKey || event.metaKey)) return;
      event.preventDefault();
      userMoved.current = true;
      store.dispatch({ type: 'pan', a: { type: 'zoom', by: event.deltaY < 0 ? ZOOM : 1 / ZOOM } });
    };
    el.addEventListener('wheel', wheel, { passive: false });
    return () => el.removeEventListener('wheel', wheel);
  }, [store]);

  const directionNow = directionOf(props);
  const vertical = directionNow === 'vertical';
  // Layout slot size per orientation; narrow frames are always vertical.
  const nodeSize: [number, number] = vertical ? [geo.w + geo.gapX, nodeH + geo.gapY] : [nodeH + geo.gapX, geo.w + geo.gapY];
  const loading = states.includes('loading');
  const blank = loading || broken || states.includes('empty');

  const btn =
    'inline-flex min-h-[var(--component-field-height)] min-w-[var(--component-field-height)] items-center justify-center gap-2 rounded-md border-[length:var(--border-width-hairline)] border-border-default ' +
    'bg-surface-raised px-3 text-caption text-text-body transition-colors duration-fast ' +
    'hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring focus-visible:ring-offset-[length:var(--focus-ring-offset)]';

  return (
    <div className="flex h-full w-full flex-col gap-2 ds-suspends">
      {/* Tree owns only treeitems; toolbar and inspector sit beside it. */}
      <div data-part="toolbar" {...attrs.toolbar} hidden={blank} className="flex flex-wrap items-center gap-2">
        <Button {...TOOLBAR_PART} variant="outline" className={btn} onActivate={() => { userMoved.current = true; store.dispatch({ type: 'pan', a: { type: 'zoom', by: ZOOM } }); }}>
          {t('zoomIn')}
        </Button>
        <Button {...TOOLBAR_PART} variant="outline" className={btn} onActivate={() => { userMoved.current = true; store.dispatch({ type: 'pan', a: { type: 'zoom', by: 1 / ZOOM } }); }}>
          {t('zoomOut')}
        </Button>
        <Button {...TOOLBAR_PART} variant="outline" className={btn} onActivate={() => { userMoved.current = true; store.dispatch({ type: 'fit' }); }}>
          {t('fit')}
        </Button>
        {summary ? <p className="text-caption text-text-muted">{summary}</p> : null}
      </div>

      <div className="flex w-full flex-col gap-3 md:flex-row">
        <div
          {...rest}
          ref={(node) => {
            host.current = node;
            widthRef.current = node;
            if (typeof ref === 'function') ref(node);
            else if (ref) (ref as { current: HTMLDivElement | null }).current = node;
          }}
          className={['relative h-full w-full rounded-md', className].filter(Boolean).join(' ')}
          style={style}
          data-ui="org-chart"
          data-part="root"
          {...attrs.root}
          onKeyDown={onKeyDown}
        >
          <div
            ref={canvasRef}
            data-canvas
            role="presentation"
            className="relative h-full min-h-[var(--component-graph-height)] w-full max-h-[calc(100svh-var(--component-header-height))] overflow-hidden rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-canvas"
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={endDrag}
            onPointerLeave={endDrag}
          >
            {blank || !forest ? null : (
              <div
                ref={nodesRef}
                role="presentation"
                className="absolute left-0 top-0 origin-top-left motion-safe:transition-transform motion-safe:duration-base motion-safe:ease-standard motion-reduce:transition-none"
                style={{ transform: `translate(${pan.x}px, ${pan.y}px) scale(${pan.scale})` }}
                data-layer
              >
                <Tree root={forest} nodeSize={nodeSize} separation={SEPARATION}>
                  {(layout) => {
                    // Boxes and connectors use library coords, shifted to origin.
                    const spots = layout.descendants().filter((n) => n.data.id !== FOREST);
                    const across = spots.map((n) => (vertical ? n.x : n.y));
                    const down = spots.map((n) => (vertical ? n.y : n.x));
                    const x0 = Math.min(...across);
                    const y0 = Math.min(...down);
                    const area = { w: Math.max(...across) - x0 + geo.w, h: Math.max(...down) - y0 + nodeH };
                    const at = new Map(spots.map((n) => [n.data.id, n]));
                    return (
                      <>
                        <div role="presentation" className="absolute left-0 top-0 overflow-visible" style={{ width: area.w, height: area.h }}>
                          {layout
                            .links()
                            .filter((link) => link.source.data.id !== FOREST)
                            .map((link) => (
                              <svg
                                key={`${link.source.data.id}-${link.target.data.id}`}
                                data-part="edge"
                                // Edge uses layout coords; viewBox is the box origin.
                                viewBox={`${x0} ${y0} ${area.w} ${area.h}`}
                                className="absolute inset-0 size-full overflow-visible"
                                aria-hidden="true"
                              >
                                {vertical ? (
                                  <LinkVerticalStep
                                    data={link}
                                    // Ends at box edges; elbow is library path.
                                    source={(l) => ({ x: l.source.x + geo.w / 2, y: l.source.y + nodeH })}
                                    target={(l) => ({ x: l.target.x + geo.w / 2, y: l.target.y })}
                                    fill="none"
                                    stroke="var(--color-border-strong)"
                                    strokeWidth={2}
                                  />
                                ) : (
                                  <LinkHorizontalStep
                                    data={link}
                                    // Accessors swap axes: x is depth, y is cross.
                                    source={(l) => ({ x: l.source.x + nodeH / 2, y: l.source.y + geo.w })}
                                    target={(l) => ({ x: l.target.x + nodeH / 2, y: l.target.y })}
                                    fill="none"
                                    stroke="var(--color-border-strong)"
                                    strokeWidth={2}
                                  />
                                )}
                              </svg>
                            ))}
                        </div>
                        {rows.map((row, index) => {
                          const spot = at.get(row.node.id)!;
                          const left = (vertical ? spot.x : spot.y) - x0;
                          const top = (vertical ? spot.y : spot.x) - y0;
                          const parts = nodeAttrs(state, props, { baseId, t }, row.node.id);
                          const reports = reportsText(props, { baseId, t }, row.node.id);
                          const { tabindex: coreTabIndex, ...nodeAttrsForDom } = parts['org-node'] as Record<string, unknown> & { tabindex?: string };
                          return (
                            <div
                              key={row.node.id}
                              data-part="org-node"
                              data-node={row.node.id}
                              {...nodeAttrsForDom}
                              tabIndex={coreTabIndex === '0' ? 0 : -1}
                              className="absolute flex cursor-pointer flex-col justify-center gap-1 rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised p-2 shadow-sm ds-node-enter motion-safe:transition-transform motion-safe:duration-base motion-safe:ease-standard  focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring focus-visible:ring-offset-[length:var(--focus-ring-offset)] focus-visible:ring-offset-surface-default data-[state~=selected]:border-border-strong data-[state~=selected]:ring-[length:var(--focus-ring-width)] data-[state~=selected]:ring-focus-ring"
                              style={{ left, top, width: geo.w, minHeight: geo.h, '--i': Math.min(index, 8) } as React.CSSProperties}
                              // Disclosure click toggles; any other press selects.
                              onClick={(event) => {
                                if ((event.target as HTMLElement).closest('[data-part="toggle"]')) return;
                                store.dispatch({ type: 'select', id: row.node.id });
                              }}
                            >
                              {/* Name/title on row one; count and badge on row two. */}
                              <span className="flex min-w-0 items-center gap-2">
                                <span
                                  aria-hidden="true"
                                  className={`flex size-[var(--icon-size-lg)] shrink-0 items-center justify-center rounded-full bg-surface-brand text-text-on-brand ${selected === row.node.id ? 'ds-ring-breath' : ''}`}
                                >
                                  <span className="text-caption font-medium">{row.node.name.slice(0, 1).toUpperCase()}</span>
                                </span>
                                <span className="flex min-w-0 flex-1 flex-col">
                                  <span data-part="label" className="line-clamp-2 text-caption font-medium text-text-heading">
                                    {row.node.name}
                                  </span>
                                  <span className="line-clamp-1 text-caption text-text-muted">{row.node.title}</span>
                                </span>
                                {parts.toggle ? (
                                  <IconButton
                                    {...parts.toggle}
                                    {...({ 'data-part': 'toggle', label: `${openList.includes(row.node.id) ? 'Collapse' : 'Expand'} ${row.node.name}` } as IconButtonProps)}
                                    style="outline"
                                    title={reports!}
                                    className="flex size-[var(--component-field-height)] shrink-0 cursor-pointer items-center justify-center rounded-md border-[length:var(--border-width-hairline)] border-border-default p-0 text-text-body hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring motion-safe:transition-transform motion-safe:duration-fast motion-safe:ease-standard motion-safe:active:scale-[var(--motion-press-scale)]"
                                    onActivate={() => store.dispatch({ type: 'toggle', id: row.node.id })}
                                  >
                                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                      <path d="M5 12h14" />
                                      {/* Plus collapses into minus as motion. */}
                                      <path
                                        d="M12 5v14"
                                        className={`origin-center motion-safe:transition-transform motion-safe:duration-base motion-safe:ease-standard ${openList.includes(row.node.id) ? 'scale-y-0' : ''}`}
                                      />
                                    </svg>
                                  </IconButton>
                                ) : null}
                              </span>
                              <span className="flex min-w-0 items-center gap-2">
                                {/* Badge shows the host's type word or raw key. */}
                                <span data-part="badge" className="inline-flex min-w-0 items-center gap-1 text-caption text-text-muted">
                                  {types[row.node.type]?.glyph ? <span aria-hidden="true" className="inline-flex size-[var(--icon-size-md)] shrink-0 items-center justify-center [&>svg]:size-[var(--icon-size-sm)]">{types[row.node.type].glyph}</span> : null}
                                  {types[row.node.type]?.label ?? row.node.type}
                                </span>
                                {reports ? (
                                  <span data-part="indicator" className="shrink-0 whitespace-nowrap text-caption text-text-muted">
                                    {reports}
                                  </span>
                                ) : null}
                              </span>
                            </div>
                          );
                        })}
                      </>
                    );
                  }}
                </Tree>
              </div>
            )}
            {loading && !broken ? (
              <div className="absolute inset-0 grid place-items-center" data-loading aria-busy="true">
                <Skeleton variant="graph" />
              </div>
            ) : null}
            {/* Offscreen aria-hidden probe: a real toggle at scale 1. */}
            <div ref={measured} aria-hidden="true" className="pointer-events-none absolute -left-[9999px] top-0 opacity-0">
              <div className="flex items-center gap-2 p-2" style={{ width: geo.w, height: geo.h }}>
                <span data-part="label" className="text-caption">Measure</span>
                <Button {...TOGGLE_PART} variant="outline" tabIndex={-1} className="size-[var(--component-field-height)] p-0" />
              </div>
            </div>
          </div>
        </div>

        <div
          data-part="inspector"
          {...attrs.inspector}
          hidden={!selected || blank}
          className="w-full overflow-hidden rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised p-3 text-caption text-text-body ds-icon-travel-in md:w-[var(--component-sidebar-size-expanded)] md:shrink-0 md:self-start"
        >
          {selected ? (
            <>
              <p className="font-medium text-text-heading">{rows.find((r) => r.node.id === selected)?.node.name ?? ''}</p>
              {/* W2 -- the panel is generic: the host supplies every row. */}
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
            </>
          ) : null}
        </div>
      </div>

      <div data-part="empty" hidden={!states.includes('empty')} className="p-4">
        <EmptyState title={t('empty')} />
      </div>
      <div hidden={!states.includes('error')} className="p-4">
        <ErrorState message={t('error')} retryPart="retry" onRetry={() => store.dispatch({ type: 'retry' })} />
      </div>

      {/* Legend sits beside the tree; a role=tree may hold only treeitems. */}
      {legend && legend.length > 0 ? <Legend items={legend} /> : null}
    </div>
  );
});
