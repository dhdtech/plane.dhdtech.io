// Author spec for the "input-text" entry (§10). The generated input-text.spec.ts carries the generic
// layers (frame, text, sizing, contrast, motion, gestures); THIS file adds what only the contract's
// prose can say -- each props[].effect, the keyboard map, the declared states' visible difference and
// the stress fixtures. Every title carries `@input-text`, so `--grep @input-text` selects exactly this
// file.
//
// Storybook has NO actions addon (`features.actions:false`), so a routed event is observed by installing
// the callback as an argument: `updateStoryArgs` is emitted on the preview channel IN-PAGE, so a function
// built here survives and fires when the component activates it.
//
// The resting frame is `Geometry`: it carries the Default args and its play measures only -- it never
// types -- so the control's value is the arg itself when the author drives from here. The `Default` play
// clears the field and types into it, which is why it is not the base.
import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { openStory, type Entry } from '../harness/story';
import { stressArgs } from '../../input-text/InputText.fixtures';

const BASE = process.env.SB_URL ?? 'http://127.0.0.1:6006';
// The sweep runs one shared Storybook server behind many parallel workers; under that load a module fetch
// can time out and the canvas open empty, which is infra, not the component. Retry the transient open;
// every assertion below is exact, so a real defect still fails each try.
test.describe.configure({ retries: 3 });
const INDEX = JSON.parse(readFileSync(process.env.SB_INDEX ?? 'storybook-static/index.json', 'utf8'));
const contract = JSON.parse(readFileSync(new URL('../../contract.json', import.meta.url), 'utf8'));
const C = (contract as any).components.find((k: any) => k.id === 'input-text');
const THEME = 'light';

const STORIES: Entry[] = (Object.values(INDEX.entries) as Entry[])
  .filter((e) => e.type === 'story' && e.title.endsWith('/InputText'))
  .map((e) => ({ ...e, sizing: (C as any).sizing }));
const story = (name: string): Entry => {
  const e = STORIES.find((s) => s.name === name);
  if (!e) throw new Error(`the InputText group has no "${name}" story`);
  return e;
};

const REST = story('Geometry');

const part = (name: string) => `[data-part="${name}"]`;
const partOf = (page: Page, name: string) => page.locator(part(name)).first();
/** The label part's readable text: the `truncate` span, never the `aria-hidden` required marker beside it. */
const labelText = (page: Page) =>
  partOf(page, 'label').evaluate((el) => (el.querySelector('span:not([data-marker])')?.textContent ?? '').trim());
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
 * Drive args at runtime, installing the named callbacks as in-page functions so an activation's routed
 * event is observable without the actions addon. Waits for the re-render before returning.
 */
async function drive(page: Page, storyId: string, args: Record<string, unknown>, handlers: string[] = []) {
  await page.evaluate(({ storyId, args, handlers }) => new Promise<void>((done) => {
    const w = window as any;
    w.__itCalls = [];
    const next: Record<string, unknown> = { ...args };
    for (const h of handlers) next[h] = (...a: unknown[]) => w.__itCalls.push({ name: h, args: a });
    const ch = w.__STORYBOOK_ADDONS_CHANNEL__;
    ch.once('storyRendered', () => requestAnimationFrame(() => { const R = (window as any).__STORYBOOK_PREVIEW__?.currentRender; const P = ['loading', 'beforeEach', 'rendering', 'playing', 'afterEach']; const w = () => { const ph = R?.phase; if (typeof ph === 'string' && !P.includes(ph)) done(); else setTimeout(w, 50); }; w(); }));
    ch.emit('updateStoryArgs', { storyId, updatedArgs: next });
  }), { storyId, args, handlers });
}
const calls = (page: Page) => page.evaluate(() => (window as any).__itCalls as { name: string; args: unknown[] }[]);

// ── props[].effect — one exact expect per declared effect ────────────────────────────────────────────

test('input-text prop value: input fires onChange with the next text and the control renders it back @input-text', async ({ page }) => {
  await openStory(page, BASE, REST, THEME);
  await drive(page, REST.id, {}, ['onChange']);
  const control = partOf(page, 'control');
  await control.fill('Grace Hopper');
  await expect(control, 'the control renders the value handed back').toHaveValue('Grace Hopper');
  const emitted = (await calls(page)).filter((c) => c.name === 'onChange').map((c) => c.args[0]);
  expect(emitted.at(-1), 'onChange fires with the next text').toBe('Grace Hopper');
});

test('input-text prop label: the label element names the control by for/id @input-text', async ({ page }) => {
  await openStory(page, BASE, REST, THEME);
  await drive(page, REST.id, { label: 'Full legal name' });
  const label = partOf(page, 'label');
  const control = partOf(page, 'control');
  expect(await label.getAttribute('for'), 'the label element points at the control by for/id').toBe(await control.getAttribute('id'));
  expect(await labelText(page), 'the label part renders the label').toBe('Full legal name');
  await expect(page.getByRole('textbox', { name: 'Full legal name', exact: true }), 'the control accessible name is the label').toHaveCount(1);
});

test('input-text prop helper: the helper part renders the text and aria-describedby points at it @input-text', async ({ page }) => {
  await openStory(page, BASE, REST, THEME);
  await drive(page, REST.id, { helper: 'As it appears on your ID' });
  const helper = partOf(page, 'helper');
  expect(await helper.textContent(), 'the helper part renders the helper text').toContain('As it appears on your ID');
  expect(await partOf(page, 'control').getAttribute('aria-describedby'), 'the control describes itself with the helper').toBe(await helper.getAttribute('id'));
});

test('input-text prop error: aria-invalid=true and the helper renders the message in the error tone @input-text', async ({ page }) => {
  await openStory(page, BASE, REST, THEME);
  await drive(page, REST.id, { error: 'That name is already taken' });
  const control = partOf(page, 'control');
  const helper = partOf(page, 'helper');
  expect(await control.getAttribute('aria-invalid'), 'the control carries aria-invalid=true').toBe('true');
  expect(await helper.getAttribute('data-tone'), 'the helper renders in the error tone').toBe('error');
  expect(await helper.textContent(), 'the helper renders the error message').toContain('That name is already taken');
  expect(await helper.evaluate((el) => getComputedStyle(el).color), 'the error tone is the error token').toBe(await tokenValue(page, 'color-error', 'color'));
});

test('input-text prop success: the helper renders and announces it (no status part is declared) @input-text', async ({ page }) => {
  await openStory(page, BASE, REST, THEME);
  await drive(page, REST.id, { success: 'Saved!' });
  const helper = partOf(page, 'helper');
  const control = partOf(page, 'control');
  expect(await page.locator(part('status')).count(), 'the entry declares no status part, so the helper carries it').toBe(0);
  expect(await helper.textContent(), 'the helper part renders the success message').toContain('Saved!');
  expect(await helper.locator('[role="status"]').count(), 'the success is announced by a live region').toBeGreaterThan(0);
  expect(await control.getAttribute('aria-describedby'), 'the control describes itself with the success while it shows').toBe(await helper.getAttribute('id'));
});

test('input-text prop disabled: the control is not focusable and emits no onChange @input-text', async ({ page }) => {
  await openStory(page, BASE, REST, THEME);
  await drive(page, REST.id, { disabled: true }, ['onChange']);
  const control = partOf(page, 'control');
  expect(await control.evaluate((el) => (el as HTMLInputElement).disabled), 'a disabled control is disabled').toBe(true);
  const took = await control.evaluate((el) => { (el as HTMLInputElement).focus(); return document.activeElement === el; });
  expect(took, 'a disabled control refuses focus').toBe(false);
  await page.keyboard.type('x').catch(() => undefined);
  expect((await calls(page)).map((c) => c.name), 'a disabled control emits no change').toEqual([]);
});

test('input-text prop required: an empty field is aria-invalid with the required message and the submit does not run @input-text', async ({ page }) => {
  await openStory(page, BASE, REST, THEME);
  await drive(page, REST.id, { required: true });
  const control = partOf(page, 'control');
  await control.fill('');
  await control.evaluate((el) => (el as HTMLInputElement).blur());
  await expect(control, 'an empty required field is invalid').toHaveAttribute('aria-invalid', 'true');
  expect(await partOf(page, 'helper').textContent(), 'the required message renders').toContain('This field is required');
  const ran = await page.evaluate(() => {
    const root = document.querySelector('[data-part="root"]') as HTMLElement;
    const parent = root.parentElement as HTMLElement;
    const form = document.createElement('form');
    let ran = false;
    form.addEventListener('submit', () => { ran = true; });
    parent.insertBefore(form, root);
    form.append(root);
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    parent.insertBefore(root, form);
    form.remove();
    return ran;
  });
  expect(ran, 'the submit handler does not run').toBe(false);
});

// ── keyboard — key by key ─────────────────────────────────────────────────────────────────────────────

test('input-text keyboard Tab moves into and out of the control @input-text', async ({ page }) => {
  await openStory(page, BASE, REST, THEME);
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await page.keyboard.press('Tab');
  expect(await page.evaluate(() => (document.activeElement as HTMLElement | null)?.getAttribute('data-part')), 'Tab moves into the control').toBe('control');
  await page.keyboard.press('Tab');
  expect(await page.evaluate(() => (document.activeElement as HTMLElement | null)?.getAttribute('data-part')), 'Tab moves out of the control').not.toBe('control');
});

// ── states — each declared state's visible difference ────────────────────────────────────────────────

test('input-text state disabled paints a visible difference @input-text', async ({ page }) => {
  await openStory(page, BASE, REST, THEME);
  const control = partOf(page, 'control');
  const resting = await control.evaluate((el) => getComputedStyle(el).backgroundColor);
  await drive(page, REST.id, { disabled: true });
  await expect(partOf(page, 'control'), 'the disabled state is carried').toHaveAttribute('data-state', /disabled/);
  const painted = await control.evaluate((el) => getComputedStyle(el).backgroundColor);
  expect(painted, 'the disabled control paints the disabled surface token').toBe(await tokenValue(page, 'color-surface-disabled', 'backgroundColor'));
  expect(painted, 'the disabled frame is visibly different from the resting frame').not.toBe(resting);
});

test('input-text state invalid paints a visible difference @input-text', async ({ page }) => {
  await openStory(page, BASE, REST, THEME);
  const control = partOf(page, 'control');
  const resting = await control.evaluate((el) => getComputedStyle(el).borderColor);
  await control.fill('');
  await control.evaluate((el) => (el as HTMLInputElement).blur());
  await expect(control, 'the invalid state is carried').toHaveAttribute('data-state', /invalid/);
  const painted = await control.evaluate((el) => getComputedStyle(el).borderColor);
  expect(painted, 'the invalid frame is visibly different from the resting frame').not.toBe(resting);
});

test('input-text state error paints a visible difference @input-text', async ({ page }) => {
  await openStory(page, BASE, REST, THEME);
  const helper = partOf(page, 'helper');
  const resting = await helper.evaluate((el) => getComputedStyle(el).color);
  await drive(page, REST.id, { error: 'That name is already taken' });
  await expect(partOf(page, 'root'), 'the error state is carried').toHaveAttribute('data-state', /error/);
  const painted = await helper.evaluate((el) => getComputedStyle(el).color);
  expect(painted, 'the error state paints the error ink').toBe(await tokenValue(page, 'color-error', 'color'));
  expect(painted, 'the error frame is visibly different from the resting helper ink').not.toBe(resting);
});

// ── stress fixtures that apply ───────────────────────────────────────────────────────────────────────

for (const [kind, raw] of Object.entries(stressArgs) as [string, Record<string, string>][]) {
  test(`input-text stress ${kind} renders its value, label and helper in full @input-text`, async ({ page }) => {
    await openStory(page, BASE, REST, THEME);
    await drive(page, REST.id, raw);
    const control = partOf(page, 'control');
    expect(await control.inputValue(), `the ${kind} value renders in the control`).toBe(raw.value);
    expect(await labelText(page), `the ${kind} label renders in full`).toBe(raw.label);
    expect(await partOf(page, 'helper').textContent(), `the ${kind} helper renders in full`).toContain(raw.helper);
  });
}
