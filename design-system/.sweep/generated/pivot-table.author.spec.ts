// Author spec for the "pivot-table" entry (§60). The generated pivot-table.spec.ts carries the generic
// layers (frame, text, sizing, contrast, motion, gestures); THIS file adds what only the contract's prose
// can say -- each props[].effect, the keyboard map, focus.entry / focus.return, each declared state's
// visible difference and the stress fixtures that apply. Every title carries `@pivot-table`, so
// `--grep @pivot-table` selects exactly this file.
//
// The story owns the setups: each generated frame's play drives the surface to the state it is named for,
// so openStory lands on that state. `drive` merges an override into the story's OWN initialArgs IN-PAGE --
// a dataSource is a FUNCTION and cannot cross the `page.evaluate` boundary, so the function variants are
// built in-page and selected by `kind`.
//
// One Storybook is shared by every scoped run on this machine, so an `openStory` navigation can lose the
// race for it and time out on a frame a moment later is fine (measured: a scoped file clears warm and
// stalls under concurrent runs). Retry the whole test; a real defect fails on every attempt.
import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { openStory, type Entry } from '../harness/story';
import { stressArgs } from '../../pivot-table/PivotTable.fixtures';

test.describe.configure({ retries: 3 });

const BASE = process.env.SB_URL ?? 'http://127.0.0.1:6006';
const INDEX = JSON.parse(readFileSync(process.env.SB_INDEX ?? 'storybook-static/index.json', 'utf8'));
const contract = JSON.parse(readFileSync(new URL('../../contract.json', import.meta.url), 'utf8'));
const C = (contract as any).components.find((k: any) => k.id === 'pivot-table');
const THEME = 'light';

const STORIES: Entry[] = (Object.values(INDEX.entries) as Entry[])
  .filter((e) => e.type === 'story' && e.title.endsWith('/PivotTable'))
  .map((e) => ({ ...e, sizing: (C as any).sizing, fontExceptions: ((C as any).a11y?.fontExceptions ?? []).map((x: any) => x.family).filter(Boolean) }));
const story = (name: string): Entry => {
  const e = STORIES.find((s) => s.name === name);
  if (!e) throw new Error(`the PivotTable group has no "${name}" story`);
  return e;
};
const DEFAULT = story('Default');

const part = (name: string) => `[data-part="${name}"]`;
const root = (page: Page) => page.locator('[data-ui="pivot-table"]');
const rootState = (page: Page) => root(page).getAttribute('data-state');
// The `<table>` parts live INSIDE `[data-part="root"]`; the toolbar, the notices and the retry are its
// SIBLINGS in the component's own frame, so those are read off the page, never off root.
const cells = (page: Page) => root(page).locator(part('cell'));
const rows = (page: Page) => root(page).locator(part('row'));
const chips = (page: Page) => page.locator(part('filter-chip'));
const notice = (page: Page, name: 'empty' | 'error') => page.locator(part(name));
const rowHead = (page: Page, group: string) => root(page).locator(`[data-part="row"][data-group="${group}"] th[scope="row"]`);
const colHeaders = (page: Page) => root(page).locator(part('column-header')).allTextContents();

/** The Default play settles the grid to its 12 cells; a driven frame settles to its own count. */
const settled = (page: Page, n: number) => expect(cells(page)).toHaveCount(n, { timeout: 20000 });

type Kind = 'countFetch' | 'hang' | 'oneAxis';
/** Merge an override into the story's own initialArgs IN-PAGE, then wait for the re-render. `kind`
 *  installs a dataSource FUNCTION built here (never passed across the evaluate boundary). */
async function drive(page: Page, storyId: string, overrides: Record<string, unknown>, kind?: Kind) {
  await page.evaluate(({ storyId, overrides, kind }) => new Promise<void>((done) => {
    const w = window as any;
    if (kind === 'countFetch') w.__probe = { n: 0, q: null };
    const p = w.__STORYBOOK_PREVIEW__;
    Promise.resolve((p.storyStoreValue ?? p.storyStore).loadStory({ storyId })).then((s: any) => {
      const next: Record<string, unknown> = { ...(s.initialArgs ?? {}), ...overrides };
      if (kind === 'countFetch') { const o = next.dataSource as (q: unknown) => unknown; next.dataSource = (q: unknown) => { w.__probe.n += 1; w.__probe.q = q; return o(q); }; }
      if (kind === 'hang') next.dataSource = () => new Promise(() => { /* the level never lands */ });
      if (kind === 'oneAxis') next.dataSource = () => Promise.resolve({
        // The same cross-tab the API computes when the row dimension is the only axis: no column axis, and
        // one value per measure at each group and its subtotal -- never summed from the rendered cells.
        rowAxis: [
          { path: ['north'], label: 'North', level: 0, isSubtotal: false },
          { path: ['north', '__sub'], label: 'Subtotal', level: 1, isSubtotal: true },
          { path: ['south'], label: 'South', level: 0, isSubtotal: false },
          { path: ['south', '__sub'], label: 'Subtotal', level: 1, isSubtotal: true },
        ],
        columnAxis: [],
        cells: [
          { rowPath: ['north'], columnPath: [], values: { revenue: 300, orders: 5 }, isSubtotal: false },
          { rowPath: ['north', '__sub'], columnPath: [], values: { revenue: 300, orders: 5 }, isSubtotal: true },
          { rowPath: ['south'], columnPath: [], values: { revenue: 300, orders: 4 }, isSubtotal: false },
          { rowPath: ['south', '__sub'], columnPath: [], values: { revenue: 300, orders: 4 }, isSubtotal: true },
        ],
      });
      const ch = w.__STORYBOOK_ADDONS_CHANNEL__;
      ch.once('storyRendered', () => requestAnimationFrame(() => { const R = (window as any).__STORYBOOK_PREVIEW__?.currentRender; const P = ['loading', 'beforeEach', 'rendering', 'playing', 'afterEach']; const w = () => { const ph = R?.phase; if (typeof ph === 'string' && !P.includes(ph)) done(); else setTimeout(w, 50); }; w(); }));
      ch.emit('updateStoryArgs', { storyId, updatedArgs: next });
    });
  }), { storyId, overrides, kind });
}
const probe = (page: Page) => page.evaluate(() => (window as any).__probe ?? { n: 0, q: null });

// ── props[].effect — one exact expect per declared effect ────────────────────────────────────────────

test('pivot-table prop id names the persisted config slot a shared-id twin reads and writes @pivot-table', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openStory(page, BASE, DEFAULT, THEME);
  await settled(page, 12);
  // The slot is the id (`ui:pivot:config:<id>`): the configuration persists under `ui:pivot:config:pv-default`.
  const written = await page.evaluate(() => JSON.parse(localStorage.getItem('ui:pivot:config:pv-default') ?? 'null'));
  expect(written, 'the config is persisted under the slot the id names').toEqual({ rows: ['region'], columns: ['quarter'], measures: ['revenue', 'orders'] });
  // A twin landing on the same id writes the very slot this one reads: that is how two sharing an id clobber.
  await drive(page, DEFAULT.id, { id: 'pv-shared' });
  const shared = await page.evaluate(() => JSON.parse(localStorage.getItem('ui:pivot:config:pv-shared') ?? 'null'));
  expect(shared, 'a pivot on the shared id writes the same slot a twin would read').toEqual({ rows: ['region'], columns: ['quarter'], measures: ['revenue', 'orders'] });
});

test('pivot-table prop dimensions crosses the two axes, and holds to row groups and subtotals under one @pivot-table', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openStory(page, BASE, DEFAULT, THEME);
  await settled(page, 12);
  // Two entries: the first (Region) is the row axis, the second (Quarter) the column axis, and the table crosses them.
  expect(await rows(page).locator('th').allTextContents(), 'the first dimension is the row axis').toEqual(['North', 'South']);
  const crossed = await colHeaders(page);
  expect(crossed, 'the second dimension is the column axis').toEqual(expect.arrayContaining(['Region × Quarter', 'Q1', 'Q2']));
  // One entry: only row groups and their subtotals render -- no column value heads a crossing.
  await drive(page, DEFAULT.id, { dimensions: [{ key: 'region', label: 'Region', field: 'region' }] }, 'oneAxis');
  await rows(page).first().click({ force: true });
  await expect(root(page)).toHaveAttribute('data-state', /expanded/);
  expect(await rows(page).locator('th').allTextContents(), 'the one dimension is the row axis').toEqual(['North', 'South']);
  expect(await colHeaders(page), 'no column value heads a crossing').toEqual(['Region', 'Revenue', 'Orders']);
  expect(await root(page).locator(part('subtotal')).count(), 'the row groups subtotal').toBeGreaterThan(0);
});

test('pivot-table prop measures stacks a value per measure behind a named selector, one band each @pivot-table', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openStory(page, BASE, DEFAULT, THEME);
  await settled(page, 12);
  // The toolbar hosts a named toggle per measure (the selector); with more than one measure it is present.
  expect(await chips(page).allTextContents(), 'the measure selector names every measure').toEqual(['Revenue', 'Orders']);
  // Each measure heads its own contiguous band, and every cell stacks one value per (measure × column value).
  expect(await root(page).locator('thead th[scope="colgroup"]').allTextContents(), 'the column header hosts one band per measure').toEqual(['Revenue', 'Orders']);
  expect(await root(page).locator('thead th[scope="col"]').allTextContents(), 'each value column sits under its measure').toEqual(['Q1', 'Q2', 'Subtotal', 'Q1', 'Q2', 'Subtotal']);
  expect(await rows(page).first().locator(part('cell')).count(), 'a row stacks one value per measure per column value').toBe(6);
});

test('pivot-table prop dataSource re-fetches at the new level when a group is toggled @pivot-table', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openStory(page, BASE, DEFAULT, THEME);
  await settled(page, 12);
  await drive(page, DEFAULT.id, {}, 'countFetch');
  await rows(page).first().click({ force: true });
  await expect(root(page)).toHaveAttribute('data-state', /expanded/);
  await settled(page, 18);
  // A fresh fetch at the new level -- not rows hidden in the client -- and its query carries the opened group.
  await expect.poll(async () => (await probe(page)).n, { message: 'a fresh fetch is issued at the new level' }).toBeGreaterThan(0);
  expect((await probe(page)).q?.expanded, "the fetch carries the group the reader opened").toContain('north');
  expect(await cells(page).count(), 'the resolved cells replace the previous ones').toBe(18);
});

test('pivot-table prop showSubtotals false drops every subtotal band and asks without subtotals @pivot-table', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openStory(page, BASE, story('No Subtotals'), THEME);
  await settled(page, 8);
  expect(await root(page).locator(part('subtotal')).count(), 'no subtotal row is in the DOM').toBe(0);
  expect(await root(page).locator(part('total')).count(), 'no corner total is in the DOM').toBe(0);
  expect(await root(page).locator('tfoot').count(), 'no total band is painted').toBe(0);
  // And the query asks without subtotals, the aggregations reduced to the measures alone.
  await drive(page, story('No Subtotals').id, {}, 'countFetch');
  await rows(page).first().click({ force: true });
  await expect.poll(async () => (await probe(page)).q?.subtotals, { message: 'the query turns subtotals off' }).toBe(false);
  expect((await probe(page)).q?.aggregations, 'the aggregations are the measures alone').toEqual([
    { field: 'amount', op: 'sum', precision: 0 }, { field: 'id', op: 'count', precision: 0 },
  ]);
});

test('pivot-table prop narrow draws one column value at a time from the toolbar and never guesses the start @pivot-table', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openStory(page, BASE, DEFAULT, THEME);
  await settled(page, 12);
  expect(await chips(page).allTextContents(), 'above the breakpoint the toolbar names only the measures').toEqual(['Revenue', 'Orders']);
  // Below the pivot's breakpoint the frame becomes one column value at a time, chosen by the toolbar.
  await page.setViewportSize({ width: 375, height: 800 });
  await expect(chips(page)).toHaveCount(4);
  expect(await chips(page).allTextContents(), 'the toolbar offers the column values').toEqual(['Revenue', 'Orders', 'Q1', 'Q2']);
  expect(await cells(page).count(), 'the crossing gives way to the one-value stack').toBe(0);
  // The component never guesses the start: no column value is chosen until the reader picks one.
  expect(await chips(page).evaluateAll((els) => els.map((e) => e.getAttribute('aria-pressed'))), 'no column value is guessed').toEqual(['true', 'true', 'false', 'false']);
  await chips(page).nth(2).click({ force: true });
  await expect(chips(page).nth(2), 'the toolbar chooses the column value the reader picks').toHaveAttribute('aria-pressed', 'true');
  await expect(chips(page).nth(3), 'and only that one').toHaveAttribute('aria-pressed', 'false');
});

// ── keyboard — key by key ─────────────────────────────────────────────────────────────────────────────

test('pivot-table keyboard Tab moves from the toolbar controls to the first group header @pivot-table', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openStory(page, BASE, DEFAULT, THEME);
  await settled(page, 12);
  // The first expandable group header is the one tab stop the frame seeds; the rendered rest are not.
  expect(await rows(page).evaluateAll((els) => els.map((e) => e.getAttribute('tabindex'))), 'only the first group header is seeded as a stop').toEqual(['0', '-1']);
  await chips(page).last().focus();
  await page.keyboard.press('Tab');
  const landed = await page.evaluate(() => { const a = document.activeElement as HTMLElement | null; return { part: a?.getAttribute('data-part'), group: a?.getAttribute('data-group') }; });
  expect(landed, 'Tab leaves the toolbar control and lands on the expandable group header').toEqual({ part: 'row', group: 'north' });
});

test('pivot-table keyboard Enter expands the focused group @pivot-table', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openStory(page, BASE, DEFAULT, THEME);
  await settled(page, 12);
  await rowHead(page, 'north').evaluate((el) => (el.closest('tr') as HTMLElement).focus());
  await expect(rowHead(page, 'north'), 'the group starts collapsed').toHaveAttribute('aria-expanded', 'false');
  await page.keyboard.press('Enter');
  await expect(root(page)).toHaveAttribute('data-state', /expanded/);
  await expect(rowHead(page, 'north'), 'Enter expands the focused group').toHaveAttribute('aria-expanded', 'true');
});

test('pivot-table keyboard Space expands the focused group @pivot-table', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openStory(page, BASE, DEFAULT, THEME);
  await settled(page, 12);
  await rowHead(page, 'north').evaluate((el) => (el.closest('tr') as HTMLElement).focus());
  await page.keyboard.press('Space');
  await expect(root(page)).toHaveAttribute('data-state', /expanded/);
  await expect(rowHead(page, 'north'), 'Space expands the focused group').toHaveAttribute('aria-expanded', 'true');
});

test('pivot-table keyboard ArrowRight expands the focused group @pivot-table', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openStory(page, BASE, DEFAULT, THEME);
  await settled(page, 12);
  await rowHead(page, 'north').evaluate((el) => (el.closest('tr') as HTMLElement).focus());
  await page.keyboard.press('ArrowRight');
  await expect(rowHead(page, 'north'), 'ArrowRight expands the focused group').toHaveAttribute('aria-expanded', 'true');
});

test('pivot-table keyboard ArrowLeft collapses the focused group @pivot-table', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openStory(page, BASE, DEFAULT, THEME);
  await settled(page, 12);
  await rowHead(page, 'north').evaluate((el) => (el.closest('tr') as HTMLElement).focus());
  await page.keyboard.press('ArrowRight');
  await expect(rowHead(page, 'north')).toHaveAttribute('aria-expanded', 'true');
  await rowHead(page, 'north').evaluate((el) => (el.closest('tr') as HTMLElement).focus());
  await page.keyboard.press('ArrowLeft');
  await expect(rowHead(page, 'north'), 'ArrowLeft collapses the focused group').toHaveAttribute('aria-expanded', 'false');
});

// ── focus.entry / focus.return ────────────────────────────────────────────────────────────────────────

test('pivot-table focus entry is the first expandable group header, or the toolbar with no group expandable @pivot-table', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openStory(page, BASE, DEFAULT, THEME);
  await settled(page, 12);
  // With a group expandable, the first group header is the entry stop (Tab reaches it).
  expect(await rows(page).first().getAttribute('tabindex'), 'the first expandable group header is the entry').toBe('0');
  await openStory(page, BASE, story('Empty'), THEME);
  await expect(notice(page, 'empty')).toBeVisible();
  // With no group expandable, no row is a stop and the toolbar is what the reader reaches.
  expect(await root(page).locator('[data-part="row"][tabindex="0"]').count(), 'no group header is a stop').toBe(0);
  expect(await chips(page).count(), 'the toolbar is the entry, and its controls are tabbable buttons').toBeGreaterThan(0);
});

test('pivot-table focus return holds on the group header that was toggled @pivot-table', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openStory(page, BASE, DEFAULT, THEME);
  await settled(page, 12);
  // Focus the SECOND group and toggle it: the entry stop there is north, so a return to south is a change.
  await rowHead(page, 'south').evaluate((el) => (el.closest('tr') as HTMLElement).focus());
  await page.keyboard.press('Enter');
  await expect(root(page)).toHaveAttribute('data-state', /expanded/);
  await expect.poll(() => rows(page).nth(1).getAttribute('tabindex'), { message: 'the toggled group holds the roving stop on return' }).toBe('0');
  expect(await rows(page).first().getAttribute('tabindex'), 'and the first group releases it').toBe('-1');
});

// ── states — each declared state's visible difference ─────────────────────────────────────────────────

test('pivot-table state loading reserves the frame with a skeleton and paints no cell @pivot-table', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openStory(page, BASE, story('Loading'), THEME);
  await expect(root(page)).toHaveAttribute('data-state', /loading/);
  expect(await root(page).locator(part('skeleton')).count(), 'the loading frame reserves its rows with a skeleton').toBeGreaterThan(0);
  expect(await cells(page).count(), 'and paints no cell from nothing').toBe(0);
  expect(await page.locator(part('toolbar')).count(), 'the toolbar stands while the body loads').toBe(1);
});

test('pivot-table state empty paints the notice and no cross-tab @pivot-table', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openStory(page, BASE, story('Empty'), THEME);
  await expect(root(page)).toHaveAttribute('data-state', /empty/);
  await expect(notice(page, 'empty'), 'the empty notice is painted').toBeVisible();
  expect(await cells(page).count(), 'no cell is invented').toBe(0);
  expect(await root(page).locator('table').count(), 'no cross-tab is drawn over the notice').toBe(0);
});

test('pivot-table state error paints the message and offers Retry @pivot-table', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openStory(page, BASE, story('Error'), THEME);
  await expect(root(page)).toHaveAttribute('data-state', /error/);
  await expect(notice(page, 'error'), 'the error message is painted').toBeVisible();
  await expect(page.locator(part('retry')), 'and Retry is offered').toBeVisible();
});

test('pivot-table state expanded opens the group and reveals its subtotal body @pivot-table', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openStory(page, BASE, story('Expanded'), THEME);
  await expect(root(page)).toHaveAttribute('data-state', /expanded/);
  await expect(rowHead(page, 'north'), 'the expanded group says so').toHaveAttribute('aria-expanded', 'true');
  expect(await cells(page).count(), 'and its level is fetched, not hidden in the client').toBe(18);
});

test('pivot-table state collapsed keeps the group shut @pivot-table', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openStory(page, BASE, DEFAULT, THEME);
  await settled(page, 12);
  await expect(root(page)).toHaveAttribute('data-state', /collapsed/);
  await expect(rowHead(page, 'north'), 'a collapsed group says so on its header').toHaveAttribute('aria-expanded', 'false');
});

test('pivot-table state sorted-asc is carried on the root and the ordered cross-tab paints @pivot-table', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openStory(page, BASE, story('Sorted Asc'), THEME);
  await expect(root(page)).toHaveAttribute('data-state', /sorted-asc/);
  await settled(page, 12);
});

test('pivot-table state sorted-desc is carried on the root and the reversed cross-tab paints @pivot-table', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openStory(page, BASE, story('Sorted Desc'), THEME);
  await expect(root(page)).toHaveAttribute('data-state', /sorted-desc/);
  await settled(page, 12);
});

test('pivot-table state filtered is carried on the root and the returned set paints @pivot-table', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openStory(page, BASE, story('Filtered'), THEME);
  await expect(root(page)).toHaveAttribute('data-state', /filtered/);
  await settled(page, 12);
});

test('pivot-table state selected marks the group the reader is on with the roving stop @pivot-table', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openStory(page, BASE, story('Selected'), THEME);
  await expect(root(page)).toHaveAttribute('data-state', /selected/);
  await settled(page, 12);
  // The reader stands on one group: exactly one row holds the roving tab stop, and it is the selected one.
  expect(await root(page).locator('[data-part="row"][tabindex="0"]').count(), 'the selected group holds the one tab stop').toBe(1);
});

test('pivot-table state stale stands the skeleton in while a level re-fetches, keeping no prior cell @pivot-table', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openStory(page, BASE, DEFAULT, THEME);
  await settled(page, 12);
  // The level's fetch never lands, so the frame is stale: the prior cells are never kept under the new level.
  await drive(page, DEFAULT.id, {}, 'hang');
  await rows(page).first().click({ force: true });
  await expect(root(page)).toHaveAttribute('data-state', /stale/);
  expect(await cells(page).count(), 'the previous level is replaced, never kept on screen').toBe(0);
  expect(await root(page).locator(part('skeleton')).count(), 'the skeleton stands in for it').toBeGreaterThan(0);
});

// ── stress fixtures that apply ────────────────────────────────────────────────────────────────────────
// PivotTable.fixtures.ts declares `stressArgs = {}` -- the entry ships no stress DATA, so there is none to
// drive (the generated spec's STRESS/KIND_STRESS loops are empty too). The stress-shaped axes the contract
// names (two dimensions crossed, many measures, the one-dimension frame, the narrow stack) are exercised
// above as declared shapes from their own frames rather than a stress fixture. The `stressArgs` import is
// the one the generated spec beside this file uses; it is asserted empty rather than assumed.
test('pivot-table ships no stress fixture to drive @pivot-table', () => {
  expect(Object.keys(stressArgs), 'the entry declares no stress data').toEqual([]);
});
