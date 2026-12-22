// Author spec for the "job-monitor" entry (§50). The generated job-monitor.spec.ts carries the generic
// layers (frame, text, sizing, contrast, motion, gestures); THIS file adds what only the contract's prose
// can say -- each props[].effect, the keyboard map, the focus entry/return, the declared states' visible
// difference and the stress fixtures that apply. Every title carries `@job-monitor`, so `--grep @job-monitor`
// selects exactly this file.
//
// The monitor has NO actions addon (`features.actions:false`), so a routed event is observed by installing
// the callback as an argument: `updateStoryArgs` is emitted on the preview channel IN-PAGE, so a function
// built here survives and fires when the component activates it. `onPoll` fires on a timer, so it is
// observed the same way -- recorded into a page-side counter that the test reads back.
import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { openStory as openStoryRaw, remount, type Entry } from '../harness/story';

const BASE = process.env.SB_URL ?? 'http://127.0.0.1:6006';
const INDEX = JSON.parse(readFileSync(process.env.SB_INDEX ?? 'storybook-static/index.json', 'utf8'));
const contract = JSON.parse(readFileSync(new URL('../../contract.json', import.meta.url), 'utf8'));
const C = (contract as any).components.find((k: any) => k.id === 'job-monitor');
const THEME = 'light';

// One shared Storybook serves every sweep runner, so a dynamic module fetch can fail transiently and
// Storybook shows its error card before the story paints. That is not the component's defect, and a
// re-open re-fetches it: retry the case rather than record a false failure.
test.describe.configure({ retries: 3 });

// One shared Storybook serves every sweep runner, so a dynamic module fetch can fail transiently and the
// preview paints Storybook's error card (or an empty canvas) before the story loads. That is the server,
// not the component: re-open it. The wrapper keeps `openStory`'s signature, so no call site changes, and
// it re-runs NO assertion -- a story that genuinely fails its frame gate still fails, just more slowly.
async function openStory(page: Page, base: string, e: Entry, theme: string) {
  for (let attempt = 1; ; attempt++) {
    try { return await openStoryRaw(page, base, e, theme); }
    catch (err) { if (attempt >= 5) throw err; await page.waitForTimeout(400 * attempt); }
  }
}

const STORIES: Entry[] = (Object.values(INDEX.entries) as Entry[])
  .filter((e) => e.type === 'story' && e.title.endsWith('/JobMonitor'))
  .map((e) => ({ ...e, sizing: (C as any).sizing, fontExceptions: ((C as any).a11y?.fontExceptions ?? []).map((x: any) => x.family).filter(Boolean) }));
const story = (name: string): Entry => {
  const e = STORIES.find((s) => s.name === name);
  if (!e) throw new Error(`the JobMonitor group has no "${name}" story`);
  return e;
};

const DEFAULT = story('Default');
const RUNNING = story('Running');
const QUEUED = story('Queued');
const FAILED = story('Failed');
const SUCCEEDED = story('Succeeded');
const PARTIAL = story('Partial');
const ONHOLD = story('On Hold');
const EXPANDED = story('Expanded');
const LOADING = story('Loading');
const ERROR = story('Error');
const EMPTY = story('Empty');
const PAUSED = story('Paused');
const NOLABEL = story('No Label');

// ── selectors ────────────────────────────────────────────────────────────────────────────────────────

const part = (name: string) => `[data-part="${name}"]`;
const partOf = (page: Page, name: string) => page.locator(part(name)).first();
const item = (page: Page, i = 0) => page.locator(part('item')).nth(i);
const items = (page: Page) => page.locator(part('item'));
const rootState = (page: Page) => partOf(page, 'root').getAttribute('data-state');
/** The run's state word: the state span in the item's own state line, before any step row's state span. */
const wordOf = async (page: Page, i = 0) => ((await item(page, i).locator(part('state')).first().textContent()) ?? '').trim();
const toggleOf = (page: Page, i = 0) => item(page, i).locator(`${part('control')}[aria-expanded]`).first();
const toolbarControls = (page: Page, i = 0) => item(page, i).locator(`${part('toolbar')} ${part('control')}`);
/** The run's own cause line, a DIRECT child of the item (a step's message sits inside its row). */
const runErrorOf = (page: Page, i = 0) => item(page, i).locator(`:scope > ${part('error')}`);

// ── args builders (the pieces the fixtures hand over, rebuilt for a runtime drive) ─────────────────────

type Step = { id: string; index: number; name: string; status: string; error: string | null; retryable: boolean };
type Run = { id: string; label: string; status: string; startedAt: string; finishedAt: string | null; progress: number | null; steps: Step[]; cancelable: boolean; retryable: boolean; queuePosition: number | null };
const step = (id: string, index: number, name: string, status: Step['status'], extra: Partial<Step> = {}): Step =>
  ({ id, index, name, status, error: null, retryable: status === 'failed', ...extra });
const run = (id: string, label: string, status: Run['status'], steps: Step[], extra: Partial<Run> = {}): Run =>
  ({ id, label, status, steps, startedAt: new Date(Date.now() - 120_000).toISOString(), finishedAt: null, progress: null, cancelable: true, retryable: true, queuePosition: null, ...extra });
const threeSteps = (): Step[] => [
  step('extract', 0, 'Extract the source rows', 'succeeded'),
  step('transform', 1, 'Transform and validate', 'running'),
  step('load', 2, 'Load into the warehouse', 'queued'),
];

/**
 * Drive args at runtime, installing the named callbacks as in-page functions so an activation's routed
 * event is observable without the actions addon. `reset` clears the recorder first (a fresh drive) and
 * `false` keeps what earlier drives recorded (a follow-up drive that must not restart the count).
 */
async function drive(page: Page, storyId: string, args: Record<string, unknown>, handlers: string[] = [], reset = true) {
  await page.evaluate(({ storyId, args, handlers, reset }) => new Promise<void>((done) => {
    const w = window as any;
    if (reset || !w.__jmCalls) w.__jmCalls = [];
    const next: Record<string, unknown> = { ...args };
    for (const h of handlers) next[h] = (...a: unknown[]) => w.__jmCalls.push({ name: h, args: a });
    const ch = w.__STORYBOOK_ADDONS_CHANNEL__;
    ch.once('storyRendered', () => requestAnimationFrame(() => { const R = (window as any).__STORYBOOK_PREVIEW__?.currentRender; const P = ['loading', 'beforeEach', 'rendering', 'playing', 'afterEach']; const w = () => { const ph = R?.phase; if (typeof ph === 'string' && !P.includes(ph)) done(); else setTimeout(w, 50); }; w(); }));
    ch.emit('updateStoryArgs', { storyId, updatedArgs: next });
  }), { storyId, args, handlers, reset });
}
const calls = (page: Page) => page.evaluate(() => ((window as any).__jmCalls ?? []) as { name: string; args: unknown[] }[]);
const namesOf = async (page: Page) => (await calls(page)).map((c) => c.name);
const pollCount = (page: Page) => page.evaluate(() => ((window as any).__jmCalls ?? []).filter((c: any) => c.name === 'onPoll').length);

// ── props[].effect — one exact expect per declared effect ─────────────────────────────────────────────

// id: "two instances share id" → "they read and write the same seen and collapsed values".
test('job-monitor prop id shares the seen and collapsed slots between instances with the same id @job-monitor', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await toggleOf(page, 0).click();
  const collapsed = await page.evaluate(() => localStorage.getItem('ui:job:collapsed:job-default'));
  expect(JSON.parse(collapsed ?? 'null'), 'the collapsed set is written under the id-keyed slot').toEqual(['run-live']);
  // A second mount of the same id reads that same slot back.
  await remount(page, DEFAULT.id);
  expect(await item(page, 0).getAttribute('data-state'), 'the same id reads the collapsed value back').toContain('collapsed');
  expect(await rootState(page), 'and the frame carries it too').toContain('collapsed');
});

// label: "label is absent" → "the region's accessible name and the header title render the monitor message,
// and neither changes as runs progress".
test('job-monitor prop label absent renders the monitor message as the region name and the title, unmoved by runs @job-monitor', async ({ page }) => {
  await openStory(page, BASE, NOLABEL, THEME);
  const root = partOf(page, 'root');
  expect(await root.getAttribute('aria-label'), "the region name is the monitor message").toBe('Monitor');
  expect(((await partOf(page, 'title').textContent()) ?? '').trim(), 'the header title is the monitor message').toBe('Monitor');
  // Progress the set: the name and the title must not move underneath a reader.
  await drive(page, NOLABEL.id, { runs: [run('n1', 'Pipeline close', 'succeeded', [step('s1', 0, 'Load into the warehouse', 'succeeded')], { progress: 1, finishedAt: new Date().toISOString(), cancelable: false, retryable: false })] });
  expect(await root.getAttribute('aria-label'), 'the region name does not move as runs progress').toBe('Monitor');
  expect(((await partOf(page, 'title').textContent()) ?? '').trim(), 'the title does not move as runs progress').toBe('Monitor');
});

// runs: "a run's status changes in runs" → "its item re-renders with that state's glyph, word, progress and
// enabled actions".
test('job-monitor prop runs renders each change as that state glyph, word, progress and enabled actions @job-monitor', async ({ page }) => {
  await openStory(page, BASE, RUNNING, THEME);
  expect(await wordOf(page), 'a running run states its word').toBe('Running');
  expect(await partOf(page, 'root').getAttribute('data-state'), 'the running state is on the frame').toContain('running');
  const liveCell = item(page, 0).locator(part('progress-cell'));
  expect(await liveCell.count(), 'a running run measures its progress').toBe(1);
  expect(((await liveCell.textContent()) ?? ''), 'and states the percentage').toContain('42%');
  const liveGlyph = item(page, 0).locator(`${part('state')} svg`).first();
  expect(await liveGlyph.evaluate((el) => getComputedStyle(el as Element).animationName), 'the running glyph turns').not.toBe('none');
  expect(await toolbarControls(page, 0).count(), 'a running run offers cancel').toBe(1);
  // Same run, now finished: glyph, word, progress and actions all re-render with the new state.
  await drive(page, RUNNING.id, { runs: [run('r1', 'Nightly reconciliation', 'succeeded', [
    step('extract', 0, 'Extract the source rows', 'succeeded'),
    step('transform', 1, 'Transform and validate', 'succeeded'),
    step('load', 2, 'Load into the warehouse', 'succeeded'),
  ], { progress: 1, finishedAt: new Date().toISOString(), cancelable: false, retryable: false })] });
  expect(await wordOf(page), 'the word re-renders with the new state').toBe('Succeeded');
  expect(await partOf(page, 'root').getAttribute('data-state'), 'the frame drops running for succeeded').toContain('succeeded');
  expect(await item(page, 0).locator(part('progress-cell')).count(), 'a finished run measures nothing').toBe(0);
  const doneGlyph = item(page, 0).locator(`${part('state')} svg`).first();
  expect(await doneGlyph.evaluate((el) => getComputedStyle(el as Element).animationName), 'the finished glyph stops turning').toBe('none');
  expect(await toolbarControls(page, 0).count(), 'a finished run offers no action').toBe(0);
});

// pollInterval: "pollInterval is set" → "onPoll fires on that interval while at least one run is not
// terminal, and once when a hidden tab becomes visible again; terminal runs are never re-fetched and the
// interval stops once every run is terminal".
test('job-monitor prop pollInterval fires onPoll on its interval while a run is not terminal @job-monitor', async ({ page }) => {
  await openStory(page, BASE, RUNNING, THEME);
  await drive(page, RUNNING.id, { pollInterval: 400 }, ['onPoll']);
  await page.waitForTimeout(1100);
  expect(await pollCount(page), 'onPoll fires while a run is not terminal').toBeGreaterThanOrEqual(1);
});

test('job-monitor prop pollInterval stops once every run is terminal @job-monitor', async ({ page }) => {
  await openStory(page, BASE, RUNNING, THEME);
  await drive(page, RUNNING.id, { pollInterval: 400 }, ['onPoll']);
  await page.waitForTimeout(700);
  const before = await pollCount(page);
  // Every run terminal: the interval is gone, so nothing more is fetched.
  await drive(page, RUNNING.id, { pollInterval: 400, runs: [run('r1', 'Nightly reconciliation', 'succeeded', [step('s1', 0, 'Load into the warehouse', 'succeeded')], { progress: 1, finishedAt: new Date().toISOString(), cancelable: false, retryable: false })] }, ['onPoll'], false);
  await page.waitForTimeout(1100);
  expect(await pollCount(page), 'the interval stops once every run is terminal').toBe(before);
});

test('job-monitor prop pollInterval fires onPoll once when a hidden tab becomes visible again @job-monitor', async ({ page }) => {
  await openStory(page, BASE, RUNNING, THEME);
  await drive(page, RUNNING.id, { pollInterval: 60000 }, ['onPoll']);
  await page.waitForTimeout(150);
  const before = await pollCount(page);
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await page.waitForTimeout(250);
  expect(await pollCount(page) - before, 'returning to a hidden tab fires one poll').toBe(1);
});

// updatedAt: "updatedAt is set" → "the header clock states when the runs were last read; absent, the header
// states no time at all and no run's own clock moves into it".
test('job-monitor prop updatedAt set states when the runs were last read @job-monitor', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  const stamp = partOf(page, 'timestamp');
  expect(await stamp.getAttribute('hidden'), 'the header clock is in the frame').toBeNull();
  expect(((await stamp.textContent()) ?? '').trim(), 'and it reads as an update time').toMatch(/^Updated /);
});

test('job-monitor prop updatedAt absent states no time at all @job-monitor', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await drive(page, DEFAULT.id, { updatedAt: undefined });
  const stamp = partOf(page, 'timestamp');
  expect(await stamp.getAttribute('hidden'), 'no updatedAt hides the header clock').not.toBeNull();
  expect(((await stamp.textContent()) ?? '').trim(), "no run's own clock moves into the header").toBe('');
});

// paused: "paused is true" → "polling stops and every non-terminal run renders on-hold with its
// progress-cell withheld".
test('job-monitor prop paused true holds every non-terminal run and stops polling @job-monitor', async ({ page }) => {
  await openStory(page, BASE, PAUSED, THEME);
  expect(await rootState(page), 'the paused frame is carried').toContain('paused');
  expect(await rootState(page), 'and every held run reads on-hold').toContain('on-hold');
  expect(await wordOf(page), 'a held run says On hold').toBe('On hold');
  expect(await item(page, 0).locator(part('progress-cell')).count(), 'a held run withholds its progress cell').toBe(0);
  // Polling is stopped: an armed interval with the monitor paused never fires.
  await drive(page, PAUSED.id, { pollInterval: 300 }, ['onPoll']);
  await page.waitForTimeout(1000);
  expect(await pollCount(page), 'a paused monitor never polls').toBe(0);
});

// ── keyboard — key by key ─────────────────────────────────────────────────────────────────────────────

for (const key of ['Enter', 'Space'] as const) {
  test(`job-monitor keyboard ${key} activates the focused run's toolbar action @job-monitor`, async ({ page }) => {
    await openStory(page, BASE, FAILED, THEME);
    await drive(page, FAILED.id, { onRetry: undefined }, ['onRetry']);
    const retry = toolbarControls(page, 0).first();
    await retry.focus();
    await page.keyboard.press(key === 'Space' ? 'Space' : 'Enter');
    expect(await namesOf(page), `${key} activates the focused toolbar action`).toContain('onRetry');
    expect((await calls(page)).find((c) => c.name === 'onRetry')?.args[0], 'the failed steps are the payload')
      .toEqual(['l']);
  });
}

test('job-monitor keyboard Escape collapses the focused run @job-monitor', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  expect(await item(page, 0).getAttribute('data-state'), 'the run starts expanded').toContain('expanded');
  await toggleOf(page, 0).focus();
  await page.keyboard.press('Escape');
  expect(await item(page, 0).getAttribute('data-state'), 'Escape collapses the run the reader is in').toContain('collapsed');
});

// ── focus — entry and return, as the contract declares ────────────────────────────────────────────────

test('job-monitor focus entry lands on the first run disclosure control @job-monitor', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await page.keyboard.press('Tab');
  const landed = await page.evaluate(() => {
    const el = document.activeElement as HTMLElement | null;
    const owner = el?.closest('[data-part="item"]') as HTMLElement | null;
    const first = document.querySelector('[data-part="item"]');
    return { isDisclosure: el?.hasAttribute('aria-expanded') ?? false, isFirst: owner != null && owner === first };
  });
  expect(landed.isDisclosure, 'the first focus stop is a disclosure control').toBe(true);
  expect(landed.isFirst, "and it belongs to the first run").toBe(true);
});

test('job-monitor focus return holds on the control that was activated @job-monitor', async ({ page }) => {
  await openStory(page, BASE, FAILED, THEME);
  await drive(page, FAILED.id, { onRetry: undefined }, ['onRetry']);
  const retry = toolbarControls(page, 0).first();
  await retry.focus();
  await page.keyboard.press('Enter');
  const active = await page.evaluate(() => {
    const el = document.activeElement as HTMLElement | null;
    return { tag: el?.tagName.toLowerCase() ?? '', inToolbar: !!el?.closest('[data-part="toolbar"]') };
  });
  expect(active.tag, 'focus returns to the activated control').toBe('button');
  expect(active.inToolbar, 'which is the toolbar control that was activated').toBe(true);
});

// ── states — each declared state's visible difference ─────────────────────────────────────────────────

test('job-monitor state queued says Queued and carries no progress cell @job-monitor', async ({ page }) => {
  await openStory(page, BASE, QUEUED, THEME);
  expect(await rootState(page), 'the queued state is carried').toContain('queued');
  expect(await wordOf(page), 'the run states its word').toBe('Queued');
  expect(await item(page, 0).locator(part('progress-cell')).count(), 'a queued run measures nothing').toBe(0);
});

test('job-monitor state running says Running and turns its glyph @job-monitor', async ({ page }) => {
  await openStory(page, BASE, RUNNING, THEME);
  expect(await rootState(page), 'the running state is carried').toContain('running');
  expect(await wordOf(page), 'the run states its word').toBe('Running');
  const glyph = item(page, 0).locator(`${part('state')} svg`).first();
  expect(await glyph.evaluate((el) => getComputedStyle(el as Element).animationName), 'the running glyph turns').not.toBe('none');
});

test('job-monitor state failed says Failed and names the step that failed @job-monitor', async ({ page }) => {
  await openStory(page, BASE, FAILED, THEME);
  expect(await rootState(page), 'the failed state is carried').toContain('failed');
  expect(await wordOf(page), 'the run says Failed, never a step name').toBe('Failed');
  const cause = runErrorOf(page, 0);
  expect(await cause.isHidden(), 'the cause is in the frame').toBe(false);
  expect(((await cause.textContent()) ?? ''), 'and it names the step that failed').toContain('Load into the warehouse failed');
});

test('job-monitor state succeeded says Succeeded and offers no action @job-monitor', async ({ page }) => {
  await openStory(page, BASE, SUCCEEDED, THEME);
  expect(await rootState(page), 'the succeeded state is carried').toContain('succeeded');
  expect(await wordOf(page), 'the run states its word').toBe('Succeeded');
  expect(await item(page, 0).locator(part('toolbar')).count(), 'a finished run offers nothing').toBe(0);
});

test('job-monitor state partial says Partly failed and counts the failed steps @job-monitor', async ({ page }) => {
  await openStory(page, BASE, PARTIAL, THEME);
  expect(await rootState(page), 'the partial state is carried').toContain('partial');
  expect(await wordOf(page), 'the run states its word').toContain('Partly failed');
  expect(((await runErrorOf(page, 0).textContent()) ?? ''), 'the cause counts the steps that failed').toContain('2 of 3 steps failed');
});

test('job-monitor state on-hold says On hold and withholds its progress cell @job-monitor', async ({ page }) => {
  await openStory(page, BASE, ONHOLD, THEME);
  expect(await rootState(page), 'the on-hold state is carried').toContain('on-hold');
  expect(await wordOf(page), 'a paused run states its word').toContain('On hold');
  expect(await item(page, 0).locator(part('progress-cell')).count(), 'a frozen run measures nothing').toBe(0);
});

test('job-monitor state paused holds every non-terminal run and carries the paused frame @job-monitor', async ({ page }) => {
  await openStory(page, BASE, PAUSED, THEME);
  expect(await rootState(page), 'the paused frame is carried').toContain('paused');
  expect(await rootState(page), 'and the held run reads on-hold').toContain('on-hold');
  expect(await wordOf(page), 'the held run states its word').toContain('On hold');
});

test('job-monitor state expanded shows a row per step @job-monitor', async ({ page }) => {
  await openStory(page, BASE, EXPANDED, THEME);
  expect(await rootState(page), 'the expanded frame is carried').toContain('expanded');
  expect(await item(page, 0).getAttribute('data-state'), 'the run is expanded').toContain('expanded');
  expect(await item(page, 0).locator(part('row')).count(), 'an expanded run renders a row per step').toBeGreaterThan(0);
});

test('job-monitor state collapsed hides the rows the expanded frame shows @job-monitor', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  expect(await item(page, 0).locator(part('row')).count(), 'the run starts with its rows shown').toBeGreaterThan(0);
  await toggleOf(page, 0).click();
  expect(await item(page, 0).getAttribute('data-state'), 'the run reads collapsed').toContain('collapsed');
  expect(await rootState(page), 'and the frame carries collapsed').toContain('collapsed');
  expect(await item(page, 0).locator('ul[hidden]').count(), 'a collapsed run hides its steps').toBe(1);
});

test('job-monitor state loading stands in the skeleton and claims no run @job-monitor', async ({ page }) => {
  await openStory(page, BASE, LOADING, THEME);
  expect(await rootState(page), 'the loading state is carried').toContain('loading');
  expect(await items(page).count(), 'nothing is claimed before the runs arrive').toBe(0);
  expect(await page.locator(`${part('skeleton')} > *`).count(), 'the skeleton renders a bone per pending run').toBeGreaterThan(0);
});

test('job-monitor state error states the cause once on the run and the message on the step @job-monitor', async ({ page }) => {
  await openStory(page, BASE, ERROR, THEME);
  expect(await rootState(page), 'the error state is carried').toContain('error');
  const stepError = item(page, 0).locator(`${part('row')} ${part('error')}`).first();
  expect(await stepError.isHidden(), "the failing step carries the source's message").toBe(false);
  expect(((await stepError.textContent()) ?? ''), 'and it is the message itself').toContain('upstream 502 from the ledger');
  const cause = runErrorOf(page, 0);
  expect(await cause.isHidden(), 'the run states a cause of its own').toBe(false);
  expect(((await cause.textContent()) ?? ''), 'and never restates the message').not.toContain('upstream 502 from the ledger');
  expect(((await cause.textContent()) ?? ''), 'and reports how far the run had got').toContain('50% complete');
});

test('job-monitor state empty states No runs and claims no item @job-monitor', async ({ page }) => {
  await openStory(page, BASE, EMPTY, THEME);
  expect(await rootState(page), 'the empty state is carried').toContain('empty');
  expect(await items(page).count(), 'no run is claimed').toBe(0);
  const emptyPart = partOf(page, 'empty');
  expect(await emptyPart.isHidden(), 'the empty part is shown').toBe(false);
  expect(((await emptyPart.textContent()) ?? ''), 'and it says so').toContain('No runs');
});

// ── stress fixtures that apply ──────────────────────────────────────────────────────────────────────
// The stress data the contract declares for `runs` lives in `JobMonitor.fixtures.ts`; the author spec drives
// whatever that fixture file exports and nothing the fixture file does not.
import { stressArgs } from '../../job-monitor/JobMonitor.fixtures';
for (const [kind, value] of Object.entries(stressArgs.runs ?? {}) as [string, Run[]][]) {
  test(`job-monitor stress runs ${kind} renders one item per run @job-monitor`, async ({ page }) => {
    await openStory(page, BASE, DEFAULT, THEME);
    await drive(page, DEFAULT.id, { runs: value });
    expect(await items(page).count(), `the ${kind} runs set renders one item per run`).toBe(value.length);
  });
}
