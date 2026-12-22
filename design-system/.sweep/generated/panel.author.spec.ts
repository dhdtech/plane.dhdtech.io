// Author spec for the "panel" entry (§21). The generated panel.spec.ts carries the generic layers
// (frame, text, sizing, contrast, motion, gestures); THIS file adds what only the contract's prose can
// say -- each props[].effect, the keyboard map, focus.entry / focus.return, the declared states'
// visible difference and the stress fixtures that apply. Every title carries `@panel`, so
// `--grep @panel` selects exactly this file.
import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { openStory, type Entry } from '../harness/story';
import { stressArgs } from '../../panel/Panel.fixtures';

const BASE = process.env.SB_URL ?? 'http://127.0.0.1:6006';
const INDEX = JSON.parse(readFileSync(process.env.SB_INDEX ?? 'storybook-static/index.json', 'utf8'));
const contract = JSON.parse(readFileSync(new URL('../../contract.json', import.meta.url), 'utf8'));
const C = (contract as any).components.find((k: any) => k.id === 'panel');
const THEME = 'light';

const STORIES: Entry[] = (Object.values(INDEX.entries) as Entry[])
  .filter((e) => e.type === 'story' && e.title === 'Data Display/Panel')
  .map((e) => ({ ...e, sizing: (C as any).sizing }));
const story = (name: string): Entry => {
  const e = STORIES.find((s) => s.name === name);
  if (!e) throw new Error(`the Panel group has no "${name}" story`);
  return e;
};

const DEFAULT = story('Default');

const part = (name: string) => `[data-part="${name}"]`;
const partOf = (page: Page, name: string) => page.locator(part(name)).first();

/** The panel's accessible name: the element the root's `aria-labelledby` points at, read by its text. */
const regionName = (page: Page) =>
  page.evaluate(() => {
    const root = document.querySelector('[data-part="root"]') as HTMLElement | null;
    const id = root?.getAttribute('aria-labelledby') ?? '';
    return document.getElementById(id)?.textContent ?? '';
  });
/** The title text as it is actually rendered inside the header region. */
const headerTitle = (page: Page) =>
  page.evaluate(() => {
    const root = document.querySelector('[data-part="root"]') as HTMLElement | null;
    const id = root?.getAttribute('aria-labelledby') ?? '';
    return document.querySelector(`[data-part="header"] #${CSS.escape(id)}`)?.textContent ?? '';
  });
/** The computed horizontal padding of a region, read off the SAME declaration the map writes. */
const padX = (page: Page, name: string) =>
  partOf(page, name).evaluate((el) => {
    const cs = getComputedStyle(el);
    return `${cs.paddingLeft} ${cs.paddingRight}`;
  });
const rootState = (page: Page, name = 'root') => partOf(page, name).getAttribute('data-state');
const activePart = (page: Page) =>
  page.evaluate(() => (document.activeElement as HTMLElement | null)?.closest('[data-part]')?.getAttribute('data-part') ?? null);

/** Drive args at runtime through the story channel; waits for the re-render before returning. */
async function drive(page: Page, storyId: string, args: Record<string, unknown>) {
  await page.evaluate(({ storyId, args }) => new Promise<void>((done) => {
    const ch = (window as any).__STORYBOOK_ADDONS_CHANNEL__;
    ch.once('storyRendered', () => requestAnimationFrame(() => { const R = (window as any).__STORYBOOK_PREVIEW__?.currentRender; const P = ['loading', 'beforeEach', 'rendering', 'playing', 'afterEach']; const w = () => { const ph = R?.phase; if (typeof ph === 'string' && !P.includes(ph)) done(); else setTimeout(w, 50); }; w(); }));
    ch.emit('updateStoryArgs', { storyId, updatedArgs: args });
  }), { storyId, args });
}

// ── props[].effect — one exact expect per declared, non-null effect ──────────────────────────────────
// (headerActions, footer and variant declare `effect: null`, so nothing is asserted for them.)

test('panel prop title renders in the header and names the region @panel', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  const title = 'Pipeline status';
  await drive(page, DEFAULT.id, { title });
  expect(await headerTitle(page), 'the header region renders the title text').toBe(title);
  expect(await regionName(page), 'the title names the region').toBe(title);
});

// padding=md at every step of the scale: the header's computed horizontal padding equals the body's.
for (const step of ['none', 'sm', 'md', 'lg'] as const) {
  test(`panel prop padding=${step} gives the header the body's horizontal padding @panel`, async ({ page }) => {
    await openStory(page, BASE, DEFAULT, THEME);
    await drive(page, DEFAULT.id, { padding: step });
    expect(await padX(page, 'header'), `padding=${step}: the header reads the body's step of the one map`).toBe(await padX(page, 'body'));
  });
}

// ── keyboard — key by key ────────────────────────────────────────────────────────────────────────────

test('panel keyboard Escape closes the overflow menu and returns focus to the trigger @panel', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  const overflow = partOf(page, 'overflow');
  await overflow.click();
  await expect(page.locator('[role="menu"]'), 'the overflow opens its menu').toBeAttached();
  await page.keyboard.press('Escape');
  await expect(page.locator('[role="menu"]'), 'Escape closes the overflow menu').toHaveCount(0);
  expect(await activePart(page), 'Escape returns focus to the trigger').toBe('overflow');
});

// ── focus.entry and focus.return ───────────────────────────────────────────────────────────────────

test('panel focus entry is the overflow trigger @panel', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  // The story's own play leaves focus ON the trigger, and a bare blur() keeps the sequential-focus
  // starting point there, so the next Tab skips past it. Reset to the document body first; a single
  // Tab then enters the frame at its entry point, the overflow trigger.
  await page.evaluate(() => {
    const body = document.body;
    body.setAttribute('tabindex', '-1');
    body.focus({ preventScroll: true });
  });
  await page.keyboard.press('Tab');
  await expect.poll(async () => await activePart(page), 'focus enters the panel at the overflow trigger').toBe('overflow');
});

test('panel focus return is the overflow trigger @panel', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await partOf(page, 'overflow').click();
  await expect(page.locator('[role="menu"]'), 'the overflow opens its menu').toBeAttached();
  // A pointer press outside the trigger and the menu is the shared menu core's own dismissal; the
  // panel returns focus to the trigger on every close path, not only the Escape route above.
  await page.evaluate(() => {
    const outside = document.createElement('div');
    document.body.append(outside);
    outside.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }));
  });
  await expect(page.locator('[role="menu"]'), 'a pointerdown outside closes the menu').toHaveCount(0);
  expect(await activePart(page), 'a close returns focus to the overflow trigger').toBe('overflow');
});

// ── states — each declared state's visible difference ───────────────────────────────────────────────

const STATE_MARKER: Record<string, [string, string]> = {
  loading: ['[data-ui="skeleton"]', 'the shared Skeleton'],
  error: ['[role="alert"]', 'the shared ErrorState alert'],
  empty: ['[role="status"]', 'the shared EmptyState status'],
};
for (const state of ['loading', 'error', 'empty'] as const) {
  const [marker, what] = STATE_MARKER[state];
  test(`panel state ${state} paints a visible difference from the resting body @panel`, async ({ page }) => {
    await openStory(page, BASE, DEFAULT, THEME);
    const resting = await partOf(page, 'body').innerHTML();
    await drive(page, DEFAULT.id, { 'data-state': state });
    expect(await rootState(page), `the ${state} state is carried on the root`).toContain(state);
    expect(await partOf(page, 'body').innerHTML(), `the ${state} frame differs visibly from the resting body`).not.toBe(resting);
    expect(await partOf(page, 'body').locator(marker).count(), `the ${state} body is ${what}`).toBeGreaterThan(0);
  });
}

// ── stress fixtures that apply ─────────────────────────────────────────────────────────────────────

// The contract declares stress on `title` alone; the fixture's four kinds are exactly those strings.
for (const [kind, value] of Object.entries(stressArgs)) {
  test(`panel stress title ${kind} renders the title in full and names the region @panel`, async ({ page }) => {
    await openStory(page, BASE, DEFAULT, THEME);
    await drive(page, DEFAULT.id, value as Record<string, unknown>);
    expect(await regionName(page), `the ${kind} title reaches the region's accessible name in full`).toBe(String((value as any).title));
  });
}
