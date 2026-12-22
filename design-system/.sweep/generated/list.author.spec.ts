// Author spec for the "list" entry (§36). The generated list.spec.ts carries the generic layers
// (frame, text, sizing, contrast, motion, gestures); THIS file adds what only the contract's prose can
// say -- each props[].effect, the keyboard map key by key, the declared states' visible difference and
// the stress fixtures that apply. Every title carries `@list`, so `--grep @list` selects exactly this
// file.
//
// The contract declares NO focus entry and NO focus return (`focus.entry: null`, `focus.return: null`),
// so neither is asserted here: nothing beyond what the contract says is invented. `keys: []` is empty
// too -- the four behaviours live in the `keyboard` map and are asserted key by key, one test each.
import { test, expect, type Locator, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { openStory, setArgs, type Entry } from '../harness/story';
import { items as FIXTURE_ITEMS, groupedArgs, stressArgs } from '../../list/List.fixtures';

const BASE = process.env.SB_URL ?? 'http://127.0.0.1:6006';
const INDEX = JSON.parse(readFileSync(process.env.SB_INDEX ?? 'storybook-static/index.json', 'utf8'));
const contract = JSON.parse(readFileSync(new URL('../../contract.json', import.meta.url), 'utf8'));
const C = (contract as any).components.find((k: any) => k.id === 'list');
const THEME = 'light';

const STORIES: Entry[] = (Object.values(INDEX.entries) as Entry[])
  .filter((e) => e.type === 'story' && e.title.endsWith('/List'))
  .map((e) => ({ ...e, sizing: (C as any).sizing }));
const story = (name: string): Entry => {
  const e = STORIES.find((s) => s.name === name);
  if (!e) throw new Error(`the List group has no "${name}" story`);
  return e;
};
const DEFAULT = story('Default');

// ── the parts the contract names, found by the one selector the component renders them under ────────
// The root is scoped by `data-ui="list"`: the composed `empty` part wraps §19's EmptyState, whose own
// root also carries `data-part="root"`, so an unscoped `[data-part="root"]` would find two nodes.
const rootOf = (page: Page) => page.locator('#storybook-root [data-ui="list"][data-part="root"]');
const part = (name: string) => `#storybook-root [data-part="${name}"]`;
const itemsOf = (page: Page) => page.locator(part('item'));
const groupsOf = (page: Page) => page.locator(part('group'));
const sepsOf = (page: Page) => page.locator(part('separator'));

/** The index of the row carrying the `active` state -- the one rollover, or -1 while none is set. */
const activeIndex = (page: Page) => page.evaluate(() =>
  [...document.querySelectorAll('#storybook-root [data-part="item"]')]
    .findIndex((r) => (r.getAttribute('data-state') ?? '').split(' ').includes('active')));

const bgOf = (loc: Locator) => loc.evaluate((el) => getComputedStyle(el).backgroundColor);
const inkOf = (loc: Locator) => loc.evaluate((el) => getComputedStyle(el).color);

// ── props[].effect -- one test per declared effect: drive `effect.when`, assert `effect.observe` ─────

test('list prop items with five entries renders five item parts @list', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  // effect.when: "items has five entries"
  await setArgs(page, DEFAULT.id, { items: FIXTURE_ITEMS.slice(0, 5) });
  // effect.observe: "five item parts render"
  expect(await itemsOf(page).count(), 'five entries render five item parts').toBe(5);
});

test('list prop dividers=true renders a separator between adjacent rows @list', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  // effect.when: "dividers=true"
  await setArgs(page, DEFAULT.id, { items: FIXTURE_ITEMS.slice(0, 5), dividers: true });
  const rows = await itemsOf(page).count();
  // effect.observe: "a separator renders between adjacent rows" -- n rows, n-1 gaps, never one after the last.
  expect(await sepsOf(page).count(), 'a separator renders between adjacent rows, never after the last').toBe(rows - 1);
});

test('list prop grouped=true renders the rows under group parts @list', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  // effect.when: "grouped=true" (one header per adjacent run of a shared subtitle)
  await setArgs(page, DEFAULT.id, { ...groupedArgs });
  // effect.observe: "the rows render under group parts"
  expect(await groupsOf(page).allInnerTexts(), 'one group part per adjacent run, in order').toEqual([
    'Engineering',
    'Research',
    'Operations',
  ]);
  expect(
    await rootOf(page).locator('> li').first().getAttribute('data-part'),
    'the rows render UNDER a group part, never free of one',
  ).toBe('group');
});

test('list prop selectable=true makes the rows focusable and the selected row renders the selected state @list', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  // effect.when: "selectable=true"
  await setArgs(page, DEFAULT.id, { selectable: true });
  const rows = itemsOf(page);
  // effect.observe, first half: "the rows are focusable" -- the roving tab stop lands on exactly one row.
  expect(
    await rows.evaluateAll((els) => els.filter((e) => (e as HTMLElement).tabIndex === 0).length),
    'the rows are focusable',
  ).toBe(1);
  // effect.observe, second half: "the selected row renders the selected state"
  await rows.nth(1).click();
  await expect.poll(async () => (await rows.nth(1).getAttribute('data-state')) ?? '').toContain('selected');
});

// ── keyboard -- the contract's map, key by key ───────────────────────────────────────────────────────
// ArrowDown/ArrowUp move the rollover (the row, never the whole list); Enter and Space activate the row
// the rollover sits on. The rollover activation is observable through the `selected` state a selectable
// list renders, so the two activation keys are driven on a list made selectable for the read.

test('list keyboard ArrowDown moves the rollover to the next row @list', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await itemsOf(page).nth(0).focus();
  await page.keyboard.press('ArrowDown');
  expect(await activeIndex(page), 'ArrowDown moves the rollover to the next row').toBe(1);
});

test('list keyboard ArrowUp moves the rollover to the previous row @list', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await itemsOf(page).nth(2).focus();
  await page.keyboard.press('ArrowUp');
  expect(await activeIndex(page), 'ArrowUp moves the rollover to the previous row').toBe(1);
});

test('list keyboard Enter activates the rollover row @list', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await setArgs(page, DEFAULT.id, { selectable: true });
  const row = itemsOf(page).nth(3);
  await row.focus();
  await page.keyboard.press('Enter');
  await expect.poll(async () => (await row.getAttribute('data-state')) ?? '').toContain('selected');
});

test('list keyboard Space activates the rollover row @list', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await setArgs(page, DEFAULT.id, { selectable: true });
  const row = itemsOf(page).nth(4);
  await row.focus();
  await page.keyboard.press('Space');
  await expect.poll(async () => (await row.getAttribute('data-state')) ?? '').toContain('selected');
});

// ── states -- each declared state's visible difference ───────────────────────────────────────────────

test('list state selected paints the chosen row apart from its neighbours @list', async ({ page }) => {
  await openStory(page, BASE, story('Selected'), THEME);
  const rows = itemsOf(page);
  await rows.nth(2).click();
  const chosen = rows.nth(2);
  await expect.poll(async () => (await chosen.getAttribute('data-state')) ?? '').toContain('selected');
  expect(await chosen.getAttribute('aria-selected'), 'the chosen option announces its selection').toBe('true');
  expect(await bgOf(chosen), 'the selected row paints its own surface against a resting one').not.toBe(await bgOf(rows.nth(0)));
});

test('list state active paints the rollover row apart from its neighbours @list', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await rootOf(page).focus();
  await page.keyboard.press('ArrowDown');
  const rows = itemsOf(page);
  expect(await activeIndex(page), 'the first arrow lands the rollover on the first row').toBe(0);
  expect(await bgOf(rows.nth(0)), 'the active row paints its own surface against a resting one').not.toBe(await bgOf(rows.nth(1)));
});

test('list state disabled paints the retired row muted and says so @list', async ({ page }) => {
  await openStory(page, BASE, story('Disabled'), THEME);
  const rows = itemsOf(page);
  const retired = rows.nth(2);
  expect(await retired.getAttribute('data-state'), 'the retired row carries the disabled state').toContain('disabled');
  expect(await retired.getAttribute('aria-disabled'), 'the disabled row says so to assistive tech').toBe('true');
  expect(await inkOf(retired), 'a disabled row paints muted ink against an enabled one').not.toBe(await inkOf(rows.nth(0)));
});

test('list state empty renders the empty part and no row @list', async ({ page }) => {
  await openStory(page, BASE, story('Empty'), THEME);
  expect(await rootOf(page).getAttribute('data-state'), 'an itemless list is the empty state').toBe('empty');
  expect(await page.locator(part('empty')).count(), 'the empty part renders').toBe(1);
  expect(
    await page.locator('#storybook-root [data-ui="empty-state"]').count(),
    'the empty part composes the shared empty-state',
  ).toBe(1);
  expect(await itemsOf(page).count(), 'an empty list draws no row').toBe(0);
});

// ── stress fixtures that apply -- items is the whole surface, so each kind is driven and read back ───

for (const [kind, args] of Object.entries(stressArgs) as [string, Record<string, unknown>][]) {
  test(`list stress items ${kind} renders the rows it was given @list`, async ({ page }) => {
    await openStory(page, BASE, DEFAULT, THEME);
    const given = (args.items as { title: string }[]) ?? [];
    await setArgs(page, DEFAULT.id, { items: given });
    const rows = itemsOf(page);
    const n = await rows.count();
    expect(n, `${kind}: a non-empty list renders its rows`).toBeGreaterThan(0);
    // text: wrap -- every rendered row shows a title it was given, in full, and nothing the component made up.
    const wanted = new Set(given.map((i) => i.title));
    for (const text of await rows.allInnerTexts()) {
      expect(wanted.has(text.split('\n')[0].trim()), `${kind}: the row "${text}" renders a title it was given`).toBe(true);
    }
    // Below the virtualisation threshold every row is a real node; above it the frame draws a window of them.
    if (given.length <= 50) expect(n, `${kind}: one row renders per item below the virtual threshold`).toBe(given.length);
  });
}
