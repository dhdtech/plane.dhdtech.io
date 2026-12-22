// Author spec for the "page-transition" entry (§80). The generated page-transition.spec.ts carries the
// generic layers (frame, text, sizing, contrast, motion, gestures, a11y); THIS file adds what only the
// contract's prose can say -- each props[].effect, the declared state's visible difference and the
// stress fixtures that apply. Every title carries `@page-transition`, so `--grep @page-transition`
// selects exactly this file.
//
// The contract declares NO keyboard map ({}), NO focus entry (null), NO focus return (null) and NO
// events ([]), so those carry no assertion here: nothing is asserted that the contract did not say.
//
// A navigation is driven through the story's OWN control (RouteOutlet / Demo publish the route the
// component observes), dispatched in-page rather than through Playwright's click, whose "element is
// stable" gate never clears against the frame's ambient `ds-nudge` animation. The one contract form for
// wrapped content that carries no control -- every stress fixture -- is driven by the platform-navigation
// signal the component also documents (`popstate`), which bumps the same sequence a route-key change does.
import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { openStory, setArgs, type Entry } from '../harness/story';
import { stressArgs } from '../../page-transition/PageTransition.fixtures';

const BASE = process.env.SB_URL ?? 'http://127.0.0.1:6006';
const INDEX = JSON.parse(readFileSync(process.env.SB_INDEX ?? 'storybook-static/index.json', 'utf8'));
const contract = JSON.parse(readFileSync(new URL('../../contract.json', import.meta.url), 'utf8'));
const C = (contract as any).components.find((k: any) => k.id === 'page-transition');
const THEME = 'light';

const PATTERNS = ['curtain', 'iris', 'train', 'dive'];
/** contract.json: `duration` is clamped to 1200-2000 ms, never rejected; a non-number takes the default. */
const clamp = (d: number): number => (Number.isFinite(d) ? Math.min(2000, Math.max(1200, d)) : 1600);

const STORIES: Entry[] = (Object.values(INDEX.entries) as Entry[])
  .filter((e) => e.type === 'story' && e.title.endsWith('/PageTransition'))
  .map((e) => ({ ...e, sizing: (C as any).sizing }));
const story = (name: string): Entry => {
  const e = STORIES.find((s) => s.name === name);
  if (!e) throw new Error(`the PageTransition group has no "${name}" story`);
  return e;
};

const DEFAULT = story('Default');
const RANDOMIZE = story('Randomize');

/**
 * Open a story and pass the L1 gate. On a shared static Storybook the theme decorator occasionally fails
 * its `data-theme` write with "Failed to fetch dynamically imported module" -- a server-side flake, not a
 * component defect (the sibling specs hit it too). The ONE readiness precondition is retried; a component
 * assertion is never retried.
 */
async function open(page: Page, e: Entry) {
  for (let attempt = 1; ; attempt++) {
    try {
      await openStory(page, BASE, e, THEME);
      return;
    } catch (err) {
      if (attempt >= 6) throw err;
      await page.waitForTimeout(400 * attempt);
    }
  }
}

const rootAttr = (page: Page, name: string) =>
  page.locator('#storybook-root [data-part="root"]').evaluate((el, n) => el.getAttribute(n), name);
const cssVar = (page: Page, name: string) =>
  page.locator('#storybook-root [data-part="root"]').evaluate((el, n) => getComputedStyle(el).getPropertyValue(n).trim(), name);
const overlayHidden = (page: Page) =>
  page.locator('#storybook-root [data-part="overlay"]').evaluate((el) => (el as HTMLElement).hidden);
const pageEl = (page: Page, which: 'incoming' | 'outgoing') => page.locator(`#storybook-root [data-page="${which}"]`);
const textOf = (page: Page, which: 'incoming' | 'outgoing') => pageEl(page, which).evaluate((el) => el.textContent ?? '');

const running = (page: Page) => page.waitForFunction(
  () => document.querySelector('#storybook-root [data-part="root"]')?.getAttribute('data-state') === 'running',
  null, { timeout: 8000 },
);
const idle = (page: Page) => page.waitForFunction(
  () => document.querySelector('#storybook-root [data-part="root"]')?.getAttribute('data-state') === null,
  null, { timeout: 12000 },
);
/** The story's own route control (RouteOutlet / Demo) -- the consumer's router, activated in-page. */
const navigate = (page: Page) =>
  page.evaluate(() => (document.querySelector('#storybook-root section button') as HTMLButtonElement | null)?.click());
/** The keyless form of the same signal: a platform navigation the component observes via popstate. */
const navigatePlatform = (page: Page) =>
  page.evaluate(() => window.dispatchEvent(new PopStateEvent('popstate', { state: {} })));

// ── props[].effect — one exact expect per declared effect ────────────────────────────────────────────
// `pattern` declares ONE effect (the `randomize` clause); a named pattern's own selection is covered by
// the enum test below. `duration` declares the clamp.

test('page-transition prop pattern=randomize plays a chosen pattern and never repeats the previous navigation @page-transition', async ({ page }) => {
  await open(page, RANDOMIZE);
  await idle(page);
  const played: string[] = [];
  for (let i = 0; i < 2; i++) {
    await navigate(page);
    await running(page);
    const chosen = await rootAttr(page, 'data-pattern');
    expect(PATTERNS, `navigation ${i + 1} plays one of the four declared patterns`).toContain(String(chosen));
    played.push(String(chosen));
    await idle(page);
  }
  expect(played[0], 'a navigation never plays the pattern the previous navigation played').not.toBe(played[1]);
  expect(await rootAttr(page, 'data-pattern'), 'the resting frame reports the pattern it just played').toBe(played[1]);
});

test('page-transition prop duration runs for the value clamped to 1200-2000 ms @page-transition', async ({ page }) => {
  await open(page, DEFAULT);
  await idle(page);
  const cases: [number, number][] = [[1200, 1200], [100, 1200], [0, 1200], [1600, 1600], [2000, 2000], [3000, 2000], [5000, 2000]];
  for (const [given, want] of cases) {
    await setArgs(page, DEFAULT.id, { duration: given });
    expect(await cssVar(page, '--pt-half'), `duration ${given} clamps to ${want} ms, one half per phase`).toBe(`${want / 2}ms`);
  }
});

test('page-transition duration drives the measured run end to end within its clamp @page-transition', async ({ page }) => {
  await open(page, DEFAULT);
  await idle(page);
  const elapsedFor = async (duration: number): Promise<number> => {
    await setArgs(page, DEFAULT.id, { duration });
    await idle(page);
    const t0 = Date.now();
    await navigate(page);
    await running(page);
    await idle(page);
    return Date.now() - t0;
  };
  const short = await elapsedFor(1200);
  const long = await elapsedFor(2000);
  expect(short, 'the shortest clamp runs for about 1200 ms').toBeGreaterThanOrEqual(900);
  expect(short, 'the shortest clamp runs for about 1200 ms').toBeLessThanOrEqual(2400);
  expect(long, 'the longest clamp runs for about 2000 ms').toBeGreaterThanOrEqual(1600);
  expect(long, 'the longest clamp runs for about 2000 ms').toBeLessThanOrEqual(3400);
  expect(long, 'a longer duration runs longer than a shorter one').toBeGreaterThan(short);
});

test('page-transition prop pattern names the pattern the frame plays @page-transition', async ({ page }) => {
  const named: [string, string][] = [['Curtain', 'curtain'], ['Iris', 'iris'], ['Train', 'train'], ['Dive', 'dive']];
  for (const [name, pat] of named) {
    await open(page, story(name));
    await idle(page);
    expect(await rootAttr(page, 'data-pattern'), `the ${name} story plays its own pattern`).toBe(pat);
  }
});

// ── keyboard — the contract declares none ({}) ───────────────────────────────────────────────────────
// ── focus — the contract declares neither an entry nor a return (both null) ───────────────────────────
// (`notes`: "Animation never moves focus.") Nothing is asserted where nothing was declared.

// ── states — the declared state's visible difference ─────────────────────────────────────────────────

test('page-transition state running paints the overlay and retains the outgoing page @page-transition', async ({ page }) => {
  await open(page, DEFAULT);
  await idle(page);
  expect(await rootAttr(page, 'data-state'), 'nothing is running at rest').toBeNull();
  expect(await overlayHidden(page), 'the overlay is hidden at rest').toBe(true);
  await navigate(page);
  await running(page);
  expect(await rootAttr(page, 'data-state'), 'a navigation puts the frame in the running state').toBe('running');
  expect(await overlayHidden(page), 'the running frame paints its overlay').toBe(false);
  const outgoing = pageEl(page, 'outgoing');
  expect(await outgoing.count(), 'the running frame retains the outgoing page').toBe(1);
  expect(await outgoing.getAttribute('aria-hidden'), 'the retained page leaves the accessibility tree').toBe('true');
  expect(await outgoing.evaluate((el) => el.hasAttribute('inert')), 'the retained page leaves the tab order').toBe(true);
  await idle(page);
  expect(await rootAttr(page, 'data-state'), 'the running state clears when the run ends').toBeNull();
  expect(await pageEl(page, 'outgoing').count(), 'the retained page is removed when the run ends').toBe(0);
  expect(await overlayHidden(page), 'the overlay leaves the layer stack').toBe(true);
});

// ── stress fixtures that apply ───────────────────────────────────────────────────────────────────────
// PageTransition.fixtures declares four wrapped-content fixtures (long-text, emoji, diacritics, rtl),
// each a React node the component renders opaquely. The node's text is driven through the channel and a
// platform navigation is fired, so the transition must still cover and reveal exactly that content.

for (const [kind, args] of Object.entries(stressArgs)) {
  const text = String((args.children as any)?.props?.children ?? '');
  test(`page-transition stress ${kind} still covers and reveals the wrapped outlet @page-transition`, async ({ page }) => {
    await open(page, DEFAULT);
    await idle(page);
    if (kind === 'rtl') await page.evaluate(() => { document.documentElement.dir = 'rtl'; });
    await setArgs(page, DEFAULT.id, { children: text });
    await idle(page);
    expect(await textOf(page, 'incoming'), 'the stress outlet is on screen at rest').toContain(text);
    await navigatePlatform(page);
    await running(page);
    expect(await overlayHidden(page), 'the stress outlet is covered while the transition runs').toBe(false);
    expect(await textOf(page, 'outgoing'), 'the retained page is the stress outlet that was on screen').toContain(text);
    await idle(page);
    expect(await textOf(page, 'incoming'), 'the stress outlet is revealed whole when the run ends').toContain(text);
    expect(await rootAttr(page, 'data-state'), 'the run ends').toBeNull();
  });
}
