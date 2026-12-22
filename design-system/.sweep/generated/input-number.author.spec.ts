// Author spec for the "input-number" entry (§10). The generated input-number.spec.ts carries the generic
// layers (frame, text, sizing, contrast, motion, gestures); THIS file adds what only the contract's prose
// can say -- each props[].effect, the keyboard map, the declared states' visible difference and the stress
// fixtures. Every title carries `@input-number`, so `--grep @input-number` selects exactly this file.
//
// Storybook has NO actions addon here, so a routed event is observed by installing the callback as an
// argument: `updateStoryArgs` is emitted on the preview channel IN-PAGE, so a function built here survives
// and fires when the component activates it. `presentation` and `currency` declare no effect, and
// `focus.entry`/`focus.return` are both null -- nothing is asserted for them.
import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { openStory, type Entry } from '../harness/story';
import { stressArgs } from '../../input-number/InputNumber.fixtures';

const BASE = process.env.SB_URL ?? 'http://127.0.0.1:6006';
// The sweep runs one shared Storybook server behind many parallel workers; under that load a module fetch
// can time out and the canvas open empty or on Storybook's error card, which is infra, not the component.
// Retry the transient open; every assertion below is exact, so a real defect still fails each try.
test.describe.configure({ retries: 3 });
const INDEX = JSON.parse(readFileSync(process.env.SB_INDEX ?? 'storybook-static/index.json', 'utf8'));
const contract = JSON.parse(readFileSync(new URL('../../contract.json', import.meta.url), 'utf8'));
const C = (contract as any).components.find((k: any) => k.id === 'input-number');
const THEME = 'light';

const STORIES: Entry[] = (Object.values(INDEX.entries) as Entry[])
  .filter((e) => e.type === 'story' && e.title.endsWith('/InputNumber'))
  .map((e) => ({ ...e, sizing: (C as any).sizing }));
const story = (name: string): Entry => {
  const e = STORIES.find((s) => s.name === name);
  if (!e) throw new Error(`the InputNumber group has no "${name}" story`);
  return e;
};

// Geometry carries the Default args and its play only measures -- it never types -- so the control holds
// the arg's own value and this is the resting frame every effect is driven from.
const REST = story('Geometry');
const DISABLED = story('Disabled');
const INVALID = story('Invalid');
const ERROR = story('Error');

const part = (name: string) => `[data-part="${name}"]`;
const partOf = (page: Page, name: string) => page.locator(part(name)).first();
const control = (page: Page) => partOf(page, 'control');
const triggers = (page: Page) => page.locator(part('trigger'));
const trigger = (page: Page, dir: 'up' | 'down') => page.locator(`[data-part="trigger"][data-dir="${dir}"]`);
const styled = (page: Page, name: string, prop: string) =>
  partOf(page, name).evaluate((el, p) => getComputedStyle(el).getPropertyValue(p), prop);

/** A token's own computed value, read through the same `var(--token)` declaration rather than a literal. */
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
/** The field box's border is a shorthand token (`1px solid <color>`), so it is probed as a border. */
const borderToken = (page: Page, token: string) =>
  page.evaluate((token) => {
    const probe = document.createElement('span');
    probe.style.setProperty('border', `var(--${token})`);
    document.body.append(probe);
    const v = getComputedStyle(probe).borderTopColor;
    probe.remove();
    return v;
  }, token);

/** Intl writes its own space characters; normalising them keeps one expected string readable. */
const plain = (text: string): string => text.replace(/[  ]/g, ' ');
const fraction = (text: string): string => text.slice(text.lastIndexOf('.') + 1);
const inputValue = async (page: Page) => plain(await control(page).inputValue());

/**
 * Drive args at runtime, installing the named callbacks as in-page functions so an activation's routed
 * event is observable without the actions addon. Waits for the re-render before returning.
 */
async function drive(page: Page, storyId: string, args: Record<string, unknown>, handlers: string[] = []) {
  await page.evaluate(({ storyId, args, handlers }) => new Promise<void>((done) => {
    const w = window as any;
    w.__inCalls = [];
    const next: Record<string, unknown> = { ...args };
    for (const h of handlers) next[h] = (...a: unknown[]) => w.__inCalls.push({ name: h, args: a });
    const ch = w.__STORYBOOK_ADDONS_CHANNEL__;
    ch.once('storyRendered', () => requestAnimationFrame(() => { const R = (window as any).__STORYBOOK_PREVIEW__?.currentRender; const P = ['loading', 'beforeEach', 'rendering', 'playing', 'afterEach']; const w = () => { const ph = R?.phase; if (typeof ph === 'string' && !P.includes(ph)) done(); else setTimeout(w, 50); }; w(); }));
    ch.emit('updateStoryArgs', { storyId, updatedArgs: next });
  }), { storyId, args, handlers });
}
const calls = (page: Page) => page.evaluate(() => (window as any).__inCalls as { name: string; args: unknown[] }[]);

/**
 * Drive to the args a contract effect names. The field formats its text from `value` at mount and on every
 * change of `value`, so the locale/country/currency ride the priming call and the final `value` (which
 * differs from the priming 0) is what forces the reformat under those args.
 */
async function show(page: Page, storyId: string, args: Record<string, unknown>, handlers: string[] = []) {
  await drive(page, storyId, { ...args, value: 0 });
  await drive(page, storyId, { ...args }, handlers);
}

// ── props[].effect — one exact expect per declared effect ─────────────────────────────────────────────

test('input-number prop value: activating the increment trigger fires onChange with the previous value plus step @input-number', async ({ page }) => {
  await openStory(page, BASE, REST, THEME);
  await drive(page, REST.id, {}, ['onChange']);
  await trigger(page, 'up').click();
  await expect.poll(async () => (await calls(page)).map((c) => c.args[0])).toEqual([1235.5]);
});

test('input-number prop min: a value below min is aria-invalid and paints the error frame @input-number', async ({ page }) => {
  await openStory(page, BASE, REST, THEME);
  const resting = await styled(page, 'control', 'border-top-color');
  await show(page, REST.id, { value: -5, min: 0, precision: 2 });
  await expect(control(page), 'a value below min is announced invalid').toHaveAttribute('aria-invalid', 'true');
  await expect(partOf(page, 'root'), 'the invalid state is carried').toHaveAttribute('data-state', /invalid/);
  const painted = await styled(page, 'control', 'border-top-color');
  expect(painted, 'the invalid frame paints the invalid border token').toBe(await borderToken(page, 'component-field-border-invalid'));
  expect(painted, 'the invalid frame is visibly different from the valid frame').not.toBe(resting);
});

test('input-number prop max: a value above max is aria-invalid and paints the error frame @input-number', async ({ page }) => {
  await openStory(page, BASE, REST, THEME);
  const resting = await styled(page, 'control', 'border-top-color');
  await show(page, REST.id, { value: 25000, max: 10000, precision: 2 });
  await expect(control(page), 'a value above max is announced invalid').toHaveAttribute('aria-invalid', 'true');
  await expect(partOf(page, 'root'), 'the invalid state is carried').toHaveAttribute('data-state', /invalid/);
  const painted = await styled(page, 'control', 'border-top-color');
  expect(painted, 'the invalid frame paints the invalid border token').toBe(await borderToken(page, 'component-field-border-invalid'));
  expect(painted, 'the invalid frame is visibly different from the valid frame').not.toBe(resting);
});

test('input-number prop step: step=5 and the increment trigger increases the value by 5 @input-number', async ({ page }) => {
  await openStory(page, BASE, REST, THEME);
  await drive(page, REST.id, { step: 5 }, ['onChange']);
  await trigger(page, 'up').click();
  await expect.poll(async () => (await calls(page)).map((c) => c.args[0])).toEqual([1239.5]);
});

test('input-number prop precision: precision=2 renders at most 2 decimal places @input-number', async ({ page }) => {
  await openStory(page, BASE, REST, THEME);
  await show(page, REST.id, { value: 1234.5678, precision: 2 });
  await expect.poll(() => inputValue(page)).toBe('1,234.57');
  expect(fraction(await inputValue(page)).length, 'the rendered value carries at most 2 decimals').toBeLessThanOrEqual(2);
});

test('input-number prop force_locale: with force_locale unset the number renders in country own locale @input-number', async ({ page }) => {
  await openStory(page, BASE, REST, THEME);
  await show(page, REST.id, { country: 'BR', force_locale: null, value: 1234.5, precision: 2 });
  await expect.poll(() => inputValue(page)).toBe('1.234,50');
});

test('input-number prop country: country=BR renders pt-BR 1.234,56 and force_locale wins when set @input-number', async ({ page }) => {
  await openStory(page, BASE, REST, THEME);
  await show(page, REST.id, { country: 'BR', force_locale: null, value: 1234.56, precision: 2 });
  await expect.poll(() => inputValue(page)).toBe('1.234,56');
  await show(page, REST.id, { country: 'BR', force_locale: 'en-US', value: 1234.56, precision: 2 });
  await expect.poll(() => inputValue(page), 'force_locale overrides the country locale').toBe('1,234.56');
});

test('input-number prop steppers: steppers=false renders no trigger parts and steps only via the keyboard @input-number', async ({ page }) => {
  await openStory(page, BASE, REST, THEME);
  await drive(page, REST.id, { steppers: false }, ['onChange']);
  await expect(triggers(page), 'steppers=false drops every trigger part').toHaveCount(0);
  await control(page).focus();
  await page.keyboard.press('ArrowUp');
  await expect.poll(async () => (await calls(page)).map((c) => c.args[0]), 'ArrowUp still steps').toEqual([1235.5]);
});

// The fieldCluster props the entry composes, each effect asserted exactly as the contract words it.

test('input-number prop label: the label element names the control by for/id @input-number', async ({ page }) => {
  await openStory(page, BASE, REST, THEME);
  await drive(page, REST.id, { label: 'Full legal name' });
  const label = partOf(page, 'label');
  expect(await label.getAttribute('for'), 'the label element points at the control by for/id').toBe(await control(page).getAttribute('id'));
  await expect(page.getByRole('spinbutton', { name: 'Full legal name', exact: true }), 'the control accessible name is the label').toHaveCount(1);
});

test('input-number prop helper: the helper renders its text and aria-describedby points at it @input-number', async ({ page }) => {
  await openStory(page, BASE, REST, THEME);
  await drive(page, REST.id, { helper: 'In crates of 6' });
  const helper = partOf(page, 'helper');
  expect(await helper.textContent(), 'the helper part renders the helper text').toContain('In crates of 6');
  expect(await control(page).getAttribute('aria-describedby'), 'the control describes itself with the helper').toBe(await helper.getAttribute('id'));
});

test('input-number prop error: aria-invalid=true and the helper renders the message in the error tone @input-number', async ({ page }) => {
  await openStory(page, BASE, REST, THEME);
  await drive(page, REST.id, { error: 'This quantity is not available' });
  const helper = partOf(page, 'helper');
  expect(await control(page).getAttribute('aria-invalid'), 'the control carries aria-invalid=true').toBe('true');
  expect(await helper.getAttribute('data-tone'), 'the helper renders in the error tone').toBe('error');
  expect(await helper.textContent(), 'the helper renders the message').toContain('This quantity is not available');
  expect(await styled(page, 'helper', 'color'), 'the error tone is the error token').toBe(await tokenValue(page, 'color-error', 'color'));
});

test('input-number prop success: no status part, the helper renders and announces it @input-number', async ({ page }) => {
  await openStory(page, BASE, REST, THEME);
  await drive(page, REST.id, { success: 'Saved!' });
  const helper = partOf(page, 'helper');
  expect(await page.locator(part('status')).count(), 'the entry declares no status part, so the helper carries it').toBe(0);
  expect(await helper.textContent(), 'the helper part renders the success message').toContain('Saved!');
  expect(await helper.getAttribute('aria-live'), 'the success is announced by a live region').toBe('polite');
  expect(await control(page).getAttribute('aria-describedby'), 'the control describes itself with the success while it shows').toBe(await helper.getAttribute('id'));
});

test('input-number prop required: an empty required field is invalid with its message and the submit does not run @input-number', async ({ page }) => {
  await openStory(page, BASE, REST, THEME);
  await show(page, REST.id, { required: true, value: null });
  await control(page).focus();
  await control(page).blur();
  await expect(control(page), 'an empty required field is invalid').toHaveAttribute('aria-invalid', 'true');
  expect(await partOf(page, 'helper').textContent(), 'the required message renders').toContain('This field is required');
  const ran = await page.evaluate(() => {
    const root = document.querySelector('[data-part="root"]') as HTMLElement;
    const parent = root.parentElement as HTMLElement;
    const form = document.createElement('form');
    let ran = false;
    form.addEventListener('submit', (e) => { e.preventDefault(); ran = true; });
    parent.insertBefore(form, root);
    form.append(root);
    form.requestSubmit();
    parent.insertBefore(root, form);
    form.remove();
    return ran;
  });
  expect(ran, 'the submit handler does not run').toBe(false);
});

test('input-number prop disabled: the control is not focusable, the stepper triggers are inert and no onChange fires @input-number', async ({ page }) => {
  await openStory(page, BASE, REST, THEME);
  await drive(page, REST.id, { disabled: true }, ['onChange']);
  const ctl = control(page);
  await expect(ctl, 'a disabled control is disabled').toBeDisabled();
  const took = await ctl.evaluate((el) => { (el as HTMLInputElement).focus(); return document.activeElement === el; });
  expect(took, 'a disabled control refuses focus').toBe(false);
  for (const t of await triggers(page).all()) await expect(t, 'a disabled stepper is inert').toBeDisabled();
  await trigger(page, 'up').click({ force: true });
  expect((await calls(page)).map((c) => c.name), 'an inert stepper emits no change').toEqual([]);
});

// ── keyboard — key by key ─────────────────────────────────────────────────────────────────────────────

test('input-number keyboard ArrowUp increments by step @input-number', async ({ page }) => {
  await openStory(page, BASE, REST, THEME);
  await drive(page, REST.id, {}, ['onChange']);
  await control(page).focus();
  await page.keyboard.press('ArrowUp');
  await expect.poll(async () => (await calls(page)).map((c) => c.args[0])).toEqual([1235.5]);
});

test('input-number keyboard ArrowDown decrements by step @input-number', async ({ page }) => {
  await openStory(page, BASE, REST, THEME);
  await drive(page, REST.id, {}, ['onChange']);
  await control(page).focus();
  await page.keyboard.press('ArrowDown');
  await expect.poll(async () => (await calls(page)).map((c) => c.args[0])).toEqual([1233.5]);
});

test('input-number keyboard Home sets the value to min @input-number', async ({ page }) => {
  await openStory(page, BASE, REST, THEME);
  await drive(page, REST.id, {}, ['onChange']);
  await control(page).focus();
  await page.keyboard.press('Home');
  await expect.poll(() => inputValue(page), 'Home sets the value to min').toBe('0.00');
});

test('input-number keyboard End sets the value to max @input-number', async ({ page }) => {
  await openStory(page, BASE, REST, THEME);
  await drive(page, REST.id, {}, ['onChange']);
  await control(page).focus();
  await page.keyboard.press('End');
  await expect.poll(() => inputValue(page), 'End sets the value to max').toBe('10,000.00');
});

// focus.entry and focus.return are both null on this entry, so nothing is asserted for them.

// ── states — each declared state's visible difference ────────────────────────────────────────────────

test('input-number state disabled paints the disabled surface @input-number', async ({ page }) => {
  await openStory(page, BASE, DISABLED, THEME);
  await expect(partOf(page, 'root'), 'the disabled state is carried').toHaveAttribute('data-state', /disabled/);
  const painted = await styled(page, 'control', 'background-color');
  expect(painted, 'the disabled control paints the disabled surface').toBe(await tokenValue(page, 'color-surface-disabled', 'backgroundColor'));
  expect(painted, 'the disabled frame is visibly different from the raised surface').not.toBe(await tokenValue(page, 'color-surface-raised', 'backgroundColor'));
});

test('input-number state invalid paints the error frame @input-number', async ({ page }) => {
  await openStory(page, BASE, INVALID, THEME);
  await expect(partOf(page, 'root'), 'the invalid state is carried').toHaveAttribute('data-state', /invalid/);
  const painted = await styled(page, 'control', 'border-top-color');
  expect(painted, 'the invalid frame paints the invalid border token').toBe(await borderToken(page, 'component-field-border-invalid'));
  expect(painted, 'the invalid frame is visibly different from the valid frame').not.toBe(await borderToken(page, 'component-field-border'));
});

test('input-number state error paints the error tone on the helper @input-number', async ({ page }) => {
  await openStory(page, BASE, ERROR, THEME);
  await expect(partOf(page, 'root'), 'the error state is carried').toHaveAttribute('data-state', /error/);
  const helper = partOf(page, 'helper');
  await expect(helper).toHaveAttribute('data-tone', 'error');
  await expect(helper, 'the consumer message is the helper text').toContainText('This quantity is not available');
  expect(await styled(page, 'helper', 'color'), 'the error frame paints the error token').toBe(await tokenValue(page, 'color-error', 'color'));
});

// ── stress fixtures that apply ───────────────────────────────────────────────────────────────────────

test('input-number stress value huge-number renders the whole number @input-number', async ({ page }) => {
  await openStory(page, BASE, REST, THEME);
  const huge = stressArgs.value['huge-number'] as number;
  await show(page, REST.id, { value: huge, precision: 2 });
  await expect.poll(() => inputValue(page), 'the whole magnitude renders in full').toBe('9,007,199,254,740,991.00');
});
