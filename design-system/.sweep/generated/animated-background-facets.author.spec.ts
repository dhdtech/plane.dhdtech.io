// Author spec for the "animated-background-facets" entry (§78). The generated
// animated-background-facets.spec.ts beside it carries the generic layers (frame, text, sizing, contrast,
// motion, gestures); THIS file adds what only the contract's prose can say -- each props[].effect, and
// each declared state's visible difference (running / paused / static-frame). The contract declares an
// empty keyboard map, a null focus entry and return, and no stress fixtures, so nothing is asserted for
// them -- assert nothing you were not told. Every title carries `@animated-background-facets`, so
// `--grep @animated-background-facets` selects exactly this file.
import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { openStory, setArgs, type Entry } from '../harness/story';

const BASE = process.env.SB_URL ?? 'http://127.0.0.1:6006';
const INDEX = JSON.parse(readFileSync(process.env.SB_INDEX ?? 'storybook-static/index.json', 'utf8'));
const contract = JSON.parse(readFileSync(new URL('../../contract.json', import.meta.url), 'utf8'));
const C = (contract as any).components.find((k: any) => k.id === 'animated-background-facets');

const STORIES: Entry[] = (Object.values(INDEX.entries) as Entry[])
  .filter((e) => e.type === 'story' && e.title.endsWith('/AnimatedBackgroundFacets'))
  .map((e) => ({ ...e, sizing: (C as any).sizing }));
const story = (name: string): Entry => {
  const e = STORIES.find((s) => s.name === name);
  if (!e) throw new Error(`the AnimatedBackgroundFacets group has no "${name}" story`);
  return e;
};
const DEFAULT = story('Default');
const THEME = 'light';

/** Open the frame, pinning `prefers-reduced-motion` so a host preference cannot flip the declared state. */
async function open(page: Page, reduce = false) {
  await page.emulateMedia({ reducedMotion: reduce ? 'reduce' : 'no-preference' });
  await openStory(page, BASE, DEFAULT, THEME);
}

const part = (page: Page, name: string) => page.locator(`[data-part="${name}"]`).first();
const stateOf = (page: Page) => part(page, 'root').getAttribute('data-state');
/** The effect layer's own markup: where the resolved palette lands. */
const effectHtml = (page: Page) => part(page, 'effect').evaluate((el) => el.outerHTML);
const effectOpacity = (page: Page) => part(page, 'effect').evaluate((el) => (el as HTMLElement).style.opacity);
const motionPlay = (page: Page) => page.locator('.ab-motion').first().evaluate((el) => getComputedStyle(el).animationPlayState);

// ── props[].effect — drive `when`, assert `observe` ──────────────────────────────────────────────────

test('animated-background-facets prop color supplies the single-color palette when colors is empty @animated-background-facets', async ({ page }) => {
  await open(page);
  await setArgs(page, DEFAULT.id, { color: '#123456', colors: [] });
  expect(await effectHtml(page), 'the effect uses the single supplied color as its palette').toContain('#123456');
  await setArgs(page, DEFAULT.id, { color: '   ' });
  expect(await effectHtml(page), 'an omitted color falls back to the design tokens').toContain('var(--color-artwork-1');
});

test('animated-background-facets prop colors uses the palette in order and takes precedence over color @animated-background-facets', async ({ page }) => {
  await open(page);
  await setArgs(page, DEFAULT.id, { colors: ['#aa0000', '#00bb00'], color: '#cccccc' });
  const html = await effectHtml(page);
  expect(html, 'the effect uses the supplied palette').toContain('#aa0000');
  expect(html.indexOf('#aa0000'), 'the palette is used in the order it was given').toBeLessThan(html.indexOf('#00bb00'));
  expect(html, 'a nonempty palette takes precedence over color').not.toContain('#cccccc');
  await setArgs(page, DEFAULT.id, { colors: ['   '], color: '#dd0000' });
  expect(await effectHtml(page), 'a palette with no usable entries falls back to color').toContain('#dd0000');
});

test('animated-background-facets prop opacity changes only the effect layer and clamps to 0..1 @animated-background-facets', async ({ page }) => {
  await open(page);
  await setArgs(page, DEFAULT.id, { opacity: 0.5 });
  expect(await effectOpacity(page), 'only the effect layer takes the supplied alpha').toBe('0.5');
  expect(await part(page, 'content').evaluate((el) => getComputedStyle(el).opacity), 'content remains fully opaque').toBe('1');
  await setArgs(page, DEFAULT.id, { opacity: 3 });
  expect(await effectOpacity(page), 'a finite value above 1 clamps to 1').toBe('1');
  await setArgs(page, DEFAULT.id, { opacity: -2 });
  expect(await effectOpacity(page), 'a finite value below 0 clamps to 0').toBe('0');
  await setArgs(page, DEFAULT.id, { opacity: Number.NaN });
  expect(await effectOpacity(page), 'a nonfinite value uses the default').toBe('1');
});

test('animated-background-facets prop paused freezes the frame and resumes when false @animated-background-facets', async ({ page }) => {
  await open(page);
  await setArgs(page, DEFAULT.id, { paused: true });
  expect(await stateOf(page), 'paused stops the animation at its current frame').toBe('paused');
  await setArgs(page, DEFAULT.id, { paused: false });
  expect(await stateOf(page), 'false resumes from that frame').toBe('running');
});

// ── states — each declared state's visible difference ────────────────────────────────────────────────

test('animated-background-facets state running runs the ambient motion @animated-background-facets', async ({ page }) => {
  await open(page);
  expect(await stateOf(page), 'the resting frame is running').toBe('running');
  expect(await motionPlay(page), 'the ambient motion runs').toBe('running');
});

test('animated-background-facets state paused freezes the ambient motion @animated-background-facets', async ({ page }) => {
  await open(page);
  await setArgs(page, DEFAULT.id, { paused: true });
  expect(await stateOf(page), 'the paused state is carried on the root').toBe('paused');
  expect(await motionPlay(page), 'the frozen frame runs no animation, visibly different from running').toBe('paused');
});

test('animated-background-facets state static-frame paints a composed still and stops @animated-background-facets', async ({ page }) => {
  await open(page, true);
  expect(await stateOf(page), 'reduced motion enters the static-frame state').toBe('static-frame');
  await expect(part(page, 'effect').locator('path, ellipse, rect, polygon, circle, line, polyline').first(), 'the still is composed, never blank').toBeAttached();
});
