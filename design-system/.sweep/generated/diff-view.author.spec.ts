// Author spec for the "diff-view" entry (§46). The generated diff-view.spec.ts carries the generic
// layers (frame, text, sizing, contrast, motion, gestures); THIS file adds what only the contract's
// prose can say -- each props[].effect, the keyboard map, focus.entry/focus.return, the declared
// states' visible difference and the stress fixtures. Every title carries `@diff-view`, so
// `--grep @diff-view` selects exactly this file.
//
// Storybook has NO actions addon (`features.actions:false`), so a routed event is observed by
// installing the callback as an argument: `updateStoryArgs` is emitted on the preview channel
// IN-PAGE, so a function built here survives and fires when the component activates it.
import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { openStory, type Entry } from '../harness/story';
import { stressArgs } from '../../diff-view/DiffView.fixtures';

const BASE = process.env.SB_URL ?? 'http://127.0.0.1:6006';
const INDEX = JSON.parse(readFileSync(process.env.SB_INDEX ?? 'storybook-static/index.json', 'utf8'));
const THEME = 'light';

// The one shared Storybook is loaded by every concurrent worker run, so a story occasionally lands before
// its preview is ready -- a LOAD race in the harness, never an assertion. Playwright's own retry gives each
// attempt a fresh page and a fresh timeout, which the in-test loop below cannot (it shares one budget).
test.describe.configure({ retries: 2 });

const STORIES: Entry[] = (Object.values(INDEX.entries) as Entry[])
  .filter((e) => e.type === 'story' && e.title.endsWith('/DiffView'));
const story = (name: string): Entry => {
  const e = STORIES.find((s) => s.name === name);
  if (!e) throw new Error(`the DiffView group has no "${name}" story`);
  return e;
};

const DEFAULT = story('Default');
const CHANGED = story('Changed');
const READ_ONLY = story('Read Only');

/** Open one entry, retrying the navigation once: the shared Storybook is loaded by every concurrent run
 *  (measured: 250+ live test workers), so a navigation can land before the preview applies its theme. */
async function open(page: Page, e: Entry, theme = THEME) {
  let last: unknown;
  for (let i = 0; i < 2; i++) {
    try { return await openStory(page, BASE, e, theme); } catch (err) { last = err; }
  }
  throw last;
}

const r = (page: Page) => page.locator('[data-ui="diff-view"]');
// The owned parts (indicator, toolbar, empty, error) are DIRECT children of the section. A bare
// `[data-part="indicator"]` also matches every composed primitive's own indicator (SegmentedControl's
// radios, Button's), so the scoped lookup is the direct-child combinator -- the same distinction
// `ownPart` (core/_kit/visual) draws.
const part = (page: Page, name: string) => r(page).locator(`> [data-part="${name}"]`);
const skeleton = (page: Page) => r(page).locator('[data-part="skeleton"]').first();
const linesIn = (page: Page, state?: string) =>
  r(page).locator(`[data-part="diff-line"]${state ? `[data-state="${state}"]` : ''}`);
const gaps = (page: Page) => r(page).locator('[data-part="control"][aria-expanded]');
const decisionControls = (page: Page) => r(page).locator('[data-part="diff-line"] button[data-part="control"]');

/** Drive args at runtime, installing the named callbacks as in-page functions so an activation's
 *  routed event is observable without the actions addon. Waits for the re-render before returning. */
async function drive(page: Page, storyId: string, args: Record<string, unknown>, handlers: string[] = []) {
  await page.evaluate(({ storyId, args, handlers }) => new Promise<void>((done) => {
    const w = window as any;
    w.__diffCalls = [];
    const next: Record<string, unknown> = { ...args };
    for (const h of handlers) next[h] = (...a: unknown[]) => w.__diffCalls.push({ name: h, args: a });
    const ch = w.__STORYBOOK_ADDONS_CHANNEL__;
    ch.once('storyRendered', () => requestAnimationFrame(() => { const R = (window as any).__STORYBOOK_PREVIEW__?.currentRender; const P = ['loading', 'beforeEach', 'rendering', 'playing', 'afterEach']; const w = () => { const ph = R?.phase; if (typeof ph === 'string' && !P.includes(ph)) done(); else setTimeout(w, 50); }; w(); }));
    ch.emit('updateStoryArgs', { storyId, updatedArgs: next });
  }), { storyId, args, handlers });
}
const calls = (page: Page) => page.evaluate(() => (window as any).__diffCalls as { name: string; args: unknown[] }[]);

/** The composed §15 mode switch -- the only channel that changes the persisted mode at runtime. */
async function setMode(page: Page, label: 'Inline' | 'Side by side') {
  const radio = r(page).locator('[data-ui="segmented-control"] [role="radio"]').filter({ hasText: label }).first();
  await radio.click();
  await expect(r(page), `the frame became ${label}`).toHaveAttribute('data-mode', label === 'Inline' ? 'inline' : 'side-by-side');
}
const activeInfo = (page: Page) => page.evaluate(() => {
  const a = document.activeElement as HTMLElement | null;
  return { part: a?.getAttribute('data-part') ?? null, line: a?.closest('[data-part="diff-line"]')?.getAttribute('data-line-id') ?? null };
});
const stored = (page: Page, key: string) => page.evaluate((k) => {
  const raw = window.localStorage.getItem(k);
  return raw === null ? null : (JSON.parse(raw) as unknown);
}, key);

// ── props[].effect — one exact expect per declared effect ────────────────────────────────────────────

test('diff-view prop id: two views sharing the id read and write the same persisted mode @diff-view', async ({ page }) => {
  await open(page, DEFAULT);
  await setMode(page, 'Side by side');
  expect(await stored(page, 'ui:diff:mode:diff-default'), 'the shared id writes the shared mode key').toBe('side-by-side');
  // The same id reads that key back on a fresh mount, so two views under one id converge.
  await open(page, DEFAULT);
  expect(await r(page).getAttribute('data-mode'), 'the shared id reads the shared mode key back').toBe('side-by-side');
});

test('diff-view prop before: a currentVersion past after renders the stale ribbon above the toolbar @diff-view', async ({ page }) => {
  await open(page, DEFAULT);
  await drive(page, DEFAULT.id, { currentVersion: 'v14' });
  const ribbon = part(page, 'indicator');
  const rb = await ribbon.boundingBox();
  const tb = await part(page, 'toolbar').boundingBox();
  expect(
    { words: (await ribbon.textContent())?.trim(), above: (rb?.y ?? 0) < (tb?.y ?? 0) },
    'the stale ribbon renders above the toolbar with the words Out of date',
  ).toEqual({ words: 'Out of date', above: true });
});

test('diff-view prop after: after being the current version leaves the stale ribbon absent @diff-view', async ({ page }) => {
  await open(page, DEFAULT);
  expect(
    await part(page, 'indicator').isVisible(),
    'no stale ribbon when after is the record current version',
  ).toBe(false);
});

test('diff-view prop changes: an unchanged run renders as context and collapses into one counted expander @diff-view', async ({ page }) => {
  await open(page, DEFAULT);
  const context = await linesIn(page, 'unchanged').count();
  const labels = (await gaps(page).allTextContents()).map((s) => s.trim());
  expect(
    { context: context > 0, expanders: labels.length, label: labels[0], hideGlyph: await linesIn(page, 'unchanged').first().locator('[data-part="marker"]').textContent() },
    'the unchanged run renders as context and a long run collapses into one expander stating the count',
  ).toEqual({ context: true, expanders: 1, label: '5 unchanged lines', hideGlyph: '' });
});

test('diff-view prop mode: side-by-side draws two diff-field parts, before left of after, on one row @diff-view', async ({ page }) => {
  await open(page, DEFAULT);
  await setMode(page, 'Side by side');
  const fields = linesIn(page, 'changed').first().locator('[data-part="diff-field"]');
  const sides = await fields.evaluateAll((els) => els.map((e) => e.getAttribute('data-side')));
  const boxes = await fields.evaluateAll((els) => els.map((e) => {
    const b = e.getBoundingClientRect();
    return { left: b.left, top: b.top };
  }));
  expect(
    { sides, ordered: (boxes[0]?.left ?? 0) < (boxes[1]?.left ?? 0), aligned: Math.abs((boxes[0]?.top ?? 0) - (boxes[1]?.top ?? 0)) <= 2 },
    'each changed line draws two diff-field parts, before on the left and after on the right, aligned row by row',
  ).toEqual({ sides: ['before', 'after'], ordered: true, aligned: true });
});

test('diff-view prop contextLines: a run longer than the context collapses into one counted expander @diff-view', async ({ page }) => {
  await open(page, DEFAULT);
  await drive(page, DEFAULT.id, { contextLines: 0 });
  const labels = (await gaps(page).allTextContents()).map((s) => s.trim());
  expect(
    { count: labels.length, allCounted: labels.every((l) => /^\d+ unchanged lines$/.test(l)), first: labels[0] },
    'each unchanged run longer than contextLines collapses into one expander stating how many lines are hidden',
  ).toEqual({ count: 2, allCounted: true, first: '8 unchanged lines' });
});

test('diff-view prop allowDecision: every change carries accept and reject and exposes the decision field @diff-view', async ({ page }) => {
  await open(page, DEFAULT);
  const rows = await linesIn(page).evaluateAll((els) => els.map((e) => ({
    state: e.getAttribute('data-state'),
    controls: Array.from(e.querySelectorAll('button[data-part="control"]')).map((b) => (b.textContent ?? '').trim()),
  })));
  const decidable = rows.filter((x) => x.state !== 'unchanged');
  const everyTwo = decidable.length > 0 && decidable.every((x) => x.controls.length === 2 && x.controls.includes('Accept') && x.controls.includes('Reject'));
  const first = linesIn(page, 'changed').first();
  await first.getByRole('button', { name: 'Accept' }).click();
  expect(
    { everyTwo, decision: await first.getAttribute('data-decision') },
    'every added, removed or changed line renders accept and reject and exposes its decision field',
  ).toEqual({ everyTwo: true, decision: 'accepted' });
});

test('diff-view prop wordLevel: the delta marks only the changed token spans inside a changed line @diff-view', async ({ page }) => {
  await open(page, DEFAULT);
  const line = linesIn(page, 'changed').first();
  const deltas = await line.locator('[data-part="delta"]').allTextContents();
  const values = await line.locator('[data-part="value"]').allTextContents();
  expect(
    { count: deltas.length, token: deltas[0], whole: deltas.length === 1 && values.some((v) => v.trim() === deltas[0]) },
    'the delta highlights only the changed token span, never the whole value',
  ).toEqual({ count: 1, token: '"USD"', whole: false });
});

test('diff-view prop loading: the body renders the skeleton at the declared line height and the toolbar stays @diff-view', async ({ page }) => {
  await open(page, DEFAULT);
  await drive(page, DEFAULT.id, { loading: true });
  const measured = await page.evaluate(() => {
    const root = document.querySelector('[data-ui="diff-view"]')!;
    const skeleton = root.querySelector('[data-part="skeleton"]') as HTMLElement;
    const want = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--component-diff-line-height'));
    return { want, h: skeleton.getBoundingClientRect().height };
  });
  expect(
    { token: measured.want > 0, banded: Math.abs(measured.h - measured.want) <= 1, toolbar: await part(page, 'toolbar').isVisible(), lines: await linesIn(page).count() },
    'the skeleton reserves the declared diff line height and the toolbar stays',
  ).toEqual({ token: true, banded: true, toolbar: true, lines: 0 });
});

test('diff-view prop error: the error part replaces the body with the message and a Retry control @diff-view', async ({ page }) => {
  await open(page, DEFAULT);
  await drive(page, DEFAULT.id, { error: 'Nothing to compare.' });
  const err = part(page, 'error');
  expect(
    { shown: await err.isVisible(), message: ((await err.textContent()) ?? '').includes('Nothing to compare.'), retry: ((await err.locator('button[data-part="control"]').textContent()) ?? '').trim(), lines: await linesIn(page).count() },
    'the error part replaces the body with the message and the retry control',
  ).toEqual({ shown: true, message: true, retry: 'Retry', lines: 0 });
});

test('diff-view prop currentVersion: a moved record shows the notice and disables every decision control @diff-view', async ({ page }) => {
  await open(page, DEFAULT);
  await drive(page, DEFAULT.id, { currentVersion: 'v14' });
  const disabled = await decisionControls(page).evaluateAll((els) => els.map((e) => (e as HTMLButtonElement).disabled));
  expect(
    { notice: ((await r(page).textContent()) ?? '').includes('Out of date'), controls: disabled.length, allDisabled: disabled.length > 0 && disabled.every(Boolean) },
    'the out-of-date notice renders and every decision control is disabled',
  ).toEqual({ notice: true, controls: 8, allDisabled: true });
});

test('diff-view prop narrow: the view renders inline only and the mode control is absent from the DOM @diff-view', async ({ page }) => {
  await open(page, DEFAULT);
  await setMode(page, 'Side by side');
  await drive(page, DEFAULT.id, { narrow: true });
  expect(
    { mode: await r(page).getAttribute('data-mode'), controls: await r(page).locator('[data-ui="segmented-control"]').count() },
    'narrow renders inline only and removes the mode control from the DOM',
  ).toEqual({ mode: 'inline', controls: 0 });
});

test('diff-view prop onRetry: the error frame offers exactly one control and activating it emits onRetry @diff-view', async ({ page }) => {
  await open(page, DEFAULT);
  await drive(page, DEFAULT.id, { error: 'Load failed.' }, ['onRetry']);
  const err = part(page, 'error');
  const retry = err.locator('button[data-part="control"]');
  const count = await retry.count();
  // The composed error_state's control carries an infinite ambient animation, so Playwright's stability
  // gate never clears; a real DOM click reaches the same handler.
  await retry.dispatchEvent('click');
  expect(
    { controls: count, emitted: (await calls(page)).map((c) => c.name) },
    'the error frame carries that one control and its activation emits onRetry',
  ).toEqual({ controls: 1, emitted: ['onRetry'] });
});

// ── keyboard — key by key ─────────────────────────────────────────────────────────────────────────────

test('diff-view keyboard ArrowDown moves to the next diff-line and lands on its decision control @diff-view', async ({ page }) => {
  await open(page, DEFAULT);
  await linesIn(page, 'changed').first().focus();
  await page.keyboard.press('ArrowDown');
  expect(await activeInfo(page), 'ArrowDown lands on the next line decision control').toEqual({ part: 'control', line: 'added-1' });
});

test('diff-view keyboard ArrowUp moves to the previous diff-line @diff-view', async ({ page }) => {
  await open(page, DEFAULT);
  await linesIn(page, 'added').first().focus();
  await page.keyboard.press('ArrowUp');
  expect(await activeInfo(page), 'ArrowUp lands on the previous line decision control').toEqual({ part: 'control', line: 'changed-1' });
});

test('diff-view keyboard Enter expands a collapsed run and collapses it again @diff-view', async ({ page }) => {
  await open(page, DEFAULT);
  const gap = gaps(page).first();
  await gap.focus();
  await page.keyboard.press('Enter');
  await expect(gap, 'Enter expands the collapsed run').toHaveAttribute('aria-expanded', 'true');
  await page.keyboard.press('Enter');
  await expect(gap, 'Enter collapses the expanded run').toHaveAttribute('aria-expanded', 'false');
});

test('diff-view keyboard Space toggles the focused change decision control @diff-view', async ({ page }) => {
  await open(page, DEFAULT);
  const line = linesIn(page, 'changed').first();
  await line.focus();
  await page.keyboard.press('Space');
  await expect(line, 'Space toggles the focused change decision control').toHaveAttribute('data-decision', 'accepted');
});

test('diff-view keyboard Tab steps through the decision controls in document order @diff-view', async ({ page }) => {
  await open(page, DEFAULT);
  await linesIn(page, 'changed').first().getByRole('button', { name: 'Accept' }).focus();
  await page.keyboard.press('Tab');
  const info = await page.evaluate(() => {
    const a = document.activeElement as HTMLElement | null;
    return { part: a?.getAttribute('data-part') ?? null, name: (a?.textContent ?? '').trim() };
  });
  expect(info, 'Tab moves to the next decision control in document order').toEqual({ part: 'control', name: 'Reject' });
});

// ── focus — entry and return ─────────────────────────────────────────────────────────────────────────

test('diff-view focus.entry with allowDecision is the first decision control @diff-view', async ({ page }) => {
  await open(page, CHANGED);
  const stop = r(page).locator('[data-part="diff-line"][tabindex="0"]');
  expect(
    { line: await stop.getAttribute('data-line-id'), controls: await stop.locator('[data-part="control"]').count() },
    'the entry is the first change line, where its decision control sits',
  ).toEqual({ line: 'changed-1', controls: 2 });
});

test('diff-view focus.entry without allowDecision is the first collapsed run expander @diff-view', async ({ page }) => {
  await open(page, READ_ONLY);
  const firstRow = await page.evaluate(() => {
    const root = document.querySelector('[data-ui="diff-view"]')!;
    const rows = root.querySelectorAll('[data-part="diff-line"], [data-part="control"][aria-expanded]');
    const f = rows[0] as HTMLElement | undefined;
    return f ? (f.getAttribute('aria-expanded') ?? 'not-a-gap') : 'empty';
  });
  expect(
    { firstRow, lineStops: await r(page).locator('[data-part="diff-line"][tabindex="0"]').count() },
    'the entry is the first collapsed run expander, and no line holds the tab stop',
  ).toEqual({ firstRow: 'false', lineStops: 0 });
});

test('diff-view focus.return is the decision control of the change that was decided @diff-view', async ({ page }) => {
  await open(page, DEFAULT);
  const accept = linesIn(page, 'changed').first().getByRole('button', { name: 'Accept' });
  await accept.focus();
  await page.keyboard.press('Space');
  expect(await activeInfo(page), 'focus returns to the decided change decision control').toEqual({ part: 'control', line: 'changed-1' });
});

// ── states — each declared state's visible difference ───────────────────────────────────────────────

test('diff-view state added paints a line marked with the plus glyph @diff-view', async ({ page }) => {
  await open(page, DEFAULT);
  const line = linesIn(page, 'added').first();
  expect(
    { lines: await linesIn(page, 'added').count(), glyph: ((await line.locator('[data-part="marker"]').first().textContent()) ?? '').includes('+') },
    'the added state draws a line whose gutter carries the plus glyph',
  ).toEqual({ lines: 1, glyph: true });
});

test('diff-view state removed paints a line marked with the minus glyph @diff-view', async ({ page }) => {
  await open(page, DEFAULT);
  const line = linesIn(page, 'removed').first();
  expect(
    { lines: await linesIn(page, 'removed').count(), glyph: ((await line.locator('[data-part="marker"]').first().textContent()) ?? '').includes('−') },
    'the removed state draws a line whose gutter carries the minus glyph',
  ).toEqual({ lines: 1, glyph: true });
});

test('diff-view state changed paints a line with a delta @diff-view', async ({ page }) => {
  await open(page, DEFAULT);
  const line = linesIn(page, 'changed').first();
  expect(
    { glyph: ((await line.locator('[data-part="marker"]').first().textContent()) ?? '').includes('~'), deltas: await line.locator('[data-part="delta"]').count() },
    'the changed state draws a line marked with the tilde and a highlighted delta',
  ).toEqual({ glyph: true, deltas: 1 });
});

test('diff-view state unchanged paints context with no glyph and no decision @diff-view', async ({ page }) => {
  await open(page, DEFAULT);
  const line = linesIn(page, 'unchanged').first();
  expect(
    { lines: await linesIn(page, 'unchanged').count(), glyph: ((await line.locator('[data-part="marker"]').textContent()) ?? '').trim(), controls: await line.locator('[data-part="control"]').count() },
    'context carries no glyph and no decision control',
  ).toEqual({ lines: 5, glyph: '', controls: 0 });
});

test('diff-view state collapsed paints a closed counted expander @diff-view', async ({ page }) => {
  await open(page, DEFAULT);
  const gap = gaps(page).first();
  expect(
    { expanded: await gap.getAttribute('aria-expanded'), label: ((await gap.textContent()) ?? '').trim() },
    'the collapsed state draws a closed expander stating the hidden count',
  ).toEqual({ expanded: 'false', label: '5 unchanged lines' });
});

test('diff-view state expanded paints an open expander and reveals the hidden lines @diff-view', async ({ page }) => {
  await open(page, DEFAULT);
  const before = await linesIn(page).count();
  const gap = gaps(page).first();
  await gap.focus();
  await page.keyboard.press('Enter');
  await expect(gap).toHaveAttribute('aria-expanded', 'true');
  expect(
    { grew: (await linesIn(page).count()) > before },
    'the expanded state reveals the lines the expander was hiding',
  ).toEqual({ grew: true });
});

test('diff-view state stale paints the ribbon and disables every decision @diff-view', async ({ page }) => {
  await open(page, DEFAULT);
  await drive(page, DEFAULT.id, { currentVersion: 'v14' });
  expect(
    { ribbon: await part(page, 'indicator').isVisible(), allDisabled: await decisionControls(page).evaluateAll((els) => els.length > 0 && els.every((e) => (e as HTMLButtonElement).disabled)) },
    'the stale state paints the ribbon and no decision can be taken',
  ).toEqual({ ribbon: true, allDisabled: true });
});

test('diff-view state loading paints the skeleton and keeps the toolbar @diff-view', async ({ page }) => {
  await open(page, DEFAULT);
  await drive(page, DEFAULT.id, { loading: true });
  expect(
    { skeleton: await skeleton(page).isVisible(), lines: await linesIn(page).count(), toolbar: await part(page, 'toolbar').isVisible() },
    'the loading state paints the skeleton in place of the body',
  ).toEqual({ skeleton: true, lines: 0, toolbar: true });
});

test('diff-view state empty paints the note and draws no line @diff-view', async ({ page }) => {
  await open(page, DEFAULT);
  await drive(page, DEFAULT.id, { changes: [] });
  const empty = part(page, 'empty');
  expect(
    { shown: await empty.isVisible(), note: ((await empty.textContent()) ?? '').includes('No changes'), lines: await linesIn(page).count() },
    'the empty state states it in words over an empty body',
  ).toEqual({ shown: true, note: true, lines: 0 });
});

test('diff-view state error paints the message and the retry control @diff-view', async ({ page }) => {
  await open(page, DEFAULT);
  await drive(page, DEFAULT.id, { error: 'Could not load the diff.' });
  const err = part(page, 'error');
  expect(
    { shown: await err.isVisible(), retry: await err.locator('button[data-part="control"]').count(), lines: await linesIn(page).count() },
    'the error state replaces the body with its message and one retry control',
  ).toEqual({ shown: true, retry: 1, lines: 0 });
});

// ── stress fixtures that apply ───────────────────────────────────────────────────────────────────────

const STRESS_TOKEN: Record<string, string> = {
  'long-text': 'reissued',
  emoji: 'pago',
  diacritics: 'alterações',
  rtl: 'مدفوع',
};

for (const [kind, args] of Object.entries(stressArgs)) {
  test(`diff-view stress ${kind} renders the value in full and marks the changed token @diff-view`, async ({ page }) => {
    await open(page, DEFAULT);
    await drive(page, DEFAULT.id, args);
    const line = linesIn(page, 'changed').first();
    expect(
      { text: (((await line.textContent()) ?? '').includes(STRESS_TOKEN[kind]!)), deltas: await line.locator('[data-part="delta"]').count() },
      `the ${kind} stress value renders in full and its changed token is marked`,
    ).toEqual({ text: true, deltas: 1 });
  });
}
