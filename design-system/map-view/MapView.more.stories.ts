/**
 * §61 / the cluster drill-in: the SIX frames the generated stories cannot make. A story cannot frame a
 * zoom through `args` — `init()` opens at the set's mean, zoom 2 — and every case below is a frame at a
 * NAMED zoom. `loadStored` reads the persisted keys before the first render (`core/_kit/use-store.ts:37`),
 * so a `render` that writes `ui:map:viewport:<id>` synchronously before `createElement` frames the frame;
 * the value shape is `core.persist.restore`'s (`core/map-view/core.ts`). Same title as the generated file,
 * no autodocs tag, names the generated file does not use.
 *
 * The durable answer is an `initialViewport` prop on MapView — a real prop the page owns, so a story (and
 * a page) frames a zoom without reaching into storage. It is NOT added here: it is a contract change the
 * product owns, and the storage route exists and is honest about what it does.
 */
import { createElement } from 'react';
import { expect, userEvent, waitFor } from 'storybook/test';
import { MapView, type MapViewProps } from './MapView';
import { writeKey } from '../core/_kit/use-store';
import { clusterArgs, handlers, picked, points, providerlessArgs, reset, viewed } from './MapView.fixtures';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };

/**
 * Query one data-part element inside the story canvas.
 *
 * @param ctx - Story play context.
 * @param name - Part name to query.
 * @returns The matching element or null.
 */
const partOf = (ctx: Ctx, name: string): HTMLElement | null => ctx.canvasElement.querySelector<HTMLElement>(`[data-part="${name}"]`);
/**
 * Query every element with the given data-part name.
 *
 * @param ctx - Story play context.
 * @param name - Part name to query.
 * @returns The matching elements.
 */
const allOf = (ctx: Ctx, name: string): Array<HTMLElement> => Array.from(ctx.canvasElement.querySelectorAll<HTMLElement>(`[data-part="${name}"]`));
/**
 * Read the root's data-state attribute.
 *
 * @param ctx - Story play context.
 * @returns The state string or an empty string.
 */
const stateOf = (ctx: Ctx): string => partOf(ctx, 'root')?.getAttribute('data-state') ?? '';
/**
 * Whether an element is absent or hidden.
 *
 * @param el - Element to inspect, or null.
 * @returns True when the element is null or hidden.
 */
const isHidden = (el: HTMLElement | null): boolean => el === null || el.hasAttribute('hidden');
/** How long a frame is given to reach the basemap's own `idle`: a tile fetch is network work. */
const MAP_WAIT = { timeout: 5000 };
/** The declared size of the drawn mark: the pane must hold at least three of them clear on every side. */
const CLEARANCE = 132;

/**
 * The three viewport keys the core declares are `ui:map:viewport:<map id>` (contract `keys`).
 *
 * @param lat - Initial latitude.
 * @param lng - Initial longitude.
 * @param zoom - Initial zoom level.
 * @returns Story render helper that writes the viewport before mounting.
 */
const framed = (lat: number, lng: number, zoom: number) => ({
  render: (args: Record<string, unknown>) => {
    writeKey(`ui:map:viewport:${String(args.id)}`, { lat, lng, zoom });
    return createElement(MapView, args as unknown as MapViewProps);
  },
});

const base = { provider: 'openfreemap', selectedId: null, ...handlers() };

/**
 * The count a badge DRAWS. The badge is the count alone — one disc, one number — so its own text is it.
 *
 * @param badge - Badge element to read.
 * @returns The trimmed count text.
 */
const countOf = (badge: HTMLElement): string => {
  const label = badge.querySelector<HTMLElement>('[data-part="label"]') ?? badge;
  return (label.textContent ?? '').trim();
};
/**
 * The badge nearest the pane's own centre: after a drill-in, the pressed cluster's own group.
 *
 * @param ctx - Story play context.
 * @returns The nearest cluster badge or null.
 */
const centreBadge = (ctx: Ctx): HTMLElement | null => {
  const pane = partOf(ctx, 'pane');
  if (!pane) return null;
  const box = pane.getBoundingClientRect();
  const cx = box.left + box.width / 2;
  const cy = box.top + box.height / 2;
  return (
    allOf(ctx, 'marker-cluster')
      .map((badge) => { const b = badge.getBoundingClientRect(); return { badge, d: Math.hypot(b.left + b.width / 2 - cx, b.top + b.height / 2 - cy) }; })
      .sort((a, b) => a.d - b.d)[0]?.badge ?? null
  );
};

const meta = {
  title: 'Data Display/MapView',
  component: MapView,
  parameters: { layout: 'padded', ds: { id: 'map-view' } },
};
export default meta;

/** S1 — one record at the deepest fetched zoom. The pane is the marker's own background: it is centred on
 *  the coordinate the map was framed at, its name is its label and never a digit, and the pane holds it
 *  clear of every edge. */
export const PinZoomed = {
  args: { id: 'map-pin-zoomed', title: 'Distribution centre', ...clusterArgs.pinOnly, ...base, clusterThreshold: 8 },
  ...framed(-23.55, -46.63, 14),
  play: async (ctx: Ctx) => {
    reset();
    await waitFor(() => expect(allOf(ctx, 'marker').length, 'one record draws one mark').toBe(1), MAP_WAIT);
    await expect(allOf(ctx, 'marker-cluster').length, 'and no badge').toBe(0);
    const mark = allOf(ctx, 'marker')[0] as HTMLElement;
    await expect(mark.getAttribute('aria-label'), 'the mark is named by its record, never by a digit').toBe('São Paulo distribution centre');
    const pane = partOf(ctx, 'pane') as HTMLElement;
    const paneBox = pane.getBoundingClientRect();
    const box = mark.getBoundingClientRect();
    const cx = box.left + box.width / 2;
    const cy = box.top + box.height / 2;
    await expect(Math.abs(cx - (paneBox.left + paneBox.width / 2)), "the mark sits on the pane's own centre").toBeLessThanOrEqual(2);
    await expect(Math.abs(cy - (paneBox.top + paneBox.height / 2)), "the mark sits on the pane's own centre").toBeLessThanOrEqual(2);
    for (const [gap, side] of [[cx - paneBox.left, 'start'], [paneBox.right - cx, 'end'], [cy - paneBox.top, 'head'], [paneBox.bottom - cy, 'floor']] as Array<[number, string]>) {
      await expect(gap, `the pane is clear of the mark on its ${side}`).toBeGreaterThanOrEqual(CLEARANCE);
    }
  },
};

/** S2 — fifteen records, all in one rendered cell at `/ 7`: ONE badge, and its name says the count, the
 *  layers it stands for and what the press will do — never the bare number. */
export const Cluster15 = {
  args: { id: 'map-cluster15', title: 'Locations', ...clusterArgs.cluster15, ...base, clusterThreshold: 8 },
  ...framed(-23.55, -46.63, 7),
  play: async (ctx: Ctx) => {
    reset();
    await waitFor(() => expect(allOf(ctx, 'marker-cluster').length, 'the crowded cell draws one badge').toBe(1), MAP_WAIT);
    await expect(allOf(ctx, 'marker').length, 'and no lone mark').toBe(0);
    const badge = allOf(ctx, 'marker-cluster')[0] as HTMLElement;
    await expect(countOf(badge), 'the badge draws the count it stands for').toBe('15');
    await expect(badge.getAttribute('data-count'), 'and carries it on the node').toBe('15');
    const name = badge.getAttribute('aria-label') ?? '';
    await expect(name, 'a bare count is not an accessible name').not.toBe('15');
    await expect(name, 'the name states the count').toContain('15');
    await expect(name.toLowerCase(), 'the name states what the press opens').toContain('opens a closer view');
    await expect(badge.getAttribute('data-layers'), 'and the layers it stands for').toBe('depots partners sites');
    await expect(badge.getAttribute('data-open'), 'a cluster that zooms says so before the press').toBe('zoom');
    await expect(badge.getAttribute('aria-current'), 'single-select is not a toggle group').toBeNull();
  },
};

/** S3 — the same badge pressed: the pane zooms to the cluster's own expansion zoom (10, verified against
 *  `expansionZoom` over the set), the fifteen split into three badges of five, and focus lands on one of them. */
export const Cluster15Open = {
  args: { id: 'map-cluster15-open', title: 'Locations', ...clusterArgs.cluster15, ...base, clusterThreshold: 4 },
  ...framed(-23.55, -46.63, 7),
  play: async (ctx: Ctx) => {
    reset();
    await waitFor(() => expect(allOf(ctx, 'marker-cluster').length, 'the crowded cell draws one badge').toBe(1), MAP_WAIT);
    await userEvent.click(allOf(ctx, 'marker-cluster')[0] as HTMLElement);
    await waitFor(() => expect(allOf(ctx, 'marker-cluster').length, 'the fifteen break into the three groups').toBe(3), MAP_WAIT);
    await expect(viewed.length, 'one press is ONE viewport change').toBe(1);
    // The cluster centre is the members' unweighted mean; the zoom is exact.
    await expect(viewed.at(-1)?.zoom, "the pane zooms to the cluster's own expansion zoom").toBe(10);
    await expect(viewed.at(-1)?.lat, 'centred on the members\' own mean').toBeCloseTo(-23.55, 6);
    await expect(viewed.at(-1)?.lng, 'centred on the members\' own mean').toBeCloseTo(-46.63, 6);
    for (const badge of allOf(ctx, 'marker-cluster')) {
      await expect(countOf(badge), 'five records per group').toBe('5');
    }
    const active = ctx.canvasElement.ownerDocument.activeElement;
    await expect(allOf(ctx, 'marker-cluster').includes(active as HTMLElement), 'a keyboard reader is not stranded on <body>').toBe(true);
  },
};

/** S4 — the second level: press one of the three, and the pane zooms again — to that group's expansion
 *  zoom (13) — where the group's own members spread past one cell, so the pair the separation arm catches
 *  draws as one badge of two beside three lone marks. */
export const Cluster15SubOpen = {
  args: { id: 'map-cluster15-sub', title: 'Locations', ...clusterArgs.cluster15, ...base, clusterThreshold: 4 },
  ...framed(-23.55, -46.63, 7),
  play: async (ctx: Ctx) => {
    reset();
    await waitFor(() => expect(allOf(ctx, 'marker-cluster').length, 'the crowded cell draws one badge').toBe(1), MAP_WAIT);
    await userEvent.click(allOf(ctx, 'marker-cluster')[0] as HTMLElement);
    await waitFor(() => expect(allOf(ctx, 'marker-cluster').length, 'the fifteen break into the three groups').toBe(3), MAP_WAIT);
    // The south group is the one whose five members are all `sites`.
    const group = allOf(ctx, 'marker-cluster').find((badge) => badge.getAttribute('data-layers') === 'sites') as HTMLElement;
    await expect(group, 'the group that is all one layer is drawn').toBeTruthy();
    await userEvent.click(group);
    await waitFor(() => expect(viewed.length, 'the second press is the second viewport change').toBe(2), MAP_WAIT);
    await expect(viewed.at(-1)?.zoom, "the group's own expansion zoom").toBe(13);
    await expect(viewed.at(-1)?.lat, 'centred on the group').toBeCloseTo(-23.61, 6);
    await expect(viewed.at(-1)?.lng, 'centred on the group').toBeCloseTo(-46.69, 6);
    // The new bucketing is drawn once the map's idle says tiles are painted.
    await waitFor(() => expect(allOf(ctx, 'marker-cluster').length, 'the zoomed frame draws its badges').toBe(3), MAP_WAIT);
    // Three badges (one per group, the pressed one at centre) and seven lone marks.
    const centre = centreBadge(ctx);
    await expect(centre, 'the group is drawn over the pressed centre').not.toBeNull();
    await expect(countOf(centre as HTMLElement), 'the pair the separation arm catches').toBe('2');
    await expect(allOf(ctx, 'marker-cluster').length, 'one badge per group').toBe(3);
    await expect(allOf(ctx, 'marker').length, 'and the members that stand alone').toBe(7);
  },
};

/** S5 — fifteen records on ONE coordinate. The badge is terminal: pressing it opens a LIST of fifteen
 *  cards and moves nothing, selects nothing and emits nothing. RED before this change: the press ran
 *  fifteen `select` dispatches in one handler, so the page saw FIFTEEN `onSelect` emissions and no list. */
export const ClusterSamePlace = {
  args: { id: 'map-stacked', title: 'One location', ...clusterArgs.stacked15, ...base, clusterThreshold: 4 },
  ...framed(-23.55, -46.63, 14),
  play: async (ctx: Ctx) => {
    reset();
    await waitFor(() => expect(allOf(ctx, 'marker-cluster').length, 'one coordinate draws one badge').toBe(1), MAP_WAIT);
    const badge = allOf(ctx, 'marker-cluster')[0] as HTMLElement;
    await expect(countOf(badge), 'standing in for fifteen records').toBe('15');
    await expect(badge.getAttribute('data-open'), 'the badge says it opens a list before the press').toBe('list');
    await userEvent.click(badge);
    await expect(viewed.length, 'a list drill-in never moves the viewport').toBe(0);
    await expect(picked.length, 'ONE press is ONE change: not fifteen selections').toBe(0);
    await expect(stateOf(ctx), 'the frame is the expanded one').toContain('expanded');
    await expect(allOf(ctx, 'card').length, 'one card per member').toBe(15);
    await expect(ctx.canvasElement.ownerDocument.activeElement, 'focus is not stranded off the badge').toBe(badge);
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(stateOf(ctx), 'Escape closes the list').not.toContain('expanded'), MAP_WAIT);
    await expect(picked.length, 'and selects nothing on the way out').toBe(0);
    await expect(ctx.canvasElement.ownerDocument.activeElement, 'focus returns to the badge that opened it').toBe(badge);
    await expect(isHidden(partOf(ctx, 'inspector')), 'with the list closed the inspector is not showing').toBe(true);
    await userEvent.keyboard('{Escape}');
    await expect(stateOf(ctx), 'a second Escape clears the selection without reopening the list').not.toContain('expanded');
  },
};

/** S6 — nine records inside 0.004 deg. They are NOT one coordinate, so the old `samePlace` guard never
 *  saw them, and their expansion zoom is 15 — past the source ceiling. The press is a no-op on the
 *  viewport and opens the list. RED before this change: the press ran nine `select` dispatches. */
export const ClusterTight = {
  args: { id: 'map-tight', title: 'Tight cluster', ...clusterArgs.tight9, ...base, clusterThreshold: 4 },
  ...framed(-23.55, -46.63, 13),
  play: async (ctx: Ctx) => {
    reset();
    await waitFor(() => expect(allOf(ctx, 'marker-cluster').length, 'the tight set draws one badge').toBe(1), MAP_WAIT);
    const badge = allOf(ctx, 'marker-cluster')[0] as HTMLElement;
    await expect(countOf(badge), 'standing in for nine records').toBe('9');
    await expect(badge.getAttribute('data-open'), 'the badge says it opens a list before the press').toBe('list');
    await userEvent.click(badge);
    await expect(viewed.length, 'the press is a no-op on the viewport').toBe(0);
    await expect(picked.length, 'and emits no selection').toBe(0);
    await expect(stateOf(ctx), 'it opens the list instead').toContain('expanded');
    await expect(allOf(ctx, 'card').length, 'one card per member').toBe(9);
  },
};

/** S7 — `provider: null`. The documented card-list degrade: one `card` per visible record, and no pane,
 *  no marker and no attribution strip. */
export const Providerless = {
  args: { ...providerlessArgs.populated },
  play: async (ctx: Ctx) => {
    reset();
    await expect(partOf(ctx, 'pane'), 'a provider-less frame draws no pane').toBeNull();
    // The inspector's record frame is also a card, so exclude it from the list cards.
    const inspector = partOf(ctx, 'inspector');
    const listCards = allOf(ctx, 'card').filter((card) => !inspector?.contains(card));
    await expect(listCards.length, 'one card per visible record').toBe(points.length);
    await expect(listCards.every((card) => card.tagName === 'ARTICLE'), 'a card is the article, never the list container').toBe(true);
    await expect(allOf(ctx, 'marker').length, 'and no marker, the pane is what draws them').toBe(0);
    await expect(isHidden(partOf(ctx, 'attribution')), 'no tiles, so no attribution strip').toBe(true);
  },
};

/** S8 — `provider: null` with no records: the card list still carries the §19 empty frame, never a blank
 *  box. */
export const ProviderlessEmpty = {
  args: { ...providerlessArgs.empty },
  play: async (ctx: Ctx) => {
    reset();
    await waitFor(() => expect(stateOf(ctx), 'no records is the empty state').toContain('empty'));
    await expect(isHidden(partOf(ctx, 'empty')), 'the empty frame is the one showing').toBe(false);
    const inspector = partOf(ctx, 'inspector');
    const listCards = allOf(ctx, 'card').filter((card) => !inspector?.contains(card));
    await expect(listCards.length, 'no records, so no card in the list').toBe(0);
    await expect(partOf(ctx, 'pane'), 'still no pane').toBeNull();
  },
};
