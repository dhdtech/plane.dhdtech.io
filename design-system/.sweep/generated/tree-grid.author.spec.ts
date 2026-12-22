// Author spec for the "tree-grid" entry (§48). The generated tree-grid.spec.ts carries the generic layers
// (frame, text, sizing, contrast, motion, gestures, the whole story × theme × width matrix); THIS file adds
// what only the contract's prose can say — every props[].effect, the keyboard map key by key, focus.entry /
// focus.return, every declared state's visible difference, and the stress fixtures the fixture module ships.
// Every title carries `@tree-grid`, so `--grep @tree-grid` selects exactly this file.
//
// Three effect frames the contract's prose names ship no data for, so this file builds them through the
// preview channel: `updateStoryArgs` is emitted IN-PAGE and a function built inside `page.evaluate` survives
// there (a function built here in Node cannot be serialized across the boundary), which is how the `rowKey`
// (two rows, one key), `childrenField` (an empty array) and `loadChildren` frames are driven. A swapped
// dataSource alone never refetches -- `useDataSource` loads once per mount -- so the story is remounted.
import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { openStory, type Entry } from '../harness/story';
import { stressArgs } from '../../tree-grid/TreeGrid.fixtures';

const BASE = process.env.SB_URL ?? 'http://127.0.0.1:6006';
const INDEX = JSON.parse(readFileSync(process.env.SB_INDEX ?? 'storybook-static/index.json', 'utf8'));
const contract = JSON.parse(readFileSync(new URL('../../contract.json', import.meta.url), 'utf8'));
const C = (contract as any).components.find((k: any) => k.id === 'tree-grid');
const THEME = 'light';

const STORIES: Entry[] = (Object.values(INDEX.entries) as Entry[])
  .filter((e) => e.type === 'story' && e.title.endsWith('/TreeGrid'))
  .map((e) => ({ ...e, sizing: (C as any).sizing }));
const story = (name: string): Entry => {
  const e = STORIES.find((s) => s.name === name);
  if (!e) throw new Error(`the TreeGrid group has no "${name}" story`);
  return e;
};

const DEFAULT = story('Default');
const EDITABLE = story('Editable');
const LOADING = story('Loading');
const EMPTY = story('Empty');
const ERROR = story('Error');
const SELECTED = story('Selected');
const READ_ONLY = story('Read Only');
const ROLLUP = story('Roll Up');
const NARROW = story('Narrow');

// ── locators, scoped to the grid's OWN parts ─────────────────────────────────────────────────────────
const rootTable = (page: Page) => page.locator('table[data-part="root"]');
const state = (page: Page) => rootTable(page).getAttribute('data-state');
const row = (page: Page, key: string) => page.locator(`[data-part="row"][data-row-key="${key}"]`);
const cell = (page: Page, key: string, col: string) => row(page, key).locator(`[data-part="cell"][data-column="${col}"]`);
const indicator = (page: Page, key: string) => row(page, key).locator('[data-part="indicator"]');
const expander = (page: Page, key: string) => row(page, key).locator('[data-part="control"][aria-expanded]');
const shownKeys = (page: Page) =>
  page.locator('[data-part="row"]:not([hidden])').evaluateAll((rs) => rs.map((r) => r.getAttribute('data-row-key')));
/** The row the READER is on: the frame-blind read — a card and a table row both carry the key. */
const activeKey = (page: Page) =>
  page.evaluate(() => (document.activeElement as HTMLElement | null)?.closest('[data-part="row"]')?.getAttribute('data-row-key') ?? null);

// ── driving args through the preview channel ─────────────────────────────────────────────────────────
/** Set plain args at runtime; waits for the re-render before returning. */
async function drive(page: Page, storyId: string, args: Record<string, unknown>) {
  await page.evaluate(({ storyId, args }) => new Promise<void>((done) => {
    const ch = (window as any).__STORYBOOK_ADDONS_CHANNEL__;
    ch.once('storyRendered', () => requestAnimationFrame(() => { const R = (window as any).__STORYBOOK_PREVIEW__?.currentRender; const P = ['loading', 'beforeEach', 'rendering', 'playing', 'afterEach']; const w = () => { const ph = R?.phase; if (typeof ph === 'string' && !P.includes(ph)) done(); else setTimeout(w, 50); }; w(); }));
    ch.emit('updateStoryArgs', { storyId, updatedArgs: args });
  }), { storyId, args });
}
/** Re-mount the story in place, so a dataSource swapped in by args is the one the grid FETHERS through:
 *  `useDataSource` runs its `load` once per mount, so a changed dataSource arg alone never refetches. */
async function remount(page: Page, storyId: string) {
  await page.evaluate((storyId) => new Promise<void>((done) => {
    const ch = (window as any).__STORYBOOK_ADDONS_CHANNEL__;
    ch.once('storyRendered', () => requestAnimationFrame(() => { const R = (window as any).__STORYBOOK_PREVIEW__?.currentRender; const P = ['loading', 'beforeEach', 'rendering', 'playing', 'afterEach']; const w = () => { const ph = R?.phase; if (typeof ph === 'string' && !P.includes(ph)) done(); else setTimeout(w, 50); }; w(); }));
    ch.emit('forceRemount', { storyId });
  }), storyId);
}
/** Set a dataSource over a serializable row list; the source itself is built in-page, never passed in. */
async function driveRows(page: Page, storyId: string, rows: Record<string, unknown>[], extra: Record<string, unknown> = {}) {
  await page.evaluate(({ storyId, rows, extra }) => new Promise<void>((done) => {
    const ch = (window as any).__STORYBOOK_ADDONS_CHANNEL__;
    ch.once('storyRendered', () => requestAnimationFrame(() => { const R = (window as any).__STORYBOOK_PREVIEW__?.currentRender; const P = ['loading', 'beforeEach', 'rendering', 'playing', 'afterEach']; const w = () => { const ph = R?.phase; if (typeof ph === 'string' && !P.includes(ph)) done(); else setTimeout(w, 50); }; w(); }));
    ch.emit('updateStoryArgs', { storyId, updatedArgs: {
      ...extra,
      dataSource: async (query: { page: number; pageSize: number }) => {
        const start = (query.page - 1) * query.pageSize;
        return { count: rows.length, next: null, previous: null, results: rows.slice(start, start + query.pageSize) };
      },
    } });
  }), { storyId, rows, extra });
  await remount(page, storyId);
}
/** Set a loadChildren that resolves after `ms`, so the skeleton-at-indent frame can be observed. */
async function driveLoadChildren(page: Page, storyId: string, ms: number, kid: Record<string, unknown>) {
  await page.evaluate(({ storyId, ms, kid }) => new Promise<void>((done) => {
    const ch = (window as any).__STORYBOOK_ADDONS_CHANNEL__;
    ch.once('storyRendered', () => requestAnimationFrame(() => { const R = (window as any).__STORYBOOK_PREVIEW__?.currentRender; const P = ['loading', 'beforeEach', 'rendering', 'playing', 'afterEach']; const w = () => { const ph = R?.phase; if (typeof ph === 'string' && !P.includes(ph)) done(); else setTimeout(w, 50); }; w(); }));
    ch.emit('updateStoryArgs', { storyId, updatedArgs: {
      loadChildren: async () => { await new Promise((r) => setTimeout(r, ms)); return [kid]; },
    } });
  }), { storyId, ms, kid });
  await remount(page, storyId);
}

// ── props[].effect — one exact expect per declared effect ────────────────────────────────────────────

test('tree-grid prop id: the id names one expanded set two grids sharing it read and write @tree-grid', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await expander(page, 'north').click();
  await expect(row(page, 'north-14')).toBeVisible();
  await expect.poll(() => page.evaluate(() => localStorage.getItem('ui:tree-grid:expanded:tg-default')),
    { message: 'the id keys the persisted expanded set, so two grids sharing it read and write the same one' })
    .toBe(JSON.stringify(['north']));
});

test('tree-grid prop columns: a column declaring aggregate renders the parent subtotal and the footer total at once @tree-grid', async ({ page }) => {
  await openStory(page, BASE, ROLLUP, THEME);
  await expect(row(page, 'north')).toBeVisible();
  await expect(cell(page, 'north', 'amount').locator('[data-part="subtotal"]'), 'the parent subtotals its own children').toHaveText('$1,100.50');
  await expect(page.locator('[data-part="footer"] [data-part="total"]').first(), 'and the footer totals at the same time').toHaveText('$1,200.50');
});

test('tree-grid prop dataSource: a nested row renders indented under its parent without another fetch @tree-grid', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await expander(page, 'north').click();
  await expect(row(page, 'north-14')).toBeVisible();
  const level = await row(page, 'north-14').getAttribute('aria-level');
  const guides = await row(page, 'north-14').locator('[data-part="guide"]').count();
  const skeletons = await page.locator('[data-part="body"] [data-part="skeleton"]').count();
  expect([level, guides, skeletons], 'the nested row is indented under its parent and cost no second fetch').toEqual(['2', 1, 0]);
});

test('tree-grid prop rowKey: a repeated rowKey is skipped with its whole subtree and nothing stands in @tree-grid', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await driveRows(page, DEFAULT.id, [
    { id: 'dup', order: 'First', amount: 10, status: 'Paid', children: [{ id: 'a', order: 'A', amount: 1, status: 'Paid' }] },
    { id: 'dup', order: 'Second', amount: 20, status: 'Draft', children: [{ id: 'b', order: 'B', amount: 2, status: 'Draft' }] },
  ]);
  await expect(row(page, 'dup')).toBeVisible();
  await row(page, 'dup').focus();
  await page.keyboard.press('ArrowRight');
  await expect(row(page, 'a')).toBeVisible();
  await expect.poll(() => shownKeys(page), 'the second row of the same key, and its subtree, are not rendered at all')
    .toEqual(['dup', 'a']);
});

test('tree-grid prop childrenField: an empty array renders the row as a leaf with no expander and no chevron @tree-grid', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await driveRows(page, DEFAULT.id, [
    { id: 'leafy', order: 'Empty children', amount: 5, status: 'Paid', children: [] },
    { id: 'parent', order: 'Has kids', amount: 6, status: 'Paid', children: [{ id: 'kid', order: 'Kid', amount: 1, status: 'Paid' }] },
  ]);
  await expect(row(page, 'leafy')).toBeVisible();
  await expect(row(page, 'parent')).toBeVisible();
  const expanders = async (k: string) => row(page, k).locator('[data-part="control"][aria-expanded]').count();
  const chevrons = await row(page, 'leafy').locator('svg').count();
  expect([await expanders('leafy'), await expanders('parent'), chevrons], 'an empty childrenField is a leaf, so it draws no expander and no chevron')
    .toEqual([0, 1, 0]);
});

test('tree-grid prop loadChildren: expanding a childless row shows skeleton rows at its own indent @tree-grid', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await driveLoadChildren(page, DEFAULT.id, 1500, { id: 'lazy-99', order: 'Store 99', amount: 1, status: 'Paid' });
  await expect(expander(page, 'store-40')).toBeVisible();
  await row(page, 'store-40').focus();
  await page.keyboard.press('ArrowRight');
  const skeleton = page.locator('[data-part="body"] [data-part="skeleton"][data-level]');
  await expect(skeleton).toHaveCount(1);
  expect(await skeleton.getAttribute('data-level'), 'the skeleton sits at the loading row own indent (its children level)').toBe('2');
  await expect(row(page, 'lazy-99'), 'and gives way to the rows the promise resolved').toBeVisible({ timeout: 10000 });
});

test('tree-grid prop selectionMode=cascade: a toggled parent takes every descendant, and reports mixed when they disagree @tree-grid', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await indicator(page, 'north').click();
  await expect(indicator(page, 'north')).toHaveAttribute('aria-checked', 'true');
  await expect(indicator(page, 'north-14')).toHaveAttribute('aria-checked', 'true');
  await expect(indicator(page, 'north-22')).toHaveAttribute('aria-checked', 'true');
  await expander(page, 'north').click();
  await expect(row(page, 'north-14')).toBeVisible();
  await indicator(page, 'north-14').click();
  await expect(indicator(page, 'north'), 'the parent reports mixed, never rounded to either neighbour').toHaveAttribute('aria-checked', 'mixed');
});

test('tree-grid prop editable: a leaf cell authors its value and a parent cell stays read-only @tree-grid', async ({ page }) => {
  await openStory(page, BASE, EDITABLE, THEME);
  await expect(row(page, 'store-40')).toBeVisible();
  await row(page, 'store-40').focus();
  await page.keyboard.press('Enter');
  await expect(row(page, 'store-40').locator('input'), 'the taken leaf row renders the editable control in its cells').toHaveCount(2);
  expect(await row(page, 'north').locator('input').count(), 'a parent whose children are present renders read-only: a roll-up is never typed over').toBe(0);
});

test('tree-grid prop loading: the body renders the skeleton at the table geometry and the header stays @tree-grid', async ({ page }) => {
  await openStory(page, BASE, LOADING, THEME);
  const skeletons = await page.locator('[data-part="body"] [data-part="skeleton"]').count();
  const header = await page.locator('[data-part="header"]').count();
  const rows = await page.locator('[data-part="row"]').count();
  expect([skeletons, header, rows], 'loading replaces the body with the skeleton and keeps the header').toEqual([5, 1, 0]);
});

test('tree-grid prop error: the error part replaces the body with the message and a Retry control @tree-grid', async ({ page }) => {
  await openStory(page, BASE, ERROR, THEME);
  const error = page.locator('[data-part="error"]');
  await expect(error).toBeVisible();
  await expect(error).toContainText('Could not load rows.');
  const retry = await error.locator('[data-part="control"]').textContent();
  const rows = await page.locator('[data-part="row"]').count();
  expect([retry, rows], 'the error replaces the body and offers Retry').toEqual(['Retry', 0]);
});

test('tree-grid prop narrow: below the breakpoint each row renders as a card stating depth as an ancestors breadcrumb @tree-grid', async ({ page }) => {
  await openStory(page, BASE, NARROW, THEME);
  await expect(rootTable(page)).toHaveAttribute('data-frame', 'card');
  await expect(page.locator('[data-part="card"][data-row-key="north"]')).toBeVisible();
  const trail = await page.locator('[data-part="card"][data-row-key="north-14"] [data-part="ancestors"]').textContent();
  expect(trail, 'the card states the row depth as a breadcrumb of its ancestors').toBe('North region');
});

// ── keyboard — key by key ─────────────────────────────────────────────────────────────────────────────

test('tree-grid keyboard ArrowRight expands a collapsed parent, then enters its first child @tree-grid', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await row(page, 'north').focus();
  await page.keyboard.press('ArrowRight');
  await expect(expander(page, 'north')).toHaveAttribute('aria-expanded', 'true');
  await expect(row(page, 'north-14')).toBeVisible();
  await page.keyboard.press('ArrowRight');
  await expect.poll(() => activeKey(page), { message: 'a second ArrowRight moves to the first child' }).toBe('north-14');
});

test('tree-grid keyboard ArrowLeft collapses an expanded parent, and moves to the parent when collapsed @tree-grid', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await row(page, 'north').focus();
  await page.keyboard.press('ArrowRight');
  await expect(row(page, 'north-14')).toBeVisible();
  await page.keyboard.press('ArrowRight');
  await expect.poll(() => activeKey(page)).toBe('north-14');
  await page.keyboard.press('ArrowLeft');
  await expect.poll(() => activeKey(page), { message: 'from a leaf ArrowLeft moves to its parent' }).toBe('north');
  await page.keyboard.press('ArrowLeft');
  await expect(expander(page, 'north')).toHaveAttribute('aria-expanded', 'false');
  await expect.poll(() => activeKey(page), { message: 'on an expanded parent ArrowLeft collapses it' }).toBe('north');
});

test('tree-grid keyboard ArrowDown moves to the next visible row @tree-grid', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await row(page, 'north').focus();
  await page.keyboard.press('ArrowDown');
  await expect.poll(() => activeKey(page), { message: 'ArrowDown moves to the next visible row' }).toBe('south');
});

test('tree-grid keyboard ArrowUp moves to the previous visible row @tree-grid', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await row(page, 'south').focus();
  await page.keyboard.press('ArrowUp');
  await expect.poll(() => activeKey(page), { message: 'ArrowUp moves to the previous visible row' }).toBe('north');
});

test('tree-grid keyboard Home moves to the first visible row @tree-grid', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await row(page, 'store-40').focus();
  await page.keyboard.press('Home');
  await expect.poll(() => activeKey(page), { message: 'Home moves to the first visible row' }).toBe('north');
});

test('tree-grid keyboard End moves to the last visible row @tree-grid', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await row(page, 'north').focus();
  await page.keyboard.press('End');
  await expect.poll(() => activeKey(page), { message: 'End moves to the last visible row' }).toBe('store-40');
});

test('tree-grid keyboard Space toggles the focused row selection, cascading to its descendants @tree-grid', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await row(page, 'north').focus();
  await page.keyboard.press('Space');
  await expect(indicator(page, 'north')).toHaveAttribute('aria-checked', 'true');
  await expect(indicator(page, 'north-22'), 'the cascade reached the descendants').toHaveAttribute('aria-checked', 'true');
});

test('tree-grid keyboard Enter moves into an editable leaf cell @tree-grid', async ({ page }) => {
  await openStory(page, BASE, EDITABLE, THEME);
  await row(page, 'store-40').focus();
  await page.keyboard.press('Enter');
  await expect(row(page, 'store-40').locator('input')).toHaveCount(2);
});

// ── focus — entry and return ──────────────────────────────────────────────────────────────────────────

test('tree-grid focus entry is the first visible row @tree-grid', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  const first = page.locator('[data-part="row"]:not([hidden])').first();
  await expect(first).toHaveAttribute('data-row-key', 'north');
  await expect(first, 'the first visible row carries the roving tab stop').toHaveAttribute('tabindex', '0');
});

test('tree-grid focus returns to the expander of the row whose subtree was collapsed @tree-grid', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await expander(page, 'north').click();
  await expect(row(page, 'north-14')).toBeVisible();
  await row(page, 'north-14').focus();
  await expander(page, 'north').click();
  await expect(row(page, 'north-14')).toBeHidden();
  await expect.poll(() => page.evaluate(() => {
    const el = document.activeElement as HTMLElement | null;
    return { row: el?.closest('[data-part="row"]')?.getAttribute('data-row-key') ?? null, expander: el?.closest('[data-part="control"]') ? 'expander' : null };
  }), { message: 'focus lands on the expander of the collapsed row' }).toEqual({ row: 'north', expander: 'expander' });
});

// ── states — each declared state's visible difference ────────────────────────────────────────────────

test('tree-grid state expanded reveals the subtree @tree-grid', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  const before = await page.locator('[data-part="row"]:not([hidden])').count();
  await expander(page, 'north').click();
  await expect(row(page, 'north-14')).toBeVisible();
  expect(await state(page), 'the expanded state is carried').toContain('expanded');
  expect(await page.locator('[data-part="row"]:not([hidden])').count(), 'expanding reveals the subtree').toBeGreaterThan(before);
});

test('tree-grid state collapsed hides the subtree @tree-grid', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  expect(await state(page), 'the collapsed state is carried at rest').toContain('collapsed');
  await expect(row(page, 'north-14')).toHaveCount(1);
  await expect(row(page, 'north-14'), 'a collapsed subtree stays in the DOM, hidden').toBeHidden();
});

test('tree-grid state checked paints the brand box on the indicator @tree-grid', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await indicator(page, 'north').click();
  await expect(indicator(page, 'north')).toHaveAttribute('aria-checked', 'true');
  const marker = await indicator(page, 'north').locator('span').first().getAttribute('class');
  expect(marker, 'the checked box paints the brand surface, unlike the resting box').toContain('bg-surface-brand');
});

test('tree-grid state mixed draws the minus glyph @tree-grid', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await indicator(page, 'north').click();
  await expander(page, 'north').click();
  await expect(row(page, 'north-14')).toBeVisible();
  await indicator(page, 'north-14').click();
  await expect(indicator(page, 'north')).toHaveAttribute('aria-checked', 'mixed');
  await expect(indicator(page, 'north').locator('svg svg'), 'the mixed box draws the minus glyph').toHaveClass(/lucide-minus/);
});

test('tree-grid state selected paints the row surface @tree-grid', async ({ page }) => {
  await openStory(page, BASE, SELECTED, THEME);
  const south = row(page, 'south');
  await expect(south).toHaveAttribute('aria-selected', 'true');
  expect(await south.getAttribute('class'), 'the chosen row carries the selected surface').toContain('bg-surface-selected');
});

test('tree-grid state read-only authors no field @tree-grid', async ({ page }) => {
  await openStory(page, BASE, READ_ONLY, THEME);
  expect(await state(page), 'the read-only state is carried').toContain('read-only');
  expect(await page.locator('[data-part="cell"] input:not([type="checkbox"])').count(), 'a read-only grid mutates no row, so it authors no field').toBe(0);
});

test('tree-grid state loading renders the skeleton @tree-grid', async ({ page }) => {
  await openStory(page, BASE, LOADING, THEME);
  expect(await state(page), 'the loading state is carried').toContain('loading');
  await expect(page.locator('[data-part="body"] [data-part="skeleton"]')).toHaveCount(5);
});

test('tree-grid state empty renders the empty part @tree-grid', async ({ page }) => {
  await openStory(page, BASE, EMPTY, THEME);
  await expect(page.locator('div[data-part="empty"]')).toBeVisible();
  expect(await state(page), 'the empty state is carried').toContain('empty');
  expect(await page.locator('[data-part="row"]:not([hidden])').count(), 'there is nothing to reveal').toBe(0);
});

test('tree-grid state error renders the error part @tree-grid', async ({ page }) => {
  await openStory(page, BASE, ERROR, THEME);
  await expect(page.locator('[data-part="error"]')).toBeVisible();
  expect(await state(page), 'the error state is carried').toContain('error');
});

// ── stress fixtures that apply (the fixture module ships stressArgs; none apply when it is empty) ────

for (const [prop, kinds] of Object.entries(stressArgs as Record<string, Record<string, unknown>>)) {
  for (const [kind, value] of Object.entries(kinds)) {
    test(`tree-grid stress ${prop} ${kind} @tree-grid`, async ({ page }) => {
      await openStory(page, BASE, DEFAULT, THEME);
      await drive(page, DEFAULT.id, { [prop]: value });
      await expect(rootTable(page)).toBeVisible();
    });
  }
}
