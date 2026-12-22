// Author spec for the "gantt-chart" entry (§52). The generated gantt-chart.spec.ts carries the generic
// layers (frame, text, sizing, contrast, motion, gestures); THIS file adds what only the contract's prose
// can say -- each props[].effect, the keyboard map, the focus entry/return, each declared state's visible
// difference and the stress fixtures that apply. Every title carries `@gantt-chart`, so `--grep @gantt-chart`
// selects exactly this file.
//
// The chart has NO actions addon (`features.actions:false`), so a routed event is observed by installing
// the callback as an argument: `updateStoryArgs` is emitted on the preview channel IN-PAGE, so a function
// built here survives and fires when the component activates it.
//
// frappe-gantt draws the marks (axis, grid, bars, dependency arrows, inspector) and the component names
// them onto the DOM (`data-part`), so the assertions read the frame the package painted rather than a
// coordinate this component computed. The root's own `motion-safe` layer animates forever, so every pointer
// gesture is `{ force: true }` -- Playwright's stability wait never settles on an infinite animation.
import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { openStory, storyArgs, type Entry } from '../harness/story';
import { stressArgs } from '../../gantt-chart/GanttChart.fixtures';

const BASE = process.env.SB_URL ?? 'http://127.0.0.1:6006';
const INDEX = JSON.parse(readFileSync(process.env.SB_INDEX ?? 'storybook-static/index.json', 'utf8'));
const contract = JSON.parse(readFileSync(new URL('../../contract.json', import.meta.url), 'utf8'));
const C = (contract as any).components.find((k: any) => k.id === 'gantt-chart');
const THEME = 'light';

const STORIES: Entry[] = (Object.values(INDEX.entries) as Entry[])
  .filter((e) => e.type === 'story' && e.title.endsWith('/GanttChart'))
  .map((e) => ({ ...e, sizing: (C as any).sizing, fontExceptions: ((C as any).a11y?.fontExceptions ?? []).map((x: any) => x.family).filter(Boolean) }));
const story = (name: string): Entry => {
  const e = STORIES.find((s) => s.name === name);
  if (!e) throw new Error(`the GanttChart group has no "${name}" story`);
  return e;
};

const DEFAULT = story('Default');
const EXPANDED = story('Expanded');
const OVERDUE = story('Overdue');
const LOADING = story('Loading');
const EMPTY = story('Empty');

// ── selectors ────────────────────────────────────────────────────────────────────────────────────────

const part = (name: string) => `[data-part="${name}"]`;
const partOf = (page: Page, name: string) => page.locator(part(name)).first();
/** The chart's root, by its own `data-ui` -- on the phone frame an `input-select` also carries
 *  `data-part="root"`, so the lane picker must never be read as the chart. */
const rootOf = (page: Page) => page.locator('[data-ui="gantt-chart"]');
const rootState = (page: Page) => rootOf(page).getAttribute('data-state');
const bar = (page: Page, id: string) => page.locator(`[data-part="schedule-bar"][data-bar-id="${id}"]`);
const barIds = (page: Page) => page.evaluate(() =>
  Array.from(document.querySelectorAll('[data-part="schedule-bar"]')).map((b) => b.getAttribute('data-bar-id')));

// ── running the frame ────────────────────────────────────────────────────────────────────────────────

/** Drive args at runtime, installing the named callbacks as in-page functions so an activation's routed
 *  event is observable without the actions addon. Waits for the re-render before returning. */
async function drive(page: Page, storyId: string, args: Record<string, unknown>, handlers: string[] = []) {
  await page.evaluate(({ storyId, args, handlers }) => new Promise<void>((done) => {
    const w = window as any;
    w.__ganttCalls = [];
    const next: Record<string, unknown> = { ...args };
    for (const h of handlers) next[h] = (...a: unknown[]) => w.__ganttCalls.push({ name: h, args: a });
    const ch = w.__STORYBOOK_ADDONS_CHANNEL__;
    ch.once('storyRendered', () => requestAnimationFrame(() => { const R = (window as any).__STORYBOOK_PREVIEW__?.currentRender; const P = ['loading', 'beforeEach', 'rendering', 'playing', 'afterEach']; const w = () => { const ph = R?.phase; if (typeof ph === 'string' && !P.includes(ph)) done(); else setTimeout(w, 50); }; w(); }));
    ch.emit('updateStoryArgs', { storyId, updatedArgs: next });
  }), { storyId, args, handlers });
}
const calls = (page: Page) => page.evaluate(() => ((window as any).__ganttCalls ?? []) as { name: string; args: unknown[] }[]);

/** A bar the reader has selected and is standing on: a click selects it and opens its inspector (which
 *  takes focus), so focus is put back on the bar for the key the contract reads there. */
async function selectBar(page: Page, id: string) {
  const el = bar(page, id);
  await el.click({ force: true });
  // Wait for the selection to have flushed before a key is read against it.
  await expect(rootOf(page)).toHaveAttribute('data-state', /selected/);
  await el.focus();
}

const box = (page: Page, sel: string) => page.locator(sel).first().evaluate((el) => {
  const r = el.getBoundingClientRect();
  return { x: r.x, y: r.y, w: r.width, h: r.height };
});

// ── props[].effect — one exact expect per declared effect ─────────────────────────────────────────────

// id: "two instances share id" → "both carry the same DOM id and the same accessible name -- the chart is
// named from its id". The naming is the observable: the root's id and its accessible name ARE the prop.
test('gantt-chart prop id names the root DOM id and its accessible name @gantt-chart', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openStory(page, BASE, DEFAULT, THEME);
  await drive(page, DEFAULT.id, { id: 'plan-42' });
  await expect(rootOf(page), 'the root carries the id prop as its DOM id').toHaveAttribute('id', 'plan-42');
  await expect(rootOf(page), 'and the same id is the chart accessible name').toHaveAttribute('aria-label', 'plan-42');
});

// rows: "a row's start or end changes" → "its schedule-bar is repositioned on the axis within the visible window".
test('gantt-chart prop rows repositions a changed record schedule-bar on the axis @gantt-chart', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openStory(page, BASE, DEFAULT, THEME);
  const args = await storyArgs(page, DEFAULT.id);
  const sel = `${part('schedule-bar')}[data-bar-id="r2"]`;
  const before = await box(page, sel);
  const rows = (args.rows as Array<Record<string, unknown>>).map((r) => (r.id === 'r2' ? { ...r, end: '2026-02-28T00:00:00.000Z' } : r));
  await drive(page, DEFAULT.id, { rows });
  await expect.poll(async () => { const b = await box(page, sel); return b.x !== before.x || b.w !== before.w; },
    { message: "the changed record's bar is repositioned on the axis" }).toBe(true);
  const after = await box(page, sel);
  const grid = await box(page, part('grid'));
  expect(after.x >= grid.x - 2 && after.x + after.w <= grid.x + grid.w + 2, 'and stays within the visible window').toBe(true);
});

// lanes: "a lane's Actor has no scheduled rows" → "the lane renders empty with its name and is never omitted".
// The package draws no lane of its own; the phone frame's lane picker is where a lane's NAME renders, so a
// lane carrying no record must still be offered there, by name.
test('gantt-chart prop lanes keeps a lane with no scheduled rows, with its name @gantt-chart', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await openStory(page, BASE, DEFAULT, THEME);
  const args = await storyArgs(page, DEFAULT.id);
  const lanes = [{ id: 'dana', name: 'Dana Alves' }, { id: 'rui', name: 'Rui Pinto' }, { id: 'nova', name: 'Nova Reis' }];
  const rows = [{ id: 'r1', label: 'Close the January ledger', start: '2026-02-03T00:00:00.000Z', end: '2026-02-20T00:00:00.000Z', laneId: 'dana' }];
  await drive(page, DEFAULT.id, { ...args, lanes, rows, legend: [] });
  await partOf(page, 'narrow-select').locator('[role="combobox"]').click({ force: true });
  const offered = partOf(page, 'narrow-select').locator('[role="option"]', { hasText: 'Nova Reis' });
  await expect(offered, 'a lane with no scheduled rows still renders, with its name').toHaveCount(1);
});

// window: "the window is set" → "nothing bounds the axis: frappe-gantt derives the axis from the drawn
// records' own start and end dates, so the axis spans the task set rather than the window".
test('gantt-chart prop window never bounds the axis, which spans the task set @gantt-chart', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openStory(page, BASE, DEFAULT, THEME);
  const before = await box(page, `${part('schedule-bar')}[data-bar-id="r1"]`);
  await drive(page, DEFAULT.id, { window: { start: '2026-06-01T00:00:00.000Z', end: '2026-07-01T00:00:00.000Z' } });
  await expect(partOf(page, 'axis'), 'the axis still names the records own months, not the window').toContainText('February');
  await expect.poll(async () => (await box(page, `${part('schedule-bar')}[data-bar-id="r1"]`)).x,
    { message: 'the bars do not move: nothing bounds the axis' }).toBeCloseTo(before.x, 0);
});

// zoom: "zoom changes" → "the axis tick density changes for the same window; bars stay in the same lane and row".
test('gantt-chart prop zoom changes the axis tick density while bars stay in their row @gantt-chart', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openStory(page, BASE, DEFAULT, THEME);
  const ticks = () => page.locator(`${part('axis')} .lower-text`).count();
  const dayTicks = await ticks();
  const order = await barIds(page);
  await drive(page, DEFAULT.id, { zoom: 'month' });
  expect(await ticks(), 'a coarser zoom draws a sparser axis for the same window').not.toBe(dayTicks);
  expect(await barIds(page), 'while every bar keeps its lane and row').toEqual(order);
});

// dependencyField: "a row's dependencyField names an id present in rows" → "an edge is drawn from that
// predecessor's bar to this bar".
test('gantt-chart prop dependencyField draws an edge from the named predecessor @gantt-chart', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openStory(page, BASE, DEFAULT, THEME);
  const args = await storyArgs(page, DEFAULT.id);
  const rows = [
    { id: 'a', label: 'First', start: '2026-02-03T00:00:00.000Z', end: '2026-02-10T00:00:00.000Z', laneId: 'dana' },
    { id: 'b', label: 'Second', start: '2026-02-12T00:00:00.000Z', end: '2026-02-16T00:00:00.000Z', laneId: 'dana', needs: ['a'] },
  ];
  await drive(page, DEFAULT.id, { ...args, rows, dependencyField: 'needs' });
  expect(await page.locator(`${part('edge')} path`).count(), "an edge is drawn from the predecessor's bar to this bar").toBeGreaterThan(0);
});

// todayMarker: "todayMarker is false" → "the today line is absent and each overdue tail is measured from
// the bar's own planned end". With the marker off the frame records it and draws no today line.
test('gantt-chart prop todayMarker false leaves the today line absent @gantt-chart', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openStory(page, BASE, DEFAULT, THEME);
  await drive(page, DEFAULT.id, { todayMarker: false });
  expect(await rootOf(page).getAttribute('data-today'), 'the frame records the today marker is off').toBe('off');
  // The package's today line is drawn by class; the marker off removes every one of its parts.
  const drawn = await page.locator('.current-highlight, .current-ball-highlight, .current-date-highlight')
    .evaluateAll((els) => els.filter((e) => getComputedStyle(e).display !== 'none').length);
  expect(drawn, 'and no today line is drawn').toBe(0);
});

// ── keyboard — key by key ────────────────────────────────────────────────────────────────────────────

test('gantt-chart keyboard ArrowLeft moves the selected bar one zoom step earlier @gantt-chart', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openStory(page, BASE, DEFAULT, THEME);
  await drive(page, DEFAULT.id, {}, ['onBarChange']);
  await selectBar(page, 'r1');
  await page.keyboard.press('ArrowLeft');
  const change = (await calls(page)).find((c) => c.name === 'onBarChange');
  expect(change?.args[0], 'the selected bar moves one zoom step earlier').toEqual({ id: 'r1', start: '2026-02-02T00:00:00.000Z', end: '2026-02-19T00:00:00.000Z' });
});

test('gantt-chart keyboard ArrowRight moves the selected bar one zoom step later @gantt-chart', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openStory(page, BASE, DEFAULT, THEME);
  await drive(page, DEFAULT.id, {}, ['onBarChange']);
  await selectBar(page, 'r1');
  await page.keyboard.press('ArrowRight');
  const change = (await calls(page)).find((c) => c.name === 'onBarChange');
  expect(change?.args[0], 'the selected bar moves one zoom step later').toEqual({ id: 'r1', start: '2026-02-04T00:00:00.000Z', end: '2026-02-21T00:00:00.000Z' });
});

test("gantt-chart keyboard Shift+ArrowLeft extends the selected bar's start one zoom step earlier @gantt-chart", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openStory(page, BASE, DEFAULT, THEME);
  await drive(page, DEFAULT.id, {}, ['onBarChange']);
  await selectBar(page, 'r1');
  await page.keyboard.press('Shift+ArrowLeft');
  const change = (await calls(page)).find((c) => c.name === 'onBarChange');
  expect(change?.args[0], "the selected bar's start extends one zoom step earlier").toEqual({ id: 'r1', start: '2026-02-02T00:00:00.000Z', end: '2026-02-20T00:00:00.000Z' });
});

test("gantt-chart keyboard Shift+ArrowRight extends the selected bar's end one zoom step later @gantt-chart", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openStory(page, BASE, DEFAULT, THEME);
  await drive(page, DEFAULT.id, {}, ['onBarChange']);
  await selectBar(page, 'r1');
  await page.keyboard.press('Shift+ArrowRight');
  const change = (await calls(page)).find((c) => c.name === 'onBarChange');
  expect(change?.args[0], "the selected bar's end extends one zoom step later").toEqual({ id: 'r1', start: '2026-02-03T00:00:00.000Z', end: '2026-02-21T00:00:00.000Z' });
});

test("gantt-chart keyboard Enter opens the selected bar's inspector @gantt-chart", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openStory(page, BASE, DEFAULT, THEME);
  await bar(page, 'r1').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('[data-ui="gantt-chart"][data-state~="selected"]'), 'the bar the key was read on is selected').toBeAttached();
  await expect(partOf(page, 'inspector'), "the selected bar's inspector is opened").toBeVisible();
});

test('gantt-chart keyboard Escape closes the inspector and returns focus to the bar @gantt-chart', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openStory(page, BASE, DEFAULT, THEME);
  await selectBar(page, 'r2');
  await expect(partOf(page, 'inspector'), 'the inspector opens on the selected bar').toBeVisible();
  await page.keyboard.press('Escape');
  await expect(partOf(page, 'inspector'), 'Escape closes the inspector').toBeHidden();
  expect(await page.evaluate(() => (document.activeElement as Element | null)?.getAttribute('data-bar-id')), 'and returns focus to the bar').toBe('r2');
});

// ── focus — entry and return, as the contract declares ────────────────────────────────────────────────

test('gantt-chart focus entry lands on the first schedule-bar @gantt-chart', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openStory(page, BASE, DEFAULT, THEME);
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await page.keyboard.press('Tab');
  const landed = await page.evaluate(() => {
    const el = document.activeElement as Element | null;
    return { barId: el?.getAttribute('data-bar-id') ?? null, first: document.querySelector('[data-part="schedule-bar"]') };
  });
  expect(landed.barId, 'the first focus stop is the first schedule-bar').toBe('r1');
  expect(await page.evaluate(() => document.activeElement === document.querySelector('[data-part="schedule-bar"]')), 'and it is that first bar, not a later one').toBe(true);
});

test('gantt-chart focus return holds on the schedule-bar that opened the inspector @gantt-chart', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openStory(page, BASE, DEFAULT, THEME);
  await selectBar(page, 'r2');
  await page.keyboard.press('Escape');
  expect(await page.evaluate(() => (document.activeElement as Element | null)?.getAttribute('data-bar-id')), 'focus returns to the bar that opened the inspector').toBe('r2');
});

// ── states — each declared state's visible difference ─────────────────────────────────────────────────

test('gantt-chart state selected opens the inspector on the bar @gantt-chart', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openStory(page, BASE, DEFAULT, THEME);
  await bar(page, 'r1').click({ force: true });
  expect(await rootState(page), 'the selected state is carried').toContain('selected');
  expect(await partOf(page, 'inspector').isHidden(), 'the inspector is open on the selected bar').toBe(false);
});

test("gantt-chart state expanded draws every lane's records @gantt-chart", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openStory(page, BASE, EXPANDED, THEME);
  expect(await rootState(page), 'the expanded state is carried').toContain('expanded');
  expect(await barIds(page), 'every drawn record has its bar in the expanded frame').toEqual(['r1', 'r2', 'r3']);
  expect(await page.locator(`${part('row')}`).count(), 'and every record is drawn in a row').toBeGreaterThanOrEqual(3);
});

test('gantt-chart state overdue marks the bar behind its planned end @gantt-chart', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openStory(page, BASE, OVERDUE, THEME);
  expect(await rootState(page), 'the overdue state is carried').toContain('overdue');
  expect(await page.locator(`${part('schedule-bar')}.gantt-bar-overdue`).count(), 'the record behind its planned end is marked').toBeGreaterThan(0);
  expect(await page.locator('rect[fill*="gantt-overdue-hatch"]').count(), 'and the mark is a drawn pattern, not a hue alone').toBeGreaterThan(0);
});

test('gantt-chart state loading reserves the rows and draws no bar @gantt-chart', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openStory(page, BASE, LOADING, THEME);
  expect(await rootState(page), 'the loading state is carried').toContain('loading');
  expect(await rootOf(page).getAttribute('aria-busy'), 'a busy chart announces itself').toBe('true');
  expect(await page.locator(part('skeleton')).count(), 'the skeleton reserves the rows').toBeGreaterThan(0);
  expect(await page.locator(part('schedule-bar')).count(), 'with no bar drawn under it').toBe(0);
});

test('gantt-chart state empty states No records and draws no bar @gantt-chart', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openStory(page, BASE, EMPTY, THEME);
  expect(await rootState(page), 'the empty state is carried').toContain('empty');
  const empty = partOf(page, 'empty');
  expect(await empty.isHidden(), 'the empty note is shown').toBe(false);
  expect(((await empty.textContent()) ?? ''), 'and it says No records').toContain('No records');
  expect(await page.locator(part('schedule-bar')).count(), 'with no bar invented').toBe(0);
});

// ── stress fixtures that apply ────────────────────────────────────────────────────────────────────────
// The stress data the contract declares for `rows` lives in `GanttChart.fixtures.ts`; the author spec drives
// whatever that fixture file exports and nothing it does not.
for (const [kind, args] of Object.entries(stressArgs) as [string, Record<string, unknown>][]) {
  test(`gantt-chart stress rows ${kind} renders the record label in full @gantt-chart`, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await openStory(page, BASE, DEFAULT, THEME);
    await drive(page, DEFAULT.id, args);
    const label = String((args.rows as Array<Record<string, unknown>>)[0].label);
    const first = (await page.locator(part('schedule-bar')).first().getAttribute('aria-label')) ?? '';
    expect(first, `the ${kind} record label renders in full on its bar`).toContain(label);
  });
}
