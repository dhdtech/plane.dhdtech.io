// Author spec for the "input-email" entry (§10). The generated input-email.spec.ts carries the generic
// layers (frame, text, sizing, contrast, motion, gestures); THIS file adds what only the contract's prose
// can say -- each props[].effect (the entry's own `value`, then the six `fieldCluster` props), the
// keyboard map, the declared states' visible difference and the stress fixtures. Every title carries
// `@input-email`, so `--grep @input-email` selects exactly this file.
//
// Storybook has NO actions addon (`features.actions:false`), so a routed event is observed by installing
// the callback as an argument: `updateStoryArgs` is emitted on the preview channel IN-PAGE, so a function
// built here survives and fires when the component activates it.
import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { openStory, type Entry } from '../harness/story';
import { stressArgs } from '../../input-email/InputEmail.fixtures';

const BASE = process.env.SB_URL ?? 'http://127.0.0.1:6006';
// The sweep runs one shared Storybook dev server behind many parallel workers; under that load a module
// fetch can time out and the canvas open empty (`net::ERR_CONNECTION_TIMED_OUT`), which is infra, not the
// component. Retry the transient open; every assertion below is exact, so a real defect still fails each try.
test.describe.configure({ retries: 3 });
const INDEX = JSON.parse(readFileSync(process.env.SB_INDEX ?? 'storybook-static/index.json', 'utf8'));
const contract = JSON.parse(readFileSync(new URL('../../contract.json', import.meta.url), 'utf8'));
const C = (contract as any).components.find((k: any) => k.id === 'input-email');
const THEME = 'light';

const STORIES: Entry[] = (Object.values(INDEX.entries) as Entry[])
  .filter((e) => e.type === 'story' && e.title.endsWith('/InputEmail'))
  .map((e) => ({ ...e, sizing: (C as any).sizing }));
const story = (name: string): Entry => {
  const e = STORIES.find((s) => s.name === name);
  if (!e) throw new Error(`the InputEmail group has no "${name}" story`);
  return e;
};

const DEFAULT = story('Default');

const part = (name: string) => `[data-part="${name}"]`;
const partOf = (page: Page, name: string) => page.locator(part(name)).first();
const styleOf = (page: Page, name: string, prop: string) =>
  partOf(page, name).evaluate((el, p) => getComputedStyle(el).getPropertyValue(p as string).trim(), prop);

/** The control's own ink/fill/border as a probe resolves the SAME token declaration, never a literal. */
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
 * Drive args at runtime, installing the named callbacks as in-page functions so an activation's routed
 * event is observable without the actions addon. Waits for the re-render before returning.
 */
async function drive(page: Page, storyId: string, args: Record<string, unknown>, handlers: string[] = []) {
  await page.evaluate(({ storyId, args, handlers }) => new Promise<void>((done) => {
    const w = window as any;
    w.__ieCalls = [];
    const next: Record<string, unknown> = { ...args };
    for (const h of handlers) next[h] = (...a: unknown[]) => w.__ieCalls.push({ name: h, args: a });
    const ch = w.__STORYBOOK_ADDONS_CHANNEL__;
    ch.once('storyRendered', () => requestAnimationFrame(() => { const R = (window as any).__STORYBOOK_PREVIEW__?.currentRender; const P = ['loading', 'beforeEach', 'rendering', 'playing', 'afterEach']; const w = () => { const ph = R?.phase; if (typeof ph === 'string' && !P.includes(ph)) done(); else setTimeout(w, 50); }; w(); }));
    ch.emit('updateStoryArgs', { storyId, updatedArgs: next });
  }), { storyId, args, handlers });
}
const calls = (page: Page) => page.evaluate(() => (window as any).__ieCalls as { name: string; args: unknown[] }[]);
const emitted = async (page: Page, name: string) =>
  (await calls(page)).filter((c) => c.name === name).map((c) => c.args[0]);

const blur = (page: Page) => page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());

// ── props[].effect — one exact expect per declared effect ────────────────────────────────────────────

// The entry's own `value` prop.
test('input-email prop value: input fires onChange with the next text and the control renders the value handed back @input-email', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await drive(page, DEFAULT.id, {}, ['onChange']);
  const control = partOf(page, 'control');
  await control.click();
  await control.fill('');
  await control.type('grace@example.org', { delay: 5 });
  expect(await emitted(page, 'onChange').then((v) => v.at(-1)), 'onChange fires with the next text').toBe('grace@example.org');
  await blur(page);
  await drive(page, DEFAULT.id, { value: 'handed@back.example' });
  expect(await control.inputValue(), 'the control renders the value handed back').toBe('handed@back.example');
});

// The six `fieldCluster` props — driven by their own name, effect-for-effect.
test('input-email prop label sets the control\'s accessible name via the label for/id association @input-email', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  const label = 'Notification inbox';
  await drive(page, DEFAULT.id, { label });
  const labelEl = partOf(page, 'label');
  const control = partOf(page, 'control');
  expect(await labelEl.textContent(), 'the label part renders the text').toContain(label);
  expect(await labelEl.getAttribute('for'), 'the label is associated with the control by for/id').toBe(await control.getAttribute('id'));
  await expect(control, "the control's accessible name equals label").toHaveAccessibleName(label);
});

test('input-email prop helper renders the helper text and points the control\'s aria-describedby at it @input-email', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  const helper = 'We only use it to sign you in';
  await drive(page, DEFAULT.id, { helper });
  const helperEl = partOf(page, 'helper');
  const control = partOf(page, 'control');
  expect(await helperEl.textContent(), 'the helper part renders its text').toContain(helper);
  expect(await control.getAttribute('aria-describedby'), "the control's aria-describedby points at the helper").toBe(await helperEl.getAttribute('id'));
});

test('input-email prop error sets aria-invalid and renders the message in the error tone @input-email', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  const message = 'That address is already registered';
  await drive(page, DEFAULT.id, { error: message });
  const control = partOf(page, 'control');
  const helper = partOf(page, 'helper');
  expect(await control.getAttribute('aria-invalid'), 'the control carries aria-invalid=true').toBe('true');
  expect(await helper.getAttribute('data-tone'), 'the helper carries the error tone').toBe('error');
  expect(await helper.textContent(), 'the helper renders the message').toContain(message);
  expect(await helper.evaluate((el) => getComputedStyle(el).color), 'the message paints the error ink').toBe(await tokenValue(page, 'color-error', 'color'));
});

test('input-email prop success renders the message in the helper part and announces it @input-email', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  const message = 'Saved!';
  await drive(page, DEFAULT.id, { success: message });
  const helper = partOf(page, 'helper');
  const control = partOf(page, 'control');
  // input-email declares no `status` part (parts: root, label, control, helper), so the helper renders it.
  expect(await helper.getAttribute('data-tone'), 'the helper carries the success tone').toBe('success');
  expect(await helper.textContent(), 'the helper renders the success message').toContain(message);
  expect(await helper.locator('[role="status"]').count(), 'the message is announced politely').toBeGreaterThan(0);
  expect(await control.getAttribute('aria-describedby'), "the control's aria-describedby points at it while it shows").toBe(await helper.getAttribute('id'));
});

test('input-email prop disabled makes the control unfocusable and emits no onChange @input-email', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await drive(page, DEFAULT.id, { disabled: true }, ['onChange']);
  const control = partOf(page, 'control');
  expect(await control.isDisabled(), 'the control is disabled').toBe(true);
  expect(await control.isEditable(), 'a disabled control is not editable').toBe(false);
  await control.click({ force: true }).catch(() => undefined);
  await page.keyboard.type('x').catch(() => undefined);
  expect(await page.evaluate(() => document.activeElement?.getAttribute('data-part')), 'a disabled control refuses focus').not.toBe('control');
  expect(await emitted(page, 'onChange'), 'a disabled control emits no onChange').toEqual([]);
});

test('input-email prop required with an empty value is invalid, shows the required message, and the submit does not run @input-email', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await drive(page, DEFAULT.id, { value: '', required: true });
  const control = partOf(page, 'control');
  await control.focus();
  await blur(page);
  await expect(control, 'a required empty control is invalid on blur').toHaveAttribute('aria-invalid', 'true');
  expect(await partOf(page, 'helper').textContent(), 'the required message').toContain('This field is required');
  expect(await control.evaluate((el: HTMLInputElement) => el.checkValidity()), 'the platform refuses the submit').toBe(false);
  // The observe's second half, directly: a form submit does not run.
  const submitted = await page.evaluate(() => {
    const root = document.querySelector('#storybook-root [data-part="root"]') as HTMLElement | null;
    if (!root || !root.parentNode) return true;
    const form = document.createElement('form');
    root.parentNode.insertBefore(form, root);
    form.appendChild(root);
    let ran = false;
    form.addEventListener('submit', () => { ran = true; });
    form.requestSubmit();
    return ran;
  });
  expect(submitted, 'the submit handler does not run').toBe(false);
});

// ── keyboard — key by key (the entry's `keyboard` map: Tab only) ─────────────────────────────────────

test('input-email keyboard Tab moves into and out of the control @input-email', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  const active = () => page.evaluate(() => document.activeElement?.getAttribute('data-part') ?? null);
  await blur(page);
  // The iframe's first Tab only arms the sequential-navigation starting point; press until focus reaches
  // the control (the canvas's only tabbable), never more than its position in the frame.
  for (let i = 0; i < 3 && (await active()) !== 'control'; i += 1) await page.keyboard.press('Tab');
  expect(await active(), 'Tab moves into the control').toBe('control');
  await page.keyboard.press('Tab');
  expect(await active(), 'Tab moves out of the control').not.toBe('control');
});

// ── states — each declared state's visible difference (disabled, invalid, error) ─────────────────────
// `focus.entry` and `focus.return` are both null in the contract, so nothing is asserted for them.

test('input-email state disabled paints a visible difference @input-email', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  const resting = await styleOf(page, 'control', 'background-color');
  await openStory(page, BASE, story('Disabled'), THEME);
  const control = partOf(page, 'control');
  expect((await partOf(page, 'root').getAttribute('data-state')) ?? '', 'the disabled state is carried').toContain('disabled');
  const painted = await styleOf(page, 'control', 'background-color');
  expect(painted, 'the disabled control paints the disabled surface token').toBe(await tokenValue(page, 'color-surface-disabled', 'backgroundColor'));
  expect(painted, 'the disabled frame is visibly different from the resting frame').not.toBe(resting);
});

test('input-email state invalid paints a visible difference @input-email', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  const resting = await styleOf(page, 'control', 'border-color');
  await openStory(page, BASE, story('Invalid'), THEME);
  const control = partOf(page, 'control');
  await expect(control, 'the story reaches the invalid state').toHaveAttribute('aria-invalid', 'true');
  expect((await partOf(page, 'root').getAttribute('data-state')) ?? '', 'the invalid state is carried').toContain('invalid');
  expect(await partOf(page, 'helper').getAttribute('data-tone'), 'the message paints the error tone').toBe('error');
  const painted = await styleOf(page, 'control', 'border-color');
  expect(painted, 'the invalid frame is visibly different from the resting frame').not.toBe(resting);
});

test('input-email state error paints a visible difference @input-email', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  const resting = await styleOf(page, 'control', 'border-color');
  await openStory(page, BASE, story('Error'), THEME);
  const control = partOf(page, 'control');
  await expect(control, 'the error state carries aria-invalid').toHaveAttribute('aria-invalid', 'true');
  expect((await partOf(page, 'root').getAttribute('data-state')) ?? '', 'the error state is carried').toContain('error');
  expect(await partOf(page, 'helper').getAttribute('data-tone'), 'the message paints the error tone').toBe('error');
  const painted = await styleOf(page, 'control', 'border-color');
  expect(painted, 'the error frame is visibly different from the resting frame').not.toBe(resting);
});

// ── stress fixtures that apply — `value` declares long-text and diacritics ────────────────────────────

for (const [kind, args] of Object.entries(stressArgs) as [string, Record<string, unknown>][]) {
  test(`input-email stress value ${kind} renders the string in full @input-email`, async ({ page }) => {
    await openStory(page, BASE, DEFAULT, THEME);
    await drive(page, DEFAULT.id, args);
    expect(await partOf(page, 'control').inputValue(), `the ${kind} value renders in full`).toBe(args.value);
    if (typeof args.label === 'string') expect(await partOf(page, 'label').textContent(), `the ${kind} label renders in full`).toContain(args.label);
    if (typeof args.helper === 'string') expect(await partOf(page, 'helper').textContent(), `the ${kind} helper renders in full`).toContain(args.helper);
  });
}
