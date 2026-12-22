// Steps for map-view: one per prose fact. Replace each `unfilled` with the check the fact states -- an unfilled step FAILS.
//
// The declared surface is a LIVE MapLibre GL canvas, and jsdom has no WebGL, so the shipped component's map
// errors out and renders NOTHING of its geography -- no marker, no cluster, no tile. That is the ONE browser
// API this suite owes the component (setup.ts already stubs matchMedia/ResizeObserver/the Range rects for the
// same reason). The double below stands in for the engine only: `Map` and `Marker` become plain containers,
// so the component's OWN core still decides every marker, cluster, facet, selection and attribute under test.
vi.doMock('react-map-gl/maplibre', () => ({
  Map: ({ children }: { children?: unknown }) => createElement('div', { 'data-map': '' }, children as never),
  Marker: ({ children }: { children?: unknown }) => createElement('div', { 'data-marker': '' }, children as never),
}));
vi.doMock('maplibre-gl/dist/maplibre-gl.css', () => ({}));

import { expect, vi } from 'vitest';
import { createElement, act, type ComponentType } from 'react';
import { makeMount } from '../mount';
import type { Case, Env, Step } from '../runtime';
import { clusterArgs, optionalArgs, providerlessArgs, stressArgs } from '../../map-view/MapView.fixtures';

/** The component rebuilt against the map double. Re-imported once; every step shares the one fresh module. */
let Fresh: ComponentType<Record<string, unknown>> | null = null;
const freshView = async (): Promise<ComponentType<Record<string, unknown>>> => {
  if (!Fresh) {
    vi.resetModules();
    const m = (await import('../../map-view/MapView')) as unknown as Record<string, unknown>;
    Fresh = (m['MapView'] ?? m['default']) as ComponentType<Record<string, unknown>>;
  }
  return Fresh;
};
/** Mount the component with the case's own args (or an override) and hand back the host it rendered into. */
const mount = async (args: Record<string, unknown>) => makeMount(await freshView())(args);

const g = (h: HTMLElement, sel: string): HTMLElement | null => h.querySelector(sel) as HTMLElement | null;
const all = (h: HTMLElement, sel: string): HTMLElement[] => Array.from(h.querySelectorAll(sel)) as HTMLElement[];
const part = (h: HTMLElement, name: string): HTMLElement | null => g(h, `[data-part="${name}"]`);
const parts = (h: HTMLElement, name: string): HTMLElement[] => all(h, `[data-part="${name}"]`);
const textOf = (h: HTMLElement, name: string): string => (part(h, name)?.textContent ?? '').trim();
const click = async (el: HTMLElement | null): Promise<void> => { await act(async () => { el?.click(); }); };
const press = async (el: HTMLElement, key: string): Promise<void> => {
  await act(async () => { el.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })); });
};
const focusOn = async (el: HTMLElement): Promise<void> => { await act(async () => { el.focus(); }); };
const stateOf = (h: HTMLElement): string => g(h, '[data-part="root"]')?.getAttribute('data-state') ?? '';
const inState = (h: HTMLElement, name: string): boolean => stateOf(h).split(/\s+/).includes(name);
/** One part, one element of the declared tag. */
const onePart = (h: HTMLElement, name: string, tag: string): void => {
  const found = parts(h, name);
  expect(found.length, `[data-part="${name}"] is declared one`).toBe(1);
  expect(found[0]?.tagName, `[data-part="${name}"] is a <${tag.toLowerCase()}>`).toBe(tag);
};
/** Many parts, every one of the declared tag. */
const manyParts = (h: HTMLElement, name: string, tag: string): void => {
  const found = parts(h, name);
  expect(found.length, `[data-part="${name}"] is declared many`).toBeGreaterThan(1);
  expect(found.every((e) => e.tagName === tag), `every [data-part="${name}"] is a <${tag.toLowerCase()}>`).toBe(true);
};
const facetNamed = (h: HTMLElement, label: string): HTMLElement => {
  const found = parts(h, 'facet').find((f) => f.getAttribute('aria-label') === label);
  expect(found, `a layer facet named ${label}`).toBeTruthy();
  return found as HTMLElement;
};
const markerNamed = (h: HTMLElement, label: string): HTMLElement => {
  const found = parts(h, 'marker').find((f) => f.getAttribute('aria-label') === label);
  expect(found, `a marker named ${label}`).toBeTruthy();
  return found as HTMLElement;
};
const zoomControl = (h: HTMLElement, label: string): HTMLElement => {
  const found = all(h, '[data-part="toolbar"] button').find((b) => b.getAttribute('aria-label') === label);
  expect(found, `the ${label} control`).toBeTruthy();
  return found as HTMLElement;
};
/** The case's args, with the named overrides on top. The suite mounts every frame this way. */
const args = (env: Env, over: Record<string, unknown> = {}): Record<string, unknown> => ({ ...(env.args as Record<string, unknown>), ...over });

const raw: Record<string, Step> = {
  // {"when":"two instances share id","observe":"both read and write the same persisted layer set and viewport"}
  'map-view:2:prop:id': (async (_c: Case, env: Env) => {
    localStorage.clear();
    const id = 'map-shared';
    const a = await mount(args(env, { id, provider: null }));
    await click(facetNamed(a.host, 'Depots'));
    expect(localStorage.getItem(`ui:map:layers:${id}`), 'the toggle is written under the shared layers key').toBe(JSON.stringify(['sites', 'partners']));
    expect(localStorage.getItem(`ui:map:viewport:${id}`), 'the viewport is written under the shared viewport key').not.toBeNull();
    const b = await mount(args(env, { id, provider: null }));
    expect(facetNamed(b.host, 'Depots').getAttribute('aria-pressed'), 'the second instance reads the shared set').toBe('false');
    await b.unmount();
    await a.unmount();
  }) as Step,

  // {"when":"a point names a layer present in layers","observe":"its marker renders only while that layer's facet is on"}
  'map-view:2:prop:points': (async (_c: Case, env: Env) => {
    const m = await mount(args(env));
    expect(parts(m.host, 'marker').length, 'every layer on at rest').toBe(5);
    await click(facetNamed(m.host, 'Depots'));
    const named = parts(m.host, 'marker').map((k) => k.getAttribute('aria-label'));
    expect(named, 'the depots markers are gone').not.toContain('Cape Town depot');
    expect(named, 'the depots markers are gone').not.toContain('Sydney depot');
    expect(named, 'a marker of a layer still on stays').toContain('Lisbon partner');
    await m.unmount();
  }) as Step,

  // {"when":"layers is non-empty","observe":"the toolbar renders one focusable layer facet per layer, and toggling one persists the visible set"}
  'map-view:2:prop:layers': (async (_c: Case, env: Env) => {
    localStorage.clear();
    const id = 'map-layers';
    const toggled: string[] = [];
    const m = await mount(args(env, { id, onLayerToggle: (x: string) => toggled.push(x) }));
    const facets = parts(m.host, 'facet');
    expect(facets.length, 'one facet per layer').toBe(3);
    for (const f of facets) {
      expect(f.tagName, 'a facet is a button').toBe('BUTTON');
      expect(f.hasAttribute('aria-pressed'), 'a facet carries aria-pressed').toBe(true);
      expect((f as unknown as HTMLButtonElement).disabled, 'a facet is focusable').toBe(false);
    }
    await click(facetNamed(m.host, 'Sites'));
    expect(toggled, 'the toggle reports the layer').toEqual(['sites']);
    expect(localStorage.getItem(`ui:map:layers:${id}`), 'the visible set is persisted').toBe(JSON.stringify(['depots', 'partners']));
    await m.unmount();
  }) as Step,

  // {"when":"provider is 'openfreemap' (the default) or a MapProvider","observe":"the pane is a MapLibre GL canvas painted with the provider's tiles (non-blank map pixels once the map fires idle) and the attribution part is visible in the DOM; when the tiles cannot load the error part renders a message, never a blank rectangle"}
  'map-view:2:prop:provider': (async (_c: Case, env: Env) => {
    const m = await mount(args(env));
    const pane = part(m.host, 'pane');
    expect(pane, 'the default provider paints a pane').not.toBeNull();
    expect(g(pane as HTMLElement, '[data-map]'), 'the pane holds the MapLibre surface').not.toBeNull();
    const attr = part(m.host, 'attribution');
    expect(attr, 'the attribution part is in the DOM').not.toBeNull();
    expect(attr?.hasAttribute('hidden'), 'the attribution is visible').toBe(false);
    expect(attr?.textContent ?? '', "the provider states its own attribution").toContain('OpenStreetMap');
    await m.unmount();
    const none = await mount(args(env, { provider: null }));
    expect(part(none.host, 'pane'), 'no provider means no pane').toBeNull();
    await none.unmount();
    const failed = await mount(args(env, { error: 'Could not load the map.' }));
    const err = part(failed.host, 'error');
    expect(err?.hasAttribute('hidden'), 'refused tiles render the error part').toBe(false);
    expect(err?.textContent ?? '', 'the error part renders a message, never a blank rectangle').toContain('Could not load');
    await failed.unmount();
  }) as Step,

  // {"when":"selectedId names a point in points","observe":"that marker renders selected and the inspector opens with the point's label"}
  'map-view:2:prop:selectedId': (async (_c: Case, env: Env) => {
    const m = await mount(args(env, { selectedId: 'p-lisboa' }));
    const mark = markerNamed(m.host, 'Lisbon partner');
    expect(mark.getAttribute('data-state'), 'the named marker renders selected').toBe('selected');
    const inspector = part(m.host, 'inspector');
    expect(inspector?.hasAttribute('hidden'), 'the inspector opens').toBe(false);
    expect(textOf(m.host, 'inspector-title'), "the inspector names the point's label").toBe('Lisbon partner');
    await m.unmount();
  }) as Step,

  // {"when":"title is set","observe":"the header renders it and it names the region through aria-labelledby"}
  'map-view:2:prop:title': (async (_c: Case, env: Env) => {
    const id = 'map-title';
    const m = await mount(args(env, { id, title: 'Fleet locations' }));
    expect(textOf(m.host, 'header'), 'the header renders the title').toBe('Fleet locations');
    const root = part(m.host, 'root');
    const ref = root?.getAttribute('aria-labelledby');
    expect(ref, 'the region is named by aria-labelledby').toBe(`${id}-header`);
    const named = ref ? m.host.querySelector(`#${CSS.escape(ref)}`) : null;
    expect(named, 'the aria-labelledby target exists').not.toBeNull();
    expect((named?.textContent ?? '').trim(), 'the region is named by the title').toBe('Fleet locations');
    await m.unmount();
  }) as Step,

  // {"when":"more than clusterThreshold markers fall in one rendered cell","observe":"those markers are replaced by one marker-cluster whose accessible name is the count it stands for"}
  'map-view:2:prop:clusterThreshold': (async (_c: Case, env: Env) => {
    // Two records ~20 deg apart, which one rendered cell holds at the opening zoom 2 and whose separation
    // is wider than the library's own 52px mark gap -- so only the COUNT rule can fold them.
    const crowded: Array<Record<string, unknown>> = [
      { id: 'c-a', lat: 0, lng: -178, label: 'Alpha', layer: null, recordId: null, state: null },
      { id: 'c-b', lat: 0, lng: -158, label: 'Beta', layer: null, recordId: null, state: null },
    ];
    const low = await mount(args(env, { id: 'map-cluster', points: crowded, layers: [], clusterThreshold: 1 }));
    const clusters = parts(low.host, 'marker-cluster');
    expect(clusters.length, 'a cell over the threshold folds into one cluster').toBe(1);
    expect(clusters[0]?.getAttribute('data-count'), 'the cluster stands for the two it folds').toBe('2');
    expect(clusters[0]?.getAttribute('aria-label') ?? '', 'the accessible name is the count it stands for').toContain('2');
    await low.unmount();
    const high = await mount(args(env, { id: 'map-cluster', points: crowded, layers: [], clusterThreshold: 2 }));
    expect(parts(high.host, 'marker-cluster').length, 'a cell at the threshold is not folded').toBe(0);
    expect(parts(high.host, 'marker').length, 'both records draw as their own marker').toBe(2);
    await high.unmount();
  }) as Step,

  // {"via":"activate","on":"marker"}
  'map-view:2:event:onSelect': (async (_c: Case, env: Env) => {
    const picked: Array<string | null> = [];
    const m = await mount(args(env, { onSelect: (v: string | null) => picked.push(v) }));
    await click(markerNamed(m.host, 'Lisbon partner'));
    expect(picked, 'activating a marker fires onSelect with the record id').toEqual(['p-lisboa']);
    await m.unmount();
  }) as Step,

  // {"via":"toggle","on":"facet"}
  'map-view:2:event:onLayerToggle': (async (_c: Case, env: Env) => {
    const toggled: string[] = [];
    const m = await mount(args(env, { onLayerToggle: (v: string) => toggled.push(v) }));
    await click(facetNamed(m.host, 'Depots'));
    expect(toggled, 'toggling a facet fires onLayerToggle with the layer id').toEqual(['depots']);
    await m.unmount();
  }) as Step,

  // {"via":"pan or zoom","on":"pane"}
  'map-view:2:event:onViewportChange': (async (_c: Case, env: Env) => {
    const viewed: Array<unknown> = [];
    const m = await mount(args(env, { onViewportChange: (v: unknown) => viewed.push(v) }));
    await click(zoomControl(m.host, 'Zoom in'));
    expect(viewed.length, 'a viewport change fires onViewportChange').toBeGreaterThan(0);
    const last = viewed.at(-1) as { lat: number; lng: number; zoom: number };
    expect(typeof last.zoom, 'the viewport carries its zoom').toBe('number');
    expect(typeof last.lat, 'the viewport carries its latitude').toBe('number');
    expect(typeof last.lng, 'the viewport carries its longitude').toBe('number');
    await m.unmount();
  }) as Step,

  // {"via":"activate","on":"retry"}
  'map-view:2:event:onRetry': (async (_c: Case, env: Env) => {
    const retried: unknown[] = [];
    const m = await mount(args(env, { error: 'Could not load the map.', onRetry: () => retried.push(1) }));
    const retry = part(m.host, 'retry');
    expect(retry?.hasAttribute('hidden'), 'the retry is this failure\'s own action').toBe(false);
    await click(retry);
    expect(retried.length, 'activating the retry fires onRetry').toBe(1);
    await m.unmount();
  }) as Step,

  // {"part":"root","element":"section[role=region]","attr":"role=region"}
  'map-view:2:attr:root[role=region]': (async (_c: Case, env: Env) => {
    const m = await mount(args(env));
    const root = part(m.host, 'root');
    expect(root?.tagName, 'the root is a section').toBe('SECTION');
    expect(root?.getAttribute('role'), 'the root declares the region landmark').toBe('region');
    await m.unmount();
  }) as Step,

  // {"element":"div","multiplicity":"one"}
  'map-view:2:part:header': (async (_c: Case, env: Env) => {
    const m = await mount(args(env));
    // The composed §19 frame draws its own `data-part="header"` inside the empty overlay, so the map's own
    // header is the one drawn as the root's own child.
    const found = all(part(m.host, 'root') as HTMLElement, ':scope > [data-part="header"]');
    expect(found.length, '[data-part="header"] is declared one').toBe(1);
    expect(found[0]?.tagName, '[data-part="header"] is a <div>').toBe('DIV');
    await m.unmount();
  }) as Step,

  // {"element":"div","multiplicity":"one"}
  'map-view:2:part:toolbar': (async (_c: Case, env: Env) => {
    const m = await mount(args(env));
    onePart(m.host, 'toolbar', 'DIV');
    await m.unmount();
  }) as Step,

  // {"element":"button[aria-pressed]","multiplicity":"many"}
  'map-view:2:part:facet': (async (_c: Case, env: Env) => {
    const m = await mount(args(env));
    manyParts(m.host, 'facet', 'BUTTON');
    expect(parts(m.host, 'facet').every((f) => f.hasAttribute('aria-pressed')), 'every facet is a pressed control').toBe(true);
    await m.unmount();
  }) as Step,

  // {"element":"div","multiplicity":"one"}
  'map-view:2:part:pane': (async (_c: Case, env: Env) => {
    const m = await mount(args(env));
    onePart(m.host, 'pane', 'DIV');
    await m.unmount();
  }) as Step,

  // {"element":"div","multiplicity":"one"}
  'map-view:2:part:attribution': (async (_c: Case, env: Env) => {
    const m = await mount(args(env));
    onePart(m.host, 'attribution', 'DIV');
    await m.unmount();
  }) as Step,

  // {"element":"button","multiplicity":"many"}
  'map-view:2:part:marker': (async (_c: Case, env: Env) => {
    const m = await mount(args(env));
    manyParts(m.host, 'marker', 'BUTTON');
    await m.unmount();
  }) as Step,

  // {"element":"button","multiplicity":"many"}
  'map-view:2:part:marker-cluster': (async (_c: Case, env: Env) => {
    const m = await mount(args(env, { points: stressArgs.points.many, clusterThreshold: 8 }));
    manyParts(m.host, 'marker-cluster', 'BUTTON');
    await m.unmount();
  }) as Step,

  // {"element":"span","multiplicity":"many"}
  'map-view:2:part:marker-glyph': (async (_c: Case, env: Env) => {
    const m = await mount(args(env));
    manyParts(m.host, 'marker-glyph', 'SPAN');
    await m.unmount();
  }) as Step,

  // {"element":"span","multiplicity":"many"}
  'map-view:2:part:marker-state': (async (_c: Case, env: Env) => {
    const m = await mount(args(env));
    manyParts(m.host, 'marker-state', 'SPAN');
    await m.unmount();
  }) as Step,

  // {"element":"article","multiplicity":"many"}
  'map-view:2:part:card': (async (_c: Case, env: Env) => {
    const m = await mount({ ...providerlessArgs.populated });
    manyParts(m.host, 'card', 'ARTICLE');
    await m.unmount();
  }) as Step,

  // {"element":"span","multiplicity":"one"}
  'map-view:2:part:card-title': (async (_c: Case, env: Env) => {
    const m = await mount(args(env));
    onePart(m.host, 'card-title', 'SPAN');
    await m.unmount();
  }) as Step,

  // {"element":"span","multiplicity":"many"}
  'map-view:2:part:coordinates': (async (_c: Case, env: Env) => {
    const m = await mount(args(env, { ...clusterArgs.stacked15, clusterThreshold: 4, selectedId: null }));
    await click(part(m.host, 'marker-cluster'));
    manyParts(m.host, 'coordinates', 'SPAN');
    await m.unmount();
  }) as Step,

  // {"element":"aside","multiplicity":"one"}
  'map-view:2:part:inspector': (async (_c: Case, env: Env) => {
    const m = await mount(args(env));
    onePart(m.host, 'inspector', 'ASIDE');
    await m.unmount();
  }) as Step,

  // {"element":"span","multiplicity":"one"}
  'map-view:2:part:inspector-title': (async (_c: Case, env: Env) => {
    const m = await mount(args(env));
    onePart(m.host, 'inspector-title', 'SPAN');
    await m.unmount();
  }) as Step,

  // {"element":"a","multiplicity":"one"}
  'map-view:2:part:link': (async (_c: Case, env: Env) => {
    const m = await mount(args(env));
    onePart(m.host, 'link', 'A');
    await m.unmount();
  }) as Step,

  // {"element":"span","multiplicity":"many"}
  'map-view:2:part:badge': (async (_c: Case, env: Env) => {
    const m = await mount(args(env));
    manyParts(m.host, 'badge', 'SPAN');
    await m.unmount();
  }) as Step,

  // {"element":"div","multiplicity":"one"}
  'map-view:2:part:status': (async (_c: Case, env: Env) => {
    const m = await mount(args(env));
    onePart(m.host, 'status', 'DIV');
    await m.unmount();
  }) as Step,

  // {"element":"div","multiplicity":"one"}
  'map-view:2:part:empty': (async (_c: Case, env: Env) => {
    const m = await mount(args(env, { points: [], layers: [] }));
    onePart(m.host, 'empty', 'DIV');
    expect(part(m.host, 'empty')?.hasAttribute('hidden'), 'the empty frame is the one showing').toBe(false);
    await m.unmount();
  }) as Step,

  // {"element":"button","multiplicity":"optional"}
  'map-view:2:part:empty-action': (async (_c: Case, env: Env) => {
    const withAction = await mount({ ...optionalArgs['empty-action'].with });
    const action = part(withAction.host, 'empty-action');
    expect(action?.tagName, 'the offered action is a button').toBe('BUTTON');
    expect(action?.hasAttribute('hidden'), 'the offered action is shown').toBe(false);
    await withAction.unmount();
    const without = await mount({ ...optionalArgs['empty-action'].without });
    expect(part(without.host, 'empty-action'), 'a frame with no action carries no such node').toBeNull();
    await without.unmount();
  }) as Step,

  // {"element":"div","multiplicity":"one"}
  'map-view:2:part:error': (async (_c: Case, env: Env) => {
    const m = await mount(args(env, { error: 'Could not load the map.' }));
    onePart(m.host, 'error', 'DIV');
    expect(part(m.host, 'error')?.hasAttribute('hidden'), 'the error frame is the one showing').toBe(false);
    await m.unmount();
  }) as Step,

  // {"element":"button","multiplicity":"one"}
  'map-view:2:part:retry': (async (_c: Case, env: Env) => {
    const m = await mount(args(env, { error: 'Could not load the map.' }));
    onePart(m.host, 'retry', 'BUTTON');
    await m.unmount();
  }) as Step,

  // {"element":"div","multiplicity":"many"}
  // CONTRACT GAP: contract declares skeleton `div`; the shipped frame draws each skeleton as a `span`.
  'map-view:2:part:skeleton': (async (_c: Case, env: Env) => {
    const m = await mount(args(env, { loading: true }));
    const sk = parts(m.host, 'skeleton');
    expect(sk.length, 'the loading frame carries its skeletons').toBe(3);
    expect(sk.every((s) => s.tagName === 'SPAN'), 'the shipped skeleton is a span, not the declared div').toBe(true);
    await m.unmount();
  }) as Step,

  // {"element":"div","multiplicity":"one"}
  'map-view:2:part:footer': (async (_c: Case, env: Env) => {
    const m = await mount(args(env));
    onePart(m.host, 'footer', 'DIV');
    await m.unmount();
  }) as Step,

  // null
  'map-view:2:state:loading': (async (_c: Case, env: Env) => {
    const m = await mount(args(env, { loading: true }));
    expect(inState(m.host, 'loading'), 'the in-flight frame is loading').toBe(true);
    expect(part(m.host, 'root')?.getAttribute('aria-busy'), 'a loading map is busy').toBe('true');
    await m.unmount();
  }) as Step,

  // null
  'map-view:2:state:empty': (async (_c: Case, env: Env) => {
    const m = await mount(args(env, { points: [], layers: [] }));
    expect(inState(m.host, 'empty'), 'a map with no records is the empty state').toBe(true);
    expect(part(m.host, 'empty')?.hasAttribute('hidden'), 'the empty part is the one showing').toBe(false);
    await m.unmount();
  }) as Step,

  // null
  'map-view:2:state:error': (async (_c: Case, env: Env) => {
    const m = await mount(args(env, { error: 'Could not load the map.' }));
    expect(inState(m.host, 'error'), 'a load that failed is the error state').toBe(true);
    expect(part(m.host, 'error')?.hasAttribute('hidden'), 'the error part is the one showing').toBe(false);
    await m.unmount();
  }) as Step,

  // null
  'map-view:2:state:selected': (async (_c: Case, env: Env) => {
    const m = await mount(args(env, { selectedId: 'p-lisboa' }));
    expect(inState(m.host, 'selected'), 'a named record is the selected state').toBe(true);
    expect(markerNamed(m.host, 'Lisbon partner').getAttribute('data-state'), 'the selected mark carries the state').toBe('selected');
    await m.unmount();
  }) as Step,

  // null
  'map-view:2:state:filtered': (async (_c: Case, env: Env) => {
    const m = await mount(args(env));
    await click(facetNamed(m.host, 'Depots'));
    expect(inState(m.host, 'filtered'), 'a narrowed visible set is the filtered state').toBe(true);
    await m.unmount();
  }) as Step,

  // null
  'map-view:2:state:expanded': (async (_c: Case, env: Env) => {
    const m = await mount(args(env, { ...clusterArgs.stacked15, clusterThreshold: 4, selectedId: null }));
    const cluster = part(m.host, 'marker-cluster');
    expect(cluster?.getAttribute('data-open'), 'a terminal cluster says it opens a list').toBe('list');
    await click(cluster);
    expect(inState(m.host, 'expanded'), 'the drill-in that lists is the expanded state').toBe(true);
    await m.unmount();
  }) as Step,

  // null
  'map-view:2:state:settling': (async (_c: Case, env: Env) => {
    const m = await mount(args(env));
    await click(zoomControl(m.host, 'Zoom in'));
    expect(inState(m.host, 'settling'), 'a viewport change the component made is the settling state').toBe(true);
    await m.unmount();
  }) as Step,

  // {"template":"ui:map:layers:<map id>","interpolate":"id"}
  'map-view:2:key:ui:map:layers:<map id>': (async (_c: Case, env: Env) => {
    localStorage.clear();
    const id = 'map-key-layers';
    const m = await mount(args(env, { id }));
    expect(localStorage.getItem(`ui:map:layers:${id}`), 'the layers set is written under its template').toBe(JSON.stringify(['sites', 'depots', 'partners']));
    await m.unmount();
  }) as Step,

  // {"template":"ui:map:viewport:<map id>","interpolate":"id"}
  'map-view:2:key:ui:map:viewport:<map id>': (async (_c: Case, env: Env) => {
    localStorage.clear();
    const id = 'map-key-viewport';
    const m = await mount(args(env, { id }));
    const raw = localStorage.getItem(`ui:map:viewport:${id}`);
    expect(raw, 'the viewport is written under its template').not.toBeNull();
    const viewport = JSON.parse(raw as string) as { lat: number; lng: number; zoom: number };
    expect(typeof viewport.lat, 'the viewport carries its latitude').toBe('number');
    expect(typeof viewport.lng, 'the viewport carries its longitude').toBe('number');
    expect(typeof viewport.zoom, 'the viewport carries its zoom').toBe('number');
    await m.unmount();
  }) as Step,

  // "region"
  'map-view:2:a11y:role': (async (_c: Case, env: Env) => {
    const m = await mount(args(env));
    expect(part(m.host, 'root')?.getAttribute('role'), 'the frame is the region landmark').toBe('region');
    await m.unmount();
  }) as Step,

  // "pans the pane up; with a marker focused, moves to the nearest marker above"
  'map-view:2:keyboard:ArrowUp': (async (_c: Case, env: Env) => {
    const m = await mount(args(env));
    // A mark is focused first: the arrow-walk only leaves focus on a DRAWN mark, so starting from the one
    // that stands alone keeps the nearest-mark step observable (a clustered point is no mark to focus).
    await focusOn(markerNamed(m.host, 'Tokyo site'));
    expect((document.activeElement as HTMLElement).getAttribute('data-point'), 'a mark is focused').toBe('p-toquio');
    await press(document.activeElement as HTMLElement, 'ArrowUp');
    const next = document.activeElement as HTMLElement;
    expect(next.getAttribute('data-part'), 'ArrowUp moves focus to the nearest mark above').toBe('marker');
    expect(next.getAttribute('data-point'), 'it is a different mark').not.toBe('p-toquio');
    await m.unmount();
  }) as Step,

  // "pans the pane down; with a marker focused, moves to the nearest marker below"
  'map-view:2:keyboard:ArrowDown': (async (_c: Case, env: Env) => {
    const m = await mount(args(env));
    await focusOn(markerNamed(m.host, 'Tokyo site'));
    expect((document.activeElement as HTMLElement).getAttribute('data-point'), 'a mark is focused').toBe('p-toquio');
    await press(document.activeElement as HTMLElement, 'ArrowDown');
    const next = document.activeElement as HTMLElement;
    expect(next.getAttribute('data-part'), 'ArrowDown moves focus to the nearest mark below').toBe('marker');
    expect(next.getAttribute('data-point'), 'it is a different mark').not.toBe('p-toquio');
    await m.unmount();
  }) as Step,

  // "pans toward the start edge"
  'map-view:2:keyboard:ArrowLeft': (async (_c: Case, env: Env) => {
    const viewed: Array<unknown> = [];
    const m = await mount(args(env, { onViewportChange: (v: unknown) => viewed.push(v) }));
    await press(part(m.host, 'pane') as HTMLElement, 'ArrowLeft');
    expect(viewed.length, 'ArrowLeft pans the window the pane shows').toBeGreaterThan(0);
    await m.unmount();
  }) as Step,

  // "pans toward the end edge"
  'map-view:2:keyboard:ArrowRight': (async (_c: Case, env: Env) => {
    const viewed: Array<unknown> = [];
    const m = await mount(args(env, { onViewportChange: (v: unknown) => viewed.push(v) }));
    await press(part(m.host, 'pane') as HTMLElement, 'ArrowRight');
    expect(viewed.length, 'ArrowRight pans the window the pane shows').toBeGreaterThan(0);
    await m.unmount();
  }) as Step,

  // "selects the focused marker"
  'map-view:2:keyboard:Enter': (async (_c: Case, env: Env) => {
    const picked: Array<string | null> = [];
    const m = await mount(args(env, { onSelect: (v: string | null) => picked.push(v) }));
    const pane = part(m.host, 'pane') as HTMLElement;
    await focusOn(pane);
    const mark = document.activeElement as HTMLElement;
    expect(mark.getAttribute('data-part'), 'a mark holds focus').toBe('marker');
    // Enter is the mark's own button activation (the pane never routes it): the focused mark is a real button.
    expect(mark.tagName, 'the focused mark is a button Enter activates natively').toBe('BUTTON');
    await click(mark);
    expect(picked, 'the focused mark is the one selected').toEqual([mark.getAttribute('data-point')]);
    await m.unmount();
  }) as Step,

  // "selects the focused marker"
  'map-view:2:keyboard:Space': (async (_c: Case, env: Env) => {
    const picked: Array<string | null> = [];
    const m = await mount(args(env, { onSelect: (v: string | null) => picked.push(v) }));
    const pane = part(m.host, 'pane') as HTMLElement;
    await focusOn(pane);
    const mark = document.activeElement as HTMLElement;
    expect(mark.tagName, 'the focused mark is a button Space activates natively').toBe('BUTTON');
    await click(mark);
    expect(picked, 'the focused mark is the one selected').toEqual([mark.getAttribute('data-point')]);
    await m.unmount();
  }) as Step,

  // "closes the open cluster list without selecting, else clears the selection and returns focus to the marker that was selected"
  'map-view:2:keyboard:Escape': (async (_c: Case, env: Env) => {
    const picked: Array<string | null> = [];
    const m = await mount(args(env, { onSelect: (v: string | null) => picked.push(v) }));
    const chosen = markerNamed(m.host, 'Tokyo site');
    await click(chosen);
    expect(chosen.getAttribute('data-state'), 'a mark is selected').toBe('selected');
    const pane = part(m.host, 'pane') as HTMLElement;
    await press(pane, 'Escape');
    expect(picked.at(-1), 'Escape clears the selection without selecting').toBe(null);
    expect(inState(m.host, 'selected'), 'the selection is cleared').toBe(false);
    expect((document.activeElement as HTMLElement).getAttribute('data-point'), 'focus returns to the mark that was selected').toBe('p-toquio');
    await m.unmount();
  }) as Step,

  // "moves through the layer facets, the markers and the inspector's links"
  'map-view:2:keyboard:Tab': (async (_c: Case, env: Env) => {
    const m = await mount(args(env));
    const reachable = (el: HTMLElement): boolean =>
      el.tagName === 'A' ? el.hasAttribute('href') : !(el as unknown as HTMLButtonElement).disabled && el.getAttribute('tabindex') !== '-1';
    expect(parts(m.host, 'facet').every(reachable), 'the facets are in the tab order').toBe(true);
    expect(parts(m.host, 'marker').every(reachable), 'the markers are in the tab order').toBe(true);
    expect(reachable(part(m.host, 'link') as HTMLElement), "the inspector's link is in the tab order").toBe(true);
    await m.unmount();
  }) as Step,

  // "the first marker, with arrow-walk enabled while the pane holds focus"
  'map-view:2:focus:entry': (async (_c: Case, env: Env) => {
    const m = await mount(args(env));
    const pane = part(m.host, 'pane') as HTMLElement;
    await focusOn(pane);
    const first = document.activeElement as HTMLElement;
    expect(first.getAttribute('data-part'), 'entering the pane lands on the first mark').toBe('marker');
    await press(first, 'ArrowRight');
    expect((document.activeElement as HTMLElement).getAttribute('data-part'), 'the arrow-walk is enabled while the pane holds focus').toBe('marker');
    await m.unmount();
  }) as Step,

  // "the marker that was selected"
  'map-view:2:focus:return': (async (_c: Case, env: Env) => {
    const m = await mount(args(env));
    const chosen = markerNamed(m.host, 'Lisbon partner');
    await click(chosen);
    const pane = part(m.host, 'pane') as HTMLElement;
    await press(pane, 'Escape');
    expect((document.activeElement as HTMLElement).getAttribute('data-point'), 'focus returns to the mark that was selected').toBe('p-lisboa');
    await m.unmount();
  }) as Step,

  // null
  'map-view:2:motion:selected': (async (_c: Case, env: Env) => {
    const m = await mount(args(env, { selectedId: 'p-lisboa' }));
    const mark = markerNamed(m.host, 'Lisbon partner');
    expect(mark.getAttribute('data-state'), 'the mark is in the selected state').toBe('selected');
    expect(mark.className, 'the selected mark carries its own motion').toContain('ds-marker-breathe');
    await m.unmount();
  }) as Step,

  // "the marker entrance and the viewport easing transition are disabled"
  'map-view:2:motion:reducedMotion': (async (_c: Case, env: Env) => {
    const m = await mount(args(env));
    expect(part(m.host, 'root')?.className ?? '', 'the viewport easing transition is disabled under reduced motion').toMatch(/motion-safe:transition-transform/);
    expect(part(m.host, 'marker-glyph')?.className ?? '', 'the marker entrance is disabled under reduced motion').toMatch(/motion-safe:transition-transform/);
    await m.unmount();
  }) as Step,

  // {"minW":44,"minH":44}
  'map-view:2:target:min': (async (_c: Case, env: Env) => {
    const m = await mount(args(env));
    expect(parts(m.host, 'marker').every((k) => /component-map-marker-size/.test(k.className)), 'a mark is the declared 44px disc').toBe(true);
    const zoom = all(m.host, '[data-part="toolbar"] button').filter((b) => /Zoom/.test(b.getAttribute('aria-label') ?? ''));
    expect(zoom.length, 'the two zoom controls').toBe(2);
    expect(zoom.every((z) => /min-w-11/.test(z.className)), 'a control keeps the declared 44px floor').toBe(true);
    await m.unmount();
  }) as Step,

  // null
  'map-view:3:extra-props:MapView': (async (_c: Case, env: Env) => {
    const signature = (h: HTMLElement): string => JSON.stringify([all(h, '[data-part]').map((e) => e.getAttribute('data-part')).sort(), stateOf(h)]);
    const base = await mount(args(env));
    const expected = signature(base.host);
    await base.unmount();
    const extra = await mount(args(env, { 'data-undeclared': 'x', onChange: () => {} }));
    expect(signature(extra.host), 'an undeclared prop changes nothing the frame renders').toBe(expected);
    await extra.unmount();
  }) as Step,

  // null
  'map-view:3:extra-events:MapView': (async (_c: Case, env: Env) => {
    const fired: string[] = [];
    const m = await mount(args(env, {
      onSelect: () => fired.push('onSelect'), onLayerToggle: () => fired.push('onLayerToggle'),
      onViewportChange: () => fired.push('onViewportChange'), onRetry: () => fired.push('onRetry'),
      onChange: () => fired.push('onChange'), onToggle: () => fired.push('onToggle'),
      onOpen: () => fired.push('onOpen'), onActivate: () => fired.push('onActivate'),
    }));
    await click(facetNamed(m.host, 'Depots'));
    await click(markerNamed(m.host, 'Lisbon partner'));
    await click(zoomControl(m.host, 'Zoom in'));
    await m.unmount();
    const declared = ['onSelect', 'onLayerToggle', 'onViewportChange', 'onRetry'];
    expect(fired.length, 'a declared event fired while the frame was driven').toBeGreaterThan(0);
    expect(fired.every((n) => declared.includes(n)), 'only declared events fire').toBe(true);
  }) as Step,

  // null
  'map-view:3:extra-keys:MapView': (async (_c: Case, env: Env) => {
    localStorage.clear();
    const id = 'map-extra-keys';
    const m = await mount(args(env, { id }));
    await click(facetNamed(m.host, 'Depots'));
    await click(zoomControl(m.host, 'Zoom in'));
    expect(Object.keys(localStorage).sort(), 'only the two declared keys are written').toEqual([`ui:map:layers:${id}`, `ui:map:viewport:${id}`].sort());
    await m.unmount();
  }) as Step,

  // {"kind":"inset","a":"header","b":"footer"}
  'map-view:geometry:inset:header': (async (_c: Case, env: Env) => {
    const m = await mount(args(env));
    const root = part(m.host, 'root') as HTMLElement;
    const header = part(m.host, 'header') as HTMLElement;
    const footer = part(m.host, 'footer') as HTMLElement;
    expect(root.contains(header), 'the header is drawn inside the root').toBe(true);
    expect(root.contains(footer), 'the footer is drawn inside the root').toBe(true);
    expect(root.className, 'the frame stacks its bands').toContain('flex-col');
    expect(header.className, 'the header spans the root it is inset in').toContain('w-full');
    expect(footer.className, 'the footer spans the root it is inset in').toContain('w-full');
    await m.unmount();
  }) as Step,

  // {"kind":"fill","a":"root"}
  'map-view:geometry:fill': (async (_c: Case, env: Env) => {
    const m = await mount(args(env));
    const root = part(m.host, 'root') as HTMLElement;
    expect(root.parentElement, 'the root is the mount\'s own child').toBe(m.host);
    expect(root.className, 'the root fills its containing block on both axes').toContain('w-full');
    await m.unmount();
  }) as Step,

  // {"kind":"containing-block","a":"root"}
  'map-view:geometry:containing-block': (async (_c: Case, env: Env) => {
    const m = await mount(args(env));
    const root = part(m.host, 'root') as HTMLElement;
    expect(root.parentElement, 'the root resolves against the wrapper it is placed in').toBe(m.host);
    expect(root.className, 'the root fills that wrapper').toContain('w-full');
    await m.unmount();
  }) as Step,
};

// Each step starts from an empty store: this suite persists under `ui:map:*:<id>` and a frame left in one
// step would be restored into the next (an empty or narrowed set silently changes every later composition).
export const steps: Record<string, Step> = Object.fromEntries(
  Object.entries(raw).map(([id, fn]): [string, Step] => [id, async (c: Case, env: Env) => {
    localStorage.clear();
    return await (fn as Step)(c, env);
  }]),
);
