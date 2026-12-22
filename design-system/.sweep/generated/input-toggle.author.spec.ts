// Author spec for the "input-toggle" entry (§10). The generated input-toggle.spec.ts carries the generic
// layers (frame, text, sizing, contrast, motion, gestures); THIS file adds what only the contract's prose
// can say — each props[].effect, the keyboard map, the declared states' visible difference and the stress
// fixtures that apply. Every title carries `@input-toggle`, so `--grep @input-toggle` selects exactly this
// file.
//
// Three facts about THIS component drive the shape below. (1) The control is a `button[role=switch]`, so
// `aria-checked` is the announced state and `aria-busy` (from the Button primitive's `loading`) is the busy
// one — both are read off the control, never a `checked` attribute. (2) The composed label yields its own
// `indicator` slot to the switch, so `[data-part="indicator"]` is the busy spinner and its box is reserved
// in every frame (`invisible`, not `display:none`) — the loading frame is a VISIBILITY change, never a
// reflow. (3) The resting frame is `Geometry`: `Default`'s play clicks the switch and leaves it checked, so
// it is the wrong base for a toggle assertion. Geometry only MEASURES and leaves the switch off.
//
// Storybook has NO actions addon (`features.actions:false`), so a routed event is observed by installing
// the callback as an argument: `updateStoryArgs` is emitted on the preview channel IN-PAGE, so a function
// built here survives and fires when the component activates it.
import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { openStory, type Entry } from '../harness/story';
import { stateArgs, stressArgs, LABEL, HELPER, ERROR, SUCCESS } from '../../input-toggle/InputToggle.fixtures';
import { defaultMessage } from '../../messages';

const BASE = process.env.SB_URL ?? 'http://127.0.0.1:6006';
// The sweep runs one shared Storybook server behind many parallel workers; under that load a module fetch
// can time out and the canvas open empty, which is infra, not the component. Retry the transient open;
// every assertion below is exact, so a real defect still fails each try.
test.describe.configure({ retries: 3 });
const INDEX = JSON.parse(readFileSync(process.env.SB_INDEX ?? 'storybook-static/index.json', 'utf8'));
const contract = JSON.parse(readFileSync(new URL('../../contract.json', import.meta.url), 'utf8'));
const C = (contract as any).components.find((k: any) => k.id === 'input-toggle');
const THEME = 'light';

const STORIES: Entry[] = (Object.values(INDEX.entries) as Entry[])
  .filter((e) => e.type === 'story' && e.title.endsWith('/InputToggle'))
  .map((e) => ({ ...e, sizing: (C as any).sizing }));
const story = (name: string): Entry => {
  const e = STORIES.find((s) => s.name === name);
  if (!e) throw new Error(`the InputToggle group has no "${name}" story`);
  return e;
};

const REST = story('Geometry');

const part = (name: string) => `[data-part="${name}"]`;
const partOf = (page: Page, name: string) => page.locator(part(name)).first();
const control = (page: Page) => partOf(page, 'control');
const checked = (page: Page) => control(page).getAttribute('aria-checked');
/** The drawn track is the control's own span that carries `aria-hidden` and NO part name: the `indicator`
 *  slot is a sibling PART and the control's word span is not `aria-hidden`. */
const track = (page: Page) => control(page).locator('> span[aria-hidden="true"]:not([data-part])');
const knob = (page: Page) => track(page).locator('> span');
/** The On/Off word is the control's first part-less, not-hidden span. */
const word = (page: Page) => control(page).locator('> span:not([data-part]):not([aria-hidden="true"])').first();
/** The switch's OWN indicator, scoped to the control — the composed label yields the part name to it, so
 *  the spinner is the only one under the control. */
const indicator = (page: Page) => control(page).locator(part('indicator')).first();
const choice = (page: Page) => partOf(page, 'choice');
/** The label part's readable text — the `choice` span the copy lives in, never a required marker. */
const labelText = (page: Page) => choice(page).evaluate((el) => (el.textContent ?? '').trim());
const wordText = (page: Page) => word(page).evaluate((el) => (el.textContent ?? '').trim());
const trackFill = (page: Page) =>
  track(page).evaluate((el) => {
    const cs = getComputedStyle(el);
    return `${cs.backgroundColor}|${cs.borderTopColor}`;
  });
const knobLeft = (page: Page) => knob(page).evaluate((el) => el.getBoundingClientRect().left);
const controlOpacity = (page: Page) => control(page).evaluate((el) => parseFloat(getComputedStyle(el).opacity));
const indicatorVisibility = (page: Page) => indicator(page).evaluate((el) => getComputedStyle(el).visibility);
const helperTone = (page: Page) => partOf(page, 'helper').getAttribute('data-tone');
const helperInk = (page: Page) => partOf(page, 'helper').evaluate((el) => getComputedStyle(el).color);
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
    w.__itgCalls = [];
    const p = w.__STORYBOOK_PREVIEW__;
    Promise.resolve((p.storyStoreValue ?? p.storyStore).loadStory({ storyId })).then((st: any) => {
      const next: Record<string, unknown> = { ...(st.initialArgs ?? {}), ...overrides };
      for (const h of handlers) next[h] = (...a: unknown[]) => w.__itgCalls.push({ name: h, args: a });
      const ch = w.__STORYBOOK_ADDONS_CHANNEL__;
      ch.once('storyRendered', () => requestAnimationFrame(() => { const R = (window as any).__STORYBOOK_PREVIEW__?.currentRender; const P = ['loading', 'beforeEach', 'rendering', 'playing', 'afterEach']; const w = () => { const ph = R?.phase; if (typeof ph === 'string' && !P.includes(ph)) done(); else setTimeout(w, 50); }; w(); }));
      ch.emit('updateStoryArgs', { storyId, updatedArgs: next });
    });
  }), { storyId, overrides, handlers });
}
const calls = (page: Page) => page.evaluate(() => (window as any).__itgCalls as { name: string; args: unknown[] }[]);

// ── props[].effect — one exact expect per declared effect ────────────────────────────────────────────

test('input-toggle prop value: toggling the control fires onChange with the next boolean and aria-checked follows it @input-toggle', async ({ page }) => {
  await openStory(page, BASE, REST, THEME);
  await drive(page, REST.id, {}, ['onChange']);
  const c = control(page);
  expect(await checked(page), 'the resting switch is off').toBe('false');
  await c.click();
  expect(await checked(page), 'aria-checked follows the first toggle').toBe('true');
  await c.click();
  expect(await checked(page), 'aria-checked follows the second toggle').toBe('false');
  const emitted = (await calls(page)).filter((x) => x.name === 'onChange').map((x) => x.args[0]);
  expect(emitted, 'onChange fires with the next boolean on each toggle').toEqual([true, false]);
});

test('input-toggle prop loading: loading=true renders the indicator, sets aria-busy=true and the control does not toggle @input-toggle', async ({ page }) => {
  await openStory(page, BASE, REST, THEME);
  expect(await indicatorVisibility(page), 'the indicator box is reserved but unpainted at rest').toBe('hidden');
  await drive(page, REST.id, { loading: true }, ['onChange']);
  const ind = indicator(page);
  expect(await indicatorVisibility(page), 'the indicator renders while busy').toBe('visible');
  expect(await ind.evaluate((el) => el.getBoundingClientRect().width), 'the rendered indicator has a box').toBeGreaterThan(0);
  expect(await control(page).getAttribute('aria-busy'), 'a busy switch announces itself').toBe('true');
  expect(await control(page).evaluate((el) => (el as HTMLButtonElement).disabled), 'a busy switch is not activatable').toBe(true);
  expect(await checked(page), 'the still-off switch stays off under the busy frame').toBe('false');
  await control(page).evaluate((el) => (el as HTMLElement).click());
  expect(await checked(page), 'a busy switch does not toggle').toBe('false');
  expect((await calls(page)).filter((x) => x.name === 'onChange'), 'a busy switch emits no change').toEqual([]);
});

test('input-toggle prop label: the label part renders its text and the control is named by it @input-toggle', async ({ page }) => {
  await openStory(page, BASE, REST, THEME);
  const label = partOf(page, 'label');
  expect(await labelText(page), 'the label part renders its text').toBe(LABEL);
  expect(await label.getAttribute('for'), 'the label element points at the control by for/id').toBe(await control(page).getAttribute('id'));
  expect(await control(page).getAttribute('aria-label'), 'the control is named by the label prop').toBe(LABEL);
});

test('input-toggle prop helper: the helper part renders its text and the control describes itself with it @input-toggle', async ({ page }) => {
  await openStory(page, BASE, REST, THEME);
  const helper = partOf(page, 'helper');
  expect(await helper.textContent(), 'the helper part renders the helper text').toContain(HELPER);
  expect(await control(page).getAttribute('aria-describedby'), 'the control describes itself with the helper').toContain(await helper.getAttribute('id'));
});

test('input-toggle prop error: aria-invalid=true and the helper renders the message in the error tone @input-toggle', async ({ page }) => {
  await openStory(page, BASE, REST, THEME);
  await drive(page, REST.id, { error: ERROR });
  const helper = partOf(page, 'helper');
  expect(await control(page).getAttribute('aria-invalid'), 'the control carries aria-invalid=true').toBe('true');
  expect(await helperTone(page), 'the helper renders in the error tone').toBe('error');
  expect(await helper.textContent(), 'the helper renders the error message').toContain(ERROR);
  expect(await helperInk(page), 'the error tone is the error token').toBe(await tokenValue(page, 'color-error', 'color'));
});

test('input-toggle prop success: the status part renders and announces it, and the control describes itself with it @input-toggle', async ({ page }) => {
  await openStory(page, BASE, REST, THEME);
  await drive(page, REST.id, { success: SUCCESS });
  const status = partOf(page, 'status');
  expect(await status.evaluate((el) => (el as HTMLElement).hidden), 'the success line is shown').toBe(false);
  expect(await status.textContent(), 'the status part renders the success message').toContain(SUCCESS);
  expect(await status.getAttribute('role'), 'the success is announced by a live region').toBe('status');
  expect(await status.getAttribute('aria-live'), 'the announcement is polite').toBe('polite');
  expect(await control(page).getAttribute('aria-describedby'), 'the control describes itself with the status while it shows').toContain(await status.getAttribute('id'));
});

test('input-toggle prop disabled: the control is not focusable and emits no onChange @input-toggle', async ({ page }) => {
  await openStory(page, BASE, REST, THEME);
  await drive(page, REST.id, { disabled: true }, ['onChange']);
  const c = control(page);
  expect(await c.evaluate((el) => (el as HTMLButtonElement).disabled), 'a disabled control is disabled').toBe(true);
  const took = await c.evaluate((el) => { (el as HTMLElement).focus(); return document.activeElement === el; });
  expect(took, 'a disabled control refuses focus').toBe(false);
  await c.evaluate((el) => (el as HTMLElement).click());
  expect((await calls(page)).map((x) => x.name), 'a disabled control emits no change').toEqual([]);
});

test('input-toggle prop required: a required switch left off is aria-invalid with its message and the submit does not run @input-toggle', async ({ page }) => {
  await openStory(page, BASE, REST, THEME);
  await drive(page, REST.id, { required: true });
  const c = control(page);
  const helper = partOf(page, 'helper');
  expect(await c.getAttribute('aria-invalid'), 'a required switch left off is invalid').toBe('true');
  expect(await helperTone(page), 'the required message renders in the error tone').toBe('error');
  expect(await helper.textContent(), 'the required message is the declared copy').toContain(defaultMessage('input-toggle', 'required'));
  const ran = await page.evaluate(() => {
    const rootEl = document.querySelector('[data-part="root"]') as HTMLElement;
    const parent = rootEl.parentElement as HTMLElement;
    const anchor = rootEl.nextSibling;
    const form = document.createElement('form');
    let ran = false;
    form.addEventListener('submit', (event) => { event.preventDefault(); ran = true; });
    parent.insertBefore(form, rootEl);
    form.append(rootEl);
    form.requestSubmit();
    parent.insertBefore(rootEl, anchor);
    form.remove();
    return ran;
  });
  expect(ran, 'the submit handler does not run').toBe(false);
});

// ── keyboard — key by key ─────────────────────────────────────────────────────────────────────────────

test('input-toggle keyboard Space toggles the switch @input-toggle', async ({ page }) => {
  await openStory(page, BASE, REST, THEME);
  const c = control(page);
  await c.focus();
  expect(await checked(page), 'the focused switch starts off').toBe('false');
  await page.keyboard.press('Space');
  expect(await checked(page), 'Space toggles the switch').toBe('true');
});

test('input-toggle keyboard Enter toggles the switch @input-toggle', async ({ page }) => {
  await openStory(page, BASE, REST, THEME);
  const c = control(page);
  await c.focus();
  expect(await checked(page), 'the focused switch starts off').toBe('false');
  await page.keyboard.press('Enter');
  expect(await checked(page), 'Enter toggles the switch').toBe('true');
});

// The contract declares no focus entry or return (`focus.entry`/`focus.return` are both null), so there is
// nothing to assert here — the switch is reached by the page's own tab order and returns nowhere.

// ── states — each declared state's visible difference ────────────────────────────────────────────────

test('input-toggle state checked paints a visible difference @input-toggle', async ({ page }) => {
  await openStory(page, BASE, REST, THEME);
  const restingFill = await trackFill(page);
  const restingLeft = await knobLeft(page);
  expect(await wordText(page), 'the resting switch reads its off word').toBe(defaultMessage('input-toggle', 'off'));
  await drive(page, REST.id, { value: true });
  await expect(partOf(page, 'root'), 'the checked state is carried on the root').toHaveAttribute('data-state', /checked/);
  expect(await checked(page), 'the checked switch announces itself').toBe('true');
  expect(await wordText(page), 'the checked switch reads its on word').toBe(defaultMessage('input-toggle', 'on'));
  expect(await trackFill(page), 'the checked track paints differently from the resting track').not.toBe(restingFill);
  expect(await knobLeft(page), 'the knob rides to the other end of the track').toBeGreaterThan(restingLeft);
});

test('input-toggle state disabled paints a visible difference @input-toggle', async ({ page }) => {
  await openStory(page, BASE, REST, THEME);
  const resting = await controlOpacity(page);
  await drive(page, REST.id, { disabled: true });
  await expect(partOf(page, 'root'), 'the disabled state is carried on the root').toHaveAttribute('data-state', /disabled/);
  const painted = await controlOpacity(page);
  expect(painted, 'the disabled control dims to the disabled token').toBeCloseTo(await tokenNumber(page, 'opacity-disabled'), 2);
  expect(painted, 'the disabled frame is visibly different from the resting frame').toBeLessThan(resting);
});

test('input-toggle state loading paints a visible difference @input-toggle', async ({ page }) => {
  await openStory(page, BASE, REST, THEME);
  const resting = await indicatorVisibility(page);
  await drive(page, REST.id, { loading: true });
  await expect(partOf(page, 'root'), 'the loading state is carried on the root').toHaveAttribute('data-state', /loading/);
  const painted = await indicatorVisibility(page);
  expect(painted, 'the busy indicator is drawn').toBe('visible');
  expect(painted, 'the loading frame is visibly different from the resting frame').not.toBe(resting);
});

test('input-toggle state invalid paints a visible difference @input-toggle', async ({ page }) => {
  await openStory(page, BASE, REST, THEME);
  const restingInk = await helperInk(page);
  expect(await helperTone(page), 'the resting helper is the plain helper tone').toBe('helper');
  await drive(page, REST.id, { required: true });
  await expect(partOf(page, 'root'), 'the invalid state is carried on the root').toHaveAttribute('data-state', /invalid/);
  expect(await control(page).getAttribute('aria-invalid'), 'the invalid control announces itself').toBe('true');
  const paintedInk = await helperInk(page);
  expect(await helperTone(page), 'the invalid message turns the helper to the error tone').toBe('error');
  expect(paintedInk, 'the invalid frame is visibly different from the resting helper ink').not.toBe(restingInk);
  expect(paintedInk, 'the invalid ink is the error token').toBe(await tokenValue(page, 'color-error', 'color'));
});

test('input-toggle state error paints a visible difference @input-toggle', async ({ page }) => {
  await openStory(page, BASE, REST, THEME);
  const helper = partOf(page, 'helper');
  const restingInk = await helperInk(page);
  await drive(page, REST.id, { error: ERROR });
  await expect(partOf(page, 'root'), 'the error state is carried on the root').toHaveAttribute('data-state', /error/);
  expect(await helper.textContent(), 'the helper renders the page-supplied message').toContain(ERROR);
  expect(await helperTone(page), 'the error state paints the helper in the error tone').toBe('error');
  const paintedInk = await helperInk(page);
  expect(paintedInk, 'the error state paints the error ink').toBe(await tokenValue(page, 'color-error', 'color'));
  expect(paintedInk, 'the error frame is visibly different from the resting helper ink').not.toBe(restingInk);
});

// ── stress fixtures that apply ───────────────────────────────────────────────────────────────────────

for (const [kind, raw] of Object.entries(stressArgs) as [string, Record<string, string>][]) {
  test(`input-toggle stress ${kind} renders its label and helper in full @input-toggle`, async ({ page }) => {
    await openStory(page, BASE, REST, THEME);
    await drive(page, REST.id, raw);
    expect(await labelText(page), `the ${kind} label renders in full`).toBe(raw.label);
    expect(await partOf(page, 'helper').textContent(), `the ${kind} helper renders in full`).toContain(raw.helper);
    const doc = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(doc, `the ${kind} frame never scrolls sideways`).toBeLessThanOrEqual(1);
  });
}
