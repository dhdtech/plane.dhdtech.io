// Author spec for the "animated-background-prism" entry (§78). The generated animated-background-prism.spec.ts
// carries the generic layers (frame, text, sizing, contrast, motion, uniqueness); THIS file adds what only
// the contract's prose can say -- each props[].effect, the declared states' visible difference, and the
// keyboard/focus map where the contract declares one. Every title carries `@animated-background-prism`, so
// `--grep @animated-background-prism` selects exactly this file.
//
// Contract facts this file is bounded by: props are color/colors/opacity/paused; parts are root/effect/
// scrim/content; states are running/paused/static-frame; `keyboard` is `{}` and `focus.entry`/`focus.return`
// are both null, so no key and no focus traversal is asserted. `stressArgs` is empty for this entry.
import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { openStory, setArgs, type Entry } from '../harness/story';

const BASE = process.env.SB_URL ?? 'http://127.0.0.1:6006';
const INDEX = JSON.parse(readFileSync(process.env.SB_INDEX ?? 'storybook-static/index.json', 'utf8'));
const contract = JSON.parse(readFileSync(new URL('../../contract.json', import.meta.url), 'utf8'));
const C = (contract as any).components.find((k: any) => k.id === 'animated-background-prism');
const THEME = 'light';

const STORIES: Entry[] = (Object.values(INDEX.entries) as Entry[])
  .filter((e) => e.type === 'story' && e.title.endsWith('/AnimatedBackgroundPrism'))
  .map((e) => ({ ...e, sizing: (C as any).sizing }));
const story = (name: string): Entry => {
  const e = STORIES.find((s) => s.name === name);
  if (!e) throw new Error(`the AnimatedBackgroundPrism group has no "${name}" story`);
  return e;
};

const DEFAULT = story('Default');
const PAUSED = story('Paused');
const REDUCED = story('Reduced Motion');

// The four declared parts, read by their contract name.
const part = (name: string) => `[data-part="${name}"]`;
const effect = (page: Page) => page.locator(part('effect')).first();
const content = (page: Page) => page.locator(part('content')).first();
const root = (page: Page) => page.locator(part('root')).first();
const motionNodes = (page: Page) => page.locator(`${part('effect')} .ab-motion`);

const state = (page: Page) => root(page).getAttribute('data-state');
const effectMarkup = (page: Page) => effect(page).evaluate((el) => el.innerHTML);
const effectOpacity = (page: Page) => effect(page).evaluate((el) => getComputedStyle(el).opacity);
const contentOpacity = (page: Page) => content(page).evaluate((el) => getComputedStyle(el).opacity);
const motionPlay = (page: Page) =>
  motionNodes(page).evaluateAll((els) => els.map((el) => getComputedStyle(el).animationPlayState));

// ── props[].effect — one exact expect per declared effect ─────────────────────────────────────────────

test('animated-background-prism prop color supplies a single-color palette, omitted color falls to tokens @animated-background-prism', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  expect(await effectMarkup(page), 'omitted color uses the design tokens').toContain('var(--color-artwork-1');
  await setArgs(page, DEFAULT.id, { color: '#123456' });
  expect(await effectMarkup(page), 'the effect uses the supplied single-color palette').toContain('#123456');
});

test('animated-background-prism prop colors uses the palette in order, over color, and [] falls back to color @animated-background-prism', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await setArgs(page, DEFAULT.id, { color: '#ff0000', colors: ['#00ff00', '#0000ff'] });
  const markup = await effectMarkup(page);
  expect(markup.indexOf('#00ff00'), 'the first palette entry is painted in palette order, before the second').toBeLessThan(markup.indexOf('#0000ff'));
  expect(markup.indexOf('#00ff00'), 'a nonempty palette is used').toBeGreaterThan(-1);
  expect(markup, 'the palette takes precedence over color').not.toContain('#ff0000');
  await setArgs(page, DEFAULT.id, { color: '#ff0000', colors: [] });
  expect(await effectMarkup(page), 'an empty palette falls back to color').toContain('#ff0000');
});

test('animated-background-prism prop opacity fades only the effect layer and clamps to 0..1 @animated-background-prism', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await setArgs(page, DEFAULT.id, { opacity: 0.4 });
  expect(await effectOpacity(page), 'the effect layer takes the finite opacity it was given').toBe('0.4');
  expect(await contentOpacity(page), 'content remains fully opaque').toBe('1');
  await setArgs(page, DEFAULT.id, { opacity: 5 });
  expect(await effectOpacity(page), 'a value over 1 clamps to 1').toBe('1');
  await setArgs(page, DEFAULT.id, { opacity: -2 });
  expect(await effectOpacity(page), 'a value under 0 clamps to 0').toBe('0');
  await setArgs(page, DEFAULT.id, { opacity: 0.25 });
  await setArgs(page, DEFAULT.id, { opacity: Infinity });
  expect(await effectOpacity(page), 'a nonfinite opacity uses the default 1').toBe('1');
});

test('animated-background-prism prop paused=true stops the animation and false resumes it @animated-background-prism', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await setArgs(page, DEFAULT.id, { paused: true });
  expect(await state(page), 'paused true puts the root in the paused state').toBe('paused');
  expect(new Set(await motionPlay(page)), 'a paused animation does not advance').toEqual(new Set(['paused']));
  await setArgs(page, DEFAULT.id, { paused: false });
  expect(await state(page), 'paused false resumes the animation').toBe('running');
  expect(new Set(await motionPlay(page)), 'the resumed animation runs again').toEqual(new Set(['running']));
});

// ── states — each declared state's visible difference ─────────────────────────────────────────────────

test('animated-background-prism state running advances every motion node @animated-background-prism', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  expect(await state(page), 'the running state is carried on the root').toBe('running');
  expect(new Set(await motionPlay(page)), 'a running frame advances').toEqual(new Set(['running']));
});

test('animated-background-prism state paused freezes every motion node, distinct from running @animated-background-prism', async ({ page }) => {
  await openStory(page, BASE, PAUSED, THEME);
  expect(await state(page), 'the paused state is carried on the root').toBe('paused');
  expect(new Set(await motionPlay(page)), 'a paused frame freezes every motion node').toEqual(new Set(['paused']));
});

test('animated-background-prism state static-frame is a composed non-blank still, distinct from paused @animated-background-prism', async ({ page }) => {
  await openStory(page, BASE, REDUCED, THEME);
  expect(await state(page), 'reduced motion puts the root in the static-frame state').toBe('static-frame');
  expect(new Set(await motionPlay(page)), 'a frozen frame runs no animation').toEqual(new Set(['paused']));
  expect(await effect(page).locator('path, circle, rect, ellipse').count(), 'the still is the complete artwork, never blank').toBeGreaterThan(1);
});
