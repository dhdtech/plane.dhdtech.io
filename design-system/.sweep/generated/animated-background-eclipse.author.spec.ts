// Author spec for the "animated-background-eclipse" entry (§78). The generated
// animated-background-eclipse.spec.ts carries the generic layers (frame, text, sizing, contrast,
// motion, gestures, a11y); THIS file adds what only the contract's prose can say -- each
// props[].effect, the declared states' visible difference and the stress fixtures that apply. Every
// title carries `@animated-background-eclipse`, so `--grep @animated-background-eclipse` selects
// exactly this file.
//
// The contract declares NO keyboard map ({}), NO focus entry/return (both null) and NO events ([]),
// so those carry no assertion here: nothing is asserted that the contract did not say.
//
// Storybook has NO actions addon (`features.actions:false`); every effect below is driven through the
// preview channel with the harness `setArgs`, exactly as the generated spec drives its stress cases.
import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { openStory, setArgs, type Entry } from '../harness/story';
import { stressArgs } from '../../animated-background/AnimatedBackgroundEclipse.fixtures';

const BASE = process.env.SB_URL ?? 'http://127.0.0.1:6006';
const INDEX = JSON.parse(readFileSync(process.env.SB_INDEX ?? 'storybook-static/index.json', 'utf8'));
const contract = JSON.parse(readFileSync(new URL('../../contract.json', import.meta.url), 'utf8'));
const C = (contract as any).components.find((k: any) => k.id === 'animated-background-eclipse');
const THEME = 'light';

const STORIES: Entry[] = (Object.values(INDEX.entries) as Entry[])
  .filter((e) => e.type === 'story' && e.title.endsWith('/AnimatedBackgroundEclipse'))
  .map((e) => ({ ...e, sizing: (C as any).sizing }));
const story = (name: string): Entry => {
  const e = STORIES.find((s) => s.name === name);
  if (!e) throw new Error(`the AnimatedBackgroundEclipse group has no "${name}" story`);
  return e;
};

const DEFAULT = story('Default');
const PAUSED = story('Paused');
const REDUCED = story('Reduced Motion');

/**
 * Open a story and pass the L1 gate. The harness's own `data-theme` readiness check carries Playwright's
 * 5 s default while the preparing check beside it carries a 30 s budget; on a loaded Vite dev server the
 * theme decorator's `data-theme` write can land after 5 s while this scene's module is still compiling.
 * The ONE readiness precondition is retried; a component assertion is never retried.
 */
async function open(page: Page, e: Entry) {
  for (let attempt = 0; ; attempt++) {
    try {
      await openStory(page, BASE, e, THEME);
      return;
    } catch (error) {
      if (attempt >= 5) throw error;
      await page.waitForTimeout(250);
    }
  }
}

const rootOf = (page: Page) => page.locator('#storybook-root [data-part="root"]');
const effectOf = (page: Page) => page.locator('#storybook-root svg[data-part="effect"]');
const rootState = (page: Page) => rootOf(page).evaluate((el) => el.getAttribute('data-state'));
const effectHtml = (page: Page) => effectOf(page).evaluate((el) => el.outerHTML);
const effectOpacity = (page: Page) => effectOf(page).evaluate((el) => getComputedStyle(el).opacity);
const contentOpacity = (page: Page) =>
  page.locator('#storybook-root [data-part="content"]').evaluate((el) => getComputedStyle(el).opacity);
/** The distinct `animation-play-state`s the ambient motion carries: the frame is frozen iff ['paused']. */
const playStates = (page: Page) => page.evaluate(() =>
  [...new Set([...document.querySelectorAll('#storybook-root .ab-motion')]
    .map((n) => getComputedStyle(n).animationPlayState))]);

// ── props[].effect — one exact expect per declared effect ────────────────────────────────────────────

test('animated-background-eclipse prop color uses the supplied single-color palette @animated-background-eclipse', async ({ page }) => {
  await open(page, DEFAULT);
  await setArgs(page, DEFAULT.id, { color: '#e11d48', colors: [] });
  expect(await effectHtml(page), 'color supplies the effect a single-color palette').toContain('#e11d48');
  await setArgs(page, DEFAULT.id, { color: '', colors: [] });
  expect(await effectHtml(page), 'with no color the effect falls back to the design tokens').toContain('var(--color-artwork-1');
});

test('animated-background-eclipse prop colors uses the palette in order and takes precedence over color @animated-background-eclipse', async ({ page }) => {
  await open(page, DEFAULT);
  await setArgs(page, DEFAULT.id, { color: '#e11d48', colors: ['#ff0000', '#00ff00', '#0000ff'] });
  const html = await effectHtml(page);
  const at = (c: string) => html.indexOf(c);
  expect(at('#ff0000') >= 0 && at('#00ff00') >= 0 && at('#0000ff') >= 0, 'the nonempty palette is painted into the effect').toBe(true);
  expect(at('#ff0000') < at('#00ff00') && at('#ff0000') < at('#0000ff'), 'the palette is used from its first entry').toBe(true);
  expect(html.includes('#e11d48'), 'the palette takes precedence over color').toBe(false);
  await setArgs(page, DEFAULT.id, { color: '#e11d48', colors: [] });
  expect(await effectHtml(page), 'an empty palette falls back to color').toContain('#e11d48');
  await setArgs(page, DEFAULT.id, { color: '', colors: [] });
  expect(await effectHtml(page), 'with no color the effect falls back to the design tokens').toContain('var(--color-artwork-1');
});

test('animated-background-eclipse prop opacity changes only the effect layer and clamps to 0..1 @animated-background-eclipse', async ({ page }) => {
  await open(page, DEFAULT);
  const cases: [number, number][] = [[0.5, 0.5], [0, 0], [-3, 0], [5, 1], [NaN, 1], [Infinity, 1]];
  for (const [input, expected] of cases) {
    await setArgs(page, DEFAULT.id, { opacity: input });
    expect(await effectOpacity(page), `opacity ${input} clamps to ${expected} on the effect layer`).toBe(String(expected));
  }
  expect(await contentOpacity(page), 'content remains fully opaque').toBe('1');
});

test('animated-background-eclipse prop paused stops the animation and resumes when false @animated-background-eclipse', async ({ page }) => {
  await open(page, DEFAULT);
  await setArgs(page, DEFAULT.id, { paused: true });
  expect(await rootState(page), 'paused puts the frame in the paused state').toBe('paused');
  expect(await playStates(page), 'pausing stops every ambient animation at its current frame').toEqual(['paused']);
  await setArgs(page, DEFAULT.id, { paused: false });
  expect(await playStates(page), 'clearing paused resumes the ambient animation').toEqual(['running']);
});

// ── states — each declared state's visible difference ────────────────────────────────────────────────

test('animated-background-eclipse state running paints a moving frame @animated-background-eclipse', async ({ page }) => {
  await open(page, DEFAULT);
  expect(await rootState(page), 'the running state is carried').toBe('running');
  expect(await playStates(page), 'the running frame animates').toEqual(['running']);
});

test('animated-background-eclipse state paused paints a frozen frame @animated-background-eclipse', async ({ page }) => {
  await open(page, PAUSED);
  expect(await rootState(page), 'the paused state is carried').toBe('paused');
  expect(await playStates(page), 'the paused frame is frozen').toEqual(['paused']);
});

test('animated-background-eclipse state static-frame paints a composed still @animated-background-eclipse', async ({ page }) => {
  await open(page, REDUCED);
  expect(await rootState(page), 'the reduced-motion still is carried as static-frame').toBe('static-frame');
  expect(await playStates(page), 'the static frame runs no animation').toEqual(['paused']);
  expect(await effectOf(page).evaluate((el) => el.querySelectorAll('path, circle, rect, ellipse').length), 'the still is a composed non-blank artwork').toBeGreaterThan(1);
});

// ── stress fixtures that apply ───────────────────────────────────────────────────────────────────────
// The entry declares no stress fixture (`stressArgs` is empty), so this loop emits nothing -- it is
// here because a fixture added to the file is picked up without a second edit.

for (const [prop, kinds] of Object.entries(stressArgs))
  for (const [kind, value] of Object.entries(kinds))
    test(`animated-background-eclipse stress ${prop} ${kind} keeps the artwork renderable @animated-background-eclipse`, async ({ page }) => {
      await open(page, DEFAULT);
      await setArgs(page, DEFAULT.id, { [prop]: value });
      expect(await effectOf(page).evaluate((el) => el.querySelectorAll('path, circle, rect, ellipse').length), 'the art still paints under the stress fixture').toBeGreaterThan(1);
    });
