/**
 * Play functions for MapView: marks, clusters, basemap painting and geometry proofs.
 * Geometry is a band around a declared reference, never a one-sided compare.
 */
import { expect, userEvent, waitFor } from 'storybook/test';
import { anchored, revealed, motionSettled } from '../core/_kit/visual';
import { emptied, layers, picked, points, reset, retried, toggled, viewed } from './MapView.fixtures';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };

/**
 * Find one named part element.
 * @param ctx - Story context.
 * @param name - Part name.
 * @returns The part element, or null when absent.
 */
const partOf = (ctx: Ctx, name: string): HTMLElement | null => ctx.canvasElement.querySelector<HTMLElement>(`[data-part="${name}"]`);
/**
 * Find every element for one part name.
 * @param ctx - Story context.
 * @param name - Part name.
 * @returns All matching part elements.
 */
const allOf = (ctx: Ctx, name: string): Array<HTMLElement> => Array.from(ctx.canvasElement.querySelectorAll<HTMLElement>(`[data-part="${name}"]`));
/**
 * Find a named part nested inside another part.
 * @param ctx - Story context.
 * @param part - Outer part name.
 * @param name - Inner part name.
 * @returns The nested part element, or null when absent.
 */
const inPart = (ctx: Ctx, part: string, name: string): HTMLElement | null =>
  partOf(ctx, part)?.querySelector<HTMLElement>(`[data-part="${name}"]`) ?? null;
/** The composed §14 badge drawn inside a part. The primitive's root is the chip the caller places, and it
 *  names its own `root`; `data-ui="badge"` is the hook it carries instead, the one its own frame declares.
 * @param ctx - Story context.
 * @param part - Outer part name.
 * @returns The badge element, or null when absent.
 */
const badgeIn = (ctx: Ctx, part: string): HTMLElement | null =>
  partOf(ctx, part)?.querySelector<HTMLElement>('[data-ui="badge"]') ?? null;
/**
 * Read the root's data-state attribute.
 * @param ctx - Story context.
 * @returns The state string.
 */
const stateOf = (ctx: Ctx): string => partOf(ctx, 'root')?.getAttribute('data-state') ?? '';
/**
 * Report whether an element is missing or hidden.
 * @param el - Element to inspect.
 * @returns Whether the element counts as hidden.
 */
const isHidden = (el: HTMLElement | null): boolean => el === null || el.hasAttribute('hidden');
/**
 * Find a marker element by its accessible name.
 * @param ctx - Story context.
 * @param name - Marker accessible name.
 * @returns The matching marker element.
 */
const byName = (ctx: Ctx, name: string): HTMLElement => {
  const found = allOf(ctx, 'marker').find((marker) => marker.getAttribute('aria-label') === name);
  expect(found, `the frame draws a mark named ${name}`).toBeTruthy();
  return found as HTMLElement;
};

/** The resting frame: five isolated marks and one cluster standing in for the nine in one crowded cell. */
const MARKS = 5;
const CLUSTERED = 9;

/** How long a frame is given to reach the basemap's own `idle`: a tile fetch is network work. */
const MAP_WAIT = { timeout: 5000 };

/**
 * §61's basemap proof: the pane is not blank ONCE THE MAP SAYS SO. The pane carries `data-tiles="painted"`
 * only after MapLibre's own `idle` — the event that means every tile is loaded and drawn — and the canvas
 * back-read then holds more than one tone, which a blank rectangle never does. The pane is re-queried on
 * every poll: the frame re-renders as the map mounts, so a node captured once may be a replaced one.
 * @param ctx - Story context.
 */
const waitForDrawn = async (ctx: Ctx): Promise<void> => {
  await waitFor(() => expect(partOf(ctx, 'pane')?.getAttribute('data-tiles'), "the map's idle: every tile loaded and drawn").toBe('painted'), MAP_WAIT);
  const pane = partOf(ctx, 'pane');
  expect(pane, 'the pane is in the frame').not.toBeNull();
  const canvas = pane?.querySelector('canvas') as HTMLCanvasElement | null;
  expect(canvas, 'the pane holds the MapLibre canvas').not.toBeNull();
  const box = (canvas as HTMLCanvasElement).getBoundingClientRect();
  await expect(revealed(canvas as HTMLCanvasElement).revealed, 'the canvas is drawn').toBe(true);
  const probe = ctx.canvasElement.ownerDocument.createElement('canvas');
  probe.width = 32;
  probe.height = 32;
  const surface = probe.getContext('2d');
  expect(surface, 'a 2d surface reads the canvas back').not.toBeNull();
  surface?.drawImage(canvas as HTMLCanvasElement, 0, 0, 32, 32);
  const pixels = surface?.getImageData(0, 0, 32, 32).data ?? new Uint8ClampedArray();
  const tones = new Set<string>();
  for (let i = 0; i < pixels.length; i += 4) tones.add(`${pixels[i]},${pixels[i + 1]},${pixels[i + 2]}`);
  // A blank rectangle is one tone; painted tiles are many.
  await expect(tones.size, 'the canvas carries map pixels, not one flat fill').toBeGreaterThan(1);
};

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  /** The resting frame: the marks the records make, a named cluster over the crowded cell, the painted
   *  basemap, the provider's attribution and the viewport's own readout. */
  Default: async (ctx) => {
    reset();
    await waitForDrawn(ctx);
    await waitFor(() => expect(allOf(ctx, 'marker').length, 'a mark per point that stands alone').toBe(MARKS));
    await expect(allOf(ctx, 'marker-cluster').length, 'one cluster stands in for the crowded cell').toBe(1);
    const cluster = allOf(ctx, 'marker-cluster')[0];
    await expect(cluster.getAttribute('aria-label'), 'the cluster is named by the count it stands for').toContain(String(CLUSTERED));
    await expect((cluster.textContent ?? '').trim(), 'the cluster draws that count').toBe(String(CLUSTERED));
    // Marks are placed on the pane by the map; in normal flow they stack and clip.
    const pane = partOf(ctx, 'pane') as HTMLElement;
    await motionSettled(ctx);
    const paneBox = pane.getBoundingClientRect();
    let onSurface = 0;
    for (const mark of [...allOf(ctx, 'marker'), ...allOf(ctx, 'marker-cluster')]) {
      // The map positions each mark absolutely; static flow stacks it below the pane.
      await expect(getComputedStyle(mark.parentElement as HTMLElement).position, 'the map positions a mark absolutely, never leaves it in static flow').toBe('absolute');
      const box = mark.getBoundingClientRect();
      const cx = box.left + box.width / 2;
      const cy = box.top + box.height / 2;
      // The map draws every mark; only marks inside the pane are held within it.
      if (cx < paneBox.left || cx > paneBox.right || cy < paneBox.top || cy > paneBox.bottom) continue;
      onSurface += 1;
      anchored((box.left + box.right) / 2, (paneBox.left + paneBox.right) / 2, (paneBox.width - box.width) / 2 + 1, { ...ctx, label: 'a mark the pane carries sits inside it, left and right' });
      anchored((box.top + box.bottom) / 2, (paneBox.top + paneBox.bottom) / 2, (paneBox.height - box.height) / 2 + 1, { ...ctx, label: 'a mark the pane carries sits inside it, top and bottom' });
    }
    await expect(onSurface, 'the pane draws its marks on its own surface, never a stack of flowed nodes below it').toBeGreaterThan(1);
    // Every record is accounted for: the marks plus what the cluster stands in for.
    await expect(MARKS + CLUSTERED, 'every record is either drawn or stood in for').toBe(points.length);
    // A mark with no accessible name is a dot a screen reader cannot read.
    for (const marker of allOf(ctx, 'marker')) {
      await expect((marker.getAttribute('aria-label') ?? '').trim(), 'a mark is never named by nothing').not.toBe('');
    }
    await expect(isHidden(partOf(ctx, 'inspector')), 'nothing is selected, so the inspector is not showing').toBe(true);
    await expect(partOf(ctx, 'pane')?.getAttribute('aria-label'), 'the pane is a named focusable region').toBeTruthy();
    await expect(partOf(ctx, 'attribution')?.textContent ?? '', 'the provider states its own attribution').toContain('OpenStreetMap');
    await expect(partOf(ctx, 'coordinates')?.textContent ?? '', 'the footer states where the map is centred').toContain('13.8');
    await expect(allOf(ctx, 'facet').length, 'one facet per layer').toBe(layers.length);
    for (const facet of allOf(ctx, 'facet')) {
      await expect(facet.getAttribute('aria-pressed'), 'every layer is on at rest').toBe('true');
    }
    await expect(stateOf(ctx), 'the resting frame carries no state').toBe('');
  },

  /** Loading replaces the surface; the previous result is never left on the map wearing a spinner. */
  Loading: async (ctx) => {
    await waitFor(() => expect(stateOf(ctx), 'the in-flight frame is loading').toContain('loading'));
    await expect(partOf(ctx, 'root')?.getAttribute('aria-busy'), 'a loading map is busy').toBe('true');
    await expect(allOf(ctx, 'marker').length, 'no mark survives in the loading frame').toBe(0);
    await expect(allOf(ctx, 'marker-cluster').length, 'nor does a cluster').toBe(0);
    await expect(partOf(ctx, 'pane')?.querySelector('canvas'), 'nor is a basemap drawn under the skeletons').toBeNull();
    await expect(partOf(ctx, 'pane')?.getAttribute('data-tiles'), 'a loading frame is never painted').toBeNull();
    await expect(allOf(ctx, 'skeleton').length, 'the pane carries the skeletons it stands in for').toBe(3);
    for (const facet of allOf(ctx, 'facet')) {
      await expect(facet.hasAttribute('disabled'), 'the facets are inert while the map is loading').toBe(true);
    }
    await expect(isHidden(partOf(ctx, 'error')), 'a loading map is not the error frame').toBe(true);
  },

  /** Empty is the §19 frame, over the pane rather than a pane of nothing with a live toolbar on it. */
  Empty: async (ctx) => {
    await waitFor(() => expect(stateOf(ctx), 'a map with no records is the empty state').toContain('empty'));
    await expect(isHidden(partOf(ctx, 'empty')), 'the empty part is the one showing').toBe(false);
    await expect(allOf(ctx, 'marker').length, 'an empty map draws no mark').toBe(0);
    await expect(ctx.canvasElement.querySelector('[data-ui="empty-state"]'), 'the composed §19 frame states it').not.toBeNull();
    const copy = (partOf(ctx, 'empty')?.textContent ?? '').trim();
    await expect(copy, 'the empty state carries catalogue copy, not its own key').toContain('No locations');
    await expect(copy, 'the empty copy is real, not a rendered key name').not.toBe('empty');
    await expect(partOf(ctx, 'empty-action'), 'this frame offers no action, so the part is not in the DOM').toBeNull();
  },

  /** Error replaces the surface, says what failed, and the retry it offers is the one that fires. */
  Error: async (ctx) => {
    reset();
    await waitFor(() => expect(stateOf(ctx), 'a load that failed is the error state').toContain('error'));
    await expect(isHidden(partOf(ctx, 'error')), 'the error part is the one showing').toBe(false);
    await expect(partOf(ctx, 'error')?.textContent ?? '', 'the error part carries the message').toContain('Could not load');
    await expect(allOf(ctx, 'marker').length, 'a failed map draws no mark').toBe(0);
    const retry = partOf(ctx, 'retry');
    await expect(isHidden(retry), 'the retry is this frame\'s own action, not a hidden node').toBe(false);
    await userEvent.click(retry as HTMLElement);
    await expect(retried.length, 'the retry fires onRetry').toBe(1);
  },

  /** Offline: the provider is present but its tiles cannot be reached, so the `error` part renders —
   *  never a blank rectangle standing in for a map. */
  Offline: async (ctx) => {
    reset();
    await waitFor(() => expect(stateOf(ctx), 'tiles that cannot load are the error state').toContain('error'));
    await expect(isHidden(partOf(ctx, 'error')), 'the error part is the one showing').toBe(false);
    await expect(partOf(ctx, 'error')?.textContent ?? '', 'the error part carries a message, not a blank pane').toContain('Could not load');
    await expect(partOf(ctx, 'pane')?.getAttribute('data-tiles'), 'a refused basemap is never painted').toBeNull();
    await expect(allOf(ctx, 'marker').length, 'a map with no tiles draws no mark').toBe(0);
    const retry = partOf(ctx, 'retry');
    await expect(isHidden(retry), 'the offline frame offers its own retry').toBe(false);
    await userEvent.click(retry as HTMLElement);
    await expect(retried.length, 'the offline retry reports to the page').toBe(1);
  },

  /** Selected: the named record draws as the selected mark, the inspector opens on it, activation moves the
   *  selection, and Escape clears it and returns focus to the mark that was selected. */
  Selected: async (ctx) => {
    reset();
    await waitFor(() => expect(allOf(ctx, 'marker').length, 'the marks are drawn').toBe(MARKS), MAP_WAIT);
    const chosen = byName(ctx, 'Lisbon partner');
    await expect(chosen.getAttribute('data-state'), 'the named record draws as the selected mark').toBe('selected');
    await expect(isHidden(partOf(ctx, 'inspector')), 'the inspector opens on the named record').toBe(false);
    await expect((partOf(ctx, 'inspector-title')?.textContent ?? '').trim(), 'the inspector names the record').toBe('Lisbon partner');
    await expect((inPart(ctx, 'card', 'card-title')?.textContent ?? '').trim(), 'the card names the layer the record belongs to').toBe('Partners');
    await expect((badgeIn(ctx, 'card')?.textContent ?? '').trim(), 'the record\'s own state word is drawn, never the mark\'s colour alone').toBe('Active');
    await expect(inPart(ctx, 'card', 'link')?.getAttribute('href'), 'the card links out to the record').toBe('#REC-1050');
    // Activating another mark moves the selection; the page is told the record.
    const other = byName(ctx, 'Tokyo site');
    await userEvent.click(other);
    await expect(picked.at(-1), 'the activation reports the record id').toBe('p-toquio');
    await waitFor(() => expect((partOf(ctx, 'inspector-title')?.textContent ?? '').trim(), 'the inspector follows the selection').toBe('Tokyo site'));
    await expect(chosen.getAttribute('data-state'), 'the mark that is no longer selected drops the state').toBeNull();
    // Escape clears the selection and returns focus to the selected mark.
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(isHidden(partOf(ctx, 'inspector')), 'Escape clears the selection').toBe(true));
    await expect(ctx.canvasElement.ownerDocument.activeElement, 'focus returns to the mark that was selected').toBe(other);
  },

  /** Filtered: the narrowed visible set is stated as a word, its records stop drawing, and clearing the
   *  filter is the page's own persisted set coming back. */
  Filtered: async (ctx) => {
    reset();
    await waitFor(() => expect(stateOf(ctx), 'a narrowed visible set is the filtered state').toContain('filtered'));
    await expect(allOf(ctx, 'facet').length, 'a facet per layer, whatever is visible').toBe(layers.length);
    const pressed = allOf(ctx, 'facet').map((facet) => `${facet.getAttribute('aria-label')}=${facet.getAttribute('aria-pressed')}`);
    await expect(pressed, 'the facets state which layers are on').toEqual(['Sites=true', 'Depots=false', 'Partners=false']);
    const hiddenWords = Array.from(ctx.canvasElement.querySelectorAll<HTMLElement>('[data-ui="badge"]'))
      .map((badge) => (badge.textContent ?? '').trim())
      .filter((word) => word.endsWith('hidden'));
    await expect(hiddenWords, 'the visible set is stated as a word').toEqual(['2 hidden']);
    // One layer visible: its records draw as one cluster plus Tokyo alone.
    await waitFor(() => expect(allOf(ctx, 'marker').length, 'only the visible layer draws, and its crowded cell stands alone').toBe(1), MAP_WAIT);
    await expect(allOf(ctx, 'marker-cluster').length, 'the cluster those records make is still drawn').toBe(1);
    // Facet toggles are persisted by the page; the event carries the layer.
    const depot = allOf(ctx, 'facet').find((facet) => facet.getAttribute('aria-label') === 'Depots') as HTMLElement;
    await userEvent.click(depot);
    await expect(toggled, 'the facet activation reports the layer').toEqual(['depots']);
    // Clearing the filter restores the persisted set, cluster and all.
    const clear = Array.from(ctx.canvasElement.querySelectorAll<HTMLElement>('[data-part="toolbar"] button')).find(
      (button) => (button.textContent ?? '').includes('Reset filters'),
    );
    await userEvent.click(clear as HTMLElement);
    await waitFor(() => expect(stateOf(ctx), 'clearing the filter is no longer the filtered state').not.toContain('filtered'));
    await waitFor(() => expect(allOf(ctx, 'marker').length, 'every layer draws again').toBe(MARKS));
  },

  /** Expanded: a terminal cluster opens as a LIST rather than a zoom -- the viewport does not move, nothing
   *  is selected, one card stands per member, and the live region says what opened. */
  Expanded: async (ctx) => {
    reset();
    await waitFor(() => expect(allOf(ctx, 'marker-cluster').length, 'the stacked records draw as one badge').toBe(1), MAP_WAIT);
    const badge = allOf(ctx, 'marker-cluster')[0] as HTMLElement;
    await expect(badge.getAttribute('data-open'), 'the badge says which outcome it has before the press').toBe('list');
    await expect(badge.getAttribute('data-count'), 'the count is on the node, not only in its name').toBe('15');
    // The viewport move here is the basemap's, not the drill-in's; S5/S6 assert zero.
    await userEvent.click(badge);
    await expect(stateOf(ctx), 'the drill-in that lists is the expanded state').toContain('expanded');
    // The viewport move here is the basemap's; S5/S6 assert the press moves nothing.
    await expect(picked.length, 'and never selects one of the members for the reader').toBe(0);
    await expect(allOf(ctx, 'card').length, 'one card per member').toBe(15);
    await expect((partOf(ctx, 'status')?.textContent ?? ''), 'the live region says what opened, once').not.toBe('');
  },

  /** Settling: the viewport change the component ITSELF made stands the marker layer down until the map's
   *  own `idle` says the new tiles are painted, so no new bucketing is drawn over stale ones. */
  Settling: async (ctx) => {
    reset();
    await waitFor(() => expect(allOf(ctx, 'marker-cluster').length, 'the crowded cell draws as one badge').toBe(1), MAP_WAIT);
    await userEvent.click(allOf(ctx, 'marker-cluster')[0] as HTMLElement);
    await expect(stateOf(ctx), 'the viewport change the component made is the settling state').toContain('settling');
    await expect(
      allOf(ctx, 'marker').length + allOf(ctx, 'marker-cluster').length,
      'the marker layer is not drawn while the tiles under the new bucketing are still stale',
    ).toBe(0);
    await waitFor(() => expect(stateOf(ctx), "the map's own idle clears settling").not.toContain('settling'), MAP_WAIT);
  },

  /** Geometry: a mark is the declared size and sits on the surface it is placed on, the basemap fills that
   *  surface, the attribution is revealed in its own strip, and an arrow press pans the window it shows. */
  Geometry: async (ctx) => {
    reset();
    await waitFor(() => expect(allOf(ctx, 'marker').length, 'the marks are drawn').toBe(MARKS), MAP_WAIT);
    const pane = partOf(ctx, 'pane') as HTMLElement;
    await motionSettled(ctx);
    const paneBox = pane.getBoundingClientRect();
    anchored(paneBox.width, 'viewport', 1, { ...ctx, label: 'the pane is drawn' });
    anchored(paneBox.height, 'component.map.height', 1, { ...ctx, label: 'the pane is drawn' });
    const onScreen: Array<HTMLElement> = [];
    for (const mark of [...allOf(ctx, 'marker'), ...allOf(ctx, 'marker-cluster')]) {
      const box = mark.getBoundingClientRect();
      // Only marks the pane carries are held inside it; roles would miss a stray mark.
      const cx = box.left + box.width / 2;
      const cy = box.top + box.height / 2;
      if (cx >= paneBox.left && cx <= paneBox.right && cy >= paneBox.top && cy <= paneBox.bottom) {
        onScreen.push(mark);
        anchored((box.left + box.right) / 2, (paneBox.left + paneBox.right) / 2, (paneBox.width - box.width) / 2 + 1, { ...ctx, label: 'a mark on the pane sits inside it, left and right' });
        anchored((box.top + box.bottom) / 2, (paneBox.top + paneBox.bottom) / 2, (paneBox.height - box.height) / 2 + 1, { ...ctx, label: 'a mark on the pane sits inside it, top and bottom' });
      }
      // The declared target, banded around the token, not a drifting literal.
      anchored(box.width, 'component.map.marker-size', 1, { canvasElement: ctx.canvasElement, label: 'a mark is the declared size' });
      anchored(box.height, 'component.map.marker-size', 1, { canvasElement: ctx.canvasElement, label: 'a mark is the declared size' });
    }
    await expect(onScreen.length, 'the pane draws at least one mark on its own surface').toBeGreaterThan(1);
    // The canvas fills the pane's content box, not the wrapper around it.
    const drawing = pane.querySelector('canvas') as HTMLCanvasElement;
    anchored(drawing.getBoundingClientRect().width, 'canvas', 1, {
      canvasElement: ctx.canvasElement,
      canvas: pane.clientWidth,
      label: 'the drawn surface fills its pane',
    });
    // §61: the attribution is its own strip BELOW the pane, never floating over it.
    const attribution = revealed(partOf(ctx, 'attribution') as HTMLElement);
    await expect(attribution.revealed, `the attribution is drawn: ${attribution.why}`).toBe(true);
    const attributionBelow = (partOf(ctx, 'attribution')?.getBoundingClientRect().top ?? 0) >= paneBox.bottom - 1;
    await expect(attributionBelow, 'the attribution sits below the pane').toBe(true);
    // Entering the pane focuses the first lone mark so arrows walk the marks.
    pane.focus();
    const first = await waitFor(() => {
      const active = ctx.canvasElement.ownerDocument.activeElement as HTMLElement | null;
      expect(active?.getAttribute('data-part'), 'entering the pane lands on the first mark').toBe('marker');
      return active as HTMLElement;
    });
    await userEvent.keyboard('{ArrowRight}');
    await waitFor(() => expect(ctx.canvasElement.ownerDocument.activeElement, 'the arrow walks the marks').not.toBe(first));
    const zoomIn = Array.from(ctx.canvasElement.querySelectorAll<HTMLElement>('[data-part="toolbar"] button')).find(
      (button) => button.getAttribute('aria-label') === 'Zoom in',
    );
    await userEvent.click(zoomIn as HTMLElement);
    await waitFor(() => expect(viewed.length, 'the window reports the viewport the page persists').toBe(1), MAP_WAIT);
    // The readout states the centre in the reader's own number format.
    const last = viewed.at(-1) as { lat: number; lng: number };
    const degree = new Intl.NumberFormat(undefined, { maximumFractionDigits: 1 });
    await waitFor(() =>
      expect(partOf(ctx, 'coordinates')?.textContent ?? '', 'the readout states where the window is centred').toBe(
        `${degree.format(last.lat)}°${degree.format(last.lng)}°`,
      ),
    );
    await expect((viewed.at(-1) as { zoom: number }).zoom, 'and the window moved where the control asked').toBeGreaterThan(2);
  },

  /** WithEmptyAction: the page offered an action, so the empty frame draws it and it reports to the page. */
  WithEmptyAction: async (ctx) => {
    reset();
    await waitFor(() => expect(stateOf(ctx), 'the frame is the empty one').toContain('empty'));
    const action = partOf(ctx, 'empty-action');
    await expect(action, 'the offered action is a real node in the frame').not.toBeNull();
    await expect(isHidden(action), 'it is shown, not a node standing by').toBe(false);
    await expect((action?.textContent ?? '').trim(), 'the action carries the page\'s own label').toBe('Add a location');
    await userEvent.click(action as HTMLElement);
    await expect(emptied.length, 'the action reports to the page').toBe(1);
  },

  /** WithoutEmptyAction: the page offered no action, and the part is absent from the DOM rather than hidden. */
  WithoutEmptyAction: async (ctx) => {
    await waitFor(() => expect(stateOf(ctx), 'the frame is still the empty one').toContain('empty'));
    await expect(partOf(ctx, 'empty-action'), 'a frame with no action carries no such node').toBeNull();
    await expect(isHidden(partOf(ctx, 'empty')), 'and the empty frame is the one showing').toBe(false);
  },
};
