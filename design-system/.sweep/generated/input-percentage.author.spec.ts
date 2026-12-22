// Author spec for the "input-percentage" entry (§10). The generated input-percentage.spec.ts carries the
// generic layers (frame, text, sizing, contrast, motion, gestures); THIS file adds what only the contract's
// prose can say -- each props[].effect, the keyboard map, the declared states' visible difference and the
// stress fixture that applies. Every title carries `@input-percentage`, so `--grep @input-percentage`
// selects exactly this file.
//
// Two facts about THIS component drive the shape below. Its stories carry a `play` that types into the
// control, so a frame read the moment the story renders is a frame the play is still mutating -- the spec
// waits for the field to settle before it asserts. And `useField` only re-derives the text from the `value`
// prop when that prop actually CHANGES (input-text/useField.tsx:132), which a `drive` to the story's own
// value never does -- so a value the story already holds is re-driven through a sentinel first.
//
// Storybook has NO actions addon (`features.actions:false`), so a routed event would be observed by
// installing the callback as an argument; no effect here needs one.
import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { openStory, type Entry } from '../harness/story';
import { stressArgs } from '../../input-percentage/InputPercentage.fixtures';

const BASE = process.env.SB_URL ?? 'http://127.0.0.1:6006';
const INDEX = JSON.parse(readFileSync(process.env.SB_INDEX ?? 'storybook-static/index.json', 'utf8'));
const contract = JSON.parse(readFileSync(new URL('../../contract.json', import.meta.url), 'utf8'));
const C = (contract as any).components.find((k: any) => k.id === 'input-percentage');
const THEME = 'light';

const STORIES: Entry[] = (Object.values(INDEX.entries) as Entry[])
  .filter((e) => e.type === 'story' && e.title.endsWith('/InputPercentage'))
  .map((e) => ({ ...e, sizing: (C as any).sizing }));
const story = (name: string): Entry => {
  const e = STORIES.find((s) => s.name === name);
  if (!e) throw new Error(`the InputPercentage group has no "${name}" story`);
  return e;
};

const DEFAULT = story('Default');
const DISABLED = story('Disabled');
const INVALID = story('Invalid');
const ERROR = story('Error');

const part = (name: string) => `[data-part="${name}"]`;
const partOf = (page: Page, name: string) => page.locator(part(name)).first();
const controlValue = (page: Page) => partOf(page, 'control').inputValue();
const stateOf = (page: Page) => partOf(page, 'root').getAttribute('data-state');
/** The percent glyph the affix carries, decoration only -- the `sr-only` word beside it is not the sign. */
const signOf = async (page: Page) =>
  ((await partOf(page, 'affix').locator('[aria-hidden="true"]').first().textContent()) ?? '').trim();

/** Wait until the story's own `play` has stopped moving the field: the control's text is unchanged across
 *  enough samples that no keystroke is in flight. A frame read before this is the play's, not the arg's. */
async function settle(page: Page) {
  let last: string | null = null;
  let stable = 0;
  for (let i = 0; i < 120; i++) {
    const v = await controlValue(page);
    if (v === last && ++stable >= 5) return;
    if (v !== last) stable = 0;
    last = v;
    await page.waitForTimeout(120);
  }
}

/** Change args at runtime through the channel, waiting for the re-render before returning. */
async function drive(page: Page, storyId: string, args: Record<string, unknown>) {
  await page.evaluate(({ storyId, args }) => new Promise<void>((done) => {
    const ch = (window as any).__STORYBOOK_ADDONS_CHANNEL__;
    ch.once('storyRendered', () => requestAnimationFrame(() => { const R = (window as any).__STORYBOOK_PREVIEW__?.currentRender; const P = ['loading', 'beforeEach', 'rendering', 'playing', 'afterEach']; const w = () => { const ph = R?.phase; if (typeof ph === 'string' && !P.includes(ph)) done(); else setTimeout(w, 50); }; w(); }));
    ch.emit('updateStoryArgs', { storyId, updatedArgs: args });
  }), { storyId, args });
}

/** Drive a story to a known state: settle the play, drop focus (a focused field keeps its own text over the
 *  prop), and -- when the target `value` equals the story's own -- pass through a sentinel so the core
 *  re-derives the text from the prop at all. */
async function driveState(page: Page, storyId: string, args: Record<string, unknown>) {
  await settle(page);
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  if (typeof args.value === 'number') {
    const sentinel = args.value === 0 ? 1 : 0;
    await drive(page, storyId, { ...args, value: sentinel });
  }
  await drive(page, storyId, args);
}

// ── props[].effect — one exact expect per declared effect ────────────────────────────────────────────

test('input-percentage prop value=35.55 renders 35.55% while the value stays the number 35.55 @input-percentage', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await driveState(page, DEFAULT.id, { value: 35.55, force_locale: 'en-US' });
  const shown = await controlValue(page);
  expect(shown, 'the control carries the number alone, the affix carries the sign').toBe('35.55');
  expect(Number(shown), 'the value stays the number 35.55').toBe(35.55);
  expect(`${shown}${await signOf(page)}`, 'the rendered text is 35.55%').toBe('35.55%');
});

test('input-percentage prop precision=2 renders the value with at most 2 decimal places @input-percentage', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await driveState(page, DEFAULT.id, { value: 12.3456, precision: 2, force_locale: 'en-US' });
  const shown = await controlValue(page);
  expect(shown, 'the rendered value rounds to precision').toBe('12.35');
  expect((shown.split('.')[1] ?? '').length, 'the rendered value carries at most 2 decimal places').toBeLessThanOrEqual(2);
});

test('input-percentage prop min renders aria-invalid and the red error state when value is below min @input-percentage', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await driveState(page, DEFAULT.id, { value: -5, min: 0, force_locale: 'en-US' });
  expect(await controlValue(page), 'the value below min renders').toBe('-5.00');
  expect(await partOf(page, 'control').getAttribute('aria-invalid'), 'a value below min is invalid').toBe('true');
  expect(await stateOf(page), 'the error state renders').toContain('invalid');
  expect(await partOf(page, 'helper').getAttribute('data-tone'), 'the red state is named, not colour alone').toBe('error');
});

test('input-percentage prop max renders aria-invalid and the red error state when value is above max @input-percentage', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await driveState(page, DEFAULT.id, { value: 150, force_locale: 'en-US' });
  expect(await controlValue(page), 'the value above max renders').toBe('150.00');
  expect(await partOf(page, 'control').getAttribute('aria-invalid'), 'a value above max is invalid').toBe('true');
  expect(await stateOf(page), 'the error state renders').toContain('invalid');
  const helper = partOf(page, 'helper');
  expect(await helper.getAttribute('data-tone'), 'the red state is named, not colour alone').toBe('error');
  expect(await helper.textContent(), 'the message names the range').toContain('Between 0.00 and 100.00');
});

test('input-percentage prop force_locale=pt-BR renders 35,55% instead of the browser/OS format @input-percentage', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await driveState(page, DEFAULT.id, { value: 35.55, force_locale: 'pt-BR' });
  const shown = await controlValue(page);
  expect(shown, 'the pt-BR separator is the decimal').toBe('35,55');
  expect(`${shown}${await signOf(page)}`, 'force_locale overrides the browser/OS format').toBe('35,55%');
});

// ── keyboard — key by key ─────────────────────────────────────────────────────────────────────────────

test('input-percentage keyboard Tab moves into and out of the control @input-percentage', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await settle(page);
  // Storybook's own toolbar holds the focusables BEFORE the story, so a forward Tab from the page body
  // reaches them, not the control. The control's own tab order is proven round-trip: from it, Tab leaves,
  // and the reverse of Tab brings it back -- the control is on the tab path, in and out.
  await page.evaluate(() => window.focus());
  const focusedPart = () => page.evaluate(() => (document.activeElement as HTMLElement | null)?.getAttribute('data-part') ?? null);
  await partOf(page, 'control').focus();
  expect(await focusedPart(), 'the control takes focus').toBe('control');
  await page.keyboard.press('Tab');
  expect(await focusedPart(), 'Tab moves out of the control').not.toBe('control');
  await page.keyboard.press('Shift+Tab');
  expect(await focusedPart(), 'the reverse of Tab moves back into the control').toBe('control');
});

// ── states — each declared state's visible difference ────────────────────────────────────────────────

test('input-percentage state disabled takes the control out of the tab order @input-percentage', async ({ page }) => {
  await openStory(page, BASE, DISABLED, THEME);
  const control = partOf(page, 'control');
  expect(await stateOf(page), 'the disabled state is carried').toContain('disabled');
  expect(await control.isDisabled(), 'the disabled control is natively disabled').toBe(true);
  await control.evaluate((el) => (el as HTMLInputElement).focus());
  const focused = await page.evaluate(() => (document.activeElement as HTMLElement | null)?.getAttribute('data-part'));
  expect(focused, 'a disabled control is not focusable').not.toBe('control');
});

test('input-percentage state invalid paints the red error state for a value above max @input-percentage', async ({ page }) => {
  await openStory(page, BASE, INVALID, THEME);
  expect(await stateOf(page), 'the invalid state is carried').toContain('invalid');
  expect(await partOf(page, 'control').getAttribute('aria-invalid'), 'the invalid control is announced').toBe('true');
  expect(await partOf(page, 'helper').getAttribute('data-tone'), 'the red state renders, not colour alone').toBe('error');
});

test('input-percentage state error paints the consumer error message @input-percentage', async ({ page }) => {
  await openStory(page, BASE, ERROR, THEME);
  expect(await stateOf(page), 'the error state is carried').toContain('error');
  expect(await partOf(page, 'control').getAttribute('aria-invalid'), 'the errored control is announced').toBe('true');
  const helper = partOf(page, 'helper');
  expect(await helper.getAttribute('data-tone'), 'the error message renders in the error tone').toBe('error');
  expect(await helper.textContent(), 'the consumer message is the visible difference').toContain('Outside the cycle window');
});

// ── stress fixture that applies ──────────────────────────────────────────────────────────────────────

test('input-percentage stress value huge-number renders the huge value grouped and in full @input-percentage', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  const huge = (stressArgs as Record<string, Record<string, unknown>>)['huge-number'];
  await driveState(page, DEFAULT.id, { value: huge.value, force_locale: 'en-US' });
  const shown = await controlValue(page);
  expect(shown, 'the huge value renders grouped and in full').toBe('9,876,543,210.99');
  expect(`${shown}${await signOf(page)}`, 'the percent sign still follows the huge value').toBe('9,876,543,210.99%');
  expect(Number(shown.replace(/,/g, '')), 'the value itself is unchanged').toBe(9876543210.99);
});
