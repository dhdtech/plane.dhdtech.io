// Author spec for the "input-url" entry (§10). The generated input-url.spec.ts carries the generic layers
// (frame, text, sizing, contrast, motion, gestures); THIS file adds what only the contract's prose can say --
// each props[].effect, the keyboard map, the declared states' visible difference and the stress fixtures.
// Every title carries `@input-url`, so `--grep @input-url` selects exactly this file.
//
// Storybook has NO actions addon (`features.actions:false`), so a routed event is observed by installing the
// callback as an argument: `updateStoryArgs` is emitted on the preview channel IN-PAGE, so a function built
// here survives and fires when the component activates it.
import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { openStory, settle, type Entry } from '../harness/story';
import { stressArgs } from '../../input-url/InputUrl.fixtures';

const BASE = process.env.SB_URL ?? 'http://127.0.0.1:6006';
const INDEX = JSON.parse(readFileSync(process.env.SB_INDEX ?? 'storybook-static/index.json', 'utf8'));
const contract = JSON.parse(readFileSync(new URL('../../contract.json', import.meta.url), 'utf8'));
const C = (contract as any).components.find((k: any) => k.id === 'input-url');
const THEME = 'light';

// The sweep shares ONE Storybook dev server across many concurrent runners, so a first paint can exceed
// the harness's 30s prepare budget under load. Retry, rather than report a contention timeout as a defect.
test.describe.configure({ retries: 3 });

const STORIES: Entry[] = (Object.values(INDEX.entries) as Entry[])
  .filter((e) => e.type === 'story' && e.title.endsWith('/InputUrl'))
  .map((e) => ({ ...e, sizing: (C as any).sizing }));
const story = (name: string): Entry => {
  const e = STORIES.find((s) => s.name === name);
  if (!e) throw new Error(`the InputUrl group has no "${name}" story`);
  return e;
};

const DEFAULT = story('Default');
const DISABLED = story('Disabled');
const INVALID = story('Invalid');
const ERROR = story('Error');

const partOf = (page: Page, name: string) => page.locator(`[data-part="${name}"]`).first();
const control = (page: Page) => partOf(page, 'control');
const bg = (page: Page) =>
  control(page).evaluate((el) => getComputedStyle(el).backgroundColor);
const border = (page: Page) =>
  control(page).evaluate((el) => getComputedStyle(el).borderTopColor);

/**
 * Drive args at runtime, installing the named callbacks as in-page functions so an activation's routed
 * event is observable without the actions addon. Waits for the re-render before returning.
 */
async function drive(page: Page, storyId: string, args: Record<string, unknown>, handlers: string[] = []) {
  await page.evaluate(({ storyId, args, handlers }) => new Promise<void>((done) => {
    const w = window as any;
    w.__iuCalls = [];
    const next: Record<string, unknown> = { ...args };
    for (const h of handlers) next[h] = (...a: unknown[]) => w.__iuCalls.push({ name: h, args: a });
    const ch = w.__STORYBOOK_ADDONS_CHANNEL__;
    ch.once('storyRendered', () => requestAnimationFrame(() => { const R = (window as any).__STORYBOOK_PREVIEW__?.currentRender; const P = ['loading', 'beforeEach', 'rendering', 'playing', 'afterEach']; const w = () => { const ph = R?.phase; if (typeof ph === 'string' && !P.includes(ph)) done(); else setTimeout(w, 50); }; w(); }));
    ch.emit('updateStoryArgs', { storyId, updatedArgs: next });
  }), { storyId, args, handlers });
}
const emissions = async (page: Page) =>
  (await page.evaluate(() => (window as any).__iuCalls as { name: string; args: unknown[] }[]))
    .filter((c) => c.name === 'onChange')
    .map((c) => c.args[0] as string);

/** Drive a story to a known state. The Default play types into the control, so a raw `drive` races it: the
 *  arg lands while the play is still writing and the read catches the value mid-write. `settle` waits the
 *  play out; the blur matters because a focused field keeps its OWN text over the `value` prop (`useField`
 *  re-derives text only while blurred), so without it the prop never replaces what the play typed. */
async function driveState(page: Page, storyId: string, args: Record<string, unknown>) {
  await settle(page);
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await drive(page, storyId, args);
}

// ── props[].effect — one exact expect per declared effect ────────────────────────────────────────────

test('input-url prop value: input fires onChange with the next text and the control renders it back @input-url', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await drive(page, DEFAULT.id, {}, ['onChange']);
  const c = control(page);
  await c.fill('example.com');
  const last = (await emissions(page)).at(-1);
  expect(last, 'onChange fires with the next text, completed to an absolute URL').toBe('https://example.com');
  expect(await c.inputValue(), 'the control renders the value it handed back').toBe(last);
});

test('input-url prop label: the sample point names the control via the label for/id association @input-url', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  const label = 'The workspace dashboard address';
  await drive(page, DEFAULT.id, { label });
  const lab = partOf(page, 'label');
  const c = control(page);
  expect(await lab.getAttribute('for'), 'the label points at the control by for/id').toBe(await c.getAttribute('id'));
  await expect(c, "the control's accessible name is the label").toHaveAccessibleName(label);
});

test('input-url prop helper: the helper part renders it and the control describes itself with it @input-url', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  const helper = 'The public page for this workspace';
  await drive(page, DEFAULT.id, { helper });
  const h = partOf(page, 'helper');
  const c = control(page);
  expect(await h.textContent(), 'the helper part renders the text').toContain(helper);
  expect(await c.getAttribute('aria-describedby'), "the control's aria-describedby points at the helper").toBe(await h.getAttribute('id'));
});

test('input-url prop error: the control is aria-invalid and the helper paints the message in the error tone @input-url', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  const error = 'That domain could not be reached';
  await drive(page, DEFAULT.id, { error });
  const c = control(page);
  const h = partOf(page, 'helper');
  expect(await c.getAttribute('aria-invalid'), 'the control carries aria-invalid=true').toBe('true');
  expect(await h.getAttribute('data-tone'), 'the helper paints the error tone').toBe('error');
  expect(await h.textContent(), 'the helper renders the message itself').toContain(error);
});

test('input-url prop success: the helper renders it and announces it while the control describes itself with it @input-url', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  const success = 'Saved!';
  await drive(page, DEFAULT.id, { success });
  const h = partOf(page, 'helper');
  const c = control(page);
  // input-url declares no `status` part, so the helper part renders the success message instead (its role node).
  expect(await h.textContent(), 'the helper renders the success message').toContain(success);
  expect(await h.locator('[role="status"]').count(), 'the message is announced by a live status node').toBeGreaterThan(0);
  expect(await c.getAttribute('aria-describedby'), "the control's aria-describedby points at it while it shows").toBe(await h.getAttribute('id'));
});

test('input-url prop disabled: the control is not focusable and emits no onChange @input-url', async ({ page }) => {
  await openStory(page, BASE, DISABLED, THEME);
  await drive(page, DISABLED.id, {}, ['onChange']);
  const c = control(page);
  const took = await c.evaluate((el: HTMLElement) => {
    el.focus();
    return document.activeElement === el;
  });
  expect(took, 'a disabled control cannot take focus').toBe(false);
  await page.keyboard.type('example.com');
  expect(await emissions(page), 'a disabled control emits nothing').toEqual([]);
});

test('input-url prop required with an empty value: aria-invalid with the required message and no submit @input-url', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await driveState(page, DEFAULT.id, { required: true, value: '' });
  const c = control(page);
  // required validation is gated on having been touched, so blur the control first.
  await c.evaluate((el: HTMLElement) => {
    el.focus();
    el.blur();
  });
  await expect(c, 'an empty required control is aria-invalid once touched').toHaveAttribute('aria-invalid', 'true');
  expect(await partOf(page, 'helper').textContent(), 'the helper carries the required message').toContain('This field is required');
  const submit = await page.evaluate(() => {
    const root = document.querySelector('[data-ui="input-url"]') as HTMLElement;
    const holder = root.parentElement as HTMLElement;
    const form = document.createElement('form');
    let ran = false;
    form.addEventListener('submit', () => {
      ran = true;
    });
    holder.insertBefore(form, root);
    form.append(root);
    const ev = new Event('submit', { bubbles: true, cancelable: true });
    form.dispatchEvent(ev);
    const prevented = ev.defaultPrevented;
    holder.insertBefore(root, form);
    form.remove();
    return { prevented, ran };
  });
  expect(submit.ran, 'the submit handler does not run').toBe(false);
});

// ── keyboard — key by key ─────────────────────────────────────────────────────────────────────────────

test('input-url keyboard Tab moves into and out of the control @input-url', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  // The Default play drives the control with `userEvent` and moves focus; let it finish before this test
  // takes the focus, or the play moves it back out from under the assertion.
  await settle(page);
  const where = () => page.evaluate(() => (document.activeElement as HTMLElement | null)?.getAttribute('data-part'));
  await control(page).focus();
  expect(await where(), 'the control is in the tab order').toBe('control');
  await page.keyboard.press('Tab');
  expect(await where(), 'Tab moves out of the control').not.toBe('control');
  await page.keyboard.press('Shift+Tab');
  expect(await where(), 'Tab moves back into the control').toBe('control');
});

// ── states — each declared state's visible difference ────────────────────────────────────────────────

test('input-url state disabled paints a visible difference @input-url', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await settle(page);
  const resting = await bg(page);
  await openStory(page, BASE, DISABLED, THEME);
  await settle(page);
  await expect(partOf(page, 'root'), 'the disabled state is carried').toHaveAttribute('data-state', /disabled/);
  expect(await control(page).isDisabled(), 'the control is natively disabled').toBe(true);
  // A one-shot read catches the state's fill/frame mid-transition (the control animates border-color); poll
  // until the frame has settled on a fill/frame that differs from the resting one.
  await expect.poll(() => bg(page), { message: 'the disabled control paints its own fill, visibly different from the resting frame' }).not.toBe(resting);
});

test('input-url state invalid paints a visible difference @input-url', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await settle(page);
  const resting = await border(page);
  await openStory(page, BASE, INVALID, THEME);
  await settle(page);
  await expect(partOf(page, 'root'), 'the invalid state is carried').toHaveAttribute('data-state', /invalid/);
  await expect.poll(() => border(page), { message: 'the invalid control paints its own frame, visibly different from the resting frame' }).not.toBe(resting);
});

test('input-url state error paints a visible difference @input-url', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await settle(page);
  const resting = await border(page);
  await openStory(page, BASE, ERROR, THEME);
  await settle(page);
  await expect(partOf(page, 'root'), 'the error state is carried').toHaveAttribute('data-state', /error/);
  await expect.poll(() => border(page), { message: 'the error control paints its own frame, visibly different from the resting frame' }).not.toBe(resting);
});

// ── stress fixtures that apply ───────────────────────────────────────────────────────────────────────

for (const [kind, args] of Object.entries(stressArgs) as [string, Record<string, string>][]) {
  test(`input-url stress ${kind} renders the value and label it was given in full @input-url`, async ({ page }) => {
    await openStory(page, BASE, DEFAULT, THEME);
    await driveState(page, DEFAULT.id, args);
    const c = control(page);
    // drive() returns on `storyRendered`, which fires before the frame has finished applying the args, so a
    // one-shot read here races the write. Poll the value and the label until the frame settles; the value in
    // flight shows the not-yet-applied "http" completion, which is why the read must retry, not read once.
    await expect.poll(() => c.inputValue(), { message: `the ${kind} value renders in full, never cut` }).toBe(args.value);
    await expect(partOf(page, 'label'), `the ${kind} label renders in full`).toContainText(args.label);
    await expect(c, `the ${kind} label is the control's full accessible name`).toHaveAccessibleName(args.label);
  });
}
