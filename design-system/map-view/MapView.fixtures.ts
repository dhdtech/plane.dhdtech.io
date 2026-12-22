/** Story data for MapView; the generated stories read these exports and nothing else. */
import type { MapLayer, MapPoint } from '../types';
import type { MapViewport } from './MapView';

/** The three layers the toolbar facets, with the page's own totals for each. */
export const layers: Array<MapLayer> = [
  { id: 'sites', label: 'Sites', count: 10 },
  { id: 'depots', label: 'Depots', count: 2 },
  { id: 'partners', label: 'Partners', count: 2 },
];

/**
 * Fourteen records. Nine of them stand in ONE rendered cell around São Paulo -- more than the declared
 * `clusterThreshold` of 8 -- so the resting frame draws five markers and one cluster of nine; the five
 * isolated records are each alone in their own cell. A rendered cell is the CORE's Web-Mercator
 * `CELL_PX = 64` at the frame's own opening viewport (the mean of the set at zoom 2), not a share of the
 * pane: the nine below are within ~0.12° of each other, which is one cell at that zoom, while Lisbon, New
 * York, Tokyo, Cape Town and Sydney are each tens of degrees away. `p-lisboa` is the one the `selected`
 * frame names, and it is deliberately an isolated mark, never one the cluster stands in for.
 */
export const points: Array<MapPoint> = [
  { id: 'p-sp-0', lat: -23.55, lng: -46.63, label: 'São Paulo distribution centre', layer: 'sites', recordId: 'REC-1041', state: 'Active' },
  { id: 'p-sp-1', lat: -23.60, lng: -46.70, label: 'São Paulo west depot', layer: 'sites', recordId: 'REC-1042', state: 'Active' },
  { id: 'p-sp-2', lat: -23.52, lng: -46.58, label: 'São Paulo north site', layer: 'sites', recordId: 'REC-1043', state: 'Pending' },
  { id: 'p-sp-3', lat: -23.58, lng: -46.66, label: 'São Paulo south depot', layer: 'sites', recordId: 'REC-1044', state: 'Active' },
  { id: 'p-sp-4', lat: -23.50, lng: -46.60, label: 'São Paulo east site', layer: 'sites', recordId: 'REC-1045', state: 'Pending' },
  { id: 'p-sp-5', lat: -23.62, lng: -46.72, label: 'São Paulo partner office', layer: 'sites', recordId: 'REC-1046', state: 'Active' },
  { id: 'p-sp-6', lat: -23.54, lng: -46.64, label: 'São Paulo hub', layer: 'sites', recordId: 'REC-1047', state: 'Active' },
  { id: 'p-sp-7', lat: -23.57, lng: -46.68, label: 'São Paulo satellite', layer: 'sites', recordId: 'REC-1048', state: 'Pending' },
  { id: 'p-sp-8', lat: -23.51, lng: -46.56, label: 'São Paulo annex', layer: 'sites', recordId: 'REC-1049', state: 'Active' },
  { id: 'p-lisboa', lat: 38.72, lng: -9.14, label: 'Lisbon partner', layer: 'partners', recordId: 'REC-1050', state: 'Active' },
  { id: 'p-nova', lat: 40.71, lng: -74.01, label: 'New York partner', layer: 'partners', recordId: 'REC-1051', state: 'Pending' },
  { id: 'p-toquio', lat: 35.68, lng: 139.69, label: 'Tokyo site', layer: 'sites', recordId: 'REC-1052', state: 'Active' },
  { id: 'p-cabo', lat: -33.92, lng: 18.42, label: 'Cape Town depot', layer: 'depots', recordId: 'REC-1053', state: 'Draft' },
  { id: 'p-sidnei', lat: -33.87, lng: 151.21, label: 'Sydney depot', layer: 'depots', recordId: 'REC-1054', state: 'Active' },
];

// The cluster drill-in fixtures; the generated stories never read these.

/** The three layers the cluster fixtures' fifteen records belong to, with the page's own totals for each. */
export const CLUSTER_LAYERS: Array<MapLayer> = [
  { id: 'sites', label: 'Sites', count: 8, glyph: 'building' },
  { id: 'depots', label: 'Depots', count: 5, glyph: 'package' },
  { id: 'partners', label: 'Partners', count: 2, glyph: 'users' },
];

/** ONE record on its own, at the deepest fetched zoom (`/ 14`): the pane's own edge case. */
export const pinOnlyPoints: Array<MapPoint> = [
  { id: 'pin-0', lat: -23.55, lng: -46.63, label: 'São Paulo distribution centre', layer: 'sites', recordId: 'REC-2000', state: 'Active' },
];

/**
 * Fifteen records: three groups of five, 0.06 deg apart, each group's members spread 0.012 deg -- the
 * whole set spans 0.132 deg. At `/ 7` every one of them falls in ONE rendered cell, so the count arm of
 * `cluster()` folds all fifteen into one badge; at the expansion zoom 10 the three groups separate into
 * one cell each, and at 13 a group's own members spread past one cell, so four of them draw alone and the
 * pair the separation arm catches draws as one badge of two. `expansionZoom` over all fifteen is 10.
 */
export const cluster15Points: Array<MapPoint> = (
  [
    [-23.61, -46.69],
    [-23.55, -46.63],
    [-23.49, -46.57],
  ] as Array<[number, number]>
).flatMap((centre, group) =>
  Array.from({ length: 5 }, (_, j) => {
    const index = group * 5 + j;
    return {
      id: `g${group}-${j}`,
      lat: Number((centre[0] + (j - 2) * 0.003).toFixed(4)),
      lng: Number((centre[1] + (((j * 2) % 5) - 2) * 0.003).toFixed(4)),
      label: `Location ${index + 1}`,
      // The three layers' own totals are 8 / 5 / 2, and the facets carry them.
      layer: index < 8 ? 'sites' : index < 13 ? 'depots' : 'partners',
      recordId: `REC-2${String(index).padStart(3, '0')}`,
      state: (['Active', 'Pending', 'Draft'] as const)[index % 3] ?? null,
    } satisfies MapPoint;
  }),
);

/** Fifteen records on ONE coordinate: the terminal case in its purest form. */
export const stacked15Points: Array<MapPoint> = Array.from({ length: 15 }, (_, index) => ({
  id: `stack-${index}`,
  lat: -23.55,
  lng: -46.63,
  label: `Stacked location ${index + 1}`,
  layer: index < 8 ? 'sites' : index < 13 ? 'depots' : 'partners',
  recordId: `REC-3${String(index).padStart(3, '0')}`,
  state: (['Active', 'Pending', 'Draft'] as const)[index % 3] ?? null,
}));

/** Nine records inside a 0.004 deg box: NOT one coordinate, so a `samePlace` guard never sees them --
 *  and tighter than one rendered cell at zoom 14, so `expansionZoom` is 15 and the badge is terminal. */
export const tight9Points: Array<MapPoint> = Array.from({ length: 9 }, (_, index) => ({
  id: `tight-${index}`,
  lat: Number((-23.552 + (index % 3) * 0.002).toFixed(4)),
  lng: Number((-46.632 + Math.floor(index / 3) * 0.002).toFixed(4)),
  label: `Tight location ${index + 1}`,
  layer: index < 5 ? 'sites' : index < 8 ? 'depots' : 'partners',
  recordId: `REC-4${String(index).padStart(3, '0')}`,
  state: (['Active', 'Pending', 'Draft'] as const)[index % 3] ?? null,
}));

/** The four slices the more.stories frames, each the args a `<MapView>` is rendered with. */
export const clusterArgs: Record<string, { points: Array<MapPoint>; layers: Array<MapLayer> }> = {
  pinOnly: { points: pinOnlyPoints, layers: [{ id: 'sites', label: 'Sites', count: 1, glyph: 'building' }] },
  cluster15: { points: cluster15Points, layers: CLUSTER_LAYERS },
  stacked15: { points: stacked15Points, layers: CLUSTER_LAYERS },
  tight9: { points: tight9Points, layers: CLUSTER_LAYERS },
};

/** Every callback the component fired, so a play asserts the event and not only the picture. */
export const picked: Array<string | null> = [];
export const toggled: Array<string> = [];
export const viewed: Array<MapViewport> = [];
export const retried: Array<number> = [];
export const emptied: Array<number> = [];

/**
 * Clear every callback recorder array.
 *
 * @returns Nothing.
 */
export const reset = () => {
  picked.length = 0;
  toggled.length = 0;
  viewed.length = 0;
  retried.length = 0;
  emptied.length = 0;
};

/** Every declared callback, bound to the module's own recorders. A frame that wants the page's own
 *  reporting spread this; a frame that does not, wires nothing.  *
 *  reporting spread this; a frame that does not, wires nothing.
 * @returns The callback recorders keyed by event name.
 */
export const handlers = () => ({
  onSelect: (id: string | null) => picked.push(id),
  onLayerToggle: (layerId: string) => toggled.push(layerId),
  onViewportChange: (viewport: MapViewport) => viewed.push(viewport),
  onRetry: () => retried.push(retried.length + 1),
});

/** `provider: null` — the card-list degrade the contract documents (one `card` per point, no pane, no
 *  marker, no attribution). The generated stories read `stateArgs.default`'s provider, so this frame is
 *  rendered by the `.more.stories` file, with both its populated and its empty case. */
export const providerlessArgs: Record<string, Record<string, unknown>> = {
  populated: { id: 'map-card-list', title: 'Site locations', points, layers, provider: null, selectedId: null, ...handlers() },
  empty: { id: 'map-card-list-empty', title: 'Site locations', points: [], layers: [], provider: null, selectedId: null, ...handlers() },
};

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: {
    id: 'map-main',
    title: 'Site locations',
    points,
    layers,
    provider: 'openfreemap',
    clusterThreshold: 8,
    selectedId: null,
    ...handlers(),
  },
  loading: { id: 'map-loading', loading: true },
  // No records at all: the frame is the empty one, without a live toolbar.
  'empty': { id: 'map-empty', points: [], layers: [] },
  'error': { id: 'map-error', error: 'Could not load the map.' },
  // The opening selection names a drawn, isolated mark: p-lisboa.
  'selected': { id: 'map-selected', selectedId: 'p-lisboa' },
  // Visible set narrowed to one layer: other facets and clusters are gone.
  'filtered': { id: 'map-filtered', visibleLayers: ['sites'] },
  // Provider present but tiles unreachable: renders the error part, not blank.
  offline: { id: 'map-offline', provider: { id: 'offline', styleUrl: 'https://offline.invalid/liberty.json', attribution: '© Offline' } },
  // Drill-in opening a list: the state comes from the story's own press, not from args.
  'expanded': { id: 'map-expanded', title: 'Stacked locations', ...clusterArgs.stacked15, provider: 'openfreemap', clusterThreshold: 4, selectedId: null, ...handlers() },
  // A self-made viewport change before idle: markers stand down.
  'settling': { id: 'map-settling', title: 'Cluster locations', ...clusterArgs.cluster15, provider: 'openfreemap', clusterThreshold: 4, selectedId: null, ...handlers() },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {
  'empty-action': {
    with: { id: 'map-empty-action', points: [], layers: [], emptyActionLabel: 'Add a location', onEmptyAction: () => emptied.push(emptied.length + 1) },
    // Same frame without the action: the part is absent, not hidden.
    without: { id: 'map-empty-no-action', points: [], layers: [] },
  },
};

/** One full arg set per country: the records that country's page maps and its own layer names. */
export const countriesArgs: Record<string, Record<string, unknown>> = {
  BR: {
    id: 'map-br',
    title: 'Locais',
    points: points.filter((point) => point.lng < -30),
    layers: [
      { id: 'sites', label: 'Unidades', count: 9 },
      { id: 'depots', label: 'Depósitos', count: 2 },
    ],
  },
  US: {
    id: 'map-us',
    title: 'Locations',
    points: points.filter((point) => point.id === 'p-nova'),
    layers: [{ id: 'partners', label: 'Partners', count: 1 }],
  },
  CA: {
    id: 'map-ca',
    title: 'Locations',
    points: points.filter((point) => point.id === 'p-nova'),
    layers: [{ id: 'partners', label: 'Partners', count: 1 }],
  },
  FR: {
    id: 'map-fr',
    title: 'Sites',
    points: points.filter((point) => point.id === 'p-lisboa'),
    layers: [{ id: 'partners', label: 'Partenaires', count: 1 }],
  },
  ES: {
    id: 'map-es',
    title: 'Ubicaciones',
    points: points.filter((point) => point.id === 'p-lisboa'),
    layers: [{ id: 'partners', label: 'Socios', count: 1 }],
  },
  AU: {
    id: 'map-au',
    title: 'Locations',
    points: points.filter((point) => point.id === 'p-sidnei'),
    layers: [{ id: 'depots', label: 'Depots', count: 1 }],
  },
};

/** The sweep sets each of these as the prop it names, one story per kind. */
export const stressArgs: Record<string, Record<string, unknown>> = {
  points: {
    empty: [],
    one: points.slice(0, 1),
    // 240 records clustered many per cell: the cluster path at scale.
    many: Array.from({ length: 240 }, (_, index) => ({
      id: `p-stress-${index}`,
      lat: -60 + (index % 24) * 5,
      lng: -170 + Math.floor(index / 24) * 17,
      label: `Record ${index + 1}`,
      layer: index % 2 ? 'sites' : 'partners',
      recordId: `REC-9${index}`,
      state: index % 3 ? 'Active' : 'Pending',
    })),
    'long-text': [{ ...points[0], label: 'A rather long site name that will not fit on one line at 320px and must therefore be cut' }],
    emoji: [{ ...points[0], label: '🔥 Site locations ✅' }],
    diacritics: [{ ...points[0], label: 'Unidade São Paulo — ação e coração' }],
    rtl: [{ ...points[0], label: 'موقع ساو باولو' }],
  },
  layers: {
    empty: [],
    one: layers.slice(0, 1),
    many: Array.from({ length: 14 }, (_, index) => ({ id: `layer-${index}`, label: `Layer ${index + 1}`, count: index * 3 })),
    'long-text': [{ id: 'sites', label: 'Sites with a considerably longer facet name than the toolbar has room for', count: 10 }],
    emoji: [{ id: 'sites', label: '🔥 Sites ✅', count: 10 }],
    diacritics: [{ id: 'sites', label: 'Unidades — ação', count: 10 }],
    rtl: [{ id: 'sites', label: 'المواقع', count: 10 }],
  },
};
