// Author spec for the "animated-background-circuit" entry (§78). The generated
// animated-background-circuit.spec.ts carries the generic layers (frame, text, sizing, contrast, motion);
// THIS file adds what only the contract's prose can say -- each props[].effect, the keyboard map, the
// declared states' visible difference and the stress fixtures. Every title carries
// `@animated-background-circuit`, so `--grep @animated-background-circuit` selects exactly this file.
//
// The entry declares no events and an empty keyboard map, with `focus.entry`/`focus.return` both null,
// so no key or focus is driven: the four props are observed off the rendered frame. Its `stressArgs`
// fixture is empty, so no stress case applies. `static-frame` is entered by the platform's
// prefers-reduced-motion setting, never by an arg -- the ReducedMotion story stubs the media query.
import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { openStory, setArgs, type Entry } from '../harness/story';
import { stressArgs } from '../../animated-background/AnimatedBackgroundCircuit.fixtures';

const BASE = process.env.SB_URL ?? 'http://127.0.0.1:6006';
const INDEX = JSON.parse(readFileSync(process.env.SB_INDEX ?? 'storybook-static/index.json', 'utf8'));
const contract = JSON.parse(readFileSync(new URL('../../contract.json', import.meta.url), 'utf8'));
const C = (contract as any).components.find((k: any) => k.id === 'animated-background-circuit');
const THEME = 'light';

const STORIES: Entry[] = (Object.values(INDEX.entries) as Entry[])
  .filter((e) => e.type === 'story' && e.title.endsWith('/AnimatedBackgroundCircuit'))
  .map((e) => ({ ...e, sizing: (C as any).sizing }));
const story = (name: string): Entry => {
  const e = STORIES.find((s) => s.name === name);
  if (!e) throw new Error(`the AnimatedBackgroundCircuit group has no "${name}" story`);
  return e;
};

const DEFAULT = story('Default');
const REDUCED = story('Reduced Motion');

const partOf = (page: Page, name: string) => page.locator(`[data-part="${name}"]`).first();
/** The effect layer's own markup -- the palette inks every stroke and stop, so a supplied color is visible here. */
const effectHtml = (page: Page) => partOf(page, 'effect').evaluate((el) => el.outerHTML);
/** Only the effect layer carries the artwork opacity; the content slot never does. */
const effectOpacity = (page: Page) => partOf(page, 'effect').evaluate((el) => (el as HTMLElement).style.opacity);
const contentStyle = (page: Page) => partOf(page, 'content').evaluate((el) => el.getAttribute('style') ?? '');
const stateOf = (page: Page) => partOf(page, 'root').getAttribute('data-state');
/** The frozen/unfrozen frame is the visible difference: the motion nodes' computed play-state. */
const motionStates = (page: Page) =>
  partOf(page, 'root').locator('.ab-motion').evaluateAll((els) => els.map((el) => getComputedStyle(el).animationPlayState));

// ── props[].effect — one exact expect per declared effect ────────────────────────────────────────────

test('animated-background-circuit prop color supplies a single-color palette and tokens when omitted @animated-background-circuit', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  expect(await effectHtml(page), 'an omitted color uses the design tokens').toContain('var(--color-artwork-1');
  await setArgs(page, DEFAULT.id, { color: '#ff0000', colors: [] });
  expect(await effectHtml(page), 'a supplied color with no usable palette is the effect single-color palette').toContain('#ff0000');
});

test('animated-background-circuit prop colors uses the palette in order and takes precedence over color @animated-background-circuit', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await setArgs(page, DEFAULT.id, { color: '#ff0000', colors: ['#00ff00', '#0000ff'] });
  const html = await effectHtml(page);
  expect(html, 'the palette is used in order').toContain('#00ff00');
  expect(html, 'the palette is used in order').toContain('#0000ff');
  expect(html, 'the palette takes precedence over color').not.toContain('#ff0000');
});

test('animated-background-circuit prop opacity fades only the effect layer and clamps to 0..1 @animated-background-circuit', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  expect(parseFloat(await effectOpacity(page)), 'the default opacity is 1').toBeCloseTo(1, 5);
  const cases: [Record<string, unknown>, number][] = [
    [{ opacity: 0.4 }, 0.4],
    [{ opacity: 5 }, 1],
    [{ opacity: -2 }, 0],
    [{ opacity: NaN }, 1],
  ];
  for (const [args, expected] of cases) {
    await setArgs(page, DEFAULT.id, args);
    expect(parseFloat(await effectOpacity(page)), `the effect layer opacity for ${JSON.stringify(args)}`).toBeCloseTo(expected, 5);
    expect(await contentStyle(page), 'the content slot remains fully opaque').not.toMatch(/opacity/);
  }
});

test('animated-background-circuit prop paused freezes the animation and resumes from that frame @animated-background-circuit', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await setArgs(page, DEFAULT.id, { paused: true });
  expect(await stateOf(page), 'paused=true puts the root in the paused state').toContain('paused');
  const frozen = await motionStates(page);
  expect(frozen.length, 'the artwork carries motion to freeze').toBeGreaterThan(0);
  expect(frozen.every((s) => s === 'paused'), 'the animation stops on the frame it is on').toBe(true);
  await setArgs(page, DEFAULT.id, { paused: false });
  expect(await stateOf(page), 'paused=false resumes the animation').toBe('running');
});

// ── states — each declared state's visible difference ────────────────────────────────────────────────

test('animated-background-circuit state running animates the artwork @animated-background-circuit', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  expect(await stateOf(page), 'the resting frame runs').toBe('running');
  expect((await motionStates(page)).some((s) => s === 'running'), 'the running frame animates its motion nodes').toBe(true);
});

test('animated-background-circuit state paused freezes the artwork @animated-background-circuit', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  const running = await stateOf(page);
  await setArgs(page, DEFAULT.id, { paused: true });
  const paused = await stateOf(page);
  expect(paused, 'the paused state is carried on the root').toContain('paused');
  expect(paused, 'the paused frame is a visible difference from the running frame').not.toBe(running);
  const frozen = await motionStates(page);
  expect(frozen.length, 'the artwork carries motion to freeze').toBeGreaterThan(0);
  expect(frozen.every((s) => s === 'paused'), 'the paused frame runs no animation').toBe(true);
});

test('animated-background-circuit state static-frame holds the composed still @animated-background-circuit', async ({ page }) => {
  await openStory(page, BASE, REDUCED, THEME);
  expect(await stateOf(page), 'reduced motion puts the root in the static-frame state').toBe('static-frame');
  const frozen = await motionStates(page);
  expect(frozen.length, 'the frozen frame is still the artwork').toBeGreaterThan(0);
  expect(frozen.every((s) => s === 'paused'), 'a static frame runs no animation').toBe(true);
  expect(await partOf(page, 'content').count(), 'content remains available').toBe(1);
});

// ── stress fixtures that apply ───────────────────────────────────────────────────────────────────────

for (const [kind, args] of Object.entries(stressArgs) as [string, Record<string, unknown>][]) {
  test(`animated-background-circuit stress ${kind} renders without defect @animated-background-circuit`, async ({ page }) => {
    await openStory(page, BASE, DEFAULT, THEME);
    await setArgs(page, DEFAULT.id, args);
    expect(await partOf(page, 'root').count(), `the ${kind} frame still renders one root`).toBe(1);
  });
}
