// Author spec for the "animated-background-undertow" entry (§78). The generated
// animated-background-undertow.spec.ts carries the generic layers (canvas frame, text, contrast,
// sizing, motion, residue, a11y); THIS file adds what only the contract's prose can say -- each
// props[].effect as one exact expect, and each declared state's visible difference. The entry
// declares no `keyboard` map, no `focus.entry`/`focus.return` and no stress fixtures, so nothing is
// authored for them: this file asserts nothing it was not told. Every test title carries
// `@animated-background-undertow`, so `--grep @animated-background-undertow` selects exactly this file.
//
// Storybook has NO actions addon (`features.actions:false`) and this entry routes no events
// (`events: []`), so a runtime arg change is driven straight through the preview channel with the
// harness `setArgs` and read back off the live DOM.
import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { openStory, setArgs, type Entry } from '../harness/story';

const BASE = process.env.SB_URL ?? 'http://127.0.0.1:6006';
const INDEX = JSON.parse(readFileSync(process.env.SB_INDEX ?? 'storybook-static/index.json', 'utf8'));
const contract = JSON.parse(readFileSync(new URL('../../contract.json', import.meta.url), 'utf8'));
const C = (contract as any).components.find((k: any) => k.id === 'animated-background-undertow');
const THEME = 'light';

const STORIES: Entry[] = (Object.values(INDEX.entries) as Entry[])
  .filter((e) => e.type === 'story' && e.title.endsWith('/AnimatedBackgroundUndertow'))
  .map((e) => ({ ...e, sizing: (C as any).sizing }));
const story = (name: string): Entry => {
  const e = STORIES.find((s) => s.name === name);
  if (!e) throw new Error(`the AnimatedBackgroundUndertow group has no "${name}" story`);
  return e;
};

const DEFAULT = story('Default');
const REDUCED = story('Reduced Motion');

const part = (name: string) => `[data-part="${name}"]`;
const partOf = (page: Page, name: string) => page.locator(part(name)).first();

/** Every inline style the artwork stamps inside the effect layer, in document order. Both the palette
 *  (`ink(palette, i)` feeds the `stop-color`/`stroke` of every band) and the layer opacity live here,
 *  so one read resolves the art the contract's `color`/`colors`/`opacity` effects talk about. */
const effectPaint = (page: Page) =>
  partOf(page, 'effect').evaluate((svg) => [...svg.querySelectorAll('[style]')].map((n) => n.getAttribute('style') ?? ''));

/** The painted frame, read off the two parts the contract names: the effect layer's opacity and the
 *  content slot's opacity, plus the declared state and whether the art is actually in motion. */
const frame = (page: Page) =>
  page.evaluate(() => {
    const root = document.querySelector('[data-part="root"]') as HTMLElement;
    const motion = [...root.querySelectorAll('.ab-motion')].map((n) => getComputedStyle(n).animationPlayState);
    return {
      state: root.getAttribute('data-state'),
      opacity: getComputedStyle(root.querySelector('[data-part="effect"]') as Element).opacity,
      content: getComputedStyle(root.querySelector('[data-part="content"]') as Element).opacity,
      play: motion.length ? motion[0] : null,
    };
  });

// ── props[].effect — one exact expect per declared effect ────────────────────────────────────────────

test('animated-background-undertow prop color paints the single-colour palette when colors is empty @animated-background-undertow', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  const tokens = await effectPaint(page); // Default carries colors: [] and no color
  await setArgs(page, DEFAULT.id, { color: '#ff0000', colors: [] });
  const single = await effectPaint(page);
  expect({
    usesTheSingleColour: single.some((s) => s.includes('#ff0000')),
    dropsTheTokenPalette: single.every((s) => !s.includes('--color-artwork-1')),
    omittedUsesDesignTokens: tokens.some((s) => s.includes('var(--color-artwork-1')),
  }, 'a supplied color is the whole one-entry palette; omitted with no colors, the effect falls back to the design tokens').toEqual({
    usesTheSingleColour: true,
    dropsTheTokenPalette: true,
    omittedUsesDesignTokens: true,
  });
});

test('animated-background-undertow prop colors uses the palette in order and takes precedence over color @animated-background-undertow', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await setArgs(page, DEFAULT.id, { color: '#ff0000', colors: ['#00ff00', '#0000ff'] });
  const paint = await effectPaint(page);
  const joined = paint.join('\n');
  expect({
    firstEntryFirst: paint[0]?.includes('#00ff00') ?? false,
    secondEntryPainted: joined.includes('#0000ff'),
    colorIsIgnored: !joined.includes('#ff0000'),
  }, 'a nonempty palette is used in order and overrides the single color').toEqual({
    firstEntryFirst: true,
    secondEntryPainted: true,
    colorIsIgnored: true,
  });
});

test('animated-background-undertow prop opacity moves only the effect layer, clamped to 0..1 @animated-background-undertow', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  const sample = async (opacity: number) => {
    await setArgs(page, DEFAULT.id, { opacity });
    const f = await frame(page);
    return { effect: f.opacity, content: f.content };
  };
  const quarter = await sample(0.25);
  const over = await sample(5);
  const under = await sample(-3);
  expect({ quarter, over, under }, 'opacity reaches the effect layer alone; finite values clamp to 0..1 and the content slot never dims').toEqual({
    quarter: { effect: '0.25', content: '1' },
    over: { effect: '1', content: '1' },
    under: { effect: '0', content: '1' },
  });
});

test('animated-background-undertow prop paused freezes the current frame and resumes it @animated-background-undertow', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await setArgs(page, DEFAULT.id, { paused: true });
  const frozen = await frame(page);
  await setArgs(page, DEFAULT.id, { paused: false });
  const resumed = await frame(page);
  expect({
    frozen: { state: frozen.state, play: frozen.play },
    resumed: { state: resumed.state, play: resumed.play },
  }, 'paused stops the animation where it is, and running picks the same frame back up').toEqual({
    frozen: { state: 'paused', play: 'paused' },
    resumed: { state: 'running', play: 'running' },
  });
});

// ── states — each declared state's visible difference ────────────────────────────────────────────────

test('animated-background-undertow state running keeps the effect in motion @animated-background-undertow', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  const f = await frame(page);
  expect({ state: f.state, play: f.play }, 'the running state is declared and its artwork animates').toEqual({ state: 'running', play: 'running' });
});

test('animated-background-undertow state paused freezes the effect @animated-background-undertow', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await setArgs(page, DEFAULT.id, { paused: true });
  const f = await frame(page);
  expect({ state: f.state, play: f.play }, 'the paused state is declared and its artwork is frozen, visibly different from running').toEqual({ state: 'paused', play: 'paused' });
});

test('animated-background-undertow state static-frame freezes a complete still under reduced motion @animated-background-undertow', async ({ page }) => {
  await openStory(page, BASE, REDUCED, THEME);
  const f = await frame(page);
  expect({ state: f.state, play: f.play }, 'reduced motion declares the static frame and stops the artwork, visibly different from running').toEqual({ state: 'static-frame', play: 'paused' });
});
