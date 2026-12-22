// Author spec for the "input-slider" entry (§10). The generated input-slider.spec.ts carries the generic
// layers (frame, text, sizing, contrast, motion, gestures); THIS file adds what only the contract's prose
// can say -- each props[].effect, the keyboard map, the declared states' visible difference and the stress
// fixtures that apply. Every title carries `@input-slider`, so `--grep @input-slider` selects exactly this
// file.
//
// Three facts about THIS component drive the shape below. (1) The resting frame is `Geometry`: it carries
// the Default args and its play only MEASURES -- it never presses a key -- so the thumb is still at `min`
// when the author drives from here. `Default` is the wrong base: its play ends on `End`, leaving the thumb
// at 100. (2) A CONTROLLED slider (`value` handed in) never moves its own thumb on a key press -- it emits
// `onChange` and waits for the parent -- so a key is asserted against the EMITTED value (a controlled
// frame), and "the thumb position follows" is asserted against an UNCONTROLLED frame. (3) The thumb's
// wrapper is Radix's own span, positioned `left: calc(<percent>% ...)`; the contract's own step reads that
// style attr, so the position assertions below read the same attr off the real DOM.
//
// Storybook has NO actions addon (`features.actions:false`), so a routed event is observed by installing the
// callback as an argument: `updateStoryArgs` is emitted on the preview channel IN-PAGE, so a function built
// here survives and fires when the component emits it.
import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { openStory, type Entry } from '../harness/story';
import { stressArgs } from '../../input-slider/InputSlider.fixtures';

const BASE = process.env.SB_URL ?? 'http://127.0.0.1:6006';
const INDEX = JSON.parse(readFileSync(process.env.SB_INDEX ?? 'storybook-static/index.json', 'utf8'));
const contract = JSON.parse(readFileSync(new URL('../../contract.json', import.meta.url), 'utf8'));
const C = (contract as any).components.find((k: any) => k.id === 'input-slider');
const THEME = 'light';

const STORIES: Entry[] = (Object.values(INDEX.entries) as Entry[])
  .filter((e) => e.type === 'story' && e.title.endsWith('/InputSlider'))
  .map((e) => ({ ...e, sizing: (C as any).sizing }));
const story = (name: string): Entry => {
  const e = STORIES.find((s) => s.name === name);
  if (!e) throw new Error(`the InputSlider group has no "${name}" story`);
  return e;
};

const REST = story('Geometry');
const DISABLED = story('Disabled');
const INVALID = story('Invalid');
const ERROR = story('Error');
const RANGE = story('Range');

const part = (name: string) => `[data-part="${name}"]`;
const partOf = (page: Page, name: string) => page.locator(part(name)).first();
const partsOf = (page: Page, name: string) => page.locator(part(name));
const stateOf = (page: Page) => partOf(page, 'root').getAttribute('data-state');
/** The wrapper Radix positions the thumb with: `left: calc(<percent>% ...)` -- the contract's own read. */
const thumbTrackStyle = (thumb: ReturnType<Page['locator']>) => thumb.evaluate((el) => el.parentElement?.getAttribute('style') ?? '');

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
 * Drive args at runtime, installing the named callbacks as in-page functions so a routed event is observable
 * without the actions addon. A `value` of `undefined` hands the frame back to its uncontrolled self. Waits
 * for the re-render before returning.
 */
async function drive(page: Page, storyId: string, args: Record<string, unknown>, handlers: string[] = []) {
  await page.evaluate(({ storyId, args, handlers }) => new Promise<void>((done) => {
    const w = window as any;
    w.__slCalls = [];
    const next: Record<string, unknown> = { ...args };
    for (const h of handlers) next[h] = (...a: unknown[]) => w.__slCalls.push({ name: h, args: a });
    const ch = w.__STORYBOOK_ADDONS_CHANNEL__;
    ch.once('storyRendered', () => requestAnimationFrame(() => { const R = (window as any).__STORYBOOK_PREVIEW__?.currentRender; const P = ['loading', 'beforeEach', 'rendering', 'playing', 'afterEach']; const w = () => { const ph = R?.phase; if (typeof ph === 'string' && !P.includes(ph)) done(); else setTimeout(w, 50); }; w(); }));
    ch.emit('updateStoryArgs', { storyId, updatedArgs: next });
  }), { storyId, args, handlers });
}
const calls = (page: Page) => page.evaluate(() => (window as any).__slCalls as { name: string; args: unknown[] }[]);
/** The last value a routed `onChange` carried, or `undefined` when the callback never fired. */
const lastChange = async (page: Page): Promise<unknown> => {
  const fired = (await calls(page)).filter((c) => c.name === 'onChange');
  return fired.length ? fired[fired.length - 1]!.args[0] : undefined;
};

/** One key on the focused thumb of a CONTROLLED frame pinned at `value`, returning the value it emitted. */
async function keyStep(page: Page, key: string, value = 50): Promise<unknown> {
  await drive(page, REST.id, { min: 0, max: 100, step: 10, value, onChange: undefined }, ['onChange']);
  const thumb = partOf(page, 'thumb');
  await thumb.focus();
  await page.keyboard.press(key);
  await page.waitForTimeout(80);
  return lastChange(page);
}

// ── props[].effect — one exact expect per declared effect ────────────────────────────────────────────

test('input-slider prop value: an arrow key emits the next number/pair and the thumb position follows it @input-slider', async ({ page }) => {
  await openStory(page, BASE, REST, THEME);
  // A lone, uncontrolled thumb: the position FOLLOWS the emitted value.
  await drive(page, REST.id, { min: 0, max: 100, step: 10, value: undefined, onChange: undefined }, ['onChange']);
  const thumb = partOf(page, 'thumb');
  await thumb.focus();
  await page.keyboard.press('ArrowRight');
  await page.waitForTimeout(80);
  expect(await lastChange(page), 'onChange fires with the next number').toBe(10);
  expect(await thumb.getAttribute('aria-valuenow'), 'the thumb value follows it').toBe('10');
  expect(await thumbTrackStyle(thumb), 'the thumb position follows it (10% along the track)').toContain('calc(10%');
  // The ranged form emits the next PAIR (the lower end steps up by `step`).
  await drive(page, REST.id, { min: 0, max: 100, step: 10, value: [20, 80], onChange: undefined }, ['onChange']);
  const low = partsOf(page, 'thumb').first();
  await low.focus();
  await page.keyboard.press('ArrowRight');
  await page.waitForTimeout(80);
  expect(await lastChange(page), 'onChange fires with the next pair').toEqual([30, 80]);
});

test('input-slider prop min: aria-valuemin is 0 and the track start equals the thumb lowest position @input-slider', async ({ page }) => {
  await openStory(page, BASE, REST, THEME);
  await drive(page, REST.id, { min: 0, max: 100, step: 10, value: 0 });
  const thumb = partOf(page, 'thumb');
  expect(await thumb.getAttribute('aria-valuemin'), 'the control aria-valuemin is 0').toBe('0');
  expect(await thumbTrackStyle(thumb), 'the thumb lowest position is the track start (0%)').toContain('calc(0%');
  expect(await partOf(page, 'indicator').getAttribute('style'), 'the filled track begins at the start').toContain('left: 0%');
});

test('input-slider prop max: aria-valuemax is 100 and the track end equals the thumb highest position @input-slider', async ({ page }) => {
  await openStory(page, BASE, REST, THEME);
  await drive(page, REST.id, { min: 0, max: 100, step: 10, value: 100 });
  const thumb = partOf(page, 'thumb');
  expect(await thumb.getAttribute('aria-valuemax'), 'the control aria-valuemax is 100').toBe('100');
  expect(await thumbTrackStyle(thumb), 'the thumb highest position is the track end (100%)').toContain('calc(100%');
  expect(await partOf(page, 'indicator').getAttribute('style'), 'the filled track reaches the end').toContain('right: 0%');
});

test('input-slider prop step: each arrow-key press moves the value by 10 @input-slider', async ({ page }) => {
  await openStory(page, BASE, REST, THEME);
  expect((await keyStep(page, 'ArrowRight')) as number, 'ArrowRight moves the value up by one step').toBe(60);
  expect((await keyStep(page, 'ArrowLeft')) as number, 'ArrowLeft moves the value down by one step').toBe(40);
  expect((await keyStep(page, 'ArrowRight')) as number - 50, 'the arrow-key press moves the value by 10').toBe(10);
});

test('input-slider prop ticks: a tick renders at every step position on the track @input-slider', async ({ page }) => {
  await openStory(page, BASE, REST, THEME);
  await drive(page, REST.id, { min: 0, max: 100, step: 10, ticks: true });
  const on = (await partsOf(page, 'tick').evaluateAll((els) => els.map((e) => e.getAttribute('style') ?? '')));
  expect(on.length, 'a tick renders at every step position').toBeGreaterThanOrEqual(11);
  expect(on[0], 'a tick sits at the track start').toContain('left: 0%');
  expect(on[on.length - 1], 'a tick sits at the track end').toContain('left: 100%');
  expect(on.some((s) => s.includes('left: 50%')), 'a tick sits at the midpoint step').toBe(true);
  await drive(page, REST.id, { min: 0, max: 100, step: 10, ticks: false });
  expect(await partsOf(page, 'tick').count(), 'no tick renders when ticks is false').toBe(0);
});

test('input-slider prop labels: the min and max values render at the track ends @input-slider', async ({ page }) => {
  await openStory(page, BASE, REST, THEME);
  await drive(page, REST.id, { min: 0, max: 100, labels: true });
  const bounds = await partsOf(page, 'bound').allTextContents();
  expect(bounds.map((b) => b.trim()), 'the min and max render at the track ends').toEqual(['0', '100']);
  await drive(page, REST.id, { min: 0, max: 100, labels: false });
  expect(await partsOf(page, 'bound').count(), 'no bound renders when labels is false').toBe(0);
});

test('input-slider prop label: a lone thumb names itself from the label element, a range names each end @input-slider', async ({ page }) => {
  await openStory(page, BASE, REST, THEME);
  await drive(page, REST.id, { label: 'Budget' });
  const labelEl = partOf(page, 'label');
  const thumb = partOf(page, 'thumb');
  expect(await thumb.getAttribute('aria-labelledby'), 'a lone thumb takes its name from the label element').toBe(await labelEl.getAttribute('id'));
  expect(await labelEl.textContent(), 'the label element carries the label text').toContain('Budget');

  await openStory(page, BASE, RANGE, THEME);
  const thumbs = partsOf(page, 'thumb');
  expect(await thumbs.count(), 'the ranged form renders two thumbs').toBe(2);
  expect(await thumbs.nth(0).getAttribute('aria-labelledby'), 'a range cannot take both ends from one label').toBeNull();
  expect(await thumbs.nth(0).getAttribute('aria-label'), 'the lower end is named for its own end').toContain('Lower');
  expect(await thumbs.nth(1).getAttribute('aria-label'), 'the upper end is named for the other end').toContain('Upper');
});

test('input-slider prop helper: the helper part renders its text and aria-describedby points at it @input-slider', async ({ page }) => {
  await openStory(page, BASE, REST, THEME);
  await drive(page, REST.id, { helper: 'Between 0 and 100' });
  const helper = partOf(page, 'helper');
  expect(await helper.textContent(), 'the helper part renders its text').toContain('Between 0 and 100');
  expect((await partOf(page, 'control').getAttribute('aria-describedby')) ?? '', 'the control aria-describedby points at the helper').toContain((await helper.getAttribute('id')) ?? '');
});

test('input-slider prop error: aria-invalid=true and the helper renders the message in the error tone @input-slider', async ({ page }) => {
  await openStory(page, BASE, REST, THEME);
  await drive(page, REST.id, { error: 'Pick a budget' });
  const helper = partOf(page, 'helper');
  expect(await partOf(page, 'control').getAttribute('aria-invalid'), 'the control carries aria-invalid=true').toBe('true');
  expect(await helper.getAttribute('data-tone'), 'the helper renders in the error tone').toBe('error');
  expect(await helper.textContent(), 'the helper renders the message').toContain('Pick a budget');
});

test('input-slider prop success: the helper renders and announces it (no status part is declared) @input-slider', async ({ page }) => {
  await openStory(page, BASE, REST, THEME);
  await drive(page, REST.id, { success: 'Saved!' });
  const helper = partOf(page, 'helper');
  expect(await partsOf(page, 'status').count(), 'the entry declares no status part, so the helper carries it').toBe(0);
  expect(await helper.getAttribute('data-tone'), 'the helper renders in the success tone').toBe('success');
  expect(await helper.textContent(), 'the helper part renders the success message').toContain('Saved!');
  expect(await helper.locator('[role="status"]').count(), 'the success is announced by a live region').toBeGreaterThan(0);
  expect((await partOf(page, 'control').getAttribute('aria-describedby')) ?? '', 'the control describes itself with the helper while it shows').toContain((await helper.getAttribute('id')) ?? '');
});

test('input-slider prop disabled: the thumbs are not focusable and no onChange fires @input-slider', async ({ page }) => {
  await openStory(page, BASE, REST, THEME);
  await drive(page, REST.id, { disabled: true, min: 0, max: 100, step: 10, value: 50, onChange: undefined }, ['onChange']);
  const thumb = partOf(page, 'thumb');
  const took = await thumb.evaluate((el) => { (el as HTMLElement).focus(); return document.activeElement === el; });
  expect(took, 'a disabled thumb is not focusable').toBe(false);
  await page.keyboard.press('ArrowRight');
  await page.waitForTimeout(80);
  expect((await calls(page)).map((c) => c.name), 'a disabled slider emits no onChange').toEqual([]);
});

test('input-slider prop required: an empty value is invalid with the required message and the submit does not run @input-slider', async ({ page }) => {
  await openStory(page, BASE, REST, THEME);
  await drive(page, REST.id, { required: true, min: 0, max: 100, value: Number.NaN });
  expect(await partOf(page, 'control').getAttribute('aria-invalid'), 'an empty required slider is invalid').toBe('true');
  expect(await partOf(page, 'thumb').getAttribute('aria-invalid'), 'the focused thumb carries the invalid state').toBe('true');
  const helper = partOf(page, 'helper');
  expect(await helper.getAttribute('data-tone'), 'the required message renders in the error tone').toBe('error');
  expect(await helper.textContent(), 'the declared required message renders').toContain('This field is required');
  // The submit guard refuses the form while the slider is invalid, so a submit handler never runs.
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

for (const [key, expected] of [
  ['ArrowRight', 60], ['ArrowUp', 60], ['ArrowLeft', 40], ['ArrowDown', 40], ['Home', 0], ['End', 100],
] as [string, number][]) {
  test(`input-slider keyboard ${key} ${['Home', 'End'].includes(key) ? 'sets the focused thumb to ' + (key === 'Home' ? 'min' : 'max') : (expected > 50 ? 'increments' : 'decrements') + ' the focused thumb by step'} @input-slider`, async ({ page }) => {
    await openStory(page, BASE, REST, THEME);
    expect(await keyStep(page, key), `${key} lands the focused thumb on ${expected}`).toBe(expected);
  });
}

// ── states — each declared state's visible difference ────────────────────────────────────────────────

test('input-slider state disabled takes the thumb out of the tab order and paints the disabled knob @input-slider', async ({ page }) => {
  await openStory(page, BASE, DISABLED, THEME);
  const thumb = partOf(page, 'thumb');
  const knob = thumb.locator('[aria-hidden="true"]').first();
  expect(await stateOf(page), 'the disabled state is carried').toContain('disabled');
  expect(await knob.evaluate((el) => getComputedStyle(el).backgroundColor), 'the disabled knob paints the pressed surface token').toBe(await tokenValue(page, 'color-surface-pressed', 'backgroundColor'));
  expect(await thumb.evaluate((el) => el.tabIndex), 'a disabled thumb is out of the tab order').toBe(-1);
});

test('input-slider state invalid paints the error track for a required slider with no value @input-slider', async ({ page }) => {
  await openStory(page, BASE, INVALID, THEME);
  expect(await stateOf(page), 'the invalid state is carried').toContain('invalid');
  expect(await partOf(page, 'thumb').getAttribute('aria-invalid'), 'the invalid state reaches the thumb').toBe('true');
  expect(await partOf(page, 'helper').getAttribute('data-tone'), 'the invalid state renders the message in the error tone').toBe('error');
  expect(await partOf(page, 'indicator').evaluate((el) => getComputedStyle(el).backgroundColor), 'the invalid track paints the error token').toBe(await tokenValue(page, 'color-error', 'backgroundColor'));
});

test('input-slider state error paints the consumer message and the error track @input-slider', async ({ page }) => {
  await openStory(page, BASE, ERROR, THEME);
  expect(await stateOf(page), 'the error state is carried').toContain('error');
  expect(await partOf(page, 'helper').getAttribute('data-tone'), 'the error message renders in the error tone').toBe('error');
  expect(await partOf(page, 'helper').textContent(), 'the consumer message is the visible difference').toContain('Pick a completion between 0 and 100.');
  expect(await partOf(page, 'indicator').evaluate((el) => getComputedStyle(el).backgroundColor), 'the errored track paints the error token').toBe(await tokenValue(page, 'color-error', 'backgroundColor'));
});

test('input-slider state active holds while the pointer is down and shows the readout @input-slider', async ({ page }) => {
  await openStory(page, BASE, REST, THEME);
  await drive(page, REST.id, { min: 0, max: 100, step: 10, value: 50 });
  expect((await stateOf(page)) ?? '', 'the resting frame carries no active state').not.toContain('active');
  expect(await partOf(page, 'value').getAttribute('hidden'), 'the readout is away at rest').not.toBeNull();
  const control = partOf(page, 'control');
  const bb = (await control.boundingBox())!;
  await page.mouse.move(bb.x + bb.width / 2, bb.y + bb.height / 2);
  await page.mouse.down();
  await page.waitForTimeout(80);
  expect(await stateOf(page), 'a held pointer puts the slider in its active state').toContain('active');
  expect(await partOf(page, 'value').getAttribute('hidden'), 'the readout shows while the thumb is held').toBeNull();
  await page.mouse.up();
  await page.waitForTimeout(80);
  expect((await stateOf(page)) ?? '', 'releasing the pointer leaves the active state').not.toContain('active');
});

// ── stress fixtures that apply ───────────────────────────────────────────────────────────────────────

for (const [kind, raw] of Object.entries(stressArgs) as [string, Record<string, string>][]) {
  test(`input-slider stress ${kind} renders its label and helper in full @input-slider`, async ({ page }) => {
    await openStory(page, BASE, REST, THEME);
    await drive(page, REST.id, raw);
    expect(await partOf(page, 'label').textContent(), `the ${kind} label renders in full`).toContain(raw.label);
    const helper = partOf(page, 'helper');
    expect(await helper.getAttribute('hidden'), `the ${kind} helper stays shown`).toBeNull();
    expect(await helper.textContent(), `the ${kind} helper renders in full`).toContain(raw.helper);
  });
}
