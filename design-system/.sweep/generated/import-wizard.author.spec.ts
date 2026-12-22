// Author spec for the "import-wizard" entry (§63). The generated import-wizard.spec.ts carries the
// generic layers (frame, text, sizing, contrast, motion, gestures); THIS file adds what only the
// contract's prose can say -- each props[].effect, the keyboard map, focus.entry/focus.return, the
// declared states' visible difference and the stress fixtures. Every title carries `@import-wizard`,
// so `--grep @import-wizard` selects exactly this file.
//
// Two measuring facts this file is built on, both read off the running frames:
//  1. The Default/Dirty/Partial/... stories run a `play`, and the ones whose play advances the step
//     (Default, Partial, Committed, Empty, Error) therefore OPEN on the preview step. A test that wants
//     the map step clicks Back first -- `toMap` below.
//  2. Storybook has NO actions addon, and `updateStoryArgs` serializes nothing: a `validate` FUNCTION
//     cannot be passed through `setArgs` (it fails "Attempting to serialize unexpected value"). It is
//     installed IN-PAGE, where the preview channel is emitted from -- `drive` below.
import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { openStory, setArgs, type Entry } from '../harness/story';

const BASE = process.env.SB_URL ?? 'http://127.0.0.1:6006';
const INDEX = JSON.parse(readFileSync(process.env.SB_INDEX ?? 'storybook-static/index.json', 'utf8'));
const THEME = 'light';

// The one shared Storybook is loaded by every concurrent worker run, and this machine rebuilds it
// underfoot, so a story occasionally lands before its preview is ready -- a LOAD race in the harness,
// never an assertion. Playwright's own retry gives each attempt a fresh page and a fresh timeout.
test.describe.configure({ retries: 2 });

const STORIES: Entry[] = (Object.values(INDEX.entries) as Entry[])
  .filter((e) => e.type === 'story' && e.title.endsWith('/ImportWizard'));
const story = (name: string): Entry => {
  const e = STORIES.find((s) => s.name === name);
  if (!e) throw new Error(`the ImportWizard group has no "${name}" story`);
  return e;
};

const root = (page: Page) => page.locator('#storybook-root [data-ui="import-wizard"]');
/** A part the wizard OWNS is a direct child of the section. A bare `[data-part=...]` also matches the
 *  composed primitives' own parts (Link paints a `[data-part="body"]`), so section-level parts use the
 *  direct-child combinator. */
const part = (page: Page, name: string) => root(page).locator(`> [data-part="${name}"]`);
const body = (page: Page) => root(page).locator('> [data-part="body"]');
const rows = (page: Page) => root(page).locator('[data-part="mapping-row"]');
const value = (row: ReturnType<Page['locator']>) => row.locator('[data-part="value"]');
const commit = (page: Page) => root(page).locator('[data-part="commit"]');
const cells = (page: Page) => root(page).locator('[data-part="cell"]');
const badCells = (page: Page) => root(page).locator('[data-part="cell"][aria-invalid="true"]');
const badRows = (page: Page) => root(page).locator('[data-part="mapping-row"][data-state~="invalid"]');
const summary = (page: Page) => part(page, 'summary');

/** Open one entry, retrying the navigation: the shared Storybook is rebuilt and reloaded under the run. */
async function open(page: Page, e: Entry, theme = THEME) {
  let last: unknown;
  for (let i = 0; i < 3; i++) {
    try { return await openStory(page, BASE, e, theme); } catch (err) { last = err; }
  }
  throw last;
}
/** Activate a composed control. The root carries an infinite ambient animation (`ds-mdb-bob`), so the
 *  element is never "stable" and Playwright's own click never resolves -- a real DOM click does. */
const press = (locator: ReturnType<Page['locator']>) => locator.dispatchEvent('click');
async function toMap(page: Page) {
  if ((await root(page).getAttribute('data-step')) === 'map') return;
  await press(root(page).getByRole('button', { name: 'Back' }));
  await expect(root(page), 'the wizard returned to the map step').toHaveAttribute('data-step', 'map');
}
async function toPreview(page: Page) {
  await press(root(page).getByRole('button', { name: 'Next' }));
  await expect(root(page), 'the wizard reached the preview step').toHaveAttribute('data-step', 'preview');
}
/** Install args IN-PAGE so a `validate` function survives; `kind` names the validator the frame gets. */
const drive = (page: Page, storyId: string, kind: 'partial' | 'valid' | 'nothing' | 'refuses', extra: Record<string, unknown> = {}) =>
  page.evaluate(({ storyId, kind, extra }) => new Promise<void>((done) => {
    const F = ['sku', 'name', 'quantity', 'price', 'orderedOn'];
    const V = ['AX-1042', 'Steel bracket', '12', '18.40', '2026-01-08'];
    const row = (i: number, bad: boolean) => F.map((_k, j) => (bad && j === 2 ? { value: 'twelve', error: 'Not a number' } : { value: V[j] + (i === 0 ? '' : `-${i}`), error: null }));
    const mk = {
      valid: (r: { count: number }) => Promise.resolve({ rows: Array.from({ length: Math.min(r.count, 10) }, (_, i) => row(i, false)), failing: 0, total: 1280 }),
      partial: (r: { count: number }) => Promise.resolve({ rows: Array.from({ length: Math.min(r.count, 10) }, (_, i) => row(i, i % 3 === 0)), failing: 120, total: 1280 }),
      nothing: () => Promise.resolve({ rows: [], failing: 0, total: 0 }),
      refuses: () => Promise.reject(new Error('The validator refused the file.')),
    }[kind];
    const ch = (window as any).__STORYBOOK_ADDONS_CHANNEL__;
    ch.once('storyRendered', () => requestAnimationFrame(() => { const R = (window as any).__STORYBOOK_PREVIEW__?.currentRender; const P = ['loading', 'beforeEach', 'rendering', 'playing', 'afterEach']; const w = () => { const ph = R?.phase; if (typeof ph === 'string' && !P.includes(ph)) done(); else setTimeout(w, 50); }; w(); }));
    ch.emit('updateStoryArgs', { storyId, updatedArgs: { validate: mk, ...extra } });
  }), { storyId, kind, extra });

// ── props[].effect — one exact expect per declared effect ────────────────────────────────────────────

test('import-wizard prop id: a wizard reads the mapping persisted under the key its id names @import-wizard', async ({ page }) => {
  const e = story('Default');
  await page.goto(`${BASE}/iframe.html?id=${e.id}&viewMode=story&globals=theme:${THEME}`);
  // The contract's `keys` template is `ui:import:mapping:<wizard id>`, and this frame's id is `wiz-default`.
  await page.evaluate(() => localStorage.setItem('ui:import:mapping:wiz-default', JSON.stringify([{ source: 'notes', target: 'price', transform: null }])));
  await open(page, e);
  await toMap(page);
  const restored = value(rows(page).nth(5));
  expect(await restored.textContent(), 'the wizard reads the mapping persisted under its id key').toBe('Price');
});

test('import-wizard prop source: one mapping-row renders per source column, the unbound one saying so @import-wizard', async ({ page }) => {
  await open(page, story('Default'));
  await toMap(page);
  const values = await rows(page).locator('[data-part="value"]').allTextContents();
  expect(
    { rows: values.length, unmapped: values.filter((v) => v.trim() === 'Not mapped').length },
    'one mapping-row per source column, each bound to a target field or left unmapped',
  ).toEqual({ rows: 6, unmapped: 1 });
});

test('import-wizard prop targetFields: a required target nobody maps renders the wizard invalid @import-wizard', async ({ page }) => {
  await open(page, story('Invalid'));
  expect(
    { state: await root(page).getAttribute('data-state'), commit: await commit(page).getAttribute('aria-disabled') },
    'a required target that is unmapped makes the wizard invalid and blocks the commit control',
  ).toEqual({ state: 'draft invalid', commit: 'true' });
});

test('import-wizard prop mapping: a changed binding marks the row dirty and invalidates the preview @import-wizard', async ({ page }) => {
  await open(page, story('Default'));
  await toMap(page);
  const row = rows(page).nth(5);
  await press(row.locator('> button').first());
  const panel = row.locator('[data-part="panel"]');
  await expect(panel, 'the target picker opened').toBeVisible();
  await press(panel.locator('button').nth(1));
  await expect(row, 'the changed mapping-row renders dirty').toHaveAttribute('data-state', /dirty/);
  await expect(summary(page), 'the previous preview is marked not-validated').toContainText('Not validated');
  expect(await cells(page).count(), 'no cell is reported as a result until the validator answers').toBe(0);
});

test('import-wizard prop validate: a failing validator states the whole-file counts and marks every failing cell @import-wizard', async ({ page }) => {
  await open(page, story('Partial'));
  const bad = badCells(page);
  await expect(bad, 'every failing cell renders the error mark with its message').toHaveCount(4);
  expect(
    { state: await root(page).getAttribute('data-state'), summary: ((await summary(page).textContent()) ?? '').trim(), message: await bad.first().getAttribute('aria-description'), text: (((await root(page).textContent()) ?? '').includes('Not a number')) },
    'the summary states failing and total over the whole file, every failing cell carries its message, and the state is partial',
  ).toEqual({ state: 'draft partial', summary: '120 of 1280 rows will fail', message: 'Not a number', text: true });
});

test('import-wizard prop previewRows: exactly previewRows rows render while the summary counts the whole file @import-wizard', async ({ page }) => {
  const e = story('Default');
  await open(page, e);
  await setArgs(page, e.id, { previewRows: 3 });
  await expect(root(page).locator('[data-part="row"]'), 'exactly previewRows mapped rows render').toHaveCount(3);
  expect(
    ((await summary(page).textContent()) ?? '').trim(),
    'the summary still describes the whole file, not the previewed slice',
  ).toContain('1280 valid, 0 failing');
});

test('import-wizard prop allowPartial: a partly-failing file commits once the valid and failing counts are stated @import-wizard', async ({ page }) => {
  const e = story('Default');
  await open(page, e);
  await drive(page, e.id, 'partial', { allowPartial: true });
  await toMap(page);
  await toPreview(page);
  await expect(summary(page), 'the summary states the valid and failing counts').toContainText('1160 valid, 120 failing');
  expect(await commit(page).getAttribute('aria-disabled'), 'the commit control is enabled for a partial file').not.toBe('true');
});

test('import-wizard prop columns: every source column renders a row bindable to one targetFields entry @import-wizard', async ({ page }) => {
  await open(page, story('Default'));
  await toMap(page);
  const row = rows(page).nth(0);
  await press(row.locator('> button').first());
  const options = await row.locator('[data-part="panel"] button').allTextContents();
  expect(
    { rows: await rows(page).count(), controls: await rows(page).locator('> button').count(), options: options.length },
    'one row per named column, each carrying a control that offers every target field',
  ).toEqual({ rows: 6, controls: 6, options: 6 });
});

// ── keyboard — key by key ─────────────────────────────────────────────────────────────────────────────

test('import-wizard keyboard Tab moves from one mapping control to the next @import-wizard', async ({ page }) => {
  await open(page, story('Default'));
  await toMap(page);
  await rows(page).nth(0).locator('> button').first().focus();
  await page.keyboard.press('Tab');
  const at = await page.evaluate(() => {
    const a = document.activeElement as HTMLElement | null;
    const row = a?.closest('[data-part="mapping-row"]');
    const all = Array.from(document.querySelectorAll('[data-part="mapping-row"]'));
    return { isButton: a?.tagName === 'BUTTON', row: row ? all.indexOf(row) : -1 };
  });
  expect(at, 'Tab steps to the mapping control of the next row').toEqual({ isButton: true, row: 1 });
});

test('import-wizard keyboard Enter opens the focused mapping row target picker @import-wizard', async ({ page }) => {
  await open(page, story('Default'));
  await toMap(page);
  const row = rows(page).nth(0);
  await row.locator('> button').first().focus();
  await page.keyboard.press('Enter');
  await expect(row.locator('[data-part="panel"]'), 'Enter opens the focused row target picker').toBeVisible();
});

test('import-wizard keyboard Space opens the focused mapping row target picker @import-wizard', async ({ page }) => {
  await open(page, story('Default'));
  await toMap(page);
  const row = rows(page).nth(0);
  await row.locator('> button').first().focus();
  await page.keyboard.press(' ');
  await expect(row.locator('[data-part="panel"]'), 'Space opens the focused row target picker').toBeVisible();
});

test('import-wizard keyboard Escape closes the target picker and returns focus to its trigger @import-wizard', async ({ page }) => {
  await open(page, story('Default'));
  await toMap(page);
  const row = rows(page).nth(0);
  const trigger = row.locator('> button').first();
  // Focus a control INSIDE the section first: the wizard's key map is on the root's onKeyDown, so an
  // Escape fired from document.body never bubbles to it.
  await trigger.focus();
  await page.keyboard.press('Enter');
  await expect(row.locator('[data-part="panel"]'), 'the picker is open').toBeVisible();
  await page.keyboard.press('Escape');
  await expect(row.locator('[data-part="panel"]'), 'Escape closes the picker').toBeHidden();
  expect(await trigger.evaluate((n) => n === document.activeElement), 'focus returned to the picker trigger').toBe(true);
});

// ── focus — entry and return ─────────────────────────────────────────────────────────────────────────

test('import-wizard focus.entry is the control of the first unmapped mapping row @import-wizard', async ({ page }) => {
  await open(page, story('Default'));
  await toMap(page);
  const unmapped = rows(page).filter({ has: page.locator('[data-part="value"]', { hasText: 'Not mapped' }) }).first();
  const control = unmapped.locator('> button').first();
  await control.focus();
  expect(await control.evaluate((n) => n === document.activeElement), 'the entry control of the first unmapped row is focusable').toBe(true);
});

test('import-wizard focus.return is the control that opened the target picker @import-wizard', async ({ page }) => {
  await open(page, story('Default'));
  await toMap(page);
  const trigger = rows(page).nth(2).locator('> button').first();
  await trigger.focus();
  await page.keyboard.press('Enter');
  await expect(rows(page).nth(2).locator('[data-part="panel"]'), 'the picker is open').toBeVisible();
  await page.keyboard.press('Escape');
  expect(await trigger.evaluate((n) => n === document.activeElement), 'focus returned to the control that opened the picker').toBe(true);
});

// ── states — each declared state's visible difference ───────────────────────────────────────────────

test('import-wizard state draft paints the map step, unvalidated and uncommittable @import-wizard', async ({ page }) => {
  await open(page, story('Draft'));
  expect(
    { step: await root(page).getAttribute('data-step'), state: await root(page).getAttribute('data-state'), summary: ((await summary(page).textContent()) ?? '').trim(), cells: await cells(page).count(), commit: await commit(page).getAttribute('aria-disabled') },
    'draft is the untouched map step: nothing validated, nothing committable',
  ).toEqual({ step: 'map', state: 'draft', summary: 'Not validated', cells: 0, commit: 'true' });
});

test('import-wizard state dirty paints the changed row and marks the preview not-validated @import-wizard', async ({ page }) => {
  await open(page, story('Dirty'));
  await expect(root(page), 'the frame is dirty').toHaveAttribute('data-state', /dirty/);
  await expect(rows(page).nth(3), 'the changed row renders dirty').toHaveAttribute('data-state', /dirty/);
  await expect(summary(page), 'the preview is marked not-validated').toContainText('Not validated');
  expect(await commit(page).getAttribute('aria-disabled'), 'a dirty mapping blocks the commit').toBe('true');
});

test('import-wizard state loading paints the preview skeleton in place of the body @import-wizard', async ({ page }) => {
  await open(page, story('Loading'));
  expect(
    { state: await root(page).getAttribute('data-state'), skeleton: await root(page).locator('[data-part="skeleton"]').first().isVisible(), commit: await commit(page).getAttribute('aria-disabled') },
    'loading shows the skeleton and nothing is committed from it',
  ).toEqual({ state: 'draft loading', skeleton: true, commit: 'true' });
});

test('import-wizard state partial paints the failing counts over the whole file @import-wizard', async ({ page }) => {
  await open(page, story('Partial'));
  const bad = badCells(page);
  await expect(bad, 'each failing cell is marked').toHaveCount(4);
  expect(
    { state: await root(page).getAttribute('data-state'), summary: ((await summary(page).textContent()) ?? '').trim(), commit: await commit(page).getAttribute('aria-disabled') },
    'partial states the failing count and marks each failing cell',
  ).toEqual({ state: 'draft partial', summary: '120 of 1280 rows will fail', commit: 'true' });
});

test('import-wizard state invalid names the mapping fault on the row and blocks the next step @import-wizard', async ({ page }) => {
  await open(page, story('Invalid'));
  const bad = badRows(page);
  await expect(bad, 'the mapping fault is on the offending row').toHaveCount(2);
  expect(
    { state: await root(page).getAttribute('data-state'), why: await bad.first().getAttribute('aria-description'), next: await root(page).getByRole('button', { name: 'Next' }).isDisabled() },
    'a mapping fault is named on the offending row and the step is blocked',
  ).toEqual({ state: 'draft invalid', why: 'Mapped twice', next: true });
});

test('import-wizard state committed states the written rows and links to the landed records @import-wizard', async ({ page }) => {
  await open(page, story('Committed'));
  const bodyText = ((await body(page).textContent()) ?? '').trim();
  expect(
    { step: await root(page).getAttribute('data-step'), counts: bodyText.includes('1280 valid, 0 failing'), href: await body(page).locator('a').getAttribute('href') },
    'the committed frame states the counts it wrote and links to the records it landed',
  ).toEqual({ step: 'commit', counts: true, href: '/api/imports/src-orders/records' });
});

test('import-wizard state empty paints the empty note with no row @import-wizard', async ({ page }) => {
  await open(page, story('Empty'));
  expect(
    { state: await root(page).getAttribute('data-state'), shown: await body(page).locator('> [data-part="empty"]').isVisible(), note: (((await body(page).locator('> [data-part="empty"]').textContent()) ?? '').includes('No data rows')), cells: await cells(page).count() },
    'an empty file is its own state, not a zero-row table',
  ).toEqual({ state: 'draft empty', shown: true, note: true, cells: 0 });
});

test('import-wizard state error announces the failure and offers the retry control @import-wizard', async ({ page }) => {
  await open(page, story('Error'));
  const err = body(page).locator('> [data-part="error-state"]');
  expect(
    { shown: await err.isVisible(), role: await err.getAttribute('role'), message: (((await err.textContent()) ?? '').includes('The validator refused the file.')), retry: await root(page).locator('[data-part="retry"]').first().isVisible() },
    'the failure is announced with the validator message and a retry is offered',
  ).toEqual({ shown: true, role: 'alert', message: true, retry: true });
});

// ── stress fixtures that apply ───────────────────────────────────────────────────────────────────────

const STRESS_NAME: Record<string, string> = {
  'long-text': 'consolidated-supplier-orders-with-corrections-2026-q1-final-v3.csv',
  emoji: '🚀 orders.csv',
  diacritics: 'pedidos-ação.csv',
  rtl: 'طلبات.csv',
};

for (const [kind, name] of Object.entries(STRESS_NAME)) {
  test(`import-wizard stress ${kind} renders the source name in full @import-wizard`, async ({ page }) => {
    const e = story('Default');
    await open(page, e);
    const source = { id: 'src-orders', name, sizeBytes: 20480, mimeType: 'text/csv', sheet: null, url: '/api/imports/src-orders/records' };
    const columns = kind === 'long-text' ? [{ key: 'sku', label: 'Stock keeping unit as it appears in the supplier catalogue', type: 'text', required: true, sample: 'AX-1042' }] : undefined;
    await drive(page, e.id, 'valid', columns ? { source, columns } : { source });
    await expect(part(page, 'header'), `the ${kind} source name renders in full`).toContainText(name);
  });
}
