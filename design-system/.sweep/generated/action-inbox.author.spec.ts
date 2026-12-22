// Author spec for the "action-inbox" entry (§73). The generated action-inbox.spec.ts carries the generic
// layers (frame, text, sizing, contrast, motion, gestures); THIS file adds what only the contract's prose
// can say -- each props[].effect, the keyboard map key by key, focus.entry, each declared state's visible
// difference and the stress fixtures that apply. Every title carries `@action-inbox`, so
// `--grep @action-inbox` selects exactly this file.
//
// The component renders its root as `section[data-ui="action-inbox"]` and hangs every declared part off it,
// but it also COMPOSES primitives (Skeleton/EmptyState/ErrorState/InputCheckbox/Button/Badge) that render
// their own `data-part="item"/"indicator"/"control"/...` under their own `data-ui`. So a part that a
// composed primitive also names is read by the exact relationship the component renders -- `>` child, or
// the nearest `[data-ui]` being action-inbox -- never a bare `[data-part]`.
//
// The rows the frame shows are the SOURCE's PageResult (`rowsOf` prefers `fetch.result.rows`), not the
// `items` prop, so a stress that varies only `items` is driven with a matching `dataSource` and a query
// change, which is the only way the value reaches the screen.
import { test, expect, type Locator, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { openStory, setArgs, type Entry } from '../harness/story';
import { tokenPx } from '../harness/sizing-check';
import { stressArgs } from '../../action-inbox/ActionInbox.fixtures';

const contract = JSON.parse(readFileSync(new URL('../../contract.json', import.meta.url), 'utf8'));
const C = (contract as any).components.find((k: any) => k.id === 'action-inbox');
const BASE = process.env.SB_URL ?? 'http://127.0.0.1:6006';
const INDEX = JSON.parse(readFileSync(process.env.SB_INDEX ?? 'storybook-static/index.json', 'utf8'));
const STORIES: Entry[] = (Object.values(INDEX.entries) as Entry[])
  .filter((e) => e.type === 'story' && e.title.endsWith('/ActionInbox'))
  .map((e) => ({ ...e, sizing: (C as any).sizing, fontExceptions: [] as string[] }));
const story = (name: string): Entry => {
  const e = STORIES.find((s) => s.name === name);
  if (!e) throw new Error(`the ActionInbox group has no "${name}" story`);
  return e;
};
const DEFAULT = story('Default');
const UNREAD = story('Unread');
const PENDING = story('Pending');
const ON_HOLD = story('On Hold');
const OVERDUE = story('Overdue');
const SELECTED = story('Selected');
const LOADING = story('Loading');
const EMPTY = story('Empty');
const ERROR = story('Error');

const THEME = 'light';
const UI = '[data-ui="action-inbox"]';
const root = (p: Page) => p.locator(UI);
const header = (p: Page) => p.locator(`${UI} > [data-part="header"]`);
const toolbar = (p: Page) => p.locator(`${UI} > [data-part="toolbar"]`);
const body = (p: Page) => p.locator(`${UI} > [data-part="body"]`);
const footer = (p: Page) => p.locator(`${UI} > [data-part="footer"]`);
const chips = (p: Page) => toolbar(p).locator('[data-part="filter-chip"]');
const rows = (p: Page) => body(p).locator('> [data-part="item"]');
const badge = (p: Page) => header(p).locator('> [data-part="badge"]').first();
const pageIndicator = (p: Page) => footer(p).locator('[data-part="page-indicator"]');
const emptyPart = (p: Page) => p.locator(`${UI} > [data-part="empty"]`);
const errorPart = (p: Page) => p.locator(`${UI} > [data-part="error"]`);
const clearFilters = (p: Page) => p.locator(`${UI} > [data-part="empty"] [data-part="clear-filters"]`);
const retry = (p: Page) => p.locator(`${UI} > [data-part="error"] [data-part="retry"]`);
/** The row's OWN part: the composed InputCheckbox draws its own `indicator`/`state` inside the row. */
const inRow = (row: Locator, name: string) => row.locator(`> [data-part="${name}"]`);
const summary = (row: Locator) => row.locator('[data-part="summary"]');
const trigger = (row: Locator, label: string) => row.locator('[data-part="trigger"]', { hasText: label }).first();

/** A real pointer click at the element's box centre. `locator.click()` never settles here: the frame's
 *  root carries `ds-mdb-bob`, an INFINITE translateY, so every descendant's box moves on every frame and
 *  Playwright's stability gate waits forever. The box is a moment, but the target is at least 44px tall. */
const tap = async (page: Page, el: Locator) => {
  const b = (await el.boundingBox())!;
  await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2);
};

/** The frame the story is reviewed in, with a bounded retry so a cold module graph on the shared dev
 *  server -- which makes `openStory`'s theme/empty-canvas gates lose their race -- repeats the SETUP and
 *  not the assertion. */
const open = async (page: Page, e: Entry, theme = THEME) => {
  const deadline = Date.now() + 150_000;
  for (;;) {
    try {
      await openStory(page, BASE, e, theme);
      return;
    } catch (err) {
      if (Date.now() > deadline) throw err;
      await page.waitForTimeout(500);
    }
  }
};

/** The five declared callbacks, installed IN the page: the channel emit is in-page, so a function survives
 *  it -- `setArgs` could not carry one across `page.evaluate`. */
const instrument = (page: Page, storyId: string) =>
  page.evaluate((id) => new Promise<void>((done) => {
    const w = window as any;
    w.__ai = { approve: 0, done: 0, snooze: 0, delegate: 0, open: [] as string[], query: [] as any[], retry: 0 };
    const ch = w.__STORYBOOK_ADDONS_CHANNEL__;
    ch.once('storyRendered', () => requestAnimationFrame(() => { const R = (window as any).__STORYBOOK_PREVIEW__?.currentRender; const P = ['loading', 'beforeEach', 'rendering', 'playing', 'afterEach']; const w = () => { const ph = R?.phase; if (typeof ph === 'string' && !P.includes(ph)) done(); else setTimeout(w, 50); }; w(); }));
    ch.emit('updateStoryArgs', {
      storyId: id,
      updatedArgs: {
        onApprove: () => { w.__ai.approve += 1; },
        onDone: () => { w.__ai.done += 1; },
        onSnooze: () => { w.__ai.snooze += 1; },
        onDelegate: () => { w.__ai.delegate += 1; },
        onOpenRecord: (r: any) => { w.__ai.open.push(r?.id); },
        onQueryChange: (q: any) => { w.__ai.query.push(q); },
        onRetry: () => { w.__ai.retry += 1; },
      },
    });
  }), storyId);
type Calls = { approve: number; done: number; snooze: number; delegate: number; open: string[]; query: any[]; retry: number };
const counters = (page: Page) => page.evaluate(() => (window as any).__ai as Calls);

/** A source that resolves the rows it is handed, installed with the `items` that match it. The component
 *  re-queries on a query change, so the caller issues one (a chip click) to bring the rows to screen. */
const setRows = (page: Page, storyId: string, rowsIn: unknown[], total?: number) =>
  page.evaluate(({ id, rows, total }) => new Promise<void>((done) => {
    const ch = (window as any).__STORYBOOK_ADDONS_CHANNEL__;
    ch.once('storyRendered', () => requestAnimationFrame(() => { const R = (window as any).__STORYBOOK_PREVIEW__?.currentRender; const P = ['loading', 'beforeEach', 'rendering', 'playing', 'afterEach']; const w = () => { const ph = R?.phase; if (typeof ph === 'string' && !P.includes(ph)) done(); else setTimeout(w, 50); }; w(); }));
    ch.emit('updateStoryArgs', {
      storyId: id,
      updatedArgs: {
        items: rows,
        dataSource: async (q: any) => ({ rows, total: total ?? rows.length, page: q.page, pageSize: 25, aggregations: {} }),
      },
    });
  }), { id: storyId, rows: rowsIn, total: total ?? null });

/** A source built in the page from a shape: `n` rows, a `total` that sets the pager's range, and an
 *  optional title on the first row. */
const setSourceSpec = (page: Page, storyId: string, spec: { n: number; total: number; title?: string }) =>
  page.evaluate(({ id, n, total, title }) => new Promise<void>((done) => {
    const rows = Array.from({ length: n }, (_, i) => ({
      id: `src-${i}`, icon: null, category: 'info', title: i === 0 && title ? title : `source row ${i}`,
      description: null, timestamp: new Date().toISOString(), read: true,
    }));
    const ch = (window as any).__STORYBOOK_ADDONS_CHANNEL__;
    ch.once('storyRendered', () => requestAnimationFrame(() => { const R = (window as any).__STORYBOOK_PREVIEW__?.currentRender; const P = ['loading', 'beforeEach', 'rendering', 'playing', 'afterEach']; const w = () => { const ph = R?.phase; if (typeof ph === 'string' && !P.includes(ph)) done(); else setTimeout(w, 50); }; w(); }));
    ch.emit('updateStoryArgs', {
      storyId: id,
      updatedArgs: { items: rows, dataSource: async (q: any) => ({ rows, total, page: q.page, pageSize: 25, aggregations: {} }) },
    });
  }), { id: storyId, n: spec.n, total: spec.total, title: spec.title ?? '' });

/** The index of the first row whose own `data-state` carries `word` (or whose own state span reads `text`). */
const rowIndexWhere = (page: Page, pred: { state?: string; stateText?: string }) =>
  page.evaluate(({ state, stateText }) => {
    const ui = document.querySelector('[data-ui="action-inbox"]');
    if (!ui) return -1;
    const rs = Array.from(ui.querySelectorAll('[data-part="item"]')).filter(
      (e) => e.closest('[data-ui]')?.getAttribute('data-ui') === 'action-inbox',
    );
    return rs.findIndex((r) => {
      if (state) return (r.getAttribute('data-state') ?? '').includes(state);
      const span = Array.from(r.children).find((c) => c.getAttribute('data-part') === 'state') as HTMLElement | undefined;
      return !!span && !span.hidden && (span.textContent ?? '').trim() === stateText;
    });
  }, pred);

/** What the active element is, as the keyboard map's clauses read it. */
const focusInfo = (page: Page) =>
  page.evaluate(() => {
    const el = document.activeElement as HTMLElement | null;
    if (!el || el === document.body) return null;
    return {
      part: el.getAttribute('data-part'),
      tag: el.tagName.toLowerCase(),
      inItem: !!el.closest('[data-part="item"]'),
      ariaExpanded: el.getAttribute('aria-expanded'),
      ariaLabel: el.getAttribute('aria-label'),
    };
  });

/** The first element the browser would reach inside the component, in DOM order. */
const firstFocusable = (page: Page) =>
  page.evaluate(() => {
    const ui = document.querySelector('[data-ui="action-inbox"]') as HTMLElement | null;
    if (!ui) return null;
    const sel = 'a[href],button,input:not([type="hidden"]),select,textarea,[tabindex]:not([tabindex="-1"])';
    const visible = (h: HTMLElement) => {
      if (h.hidden || h.closest('[hidden]') || h.closest('[aria-hidden="true"]')) return false;
      const cs = getComputedStyle(h);
      return cs.display !== 'none' && cs.visibility !== 'hidden';
    };
    const el = (Array.from(ui.querySelectorAll(sel)) as HTMLElement[]).find(visible);
    if (!el) return null;
    return { part: el.getAttribute('data-part'), tag: el.tagName.toLowerCase(), inItem: !!el.closest('[data-part="item"]') };
  });

/** The chip's own label, exactly as the binding builds it (§73 `chipLabel`). */
const chipLabel = (f: { field: string; op: string; value?: unknown }): string =>
  f.value === undefined || f.value === null ? `${f.field} ${f.op}` : `${f.field} ${f.op} ${String(f.value)}`;

// ── props[].effect — one test per declared effect, driving the effect's own `when` ────────────────────

test('action-inbox prop id: two inboxes that share an id read the same snoozed set and the same filter selection @action-inbox', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await open(page, DEFAULT);
  // A first inbox with this id wrote these under the shared keys; a second inbox with the SAME id loads
  // them at init. `core.persistKeys` fills both templates from the one `id`.
  const until = await page.evaluate(() => Date.now() + 3_600_000);
  await page.evaluate((t) => {
    localStorage.setItem('ui:inbox:snoozed:inbox-default', JSON.stringify({ v: 1, snoozed: { n1: t } }));
    localStorage.setItem('ui:inbox:filters:inbox-default', JSON.stringify([{ field: 'category', op: 'eq', value: 'warning' }]));
  }, until);
  await open(page, DEFAULT);
  await expect(rows(page).first(), 'the second inbox reads the shared snoozed set').toHaveAttribute('data-state', /on-hold/);
  await expect(chips(page).first(), 'and the shared filter selection').toHaveAttribute('aria-pressed', 'true');
  await page.evaluate(() => {
    localStorage.removeItem('ui:inbox:snoozed:inbox-default');
    localStorage.removeItem('ui:inbox:filters:inbox-default');
  });
});

test('action-inbox prop items: an item with read=false renders the indicator dot and a medium-weight summary @action-inbox', async ({ page }) => {
  await open(page, DEFAULT);
  const unread = await rowIndexWhere(page, { state: 'unread' });
  expect(unread, 'the frame has an item with read=false').toBeGreaterThanOrEqual(0);
  await expect(inRow(rows(page).nth(unread), 'indicator'), 'its row renders the indicator dot').toBeVisible();
  await expect(summary(rows(page).nth(unread)), 'and a medium-weight summary').toHaveClass(/font-medium/);
  const read = await rowIndexWhere(page, { stateText: 'Stale' });
  const readRow = rows(page).nth(read);
  await expect(inRow(readRow, 'indicator'), 'a read item renders no dot').toBeHidden();
  await expect(summary(readRow), 'and a normal-weight summary').toHaveClass(/font-normal/);
});

test('action-inbox prop records: a row whose record state is not what its verdict action expects renders that action disabled, with the record state in its accessible description @action-inbox', async ({ page }) => {
  await open(page, DEFAULT);
  const staleIdx = await rowIndexWhere(page, { stateText: 'Stale' });
  expect(staleIdx, 'a row carries a record the guard refuses').toBeGreaterThanOrEqual(0);
  const approve = trigger(rows(page).nth(staleIdx), 'Approve');
  await expect(approve, 'the verdict action renders disabled').toHaveAttribute('aria-disabled', 'true');
  await expect(approve, "with the record's current state in its accessible description").toHaveAttribute('aria-description', 'closed');
});

test('action-inbox prop backlogCount: a positive backlog renders the count in the header badge and announces it politely @action-inbox', async ({ page }) => {
  await open(page, DEFAULT);
  await setArgs(page, DEFAULT.id, { backlogCount: 7 });
  await expect(badge(page), 'the header badge renders the count').toContainText('7 waiting');
  await expect(badge(page), 'and announces it politely').toHaveAttribute('aria-live', 'polite');
});

test('action-inbox prop filters: applying a filter-chip renders it active and re-queries with the added FilterSpec @action-inbox', async ({ page }) => {
  await open(page, DEFAULT);
  await instrument(page, DEFAULT.id);
  await setArgs(page, DEFAULT.id, { filters: [{ field: 'careful', op: 'eq', value: 'now' }] });
  const chip = chips(page).first();
  await expect(chip, 'the applied chip starts inactive, so the drive is the apply and not a toggle-off').toHaveAttribute('aria-pressed', 'false');
  await tap(page, chip);
  await expect(chip, 'the applied chip renders active').toHaveAttribute('aria-pressed', 'true');
  await expect.poll(
    async () => (await counters(page)).query.at(-1)?.filters ?? [],
    'the source is re-queried with the added FilterSpec',
  ).toContainEqual({ field: 'careful', op: 'eq', value: 'now' });
});

test('action-inbox prop dataSource: a query change hands the source the current Query and its resolved rows render @action-inbox', async ({ page }) => {
  await open(page, DEFAULT);
  await instrument(page, DEFAULT.id);
  await setSourceSpec(page, DEFAULT.id, { n: 1, total: 1, title: 'From the source' });
  await tap(page, chips(page).first());
  await expect(rows(page), 'the resolved PageResult rows render').toHaveCount(1);
  await expect(summary(rows(page).first()), 'and they are the source\'s rows').toHaveText('From the source');
  await expect.poll(async () => (await counters(page)).query.length, 'the source received the current Query').toBeGreaterThan(0);
});

test('action-inbox prop loading=true renders skeleton rows at the row height and marks the list region busy @action-inbox', async ({ page }) => {
  await open(page, DEFAULT);
  await setArgs(page, DEFAULT.id, { loading: true });
  await expect(body(page), 'the list region is busy').toHaveAttribute('aria-busy', 'true');
  const bones = body(page).locator('[data-part="skeleton"] > *');
  expect(await bones.count(), 'skeleton rows stand in the list').toBeGreaterThan(0);
  expect(await rows(page).count(), 'no real rows render while loading').toBe(0);
  const rowHeight = await tokenPx(page, 'component.inbox.row.height');
  expect(Math.abs((await bones.first().boundingBox())!.height - rowHeight), 'the skeleton row is the declared row height').toBeLessThanOrEqual(1);
});

// ── keyboard — key by key ──────────────────────────────────────────────────────────────────────────────

test('action-inbox keyboard Tab moves through the toolbar and each row control then its action triggers @action-inbox', async ({ page }) => {
  await open(page, DEFAULT);
  await chips(page).first().focus();
  expect((await focusInfo(page))?.part, 'focus starts on a filter chip').toBe('filter-chip');
  const seen: { part: string | null; tag: string; inItem: boolean }[] = [];
  for (let i = 0; i < 16; i += 1) {
    await page.keyboard.press('Tab');
    const f = await focusInfo(page);
    if (f) seen.push({ part: f.part, tag: f.tag, inItem: f.inItem });
  }
  const iChip = seen.findIndex((f) => f.part === 'filter-chip');
  const iCtrl = seen.findIndex((f) => f.inItem && f.tag === 'input');
  const iTrig = seen.findIndex((f) => f.part === 'trigger');
  expect(iChip, 'Tab visits the filter chips').toBeGreaterThanOrEqual(0);
  expect(iCtrl, 'Tab reaches a row control').toBeGreaterThanOrEqual(0);
  expect(iTrig, 'Tab reaches a row action trigger').toBeGreaterThanOrEqual(0);
  expect(iChip, 'the toolbar is reached before the rows').toBeLessThan(iCtrl);
  expect(iCtrl, "each row's control is reached before its action triggers").toBeLessThan(iTrig);
});

test('action-inbox keyboard Enter fires the focused row action @action-inbox', async ({ page }) => {
  await open(page, DEFAULT);
  await instrument(page, DEFAULT.id);
  await trigger(rows(page).first(), 'Approve').focus();
  await page.keyboard.press('Enter');
  await expect.poll(async () => (await counters(page)).approve, 'Enter fires the focused row action').toBeGreaterThan(0);
});

test('action-inbox keyboard Space fires the focused row action @action-inbox', async ({ page }) => {
  await open(page, DEFAULT);
  await instrument(page, DEFAULT.id);
  await trigger(rows(page).first(), 'Approve').focus();
  await page.keyboard.press('Space');
  await expect.poll(async () => (await counters(page)).approve, 'Space fires the focused row action').toBeGreaterThan(0);
});

test('action-inbox keyboard Escape closes an open row-action menu and returns focus to its trigger, and is unhandled when none is open @action-inbox', async ({ page }) => {
  // The row-action menu lives below the phone switch, so the frame is opened at a phone width.
  await page.setViewportSize({ width: 375, height: 800 });
  await open(page, DEFAULT);
  const before = await root(page).getAttribute('data-state');
  await page.keyboard.press('Escape');
  expect(await root(page).getAttribute('data-state'), 'Escape with no menu open is unhandled and changes nothing').toBe(before);

  const toggle = rows(page).first().locator('button[aria-expanded]');
  await expect(toggle, 'the row discloses its actions through a menu control').toHaveCount(1);
  await tap(page, toggle);
  await expect(toggle, 'the row menu is open').toHaveAttribute('aria-expanded', 'true');
  await expect(rows(page).first().locator('[data-part="trigger"]'), 'the menu holds the row actions').not.toHaveCount(0);

  await page.keyboard.press('Escape');
  await expect(toggle, 'Escape closes the open row-action menu').toHaveAttribute('aria-expanded', 'false');
  await expect(rows(page).first().locator('[data-part="trigger"]'), 'and the actions are gone').toHaveCount(0);
  await expect.poll(
    () => page.evaluate(() => (document.activeElement as HTMLElement | null)?.getAttribute('aria-expanded')),
    'focus returns to the trigger that opened the menu',
  ).toBe('false');
});

// ── focus — entry where the contract declares it (focus.return is null: nothing is asserted) ────────────

test('action-inbox focus.entry is the first filter chip, or the first row control when there are no filters @action-inbox', async ({ page }) => {
  await open(page, DEFAULT);
  expect(await firstFocusable(page), 'focus enters on the first filter chip').toMatchObject({ part: 'filter-chip' });
  await setArgs(page, DEFAULT.id, { filters: [] });
  await expect(chips(page), 'the filters are gone').toHaveCount(0);
  expect(await firstFocusable(page), 'with no filters, focus enters on the first row control').toMatchObject({ tag: 'input', inItem: true });
});

// ── states — each declared state's visible difference ──────────────────────────────────────────────────

test('action-inbox state unread: the unread row carries the indicator dot and the heavier summary @action-inbox', async ({ page }) => {
  await open(page, UNREAD);
  await expect(root(page), 'the unread state is on the root').toHaveAttribute('data-state', /unread/);
  await expect(inRow(rows(page).first(), 'indicator'), 'the unread row carries its indicator').toBeVisible();
  await expect(summary(rows(page).first()), 'and a heavier summary beside it').toHaveClass(/font-medium/);
});

test('action-inbox state pending: the working row shows no state word and its verdict actions are live @action-inbox', async ({ page }) => {
  await open(page, PENDING);
  const row = rows(page).first();
  await expect(row, 'the row is pending').toHaveAttribute('data-state', /pending/);
  await expect(row, 'and is not overdue').not.toHaveAttribute('data-state', /overdue/);
  await expect(inRow(row, 'state'), 'no state word is owed').toBeHidden();
  await expect(trigger(row, 'Approve'), 'a fresh record may be approved').not.toHaveAttribute('aria-disabled', 'true');
  await expect(trigger(row, 'Done'), 'and done').not.toHaveAttribute('aria-disabled', 'true');
});

test('action-inbox state on-hold: the held row is dimmed AND says so in words @action-inbox', async ({ page }) => {
  await open(page, ON_HOLD);
  const row = rows(page).first();
  await expect(row, 'the row is on hold').toHaveAttribute('data-state', /on-hold/);
  await expect(row, 'and is dimmed by a surface tint, never an opacity').toHaveClass(/bg-surface-default/);
  await expect(inRow(row, 'state'), 'the state word is shown').toBeVisible();
  await expect(inRow(row, 'state'), 'and it is a word').toHaveText('On hold');
});

test('action-inbox state overdue: the deadline carries a glyph, the elapsed text and its own token @action-inbox', async ({ page }) => {
  await open(page, OVERDUE);
  const deadline = rows(page).first().locator('[data-part="deadline"]');
  await expect(rows(page).first(), 'the row is overdue').toHaveAttribute('data-state', /overdue/);
  const hours = await page.evaluate(() => new Intl.NumberFormat(undefined, { style: 'unit', unit: 'hour', unitDisplay: 'short' }).format(3));
  await expect(deadline, 'the deadline carries the elapsed time as text').toContainText(hours);
  await expect(deadline.locator('svg'), 'and a glyph beside it').toHaveCount(1);
  await expect(deadline, 'and its own token').toHaveClass(/text-state-overdue/);
});

test('action-inbox state selected: a pressed control selects the row and the toolbar reflects it @action-inbox', async ({ page }) => {
  await open(page, SELECTED);
  const row = rows(page).first();
  const control = row.locator('input[type="checkbox"]');
  // The control's 20px mark sits under the row's 44px hit field, and the frame's `ds-mdb-bob` keeps the
  // box moving, so a coordinate click races the overlay. The control's own click IS the user gesture.
  await control.evaluate((el) => (el as HTMLInputElement).click());
  await expect(row, 'the row is selected').toHaveAttribute('data-state', /selected/);
  await expect(control, 'and its control is checked').toBeChecked();
  await expect(toolbar(page), 'the toolbar reflects the selection').toContainText('Approve (1)');
});

test('action-inbox state loading: the rows are replaced by busy skeleton rows @action-inbox', async ({ page }) => {
  await open(page, LOADING);
  await expect(root(page), 'the loading state is on the root').toHaveAttribute('data-state', /loading/);
  await expect(body(page), 'the list region is busy').toHaveAttribute('aria-busy', 'true');
  expect(await body(page).locator('[data-part="skeleton"] > *').count(), 'skeleton rows stand in the list').toBeGreaterThan(0);
  expect(await rows(page).count(), 'the real rows are replaced, never shown beside the skeletons').toBe(0);
});

test('action-inbox state empty: the empty note renders where the rows would have been, and clear-filters returns once a filter narrows the list @action-inbox', async ({ page }) => {
  await open(page, EMPTY);
  await expect(root(page), 'the empty state is on the root').toHaveAttribute('data-state', /empty/);
  await expect(emptyPart(page), 'the empty note renders').toBeVisible();
  await expect(emptyPart(page), 'and it says so').toContainText('Nothing needs you');
  expect(await rows(page).count(), 'the empty frame shows no rows').toBe(0);
  // The Empty story's own play clears the filters, so the frame opens with none. Applying one is what
  // offers clear-filters back, which is the state difference the declared empty frame carries.
  await tap(page, chips(page).first());
  await expect(clearFilters(page), 'clear-filters is offered while a filter is active').toBeVisible();
});

test('action-inbox state error: the failure renders where the rows would have been, with retry beside it @action-inbox', async ({ page }) => {
  await open(page, ERROR);
  await expect(root(page), 'the error state is on the root').toHaveAttribute('data-state', /error/);
  await expect(errorPart(page), 'the failure is stated in the frame').toBeVisible();
  await expect(errorPart(page), 'and it names the failure').toContainText('Could not load the inbox');
  await expect(retry(page), 'retry is beside it').toBeVisible();
});

// ── stress fixtures that apply — the contract stress-lists items, records, backlogCount, filters, dataSource ─

// `items`: the rows the frame shows are the SOURCE's result, so the value is driven with a matching source.
for (const [kind, value] of Object.entries(stressArgs.items)) {
  const list = value as unknown[];
  test(`action-inbox stress items ${kind} renders the rows it is given @action-inbox`, async ({ page }) => {
    await open(page, DEFAULT);
    await setRows(page, DEFAULT.id, list);
    await tap(page, chips(page).first());
    await expect(rows(page), `the ${kind} frame renders every row`).toHaveCount(list.length);
    if (list.length) {
      await expect(summary(rows(page).first()), `the ${kind} title renders in full`).toHaveText((list[0] as { title: string }).title);
    }
  });
}

// `records`: the record's actor inks the row's actor part, whatever the source answered.
for (const [kind, value] of Object.entries(stressArgs.records)) {
  test(`action-inbox stress records ${kind} inks the row with the records it is given @action-inbox`, async ({ page }) => {
    await open(page, DEFAULT);
    await setArgs(page, DEFAULT.id, { records: value });
    const n1 = (value as Record<string, { actor?: { name?: string } }>).n1;
    await expect(rows(page).first().locator('[data-part="actor"]'), `the ${kind} actor renders`).toHaveText(n1?.actor?.name ?? '');
  });
}

// `backlogCount`: the header badge renders whatever positive count it is given.
for (const [kind, value] of Object.entries(stressArgs.backlogCount)) {
  test(`action-inbox stress backlogCount ${kind} renders the count it is given @action-inbox`, async ({ page }) => {
    await open(page, DEFAULT);
    await setArgs(page, DEFAULT.id, { backlogCount: value as number });
    await expect(badge(page), `the ${kind} count renders`).toContainText(String(value));
    await expect(badge(page), 'and is announced politely').toHaveAttribute('aria-live', 'polite');
  });
}

// `filters`: the toolbar renders one chip per declared FilterSpec, labelled field/op/value.
for (const [kind, value] of Object.entries(stressArgs.filters)) {
  const list = value as { field: string; op: string; value?: unknown }[];
  test(`action-inbox stress filters ${kind} renders one chip per FilterSpec @action-inbox`, async ({ page }) => {
    await open(page, DEFAULT);
    await setArgs(page, DEFAULT.id, { filters: list });
    await expect(chips(page), `the ${kind} frame renders one chip per spec`).toHaveCount(list.length);
    if (list.length) await expect(chips(page).first(), `the ${kind} chip is labelled by its spec`).toHaveText(chipLabel(list[0]));
  });
}

// `dataSource`: the resolved PageResult is what renders after a query change.
const SRC_SPEC: Record<string, { n: number; total: number; title?: string }> = {
  empty: { n: 0, total: 0 },
  one: { n: 1, total: 1 },
  many: { n: 30, total: 30 },
  'long-text': { n: 1, total: 1, title: 'Supercalifragilisticexpialidocious' },
  'huge-number': { n: 4, total: Number.MAX_SAFE_INTEGER },
};
for (const kind of Object.keys(stressArgs.dataSource)) {
  const spec = SRC_SPEC[kind];
  test(`action-inbox stress dataSource ${kind} renders the PageResult the source resolves @action-inbox`, async ({ page }) => {
    await open(page, DEFAULT);
    await setSourceSpec(page, DEFAULT.id, spec);
    await tap(page, chips(page).first());
    await expect(rows(page), `the ${kind} PageResult rows render`).toHaveCount(spec.n);
    if (kind === 'huge-number') {
      await expect(pageIndicator(page), 'a total beyond one page gives the pager more than one page').not.toHaveText('1 / 1');
    }
  });
}
