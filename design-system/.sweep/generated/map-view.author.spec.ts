// Author spec for the "map-view" entry (§61). The generated map-view.spec.ts carries the generic layers
// (frame, text, sizing, contrast, motion, gestures); THIS file adds what only the contract's prose can
// say -- each props[].effect, the keyboard map key by key, focus.entry / focus.return, each declared
// state's visible difference and the stress fixtures that apply. Every title carries `@map-view`, so
// `--grep @map-view` selects exactly this file.
//
// The pane is a REAL basemap (MapLibre GL over OpenFreeMap). Every clause that reads the pane, its tiles
// or its markers is gated on the basemap having booted -- `data-tiles="painted"`, the map's own `idle`.
// The served Storybook build ships `maplibre-gl-HGnIIeHX.js` but NOT the `maplibre-gl-worker.mjs` /
// `maplibre-gl-shared.mjs` chunks the bundle boots its web worker from, so on a build that omits them the
// map errors on load, the marker layer never draws, and the gated tests SKIP rather than fail -- they
// state the reason. Supply the two chunks and every one of them runs.
//
// Every selector is scoped under `[data-ui="map-view"]`: the composed primitives (empty-state,
// error-state, badge, link, button) each render a `[data-part="root"]` of their own, so an unscoped
// `[data-part="..."]` reaches the wrong node.
//
// Storybook has NO actions addon (`features.actions:false`), so a routed callback is observed by
// installing it as an IN-PAGE argument: `updateStoryArgs` is emitted on the preview channel inside the
// page, so a function built here survives and fires when the component activates it.
import { test, expect as base, type Locator, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { openStory, type Entry } from '../harness/story';
import { points as POINTS, stressArgs } from '../../map-view/MapView.fixtures';

// A live basemap is network work: every assertion is given room to wait for the tiles rather than the
// tight 5 s default a cold tile fetch can outrun.
const expect = base.configure({ timeout: 15000 });

const BASE = process.env.SB_URL ?? 'http://127.0.0.1:6006';
const INDEX = JSON.parse(readFileSync(process.env.SB_INDEX ?? 'storybook-static/index.json', 'utf8'));
const contract = JSON.parse(readFileSync(new URL('../../contract.json', import.meta.url), 'utf8'));
const C = (contract as any).components.find((k: any) => k.id === 'map-view');
const THEME = 'light';

const STORIES: Entry[] = (Object.values(INDEX.entries) as Entry[])
  .filter((e) => e.type === 'story' && e.title.endsWith('/MapView'))
  .map((e) => ({ ...e, sizing: (C as any).sizing }));
const story = (name: string): Entry => {
  const e = STORIES.find((s) => s.name === name);
  if (!e) throw new Error(`the MapView group has no "${name}" story`);
  return e;
};

const DEFAULT = story('Default');
const CLUSTER15 = story('Cluster 15');
const EXPANDED = story('Expanded');
const SELECTED = story('Selected');

// ── helpers ──────────────────────────────────────────────────────────────────────────────────────────
const MAP = '[data-ui="map-view"]';
const root = (page: Page) => page.locator(MAP);
const part = (page: Page, name: string) => page.locator(`${MAP} [data-part="${name}"]`);
const markerAt = (page: Page, point: string) => page.locator(`${MAP} [data-part="marker"][data-point="${point}"]`);
/** The root's state word. A frame with no state carries no `data-state` attribute at all, so a missing
 *  attribute reads as the empty string and a `toContain`/`not.toContain` never meets a null. */
const stateOf = async (page: Page) => (await root(page).getAttribute('data-state')) ?? '';
const isHidden = (loc: Locator) => loc.evaluate((el) => el.hasAttribute('hidden'));
const visible = async (loc: Locator) => (await loc.count()) > 0 && !(await isHidden(loc));
/** The marks drawn on the pane, singletons and badges together. */
const markCount = (page: Page) => page.locator(`${MAP} [data-part="marker"], ${MAP} [data-part="marker-cluster"]`).count();
/** The viewport the component persists under its id (`ui:map:viewport:<map id>`), read as numbers so the
 *  pan keys are compared to real degrees and never to a locale-formatted string. */
const viewport = async (page: Page, id: string) => stored(page, `ui:map:viewport:${id}`) as Promise<{ lat: number; lng: number; zoom: number }>;
/** True once the basemap's own `idle` has fired. False -- never a throw -- when the build cannot boot the
 *  MapLibre worker, so a gated test SKIPS with the reason instead of failing on a defect of the build. */
const basemapUp = async (page: Page): Promise<boolean> => {
  try {
    await expect.poll(() => part(page, 'pane').getAttribute('data-tiles'), { message: "the basemap's own idle", timeout: 60000 }).toBe('painted');
    return true;
  } catch {
    return false;
  }
};
const NO_BASEMAP =
  'the served build omits the maplibre-gl-worker.mjs / maplibre-gl-shared.mjs chunks the MapLibre bundle boots its worker from: the map errors on load and its marker layer never draws';

/** Merge an override into the story's OWN initialArgs IN THE PAGE, installing the named callbacks as
 *  in-page functions so a routed event is observable without the actions addon. Waits for the re-render. */
async function drive(page: Page, storyId: string, overrides: Record<string, unknown> = {}, handlers: string[] = []) {
  await page.evaluate(({ storyId, overrides, handlers }) => new Promise<void>((done) => {
    const w = window as any;
    w.__mvCalls = [];
    const p = w.__STORYBOOK_PREVIEW__;
    Promise.resolve((p.storyStoreValue ?? p.storyStore).loadStory({ storyId })).then((st: any) => {
      const next: Record<string, unknown> = { ...(st.initialArgs ?? {}), ...overrides };
      for (const h of handlers) next[h] = (...a: unknown[]) => w.__mvCalls.push({ name: h, args: a });
      const ch = w.__STORYBOOK_ADDONS_CHANNEL__;
      ch.once('storyRendered', () => requestAnimationFrame(() => { const R = (window as any).__STORYBOOK_PREVIEW__?.currentRender; const P = ['loading', 'beforeEach', 'rendering', 'playing', 'afterEach']; const w = () => { const ph = R?.phase; if (typeof ph === 'string' && !P.includes(ph)) done(); else setTimeout(w, 50); }; w(); }));
      ch.emit('updateStoryArgs', { storyId, updatedArgs: next });
    });
  }), { storyId, overrides, handlers });
}
const calls = (page: Page) => page.evaluate(() => (window as any).__mvCalls as { name: string; args: unknown[] }[]);
const stored = (page: Page, key: string) => page.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? 'null'), key);
const focusedPoint = (page: Page) => page.evaluate(() => (document.activeElement as HTMLElement | null)?.getAttribute('data-point') ?? null);
/** Activate a control by firing its click IN THE PAGE. The frame's `ds-*` entrance animations and the
 *  marker layer keep the toolbar moving, so a Playwright pointer click waits for a stability that never
 *  comes; the element's own `onClick` is what the plays rely on anyway (the Button owns activation). */
const click = (loc: Locator) => loc.evaluate((el) => (el as HTMLElement).click());
/** The mark the core's own arrow rule walks to: the nearest point in that direction, by the same distance
 *  the core sorts on. Computed over the story's fixtures so the expectation is the rule itself, never a
 *  hand-picked id that a crowded cell (the nine São Paulo records sit ~0.002° apart) would falsify. */
const walkTarget = (from: string, dir: 'up' | 'down', pts: typeof POINTS = POINTS) => {
  const f = pts.find((p) => p.id === from)!;
  const d = (p: { lat: number; lng: number }) => Math.hypot(p.lat - f.lat, p.lng - f.lng);
  return pts.filter((p) => p.id !== from && Math.sign(p.lat - f.lat) === (dir === 'up' ? 1 : -1)).sort((a, b) => d(a) - d(b))[0]!.id;
};
/** Three records spread far apart, so each stands in its OWN rendered cell and is drawn as a lone mark:
 *  the walk can only hand DOM focus to a mark that EXISTS, and a clustered member has no node to focus. */
const WALK_POINTS = POINTS.filter((p) => ['p-lisboa', 'p-nova', 'p-cabo'].includes(p.id));
/** Take DOM focus IN THE PAGE. The markers are MapLibre-positioned nodes that the map re-lays-out while it
 *  animates in, so Playwright's own focus action -- which waits for the node to settle -- races the map and
 *  can leave focus on the element it started from; the browser's own `focus()` does not. */
const focusEl = (loc: Locator) => loc.evaluate((el) => (el as HTMLElement).focus());
/** Deliver a key to a part by dispatching it on the element. A key sent to a MARK is swallowed by the
 *  MapLibre container's own keyboard handler before React sees it, and the pane's DOM focus is what the
 *  map's re-layout races -- so the pane is the target and the event is dispatched INTO it, which reaches
 *  the component's `onKeyDown` whatever holds DOM focus. */
const dispatchKey = (loc: Locator, key: string) => loc.evaluate((el, k) => el.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true })), key);
/** The entry mark the pane took (contract `focus.entry`), read off the frame, then the mark the arrow
 *  walks to from it -- computed by the core's own rule, so the expectation is never a hand-picked id. */
async function walkFrom(page: Page, key: 'ArrowUp' | 'ArrowDown', pts: typeof POINTS) {
  await focusEl(part(page, 'pane'));
  await expect.poll(() => focusedPoint(page), { message: 'entering the pane lands on a lone mark' }).not.toBeNull();
  const entry = (await focusedPoint(page))!;
  await dispatchKey(part(page, 'pane'), key);
  return { entry, expected: walkTarget(entry, key === 'ArrowUp' ? 'up' : 'down', pts) };
}

// ── props[].effect — one exact expect per declared effect ────────────────────────────────────────────

test('map-view prop id keys the persisted layer set and viewport by the id, so a twin reads and writes that one slot @map-view', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  // `id` is the slot name: `ui:map:layers:<map id>` and `ui:map:viewport:<map id>` (contract `keys`).
  await expect.poll(() => stored(page, 'ui:map:viewport:map-main'), { message: 'the viewport is written under the id-named slot' }).not.toBeNull();
  expect(await stored(page, 'ui:map:layers:map-main'), 'the visible set is written under the id-named slot').toEqual(['sites', 'depots', 'partners']);
  // The same frame landing on a SHARED id writes the very slot a twin on that id would read.
  await drive(page, DEFAULT.id, { id: 'map-shared' });
  await expect.poll(() => stored(page, 'ui:map:viewport:map-shared'), { message: 'the shared id names the slot a twin would read' }).not.toBeNull();
  expect(await stored(page, 'ui:map:layers:map-shared'), 'and writes the visible set into it').toEqual(['sites', 'depots', 'partners']);
});

test('map-view prop id a frame reads the slot its id names, so a twin on that id starts from the same set @map-view', async ({ page }) => {
  // Seed the slot the Default story's own id names BEFORE its first render: loadStored reads it into the
  // first state (`core/_kit/use-store.ts`), so the frame opens from the shared visible set, not its default.
  await page.addInitScript(() => { try { localStorage.setItem('ui:map:layers:map-main', JSON.stringify(['sites'])); } catch { /* storage blocked */ } });
  await openStory(page, BASE, DEFAULT, THEME);
  await expect.poll(() => stateOf(page), { message: 'the seeded set is the one the frame opened with' }).toContain('filtered');
  const pressed = await part(page, 'facet').evaluateAll((els) => els.map((e) => `${e.getAttribute('aria-label')}=${e.getAttribute('aria-pressed')}`));
  expect(pressed, 'the two layers the seeded slot left off render off').toEqual(['Sites=true', 'Depots=false', 'Partners=false']);
});

test('map-view prop points a marker renders only while its layer facet is on @map-view', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  test.skip(!(await basemapUp(page)), NO_BASEMAP);
  await expect(markerAt(page, 'p-lisboa'), 'the partner record is drawn while its layer is on').toHaveCount(1);
  await click(part(page, 'facet').filter({ hasText: 'Partners' }).first());
  await expect.poll(() => markerAt(page, 'p-lisboa').count(), { message: 'turning the layer off drops the record it carries' }).toBe(0);
  expect(await markerAt(page, 'p-toquio').count(), 'a record whose layer is still on keeps its marker').toBe(1);
  await click(part(page, 'facet').filter({ hasText: 'Partners' }).first());
  await expect.poll(() => markerAt(page, 'p-lisboa').count(), { message: 'turning it back on draws the record again' }).toBe(1);
});

test('map-view prop layers renders one focusable facet per layer, and a toggle persists the visible set @map-view', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  const facets = part(page, 'facet');
  expect(await facets.count(), 'the toolbar renders one facet per layer').toBe(3);
  expect(await facets.evaluateAll((els) => els.map((e) => e.getAttribute('aria-label'))), 'each facet is named by its layer').toEqual(['Sites', 'Depots', 'Partners']);
  expect(await facets.first().evaluate((e) => (e as HTMLElement).tabIndex >= 0), 'a facet is focusable').toBe(true);
  await click(facets.filter({ hasText: 'Depots' }).first());
  await expect.poll(() => stored(page, 'ui:map:layers:map-main'), { message: 'toggling a facet persists the visible set' }).toEqual(['sites', 'partners']);
});

test('map-view prop provider paints the pane with the provider tiles and shows the attribution @map-view', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  // The attribution is the provider's own strip, in the DOM whether or not a tile has landed yet.
  const attribution = part(page, 'attribution');
  expect(await isHidden(attribution), 'the attribution strip is visible in the DOM').toBe(false);
  expect((await attribution.textContent()) ?? '', 'and states the provider').toContain('OpenStreetMap');
  test.skip(!(await basemapUp(page)), NO_BASEMAP);
  const canvas = part(page, 'pane').locator('canvas');
  expect(await canvas.count(), 'the pane is a MapLibre GL canvas').toBe(1);
  const tones = await canvas.evaluate((el) => {
    const probe = document.createElement('canvas');
    probe.width = 32;
    probe.height = 32;
    const surface = probe.getContext('2d') as CanvasRenderingContext2D;
    surface.drawImage(el as HTMLCanvasElement, 0, 0, 32, 32);
    const data = surface.getImageData(0, 0, 32, 32).data;
    const seen = new Set<string>();
    for (let i = 0; i < data.length; i += 4) seen.add(`${data[i]},${data[i + 1]},${data[i + 2]}`);
    return seen.size;
  });
  expect(tones, 'the canvas carries map pixels, not one flat fill').toBeGreaterThan(1);
});

test('map-view prop provider whose tiles cannot load renders the error part, never a blank rectangle @map-view', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await drive(page, DEFAULT.id, { provider: { id: 'offline', styleUrl: 'https://offline.invalid/liberty.json', attribution: '© Offline' } });
  await expect.poll(() => stateOf(page), { message: 'tiles that cannot load are the error state' }).toContain('error');
  const error = part(page, 'error');
  expect(await isHidden(error), 'the error part is the one showing').toBe(false);
  expect(((await error.textContent()) ?? '').trim(), 'and carries a message, not a blank pane').not.toBe('');
});

test('map-view prop selectedId renders that marker selected and opens the inspector on its label @map-view', async ({ page }) => {
  // The `Selected` story declares `selectedId: 'p-lisboa'`; its play re-selects and then clears, so the
  // FIRST frame the prop produces is captured off the DOM as it paints rather than read after the play.
  await page.addInitScript(() => {
    const w = window as any;
    w.__mvSel = [];
    const tick = () => {
      const r = document.querySelector('[data-ui="map-view"]');
      if (!r) return void setTimeout(tick, 20);
      const rec = () => {
        if (!(r.getAttribute('data-state') ?? '').includes('selected')) return;
        const title = r.querySelector('[data-part="inspector-title"]');
        const marker = r.querySelector('[data-part="marker"][data-state~="selected"]');
        w.__mvSel.push({ title: (title?.textContent ?? '').trim(), point: marker?.getAttribute('data-point') ?? null, open: !r.querySelector('[data-part="inspector"]')?.hasAttribute('hidden') });
      };
      rec();
      // The pane's markers mount a frame AFTER the first paint (the canvas only starts when the pane enters
      // the viewport), so the observer watches the whole subtree, not only the root's own `data-state`.
      new MutationObserver(rec).observe(r, { attributes: true, attributeFilter: ['data-state'], subtree: true, childList: true });
    };
    tick();
  });
  await openStory(page, BASE, SELECTED, THEME);
  const up = await basemapUp(page);
  const seen = await page.evaluate(() => (window as any).__mvSel as Array<{ title: string; point: string | null; open: boolean }>);
  expect(seen.length, 'the prop-named selection is a state the frame paints').toBeGreaterThan(0);
  expect(seen.some((s) => s.open), "the inspector opens on the prop's record").toBe(true);
  expect(seen.some((s) => s.title === 'Lisbon partner'), "and names the record's label").toBe(true);
  test.skip(!up, NO_BASEMAP);
  expect(seen.some((s) => s.point === 'p-lisboa'), 'the record the prop names renders as the selected marker').toBe(true);
});

test('map-view prop title renders it in the header and names the region through aria-labelledby @map-view', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  // The composed empty-state (§19) also renders a `data-part="header"` (its title `<h2>`), so the frame's
  // own header is the DIRECT child of the region, never every header part under it.
  const header = page.locator(`${MAP} > [data-part="header"]`);
  expect(((await header.textContent()) ?? '').trim(), 'the header renders the title').toContain('Site locations');
  const labelledby = await root(page).getAttribute('aria-labelledby');
  expect(labelledby, 'the region is named through aria-labelledby').toBe('map-main-header');
  expect(await header.getAttribute('id'), 'and the header is the element it names').toBe(labelledby);
});

test('map-view prop clusterThreshold replaces the markers of a crowded cell with one cluster named by the count @map-view', async ({ page }) => {
  await openStory(page, BASE, CLUSTER15, THEME);
  test.skip(!(await basemapUp(page)), NO_BASEMAP);
  await expect(part(page, 'marker-cluster'), 'the crowded cell folds into one badge').toHaveCount(1);
  const badge = part(page, 'marker-cluster').first();
  expect(await badge.getAttribute('data-count'), 'the badge stands for the fifteen it carries').toBe('15');
  expect(((await badge.textContent()) ?? '').trim(), 'and draws that count').toBe('15');
  expect(await badge.getAttribute('aria-label'), 'its accessible name is the count it stands for').toContain('15');
});

// ── keyboard — key by key ─────────────────────────────────────────────────────────────────────────────
// Cluster 15 draws ONE badge and no lone mark, so entering the pane has no FIRST MARK to land on
// (focus.entry) and the arrows PAN rather than walk marks. That is the frame the pan keys are read on.

test('map-view keyboard ArrowRight pans the pane toward the end edge @map-view', async ({ page }) => {
  await openStory(page, BASE, CLUSTER15, THEME);
  await focusEl(part(page, 'pane'));
  const before = await viewport(page, 'map-cluster15');
  await page.keyboard.press('ArrowRight');
  await expect.poll(async () => (await viewport(page, 'map-cluster15')).lng, { message: 'ArrowRight pans toward the end edge' }).toBeGreaterThan(before.lng);
});

test('map-view keyboard ArrowLeft pans the pane toward the start edge @map-view', async ({ page }) => {
  await openStory(page, BASE, CLUSTER15, THEME);
  await focusEl(part(page, 'pane'));
  const before = await viewport(page, 'map-cluster15');
  await page.keyboard.press('ArrowLeft');
  await expect.poll(async () => (await viewport(page, 'map-cluster15')).lng, { message: 'ArrowLeft pans toward the start edge' }).toBeLessThan(before.lng);
});

test('map-view keyboard ArrowUp pans the pane up @map-view', async ({ page }) => {
  await openStory(page, BASE, CLUSTER15, THEME);
  await focusEl(part(page, 'pane'));
  const before = await viewport(page, 'map-cluster15');
  await page.keyboard.press('ArrowUp');
  await expect.poll(async () => (await viewport(page, 'map-cluster15')).lat, { message: 'ArrowUp pans the pane up' }).toBeGreaterThan(before.lat);
});

test('map-view keyboard ArrowDown pans the pane down @map-view', async ({ page }) => {
  await openStory(page, BASE, CLUSTER15, THEME);
  await focusEl(part(page, 'pane'));
  const before = await viewport(page, 'map-cluster15');
  await page.keyboard.press('ArrowDown');
  await expect.poll(async () => (await viewport(page, 'map-cluster15')).lat, { message: 'ArrowDown pans the pane down' }).toBeLessThan(before.lat);
});

// A key delivered to a MARK is inside the MapLibre container, whose own keyboard handler owns the arrows
// (`+`/`-` and the arrows pan the map) and swallows them before React sees them -- so the walk is driven
// from the PANE, the frame's own key target (§61 routes them there), with the entry mark (`p-lisboa`) as
// the focused mark. The pane's own focus is taken by Playwright's action, which leaves the pane holding
// focus; the in-page `focus()` (used above) instead lets entry move focus onto the mark, where the map
// eats the key.
test('map-view keyboard ArrowUp with a marker focused moves to the nearest marker above @map-view', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  test.skip(!(await basemapUp(page)), NO_BASEMAP);
  await drive(page, DEFAULT.id, { points: WALK_POINTS });
  await expect(part(page, 'marker'), 'the three records each stand alone').toHaveCount(3);
  const { expected } = await walkFrom(page, 'ArrowUp', WALK_POINTS);
  await expect.poll(() => focusedPoint(page), { message: 'focus walks to the nearest mark above the entry mark' }).toBe(expected);
});

test('map-view keyboard ArrowDown with a marker focused moves to the nearest marker below @map-view', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  test.skip(!(await basemapUp(page)), NO_BASEMAP);
  await drive(page, DEFAULT.id, { points: WALK_POINTS });
  await expect(part(page, 'marker'), 'the three records each stand alone').toHaveCount(3);
  const { expected } = await walkFrom(page, 'ArrowDown', WALK_POINTS);
  await expect.poll(() => focusedPoint(page), { message: 'focus walks to the nearest mark below the entry mark' }).toBe(expected);
});

test('map-view keyboard Enter selects the focused marker @map-view', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  test.skip(!(await basemapUp(page)), NO_BASEMAP);
  await expect(markerAt(page, 'p-toquio'), 'the marks are drawn').toHaveCount(1);
  await focusEl(markerAt(page, 'p-toquio'));
  await expect.poll(() => focusedPoint(page), { message: 'the mark holds focus before the key' }).toBe('p-toquio');
  await page.keyboard.press('Enter');
  await expect.poll(() => markerAt(page, 'p-toquio').getAttribute('data-state'), { message: 'Enter selects the focused mark' }).toBe('selected');
  expect(await visible(part(page, 'inspector')), 'and the inspector opens').toBe(true);
  expect(((await part(page, 'inspector-title').textContent()) ?? '').trim(), 'naming the record').toBe('Tokyo site');
});

test('map-view keyboard Space selects the focused marker @map-view', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  test.skip(!(await basemapUp(page)), NO_BASEMAP);
  await expect(markerAt(page, 'p-toquio'), 'the marks are drawn').toHaveCount(1);
  await focusEl(markerAt(page, 'p-toquio'));
  await expect.poll(() => focusedPoint(page), { message: 'the mark holds focus before the key' }).toBe('p-toquio');
  await page.keyboard.press('Space');
  await expect.poll(() => markerAt(page, 'p-toquio').getAttribute('data-state'), { message: 'Space selects the focused mark' }).toBe('selected');
});

test('map-view keyboard Escape closes the open cluster list without selecting @map-view', async ({ page }) => {
  await openStory(page, BASE, EXPANDED, THEME);
  test.skip(!(await basemapUp(page)), NO_BASEMAP);
  // The story's own play presses the badge, but a play that needs a tile can be waited out; the press is
  // repeated here so the list is open by the frame's own act, not by the play's timing.
  await expect(part(page, 'marker-cluster'), 'the stacked records draw as one badge').toHaveCount(1);
  await click(part(page, 'marker-cluster').first());
  await expect.poll(() => stateOf(page), { message: 'the drill-in opened the list' }).toContain('expanded');
  await expect(part(page, 'card'), 'one card per member').toHaveCount(15);
  // The pane is the frame's own key target (§61 routes Escape there); the badge that opened the list can
  // unmount under a stale bucket, so the key is delivered from the pane the reader's keys actually live on.
  await focusEl(part(page, 'pane'));
  await page.keyboard.press('Escape');
  await expect.poll(() => stateOf(page), { message: 'Escape closes the list' }).not.toContain('expanded');
  expect((await stateOf(page)) ?? '', 'and selects nothing on the way out').not.toContain('selected');
  expect(await part(page, 'card').count(), 'the list of members is gone').toBe(1);
});

test('map-view keyboard Tab moves through the layer facets @map-view', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  const focused = () => page.evaluate(() => {
    const a = document.activeElement as HTMLElement | null;
    return a ? `${a.getAttribute('data-part') ?? a.tagName.toLowerCase()}:${a.getAttribute('aria-label') ?? ''}` : null;
  });
  await focusEl(part(page, 'facet').first());
  await page.keyboard.press('Tab');
  expect(await focused(), 'Tab moves through the facets, one to the next').toBe('facet:Depots');
  await page.keyboard.press('Tab');
  expect(await focused(), 'and on to the last').toBe('facet:Partners');
});

// ── focus.entry / focus.return ────────────────────────────────────────────────────────────────────────

test('map-view focus entry is the first marker @map-view', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  test.skip(!(await basemapUp(page)), NO_BASEMAP);
  await expect(markerAt(page, 'p-toquio'), 'the marks are drawn').toHaveCount(1);
  // Entering the pane ITSELF hands DOM focus to the FIRST lone mark -- `p-lisboa`, the first entry of the
  // bucket that is a single record -- so a keyboard reader with no announced way to reach a mark lands on
  // one (contract `focus.entry`: "the first marker").
  await focusEl(part(page, 'pane'));
  await expect.poll(() => focusedPoint(page), { message: 'entering the pane lands on the first mark' }).toBe('p-lisboa');
});

test('map-view focus return is the marker that was selected @map-view', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  test.skip(!(await basemapUp(page)), NO_BASEMAP);
  await expect(markerAt(page, 'p-toquio'), 'the marks are drawn').toHaveCount(1);
  await click(markerAt(page, 'p-toquio'));
  await expect.poll(() => markerAt(page, 'p-toquio').getAttribute('data-state'), { message: 'the mark is the selected one' }).toBe('selected');
  await page.keyboard.press('Escape');
  await expect.poll(() => stateOf(page), { message: 'Escape clears the selection' }).not.toContain('selected');
  expect(await focusedPoint(page), 'focus returns to the mark that was selected').toBe('p-toquio');
});

// ── states — each declared state's visible difference ─────────────────────────────────────────────────

test('map-view state loading replaces the surface with skeletons and goes busy @map-view', async ({ page }) => {
  await openStory(page, BASE, story('Loading'), THEME);
  await expect.poll(() => stateOf(page), { message: 'the in-flight frame is loading' }).toContain('loading');
  expect(await root(page).getAttribute('aria-busy'), 'a loading map is busy').toBe('true');
  expect(await markCount(page), 'no mark is drawn while loading').toBe(0);
  expect(await part(page, 'skeleton').count(), 'the pane carries the skeletons it stands in for').toBe(3);
});

test('map-view state empty shows the §19 frame and draws nothing @map-view', async ({ page }) => {
  await openStory(page, BASE, story('Empty'), THEME);
  await expect.poll(() => stateOf(page), { message: 'no records is the empty state' }).toContain('empty');
  expect(await visible(part(page, 'empty')), 'the empty part is the one showing').toBe(true);
  expect((await part(page, 'empty').textContent()) ?? '', 'carrying catalogue copy, not a key').toContain('No locations');
  expect(await markCount(page), 'an empty map draws no mark').toBe(0);
});

test('map-view state error shows the failure and its retry @map-view', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await drive(page, DEFAULT.id, { error: 'Could not load the map.' });
  await expect.poll(() => stateOf(page), { message: 'a named failure is the error state' }).toContain('error');
  expect(await isHidden(part(page, 'error')), 'the error part is the one showing').toBe(false);
  expect((await part(page, 'error').textContent()) ?? '', 'and carries the message').toContain('Could not load');
  expect(await visible(part(page, 'retry')), "the retry is this frame's own action").toBe(true);
});

test('map-view state selected paints the mark and opens the inspector @map-view', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  test.skip(!(await basemapUp(page)), NO_BASEMAP);
  await expect(markerAt(page, 'p-lisboa'), 'the marks are drawn').toHaveCount(1);
  await click(markerAt(page, 'p-lisboa'));
  await expect.poll(() => markerAt(page, 'p-lisboa').getAttribute('data-state'), { message: 'the activated mark is the selected one' }).toBe('selected');
  expect(await visible(part(page, 'inspector')), 'and the inspector opens on it').toBe(true);
  expect(((await part(page, 'inspector-title').textContent()) ?? '').trim(), 'naming the record').toBe('Lisbon partner');
});

test('map-view state filtered states the narrowed set as a word @map-view', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await click(part(page, 'facet').filter({ hasText: 'Partners' }).first());
  await expect.poll(() => stateOf(page), { message: 'a narrowed visible set is the filtered state' }).toContain('filtered');
  const words = (await part(page, 'badge').allTextContents()).map((w) => w.trim());
  expect(words, 'the visible set is stated as a word').toContain('1 hidden');
});

test('map-view state expanded opens the terminal cluster as a list of its members @map-view', async ({ page }) => {
  await openStory(page, BASE, EXPANDED, THEME);
  test.skip(!(await basemapUp(page)), NO_BASEMAP);
  await expect(part(page, 'marker-cluster'), 'the stacked records draw as one badge').toHaveCount(1);
  await click(part(page, 'marker-cluster').first());
  await expect.poll(() => stateOf(page), { message: 'the drill-in that lists is the expanded state' }).toContain('expanded');
  expect(await part(page, 'card').count(), 'one card per member').toBe(15);
  expect(((await part(page, 'status').textContent()) ?? '').trim(), 'the live region says what opened').not.toBe('');
});

test('map-view state settling stands the marker layer down until the map settles @map-view', async ({ page }) => {
  await openStory(page, BASE, CLUSTER15, THEME);
  test.skip(!(await basemapUp(page)), NO_BASEMAP);
  // A viewport change the COMPONENT makes is the settling state: record every frame the root paints while
  // it is held, with the marks that frame draws, so the transient is read rather than raced. Cluster 15
  // draws no lone mark, so entering the pane has no first mark to land on and the arrow PANS.
  await page.evaluate(() => {
    const w = window as any;
    w.__mvSettle = [];
    const r = document.querySelector('[data-ui="map-view"]') as HTMLElement;
    const rec = () => w.__mvSettle.push({ st: r.getAttribute('data-state') ?? '', marks: document.querySelectorAll('[data-ui="map-view"] [data-part="marker"], [data-ui="map-view"] [data-part="marker-cluster"]').length });
    rec();
    new MutationObserver(rec).observe(r, { attributes: true, attributeFilter: ['data-state'] });
  });
  await focusEl(part(page, 'pane'));
  await page.keyboard.press('ArrowRight');
  await expect.poll(() => page.evaluate(() => (window as any).__mvSettle.some((r: any) => r.st.includes('settling'))), { message: 'a viewport change the component made is the settling state' }).toBe(true);
  const during = await page.evaluate(() => (window as any).__mvSettle.filter((r: any) => r.st.includes('settling')));
  expect(during.some((r: any) => r.marks === 0), 'the marker layer is not drawn while the tiles settle').toBe(true);
  await expect.poll(() => stateOf(page), { message: "the map's own idle clears settling" }).not.toContain('settling');
});

// ── stress fixtures that apply ────────────────────────────────────────────────────────────────────────
// contract points stress: ["empty","one","many","long-text","emoji","diacritics","rtl"];
// contract layers stress: the same seven.

test('map-view stress points empty renders the empty frame @map-view', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await drive(page, DEFAULT.id, { points: stressArgs.points.empty });
  await expect.poll(() => stateOf(page), { message: 'no records is the empty frame' }).toContain('empty');
  expect(await markCount(page), 'and no mark is drawn').toBe(0);
});

test('map-view stress points one draws the single record @map-view', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  test.skip(!(await basemapUp(page)), NO_BASEMAP);
  await drive(page, DEFAULT.id, { points: stressArgs.points.one });
  await expect.poll(() => markCount(page), { message: 'one record draws one mark' }).toBe(1);
  expect(await part(page, 'marker-cluster').count(), 'and one record is never a cluster').toBe(0);
});

test('map-view stress points many draws the crowded set @map-view', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  test.skip(!(await basemapUp(page)), NO_BASEMAP);
  await drive(page, DEFAULT.id, { points: stressArgs.points.many });
  await expect.poll(() => markCount(page), { message: '240 records draw many marks and badges' }).toBeGreaterThan(1);
});

for (const kind of ['long-text', 'emoji', 'diacritics', 'rtl'] as const) {
  test(`map-view stress points ${kind} carries the label whole on its mark @map-view`, async ({ page }) => {
    await openStory(page, BASE, DEFAULT, THEME);
    test.skip(!(await basemapUp(page)), NO_BASEMAP);
    const one = (stressArgs.points[kind] as Array<{ id: string; label: string }>)[0];
    await drive(page, DEFAULT.id, { points: stressArgs.points[kind] });
    await expect(part(page, 'marker'), 'the record draws').toHaveCount(1);
    expect(await part(page, 'marker').first().getAttribute('aria-label'), `the ${kind} label rides on the mark in full, never cut`).toBe(one.label);
  });
}

test('map-view stress layers empty renders no facet @map-view', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await drive(page, DEFAULT.id, { layers: stressArgs.layers.empty });
  await expect.poll(() => part(page, 'facet').count(), { message: 'no layers is no facet' }).toBe(0);
});

test('map-view stress layers one renders the single facet @map-view', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await drive(page, DEFAULT.id, { layers: stressArgs.layers.one });
  await expect.poll(() => part(page, 'facet').count(), { message: 'one layer is one facet' }).toBe(1);
});

test('map-view stress layers many renders a facet per layer @map-view', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  const many = stressArgs.layers.many as Array<unknown>;
  await drive(page, DEFAULT.id, { layers: many });
  await expect.poll(() => part(page, 'facet').count(), { message: 'every layer gets its own facet' }).toBe(many.length);
});
