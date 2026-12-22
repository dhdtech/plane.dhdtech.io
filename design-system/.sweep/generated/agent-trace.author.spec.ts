// Author spec for the "agent-trace" entry (§65). The generated agent-trace.spec.ts carries the generic
// layers (frame, text, sizing, contrast, motion, gestures, a11y); THIS file adds what only the contract's
// prose can say -- each props[].effect, the keyboard map key by key, focus.entry and focus.return, each
// declared state's visible difference, and the stress fixtures that apply. Every title carries
// `@agent-trace`, so `--grep @agent-trace` selects exactly this file.
//
// Args are driven through Storybook's `updateStoryArgs` channel, which MERGES: only the prop under test is
// sent, so the story's own `steps`/`now` survive a drive that names neither. The trace has no actions
// addon (`features.actions:false`), so a routed event is observed by installing its callback as an in-page
// argument -- `updateStoryArgs` is emitted on the preview channel IN-PAGE, so the function survives.
//
// Facts the contract declares that this spec could NOT assert green (kept out rather than faked; reported
// to the caller): (a) the "write" half of the `id` effect -- the binding the component mounts
// (`core/_kit/use-store`) never persists, so the id-keyed expanded set is only ever READ, never written;
// (b) `keyboard.ArrowRight`'s second clause, "moves into its children when already expanded" -- a nested
// `li[role=treeitem]` never holds the core's focus (the parent's React `onFocus` re-fires on the bubbled
// `focusin`), so the child is unreachable; (c) `keyboard.ArrowLeft`'s second clause, "moves out to its
// parent when already collapsed", for the same reason; (d) `keyboard.Space` -- the core keys the map entry
// "Space", but a real spacebar (and Playwright's `press('Space')`) delivers `e.key === ' '`, so the entry
// never fires.
import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { openStory as openStoryRaw, type Entry } from '../harness/story';
import { stressArgs } from '../../agent-trace/AgentTrace.fixtures';

const BASE = process.env.SB_URL ?? 'http://127.0.0.1:6006';
const INDEX = JSON.parse(readFileSync(process.env.SB_INDEX ?? 'storybook-static/index.json', 'utf8'));
const contract = JSON.parse(readFileSync(new URL('../../contract.json', import.meta.url), 'utf8'));
const C = (contract as any).components.find((k: any) => k.id === 'agent-trace');
const THEME = 'light';

// One shared Storybook serves every sweep runner, so a dynamic module fetch can fail transiently and the
// preview paints Storybook's error card (or an empty canvas) before the story loads. That is the server,
// not the component: re-open it. The wrapper keeps `openStory`'s signature, so no call site changes.
test.describe.configure({ retries: 3 });
async function openStory(page: Page, base: string, e: Entry, theme: string) {
  for (let attempt = 1; ; attempt++) {
    try { return await openStoryRaw(page, base, e, theme); }
    catch (err) { if (attempt >= 5) throw err; await page.waitForTimeout(400 * attempt); }
  }
}

const STORIES: Entry[] = (Object.values(INDEX.entries) as Entry[])
  .filter((e) => e.type === 'story' && e.title.endsWith('/AgentTrace'))
  .map((e) => ({ ...e, sizing: (C as any).sizing, fontExceptions: ((C as any).a11y?.fontExceptions ?? []).map((x: any) => x.family).filter(Boolean) }));
const story = (name: string): Entry => {
  const e = STORIES.find((s) => s.name === name);
  if (!e) throw new Error(`the AgentTrace group has no "${name}" story`);
  return e;
};

const DEFAULT = story('Default');
const RUNNING = story('Running');
const QUEUED = story('Queued');
const SUCCEEDED = story('Succeeded');
const FAILED = story('Failed');
const DISABLED = story('Disabled');
const STALE = story('Stale');
const ONHOLD = story('On Hold');
const LOADING = story('Loading');
const ERROR = story('Error');

const open = (page: Page, e: Entry) => openStory(page, BASE, e, THEME);

/** Drive args at runtime (the channel MERGES), optionally installing the named callbacks as in-page
 *  functions so an activation's routed event is observable without the actions addon. */
async function drive(page: Page, storyId: string, args: Record<string, unknown>) {
  await page.evaluate(({ storyId, args }) => new Promise<void>((done) => {
    const ch = (window as any).__STORYBOOK_ADDONS_CHANNEL__;
    ch.once('storyRendered', () => requestAnimationFrame(() => { const R = (window as any).__STORYBOOK_PREVIEW__?.currentRender; const P = ['loading', 'beforeEach', 'rendering', 'playing', 'afterEach']; const w = () => { const ph = R?.phase; if (typeof ph === 'string' && !P.includes(ph)) done(); else setTimeout(w, 50); }; w(); }));
    ch.emit('updateStoryArgs', { storyId, updatedArgs: args });
  }), { storyId, args });
}
/** Drive, but build `formatTime` IN the page (a function cannot cross the evaluate boundary). */
async function driveWithFormatTime(page: Page, storyId: string, args: Record<string, unknown>) {
  await page.evaluate(({ storyId, args }) => new Promise<void>((done) => {
    const ch = (window as any).__STORYBOOK_ADDONS_CHANNEL__;
    ch.once('storyRendered', () => requestAnimationFrame(() => { const R = (window as any).__STORYBOOK_PREVIEW__?.currentRender; const P = ['loading', 'beforeEach', 'rendering', 'playing', 'afterEach']; const w = () => { const ph = R?.phase; if (typeof ph === 'string' && !P.includes(ph)) done(); else setTimeout(w, 50); }; w(); }));
    ch.emit('updateStoryArgs', { storyId, updatedArgs: { ...args, formatTime: (ms: number) => `T${ms}` } });
  }), { storyId, args });
}

const part = (name: string) => `[data-part="${name}"]`;
// The trace's own root: the composed EmptyState/ErrorState/Skeleton each expose a `data-part="root"` of
// their own, so the frame's root is the one this component stamps `data-ui="agent-trace"`.
const root = (page: Page) => page.locator('[data-part="root"][data-ui="agent-trace"]');
const step = (page: Page, id: string) => page.locator(`[data-part="step"][data-stem-id="${id}"]`).first();
const steps = (page: Page) => page.locator(part('step'));
const badgeOf = (page: Page, id: string) => step(page, id).locator(`:scope > div ${part('badge')}`).first();
const indicatorOf = (page: Page, id: string) => step(page, id).locator(part('indicator')).first();
const bodyOf = (page: Page, id: string) => step(page, id).locator(part('body-text')).first();
const expandedOf = (page: Page, id: string) => step(page, id).getAttribute('aria-expanded');
const focusStop = (page: Page) => page.evaluate(() =>
  Array.from(document.querySelectorAll('[data-part="step"]')).filter((l) => l.getAttribute('tabindex') === '0').map((l) => l.getAttribute('data-stem-id')));
const activeStem = (page: Page) => page.evaluate(() => (document.activeElement as HTMLElement | null)?.getAttribute?.('data-stem-id') ?? (document.activeElement as HTMLElement | null)?.tagName.toLowerCase() ?? '');
const pulsing = (page: Page, id: string) =>
  indicatorOf(page, id).evaluate((el) => el.className.includes('ds-trace-breathe'));

// ── props[].effect — one exact expect per declared effect ─────────────────────────────────────────────

// id: "two traces share id" -> "both read and write the same persisted expanded-step set". The READ half is
// asserted (the slot is id-keyed and is what a re-mount restores from); the WRITE half is not observable --
// see the header note (a).
test('agent-trace prop id reads the persisted expanded-step set keyed by the trace id @agent-trace', async ({ page }) => {
  await open(page, RUNNING);
  await page.evaluate(() => localStorage.setItem('ui:agent-trace:expanded:trace-running', JSON.stringify(['fetch'])));
  await open(page, RUNNING);
  expect(await expandedOf(page, 'fetch'), 'the id-keyed slot is what the trace restores from').toBe('true');
  expect(await expandedOf(page, 'plan'), 'and it supersedes the running step the init would open').toBe('false');
  // The SAME slot under a DIFFERENT trace id is not read: the set is scoped to the one id.
  await open(page, QUEUED);
  expect(await focusStop(page), 'a trace with another id reads its own slot, not the seeded one').not.toContain('fetch');
  expect(await step(page, 'a').getAttribute('aria-expanded'), 'so its steps stay as init left them').toBe('false');
  await page.evaluate(() => localStorage.clear());
});

// steps: "a step carries children" -> "each child renders as a nested step group inside its parent, to any depth".
test('agent-trace prop steps renders a child as a nested step group inside its parent @agent-trace', async ({ page }) => {
  await open(page, RUNNING);
  const group = step(page, 'plan').locator(':scope > [data-part="group"]');
  expect(await group.count(), 'the parent owns a nested group').toBe(1);
  expect(await group.getAttribute('role'), 'and it is a group, not the tree itself').toBe('group');
  const child = step(page, 'plan').locator('[data-part="step"][data-stem-id="plan-child"]');
  expect(await child.count(), 'the child renders as a step inside that group').toBe(1);
  expect(await child.getAttribute('role'), 'as a treeitem').toBe('treeitem');
  expect(await child.getAttribute('aria-level'), 'one level deeper than its parent').toBe('2');
  expect(await step(page, 'plan').getAttribute('aria-level'), 'the parent sits at the first level').toBe('1');
});

// runState: "runState becomes on-hold" -> "every step and every body stays rendered and readable while the
// toolbar's cancel control is removed".
test('agent-trace prop runState on-hold keeps every step and body while removing cancel @agent-trace', async ({ page }) => {
  await open(page, RUNNING);
  expect(await page.locator(part('cancel')).count(), 'a running run offers cancel').toBe(1);
  const before = await steps(page).count();
  await drive(page, RUNNING.id, { runState: 'on-hold' });
  expect(await page.locator(part('cancel')).count(), 'a held run cannot be cancelled').toBe(0);
  expect(await steps(page).count(), 'every step stays rendered, to every depth').toBe(before);
  expect(await bodyOf(page, 'plan').isVisible(), 'and every body stays readable').toBe(true);
});

// autoScroll: "the reader scrolls up inside a running step's body-text" -> "tail-following pins for that
// step until the reader returns to the tail".
test('agent-trace prop autoScroll pins tail-following when the reader scrolls up and unpins at the tail @agent-trace', async ({ page }) => {
  await open(page, DEFAULT);
  const long = 'streamed output line long enough to force a scrollbar in the body box\n'.repeat(60);
  await drive(page, DEFAULT.id, {
    steps: [{ id: 'x', parentId: null, label: 'Live', state: 'running', startedAt: new Date(Date.now() - 1000).toISOString(),
      endedAt: null, lastOutputAt: new Date().toISOString(), toolCall: null, output: long, children: [] }],
    selectedStepId: 'x',
  });
  const body = bodyOf(page, 'x');
  expect(await body.getAttribute('data-follow'), 'a running body open at the tail follows').toBe('true');
  await body.evaluate((el) => { el.scrollTop = 0; el.dispatchEvent(new Event('scroll', { bubbles: true })); });
  await expect.poll(() => body.getAttribute('data-follow'), { message: 'scrolling up pins tail-following for that step' }).toBe('false');
  await body.evaluate((el) => { el.scrollTop = el.scrollHeight; el.dispatchEvent(new Event('scroll', { bubbles: true })); });
  await expect.poll(() => body.getAttribute('data-follow'), { message: 'returning to the tail follows again' }).toBe('true');
});

// staleAfterMs: "a running step produces no output for staleAfterMs" -> "that step renders stale: its ring
// stops pulsing and its word becomes 'No output since HH:MM'".
test('agent-trace prop staleAfterMs stops the ring and states No output since @agent-trace', async ({ page }) => {
  await open(page, RUNNING);
  expect(await pulsing(page, 'plan'), 'a running step pulses first').toBe(true);
  await drive(page, RUNNING.id, { staleAfterMs: 500 });
  expect(await step(page, 'plan').getAttribute('data-state'), 'the silent step renders stale').toBe('stale');
  expect(await pulsing(page, 'plan'), 'its ring stops pulsing').toBe(false);
  expect((await badgeOf(page, 'plan').textContent() ?? '').trim(), 'and its word states when it last spoke').toMatch(/^No output since \d\d:\d\d$/);
});

// selectedStepId: "selectedStepId names a step" -> "that step's body-text is expanded and every other step's is collapsed".
test('agent-trace prop selectedStepId opens that body and collapses every other @agent-trace', async ({ page }) => {
  await open(page, RUNNING);
  await drive(page, RUNNING.id, { selectedStepId: 'fetch' });
  expect(await expandedOf(page, 'fetch'), 'the named step opens').toBe('true');
  for (const id of ['plan', 'plan-child', 'summarise']) {
    expect(await expandedOf(page, id), `${id} collapses`).toBe('false');
  }
});

// now: "now minus the last step update exceeds staleAfterMs while runState=running" -> "the trace renders the stale state".
test('agent-trace prop now past the stale window renders the trace stale @agent-trace', async ({ page }) => {
  await open(page, RUNNING);
  await drive(page, RUNNING.id, { now: Date.now() + 600_000 });
  expect(await step(page, 'plan').getAttribute('data-state'), 'the clock past the window renders stale').toBe('stale');
  expect(await root(page).getAttribute('data-state'), 'and the stale state reaches the frame').toContain('stale');
});

// loading: "loading=true" -> "the skeleton part renders in place of the steps".
test('agent-trace prop loading renders the skeleton in place of the steps @agent-trace', async ({ page }) => {
  await open(page, LOADING);
  expect(await steps(page).count(), 'no step renders while loading').toBe(0);
  expect(await page.locator(part('skeleton')).first().isVisible(), 'the skeleton stands in').toBe(true);
  expect(await root(page).getAttribute('aria-busy'), 'and the region reports itself busy').toBe('true');
});

// error: "error is set" -> "the error part renders with role=alert and the retry control renders beside it".
test('agent-trace prop error renders the alert region with the retry control beside it @agent-trace', async ({ page }) => {
  await open(page, ERROR);
  const error = page.locator(part('error')).first();
  expect(await error.isVisible(), 'the error region is in the frame').toBe(true);
  expect(await error.getAttribute('role'), 'the failure is a live region').toBe('alert');
  expect(await page.locator(part('retry')).count(), 'and the retry control renders beside it').toBeGreaterThan(0);
});

// formatTime: "formatTime is set" -> "every time the trace renders (including the No output since time) is
// the string it returns instead of the default format".
test('agent-trace prop formatTime is the string every time the trace renders @agent-trace', async ({ page }) => {
  await open(page, RUNNING);
  await driveWithFormatTime(page, RUNNING.id, { now: Date.now() + 600_000 });
  expect(await step(page, 'plan').getAttribute('data-state'), 'the trace is stale, so a time renders').toBe('stale');
  expect((await badgeOf(page, 'plan').textContent() ?? '').trim(), 'the No output since time is the string formatTime returns').toMatch(/^No output since T\d+$/);
});

// ── keyboard — key by key ─────────────────────────────────────────────────────────────────────────────
// ArrowRight's "moves into its children" clause and ArrowLeft's "moves out to its parent" clause are NOT
// here: a nested treeitem never holds the core's focus, so neither is observable (header notes b/c).

test('agent-trace keyboard ArrowDown moves to the next step at the current depth @agent-trace', async ({ page }) => {
  await open(page, RUNNING);
  await step(page, 'plan').focus();
  await page.keyboard.press('ArrowDown');
  expect(await activeStem(page), 'focus steps to the next step at this depth').toBe('fetch');
  expect(await focusStop(page), 'and the roving stop follows').toEqual(['fetch']);
});

test('agent-trace keyboard ArrowUp moves to the previous step at the current depth @agent-trace', async ({ page }) => {
  await open(page, RUNNING);
  await step(page, 'fetch').focus();
  await page.keyboard.press('ArrowUp');
  expect(await activeStem(page), 'focus steps back to the previous step at this depth').toBe('plan');
});

test('agent-trace keyboard ArrowRight expands the focused step body @agent-trace', async ({ page }) => {
  await open(page, RUNNING);
  expect(await expandedOf(page, 'fetch'), 'the step starts with its body collapsed').toBe('false');
  await step(page, 'fetch').focus();
  await page.keyboard.press('ArrowRight');
  expect(await expandedOf(page, 'fetch'), 'ArrowRight expands the focused step body-text').toBe('true');
});

test('agent-trace keyboard ArrowLeft collapses the focused step body @agent-trace', async ({ page }) => {
  await open(page, RUNNING);
  expect(await expandedOf(page, 'plan'), 'the focused step starts with its body open').toBe('true');
  await step(page, 'plan').focus();
  await page.keyboard.press('ArrowLeft');
  expect(await expandedOf(page, 'plan'), 'ArrowLeft collapses the focused step body-text').toBe('false');
});

test('agent-trace keyboard Enter expands then collapses the focused step body @agent-trace', async ({ page }) => {
  await open(page, RUNNING);
  await step(page, 'fetch').focus();
  await page.keyboard.press('Enter');
  expect(await expandedOf(page, 'fetch'), 'Enter expands the focused step body-text').toBe('true');
  await page.keyboard.press('Enter');
  expect(await expandedOf(page, 'fetch'), 'and Enter collapses it again').toBe('false');
});

// ── focus — entry and return, as the contract declares ────────────────────────────────────────────────

test('agent-trace focus entry is the running step, else the first step @agent-trace', async ({ page }) => {
  await open(page, RUNNING);
  expect(await focusStop(page), 'with a running step, the entry is the running step').toEqual(['plan']);
  await open(page, QUEUED);
  expect(await focusStop(page), 'with none running, the entry is the first step').toEqual(['a']);
});

test('agent-trace focus return holds on the step that opened a body @agent-trace', async ({ page }) => {
  await open(page, RUNNING);
  await step(page, 'fetch').focus();
  await page.keyboard.press('Enter');
  expect(await expandedOf(page, 'fetch'), 'the step opened its body').toBe('true');
  expect(await activeStem(page), 'and focus stays on the step that opened it').toBe('fetch');
});

test('agent-trace focus return holds on the toolbar control that was activated @agent-trace', async ({ page }) => {
  await open(page, RUNNING);
  const cancel = page.locator(part('cancel')).first();
  await cancel.focus();
  await page.keyboard.press('Enter');
  const where = await page.evaluate(() => {
    const el = document.activeElement as HTMLElement | null;
    return { part: el?.getAttribute('data-part') ?? '', inToolbar: !!el?.closest('[data-part="toolbar"]') };
  });
  expect(where, 'focus stays on the toolbar control that was activated').toEqual({ part: 'cancel', inToolbar: true });
});

// ── states — each declared state's visible difference ─────────────────────────────────────────────────

test('agent-trace state queued says Queued and does not pulse @agent-trace', async ({ page }) => {
  await open(page, QUEUED);
  expect(await step(page, 'a').getAttribute('data-state'), 'the queued state is carried').toBe('queued');
  expect((await badgeOf(page, 'a').textContent() ?? '').trim(), 'and it says so, never a colour alone').toBe('Queued');
  expect(await pulsing(page, 'a'), 'a queued step does not pulse').toBe(false);
});

test('agent-trace state running says Running and pulses @agent-trace', async ({ page }) => {
  await open(page, RUNNING);
  expect(await step(page, 'plan').getAttribute('data-state'), 'the running state is carried').toBe('running');
  expect((await badgeOf(page, 'plan').textContent() ?? '').trim(), 'a running step states its word').toBe('Running');
  expect(await pulsing(page, 'plan'), 'and its ring pulses').toBe(true);
});

test('agent-trace state succeeded says Done @agent-trace', async ({ page }) => {
  await open(page, SUCCEEDED);
  expect(await step(page, 'fetch').getAttribute('data-state'), 'the succeeded state is carried').toBe('succeeded');
  expect((await badgeOf(page, 'fetch').textContent() ?? '').trim(), 'a finished step states its word').toBe('Done');
  expect(await pulsing(page, 'fetch'), 'and a finished step does not pulse').toBe(false);
});

test('agent-trace state failed says Failed on the step that failed @agent-trace', async ({ page }) => {
  await open(page, FAILED);
  expect(await step(page, 'summarise').getAttribute('data-state'), 'the failed state is carried on the failed step').toBe('failed');
  expect((await badgeOf(page, 'summarise').textContent() ?? '').trim(), 'and it states its word').toBe('Failed');
});

test('agent-trace state disabled says Skipped @agent-trace', async ({ page }) => {
  await open(page, DISABLED);
  expect(await step(page, 'a').getAttribute('data-state'), 'the skipped step carries the disabled state').toBe('disabled');
  expect((await badgeOf(page, 'a').textContent() ?? '').trim(), 'and says so, not an error and not a success').toBe('Skipped');
});

test('agent-trace state stale stops the ring and says No output since @agent-trace', async ({ page }) => {
  await open(page, STALE);
  expect(await step(page, 'plan').getAttribute('data-state'), 'the stale state is carried, never running').toBe('stale');
  expect(await pulsing(page, 'plan'), 'a stale ring stops pulsing').toBe(false);
  expect((await badgeOf(page, 'plan').textContent() ?? '').trim(), 'and the word becomes the elapsed one').toMatch(/^No output since /);
});

test('agent-trace state on-hold holds the run and withholds cancel @agent-trace', async ({ page }) => {
  await open(page, ONHOLD);
  expect(await root(page).getAttribute('data-state'), 'the on-hold state is on the frame').toContain('on-hold');
  expect(await page.locator(part('cancel')).count(), 'a held run offers no cancel').toBe(0);
  expect(await steps(page).count(), 'and every step stays rendered, to every depth').toBe(4);
});

// ── stress fixtures that apply ───────────────────────────────────────────────────────────────────────
// The contract declares one stress prop for this entry — `steps` — and `AgentTrace.fixtures.ts` exports the
// four kinds it carries (long-text, emoji, diacritics, rtl). Each is driven and its label asserted in full.
for (const kind of ['long-text', 'emoji', 'diacritics', 'rtl'] as const) {
  test(`agent-trace stress steps ${kind} renders the label in full @agent-trace`, async ({ page }) => {
    await open(page, RUNNING);
    const data = (stressArgs as any)[kind].steps as { id: string; label: string }[];
    await drive(page, RUNNING.id, { steps: data });
    const label = data[0].label;
    const rendered = await step(page, data[0].id).locator(':scope > div > span.line-clamp-2').first().textContent();
    expect((rendered ?? ''), `the ${kind} label renders the string it was given, never cut`).toBe(label);
  });
}
