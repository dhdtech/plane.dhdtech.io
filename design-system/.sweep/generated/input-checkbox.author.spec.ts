// Author spec for the "input-checkbox" entry (§10). The generated input-checkbox.spec.ts carries the
// generic layers (frame, text, sizing, contrast, motion, gestures); THIS file adds what only the
// contract's prose can say -- each props[].effect, the keyboard map, the declared states' visible
// difference and the stress fixtures that apply. Every title carries `@input-checkbox`, so
// `--grep @input-checkbox` selects exactly this file.
//
// Two facts about THIS component drive the shape below. (1) `indeterminate` is a DOM property, never a
// React-renderable attribute, so the mixed frame is read off `control.indeterminate` and its announced
// `aria-checked=mixed`, never off a `checked` attribute. (2) The resting frame is `Geometry`: it carries
// the Default args and its play only MEASURES -- `Default`'s play clicks the label and leaves the box
// checked, so it is the wrong base for a toggle assertion. Drive from `Geometry`, which is still unchecked.
//
// Storybook has NO actions addon (`features.actions:false`), so a routed event is observed by installing
// the callback as an argument: `updateStoryArgs` is emitted on the preview channel IN-PAGE, so a function
// built here survives and fires when the component activates it.
import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { openStory, type Entry } from '../harness/story';
import { stressArgs, LABEL, HELPER, ERROR, SUCCESS } from '../../input-checkbox/InputCheckbox.fixtures';

const BASE = process.env.SB_URL ?? 'http://127.0.0.1:6006';
// The sweep runs one shared Storybook server behind many parallel workers; under that load a module fetch
// can time out and the canvas open empty, which is infra, not the component. Retry the transient open;
// every assertion below is exact, so a real defect still fails each try.
test.describe.configure({ retries: 3 });
const INDEX = JSON.parse(readFileSync(process.env.SB_INDEX ?? 'storybook-static/index.json', 'utf8'));
const contract = JSON.parse(readFileSync(new URL('../../contract.json', import.meta.url), 'utf8'));
const C = (contract as any).components.find((k: any) => k.id === 'input-checkbox');
const THEME = 'light';

const STORIES: Entry[] = (Object.values(INDEX.entries) as Entry[])
  .filter((e) => e.type === 'story' && e.title.endsWith('/InputCheckbox'))
  .map((e) => ({ ...e, sizing: (C as any).sizing }));
const story = (name: string): Entry => {
  const e = STORIES.find((s) => s.name === name);
  if (!e) throw new Error(`the InputCheckbox group has no "${name}" story`);
  return e;
};

const REST = story('Geometry');

const part = (name: string) => `[data-part="${name}"]`;
const partOf = (page: Page, name: string) => page.locator(part(name)).first();
const control = (page: Page) => partOf(page, 'control');
const checked = (page: Page) => control(page).getAttribute('aria-checked');
/** The box is the span the control's own absolute overlay sits above, never the control itself. The reads
 *  return PRIMITIVES, not the element: a DOM node out of `evaluate` is a JSHandle, which has no
 *  `getComputedStyle`/`getBoundingClientRect`. */
const boxBorder = (page: Page) => control(page).evaluate((el) => getComputedStyle(el.nextElementSibling as HTMLElement).borderTopColor);
const boxWidth = (page: Page) => control(page).evaluate((el) => (el.nextElementSibling as HTMLElement).getBoundingClientRect().width);
/** A synthetic click, not a Playwright `.click()`: the root carries an ambient infinite `ds-mdb-bob`
 *  animation, so Playwright's "element is stable" gate never clears and a real click never lands. */
const toggle = (page: Page) => control(page).evaluate((el) => (el as HTMLElement).click());
/** The label part's readable text -- the `choice` span the copy lives in, never a required marker. */
const labelText = (page: Page) => partOf(page, 'choice').evaluate((el) => (el.textContent ?? '').trim());
/** A token's own computed value, read off a fresh probe rather than a literal that drifts. */
const tokenValue = (page: Page, token: string, prop: 'color' | 'borderTopColor') =>
  page.evaluate(([token, prop]) => {
    const probe = document.createElement('span');
    probe.style.setProperty(prop === 'color' ? 'color' : 'border-color', `var(--${token})`);
    document.body.append(probe);
    const cs = getComputedStyle(probe);
    const v = prop === 'color' ? cs.color : cs.borderTopColor;
    probe.remove();
    return v;
  }, [token, prop] as const);
const tokenNumber = (page: Page, token: string) =>
  page.evaluate((token) => {
    const probe = document.createElement('span');
    probe.style.setProperty('opacity', `var(--${token})`);
    document.body.append(probe);
    const v = Number(getComputedStyle(probe).opacity);
    probe.remove();
    return v;
  }, token);

/**
 * Drive args at runtime, merging the override into the story's OWN args IN-PAGE so the label/helper are
 * never dropped, and installing the named callbacks as in-page functions so an activation's routed event
 * is observable without the actions addon. Waits for the re-render before returning.
 */
async function drive(page: Page, storyId: string, overrides: Record<string, unknown>, handlers: string[] = []) {
  await page.evaluate(({ storyId, overrides, handlers }) => new Promise<void>((done) => {
    const w = window as any;
    w.__icbCalls = [];
    const p = w.__STORYBOOK_PREVIEW__;
    Promise.resolve((p.storyStoreValue ?? p.storyStore).loadStory({ storyId })).then((st: any) => {
      const next: Record<string, unknown> = { ...(st.initialArgs ?? {}), ...overrides };
      for (const h of handlers) next[h] = (...a: unknown[]) => w.__icbCalls.push({ name: h, args: a });
      const ch = w.__STORYBOOK_ADDONS_CHANNEL__;
      ch.once('storyRendered', () => requestAnimationFrame(() => { const R = (window as any).__STORYBOOK_PREVIEW__?.currentRender; const P = ['loading', 'beforeEach', 'rendering', 'playing', 'afterEach']; const w = () => { const ph = R?.phase; if (typeof ph === 'string' && !P.includes(ph)) done(); else setTimeout(w, 50); }; w(); }));
      ch.emit('updateStoryArgs', { storyId, updatedArgs: next });
    });
  }), { storyId, overrides, handlers });
}
const calls = (page: Page) => page.evaluate(() => (window as any).__icbCalls as { name: string; args: unknown[] }[]);

// ── props[].effect — one exact expect per declared effect ────────────────────────────────────────────

test('input-checkbox prop value: toggling fires onChange with the next boolean and aria-checked follows it @input-checkbox', async ({ page }) => {
  await openStory(page, BASE, REST, THEME);
  await drive(page, REST.id, {}, ['onChange']);
  expect(await checked(page), 'the resting control is unchecked').toBe('false');
  await toggle(page);
  expect(await checked(page), 'aria-checked follows the first toggle').toBe('true');
  await toggle(page);
  expect(await checked(page), 'aria-checked follows the second toggle').toBe('false');
  const emitted = (await calls(page)).filter((x) => x.name === 'onChange').map((x) => x.args[0]);
  expect(emitted, 'onChange fires with the next boolean on each toggle').toEqual([true, false]);
});

test('input-checkbox prop indeterminate: indeterminate=true makes the control carry aria-checked=mixed @input-checkbox', async ({ page }) => {
  await openStory(page, BASE, REST, THEME);
  await drive(page, REST.id, { value: true, indeterminate: true });
  expect(await checked(page), 'a mixed control announces aria-checked=mixed').toBe('mixed');
  expect(await control(page).evaluate((el) => (el as HTMLInputElement).indeterminate), 'indeterminate is set as a property').toBe(true);
});

test('input-checkbox prop label: the label part renders its text, is clickable, and names the control @input-checkbox', async ({ page }) => {
  await openStory(page, BASE, REST, THEME);
  const label = partOf(page, 'label');
  expect(await labelText(page), 'the label part renders its text').toBe(LABEL);
  expect(await label.getAttribute('for'), 'the label element points at the control by for/id').toBe(await control(page).getAttribute('id'));
  expect(await control(page).getAttribute('aria-label'), 'the control is named by the label').toBe(LABEL);
  expect(await checked(page), 'the control starts unchecked').toBe('false');
  await label.evaluate((el) => (el as HTMLLabelElement).click());
  expect(await checked(page), 'a click on the label toggles the control').toBe('true');
});

test('input-checkbox prop helper: the helper part renders the text and aria-describedby points at it @input-checkbox', async ({ page }) => {
  await openStory(page, BASE, REST, THEME);
  const helper = partOf(page, 'helper');
  expect(await helper.textContent(), 'the helper part renders the helper text').toContain(HELPER);
  expect(await control(page).getAttribute('aria-describedby'), 'the control describes itself with the helper').toContain(await helper.getAttribute('id'));
});

test('input-checkbox prop error: aria-invalid=true and the helper renders the message in the error tone @input-checkbox', async ({ page }) => {
  await openStory(page, BASE, REST, THEME);
  await drive(page, REST.id, { error: ERROR });
  const helper = partOf(page, 'helper');
  expect(await control(page).getAttribute('aria-invalid'), 'the control carries aria-invalid=true').toBe('true');
  expect(await helper.getAttribute('data-tone'), 'the helper renders in the error tone').toBe('error');
  expect(await helper.textContent(), 'the helper renders the error message').toContain(ERROR);
  expect(await helper.evaluate((el) => getComputedStyle(el).color), 'the error tone is the error token').toBe(await tokenValue(page, 'color-error', 'color'));
});

test('input-checkbox prop success: the status part renders and announces it, and aria-describedby points at it @input-checkbox', async ({ page }) => {
  await openStory(page, BASE, REST, THEME);
  await drive(page, REST.id, { success: SUCCESS });
  const status = partOf(page, 'status');
  expect(await status.evaluate((el) => (el as HTMLElement).hidden), 'the success line is shown').toBe(false);
  expect(await status.textContent(), 'the status part renders the success message').toContain(SUCCESS);
  expect(await status.getAttribute('role'), 'the success is announced by a live region').toBe('status');
  expect(await status.getAttribute('aria-live'), 'the announcement is polite').toBe('polite');
  expect(await control(page).getAttribute('aria-describedby'), 'the control describes itself with the status while it shows').toContain(await status.getAttribute('id'));
});

test('input-checkbox prop disabled: the control is not focusable and emits no onChange @input-checkbox', async ({ page }) => {
  await openStory(page, BASE, REST, THEME);
  await drive(page, REST.id, { disabled: true }, ['onChange']);
  const c = control(page);
  expect(await c.evaluate((el) => (el as HTMLInputElement).disabled), 'a disabled control is disabled').toBe(true);
  const took = await c.evaluate((el) => { (el as HTMLInputElement).focus(); return document.activeElement === el; });
  expect(took, 'a disabled control refuses focus').toBe(false);
  await c.evaluate((el) => (el as HTMLElement).click());
  expect((await calls(page)).map((x) => x.name), 'a disabled control emits no change').toEqual([]);
});

test('input-checkbox prop required: an unchecked field left alone is aria-invalid with the required message and the submit does not run @input-checkbox', async ({ page }) => {
  await openStory(page, BASE, REST, THEME);
  await drive(page, REST.id, { required: true });
  const c = control(page);
  const helper = partOf(page, 'helper');
  expect(await c.getAttribute('aria-invalid'), 'an unchecked required field is not yet invalid before it is left').toBeNull();
  await c.evaluate((el) => (el as HTMLInputElement).focus());
  await c.evaluate((el) => (el as HTMLInputElement).blur());
  await expect(c, 'an unchecked required field is invalid once it has been left').toHaveAttribute('aria-invalid', 'true');
  expect(await helper.textContent(), 'the required message renders').toContain('required');
  const ran = await page.evaluate(() => {
    const root = document.querySelector('[data-part="root"]') as HTMLElement;
    const parent = root.parentElement as HTMLElement;
    const anchor = root.nextSibling;
    const form = document.createElement('form');
    let ran = false;
    form.addEventListener('submit', (event) => { event.preventDefault(); ran = true; });
    parent.insertBefore(form, root);
    form.append(root);
    // `requestSubmit` runs the form's own validation: an unchecked required control fails it, so the
    // submit event never fires. A bare dispatched event would bypass validation and always fire.
    form.requestSubmit();
    parent.insertBefore(root, anchor);
    form.remove();
    return ran;
  });
  expect(ran, 'the submit handler does not run').toBe(false);
});

// ── keyboard — key by key ─────────────────────────────────────────────────────────────────────────────

test('input-checkbox keyboard Space toggles the checkbox @input-checkbox', async ({ page }) => {
  await openStory(page, BASE, REST, THEME);
  const c = control(page);
  await c.evaluate((el) => (el as HTMLInputElement).focus());
  expect(await checked(page), 'the focused box starts unchecked').toBe('false');
  await page.keyboard.press('Space');
  expect(await checked(page), 'Space toggles the checkbox').toBe('true');
});

// ── states — each declared state's visible difference ────────────────────────────────────────────────

test('input-checkbox state checked paints a visible difference @input-checkbox', async ({ page }) => {
  await openStory(page, BASE, REST, THEME);
  const icon = partOf(page, 'icon');
  const restingOpacity = await icon.evaluate((el) => parseFloat(getComputedStyle(el).opacity));
  const restingBox = await boxWidth(page);
  await drive(page, REST.id, { value: true });
  await expect(partOf(page, 'root'), 'the checked state is carried on the root').toHaveAttribute('data-state', /checked/);
  expect(await checked(page), 'the checked control announces itself').toBe('true');
  const paintedOpacity = await icon.evaluate((el) => parseFloat(getComputedStyle(el).opacity));
  expect(paintedOpacity, 'the tick is drawn in the checked frame').toBeGreaterThan(0.9);
  expect(paintedOpacity, 'the checked frame is visibly different from the resting frame').toBeGreaterThan(restingOpacity);
  expect(await boxWidth(page), 'the box does not change size between states').toBe(restingBox);
});

test('input-checkbox state mixed paints a visible difference @input-checkbox', async ({ page }) => {
  await openStory(page, BASE, REST, THEME);
  const icon = partOf(page, 'icon');
  const restingOpacity = await icon.evaluate((el) => parseFloat(getComputedStyle(el).opacity));
  await drive(page, REST.id, { value: true, indeterminate: true });
  await expect(partOf(page, 'root'), 'the mixed state is carried on the root').toHaveAttribute('data-state', /mixed/);
  expect(await checked(page), 'the mixed control announces mixed').toBe('mixed');
  const paintedOpacity = await icon.evaluate((el) => parseFloat(getComputedStyle(el).opacity));
  expect(paintedOpacity, 'the mixed glyph is drawn').toBeGreaterThan(0.9);
  expect(paintedOpacity, 'the mixed frame is visibly different from the resting frame').toBeGreaterThan(restingOpacity);
});

test('input-checkbox state disabled paints a visible difference @input-checkbox', async ({ page }) => {
  await openStory(page, BASE, REST, THEME);
  const rowOpacity = () => control(page).evaluate((el) => parseFloat(getComputedStyle(el.parentElement as HTMLElement).opacity));
  const resting = await rowOpacity();
  await drive(page, REST.id, { disabled: true });
  await expect(partOf(page, 'root'), 'the disabled state is carried on the root').toHaveAttribute('data-state', /disabled/);
  const painted = await rowOpacity();
  expect(painted, 'the disabled row dims to the disabled token').toBeCloseTo(await tokenNumber(page, 'opacity-disabled'), 2);
  expect(painted, 'the disabled frame is visibly different from the resting frame').toBeLessThan(resting);
});

test('input-checkbox state invalid paints a visible difference @input-checkbox', async ({ page }) => {
  await openStory(page, BASE, REST, THEME);
  const restingBorder = await boxBorder(page);
  await drive(page, REST.id, { required: true });
  await control(page).evaluate((el) => (el as HTMLInputElement).focus());
  await control(page).evaluate((el) => (el as HTMLInputElement).blur());
  await expect(partOf(page, 'root'), 'the invalid state is carried on the root').toHaveAttribute('data-state', /invalid/);
  expect(await control(page).getAttribute('aria-invalid'), 'the invalid control announces itself').toBe('true');
  const paintedBorder = await boxBorder(page);
  expect(paintedBorder, 'the invalid frame is visibly different from the resting frame').not.toBe(restingBorder);
});

test('input-checkbox state error paints a visible difference @input-checkbox', async ({ page }) => {
  await openStory(page, BASE, REST, THEME);
  const helper = partOf(page, 'helper');
  const restingInk = await helper.evaluate((el) => getComputedStyle(el).color);
  await drive(page, REST.id, { error: ERROR });
  await expect(partOf(page, 'root'), 'the error state is carried on the root').toHaveAttribute('data-state', /error/);
  const paintedInk = await helper.evaluate((el) => getComputedStyle(el).color);
  expect(paintedInk, 'the error state paints the error ink').toBe(await tokenValue(page, 'color-error', 'color'));
  expect(paintedInk, 'the error frame is visibly different from the resting helper ink').not.toBe(restingInk);
});

// ── stress fixtures that apply ───────────────────────────────────────────────────────────────────────

for (const [kind, raw] of Object.entries(stressArgs) as [string, Record<string, string>][]) {
  test(`input-checkbox stress ${kind} renders its label and helper in full @input-checkbox`, async ({ page }) => {
    await openStory(page, BASE, REST, THEME);
    await drive(page, REST.id, raw);
    expect(await labelText(page), `the ${kind} label renders in full`).toBe(raw.label);
    expect(await partOf(page, 'helper').textContent(), `the ${kind} helper renders in full`).toContain(raw.helper);
    const doc = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(doc, `the ${kind} frame never scrolls sideways`).toBeLessThanOrEqual(1);
  });
}
