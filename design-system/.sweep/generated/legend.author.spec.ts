// Author spec for the "legend" entry (§23). The generated legend.spec.ts carries the generic layers
// (frame, text, sizing, contrast, motion, gestures); THIS file adds what only the contract's prose can
// say -- each props[].effect, the keyboard map, the declared state's visible difference and the stress
// fixtures. Every title carries `@legend`, so `--grep @legend` selects exactly this file.
//
// Storybook has NO actions addon (`features.actions:false`), so the routed `onToggle` is observed by
// installing the callback as an argument: `updateStoryArgs` is emitted on the preview channel IN-PAGE,
// so a function built here survives and fires when the component activates it.
import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { openStory, type Entry } from '../harness/story';
import { ITEMS, stressArgs } from '../../legend/Legend.fixtures';

const BASE = process.env.SB_URL ?? 'http://127.0.0.1:6006';
const INDEX = JSON.parse(readFileSync(process.env.SB_INDEX ?? 'storybook-static/index.json', 'utf8'));
const contract = JSON.parse(readFileSync(new URL('../../contract.json', import.meta.url), 'utf8'));
const C = (contract as any).components.find((k: any) => k.id === 'legend');
const THEME = 'light';

const STORIES: Entry[] = (Object.values(INDEX.entries) as Entry[])
  .filter((e) => e.type === 'story' && e.title.endsWith('/Legend'))
  .map((e) => ({ ...e, sizing: (C as any).sizing }));
const story = (name: string): Entry => {
  const e = STORIES.find((s) => s.name === name);
  if (!e) throw new Error(`the Legend group has no "${name}" story`);
  return e;
};

const DEFAULT = story('Default');
const HIDDEN = story('Hidden');

const part = (name: string) => `[data-part="${name}"]`;
const itemsOf = (page: Page) => page.locator(part('item'));
const iconsOf = (row: any) => row.locator(part('icon'));
const swatchOf = (row: any) => iconsOf(row).first();
const glyphOf = (row: any) => iconsOf(row).last();
const styleOf = (el: any, prop: string) =>
  el.evaluate((e: HTMLElement, p: string) => (getComputedStyle(e) as any)[p], prop);

/**
 * Drive args at runtime, installing the named callbacks as in-page functions so the routed `onToggle`
 * is observable without the actions addon. Waits for the re-render before returning.
 */
async function drive(page: Page, storyId: string, args: Record<string, unknown>, handlers: string[] = []) {
  await page.evaluate(({ storyId, args, handlers }) => new Promise<void>((done) => {
    const w = window as any;
    w.__legendCalls = [];
    const next: Record<string, unknown> = { ...args };
    for (const h of handlers) next[h] = (...a: unknown[]) => w.__legendCalls.push({ name: h, args: a });
    const ch = w.__STORYBOOK_ADDONS_CHANNEL__;
    ch.once('storyRendered', () => requestAnimationFrame(() => { const R = (window as any).__STORYBOOK_PREVIEW__?.currentRender; const P = ['loading', 'beforeEach', 'rendering', 'playing', 'afterEach']; const w = () => { const ph = R?.phase; if (typeof ph === 'string' && !P.includes(ph)) done(); else setTimeout(w, 50); }; w(); }));
    ch.emit('updateStoryArgs', { storyId, updatedArgs: next });
  }), { storyId, args, handlers });
}
const calls = (page: Page) =>
  page.evaluate(() => (window as any).__legendCalls as { name: string; args: unknown[] }[]);

// ── props[].effect — one exact expect per declared effect ────────────────────────────────────────────

test('legend prop items with three entries renders three item parts, each with its swatch and label @legend', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await drive(page, DEFAULT.id, { items: ITEMS });
  const items = itemsOf(page);
  expect(await items.count(), 'one item part per declared series').toBe(3);
  for (const [i, entry] of ITEMS.entries()) {
    const row = items.nth(i);
    expect(await iconsOf(row).count(), `row ${i} renders its swatch`).toBeGreaterThan(0);
    expect(await row.locator(part('label')).textContent(), `row ${i} renders its label`).toBe(entry.label);
  }
});

test('legend prop valueSuffix=% makes every rendered value carry the suffix @legend', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await drive(page, DEFAULT.id, { valueSuffix: '%' });
  const values = (await page.locator(part('badge')).allTextContents()).filter((t) => t !== '');
  expect(values.length, 'each series renders a value').toBe(ITEMS.length);
  for (const v of values) expect(v, 'each rendered value carries the suffix').toMatch(/%$/);
});

test('legend prop hidden marks that item aria-pressed=false with no pressed state @legend', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await drive(page, DEFAULT.id, { hidden: [1] });
  const off = itemsOf(page).nth(1);
  expect(await off.getAttribute('aria-pressed'), 'a hidden series is not pressed').toBe('false');
  expect(await off.getAttribute('data-state'), 'a hidden series carries no pressed state').toBeNull();
});

// ── keyboard — key by key ─────────────────────────────────────────────────────────────────────────────

for (const [key, press] of [['Enter', 'Enter'], ['Space', 'Space']] as const) {
  test(`legend keyboard ${key} toggles the focused item's series @legend`, async ({ page }) => {
    await openStory(page, BASE, DEFAULT, THEME);
    await drive(page, DEFAULT.id, { hidden: [] }, ['onToggle']);
    const row = itemsOf(page).first();
    await row.focus();
    await page.keyboard.press(press);
    const fired = (await calls(page)).filter((c) => c.name === 'onToggle');
    expect(fired[0]?.args[0], `${key} toggles the focused item's series`).toEqual({ index: 0, hidden: true });
  });
}

// ── states — each declared state's visible difference ────────────────────────────────────────────────

test('legend state pressed shows its visible difference: the glyph is drawn and the swatch is filled @legend', async ({ page }) => {
  await openStory(page, BASE, HIDDEN, THEME);
  const items = itemsOf(page);
  const pressed = items.nth(0);
  const off = items.nth(1);
  expect(await pressed.getAttribute('data-state'), 'the pressed row carries its state').toBe('pressed');
  expect(await styleOf(glyphOf(pressed), 'visibility'), 'the pressed row draws its glyph').toBe('visible');
  expect(await styleOf(glyphOf(off), 'visibility'), 'the off row hides its glyph').toBe('hidden');
  expect(await styleOf(swatchOf(pressed), 'backgroundColor'), 'the pressed swatch is filled, the off swatch is hollow').not.toBe(
    await styleOf(swatchOf(off), 'backgroundColor'),
  );
});

// ── stress fixtures that apply ───────────────────────────────────────────────────────────────────────

for (const [kind, value] of Object.entries(stressArgs.items)) {
  test(`legend stress items ${kind} renders one row per entry with its label verbatim @legend`, async ({ page }) => {
    await openStory(page, BASE, DEFAULT, THEME);
    await drive(page, DEFAULT.id, { items: value });
    const items = itemsOf(page);
    const rows = value as Array<{ label: string }>;
    expect(await items.count(), `${kind} renders one row per entry`).toBe(rows.length);
    for (const [i, entry] of rows.entries())
      expect(await items.nth(i).locator(part('label')).textContent(), `${kind} row ${i} renders its label verbatim`).toBe(entry.label);
  });
}

for (const [kind, value] of Object.entries(stressArgs.hidden)) {
  test(`legend stress hidden ${kind} leaves only the named series unpressed @legend`, async ({ page }) => {
    await openStory(page, BASE, DEFAULT, THEME);
    await drive(page, DEFAULT.id, { hidden: value });
    const items = itemsOf(page);
    const off = value as number[];
    for (let i = 0; i < ITEMS.length; i++)
      expect(await items.nth(i).getAttribute('aria-pressed'), `row ${i} pressed state under hidden ${kind}`).toBe(
        off.includes(i) ? 'false' : 'true',
      );
  });
}
