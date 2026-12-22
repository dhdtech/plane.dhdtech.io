// Author spec for the "transfer-list" entry (§82). The generated transfer-list.spec.ts carries the generic
// layers (frame, text, sizing, contrast, motion, gestures); THIS file adds what only the contract's prose
// can say -- each props[].effect, the keyboard map, and each declared state's visible difference. Every
// title carries `@transfer-list`, so `--grep @transfer-list` selects exactly this file.
//
// Two contract facts carry no assertion because the contract declares none: `focus.entry` and
// `focus.return` are both null, so there is no focus fact to hold. And `TransferList.fixtures.ts` ships
// `stressArgs = {}`, so the contract's declared stress KINDS (empty/one/many/long-text/…) have no fixture
// to drive -- there is no stress test here to write.
import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { openStory, type Entry } from '../harness/story';
import { AVAILABLE, ASSIGNED } from '../../transfer-list/TransferList.fixtures';

const BASE = process.env.SB_URL ?? 'http://127.0.0.1:6006';
const INDEX = JSON.parse(readFileSync(process.env.SB_INDEX ?? 'storybook-static/index.json', 'utf8'));
const contract = JSON.parse(readFileSync(new URL('../../contract.json', import.meta.url), 'utf8'));
const C = (contract as any).components.find((k: any) => k.id === 'transfer-list');
const THEME = 'light';

const STORIES: Entry[] = (Object.values(INDEX.entries) as Entry[])
  .filter((e) => e.type === 'story' && e.title.endsWith('/TransferList'))
  .map((e) => ({ ...e, sizing: (C as any).sizing }));
const story = (name: string): Entry => {
  const e = STORIES.find((s) => s.name === name);
  if (!e) throw new Error(`the TransferList group has no "${name}" story`);
  return e;
};
const DEFAULT = story('Default');

/** `openStory`'s one flaky gate is the `data-theme` assertion -- under the sweep's worker pool against a
 *  single dev server the theme decorator lags its bound (the sibling badge/accordion specs flake the same
 *  way). The frame itself is deterministic, so a bounded re-open is enough; the assertions never retry. */
const open = async (page: Page, e: Entry) => {
  for (let attempt = 1; ; attempt++) {
    try { return await openStory(page, BASE, e, THEME); }
    catch (err) { if (attempt >= 6) throw err; await page.waitForTimeout(500 * attempt); }
  }
};

// EVERY selector is scoped under the transfer-list root. The composed SegmentedControl (phone) and
// InputSearch each render their own `data-part="root"` -- and the SegmentedControl its own `data-part="item"`
// -- so an unscoped `[data-part="root"]` resolves to three elements and a strict locator throws.
const ROOT_SEL = '[data-ui="transfer-list"]';
const rootOf = (page: Page) => page.locator(ROOT_SEL).first();
const part = (name: string) => `${ROOT_SEL} [data-part="${name}"]`;
const itemsOn = (page: Page, side: string) => page.locator(`${ROOT_SEL} [data-part="item"][data-side="${side}"]`);
const countText = (page: Page, side: string) =>
  page.locator(`${ROOT_SEL} [data-side="${side}"] [data-part="count"]`).first().textContent();

/** The focused element's declared part, its side and its index among the items of that side -- what a key moves. */
const focusInfo = (page: Page) => page.evaluate(() => {
  const el = document.activeElement as HTMLElement | null;
  const root = el?.closest('[data-ui="transfer-list"]') ?? null;
  const host = el?.closest('[data-part]') as HTMLElement | null;
  const name = host?.getAttribute('data-part') ?? null;
  const side = host?.getAttribute('data-side') ?? null;
  const all = name === 'item' && root
    ? Array.from(root.querySelectorAll(`[data-part="item"][data-side="${side}"]`))
    : [];
  return { name, side, index: host ? all.indexOf(host) : -1 };
});

/** Drive args at runtime and install an in-page `onChange` recorder: the fixture's recorder lives in the
 *  page's module scope, unreachable from here, and a function never survives page.evaluate's serialisation. */
async function drive(page: Page, storyId: string, overrides: Record<string, unknown>) {
  await page.evaluate(({ storyId, overrides }) => new Promise<void>((done) => {
    const w = window as any;
    w.__tlMoves = [];
    const p = w.__STORYBOOK_PREVIEW__;
    Promise.resolve((p.storyStoreValue ?? p.storyStore).loadStory({ storyId })).then((st: any) => {
      const next: Record<string, unknown> = { ...(st.initialArgs ?? {}), ...overrides };
      next.onChange = (ids: string[]) => w.__tlMoves.push(ids);
      const ch = w.__STORYBOOK_ADDONS_CHANNEL__;
      ch.once('storyRendered', () => requestAnimationFrame(() => { const R = (window as any).__STORYBOOK_PREVIEW__?.currentRender; const P = ['loading', 'beforeEach', 'rendering', 'playing', 'afterEach']; const w = () => { const ph = R?.phase; if (typeof ph === 'string' && !P.includes(ph)) done(); else setTimeout(w, 50); }; w(); }));
      ch.emit('updateStoryArgs', { storyId, updatedArgs: next });
    });
  }), { storyId, overrides });
}
const moves = (page: Page) => page.evaluate(() => (window as any).__tlMoves as string[][]);

// ── props[].effect — one exact expect per declared effect ────────────────────────────────────────────

test('transfer-list prop available when it holds five and assigned is empty renders five items and counts 5 @transfer-list', async ({ page }) => {
  await open(page, DEFAULT);
  await drive(page, DEFAULT.id, { available: AVAILABLE, assigned: [] });
  expect([
    await itemsOn(page, 'available').count(),
    (await countText(page, 'available'))?.trim(),
  ]).toEqual([5, '5']);
});

test('transfer-list prop assigned when it holds two renders two items and counts 2 @transfer-list', async ({ page }) => {
  await open(page, DEFAULT);
  await drive(page, DEFAULT.id, { assigned: ASSIGNED });
  expect([
    await itemsOn(page, 'assigned').count(),
    (await countText(page, 'assigned'))?.trim(),
  ]).toEqual([2, '2']);
});

test('transfer-list prop disabled=true leaves no move operable, fires no onChange and keeps both lists readable @transfer-list', async ({ page }) => {
  await open(page, DEFAULT);
  await drive(page, DEFAULT.id, { disabled: true });
  const controls = page.locator(part('move'));
  const total = await controls.count();
  let operable = 0;
  for (let i = 0; i < total; i++) if (!(await controls.nth(i).isDisabled())) operable++;
  // Every gesture a reader can make: a row activation and a row double-click, both blocked by the state.
  // The row carries `aria-disabled="true"`, which Playwright reads as disabled and refuses to click, so the
  // real input is dispatched with `force` -- the gesture lands and the component's own guard is what blocks it.
  await itemsOn(page, 'available').first().click({ force: true });
  await itemsOn(page, 'available').first().dblclick({ force: true });
  const lists = page.locator(part('list'));
  let readable = 0;
  for (let i = 0; i < (await lists.count()); i++) if (await lists.nth(i).isVisible()) readable++;
  expect([total > 0, operable, (await moves(page)).length, readable, await itemsOn(page, 'available').count()])
    .toEqual([true, 0, 0, 2, 5]);
});

test('transfer-list prop phone=true renders one stacked list with a per-row toggle instead of two panes @transfer-list', async ({ page }) => {
  await open(page, DEFAULT);
  await drive(page, DEFAULT.id, { phone: true });
  const rows = itemsOn(page, 'available');
  const n = await rows.count();
  let withToggle = 0;
  for (let i = 0; i < n; i++) if (await rows.nth(i).locator('svg').count()) withToggle++;
  expect([
    await page.locator(part('list')).count(),
    await rootOf(page).getAttribute('data-phone'),
    n > 0 && withToggle === n,
  ]).toEqual([1, 'true', true]);
});

// ── keyboard — key by key ─────────────────────────────────────────────────────────────────────────────

test('transfer-list keyboard Tab moves from the search to the list @transfer-list', async ({ page }) => {
  await open(page, DEFAULT);
  await page.locator(part('search')).first().focus();
  await page.keyboard.press('Tab');
  const info = await focusInfo(page);
  expect([info.name, info.side]).toEqual(['item', 'available']);
});

test('transfer-list keyboard ArrowDown moves the rollover to the next item @transfer-list', async ({ page }) => {
  await open(page, DEFAULT);
  await itemsOn(page, 'available').first().focus();
  await page.keyboard.press('ArrowDown');
  const info = await focusInfo(page);
  expect([info.name, info.side, info.index]).toEqual(['item', 'available', 1]);
});

test('transfer-list keyboard ArrowUp moves the rollover to the previous item @transfer-list', async ({ page }) => {
  await open(page, DEFAULT);
  await itemsOn(page, 'available').first().focus();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowUp');
  const info = await focusInfo(page);
  expect([info.name, info.side, info.index]).toEqual(['item', 'available', 0]);
});

test('transfer-list keyboard Space toggles the rollover item selection @transfer-list', async ({ page }) => {
  await open(page, DEFAULT);
  const first = itemsOn(page, 'available').first();
  await first.focus();
  await page.keyboard.press('Space');
  expect([
    await first.getAttribute('aria-selected'),
    ((await first.getAttribute('data-state')) ?? '').includes('selected'),
  ]).toEqual(['true', true]);
});

test('transfer-list keyboard Enter on a move control fires it @transfer-list', async ({ page }) => {
  await open(page, DEFAULT);
  await drive(page, DEFAULT.id, {});
  // The move-all-available control is the second in DOM order (one-available, all-available, one-assigned,
  // all-assigned) and is operable whenever the side holds rows.
  await page.locator(part('move')).nth(1).focus();
  await page.keyboard.press('Enter');
  expect([await itemsOn(page, 'available').count(), (await moves(page)).length]).toEqual([0, 1]);
});

// ── states — each declared state's visible difference ────────────────────────────────────────────────

test('transfer-list state selected marks the row aria-selected and weights it above its siblings @transfer-list', async ({ page }) => {
  await open(page, DEFAULT);
  const rows = itemsOn(page, 'available');
  await rows.first().click();
  const weight = (i: number) => rows.nth(i).evaluate((el) => parseFloat(getComputedStyle(el).fontWeight));
  expect([
    await rows.first().getAttribute('aria-selected'),
    ((await rows.first().getAttribute('data-state')) ?? '').includes('selected'),
    (await weight(0)) > (await weight(1)),
  ]).toEqual(['true', true, true]);
});

test('transfer-list state checked marks the assigned rows and leaves the available rows unmarked @transfer-list', async ({ page }) => {
  await open(page, DEFAULT);
  const countChecked = async (side: string) => {
    const rows = itemsOn(page, side);
    let n = 0;
    for (let i = 0; i < (await rows.count()); i++) if (((await rows.nth(i).getAttribute('data-state')) ?? '').includes('checked')) n++;
    return n;
  };
  expect([
    await countChecked('assigned'),
    await itemsOn(page, 'assigned').count(),
    await countChecked('available'),
  ]).toEqual([2, 2, 0]);
});

test('transfer-list state disabled carries the state on the root and dims the move controls @transfer-list', async ({ page }) => {
  await open(page, DEFAULT);
  const moveOpacity = () => page.locator(part('move')).nth(1).evaluate((el) => parseFloat(getComputedStyle(el).opacity));
  const enabled = await moveOpacity();
  await drive(page, DEFAULT.id, { disabled: true });
  const disabled = await moveOpacity();
  expect([
    ((await rootOf(page).getAttribute('data-state')) ?? '').includes('disabled'),
    disabled < enabled,
  ]).toEqual([true, true]);
});

test('transfer-list state empty shows a real frame per side and counts zero @transfer-list', async ({ page }) => {
  await open(page, DEFAULT);
  await drive(page, DEFAULT.id, { available: [], assigned: [] });
  const frames = page.locator(part('empty'));
  let visible = 0, withText = 0;
  for (let i = 0; i < (await frames.count()); i++) {
    if (await frames.nth(i).isVisible()) visible++;
    if (((await frames.nth(i).textContent()) ?? '').trim()) withText++;
  }
  expect([
    await frames.count(), visible, withText,
    (await countText(page, 'available'))?.trim(),
    await page.locator(part('item')).count(),
  ]).toEqual([2, 2, 2, '0', 0]);
});

// ── stress fixtures that apply ───────────────────────────────────────────────────────────────────────
// TransferList.fixtures.ts declares `stressArgs = {}`: the entry ships no stress data, so no stress test
// exists here. The contract's declared stress KINDS (empty/one/many/long-text/emoji/diacritics/rtl) have
// no fixture to drive -- asserting one would mean inventing the frame the contract never declared.
