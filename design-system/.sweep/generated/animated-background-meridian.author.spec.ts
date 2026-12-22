// Author spec for the "animated-background-meridian" entry (§78). The generated
// animated-background-meridian.spec.ts carries the generic layers (frame, text, sizing, contrast,
// motion, gestures); THIS file adds what only the contract's prose can say -- each props[].effect, the
// keyboard map, each declared state's visible difference and the stress fixtures. Every title carries
// `@animated-background-meridian`, so `--grep @animated-background-meridian` selects exactly this file.
//
// The contract declares no events, no key bindings and no focus entry/return, so this file asserts none.
// The palette and opacity effects are observed the way the contract states them: the colour is read out
// of the effect layer's serialized scene, the opacity out of the effect layer's own style -- never a
// literal, always the layer the contract names.
import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { openStory, setArgs, type Entry } from '../harness/story';

const BASE = process.env.SB_URL ?? 'http://127.0.0.1:6006';
const INDEX = JSON.parse(readFileSync(process.env.SB_INDEX ?? 'storybook-static/index.json', 'utf8'));
const contract = JSON.parse(readFileSync(new URL('../../contract.json', import.meta.url), 'utf8'));
const C = (contract as any).components.find((k: any) => k.id === 'animated-background-meridian');
const THEME = 'light';

const STORIES: Entry[] = (Object.values(INDEX.entries) as Entry[])
  .filter((e) => e.type === 'story' && e.title.endsWith('/AnimatedBackgroundMeridian'))
  .map((e) => ({ ...e, sizing: (C as any).sizing }));
const story = (name: string): Entry => {
  const e = STORIES.find((s) => s.name === name);
  if (!e) throw new Error(`the AnimatedBackgroundMeridian group has no "${name}" story`);
  return e;
};

const DEFAULT = story('Default');
const WITH_CONTENT = story('With Content');
const REDUCED = story('Reduced Motion');

const part = (name: string) => `[data-part="${name}"]`;
const partOf = (page: Page, name: string) => page.locator(part(name)).first();

/** The effect layer's serialized scene -- the composed SVG the contract's palette effect paints into. */
const scene = (page: Page) => partOf(page, 'effect').innerHTML();
/** The effect layer's own inline style -- where the contract's opacity effect lands, and nowhere else. */
const effectStyle = (page: Page) => partOf(page, 'effect').getAttribute('style').then((s) => s ?? '');
/** The computed play state of the frame's first animated layer -- the running/paused visible difference. */
const playState = (page: Page) => partOf(page, 'root').locator('.ab-motion').first().evaluate((el) => getComputedStyle(el).animationPlayState);

// ── props[].effect — one exact expect per declared effect ────────────────────────────────────────────

test('animated-background-meridian prop color paints the single-color palette, omitted color uses tokens @animated-background-meridian', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  // "omitted color uses design tokens" — the resting frame supplies no color, so the scene falls back.
  expect(await scene(page), 'an omitted color falls back to the design tokens').toContain('var(--color-artwork-1');
  // "color supplies a CSS color and colors has no usable entries" -> "this single-color palette".
  await setArgs(page, DEFAULT.id, { color: 'rgb(1, 2, 3)', colors: [] });
  expect(await scene(page), 'the single css color is painted into the effect').toContain('rgb(1, 2, 3)');
});

test('animated-background-meridian prop colors paints the palette in order, taking precedence over color @animated-background-meridian', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  // "colors supplies a nonempty palette of CSS colors" -> "this palette in order, taking precedence over color".
  await setArgs(page, DEFAULT.id, { color: 'rgb(1, 2, 3)', colors: ['rgb(10, 20, 30)', 'rgb(40, 50, 60)'] });
  const html = await scene(page);
  expect(html, 'the palette is painted into the effect').toContain('rgb(10, 20, 30)');
  expect(html, 'the palette is painted in order').toContain('rgb(40, 50, 60)');
  expect(html, 'the palette takes precedence over color').not.toContain('rgb(1, 2, 3)');
  // "an empty palette falls back to color then tokens".
  await setArgs(page, DEFAULT.id, { color: 'rgb(1, 2, 3)', colors: [] });
  expect(await scene(page), 'an empty palette falls back to color').toContain('rgb(1, 2, 3)');
  await openStory(page, BASE, DEFAULT, THEME);
  expect(await scene(page), 'an empty palette with no color falls back to the design tokens').toContain('var(--color-artwork-1');
});

test('animated-background-meridian prop opacity fades only the effect layer and clamps finite values @animated-background-meridian', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  // "only the effect layer changes opacity; finite values clamp to 0..1".
  await setArgs(page, DEFAULT.id, { opacity: 0.5 });
  expect(await effectStyle(page), 'a finite value is painted on the effect layer').toContain('opacity: 0.5');
  await setArgs(page, DEFAULT.id, { opacity: 2 });
  expect(await effectStyle(page), 'a value above 1 is clamped to 1').toContain('opacity: 1');
  await setArgs(page, DEFAULT.id, { opacity: -1 });
  expect(await effectStyle(page), 'a value below 0 is clamped to 0').toContain('opacity: 0');
  // "nonfinite values use the default".
  await setArgs(page, DEFAULT.id, { opacity: NaN });
  expect(await effectStyle(page), 'a nonfinite value uses the default').toContain('opacity: 1');
});

test('animated-background-meridian prop opacity leaves the content slot fully opaque @animated-background-meridian', async ({ page }) => {
  await openStory(page, BASE, WITH_CONTENT, THEME);
  await setArgs(page, WITH_CONTENT.id, { opacity: 0.5 });
  expect(await effectStyle(page), 'the effect layer takes the faded opacity').toContain('opacity: 0.5');
  expect((await partOf(page, 'content').getAttribute('style')) ?? '', 'the content slot remains fully opaque').not.toContain('opacity');
});

test('animated-background-meridian prop paused stops the motion and resumes it when false @animated-background-meridian', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  // "paused is true" -> "animation stops at its current frame".
  await setArgs(page, DEFAULT.id, { paused: true });
  expect(await partOf(page, 'root').getAttribute('data-state'), 'the pause has a carrier on the root').toBe('paused');
  expect(await partOf(page, 'effect').locator('path').count(), 'the current frame is retained').toBeGreaterThan(0);
  expect(await playState(page), 'the animation stops at its current frame').toBe('paused');
  // "resumes from that frame when false".
  await setArgs(page, DEFAULT.id, { paused: false });
  expect(await partOf(page, 'root').getAttribute('data-state'), 'the animation resumes when paused is false').toBe('running');
  expect(await playState(page), 'the animation runs again from the retained frame').toBe('running');
});

// ── keyboard — key by key ─────────────────────────────────────────────────────────────────────────────
// The contract declares `keyboard: {}` (no bindings), so this file asserts none.

// ── focus — entry and return ──────────────────────────────────────────────────────────────────────────
// The contract declares `focus.entry: null` and `focus.return: null`, so this file asserts none.

// ── states — each declared state's visible difference ────────────────────────────────────────────────

test('animated-background-meridian state running carries live motion at rest @animated-background-meridian', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  expect(await partOf(page, 'root').getAttribute('data-state'), 'the resting frame is running').toBe('running');
  const states = await partOf(page, 'root').locator('.ab-motion').evaluateAll((els) => els.map((el) => getComputedStyle(el).animationPlayState));
  expect(states.length, 'the running frame carries animated layers').toBeGreaterThan(0);
  expect(states.every((s) => s !== 'paused'), 'running motion is not paused').toBe(true);
});

test('animated-background-meridian state paused visibly freezes the motion the running frame paints @animated-background-meridian', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  const running = await playState(page);
  await setArgs(page, DEFAULT.id, { paused: true });
  expect(await partOf(page, 'root').getAttribute('data-state'), 'the paused state is carried').toBe('paused');
  const paused = await playState(page);
  expect(paused, 'the paused frame visibly differs from the running frame').not.toBe(running);
  expect(paused, 'the motion is frozen, not removed').toBe('paused');
});

test('animated-background-meridian state static-frame visibly freezes a non-blank still @animated-background-meridian', async ({ page }) => {
  await openStory(page, BASE, REDUCED, THEME);
  expect(await partOf(page, 'root').getAttribute('data-state'), 'reduced motion puts the frame in static-frame').toBe('static-frame');
  expect(await playState(page), 'the still runs no motion').toBe('paused');
  expect(await partOf(page, 'effect').locator('path').count(), 'the still is a composed, non-blank artwork').toBeGreaterThan(0);
});

// ── stress fixtures that apply ────────────────────────────────────────────────────────────────────────
// The component's fixtures declare `stressArgs: {}` (no stress fixtures), so this file asserts none.
