// Author spec for the "animated-background-constellation" entry (§78). The generated
// animated-background-constellation.spec.ts carries the generic layers (frame, text, sizing, contrast, motion,
// gestures); THIS file adds what only the contract's prose can say -- each props[].effect, the keyboard map
// (empty here), the declared states' visible difference and the stress fixtures that apply. Every title
// carries `@animated-background-constellation`, so `--grep @animated-background-constellation` selects it.
//
// Storybook has NO actions addon and this entry declares no events, so a prop is driven by rewriting the
// story's args on the preview channel (`setArgs`), and the effect's ink is read straight off the SVG's
// serialized markup -- the palette lands there as the `color-mix()` base every element copies.
import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { openStory, setArgs, type Entry } from '../harness/story';
import { stressArgs } from '../../animated-background/AnimatedBackgroundConstellation.fixtures';

const BASE = process.env.SB_URL ?? 'http://127.0.0.1:6006';
const INDEX = JSON.parse(readFileSync(process.env.SB_INDEX ?? 'storybook-static/index.json', 'utf8'));
const contract = JSON.parse(readFileSync(new URL('../../contract.json', import.meta.url), 'utf8'));
const C = (contract as any).components.find((k: any) => k.id === 'animated-background-constellation');
const THEME = 'light';

const STORIES: Entry[] = (Object.values(INDEX.entries) as Entry[])
  .filter((e) => e.type === 'story' && e.title.endsWith('/AnimatedBackgroundConstellation'))
  .map((e) => ({ ...e, sizing: (C as any).sizing }));
const story = (name: string): Entry => {
  const e = STORIES.find((s) => s.name === name);
  if (!e) throw new Error(`the AnimatedBackgroundConstellation group has no "${name}" story`);
  return e;
};

const DEFAULT = story('Default');

const part = (name: string) => `[data-part="${name}"]`;
const partOf = (page: Page, name: string) => page.locator(part(name)).first();

/** The effect scene, serialized: the palette the component actually painted lands here, whatever the CSS does. */
const effectMarkup = (page: Page) => partOf(page, 'effect').evaluate((el) => el.innerHTML);
/** The visible motion carrier's play state -- the one computed property every declared state moves. */
const playState = (page: Page) => page.locator('.ab-motion').first().evaluate((el) => getComputedStyle(el).animationPlayState);
const stateOf = (page: Page) => partOf(page, 'root').evaluate((el) => el.getAttribute('data-state'));

// ── props[].effect — one test per declared effect ────────────────────────────────────────────────────

test('animated-background-constellation prop color paints the single color into the effect @animated-background-constellation', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await setArgs(page, DEFAULT.id, { color: 'rgb(1, 2, 3)', colors: [] });
  expect(await effectMarkup(page), 'with no usable colors the effect uses the single color as its whole palette').toContain('rgb(1, 2, 3)');
});

test('animated-background-constellation prop colors takes the palette in order over color @animated-background-constellation', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await setArgs(page, DEFAULT.id, { color: 'rgb(1, 2, 3)', colors: ['rgb(10, 20, 30)', 'rgb(40, 50, 60)'] });
  const markup = await effectMarkup(page);
  expect(markup.includes('rgb(10, 20, 30)') && markup.includes('rgb(40, 50, 60)'), 'the nonempty palette is painted into the effect').toBe(true);
  expect(markup, 'the nonempty palette takes precedence over color').not.toContain('rgb(1, 2, 3)');
});

test('animated-background-constellation prop opacity fades only the effect layer and clamps @animated-background-constellation', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await setArgs(page, DEFAULT.id, { opacity: 0.5 });
  expect(await partOf(page, 'effect').evaluate((el) => getComputedStyle(el).opacity), 'only the effect layer changes opacity').toBe('0.5');
  expect(await partOf(page, 'content').evaluate((el) => getComputedStyle(el).opacity), 'the content slot remains fully opaque').toBe('1');
  await setArgs(page, DEFAULT.id, { opacity: 2 });
  expect(await partOf(page, 'effect').evaluate((el) => getComputedStyle(el).opacity), 'a value above 1 clamps to 1').toBe('1');
});

test('animated-background-constellation prop paused freezes the frame and resumes it @animated-background-constellation', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await setArgs(page, DEFAULT.id, { paused: true });
  expect(await stateOf(page), 'paused=true stops the animation').toBe('paused');
  await setArgs(page, DEFAULT.id, { paused: false });
  expect(await stateOf(page), 'paused=false resumes from that frame').toBe('running');
});

// ── keyboard — key by key (the contract declares no keys, so nothing to assert) ───────────────────────

// `keyboard` is `{}` and `keys` is `[]` in the contract entry: the component declares no binding, so no
// key test is authored -- asserting a key here would be asserting something the contract never said.

// ── focus — entry and return ──────────────────────────────────────────────────────────────────────────

// `focus.entry` and `focus.return` are both null: the entry declares no focus contract, so nothing is
// asserted and the generated spec's a11y pass is the whole story.

// ── states — each declared state's visible difference ─────────────────────────────────────────────────

test('animated-background-constellation state running animates the motion layers @animated-background-constellation', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  expect(await stateOf(page), 'running is the state at rest').toBe('running');
  expect(await playState(page), 'the running state leaves the motion layers playing').toBe('running');
});

test('animated-background-constellation state paused visibly freezes the motion layers @animated-background-constellation', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  const running = await playState(page);
  await setArgs(page, DEFAULT.id, { paused: true });
  expect(await stateOf(page), 'the paused state is carried on the root').toBe('paused');
  const painted = await playState(page);
  expect(painted, 'the paused state stops the motion the running state shows').toBe('paused');
  expect(painted, 'the paused frame is visibly different from the running frame').not.toBe(running);
});

test('animated-background-constellation state static-frame is the still a reduced-motion host sees @animated-background-constellation', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openStory(page, BASE, DEFAULT, THEME);
  expect(await stateOf(page), 'the reduced-motion state is carried on the root').toBe('static-frame');
  // The still runs no animation (`animation: none` under `prefers-reduced-motion`) where the running state
  // does, and it still paints the composed artwork rather than blanking.
  expect(await page.locator('.ab-motion').first().evaluate((el) => getComputedStyle(el).animationName), 'the still runs no animation where the running state does').toBe('none');
  expect(await partOf(page, 'effect').evaluate((el) => el.querySelectorAll('path, circle, rect, ellipse').length), 'the still is the composed artwork, never blank').toBeGreaterThan(1);
});

// ── stress fixtures that apply (the contract declares none for this entry) ────────────────────────────

for (const [prop, kinds] of Object.entries(stressArgs)) for (const [kind, value] of Object.entries(kinds))
  test(`animated-background-constellation stress ${prop} ${kind} @animated-background-constellation`, async ({ page }) => {
    await openStory(page, BASE, DEFAULT, THEME);
    await setArgs(page, DEFAULT.id, { [prop]: value });
    expect(await stateOf(page), `the ${kind} stress value keeps the frame on its contract state`).toBe('running');
  });
