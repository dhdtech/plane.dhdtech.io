// Author spec for the "input-radio-group" entry (§10). The generated input-radio-group.spec.ts carries the
// generic layers (frame, text, sizing, contrast, motion, gestures); THIS file adds what only the contract's
// prose can say -- each props[].effect, the keyboard map key by key, focus.entry, the declared states'
// visible difference and the stress fixtures that apply. Every title carries `@input-radio-group`, so
// `--grep @input-radio-group` selects exactly this file.
//
// Two facts about THIS component drive the shape below.
// (1) The control is a NATIVE `input[type=radio]`: its checked state is exposed to the accessibility tree by
//     the element itself, and no `aria-checked` attribute is written (measured: `getAttribute('aria-checked')`
//     is null on every control). The contract's `value` observe -- "carries aria-checked=true" -- is therefore
//     read off the control's native `checked` property, which is the same state a radio announces.
// (2) The group is UNCONTROLLED unless `value` is set: in the uncontrolled frame a key selection writes the
//     component's own inner state, so the keyboard tests drive keys with `value` unset; the `value`-effect and
//     the states that must be pinned are driven to a controlled value.
//
// Storybook has NO actions addon (`features.actions:false`), so a routed event is observed by installing the
// callback as an argument: `updateStoryArgs` is emitted on the preview channel IN-PAGE, so a function built
// here survives and fires when the component activates it.
import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { openStory, type Entry } from '../harness/story';
import { ERROR, stressArgs } from '../../input-radio-group/InputRadioGroup.fixtures';

const BASE = process.env.SB_URL ?? 'http://127.0.0.1:6006';
// The sweep runs one shared Storybook server behind many parallel workers; under that load a module fetch can
// time out and the canvas open empty, which is infra, not the component. Retry the transient open; every
// assertion below is exact, so a real defect still fails each try.
test.describe.configure({ retries: 3 });
const INDEX = JSON.parse(readFileSync(process.env.SB_INDEX ?? 'storybook-static/index.json', 'utf8'));
const contract = JSON.parse(readFileSync(new URL('../../contract.json', import.meta.url), 'utf8'));
const C = (contract as any).components.find((k: any) => k.id === 'input-radio-group');
const THEME = 'light';

const STORIES: Entry[] = (Object.values(INDEX.entries) as Entry[])
  .filter((e) => e.type === 'story' && e.title.endsWith('/InputRadioGroup'))
  .map((e) => ({ ...e, sizing: (C as any).sizing }));
const story = (name: string): Entry => {
  const e = STORIES.find((s) => s.name === name);
  if (!e) throw new Error(`the InputRadioGroup group has no "${name}" story`);
  return e;
};
// The resting frame: Geometry carries the Default args and its play only measures/selects the first option,
// so its inner state is a known `monthly` -- the base the uncontrolled keyboard tests start from.
const REST = story('Geometry');

const part = (name: string) => `[data-part="${name}"]`;
const parts = (page: Page, name: string) => page.locator(part(name));
const root = (page: Page) => parts(page, 'root').first();
const controls = (page: Page) => parts(page, 'control');
const items = (page: Page) => parts(page, 'item');
const control = (page: Page, i: number) => controls(page).nth(i);
const stateOf = (page: Page) => root(page).getAttribute('data-state');
/** The indices of the controls the browser currently reports as checked. */
const checkedIdx = (page: Page): Promise<number[]> => page.evaluate(() =>
  [...document.querySelectorAll<HTMLInputElement>('[data-part="control"]')].map((c, i) => (c.checked ? i : -1)).filter((i) => i >= 0));
/** The index of the control that holds the group's single roving tab stop (tabindex=0). */
const tabstopIdx = (page: Page): Promise<number[]> => page.evaluate(() =>
  [...document.querySelectorAll<HTMLInputElement>('[data-part="control"]')].map((c, i) => (c.tabIndex === 0 ? i : -1)).filter((i) => i >= 0));
const focusedIdx = (page: Page): Promise<number> => page.evaluate(() =>
  [...document.querySelectorAll<HTMLInputElement>('[data-part="control"]')].findIndex((c) => c === document.activeElement));
/** Every option's own word: the item's last span (the dot is `aria-hidden`, the pupil lives inside it). */
const labelsOf = (page: Page): Promise<string[]> => items(page).evaluateAll((els) =>
  els.map((e) => (e.querySelector(':scope > span:last-child')?.textContent ?? '').trim()));

/**
 * Drive args at runtime, merging the override into the story's OWN args IN-PAGE so the label/helper/options
 * are never dropped, and installing the named callbacks as in-page functions so an activation's routed event
 * is observable without the actions addon. Waits for the re-render before returning.
 */
async function drive(page: Page, storyId: string, overrides: Record<string, unknown>, handlers: string[] = []) {
  await page.evaluate(({ storyId, overrides, handlers }) => new Promise<void>((done) => {
    const w = window as any;
    w.__irgCalls = [];
    const p = w.__STORYBOOK_PREVIEW__;
    Promise.resolve((p.storyStoreValue ?? p.storyStore).loadStory({ storyId })).then((st: any) => {
      const next: Record<string, unknown> = { ...(st.initialArgs ?? {}), ...overrides };
      for (const h of handlers) next[h] = (...a: unknown[]) => w.__irgCalls.push({ name: h, args: a });
      const ch = w.__STORYBOOK_ADDONS_CHANNEL__;
      ch.once('storyRendered', () => requestAnimationFrame(() => { const R = (window as any).__STORYBOOK_PREVIEW__?.currentRender; const P = ['loading', 'beforeEach', 'rendering', 'playing', 'afterEach']; const w = () => { const ph = R?.phase; if (typeof ph === 'string' && !P.includes(ph)) done(); else setTimeout(w, 50); }; w(); }));
      ch.emit('updateStoryArgs', { storyId, updatedArgs: next });
    });
  }), { storyId, overrides, handlers });
}
const calls = (page: Page) => page.evaluate(() => (window as any).__irgCalls as { name: string; args: unknown[] }[]);
/** A token's own computed value, read off a fresh probe rather than a literal that drifts. */
const tokenValue = (page: Page, token: string, prop: 'color' | 'opacity') => page.evaluate(([token, prop]) => {
  const probe = document.createElement('span');
  probe.style.setProperty(prop === 'color' ? 'color' : 'opacity', `var(--${token})`);
  document.body.append(probe);
  const cs = getComputedStyle(probe);
  const v = prop === 'color' ? cs.color : Number(cs.opacity);
  probe.remove();
  return v;
}, [token, prop] as const);

// ── props[].effect — one exact expectation per declared effect ───────────────────────────────────────

test('input-radio-group prop name: every control in the group shares that name attribute @input-radio-group', async ({ page }) => {
  await openStory(page, BASE, REST, THEME);
  await drive(page, REST.id, { name: 'delivery-window' });
  const names = await controls(page).evaluateAll((els) => els.map((e) => e.getAttribute('name')));
  expect(names.length, 'the group renders its controls').toBeGreaterThan(0);
  expect([...new Set(names)], 'every control in the group shares the one name').toEqual(['delivery-window']);
});

test('input-radio-group prop options: each option renders one item part with one control @input-radio-group', async ({ page }) => {
  await openStory(page, BASE, REST, THEME);
  const opts = [
    { value: 'a', label: 'Alpha' },
    { value: 'b', label: 'Beta' },
    { value: 'c', label: 'Gamma' },
    { value: 'd', label: 'Delta' },
  ];
  await drive(page, REST.id, { options: opts });
  expect(await items(page).count(), 'one item part renders per option').toBe(opts.length);
  expect(await controls(page).count(), 'one control renders per option').toBe(opts.length);
});

test('input-radio-group prop value: the named control is checked and the roving tabindex lands on it @input-radio-group', async ({ page }) => {
  await openStory(page, BASE, REST, THEME);
  await drive(page, REST.id, { value: 'quarterly' });
  expect(await checkedIdx(page), 'the control the value names carries the checked state').toEqual([1]);
  expect(await tabstopIdx(page), 'the roving tabindex lands on it').toEqual([1]);
});

test('input-radio-group prop inline: the options lay across in a wrapping row instead of down a column @input-radio-group', async ({ page }) => {
  await openStory(page, BASE, REST, THEME);
  const container = () => items(page).first().locator('..');
  await drive(page, REST.id, { inline: false });
  expect(await container().evaluate((el) => getComputedStyle(el).flexDirection), 'inline=false lays the options down a column').toBe('column');
  await drive(page, REST.id, { inline: true });
  const across = await container().evaluate((el) => ({ dir: getComputedStyle(el).flexDirection, wrap: getComputedStyle(el).flexWrap }));
  expect(across.dir, 'inline=true lays the options across a row').toBe('row');
  expect(across.wrap, 'the row wraps when it runs out of room').toBe('wrap');
  await expect.poll(async () => {
    const tops = await items(page).evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().top)));
    return tops.length > 1 && tops[0] === tops[1];
  }, { timeout: 4000 }).toBe(true);
});

test('input-radio-group prop label: the group accessible name equals label @input-radio-group', async ({ page }) => {
  await openStory(page, BASE, REST, THEME);
  await drive(page, REST.id, { label: 'Delivery window' });
  expect(await root(page).getAttribute('aria-label'), 'the group is named by the label prop').toBe('Delivery window');
  await expect(page.getByRole('radiogroup', { name: 'Delivery window', exact: true }), 'the group accessible name equals label').toHaveCount(1);
});

test('input-radio-group prop helper: the helper part renders its text and aria-describedby points at it @input-radio-group', async ({ page }) => {
  await openStory(page, BASE, REST, THEME);
  await drive(page, REST.id, { helper: 'You can change this on the next invoice.' });
  const helper = parts(page, 'helper').first();
  expect(await helper.textContent(), 'the helper part renders the helper text').toContain('You can change this on the next invoice.');
  expect(await root(page).getAttribute('aria-describedby'), 'the group describes itself with the helper').toContain(await helper.getAttribute('id'));
});

test('input-radio-group prop error: aria-invalid=true and the helper renders the message in the error tone @input-radio-group', async ({ page }) => {
  await openStory(page, BASE, REST, THEME);
  await drive(page, REST.id, { error: ERROR });
  const helper = parts(page, 'helper').first();
  expect(await root(page).getAttribute('aria-invalid'), 'the group carries aria-invalid=true').toBe('true');
  expect(await helper.getAttribute('data-tone'), 'the helper renders in the error tone').toBe('error');
  expect(await helper.textContent(), 'the helper renders the error message').toContain(ERROR);
  expect(await helper.evaluate((el) => getComputedStyle(el).color), 'the error tone is the error token').toBe(await tokenValue(page, 'color-error', 'color'));
});

test('input-radio-group prop disabled: no control in the group is focusable and no onChange fires @input-radio-group', async ({ page }) => {
  await openStory(page, BASE, REST, THEME);
  await drive(page, REST.id, { disabled: true }, ['onChange']);
  expect(await controls(page).evaluateAll((els) => els.every((e) => (e as HTMLInputElement).disabled)), 'no control in the group is focusable').toBe(true);
  const took = await control(page, 0).evaluate((el) => { (el as HTMLInputElement).focus(); return document.activeElement === el; });
  expect(took, 'a disabled control refuses focus').toBe(false);
  await control(page, 0).evaluate((el) => (el as HTMLElement).click());
  expect((await calls(page)).map((c) => c.name), 'a disabled group fires no onChange').toEqual([]);
});

test('input-radio-group prop required: an unselected required group is invalid and the submit does not run @input-radio-group', async ({ page }) => {
  await openStory(page, BASE, REST, THEME);
  await drive(page, REST.id, { required: true, value: '' });
  const helper = parts(page, 'helper').first();
  await expect(root(page), 'an unselected required group carries aria-invalid=true').toHaveAttribute('aria-invalid', 'true');
  expect(await helper.textContent(), 'the required message renders').toContain('This field is required');
  const ran = await page.evaluate(() => {
    const el = document.querySelector('[data-part="root"]') as HTMLElement;
    const parent = el.parentElement as HTMLElement;
    const form = document.createElement('form');
    let ran = false;
    form.addEventListener('submit', (e) => { e.preventDefault(); ran = true; });
    parent.insertBefore(form, el);
    form.append(el);
    form.requestSubmit();
    parent.insertBefore(el, form);
    form.remove();
    return ran;
  });
  expect(ran, 'the submit handler does not run').toBe(false);
});

// ── keyboard — the contract's map, key by key ────────────────────────────────────────────────────────

test('input-radio-group keyboard ArrowDown moves to and selects the next option @input-radio-group', async ({ page }) => {
  await openStory(page, BASE, REST, THEME);
  await control(page, 0).click();
  await control(page, 0).focus();
  expect(await checkedIdx(page), 'the first option is selected before the key').toEqual([0]);
  await page.keyboard.press('ArrowDown');
  expect(await checkedIdx(page), 'ArrowDown selects the next option').toEqual([1]);
  expect(await focusedIdx(page), 'ArrowDown moves focus with the selection').toBe(1);
});

test('input-radio-group keyboard ArrowRight moves to and selects the next option @input-radio-group', async ({ page }) => {
  await openStory(page, BASE, REST, THEME);
  await control(page, 0).click();
  await control(page, 0).focus();
  expect(await checkedIdx(page), 'the first option is selected before the key').toEqual([0]);
  await page.keyboard.press('ArrowRight');
  expect(await checkedIdx(page), 'ArrowRight selects the next option').toEqual([1]);
  expect(await focusedIdx(page), 'ArrowRight moves focus with the selection').toBe(1);
});

test('input-radio-group keyboard ArrowUp moves to and selects the previous option @input-radio-group', async ({ page }) => {
  await openStory(page, BASE, REST, THEME);
  await control(page, 1).click();
  await control(page, 1).focus();
  expect(await checkedIdx(page), 'the second option is selected before the key').toEqual([1]);
  await page.keyboard.press('ArrowUp');
  expect(await checkedIdx(page), 'ArrowUp selects the previous option').toEqual([0]);
  expect(await focusedIdx(page), 'ArrowUp moves focus with the selection').toBe(0);
});

test('input-radio-group keyboard ArrowLeft moves to and selects the previous option @input-radio-group', async ({ page }) => {
  await openStory(page, BASE, REST, THEME);
  await control(page, 1).click();
  await control(page, 1).focus();
  expect(await checkedIdx(page), 'the second option is selected before the key').toEqual([1]);
  await page.keyboard.press('ArrowLeft');
  expect(await checkedIdx(page), 'ArrowLeft selects the previous option').toEqual([0]);
  expect(await focusedIdx(page), 'ArrowLeft moves focus with the selection').toBe(0);
});

test('input-radio-group keyboard Space selects the focused option @input-radio-group', async ({ page }) => {
  await openStory(page, BASE, REST, THEME);
  await control(page, 0).click();
  await control(page, 0).focus();
  await control(page, 2).focus();
  expect(await checkedIdx(page), 'the focused option is not yet the selected one').toEqual([0]);
  await page.keyboard.press('Space');
  expect(await checkedIdx(page), 'Space selects the focused option').toEqual([2]);
});

// ── focus — entry on the selected option, or the first when none is selected ──────────────────────────

test('input-radio-group focus.entry is the selected option, or the first option when none is selected @input-radio-group', async ({ page }) => {
  await openStory(page, BASE, REST, THEME);
  await drive(page, REST.id, { value: 'quarterly' });
  expect(await tabstopIdx(page), 'the selected option holds the group tab stop').toEqual([1]);
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await page.keyboard.press('Tab');
  expect(await focusedIdx(page), 'a Tab lands on the selected option').toBe(1);
  await drive(page, REST.id, { value: '__none__' });
  expect(await checkedIdx(page), 'no option matches the value, so none is selected').toEqual([]);
  expect(await tabstopIdx(page), 'the first option is the group tab stop when none is selected').toEqual([0]);
});
// focus.return is null in the contract, so there is nothing to assert on return.

// ── states — each declared state's visible difference ────────────────────────────────────────────────

test('input-radio-group state selected paints a visible difference @input-radio-group', async ({ page }) => {
  await openStory(page, BASE, REST, THEME);
  // The pupil is the dot's HOLE: drawn on the resting ring (opacity 1) and scaled to nothing on the selected
  // dot (opacity 0), whose fill is the whole signal. So the selected/unselected difference is read off it.
  const pupilOpacity = (i: number) =>
    items(page).nth(i).locator('span[aria-hidden="true"] > span').first().evaluate((el) => Number(getComputedStyle(el).opacity));
  await drive(page, REST.id, { value: 'quarterly' });
  expect(await stateOf(page), 'the selected state rides the root').toContain('selected');
  expect(await checkedIdx(page), 'the named option is checked').toEqual([1]);
  expect(await items(page).nth(1).getAttribute('data-state'), 'the item carries the selected state').toContain('selected');
  await expect.poll(() => pupilOpacity(1), { timeout: 4000 }).toBe(0);
  expect(await pupilOpacity(0), 'an unselected option still draws its resting pupil').toBe(1);
});

test('input-radio-group state disabled paints a visible difference @input-radio-group', async ({ page }) => {
  await openStory(page, BASE, REST, THEME);
  const rowOpacity = () => items(page).first().evaluate((el) => Number(getComputedStyle(el).opacity));
  const resting = await rowOpacity();
  await drive(page, REST.id, { disabled: true });
  expect(await stateOf(page), 'the disabled state rides the root').toContain('disabled');
  const painted = await rowOpacity();
  expect(painted, 'the disabled row dims to the disabled token').toBeCloseTo(await tokenValue(page, 'opacity-disabled', 'opacity'), 2);
  expect(painted, 'the disabled frame is visibly different from the resting frame').toBeLessThan(resting);
});

test('input-radio-group state invalid paints a visible difference @input-radio-group', async ({ page }) => {
  await openStory(page, BASE, REST, THEME);
  const helper = parts(page, 'helper').first();
  const restingInk = await helper.evaluate((el) => getComputedStyle(el).color);
  await drive(page, REST.id, { required: true, value: '' });
  expect(await stateOf(page), 'the invalid state rides the root').toContain('invalid');
  expect(await root(page).getAttribute('aria-invalid'), 'the group announces itself invalid').toBe('true');
  expect(await helper.getAttribute('data-tone'), 'the message moves to the error tone').toBe('error');
  expect(await helper.textContent(), 'the required message renders').toContain('This field is required');
  const paintedInk = await helper.evaluate((el) => getComputedStyle(el).color);
  expect(paintedInk, 'the invalid ink is the error token').toBe(await tokenValue(page, 'color-error', 'color'));
  expect(paintedInk, 'the invalid frame is visibly different from the resting helper ink').not.toBe(restingInk);
});

test('input-radio-group state error paints a visible difference @input-radio-group', async ({ page }) => {
  await openStory(page, BASE, REST, THEME);
  const helper = parts(page, 'helper').first();
  const restingInk = await helper.evaluate((el) => getComputedStyle(el).color);
  await drive(page, REST.id, { error: ERROR });
  expect(await stateOf(page), 'the error state rides the root').toContain('error');
  expect(await root(page).getAttribute('aria-invalid'), 'an errored group is invalid').toBe('true');
  expect(await helper.textContent(), 'the helper renders the message the page supplied').toContain(ERROR);
  const paintedInk = await helper.evaluate((el) => getComputedStyle(el).color);
  expect(paintedInk, 'the error state paints the error ink').toBe(await tokenValue(page, 'color-error', 'color'));
  expect(paintedInk, 'the error frame is visibly different from the resting helper ink').not.toBe(restingInk);
});

// ── stress fixtures that apply ───────────────────────────────────────────────────────────────────────

const options = (kind: keyof typeof stressArgs) => stressArgs[kind].options as Array<{ value: string; label: string }>;

test('input-radio-group stress options empty renders no item and keeps the frame @input-radio-group', async ({ page }) => {
  await openStory(page, BASE, REST, THEME);
  await drive(page, REST.id, { options: [] });
  expect(await root(page).count(), 'the frame still renders with no options').toBe(1);
  expect(await items(page).count(), 'no item renders when there are no options').toBe(0);
});

test('input-radio-group stress options one renders exactly one whole item @input-radio-group', async ({ page }) => {
  await openStory(page, BASE, REST, THEME);
  await drive(page, REST.id, { options: options('one') });
  expect(await items(page).count(), 'one option renders one item').toBe(1);
  expect(await labelsOf(page), 'the single item renders its whole label').toEqual(['Monthly']);
});

test('input-radio-group stress options many renders one whole item per option @input-radio-group', async ({ page }) => {
  await openStory(page, BASE, REST, THEME);
  const many = options('many');
  await drive(page, REST.id, { options: many, value: many[0]!.value });
  expect(await items(page).count(), 'one item renders per option').toBe(many.length);
  expect(await labelsOf(page), 'every option renders its whole label').toEqual(many.map((o) => o.label));
});

test('input-radio-group stress options long-text never cuts a label to make the row fit @input-radio-group', async ({ page }) => {
  await openStory(page, BASE, REST, THEME);
  const long = options('long-text');
  await drive(page, REST.id, { options: long, value: long[0]!.value });
  expect(await labelsOf(page), 'the long label renders in full').toEqual(long.map((o) => o.label));
  expect(await items(page).evaluateAll((els) =>
    els.map((e) => { const s = e.querySelector(':scope > span:last-child') as HTMLElement; return s.scrollWidth - s.clientWidth; })),
    'no option label is clipped or ellipsised to make the row fit').toEqual([0, 0]);
  expect(await root(page).evaluate((e) => e.scrollWidth - e.clientWidth), 'the group never becomes a horizontally scrolling strip').toBeLessThanOrEqual(1);
});

for (const kind of ['emoji', 'diacritics', 'rtl'] as const) {
  test(`input-radio-group stress options ${kind} renders each label in full @input-radio-group`, async ({ page }) => {
    await openStory(page, BASE, REST, THEME);
    const opts = options(kind);
    await drive(page, REST.id, { options: opts, value: opts[0]!.value });
    expect(await labelsOf(page), `the ${kind} labels render in full, never transliterated or cut`).toEqual(opts.map((o) => o.label));
  });
}
