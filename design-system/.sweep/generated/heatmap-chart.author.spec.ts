// Author spec for the "heatmap-chart" entry (§71). The generated heatmap-chart.spec.ts carries the generic
// layers (frame, text, sizing, contrast, motion, gestures, the whole story × theme × width matrix); THIS file
// adds what only the contract's prose can say — every props[].effect, the keyboard map key by key,
// focus.entry / focus.return, every declared state's visible difference, and the stress fixtures the fixture
// module ships. Every title carries `@heatmap-chart`, so `--grep @heatmap-chart` selects exactly this file.
//
// The matrix is ONE roving tab stop: the component keeps its own `focus {xi,yi}` cursor, the focused cell is
// the one tabindex=0, and the arrow handlers read that cursor, not the DOM. So a key test first puts focus
// where it wants it (the mount entry, or an explicit `.focus()` on the cell) and only then presses the key.
//
// The interactive-play stories are NOT opened here — every driven frame (loading, empty, error, selected,
// the diverging ramp, the pt-BR locale) is driven from a resting story through the preview channel, so an
// author assertion never races a play's own userEvent.
//
// `force_locale`'s "axis labels" half has no numeric axis to format: the axes carry CATEGORY names (Mon,
// W1), and every number this chart formats is drawn as an in-cell value label or a legend stop — both are
// asserted. The category-label clause is reported as not separately observable, not asserted.
import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { openStory, type Entry } from '../harness/story';
import { xLabels, yLabels, stressArgs } from '../../heatmap-chart/HeatmapChart.fixtures';

const BASE = process.env.SB_URL ?? 'http://127.0.0.1:6006';
const INDEX = JSON.parse(readFileSync(process.env.SB_INDEX ?? 'storybook-static/index.json', 'utf8'));
const contract = JSON.parse(readFileSync(new URL('../../contract.json', import.meta.url), 'utf8'));
const C = (contract as any).components.find((k: any) => k.id === 'heatmap-chart');
const THEME = 'light';

const STORIES: Entry[] = (Object.values(INDEX.entries) as Entry[])
  .filter((e) => e.type === 'story' && e.title.endsWith('/HeatmapChart'))
  .map((e) => ({ ...e, sizing: (C as any).sizing }));
const story = (name: string): Entry => {
  const e = STORIES.find((s) => s.name === name);
  if (!e) throw new Error(`the HeatmapChart group has no "${name}" story`);
  return e;
};

const DEFAULT = story('Default');
const DIVERGING = story('Diverging');
const LOCALE = story('Locale');

// ── locators, scoped to the chart's OWN parts ────────────────────────────────────────────────────────
const root = (page: Page) => page.locator('[data-ui="heatmap-chart"]').first();
const stateOf = (page: Page) => root(page).getAttribute('data-state');
const cells = (page: Page) => page.locator('[data-part="heat-cell"]');
const valueLabels = (page: Page) => page.locator('svg text[data-part="label"]');
const legendText = (page: Page) => page.locator('[data-ui="legend"]').first().textContent();
const legendStops = (page: Page) => page.locator('[data-ui="legend"] [data-part="item"]');
const summaryText = (page: Page) => page.locator('[data-part="summary"]').first().textContent();
const body = (page: Page) => page.locator('[data-part="body"]').first();
/** The index of the focused heat-cell in DOM (row-major) order, or null when focus is outside the matrix. */
const focusedIndex = (page: Page) =>
  page.evaluate(() => {
    const list = Array.from(document.querySelectorAll('[data-part="heat-cell"]'));
    const i = list.indexOf(document.activeElement as Element);
    return i < 0 ? null : i;
  });

/**
 * Open an entry and freeze animation/transition. `openStory`'s one flaky gate is the `data-theme`
 * assertion: under the sweep's 16 workers against a single dev server the theme decorator lags its bound
 * (the sibling specs flake the same way, so it is the server, not this file). The frame itself is
 * deterministic, so a bounded re-open is enough; the assertions that follow are never retried.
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
}

/** Merge args into the story's live args in-page and wait for the re-render. */
async function drive(page: Page, storyId: string, args: Record<string, unknown>) {
  await page.evaluate(({ storyId, args }) => new Promise<void>((done) => {
    const ch = (window as any).__STORYBOOK_ADDONS_CHANNEL__;
    ch.once('storyRendered', () => requestAnimationFrame(() => { const R = (window as any).__STORYBOOK_PREVIEW__?.currentRender; const P = ['loading', 'beforeEach', 'rendering', 'playing', 'afterEach']; const w = () => { const ph = R?.phase; if (typeof ph === 'string' && !P.includes(ph)) done(); else setTimeout(w, 50); }; w(); }));
    ch.emit('updateStoryArgs', { storyId, updatedArgs: args });
  }), { storyId, args });
}

// ── props[].effect — one exact expect per declared effect ────────────────────────────────────────────

// data: "when data is empty -> the body renders the §19 empty state in place of the matrix".
test('heatmap-chart prop data empty renders the §19 empty state in place of the matrix @heatmap-chart', async ({ page }) => {
  await open(page, DEFAULT);
  await expect.poll(() => cells(page).count(), { message: 'the resting matrix draws its cells' }).toBe(20);
  await drive(page, DEFAULT.id, { data: [] });
  await expect(page.locator('[data-part="body"] [data-ui="empty-state"]'), 'the composed §19 empty state stands in').toBeVisible();
  expect(await cells(page).count(), 'and the matrix it replaces is gone').toBe(0);
});

// xLabels: "when xLabels is set -> each column-header label is associated with its heat-cell column".
test('heatmap-chart prop xLabels associates each column header with its heat-cell column @heatmap-chart', async ({ page }) => {
  await open(page, DEFAULT);
  await expect.poll(() => cells(page).count(), { message: 'the matrix draws' }).toBe(20);
  // The second axis group is the column headers; the first is the row labels.
  const headers = (await page.locator('g[data-part="axis"]').nth(1).locator('text[data-part="label"]').allTextContents()).map((t) => t.trim());
  // Every first-row cell names the column header it sits under.
  const row0 = await cells(page).evaluateAll((rs, labels) =>
    rs.slice(0, (labels as string[]).length).map((r, i) => (r.getAttribute('aria-label') ?? '').includes((labels as string[])[i])), xLabels);
  expect([headers, row0.every(Boolean)], 'the headers are the xLabels in column order, and each cell of a column names that header').toEqual([xLabels, true]);
});

// yLabels: "when yLabels is set -> each row label is associated with its heat-cell row".
test('heatmap-chart prop yLabels associates each row label with its heat-cell row @heatmap-chart', async ({ page }) => {
  await open(page, DEFAULT);
  await expect.poll(() => cells(page).count(), { message: 'the matrix draws' }).toBe(20);
  const rowLabels = (await page.locator('g[data-part="axis"]').nth(0).locator('text[data-part="label"]').allTextContents()).map((t) => t.trim());
  // The first cell of every row (row-major: index row*columns) names the row label it sits in.
  const cols = xLabels.length;
  const firstOfRow = await cells(page).evaluateAll((rs, { labels, cols }) =>
    (labels as string[]).map((y, j) => (rs[j * (cols as number)]?.getAttribute('aria-label') ?? '').includes(y)), { labels: yLabels, cols });
  expect([rowLabels, firstOfRow.every(Boolean)], 'the row labels are the yLabels in row order, and each cell of a row names that label').toEqual([yLabels, true]);
});

// scale: "when scale=diverging -> the legend centres on a stated midpoint and cells below and above it ramp in opposite directions".
test('heatmap-chart prop scale=diverging centres the legend on the midpoint and ramps both ends @heatmap-chart', async ({ page }) => {
  await open(page, DIVERGING);
  await expect.poll(() => cells(page).count(), { message: 'the diverging matrix draws' }).toBe(20);
  // divergingData straddles the midpoint 3 (min -15, max 21); the middle stop is that midpoint.
  const stops = (await legendStops(page).allTextContents()).map((s) => s.trim());
  const low = await page.locator('[data-part="heat-cell"][aria-label*=": -15"]').first().getAttribute('fill');
  const high = await page.locator('[data-part="heat-cell"][aria-label*=": 21"]').first().getAttribute('fill');
  expect({ stopCount: stops.length, midpoint: stops[1], low, high },
    'the middle stop is the stated midpoint, and the lowest and highest cells ramp to opposite ends')
    .toEqual({ stopCount: 3, midpoint: '3', low: 'var(--color-chart-series-1)', high: 'var(--color-chart-series-4)' });
});

// summary: "when summary is set -> the chart's accessible description carries that text, including the peak cells by label".
test('heatmap-chart prop summary names the accessible description with the peak cells @heatmap-chart', async ({ page }) => {
  await open(page, DEFAULT);
  const summary = 'Widgets shipped per weekday, four weeks.';
  await drive(page, DEFAULT.id, { summary });
  const text = (await summaryText(page)) ?? '';
  const id = await page.locator('[data-part="summary"]').first().getAttribute('id');
  expect({
    carries: text.includes(summary),
    peaks: /Peak cells/.test(text),
    peak: text.includes('W4 / Tue'),
    labelled: await body(page).getAttribute('aria-labelledby'),
  }, 'the summary part carries the text and the peak cells by label, and the body is named by it')
    .toEqual({ carries: true, peaks: true, peak: true, labelled: id });
});

// force_locale: "when force_locale='pt-BR' -> axis labels, cell values and legend stops use the pt-BR number format".
test('heatmap-chart prop force_locale=pt-BR formats cell values and legend stops in pt-BR @heatmap-chart', async ({ page }) => {
  await open(page, LOCALE);
  await expect.poll(() => cells(page).count(), { message: 'the locale matrix draws' }).toBe(20);
  // Values are left unformatted so the prop alone decides the digits: 12000 -> '12.000', 6000 -> '6.000'.
  const labels = (await valueLabels(page).allTextContents()).map((s) => s.trim());
  expect({ cell: labels.includes('12.000'), legend: ((await legendText(page)) ?? '').includes('6.000') },
    'the in-cell value and the legend stop both take the pt-BR grouping').toEqual({ cell: true, legend: true });
});

// ── keyboard — key by key ─────────────────────────────────────────────────────────────────────────────

test('heatmap-chart keyboard ArrowRight moves focus to the next heat-cell on the row @heatmap-chart', async ({ page }) => {
  await open(page, DEFAULT);
  await expect.poll(() => focusedIndex(page), { message: 'the entry cell takes focus' }).toBe(0);
  await page.keyboard.press('ArrowRight');
  await expect.poll(() => focusedIndex(page), { message: 'focus stepped one column along the row' }).toBe(1);
});

test('heatmap-chart keyboard ArrowLeft moves focus to the previous heat-cell on the row @heatmap-chart', async ({ page }) => {
  await open(page, DEFAULT);
  await cells(page).nth(1).focus();
  await expect.poll(() => focusedIndex(page)).toBe(1);
  await page.keyboard.press('ArrowLeft');
  await expect.poll(() => focusedIndex(page), { message: 'focus stepped one column back' }).toBe(0);
});

test('heatmap-chart keyboard ArrowDown moves focus to the heat-cell below @heatmap-chart', async ({ page }) => {
  await open(page, DEFAULT);
  await cells(page).nth(0).focus();
  await expect.poll(() => focusedIndex(page)).toBe(0);
  await page.keyboard.press('ArrowDown');
  await expect.poll(() => focusedIndex(page), { message: 'focus moved to the cell one row down, same column' }).toBe(5);
});

test('heatmap-chart keyboard ArrowUp moves focus to the heat-cell above @heatmap-chart', async ({ page }) => {
  await open(page, DEFAULT);
  await cells(page).nth(5).focus();
  await expect.poll(() => focusedIndex(page)).toBe(5);
  await page.keyboard.press('ArrowUp');
  await expect.poll(() => focusedIndex(page), { message: 'focus moved to the cell one row up, same column' }).toBe(0);
});

test('heatmap-chart keyboard Enter selects the focused heat-cell @heatmap-chart', async ({ page }) => {
  await open(page, DEFAULT);
  await cells(page).nth(1).focus();
  await expect.poll(() => focusedIndex(page)).toBe(1);
  await page.keyboard.press('Enter');
  await expect(cells(page).nth(1), 'the focused cell is the one selected').toHaveAttribute('data-state', 'selected');
});

test('heatmap-chart keyboard Space selects the focused heat-cell @heatmap-chart', async ({ page }) => {
  await open(page, DEFAULT);
  await cells(page).nth(2).focus();
  await expect.poll(() => focusedIndex(page)).toBe(2);
  await page.keyboard.press('Space');
  await expect(cells(page).nth(2), 'the focused cell is the one selected').toHaveAttribute('data-state', 'selected');
});

// ── focus — entry and return ──────────────────────────────────────────────────────────────────────────

// focus.entry: "the first heat-cell on mount".
test('heatmap-chart focus entry is the first heat-cell on mount @heatmap-chart', async ({ page }) => {
  await open(page, DEFAULT);
  await expect.poll(() => focusedIndex(page), { message: 'the mount effect lands focus on the first cell' }).toBe(0);
  await expect(cells(page).first(), 'and it carries the roving tab stop').toHaveAttribute('tabindex', '0');
});

// focus.return: "the heat-cell that was selected when focus left the chart".
test('heatmap-chart focus.return returns to the heat-cell selected when focus left @heatmap-chart', async ({ page }) => {
  await open(page, DEFAULT);
  await expect.poll(() => focusedIndex(page)).toBe(0);
  await page.keyboard.press('ArrowRight'); // index 1
  await page.keyboard.press('ArrowDown');  // index 6 (W2 / Tue)
  await page.keyboard.press('Enter');      // selects it
  await expect(cells(page).nth(6)).toHaveAttribute('data-state', 'selected');
  // Focus leaves the matrix for the chart's own control (the roving tabindex moves the tab stop, so the
  // next Tab lands on the "Show as table" button, not the next cell).
  await page.keyboard.press('Tab');
  expect(await focusedIndex(page), 'focus left the matrix').toBeNull();
  // Returning into the matrix lands on the heat-cell that was selected when focus left.
  await page.keyboard.press('Shift+Tab');
  await expect.poll(() => focusedIndex(page), { message: 'focus returns to the selected cell, the matrix tab stop' }).toBe(6);
});

// ── states — each declared state's visible difference ─────────────────────────────────────────────────

test('heatmap-chart state loading replaces the matrix with the skeleton @heatmap-chart', async ({ page }) => {
  await open(page, DEFAULT);
  await expect.poll(() => cells(page).count(), { message: 'the resting frame draws the matrix' }).toBe(20);
  await drive(page, DEFAULT.id, { loading: true });
  await expect.poll(() => stateOf(page), { message: 'the in-flight frame is loading' }).toContain('loading');
  expect(await root(page).getAttribute('aria-busy'), 'and it is announced busy').toBe('true');
  expect(await cells(page).count(), 'no cell survives the loading frame').toBe(0);
  expect(await page.locator('[data-part="body"] [data-ui="skeleton"]').count(), 'the skeleton stands where the matrix was').toBeGreaterThan(0);
});

test('heatmap-chart state empty replaces the matrix with the empty state @heatmap-chart', async ({ page }) => {
  await open(page, DEFAULT);
  await expect.poll(() => cells(page).count(), { message: 'the resting frame draws the matrix' }).toBe(20);
  await drive(page, DEFAULT.id, { data: [] });
  await expect.poll(() => stateOf(page), { message: 'a matrix with no cells is the empty state' }).toContain('empty');
  await expect(page.locator('[data-part="body"] [data-ui="empty-state"]'), 'the empty state is the one showing').toBeVisible();
  expect(await cells(page).count(), 'and the matrix gives way to it').toBe(0);
});

test('heatmap-chart state error replaces the matrix with the error state @heatmap-chart', async ({ page }) => {
  await open(page, DEFAULT);
  await expect.poll(() => cells(page).count(), { message: 'the resting frame draws the matrix' }).toBe(20);
  await drive(page, DEFAULT.id, { error: 'Could not load the matrix.' });
  await expect.poll(() => stateOf(page), { message: 'a failed matrix is the error state' }).toContain('error');
  await expect(page.locator('[data-part="body"] [data-ui="error-state"]'), 'the error state is the one showing').toBeVisible();
  expect(await cells(page).count(), 'and the matrix gives way to it').toBe(0);
});

test('heatmap-chart state selected traces the cell and reveals its readout @heatmap-chart', async ({ page }) => {
  await open(page, DEFAULT);
  expect((await stateOf(page)) ?? '', 'nothing is selected at rest').not.toContain('selected');
  expect(await page.locator('[data-part="series"]').count(), 'and no readout is drawn').toBe(0);
  await cells(page).nth(0).focus();
  await page.keyboard.press('Enter');
  await expect.poll(() => stateOf(page), { message: 'the activation selects the cell' }).toContain('selected');
  await expect(cells(page).nth(0), 'the chosen cell traces itself').toHaveAttribute('data-state', 'selected');
  await expect(page.locator('[data-part="series"]'), 'and its readout appears').toBeVisible();
});

// ── stress fixtures that apply (HeatmapChart.fixtures.ts ships `stressArgs`) ─────────────────────────
// The contract's per-prop lists are: data [empty, one, many, huge-number]; xLabels / yLabels [empty, one,
// many, long-text, emoji, diacritics, rtl]; summary [long-text, emoji, diacritics, rtl]. The fixture module
// ships one, many, huge-number and the four summary strings; it ships NO xLabels / yLabels variant, so those
// label stress shapes have no fixture behind them and are reported as not assertable.

test('heatmap-chart stress data one draws a single heat-cell @heatmap-chart', async ({ page }) => {
  await open(page, DEFAULT);
  await drive(page, DEFAULT.id, { data: stressArgs.one.data, xLabels: stressArgs.one.xLabels, yLabels: stressArgs.one.yLabels });
  await expect.poll(() => cells(page).count(), { message: 'a one-pair dataset draws its one cell' }).toBe(1);
});

test('heatmap-chart stress data many draws every cell the wide matrix carries @heatmap-chart', async ({ page }) => {
  await open(page, DEFAULT);
  await drive(page, DEFAULT.id, { data: stressArgs.many.data, xLabels: stressArgs.many.xLabels, yLabels: stressArgs.many.yLabels });
  // 24 columns × 7 rows.
  await expect.poll(() => cells(page).count(), { message: 'a 24×7 matrix draws a cell per pair' }).toBe(168);
});

test('heatmap-chart stress data huge-number formats the value labels with grouping @heatmap-chart', async ({ page }) => {
  await open(page, DEFAULT);
  await drive(page, DEFAULT.id, { data: stressArgs['huge-number'].data });
  const labels = (await valueLabels(page).allTextContents()).map((s) => s.trim());
  expect(labels.includes('12,000,000'), `the million-scale value is grouped, never truncated (${labels.slice(0, 3).join(' | ')})`).toBe(true);
});

for (const kind of ['long-text', 'emoji', 'diacritics', 'rtl'] as const) {
  test(`heatmap-chart stress summary ${kind} renders the string through the description @heatmap-chart`, async ({ page }) => {
    await open(page, DEFAULT);
    const summary = stressArgs[kind].summary as string;
    await drive(page, DEFAULT.id, { summary });
    expect(await summaryText(page), `the ${kind} summary reaches the accessible description, uncut`).toContain(summary);
  });
}
