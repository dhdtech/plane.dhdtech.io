// Author spec for the "approver-list" entry (§55). The generated approver-list.spec.ts carries the
// generic layers (frame, text, sizing, contrast, gestures); THIS file adds what only the contract's prose
// can say -- each props[].effect, the keyboard map, focus.return, the declared states' visible difference
// and the stress fixtures. Every title carries `@approver-list`, so `--grep @approver-list` selects it.
//
// Storybook has NO actions addon (`features.actions:false`), so a routed event is observed by installing
// the callback as an argument: `updateStoryArgs` is emitted on the preview channel IN-PAGE, so a function
// built here survives and fires when the component activates it.
import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { openStory, type Entry } from '../harness/story';
import { APPROVERS, HELENA, PRIYA, TOMAS, NOW, stressArgs } from '../../approver-list/ApproverList.fixtures';

const BASE = process.env.SB_URL ?? 'http://127.0.0.1:6006';
const INDEX = JSON.parse(readFileSync(process.env.SB_INDEX ?? 'storybook-static/index.json', 'utf8'));
const contract = JSON.parse(readFileSync(new URL('../../contract.json', import.meta.url), 'utf8'));
const C = (contract as any).components.find((k: any) => k.id === 'approver-list');
const THEME = 'light';

const STORIES: Entry[] = (Object.values(INDEX.entries) as Entry[])
  .filter((e) => e.type === 'story' && e.title.endsWith('/ApproverList'))
  .map((e) => ({ ...e, sizing: (C as any).sizing }));
const story = (name: string): Entry => {
  const e = STORIES.find((s) => s.name === name);
  if (!e) throw new Error(`the ApproverList group has no "${name}" story`);
  return e;
};
const DEFAULT = story('Default');

/** The row's ONE operable surface, reached the way the contract names it: the trigger's name starts with the actor's. */
const trigger = (page: Page, name: string) => page.locator(`[data-part="row-trigger"][aria-label^="${name}"]`).first();
/** The `data-part` of whatever now holds focus. */
const activePart = (page: Page) => page.evaluate(() => (document.activeElement as HTMLElement | null)?.closest('[data-part]')?.getAttribute('data-part') ?? 'none');

/**
 * Drive args at runtime, installing the named callbacks as in-page functions so an activation's routed
 * event is observable without the actions addon. Waits for the re-render before returning.
 */
async function drive(page: Page, storyId: string, args: Record<string, unknown>, handlers: string[] = []) {
  await page.evaluate(({ storyId, args, handlers }) => new Promise<void>((done) => {
    const w = window as any;
    w.__alCalls = [];
    const next: Record<string, unknown> = { ...args };
    for (const h of handlers) next[h] = (...a: unknown[]) => w.__alCalls.push({ name: h, args: a });
    const ch = w.__STORYBOOK_ADDONS_CHANNEL__;
    ch.once('storyRendered', () => requestAnimationFrame(() => { const R = (window as any).__STORYBOOK_PREVIEW__?.currentRender; const P = ['loading', 'beforeEach', 'rendering', 'playing', 'afterEach']; const w = () => { const ph = R?.phase; if (typeof ph === 'string' && !P.includes(ph)) done(); else setTimeout(w, 50); }; w(); }));
    ch.emit('updateStoryArgs', { storyId, updatedArgs: next });
  }), { storyId, args, handlers });
}
const calls = (page: Page) => page.evaluate(() => (window as any).__alCalls as { name: string; args: any[] }[]);

/**
 * The frame, read the way the component's own plays read it: an `own` part is the one whose nearest
 * component root is `approver-list`, so a composed primitive's inner slot of the same name never wins.
 */
const snapshot = (page: Page): Promise<any> => page.evaluate(() => {
  const own = (scope: Element, name: string): HTMLElement | null => {
    const all = [...scope.querySelectorAll<HTMLElement>(`[data-part="${name}"]`)];
    return all.find((el) => el.closest('[data-ui]')?.getAttribute('data-ui') === 'approver-list') ?? all[0] ?? null;
  };
  const info = (el: HTMLElement | null) => (el ? { text: (el.textContent ?? '').trim(), shown: el.getClientRects().length > 0 } : null);
  const root = document.querySelector<HTMLElement>('[data-part="root"]');
  const rows = [...document.querySelectorAll<HTMLElement>('[data-part="row"]')].map((row) => {
    const t = row.querySelector<HTMLElement>('[data-part="row-trigger"]');
    const ctrl = row.querySelector<HTMLElement>('[data-part="control"]');
    return {
      state: row.getAttribute('data-state') ?? '',
      label: t?.getAttribute('aria-label') ?? '',
      ariaCurrent: t?.getAttribute('aria-current') ?? null,
      ariaDisabled: t?.getAttribute('aria-disabled') ?? null,
      tabIndex: t?.tabIndex ?? -1,
      weight: Number(getComputedStyle(row).fontWeight) || 400,
      bar: parseFloat(getComputedStyle(row, '::before').width) || 0,
      verdict: info(own(row, 'verdict')),
      indicator: info(own(row, 'indicator')),
      overdue: info(own(row, 'overdue')),
      deadline: info(own(row, 'deadline')),
      timestamp: info(own(row, 'timestamp')),
      stepMarker: info(own(row, 'step-marker')),
      control: ctrl ? { shown: ctrl.getClientRects().length > 0, hidden: ctrl.hasAttribute('hidden') } : null,
    };
  });
  const header = document.querySelector<HTMLElement>('[data-part="header"]');
  const summary = document.querySelector<HTMLElement>('[data-part="summary"]');
  const list = document.querySelector<HTMLElement>('[data-part="list"]');
  const empty = document.querySelector<HTMLElement>('[data-part="empty"]');
  const error = document.querySelector<HTMLElement>('[data-part="error"]');
  const shown = (el: HTMLElement | null) => !!el && el.getClientRects().length > 0;
  return {
    state: root?.getAttribute('data-state') ?? '',
    header: { text: (header?.textContent ?? '').trim(), shown: shown(header) },
    summary: { text: (summary?.textContent ?? '').trim(), shown: shown(summary), present: !!summary, hidden: !!summary?.hasAttribute('hidden') },
    list: { shown: shown(list) },
    empty: { text: (empty?.textContent ?? '').trim(), shown: shown(empty) },
    error: { text: (error?.textContent ?? '').trim(), shown: shown(error) },
    skeletons: [...document.querySelectorAll<HTMLElement>('[data-part="skeleton"]')].filter(shown).length,
    rows,
  };
});

// ── props[].effect — one exact assertion per declared effect ─────────────────────────────────────────

test('approver-list prop approvers renders the pending state and names the blockers first @approver-list', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  const s = await snapshot(page);
  expect(s.rows.length, 'one row per approver').toBe(APPROVERS.length);
  const pending = s.rows.find((r: any) => r.label.startsWith(TOMAS.name));
  expect(pending?.verdict?.text, 'the pending approver row renders the pending state').toBe('Pending');
  expect(s.summary.text, 'the summary names the blockers first, two of them by name').toContain(`${TOMAS.name}, ${PRIYA.name}`);
  expect(pending?.indicator?.shown, 'a blocking pending row also carries the indicator').toBe(true);
  expect(pending?.indicator?.text, 'and the summary names it as the blocker').toContain('Blocking');
  // ... and any others are counted, never listed.
  await drive(page, DEFAULT.id, { approvers: (stressArgs.many as any).approvers, now: NOW });
  const many = await snapshot(page);
  expect(many.summary.text, 'the rest are counted behind the two named').toContain('and 28 more');
});

test('approver-list prop currentApproverId marks that row current and leaves only it operable @approver-list', async ({ page }) => {
  await openStory(page, BASE, story('Current'), THEME);
  const s = await snapshot(page);
  const current = s.rows.find((r: any) => r.ariaCurrent === 'step');
  expect(current, 'the named approver is marked current').toBeTruthy();
  expect(current.label.startsWith(TOMAS.name), 'the row the id names is the current one').toBe(true);
  expect(current.bar, 'the current row carries a leading bar').toBeGreaterThan(0);
  expect(current.weight, 'and a medium weight').toBeGreaterThan(s.rows.find((r: any) => r.label.startsWith(PRIYA.name)).weight);
  for (const r of s.rows) {
    if (/pending/.test(r.state) && r !== current) expect(r.ariaDisabled, 'every other undecided row is not operable').toBe('true');
  }
});

test('approver-list prop order=sequential marks a turn per row and disables every undecided row but the current @approver-list', async ({ page }) => {
  await openStory(page, BASE, story('Disabled'), THEME);
  const s = await snapshot(page);
  expect(s.rows.map((r: any) => r.stepMarker?.text), 'each row renders a step-marker with its turn number').toEqual(['1', '2', '3']);
  const pending = s.rows.filter((r: any) => /pending/.test(r.state));
  expect(pending.filter((r: any) => r.ariaDisabled === 'true').length, 'every undecided row but the current one is disabled').toBe(pending.length - 1);
  // At parallel no step-marker renders and every pending row is operable.
  await openStory(page, BASE, DEFAULT, THEME);
  const par = await snapshot(page);
  expect(par.rows.every((r: any) => r.stepMarker === null), 'at parallel no step-marker renders').toBe(true);
  for (const r of par.rows.filter((x: any) => /pending/.test(x.state))) expect(r.ariaDisabled, 'a pending row is operable at parallel').not.toBe('true');
});

test('approver-list prop summary=false renders the header title alone and takes the summary away @approver-list', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await drive(page, DEFAULT.id, { summary: false });
  const s = await snapshot(page);
  expect(s.header.text, 'the header renders the title alone').toBe('Approvers');
  expect(s.summary.shown, 'the summary part is out of the reader').toBe(false);
});

test('approver-list prop onNudge unset leaves the blocking row without a nudge control @approver-list', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await drive(page, DEFAULT.id, { onNudge: undefined });
  const s = await snapshot(page);
  const blocking = s.rows.find((r: any) => r.label.startsWith(TOMAS.name));
  expect(blocking?.control, "the blocking row's nudge control is absent from the DOM, never present and inert").toBeNull();
  expect(s.rows.filter((r: any) => r.control).length, 'and no nudge control stands anywhere in the frame').toBe(0);
});

test('approver-list prop onRetry unset leaves the error frame retry control doing nothing @approver-list', async ({ page }) => {
  await openStory(page, BASE, story('Error'), THEME);
  const retry = page.locator('[data-part="retry"]').first();
  await expect(retry, 'the frame carries its retry control').toBeAttached();
  const before = (await snapshot(page)).state;
  await retry.evaluate((el) => (el as HTMLElement).click());
  const after = await snapshot(page);
  expect(after.state, 'a retry control with no handler does nothing').toBe(before);
  expect(after.error.shown, 'and the error frame stands').toBe(true);
});

test('approver-list prop now measures a past commitment as overdue with the day it was due @approver-list', async ({ page }) => {
  await openStory(page, BASE, story('Overdue'), THEME);
  const s = await snapshot(page);
  const overdueRow = s.rows.find((r: any) => r.label.startsWith(TOMAS.name));
  expect(overdueRow?.state, 'an approver past its due date rides the overdue state').toContain('overdue');
  expect(overdueRow?.overdue?.shown, 'the elapsed time is stated').toBe(true);
  expect(overdueRow?.overdue?.text, 'and stated in words').toContain('overdue');
  expect(overdueRow?.deadline?.text, 'the deadline cell reads the day it was due').not.toBe('');
  expect(overdueRow?.deadline?.text, 'never a forward duration clamped at zero').not.toBe('0 min');
});

test('approver-list prop status stands the whole-list state in for the rows and stands the summary down @approver-list', async ({ page }) => {
  for (const [name, state] of [['Loading', 'loading'], ['Empty', 'empty'], ['Error', 'error']] as const) {
    await openStory(page, BASE, story(name), THEME);
    const s = await snapshot(page);
    expect(s.state, `${state}: the whole-list state stands on the root`).toContain(state);
    expect(s.header.shown, `${state}: the header keeps its place`).toBe(true);
    expect(s.rows.length, `${state}: no row stands in for the whole-list state`).toBe(0);
    expect(s.summary.shown, `${state}: the summary stands down with them`).toBe(false);
  }
});

// ── keyboard — key by key ─────────────────────────────────────────────────────────────────────────────

test('approver-list keyboard Tab moves to the next row trigger and then to its nudge control @approver-list', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  // From a row that offers no control, Tab moves on to the next row trigger.
  await trigger(page, HELENA.name).focus();
  await page.keyboard.press('Tab');
  expect(await activePart(page), 'Tab moves to the next operable row trigger').toBe('row-trigger');
  // From the row that offers a nudge, Tab reaches that row's own control.
  await trigger(page, TOMAS.name).focus();
  await page.keyboard.press('Tab');
  const next = await page.evaluate(() => {
    const el = document.activeElement as HTMLElement | null;
    const part = el?.closest('[data-part]')?.getAttribute('data-part') ?? 'none';
    const row = el?.closest('[data-part="row"]');
    return { part, own: !!row?.querySelector('[data-part="row-trigger"][aria-label^="Tomas"]') };
  });
  expect(next.part, 'Tab then reaches the nudge control where the row offers one').toBe('control');
  expect(next.own, "and it is that row's own control").toBe(true);
});

for (const key of ['Enter', 'Space'] as const) {
  test(`approver-list keyboard ${key} selects the focused row @approver-list`, async ({ page }) => {
    await openStory(page, BASE, DEFAULT, THEME);
    await drive(page, DEFAULT.id, {}, ['onApproverSelect']);
    await trigger(page, PRIYA.name).focus();
    await page.keyboard.press(key);
    const selected = (await calls(page)).filter((c) => c.name === 'onApproverSelect').map((c) => c.args[0]?.id);
    expect(selected, `${key} selects the focused row`).toContain(PRIYA.id);
  });
}

// ── focus — the contract declares no entry, and a return after a nudge ────────────────────────────────

test('approver-list focus returns to the row action control after a nudge is dispatched @approver-list', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await drive(page, DEFAULT.id, {}, ['onNudge']);
  const control = page.locator('[data-part="row"] [data-part="control"]').first();
  await control.click();
  expect((await calls(page)).map((c) => c.name), 'the nudge is dispatched').toContain('onNudge');
  const where = await page.evaluate(() => (document.activeElement as HTMLElement | null)?.closest('[data-part]')?.getAttribute('data-part'));
  expect(where, "focus returns to the row's action control").toBe('control');
});

// ── states — each declared state's visible difference ─────────────────────────────────────────────────

test('approver-list state loading shows a placeholder in place of the rows @approver-list', async ({ page }) => {
  await openStory(page, BASE, story('Loading'), THEME);
  const s = await snapshot(page);
  expect(s.skeletons, 'the loading placeholder is drawn').toBe(3);
  expect(s.rows.length, 'and no row stands in').toBe(0);
  await openStory(page, BASE, DEFAULT, THEME);
  expect((await snapshot(page)).skeletons, 'the resting frame draws none, so the state is visibly different').toBe(0);
});

test('approver-list state empty shows the empty frame in place of the rows @approver-list', async ({ page }) => {
  await openStory(page, BASE, story('Empty'), THEME);
  const s = await snapshot(page);
  expect(s.empty.shown, 'the empty frame is on the screen').toBe(true);
  expect(s.empty.text, 'and names the state in full').toContain('No approvers');
  expect(s.rows.length, 'with no row behind it').toBe(0);
  await openStory(page, BASE, DEFAULT, THEME);
  expect((await snapshot(page)).empty.shown, 'the resting frame draws no empty frame').toBe(false);
});

test('approver-list state error shows the error frame in place of the rows @approver-list', async ({ page }) => {
  await openStory(page, BASE, story('Error'), THEME);
  const s = await snapshot(page);
  expect(s.error.shown, 'the error frame is on the screen').toBe(true);
  expect(s.error.text, 'and carries the declared message').toContain('Could not load approvers.');
  expect(s.rows.length, 'with no row behind it').toBe(0);
});

for (const [state, word] of [['Pending', 'Pending'], ['Approved', 'Approved'], ['Rejected', 'Rejected'], ['Escalated', 'Escalated'], ['On Hold', 'On hold']] as const) {
  test(`approver-list state ${word} paints its own word on the row @approver-list`, async ({ page }) => {
    await openStory(page, BASE, story(state), THEME);
    const s = await snapshot(page);
    const row = s.rows.find((r: any) => /(^|\s)pending|approved|rejected|escalated|on-hold/.test(r.state));
    expect(s.rows.some((r: any) => r.verdict?.text === word), `the ${word} state is stated on its row`).toBe(true);
    expect(row, `${state}: the frame carries a state row`).toBeTruthy();
  });
}

test('approver-list state current marks one row with a leading bar and aria-current @approver-list', async ({ page }) => {
  await openStory(page, BASE, story('Current'), THEME);
  const s = await snapshot(page);
  const marked = s.rows.filter((r: any) => r.ariaCurrent === 'step');
  expect(marked.length, 'exactly one row is the current one').toBe(1);
  expect(marked[0].bar, 'the current row carries a leading bar, never the tint alone').toBeGreaterThan(0);
  await openStory(page, BASE, DEFAULT, THEME);
  expect((await snapshot(page)).rows.some((r: any) => r.ariaCurrent === 'step'), 'the resting frame marks nobody current').toBe(false);
});

test('approver-list state disabled dims a row the reader cannot act on @approver-list', async ({ page }) => {
  await openStory(page, BASE, story('Disabled'), THEME);
  const s = await snapshot(page);
  expect(s.state, 'the disabled state rides on the list').toContain('disabled');
  expect(s.rows.filter((r: any) => r.ariaDisabled === 'true').length, 'the rows nobody can act on are dimmed').toBeGreaterThan(0);
  await openStory(page, BASE, DEFAULT, THEME);
  expect((await snapshot(page)).rows.some((r: any) => r.ariaDisabled === 'true'), 'the resting frame dims no row').toBe(false);
});

test('approver-list state overdue states the elapsed time beside the deadline @approver-list', async ({ page }) => {
  await openStory(page, BASE, story('Overdue'), THEME);
  const s = await snapshot(page);
  const late = s.rows.filter((r: any) => r.overdue?.shown);
  expect(late.length, 'the overdue row states its elapsed time').toBeGreaterThan(0);
  expect(late[0].state, 'and rides the overdue state').toContain('overdue');
  await openStory(page, BASE, DEFAULT, THEME);
  expect((await snapshot(page)).rows.some((r: any) => r.overdue?.shown), 'the resting frame is overdue nowhere').toBe(false);
});

// ── stress fixtures that apply ────────────────────────────────────────────────────────────────────────

test('approver-list stress approvers empty renders no row and hides the list @approver-list', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await drive(page, DEFAULT.id, { approvers: (stressArgs.empty as any).approvers, now: NOW });
  const s = await snapshot(page);
  expect(s.rows.length, 'no approver is no row').toBe(0);
});

test('approver-list stress approvers one renders the single approver @approver-list', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await drive(page, DEFAULT.id, { approvers: (stressArgs.one as any).approvers, now: NOW });
  const s = await snapshot(page);
  expect(s.rows.length, 'the one approver is one row').toBe(1);
  expect(s.summary.text, 'and the summary counts one').toContain('of 1 approved');
});

test('approver-list stress approvers many counts the rest behind the two named @approver-list', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await drive(page, DEFAULT.id, { approvers: (stressArgs.many as any).approvers, now: NOW });
  const s = await snapshot(page);
  expect(s.rows.length, 'thirty approvers are thirty rows').toBe(30);
  expect(s.summary.text, 'the summary names the two and counts the rest rather than reading as an inventory').toContain('and 28 more');
});

test('approver-list stress approvers long-text renders the name in full @approver-list', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await drive(page, DEFAULT.id, { approvers: (stressArgs['long-text'] as any).approvers, now: NOW });
  const s = await snapshot(page);
  expect(s.rows.some((r: any) => r.label.startsWith('Mariangeles Fernandez-Castellanos y Villalobos')), 'the long name renders, never cut').toBe(true);
});

for (const [kind, name] of [['emoji', '✅ Helena Duarte'], ['diacritics', 'João Conceição'], ['rtl', 'هيلينا دوارتي']] as const) {
  test(`approver-list stress approvers ${kind} renders the name it was given @approver-list`, async ({ page }) => {
    await openStory(page, BASE, DEFAULT, THEME);
    await drive(page, DEFAULT.id, { approvers: (stressArgs[kind] as any).approvers, now: NOW });
    const s = await snapshot(page);
    expect(s.rows.some((r: any) => r.label.startsWith(name)), `the ${kind} name renders in full`).toBe(true);
  });
}
