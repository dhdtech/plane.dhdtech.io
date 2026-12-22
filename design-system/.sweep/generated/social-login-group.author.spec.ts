// Author spec for the "social-login-group" entry (§86). The generated social-login-group.spec.ts carries
// the generic layers (frame, text, sizing, contrast, motion, gestures); THIS file adds what only the
// contract's prose can say -- each props[].effect and the keyboard map. The contract declares NO state
// vocabulary (`states` is []), NO focus entry/return (`focus.entry` and `focus.return` are both null) and
// NO stress fixtures (`stressArgs` is {}), so none of those are asserted: nothing is asserted that the
// contract did not state. Every title carries `@social-login-group`, so `--grep @social-login-group`
// selects exactly this file.
//
// Storybook has NO actions addon (`features.actions:false`), so a routed event is observed by installing
// the callback as an argument: `updateStoryArgs` is emitted on the preview channel IN-PAGE, so a function
// built here survives and fires when the component activates it.
import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { openStory, type Entry } from '../harness/story';

// One Storybook is shared by every scoped run on this machine, so an `openStory` navigation can lose the
// race for it, or read a frame while the build under it is being rewritten, and time out. Retry the whole
// test; a real defect fails on every attempt.
test.describe.configure({ retries: 3 });

const BASE = process.env.SB_URL ?? 'http://127.0.0.1:6006';
const INDEX = JSON.parse(readFileSync(process.env.SB_INDEX ?? 'storybook-static/index.json', 'utf8'));
const contract = JSON.parse(readFileSync(new URL('../../contract.json', import.meta.url), 'utf8'));
const C = (contract as any).components.find((k: any) => k.id === 'social-login-group');
// `props[].effect.intent` names "providers.<id>.labels" -- the composed social-login-button's messages.
const MSG = (contract as any).messages['social-login-button'] as Record<string, string>;
const THEME = 'light';

const STORIES: Entry[] = (Object.values(INDEX.entries) as Entry[])
  .filter((e) => e.type === 'story' && e.title.endsWith('/SocialLoginGroup'))
  .map((e) => ({ ...e, sizing: (C as any).sizing }));
const story = (name: string): Entry => {
  const e = STORIES.find((s) => s.name === name);
  if (!e) throw new Error(`the SocialLoginGroup group has no "${name}" story`);
  return e;
};

const DEFAULT = story('Default');

const root = (page: Page) => page.locator('#storybook-root [data-part="root"]').first();
const rootWidth = (page: Page) => root(page).evaluate((el) => el.getBoundingClientRect().width);

type Box = { provider: string | null; x: number; y: number; w: number; h: number };
/** Every painted button's box, in DOM order -- the order the effect's prose reads the group in. */
const boxes = (page: Page): Promise<Box[]> => page.evaluate(() =>
  [...document.querySelectorAll<HTMLElement>('#storybook-root [data-ui="social-login-button"]')].map((b) => {
    const r = b.getBoundingClientRect();
    return { provider: b.getAttribute('data-provider'), x: Math.round(r.x), y: Math.round(r.y), w: r.width, h: r.height };
  }));

/** The declared row height, read as the token (`component.social.height`), never as a literal. */
const socialHeight = (page: Page): Promise<number> => page.evaluate(() => {
  const probe = document.createElement('div');
  probe.style.setProperty('height', 'var(--component-social-height)');
  document.body.append(probe);
  const v = parseFloat(getComputedStyle(probe).height);
  probe.remove();
  return v;
});

/**
 * Drive args at runtime, installing the named callbacks as in-page functions so an activation's routed
 * event is observable without the actions addon. Waits for the re-render before returning.
 */
async function drive(page: Page, storyId: string, args: Record<string, unknown>, handlers: string[] = []) {
  await page.evaluate(({ storyId, args, handlers }) => new Promise<void>((done) => {
    const w = window as any;
    w.__slgCalls = [];
    const next: Record<string, unknown> = { ...args };
    for (const h of handlers) next[h] = (...a: unknown[]) => w.__slgCalls.push({ name: h, args: a });
    const ch = w.__STORYBOOK_ADDONS_CHANNEL__;
    ch.once('storyRendered', () => requestAnimationFrame(() => { const R = (window as any).__STORYBOOK_PREVIEW__?.currentRender; const P = ['loading', 'beforeEach', 'rendering', 'playing', 'afterEach']; const w = () => { const ph = R?.phase; if (typeof ph === 'string' && !P.includes(ph)) done(); else setTimeout(w, 50); }; w(); }));
    ch.emit('updateStoryArgs', { storyId, updatedArgs: next });
  }), { storyId, args, handlers });
  // The column count is measured in a ResizeObserver callback, which lands a frame after the render.
  await page.waitForTimeout(80);
}
const calls = (page: Page) => page.evaluate(() => (window as any).__slgCalls as { name: string; args: unknown[] }[]);

// ── props[].effect — one exact assertion per declared effect ─────────────────────────────────────────

test('social-login-group prop providers lists three entries, rendering three items in order each holding one button @social-login-group', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  const three = [{ id: 'google' }, { id: 'microsoft' }, { id: 'apple' }];
  await drive(page, DEFAULT.id, { providers: three });
  const items = page.locator('#storybook-root [data-part="item"]');
  expect(await items.count(), 'three entries are three item parts').toBe(3);
  const perItem = await page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>('#storybook-root [data-part="item"]')].map((li) => {
      const buttons = li.querySelectorAll('[data-ui="social-login-button"]');
      return { provider: buttons[0]?.getAttribute('data-provider') ?? null, held: buttons.length };
    }));
  expect(perItem.map((i) => i.provider), 'the items carry the entries in the order they were given').toEqual(three.map((p) => p.id));
  expect(perItem.every((i) => i.held === 1), 'each item holds exactly one social-login-button').toBe(true);
});

test('social-login-group prop intent signIn renders the provider’s signIn message on the label @social-login-group', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await drive(page, DEFAULT.id, { providers: [{ id: 'google' }], intent: 'signIn' });
  const label = page.locator('#storybook-root [data-part="label"]').first();
  expect(await label.textContent(), "the label renders the provider's signIn message").toBe(MSG.googleSignIn);
  await drive(page, DEFAULT.id, { providers: [{ id: 'google' }], intent: 'continue' });
  expect(await page.locator('#storybook-root [data-part="label"]').first().textContent(), "a different intent renders that intent's message").toBe(MSG.googleContinue);
});

test('social-login-group prop appearance brand renders one full-width button per row at <= breakpoint.sm @social-login-group', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 900 });
  await openStory(page, BASE, DEFAULT, THEME);
  await drive(page, DEFAULT.id, { appearance: 'brand' });
  const b = await boxes(page);
  const w = await rootWidth(page);
  expect(b.length, 'the frame renders every provider it offers').toBe(5);
  expect(b.every((x) => Math.abs(x.w - w) <= 2), 'at the phone frame each button is full width').toBe(true);
  expect(new Set(b.map((x) => x.y)).size, 'one full-width button per row, so no two share a row').toBe(b.length);
  const h = await socialHeight(page);
  expect(b.every((x) => Math.abs(x.h - h) <= 0.5), 'every row is component.social.height').toBe(true);
});

test('social-login-group prop appearance mono renders one full-width button per row at <= breakpoint.sm @social-login-group', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 900 });
  await openStory(page, BASE, DEFAULT, THEME);
  await drive(page, DEFAULT.id, { appearance: 'mono' });
  const b = await boxes(page);
  const w = await rootWidth(page);
  expect(b.length, 'the frame renders every provider it offers').toBe(5);
  expect(b.every((x) => Math.abs(x.w - w) <= 2), 'at the phone frame each button is full width').toBe(true);
  expect(new Set(b.map((x) => x.y)).size, 'one full-width button per row, so no two share a row').toBe(b.length);
});

test('social-login-group prop appearance minimal renders equal-width columns, two per row at <= breakpoint.sm @social-login-group', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 900 });
  await openStory(page, BASE, DEFAULT, THEME);
  await drive(page, DEFAULT.id, { appearance: 'minimal' });
  const b = await boxes(page);
  const w = await rootWidth(page);
  expect(b.length, 'the frame renders every provider it offers').toBe(5);
  const widths = b.map((x) => x.w);
  expect(Math.max(...widths) - Math.min(...widths), 'the columns are equal width').toBeLessThanOrEqual(0.5);
  expect(b[0].y, 'two buttons share the first row').toBe(b[1].y);
  expect(b[0].w, 'each of the two columns is narrower than the full row').toBeLessThan(w - 1);
});

test('social-login-group prop appearance renders equal-width columns above breakpoint.sm @social-login-group', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openStory(page, BASE, DEFAULT, THEME);
  await drive(page, DEFAULT.id, { appearance: 'brand' });
  const b = await boxes(page);
  const widths = b.map((x) => x.w);
  expect(Math.max(...widths) - Math.min(...widths), 'every column is equal width').toBeLessThanOrEqual(0.5);
  const rows = new Set(b.map((x) => x.y));
  expect(rows.size, 'above the breakpoint the columns lay out more than one to a row').toBeLessThan(b.length);
});

test('social-login-group prop label sets the group’s accessible name to the label @social-login-group', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await drive(page, DEFAULT.id, { label: 'Pick a provider' });
  expect(await root(page).getAttribute('aria-label'), "the group's aria-label is the label").toBe('Pick a provider');
});

// ── keyboard — key by key ─────────────────────────────────────────────────────────────────────────────

test('social-login-group keyboard Tab moves through the buttons in order @social-login-group', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  const expected = ['google', 'microsoft', 'apple', 'github', 'linkedin'];
  const seen: string[] = [];
  for (let i = 0; i < 12 && seen.length < expected.length; i++) {
    await page.keyboard.press('Tab');
    const provider = await page.evaluate(() => {
      const a = document.activeElement as HTMLElement | null;
      const b = a?.closest('[data-ui="social-login-button"]');
      return b ? b.getAttribute('data-provider') : null;
    });
    if (provider) seen.push(provider);
  }
  expect(seen, 'Tab moves through the buttons in order').toEqual(expected);
});
