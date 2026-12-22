/** Map-view core state, actions and attribute helpers over MapLibre GL JS. */
import { CONTRACT_VERSION, hostStates, step, storageKey, type Attrs, type Core, type Env, type Host, type PartAttrs } from '../_kit/core';
import { panInit, panReduce, pans, type PanState } from '../_shared/pan/core';

/** The one module constant the MapProvider note requires (§61). Engine: MapLibre GL JS, created by the binding. */
export const OPENFREEMAP_STYLE_URL = 'https://tiles.openfreemap.org/styles/liberty';
export const OPENFREEMAP_ATTRIBUTION = '© OpenFreeMap © OpenMapTiles © OpenStreetMap contributors';
export interface MapProvider { id: string; styleUrl: string; attribution: string }
export type EngineSpec = { kind: 'maplibre'; styleUrl: string; attribution: string } | { kind: 'none' };
export interface MapPoint { id: string; lat: number; lng: number; label: string; layer: string | null; recordId: string | null; state: string | null; stateShape?: string | null }
export interface MapLayer { id: string; label: string; count: number; glyph?: string | null }
export interface Viewport { lat: number; lng: number; zoom: number }
export interface Marker { ids: string[]; lat: number; lng: number }
/** Implemented by the binding over MapLibre GL JS; the core never imports the library. */
export interface MapEngine { setView(v: Viewport): void; setMarkers(m: readonly Marker[]): void; destroy(): void }

/**
 * Resolve a provider value to a concrete engine spec.
 *
 * @param provider - Provider id, config object or null.
 * @returns The resolved engine spec.
 */
export function resolveProvider(provider: string | MapProvider | null): EngineSpec {
  if (provider === null) return { kind: 'none' };
  if (typeof provider === 'string') return provider === 'openfreemap'
    ? { kind: 'maplibre', styleUrl: OPENFREEMAP_STYLE_URL, attribution: OPENFREEMAP_ATTRIBUTION } : { kind: 'none' };
  return { kind: 'maplibre', styleUrl: provider.styleUrl, attribution: provider.attribution };
}

/** The rendered cell: CELL_PX square in Web-Mercator pixels at this zoom (256-px tiles). */
export const CELL_PX = 64;
/** One raster tile's edge, in CSS px: the unit the zoom scale and the rendered cell are both built on. */
export const TILE_PX = 256;
/** The drawn disc (`component.map.marker.size`, 44 px) plus the 8 px separation the library holds between
 *  two marks: under this every drawn pair overlaps. */
export const MARKER_GAP_PX = 52;
const MAX_LAT = 85.05112878;
const ZOOM = { min: 0, max: 22 };

/** The basemap's own limits, verified against their sources and mirrored in `contract.json` map-view
 *  `tiles`. `sourceMaxZoom` is the vector TileJSON's `maxzoom` (the OpenFreeMap `planet` endpoint the
 *  `liberty` style names); `rasterMaxZoom` is the style's one raster source; `overzoomLevels` and
 *  `cacheZoomLevels` are maplibre-gl 6.11.2's own constants (src/tile/tile_manager.ts, src/util/config.ts).
 *  Past a source's maxzoom a tile is overzoomed, never fetched — so the map's own ceiling is ZOOM.max. */
export const TILE_BUDGET = {
  sourceMaxZoom: 14,
  rasterMaxZoom: 6,
  overzoomLevels: 3,
  cacheZoomLevels: 5,
} as const;

/**
 * World pixels at this zoom.
 *
 * @param zoom - Map zoom level.
 * @returns World width in pixels.
 */
const worldPx = (zoom: number) => TILE_PX * 2 ** zoom;
/**
 * One point's position in world pixels.
 *
 * @param lat - Latitude in degrees.
 * @param lng - Longitude in degrees.
 * @param s - World size in pixels.
 * @returns Projected x and y coordinates.
 */
const pointPx = (lat: number, lng: number, s: number) => {
  const r = Math.sin((lat * Math.PI) / 180);
  return { x: ((lng + 180) / 360) * s, y: (0.5 - Math.log((1 + r) / (1 - r)) / (4 * Math.PI)) * s };
};

/**
 * Contract: "more than clusterThreshold markers fall in one rendered cell" -> one marker-cluster, OR the
 * cell's own members would be DRAWN under one separation -- eight 44 px discs in one cell stand up to 1 px
 * apart, and a cell the count rule leaves alone still cannot be drawn as eight touching marks. The second
 * arm is scoped to the cell: two marks in NEIGHBOURING cells are a different cell each and are not merged.
 *
 * @param points - Points to bucket.
 * @param v - Current viewport.
 * @param threshold - Cluster count threshold.
 * @returns Markers and clusters for the viewport.
 */
export function cluster(points: readonly MapPoint[], v: Viewport, threshold: number): Marker[] {
  const s = worldPx(v.zoom);
  const cells = new Map<string, MapPoint[]>();
  for (const p of points) {
    const at = pointPx(p.lat, p.lng, s);
    const k = `${Math.floor(at.x / CELL_PX)}:${Math.floor(at.y / CELL_PX)}`;
    cells.set(k, [...(cells.get(k) ?? []), p]);
  }
  const folds = (ps: readonly MapPoint[]): boolean => {
    if (ps.length > threshold) return true;
    const at = ps.map((p) => pointPx(p.lat, p.lng, s));
    for (let i = 0; i < at.length; i += 1)
      for (let j = i + 1; j < at.length; j += 1) {
        const a = at[i], b = at[j];
        if (a && b && Math.hypot(a.x - b.x, a.y - b.y) < MARKER_GAP_PX) return true;
      }
    return false;
  };
  return [...cells.values()].flatMap((ps) => folds(ps)
    ? [{ ids: ps.map((p) => p.id), lat: ps.reduce((a, p) => a + p.lat, 0) / ps.length, lng: ps.reduce((a, p) => a + p.lng, 0) / ps.length }]
    : ps.map((p) => ({ ids: [p.id], lat: p.lat, lng: p.lng })));
}

/**
 * The zoom a cluster must be viewed at to break apart: one rendered cell is `CELL_PX` of `TILE_PX * 2^zoom`
 * world pixels, so the smallest zoom at which the members' spread exceeds one cell is where the cluster
 * opens. `Infinity` on an axis with no spread — members sharing a coordinate never separate.
 *
 * @param members - Cluster member points.
 * @param from - Current zoom level.
 * @returns Zoom level at which the cluster opens.
 */
export function expansionZoom(members: readonly MapPoint[], from: number): number {
  const spread = (values: Array<number>) => Math.max(...values) - Math.min(...values);
  const zoomFor = (degrees: number) =>
    degrees <= 0 ? Number.POSITIVE_INFINITY : Math.log2((CELL_PX * 360) / (TILE_PX * degrees));
  const zoom = Math.ceil(Math.max(zoomFor(spread(members.map((p) => p.lng))), zoomFor(spread(members.map((p) => p.lat)))));
  return Math.max(from + 1, zoom);
}

/** A cluster is TERMINAL — it opens as a LIST, never a zoom — once its expansion zoom reaches the
 *  basemap's source ceiling: past that the map would overzoom a tile it never fetched, and the bucketing
 *  would not change anyway. Identical coordinates (`Infinity`) and a cluster tighter than one cell at
 *  `sourceMaxZoom` reach this by the one rule.
 *
 * @param members - Cluster member points.
 * @param zoom - Current zoom level.
 * @returns True when the cluster opens as a list.
 */
export const opensList = (members: readonly MapPoint[], zoom: number): boolean =>
  expansionZoom(members, zoom) >= TILE_BUDGET.sourceMaxZoom;

/** The record state's SHAPE, so a state is never carried by colour alone: Active is a filled stud, Pending
 *  a hollow ring, Draft a divided disc, and an unset (or unknown) state draws none. A page that names its
 *  own shapes passes `MapPoint.stateShape` and it wins.
 *
 * @param state - Record state string.
 * @param declared - Optional caller-declared shape.
 * @returns Shape name for the state.
 */
export function stateShape(state: string | null, declared?: string | null): string {
  if (declared) return declared;
  if (state === 'Active') return 'filled';
  if (state === 'Pending') return 'hollow';
  if (state === 'Draft') return 'divided';
  return 'none';
}

/** `coordinates` is `whole` (§61): beside its label when the pair fits, else its own full-width row,
 *  else latitude stacked above longitude. Widths are measured by the binding, in px. */
export type CoordinatesLayout = 'inline' | 'row' | 'stacked';
/**
 * Choose the coordinates layout that fits the measured widths.
 *
 * @param w - Measured row, label, pair and gap widths.
 * @returns The chosen layout.
 */
export function coordinatesLayout(w: { row: number; label: number; pair: number; gap: number }): CoordinatesLayout {
  if (w.label + w.gap + w.pair <= w.row) return 'inline';
  return w.pair <= w.row ? 'row' : 'stacked';
}

export interface MVProps extends Host {
  id: string;
  points: readonly MapPoint[];
  layers?: readonly MapLayer[];
  provider?: string | MapProvider | null;
  selectedId?: string | null;
  clusterThreshold?: number;
}
export interface MVState {
  viewport: Viewport;
  size: { w: number; h: number };
  hidden: readonly string[];           // layer ids that are off
  selected: string | null;
  focus: string | null;
  tip: string | null; // the marker whose tooltip is open (focus or long-press)
  /** The members of the cluster currently open as a LIST, or null. The `expanded` state is this being set. */
  list: readonly string[] | null;
  /** A viewport change the component ITSELF made, cleared on the map's own `idle`: while it holds, the
   *  marker layer is not drawn (no new bucketing over stale tiles) and a pending badge is aria-disabled. */
  settling: boolean;
  pan: PanState;
  tilesFailed: boolean;
}
export type MVAction =
  | { type: 'view'; viewport: Viewport }
  | { type: 'resize'; w: number; h: number }
  | { type: 'pan'; dx: number; dy: number; pointers: number; touch: boolean }
  | { type: 'tap' } | { type: 'deactivate' }
  | { type: 'zoom'; by: number }
  | { type: 'layer'; id: string }
  | { type: 'reset-layers' }
  | { type: 'select'; id: string | null }
  | { type: 'focus'; id: string | null }
  | { type: 'longpress'; id: string }
  | { type: 'open-list'; ids: readonly string[] }
  | { type: 'close-list' }
  | { type: 'settled' }
  | { type: 'tiles-failed' } | { type: 'retry' };

const MESSAGES = {"hiddenCount": "{count} hidden", "zoomIn": "Zoom in", "zoomOut": "Zoom out", "layers": "Layers", "openRecord": "Open record", "empty": "No locations", "reset": "Reset filters", "error": "Could not load the map.", "retry": "Retry", "cluster": "{count} locations — {layers}, opens a closer view", "clusterList": "{count} records at one location — {layers}, opens a list", "settling": "{count} locations, opens once the map settles", "opened": "{count} locations opened. {groups} groups shown.", "overflow": "{max}+"} as const;
const STATES = ['loading', 'empty', 'error', 'selected', 'filtered', 'expanded', 'settling'] as const;
const KEYS = ['ui:map:layers:<map id>', 'ui:map:viewport:<map id>'] as const;

/**
 * Default provider id.
 *
 * @param p - Map props.
 * @returns Provider value.
 */
const provider = (p: MVProps) => (p.provider === undefined ? 'openfreemap' : p.provider);
/**
 * Layer ids declared by the map props.
 *
 * @param p - Map props.
 * @returns Layer ids.
 */
const layerIds = (p: MVProps) => (p.layers ?? []).map((l) => l.id);
/**
 * Clamp latitude to the Web Mercator range.
 *
 * @param lat - Latitude in degrees.
 * @returns Clamped latitude.
 */
const clampLat = (lat: number) => Math.max(-MAX_LAT, Math.min(MAX_LAT, lat));
/**
 * Wrap longitude into [-180, 180].
 *
 * @param lng - Longitude in degrees.
 * @returns Wrapped longitude.
 */
const wrapLng = (lng: number) => ((((lng + 180) % 360) + 360) % 360) - 180;
/**
 * Normalize a viewport into valid latitude, longitude and zoom bounds.
 *
 * @param v - Raw viewport.
 * @returns Normalized viewport.
 */
const norm = (v: Viewport): Viewport => ({ lat: clampLat(v.lat), lng: wrapLng(v.lng), zoom: Math.max(ZOOM.min, Math.min(ZOOM.max, v.zoom)) });
/**
 * Degrees per screen pixel at this zoom. Ponytail: linear in latitude, exact near the equator.
 *
 * @param zoom - Map zoom level.
 * @returns Degrees per pixel.
 */
const degPerPx = (zoom: number) => 360 / (TILE_PX * 2 ** zoom);

/**
 * The points whose layer facet is on (a point with no layer, or a layer not in `layers`, always shows).
 *
 * @param s - Map state.
 * @param p - Map props.
 * @returns Visible points.
 */
export function visiblePoints(s: MVState, p: MVProps): MapPoint[] {
  return p.points.filter((x) => x.layer === null || !s.hidden.includes(x.layer));
}
/**
 * What the pane draws; no provider means the card list, with no marker and no marker-cluster.
 *
 * @param s - Map state.
 * @param p - Map props.
 * @returns Markers and clusters for the viewport.
 */
export function markers(s: MVState, p: MVProps): Marker[] {
  return resolveProvider(provider(p)).kind === 'none' ? [] : cluster(visiblePoints(s, p), s.viewport, p.clusterThreshold ?? 8);
}
/**
 * Count the points a hidden layer carries.
 *
 * @param s - Map state.
 * @param p - Map props.
 * @param layer - Layer id.
 * @returns Count of points in the layer.
 */
export const hiddenCount = (s: MVState, p: MVProps, layer: string): number =>
  s.hidden.includes(layer) ? p.points.filter((x) => x.layer === layer).length : 0;

/**
 * Apply a normalized viewport change and mark the map as settling.
 *
 * @param s - Map state.
 * @param v - Requested viewport.
 * @returns Next state after the viewport change.
 */
function setView(s: MVState, v: Viewport) {
  const viewport = norm(v);
  // A viewport change never closes the open list; only Escape or selection does.
  return step({ ...s, viewport, settling: true }, { name: 'onViewportChange', payload: viewport });
}
/**
 * Arrows: with a marker focused, the nearest visible marker in that direction; otherwise pan 1/8 of the span.
 *
 * @param dx - Horizontal direction.
 * @param dy - Vertical direction.
 * @returns Keyboard action handler.
 */
function arrow(dx: number, dy: number) {
  return (s: MVState, p: MVProps): MVAction => {
    const from = s.focus === null ? undefined : p.points.find((x) => x.id === s.focus);
    if (from) {
      const next = visiblePoints(s, p)
        .filter((x) => x.id !== from.id && (dx ? Math.sign(x.lng - from.lng) === dx : Math.sign(x.lat - from.lat) === -dy))
        .sort((a, b) => Math.hypot(a.lat - from.lat, a.lng - from.lng) - Math.hypot(b.lat - from.lat, b.lng - from.lng))[0];
      if (next) return { type: 'focus', id: next.id };
    }
    const d = degPerPx(s.viewport.zoom);
    return { type: 'view', viewport: { ...s.viewport, lng: s.viewport.lng + (dx * s.size.w * d) / 8, lat: s.viewport.lat - (dy * s.size.h * d) / 8 } };
  };
}
/**
 * Select the focused marker on activation.
 *
 * @param s - Map state.
 * @returns Selection action or null.
 */
const choose = (s: MVState): MVAction | null => (s.focus === null ? null : { type: 'select', id: s.focus });

export const core: Core<MVProps, MVState, MVAction> = {
  id: 'map-view',
  contractVersion: CONTRACT_VERSION,
  messages: MESSAGES,
  init(p) {
    const n = p.points.length;
    const viewport = n ? norm({ lat: p.points.reduce((a, x) => a + x.lat, 0) / n, lng: p.points.reduce((a, x) => a + x.lng, 0) / n, zoom: 2 }) : { lat: 0, lng: 0, zoom: 1 };
    const selected = p.selectedId != null && p.points.some((x) => x.id === p.selectedId) ? p.selectedId : null;
    return { viewport, size: { w: TILE_PX, h: TILE_PX }, hidden: [], selected, focus: null, tip: null, list: null, settling: false, pan: panInit(), tilesFailed: false };
  },
  reduce(s, a, p) {
    switch (a.type) {
      case 'view': return setView(s, a.viewport);
      case 'resize': return step({ ...s, size: { w: a.w, h: a.h } });
      case 'pan': {
        // One finger on an inactive pane scrolls the page.
        if (!pans(s.pan, a.pointers, a.touch)) return step(s);
        const d = degPerPx(s.viewport.zoom);
        return setView(s, { ...s.viewport, lng: s.viewport.lng - a.dx * d, lat: s.viewport.lat + a.dy * d });
      }
      case 'tap': case 'deactivate': {
        const pan = panReduce(s.pan, a, { min: 1, max: 1 });
        return step(pan === s.pan ? s : { ...s, pan });
      }
      case 'zoom': return setView(s, { ...s.viewport, zoom: s.viewport.zoom + a.by });
      case 'layer': {
        if (!layerIds(p).includes(a.id)) return step(s);
        const hidden = s.hidden.includes(a.id) ? s.hidden.filter((x) => x !== a.id) : [...s.hidden, a.id];
        return step({ ...s, hidden }, { name: 'onLayerToggle', payload: a.id });
      }
      case 'reset-layers':
        return step({ ...s, hidden: [] }, ...s.hidden.map((id) => ({ name: 'onLayerToggle', payload: id })));
      case 'select': {
        const id = a.id !== null && p.points.some((x) => x.id === a.id) ? a.id : null;
        if (id === null && a.id !== null) return step(s);
        return step({ ...s, selected: id, focus: id ?? s.selected ?? s.focus, tip: null }, { name: 'onSelect', payload: id });
      }
      case 'focus': return step({ ...s, focus: a.id, tip: a.id });
      case 'longpress': return p.points.some((x) => x.id === a.id) ? step({ ...s, focus: a.id, tip: a.id }) : step(s);
      /** The terminal cluster opens as a LIST: the viewport does NOT move, nothing is selected, and no
       *  event fires — so one press is one change, and the drill-in never emits fifteen selections. */
      case 'open-list': {
        const ids = a.ids.filter((id) => p.points.some((x) => x.id === id));
        return ids.length ? step({ ...s, list: ids, tip: null }) : step(s);
      }
      case 'close-list': return step({ ...s, list: null });
      case 'settled': return s.settling ? step({ ...s, settling: false }) : step(s);
      case 'tiles-failed': return step({ ...s, tilesFailed: true });
      case 'retry': return step({ ...s, tilesFailed: false }, { name: 'onRetry' });
    }
  },
  states(s, p) {
    const out = hostStates(p, STATES);
    if (p.points.length === 0) out.push('empty');
    if (s.tilesFailed) out.push('error');
    if (s.selected !== null) out.push('selected');
    if (s.hidden.length) out.push('filtered');
    if (s.list !== null) out.push('expanded');
    if (s.settling) out.push('settling');
    return [...new Set(out)];
  },
  keyboard: {
    ArrowUp: arrow(0, -1),
    ArrowDown: arrow(0, 1),
    ArrowLeft: arrow(-1, 0),
    ArrowRight: arrow(1, 0),
    Enter: choose,
    Space: choose,
    Escape: (s) => (s.list !== null ? { type: 'close-list' } : s.selected !== null ? { type: 'select', id: null } : s.pan.active ? { type: 'deactivate' } : null),
  },
  attrs(s, p, env) {
    const engine = resolveProvider(provider(p));
    const none = engine.kind === 'none';
    const sel = s.selected === null ? undefined : p.points.find((x) => x.id === s.selected);
    // flag(true) marks a part hidden; React drops '', so pass a real boolean.
    const flag = (on: boolean) => (on ? true : undefined);
    const empty = p.points.length === 0;
    // The card list is the provider-less frame OR the cluster list the drill-in opened.
    const list = s.list !== null;
    return {
      root: { role: 'region', 'aria-labelledby': `${env.baseId}-header`, 'data-state': core.states(s, p).join(' ') || undefined },
      header: { id: `${env.baseId}-header` },
      toolbar: { role: 'toolbar', 'aria-label': env.t('layers') },
      facet: { 'aria-pressed': 'true' },
      pane: { tabindex: '0', hidden: flag(none), 'data-pan': s.pan.active ? 'active' : 'inactive', 'data-touch-action': s.pan.active ? 'none' : 'pan-y' },
      attribution: { 'data-engine': engine.kind, hidden: flag(none) },
      marker: s.focus === null ? {} : markerAttrs(s, p, env, { ids: [s.focus], lat: 0, lng: 0 }),
      'marker-cluster': { hidden: flag(none) },
      'marker-glyph': {},
      'marker-state': {},
      card: { hidden: flag(!none && !list) },
      'card-title': {},
      coordinates: {},
      badge: {},
      status: { role: 'status', 'aria-live': 'polite' },
      inspector: { id: `${env.baseId}-inspector`, hidden: flag(!(sel || list)), 'aria-labelledby': `${env.baseId}-inspector-title`, 'data-frame': list ? 'list' : 'record' },
      'inspector-title': { id: `${env.baseId}-inspector-title` },
      link: { hidden: flag(!sel?.recordId), 'aria-label': env.t('openRecord'), 'data-record': sel?.recordId ?? undefined },
      empty: { hidden: flag(!empty), role: 'status' },
      'empty-action': { hidden: flag(!s.hidden.length) },
      error: { hidden: flag(!s.tilesFailed), role: 'alert' },
      retry: { hidden: flag(!s.tilesFailed) },
      skeleton: { hidden: flag(!hostStates(p, STATES).includes('loading')), 'aria-hidden': 'true' },
      footer: {},
    } satisfies PartAttrs;
  },
  persistKeys: (p) => KEYS.map((k) => storageKey(k, p.id)),
  persist: {
    save: (s, p) => ({
      [storageKey(KEYS[0], p.id)]: layerIds(p).filter((id) => !s.hidden.includes(id)),
      [storageKey(KEYS[1], p.id)]: s.viewport,
    }),
    restore(s, p, stored) {
      let next = s;
      const known = layerIds(p);
      const vis = stored[storageKey(KEYS[0], p.id)];
      if (Array.isArray(vis)) next = { ...next, hidden: known.filter((id) => !vis.includes(id)) };
      const v = stored[storageKey(KEYS[1], p.id)] as Partial<Viewport> | null | undefined;
      const ok = (x: unknown, lo: number, hi: number): x is number => typeof x === 'number' && Number.isFinite(x) && x >= lo && x <= hi;
      if (v && typeof v === 'object' && ok(v.lat, -90, 90) && ok(v.lng, -180, 180) && ok(v.zoom, ZOOM.min, ZOOM.max))
        next = { ...next, viewport: norm({ lat: v.lat, lng: v.lng, zoom: v.zoom }) };
      return next;
    },
  },
};

/**
 * The member points of a marker, in the order the ids are held.
 *
 * @param p - Map props.
 * @param ids - Member ids.
 * @returns Member points in id order.
 */
const membersOf = (p: MVProps, ids: readonly string[]): MapPoint[] =>
  ids.map((id) => p.points.find((x) => x.id === id)).filter((x): x is MapPoint => Boolean(x));

/**
 * The layer ids a cluster's members name, deduped and sorted, and the same order's labels.
 * A member with no layer contributes nothing.
 *
 * @param p - Map props.
 * @param ids - Member ids.
 * @returns Layer ids and their labels.
 */
export function memberLayers(p: MVProps, ids: readonly string[]): { ids: string[]; labels: string[] } {
  const out = [...new Set(membersOf(p, ids).map((x) => x.layer).filter((x): x is string => x !== null))].sort();
  return { ids: out, labels: out.map((id) => p.layers?.find((l) => l.id === id)?.label ?? id) };
}

/**
 * Per-instance attrs for one marker or marker-cluster.
 *
 * @param s - Map state.
 * @param p - Map props.
 * @param env - Component environment.
 * @param m - Marker or cluster.
 * @returns Attributes for the marker element.
 */
export function markerAttrs(s: MVState, p: MVProps, env: Env, m: Marker): Attrs {
  if (m.ids.length > 1) {
    const layers = memberLayers(p, m.ids);
    const open = opensList(membersOf(p, m.ids), s.viewport.zoom);
    // Name states exact count, layers and press action; visible text is 99+ above 99.
    const name = s.settling
      ? env.t('settling', { count: m.ids.length })
      : env.t(open ? 'clusterList' : 'cluster', { count: m.ids.length, layers: layers.labels.join(', ') });
    return {
      'aria-label': name,
      'aria-disabled': s.settling ? 'true' : undefined,
      'data-count': String(m.ids.length),
      'data-open': open ? 'list' : 'zoom',
      'data-layers': layers.ids.join(' '),
      'data-settling': s.settling ? 'true' : undefined,
    };
  }
  const id = m.ids[0] ?? '';
  const pt = p.points.find((x) => x.id === id);
  return {
    id: `${env.baseId}-marker-${id}`,
    'aria-label': pt?.label,
    // Selection is single: aria-current, not aria-pressed for a toggle group.
    'aria-current': s.selected === id ? 'true' : undefined,
    'data-state': s.selected === id ? 'selected' : undefined,
  };
}
/**
 * Per-instance attrs for one layer facet: pressed while on; an off facet names the count it hides.
 *
 * @param s - Map state.
 * @param p - Map props.
 * @param env - Component environment.
 * @param layer - Layer id.
 * @returns Attributes for the facet element.
 */
export function facetAttrs(s: MVState, p: MVProps, env: Env, layer: string): Attrs {
  const n = hiddenCount(s, p, layer);
  return { 'aria-pressed': s.hidden.includes(layer) ? 'false' : 'true', 'data-hidden-count': n ? env.t('hiddenCount', { count: n }) : undefined };
}
