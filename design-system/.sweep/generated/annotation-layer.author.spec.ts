// Author spec for the "annotation-layer" entry (§62). The generated annotation-layer.spec.ts carries the
// generic layers (frame, text, sizing, contrast, motion, gestures); THIS file adds what only the contract's
// prose can say -- each props[].effect, the keyboard map, focus.entry/focus.return, each declared state's
// visible difference and the stress fixtures. Every title carries `@annotation-layer`, so `--grep
// @annotation-layer` selects exactly this file (the generated titles carry the story id, which has no dash).
//
// Storybook has NO actions addon, so a routed event would be observed by installing the callback as an
// argument; this component's declared events are covered by the generated spec, so nothing here needs it.
import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { openStory, storyArgs, setArgs, remount, type Entry } from '../harness/story';
import { stressArgs } from '../../annotation-layer/AnnotationLayer.fixtures';

const BASE = process.env.SB_URL ?? 'http://127.0.0.1:6006';
// One Storybook is shared by every scoped run on this machine, so an interaction can lose the race for it
// and stall on a frame that a moment later is fine. Retry the whole test; a real defect fails on every attempt.
test.describe.configure({ retries: 3 });
const INDEX = JSON.parse(readFileSync(process.env.SB_INDEX ?? 'storybook-static/index.json', 'utf8'));
const THEME = 'light';

const STORIES: Entry[] = (Object.values(INDEX.entries) as Entry[])
  .filter((e) => e.type === 'story' && e.title.endsWith('/AnnotationLayer'));
const story = (name: string): Entry => {
  const e = STORIES.find((s) => s.name === name);
  if (!e) throw new Error(`the AnnotationLayer group has no "${name}" story`);
  return e;
};

const DEFAULT = story('Default');
const SELECTED = story('Selected');
const READ_ONLY = story('Read Only');
const RESOLVED = story('Resolved');
const UNREAD = story('Unread');
const STALE = story('Stale');

/** The layer root. `data-part` names collide with the composed Button (`root`/`label`/`icon`), so every
 *  query is scoped to THIS component's `data-ui`. */
const ROOT = '[data-ui="annotation-layer"]';
const part = (name: string) => `${ROOT} [data-part="${name}"]`;
const rootOf = (page: Page) => page.locator(ROOT).first();
const partOf = (page: Page, name: string) => page.locator(part(name)).first();
const markerOf = (page: Page, id: string) => page.locator(`${ROOT} [data-marker-id="${id}"]`);
const button = (page: Page, label: string) => page.locator(`${ROOT} button[aria-label="${label}"]`);
/** The `data-part` of whatever currently holds focus -- the ONE reading focus.entry/return need. */
const active = (page: Page) => page.evaluate(() => (document.activeElement as HTMLElement | null)?.closest('[data-part]')?.getAttribute('data-part') ?? null);
/** The `data-marker-id` of whatever currently holds focus. */
const activeMarker = (page: Page) => page.evaluate(() => (document.activeElement as HTMLElement | null)?.closest('[data-marker-id]')?.getAttribute('data-marker-id') ?? null);
/** A declared token resolved through its OWN declaration, never a literal. */
const tokenValue = (page: Page, token: string) =>
  page.evaluate((t) => {
    const probe = document.createElement('span');
    probe.style.backgroundColor = `var(--${t})`;
    document.body.append(probe);
    const v = getComputedStyle(probe).backgroundColor;
    probe.remove();
    return v;
  }, token);

/**
 * Open the entry, retrying the LOAD only. One Storybook is shared by every scoped run on this machine, so
 * a concurrent runner can starve a navigation -- the canvas or the theme attribute stays unset past the
 * prepare budget. That is the load's problem, never an assertion's; a real defect fails on every attempt.
 */
async function open(page: Page, e: Entry, theme = THEME) {
  let last: unknown;
  for (let attempt = 1; attempt <= 8; attempt++) {
    try { await openStory(page, BASE, e, theme); return; }
    catch (err) { last = err; await page.waitForTimeout(400); }
  }
  throw last;
}

// ── props[].effect — one exact expect per declared effect ────────────────────────────────────────────

test('annotation-layer prop src renders the document and lays the anchored annotations over it @annotation-layer', async ({ page }) => {
  // when "src is reachable": the composed preview renders the document (pages with text) and the pane lays
  // a marker over each anchor, inside the page it is anchored to.
  await open(page, DEFAULT);
  const seen = await rootOf(page).evaluate((el) => {
    const pages = Array.from(el.querySelectorAll('[data-page]'));
    return {
      pages: pages.length,
      pagesHaveText: pages.every((p) => (p.querySelector('span')?.textContent ?? '').length > 0),
      overlaid: el.querySelectorAll('[data-page] [data-marker-id]').length,
    };
  });
  expect(seen, 'the document renders and the pane lays the anchored annotations over it').toEqual({ pages: 2, pagesHaveText: true, overlaid: 4 });
});

test('annotation-layer prop annotations renders a quote-absent one stale at its last rect, never dropped @annotation-layer', async ({ page }) => {
  // when "an annotation's anchor quote is absent from the rendered document": the Stale frame moves a1's
  // quote off its page.
  await open(page, STALE);
  const seen = await markerOf(page, 'a1').evaluate((el) => ({
    stale: (el.getAttribute('data-state') ?? '').includes('stale'),
    rect: el.getAttribute('data-rect'),
  }));
  expect(seen, 'a quote that has moved keeps its marker, at its last known rectangle').toEqual({ stale: true, rect: '40,24,24,16' });
});

test('annotation-layer prop selectedId renders it selected, opens the inspector on it and clears its unread @annotation-layer', async ({ page }) => {
  // when "selectedId names an annotation": the Selected frame opens on a1, which carries unread data.
  await open(page, SELECTED);
  const seen = await rootOf(page).evaluate((el) => {
    const m = el.querySelector('[data-marker-id="a1"]');
    const state = m?.getAttribute('data-state') ?? '';
    return {
      selected: state.includes('selected'),
      unread: state.includes('unread'),
      open: (el.querySelector('[data-part="inspector"]') as HTMLElement | null)?.hidden === false,
    };
  });
  expect(seen, 'the named annotation is selected, its inspector open and its unread mark cleared').toEqual({ selected: true, unread: false, open: true });
});

test('annotation-layer prop readOnly removes the create control and marker drag and renders every annotation read-only @annotation-layer', async ({ page }) => {
  // when "readOnly is true".
  await open(page, READ_ONLY);
  const seen = await rootOf(page).evaluate((el) => {
    const markers = Array.from(el.querySelectorAll('[data-marker-id]'));
    return {
      create: el.querySelectorAll('button[aria-label="Add annotation"]').length,
      drags: markers.filter((m) => m.getAttribute('draggable') !== null).length,
      readOnly: markers.length > 0 && markers.every((m) => (m.getAttribute('data-state') ?? '').includes('read-only')),
    };
  });
  expect(seen, 'the create control and the marker drag are absent, and every annotation reads read-only').toEqual({ create: 0, drags: 0, readOnly: true });
});

test('annotation-layer prop showResolved=false hides resolved annotations while the badge still counts them @annotation-layer', async ({ page }) => {
  // when "showResolved is false": the Default frame carries one resolved anchor (a4). The prop seeds the
  // store's showResolved at mount, so the frame is remounted to open on it.
  await open(page, DEFAULT);
  await setArgs(page, DEFAULT.id, { showResolved: false });
  await remount(page, DEFAULT.id);
  const seen = await rootOf(page).evaluate((el) => ({
    resolved: el.querySelectorAll('[data-marker-id][data-state~="resolved"]').length,
    badge: (el.querySelector('[data-part="badge"]')?.textContent ?? '').trim(),
  }));
  expect(seen, 'the resolved anchor leaves the pane and the toolbar badge still counts every annotation').toEqual({ resolved: 0, badge: '4 annotations' });
});

test('annotation-layer prop id keys the persisted resolved-visibility value the layer reads @annotation-layer', async ({ page }) => {
  // when "two views share id": both resolve the SAME storage key, so a value stored under this id's key is
  // the value this layer reads. The write half is unreachable (this binding never calls persist.save), so
  // only the read is asserted here.
  await page.addInitScript(() => {
    try { localStorage.setItem('ui:annotation:showResolved:anno-default', JSON.stringify(false)); } catch { /* storage blocked */ }
  });
  await open(page, DEFAULT);
  expect(
    await page.locator(`${ROOT} [data-marker-id][data-state~="resolved"]`).count(),
    'the id-derived key is the resolved-visibility value this layer read',
  ).toBe(0);
});

test('annotation-layer prop pages renders an annotation whose page is absent stale, not drawn on a page @annotation-layer', async ({ page }) => {
  // when "pages is set and an annotation's anchor names a page absent from it": drop the document to its
  // first page so a4 (page 2) has no page to be drawn on.
  await open(page, DEFAULT);
  const args = await storyArgs(page, DEFAULT.id);
  await setArgs(page, DEFAULT.id, { pages: (args.pages as string[]).slice(0, 1) });
  expect(
    await markerOf(page, 'a4').getAttribute('data-state'),
    'an anchor whose page is absent renders the stale state instead of being drawn on a page',
  ).toContain('stale');
});

// ── keyboard — key by key ─────────────────────────────────────────────────────────────────────────────

test('annotation-layer keyboard Tab moves into the pane and through the markers in document order @annotation-layer', async ({ page }) => {
  await open(page, DEFAULT);
  await partOf(page, 'pane').focus();
  const ids: (string | null)[] = [];
  for (let i = 0; i < 4; i++) { await page.keyboard.press('Tab'); ids.push(await activeMarker(page)); }
  expect(ids, 'Tab walks the markers in document order').toEqual(['a1', 'a2', 'a3', 'a4']);
});

test('annotation-layer keyboard Enter opens the focused marker inspector @annotation-layer', async ({ page }) => {
  await open(page, DEFAULT);
  await markerOf(page, 'a2').focus();
  await page.keyboard.press('Enter');
  const seen = await rootOf(page).evaluate((el) => ({
    open: (el.querySelector('[data-part="inspector"]') as HTMLElement | null)?.hidden === false,
    selected: (el.querySelector('[data-marker-id="a2"]')?.getAttribute('data-state') ?? '').includes('selected'),
  }));
  expect(seen, 'Enter opens the inspector on the focused marker').toEqual({ open: true, selected: true });
});

test('annotation-layer keyboard Space opens the focused marker inspector @annotation-layer', async ({ page }) => {
  await open(page, DEFAULT);
  await markerOf(page, 'a3').focus();
  await page.keyboard.press('Space');
  const seen = await rootOf(page).evaluate((el) => ({
    open: (el.querySelector('[data-part="inspector"]') as HTMLElement | null)?.hidden === false,
    selected: (el.querySelector('[data-marker-id="a3"]')?.getAttribute('data-state') ?? '').includes('selected'),
  }));
  expect(seen, 'Space opens the inspector on the focused marker').toEqual({ open: true, selected: true });
});

test('annotation-layer keyboard Escape closes the inspector and returns focus to the marker that opened it @annotation-layer', async ({ page }) => {
  await open(page, DEFAULT);
  await markerOf(page, 'a1').click();
  await expect.poll(async () => (await rootOf(page).evaluate((el) => (el.querySelector('[data-part="inspector"]') as HTMLElement | null)?.hidden)), 'the inspector opened').toBe(false);
  await page.keyboard.press('Escape');
  await expect.poll(
    async () => rootOf(page).evaluate((el) => ({
      hidden: (el.querySelector('[data-part="inspector"]') as HTMLElement | null)?.hidden === true,
      focus: (document.activeElement as HTMLElement | null)?.closest('[data-marker-id]')?.getAttribute('data-marker-id') ?? null,
    })),
    'Escape closes the inspector and returns focus to the marker that opened it',
  ).toEqual({ hidden: true, focus: 'a1' });
});

test('annotation-layer keyboard ArrowDown moves to the next annotation on the page @annotation-layer', async ({ page }) => {
  await open(page, DEFAULT);
  await markerOf(page, 'a2').click();
  await page.keyboard.press('ArrowDown');
  await expect.poll(
    () => page.evaluate(() => document.querySelector('[data-ui="annotation-layer"] [data-marker-id][data-state~="selected"]')?.getAttribute('data-marker-id') ?? null),
    'ArrowDown steps the selection to the next annotation',
  ).toBe('a3');
});

test('annotation-layer keyboard ArrowUp moves to the previous annotation on the page @annotation-layer', async ({ page }) => {
  await open(page, DEFAULT);
  await markerOf(page, 'a3').click();
  await page.keyboard.press('ArrowUp');
  await expect.poll(
    () => page.evaluate(() => document.querySelector('[data-ui="annotation-layer"] [data-marker-id][data-state~="selected"]')?.getAttribute('data-marker-id') ?? null),
    'ArrowUp steps the selection back to the previous annotation',
  ).toBe('a2');
});

// ── focus.entry and focus.return ─────────────────────────────────────────────────────────────────────

test('annotation-layer focus.entry moves to the composer in the inspector when an annotation is created @annotation-layer', async ({ page }) => {
  await open(page, DEFAULT);
  await button(page, 'Add annotation').click();
  await partOf(page, 'pane').focus();
  await page.keyboard.press('Enter');
  await expect.poll(() => active(page), 'a created annotation puts the focus on the inspector composer').toBe('draft-control');
});

test('annotation-layer focus.entry moves to the inspector first control otherwise @annotation-layer', async ({ page }) => {
  await open(page, DEFAULT);
  await markerOf(page, 'a1').click();
  await expect.poll(() => active(page), 'opening an anchor otherwise puts the focus on the inspector first control').toBe('annotation');
});

test('annotation-layer focus.return hands focus back to the marker that opened the inspector @annotation-layer', async ({ page }) => {
  await open(page, DEFAULT);
  await markerOf(page, 'a2').click();
  await page.keyboard.press('Escape');
  await expect.poll(() => activeMarker(page), 'the caret returns to the marker that opened the inspector').toBe('a2');
});

// ── states — each declared state's visible difference ────────────────────────────────────────────────

test('annotation-layer state selected paints the selected surface on the open annotation row @annotation-layer', async ({ page }) => {
  await open(page, SELECTED);
  const rows = page.locator(`${ROOT} [data-part="annotation"]`);
  const selected = await rows.nth(0).evaluate((el) => getComputedStyle(el).backgroundColor);
  const rest = await rows.nth(1).evaluate((el) => getComputedStyle(el).backgroundColor);
  const token = await tokenValue(page, 'color-surface-selected');
  expect({ token: selected === token, different: selected !== rest }, 'the selected row paints the selected surface, visibly different from the resting row').toEqual({ token: true, different: true });
});

test('annotation-layer state draft shows the draft block with its commit and discard controls @annotation-layer', async ({ page }) => {
  await open(page, DEFAULT);
  await button(page, 'Add annotation').click();
  await partOf(page, 'pane').focus();
  await page.keyboard.press('Enter');
  await expect.poll(async () => (await rootOf(page).getAttribute('data-state') ?? '').includes('draft'), 'the drawn draft is on the root').toBe(true);
  const seen = await rootOf(page).evaluate((el) => ({
    commit: !!el.querySelector('button[aria-label="Save"]'),
    discard: !!el.querySelector('button[aria-label="Discard"]'),
  }));
  expect(seen, 'the draft block is visible with its commit and discard controls').toEqual({ commit: true, discard: true });
});

test('annotation-layer state read-only removes the create control from the frame @annotation-layer', async ({ page }) => {
  await open(page, READ_ONLY);
  const seen = await rootOf(page).evaluate((el) => ({
    readOnly: (el.getAttribute('data-state') ?? '').includes('read-only'),
    create: el.querySelectorAll('button[aria-label="Add annotation"]').length,
  }));
  expect(seen, 'the read-only state is on the root and the create control is gone').toEqual({ readOnly: true, create: 0 });
});

test('annotation-layer state resolved swaps the anchor glyph for the resolved one @annotation-layer', async ({ page }) => {
  await open(page, RESOLVED);
  const seen = await rootOf(page).evaluate((el) => {
    const resolved = el.querySelector('[data-marker-id][data-state~="resolved"]');
    const openM = el.querySelector('[data-marker-id]:not([data-state~="resolved"])');
    return { resolvedGlyph: !!resolved?.querySelector('svg'), openGlyph: !!openM?.querySelector('svg') };
  });
  expect(seen, 'a resolved anchor carries a glyph, an open one does not').toEqual({ resolvedGlyph: true, openGlyph: false });
});

test('annotation-layer state unread puts a shape on every unread marker @annotation-layer', async ({ page }) => {
  // The Unread frame's own play opens its first anchor (a1), which the store then keeps in `read`, so two
  // unread anchors are driven here instead -- the state this is about is the frame's, never the play's residue.
  await open(page, DEFAULT);
  const base = (await storyArgs(page, DEFAULT.id)).annotations as { id: string }[];
  await setArgs(page, DEFAULT.id, { annotations: base.map((a) => (a.id === 'a2' || a.id === 'a3' ? { ...a, unread: true } : a)) });
  const seen = await rootOf(page).evaluate((el) => {
    const unread = Array.from(el.querySelectorAll('[data-marker-id][data-state~="unread"]'));
    return { count: unread.length, shaped: unread.every((m) => !!m.querySelector('[data-unread="true"]')) };
  });
  expect(seen, 'each unread anchor carries a concrete shape beside its hue').toEqual({ count: 2, shaped: true });
});

test('annotation-layer state stale draws the anchor-moved glyph and keeps the marker @annotation-layer', async ({ page }) => {
  await open(page, STALE);
  const seen = await rootOf(page).evaluate((el) => {
    const stale = el.querySelector('[data-marker-id][data-state~="stale"]');
    return { stale: !!stale, glyph: !!stale?.querySelector('svg'), markers: el.querySelectorAll('[data-marker-id]').length };
  });
  expect(seen, 'the stale anchor is drawn with its glyph, and none is dropped for being stale').toEqual({ stale: true, glyph: true, markers: 4 });
});

// ── stress fixtures that apply ───────────────────────────────────────────────────────────────────────

for (const [kind, args] of Object.entries(stressArgs) as [string, { annotations: { author: string; body: string }[] }][]) {
  test(`annotation-layer stress ${kind} renders its author and body in full @annotation-layer`, async ({ page }) => {
    await open(page, DEFAULT);
    await setArgs(page, DEFAULT.id, args as unknown as Record<string, unknown>);
    const one = args.annotations[0]!;
    const label = (await page.locator(`${ROOT} [data-marker-id]`).first().getAttribute('aria-label')) ?? '';
    expect({ author: label.includes(one.author), body: label.includes(one.body) }, `the ${kind} annotation carries its author and body in full`).toEqual({ author: true, body: true });
  });
}
