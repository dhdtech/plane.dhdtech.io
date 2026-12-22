// Author spec for the "animated-background-topography" entry (§78). The generated
// animated-background-topography.spec.ts carries the generic layers (frame, text, sizing, contrast,
// motion, gesture); THIS file adds what only the contract's prose can say -- each props[].effect, the
// declared states' visible difference and the stress fixtures. The contract declares NO keyboard map
// (`keyboard: {}`), NO focus entry/return (`focus.entry: null`, `focus.return: null`) and NO stress
// fixtures (`stressArgs: {}`), so nothing is asserted for those -- nothing was told.
//
// The effect layer is an aria-hidden SVG; its colours are read off the inline `stop-color` styles the
// scene paints, exactly as the contract's own step reads them. Storybook has NO actions addon, so a
// driven arg is delivered through the preview channel (`updateStoryArgs`), in-page.
import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { openStory, type Entry } from '../harness/story';
import { stressArgs } from '../../animated-background/AnimatedBackgroundTopography.fixtures';

const BASE = process.env.SB_URL ?? 'http://127.0.0.1:6006';
const INDEX = JSON.parse(readFileSync(process.env.SB_INDEX ?? 'storybook-static/index.json', 'utf8'));
const contract = JSON.parse(readFileSync(new URL('../../contract.json', import.meta.url), 'utf8'));
const C = (contract as any).components.find((k: any) => k.id === 'animated-background-topography');
const THEME = 'light';

const STORIES: Entry[] = (Object.values(INDEX.entries) as Entry[])
  .filter((e) => e.type === 'story' && e.title.endsWith('/AnimatedBackgroundTopography'))
  .map((e) => ({ ...e, sizing: (C as any).sizing }));
const story = (name: string): Entry => {
  const e = STORIES.find((s) => s.name === name);
  if (!e) throw new Error(`the AnimatedBackgroundTopography group has no "${name}" story`);
  return e;
};

const DEFAULT = story('Default');
const PAUSED = story('Paused');
const REDUCED = story('Reduced Motion');

// One tolerant warm-up per worker. A cold Vite module graph on the shared dev server can outlast the
// harness gate's short per-assertion timeouts, which is the generated spec's exposure too. Opening the
// frame once here resolves the graph so the real tests below open warm; any error is swallowed -- this
// is a warm-up, never an assertion, so it can neither pass nor fail the run's coverage.
test.beforeAll(async ({ browser }) => {
  const page = await browser.newPage();
  try { await openStory(page, BASE, DEFAULT, THEME); } catch { /* warm-up only */ }
  await page.close();
});

const part = (name: string) => `[data-part="${name}"]`;
const partOf = (page: Page, name: string) => page.locator(part(name)).first();

/** A story's `beforeEach` is the only thing that freezes `prefers-reduced-motion`; the ones that do not
 *  stub it must be driven against an explicit host preference so `running`/`paused` are deterministic. */
const noReduce = (page: Page) => page.emulateMedia({ reducedMotion: 'no-preference' });

/** Deliver changed args through the preview channel; resolves on the re-render they cause. */
async function drive(page: Page, storyId: string, args: Record<string, unknown>) {
  await page.evaluate(({ storyId, args }) => new Promise<void>((done) => {
    const ch = (window as any).__STORYBOOK_ADDONS_CHANNEL__;
    ch.once('storyRendered', () => requestAnimationFrame(() => { const R = (window as any).__STORYBOOK_PREVIEW__?.currentRender; const P = ['loading', 'beforeEach', 'rendering', 'playing', 'afterEach']; const w = () => { const ph = R?.phase; if (typeof ph === 'string' && !P.includes(ph)) done(); else setTimeout(w, 50); }; w(); }));
    ch.emit('updateStoryArgs', { storyId, updatedArgs: args });
  }), { storyId, args });
}

/** Opacity's nonfinite cases (`NaN`, `Infinity`) cannot cross the evaluate boundary as numbers, so the
 *  number is built INSIDE the page from a token and delivered through the same channel. */
async function driveOpacity(page: Page, storyId: string, spec: 'finite' | 'above' | 'below' | 'nan' | 'inf') {
  await page.evaluate(({ storyId, spec }) => new Promise<void>((done) => {
    const value = spec === 'finite' ? 0.3 : spec === 'above' ? 1.5 : spec === 'below' ? -1 : spec === 'nan' ? NaN : Infinity;
    const ch = (window as any).__STORYBOOK_ADDONS_CHANNEL__;
    ch.once('storyRendered', () => requestAnimationFrame(() => { const R = (window as any).__STORYBOOK_PREVIEW__?.currentRender; const P = ['loading', 'beforeEach', 'rendering', 'playing', 'afterEach']; const w = () => { const ph = R?.phase; if (typeof ph === 'string' && !P.includes(ph)) done(); else setTimeout(w, 50); }; w(); }));
    ch.emit('updateStoryArgs', { storyId, updatedArgs: { opacity: value } });
  }), { storyId, spec });
}

/** The two plain inks of the ground gradient, in stop order -- the single/palette read. */
const groundInks = (page: Page) => page.evaluate(() => {
  const g = document.querySelector('[data-part="effect"] radialGradient[id$="-ground"]');
  return Array.from(g?.querySelectorAll('stop') ?? []).map((s) => (s as SVGElement).style.stopColor);
});
/** Every non-gradient ink the artwork paints with -- what an undeclared palette entry would show up in. */
const plainInks = (page: Page) => page.evaluate(() => Array.from(document.querySelectorAll('[data-part="effect"] stop'))
  .map((s) => (s as SVGElement).style.stopColor)
  .filter((v) => v.length > 0 && !v.startsWith('color-mix')));
const effectOpacity = (page: Page) => partOf(page, 'effect').evaluate((el) => (el as HTMLElement).style.opacity);
const inlineOpacity = (page: Page, name: string) => partOf(page, name).evaluate((el) => (el as HTMLElement).style.opacity);
const state = (page: Page) => partOf(page, 'root').evaluate((el) => el.getAttribute('data-state'));
const artCount = (page: Page) => page.evaluate(() => document.querySelectorAll('[data-part="effect"] path, [data-part="effect"] circle, [data-part="effect"] rect, [data-part="effect"] ellipse').length);
const motion = (page: Page) => page.evaluate(() => Array.from(document.querySelectorAll('.ab-motion')).map((e) => getComputedStyle(e).animationPlayState));

// ── props[].effect — one exact expect per declared effect ────────────────────────────────────────────

test('animated-background-topography prop color uses the single-color palette, omitted color uses tokens @animated-background-topography', async ({ page }) => {
  await noReduce(page);
  await openStory(page, BASE, DEFAULT, THEME);
  const single = 'var(--probe-single)';
  await drive(page, DEFAULT.id, { color: single, colors: [] });
  const inks = await groundInks(page);
  expect(inks[0], 'the supplied color is the palette').toBe(single);
  expect(inks[1], 'a one-entry palette repeats its single color').toBe(single);
  expect(new Set(await plainInks(page)), 'the effect paints with this one color only').toEqual(new Set([single]));
  await drive(page, DEFAULT.id, { color: '', colors: [] });
  expect((await groundInks(page))[0], 'an omitted color falls back to the first design token').toBe('var(--color-artwork-1, currentColor)');
});

test('animated-background-topography prop colors uses the nonempty palette in order, over color @animated-background-topography', async ({ page }) => {
  await noReduce(page);
  await openStory(page, BASE, DEFAULT, THEME);
  const a = 'var(--probe-a)', b = 'var(--probe-b)', c = 'var(--probe-c)';
  await drive(page, DEFAULT.id, { colors: [a, b, c], color: 'var(--probe-overridden)' });
  const inks = await groundInks(page);
  expect(inks[0], 'the palette is used in declared order').toBe(a);
  expect(inks[1], 'the palette is used in declared order').toBe(b);
  expect(new Set(await plainInks(page)), 'every palette entry is painted, still in order').toEqual(new Set([a, b, c]));
  await drive(page, DEFAULT.id, { colors: [''], color: a });
  expect((await groundInks(page))[0], 'an empty palette falls back to color').toBe(a);
});

test('animated-background-topography prop opacity fades only the effect layer and clamps @animated-background-topography', async ({ page }) => {
  await noReduce(page);
  await openStory(page, BASE, DEFAULT, THEME);
  await driveOpacity(page, DEFAULT.id, 'finite');
  expect(Number(await effectOpacity(page)), 'a finite opacity is applied to the effect').toBeCloseTo(0.3);
  expect(await inlineOpacity(page, 'content'), 'only the effect layer changes opacity').toBe('');
  expect(await inlineOpacity(page, 'root'), 'only the effect layer changes opacity').toBe('');
  await driveOpacity(page, DEFAULT.id, 'above');
  expect(Number(await effectOpacity(page)), 'a value above 1 clamps to 1').toBe(1);
  await driveOpacity(page, DEFAULT.id, 'below');
  expect(Number(await effectOpacity(page)), 'a value below 0 clamps to 0').toBe(0);
  await driveOpacity(page, DEFAULT.id, 'nan');
  expect(Number(await effectOpacity(page)), 'a nonfinite opacity uses the default').toBe(1);
  await driveOpacity(page, DEFAULT.id, 'inf');
  expect(Number(await effectOpacity(page)), 'a nonfinite opacity uses the default').toBe(1);
});

test('animated-background-topography prop paused stops the frame and resumes when false @animated-background-topography', async ({ page }) => {
  await noReduce(page);
  await openStory(page, BASE, DEFAULT, THEME);
  await drive(page, DEFAULT.id, { paused: true });
  expect(await state(page), 'paused true carries the paused state').toBe('paused');
  expect((await motion(page)).every((s) => s === 'paused'), 'the stopped frame runs no animation').toBe(true);
  await drive(page, DEFAULT.id, { paused: false });
  expect(await state(page), 'paused false resumes the running state').toBe('running');
});

// ── keyboard / focus — the contract declares none ────────────────────────────────────────────────────
// `keyboard: {}` and `focus.entry: null`, `focus.return: null` in contract.json: there is no key to press
// and no focus handoff to assert, so nothing is asserted. Asserting nothing is the correct coverage here.

// ── states — each declared state's visible difference ────────────────────────────────────────────────

test('animated-background-topography state running animates its composed frame @animated-background-topography', async ({ page }) => {
  await noReduce(page);
  await openStory(page, BASE, DEFAULT, THEME);
  expect(await state(page), 'the resting frame is running').toBe('running');
  expect(await artCount(page), 'a running frame is composed, never blank').toBeGreaterThan(0);
  expect((await motion(page)).every((s) => s === 'running'), 'a running frame animates').toBe(true);
});

test('animated-background-topography state paused freezes the running frame @animated-background-topography', async ({ page }) => {
  await openStory(page, BASE, PAUSED, THEME);
  expect(await state(page), 'paused is reachable and carried').toBe('paused');
  expect(await artCount(page), 'a paused frame is still the complete artwork').toBeGreaterThan(0);
  const moving = await motion(page);
  expect(moving.length, 'the paused frame keeps its motion layers to freeze').toBeGreaterThan(0);
  expect(moving.every((s) => s === 'paused'), 'the paused state is a visible difference from running').toBe(true);
});

test('animated-background-topography state static-frame paints a composed still under reduced motion @animated-background-topography', async ({ page }) => {
  await openStory(page, BASE, REDUCED, THEME);
  expect(await state(page), 'reduced motion renders its declared state').toBe('static-frame');
  expect(await artCount(page), 'the static frame is a composed non-blank still').toBeGreaterThan(1);
  expect((await motion(page)).every((s) => s === 'paused'), 'the static frame stops').toBe(true);
});

// ── stress fixtures that apply ───────────────────────────────────────────────────────────────────────
// contract.json declares `stressArgs: {}` for this entry: no stress fixture applies, so this loop is
// empty and emits no test. It reads the exported map rather than a literal so a future fixture is picked
// up without a rewrite.
for (const [prop, kinds] of Object.entries(stressArgs)) for (const [kind, value] of Object.entries(kinds as Record<string, unknown>))
  test(`animated-background-topography stress ${prop} ${kind} @animated-background-topography`, async ({ page }) => {
    await noReduce(page);
    await openStory(page, BASE, DEFAULT, THEME);
    await drive(page, DEFAULT.id, { [prop]: value });
    expect(await artCount(page), 'a stress value still paints the artwork').toBeGreaterThan(0);
  });
