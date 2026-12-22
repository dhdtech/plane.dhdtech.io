// Author spec for the "input-phone" entry (§81). The generated input-phone.spec.ts carries the generic
// layers (frame, text, sizing, contrast, motion, gestures); THIS file adds what only the contract's prose
// can say -- each props[].effect, the keyboard map key by key, focus.entry/focus.return, the declared
// states' visible difference and the stress fixtures. Every title carries `@input-phone`, so
// `--grep @input-phone` selects exactly this file.
//
// Storybook has NO actions addon (`features.actions:false`), so a routed event is observed by installing
// the callback as an argument: `updateStoryArgs` is emitted on the preview channel IN-PAGE, so a function
// built here survives and fires when the component activates it.
//
// Two facts drive the shape of this file, both measured against the served build:
//  1. Every story's play RUNS and mutates state (Default types and blurs, Geometry opens the panel), so a
//     clean frame is established by interaction -- Escape closes the panel -- never by trusting the play.
//     The `value` and `defaultCountry` props are read at MOUNT only (the binding never dispatches the
//     core's `value` action), so arg-driven cases mount through `setArgs` + `remount`.
//  2. The `helper` and `status` parts carry `key={text}`: a message change leaves the previous node ahead
//     of the current one in the DOM, so `part(...name).first()` reads the stale node. They are read with
//     `.last()` (`current`), and every part is scoped to `[data-ui="input-phone"]` so the selected
//     country row's own `<Icon>` (whose svg renders `data-part="root"`) is never mistaken for the field.
import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { openStory, setArgs, remount, type Entry } from '../harness/story';
import { stressArgs } from '../../input-phone/InputPhone.fixtures';

const BASE = process.env.SB_URL ?? 'http://127.0.0.1:6006';
// The sweep runs one shared Storybook behind many parallel workers; under that load a module fetch can
// time out and the canvas open empty, which is infra, not the component. Retry the transient open; every
// assertion below is exact, so a real defect still fails each try.
test.describe.configure({ retries: 3 });
const INDEX = JSON.parse(readFileSync(process.env.SB_INDEX ?? 'storybook-static/index.json', 'utf8'));
const contract = JSON.parse(readFileSync(new URL('../../contract.json', import.meta.url), 'utf8'));
const C = (contract as any).components.find((k: any) => k.id === 'input-phone');
const THEME = 'light';

const STORIES: Entry[] = (Object.values(INDEX.entries) as Entry[])
  .filter((e) => e.type === 'story' && e.title.endsWith('/InputPhone'))
  .map((e) => ({ ...e, sizing: (C as any).sizing }));
const story = (name: string): Entry => {
  const e = STORIES.find((s) => s.name === name);
  if (!e) throw new Error(`the InputPhone group has no "${name}" story`);
  return e;
};
const GEOMETRY = story('Geometry');
const DEFAULT = story('Default');

// ── frame reads, all scoped to the field's own root ────────────────────────────────────────────────────

/** The field root. The selected country row draws an `<Icon>` whose svg carries `data-part="root"`, so an
 *  unscoped `[data-part="root"]` is ambiguous; `data-ui="input-phone"` names the field alone. */
const pin = (page: Page) => page.locator('[data-ui="input-phone"]').first();
const parts = (page: Page, name: string) => pin(page).locator(`[data-part="${name}"]`);
const part = (page: Page, name: string) => parts(page, name).first();
/** The current node of a part whose text is its React `key` (helper, status): the stale node lingers first. */
const current = (page: Page, name: string) => parts(page, name).last();
const control = (page: Page) => part(page, 'control');
const trigger = (page: Page) => part(page, 'trigger');
const visibleHelper = (page: Page) => pin(page).locator('[data-part="helper"]:visible');
const stateOf = (page: Page) => pin(page).evaluate((el) => el.getAttribute('data-state') ?? '');
const panelOpen = (page: Page) => part(page, 'panel').evaluate((el) => !(el as HTMLElement).hidden);
const focusedPart = (page: Page) => page.evaluate(() =>
  (document.activeElement as HTMLElement | null)?.closest('[data-part]')?.getAttribute('data-part') ?? 'none');
const style = (page: Page, loc: ReturnType<typeof control>, prop: string) =>
  loc.evaluate((el, p) => getComputedStyle(el).getPropertyValue(p), prop);
const itemsOf = (page: Page): Promise<string[]> => page.evaluate(() =>
  [...document.querySelectorAll('[data-ui="input-phone"] [data-part="item"]')].map((e) => e.getAttribute('data-country') ?? ''));

const open = (page: Page, e: Entry) => openStory(page, BASE, e, THEME);
/** A clean resting frame: the Geometry play leaves the panel open, so it is closed before anything reads. */
async function resting(page: Page) {
  await open(page, GEOMETRY);
  if (await panelOpen(page)) { await trigger(page).focus(); await page.keyboard.press('Escape'); }
  await expect.poll(() => panelOpen(page), 'the panel is closed at rest').toBe(false);
}
/** Mount with args. `value`/`defaultCountry` are read at init only, so those cases must remount. */
async function mount(page: Page, args: Record<string, unknown>) {
  await setArgs(page, GEOMETRY.id, args);
  await remount(page, GEOMETRY.id);
  await expect(control(page)).toBeAttached({ timeout: 15000 });
}

/**
 * Drive args at runtime, installing the named callbacks as in-page functions so an activation's routed
 * event is observable without the actions addon. Functions cannot cross `page.evaluate`, so they are built
 * inside the page -- exactly as the sibling author specs do.
 */
async function drive(page: Page, args: Record<string, unknown>, hooks: string[] = []) {
  await page.evaluate(({ storyId, args, hooks }) => new Promise<void>((done) => {
    const w = window as any;
    w.__phCalls = [];
    const next: Record<string, unknown> = { ...args };
    for (const h of hooks) next[h] = (...a: unknown[]) => w.__phCalls.push({ name: h, args: a });
    const ch = w.__STORYBOOK_ADDONS_CHANNEL__;
    ch.once('storyRendered', () => requestAnimationFrame(() => { const R = (window as any).__STORYBOOK_PREVIEW__?.currentRender; const P = ['loading', 'beforeEach', 'rendering', 'playing', 'afterEach']; const w = () => { const ph = R?.phase; if (typeof ph === 'string' && !P.includes(ph)) done(); else setTimeout(w, 50); }; w(); }));
    ch.emit('updateStoryArgs', { storyId, updatedArgs: next });
  }), { storyId: GEOMETRY.id, args, hooks });
}
const lastCall = (page: Page, name: string) => page.evaluate((n) => {
  const calls = ((window as any).__phCalls ?? []) as { name: string; args: unknown[] }[];
  const mine = calls.filter((c) => c.name === n);
  return mine.length ? mine[mine.length - 1]!.args[0] : null;
}, name);
const callCount = (page: Page, name: string) => page.evaluate((n) =>
  (((window as any).__phCalls ?? []) as { name: string }[]).filter((c) => c.name === n).length, name);

// ── props[].effect — one exact expect per declared effect ──────────────────────────────────────────────

test('input-phone prop value: onChange fires the E.164 for a valid number and "" otherwise @input-phone', async ({ page }) => {
  await resting(page);
  await drive(page, {}, ['onChange']);
  await control(page).click();
  await control(page).pressSequentially('4155551234', { delay: 10 });
  expect(await lastCall(page, 'onChange'), 'a complete valid number is announced in E.164').toBe('+14155551234');
  await control(page).fill('');
  expect(await lastCall(page, 'onChange'), 'an emptied control announces the empty string, never a partial').toBe('');
});

test('input-phone prop defaultCountry: the country resolves value > defaultCountry > locale > US @input-phone', async ({ page }) => {
  await resting(page);
  await mount(page, { value: '', defaultCountry: 'FR' });
  expect(await part(page, 'prefix').textContent(), 'a set defaultCountry wins over the browser locale').toBe('+33');
  await mount(page, { value: '+33612345678', defaultCountry: 'US' });
  expect(await part(page, 'prefix').textContent(), "a set value's E.164 country wins over everything").toBe('+33');
  await mount(page, { value: '', defaultCountry: null });
  expect(await part(page, 'prefix').textContent(), 'with nothing set the browser locale (en-US) resolves to US').toBe('+1');
});

test('input-phone prop countries: the panel renders exactly the countries it was given, in order @input-phone', async ({ page }) => {
  await resting(page);
  await setArgs(page, GEOMETRY.id, { countries: ['FR', 'BR'] });
  await trigger(page).click();
  await expect.poll(() => itemsOf(page), 'two items, FR then BR').toEqual(['FR', 'BR']);
});

test('input-phone prop placeholder: unset, the control shows the country example number without its code @input-phone', async ({ page }) => {
  await resting(page);
  await mount(page, { placeholder: null, value: '', defaultCountry: 'US' });
  expect(await control(page).getAttribute('placeholder'), "the US example number, formatted, no calling code").toBe('(201) 555-0123');
});

test('input-phone prop label: the label element names the control by for/id @input-phone', async ({ page }) => {
  await resting(page);
  await setArgs(page, GEOMETRY.id, { label: 'Mobile number' });
  const label = part(page, 'label');
  expect(await label.getAttribute('for'), 'the label points at the control by for/id').toBe(await control(page).getAttribute('id'));
  await expect(page.getByRole('textbox', { name: 'Mobile number', exact: true }), 'the control accessible name is the label').toHaveCount(1);
});

test('input-phone prop helper: the helper part renders the text and the control is described by it @input-phone', async ({ page }) => {
  await resting(page);
  await setArgs(page, GEOMETRY.id, { helper: 'Include the area code' });
  const helper = current(page, 'helper');
  expect(await helper.textContent(), 'the helper part renders the helper text').toContain('Include the area code');
  expect(await control(page).getAttribute('aria-describedby'), 'the control describes itself with the helper').toBe(await helper.getAttribute('id'));
});

test('input-phone prop error: aria-invalid=true and the helper renders the message in the error tone @input-phone', async ({ page }) => {
  await resting(page);
  await setArgs(page, GEOMETRY.id, { error: 'This number is not reachable' });
  expect(await control(page).getAttribute('aria-invalid'), 'a consumer error marks the control invalid').toBe('true');
  const helper = current(page, 'helper');
  expect(await helper.textContent(), 'the helper renders the error message').toContain('This number is not reachable');
  expect(await helper.getAttribute('data-tone'), 'the message is in the error tone').toBe('error');
});

test('input-phone prop success: the status part renders and announces the message @input-phone', async ({ page }) => {
  await resting(page);
  await setArgs(page, GEOMETRY.id, { success: 'Saved!' });
  const status = current(page, 'status');
  expect(await status.textContent(), 'the status part renders the success message').toContain('Saved!');
  expect(await status.getAttribute('role'), 'the success is announced by a live region').toBe('status');
  expect(await control(page).getAttribute('aria-describedby'), 'the control describes itself with the status while it shows').toBe(await status.getAttribute('id'));
});

test('input-phone prop disabled: the control and the trigger are inert and the panel never opens @input-phone', async ({ page }) => {
  await resting(page);
  await drive(page, { disabled: true }, ['onChange', 'onCountryChange']);
  expect(await control(page).isDisabled(), 'a disabled control is disabled').toBe(true);
  expect(await trigger(page).isDisabled(), 'a disabled trigger is inert').toBe(true);
  const took = await control(page).evaluate((el) => { (el as HTMLInputElement).focus(); return document.activeElement === el; });
  expect(took, 'a disabled control refuses focus').toBe(false);
  await trigger(page).click({ force: true });
  expect(await panelOpen(page), 'the panel never opens while disabled').toBe(false);
  expect([await callCount(page, 'onChange'), await callCount(page, 'onCountryChange')], 'a disabled field emits nothing').toEqual([0, 0]);
});

test('input-phone prop required: an empty field is invalid with the required message and the submit is blocked @input-phone', async ({ page }) => {
  await resting(page);
  await setArgs(page, GEOMETRY.id, { required: true });
  const c = control(page);
  await c.click();
  await c.fill('');
  await c.evaluate((el) => (el as HTMLInputElement).blur());
  await expect(c, 'an empty required field is invalid').toHaveAttribute('aria-invalid', 'true');
  expect(await current(page, 'helper').textContent(), 'the required message renders').toContain('This field is required');
  const ran = await page.evaluate(() => {
    const root = document.querySelector('[data-ui="input-phone"]') as HTMLElement;
    const parent = root.parentElement as HTMLElement;
    const form = document.createElement('form');
    let ran = false;
    form.addEventListener('submit', (e) => { e.preventDefault(); ran = true; });
    parent.insertBefore(form, root);
    form.append(root);
    // requestSubmit runs the platform's interactive validation; a required, empty control blocks it, so
    // the submit event never fires. A bare `dispatchEvent` would bypass that check and prove nothing.
    form.requestSubmit();
    parent.insertBefore(root, form);
    form.remove();
    return ran;
  });
  expect(ran, 'the submit handler does not run').toBe(false);
});

test('input-phone effectOverride error: a refuted or blurred-incomplete number is invalid, none before the blur @input-phone', async ({ page }) => {
  await resting(page);
  const c = control(page);
  await c.click();
  await c.pressSequentially('415', { delay: 10 });
  expect(await c.getAttribute('aria-invalid'), 'an incomplete number shows no error before the first blur').toBeNull();
  await c.evaluate((el) => (el as HTMLInputElement).blur());
  await expect(c, 'after the first blur the incomplete number is invalid').toHaveAttribute('aria-invalid', 'true');
  // A complete-length number isValid() refutes (+1 161 724 4802) is invalid at once. Mounted, because the
  // Invalid story's own play edits the digits back down to an incomplete number before it settles.
  await mount(page, { value: '+11617244802', defaultCountry: 'US' });
  await expect(control(page), 'a complete-length number isValid() refutes is invalid').toHaveAttribute('aria-invalid', 'true');
});

// ── keyboard — key by key ─────────────────────────────────────────────────────────────────────────────

test('input-phone keyboard Tab moves between the trigger and the control @input-phone', async ({ page }) => {
  await resting(page);
  await trigger(page).focus();
  await page.keyboard.press('Tab');
  expect(await focusedPart(page), 'Tab moves from the trigger to the control').toBe('control');
  await page.keyboard.press('Shift+Tab');
  expect(await focusedPart(page), 'Tab moves back from the control to the trigger').toBe('trigger');
});

test('input-phone keyboard Enter opens the panel on the trigger and selects on an item @input-phone', async ({ page }) => {
  await resting(page);
  await drive(page, {}, ['onCountryChange']);
  await trigger(page).focus();
  await page.keyboard.press('Enter');
  await expect.poll(() => panelOpen(page), 'Enter on the trigger opens the panel').toBe(true);
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect.poll(() => panelOpen(page), 'Enter on an item closes the panel').toBe(false);
  expect(await lastCall(page, 'onCountryChange'), 'Enter on an item selects it').toBe('CA');
});

test('input-phone keyboard Space opens the panel on the trigger and selects on an item @input-phone', async ({ page }) => {
  await resting(page);
  await drive(page, {}, ['onCountryChange']);
  await trigger(page).focus();
  await page.keyboard.press('Space');
  await expect.poll(() => panelOpen(page), 'Space on the trigger opens the panel').toBe(true);
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Space');
  await expect.poll(() => panelOpen(page), 'Space on an item closes the panel').toBe(false);
  expect(await lastCall(page, 'onCountryChange'), 'Space on an item selects it').toBe('CA');
});

test('input-phone keyboard ArrowDown opens the panel from the trigger and moves to the next item @input-phone', async ({ page }) => {
  await resting(page);
  await trigger(page).focus();
  await page.keyboard.press('ArrowDown');
  await expect.poll(() => panelOpen(page), 'ArrowDown opens the panel from the trigger').toBe(true);
  const active = await page.evaluate(() => document.querySelector('[data-ui="input-phone"] [data-part="item"][data-active="true"]')?.getAttribute('data-country') ?? '');
  expect(active, 'and moves to the next item (US -> CA)').toBe('CA');
});

test('input-phone keyboard ArrowUp moves to the previous item @input-phone', async ({ page }) => {
  await resting(page);
  await trigger(page).focus();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  const active = () => page.evaluate(() => document.querySelector('[data-ui="input-phone"] [data-part="item"][data-active="true"]')?.getAttribute('data-country') ?? '');
  expect(await active()).toBe('FR');
  await page.keyboard.press('ArrowUp');
  expect(await active(), 'ArrowUp moves to the previous item (FR -> CA)').toBe('CA');
});

test('input-phone keyboard Escape closes the panel and returns focus to the trigger @input-phone', async ({ page }) => {
  await resting(page);
  await trigger(page).focus();
  await page.keyboard.press('ArrowDown');
  await expect.poll(() => panelOpen(page)).toBe(true);
  await page.keyboard.press('Escape');
  await expect.poll(() => panelOpen(page), 'Escape closes the panel').toBe(false);
  expect(await focusedPart(page), 'and returns focus to the trigger').toBe('trigger');
});

// ── focus — entry on open, return on select and on Escape ──────────────────────────────────────────────

test('input-phone focus entry lands on the selected item when the panel opens @input-phone', async ({ page }) => {
  await resting(page);
  await trigger(page).click();
  await expect.poll(() => panelOpen(page)).toBe(true);
  const onSelected = await page.evaluate(() => {
    const active = document.activeElement as HTMLElement | null;
    return active?.closest('[data-part]')?.getAttribute('data-part') === 'item' && active?.getAttribute('data-selected') === 'true';
  });
  expect(onSelected, 'focus enters on the selected item').toBe(true);
});

test('input-phone focus return goes to the control after a select and to the trigger after Escape @input-phone', async ({ page }) => {
  await resting(page);
  await trigger(page).click();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect.poll(() => focusedPart(page), 'the control takes focus back after a select').toBe('control');
  await trigger(page).focus();
  await page.keyboard.press('ArrowDown');
  await expect.poll(() => panelOpen(page)).toBe(true);
  await page.keyboard.press('Escape');
  await expect.poll(() => focusedPart(page), 'the trigger takes focus back after Escape').toBe('trigger');
});

// ── states — each declared state's visible difference ─────────────────────────────────────────────────

test('input-phone state open shows the panel the closed frame hides @input-phone', async ({ page }) => {
  await resting(page);
  expect(await stateOf(page), 'the resting frame is closed').toContain('closed');
  await trigger(page).click();
  await expect.poll(() => panelOpen(page), 'activating the trigger draws the panel').toBe(true);
  expect(await stateOf(page), 'the open frame carries the open state').toContain('open');
});

test('input-phone state closed hides the panel and says so on the root @input-phone', async ({ page }) => {
  await resting(page);
  expect(await stateOf(page), 'the closed state is on the root').toContain('closed');
  expect(await panelOpen(page), 'the closed panel is hidden, the difference from the open frame').toBe(false);
  expect(await trigger(page).getAttribute('aria-expanded'), 'the trigger announces it is closed').toBe('false');
});

test('input-phone state focused sweeps the focus underline the resting frame does not @input-phone', async ({ page }) => {
  await resting(page);
  const underline = pin(page).locator('span.pointer-events-none').first();
  const atRest = await underline.evaluate((el) => (getComputedStyle(el) as any).scale as string);
  await control(page).focus();
  expect(await stateOf(page), 'the focused state is on the root').toContain('focused');
  expect(await focusedPart(page), 'the control holds focus').toBe('control');
  await expect.poll(() => underline.evaluate((el) => (getComputedStyle(el) as any).scale as string),
    'the focus underline sweeps in, a difference the resting frame does not have').not.toBe(atRest);
});

test('input-phone state incomplete is carried while the number is incomplete @input-phone', async ({ page }) => {
  await resting(page);
  await control(page).click();
  await control(page).pressSequentially('415', { delay: 10 });
  expect(await stateOf(page), 'a partial number carries the incomplete state').toContain('incomplete');
  expect(await control(page).getAttribute('aria-invalid'), 'and shows no error before the blur').toBeNull();
});

test('input-phone state invalid is carried and paints the error frame the resting control does not @input-phone', async ({ page }) => {
  await resting(page);
  await mount(page, { value: '', defaultCountry: 'US' });
  const restingBorder = await style(page, control(page), 'border-top-color');
  await mount(page, { value: '+11617244802', defaultCountry: 'US' });
  expect(await stateOf(page), 'a refuted number carries the invalid state').toContain('invalid');
  expect(await control(page).getAttribute('aria-invalid'), 'the refuted number is announced invalid').toBe('true');
  expect(await style(page, control(page), 'border-top-color'), 'the invalid frame is visibly different from the resting border').not.toBe(restingBorder);
});

test('input-phone state error paints the helper in the error tone @input-phone', async ({ page }) => {
  await resting(page);
  await setArgs(page, GEOMETRY.id, { error: 'This number is not reachable' });
  expect(await stateOf(page), 'a consumer error rides the root').toContain('error');
  await expect(visibleHelper(page), 'the error message is painted').toHaveCount(1);
  expect(await current(page, 'helper').getAttribute('data-tone'), 'in the error tone').toBe('error');
});

test('input-phone state disabled paints the disabled surface, the resting control does not @input-phone', async ({ page }) => {
  await open(page, story('Disabled'));
  expect(await stateOf(page), 'the disabled state rides the root').toContain('disabled');
  expect(await control(page).isDisabled(), 'the control is disabled').toBe(true);
  await resting(page);
  expect(await control(page).isDisabled(), 'the resting control is enabled, so the two frames differ').toBe(false);
});

test('input-phone state empty renders the country example as the placeholder and holds no value @input-phone', async ({ page }) => {
  await resting(page);
  expect(await control(page).inputValue(), 'the empty control holds no value').toBe('');
  expect(await control(page).getAttribute('placeholder'), 'and renders the country example number').toBe('(201) 555-0123');
});

test('input-phone state success shows the status part the resting frame hides @input-phone', async ({ page }) => {
  await resting(page);
  await setArgs(page, GEOMETRY.id, { success: 'Saved!' });
  await expect(visibleHelper(page).or(pin(page).locator('[data-part="status"]:visible')), 'the success message is painted').toHaveCount(1);
  expect(await current(page, 'status').textContent(), 'the status part renders the success message').toContain('Saved!');
});

// ── stress fixtures that apply ─────────────────────────────────────────────────────────────────────────

for (const [kind, value] of Object.entries(stressArgs.countries as Record<string, unknown>)) {
  const list = value as string[];
  test(`input-phone stress countries ${kind} renders exactly those rows in order @input-phone`, async ({ page }) => {
    await resting(page);
    await setArgs(page, GEOMETRY.id, { countries: list });
    await trigger(page).click();
    await expect.poll(() => itemsOf(page), `the ${kind} catalogue renders ${list.length} rows, in order`).toEqual(list);
  });
}
