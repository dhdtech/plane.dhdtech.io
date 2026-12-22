// Author spec for the "approval-panel" entry (contract §45). The generated approval-panel.spec.ts carries
// the generic layers (frame, text, sizing, contrast, motion, gestures); THIS file adds what only the
// contract's prose can say -- each props[].effect, the keyboard map key by key, the declared states'
// visible difference and the stress fixtures. Every title carries `@approval-panel`, so `--grep @approval-panel`
// selects exactly this file.
//
// Storybook has NO actions addon (`features.actions:false`), so a routed event is observed by installing the
// callback as an argument: `updateStoryArgs` is emitted on the preview channel IN-PAGE, so a function built
// here survives and fires when the component activates it.
import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { openStory, type Entry } from '../harness/story';
import { stressArgs, SUBJECT, ACTOR, DELEGATE, REASON_CODES, DELEGATEES } from '../../approval-panel/ApprovalPanel.fixtures';

const BASE = process.env.SB_URL ?? 'http://127.0.0.1:6006';
const INDEX = JSON.parse(readFileSync(process.env.SB_INDEX ?? 'storybook-static/index.json', 'utf8'));
const contract = JSON.parse(readFileSync(new URL('../../contract.json', import.meta.url), 'utf8'));
const C = (contract as any).components.find((k: any) => k.id === 'approval-panel');
const THEME = 'light';

const STORIES: Entry[] = (Object.values(INDEX.entries) as Entry[])
  .filter((e) => e.type === 'story' && e.title.endsWith('/ApprovalPanel'))
  .map((e) => ({
    ...e,
    sizing: (C as any).sizing,
    fontExceptions: ((C as any).a11y?.fontExceptions ?? []).map((x: any) => x.family).filter(Boolean),
  }));
const story = (name: string): Entry => {
  const e = STORIES.find((s) => s.name === name);
  if (!e) throw new Error(`the ApprovalPanel group has no "${name}" story`);
  return e;
};

const DEFAULT = story('Default');

// ── selectors ─────────────────────────────────────────────────────────────────────────────────────────
const field = (page: Page) => page.locator('[data-part="field"]').first();
const commit = (page: Page) => page.locator('[data-part="commit"]').first();
const verdictControls = (page: Page) => page.locator('[data-part="verdict-choice"] [data-part="control"]');
const valueSelect = (page: Page) => page.locator('[data-part="value"]').first();
const delegateSelect = (page: Page) => page.locator('[data-part="delegate"]').first();
const rootState = (page: Page) => page.locator('[data-ui="approval-panel"][data-part="root"]').first().getAttribute('data-state');

/**
 * A part that belongs to the PANEL and not to a primitive composed into it. A composed `InputTextarea`
 * renders its own `badge`, an `InputSelect` its own `indicator`/`empty`, so an unscoped lookup returns the
 * wrong node -- the panel's own part is the one whose nearest `[data-ui]` ancestor is `approval-panel`.
 */
type OwnInfo = { present: boolean; text: string; shown: boolean };
const own = (page: Page, name: string): Promise<OwnInfo> => page.evaluate((name) => {
  const els = Array.from(document.querySelectorAll<HTMLElement>(`[data-part="${name}"]`));
  const el = els.find((e) => e.closest('[data-ui]')?.getAttribute('data-ui') === 'approval-panel');
  if (!el) return { present: false, text: '', shown: false };
  const r = el.getBoundingClientRect();
  const cs = getComputedStyle(el);
  return {
    present: true,
    text: (el.textContent ?? '').trim(),
    shown: r.width > 0 && r.height > 0 && cs.display !== 'none' && cs.visibility !== 'hidden' && el.getClientRects().length > 0,
  };
}, name);

/**
 * Drive args at runtime, installing the named callbacks as in-page functions so an activation's routed
 * event is observable without the actions addon. Waits for the re-render before returning.
 */
async function drive(page: Page, storyId: string, args: Record<string, unknown>, handlers: string[] = []) {
  await page.evaluate(({ storyId, args, handlers }) => new Promise<void>((done) => {
    const w = window as any;
    w.__apCalls = [];
    const next: Record<string, unknown> = { ...args };
    for (const h of handlers) next[h] = (payload: unknown) => w.__apCalls.push({ name: h, payload });
    const ch = w.__STORYBOOK_ADDONS_CHANNEL__;
    ch.once('storyRendered', () => requestAnimationFrame(() => { const R = (window as any).__STORYBOOK_PREVIEW__?.currentRender; const P = ['loading', 'beforeEach', 'rendering', 'playing', 'afterEach']; const w = () => { const ph = R?.phase; if (typeof ph === 'string' && !P.includes(ph)) done(); else setTimeout(w, 50); }; w(); }));
    ch.emit('updateStoryArgs', { storyId, updatedArgs: next });
  }), { storyId, args, handlers });
}
const calls = (page: Page) => page.evaluate(() => (window as any).__apCalls as { name: string; payload: any }[]);
const payloadOf = async (page: Page, name: string) => (await calls(page)).find((c) => c.name === name)?.payload;
/** The reason-code and delegate selects are §10's selects, opened by focus; ArrowDown lands on the second
 *  option and Enter commits it -- the primitive's own traversal, not a pointer race. */
const chooseSecond = async (page: Page, control: ReturnType<typeof valueSelect>) => {
  await control.focus();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
};

// ── props[].effect — one exact expect per declared effect ────────────────────────────────────────────

test('approval-panel prop subject id change clears the uncommitted verdict and rationale @approval-panel', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await verdictControls(page).nth(0).click();
  await field(page).fill('Within the delegated authority for this segment.');
  await drive(page, DEFAULT.id, { subject: { ...SUBJECT, id: 'AP-7710-other' } });
  const checked = await page.locator('[data-part="verdict-choice"] [data-part="control"]:checked').count();
  const state = (await rootState(page)) ?? '';
  // `pending` is reachable only when the draft is empty in every field, so it proves the uncommitted verdict
  // AND the rationale were both discarded for the new subject.
  expect({ checked, state }, 'a new subject discards the draft the previous one held').toEqual({ checked: 0, state: 'pending' });
});

test('approval-panel prop verdicts with requiresRationale makes the field required and the commit shut @approval-panel', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await verdictControls(page).nth(1).click();
  const required = await field(page).getAttribute('aria-required');
  const commitDisabled = await commit(page).getAttribute('aria-disabled');
  expect({ required, commitDisabled }, 'the requiring verdict makes the field required and the commit stay shut').toEqual({ required: 'true', commitDisabled: 'true' });
});

test('approval-panel prop rationale non-empty enables the commit for a requiring verdict @approval-panel', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await verdictControls(page).nth(1).click();
  await field(page).fill('The indemnity schedule was not agreed with legal.');
  expect(await commit(page).getAttribute('aria-disabled'), 'a non-empty rationale opens the commit').not.toBe('true');
});

test('approval-panel prop reasonCodes set renders the reason-code select below the field and rides in the payload @approval-panel', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await drive(page, DEFAULT.id, {}, ['onDecision']);
  const fieldBox = await field(page).boundingBox();
  const valueBox = await valueSelect(page).boundingBox();
  expect(valueBox !== null && fieldBox !== null && valueBox.y > fieldBox.y, 'the reason-code select renders below the rationale field').toBe(true);
  await verdictControls(page).nth(0).click();
  await chooseSecond(page, valueSelect(page));
  await commit(page).click();
  expect((await payloadOf(page, 'onDecision'))?.reasonCode, 'the chosen reason code rides in the decision payload').toBe(REASON_CODES[1]!.value);
});

test('approval-panel prop delegatees set renders the delegation select and rides in the payload @approval-panel', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await drive(page, DEFAULT.id, {}, ['onDecision']);
  expect(await delegateSelect(page).isVisible(), 'the delegation select renders when delegatees are supplied').toBe(true);
  await verdictControls(page).nth(0).click();
  await chooseSecond(page, delegateSelect(page));
  await commit(page).click();
  expect((await payloadOf(page, 'onDecision'))?.delegateeId, 'the chosen delegate rides in the decision payload').toBe(DELEGATEES[1]!.id);
});

test('approval-panel prop decision set renders read-only with the verdict, its actor and its timestamp @approval-panel', async ({ page }) => {
  await openStory(page, BASE, story('Read Only'), THEME);
  const badge = await own(page, 'badge');
  const actorText = (await page.locator('[data-part="actor"]').first().textContent() ?? '').trim();
  const timestampText = (await page.locator('[data-part="timestamp"]').first().textContent() ?? '').trim();
  const commitShown = await commit(page).isVisible();
  expect({ badge: badge.text, actor: actorText, timestampEmpty: timestampText === '', commitShown },
    'a committed decision reads back the verdict, who and when, with no editable control').toEqual({ badge: 'Approved', actor: ACTOR.name, timestampEmpty: false, commitShown: false });
});

test('approval-panel prop saving true draws the running indicator and shuts every control @approval-panel', async ({ page }) => {
  await openStory(page, BASE, story('Saving'), THEME);
  const indicator = await own(page, 'indicator');
  const commitBusy = await commit(page).getAttribute('aria-busy');
  const fieldDisabled = await field(page).evaluate((el) => (el as HTMLTextAreaElement).disabled);
  expect({ indicator: indicator.shown, commitBusy, fieldDisabled }, 'saving draws the running indicator and shuts every control').toEqual({ indicator: true, commitBusy: 'true', fieldDisabled: true });
});

test('approval-panel prop error set renders above the commit and leaves the panel editable @approval-panel', async ({ page }) => {
  await openStory(page, BASE, story('Error'), THEME);
  const err = await own(page, 'error');
  const fieldShown = await field(page).isVisible();
  expect({ errShown: err.shown, errText: err.text, editable: fieldShown },
    'the error renders and the panel stays editable so nothing is re-typed').toEqual({ errShown: true, errText: 'The decision was refused: this subject is already decided.', editable: true });
});

// ── keyboard — key by key ─────────────────────────────────────────────────────────────────────────────

test('approval-panel keyboard Tab moves from the rationale field to the reason-code select @approval-panel', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await field(page).focus();
  await page.keyboard.press('Tab');
  const where = await page.evaluate(() => document.activeElement?.closest('[data-part]')?.getAttribute('data-part'));
  expect(where, 'Tab moves through the declared stops, the field then the selects').toBe('value');
});

test('approval-panel keyboard ArrowDown selects the next verdict @approval-panel', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await verdictControls(page).nth(0).click();
  await page.keyboard.press('ArrowDown');
  expect(await verdictControls(page).nth(1).isChecked(), 'ArrowDown moves to and selects the next verdict').toBe(true);
});

test('approval-panel keyboard ArrowRight selects the next verdict @approval-panel', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await verdictControls(page).nth(0).click();
  await page.keyboard.press('ArrowRight');
  expect(await verdictControls(page).nth(1).isChecked(), 'ArrowRight moves to and selects the next verdict').toBe(true);
});

test('approval-panel keyboard ArrowUp selects the previous verdict @approval-panel', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await verdictControls(page).nth(1).click();
  await page.keyboard.press('ArrowUp');
  expect(await verdictControls(page).nth(0).isChecked(), 'ArrowUp moves to and selects the previous verdict').toBe(true);
});

test('approval-panel keyboard ArrowLeft selects the previous verdict @approval-panel', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await verdictControls(page).nth(1).click();
  await page.keyboard.press('ArrowLeft');
  expect(await verdictControls(page).nth(0).isChecked(), 'ArrowLeft moves to and selects the previous verdict').toBe(true);
});

test('approval-panel keyboard Enter activates the focused commit control @approval-panel', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await drive(page, DEFAULT.id, {}, ['onDecision']);
  await verdictControls(page).nth(0).click();
  await commit(page).focus();
  await page.keyboard.press('Enter');
  expect((await calls(page)).map((c) => c.name), 'Enter activates the focused commit control').toContain('onDecision');
});

test('approval-panel keyboard Space selects the focused verdict @approval-panel', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await verdictControls(page).nth(0).focus();
  await page.keyboard.press('Space');
  expect(await verdictControls(page).nth(0).isChecked(), 'Space selects the focused verdict').toBe(true);
});

test('approval-panel keyboard Mod+Enter commits the decision when a rationale is present @approval-panel', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await drive(page, DEFAULT.id, {}, ['onDecision']);
  await verdictControls(page).nth(1).click();
  await field(page).fill('Within the delegated authority for this segment.');
  await page.keyboard.press('Control+Enter');
  expect((await calls(page)).map((c) => c.name), 'Mod+Enter commits the decision when a rationale is present').toContain('onDecision');
});

test('approval-panel keyboard Escape dismisses the panel @approval-panel', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await drive(page, DEFAULT.id, {}, ['onCancel']);
  await field(page).focus();
  await page.keyboard.press('Escape');
  expect((await calls(page)).map((c) => c.name), 'Escape dismisses the panel').toContain('onCancel');
});

// ── states — each declared state's visible difference ────────────────────────────────────────────────

test('approval-panel state pending shows no chosen verdict and the pending state @approval-panel', async ({ page }) => {
  await openStory(page, BASE, story('Pending'), THEME);
  const state = (await rootState(page)) ?? '';
  const checked = await page.locator('[data-part="verdict-choice"] [data-part="control"]:checked').count();
  const badge = await own(page, 'badge');
  expect({ pending: state.includes('pending'), checked, badge: badge.text }, 'the resting frame is pending with nothing chosen').toEqual({ pending: true, checked: 0, badge: 'Pending' });
});

test('approval-panel state draft shows the chosen verdict and the draft state @approval-panel', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await verdictControls(page).nth(0).click();
  const state = (await rootState(page)) ?? '';
  const checked = await verdictControls(page).nth(0).isChecked();
  expect({ draft: state.includes('draft'), checked }, 'a chosen verdict is the draft state').toEqual({ draft: true, checked: true });
});

test('approval-panel state approved shows the approved word and the approved state @approval-panel', async ({ page }) => {
  await openStory(page, BASE, story('Approved'), THEME);
  const state = (await rootState(page)) ?? '';
  const badge = await own(page, 'badge');
  expect({ approved: state.includes('approved'), badge: badge.text }, 'a committed approval reads its own word').toEqual({ approved: true, badge: 'Approved' });
});

test('approval-panel state rejected shows the rejected word and the rejected state @approval-panel', async ({ page }) => {
  await openStory(page, BASE, story('Rejected'), THEME);
  const state = (await rootState(page)) ?? '';
  const badge = await own(page, 'badge');
  expect({ rejected: state.includes('rejected'), badge: badge.text }, 'a committed rejection reads its own word').toEqual({ rejected: true, badge: 'Rejected' });
});

test('approval-panel state escalated shows the escalated word and names the delegate @approval-panel', async ({ page }) => {
  await openStory(page, BASE, story('Escalated'), THEME);
  const state = (await rootState(page)) ?? '';
  const badge = await own(page, 'badge');
  const delegatee = (await page.locator('[data-part="delegatee"]').first().textContent() ?? '').trim();
  expect({ escalated: state.includes('escalated'), badge: badge.text, delegatee }, 'a delegated decision reads escalated and names the delegate').toEqual({ escalated: true, badge: 'Escalated', delegatee: DELEGATE.name });
});

test('approval-panel state returned shows the returned word and the returned state @approval-panel', async ({ page }) => {
  await openStory(page, BASE, story('Returned'), THEME);
  const state = (await rootState(page)) ?? '';
  const badge = await own(page, 'badge');
  expect({ returned: state.includes('returned'), badge: badge.text }, 'a case sent back reads its own word, never pending or approved').toEqual({ returned: true, badge: 'Returned' });
});

test('approval-panel state read-only shows the committed record and hides the editable controls @approval-panel', async ({ page }) => {
  await openStory(page, BASE, story('Read Only'), THEME);
  const state = (await rootState(page)) ?? '';
  const commitShown = await commit(page).isVisible();
  const decision = await own(page, 'decision');
  expect({ readOnly: state.includes('read-only'), commitShown, decisionShown: decision.shown }, 'read-only hides the editable controls and keeps the audit line').toEqual({ readOnly: true, commitShown: false, decisionShown: true });
});

test('approval-panel state saving shows the running indicator and the saving state @approval-panel', async ({ page }) => {
  await openStory(page, BASE, story('Saving'), THEME);
  const state = (await rootState(page)) ?? '';
  const indicator = await own(page, 'indicator');
  expect({ saving: state.includes('saving'), indicator: indicator.shown }, 'saving is carried and drawn').toEqual({ saving: true, indicator: true });
});

test('approval-panel state error shows the error message and the error state @approval-panel', async ({ page }) => {
  await openStory(page, BASE, story('Error'), THEME);
  const state = (await rootState(page)) ?? '';
  const err = await own(page, 'error');
  expect({ error: state.includes('error'), errShown: err.shown }, 'a refused decision is carried and drawn').toEqual({ error: true, errShown: true });
});

// ── stress fixtures that apply ────────────────────────────────────────────────────────────────────────

for (const [kind, args] of Object.entries(stressArgs) as [string, Record<string, unknown>][]) {
  test(`approval-panel stress ${kind} renders the error string in full @approval-panel`, async ({ page }) => {
    await openStory(page, BASE, DEFAULT, THEME);
    await drive(page, DEFAULT.id, args);
    const err = await own(page, 'error');
    expect(err.shown, `the ${kind} error is not painted`).toBe(true);
    expect(err.text, `the ${kind} error renders the string it was given, never cut`).toBe((args as any).error);
  });
}
