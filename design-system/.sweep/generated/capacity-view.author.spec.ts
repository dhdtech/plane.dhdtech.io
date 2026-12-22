// Author spec for the "capacity-view" entry (§64). The generated capacity-view.spec.ts carries the
// generic layers (frame, text, sizing, contrast, motion, gestures); THIS file adds what only the
// contract's prose can say -- each props[].effect, the keyboard map, the focus entry/return, each
// declared state's visible difference and the stress fixtures that apply. Every title carries
// `@capacity-view`, so `--grep @capacity-view` selects exactly this file.
//
// The figure draws its marks with recharts and names them onto the DOM (`data-part`), so the assertions
// read the frame the component painted rather than a coordinate it computed. The root carries an
// ambient infinite `ds-nudge` layer, so every pointer gesture is `{ force: true }` -- Playwright's
// stability wait never settles on an infinite animation. `drive` merges an override into the story's
// OWN args IN-PAGE and installs named callbacks as in-page functions, so an activation's routed event
// is observable without the actions addon.
import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { openStory, type Entry } from '../harness/story';
import { stateArgs, stressArgs } from '../../capacity-view/CapacityView.fixtures';

const BASE = process.env.SB_URL ?? 'http://127.0.0.1:6006';
const INDEX = JSON.parse(readFileSync(process.env.SB_INDEX ?? 'storybook-static/index.json', 'utf8'));
const contract = JSON.parse(readFileSync(new URL('../../contract.json', import.meta.url), 'utf8'));
const C = (contract as any).components.find((k: any) => k.id === 'capacity-view');
const THEME = 'light';

const STORIES: Entry[] = (Object.values(INDEX.entries) as Entry[])
  .filter((e) => e.type === 'story' && e.title.endsWith('/CapacityView'))
  .map((e) => ({ ...e, sizing: (C as any).sizing, fontExceptions: ((C as any).a11y?.fontExceptions ?? []).map((x: any) => x.family).filter(Boolean) }));
const story = (name: string): Entry => {
  const e = STORIES.find((s) => s.name === name);
  if (!e) throw new Error(`the CapacityView group has no "${name}" story`);
  return e;
};

const DEFAULT = story('Default');
const LOADING = story('Loading');
const EMPTY = story('Empty');
const ERROR = story('Error');
const PENDING = story('Pending');
const AT_RISK = story('At Risk');
const BREACHED = story('Breached');
const COMMITTED = story('Committed');

// ── selectors ────────────────────────────────────────────────────────────────────────────────────────
const part = (name: string) => `[data-part="${name}"]`;
const partOf = (page: Page, name: string) => page.locator(part(name)).first();
const rootOf = (page: Page) => page.locator('[data-ui="capacity-view"]');
const rootState = (page: Page) => rootOf(page).getAttribute('data-state');
const bars = (page: Page) => page.locator(part('capacity-bar'));
const rows = (page: Page) => page.locator(part('row'));
/** The pinned read-out is the ONE `data-part="value"` that also carries `aria-live` (the row values do not). */
const readout = (page: Page) => page.locator(`${part('value')}[aria-live="polite"]`);
const activeRow = (page: Page) => page.evaluate(() => {
  const el = document.activeElement as Element | null;
  const list = Array.from(document.querySelectorAll('[data-part="row"]'));
  return { part: el?.getAttribute('data-part') ?? null, index: el ? list.indexOf(el) : -1 };
});

/** Drive args at runtime, installing the named callbacks as in-page functions so an activation's routed
 *  event is observable without the actions addon. Waits for the re-render before returning. */
async function drive(page: Page, storyId: string, overrides: Record<string, unknown>, handlers: string[] = []) {
  await page.evaluate(({ storyId, overrides, handlers }) => new Promise<void>((done) => {
    const w = window as any;
    w.__cvCalls = [];
    const p = w.__STORYBOOK_PREVIEW__;
    Promise.resolve((p.storyStoreValue ?? p.storyStore).loadStory({ storyId })).then((st: any) => {
      const next: Record<string, unknown> = { ...(st.initialArgs ?? {}), ...overrides };
      for (const h of handlers) next[h] = (...a: unknown[]) => w.__cvCalls.push({ name: h, args: a });
      const ch = w.__STORYBOOK_ADDONS_CHANNEL__;
      ch.once('storyRendered', () => requestAnimationFrame(() => { const R = (window as any).__STORYBOOK_PREVIEW__?.currentRender; const P = ['loading', 'beforeEach', 'rendering', 'playing', 'afterEach']; const w = () => { const ph = R?.phase; if (typeof ph === 'string' && !P.includes(ph)) done(); else setTimeout(w, 50); }; w(); }));
      ch.emit('updateStoryArgs', { storyId, updatedArgs: next });
    });
  }), { storyId, overrides, handlers });
}
const calls = (page: Page) => page.evaluate(() => ((window as any).__cvCalls ?? []) as { name: string; args: unknown[] }[]);

/**
 * `openStory`'s one flaky gate is the `data-theme` assertion: under the sweep's many workers against a
 * single dev server the theme decorator can lag its bound. The frame itself is deterministic, so a
 * bounded re-open is enough; the assertions that follow are never retried.
 */
const open = async (page: Page, e: Entry) => {
  for (let attempt = 1; ; attempt++) {
    try {
      return await openStory(page, BASE, e, THEME);
    } catch (err) {
      if (attempt >= 4) throw err;
      await page.waitForTimeout(500 * attempt);
    }
  }
};

// ── props[].effect — one exact expect per declared effect ─────────────────────────────────────────────

// rows: "a row's allocated value exceeds its capacity" → "its capacity-bar crosses the track end, the
// delta carries the word 'over', and the row renders breached". The Breached frame IS that condition:
// dana's allocated (44) exceeds her capacity (40), so her row is breached and her W07 bar crosses.
test('capacity-view prop rows renders a row over capacity as breached with a crossed bar and an over delta @capacity-view', async ({ page }) => {
  await open(page, BREACHED);
  const crossed = page.locator(`${part('capacity-bar')}[data-pattern="cross"]`);
  expect(await crossed.count(), "the over-allocated bar's track end is crossed").toBeGreaterThan(0);
  expect(await page.locator(`${part('row')}[data-state="breached"]`).count(), 'the row renders breached').toBeGreaterThan(0);
  expect(await page.locator(part('delta')).filter({ hasText: 'over' }).count(), "the delta carries the word 'over'").toBeGreaterThan(0);
});

// period: "unit changes" → "the component requests a new period from the page rather than re-bucketing
// the bars already fetched". Activating a different unit facet routes onPeriodChange with the new
// period's unit, and the axis keeps the periods already fetched.
test('capacity-view prop period requests a new period on a unit change without re-bucketing the fetched bars @capacity-view', async ({ page }) => {
  await open(page, DEFAULT);
  const axis = await partOf(page, 'axis').textContent();
  await drive(page, DEFAULT.id, {}, ['onPeriodChange']);
  await page.locator(`${part('facet')}[data-unit="month"]`).click({ force: true });
  const change = (await calls(page)).find((c) => c.name === 'onPeriodChange');
  expect((change?.args[0] as { unit?: string } | undefined)?.unit, 'the page is asked for the month period, not re-bucketed in place').toBe('month');
  expect(await partOf(page, 'axis').textContent(), 'the bars already fetched are untouched until the page answers').toBe(axis);
});

// mode: "mode is proposed" → "every bar renders pending and the commit control is enabled only when no
// row is at-risk or breached". The default proposed frame is clean, so every bar is pending and Save is
// enabled; driving an over-capacity row in disables it.
test('capacity-view prop mode proposed renders every bar pending and gates commit on a clean figure @capacity-view', async ({ page }) => {
  await open(page, DEFAULT);
  const n = await bars(page).count();
  expect(n, 'the proposed frame draws its bars').toBeGreaterThan(0);
  for (let i = 0; i < n; i++) {
    expect(await bars(page).nth(i).getAttribute('data-commitment'), 'every bar is proposed, not committed').toBe('pending');
  }
  expect(await partOf(page, 'commit').getAttribute('aria-disabled'), 'a clean figure can be committed').toBeNull();
  await drive(page, DEFAULT.id, stateArgs['breached']);
  expect(await partOf(page, 'commit').getAttribute('aria-disabled'), 'a breached figure is not committed').toBe('true');
});

// atRiskThreshold: "a row's allocation reaches atRiskThreshold of its capacity without exceeding it" →
// "the row renders at-risk with a hatched bar and the words 'At risk'". dana sits at 37/40 (0.925) with
// the 0.9 threshold, so her row is at-risk, her bars hatch and her badge says so.
test('capacity-view prop atRiskThreshold renders a row at the threshold as at-risk with a hatch and the words At risk @capacity-view', async ({ page }) => {
  await open(page, AT_RISK);
  expect(await page.locator(`${part('row')}[data-state="at-risk"]`).count(), 'the row at the threshold renders at-risk').toBeGreaterThan(0);
  expect(await page.locator(`${part('capacity-bar')}[data-pattern="hatch"]`).count(), 'and its bar is hatched, not only tinted').toBeGreaterThan(0);
  expect(await page.locator(part('badge')).filter({ hasText: 'At risk' }).count(), "and the row states 'At risk' in words").toBeGreaterThan(0);
});

// allowOverload: "allowOverload is true and a row is over capacity" → "the commit control is enabled and
// the summary names the over-allocated count before it is enabled". The Breached frame carries the one
// over-allocated row; allowing the overload enables Save and the summary states the count above it.
test('capacity-view prop allowOverload enables commit over capacity and names the over-allocated count before it @capacity-view', async ({ page }) => {
  await open(page, BREACHED);
  await drive(page, BREACHED.id, { allowOverload: true });
  expect(await partOf(page, 'summary').textContent(), 'the summary names the over-allocated count').toContain('1 over-allocated');
  expect(await partOf(page, 'commit').getAttribute('aria-disabled'), 'the over-capacity figure can be committed under allowOverload').toBeNull();
  const summaryBox = await partOf(page, 'summary').boundingBox();
  const commitBox = await partOf(page, 'commit').boundingBox();
  expect((summaryBox?.y ?? 0) < (commitBox?.y ?? 0), 'and the summary is stated before the control it enables').toBe(true);
});

// legend: the contract declares no `effect` for `legend` (it is the page's own key), so nothing is
// asserted about it here -- assert nothing you were not told.

// ── keyboard — key by key ─────────────────────────────────────────────────────────────────────────────

test('capacity-view keyboard ArrowDown moves focus to the next row @capacity-view', async ({ page }) => {
  await open(page, DEFAULT);
  await rows(page).first().focus();
  await page.keyboard.press('ArrowDown');
  const landed = await activeRow(page);
  expect(landed.part, 'focus stays on a row').toBe('row');
  expect(landed.index, 'ArrowDown moves to the next row').toBe(1);
});

test('capacity-view keyboard ArrowUp moves focus to the previous row @capacity-view', async ({ page }) => {
  await open(page, DEFAULT);
  // Drive the cursor onto row 1 through the key that moves it there, then read the one that moves back:
  // a manual DOM focus moves the pointer without moving the roving cursor, which starts on row 0.
  await rows(page).first().focus();
  await page.keyboard.press('ArrowDown');
  expect((await activeRow(page)).index, 'the cursor sits on the second row').toBe(1);
  await page.keyboard.press('ArrowUp');
  const landed = await activeRow(page);
  expect(landed.part, 'focus stays on a row').toBe('row');
  expect(landed.index, 'ArrowUp moves to the previous row').toBe(0);
});

test('capacity-view keyboard ArrowRight moves to the next period and pins its read-out @capacity-view', async ({ page }) => {
  await open(page, DEFAULT);
  await rows(page).first().focus();
  await page.keyboard.press('ArrowRight');
  await expect(readout(page), 'the next period is pinned as a read-out').toHaveCount(1);
  expect(await readout(page).textContent(), 'the read-out names the period the cursor moved to').toContain('2026-W07');
});

test('capacity-view keyboard ArrowLeft moves to the previous period and pins its read-out @capacity-view', async ({ page }) => {
  await open(page, DEFAULT);
  await rows(page).first().focus();
  await page.keyboard.press('ArrowRight');
  expect(await readout(page).textContent(), 'the cursor first moves forward and pins').toContain('2026-W07');
  // Recharts replaces the focused mark when the pin moves, so DOM focus is put back on the row the key
  // is routed from before the key that moves within it is read.
  await rows(page).first().focus();
  await page.keyboard.press('ArrowLeft');
  expect(await readout(page).textContent(), 'the read-out names the period the cursor moved back to').toContain('2026-W06');
});

test('capacity-view keyboard Enter pins the focused bar read-out and Enter again dismisses it @capacity-view', async ({ page }) => {
  await open(page, DEFAULT);
  await bars(page).first().focus();
  await page.keyboard.press('Enter');
  await expect(readout(page), "Enter pins the focused bar's read-out").toHaveCount(1);
  await bars(page).first().focus();
  await page.keyboard.press('Enter');
  await expect(readout(page), 'Enter again dismisses it').toHaveCount(0);
});

// ── focus — entry and return, as the contract declares ────────────────────────────────────────────────

test('capacity-view focus entry lands on the first row @capacity-view', async ({ page }) => {
  await open(page, DEFAULT);
  const landed = await activeRow(page);
  expect(landed.part, 'the figure is reachable without tabbing through the unit buttons').toBe('row');
  expect(landed.index, 'and the entry stop is the first row').toBe(0);
});

test('capacity-view focus return lands on the row that was selected @capacity-view', async ({ page }) => {
  await open(page, DEFAULT);
  await rows(page).last().click({ force: true });
  const landed = await activeRow(page);
  expect(landed.part, 'focus sits on a row after the selection').toBe('row');
  expect(landed.index, 'and it is the row that was selected').toBe((await rows(page).count()) - 1);
});

// ── states — each declared state's visible difference ─────────────────────────────────────────────────

test('capacity-view state loading reserves the frame with skeletons and announces busy @capacity-view', async ({ page }) => {
  await open(page, LOADING);
  expect(await rootState(page), 'the loading state is carried').toContain('loading');
  expect(await partOf(page, 'skeleton').isHidden(), 'the skeleton holds the frame').toBe(false);
  expect(await page.locator(part('grid')).getAttribute('aria-busy'), 'a busy figure announces itself').toBe('true');
  expect(await rows(page).count(), 'with no row drawn under it').toBe(0);
});

test('capacity-view state empty states No capacity data and draws no row @capacity-view', async ({ page }) => {
  await open(page, EMPTY);
  expect(await rootState(page), 'the empty state is carried').toContain('empty');
  const empty = partOf(page, 'empty');
  expect(await empty.isHidden(), 'the empty note is shown').toBe(false);
  expect((await empty.textContent()) ?? '', 'and it is stated in words').toContain('No capacity data');
  expect(await rows(page).count(), 'with no row invented').toBe(0);
});

test('capacity-view state error announces the failure and offers retry with commit blocked @capacity-view', async ({ page }) => {
  await open(page, ERROR);
  expect(await rootState(page), 'the error state is carried').toContain('error');
  const err = partOf(page, 'error');
  expect(await err.isHidden(), 'the error note is shown').toBe(false);
  expect(await err.getAttribute('role'), 'and announced').toBe('alert');
  expect(await partOf(page, 'retry').isHidden(), 'the retry control is offered').toBe(false);
  expect(await partOf(page, 'commit').getAttribute('aria-disabled'), 'and nothing is committed').toBe('true');
});

test('capacity-view state pending renders every bar proposed @capacity-view', async ({ page }) => {
  await open(page, PENDING);
  expect(await rootState(page), 'the pending state is carried').toContain('pending');
  const n = await bars(page).count();
  expect(n, 'the pending frame draws its bars').toBeGreaterThan(0);
  for (let i = 0; i < n; i++) {
    expect(await bars(page).nth(i).getAttribute('data-commitment'), 'every bar is a what-if').toBe('pending');
  }
});

test('capacity-view state at-risk is drawn as a hatch plus the words, never colour alone @capacity-view', async ({ page }) => {
  await open(page, AT_RISK);
  expect(await rootState(page), 'the at-risk state is carried').toContain('at-risk');
  expect(await page.locator(`${part('capacity-bar')}[data-pattern="hatch"]`).count(), 'the risk is a drawn band, not a hue').toBeGreaterThan(0);
  expect(await page.locator(part('badge')).filter({ hasText: 'At risk' }).count(), 'and it survives a reader who cannot see the token').toBeGreaterThan(0);
});

test('capacity-view state breached crosses the bar and blocks commit @capacity-view', async ({ page }) => {
  await open(page, BREACHED);
  expect(await rootState(page), 'the breached state is carried').toContain('breached');
  expect(await page.locator(`${part('capacity-bar')}[data-pattern="cross"]`).count(), 'the crossing is drawn').toBeGreaterThan(0);
  expect(await partOf(page, 'commit').getAttribute('aria-disabled'), 'an overloaded figure is not committed').toBe('true');
});

test('capacity-view state committed fills every bar solid and locks the row @capacity-view', async ({ page }) => {
  await open(page, COMMITTED);
  expect(await rootState(page), 'the committed state is carried').toContain('committed');
  const n = await bars(page).count();
  expect(n, 'the committed frame draws its bars').toBeGreaterThan(0);
  for (let i = 0; i < n; i++) {
    expect(await bars(page).nth(i).getAttribute('data-commitment'), 'every bar is a written commitment').toBe('committed');
  }
  expect(await page.locator('svg.lucide-lock').count(), 'and every committed row carries its lock glyph').toBe(2);
});

// ── stress fixtures that apply ────────────────────────────────────────────────────────────────────────
// CapacityView.fixtures.ts declares `stressArgs` for the frames a row's own text can break; the author
// spec drives whatever that file exports and nothing it does not.
for (const [kind, args] of Object.entries(stressArgs) as [string, Record<string, unknown>][]) {
  test(`capacity-view stress rows ${kind} renders the row label in full @capacity-view`, async ({ page }) => {
    await open(page, DEFAULT);
    await drive(page, DEFAULT.id, args);
    const label = String((args.rows as Array<Record<string, unknown>>)[0].label);
    // `data-part="label"` is shared by the facet buttons and the legend, so the row's own label is
    // scoped to the row rather than read as the first `label` in the frame.
    const drawn = await page.locator(`${part('row')} ${part('label')}`).first().textContent();
    expect(drawn ?? '', `the ${kind} label renders, not truncated away`).toContain(label);
  });
}
