// Author spec for the "animated-background-ribbons" entry (§78). The generated
// animated-background-ribbons.spec.ts carries the generic layers (frame, text, sizing, contrast,
// motion, uniqueness, a11y); THIS file adds what only the contract's prose can say -- each
// props[].effect, the declared states' visible difference and the stress fixtures that apply. Every
// title carries `@animated-background-ribbons`, so `--grep @animated-background-ribbons` selects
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
import { stressArgs } from '../../animated-background/AnimatedBackgroundRibbons.fixtures';

const BASE = process.env.SB_URL ?? 'http://127.0.0.1:6006';
const INDEX = JSON.parse(readFileSync(process.env.SB_INDEX ?? 'storybook-static/index.json', 'utf8'));
const contract = JSON.parse(readFileSync(new URL('../../contract.json', import.meta.url), 'utf8'));
const C = (contract as any).components.find((k: any) => k.id === 'animated-background-ribbons');
const THEME = 'light';

const STORIES: Entry[] = (Object.values(INDEX.entries) as Entry[])
  .filter((e) => e.type === 'story' && e.title.endsWith('/AnimatedBackgroundRibbons'))
  .map((e) => ({ ...e, sizing: (C as any).sizing }));
const story = (name: string): Entry => {
  const e = STORIES.find((s) => s.name === name);
  if (!e) throw new Error(`the AnimatedBackgroundRibbons group has no "${name}" story`);
  return e;
};

const DEFAULT = story('Default');
const PAUSED = story('Paused');
const REDUCED = story('Reduced Motion');

const rootOf = (page: Page) => page.locator('#storybook-root [data-part="root"]');
const effectOf = (page: Page) => page.locator('#storybook-root svg[data-part="effect"]');
const contentOf = (page: Page) => page.locator('#storybook-root [data-part="content"]');
const rootState = (page: Page) => rootOf(page).evaluate((el) => el.getAttribute('data-state'));
const effectHtml = (page: Page) => effectOf(page).evaluate((el) => el.outerHTML);
const effectOpacity = (page: Page) => effectOf(page).evaluate((el) => getComputedStyle(el).opacity);
const contentOpacity = (page: Page) => contentOf(page).evaluate((el) => getComputedStyle(el).opacity);
/** The distinct `animation-play-state`s the ambient motion carries: the frame is frozen iff ['paused']. */
const playStates = (page: Page) => page.evaluate(() =>
  [...new Set([...document.querySelectorAll('#storybook-root .ab-motion')]
    .map((n) => getComputedStyle(n).animationPlayState))]);

// ── props[].effect — one exact expect per declared effect ────────────────────────────────────────────

test('animated-background-ribbons prop color uses the supplied single-color palette, omitted color uses tokens @animated-background-ribbons', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  expect(await effectHtml(page), 'omitted color uses the design tokens').toContain('var(--color-artwork-1');
  await setArgs(page, DEFAULT.id, { color: '#e11d48', colors: [] });
  expect(await effectHtml(page), 'color supplies the effect a single-color palette').toContain('#e11d48');
});

test('animated-background-ribbons prop colors uses the palette in order and takes precedence over color @animated-background-ribbons', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  // oklch triples, not hex: the browser normalises a bare hex stop to `rgb(..)` in the serialised DOM,
  // so a hex palette cannot prove document order. Custom/functional colours survive verbatim.
  await setArgs(page, DEFAULT.id, { color: '#e11d48', colors: ['oklch(0.7 0.2 20)', 'oklch(0.7 0.2 140)', 'oklch(0.7 0.2 260)'] });
  const html = await effectHtml(page);
  const at = (c: string) => html.indexOf(c);
  expect(at('oklch(0.7 0.2 20)') >= 0 && at('oklch(0.7 0.2 20)') < at('oklch(0.7 0.2 140)') && at('oklch(0.7 0.2 140)') < at('oklch(0.7 0.2 260)'), 'the nonempty palette is used in order').toBe(true);
  expect(html.includes('#e11d48'), 'the palette takes precedence over color').toBe(false);
});

test('animated-background-ribbons prop colors empty palette falls back to color then design tokens @animated-background-ribbons', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await setArgs(page, DEFAULT.id, { color: '#e11d48', colors: [] });
  expect(await effectHtml(page), 'an empty palette falls back to color').toContain('#e11d48');
  await setArgs(page, DEFAULT.id, { color: '', colors: [] });
  expect(await effectHtml(page), 'with no color the effect falls back to the design tokens').toContain('var(--color-artwork-1');
});

test('animated-background-ribbons prop opacity changes only the effect layer and clamps to 0..1 @animated-background-ribbons', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  const cases: [number, number][] = [[0.5, 0.5], [0, 0], [-3, 0], [5, 1], [NaN, 1], [Infinity, 1]];
  for (const [input, expected] of cases) {
    await setArgs(page, DEFAULT.id, { opacity: input });
    expect(await effectOpacity(page), `opacity ${input} clamps to ${expected} on the effect layer`).toBe(String(expected));
  }
  expect(await contentOpacity(page), 'content remains fully opaque').toBe('1');
});

test('animated-background-ribbons prop paused stops the animation and resumes when false @animated-background-ribbons', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await setArgs(page, DEFAULT.id, { paused: true });
  expect(await rootState(page), 'paused puts the frame in the paused state').toBe('paused');
  expect(await playStates(page), 'pausing stops every ambient animation at its current frame').toEqual(['paused']);
  await setArgs(page, DEFAULT.id, { paused: false });
  expect(await playStates(page), 'clearing paused resumes the ambient animation').toEqual(['running']);
});

// ── states — each declared state's visible difference ────────────────────────────────────────────────

test('animated-background-ribbons state running paints a moving frame @animated-background-ribbons', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  expect(await rootState(page), 'the running state is carried').toBe('running');
  expect(await playStates(page), 'the running frame animates').toEqual(['running']);
});

test('animated-background-ribbons state paused paints a frozen frame @animated-background-ribbons', async ({ page }) => {
  await openStory(page, BASE, PAUSED, THEME);
  expect(await rootState(page), 'the paused state is carried').toBe('paused');
  expect(await playStates(page), 'the paused frame is frozen').toEqual(['paused']);
});

test('animated-background-ribbons state static-frame paints a composed still @animated-background-ribbons', async ({ page }) => {
  await openStory(page, BASE, REDUCED, THEME);
  expect(await rootState(page), 'the reduced-motion still is carried as static-frame').toBe('static-frame');
  expect(await playStates(page), 'the static frame runs no animation').toEqual(['paused']);
  expect(await effectOf(page).evaluate((el) => el.querySelectorAll('path, circle, rect, ellipse').length), 'the still is a composed non-blank artwork').toBeGreaterThan(1);
});

// ── stress fixtures that apply ───────────────────────────────────────────────────────────────────────
// The entry declares no stress fixture (`stressArgs` is empty), so this loop emits nothing -- it is
// here because a fixture added to the file is picked up without a second edit.

for (const [prop, kinds] of Object.entries(stressArgs))
  for (const [kind, value] of Object.entries(kinds))
    test(`animated-background-ribbons stress ${prop} ${kind} keeps the artwork renderable @animated-background-ribbons`, async ({ page }) => {
      await openStory(page, BASE, DEFAULT, THEME);
      await setArgs(page, DEFAULT.id, { [prop]: value });
      expect(await effectOf(page).evaluate((el) => el.querySelectorAll('path, circle, rect, ellipse').length), 'the art still paints under the stress fixture').toBeGreaterThan(1);
    });
