// Author spec for the "timesheet-grid" entry (§72). The generated timesheet-grid.spec.ts carries the
// generic layers (frame, text, sizing, contrast, motion, gestures, a11y); THIS file adds what only the
// contract's prose can say -- each props[].effect, the keyboard map, focus.entry / focus.return, the
// declared states' visible difference and the stress fixtures that apply. Every title carries
// `@timesheet-grid`, so `--grep @timesheet-grid` selects exactly this file.
//
// The stories own the setups: the generated frames' plays drive the surface to the state they are named
// for (Saving commits against a never-resolving write, Error against a rejecting one), so openStory lands
// on that state. The states a play drives and then RETURNS from (Dirty types and commits, Invalid types
// then Escapes) are built from the resting Default frame here instead, so the assertion never races the play.
//
// Storybook has no actions addon, so a routed event is observed by installing the callback as an argument
// through the preview channel IN-PAGE: a function built here survives, one built in Node and shipped
// through page.evaluate does not. `drive` merges an override into the story's OWN initialArgs IN-PAGE.
//
// focus.return ("the submit control when it is still in the frame; otherwise the summary status element")
// is asserted only for its primary branch: the fallback is UNREACHABLE and is reported as unassertable.
// `save()` early-returns the instant the grid is frozen, disabled, saving or empty, so `settleFocus` can
// only run while `status` is 'draft' -- and the submit control, which renders exactly when `status` is
// 'draft', is therefore ALWAYS in the frame when focus returns. No frame reaches the status-span fallback.
import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { openStory, setArgs, type Entry } from '../harness/story';
import { defaultMessage } from '../../messages';
import { columns as COLUMNS, stressArgs } from '../../timesheet-grid/TimesheetGrid.fixtures';

const BASE = process.env.SB_URL ?? 'http://127.0.0.1:6006';
const INDEX = JSON.parse(readFileSync(process.env.SB_INDEX ?? 'storybook-static/index.json', 'utf8'));
const contract = JSON.parse(readFileSync(new URL('../../contract.json', import.meta.url), 'utf8'));
const C = (contract as any).components.find((k: any) => k.id === 'timesheet-grid');
const THEME = 'light';

const STORIES: Entry[] = (Object.values(INDEX.entries) as Entry[])
  .filter((e) => e.type === 'story' && e.title.endsWith('/TimesheetGrid'))
  .map((e) => ({ ...e, sizing: (C as any).sizing }));
const story = (name: string): Entry => {
  const e = STORIES.find((s) => s.name === name);
  if (!e) throw new Error(`the TimesheetGrid group has no "${name}" story`);
  return e;
};

const DEFAULT = story('Default');
const DRAFT = story('Draft');
const PENDING = story('Pending');
const APPROVED = story('Approved');
const REJECTED = story('Rejected');
const READ_ONLY = story('Read Only');
const SAVING = story('Saving');
const ERROR = story('Error');
const LOADING = story('Loading');
const EMPTY = story('Empty');
const DISABLED = story('Disabled');

const COLS = COLUMNS.length; // 5 days
const ROWS = 4; // the fixture's people

const part = (name: string) => `[data-part="${name}"]`;
const partOf = (page: Page, name: string) => page.locator(part(name)).first();
const stateOf = (page: Page) => partOf(page, 'root').getAttribute('data-state');
const inputs = (page: Page) => page.locator('tbody [data-part="cell"] input');
const cellTds = (page: Page) => page.locator('tbody td[data-part="cell"]');
const dataRows = (page: Page) => page.locator('tbody tr[data-part="row"]');
const cellTd = (page: Page, row: number, col: number) => cellTds(page).nth(row * COLS + col);
const inputAt = (page: Page, row: number, col: number) => cellTd(page, row, col).locator('input');
const subtotals = (page: Page) => page.locator(part('subtotal'));
const totals = (page: Page) => page.locator(part('total'));
const toolbarButton = (page: Page, label: string) => page.locator('[data-part="toolbar"] button').filter({ hasText: label });
const msg = (key: string, params?: Record<string, string | number>) => defaultMessage('timesheet-grid', key, params);

/** Open an entry and freeze animation/transition. The root carries `ds-nudge` -- an INFINITE
 *  `translateY(±2px)` -- so its box never settles and every Playwright click waits forever on
 *  "element is not stable". The freeze is the driver's, applied after the frame gate. */
async function open(page: Page, e: Entry) {
  await openStory(page, BASE, e, THEME);
  await page.addStyleTag({ content: '*{animation:none !important;transition:none !important;}' });
}

/** Merge an override into the story's own initialArgs IN THE PAGE, then wait for the re-render. */
async function drive(page: Page, storyId: string, overrides: Record<string, unknown> = {}, handlers: string[] = []) {
  await page.evaluate(({ storyId, overrides, handlers }) => new Promise<void>((done) => {
    const w = window as any;
    w.__tsCalls = [];
    const p = w.__STORYBOOK_PREVIEW__;
    Promise.resolve((p.storyStoreValue ?? p.storyStore).loadStory({ storyId })).then((st: any) => {
      const next: Record<string, unknown> = { ...(st.initialArgs ?? {}), ...overrides };
      for (const h of handlers) next[h] = (...a: unknown[]) => w.__tsCalls.push({ name: h, args: a });
      const ch = w.__STORYBOOK_ADDONS_CHANNEL__;
      ch.once('storyRendered', () => requestAnimationFrame(() => { const R = (window as any).__STORYBOOK_PREVIEW__?.currentRender; const P = ['loading', 'beforeEach', 'rendering', 'playing', 'afterEach']; const w = () => { const ph = R?.phase; if (typeof ph === 'string' && !P.includes(ph)) done(); else setTimeout(w, 50); }; w(); }));
      ch.emit('updateStoryArgs', { storyId, updatedArgs: next });
    });
  }), { storyId, overrides, handlers });
}
const calls = (page: Page) => page.evaluate(() => ((window as any).__tsCalls ?? []) as { name: string; args: any[] }[]);

/** The aria-label of the field inside the focused cell -- the day the keyboard is on. */
const focusedLabel = (page: Page) => page.evaluate(() => {
  const a = document.activeElement as HTMLElement | null;
  return a?.closest?.('[data-part="cell"]')?.querySelector('input')?.getAttribute('aria-label') ?? null;
});
const labelAt = (page: Page, row: number, col: number) => inputAt(page, row, col).getAttribute('aria-label');
const focusedTag = (page: Page) => page.evaluate(() => (document.activeElement as HTMLElement | null)?.tagName ?? null);
const focusedCellIndex = (page: Page) => page.evaluate(() => {
  const a = document.activeElement as HTMLElement | null;
  const td = a?.closest?.('[data-part="cell"]') as HTMLElement | null;
  if (!td) return -1;
  return Array.from(document.querySelectorAll('tbody td[data-part="cell"]')).indexOf(td);
});
const withinGrid = (page: Page) => page.evaluate(() => !!(document.activeElement as HTMLElement | null)?.closest?.('[data-ui="timesheet-grid"]'));

const stressRows = (kind: string): Array<Record<string, unknown>> => (stressArgs[kind] as { rows: Array<Record<string, unknown>> }).rows;
const stressColumns = (): unknown => (stressArgs.columns as { columns: unknown }).columns;

// ── props[].effect — one exact expect per declared effect (all seven declared, all non-null) ─────────

// rows: "rows is empty" -> header and zero-total footer stay, no body rows, the empty part beneath the table.
test('timesheet-grid prop rows empty keeps the header and zero-total footer, no body row, empty part beneath the table @timesheet-grid', async ({ page }) => {
  await open(page, EMPTY);
  expect(await dataRows(page).count(), 'no body row renders from nothing').toBe(0);
  expect(await page.locator('thead [data-part="column-header"]').count(), 'the header keeps a column per column').toBe(COLS + 2);
  expect((await totals(page).allTextContents()).every((t) => t.trim() === '0'), 'the footer keeps its zero totals').toBe(true);
  const empty = partOf(page, 'empty');
  expect(await empty.evaluate((el) => (el as HTMLElement).hidden), 'the empty part is shown').toBe(false);
  const eb = await empty.boundingBox();
  const tb = await page.locator('table').first().boundingBox();
  expect((eb?.y ?? 0) >= (tb?.y ?? 0) + (tb?.height ?? 0) - 1, 'the empty part sits directly beneath the table').toBe(true);
});

// columns: "a column carries aggregate {op:'sum'}" -> its footer cell renders the per-column total.
test('timesheet-grid prop columns aggregate sum renders the per-column total, and none for a column without it @timesheet-grid', async ({ page }) => {
  await open(page, DEFAULT);
  const col0 = await cellTds(page).evaluateAll(
    (tds, cols) => tds.filter((_, i) => (i as number) % (cols as number) === 0).map((td) => Number((td.querySelector('input') as HTMLInputElement)?.value) || 0),
    COLS,
  );
  expect(Number(((await totals(page).nth(0).textContent()) ?? '').trim()), 'the footer cell renders the per-column total').toBe(col0.reduce((a, b) => a + b, 0));
  // The one column that declares no aggregate carries no total in the footer.
  await drive(page, DEFAULT.id, { columns: COLUMNS.map((c, i) => (i === COLUMNS.length - 1 ? { key: c.key, header: c.header } : c)) });
  await expect.poll(async () => ((await totals(page).nth(COLS - 1).textContent()) ?? '').trim(), 'a column with no aggregate carries no total').toBe('');
});

// status: "status is not 'draft'" -> every cell read-only, the status word in the toolbar, no edit accepted.
test('timesheet-grid prop status pending renders every cell read-only, the status word, and accepts no edit @timesheet-grid', async ({ page }) => {
  await open(page, PENDING);
  expect(await inputs(page).evaluateAll((els) => els.every((e) => (e as HTMLInputElement).readOnly)), 'every cell is read-only').toBe(true);
  expect(await partOf(page, 'toolbar').textContent(), 'the toolbar carries the status word').toContain(msg('pending'));
  await drive(page, PENDING.id, {}, ['onChange']);
  await inputAt(page, 0, 0).click();
  await page.keyboard.type('9');
  expect((await calls(page)).filter((c) => c.name === 'onChange').length, 'no cell edit is accepted').toBe(0);
});

// editable: "editable=false" -> cells render read-only even while status is draft.
test('timesheet-grid prop editable false renders every cell read-only while the status is still draft @timesheet-grid', async ({ page }) => {
  await open(page, READ_ONLY);
  expect(await stateOf(page), 'the record is still a draft').toContain('draft');
  expect(await stateOf(page), 'the page forbids the edit').toContain('read-only');
  expect(await inputs(page).evaluateAll((els) => els.every((e) => (e as HTMLInputElement).disabled)), 'every cell refuses typing').toBe(true);
});

// id: "two instances share id" -> they read and write the same draft value (the id-named slot).
test('timesheet-grid prop id names the draft slot two instances read and write @timesheet-grid', async ({ page, context }) => {
  await open(page, DRAFT);
  await inputAt(page, 0, 0).fill('5');
  const written = await page.evaluate(() => JSON.parse(localStorage.getItem('ui:timesheet:draft:ts-draft') ?? 'null'));
  expect(written?.hours?.['p1\u00002026-03-02'], 'the edit is written to the slot the id names').toBe(5);
  const twin = await context.newPage();
  await open(twin, DRAFT);
  await expect(twin.locator('tbody [data-part="cell"] input').nth(0), 'a second instance on the same id reads the same draft').toHaveValue('5');
  await twin.close();
});

// force_locale: "force_locale='pt-BR'" -> day headers and hours render in the pt-BR format.
test('timesheet-grid prop force_locale pt-BR renders the day headers and hours in the pt-BR format @timesheet-grid', async ({ page }) => {
  await open(page, story('Force Locale'));
  expect(await page.locator('thead [data-part="column-header"]').nth(1).textContent(), 'the day header renders in pt-BR').toContain('seg.');
  expect(((await subtotals(page).nth(0).textContent()) ?? '').trim(), 'the hours read in the comma-decimal locale').toBe('31,5');
});

// loading: "loading is true" -> every row is a skeleton, no cell input, Math.max(rows,3) rows at the grid's columns.
test('timesheet-grid prop loading true replaces every row with a skeleton of max(rows,3) rows at the grid columns @timesheet-grid', async ({ page }) => {
  await open(page, LOADING);
  expect(await inputs(page).count(), 'no cell input is in the frame').toBe(0);
  const placeholders = page.locator('tbody tr[aria-hidden="true"]');
  expect(await placeholders.count(), 'the skeleton reserves Math.max(rows, 3) rows').toBe(Math.max(ROWS, 3));
  expect(await placeholders.first().locator('td').count(), 'at the grid own columns').toBe(COLS);
});

// ── keyboard — key by key ─────────────────────────────────────────────────────────────────────────────

test('timesheet-grid keyboard ArrowUp moves the cell focus up @timesheet-grid', async ({ page }) => {
  await open(page, DEFAULT);
  const up = await labelAt(page, 0, 0);
  await cellTd(page, 1, 0).focus();
  await page.keyboard.press('ArrowUp');
  await expect.poll(() => focusedLabel(page), 'focus moved to the cell above').toBe(up);
});

test('timesheet-grid keyboard ArrowDown moves the cell focus down @timesheet-grid', async ({ page }) => {
  await open(page, DEFAULT);
  const down = await labelAt(page, 1, 0);
  await cellTd(page, 0, 0).focus();
  await page.keyboard.press('ArrowDown');
  await expect.poll(() => focusedLabel(page), 'focus moved to the cell below').toBe(down);
});

test('timesheet-grid keyboard ArrowLeft moves the cell focus left @timesheet-grid', async ({ page }) => {
  await open(page, DEFAULT);
  const left = await labelAt(page, 0, 1);
  await cellTd(page, 0, 2).focus();
  await page.keyboard.press('ArrowLeft');
  await expect.poll(() => focusedLabel(page), 'focus moved to the cell to the start').toBe(left);
});

test('timesheet-grid keyboard ArrowRight moves the cell focus right @timesheet-grid', async ({ page }) => {
  await open(page, DEFAULT);
  const right = await labelAt(page, 0, 1);
  await cellTd(page, 0, 0).focus();
  await page.keyboard.press('ArrowRight');
  await expect.poll(() => focusedLabel(page), 'focus moved to the cell to the end').toBe(right);
});

test('timesheet-grid keyboard Enter on a cell begins an edit on it @timesheet-grid', async ({ page }) => {
  await open(page, DEFAULT);
  await cellTd(page, 0, 0).focus();
  await page.keyboard.press('Enter');
  await expect.poll(() => focusedTag(page), 'the focused cell opened its field').toBe('INPUT');
  expect(await focusedCellIndex(page), 'and the field is the one the focused cell holds').toBe(0);
});

test('timesheet-grid keyboard Enter on a focused field commits it @timesheet-grid', async ({ page }) => {
  await open(page, DEFAULT);
  await drive(page, DEFAULT.id, {}, ['onChange']);
  const input = inputAt(page, 0, 0);
  await input.focus();
  await input.fill('6');
  await page.keyboard.press('Enter');
  await expect.poll(async () => (await calls(page)).filter((c) => c.name === 'onChange').length, 'Enter commits the focused field').toBeGreaterThan(0);
  expect((await calls(page)).find((c) => c.name === 'onChange')?.args[0]?.hours, 'the commit carries the typed value').toBe(6);
});

test('timesheet-grid keyboard Escape discards the in-progress edit and restores the prior value @timesheet-grid', async ({ page }) => {
  await open(page, DEFAULT);
  const input = inputAt(page, 0, 0);
  await input.fill('6');
  await expect(input, 'the typed value is in the field').toHaveValue('6');
  await page.keyboard.press('Escape');
  await expect(input, 'the prior value is restored').toHaveValue('8');
});

test('timesheet-grid keyboard Tab leaves the grid for the next control @timesheet-grid', async ({ page }) => {
  await open(page, DEFAULT);
  await cellTd(page, 0, 0).focus();
  await page.keyboard.press('Tab');
  expect(await withinGrid(page), 'Tab carries the keyboard out of the grid').toBe(false);
});

// ── focus.entry / focus.return ────────────────────────────────────────────────────────────────────────

test('timesheet-grid focus.entry is the first editable cell on mount @timesheet-grid', async ({ page }) => {
  await open(page, DEFAULT);
  const first = await labelAt(page, 0, 0);
  await expect.poll(() => focusedLabel(page), 'focus enters at the first editable cell').toBe(first);
  expect(await cellTd(page, 0, 0).getAttribute('tabindex'), 'and it holds the roving tab stop').toBe('0');
});

test('timesheet-grid focus.return is the submit control after a save settles @timesheet-grid', async ({ page }) => {
  await open(page, ERROR);
  await expect.poll(
    () => page.evaluate(() => {
      const a = document.activeElement as HTMLElement | null;
      return a?.tagName === 'BUTTON' && a.closest('[data-part="toolbar"]') ? (a.textContent ?? '').trim() : null;
    }),
    'focus returns to the control that started the save',
  ).toContain(msg('submit'));
});

// ── states — each declared state's visible difference ────────────────────────────────────────────────

test('timesheet-grid state draft renders writable cells @timesheet-grid', async ({ page }) => {
  await open(page, DRAFT);
  expect(await stateOf(page), 'the draft state is carried on the root').toContain('draft');
  expect(await inputs(page).evaluateAll((els) => els.every((e) => !(e as HTMLInputElement).readOnly)), 'no cell of a draft week is read-only').toBe(true);
});

test('timesheet-grid state pending freezes every cell and states its own word @timesheet-grid', async ({ page }) => {
  await open(page, PENDING);
  expect(await stateOf(page), 'pending carries the freeze').toContain('read-only');
  expect(await partOf(page, 'toolbar').textContent(), 'the toolbar states the word').toContain(msg('pending'));
  expect(await inputs(page).evaluateAll((els) => els.every((e) => (e as HTMLInputElement).readOnly)), 'every cell is frozen').toBe(true);
});

test('timesheet-grid state approved freezes every cell and states its own word @timesheet-grid', async ({ page }) => {
  await open(page, APPROVED);
  expect(await stateOf(page), 'approved carries the freeze').toContain('read-only');
  expect(await partOf(page, 'toolbar').textContent(), 'the toolbar states the word').toContain(msg('approved'));
  expect(await inputs(page).evaluateAll((els) => els.every((e) => (e as HTMLInputElement).readOnly)), 'every cell is frozen').toBe(true);
});

test('timesheet-grid state rejected states its word and offers the return to draft @timesheet-grid', async ({ page }) => {
  await open(page, REJECTED);
  expect(await partOf(page, 'toolbar').textContent(), 'the toolbar states the rejected word').toContain(msg('rejected'));
  await expect(toolbarButton(page, msg('reopen')), 'a rejected week offers the return to draft').toHaveCount(1);
});

test('timesheet-grid state read-only freezes the cells while the record is a draft @timesheet-grid', async ({ page }) => {
  await open(page, READ_ONLY);
  expect(await stateOf(page), 'read-only is carried on the root').toContain('read-only');
  expect(await inputs(page).evaluateAll((els) => els.every((e) => (e as HTMLInputElement).disabled)), 'the cells cannot be typed into').toBe(true);
});

test('timesheet-grid state disabled makes every cell inoperable @timesheet-grid', async ({ page }) => {
  await open(page, DISABLED);
  expect(await stateOf(page), 'disabled is carried on the root').toContain('disabled');
  expect(await inputs(page).evaluateAll((els) => els.every((e) => (e as HTMLInputElement).disabled)), 'every cell is disabled').toBe(true);
});

test('timesheet-grid state dirty marks the edited cell and counts the change @timesheet-grid', async ({ page }) => {
  await open(page, DEFAULT);
  await inputAt(page, 0, 0).fill('6');
  expect(await stateOf(page), 'the grid is dirty').toContain('dirty');
  expect(await cellTd(page, 0, 0).getAttribute('data-state'), 'the edited cell carries the marker').toContain('dirty');
  expect(await partOf(page, 'toolbar').textContent(), 'the toolbar counts the change').toContain(msg('changes', { count: 1 }));
});

test('timesheet-grid state saving marks the grid busy and blocks a second submit @timesheet-grid', async ({ page }) => {
  await open(page, SAVING);
  expect(await stateOf(page), 'the grid is saving').toContain('saving');
  expect(await partOf(page, 'root').getAttribute('aria-busy'), 'the grid announces itself busy').toBe('true');
  expect(await toolbarButton(page, msg('submit')).first().isDisabled(), 'a second submit is blocked').toBe(true);
});

test('timesheet-grid state error paints the failure and offers a retry @timesheet-grid', async ({ page }) => {
  await open(page, ERROR);
  expect(await stateOf(page), 'a failed save is the error state').toContain('error');
  expect(await partOf(page, 'save-error').evaluate((el) => (el as HTMLElement).hidden), 'the failure is in the frame').toBe(false);
  // The failure paints the words the rejected save carried (`err.message`), not the catalogue's fallback.
  expect(((await partOf(page, 'save-error').textContent()) ?? '').trim().length, 'the failure carries its message').toBeGreaterThan(0);
  await expect(toolbarButton(page, msg('retry')), 'a failed save offers retry').toHaveCount(1);
});

test('timesheet-grid state invalid marks the cell and its range message, blocking the submit @timesheet-grid', async ({ page }) => {
  await open(page, DEFAULT);
  await inputAt(page, 0, 0).fill('30');
  expect(await stateOf(page), 'the out-of-range hour marks the grid invalid').toContain('invalid');
  expect(await inputAt(page, 0, 0).getAttribute('aria-invalid'), 'the field declares itself invalid').toBe('true');
  expect(await partOf(page, 'error').textContent(), 'the cell states the range it accepts').toContain(msg('invalid'));
  expect(await toolbarButton(page, msg('submit')).first().isDisabled(), 'an invalid week cannot be submitted').toBe(true);
});

test('timesheet-grid state loading replaces the body with its skeleton @timesheet-grid', async ({ page }) => {
  await open(page, LOADING);
  expect(await stateOf(page), 'the loading state is carried on the root').toContain('loading');
  expect(await page.locator('tbody tr[aria-hidden="true"]').count(), 'the skeleton is painted').toBeGreaterThan(0);
});

test('timesheet-grid state empty paints its empty body @timesheet-grid', async ({ page }) => {
  await open(page, EMPTY);
  expect(await stateOf(page), 'the empty state is carried on the root').toContain('empty');
  expect(await partOf(page, 'empty').evaluate((el) => (el as HTMLElement).hidden), 'the empty body is shown').toBe(false);
});

// ── stress fixtures that apply — the two stress-listed props plus the name/data kinds ─────────────────

test('timesheet-grid stress rows one renders a single person @timesheet-grid', async ({ page }) => {
  await open(page, DEFAULT);
  await setArgs(page, DEFAULT.id, { rows: stressRows('rows') });
  await expect.poll(() => dataRows(page).count(), 'the one-row sheet draws one body row').toBe(1);
  await expect.poll(() => subtotals(page).count(), 'and one subtotal').toBe(1);
});

test('timesheet-grid stress columns one renders a single day @timesheet-grid', async ({ page }) => {
  await open(page, DEFAULT);
  await setArgs(page, DEFAULT.id, { columns: stressColumns() });
  await expect.poll(() => page.locator('thead [data-part="column-header"]').count(), 'one day between the person column and the total').toBe(3);
});

test('timesheet-grid stress long-text renders a name past the person column ceiling @timesheet-grid', async ({ page }) => {
  await open(page, DEFAULT);
  await setArgs(page, DEFAULT.id, { rows: stressRows('long-text') });
  expect(await page.locator('tbody th span').first().textContent(), 'the long name is the one the fixture supplies').toContain('considerably longer');
});

test('timesheet-grid stress emoji renders the emoji-led name @timesheet-grid', async ({ page }) => {
  await open(page, DEFAULT);
  await setArgs(page, DEFAULT.id, { rows: stressRows('emoji') });
  expect(await page.locator('tbody th span').first().textContent(), 'the emoji name renders').toContain('✅');
});

test('timesheet-grid stress diacritics renders the diacritic name @timesheet-grid', async ({ page }) => {
  await open(page, DEFAULT);
  await setArgs(page, DEFAULT.id, { rows: stressRows('diacritics') });
  expect(await page.locator('tbody th span').first().textContent(), 'the diacritic name renders').toContain('Ação');
});

test('timesheet-grid stress rtl renders the rtl name @timesheet-grid', async ({ page }) => {
  await open(page, DEFAULT);
  await setArgs(page, DEFAULT.id, { rows: stressRows('rtl') });
  expect(await page.locator('tbody th span').first().textContent(), 'the rtl name renders').toContain('اتجاه');
});

test('timesheet-grid stress huge-number renders the oversized hour in its cell @timesheet-grid', async ({ page }) => {
  await open(page, DEFAULT);
  await setArgs(page, DEFAULT.id, { rows: stressRows('huge-number') });
  await expect(inputAt(page, 0, 0), 'the oversized hour renders').toHaveValue('1,000,000');
});
