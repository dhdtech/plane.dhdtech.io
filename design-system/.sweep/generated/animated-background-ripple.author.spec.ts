// Author spec for the "animated-background-ripple" entry (§78). The generated
// animated-background-ripple.spec.ts beside it carries the generic layers (canvas frame, text, sizing,
// contrast, motion, gestures, a11y); THIS file adds what only the contract's prose can say -- each
// props[].effect as one exact expect, the keyboard map, focus.entry/return, each declared state's visible
// difference and the stress fixtures that apply. Every title carries `@animated-background-ripple`, so
// `--grep @animated-background-ripple` selects exactly this file.
//
// The entry declares NO keyboard map (`keyboard: {}`), NO focus.entry/return (both null) and NO events
// (`events: []`), so those carry no assertion below: nothing is asserted that the contract did not say.
//
// Storybook has NO actions addon (`features.actions:false`), so every effect is driven at runtime through
// the preview channel with the harness `setArgs`, exactly as the generated spec drives its stress cases.
//
// Ripple is an SVG composition (`AnimatedBackgroundSvg` + `RippleScene`). `color`/`colors` resolve through
// the shared `artworkPalette` and each scene stop is written by `ink(palette, k) = palette[k % length]`,
// so the palette is read where it lands: the drop groups' leading circle stroke is `ink(palette, drop)`,
// which makes the drops, in document order, the palette in order.
import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { openStory, setArgs, type Entry } from '../harness/story';
import { stressArgs } from '../../animated-background/AnimatedBackgroundRipple.fixtures';

const BASE = process.env.SB_URL ?? 'http://127.0.0.1:6006';
const INDEX = JSON.parse(readFileSync(process.env.SB_INDEX ?? 'storybook-static/index.json', 'utf8'));
const contract = JSON.parse(readFileSync(new URL('../../contract.json', import.meta.url), 'utf8'));
const C = (contract as any).components.find((k: any) => k.id === 'animated-background-ripple');
const THEME = 'light';

const STORIES: Entry[] = (Object.values(INDEX.entries) as Entry[])
  .filter((e) => e.type === 'story' && e.title.endsWith('/AnimatedBackgroundRipple'))
  .map((e) => ({ ...e, sizing: (C as any).sizing }));
const story = (name: string): Entry => {
  const e = STORIES.find((s) => s.name === name);
  if (!e) throw new Error(`the AnimatedBackgroundRipple group has no "${name}" story`);
  return e;
};

const DEFAULT = story('Default');
const PAUSED = story('Paused');
const REDUCED = story('Reduced Motion');

const effectOf = (page: Page) => page.locator('[data-part="effect"]').first();
const contentOf = (page: Page) => page.locator('[data-part="content"]').first();
/** The effect's rendered markup: where the resolved palette lands (`ink` feeds every stop and stroke). */
const effectHtml = (page: Page) => effectOf(page).evaluate((el) => el.outerHTML);
/** The first circle of every drop group, in document order -- its stroke is `ink(palette, drop)`, so the
 *  leading strokes ARE the palette as consumed, position by position. */
const dropStrokes = (page: Page) => effectOf(page).evaluate((svg) => [...svg.querySelectorAll(':scope > g')]
  .filter((g) => g.firstElementChild && g.firstElementChild.tagName.toLowerCase() === 'circle')
  .map((g) => (g.querySelector('circle') as Element).getAttribute('style') ?? ''));
/** The artwork alpha on the effect layer and the content slot -- the two the `opacity` effect separates. */
const layerOpacity = (page: Page) => page.evaluate(() => {
  const effect = document.querySelector('[data-part="effect"]');
  const content = document.querySelector('[data-part="content"]');
  return { effect: effect ? getComputedStyle(effect).opacity : null, content: content ? getComputedStyle(content).opacity : null };
});
/** One state's visible difference: the root's declared state, the motion it keeps and whether it paints. */
const stateOf = (page: Page) => page.evaluate(() => {
  const root = document.querySelector('[data-part="root"]');
  const motion = Array.from(new Set(Array.from(document.querySelectorAll('.ab-motion')).map((n) => getComputedStyle(n).animationPlayState)));
  const shapes = document.querySelectorAll('[data-part="effect"] path, [data-part="effect"] rect, [data-part="effect"] circle').length;
  return { state: root?.getAttribute('data-state') ?? null, motion, painted: shapes > 1 };
});

// ── props[].effect -- one exact expect per declared effect ───────────────────────────────────────────

test('animated-background-ripple prop color supplies the single-color palette, tokens when omitted @animated-background-ripple', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await setArgs(page, DEFAULT.id, { color: 'rgb(12, 34, 56)', colors: [] });
  const single = await effectHtml(page);
  await setArgs(page, DEFAULT.id, { color: '', colors: [] });
  const tokens = await effectHtml(page);
  expect({
    usesTheSingleColour: single.includes('rgb(12, 34, 56)'),
    dropsTheTokenPalette: !single.includes('var(--color-artwork-1'),
    omittedUsesDesignTokens: tokens.includes('var(--color-artwork-1'),
  }, 'a supplied color is the whole one-entry palette; omitted, the effect falls back to the design tokens').toEqual({
    usesTheSingleColour: true,
    dropsTheTokenPalette: true,
    omittedUsesDesignTokens: true,
  });
});

test('animated-background-ripple prop colors uses the palette in order over color, and an empty palette falls back @animated-background-ripple', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await setArgs(page, DEFAULT.id, { color: 'rgb(9, 9, 9)', colors: ['rgb(1, 1, 1)', 'rgb(2, 2, 2)', 'rgb(3, 3, 3)'] });
  const palette = ['rgb(1, 1, 1)', 'rgb(2, 2, 2)', 'rgb(3, 3, 3)'];
  const strokes = await dropStrokes(page);
  const html = await effectHtml(page);
  await setArgs(page, DEFAULT.id, { color: 'rgb(9, 9, 9)', colors: [] });
  const fallback = await effectHtml(page);
  expect({
    inOrder: strokes.slice(0, 3).map((s) => palette.find((c) => s.includes(c)) ?? null),
    takesPrecedence: !html.includes('rgb(9, 9, 9)'),
    emptyFallsBackToColor: fallback.includes('rgb(9, 9, 9)'),
  }, 'a nonempty palette is consumed in order and takes precedence over color; an empty palette falls back to color').toEqual({
    inOrder: palette,
    takesPrecedence: true,
    emptyFallsBackToColor: true,
  });
});

test('animated-background-ripple prop opacity changes only the effect layer and clamps to 0..1 @animated-background-ripple', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  const read = async (opacity: unknown) => { await setArgs(page, DEFAULT.id, { opacity }); return layerOpacity(page); };
  const observed: { effect: string | null; content: string | null }[] = [];
  for (const opacity of [0.5, 0, 3, -2, NaN]) observed.push(await read(opacity));
  expect(observed, 'only the effect layer takes opacity; finite values clamp to 0..1, nonfinite use the default, content stays fully opaque').toEqual([
    { effect: '0.5', content: '1' },
    { effect: '0', content: '1' },
    { effect: '1', content: '1' },
    { effect: '0', content: '1' },
    { effect: '1', content: '1' },
  ]);
});

test('animated-background-ripple prop paused freezes the frame and false resumes it @animated-background-ripple', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await setArgs(page, DEFAULT.id, { paused: true });
  const frozen = await stateOf(page);
  await setArgs(page, DEFAULT.id, { paused: false });
  const resumed = await stateOf(page);
  expect([frozen.state, frozen.motion, resumed.state, resumed.motion], 'paused stops the effect at its current frame; false resumes from it').toEqual(['paused', ['paused'], 'running', ['running']]);
});

// ── keyboard -- the contract declares no key map (`keyboard: {}`), so there is nothing to press ───────

// ── focus -- entry and return are null, so the component owns no focus move ──────────────────────────

// ── states -- each declared state's visible difference ───────────────────────────────────────────────

test('animated-background-ripple state running keeps the effect in motion @animated-background-ripple', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  expect(await stateOf(page), 'the running state runs the effect and paints it').toEqual({ state: 'running', motion: ['running'], painted: true });
});

test('animated-background-ripple state paused freezes a complete still @animated-background-ripple', async ({ page }) => {
  await openStory(page, BASE, PAUSED, THEME);
  expect(await stateOf(page), 'the paused state halts every motion node yet still paints the artwork').toEqual({ state: 'paused', motion: ['paused'], painted: true });
});

test('animated-background-ripple state static-frame freezes a complete still under reduced motion @animated-background-ripple', async ({ page }) => {
  await openStory(page, BASE, REDUCED, THEME);
  expect(await stateOf(page), 'reduced motion takes the effect to static-frame: a composed, non-blank still').toEqual({ state: 'static-frame', motion: ['paused'], painted: true });
});

// ── stress fixtures that apply ───────────────────────────────────────────────────────────────────────
// The entry declares no stress fixture (`stressArgs` is empty), so this loop emits nothing -- it is here
// because a fixture added to the file is picked up without a second edit.

for (const [prop, kinds] of Object.entries(stressArgs ?? {}))
  for (const [kind, value] of Object.entries(kinds as Record<string, unknown>))
    test(`animated-background-ripple stress ${prop} ${kind} keeps the artwork paintable @animated-background-ripple`, async ({ page }) => {
      await openStory(page, BASE, DEFAULT, THEME);
      await setArgs(page, DEFAULT.id, { [prop]: value });
      expect(await stateOf(page), `the ${prop}=${kind} fixture keeps the artwork painting`).toEqual({ state: 'running', motion: ['running'], painted: true });
    });
