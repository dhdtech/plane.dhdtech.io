// Author spec for the "input-textarea" entry (§10). The generated input-textarea.spec.ts carries the
// generic layers (frame, text, sizing, contrast, motion, gestures); THIS file adds what only the contract's
// prose can say -- each props[].effect, the keyboard map, the declared states' visible difference and the
// stress fixture that applies. Every title carries `@input-textarea`, so `--grep @input-textarea`
// selects exactly this file.
//
// Two facts about this component shape every test below, both verified against the served build:
//   * the store is bound once (`core/_kit/use-store.ts:useCore` -> `createStore`), and `setProps` re-notifies
//     without dispatching a `value` action (`core/_kit/core.ts:108`), so driving the `value` arg does NOT
//     reset the control -- a value is driven by TYPING into it, never by the arg.
//   * each story ships a `play` that mutates the frame on mount, so every test waits for the story's own
//     terminal state before it drives anything.
//
// Storybook has NO actions addon (`features.actions:false`), so a routed event is observed by installing the
// callback as an argument: `updateStoryArgs` is emitted on the preview channel IN-PAGE, so a function built
// here survives and fires when the component activates it.
import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { openStory, type Entry } from '../harness/story';

const BASE = process.env.SB_URL ?? 'http://127.0.0.1:6006';
const INDEX = JSON.parse(readFileSync(process.env.SB_INDEX ?? 'storybook-static/index.json', 'utf8'));
const contract = JSON.parse(readFileSync(new URL('../../contract.json', import.meta.url), 'utf8'));
const C = (contract as any).components.find((k: any) => k.id === 'input-textarea');
const THEME = 'light';

const STORIES: Entry[] = (Object.values(INDEX.entries) as Entry[])
  .filter((e) => e.type === 'story' && e.title.endsWith('/InputTextarea'))
  .map((e) => ({ ...e, sizing: (C as any).sizing }));
const story = (name: string): Entry => {
  const e = STORIES.find((s) => s.name === name);
  if (!e) throw new Error(`the InputTextarea group has no "${name}" story`);
  return e;
};

const DEFAULT = story('Default');
const DISABLED = story('Disabled');
const INVALID = story('Invalid');
const ERROR = story('Error');

const part = (name: string) => `#storybook-root [data-part="${name}"]`;
const partOf = (page: Page, name: string) => page.locator(part(name)).first();
const control = (page: Page) => partOf(page, 'control');
const controlValue = (page: Page) => control(page).inputValue();
const stateOf = (page: Page) => partOf(page, 'root').getAttribute('data-state');
const badgeText = async (page: Page) => ((await partOf(page, 'badge').textContent()) ?? '').trim();

/** Each story ships a `play` that mutates the frame; wait for its terminal state so the drive below is not
 *  racing a keystroke the play has still to send. */
const atTerminalValue = (page: Page, value: string) => expect(control(page)).toHaveValue(value, { timeout: 20_000 });

/** Open the entry, retrying the LOAD only. The static server behind this sweep is a single-threaded
 *  `python -m http.server`, so a concurrent runner can starve one iframe of its scripts and the canvas
 *  stays empty past the prepare budget; a reload is the load's problem, never an assertion's. */
async function open(page: Page, entry: Entry) {
  let last: unknown;
  for (let attempt = 1; attempt <= 8; attempt++) {
    try { await openStory(page, BASE, entry, THEME); return; }
    catch (e) { last = e; await page.waitForTimeout(400); }
  }
  throw last;
}

/** Update args at runtime through the channel, installing the named callbacks as in-page functions so an
 *  activation's routed event is observable without the actions addon. Waits for the re-render. */
async function drive(page: Page, storyId: string, args: Record<string, unknown>, handlers: string[] = []) {
  await page.evaluate(({ storyId, args, handlers }) => new Promise<void>((done) => {
    const w = window as any;
    w.__taCalls = [];
    const next: Record<string, unknown> = { ...args };
    for (const h of handlers) next[h] = (...a: unknown[]) => w.__taCalls.push({ name: h, args: a });
    const ch = w.__STORYBOOK_ADDONS_CHANNEL__;
    ch.once('storyRendered', () => requestAnimationFrame(() => { const R = (window as any).__STORYBOOK_PREVIEW__?.currentRender; const P = ['loading', 'beforeEach', 'rendering', 'playing', 'afterEach']; const w = () => { const ph = R?.phase; if (typeof ph === 'string' && !P.includes(ph)) done(); else setTimeout(w, 50); }; w(); }));
    ch.emit('updateStoryArgs', { storyId, updatedArgs: next });
  }), { storyId, args, handlers });
}
const calls = (page: Page) => page.evaluate(() => (window as any).__taCalls as { name: string; args: unknown[] }[]);

/** Replace the control's text with real input: select-all, then type the string as keystrokes. */
async function retype(page: Page, text: string) {
  await control(page).click();
  await page.keyboard.press('Meta+A');
  await page.keyboard.type(text, { delay: 5 });
}
/** Replace it with arbitrary unicode (emoji, diacritics, RTL) -- `type` cannot press those keys. */
async function reinsert(page: Page, text: string) {
  await control(page).click();
  await page.keyboard.press('Meta+A');
  await page.keyboard.insertText(text);
}

// ── props[].effect — one exact expect per declared effect ────────────────────────────────────────────

test('input-textarea prop value: an input fires onChange with the next text and the control renders it back @input-textarea', async ({ page }) => {
  await open(page, DEFAULT);
  await atTerminalValue(page, 'Kickoff at 09:00. No');
  // The limit would cap the drive, so the cap is lifted for this test; the count is not the subject here.
  await drive(page, DEFAULT.id, { maxLength: undefined }, ['onChange']);
  await retype(page, 'Hello');
  const emitted = await calls(page);
  expect(emitted.at(-1)?.args?.[0], 'onChange fires with the next text').toBe('Hello');
  expect(await controlValue(page), 'the control renders the value handed back').toBe('Hello');
});

test('input-textarea prop maxLength=100 puts maxlength=100 on the control and renders the live count as N / 100 @input-textarea', async ({ page }) => {
  await open(page, DEFAULT);
  await atTerminalValue(page, 'Kickoff at 09:00. No');
  await drive(page, DEFAULT.id, { maxLength: 100 });
  expect(await control(page).getAttribute('maxlength'), "the control's maxlength attribute is 100").toBe('100');
  await retype(page, 'abc');
  expect(await badgeText(page), 'the badge renders the live count as N / 100').toBe('3 / 100');
});

test('input-textarea prop rows=4 renders a control whose visible line count is 4 @input-textarea', async ({ page }) => {
  await open(page, DISABLED);
  await atTerminalValue(page, 'Locked for this quarter.');
  expect(await control(page).getAttribute('rows'), 'the story starts at its own 3 lines').toBe('3');
  await drive(page, DISABLED.id, { rows: 4 });
  expect(await control(page).getAttribute('rows'), 'the control declares 4 visible lines').toBe('4');
});

// ── keyboard — key by key ─────────────────────────────────────────────────────────────────────────────

test('input-textarea keyboard Tab moves into and out of the control @input-textarea', async ({ page }) => {
  await open(page, DEFAULT);
  await atTerminalValue(page, 'Kickoff at 09:00. No');
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await page.keyboard.press('Tab');
  const into = await page.evaluate(() => (document.activeElement as HTMLElement | null)?.getAttribute('data-part'));
  expect(into, 'Tab moves into the control').toBe('control');
  await page.keyboard.press('Tab');
  const out = await page.evaluate(() => (document.activeElement as HTMLElement | null)?.getAttribute('data-part'));
  expect(out, 'Tab moves back out of the control').not.toBe('control');
});

// ── states — each declared state's visible difference ────────────────────────────────────────────────

test('input-textarea state disabled takes the control out of the tab order @input-textarea', async ({ page }) => {
  await open(page, DISABLED);
  await atTerminalValue(page, 'Locked for this quarter.');
  const ctl = control(page);
  expect(await stateOf(page), 'the disabled state is carried on the root').toContain('disabled');
  expect(await ctl.isDisabled(), 'the disabled control is natively disabled').toBe(true);
  await ctl.evaluate((el) => (el as HTMLTextAreaElement).focus());
  const focused = await page.evaluate(() => (document.activeElement as HTMLElement | null)?.getAttribute('data-part'));
  expect(focused, 'a disabled control is not focusable').not.toBe('control');
});

test('input-textarea state invalid paints the red error state once the required field is left empty on blur @input-textarea', async ({ page }) => {
  await open(page, INVALID);
  // The story's own play clicks and tabs the field; wait for the invalid state it produces.
  await expect(partOf(page, 'root'), 'an empty required field becomes invalid once touched').toHaveAttribute('data-state', /invalid/, { timeout: 20_000 });
  expect(await control(page).getAttribute('aria-invalid'), 'the invalid control is announced').toBe('true');
  const helper = partOf(page, 'helper');
  expect(await helper.getAttribute('data-tone'), 'the red state renders, not colour alone').toBe('error');
  expect(await helper.textContent(), 'the required message comes from the catalogue').toContain('This field is required');
});

test('input-textarea state error paints the consumer error message and announces the control invalid @input-textarea', async ({ page }) => {
  await open(page, ERROR);
  await atTerminalValue(page, 'Kickoff at 09:00.');
  expect(await stateOf(page), 'the error state is carried on the root').toContain('error');
  expect(await control(page).getAttribute('aria-invalid'), 'the errored control is announced').toBe('true');
  const helper = partOf(page, 'helper');
  expect(await helper.getAttribute('data-tone'), 'the error message renders in the error tone').toBe('error');
  expect(await helper.textContent(), "the consumer's message is the visible difference").toContain('This note is too long for the record');
});

// ── stress fixture that applies — value's declared kinds ─────────────────────────────────────────────

const STRESS_TEXT: Record<string, string> = {
  'long-text': 'Supercalifragilisticexpialidocious Supercalifragilisticexpialidocious Supercalifragilisticexpialidocious Supercalifragilisticexpialidocious Supercalifragilisticexpialidocious Supercalifragilisticexpialidocious Supercalifragilisticexpialidocious Supercalifragilisticexpialidocious',
  emoji: 'Launch 🚀 Team 👩🏽‍💻 Done ✅',
  diacritics: 'Ação Çedilha Ñandú Übermäßig Ærø',
  rtl: 'مرحبا بالعالم — שלום עולם',
};

for (const kind of ['long-text', 'emoji', 'diacritics', 'rtl']) {
  test(`input-textarea stress value ${kind} renders the value in full, unbroken @input-textarea`, async ({ page }) => {
    await open(page, DEFAULT);
    await atTerminalValue(page, 'Kickoff at 09:00. No');
    await drive(page, DEFAULT.id, { maxLength: undefined });
    const text = STRESS_TEXT[kind];
    await reinsert(page, text);
    expect(await controlValue(page), `the ${kind} value round-trips through the control`).toBe(text);
  });
}

test('input-textarea stress value empty renders an empty control and a 0 / N count @input-textarea', async ({ page }) => {
  await open(page, DEFAULT);
  await atTerminalValue(page, 'Kickoff at 09:00. No');
  await drive(page, DEFAULT.id, { maxLength: 100 });
  await control(page).click();
  await page.keyboard.press('Meta+A');
  await page.keyboard.press('Backspace');
  expect(await controlValue(page), 'an empty value renders nothing').toBe('');
  expect(await badgeText(page), 'the badge counts the empty value against the limit').toBe('0 / 100');
});
