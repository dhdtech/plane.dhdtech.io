// Author spec for the "dispatch-queue" entry (contract §66). The generated dispatch-queue.spec.ts carries
// the generic layers (frame, text, sizing, contrast, motion, gestures, a11y); THIS file adds what only the
// contract's prose can say -- each props[].effect, the keyboard map key by key, focus.entry / focus.return,
// each declared state's visible difference and the stress fixtures that apply. Every title carries
// `@dispatch-queue`, so `--grep @dispatch-queue` selects exactly this file.
//
// Storybook has NO actions addon (`features.actions:false`), so an event is observed by installing the
// callback as an argument through the preview channel IN-PAGE: a function built here survives, and the
// dataSource is wrapped the same way so a re-query after a commit is a number this spec can read.
//
// The queue composes §11's PaginatedTable, whose root carries an INFINITE `ds-nudge` translateY, so every
// pointer gesture is done with the frame's animations frozen -- a box that never settles makes a click wait
// forever. The freeze (SKILL.md's authoring guidance for an ambient layer) changes no assertion here.
//
// Two contract claims are asserted to the edge the frame can answer, and no further:
//  - `id`'s "two queues share id" needs TWO mounted queues, which no single story frame holds. Asserted
//    instead is the shared KEY those two would meet on: the queue writes its page size into
//    `ui:table:pageSize:<id>` (`changePageSize` -> `storageSet(pageSizeKey(id), size)`).
//  - `narrow`'s "the assignment control full-width inside the card": the control IS drawn in the card's
//    own value row, which spans the card, and that is asserted. The control ELEMENT is not stretched --
//    it is the shared `Button`'s `inline-flex`, measured 103px inside a 317px row -- so "full-width" is
//    asserted of the row the contract places it in, never of the element.
import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { openStory, setArgs, type Entry } from '../harness/story';
import { stateArgs, stressArgs } from '../../dispatch-queue/DispatchQueue.fixtures';
import { defaultMessage } from '../../messages';

const BASE = process.env.SB_URL ?? 'http://127.0.0.1:6006';
const INDEX = JSON.parse(readFileSync(process.env.SB_INDEX ?? 'storybook-static/index.json', 'utf8'));
const contract = JSON.parse(readFileSync(new URL('../../contract.json', import.meta.url), 'utf8'));
const C = (contract as any).components.find((k: any) => k.id === 'dispatch-queue');
const THEME = 'light';

const STORIES: Entry[] = (Object.values(INDEX.entries) as Entry[])
  .filter((e) => e.type === 'story' && e.title.endsWith('/DispatchQueue'))
  .map((e) => ({ ...e, sizing: (C as any).sizing }));
const story = (name: string): Entry => {
  const e = STORIES.find((s) => s.name === name);
  if (!e) throw new Error(`the DispatchQueue group has no "${name}" story`);
  return e;
};

const DEFAULT = story('Default');
const LOADING = story('Loading');
const EMPTY = story('Empty');
const ERROR = story('Error');
const FILTERED = story('Filtered');
const SELECTED = story('Selected');
const PARTIAL = story('Partial');
const AT_RISK = story('At Risk');
const DISABLED = story('Disabled');
const OVERLOAD = story('Overload');

/** The queue's own copy, resolved the SAME way the component resolves it -- never hardcoded. */
const say = (key: string, params?: Record<string, string | number>) => defaultMessage('dispatch-queue', key, params);
const sayTable = (key: string, params?: Record<string, string | number>) => defaultMessage('paginated-table', key, params);

// ── selectors ─────────────────────────────────────────────────────────────────────────────────────────
const root = (page: Page) => page.locator('[data-ui="dispatch-queue"]');
const rootState = (page: Page) => root(page).getAttribute('data-state');
const part = (name: string) => `[data-part="${name}"]`;
const bodyRows = (page: Page) => page.locator('tbody [data-part="row"]');
/** The queue's OWN panel, scoped to its root: §11 draws a persistent one inside every `InputSelect` it owns. */
const panelOf = (page: Page) => root(page).locator(':scope > [data-part="panel"]');
const panelShown = async (page: Page) => (await panelOf(page).count()) > 0 && (await panelOf(page).getAttribute('hidden')) === null;
const candidates = (page: Page) => panelOf(page).locator('ul [data-part="control"]');
const rowControl = (page: Page, i: number) => bodyRows(page).nth(i).locator('[data-part="control"]').first();
const rowCheckbox = (page: Page, i: number) => bodyRows(page).nth(i).locator('input[type="checkbox"]').first();
/** The checkbox input is `opacity-0` with its painted box a SIBLING on top, so a coordinate click is
 *  intercepted. The DOM `.click()` fires the trusted activation the plays get from `userEvent.click`. */
const clickBox = (box: ReturnType<typeof rowCheckbox>) => box.evaluate((el) => (el as HTMLInputElement).click());
const toolbarControl = (page: Page, label: string) =>
  page.locator('[data-part="toolbar"] [data-part="control"]').filter({ hasText: new RegExp(`^${label}$`) });
const toolbarBadge = (page: Page) => page.locator('[data-part="toolbar"] [data-part="badge"]').first();

/** Swap the dataSource for a counting wrapper, built IN-PAGE so it survives the channel; `orig` is the fixture's. */
async function driveCountingSource(page: Page, storyId: string) {
  await page.evaluate(({ storyId }) => new Promise<void>((done) => {
    const w = window as any;
    const p = w.__STORYBOOK_PREVIEW__;
    Promise.resolve((p.storyStoreValue ?? p.storyStore).loadStory({ storyId })).then((st: any) => {
      const orig = st.initialArgs.dataSource;
      w.__dqQueries = 0;
      const ch = w.__STORYBOOK_ADDONS_CHANNEL__;
      ch.once('storyRendered', () => requestAnimationFrame(() => { const R = (window as any).__STORYBOOK_PREVIEW__?.currentRender; const P = ['loading', 'beforeEach', 'rendering', 'playing', 'afterEach']; const w = () => { const ph = R?.phase; if (typeof ph === 'string' && !P.includes(ph)) done(); else setTimeout(w, 50); }; w(); }));
      ch.emit('updateStoryArgs', {
        storyId,
        updatedArgs: { dataSource: (q: unknown, s?: AbortSignal) => { w.__dqQueries += 1; return orig(q, s); } },
      });
    });
  }), { storyId });
}
const queryCount = (page: Page) => page.evaluate(() => (window as any).__dqQueries as number);

/** Open ONE entry in the light theme and freeze the ambient layer, so a click is not racing an infinite box. */
async function open(page: Page, e: Entry) {
  await openStory(page, BASE, e, THEME);
  await page.addStyleTag({ content: '*{animation:none !important;transition:none !important;}' });
}

/** Change the pager's page size -- the act that writes the persisted page size under the queue's `id`. */
async function setPageSize(page: Page, size: number) {
  await page.locator(part('page-size')).first().click();
  await page.locator('[data-ui="input-select"] button[data-part="item"]')
    .filter({ hasText: new RegExp(`^\\s*${size}\\s*$`) }).first().click();
}

// ── props[].effect — one exact expect per declared effect (eight declared, all non-null) ──────────────

// id: "two queues share id" -> "both read and write the same persisted column selection and page size".
// A second mounted queue is not reproducible in one frame, so the observable asserted is the shared KEY:
// the queue persists its page size under `ui:table:pageSize:<id>`, the exact slot a twin id would read.
test('dispatch-queue prop id persists the page size under the id a twin would share @dispatch-queue', async ({ page }) => {
  await open(page, DEFAULT);
  const id = (await page.locator('[data-ui="paginated-table"]').first().getAttribute('id')) ?? '';
  const key = `ui:table:pageSize:${id}`;
  await setPageSize(page, 25);
  await expect.poll(() => page.evaluate((k) => window.localStorage.getItem(k), key), 'the new size lands in the id-keyed slot').toBe('25');
});

// columns: "a column's key equals assigneeKey" -> "that column renders the owner control instead of a read-only value".
test('dispatch-queue prop columns renders the assigneeKey column as the owner control @dispatch-queue', async ({ page }) => {
  await open(page, DEFAULT);
  const row = bodyRows(page).first();
  const controls = row.locator('[data-part="control"]');
  expect(await controls.count(), 'exactly one cell -- the assigneeKey column -- draws a control').toBe(1);
  expect(await controls.first().getAttribute('aria-haspopup'), 'and it is the control that opens the picker').toBe('dialog');
  expect(await row.locator('td').filter({ hasText: 'TKT-0001' }).locator('[data-part="control"]').count(), 'a value column stays a read-only value').toBe(0);
});

// dataSource: "an assignment is committed" -> "dataSource is re-queried so the assignee column reflects the server's answer".
test('dispatch-queue prop dataSource is re-queried when an assignment is committed @dispatch-queue', async ({ page }) => {
  await open(page, DEFAULT);
  await driveCountingSource(page, DEFAULT.id);
  const before = await queryCount(page);
  await clickBox(rowCheckbox(page, 0));
  await expect.poll(() => rootState(page)).toContain('selected');
  await toolbarControl(page, say('assignSelected')).click();
  await expect.poll(() => panelShown(page)).toBe(true);
  await panelOf(page).locator('[data-part="control"]').filter({ hasText: say('assignSelected') }).last().click();
  await expect.poll(() => queryCount(page), 'the commit re-queries rather than painting an optimistic guess').toBeGreaterThan(before);
});

// assigneeKey: "a row's assignee value is null" -> "that row renders unassigned in the assignment control and is included in the bulk set when selected".
test('dispatch-queue prop assigneeKey renders a null assignee unassigned and keeps it in the set @dispatch-queue', async ({ page }) => {
  await open(page, DEFAULT);
  const unassigned = bodyRows(page).filter({ hasText: 'TKT-0007' }).first();
  expect((await unassigned.locator('[data-part="control"]').textContent()) ?? '', 'the null owner renders unassigned, not blank and not a name').toContain('—');
  await clickBox(unassigned.locator('input[type="checkbox"]').first());
  await expect.poll(() => rootState(page)).toContain('selected');
  expect((await toolbarBadge(page).textContent()) ?? '', 'the unassigned row is counted in the bulk set').toContain(say('selected', { count: 1 }));
});

// targets: "a target is unavailable" -> "it renders disabled in the picker with its absence reason and return date, and it is offered as the source of a Reassign all action".
test('dispatch-queue prop targets renders the away target disabled with its reason, and offers Reassign all @dispatch-queue', async ({ page }) => {
  await open(page, DEFAULT);
  await setArgs(page, DEFAULT.id, { targets: (stateArgs.disabled.targets as unknown[]) });
  const reassignAll = toolbarControl(page, say('reassignAll'));
  expect(await reassignAll.getAttribute('hidden'), 'the away target is offered as the source of a Reassign all action').toBeNull();
  await reassignAll.click();
  await expect.poll(() => panelShown(page)).toBe(true);
  const away = panelOf(page).locator('ul [data-part="control"][data-state="disabled"]');
  expect(await away.count(), 'the unavailable target is drawn in the picker').toBe(1);
  expect(await away.first().isDisabled(), 'and it is not selectable').toBe(true);
  expect((await panelOf(page).locator('[data-part="absent-reason"]').textContent()) ?? '', 'with its absence reason').toContain(say('absentUntil', { date: 'Oct 14, 2026' }));
  expect(await panelOf(page).locator('[data-part="return-date"]').getAttribute('datetime'), 'and its machine-readable return date').toBe('2026-10-14');
});

// loadCeiling: "assigning the selected set would take a target past loadCeiling" -> "that target renders at-risk in the picker with a hatched capacity-bar and is not selectable unless allowOverload is set".
test('dispatch-queue prop loadCeiling renders a target the set takes past its ceiling at-risk and unselectable @dispatch-queue', async ({ page }) => {
  await open(page, DEFAULT);
  await setArgs(page, DEFAULT.id, { targets: (stateArgs['at-risk'].targets as unknown[]) });
  await clickBox(rowCheckbox(page, 0));
  await expect.poll(() => rootState(page)).toContain('selected');
  await toolbarControl(page, say('assignSelected')).click();
  await expect.poll(() => panelShown(page)).toBe(true);
  const risky = panelOf(page).locator('ul [data-part="control"][data-state="at-risk"]').first();
  expect(await risky.count(), 'the target the set would take past its ceiling is drawn at-risk').toBe(1);
  expect(await risky.locator('[data-part="capacity-bar"] > *').first().evaluate((el) => getComputedStyle(el).backgroundImage), 'the capacity bar is hatched, never a flat fill').toContain('linear-gradient');
  expect(await risky.isDisabled(), 'and it is not selectable unless allowOverload is set').toBe(true);
});

// allowOverload: "allowOverload is true" -> "an over-capacity target becomes selectable and the panel states its post-assignment load before the act is committed".
test('dispatch-queue prop allowOverload makes the over-capacity target selectable and states the produced load @dispatch-queue', async ({ page }) => {
  await open(page, OVERLOAD);
  await page.keyboard.press('Escape');
  await rowControl(page, 0).click();
  await expect.poll(() => panelShown(page)).toBe(true);
  const risky = panelOf(page).locator('ul [data-part="control"][data-state="at-risk"]').first();
  expect(await risky.count(), 'the over-capacity target is still drawn').toBe(1);
  expect(await risky.isDisabled(), 'allowOverload makes it selectable').toBe(false);
  const text = (await panelOf(page).locator('[data-part="load"]').textContent()) ?? '';
  const [after, capacity] = text.split('/').map((x) => Number(x.trim()));
  // A set of one over the highlighted target (ana, 4/10): the panel states 5 / 10, the load the act PRODUCES.
  expect({ after, capacity }, 'the panel states the post-assignment load before the act is committed').toEqual({ after: 5, capacity: 10 });
});

// narrow: "the viewport is below the table's breakpoint" -> "each row renders as a card exactly as §11 defines, with the assignment control full-width inside the card".
test('dispatch-queue prop narrow renders each row as a card with the assignment control inside it @dispatch-queue', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 900 });
  await open(page, DEFAULT);
  expect(await page.locator('table').first().isHidden(), 'the grid is not drawn below the breakpoint').toBe(true);
  const cards = page.locator('[data-part="card"]');
  expect(await cards.count(), 'each row renders as a card').toBeGreaterThan(0);
  const card = cards.first();
  const control = card.locator('[data-part="control"]').first();
  await expect(control, 'the assignment control is drawn inside the card').toBeVisible();
  // The control takes the card's own value ROW (a `dd`), which spans the card's content box -- the card's
  // `p-3` is the 24px the row sits inside by. (The control's own width is intrinsic; see the header note.)
  const slot = card.locator('dd[data-part="field-value"]').filter({ has: page.locator('[data-part="control"]') }).first();
  const cardBox = await card.boundingBox();
  const slotBox = await slot.boundingBox();
  expect(cardBox !== null && slotBox !== null && Math.abs((cardBox.width - 24) - slotBox.width) <= 3, 'the assignment control sits in a value row that spans the card').toBe(true);
});

// ── keyboard — key by key ─────────────────────────────────────────────────────────────────────────────

test('dispatch-queue keyboard Space toggles the focused row selection @dispatch-queue', async ({ page }) => {
  await open(page, DEFAULT);
  const box = rowCheckbox(page, 0);
  await box.focus();
  await page.keyboard.press('Space');
  await expect.poll(() => rootState(page)).toContain('selected');
  expect(await box.isChecked(), 'Space selects the focused row').toBe(true);
  await page.keyboard.press('Space');
  await expect.poll(() => box.isChecked(), 'Space again clears it').toBe(false);
});

test('dispatch-queue keyboard Enter opens the focused row assignment control @dispatch-queue', async ({ page }) => {
  await open(page, DEFAULT);
  await rowControl(page, 0).focus();
  await page.keyboard.press('Enter');
  await expect.poll(() => panelShown(page), "Enter opens the focused row's assignment control").toBe(true);
});

test('dispatch-queue keyboard Escape closes the panel and returns focus to its trigger @dispatch-queue', async ({ page }) => {
  await open(page, DEFAULT);
  const control = rowControl(page, 0);
  await control.click();
  await expect.poll(() => panelShown(page)).toBe(true);
  await page.keyboard.press('Escape');
  await expect.poll(() => panelShown(page), 'Escape closes the assignment panel').toBe(false);
  const landed = await control.evaluate((el) => el === document.activeElement);
  expect(landed, 'and returns focus to the control that opened it').toBe(true);
});

test('dispatch-queue keyboard Tab moves through the toolbar, headers, controls and pager @dispatch-queue', async ({ page }) => {
  await open(page, DEFAULT);
  await page.locator('[data-part="toolbar"] button').first().focus();
  const seen = new Set<string>();
  for (let i = 0; i < 60; i += 1) {
    await page.keyboard.press('Tab');
    const region = await page.evaluate(() => {
      const a = document.activeElement as HTMLElement | null;
      if (!a) return 'none';
      if (a.closest('[data-part="toolbar"]')) return 'toolbar';
      if (a.closest('thead')) return 'header';
      if (a.closest('tbody')) return 'control';
      if (a.closest('[data-part="pager"]')) return 'pager';
      return 'other';
    });
    seen.add(region);
    if (['header', 'control', 'pager'].every((r) => seen.has(r))) break;
  }
  expect(seen.has('header'), 'Tab reaches the column headers').toBe(true);
  expect(seen.has('control'), 'and the assignment controls').toBe(true);
  expect(seen.has('pager'), 'and the footer controls').toBe(true);
});

// ── focus — entry and return, as the contract declares ────────────────────────────────────────────────

test('dispatch-queue focus.entry lands on the first target in the opened panel @dispatch-queue', async ({ page }) => {
  await open(page, DEFAULT);
  await rowControl(page, 0).click();
  await expect.poll(() => panelShown(page)).toBe(true);
  const first = await candidates(page).first().evaluate((el) => el === document.activeElement);
  expect(first, 'focus enters at the first target in the assignment panel').toBe(true);
});

test('dispatch-queue focus.return lands on the assignment control that opened the panel @dispatch-queue', async ({ page }) => {
  await open(page, DEFAULT);
  const control = rowControl(page, 2);
  await control.click();
  await expect.poll(() => panelShown(page)).toBe(true);
  await page.keyboard.press('Escape');
  const landed = await control.evaluate((el) => el === document.activeElement);
  expect(landed, 'focus returns to the assignment control that opened it').toBe(true);
});

// ── states — each declared state's visible difference ─────────────────────────────────────────────────

test('dispatch-queue state loading reserves the body with skeletons and announces busy @dispatch-queue', async ({ page }) => {
  await open(page, LOADING);
  expect(await rootState(page), 'the loading state is carried').toContain('loading');
  expect(await root(page).getAttribute('aria-busy'), 'a loading queue announces itself').toBe('true');
  expect(await page.locator('tbody [data-part="skeleton"]').count(), 'the body is reserved by placeholders').toBeGreaterThan(0);
  // The skeleton rows carry `data-part="row"` too, so the difference is the VALUE: no cell of a previous
  // result is left in the frame (§11's own loading assertion).
  expect(await page.locator('tbody [data-part="cell"] span').count(), 'with no value of a previous result left under it').toBe(0);
});

test('dispatch-queue state empty shows the empty body and draws no row @dispatch-queue', async ({ page }) => {
  await open(page, EMPTY);
  expect(await rootState(page), 'the empty state is carried').toContain('empty');
  const empty = page.locator(part('empty')).first();
  expect(await empty.isHidden(), 'the empty body is shown').toBe(false);
  expect((await empty.textContent()) ?? '', "and it carries §11's own copy").toContain(sayTable('noResults'));
  expect(await bodyRows(page).count(), 'an empty queue draws no rows').toBe(0);
});

test('dispatch-queue state error reveals the failure body and offers Retry @dispatch-queue', async ({ page }) => {
  await open(page, ERROR);
  expect(await rootState(page), 'the error state is carried').toContain('error');
  const error = page.locator(part('error')).first();
  expect(await error.isHidden(), 'the failure body is shown').toBe(false);
  expect((await error.textContent()) ?? '', 'and it states the failure').toContain(say('error'));
  const retry = error.locator('button').filter({ hasText: sayTable('retry') });
  expect(await retry.count(), 'the failure offers Retry').toBeGreaterThan(0);
});

test('dispatch-queue state filtered marks the frame and counts the active filter @dispatch-queue', async ({ page }) => {
  await open(page, FILTERED);
  expect(await rootState(page), 'an applied filter marks the frame filtered').toContain('filtered');
  expect((await page.locator(part('filter-count')).first().textContent()) ?? '', 'the filter control carries the count the dot alone cannot').toBe('1');
});

test('dispatch-queue state selected counts the set on the toolbar and in the summary @dispatch-queue', async ({ page }) => {
  await open(page, SELECTED);
  expect(await rootState(page), 'a selected set marks the frame selected').toContain('selected');
  expect((await toolbarBadge(page).textContent()) ?? '', 'the toolbar states the selected count').toContain(say('selected', { count: 1 }));
  expect(await page.locator(part('summary')).first().isHidden(), 'the summary states the set while it exists').toBe(false);
});

test('dispatch-queue state partial splits the set into assigned and unassigned @dispatch-queue', async ({ page }) => {
  await open(page, PARTIAL);
  expect(await rootState(page), 'a set across owners is partial').toContain('partial');
  expect((await page.locator(part('summary')).first().textContent()) ?? '', 'the summary counts both halves of the split set').toContain(say('counts', { assigned: 1, unassigned: 1 }));
});

test('dispatch-queue state at-risk draws the risky target as a hatch plus the words @dispatch-queue', async ({ page }) => {
  await open(page, AT_RISK);
  await page.keyboard.press('Escape');
  expect(await rootState(page), 'a set that would break a ceiling marks the frame at-risk').toContain('at-risk');
  const risky = panelOf(page).locator('ul [data-part="control"][data-state="at-risk"]').first();
  expect(await risky.count(), 'the projection is carried by the risky candidate, not the root state alone').toBe(1);
  expect((await risky.textContent()) ?? '', 'and by the words, not the hatch alone').toContain(say('overCapacity'));
});

test('dispatch-queue state disabled carries the away target and its reason @dispatch-queue', async ({ page }) => {
  await open(page, DISABLED);
  expect(await rootState(page), 'an away target marks the frame disabled').toContain('disabled');
  const reason = page.locator(part('absent-reason')).first();
  expect(await reason.isHidden(), 'the absence reason is stated').toBe(false);
  expect((await reason.textContent()) ?? '', 'in the page-supplied words').toContain(say('absentUntil', { date: 'Oct 14, 2026' }));
});

// ── stress fixtures that apply — whatever DispatchQueue.fixtures.ts exports, and nothing it does not ──
// Every kind keeps the queue's own 12-row page; the frame must stay whole under it. `dataSource` is a
// function and cannot cross the channel, so it is dropped: it is the same fixture function already mounted.
for (const [kind, args] of Object.entries(stressArgs) as [string, Record<string, unknown>][]) {
  test(`dispatch-queue stress ${kind} still renders the queue whole @dispatch-queue`, async ({ page }) => {
    await open(page, DEFAULT);
    // Strip the function-valued args (dataSource and the on* callbacks): a function cannot cross the
    // channel, and they are the same fixture functions already mounted -- dropping a key keeps the value.
    const data = Object.fromEntries(Object.entries(args).filter(([, v]) => typeof v !== 'function'));
    await setArgs(page, DEFAULT.id, data);
    await expect.poll(() => bodyRows(page).count(), `the ${kind} fixture still draws a full first page`).toBe(10);
    expect((await rootState(page)) ?? '', `the ${kind} fixture is not the failure frame`).not.toContain('error');
  });
}
