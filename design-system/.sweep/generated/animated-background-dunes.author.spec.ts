// Author spec for the "animated-background-dunes" entry (§78). The generated animated-background-dunes.spec.ts
// carries the generic layers (frame, text, sizing, contrast, motion, gestures); THIS file adds what only the
// contract's prose can say -- each props[].effect, the keyboard map, focus.entry/return, each declared
// state's visible difference and the stress fixtures that apply.
//
// The entry declares NO keyboard map ({}), NO focus.entry/return (both null) and NO stress fixtures
// (stressArgs = {}), so those three sections assert nothing -- there is nothing the contract tells us to
// assert there. Every title carries `@animated-background-dunes`, so `--grep @animated-background-dunes`
// selects exactly this file.
import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { openStory, setArgs, type Entry } from '../harness/story';

const BASE = process.env.SB_URL ?? 'http://127.0.0.1:6006';
const INDEX = JSON.parse(readFileSync(process.env.SB_INDEX ?? 'storybook-static/index.json', 'utf8'));
const contract = JSON.parse(readFileSync(new URL('../../contract.json', import.meta.url), 'utf8'));
const C = (contract as any).components.find((k: any) => k.id === 'animated-background-dunes');
const THEME = 'light';

const STORIES: Entry[] = (Object.values(INDEX.entries) as Entry[])
  .filter((e) => e.type === 'story' && e.title.endsWith('/AnimatedBackgroundDunes'))
  .map((e) => ({ ...e, sizing: (C as any).sizing }));
const story = (name: string): Entry => {
  const e = STORIES.find((s) => s.name === name);
  if (!e) throw new Error(`the AnimatedBackgroundDunes group has no "${name}" story`);
  return e;
};

const DEFAULT = story('Default');
const PAUSED = story('Paused');
const REDUCED = story('Reduced Motion');

const rootOf = (page: Page) => page.locator('[data-part="root"]').first();
const effectOf = (page: Page) => page.locator('[data-part="effect"]').first();
const contentOf = (page: Page) => page.locator('[data-part="content"]').first();

/** The effect's rendered markup -- the scene resolves its palette and opacity into it, so the single
 *  color, the palette order and the token fallback are read here exactly as the contract's steps read them. */
const effectHtml = (page: Page) => effectOf(page).evaluate((el) => el.outerHTML);
/** The declared states, off the root's `data-state` (whitespace-split, like the contract's own reader). */
const stateOf = (page: Page) => rootOf(page).evaluate((el) => (el.getAttribute('data-state') ?? '').split(/\s+/).filter(Boolean));
const rootClass = (page: Page) => rootOf(page).evaluate((el) => el.className);
const effectOpacity = (page: Page) => effectOf(page).evaluate((el) => (el as unknown as HTMLElement).style.opacity);
const contentOpacity = (page: Page) => contentOf(page).evaluate((el) => (el as unknown as HTMLElement).style.opacity);
const artCount = (page: Page) => effectOf(page).evaluate((el) => el.querySelectorAll('path,circle,rect,ellipse,polygon').length);
/** The NUMBERED design tokens only: `--color-artwork-1/2/3`. The tint and shade targets are not numbered and
 *  are read even when a color is supplied, so a bare `--color-artwork-` match would be a false positive. */
const tokenReads = (html: string) => (html.match(/var\(--color-artwork-\d/g) ?? []).length;

// ── props[].effect — one exact expect per declared effect ────────────────────────────────────────────

test('animated-background-dunes prop color uses the single-color palette, and an omitted color uses the tokens @animated-background-dunes', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  const omitted = await effectHtml(page);
  expect(tokenReads(omitted), 'an omitted color falls back to the numbered design tokens').toBeGreaterThan(0);
  await setArgs(page, DEFAULT.id, { color: 'rgb(1, 2, 3)', colors: [] });
  const html = await effectHtml(page);
  expect(html, 'the effect uses the single color supplied as color').toContain('rgb(1, 2, 3)');
  expect(tokenReads(html), 'a supplied color does not still read the numbered design tokens').toBe(0);
});

test('animated-background-dunes prop colors uses the nonempty palette in order over color, and an empty palette falls back @animated-background-dunes', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await setArgs(page, DEFAULT.id, { color: 'rgb(1, 2, 3)', colors: ['rgb(4, 5, 6)', 'rgb(7, 8, 9)'] });
  const html = await effectHtml(page);
  expect(html, 'the effect uses every color of the supplied palette').toContain('rgb(4, 5, 6)');
  expect(html.indexOf('rgb(4, 5, 6)') < html.indexOf('rgb(7, 8, 9)'), 'the palette is used in the supplied order').toBe(true);
  expect(html.includes('rgb(1, 2, 3)'), 'the palette takes precedence over color').toBe(false);
  await setArgs(page, DEFAULT.id, { color: 'rgb(1, 2, 3)', colors: [] });
  expect(await effectHtml(page), 'an empty palette falls back to color').toContain('rgb(1, 2, 3)');
});

test('animated-background-dunes prop opacity changes only the effect layer and clamps finite values @animated-background-dunes', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await setArgs(page, DEFAULT.id, { opacity: 0.4 });
  expect(await effectOpacity(page), 'a finite opacity passes through to the effect layer').toBe('0.4');
  expect(await contentOpacity(page), 'content remains fully opaque -- the content slot carries no opacity of its own').toBe('');
  await setArgs(page, DEFAULT.id, { opacity: 2 });
  expect(await effectOpacity(page), 'a finite opacity clamps up to 1').toBe('1');
  await setArgs(page, DEFAULT.id, { opacity: -1 });
  expect(await effectOpacity(page), 'a finite opacity clamps down to 0').toBe('0');
});

test('animated-background-dunes prop opacity uses the default for a nonfinite value @animated-background-dunes', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await setArgs(page, DEFAULT.id, { opacity: Number.POSITIVE_INFINITY });
  expect(await effectOpacity(page), 'a nonfinite opacity uses the default 1').toBe('1');
});

test('animated-background-dunes prop paused stops the frame and resumes it @animated-background-dunes', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await setArgs(page, DEFAULT.id, { paused: true });
  expect(await stateOf(page), 'paused=true stops the frame in the paused state').toContain('paused');
  await setArgs(page, DEFAULT.id, { paused: false });
  expect(await stateOf(page), 'paused=false resumes the frame to running').toContain('running');
});

// ── states — each declared state's visible difference ────────────────────────────────────────────────

test('animated-background-dunes state running animates the ambient layers @animated-background-dunes', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  expect(await stateOf(page), 'the resting frame carries the running state').toContain('running');
  const names = await effectOf(page).locator('.ab-motion').evaluateAll((els) =>
    els.map((el) => (el as unknown as HTMLElement).style.animationName));
  expect(names.some((n) => n && n !== ''), 'the running frame carries ambient layers with an animation to run').toBe(true);
});

test('animated-background-dunes state paused holds every ambient layer still @animated-background-dunes', async ({ page }) => {
  await openStory(page, BASE, PAUSED, THEME);
  expect(await stateOf(page), 'the paused frame carries the paused state').toContain('paused');
  expect(await rootClass(page), 'the paused frame carries the play-state rule that holds the ambient layers still').toContain('animation-play-state:paused');
});

test('animated-background-dunes state static-frame paints a complete still and holds it @animated-background-dunes', async ({ page }) => {
  await openStory(page, BASE, REDUCED, THEME);
  expect(await stateOf(page), 'under the platform reduced-motion preference the frame carries the static-frame state').toContain('static-frame');
  expect(await rootClass(page), 'the static frame carries the play-state rule that holds the ambient layers still').toContain('animation-play-state:paused');
  expect(await artCount(page), 'the frozen still is the complete artwork, never blank').toBeGreaterThan(0);
});
