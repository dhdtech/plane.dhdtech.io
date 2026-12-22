// Author spec for the "animated-background-filament" entry (§78). The generated
// animated-background-filament.spec.ts carries the generic layers (frame, text, sizing, contrast, motion,
// gestures); THIS file adds what only the contract's prose can say -- each props[].effect, the keyboard
// map, the declared states' visible difference and the stress fixtures. Every title carries
// `@animated-background-filament`, so `--grep @animated-background-filament` selects exactly this file.
//
// The component is an SVG composition behind a scrim: `color`/`colors` feed the shared `artworkPalette`,
// which the scene resolves through `ink()` to each silk gradient's first stop -- so the palette the effect
// is painting is readable there, as the browser resolved it. `opacity` lands only on the effect layer.
import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { openStory, setArgs, type Entry } from '../harness/story';
import { stressArgs } from '../../animated-background/AnimatedBackgroundFilament.fixtures';

const BASE = process.env.SB_URL ?? 'http://127.0.0.1:6006';
const INDEX = JSON.parse(readFileSync(process.env.SB_INDEX ?? 'storybook-static/index.json', 'utf8'));
const contract = JSON.parse(readFileSync(new URL('../../contract.json', import.meta.url), 'utf8'));
const C = (contract as any).components.find((k: any) => k.id === 'animated-background-filament');
const THEME = 'light';

const STORIES: Entry[] = (Object.values(INDEX.entries) as Entry[])
  .filter((e) => e.type === 'story' && e.title.endsWith('/AnimatedBackgroundFilament'))
  .map((e) => ({ ...e, sizing: (C as any).sizing }));
const story = (name: string): Entry => {
  const e = STORIES.find((s) => s.name === name);
  if (!e) throw new Error(`the AnimatedBackgroundFilament group has no "${name}" story`);
  return e;
};
const DEFAULT = story('Default');

/**
 * Install the platform's `prefers-reduced-motion: reduce` before the component mounts, the way the
 * ReducedMotion story's `beforeEach` does -- but on the one story this file otherwise uses, so a run
 * opens a single story graph and the states stay comparable to each other.
 */
const reduceMotion = (page: Page) => page.addInitScript(() => {
  const original = window.matchMedia.bind(window);
  window.matchMedia = ((query: string) => query.includes('prefers-reduced-motion')
    ? ({ matches: true, media: query, onchange: null, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, dispatchEvent: () => false } as unknown as MediaQueryList)
    : original(query)) as typeof window.matchMedia;
});

/**
 * The three silk gradients' first stop -- `ink(palette, sheet.hue)` -- read as the browser resolved the
 * stop-color. A single-color `color`, or a `colors` list in order, is exactly what those three entries are.
 */
const silkPalette = (page: Page) => page.evaluate(() => {
  const svg = document.querySelector('[data-ui="animated-background-filament"] [data-part="effect"]');
  return [0, 1, 2].map((i) => {
    const stop = svg?.querySelector(`[id$="-silk${i}"] stop`);
    return stop ? getComputedStyle(stop).stopColor : null;
  });
});

/** A design token, resolved by the browser through the same `var(--token, currentColor)` the palette emits. */
const tokenColor = (page: Page, token: string) => page.evaluate((t) => {
  const probe = document.createElement('span');
  probe.style.color = `var(--${t}, currentColor)`;
  document.body.append(probe);
  const value = getComputedStyle(probe).color;
  probe.remove();
  return value;
}, token);

/** The artwork alpha on the effect layer and on the content slot -- the two the `opacity` effect separates. */
const layerOpacity = (page: Page) => page.evaluate(() => {
  const effect = document.querySelector('[data-part="effect"]');
  const content = document.querySelector('[data-part="content"]');
  return { effect: effect ? getComputedStyle(effect).opacity : null, content: content ? getComputedStyle(content).opacity : null };
});

/** The distinct `animation-play-state`s the effect's motion nodes carry. */
const motionPlayState = (page: Page) => page.evaluate(() =>
  Array.from(new Set(Array.from(document.querySelectorAll('.ab-motion')).map((n) => getComputedStyle(n).animationPlayState))));

/** One state's visible difference: the root's declared state, the motion it keeps and whether it paints. */
const stateOf = (page: Page) => page.evaluate(() => {
  const root = document.querySelector('[data-part="root"]');
  const motion = Array.from(new Set(Array.from(document.querySelectorAll('.ab-motion')).map((n) => getComputedStyle(n).animationPlayState)));
  const shapes = document.querySelectorAll('[data-part="effect"] path, [data-part="effect"] rect, [data-part="effect"] circle, [data-part="effect"] ellipse').length;
  return { state: root?.getAttribute('data-state') ?? null, motion, painted: shapes > 1 };
});

// ── props[].effect -- one exact expect per declared effect ───────────────────────────────────────────

test('animated-background-filament prop color supplies the single-color palette, tokens when omitted @animated-background-filament', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await setArgs(page, DEFAULT.id, { color: '#123456', colors: [] });
  const single = await silkPalette(page);
  await setArgs(page, DEFAULT.id, { color: '', colors: [] });
  const tokens = await silkPalette(page);
  expect([single, tokens], 'color drives a single-color palette; an omitted color falls to the design tokens').toEqual([
    ['rgb(18, 52, 86)', 'rgb(18, 52, 86)', 'rgb(18, 52, 86)'],
    [await tokenColor(page, 'color-artwork-1'), await tokenColor(page, 'color-artwork-2'), await tokenColor(page, 'color-artwork-3')],
  ]);
});

test('animated-background-filament prop colors is used in order and takes precedence over color @animated-background-filament', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await setArgs(page, DEFAULT.id, { color: '#000000', colors: ['#ff0000', '#00ff00', '#0000ff'] });
  const ordered = await silkPalette(page);
  await setArgs(page, DEFAULT.id, { color: '#123456', colors: [] });
  const fallback = await silkPalette(page);
  expect([ordered, fallback], 'a nonempty palette is used in order, taking precedence over color; an empty palette falls back to color').toEqual([
    ['rgb(255, 0, 0)', 'rgb(0, 255, 0)', 'rgb(0, 0, 255)'],
    ['rgb(18, 52, 86)', 'rgb(18, 52, 86)', 'rgb(18, 52, 86)'],
  ]);
});

test('animated-background-filament prop opacity fades only the effect layer and clamps to 0..1 @animated-background-filament', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  const read = async (opacity: unknown) => { await setArgs(page, DEFAULT.id, { opacity }); return layerOpacity(page); };
  const half = await read(0.5);
  const above = await read(2);
  const below = await read(-1);
  const infinite = await read(Infinity);
  const notANumber = await read(NaN);
  expect([half, above, below, infinite, notANumber], 'only the effect layer takes opacity; finite values clamp to 0..1, nonfinite use the default, and content stays fully opaque').toEqual([
    { effect: '0.5', content: '1' },
    { effect: '1', content: '1' },
    { effect: '0', content: '1' },
    { effect: '1', content: '1' },
    { effect: '1', content: '1' },
  ]);
});

test('animated-background-filament prop paused freezes the effect and false resumes it @animated-background-filament', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await setArgs(page, DEFAULT.id, { paused: true });
  const frozen = await motionPlayState(page);
  await setArgs(page, DEFAULT.id, { paused: false });
  const resumed = await motionPlayState(page);
  expect([frozen, resumed], 'paused stops the effect at its current frame; false resumes from it').toEqual([['paused'], ['running']]);
});

// ── keyboard -- the contract declares no key map (keyboard: {}), so there is nothing to press ────────

// ── focus -- entry and return are null, so the component owns no focus move ──────────────────────────

// ── states -- each declared state's visible difference ───────────────────────────────────────────────

test('animated-background-filament state running keeps the effect in motion @animated-background-filament', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  expect(await stateOf(page), 'the running state runs the effect and paints it').toEqual({ state: 'running', motion: ['running'], painted: true });
});

test('animated-background-filament state paused freezes a complete still @animated-background-filament', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await setArgs(page, DEFAULT.id, { paused: true });
  expect(await stateOf(page), 'the paused state halts every motion node yet still paints the artwork').toEqual({ state: 'paused', motion: ['paused'], painted: true });
});

test('animated-background-filament state static-frame freezes a complete still under reduced motion @animated-background-filament', async ({ page }) => {
  await reduceMotion(page);
  await openStory(page, BASE, DEFAULT, THEME);
  expect(await stateOf(page), 'reduced motion takes the effect to static-frame: a composed, non-blank still').toEqual({ state: 'static-frame', motion: ['paused'], painted: true });
});

// ── stress fixtures that apply ───────────────────────────────────────────────────────────────────────

for (const [prop, kinds] of Object.entries(stressArgs ?? {}))
  for (const [kind, value] of Object.entries(kinds as Record<string, unknown>))
    test(`animated-background-filament stress ${prop} ${kind} paints without error @animated-background-filament`, async ({ page }) => {
      await openStory(page, BASE, DEFAULT, THEME);
      await setArgs(page, DEFAULT.id, { [prop]: value });
      expect(await stateOf(page), `the ${prop}=${kind} fixture keeps the artwork painting`).toEqual({ state: 'running', motion: ['running'], painted: true });
    });
