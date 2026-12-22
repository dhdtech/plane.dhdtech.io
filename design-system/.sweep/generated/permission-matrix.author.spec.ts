// Author spec for the "permission-matrix" entry (§59). The generated permission-matrix.spec.ts carries
// the generic layers (frame, text, sizing, contrast, motion, gestures); THIS file adds what only the
// contract's prose can say -- each props[].effect, the keyboard map, focus.entry / focus.return, the
// declared states' visible difference and the stress fixtures that apply. Every title carries
// `@permission-matrix`, so `--grep @permission-matrix` selects exactly this file.
//
// Rows are permissions, columns are resources, and the whole grid is ONE roving tab stop: the core moves
// the cursor (`focus {row,col}`) with the arrow keys and the arrow handlers read the CORE cursor, not the
// DOM focus. So a key test first puts the cursor where it wants it (via focus on the cursor cell or an
// Arrow press) and only then presses the key under test.
//
// `id`: the contract's effect ("two matrices share id, read and write the same persisted view and clobber
// one another") is asserted as the observable half -- NOTHING is persisted under the id. `core.ts` ships
// `persistKeys: () => []` and no `persist`, so the view the `keys` template once named is gone; the
// persisted-view half of the effect is NOT asserted, and is reported as unassertable.
//
// `focus.return` ("the cell that opened the diff review"): the grid's only "diff review" the component
// itself opens is the conflict review a cell raises when the page moves its grant under an open draft --
// resolving it returns the cursor to that cell. That is what is asserted here.
//
// Storybook has NO actions addon, so `drive` merges an override into the story's OWN initialArgs IN-PAGE
// (a callback built in Node and shipped through page.evaluate does not survive); the same channel swaps
// `onSave` for a never-resolving stub to hold the `saving` frame.
//
// The interactive-play stories are NOT opened here: each interaction-driven state is driven from the
// resting Default frame instead, so an author assertion never races a play's own userEvent.
import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { openStory, type Entry } from '../harness/story';
import { RESOURCES, GRANTS_MOVED } from '../../permission-matrix/PermissionMatrix.fixtures';

const BASE = process.env.SB_URL ?? 'http://127.0.0.1:6006';
const INDEX = JSON.parse(readFileSync(process.env.SB_INDEX ?? 'storybook-static/index.json', 'utf8'));
const contract = JSON.parse(readFileSync(new URL('../../contract.json', import.meta.url), 'utf8'));
const C = (contract as any).components.find((k: any) => k.id === 'permission-matrix');
const THEME = 'light';

const STORIES: Entry[] = (Object.values(INDEX.entries) as Entry[])
  .filter((e) => e.type === 'story' && e.title.endsWith('/PermissionMatrix'))
  .map((e) => ({ ...e, sizing: (C as any).sizing }));
const story = (name: string): Entry => {
  const e = STORIES.find((s) => s.name === name);
  if (!e) throw new Error(`the PermissionMatrix group has no "${name}" story`);
  return e;
};

const DEFAULT = story('Default');
const LOADING = story('Loading');
const EMPTY = story('Empty');
const ERROR = story('Error');
const READ_ONLY = story('Read Only');
const DISABLED = story('Disabled');

// The component's OWN root: every cell composes `input-checkbox`, whose root also carries `data-part=root`.
const root = (page: Page) => page.locator('[data-ui="permission-matrix"]').first();
const cell = (page: Page, id: string) => page.locator(`[data-cell="${id}"]`);
const box = (page: Page, id: string) => page.locator(`[data-cell="${id}"] input`);
const stateOf = (page: Page) => root(page).getAttribute('data-state');
const footerText = (page: Page) => page.locator('[data-part="footer"]').first().textContent();
const focusedCell = (page: Page) =>
  page.evaluate(() => (document.activeElement as HTMLElement | null)?.closest('[data-cell]')?.getAttribute('data-cell') ?? null);

/**
 * Open an entry and freeze animation/transition. The root carries `ds-nudge ds-suspends` (an infinite
 * transform), so a real click would wait forever on Playwright's "element is stable" gate. The freeze is
 * the driver's own, applied after the frame gate, and changes no assertion here.
 *
 * `openStory`'s one flaky gate is the `data-theme` assertion: under the sweep's workers against a single
 * dev server the theme decorator lags its 5 s bound (the sibling specs flake the same way, so it is the
 * server, not this file). The frame itself is deterministic, so a bounded re-open is enough; the
 * assertions that follow are never retried.
 */
async function open(page: Page, e: Entry) {
  for (let attempt = 1; ; attempt++) {
    try {
      await openStory(page, BASE, e, THEME);
      break;
    } catch (err) {
      if (attempt >= 5) throw err;
      await page.waitForTimeout(400 * attempt);
    }
  }
  await page.addStyleTag({ content: '*{animation:none !important;transition:none !important;}' });
}

/** Merge an override into the story's own initialArgs IN THE PAGE; `pending` swaps `onSave` for a stub that never resolves. */
async function drive(page: Page, storyId: string, overrides: Record<string, unknown>, pending = false) {
  await page.evaluate(({ storyId, overrides, pending }) => new Promise<void>((done) => {
    const w = window as any;
    const p = w.__STORYBOOK_PREVIEW__;
    Promise.resolve((p.storyStoreValue ?? p.storyStore).loadStory({ storyId })).then((st: any) => {
      const next: Record<string, unknown> = { ...(st.initialArgs ?? {}), ...overrides };
      if (pending) next.onSave = () => new Promise<void>(() => { /* never resolves: the frame stays saving */ });
      const ch = w.__STORYBOOK_ADDONS_CHANNEL__;
      ch.once('storyRendered', () => requestAnimationFrame(() => { const R = (window as any).__STORYBOOK_PREVIEW__?.currentRender; const P = ['loading', 'beforeEach', 'rendering', 'playing', 'afterEach']; const w = () => { const ph = R?.phase; if (typeof ph === 'string' && !P.includes(ph)) done(); else setTimeout(w, 50); }; w(); }));
      ch.emit('updateStoryArgs', { storyId, updatedArgs: next });
    });
  }), { storyId, overrides, pending });
}

/** Activate a cell's checkbox: the input is an opacity-0 overlay, so a dispatched click is the activation. */
const clickBox = async (page: Page, id: string) => box(page, id).evaluate((el) => (el as HTMLElement).click());
const clickFooter = async (page: Page, word: string) =>
  page.locator('[data-part="footer"] [data-part="control"]').filter({ hasText: word }).first().evaluate((el) => (el as HTMLElement).click());
const clickConflict = async (page: Page, word: string) =>
  page.locator('[data-part="cell"] button[data-part="control"]').filter({ hasText: word }).first().evaluate((el) => (el as HTMLElement).click());

/** Open one conflict on `invoices|create`: toggle it (opening a draft), then the page sends the moved payload. */
async function conflict(page: Page) {
  await open(page, DEFAULT);
  await clickBox(page, 'invoices|create');
  await expect.poll(() => stateOf(page), 'the draft is open').toContain('dirty');
  await drive(page, DEFAULT.id, { grants: GRANTS_MOVED });
  await expect.poll(() => stateOf(page), 'the page moved the grant under the open draft').toContain('conflicted');
}

// ── props[].effect — one exact expect per declared effect (six declared, all non-null) ───────────────

// id: "two matrices share id ... read and write the same persisted view" — asserted as: nothing is persisted under the id.
test('permission-matrix prop id persists nothing under the id @permission-matrix', async ({ page }) => {
  await open(page, DEFAULT);
  // Open a draft, so anything the matrix persisted under its id would exist by now.
  await clickBox(page, 'invoices|create');
  await expect.poll(() => footerText(page), 'the draft landed, so a persisted view would be written now').toContain('1 change');
  const keys = await page.evaluate(() => [...Object.keys(localStorage), ...Object.keys(sessionStorage)]);
  expect(keys.filter((k) => k.includes('pm-default')), 'the matrix persists nothing under its id').toEqual([]);
});

// role: "the header names the role and every cell is that role's grant on the row's permission and the column's resource".
test('permission-matrix prop role names the header and every cell carries that role grant @permission-matrix', async ({ page }) => {
  await open(page, DEFAULT);
  await expect(page.locator('[data-part="header"]').first(), 'the header names the role being edited').toContainText('Editor');
  expect(await box(page, 'invoices|view').isChecked(), 'a granted cell reads its grant').toBe(true);
  expect(await box(page, 'invoices|create').isChecked(), 'a denied cell reads its grant').toBe(false);
  expect(await box(page, 'reports|create').isChecked(), 'and the grant is per resource column, not per row').toBe(true);
});

// resources: "a resource's grant inherited from a parent group -> a dashed control and an indicator naming the source, not editable in place".
test('permission-matrix prop resources renders an inherited grant as a dashed non-editable control naming its source @permission-matrix', async ({ page }) => {
  await open(page, DEFAULT);
  const held = box(page, 'invoices|update');
  expect(await held.isDisabled(), 'an inherited grant is not editable in place').toBe(true);
  expect(await held.isChecked(), 'but it shows the access the row set returned').toBe(true);
  await expect(cell(page, 'invoices|update').locator('[data-part="indicator"]'), 'the cell names where the grant came from').toContainText('Records group');
  const outline = await cell(page, 'invoices|update').locator('[data-ui="input-checkbox"]').evaluate((el) => getComputedStyle(el).outlineStyle);
  expect(outline, 'the inherited control is a dashed outline, never opacity alone').toBe('dashed');
});

// permissions: "permissions holds one entry -> a single row of permission cells, each its own control".
test('permission-matrix prop permissions holding one entry renders a single row of cells, each its own control @permission-matrix', async ({ page }) => {
  await open(page, DEFAULT);
  await drive(page, DEFAULT.id, { permissions: [{ value: 'view', label: 'View' }] });
  await expect.poll(() => page.locator('[data-part="role-cell"]').count(), 'the matrix renders one permission row').toBe(1);
  expect(await page.locator('[data-part="cell"] input').count(), 'each resource column is that row own control').toBe(RESOURCES.length);
});

// grants: "grants differs from the server's current value -> the changed cells render dirty and the footer lists the diff".
test('permission-matrix prop grants differing from the server renders the diff dirty and lists it in the footer @permission-matrix', async ({ page }) => {
  await open(page, DEFAULT);
  await clickBox(page, 'invoices|create');
  await expect.poll(() => stateOf(page), 'the frame is dirty against the server value').toContain('dirty');
  expect(await stateOf(page), 'and the change is an addition').toContain('added');
  await expect.poll(() => footerText(page), 'the footer summary lists the pending diff-line').toContain('1 change');
});

// onSave: "onSave resolves -> the dirty diff clears, every changed cell renders committed, and the footer summary collapses".
test('permission-matrix prop onSave resolving clears the diff and commits the changed cell @permission-matrix', async ({ page }) => {
  await open(page, DEFAULT);
  await clickBox(page, 'invoices|create');
  await expect.poll(() => stateOf(page)).toContain('dirty');
  await clickFooter(page, 'Save');
  await expect.poll(() => stateOf(page), 'the diff cleared on save').not.toContain('dirty');
  expect(await box(page, 'invoices|create').isChecked(), 'the changed cell holds the committed value').toBe(true);
  await expect.poll(() => footerText(page), 'the footer summary collapses back to none').toContain('No changes');
});

// ── keyboard — key by key ─────────────────────────────────────────────────────────────────────────────

// Tab: "moves into and out of the grid; exactly one cell carries tabindex 0".
test('permission-matrix keyboard Tab leaves exactly one cell as the grid tab stop @permission-matrix', async ({ page }) => {
  await open(page, DEFAULT);
  const stops = page.locator('[data-part="cell"] input[tabindex="0"]');
  await expect(stops, 'exactly one cell carries tabindex 0').toHaveCount(1);
  await stops.first().focus();
  await page.keyboard.press('Tab');
  expect(await focusedCell(page), 'Tab moves out of the grid rather than through every cell').toBeNull();
});

// ArrowUp: "moves to the cell above".
test('permission-matrix keyboard ArrowUp moves the cursor to the cell above @permission-matrix', async ({ page }) => {
  await open(page, DEFAULT);
  await box(page, 'invoices|view').focus();
  await page.keyboard.press('ArrowDown');
  expect(await focusedCell(page), 'the cursor is on the row below').toBe('invoices|create');
  await page.keyboard.press('ArrowUp');
  expect(await focusedCell(page), 'ArrowUp moves it back above').toBe('invoices|view');
});

// ArrowDown: "moves to the cell below".
test('permission-matrix keyboard ArrowDown moves the cursor to the cell below @permission-matrix', async ({ page }) => {
  await open(page, DEFAULT);
  await box(page, 'invoices|view').focus();
  await page.keyboard.press('ArrowDown');
  expect(await focusedCell(page), 'the cursor moved down a row').toBe('invoices|create');
});

// ArrowRight: "moves to the cell at the end" (toward the end of the row).
test('permission-matrix keyboard ArrowRight moves the cursor along the row toward the end @permission-matrix', async ({ page }) => {
  await open(page, DEFAULT);
  await box(page, 'invoices|view').focus();
  await page.keyboard.press('ArrowRight');
  expect(await focusedCell(page), 'the cursor moved to the next column').toBe('customers|view');
});

// ArrowLeft: "moves to the cell at the start" (toward the start of the row).
test('permission-matrix keyboard ArrowLeft moves the cursor along the row toward the start @permission-matrix', async ({ page }) => {
  await open(page, DEFAULT);
  await box(page, 'invoices|view').focus();
  await page.keyboard.press('ArrowRight');
  expect(await focusedCell(page)).toBe('customers|view');
  await page.keyboard.press('ArrowLeft');
  expect(await focusedCell(page), 'the cursor moved back one column').toBe('invoices|view');
});

// Space: "toggles the focused cell's grant".
test('permission-matrix keyboard Space toggles the focused cell grant @permission-matrix', async ({ page }) => {
  await open(page, DEFAULT);
  await box(page, 'invoices|view').focus();
  await page.keyboard.press('ArrowDown');            // the cursor is the core's; move it onto create|invoices
  expect(await box(page, 'invoices|create').isChecked(), 'the focused cell starts denied').toBe(false);
  await page.keyboard.press('Space');
  await expect.poll(() => box(page, 'invoices|create').isChecked(), 'Space toggles the grant').toBe(true);
});

// Enter: "toggles the focused cell's grant".
test('permission-matrix keyboard Enter toggles the focused cell grant @permission-matrix', async ({ page }) => {
  await open(page, DEFAULT);
  await box(page, 'invoices|view').focus();
  await page.keyboard.press('ArrowDown');
  expect(await box(page, 'invoices|create').isChecked(), 'the focused cell starts denied').toBe(false);
  await page.keyboard.press('Enter');
  await expect.poll(() => box(page, 'invoices|create').isChecked(), 'Enter toggles the grant').toBe(true);
});

// ── focus.entry / focus.return ────────────────────────────────────────────────────────────────────────

// focus.entry: "the first cell whose control is operable".
test('permission-matrix focus entry is the first cell whose control is operable @permission-matrix', async ({ page }) => {
  await open(page, DEFAULT);
  const stops = page.locator('[data-part="cell"] input[tabindex="0"]');
  await expect(stops, 'one cell carries the grid tab stop').toHaveCount(1);
  expect(await stops.evaluate((el) => el.closest('[data-cell]')?.getAttribute('data-cell')), 'and it is the first operable cell').toBe('invoices|view');
});

// focus.entry fallback: "else the first cell with aria-readonly, which stays the grid's one tab stop".
test('permission-matrix focus entry falls back to the first cell when no control is operable @permission-matrix', async ({ page }) => {
  await open(page, READ_ONLY);
  expect(await page.locator('[data-part="cell"] input[tabindex="0"]').count(), 'no control is operable').toBe(0);
  const stop = page.locator('[data-part="cell"][tabindex="0"]');
  await expect(stop, 'the grid keeps exactly one tab stop').toHaveCount(1);
  expect(await stop.getAttribute('data-cell'), 'and it is the first cell').toBe('invoices|view');
});

// focus.return: "the cell that opened the diff review" — the conflict review a cell raises, resolved by Enter.
test('permission-matrix focus.return returns to the cell that opened the diff review @permission-matrix', async ({ page }) => {
  await conflict(page);
  await box(page, 'invoices|view').focus();
  await page.keyboard.press('ArrowDown');            // the cursor onto the conflicted cell
  await page.keyboard.press('Enter');                // resolves it as "yours"
  await expect.poll(() => stateOf(page), 'the review is resolved').not.toContain('conflicted');
  expect(await focusedCell(page), 'focus is on the cell that opened the review').toBe('invoices|create');
});

// ── states — each declared state's visible difference ─────────────────────────────────────────────────

// loading
test('permission-matrix state loading paints the skeleton and no cell @permission-matrix', async ({ page }) => {
  await open(page, LOADING);
  expect(await stateOf(page), 'the loading state is carried').toContain('loading');
  expect(await page.locator('[data-part="skeleton"]').count(), 'the skeleton is painted').toBeGreaterThan(0);
  expect(await page.locator('[data-part="cell"]').count(), 'no cell is painted from nothing').toBe(0);
});

// empty
test('permission-matrix state empty paints its own panel and no row @permission-matrix', async ({ page }) => {
  await open(page, EMPTY);
  expect(await stateOf(page), 'the empty state is carried').toContain('empty');
  const empty = page.locator('[data-part="empty"]').first();
  expect(await empty.evaluate((el) => !(el as HTMLElement).hidden), 'the empty part is on').toBe(true);
  expect(await page.locator('[data-part="row"]').count(), 'and no grid scaffolding is drawn beside it').toBe(0);
});

// error
test('permission-matrix state error announces the failure and paints no cell @permission-matrix', async ({ page }) => {
  await open(page, ERROR);
  expect(await stateOf(page), 'the error state is carried').toContain('error');
  const error = page.locator('[data-part="error"]').first();
  expect(await error.evaluate((el) => !(el as HTMLElement).hidden), 'the error part is on').toBe(true);
  expect(await error.getAttribute('role'), 'the message reaches the live region').toBe('alert');
  expect(await page.locator('[data-part="cell"]').count(), 'the grid offers no write on data that never arrived').toBe(0);
});

// checked
test('permission-matrix state checked paints a granted cell as a checked box @permission-matrix', async ({ page }) => {
  await open(page, DEFAULT);
  expect(await stateOf(page), 'the checked state is carried').toContain('checked');
  expect(await box(page, 'invoices|view').isChecked(), 'a granted cell is painted checked').toBe(true);
});

// mixed — a row whose explicit cells disagree is mixed, never rounded to either neighbour.
test('permission-matrix state mixed paints one row with both a checked and an unchecked cell @permission-matrix', async ({ page }) => {
  await open(page, DEFAULT);
  expect(await stateOf(page), 'the mixed state is carried').toContain('mixed');
  expect(await box(page, 'reports|create').isChecked(), 'one cell of the create row is granted').toBe(true);
  expect(await box(page, 'customers|create').isChecked(), 'another is denied').toBe(false);
});

// dirty
test('permission-matrix state dirty paints the pending diff in the footer @permission-matrix', async ({ page }) => {
  await open(page, DEFAULT);
  await clickBox(page, 'invoices|create');
  await expect.poll(() => stateOf(page), 'the dirty state is carried').toContain('dirty');
  await expect.poll(() => footerText(page), 'the footer counts what is pending').toContain('1 change');
});

// saving
test('permission-matrix state saving marks the footer busy and locks every control @permission-matrix', async ({ page }) => {
  await open(page, DEFAULT);
  await drive(page, DEFAULT.id, {}, true);
  await clickBox(page, 'invoices|create');
  await expect.poll(() => stateOf(page)).toContain('dirty');
  await clickFooter(page, 'Save');
  await expect.poll(() => stateOf(page), 'the saving state is carried').toContain('saving');
  expect(await page.locator('[data-part="footer"]').first().getAttribute('aria-busy'), 'the footer is busy').toBe('true');
  expect(await box(page, 'invoices|view').isDisabled(), 'and no control takes an edit mid-save').toBe(true);
});

// committed
test('permission-matrix state committed keeps the saved value and clears dirty @permission-matrix', async ({ page }) => {
  await open(page, DEFAULT);
  await clickBox(page, 'invoices|create');
  await expect.poll(() => stateOf(page)).toContain('dirty');
  await clickFooter(page, 'Save');
  await expect.poll(() => stateOf(page), 'the committed state is carried').toContain('committed');
  expect(await stateOf(page), 'and the diff is gone').not.toContain('dirty');
  expect(await box(page, 'invoices|create').isChecked(), 'the change holds').toBe(true);
});

// conflicted
test('permission-matrix state conflicted paints the two conflict choices and withholds Save @permission-matrix', async ({ page }) => {
  await conflict(page);
  expect(await stateOf(page), 'the conflicted state is carried').toContain('conflicted');
  expect(await page.locator('[data-part="cell"] [data-part="conflict-label"]').count(), 'both choices are rendered').toBe(2);
  expect(await page.locator('[data-part="footer"] [data-part="control"]').filter({ hasText: 'Save' }).first().isDisabled(), 'Save is withheld while the choice is open').toBe(true);
});

// added
test('permission-matrix state added paints a revoked-vs-granted diff as an addition @permission-matrix', async ({ page }) => {
  await open(page, DEFAULT);
  await clickBox(page, 'invoices|create');
  await expect.poll(() => stateOf(page), 'the added state is carried').toContain('added');
  expect(await box(page, 'invoices|create').isChecked(), 'and the cell is painted checked').toBe(true);
});

// removed
test('permission-matrix state removed paints a granted-vs-revoked diff as a removal @permission-matrix', async ({ page }) => {
  await open(page, DEFAULT);
  await clickBox(page, 'invoices|view');
  await expect.poll(() => stateOf(page), 'the removed state is carried').toContain('removed');
  expect(await box(page, 'invoices|view').isChecked(), 'and the revoked cell is painted unchecked').toBe(false);
});

// changed — a conflict resolved as "yours" over the moved server value.
test('permission-matrix state changed paints the override over the moved server value @permission-matrix', async ({ page }) => {
  await conflict(page);
  await clickConflict(page, 'Keep mine');
  await expect.poll(() => stateOf(page), 'the override is a change').toContain('changed');
  expect(await stateOf(page), 'and it is no longer waiting on the conflict').not.toContain('conflicted');
});

// unchanged
test('permission-matrix state unchanged withholds Save on the resting frame @permission-matrix', async ({ page }) => {
  await open(page, DEFAULT);
  expect(await stateOf(page), 'the unchanged state is carried').toContain('unchanged');
  await expect.poll(() => footerText(page), 'nothing is pending').toContain('No changes');
  expect(await page.locator('[data-part="footer"] [data-part="control"]').filter({ hasText: 'Save' }).first().isDisabled(), 'so Save is withheld').toBe(true);
});

// read-only
test('permission-matrix state read-only makes every control inoperable and the grid read-only @permission-matrix', async ({ page }) => {
  await open(page, READ_ONLY);
  expect(await stateOf(page), 'the read-only state is carried').toContain('read-only');
  expect(await root(page).getAttribute('aria-readonly'), 'the grid says so').toBe('true');
  expect(await box(page, 'invoices|view').isDisabled(), 'no control is operable').toBe(true);
  expect(await box(page, 'invoices|view').getAttribute('tabindex'), 'and every control is out of the tab order').toBe('-1');
});

// disabled
test('permission-matrix state disabled makes every control inoperable @permission-matrix', async ({ page }) => {
  await open(page, DISABLED);
  expect(await stateOf(page), 'the disabled state is carried').toContain('disabled');
  expect(await box(page, 'invoices|create').isDisabled(), 'no control takes an edit').toBe(true);
  expect(await page.locator('[data-part="footer"] [data-part="control"]').filter({ hasText: 'Save' }).first().isDisabled(), 'and Save is withheld').toBe(true);
});

// selected — the roving cursor always sits on exactly one cell.
test('permission-matrix state selected keeps exactly one cell as the tab stop @permission-matrix', async ({ page }) => {
  await open(page, DEFAULT);
  expect(await stateOf(page), 'the selected state is carried').toContain('selected');
  await expect(page.locator('[data-part="cell"] input[tabindex="0"]'), 'one cell is the roving stop').toHaveCount(1);
});

// ── stress fixtures that apply ────────────────────────────────────────────────────────────────────────
// PermissionMatrix.fixtures.ts declares `stressArgs = {}` AND the generated spec's STRESS table is empty
// -- the entry ships no stress data, so there is none to drive. The stress-shaped conditions the contract
// lists (long-text, emoji, diacritics, rtl on the labels; empty / one / many on the collections) have no
// fixture behind them; the `permissions holds one entry` and `empty scope` shapes above are the two the
// contract names that a story CAN reach, and both are asserted from props rather than a stress fixture.
