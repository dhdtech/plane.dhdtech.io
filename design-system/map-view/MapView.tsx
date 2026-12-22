/** Map view binding: renders headless core decisions over MapLibre or a card list. */
import {
  forwardRef,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type FocusEvent as ReactFocusEvent,
  type HTMLAttributes,
  type KeyboardEvent as ReactKeyboardEvent,
  type RefObject,
} from 'react';
import { Map as MapCanvas, Marker as MapPin, type MapRef } from 'react-map-gl/maplibre';
import 'maplibre-gl/dist/maplibre-gl.css';
import './MapView.css';
import { Badge } from '../badge/Badge';
import { Button } from '../button/Button';
import { EmptyState } from '../empty-state/EmptyState';
import { ErrorState } from '../error-state/ErrorState';
import { Icon } from '../icon/Icon';
import { Link } from '../link/Link';
import { translatorFor } from '../messages';
import { toReactAttrs } from '../core/_kit/attrs';
import { useCore, writeKey } from '../core/_kit/use-store';
import {
  cluster,
  coordinatesLayout,
  expansionZoom,
  facetAttrs,
  markerAttrs,
  markers,
  memberLayers,
  opensList,
  resolveProvider,
  stateShape,
  visiblePoints,
  core as mapCore,
  type CoordinatesLayout,
  type MapLayer as CoreLayer,
  type MapPoint as CorePoint,
  type Marker as CoreMarker,
  type MVAction,
  type MVProps,
  type MVState,
} from '../core/map-view/core';
import { createEngine, watchPane, type EngineHandle, type MapHandle } from '../core/map-view/dom';
import { useAnchorBox } from '../core/_shared/anchored/useAnchorBox';
import { bodyPortal } from '../core/_shared/anchored/portal';
import { usePhone } from '../core/_shared/viewport/useViewport';
import type { MapLayer, MapPoint, MapProvider } from '../types';

/** The pane's own centre and zoom, in degrees. */
export interface MapViewport {
  lat: number;
  lng: number;
  zoom: number;
}

export interface MapViewProps extends Omit<HTMLAttributes<HTMLElement>, 'onSelect'> {
  /** The persisted viewport and layer set are keyed by this (contract `keys`). */
  id: string;
  points: Array<MapPoint>;
  /** One focusable facet per layer. A point whose `layer` is faceted off renders no marker. */
  layers?: Array<MapLayer>;
  /** The tile source: `'openfreemap'` (the default), a custom record, or `null` for the card list. */
  provider?: string | MapProvider | null;
  selectedId?: string | null;
  /** Above this many markers in one rendered cell they collapse into one `marker-cluster`. */
  clusterThreshold?: number;
  /** Binding input, not a contract prop: §61's naming channel is the title prop via aria-labelledby. */
  title?: string;
  /** Binding input, not a contract prop: the persisted visible set this frame starts from
   *  (contract `keys`: `ui:map:layers:<map id>`). `null` is every layer on. */
  visibleLayers?: Array<string> | null;
  loading?: boolean;
  error?: string;
  /** Binding input, not a contract prop: the §19 action the empty frame offers. */
  emptyActionLabel?: string;
  onEmptyAction?: () => void;
  onSelect?: (id: string | null) => void;
  onLayerToggle?: (id: string) => void;
  onViewportChange?: (viewport: MapViewport) => void;
  onRetry?: () => void;
}

// Controls are library primitives; only the pane keeps its own focus ring.
const FOCUS =
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring focus-visible:ring-offset-[length:var(--focus-ring-offset)] ' +
  'focus-visible:ring-offset-surface-raised';
// Visible-set chip sits at row height rather than the badge's 44px frame floor.
const CHIP = 'min-h-0! min-w-0! h-6! px-1!';
const FACET_ON = 'border-border-strong! bg-surface-selected! font-medium! cursor-pointer text-text-heading!';
const FACET_OFF = 'border-border-default! bg-surface-raised! cursor-pointer text-text-muted!';
const SKELETONS = 3;

/**
 * The disc's own fill and ring are `color.surface.raised`. `variant="outline"` insets `bg-surface-raised`
 * over ARBITRARY tiles, which defines neither the glyph's contrast nor the boundary's; an opaque fill is the
 * pair the contract's `a11y.contrastPair` measures (`color.text.body` on `color.surface.raised`). Selected
 * stays redundant — ring + fill + the open glyph + the inspector opening — never ring colour alone.
 */
const DISC = 'size-[var(--component-map-marker-size)] cursor-pointer rounded-full! border-[length:var(--border-width-thin)]! p-0! shadow-sm';
const DISC_OFF = 'border-surface-raised! bg-surface-raised! text-text-body!';
const DISC_ON = 'border-focus-ring! bg-surface-selected! text-text-heading!';
/** The record state's SHAPE, so the state is never carried by colour alone (contract `MapPoint.stateShape`). */
const SHAPE: Record<string, string> = {
  filled: 'bg-current rounded-full',
  hollow: 'rounded-full border-[length:var(--border-width-hairline)] border-current',
  divided: 'rounded-full border-[length:var(--border-width-hairline)] border-current bg-[linear-gradient(to_right,currentColor_0_50%,transparent_50%_100%)]',
};
const STUD = 'shrink-0 w-[var(--size-2)] h-[var(--size-2)]';
const GLYPH = 'inline-flex items-center gap-0.5';
/** §14's own display maximum, reused: above it the badge draws `99+` and the exact count is the name. */
const COUNT_MAX = 99;
const LIST_ANCHOR = {
  gapToken: '--space-1',
  edgeToken: '--space-2',
  widthToken: '--size-widget-max',
  matchTriggerWidth: false,
};
const DEGREE = new Intl.NumberFormat(undefined, { maximumFractionDigits: 1 });

/**
 * The core's own shapes are exact (`layer`, `recordId`, `state` are never absent); the page's are not.
 *
 * @param point - Page map point.
 * @returns Normalized core point.
 */
const toCorePoint = (point: MapPoint): CorePoint => ({
  id: point.id,
  lat: point.lat,
  lng: point.lng,
  label: point.label,
  layer: point.layer ?? null,
  recordId: point.recordId ?? null,
  state: point.state ?? null,
  stateShape: point.stateShape ?? null,
});
/**
 * Normalize a page map layer for the headless core.
 *
 * @param layer - Page map layer.
 * @returns Normalized core layer.
 */
const toCoreLayer = (layer: MapLayer): CoreLayer => ({ id: layer.id, label: layer.label, count: layer.count ?? 0, glyph: layer.glyph ?? null });

export const MapView = forwardRef<HTMLElement, MapViewProps>(function MapView(
  {
    id,
    points,
    layers,
    provider = 'openfreemap',
    selectedId = null,
    clusterThreshold = 8,
    title,
    visibleLayers = null,
    loading = false,
    error,
    emptyActionLabel,
    onEmptyAction,
    onSelect,
    onLayerToggle,
    onViewportChange,
    onRetry,
    className,
    ...rest
  },
  ref,
) {
  const t = useMemo(() => translatorFor('map-view'), []);
  const phone = usePhone();
  const titleId = useId();
  const selectedTitleId = `${titleId}-selected`;
  const paneRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapRef | null>(null);
  const markerNodes = useRef(new Map<string, HTMLButtonElement>());
  const clusterNodes = useRef(new Map<string, HTMLButtonElement>());
  const lastBadge = useRef<HTMLButtonElement | null>(null);
  const inspectorRef = useRef<HTMLElement | null>(null);
  const lastSelected = useRef<string | null>(null);
  /** The pressed badge's screen position and the ids it stood for: where focus goes once the drill-in settles. */
  const pendingFocus = useRef<{ x: number; y: number; ids: Array<string> } | null>(null);

  const corePoints = useMemo<Array<CorePoint>>(
    () => (Array.isArray(points) ? points.filter((point) => point && typeof point === 'object').map(toCorePoint) : []),
    [points],
  );
  const coreLayers = useMemo<Array<CoreLayer>>(
    () => (Array.isArray(layers) ? layers.filter((layer) => layer && typeof layer === 'object').map(toCoreLayer) : []),
    [layers],
  );

  const env = useMemo(() => ({ baseId: id, t }), [id, t]);
  // The page owns loading and error status for the core.
  const status = useMemo<readonly string[]>(() => (loading ? ['loading'] : error ? ['error'] : []), [loading, error]);
  const coreProps = useMemo<MVProps>(
    () => ({ id, points: corePoints, layers: coreLayers, provider, selectedId, clusterThreshold, status }),
    [id, corePoints, coreLayers, provider, selectedId, clusterThreshold, status],
  );

  const store = useCore<MVProps, MVState, MVAction>(mapCore, coreProps, env, (emit) => {
    if (emit.name === 'onSelect') onSelect?.(emit.payload as string | null);
    else if (emit.name === 'onLayerToggle') onLayerToggle?.(emit.payload as string);
    else onViewportChange?.(emit.payload as MapViewport);
  });
  const state = store.get();
  const attrs = store.attrs();
  const states = store.states();

  const engineSpec = useMemo(() => resolveProvider(provider), [provider]);
  const engine = useMemo<EngineHandle>(() => createEngine(engineSpec), [engineSpec]);
  const hasSurface = engineSpec.kind === 'maplibre';

  // Core owns persistence keys; the binding only reads and writes them.
  useEffect(() => {
    const persist = mapCore.persist;
    if (!persist) return;
    for (const [key, value] of Object.entries(persist.save(state, coreProps))) writeKey(key, value);
  }, [state, coreProps]);

  // Converge the core's storage-restored visible set onto the page's initial set once.
  const seeded = useRef(false);
  useEffect(() => {
    if (seeded.current) return;
    seeded.current = true;
    if (visibleLayers === null) return;
    const off = new Set(coreLayers.filter((layer) => !visibleLayers.includes(layer.id)).map((layer) => layer.id));
    for (const layer of coreLayers) if (off.has(layer.id) !== state.hidden.includes(layer.id)) store.dispatch({ type: 'layer', id: layer.id });
  }, [visibleLayers, coreLayers, state, store]);

  // §61: the canvas initialises only when the pane enters the viewport.
  const [paneVisible, setPaneVisible] = useState(false);
  useEffect(() => {
    const el = paneRef.current;
    if (!el || !hasSurface) return;
    return watchPane(el, setPaneVisible);
  }, [hasSurface]);

  // The pane's own box is what the core's arrow-pan measures against.
  useEffect(() => {
    const el = paneRef.current;
    if (!el) return;
    const read = () => store.dispatch({ type: 'resize', w: el.clientWidth, h: el.clientHeight });
    read();
    if (typeof ResizeObserver !== 'function') return;
    const observer = new ResizeObserver(read);
    observer.observe(el);
    return () => observer.disconnect();
  }, [store]);

  // Core viewport drives the map; remember our own push so echo is ignored.
  const pushed = useRef(state.viewport);
  useEffect(() => {
    pushed.current = state.viewport;
    engine.setView(state.viewport);
  }, [engine, state.viewport]);

  /** Hand the live MapLibre map to the engine, and mark the pane painted once its tiles settle. */
  const attach = useCallback(() => {
    const map = mapRef.current?.getMap() ?? null;
    // Name the owned map canvas with the map title, not the library's generic Map.
    map?.getCanvas()?.setAttribute('aria-label', title ?? t('layers'));
    engine.attach(map as unknown as MapHandle | null);
    engine.setView(store.get().viewport);
  }, [engine, store, title, t]);

  // Name the canvas when it appears via MutationObserver, not in onLoad.
  useEffect(() => {
    const host = paneRef.current;
    if (!host) return undefined;
    const nameCanvas = () => {
      host.querySelector<HTMLCanvasElement>('.maplibregl-canvas')?.setAttribute('aria-label', title ?? t('layers'));
    };
    nameCanvas();
    const observer = new MutationObserver(nameCanvas);
    observer.observe(host, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, [title, t]);

  const onMapMoveEnd = useCallback(
    (event: { viewState?: { longitude: number; latitude: number; zoom: number } }) => {
      const view = event.viewState;
      if (!view) return;
      const own = pushed.current;
      // Tolerance is map precision; tighter reads own-jump echo as a user pan.
      if (Math.abs(view.latitude - own.lat) < 1e-4 && Math.abs(view.longitude - own.lng) < 1e-4 && Math.abs(view.zoom - own.zoom) < 1e-4) return;
      store.dispatch({ type: 'view', viewport: { lat: view.latitude, lng: view.longitude, zoom: view.zoom } });
    },
    [store],
  );

  // The pane carries map idle for stories; idle also clears core settling.
  const [painted, setPainted] = useState(false);
  const onMapIdle = useCallback(() => {
    setPainted(true);
    store.dispatch({ type: 'settled' });
  }, [store]);
  const onMapError = useCallback(() => {
    setPainted(false);
    store.dispatch({ type: 'tiles-failed' });
  }, [store]);

  // A page-named failure maps to the same `error` state as a map error.
  useEffect(() => {
    if (error) store.dispatch({ type: 'tiles-failed' });
  }, [error, store]);

  // §61's live change, announced ONCE by the `status` part rather than per marker.
  const [notice, setNotice] = useState('');

  const coreMarkers = useMemo(() => markers(state, coreProps), [state, coreProps]);
  const select = useCallback((next: string | null) => store.dispatch({ type: 'select', id: next }), [store]);
  const pointById = useMemo(() => new Map(corePoints.map((point) => [point.id, point])), [corePoints]);

  /**
   * §61's cluster activation. A cluster whose expansion zoom reaches the basemap's source ceiling is
   * TERMINAL: pressing it opens its members as a LIST (the core's `open-list`), the viewport does not move
   * and NOTHING is selected — so one press is one change, never fifteen selections. Otherwise the pane
   * zooms to the cluster's own expansion zoom.
   */
  const activateMarker = useCallback(
    (marker: CoreMarker) => {
      lastBadge.current = clusterNodes.current.get(marker.ids.join(','))!;
      const members = marker.ids.map((key) => pointById.get(key)).filter((point): point is CorePoint => Boolean(point));
      const layers = memberLayers(coreProps, marker.ids).labels.join(', ');
      if (opensList(members, state.viewport.zoom)) {
        setNotice(t('clusterList', { count: marker.ids.length, layers }));
        store.dispatch({ type: 'open-list', ids: marker.ids });
        return;
      }
      const zoom = expansionZoom(members, state.viewport.zoom);
      const target = { lat: marker.lat, lng: marker.lng, zoom };
      const node = clusterNodes.current.get(marker.ids.join(','))!;
      const box = node.getBoundingClientRect();
      pendingFocus.current = { x: box.left + box.width / 2, y: box.top + box.height / 2, ids: [...marker.ids] };
      // What the drill-in yields, read off the core bucketing at the target zoom.
      const groups = cluster(visiblePoints(state, coreProps), target, coreProps.clusterThreshold ?? 8).length;
      setNotice(t('opened', { count: marker.ids.length, groups }));
      store.dispatch({ type: 'view', viewport: target });
    },
    [coreProps, pointById, state, store, t],
  );

  /**
   * The pressed badge UNMOUNTS with the old bucketing, so focus would fall to `<body>` and strand a
   * keyboard reader. Once the drill-in settles, focus lands on the new cluster nearest the old badge's
   * screen position — or, when the drill-in yields only singles, on the FIRST marker among the old ids.
   */
  useEffect(() => {
    if (state.settling) return;
    const want = pendingFocus.current;
    if (!want) return;
    pendingFocus.current = null;
    const pane = paneRef.current;
    if (!pane) return;
    const near = (nodes: Array<HTMLElement>) =>
      nodes
        .map((node) => { const box = node.getBoundingClientRect(); return { node, d: Math.hypot(box.left + box.width / 2 - want.x, box.top + box.height / 2 - want.y) }; })
        .sort((a, b) => a.d - b.d)[0]?.node;
    const clusters = Array.from(pane.querySelectorAll<HTMLElement>('[data-part="marker-cluster"]'));
    const singles = want.ids.map((key) => markerNodes.current.get(key)).filter((node): node is HTMLButtonElement => Boolean(node));
    const target = (clusters.length ? near(clusters) : undefined) ?? singles[0];
    target?.focus();
  }, [state.settling]);

  /** §61's keyboard: the pane pans, and with a mark focused the arrows walk the marks instead. Enter and
   *  Space are the mark's own button activation and are never routed here — routing them would fire
   *  `onSelect` twice for one press. */
  const onPaneKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Enter' || event.key === ' ') return;
    const before = store.get();
    const key = event.key;
    if (!store.key(key)) return;
    event.preventDefault();
    const after = store.get();
    if (event.key.startsWith('Arrow') && after.focus !== before.focus && after.focus) markerNodes.current.get(after.focus)?.focus();
    if (event.key === 'Escape' && before.selected !== null && lastSelected.current) markerNodes.current.get(lastSelected.current)?.focus();
  };

  /** The pane is the §61 `focus.entry`: the FIRST mark. Entering the pane itself (not a control inside it)
   *  with no mark focused moves focus to the first drawn one, so the arrows walk the marks instead of
   *  panning a reader who has no announced way to reach one. */
  const onPaneFocus = (event: ReactFocusEvent<HTMLDivElement>) => {
    // A mark or badge took focus; leave it there.
    if (event.target !== event.currentTarget) return;
    if (store.get().focus !== null) return;
    const first = coreMarkers.find((marker) => marker.ids.length === 1)?.ids[0];
    if (!first) return;
    store.dispatch({ type: 'focus', id: first });
    markerNodes.current.get(first)?.focus();
  };

  /** Escape over the open list closes it without selecting, and hands focus back to the badge that opened it. */
  const onListKeyDown = (event: ReactKeyboardEvent<HTMLElement>) => {
    if (event.key !== 'Escape' || store.get().list === null) return;
    event.preventDefault();
    event.stopPropagation();
    store.dispatch({ type: 'close-list' });
    lastBadge.current?.focus();
  };

  const toggleLayer = (layer: string) => store.dispatch({ type: 'layer', id: layer });
  const zoomBy = (by: number) => store.dispatch({ type: 'zoom', by });

  const failed = states.includes('error');
  const empty = states.includes('empty');
  const filtered = states.includes('filtered');
  const selectedPoint = state.selected === null ? null : corePoints.find((point) => point.id === state.selected) ?? null;
  const selectedLayer = selectedPoint?.layer ? coreLayers.find((layer) => layer.id === selectedPoint.layer) ?? null : null;
  const showOverlay = !loading && !failed;
  // The open cluster's members, and the sentence the list frame is named by.
  const listMembers = state.list === null ? [] : state.list.map((key) => pointById.get(key)).filter((point): point is CorePoint => Boolean(point));
  const listOpen = listMembers.length > 0;
  const listLayers = state.list === null ? { ids: [], labels: [] } : memberLayers(coreProps, state.list);
  const listTitle = listOpen ? t('clusterList', { count: listMembers.length, layers: listLayers.labels.join(', ') }) : selectedPoint?.label ?? '';
  const listOverlay = phone && listOpen;
  const listBox = useAnchorBox(listOverlay, lastBadge as RefObject<HTMLElement | null>, inspectorRef, LIST_ANCHOR);

  // Coordinates layout is measured by the core's coordinatesLayout, not guessed.
  const footerRef = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLSpanElement>(null);
  const pairRef = useRef<HTMLSpanElement>(null);
  const [sizes, setSizes] = useState({ row: 0, label: 0, pair: 0, gap: 0 });
  useEffect(() => {
    const row = footerRef.current!;
    const label = labelRef.current!;
    const pair = pairRef.current!;
    const read = () =>
      setSizes((prev) => {
        const next = {
          row: row.clientWidth,
          label: label.scrollWidth,
          pair: pair.scrollWidth,
          gap: Number.parseFloat(getComputedStyle(row).columnGap) || 0,
        };
        return prev.row === next.row && prev.label === next.label && prev.pair === next.pair && prev.gap === next.gap ? prev : next;
      });
    read();
    if (typeof ResizeObserver !== 'function') return;
    const observer = new ResizeObserver(read);
    observer.observe(row);
    observer.observe(label);
    observer.observe(pair);
    return () => observer.disconnect();
  }, []);
  const layout: CoordinatesLayout = coordinatesLayout(sizes);
  const coordsClass = layout === 'stacked' ? 'flex flex-col items-start' : 'flex flex-row items-center gap-2';

  const dom = toReactAttrs;

  // State frames (loading, empty, error) overlay either surface, never a blank box.
  const frameOverlays = (
    <>
      {/* Loading replaces the surface; never the previous result plus spinner. */}
      {loading
        ? Array.from({ length: SKELETONS }, (_, index) => (
            <span
              key={index}
              data-part="skeleton"
              {...dom(attrs.skeleton)}
              className="absolute h-[var(--space-4)] rounded-sm bg-surface-sunken ds-pulse"
              style={{ left: `${18 + index * 22}%`, top: `${30 + index * 14}%`, width: `${16 + index * 6}%` }}
            />
          ))
        : null}

      {/* empty -> the §19 frame, with the §19 action when the page offers one. */}
      <div data-part="empty" {...dom(attrs.empty)} className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-surface-raised p-4 ds-list-enter">
        <EmptyState title={t('empty')} />
        {/* Action is optional, so the part is absent, not hidden, when not offered. */}
        {onEmptyAction ? (
          <Button data-part="empty-action" variant="primary" className="w-full cursor-pointer sm:w-auto" onActivate={onEmptyAction}>
            {emptyActionLabel ?? t('reset')}
          </Button>
        ) : null}
      </div>

      {/* error -> what went wrong and its retry. */}
      <div data-part="error" {...dom(attrs.error)} className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-surface-raised p-4 ds-list-enter">
        <ErrorState message={error || t('error')} retryPart="retry" onRetry={onRetry} />
      </div>
    </>
  );

    const inspector = (
      <aside
        ref={inspectorRef}
        data-part="inspector"
        {...dom(attrs.inspector)}
        onKeyDown={onListKeyDown}
        data-scroll-container={listOpen ? '' : undefined}
        style={listOverlay
          ? (listBox
            ? { left: listBox.left, top: listBox.top, maxHeight: listBox.maxHeight, width: listBox.width }
            : { left: 'var(--space-2)', bottom: 'var(--space-2)', maxHeight: '60vh' })
          : undefined}
        className={listOverlay
          ? 'pointer-events-auto fixed z-[var(--layer-popover)] flex w-[min(calc(100vw-2*var(--space-2)),var(--size-widget-max))] min-w-0 flex-col gap-2 overflow-y-auto rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised p-3 shadow-lg'
          : 'flex w-full min-w-0 flex-col gap-2 rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised p-3 sm:w-[var(--size-widget-max)] sm:shrink-0'}
      >
          <span id={selectedTitleId} data-part="inspector-title" {...dom(attrs['inspector-title'])} title={listTitle} className="min-w-0 truncate text-heading font-semibold text-text-heading">
            {listTitle}
          </span>
          {listOpen ? (
            <ul className="flex w-full min-w-0 list-none flex-col gap-2">
              {listMembers.map((point) => (
                <li key={point.id}>
                  <article data-part="card" className="flex w-full min-w-0 flex-col gap-1 rounded-sm border-[length:var(--border-width-hairline)] border-border-default p-2">
                    {/* Card control selects, closes list, emits one onSelect. */}
                    <Button
                      bare
                      aria-label={point.label}
                      className="min-h-11 w-full min-w-0 cursor-pointer truncate py-2 text-start text-caption text-text-body"
                      onActivate={() => {
                        select(point.id);
                        store.dispatch({ type: 'close-list' });
                      }}
                    >
                      {point.label}
                    </Button>
                    <span data-part="coordinates" {...dom(attrs.coordinates)} className="flex flex-row items-center gap-2 text-caption text-text-muted">
                      <span className="whitespace-nowrap">{`${DEGREE.format(point.lat)}°`}</span>
                      <span className="whitespace-nowrap">{`${DEGREE.format(point.lng)}°`}</span>
                    </span>
                    <Badge data-part="badge" label={point.state ?? ''} tone="neutral" hidden={!point.state} className="w-fit" />
                  </article>
                </li>
              ))}
            </ul>
          ) : (
            <article data-part="card" className="flex w-full min-w-0 flex-col gap-2">
              <span data-part="card-title" title={selectedLayer?.label ?? selectedPoint?.layer ?? ''} className="min-w-0 truncate text-caption text-text-muted">
                {selectedLayer?.label ?? selectedPoint?.layer ?? ''}
              </span>
              {/* State word shown as text; marker tone is never alone. */}
              <Badge data-part="badge" label={selectedPoint?.state ?? ''} tone="neutral" hidden={!selectedPoint?.state} className="w-fit" />
              {/* Link part is always present and hidden with no record to open. */}
              <Link
                data-part="link"
                {...dom(attrs.link)}
                href={selectedPoint?.recordId ? `#${selectedPoint.recordId}` : '#'}
                aria-label={t('openRecord')}
                className="w-fit whitespace-nowrap text-caption"
              >
                {t('openRecord')}
              </Link>
            </article>
          )}
      </aside>
    );

  return (
    <section
      {...rest}
      ref={ref}
      id={id}
      {...dom(attrs.root)}
      data-ui="map-view"
      data-part="root"
      aria-busy={loading || undefined}
      className={`flex w-full flex-col gap-3 bg-surface-raised text-text-body ds-suspends motion-safe:transition-transform motion-safe:duration-base motion-safe:ease-standard ${className ?? ''}`}
    >
      {/* Map title is single-line with the full value in title. */}
      <div data-part="header" {...dom(attrs.header)} className="flex w-full items-center gap-2">
        <span id={titleId} title={title} className="min-w-0 flex-1 truncate text-heading font-semibold text-text-heading">
          {title ?? t('layers')}
        </span>
      </div>

      {/* Per-layer facets, zoom controls, and visible-set state as a word. */}
      <div data-part="toolbar" {...dom(attrs.toolbar)} className="flex w-full flex-wrap items-center gap-2">
        {coreLayers.map((layer) => {
          const facet = facetAttrs(state, coreProps, env, layer.id);
          const on = facet['aria-pressed'] === 'true';
          return (
            <Button
              key={layer.id}
              data-part="facet"
              {...dom(facet)}
              variant={on ? 'outline' : 'ghost'}
              size="sm"
              aria-label={layer.label}
              disabled={loading}
              onActivate={() => toggleLayer(layer.id)}
              className={`${on ? FACET_ON : FACET_OFF} motion-safe:active:scale-[var(--motion-press-scale)]`}
            >
              <span className="whitespace-nowrap">{layer.label}</span>
              {/* Layer total as text, not Badge; ms-1 separates count from label. */}
              <span className="ms-1 whitespace-nowrap text-caption text-text-muted">{layer.count}</span>
            </Button>
          );
        })}
        <Button
          variant="outline"
          size="sm"
          aria-label={t('zoomIn')}
          disabled={loading}
          className="min-w-11 cursor-pointer"
          onActivate={() => zoomBy(1)}
        >
          <Icon name="plus" />
        </Button>
        <Button
          variant="outline"
          size="sm"
          aria-label={t('zoomOut')}
          disabled={loading}
          className="min-w-11 cursor-pointer"
          onActivate={() => zoomBy(-1)}
        >
          <Icon name="minus" />
        </Button>
        {/* Visible set is stated as a word, with its clear control beside it. */}
        <Badge data-part="badge" label={t('hiddenCount', { count: state.hidden.length })} tone="neutral" hidden={!filtered} className={CHIP} />
        <Button variant="outline" size="sm" hidden={!filtered} className="cursor-pointer" onActivate={() => store.dispatch({ type: 'reset-layers' })}>
          {t('reset')}
        </Button>
      </div>

      {/* Live change announced once: drill-in states what opened and group count. */}
      <div data-part="status" {...dom(attrs.status)} className="sr-only">
        {notice}
      </div>

      <div className="flex w-full min-w-0 flex-col gap-3 sm:flex-row">
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          {engineSpec.kind !== 'maplibre' ? (
            /* provider: null renders the card list; state frames ride this branch. */
            <div className="relative flex min-h-[var(--component-map-min-height)] min-w-0 flex-1 flex-col">
              <ul className="flex w-full min-w-0 flex-1 list-none flex-col gap-2 rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised p-2">
                {visiblePoints(state, coreProps).map((point) => (
                  <li key={point.id}>
                    <article data-part="card" {...dom(attrs.card)} className="flex w-full min-w-0 items-center gap-2">
                      {/* card is many; card-title is the inspector's only. */}
                      <span aria-label={point.label} title={point.label} className="min-w-0 flex-1 truncate text-caption text-text-body">
                        {point.label}
                      </span>
                    </article>
                  </li>
                ))}
              </ul>
              {frameOverlays}
            </div>
          ) : (
            <div
              data-part="pane"
              {...dom(attrs.pane)}
              ref={paneRef}
              // Pane is role=application so it can carry the naming aria-label.
              role="application"
              aria-label={title ?? t('layers')}
              onFocus={onPaneFocus}
              onKeyDown={onPaneKeyDown}
              data-tiles={painted ? 'painted' : undefined}
              // Pane floor uses chart-height token; surface-canvas underneath.
              className={`relative min-h-[var(--component-map-min-height)] w-full min-w-0 flex-1 overflow-hidden rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-canvas ds-list-enter ${FOCUS}`}
              // Map pans; data-scroll-container declares its clipping container.
              data-scroll-container
            >
              {/* Canvas starts in viewport; loading and error frames replace it. */}
              {paneVisible && showOverlay ? (
                <MapCanvas
                  ref={mapRef}
                  mapStyle={engineSpec.styleUrl}
                  // Attribution is our own strip; disable MapLibre's built-in control.
                  attributionControl={false}
                  initialViewState={{ longitude: state.viewport.lng, latitude: state.viewport.lat, zoom: state.viewport.zoom }}
                  // Preserve the drawing buffer so stories can read canvas pixels.
                  canvasContextAttributes={{ preserveDrawingBuffer: true }}
                  // One finger scrolls the page; two-finger gesture pans the map.
                  cooperativeGestures
                  onLoad={attach}
                  onIdle={onMapIdle}
                  onError={onMapError}
                  onMoveEnd={onMapMoveEnd}
                  style={{ position: 'absolute', inset: 0 }}
                >
                  {/* Do not draw markers until idle settles the new bucketing. */}
                  {showOverlay && !state.settling
                    ? coreMarkers.map((marker, markerIndex) =>
                        marker.ids.length > 1 ? (
                          (() => {
                            const key = marker.ids.join(',');
                            return (
                              <MapPin key={`c-${key}`} longitude={marker.lng} latitude={marker.lat}>
                                <Button
                                  ref={(node) => {
                                    if (node) clusterNodes.current.set(key, node);
                                    else clusterNodes.current.delete(key);
                                  }}
                                  data-part="marker-cluster"
                                  data-part-label=""
                                  {...dom(markerAttrs(state, coreProps, env, marker))}
                                  variant="primary"
                                  size="sm"
                                  // Focus on press; map cancels implicit focus.
                                  onClick={(event) => event.currentTarget.focus()}
                                  onActivate={() => activateMarker(marker)}
                                  style={{ '--i': Math.min(markerIndex, 8) } as CSSProperties}
                                  className={`${DISC} border-surface-raised! cursor-pointer font-semibold! shadow-md ds-marker-drop motion-safe:active:scale-[var(--motion-press-scale)]`}
                                >
                                  {/* Count only; details live in accessible name. */}
                                  <span className="whitespace-nowrap">{marker.ids.length > COUNT_MAX ? t('overflow', { max: COUNT_MAX }) : marker.ids.length}</span>
                                </Button>
                              </MapPin>
                            );
                          })()
                        ) : (
                          (() => {
                            const pointId = marker.ids[0] ?? '';
                            const point = pointById.get(pointId);
                            const isChosen = state.selected === pointId;
                            const shape = stateShape(point?.state ?? null, point?.stateShape ?? null);
                            const glyph = coreLayers.find((l) => l.id === point?.layer)?.glyph ?? null;
                            return (
                              <MapPin key={pointId} longitude={marker.lng} latitude={marker.lat}>
                                <Button
                                  ref={(node) => {
                                    if (node) markerNodes.current.set(pointId, node);
                                    else markerNodes.current.delete(pointId);
                                  }}
                                  data-part="marker"
                                  data-point={pointId}
                                  {...dom(markerAttrs(state, coreProps, env, marker))}
                                  variant="outline"
                                  size="sm"
                                  onFocus={() => store.dispatch({ type: 'focus', id: pointId })}
                                  // Focus on press; map cancels implicit focus.
                                  onClick={(event) => event.currentTarget.focus()}
                                  onActivate={() => {
                                    lastSelected.current = pointId;
                                    select(isChosen ? null : pointId);
                                  }}
                                  style={{ '--i': Math.min(markerIndex, 8) } as CSSProperties}
                                  className={`${DISC} group ${isChosen ? `${DISC_ON} ds-marker-breathe ds-suspends` : `${DISC_OFF} ds-marker-drop`}`}
                                >
                                  {/* Layer glyph, or open glyph when selected. */}
                                  <span data-part="marker-glyph" {...dom(attrs['marker-glyph'])} className={`${GLYPH} motion-safe:transition-transform motion-safe:duration-base motion-safe:ease-standard`}>
                                    <Icon name={isChosen ? 'circle-dashed' : glyph ?? 'globe'} size="sm" />
                                  </span>
                                  {/* Record state shape, never colour alone. */}
                                  <span
                                    data-part="marker-state"
                                    {...dom(attrs['marker-state'])}
                                    data-shape={shape}
                                    hidden={shape === 'none'}
                                    className={`${STUD} ${SHAPE[shape] ?? ''}`}
                                  />
                                </Button>
                              </MapPin>
                            );
                          })()
                        ),
                      )
                    : null}
                </MapCanvas>
              ) : null}

              {frameOverlays}
            </div>
          )}

          {/* Attribution is a reserved strip below the pane, never over it. */}
          <div
            data-part="attribution"
            {...dom(attrs.attribution)}
            className="flex min-h-[var(--space-6)] w-full items-center justify-end px-1 text-caption text-text-muted [overflow-wrap:anywhere]"
          >
            {engineSpec.kind === 'maplibre' ? engineSpec.attribution : ''}
          </div>
        </div>

        {listOverlay ? bodyPortal(inspector) : inspector}
      </div>

      {/* Footer readout uses measured widths via core coordinatesLayout. */}
      <div data-part="footer" {...dom(attrs.footer)} ref={footerRef} className={`w-full gap-2 p-0 ${layout === 'inline' ? 'flex flex-row flex-wrap items-center' : 'flex flex-col items-start'}`}>
        <span ref={labelRef} className="min-w-0 text-caption text-text-muted">
          {title ?? ''}
        </span>
        <span data-part="coordinates" {...dom(attrs.coordinates)} ref={pairRef} className={coordsClass}>
          <span className="whitespace-nowrap">{`${DEGREE.format(state.viewport.lat)}°`}</span>
          <span className="whitespace-nowrap">{`${DEGREE.format(state.viewport.lng)}°`}</span>
        </span>
      </div>
    </section>
  );
});
