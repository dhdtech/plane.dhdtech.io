// Author spec for the "workflow-control" entry (§43). The generated workflow-control.spec.ts carries the
// generic layers (frame, text, sizing, contrast, motion, gestures); THIS file adds what only the contract's
// prose can say -- each props[].effect, the keyboard map key by key, focus.entry/focus.return, each declared
// state's visible difference and the stress fixtures that apply. Every title carries `@workflow-control`, so
// `--grep @workflow-control` selects exactly this file.
//
// Storybook has NO actions addon (`features.actions:false`), so a routed event is observed by installing the
// callback as an argument: `updateStoryArgs` is emitted on the preview channel IN-PAGE, so a function built
// here survives and fires when the component emits it.
//
// The composed primitives re-use part names (`panel`, `control`, `trigger`, `helper`, `badge`, `indicator`,
// `row`) — Button renders an `indicator` slot in EVERY frame and InputTextarea renders its own `helper` and
// `badge` — so every query is scoped to this component's own tree, never a bare `[data-part]`.
import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { openStory, setArgs, type Entry } from '../harness/story';
import { RECORD, TRANSITIONS, HISTORY, stressArgs } from '../../workflow-control/WorkflowControl.fixtures';

const BASE = process.env.SB_URL ?? 'http://127.0.0.1:6006';
const INDEX = JSON.parse(readFileSync(process.env.SB_INDEX ?? 'storybook-static/index.json', 'utf8'));
const contract = JSON.parse(readFileSync(new URL('../../contract.json', import.meta.url), 'utf8'));
const C = (contract as any).components.find((k: any) => k.id === 'workflow-control');
const THEME = 'light';

const STORIES: Entry[] = (Object.values(INDEX.entries) as Entry[])
  .filter((e) => e.type === 'story' && e.title.endsWith('/WorkflowControl'))
  .map((e) => ({ ...e, sizing: (C as any).sizing }));
const story = (name: string): Entry => {
  const e = STORIES.find((s) => s.name === name);
  if (!e) throw new Error(`the WorkflowControl group has no "${name}" story`);
  return e;
};

const DEFAULT = story('Default');
const S = {
  loading: story('Loading'),
  saving: story('Saving'),
  succeeded: story('Succeeded'),
  failed: story('Failed'),
  error: story('Error'),
  disabled: story('Disabled'),
};

const HOST = '[data-ui="workflow-control"]';
const T = {
  root: (p: Page) => p.locator(HOST),
  toolbar: (p: Page) => p.locator(`${HOST} [data-part="toolbar"]`),
  moves: (p: Page) => p.locator(`${HOST} [data-part="toolbar"] [data-part="control"]`),
  move: (p: Page, label: string) => p.locator(`${HOST} [data-part="toolbar"] [data-part="control"]`).filter({ hasText: label }),
  panel: (p: Page) => p.locator(`${HOST} [data-part="panel"]`),
  field: (p: Page) => p.locator(`${HOST} [data-part="panel"] textarea[data-part="field"]`),
  commit: (p: Page) => p.locator(`${HOST} [data-part="panel"] [data-part="control"]`),
  helper: (p: Page) => p.locator(`${HOST} [data-part="panel"] > [data-part="helper"]`),
  error: (p: Page) => p.locator(`${HOST} > [data-part="error"]`),
  indicator: (p: Page) => p.locator(`${HOST} > [data-part="indicator"]`),
  rows: (p: Page) => p.locator(`${HOST} [data-part="row"]`),
  skeletons: (p: Page) => p.locator(`${HOST} [data-part="toolbar"] > [data-part="skeleton"]`),
};
const stateOf = (p: Page) => T.root(p).getAttribute('data-state');
const panelOpen = (p: Page) => T.panel(p).isVisible();
const moveTexts = async (p: Page) => (await T.moves(p).allTextContents()).map((s) => s.trim());
const focusedIs = (locator: ReturnType<typeof T.root>) => locator.evaluate((el) => el === el.ownerDocument.activeElement);

// §43 persists the in-progress draft under `ui:workflow-control:draft:<record id>`; a draft left by an
// earlier frame would restore an open panel into a later one. Retire this component's own keys before the
// story mounts, and nothing else.
test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.addInitScript(() => {
    try {
      for (let i = window.localStorage.length - 1; i >= 0; i -= 1) {
        const k = window.localStorage.key(i);
        if (k && k.startsWith('ui:workflow-control:draft:')) window.localStorage.removeItem(k);
      }
    } catch { /* storage unavailable is not an error */ }
  });
});

/** Drive args at runtime, installing the named callbacks as in-page functions so an activation's routed
 *  event is observable without the actions addon. Waits for the re-render before returning. */
async function drive(page: Page, storyId: string, args: Record<string, unknown>, handlers: string[] = []) {
  await page.evaluate(({ storyId, args, handlers }) => new Promise<void>((done) => {
    const w = window as any;
    w.__wcCalls = [];
    const next: Record<string, unknown> = { ...args };
    for (const h of handlers) next[h] = (...a: unknown[]) => w.__wcCalls.push({ name: h, args: a });
    const ch = w.__STORYBOOK_ADDONS_CHANNEL__;
    ch.once('storyRendered', () => requestAnimationFrame(() => { const R = (window as any).__STORYBOOK_PREVIEW__?.currentRender; const P = ['loading', 'beforeEach', 'rendering', 'playing', 'afterEach']; const w = () => { const ph = R?.phase; if (typeof ph === 'string' && !P.includes(ph)) done(); else setTimeout(w, 50); }; w(); }));
    ch.emit('updateStoryArgs', { storyId, updatedArgs: next });
  }), { storyId, args, handlers });
}
const calls = (page: Page) => page.evaluate(() => (window as any).__wcCalls as { name: string; args: unknown[] }[]);

// ── props[].effect — one exact expect per declared effect ────────────────────────────────────────────

test('workflow-control prop record changing record.id dismisses an open rationale panel without committing @workflow-control', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await drive(page, DEFAULT.id, {}, ['onSubmit']);
  await T.move(page, 'Reject').click({ force: true });
  await expect(await panelOpen(page), 'the requiring move opened the panel').toBe(true);
  await setArgs(page, DEFAULT.id, { record: { ...RECORD, id: 'WF-9001' } });
  await expect(await panelOpen(page), 'a changed record.id dismisses the open panel without committing').toBe(false);
  expect((await calls(page)).map((c) => c.name), 'nothing was committed on the record change').not.toContain('onSubmit');
});

test('workflow-control prop state renders exactly the transitions whose from equals the new state @workflow-control', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  const mixed = [
    { from: 'pending', to: 'approved', label: 'Approve the amendment' },
    { from: 'pending', to: 'rejected', label: 'Reject', requiresRationale: true },
    { from: 'approved', to: 'archived', label: 'Archive' },
  ];
  await drive(page, DEFAULT.id, { transitions: mixed, state: 'pending', history: [] });
  await expect(await moveTexts(page), 'every transition whose from is the current state renders').toEqual(['Approve the amendment', 'Reject']);
  await setArgs(page, DEFAULT.id, { state: 'approved' });
  await expect(await moveTexts(page), 'a state change renders exactly the transitions whose from equals it, and every other is absent').toEqual(['Archive']);
});

test('workflow-control prop transitions with allowed=false renders its control disabled with blockedReason in its description @workflow-control', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  const refused = TRANSITIONS.find((t) => t.allowed === false)!;
  const control = T.move(page, refused.label!);
  await expect(await control.getAttribute('aria-disabled'), 'a refused move is disabled, never enabled').toBe('true');
  const id = await control.getAttribute('aria-describedby');
  const reason = await page.evaluate((ref) => (ref ? document.getElementById(ref)?.textContent?.trim() ?? '' : ''), id);
  expect(reason, 'the blockedReason is the control’s accessible description').toBe(refused.blockedReason);
});

test('workflow-control prop rationaleMinLength keeps the commit disabled and the helper counting while the rationale is short @workflow-control', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await drive(page, DEFAULT.id, { rationaleMinLength: 6 });
  await T.move(page, 'Reject').click({ force: true });
  await T.field(page).fill('abc', { force: true });
  await expect(await T.commit(page).getAttribute('aria-disabled'), 'the commit stays disabled below the declared floor').toBe('true');
  await expect(await T.helper(page).textContent(), 'the helper states the remaining characters').toContain('3 more characters');
});

test('workflow-control prop history renders one audit row per past move with actor, instant, move and rationale, newest last @workflow-control', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await drive(page, DEFAULT.id, { history: HISTORY, status: [] });
  const rows = T.rows(page);
  await expect(await rows.count(), 'one audit row per past move').toBe(HISTORY.length);
  const first = rows.first();
  const last = rows.last();
  await expect(await last.locator('[data-part="actor"]').textContent(), 'the newest row names who moved it').toBe(HISTORY[HISTORY.length - 1].actor!.name);
  await expect(await last.locator('[data-part="timestamp"]').getAttribute('datetime'), 'the newest row carries its instant').toBe(HISTORY[HISTORY.length - 1].at);
  await expect(await last.textContent(), 'the newest row carries the rationale the move was made for').toContain(HISTORY[HISTORY.length - 1].rationale!);
  const times = await rows.evaluateAll((els) => els.map((el) => Date.parse(el.querySelector('time')?.getAttribute('datetime') ?? '')));
  expect(times, 'the rows read newest last').toEqual([...times].sort((a, b) => a - b));
  await expect(await first.locator('[data-part="actor"]').textContent(), 'the oldest row names its own actor too').toBe(HISTORY[0].actor!.name);
});

test('workflow-control prop saving=true disables every toolbar control and draws the running indicator on the activated one @workflow-control', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  const activated = T.move(page, 'Approve the amendment');
  await activated.click({ force: true });
  await setArgs(page, DEFAULT.id, { saving: true });
  await expect(await stateOf(page), 'the saving state is carried on the root').toContain('saving');
  const off = await T.moves(page).evaluateAll((els) => els.map((el) => el.getAttribute('aria-disabled')));
  expect(off.length > 0 && off.every((v) => v === 'true'), 'every control in the toolbar is disabled while saving').toBe(true);
  expect(await activated.locator('[data-ui="spinner"]').count(), 'the activated control draws the running indicator').toBeGreaterThan(0);
});

test('workflow-control prop error renders the message below the toolbar and leaves the failed move operable @workflow-control', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  const message = 'The workflow engine refused the move: the record was reassigned mid-flight.';
  await drive(page, DEFAULT.id, { error: message });
  await expect(await T.error(page).textContent(), 'the error part renders the message the page supplied').toContain(message);
  const line = await T.error(page).boundingBox();
  const bar = await T.toolbar(page).boundingBox();
  expect(line!.y, 'the error sits below the toolbar').toBeGreaterThanOrEqual(bar!.y + bar!.height - 1);
  await expect(await T.moves(page).first().getAttribute('aria-disabled'), 'the failed move is left operable for a retry').not.toBe('true');
});

// ── keyboard — key by key ─────────────────────────────────────────────────────────────────────────────

test('workflow-control keyboard Tab moves through the transition controls and into the open panel @workflow-control', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await T.moves(page).nth(0).focus();
  await page.keyboard.press('Tab');
  const next = await page.evaluate(() => {
    const host = document.querySelector('[data-ui="workflow-control"]') as HTMLElement;
    const list = Array.from(host.querySelectorAll('[data-part="toolbar"] [data-part="control"]'));
    return list.indexOf(document.activeElement as HTMLElement);
  });
  expect(next, 'Tab moves to the next transition control in the toolbar').toBe(1);

  await T.move(page, 'Reject').click({ force: true });
  await T.moves(page).last().focus();
  await page.keyboard.press('Tab');
  expect(await focusedIs(T.field(page)), 'Tab moves on into the open panel').toBe(true);
});

test('workflow-control keyboard Enter activates the focused transition control and submits from the commit control @workflow-control', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await drive(page, DEFAULT.id, { rationaleMinLength: 4 }, ['onSubmit']);
  await T.move(page, 'Reject').press('Enter');
  await expect(await panelOpen(page), 'Enter activates the focused transition control').toBe(true);
  await T.field(page).fill('Signed off by finance', { force: true });
  await T.commit(page).press('Enter');
  expect((await calls(page)).map((c) => c.name), 'Enter on the commit control submits the panel').toContain('onSubmit');
  await expect(await panelOpen(page), 'the panel closes on submit').toBe(false);
});

test('workflow-control keyboard Space activates the focused transition control @workflow-control', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await T.move(page, 'Reject').press('Space');
  await expect(await panelOpen(page), 'Space activates the focused transition control').toBe(true);
});

test('workflow-control keyboard Mod+Enter submits the panel from the rationale field once the floor is met @workflow-control', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await drive(page, DEFAULT.id, { rationaleMinLength: 4 }, ['onSubmit']);
  await T.move(page, 'Reject').click({ force: true });
  await T.field(page).fill('Signed off by finance', { force: true });
  await T.field(page).press('Control+Enter');
  await expect((await calls(page)).map((c) => c.name), 'Mod+Enter submits from the rationale field once the floor is met').toContain('onSubmit');
  await expect(await panelOpen(page), 'the panel closes on submit').toBe(false);
});

test('workflow-control keyboard Escape dismisses the panel without committing and returns focus to its opener @workflow-control', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await drive(page, DEFAULT.id, {}, ['onSubmit', 'onCancel']);
  const opener = T.move(page, 'Reject');
  await opener.click({ force: true });
  await expect(await panelOpen(page), 'the panel is open').toBe(true);
  await page.keyboard.press('Escape');
  await expect(await panelOpen(page), 'Escape dismisses the open panel').toBe(false);
  await expect(await focusedIs(opener), 'focus returns to the control that opened the panel').toBe(true);
  const names = (await calls(page)).map((c) => c.name);
  expect(names, 'Escape dismisses without committing').not.toContain('onSubmit');
  expect(names, 'and it is reported as a cancel').toContain('onCancel');
});

// ── focus.entry / focus.return — where the contract declares them ────────────────────────────────────

test('workflow-control focus.entry is the rationale field of the panel a transition opened @workflow-control', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await T.move(page, 'Reject').click({ force: true });
  await expect(await panelOpen(page), 'the requiring move opened the panel').toBe(true);
  expect(await focusedIs(T.field(page)), 'the rationale field takes focus when the panel opens').toBe(true);
});

test('workflow-control focus.return is the transition control that opened the panel @workflow-control', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  const opener = T.move(page, 'Reject');
  await opener.click({ force: true });
  await page.keyboard.press('Escape');
  expect(await focusedIs(opener), 'focus returns to the control that opened the panel').toBe(true);
});

// ── states — each declared state's visible difference ───────────────────────────────────────────────

test('workflow-control state loading swaps the toolbar for inert placeholders @workflow-control', async ({ page }) => {
  await openStory(page, BASE, S.loading, THEME);
  await expect(await stateOf(page), 'the loading state is carried').toContain('loading');
  expect(await T.skeletons(page).count(), 'the toolbar is drawn as placeholders at the control geometry').toBe(2);
  expect(await T.moves(page).count(), 'no move is offered while the transitions are unknown').toBe(0);
});

test('workflow-control state saving draws the running indicator @workflow-control', async ({ page }) => {
  await openStory(page, BASE, S.saving, THEME);
  await expect(await stateOf(page), 'the saving state is carried').toContain('saving');
  expect(await T.indicator(page).isVisible(), 'the running indicator is drawn').toBe(true);
});

test('workflow-control state succeeded marks the newest audit row @workflow-control', async ({ page }) => {
  await openStory(page, BASE, S.succeeded, THEME);
  await expect(await stateOf(page), 'the succeeded state is carried').toContain('succeeded');
  expect(await T.rows(page).last().locator('[data-part="badge"]').textContent(), 'the newest row carries the succeeded word').toBe('Succeeded');
});

test('workflow-control state failed marks the newest audit row @workflow-control', async ({ page }) => {
  await openStory(page, BASE, S.failed, THEME);
  await expect(await stateOf(page), 'the failed state is carried').toContain('failed');
  expect(await T.rows(page).last().locator('[data-part="badge"]').textContent(), 'the newest row carries the failed word').toBe('Failed');
});

test('workflow-control state error renders the message line @workflow-control', async ({ page }) => {
  await openStory(page, BASE, S.error, THEME);
  await expect(await stateOf(page), 'the error state is carried').toContain('error');
  expect(await T.error(page).isVisible(), 'the error line is in the frame').toBe(true);
});

test('workflow-control state disabled disables every move @workflow-control', async ({ page }) => {
  await openStory(page, BASE, S.disabled, THEME);
  await expect(await stateOf(page), 'the disabled state is carried').toContain('disabled');
  const off = await T.moves(page).evaluateAll((els) => els.map((el) => el.getAttribute('aria-disabled')));
  expect(off.length > 0 && off.every((v) => v === 'true'), 'every move is present and disabled, never hidden').toBe(true);
});

// ── stress fixtures that apply ───────────────────────────────────────────────────────────────────────

for (const [kind, args] of Object.entries(stressArgs) as [string, Record<string, unknown>][]) {
  test(`workflow-control stress error ${kind} renders the message in full @workflow-control`, async ({ page }) => {
    await openStory(page, BASE, DEFAULT, THEME);
    const message = String(args.error);
    await drive(page, DEFAULT.id, { error: message });
    expect((await T.error(page).textContent()) ?? '', `the ${kind} message renders in full, never cut`).toContain(message);
  });
}
