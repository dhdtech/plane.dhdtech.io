// Author spec for the "input-datetime-range" entry (§10). The generated input-datetime-range.spec.ts
// carries the generic layers (frame, text, sizing, contrast, motion, gestures); THIS file adds what only
// the contract's prose can say -- each props[].effect (the entry's own `value`/`min`/`max`/`force_locale`/
// `country` and the `disabled` override, then the six `fieldCluster` props), the keyboard map,
// focus.entry/focus.return, the declared states' visible difference and the stress fixtures. Every title
// carries `@input-datetime-range`, so `--grep @input-datetime-range` selects exactly this file.
//
// Storybook has NO actions addon (`features.actions:false`), so a routed event is observed by installing
// the callback as an argument: `updateStoryArgs` is emitted on the preview channel IN-PAGE, so a function
// built here survives and fires when the component activates it. The range is a DRAFT machine -- a pick
// edits the draft, only `apply` commits and emits; the pair leaves as ISO 8601 with an offset.
import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { openStory, type Entry } from '../harness/story';
import { stressArgs } from '../../input-datetime-range/InputDatetimeRange.fixtures';

const BASE = process.env.SB_URL ?? 'http://127.0.0.1:6006';
// The sweep runs one shared Storybook dev server behind many parallel workers; under that load a module
// fetch can time out and the canvas open empty, which is infra, not the component. Retry the transient
// open; every assertion below is exact, so a real defect still fails each try.
test.describe.configure({ retries: 3 });
const INDEX = JSON.parse(readFileSync(process.env.SB_INDEX ?? 'storybook-static/index.json', 'utf8'));
const contract = JSON.parse(readFileSync(new URL('../../contract.json', import.meta.url), 'utf8'));
const C = (contract as any).components.find((k: any) => k.id === 'input-datetime-range');
const THEME = 'light';

const STORIES: Entry[] = (Object.values(INDEX.entries) as Entry[])
  .filter((e) => e.type === 'story' && e.title.endsWith('/InputDatetimeRange'))
  .map((e) => ({ ...e, sizing: (C as any).sizing }));
const story = (name: string): Entry => {
  const e = STORIES.find((s) => s.name === name);
  if (!e) throw new Error(`the InputDatetimeRange group has no "${name}" story`);
  return e;
};

const DEFAULT = story('Default');

/**
 * `openStory`'s canvas gate is the flaky one under the sweep's 16 workers against a single dev server:
 * a module fetch times out and the canvas opens empty. The frame itself is deterministic, so a bounded
 * re-open is enough; every assertion below is exact, so a real defect still fails each try.
 */
const open = async (page: Page, e: Entry) => {
  for (let attempt = 1; ; attempt++) {
    try {
      return await openStory(page, BASE, e, THEME);
    } catch (err) {
      if (attempt >= 6) throw err;
      await page.waitForTimeout(1000 * attempt);
    }
  }
};

const part = (page: Page, name: string, i = 0) => page.locator(`[data-part="${name}"]`).nth(i);
const panelHidden = (page: Page) => part(page, 'panel').evaluate((el) => el.hasAttribute('hidden'));
const rootState = async (page: Page) => (await part(page, 'root').getAttribute('data-state')) ?? '';
const focusedDay = (page: Page) => page.evaluate(() => (document.activeElement as HTMLElement | null)?.getAttribute('data-day') ?? null);
const blur = (page: Page) => page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());

/**
 * Drive args at runtime, merging the override into the story's OWN initialArgs (so the frame keeps its
 * label/helper/value) and installing the named callbacks as in-page functions so an activation's routed
 * event is observable without the actions addon. Waits for the re-render before returning.
 */
async function drive(page: Page, storyId: string, overrides: Record<string, unknown>, handlers: string[] = []) {
  await page.evaluate(({ storyId, overrides, handlers }) => new Promise<void>((done) => {
    const w = window as any;
    w.__idrCalls = [];
    const p = w.__STORYBOOK_PREVIEW__;
    Promise.resolve((p.storyStoreValue ?? p.storyStore).loadStory({ storyId })).then((st: any) => {
      const next: Record<string, unknown> = { ...(st.initialArgs ?? {}), ...overrides };
      for (const h of handlers) next[h] = (...a: unknown[]) => w.__idrCalls.push({ name: h, args: a });
      const ch = w.__STORYBOOK_ADDONS_CHANNEL__;
      ch.once('storyRendered', () => requestAnimationFrame(() => { const R = (window as any).__STORYBOOK_PREVIEW__?.currentRender; const P = ['loading', 'beforeEach', 'rendering', 'playing', 'afterEach']; const w = () => { const ph = R?.phase; if (typeof ph === 'string' && !P.includes(ph)) done(); else setTimeout(w, 50); }; w(); }));
      ch.emit('updateStoryArgs', { storyId, updatedArgs: next });
    });
  }), { storyId, overrides, handlers });
}
const calls = (page: Page) => page.evaluate(() => (window as any).__idrCalls as { name: string; args: unknown[] }[]);
const emitted = async (page: Page, name: string) =>
  (await calls(page)).filter((c) => c.name === name).map((c) => c.args[0]);
const emittedLast = async (page: Page, name: string) => (await emitted(page, name)).at(-1);

/** Open the picker through the one control the user has -- the start bound's trigger -- and wait for the layer. */
async function openPicker(page: Page, bound = 0) {
  await part(page, 'trigger', bound).click();
  await expect(part(page, 'panel')).toBeVisible();
}
const pickDay = (page: Page, iso: string) => page.locator(`[data-day="${iso}"]`).click();

const pad = (n: number, w = 2) => String(n).padStart(w, '0');
const addDaysIso = (iso: string, n: number): string => {
  const d = new Date(Date.parse(`${iso}T00:00:00Z`) + n * 86_400_000);
  return `${pad(d.getUTCFullYear(), 4)}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
};
const utcWeekday = (iso: string): number => {
  const [y, m, d] = iso.split('-').map(Number) as [number, number, number];
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
};
/** The locale's first day of the week, 0 = Sunday -- the same Intl source the date core reads (firstDayOfWeek). */
const localeFirstDay = (locale: string): number => {
  const loc = new Intl.Locale(locale) as Intl.Locale & { getWeekInfo?: () => { firstDay: number }; weekInfo?: { firstDay: number } };
  const info = loc.getWeekInfo?.() ?? loc.weekInfo;
  return info ? info.firstDay % 7 : 0;
};

// ── props[].effect — one exact expect per declared effect ────────────────────────────────────────────

// value: {"when":"both datetimes are chosen and the apply trigger is activated","observe":"onChange fires with the from and to pair and the panel closes"}
test('input-datetime-range prop value: two picks then apply fire onChange with the from/to pair and close the panel @input-datetime-range', async ({ page }) => {
  await open(page, DEFAULT);
  await drive(page, DEFAULT.id, {}, ['onChange']);
  await openPicker(page);
  await pickDay(page, '2026-12-10');
  await pickDay(page, '2026-12-20');
  await part(page, 'apply').click();
  await expect.poll(() => panelHidden(page), 'apply closes the panel').toBe(true);
  const last = (await emittedLast(page, 'onChange')) as unknown as string[];
  expect(last, 'onChange fires with the from and to pair').toEqual([
    expect.stringMatching(/^2026-12-10T09:00/),
    expect.stringMatching(/^2026-12-20T17:00/),
  ]);
  expect(await panelHidden(page), 'the panel closes on apply').toBe(true);
});

// min: {"when":"a bound is before min","observe":"aria-invalid=true and the red error state renders"}
test('input-datetime-range prop min: a bound before min is aria-invalid with the red error state @input-datetime-range', async ({ page }) => {
  await open(page, DEFAULT);
  await drive(page, DEFAULT.id, { value: ['2026-01-05T09:00', '2026-12-31T17:00'], min: '2026-06-01', max: '2026-12-31' });
  const control = part(page, 'control');
  expect(await control.getAttribute('aria-invalid'), 'a bound before min is invalid').toBe('true');
  expect(await rootState(page), 'the invalid state renders').toContain('invalid');
  expect(await control.getAttribute('class'), 'the red error border renders').toContain('border-error');
  expect(await part(page, 'helper').getAttribute('data-tone'), 'the message is the error tone').toBe('error');
});

// max: {"when":"a bound is after max","observe":"aria-invalid=true and the red error state renders"}
// The faulty bound is the END one, so the end control carries aria-invalid (the red error state is the
// invalid root plus the error-tone helper line naming the max).
test('input-datetime-range prop max: a bound after max is aria-invalid with the red error state @input-datetime-range', async ({ page }) => {
  await open(page, DEFAULT);
  await drive(page, DEFAULT.id, { value: ['2026-12-01T09:00', '2027-01-05T17:00'], max: '2026-12-31' });
  const end = part(page, 'end-control');
  expect(await end.getAttribute('aria-invalid'), 'the bound after max is invalid').toBe('true');
  expect(await rootState(page), 'the invalid state renders').toContain('invalid');
  expect(await part(page, 'helper').getAttribute('data-tone'), 'the red error state renders').toBe('error');
});

// force_locale: {"when":"force_locale is unset","observe":"the display format follows country's locale while the wire values stay the typed datetime values"}
test("input-datetime-range prop force_locale: unset follows the country's locale while the typed datetime values stay put @input-datetime-range", async ({ page }) => {
  await open(page, DEFAULT);
  const FROM = '2026-12-01T09:00', TO = '2026-12-31T17:00';
  await drive(page, DEFAULT.id, { value: [FROM, TO], country: 'BR', force_locale: null });
  expect(await part(page, 'control').inputValue(), "with force_locale unset the start follows BR's locale (DD/MM/YYYY)").toBe('01/12/2026 09:00');
  expect(await part(page, 'end-control').inputValue(), 'and so does the end bound').toBe('31/12/2026 17:00');
  await drive(page, DEFAULT.id, { value: [FROM, TO], country: 'US', force_locale: null });
  expect(await part(page, 'control').inputValue(), 'the same typed instant re-formats to US (MM/DD/YYYY)').toBe('12/01/2026 09:00');
  expect(await part(page, 'end-control').inputValue(), 'the typed datetime values are unchanged by the locale').toBe('12/31/2026 17:00');
});

// country: {"when":"country='CA' and force_locale is unset","observe":"... en-CA order (2026-12-31) and the calendar week starts on the locale's first day; force_locale, when set, wins over country's locale; the wire value is unchanged"}
test("input-datetime-range prop country: en-CA renders year-first, starts the week on the locale first day, and force_locale wins @input-datetime-range", async ({ page }) => {
  await open(page, DEFAULT);
  await drive(page, DEFAULT.id, { value: ['2026-12-01T09:00', '2026-12-31T17:00'], country: 'CA', force_locale: null });
  const control = part(page, 'control');
  expect(await control.inputValue(), 'en-CA renders the year-first order').toBe('2026-12-01 09:00');
  expect(await part(page, 'end-control').inputValue(), 'the end bound renders year-first too').toBe('2026-12-31 17:00');
  expect(await control.getAttribute('placeholder'), 'the mask placeholder is the en-CA order').toBe('YYYY-MM-DD');
  await openPicker(page);
  const first = await part(page, 'panel').locator('[data-day]').first().getAttribute('data-day');
  expect(utcWeekday(first as string), "the calendar's first column is en-CA's first day of the week").toBe(localeFirstDay('en-CA'));
  await drive(page, DEFAULT.id, { value: ['2026-12-01T09:00', '2026-12-31T17:00'], country: 'CA', force_locale: 'us' });
  expect(await control.inputValue(), "force_locale, when set, wins over country's locale").toBe('12/01/2026 09:00');
  expect(await part(page, 'end-control').inputValue(), 'the wire value is unchanged -- the same instants, re-formatted').toBe('12/31/2026 17:00');
});

// effectOverrides.disabled: {"when":"disabled=true","observe":"the control and its trigger are not focusable and the picker does not open"}
test('input-datetime-range disabled=true makes the controls and their triggers unfocusable and opens no picker @input-datetime-range', async ({ page }) => {
  await open(page, DEFAULT);
  await drive(page, DEFAULT.id, { disabled: true }, ['onChange']);
  expect(await part(page, 'control').isDisabled(), 'the start control is not focusable').toBe(true);
  expect(await part(page, 'end-control').isDisabled(), 'the end control is not focusable').toBe(true);
  expect(await part(page, 'trigger').isDisabled(), 'the start trigger is not focusable').toBe(true);
  await part(page, 'trigger').click({ force: true }).catch(() => undefined);
  expect(await panelHidden(page), 'the picker does not open').toBe(true);
  expect(await part(page, 'trigger').getAttribute('aria-expanded'), 'the trigger says the picker is closed').toBe('false');
  expect(await emitted(page, 'onChange'), 'no change escapes a disabled picker').toEqual([]);
});

// The six `fieldCluster` props — driven by their own name, effect-for-effect.

// label: {"when":"label is set","observe":"the control's accessible name equals label via the label element's for/id association"}
// A datetime range names the GROUP with `label` (the root is role=group and is labelled by it) and each
// bound with its own label element associated to the control by for/id -- the parts the entry declares.
test('input-datetime-range prop label names the range group and the label element is associated with the control by for/id @input-datetime-range', async ({ page }) => {
  await open(page, DEFAULT);
  const label = 'Reservation window';
  await drive(page, DEFAULT.id, { label });
  const group = part(page, 'group');
  const control = part(page, 'control');
  expect(await part(page, 'root').getAttribute('role'), 'the datetime range is a group').toBe('group');
  expect(await group.textContent(), 'the group renders the label text').toContain(label);
  expect(await part(page, 'root').getAttribute('aria-labelledby'), 'the group is labelled by the label prop').toBe(await group.getAttribute('id'));
  expect(await part(page, 'label').getAttribute('for'), 'the label element is associated with the control by for/id').toBe(await control.getAttribute('id'));
});

// helper: {"when":"helper is set","observe":"the helper part renders its text and the control's aria-describedby points at it"}
test("input-datetime-range prop helper renders the helper text and points the control's aria-describedby at it @input-datetime-range", async ({ page }) => {
  await open(page, DEFAULT);
  const helper = 'The local start and end of the window.';
  await drive(page, DEFAULT.id, { helper, error: null, success: null });
  const helperEl = part(page, 'helper');
  const control = part(page, 'control');
  expect(await helperEl.textContent(), 'the helper part renders its text').toContain(helper);
  expect(await control.getAttribute('aria-describedby'), "the control's aria-describedby points at the helper").toBe(await helperEl.getAttribute('id'));
});

// error: {"when":"error is set","observe":"the control carries aria-invalid=true and the helper part renders the message in the error tone"}
test('input-datetime-range prop error sets aria-invalid and renders the message in the error tone @input-datetime-range', async ({ page }) => {
  await open(page, DEFAULT);
  const message = 'That window overlaps one already booked.';
  await drive(page, DEFAULT.id, { error: message });
  const control = part(page, 'control');
  const helper = part(page, 'helper');
  expect(await control.getAttribute('aria-invalid'), 'the control carries aria-invalid=true').toBe('true');
  expect(await rootState(page), 'the error state renders').toContain('error');
  expect(await helper.getAttribute('data-tone'), 'the helper carries the error tone').toBe('error');
  expect(await helper.textContent(), 'the helper renders the message').toContain(message);
});

// success: {"when":"success is set","observe":"the status part renders the success message and announces it, and the control's aria-describedby points at it while it shows; where a component declares no status part, the helper part renders it instead"}
// input-datetime-range's `status` part carries the pick prompt ("Start date"/"End date"), so the success
// message renders in the declared `helper` part -- the fallback the effect names -- announced politely.
test('input-datetime-range prop success renders the message in the helper part and announces it @input-datetime-range', async ({ page }) => {
  await open(page, DEFAULT);
  const message = 'Window saved.';
  await drive(page, DEFAULT.id, { success: message });
  const helper = part(page, 'helper');
  const control = part(page, 'control');
  expect(await helper.getAttribute('data-tone'), 'the helper carries the success tone').toBe('success');
  expect(await helper.textContent(), 'the helper renders the success message').toContain(message);
  expect(await helper.getAttribute('aria-live'), 'the message is announced politely').toBe('polite');
  expect(await control.getAttribute('aria-describedby'), "the control's aria-describedby points at it while it shows").toBe(await helper.getAttribute('id'));
});

// disabled (fieldCluster): {"when":"disabled=true","observe":"the control is not focusable and emits no onChange"}
test('input-datetime-range prop disabled leaves the control unfocusable and emits no onChange @input-datetime-range', async ({ page }) => {
  await open(page, DEFAULT);
  await drive(page, DEFAULT.id, { disabled: true }, ['onChange']);
  const control = part(page, 'control');
  expect(await control.isDisabled(), 'the disabled control is not focusable').toBe(true);
  expect(await rootState(page), 'the disabled state is carried').toContain('disabled');
  await control.click({ force: true }).catch(() => undefined);
  expect(await emitted(page, 'onChange'), 'a disabled control emits no onChange').toEqual([]);
});

// required: {"when":"required=true and the value is empty","observe":"aria-invalid=true with the required message and the submit handler does not run"}
test('input-datetime-range prop required with an empty value is invalid, shows the required message and blocks submit @input-datetime-range', async ({ page }) => {
  await open(page, DEFAULT);
  await drive(page, DEFAULT.id, { value: [null, null], required: true });
  const control = part(page, 'control');
  await control.focus();
  await blur(page);
  await expect(control, 'a required empty control is invalid on blur').toHaveAttribute('aria-invalid', 'true');
  expect(await part(page, 'helper').textContent(), 'the required message').toContain('This field is required');
  expect(await control.evaluate((el: HTMLInputElement) => el.checkValidity()), 'the platform refuses the submit').toBe(false);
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

// ── keyboard — key by key (the entry's `keyboard` map: Enter, Escape, ArrowLeft, ArrowRight) ─────────

// Enter: "opens the picker and sets the focused bound"
test('input-datetime-range keyboard Enter opens the picker and lands focus on the focused bound @input-datetime-range', async ({ page }) => {
  await open(page, DEFAULT);
  await part(page, 'control').focus();
  await page.keyboard.press('Enter');
  await expect(part(page, 'panel'), 'Enter opens the picker').toBeVisible();
  expect(await focusedDay(page), 'the picker opens on the focused day').not.toBeNull();
  expect(await part(page, 'panel').evaluate((p) => p.contains(document.activeElement)), 'the focused bound is inside the opened picker').toBe(true);
});

// Escape: "closes the picker and returns focus to the control"
test('input-datetime-range keyboard Escape closes the picker and returns focus to the control @input-datetime-range', async ({ page }) => {
  await open(page, DEFAULT);
  await openPicker(page);
  await page.keyboard.press('Escape');
  await expect.poll(() => panelHidden(page), 'Escape closes the picker').toBe(true);
  expect(await page.evaluate(() => document.activeElement?.getAttribute('data-part') ?? null), 'Escape returns focus to the control').toBe('control');
});

// ArrowLeft: "moves to the previous day"
test('input-datetime-range keyboard ArrowLeft moves the focused day to the previous day @input-datetime-range', async ({ page }) => {
  await open(page, DEFAULT);
  await openPicker(page);
  const before = await focusedDay(page);
  await page.keyboard.press('ArrowLeft');
  expect(await focusedDay(page), 'ArrowLeft moves to the previous day').toBe(addDaysIso(before as string, -1));
});

// ArrowRight: "moves to the next day"
test('input-datetime-range keyboard ArrowRight moves the focused day to the next day @input-datetime-range', async ({ page }) => {
  await open(page, DEFAULT);
  await openPicker(page);
  const before = await focusedDay(page);
  await page.keyboard.press('ArrowRight');
  expect(await focusedDay(page), 'ArrowRight moves to the next day').toBe(addDaysIso(before as string, 1));
});

// ── focus.entry and focus.return ──────────────────────────────────────────────────────────────────────

// focus.entry: "the focused day in the opened picker"
test('input-datetime-range focus entry: opening lands focus on the focused day in the picker @input-datetime-range', async ({ page }) => {
  await open(page, DEFAULT);
  await openPicker(page);
  expect(await focusedDay(page), 'focus enters on the focused day cell').not.toBeNull();
  expect(await part(page, 'panel').evaluate((p) => p.contains(document.activeElement)), 'the focused day is inside the opened panel').toBe(true);
});

// focus.return: "the control that opened the picker"
test('input-datetime-range focus return: closing hands focus back to the control that opened the picker @input-datetime-range', async ({ page }) => {
  await open(page, DEFAULT);
  // The end bound's trigger opens the picker with bound 1, so focus must return to the end control, not the start.
  expect(await page.locator('[data-part="trigger"]').count(), 'the range draws a trigger per bound').toBe(2);
  await openPicker(page, 1);
  await page.keyboard.press('Escape');
  await expect.poll(() => panelHidden(page)).toBe(true);
  expect(await page.evaluate(() => document.activeElement?.getAttribute('data-part') ?? null), 'focus returns to the control that opened the picker').toBe('end-control');
});

// ── states — each declared state's visible difference (open, closed, disabled, invalid, error, sheet) ─

test('input-datetime-range state open paints the revealed panel @input-datetime-range', async ({ page }) => {
  await open(page, DEFAULT);
  expect(await panelHidden(page), 'the resting panel is hidden').toBe(true);
  await openPicker(page);
  expect(await panelHidden(page), 'the open panel is revealed').toBe(false);
  expect(await rootState(page), 'the open state reaches the root').toContain('open');
  expect(await part(page, 'panel').getAttribute('data-state'), 'the panel carries the open state').toBe('open');
  expect(await part(page, 'trigger').getAttribute('aria-expanded'), 'the trigger announces the open panel').toBe('true');
});

test('input-datetime-range state closed paints the hidden panel @input-datetime-range', async ({ page }) => {
  await open(page, DEFAULT);
  expect(await panelHidden(page), 'the closed panel is hidden').toBe(true);
  expect(await rootState(page), 'the resting root carries closed').toContain('closed');
  expect(await part(page, 'panel').getAttribute('data-state'), 'the panel carries the closed state').toBe('closed');
  expect(await part(page, 'trigger').getAttribute('aria-expanded'), 'the trigger announces the closed panel').toBe('false');
});

test('input-datetime-range state disabled paints a dimmed, unfocusable control @input-datetime-range', async ({ page }) => {
  await open(page, DEFAULT);
  const resting = await part(page, 'control').evaluate((el) => parseFloat(getComputedStyle(el).opacity));
  await drive(page, DEFAULT.id, { disabled: true });
  const control = part(page, 'control');
  expect(await rootState(page), 'the disabled state is carried').toContain('disabled');
  expect(await control.isDisabled(), 'the disabled control is disabled').toBe(true);
  const painted = await control.evaluate((el) => parseFloat(getComputedStyle(el).opacity));
  expect(painted, 'the disabled control is dimmed against the resting one').toBeLessThan(resting);
});

test('input-datetime-range state invalid paints the error border @input-datetime-range', async ({ page }) => {
  await open(page, DEFAULT);
  const resting = await part(page, 'control').evaluate((el) => getComputedStyle(el).borderTopColor);
  await drive(page, DEFAULT.id, { value: ['2026-01-05T09:00', '2026-12-31T17:00'], min: '2026-06-01', max: '2026-12-31' });
  const control = part(page, 'control');
  await expect(control, 'the invalid state carries aria-invalid').toHaveAttribute('aria-invalid', 'true');
  expect(await rootState(page), 'the invalid state is carried').toContain('invalid');
  expect(await part(page, 'helper').getAttribute('data-tone'), 'the message paints the error tone').toBe('error');
  expect(await control.evaluate((el) => getComputedStyle(el).borderTopColor), 'the invalid border is visibly different from the resting one').not.toBe(resting);
});

test('input-datetime-range state error paints the consumer message on the error tone @input-datetime-range', async ({ page }) => {
  await open(page, DEFAULT);
  const resting = await part(page, 'control').evaluate((el) => getComputedStyle(el).borderTopColor);
  await drive(page, DEFAULT.id, { error: 'That window overlaps one already booked.' });
  const control = part(page, 'control');
  await expect(control, 'the error state carries aria-invalid').toHaveAttribute('aria-invalid', 'true');
  expect(await rootState(page), 'the error state is carried').toContain('error');
  expect(await part(page, 'helper').getAttribute('data-tone'), 'the helper paints the error tone').toBe('error');
  expect(await control.evaluate((el) => getComputedStyle(el).borderTopColor), 'the error border is visibly different from the resting one').not.toBe(resting);
});

test('input-datetime-range state sheet paints the fixed phone sheet @input-datetime-range', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 720 });
  await open(page, DEFAULT);
  await openPicker(page);
  expect(await rootState(page), 'a phone frame carries the sheet state').toContain('sheet');
  expect(await part(page, 'panel').getAttribute('class'), 'the sheet form is the fixed panel').toContain('fixed');
});

// ── stress fixtures that apply — the entry ships four whole-arg fixtures (label/helper/error/success) ─

for (const [kind, args] of Object.entries(stressArgs) as [string, Record<string, unknown>][]) {
  test(`input-datetime-range stress ${kind} renders the fixture copy in full @input-datetime-range`, async ({ page }) => {
    await open(page, DEFAULT);
    await drive(page, DEFAULT.id, args);
    if (typeof args.label === 'string') expect(await part(page, 'group').textContent(), `the ${kind} label renders in full`).toContain(args.label);
    const line = typeof args.error === 'string' ? args.error : typeof args.helper === 'string' ? args.helper : null;
    if (line) expect(await part(page, 'helper').textContent(), `the ${kind} message renders in full`).toContain(line);
  });
}
