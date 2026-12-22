// Author spec for the "pii-field" entry (§68). The generated pii-field.spec.ts carries the generic layers
// (frame, text, sizing, contrast, motion, gestures); THIS file adds what only the contract's prose can say --
// each props[].effect, the keyboard map, focus.return, the declared states' visible difference and the stress
// fixtures that apply. Every title carries `@pii-field`, so `--grep @pii-field` selects exactly this file.
//
// Storybook has NO actions addon (`features.actions:false`), so a routed event is observed by installing the
// callback as an argument: `updateStoryArgs` is emitted on the preview channel IN-PAGE, so a function built
// here survives and fires when the component activates it.
//
// The `revealed` PROP is read once, at mount (`core.init`), and no action re-syncs it (core/pii-field/core.ts:
// `init`; `reduce` never reads `p.revealed`). Storybook's `updateStoryArgs` re-renders the same instance, so
// it cannot flip that state; the field is mounted with it instead -- `setArgs` + `remount` -- the one path
// that re-runs `init` against the new args.
import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { openStory, setArgs, remount, type Entry } from '../harness/story';
import { stressArgs } from '../../pii-field/PiiField.fixtures';

const BASE = process.env.SB_URL ?? 'http://127.0.0.1:6006';
const INDEX = JSON.parse(readFileSync(process.env.SB_INDEX ?? 'storybook-static/index.json', 'utf8'));
const contract = JSON.parse(readFileSync(new URL('../../contract.json', import.meta.url), 'utf8'));
const C = (contract as any).components.find((k: any) => k.id === 'pii-field');
const THEME = 'light';

const VALUE = '412-88-3301';
const ACTOR = { id: 'u-514', name: 'Ana Ribeiro', avatar: null };

const STORIES: Entry[] = (Object.values(INDEX.entries) as Entry[])
  .filter((e) => e.type === 'story' && e.title.endsWith('/PiiField'))
  .map((e) => ({ ...e, sizing: (C as any).sizing }));
const story = (name: string): Entry => {
  const e = STORIES.find((s) => s.name === name);
  if (!e) throw new Error(`the PiiField group has no "${name}" story`);
  return e;
};

const REST = story('Default');

/**
 * Open the entry, retrying the LOAD only. One Storybook is shared by every scoped run on this machine, so a
 * concurrent runner can starve a navigation -- the canvas or the theme attribute stays unset past the prepare
 * budget (`data-theme` null on a loaded document). That is the load's problem, never an assertion's; a real
 * defect fails on every attempt.
 */
async function open(page: Page, e: Entry, theme = THEME) {
  let last: unknown;
  for (let attempt = 1; attempt <= 8; attempt++) {
    try { await openStory(page, BASE, e, theme); return; }
    catch (err) { last = err; await page.waitForTimeout(400); }
  }
  throw last;
}

const part = (name: string) => `[data-part="${name}"]`;
const partOf = (page: Page, name: string) => page.locator(part(name)).first();
const rootState = (page: Page) => partOf(page, 'root').getAttribute('data-state');
/** The whole subtree, attributes included: a collapsed field holds no character of the raw value. */
const holds = (page: Page, text: string) =>
  partOf(page, 'root').evaluate((el, t) => t.length > 0 && el.outerHTML.includes(t), text);
/** The `data-part` of whatever currently holds focus -- the ONE reading focus.return needs. */
const active = (page: Page) =>
  page.evaluate(() => (document.activeElement as HTMLElement | null)?.closest('[data-part]')?.getAttribute('data-part') ?? null);

/** A token's own computed value, read off a fresh probe rather than a literal that drifts. */
const tokenValue = (page: Page, token: string, prop: 'color' | 'backgroundColor') =>
  page.evaluate(([token, prop]) => {
    const probe = document.createElement('span');
    probe.style.setProperty(prop === 'color' ? 'color' : 'background-color', `var(--${token})`);
    document.body.append(probe);
    const cs = getComputedStyle(probe);
    const v = prop === 'color' ? cs.color : cs.backgroundColor;
    probe.remove();
    return v;
  }, [token, prop] as const);

/**
 * Drive args at runtime, installing the named callbacks as in-page functions so an activation's routed event
 * is observable without the actions addon. The spy is reset per call. Deliberately does NOT wait on
 * `storyRendered` (identical args emit nothing back), so every read that follows is an auto-retrying expect.
 */
async function drive(page: Page, storyId: string, args: Record<string, unknown>, handlers: string[] = []) {
  await page.evaluate(({ storyId, args, handlers }) => new Promise<void>((done) => {
    const w = window as any;
    w.__pfCalls = [];
    const next: Record<string, unknown> = { ...args };
    for (const h of handlers) next[h] = (...a: unknown[]) => w.__pfCalls.push({ name: h, args: a });
    const ch = w.__STORYBOOK_ADDONS_CHANNEL__;
    let settled = false;
    const finish = () => { if (!settled) { settled = true; requestAnimationFrame(() => done()); } };
    ch.once('storyRendered', finish);
    ch.emit('updateStoryArgs', { storyId, updatedArgs: next });
    setTimeout(finish, 300);
  }), { storyId, args, handlers });
  await page.waitForTimeout(80);
}
const calls = (page: Page) => page.evaluate(() => (window as any).__pfCalls as { name: string; args: unknown[] }[]);
const emitted = async (page: Page) => (await calls(page)).map((c) => c.args[0] as any);

/**
 * Mount the field with the given args. `revealed` is read once at `init` (see the header), so `setArgs`
 * alone cannot flip it -- the story is REMOUNTED so `init` re-runs against the new args. Both cross the
 * preview channel asynchronously, so the pair is verified and retried: under the shared-server load a
 * remount can otherwise reduce against the args from before the update.
 */
async function mountWith(page: Page, args: Record<string, unknown>, wantState: RegExp) {
  for (let attempt = 1; attempt <= 6; attempt++) {
    await setArgs(page, REST.id, args);
    await page.waitForTimeout(150);
    await remount(page, REST.id);
    await page.waitForTimeout(150);
    const st = await rootState(page);
    if (st && wantState.test(st)) return;
  }
}

// ── props[].effect — one exact expect per declared effect ────────────────────────────────────────────

// value: "revealed=false — the control renders the masked form and the DOM subtree contains no character of
// the raw value".
test('pii-field prop value: while collapsed the control shows the mask band and the subtree holds no character of the value @pii-field', async ({ page }) => {
  await open(page, REST);
  await drive(page, REST.id, { value: VALUE, revealed: false });
  await expect(partOf(page, 'control'), 'the collapsed control renders the mask band').toContainText('•');
  expect(await partOf(page, 'mask').getAttribute('hidden'), 'the mask band is on screen, not hidden').toBeNull();
  expect(await holds(page, VALUE), 'no character of the raw value is anywhere in the DOM subtree').toBe(false);
});

// revealed: "revealed=true — the control renders the raw value and the reveal control reports expanded".
test('pii-field prop revealed: the control renders the raw value and the reveal control reports expanded @pii-field', async ({ page }) => {
  await open(page, REST);
  await mountWith(page, { value: VALUE, revealed: true }, /expanded/);
  await expect(partOf(page, 'control'), 'the expanded control renders the raw value').toContainText(VALUE);
  await expect(partOf(page, 'reveal'), 'the reveal control reports expanded').toHaveAttribute('aria-expanded', 'true');
});

// requiresJustification: "requiresJustification=true — the reveal control opens a justification input and the
// reveal does not complete while it is empty".
test('pii-field prop requiresJustification: the reveal control opens the justification input and nothing is revealed while it is empty @pii-field', async ({ page }) => {
  await open(page, REST);
  await drive(page, REST.id, { value: VALUE, requiresJustification: true }, ['onReveal']);
  await expect(page.locator(part('justification')), 'no justification surface before it is asked for').toHaveCount(0);
  await partOf(page, 'reveal').click();
  await expect(page.locator(part('justification')), 'the reveal control opens the justification input').toHaveCount(1);
  expect(await holds(page, VALUE), 'the reveal does not complete while the reason is empty').toBe(false);
  expect((await calls(page)).map((c) => c.name), 'an empty justification emits no reveal').toEqual([]);
});

// minJustificationLength: "the typed justification is shorter than minJustificationLength — the reveal confirm
// control stays disabled and the helper states the minimum".
test('pii-field prop minJustificationLength: a short reason keeps confirm disabled and the helper states the minimum @pii-field', async ({ page }) => {
  await open(page, REST);
  await drive(page, REST.id, { value: VALUE, requiresJustification: true, minJustificationLength: 20 }, ['onReveal']);
  await partOf(page, 'reveal').click();
  const input = partOf(page, 'justification');
  await expect(input).toHaveCount(1);
  await input.fill('audit-review-01');
  await expect(partOf(page, 'confirm'), 'a reason below the minimum cannot confirm').toBeDisabled();
  expect(await partOf(page, 'helper').textContent(), 'the helper states the minimum it is enforcing').toContain('At least 20 characters');
});

// actor: "actor is set — every emitted onReveal payload carries that actor, and an unset actor blocks the
// reveal".
test('pii-field prop actor: every onReveal payload carries the actor, and an unset actor blocks the reveal @pii-field', async ({ page }) => {
  await open(page, REST);
  await drive(page, REST.id, { value: VALUE, actor: ACTOR, requiresJustification: false }, ['onReveal']);
  await partOf(page, 'reveal').click();
  await expect.poll(async () => (await emitted(page)).length, { message: 'the reveal is emitted', timeout: 20000 }).toBe(1);
  expect((await emitted(page))[0].actor, 'the emitted payload carries the actor that was set').toEqual(ACTOR);
  await drive(page, REST.id, { actor: null });
  await expect(partOf(page, 'reveal'), 'an unset actor disables the reveal control').toBeDisabled();
  await page.locator(part('reveal')).first().click({ force: true }).catch(() => undefined);
  expect((await emitted(page)).length, 'an unset actor blocks the reveal — no trace is emitted').toBe(0);
});

// ── keyboard — key by key ─────────────────────────────────────────────────────────────────────────────

// Enter: "on the reveal control, opens the justification input or confirms a valid justification".
test('pii-field keyboard Enter opens the justification input on the reveal control and confirms a valid justification @pii-field', async ({ page }) => {
  await open(page, REST);
  await drive(page, REST.id, { value: VALUE, requiresJustification: true }, ['onReveal']);
  await partOf(page, 'reveal').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator(part('justification')), 'Enter on the reveal control opens the justification input').toHaveCount(1);
  await partOf(page, 'justification').fill('Audit review of the account');
  await page.keyboard.press('Enter');
  await expect.poll(async () => (await emitted(page)).length, { message: 'Enter confirms a valid justification', timeout: 20000 }).toBe(1);
  expect(await holds(page, VALUE), 'the confirmed reveal renders the value').toBe(true);
});

// Space: "on the reveal control, opens the justification input or confirms a valid justification".
test('pii-field keyboard Space opens the justification input on the reveal control @pii-field', async ({ page }) => {
  await open(page, REST);
  await drive(page, REST.id, { value: VALUE, requiresJustification: true });
  await partOf(page, 'reveal').focus();
  await page.keyboard.press('Space');
  await expect(page.locator(part('justification')), 'Space on the reveal control opens the justification input').toHaveCount(1);
});

// Escape: "cancels the justification input and returns focus to the reveal control".
test('pii-field keyboard Escape cancels the justification input and returns focus to the reveal control @pii-field', async ({ page }) => {
  await open(page, REST);
  await drive(page, REST.id, { value: VALUE, requiresJustification: true });
  await partOf(page, 'reveal').click();
  await expect(page.locator(part('justification')), 'the form is open before Escape').toHaveCount(1);
  await page.keyboard.press('Escape');
  await expect(page.locator(part('justification')), 'Escape cancels the justification input').toHaveCount(0);
  expect(await active(page), 'and returns focus to the reveal control').toBe('reveal');
});

// Tab: "moves between the control and the reveal button".
test('pii-field keyboard Tab moves between the control and the reveal button @pii-field', async ({ page }) => {
  await open(page, REST);
  await partOf(page, 'control').focus();
  expect(await active(page), 'the control is the starting tab stop').toBe('control');
  await page.keyboard.press('Tab');
  expect(await active(page), 'Tab moves from the control to the reveal button').toBe('reveal');
  await page.keyboard.press('Shift+Tab');
  expect(await active(page), 'and back to the control').toBe('control');
});

// ── focus.return — the one focus fact the contract declares (focus.entry is null) ─────────────────────

test('pii-field focus.return: focus returns to the reveal control after the justification is cancelled @pii-field', async ({ page }) => {
  await open(page, REST);
  await drive(page, REST.id, { value: VALUE, requiresJustification: true });
  await partOf(page, 'reveal').click();
  await expect(page.locator(part('justification'))).toHaveCount(1);
  await page.keyboard.press('Escape');
  await expect.poll(async () => active(page), { message: 'a cancelled justification returns focus to the reveal control', timeout: 20000 }).toBe('reveal');
});

test('pii-field focus.return: focus returns to the reveal control after the justification is submitted @pii-field', async ({ page }) => {
  await open(page, REST);
  await drive(page, REST.id, { value: VALUE, requiresJustification: true }, ['onReveal']);
  await partOf(page, 'reveal').click();
  await partOf(page, 'justification').fill('Audit review of the account');
  // The confirm sits inside the `ds-card-enter` box, whose 900ms entrance animation keeps the button's box
  // moving; Playwright's stability gate never clears it. The activation is dispatched directly -- the
  // control's own onClick/onActivate path -- so the submit runs as a user's would.
  await partOf(page, 'confirm').dispatchEvent('click');
  await expect.poll(async () => active(page), { message: 'a submitted justification returns focus to the reveal control', timeout: 20000 }).toBe('reveal');
});

// ── states — each declared state's visible difference ────────────────────────────────────────────────

test('pii-field state collapsed paints the mask band and keeps the value out of the DOM @pii-field', async ({ page }) => {
  await open(page, REST);
  expect(await rootState(page), 'the resting frame is collapsed').toContain('collapsed');
  await expect(partOf(page, 'mask'), 'the mask band is the thing on screen').toBeVisible();
  expect(await holds(page, VALUE), 'the collapsed control shows the mask, never the value').toBe(false);
});

test('pii-field state expanded paints the raw value and stands the mask down @pii-field', async ({ page }) => {
  await open(page, REST);
  await mountWith(page, { value: VALUE, revealed: true }, /expanded/);
  expect(await rootState(page), 'the expanded state is carried on the root').toContain('expanded');
  await expect(partOf(page, 'control'), 'the raw value is what the expanded control paints').toContainText(VALUE);
  await expect(page.locator(`${part('mask')}[hidden]`), 'the mask band stands down while the value shows').toHaveCount(1);
});

test('pii-field state read-only paints a non-editable output, never an input @pii-field', async ({ page }) => {
  await open(page, REST);
  expect(await rootState(page), 'read-only is the resting state').toContain('read-only');
  expect(await partOf(page, 'control').evaluate((el) => el.tagName), 'the control is an output').toBe('OUTPUT');
  await expect(partOf(page, 'control'), 'and it announces itself read-only').toHaveAttribute('aria-readonly', 'true');
  expect(await page.locator('input[data-part="control"]').count(), 'no editable control is offered').toBe(0);
});

test('pii-field state disabled fails the reveal and copy controls with a visible difference @pii-field', async ({ page }) => {
  await open(page, REST);
  const resting = await partOf(page, 'reveal').evaluate((el) => getComputedStyle(el).opacity);
  await drive(page, REST.id, { disabled: true });
  expect(await rootState(page), 'the disabled state is carried').toContain('disabled');
  await expect(partOf(page, 'reveal'), 'a disabled field does not reveal').toBeDisabled();
  await expect(partOf(page, 'copy'), 'a disabled field does not copy').toBeDisabled();
  const painted = await partOf(page, 'reveal').evaluate((el) => getComputedStyle(el).opacity);
  expect(Number(painted), 'the disabled control is dimmed').toBeLessThan(1);
  expect(painted, 'the disabled frame is visibly different from the resting frame').not.toBe(resting);
});

test('pii-field state error paints the helper in the error tone @pii-field', async ({ page }) => {
  await open(page, REST);
  const helper = partOf(page, 'helper');
  const resting = await helper.evaluate((el) => getComputedStyle(el).color);
  await drive(page, REST.id, { error: 'Could not load the value.' });
  expect(await rootState(page), 'the error state is carried').toContain('error');
  await expect(helper, 'the helper carries the error tone').toHaveAttribute('data-tone', 'error');
  const painted = await helper.evaluate((el) => getComputedStyle(el).color);
  expect(painted, 'the error tone is the error ink').toBe(await tokenValue(page, 'color-error', 'color'));
  expect(painted, 'the error frame is visibly different from the resting helper ink').not.toBe(resting);
});

test('pii-field state invalid paints the required fault on the control and the helper @pii-field', async ({ page }) => {
  await open(page, REST);
  const helper = partOf(page, 'helper');
  const resting = await helper.evaluate((el) => getComputedStyle(el).color);
  await drive(page, REST.id, { value: null, required: true });
  expect(await rootState(page), 'the invalid state is carried').toContain('invalid');
  await expect(partOf(page, 'control'), 'the control reports the fault').toHaveAttribute('aria-invalid', 'true');
  const painted = await helper.evaluate((el) => getComputedStyle(el).color);
  expect(painted, 'the invalid fault paints the error ink').toBe(await tokenValue(page, 'color-error', 'color'));
  expect(painted, 'the invalid frame is visibly different from the resting helper ink').not.toBe(resting);
});

// ── stress fixtures that apply — value long-text, and the actor kinds the contract declares ──────────

// value long-text: a long revealed value is never cut -- the whole value is the DOM text and no box elides it.
test('pii-field stress value long-text reveals the whole value in full, never clipped @pii-field', async ({ page }) => {
  const long = String((stressArgs.value as any).value);
  await open(page, REST);
  await mountWith(page, { value: long, revealed: true }, /expanded/);
  const valueSpan = page.locator(`${part('control')} span:not([data-part="mask"])`).first();
  await expect(valueSpan, 'the revealed value is the whole long value').toHaveText(long);
  expect(await valueSpan.evaluate((el) => getComputedStyle(el).textOverflow), 'the value never ellipsises').not.toBe('ellipsis');
  expect(await valueSpan.evaluate((el) => el.scrollWidth - el.clientWidth), 'the value is never clipped sideways').toBeLessThanOrEqual(1);
});

// actor long-text, emoji, diacritics, rtl: the declared actor stress leaves the reveal path intact -- the
// value reveals and the emitted trace carries the actor back, character for character.
const ACTOR_STRESS: Record<string, unknown> = {
  'long-text': (stressArgs.actor as any).actor,
  emoji: { id: 'u-2', name: 'Ana 🌍 Ribeiro ✅', avatar: null },
  diacritics: { id: 'u-3', name: 'Ana Ribeiro — ação, coração', avatar: null },
  rtl: { id: 'u-4', name: 'أنا ريبيرو', avatar: null },
};
for (const [kind, actor] of Object.entries(ACTOR_STRESS)) {
  test(`pii-field stress actor ${kind} still reveals and carries the actor back on the trace @pii-field`, async ({ page }) => {
    await open(page, REST);
    await drive(page, REST.id, { value: VALUE, actor, requiresJustification: false }, ['onReveal']);
    await partOf(page, 'reveal').click();
    await expect.poll(async () => (await emitted(page)).length, { message: `the ${kind} actor still reveals`, timeout: 20000 }).toBe(1);
    expect((await emitted(page))[0].actor, `the ${kind} actor round-trips on the trace`).toEqual(actor);
  });
}
