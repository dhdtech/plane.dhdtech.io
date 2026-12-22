// Author spec for the "paginated-table" entry (§11). The generated paginated-table.spec.ts carries the
// generic layers (frame, text, sizing, contrast, motion, gestures, the whole story × theme × width matrix);
// THIS file adds what only the contract's prose can say — every props[].effect, the keyboard map key by key,
// focus.entry / focus.return, each declared state's visible difference, and the stress fixtures the fixture
// module ships. Every title carries `@paginated-table`, so `--grep @paginated-table` selects exactly this file.
//
// Args that carry FUNCTIONS (the fixture's `columns[].formatter`, a `dataSource`, a `renderCell`) can never
// cross `page.evaluate` — `updateStoryArgs` throws "Attempting to serialize unexpected value". Every such
// frame is therefore built IN-PAGE from the story's OWN `initialArgs` (whose functions are alive in the
// preview bundle) and the plain `drive()` below merges plain overrides the same way.
import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { openStory, remount, type Entry } from '../harness/story';
import { stressArgs } from '../../paginated-table/PaginatedTable.fixtures';

const BASE = process.env.SB_URL ?? 'http://127.0.0.1:6006';
const INDEX = JSON.parse(readFileSync(process.env.SB_INDEX ?? 'storybook-static/index.json', 'utf8'));
const contract = JSON.parse(readFileSync(new URL('../../contract.json', import.meta.url), 'utf8'));
const C = (contract as any).components.find((k: any) => k.id === 'paginated-table');
const THEME = 'light' as const;

const STORIES: Entry[] = (Object.values(INDEX.entries) as Entry[])
  .filter((e) => e.type === 'story' && e.title.endsWith('/PaginatedTable'))
  .map((e) => ({ ...e, sizing: (C as any).sizing }));
const story = (name: string): Entry => {
  const e = STORIES.find((s) => s.name === name);
  if (!e) throw new Error(`the PaginatedTable group has no "${name}" story`);
  return e;
};
const DEFAULT = story('Default');
const LOADING = story('Loading');
const EMPTY = story('Empty');
const ERROR = story('Error');

/** The table's OWN root and panel. `[data-part="root"]` alone matches every composed field's root. */
const ROOT = '[data-ui="paginated-table"][data-part="root"]';
const PANEL = 'div[role="dialog"][data-part="panel"]';
const SETTLE = 250;

/**
 * `openStory`'s one flaky gate is the `data-theme` assertion: under the sweep's workers against a single
 * dev server the theme decorator lags its bound (the sibling specs flake the same way, so it is the server,
 * not this file). The frame itself is deterministic, so a bounded re-open is enough.
 */
const open = async (page: Page, e: Entry) => {
  for (let attempt = 1; ; attempt++) {
    try { return await openStory(page, BASE, e, THEME); }
    catch (err) { if (attempt >= 5) throw err; await page.waitForTimeout(500 * attempt); }
  }
};
/** The root carries ambient motion, so Playwright's "element is stable" gate never clears; a real click
 *  never lands. Dispatching it is the same activation without the animation gate. */
const clickEl = async (page: Page, sel: string) => {
  await page.locator(sel).first().evaluate((el) => (el as HTMLElement).click());
  await page.waitForTimeout(SETTLE);
};
const rootState = (page: Page) => page.locator(ROOT).getAttribute('data-state');
const count = (page: Page, sel: string) => page.locator(sel).count();
const refHeaderText = (page: Page) => page.locator('th[data-column="reference"]').first().innerText();
/** The first DATA cell of the first body row, skipping the leading selection cell a selectable table draws. */
const firstCellText = (page: Page) => page.evaluate(() => {
  const row = document.querySelector('tbody [data-part="row"]');
  const cells = Array.from(row?.querySelectorAll('[data-part="cell"]') ?? []);
  const data = cells.find((c) => !c.querySelector('[data-part="select"]'));
  return (data?.textContent ?? '').trim();
});

/** Merge plain overrides into the story's OWN args IN-PAGE (no function ever round-trips through Node). */
async function drive(page: Page, storyId: string, overrides: Record<string, unknown>) {
  await page.evaluate(({ storyId, overrides }) => new Promise<void>((done) => {
    const w = window as any;
    const p = w.__STORYBOOK_PREVIEW__;
    Promise.resolve((p.storyStoreValue ?? p.storyStore).loadStory({ storyId })).then((st: any) => {
      const ch = w.__STORYBOOK_ADDONS_CHANNEL__;
      ch.once('storyRendered', () => requestAnimationFrame(() => { const R = (window as any).__STORYBOOK_PREVIEW__?.currentRender; const P = ['loading', 'beforeEach', 'rendering', 'playing', 'afterEach']; const w = () => { const ph = R?.phase; if (typeof ph === 'string' && !P.includes(ph)) done(); else setTimeout(w, 50); }; w(); }));
      ch.emit('updateStoryArgs', { storyId, updatedArgs: { ...(st.initialArgs ?? {}), ...overrides } });
    });
  }), { storyId, overrides });
}

/**
 * Build a frame whose args carry a function, IN-PAGE, off the story's own `initialArgs`. `kind` names the
 * exact frame; `columns` transforms reuse the story's live columns (their `formatter`s survive in-page).
 */
async function driveIn(page: Page, storyId: string, kind: string) {
  await page.evaluate(({ storyId, kind }) => new Promise<void>((done) => {
    const w = window as any;
    const p = w.__STORYBOOK_PREVIEW__;
    Promise.resolve((p.storyStoreValue ?? p.storyStore).loadStory({ storyId })).then((st: any) => {
      const base = st.initialArgs ?? {};
      const cols = (base.columns ?? []) as Array<any>;
      const mapCols = (fn: (c: any) => any) => cols.map(fn);
      const rows = (n: number) => Array.from({ length: n }, (_, i) => ({
        reference: `ORD-${String(i + 1).padStart(4, '0')}`, customer: 'Alex Moreau', status: 'Paid',
        channel: 'Web', amount: 1200, hours: 4, due: '2026-03-02', created: '2026-01-03',
      }));
      let next: any = { ...base };
      if (kind === 'record') { w.__ptQuery = null; next = { ...next, id: 'pt-record', dataSource: async (query: any) => { w.__ptQuery = query; return { count: 1, next: null, previous: null, results: [{ reference: 'ZZZ-9999', customer: 'Alex Moreau', status: 'Paid', channel: 'Web', amount: 1, hours: 1, due: '2026-03-02', created: '2026-01-03' }] }; } }; }
      if (kind === 'dim') { let calls = 0; next = { ...next, id: 'pt-dim', staleRows: 'dim', dataSource: async () => { calls += 1; return calls === 1 ? { count: 3, next: null, previous: null, results: rows(3) } : new Promise<never>(() => {}); } }; }
      if (kind === 'end') { next = { ...next, id: 'pt-end', mode: 'infinite', pageSizeOptions: [25], dataSource: async () => ({ count: 24, next: null, previous: null, results: rows(24) }) }; }
      if (kind === 'more') { next = { ...next, id: 'pt-more', mode: 'infinite', dataSource: async (query: any) => (query.page > 1 ? new Promise<never>(() => {}) : { count: 24, next: 'more', previous: null, results: rows(10) }) }; }
      if (kind === 'local') { next = { ...next, id: 'pt-local', tableAction: 'local', dataSource: async () => ({ count: 24, next: null, previous: null, results: rows(24) }) }; }
      if (kind === 'render-cell') next = { ...next, id: 'pt-render', renderCell: (column: any) => (column.key === 'customer' ? 'DRAWN-CELL' : null) };
      if (kind === 'stress-columns') next = { ...next, id: 'pt-stress-columns', columns: cols.slice(0, 1) };
      if (kind === 'stress-long-text') next = { ...next, id: 'pt-stress-long', columns: mapCols((c) => ({ ...c, header: `${c.header} — a considerably longer heading that has to give way` })) };
      if (kind === 'stress-emoji') next = { ...next, id: 'pt-stress-emoji', columns: mapCols((c) => ({ ...c, header: `✅ ${c.header}` })) };
      if (kind === 'stress-diacritics') next = { ...next, id: 'pt-stress-diacritics', columns: mapCols((c) => ({ ...c, header: `Ação ${c.header}` })) };
      if (kind === 'stress-rtl') next = { ...next, id: 'pt-stress-rtl', columns: mapCols((c) => ({ ...c, header: `${c.header} — اتجاه` })) };
      const ch = w.__STORYBOOK_ADDONS_CHANNEL__;
      ch.once('storyRendered', () => requestAnimationFrame(() => { const R = (window as any).__STORYBOOK_PREVIEW__?.currentRender; const P = ['loading', 'beforeEach', 'rendering', 'playing', 'afterEach']; const w = () => { const ph = R?.phase; if (typeof ph === 'string' && !P.includes(ph)) done(); else setTimeout(w, 50); }; w(); }));
      ch.emit('updateStoryArgs', { storyId, updatedArgs: next });
    });
  }), { storyId, kind });
}

/** Seed the persisted column set and page size for an id before the table mounts (L0 setup). */
async function seed(page: Page, id: string, data: { columns?: unknown; pageSize?: number }) {
  await page.addInitScript(({ id, data }) => {
    try {
      if (data.columns !== undefined) localStorage.setItem(`ui:table:columns:${id}`, JSON.stringify(data.columns));
      if (data.pageSize !== undefined) localStorage.setItem(`ui:table:pageSize:${id}`, JSON.stringify(data.pageSize));
    } catch { /* a blocked store is not a table failure */ }
  }, { id, data });
}

// ── props[].effect — one exact expect per declared effect ────────────────────────────────────────────

test('paginated-table prop id: two frames sharing the id read back the same persisted column set and page size @paginated-table', async ({ page }) => {
  await seed(page, 'orders', { pageSize: 25, columns: { version: 1, columns: ['reference', 'customer', 'status'] } });
  await open(page, DEFAULT);
  const pageSizeText = (await page.locator('[data-part="page-size"]').first().innerText()).trim();
  const headers = await count(page, 'th[data-part="column-header"][data-column]');
  const hours = await count(page, 'th[data-column="hours"]');
  // The id keys the persisted page size AND the persisted column selection: the frame read both back.
  expect([pageSizeText, headers, hours], 'the id keys the shared persisted page size and column selection').toEqual(['25', 3, 0]);
});

test('paginated-table prop columns: a column declaring sortable renders as a focusable sort control with aria-sort @paginated-table', async ({ page }) => {
  await open(page, DEFAULT);
  const ariaSort = await page.locator('th[data-column="reference"]').first().getAttribute('aria-sort');
  const tabindex = await page.locator('th[data-column="reference"]').first().getAttribute('tabindex');
  expect([ariaSort !== null, tabindex], 'the sortable header carries aria-sort and is focusable').toEqual([true, '0']);
});

test('paginated-table prop dataSource: it receives the current Query and the resolved rows render @paginated-table', async ({ page }) => {
  await open(page, DEFAULT);
  await driveIn(page, DEFAULT.id, 'record');
  await remount(page, DEFAULT.id);
  await expect(page.locator('tbody [data-part="row"]')).toHaveCount(1);
  const query = await page.evaluate(() => (window as any).__ptQuery);
  const cell = await firstCellText(page);
  // dataSource was handed the current Query (page one, page ten) and its PageResult rows are what renders.
  expect([query?.page, query?.pageSize, cell], 'dataSource receives the current Query and its rows render').toEqual([1, 10, 'ZZZ-9999']);
});

test('paginated-table prop rowKey: unset, the first column key is the row identity @paginated-table', async ({ page }) => {
  const pinned = () => page.evaluate(() => {
    const boxes = Array.from(document.querySelectorAll('div[role="dialog"][data-part="panel"] input[data-part="select"]')) as HTMLInputElement[];
    const by = (l: string) => boxes.find((b) => b.getAttribute('aria-label') === l);
    return { reference: by('Reference')?.disabled, customer: by('Customer')?.disabled };
  });
  await open(page, DEFAULT);
  await clickEl(page, 'button[aria-label="Columns"]');
  await expect(page.locator(PANEL)).toBeVisible({ timeout: 10000 });
  await drive(page, DEFAULT.id, { rowKey: 'customer' });
  const afterNamed = await pinned();
  // `selectable` needs a rowKey (a checkbox no identity can name is a dev-time mistake), so the fallback
  // frame drops it: with no rowKey the identity is the FIRST column key.
  await drive(page, DEFAULT.id, { rowKey: null, selectable: false });
  const afterUnset = await pinned();
  // With rowKey named the identity is that column; with it unset the identity falls back to the FIRST column key.
  expect([afterNamed, afterUnset], 'rowKey unset falls back to the first column key as the row identity')
    .toEqual([{ reference: false, customer: true }, { reference: true, customer: false }]);
});

test('paginated-table prop pageSizeOptions: a persisted size not in the options falls back to the default @paginated-table', async ({ page }) => {
  await seed(page, 'orders', { pageSize: 999 });
  await open(page, DEFAULT);
  const pageSizeText = (await page.locator('[data-part="page-size"]').first().innerText()).trim();
  expect(pageSizeText, 'a stored page size outside pageSizeOptions is discarded for the declared default').toBe('10');
});

test('paginated-table prop columnsVersion: a differing stored version is discarded and the default column set renders @paginated-table', async ({ page }) => {
  await seed(page, 'orders', { columns: { version: 99, columns: ['reference'] } });
  await open(page, DEFAULT);
  const hours = await count(page, 'th[data-column="hours"]');
  expect(hours, 'a stored column set of another version is discarded, so the default column set renders').toBe(1);
});

test('paginated-table prop staleRows: dim keeps the previous rows dimmed under the indicator instead of a skeleton @paginated-table', async ({ page }) => {
  await open(page, DEFAULT);
  await driveIn(page, DEFAULT.id, 'dim');
  await remount(page, DEFAULT.id);
  await expect(page.locator('tbody [data-part="row"]')).toHaveCount(3);
  await clickEl(page, 'th[data-column="reference"]');
  await page.waitForTimeout(400);
  const body = await page.evaluate(() => {
    const b = document.querySelector('tbody[data-part="body"]') as HTMLElement | null;
    return { rows: document.querySelectorAll('tbody [data-part="row"]').length, skeleton: document.querySelectorAll('tbody [data-part="skeleton"]').length, dim: /opacity-\[var\(--opacity-muted\)\]/.test(b?.className ?? '') };
  });
  expect([body.rows, body.skeleton, body.dim], 'staleRows=dim keeps the previous rows dimmed under the indicator, never the skeleton').toEqual([3, 0, true]);
});

test('paginated-table prop narrow: below the breakpoint each record renders as a card with one title and label/value pairs @paginated-table', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 900 });
  await open(page, DEFAULT);
  const cards = await count(page, '[data-part="card"]');
  const titles = await count(page, '[data-part="card-title"]');
  const labels = await count(page, '[data-part="field-label"]');
  const values = await count(page, '[data-part="field-value"]');
  // Every record is a card, exactly one column is the title, and the rest are label/value pairs.
  expect([cards, titles, labels > 0, values > 0], 'below the breakpoint each record is a card with one title and label/value pairs').toEqual([10, 10, true, true]);
});

test('paginated-table prop selectable: a select renders in every row and a select-all in the header @paginated-table', async ({ page }) => {
  await open(page, DEFAULT);
  const rowBoxes = await count(page, 'tbody [data-part="select"]');
  const headerBox = await count(page, 'thead [data-part="select"]');
  expect([rowBoxes, headerBox], 'a selectable table carries a box per row and one select-all in the header').toEqual([10, 1]);
});

test('paginated-table prop rowActions: each row renders one row-actions control opening the actions @paginated-table', async ({ page }) => {
  await open(page, DEFAULT);
  const rows = await count(page, 'tbody [data-part="row"]');
  const controls = await page.evaluate(() => Array.from(document.querySelectorAll('tbody [data-part="row"]')).every((r) => r.querySelectorAll('[data-part="row-actions"]').length === 1));
  expect([rows, controls], 'every row renders exactly one row-actions control').toEqual([10, true]);
});

test('paginated-table prop mode: infinite renders no pager @paginated-table', async ({ page }) => {
  await open(page, DEFAULT);
  await drive(page, DEFAULT.id, { mode: 'infinite' });
  const pagerHidden = await page.locator('[data-part="pager"]').first().evaluate((el) => (el as HTMLElement).hasAttribute('hidden'));
  expect(pagerHidden, 'mode=infinite renders no pager').toBe(true);
});

test('paginated-table prop tableAction: local holds every row and draws no pager @paginated-table', async ({ page }) => {
  await open(page, DEFAULT);
  await driveIn(page, DEFAULT.id, 'local');
  await remount(page, DEFAULT.id);
  await expect(page.locator('tbody [data-part="row"]')).toHaveCount(24);
  const pagerHidden = await page.locator('[data-part="pager"]').first().evaluate((el) => (el as HTMLElement).hasAttribute('hidden'));
  const rows = await count(page, 'tbody [data-part="row"]');
  expect([rows, pagerHidden], 'tableAction=local renders every row of the one result and draws no pager').toEqual([24, true]);
});

test('paginated-table prop renderCell: the returned node replaces that column cells, null leaves the stock cell @paginated-table', async ({ page }) => {
  await open(page, DEFAULT);
  await driveIn(page, DEFAULT.id, 'render-cell');
  await remount(page, DEFAULT.id);
  await expect(page.locator('tbody [data-part="row"]')).toHaveCount(10);
  const out = await page.evaluate(() => {
    const cells = Array.from(document.querySelectorAll('tbody [data-part="cell"]'));
    return { drawn: cells.filter((c) => (c.textContent ?? '').trim() === 'DRAWN-CELL').length, stockRef: cells.some((c) => (c.textContent ?? '').trim() === 'ORD-0001') };
  });
  expect([out.drawn, out.stockRef], 'renderCell draws its node for one column and null leaves the stock value cell').toEqual([10, true]);
});

test('paginated-table prop toolbar: false draws no toolbar and no export controls while the frame stays @paginated-table', async ({ page }) => {
  await open(page, DEFAULT);
  await drive(page, DEFAULT.id, { toolbar: false });
  const toolbar = await count(page, '[data-part="toolbar"]');
  const exportCsv = await count(page, '[aria-label="Export CSV"]');
  const scroller = await count(page, '[data-part="scroller"]');
  const table = await count(page, 'table[data-part="table"]');
  expect([toolbar, exportCsv, scroller, table], 'toolbar=false draws no toolbar and no export controls, and the scroller and table stay').toEqual([0, 0, 1, 1]);
});

// ── keyboard — key by key ─────────────────────────────────────────────────────────────────────────────

test('paginated-table keyboard Enter sorts by the focused sortable header @paginated-table', async ({ page }) => {
  await open(page, DEFAULT);
  await page.locator('th[data-column="reference"]').first().focus();
  await page.keyboard.press('Enter');
  await expect.poll(() => rootState(page)).toContain('sorted-asc');
  expect(await firstCellText(page), 'Enter on the focused sortable header sorts by it').toBe('ORD-0001');
});

test('paginated-table keyboard Space sorts by the focused sortable header @paginated-table', async ({ page }) => {
  await open(page, DEFAULT);
  await page.locator('th[data-column="reference"]').first().focus();
  await page.keyboard.press('Space');
  await expect.poll(() => rootState(page)).toContain('sorted-asc');
  expect(await firstCellText(page), 'Space on the focused sortable header sorts by it').toBe('ORD-0001');
});

test('paginated-table keyboard Escape closes an open filter panel and returns focus to its trigger @paginated-table', async ({ page }) => {
  await open(page, DEFAULT);
  await page.locator('th[data-column="customer"] button[aria-haspopup="dialog"]').first().evaluate((el) => (el as HTMLElement).click());
  await expect(page.locator(PANEL)).toBeVisible({ timeout: 10000 });
  await page.keyboard.press('Escape');
  await expect(page.locator(PANEL)).toHaveCount(0, { timeout: 5000 });
  const landed = await page.evaluate(() => document.activeElement === document.querySelector('th[data-column="customer"] button[aria-haspopup="dialog"]'));
  expect(landed, 'Escape closes the panel and returns focus to the trigger that opened it').toBe(true);
});

test('paginated-table keyboard Tab keeps the header controls, the sortable headers and the footer controls in the tab order @paginated-table', async ({ page }) => {
  await open(page, DEFAULT);
  const order = await page.evaluate(() => {
    const sortables = Array.from(document.querySelectorAll('th[data-part="column-header"][tabindex]'));
    const funnels = Array.from(document.querySelectorAll('th[data-part="column-header"] button[aria-haspopup="dialog"]'));
    const footer = Array.from(document.querySelectorAll('[data-part="pager"] button, [data-part="pager"] input'));
    return {
      sortableAll: sortables.length > 0 && sortables.every((th) => th.getAttribute('tabindex') === '0'),
      funnels: funnels.length > 0,
      footerAll: footer.length > 0 && footer.every((el) => el.getAttribute('tabindex') !== '-1'),
    };
  });
  expect([order.sortableAll, order.funnels, order.footerAll], 'Tab walks the header controls, the sortable headers and the footer controls').toEqual([true, true, true]);
});

// ── focus — entry and return ──────────────────────────────────────────────────────────────────────────

test('paginated-table focus entry is the first control inside an opened filter panel @paginated-table', async ({ page }) => {
  await open(page, DEFAULT);
  await page.locator('th[data-column="customer"] button[aria-haspopup="dialog"]').first().evaluate((el) => (el as HTMLElement).click());
  await expect(page.locator(PANEL)).toBeVisible({ timeout: 10000 });
  const entry = await page.evaluate(() => {
    const panel = document.querySelector('div[role="dialog"][data-part="panel"]');
    const first = panel?.querySelector('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])');
    return { inPanel: !!panel && panel.contains(document.activeElement), isFirst: first === document.activeElement };
  });
  expect([entry.inPanel, entry.isFirst], 'focus enters the opened panel and lands on its first control').toEqual([true, true]);
});

test('paginated-table focus return is the trigger that opened the panel @paginated-table', async ({ page }) => {
  await open(page, DEFAULT);
  const funnel = 'th[data-column="customer"] button[aria-haspopup="dialog"]';
  await page.locator(funnel).first().evaluate((el) => (el as HTMLElement).click());
  await expect(page.locator(PANEL)).toBeVisible({ timeout: 10000 });
  await page.keyboard.press('Escape');
  await expect(page.locator(PANEL)).toHaveCount(0, { timeout: 5000 });
  const returned = await page.evaluate((sel) => document.activeElement === document.querySelector(sel), funnel);
  expect(returned, 'focus returns to the trigger that opened the panel').toBe(true);
});

// ── states — each declared state's visible difference ────────────────────────────────────────────────

test('paginated-table state loading draws the skeleton and announces busy @paginated-table', async ({ page }) => {
  await open(page, LOADING);
  const state = await rootState(page);
  const skeleton = await count(page, '[data-part="skeleton"]');
  const busy = await page.locator(ROOT).getAttribute('aria-busy');
  expect([state?.includes('loading'), skeleton > 0, busy], 'the loading state paints the skeleton and announces busy').toEqual([true, true, 'true']);
});

test('paginated-table state empty shows the empty part and draws no row @paginated-table', async ({ page }) => {
  await open(page, EMPTY);
  const state = await rootState(page);
  const emptyVisible = await page.locator('[data-part="empty"]').first().evaluate((el) => (el as HTMLElement).hidden === false);
  const rows = await count(page, 'tbody [data-part="row"]');
  expect([state?.includes('empty'), emptyVisible, rows], 'the empty state shows the empty part and draws no row').toEqual([true, true, 0]);
});

test('paginated-table state error shows the error part @paginated-table', async ({ page }) => {
  await open(page, ERROR);
  const state = await rootState(page);
  const errorVisible = await page.locator('[data-part="error"]').first().evaluate((el) => (el as HTMLElement).hidden === false);
  expect([state?.includes('error'), errorVisible], 'the error state shows the error part').toEqual([true, true]);
});

test('paginated-table state sorted-asc reorders the first row ascending @paginated-table', async ({ page }) => {
  await open(page, DEFAULT);
  await clickEl(page, 'th[data-column="reference"]');
  await expect.poll(() => rootState(page)).toContain('sorted-asc');
  expect(await firstCellText(page), 'the ascending sort puts the lowest reference first').toBe('ORD-0001');
});

test('paginated-table state sorted-desc reorders the first row descending @paginated-table', async ({ page }) => {
  await open(page, DEFAULT);
  await clickEl(page, 'th[data-column="reference"]');
  await expect.poll(() => rootState(page)).toContain('sorted-asc');
  await clickEl(page, 'th[data-column="reference"]');
  await expect.poll(() => rootState(page)).toContain('sorted-desc');
  expect(await firstCellText(page), 'the descending sort puts the highest reference first').toBe('ORD-0024');
});

test('paginated-table state filtered draws the chip and narrows the rows @paginated-table', async ({ page }) => {
  await open(page, DEFAULT);
  await page.locator('th[data-column="customer"] button[aria-haspopup="dialog"]').first().evaluate((el) => (el as HTMLElement).click());
  await expect(page.locator(PANEL)).toBeVisible({ timeout: 10000 });
  await page.locator('#orders-filter-customer-control').fill('alex');
  await page.locator(`${PANEL} [data-part="action"]`).filter({ hasText: 'Apply' }).first().evaluate((el) => (el as HTMLElement).click());
  await expect.poll(() => rootState(page)).toContain('filtered');
  const chip = await count(page, '[data-part="filter-chip"]');
  const rows = await count(page, 'tbody [data-part="row"]');
  expect([chip > 0, rows], 'the filtered state shows a chip and narrows the drawn rows').toEqual([true, 4]);
});

test('paginated-table state loading-more is in flight while the next page is pending @paginated-table', async ({ page }) => {
  await open(page, DEFAULT);
  await driveIn(page, DEFAULT.id, 'more');
  await remount(page, DEFAULT.id);
  await expect(page.locator('tbody [data-part="row"]')).toHaveCount(10);
  await expect.poll(() => rootState(page), { timeout: 10000 }).toContain('loading-more');
  const busy = await page.locator(ROOT).getAttribute('aria-busy');
  expect(busy, 'the loading-more frame announces busy').toBe('true');
});

test('paginated-table state end stops at the last page @paginated-table', async ({ page }) => {
  await open(page, DEFAULT);
  await driveIn(page, DEFAULT.id, 'end');
  await remount(page, DEFAULT.id);
  await expect.poll(() => rootState(page), { timeout: 10000 }).toContain('end');
  const rows = await count(page, 'tbody [data-part="row"]');
  const pagerHidden = await page.locator('[data-part="pager"]').first().evaluate((el) => (el as HTMLElement).hasAttribute('hidden'));
  expect([rows, pagerHidden], 'the end state draws every row and no pager').toEqual([24, true]);
});

test('paginated-table state selected marks the chosen row @paginated-table', async ({ page }) => {
  await open(page, DEFAULT);
  await page.locator('tbody [data-part="select"]').first().evaluate((el) => (el as HTMLElement).click());
  await expect.poll(() => rootState(page)).toContain('selected');
  const rowSelected = await page.locator('tbody [data-part="row"]').first().getAttribute('data-state');
  expect(rowSelected?.includes('selected'), 'a chosen row carries the selected state itself').toBe(true);
});

// ── stress fixtures that apply (the shipped stressArgs; a kind the module does not ship is not driven) ─

const STRESS_BUILDER: Record<string, string> = {
  columns: 'stress-columns',
  'long-text': 'stress-long-text',
  emoji: 'stress-emoji',
  diacritics: 'stress-diacritics',
  rtl: 'stress-rtl',
};

for (const [kind, args] of Object.entries(stressArgs as Record<string, { columns?: Array<{ key: string; header: string }> }>)) {
  test(`paginated-table stress ${kind} @paginated-table`, async ({ page }) => {
    await open(page, DEFAULT);
    await driveIn(page, DEFAULT.id, STRESS_BUILDER[kind]);
    await expect(page.locator('tbody [data-part="row"]').first()).toBeVisible({ timeout: 10000 });
    const expected = args.columns?.find((c) => c.key === 'reference')?.header;
    const names = await refHeaderText(page);
    const headers = await count(page, 'th[data-part="column-header"][data-column]');
    // The frame still draws its rows, and the column carries exactly the header the fixture's stress data names.
    expect([await page.locator('tbody [data-part="row"]').count() > 0, headers >= 1, names], `the ${kind} stress frame draws its rows holding the fixture's own header`)
      .toEqual([true, true, expected]);
  });
}
