// Author spec for the "animated-background-orbit" entry (§78). The generated
// animated-background-orbit.spec.ts carries the generic layers (frame, text, sizing, contrast, motion,
// gestures); THIS file adds what only the contract's prose can say -- each props[].effect, the keyboard
// map, focus entry/return, each declared state's visible difference and the stress fixtures. Every title
// carries `@animated-background-orbit`, so `--grep @animated-background-orbit` selects exactly this file.
//
// The contract declares: props.color, props.colors, props.opacity, props.paused (each with an effect);
// keyboard {} (no keys); focus.entry null and focus.return null (nothing to assert); states
// ['running','paused','static-frame']; stress fixtures -- (none). The effects are observed on the DOM the
// component paints: the effect layer is the <svg data-part="effect">, whose gradient <stop> inline styles
// carry the resolved palette, and every animated node is `.ab-motion`.
import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { openStory, setArgs, type Entry } from '../harness/story';

const BASE = process.env.SB_URL ?? 'http://127.0.0.1:6006';
const INDEX = JSON.parse(readFileSync(process.env.SB_INDEX ?? 'storybook-static/index.json', 'utf8'));
const contract = JSON.parse(readFileSync(new URL('../../contract.json', import.meta.url), 'utf8'));
const C = (contract as any).components.find((k: any) => k.id === 'animated-background-orbit');
const THEME = 'light';

const STORIES: Entry[] = (Object.values(INDEX.entries) as Entry[])
  .filter((e) => e.type === 'story' && e.title.endsWith('/AnimatedBackgroundOrbit'))
  .map((e) => ({ ...e, sizing: (C as any).sizing }));
const story = (name: string): Entry => {
  const e = STORIES.find((s) => s.name === name);
  if (!e) throw new Error(`the AnimatedBackgroundOrbit group has no "${name}" story`);
  return e;
};

const DEFAULT = story('Default');
const PAUSED = story('Paused');
const REDUCED = story('Reduced Motion');

// openStory, retried. The sweep runs many runners against ONE dev server, so a cold or contended Vite
// module graph can surface as a prepare timeout or a transient Storybook error card on first paint. This
// retries the GATE only -- no assertion below is weakened, and a story that truly never renders still fails.
async function open(page: Page, e: Entry, theme = THEME) {
  let last: unknown;
  for (let attempt = 0; attempt < 3; attempt++) {
    try { return await openStory(page, BASE, e, theme); }
    catch (err) { last = err; await page.waitForTimeout(1000); }
  }
  throw last;
}

const ROOT = '[data-ui="animated-background-orbit"]';
const root = (page: Page) => page.locator(ROOT).first();
const effect = (page: Page) => page.locator('[data-part="effect"]').first();
const gradient = (page: Page, suffix: string) => page.locator(`[data-part="effect"] [id$="${suffix}"]`).first();
const playStates = (page: Page) =>
  page.locator(`${ROOT} .ab-motion`).evaluateAll((els) => els.map((el) => getComputedStyle(el).animationPlayState));
const firstPlayState = (page: Page) =>
  page.locator(`${ROOT} .ab-motion`).first().evaluate((el) => getComputedStyle(el).animationPlayState);
const effectOpacity = (page: Page) => effect(page).evaluate((el) => getComputedStyle(el).opacity);
const contentOpacity = (page: Page) => page.locator('[data-part="content"]').first().evaluate((el) => getComputedStyle(el).opacity);

// ── props[].effect — one exact assertion per declared effect ─────────────────────────────────────────

test('animated-background-orbit prop color supplies the single-color palette, and omitted color uses design tokens @animated-background-orbit', async ({ page }) => {
  await open(page, DEFAULT);
  // when color is omitted (and colors has no usable entries), observe: design tokens back the effect.
  expect(await gradient(page, '-ground').innerHTML(), 'omitted color uses design tokens').toContain('--color-artwork-1');
  // when color supplies a CSS color, observe: the effect uses this single-color palette.
  await setArgs(page, DEFAULT.id, { color: 'rgb(12, 34, 56)' });
  expect(await gradient(page, '-ground').innerHTML(), 'the effect uses this single-color palette').toContain('rgb(12, 34, 56)');
});

test('animated-background-orbit prop colors takes precedence over color, in palette order @animated-background-orbit', async ({ page }) => {
  await open(page, DEFAULT);
  await setArgs(page, DEFAULT.id, { colors: ['rgb(1, 2, 3)', 'rgb(4, 5, 6)'], color: 'rgb(9, 9, 9)' });
  expect(await gradient(page, '-halo0').innerHTML(), 'the first palette entry paints, in order').toContain('rgb(1, 2, 3)');
  expect(await gradient(page, '-halo1').innerHTML(), 'the second palette entry paints next, in order').toContain('rgb(4, 5, 6)');
  // observe: the nonempty palette takes precedence over color.
  expect(await effect(page).innerHTML(), 'the palette takes precedence over color').not.toContain('rgb(9, 9, 9)');
});

test('animated-background-orbit prop opacity fades only the effect layer and clamps finite values to 0..1 @animated-background-orbit', async ({ page }) => {
  await open(page, DEFAULT);
  await setArgs(page, DEFAULT.id, { opacity: 0.5 });
  expect(await effectOpacity(page), 'the effect layer takes the changed opacity').toBe('0.5');
  expect(await contentOpacity(page), 'content remains fully opaque').toBe('1');
  await setArgs(page, DEFAULT.id, { opacity: 5 });
  expect(await effectOpacity(page), 'a finite opacity clamps up to 1').toBe('1');
  await setArgs(page, DEFAULT.id, { opacity: -2 });
  expect(await effectOpacity(page), 'a finite opacity clamps down to 0').toBe('0');
  // observe: nonfinite values use the default (1).
  await setArgs(page, DEFAULT.id, { opacity: Number.NaN });
  expect(await effectOpacity(page), 'a nonfinite opacity uses the default').toBe('1');
});

test('animated-background-orbit prop paused stops the artwork and resumes it when false @animated-background-orbit', async ({ page }) => {
  await open(page, DEFAULT);
  // when paused is true, observe: animation stops at its current frame.
  await setArgs(page, DEFAULT.id, { paused: true });
  expect(await root(page).getAttribute('data-state'), 'paused stops the animation').toBe('paused');
  expect(await firstPlayState(page), 'the motion is frozen while paused').toBe('paused');
  // when paused is false again, observe: it resumes from that frame.
  await setArgs(page, DEFAULT.id, { paused: false });
  expect(await root(page).getAttribute('data-state'), 'paused=false resumes').toBe('running');
  expect(await firstPlayState(page), 'the motion resumes').toBe('running');
});

// ── keyboard — the map is empty, so there is no key to press and nothing to assert ────────────────────
// contract.keyboard === {} — no binding is declared, so no key-by-key test is written.

// ── focus — entry and return are null, so the contract declares no focus behaviour to assert ──────────
// contract.focus.entry === null && contract.focus.return === null.

// ── states — each declared state's visible difference ────────────────────────────────────────────────

test('animated-background-orbit state running animates the effect @animated-background-orbit', async ({ page }) => {
  await open(page, DEFAULT);
  expect(await root(page).getAttribute('data-state'), 'the resting state is running').toBe('running');
  expect(await firstPlayState(page), 'running runs the motion').toBe('running');
});

test('animated-background-orbit state paused freezes a frame visibly different from running @animated-background-orbit', async ({ page }) => {
  await open(page, PAUSED);
  expect(await root(page).getAttribute('data-state'), 'the paused state is carried on the root').toBe('paused');
  const states = await playStates(page);
  expect(states.length, 'the artwork carries motion to freeze').toBeGreaterThan(0);
  expect(states.every((s) => s === 'paused'), 'every motion node freezes -- visibly different from running').toBe(true);
});

test('animated-background-orbit state static-frame paints a composed non-blank still and stops @animated-background-orbit', async ({ page }) => {
  await open(page, REDUCED);
  expect(await root(page).getAttribute('data-state'), 'reduced motion carries the static-frame state').toBe('static-frame');
  const shapes = await effect(page).evaluate((svg) => svg.querySelectorAll('path, circle, rect, ellipse').length);
  expect(shapes, 'the still is the complete artwork, never blank').toBeGreaterThan(1);
  const states = await playStates(page);
  expect(states.every((s) => s === 'paused'), 'the still stops').toBe(true);
});

// ── stress fixtures that apply — the component declares none ──────────────────────────────────────────
// fixtures.stressArgs === {} and contract declares no stress fixture, so no stress test is written.
