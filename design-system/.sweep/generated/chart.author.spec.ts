// Author spec for the "chart" entry (§24). The generated chart.spec.ts carries the generic layers
// (frame, text, sizing, contrast, motion, gestures); THIS file adds what only the contract's prose can
// say -- each props[].effect, the keyboard map, the declared states' visible difference and the stress
// fixtures. Every title carries `@chart`, so `--grep @chart` selects exactly this file.
//
// Storybook has NO actions addon (`features.actions:false`), so a routed callback is observed by
// installing it as an IN-PAGE argument: `updateStoryArgs` is emitted on the preview channel inside the
// page, so a function built here survives and fires when the component activates it.
import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { openStory, type Entry } from '../harness/story';
import { stateArgs, typeArgs, data as chartData, stressArgs } from '../../chart/Chart.fixtures';

const BASE = process.env.SB_URL ?? 'http://127.0.0.1:6006';
const INDEX = JSON.parse(readFileSync(process.env.SB_INDEX ?? 'storybook-static/index.json', 'utf8'));
const contract = JSON.parse(readFileSync(new URL('../../contract.json', import.meta.url), 'utf8'));
const C = (contract as any).components.find((k: any) => k.id === 'chart');
const THEME = 'light';

const STORIES: Entry[] = (Object.values(INDEX.entries) as Entry[])
  .filter((e) => e.type === 'story' && e.title.endsWith('/Chart'))
  .map((e) => ({ ...e, sizing: (C as any).sizing }));
const story = (name: string): Entry => {
  const e = STORIES.find((s) => s.name === name);
  if (!e) throw new Error(`the Chart group has no "${name}" story`);
  return e;
};

const DEFAULT = story('Default');
const RADIAL = story('Radial');

// ── helpers ──────────────────────────────────────────────────────────────────────────────────────────
const part = (page: Page, name: string) => page.locator(`[data-part="${name}"]`).first();
const isHidden = (page: Page, name: string) => part(page, name).evaluate((el) => el.hasAttribute('hidden'));
const stateOf = (page: Page) => page.locator('[data-part="root"]').first().getAttribute('data-state');
/** The PLOT -- the drawing that carries the role; `body` is the frame holding it and the readout/states. */
const plot = (page: Page) => page.locator('[data-part="body"] [role="img"], [data-part="body"] [role="progressbar"]').first();
const plotCount = (page: Page) => page.locator('[data-part="body"] [role="img"], [data-part="body"] [role="progressbar"]').count();
/** One layer per drawn series, whatever the drawing: line, bar or area. */
const seriesLayers = (page: Page) => page.locator('g.recharts-layer.recharts-line, g.recharts-layer.recharts-bar-rectangle, g.recharts-layer.recharts-area').count();
const legendItems = (page: Page) => page.locator('ul[data-ui="legend"] [data-part="item"]').count();
// recharts renders the axis LINE inside `.recharts-{x,y}Axis`, but the tick LABELS in a sibling
// `.recharts-{x,y}Axis-tick-labels`, so the labels are read there, not under the axis group.
const xTicks = (page: Page) => page.locator('.recharts-xAxis-tick-labels text').allTextContents();
const yTicks = (page: Page) => page.locator('.recharts-yAxis-tick-labels text').allTextContents();
const readoutSeries = (page: Page) => part(page, 'readout').getAttribute('data-series');
const rootBusy = (page: Page) => page.locator('[data-part="root"]').first().getAttribute('aria-busy');

/** Drive args at runtime, installing the named callbacks as in-page functions. Waits for the re-render. */
async function drive(page: Page, storyId: string, args: Record<string, unknown>, handlers: string[] = []) {
  await page.evaluate(({ storyId, args, handlers }) => new Promise<void>((done) => {
    const w = window as any;
    w.__chartCalls = [];
    const next: Record<string, unknown> = { ...args };
    for (const h of handlers) next[h] = (...a: unknown[]) => w.__chartCalls.push({ name: h, args: a });
    const ch = w.__STORYBOOK_ADDONS_CHANNEL__;
    ch.once('storyRendered', () => requestAnimationFrame(() => { const R = (window as any).__STORYBOOK_PREVIEW__?.currentRender; const P = ['loading', 'beforeEach', 'rendering', 'playing', 'afterEach']; const w = () => { const ph = R?.phase; if (typeof ph === 'string' && !P.includes(ph)) done(); else setTimeout(w, 50); }; w(); }));
    ch.emit('updateStoryArgs', { storyId, updatedArgs: next });
  }), { storyId, args, handlers });
}
const calls = (page: Page) => page.evaluate(() => (window as any).__chartCalls as { name: string; args: unknown[] }[]);
const pinState = async (page: Page) => { await expect.poll(() => stateOf(page), { message: 'the pin state settles' }).toContain('pinned'); };
const unpinState = async (page: Page) => { await expect.poll(async () => ((await stateOf(page)) ?? '')).not.toContain('pinned'); };

/** A two-series dataset, to prove a runtime `data` swap re-renders the series it names. */
const twoSeries = [
  { label: 'Q1', revenue: 100, cost: 60 },
  { label: 'Q2', revenue: 140, cost: 80 },
  { label: 'Q3', revenue: 120, cost: 70 },
];

// ── props[].effect — one exact expect per declared effect ────────────────────────────────────────────

test('chart prop type=radial exposes progressbar semantics with aria-valuenow @chart', async ({ page }) => {
  await openStory(page, BASE, RADIAL, THEME);
  await expect.poll(() => plotCount(page), { message: 'the gauge plot renders' }).toBe(1);
  expect(await plot(page).getAttribute('role'), 'the radial type is a progressbar, not a decorative image').toBe('progressbar');
  expect(await plot(page).getAttribute('aria-valuenow'), 'the gauge names the value it points at').toBe(String(typeArgs.radial.data[0].utilisation));
});

test('chart prop data changes render the series the dataset matches @chart', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await drive(page, DEFAULT.id, { data: twoSeries });
  await expect.poll(() => seriesLayers(page), { message: 'the swapped dataset draws its series' }).toBe(2);
  expect(await legendItems(page), 'the key holds one entry per series the dataset carries').toBe(2);
});

test('chart prop summary is set as the chart accessible description @chart', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  const summary = 'Revenue and cost per quarter, Q1 to Q3.';
  await drive(page, DEFAULT.id, { summary });
  const node = part(page, 'summary');
  expect(await node.textContent(), 'the summary part carries the text in full').toBe(summary);
  expect(await plot(page).getAttribute('aria-labelledby'), 'the plot is named by that summary').toBe(await node.getAttribute('id'));
});

test('chart prop force_locale=pt-BR formats the ticks in pt-BR @chart', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await drive(page, DEFAULT.id, { force_locale: 'pt-BR' });
  const ticks = await yTicks(page);
  expect(ticks.some((t) => /mil/.test(t)), `the pt-BR compact format reached the axis ticks (${ticks.join(' | ')})`).toBe(true);
});

test('chart prop narrow caps the drawn series at narrow.maxSeries @chart', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openStory(page, BASE, DEFAULT, THEME);
  // the Default args declare `narrow.maxSeries: 2`; the frame is at/below breakpoint.sm (640px).
  await expect.poll(() => seriesLayers(page), { message: 'the plot draws its capped series' }).toBe(2);
  expect(await legendItems(page), 'the key still holds every series, drawn or not').toBe(3);
  const xCount = (await xTicks(page)).length;
  expect(xCount, 'the x axis is thinned to the narrow tick budget').toBeLessThanOrEqual(stateArgs.default.narrow!.ticks! + 1);
});

test('chart prop narrow.touch=false removes the tabstop and takes no tap @chart', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openStory(page, BASE, DEFAULT, THEME);
  await drive(page, DEFAULT.id, { narrow: { maxSeries: 2, legend: 'toggle', ticks: 3, touch: false } });
  await expect.poll(() => seriesLayers(page), { message: 'the plot draws' }).toBe(2);
  expect(await plot(page).getAttribute('tabindex'), 'a non-touch narrow plot is not a tabstop').toBeNull();
  await page.locator('path.recharts-line-curve').first().click({ force: true });
  expect(await isHidden(page, 'readout'), 'a non-touch narrow plot takes no pin from a tap').toBe(true);
});

test('chart prop loading=true renders the loading frame and aria-busy @chart', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await drive(page, DEFAULT.id, { loading: true });
  await expect.poll(() => rootBusy(page), { message: 'a loading chart is busy' }).toBe('true');
  expect(await isHidden(page, 'indicator'), 'the loading indicator is the one showing').toBe(false);
  expect(await plotCount(page), 'the plot is replaced while loading').toBe(0);
});

test('chart prop error renders the error part in place of the plot @chart', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  const message = 'Could not load the chart.';
  await drive(page, DEFAULT.id, { error: message });
  await expect.poll(() => isHidden(page, 'error'), { message: 'the error part shows' }).toBe(false);
  expect((await part(page, 'error').textContent()) ?? '', 'the error part carries the message').toContain(message);
  expect(await plotCount(page), 'the plot is replaced by the error part').toBe(0);
});

test('chart prop onRetry renders the retry control in the error part @chart', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await drive(page, DEFAULT.id, { error: 'Could not load the chart.' }, ['onRetry']);
  await expect.poll(() => part(page, 'error').locator('button').count(), { message: 'the retry control renders' }).toBeGreaterThan(0);
  await part(page, 'error').locator('button').first().click({ force: true });
  expect((await calls(page)).map((c) => c.name), 'the retry control is wired to onRetry').toContain('onRetry');
});

// ── keyboard — key by key ─────────────────────────────────────────────────────────────────────────────

test('chart keyboard ArrowRight pins the next series @chart', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await expect.poll(() => seriesLayers(page), { message: 'the plot draws' }).toBeGreaterThan(0);
  await plot(page).focus();
  await page.keyboard.press('ArrowRight');
  await pinState(page);
  expect(await readoutSeries(page), 'ArrowRight pins the first series').toBe('created');
});

test('chart keyboard ArrowRight wraps at the end @chart', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await expect.poll(() => seriesLayers(page), { message: 'the plot draws' }).toBe(3);
  await plot(page).focus();
  for (let i = 0; i < 4; i++) await page.keyboard.press('ArrowRight');
  await pinState(page);
  expect(await readoutSeries(page), 'stepping past the last series wraps to the first').toBe('created');
});

test('chart keyboard ArrowDown pins the next series @chart', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await expect.poll(() => seriesLayers(page), { message: 'the plot draws' }).toBeGreaterThan(0);
  await plot(page).focus();
  await page.keyboard.press('ArrowDown');
  await pinState(page);
  expect(await readoutSeries(page), 'ArrowDown pins the first series').toBe('created');
});

test('chart keyboard ArrowLeft pins the previous series, wrapping at the start @chart', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await expect.poll(() => seriesLayers(page), { message: 'the plot draws' }).toBe(3);
  await plot(page).focus();
  await page.keyboard.press('ArrowRight');
  await pinState(page);
  await page.keyboard.press('ArrowLeft');
  await expect.poll(() => readoutSeries(page), { message: 'the previous step wraps' }).toBe('completed');
});

test('chart keyboard ArrowUp pins the previous series, wrapping at the start @chart', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await expect.poll(() => seriesLayers(page), { message: 'the plot draws' }).toBe(3);
  await plot(page).focus();
  await page.keyboard.press('ArrowRight');
  await pinState(page);
  await page.keyboard.press('ArrowUp');
  await expect.poll(() => readoutSeries(page), { message: 'the previous step wraps' }).toBe('completed');
});

test('chart keyboard Enter toggles the pin @chart', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await expect.poll(() => seriesLayers(page), { message: 'the plot draws' }).toBeGreaterThan(0);
  await plot(page).focus();
  await page.keyboard.press('Enter');
  await pinState(page);
  expect(await readoutSeries(page), 'Enter pins the selected series').toBe('created');
  await page.keyboard.press('Enter');
  await unpinState(page);
});

test('chart keyboard Space toggles the pin @chart', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await expect.poll(() => seriesLayers(page), { message: 'the plot draws' }).toBeGreaterThan(0);
  await plot(page).focus();
  await page.keyboard.press('Space');
  await pinState(page);
  expect(await readoutSeries(page), 'Space pins the selected series').toBe('created');
  await page.keyboard.press('Space');
  await unpinState(page);
});

test('chart keyboard Escape releases the pin @chart', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await expect.poll(() => seriesLayers(page), { message: 'the plot draws' }).toBeGreaterThan(0);
  await plot(page).focus();
  await page.keyboard.press('ArrowRight');
  await pinState(page);
  await page.keyboard.press('Escape');
  await unpinState(page);
  expect(await isHidden(page, 'readout'), 'Escape hides the readout').toBe(true);
});

// ── states — each declared state's visible difference ────────────────────────────────────────────────
// contract focus.entry and focus.return are both null, so nothing is asserted for them.

test('chart state loading shows the indicator where the resting frame shows the plot @chart', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  expect(await isHidden(page, 'indicator'), 'the resting frame hides the indicator').toBe(true);
  await drive(page, DEFAULT.id, { loading: true });
  await expect.poll(() => isHidden(page, 'indicator'), { message: 'the loading frame reveals the indicator' }).toBe(false);
  expect(await plotCount(page), 'and the plot gives way to it').toBe(0);
});

test('chart state empty shows the empty part where the resting frame shows the plot @chart', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  expect(await isHidden(page, 'empty'), 'the resting frame hides the empty part').toBe(true);
  await drive(page, DEFAULT.id, { data: [] });
  await expect.poll(() => isHidden(page, 'empty'), { message: 'an empty dataset reveals the empty part' }).toBe(false);
  expect(await plotCount(page), 'and the plot gives way to it').toBe(0);
});

test('chart state error shows the error part where the resting frame shows the plot @chart', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  expect(await isHidden(page, 'error'), 'the resting frame hides the error part').toBe(true);
  await drive(page, DEFAULT.id, { error: 'Could not load the chart.' });
  await expect.poll(() => isHidden(page, 'error'), { message: 'a failed chart reveals the error part' }).toBe(false);
  expect(await plotCount(page), 'and the plot gives way to it').toBe(0);
});

test('chart state pinned shows the readout over the plot @chart', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  expect(await isHidden(page, 'readout'), 'nothing is pinned at rest').toBe(true);
  await plot(page).focus();
  await page.keyboard.press('ArrowRight');
  await pinState(page);
  expect(await isHidden(page, 'readout'), 'a pin reveals the readout').toBe(false);
});

// ── stress fixtures that apply ───────────────────────────────────────────────────────────────────────
// contract data stress: ["empty","one","many","huge-number"]; summary stress: ["long-text","emoji","diacritics","rtl"].

test('chart stress data empty renders the empty frame @chart', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await drive(page, DEFAULT.id, { data: [] });
  await expect.poll(() => isHidden(page, 'empty'), { message: 'no rows is the empty frame' }).toBe(false);
  expect(await seriesLayers(page), 'an empty frame draws no series').toBe(0);
});

test('chart stress data one draws a series for every field of the single row @chart', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await drive(page, DEFAULT.id, { data: [chartData[0]] });
  await expect.poll(() => seriesLayers(page), { message: 'a one-row dataset still draws its series' }).toBe(3);
  expect(await legendItems(page), 'the key holds one entry per series').toBe(3);
});

test('chart stress data many draws every series the wide dataset carries @chart', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  const many = stressArgs.many.data as Array<Record<string, unknown>>;
  await drive(page, DEFAULT.id, { data: many });
  await expect.poll(() => seriesLayers(page), { message: 'a sixty-row dataset draws its series' }).toBe(3);
  expect(await legendItems(page), 'the key holds one entry per series the dataset carries').toBe(3);
});

test('chart stress data huge-number formats the ticks compactly @chart', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  const huge = stressArgs['huge-number'].data as Array<Record<string, unknown>>;
  await drive(page, DEFAULT.id, { data: huge });
  const ticks = await yTicks(page);
  expect(ticks.some((t) => /[KMB]$/.test(t.trim())), `the axis ticks use the compact format (${ticks.join(' | ')})`).toBe(true);
});

for (const kind of ['long-text', 'emoji', 'diacritics', 'rtl'] as const) {
  test(`chart stress summary ${kind} renders the string in full @chart`, async ({ page }) => {
    await openStory(page, BASE, DEFAULT, THEME);
    const summary = stressArgs[kind].summary as string;
    await drive(page, DEFAULT.id, { summary });
    expect(await part(page, 'summary').textContent(), `the ${kind} summary renders the string it was given, never cut`).toBe(summary);
  });
}
