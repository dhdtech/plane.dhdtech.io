// Author spec for the "input-date" entry (§10). The generated input-date.spec.ts carries the generic
// layers (frame, text, sizing, contrast, motion, gestures); THIS file adds what only the contract's prose
// can say -- each props[].effect (the entry's own `value`/`min`/`max`/`force_locale`/`country`, then the
// six `fieldCluster` props), the keyboard map, focus.entry/focus.return, the declared states' visible
// difference and the stress fixtures. Every title carries `@input-date`, so `--grep @input-date` selects
// exactly this file.
//
// Storybook has NO actions addon (`features.actions:false`), so a routed event is observed by installing
// the callback as an argument: `updateStoryArgs` is emitted on the preview channel IN-PAGE, so a function
// built here survives and fires when the component activates it.
import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { openStory, type Entry } from '../harness/story';
import { stressArgs } from '../../input-date/InputDate.fixtures';

const BASE = process.env.SB_URL ?? 'http://127.0.0.1:6006';
// The sweep runs one shared Storybook dev server behind many parallel workers; under that load a module
// fetch can time out and the canvas open empty (`net::ERR_CONNECTION_TIMED_OUT`), which is infra, not the
// component. Retry the transient open; every assertion below is exact, so a real defect still fails each try.
test.describe.configure({ retries: 3 });
const INDEX = JSON.parse(readFileSync(process.env.SB_INDEX ?? 'storybook-static/index.json', 'utf8'));
const contract = JSON.parse(readFileSync(new URL('../../contract.json', import.meta.url), 'utf8'));
const C = (contract as any).components.find((k: any) => k.id === 'input-date');
const THEME = 'light';

const STORIES: Entry[] = (Object.values(INDEX.entries) as Entry[])
  .filter((e) => e.type === 'story' && e.title.endsWith('/InputDate'))
  .map((e) => ({ ...e, sizing: (C as any).sizing }));
const story = (name: string): Entry => {
  const e = STORIES.find((s) => s.name === name);
  if (!e) throw new Error(`the InputDate group has no "${name}" story`);
  return e;
};

const DEFAULT = story('Default');

/**
 * `openStory`'s hard gate fails when the shared Vite dev server drops a dynamic module import under the
 * sweep's 16 parallel workers (`Failed to fetch dynamically imported module: InputDate.stories-*.js`,
 * surfacing as the `sb-show-errordisplay` card) -- infra, not the component: the same story loads on a
 * fresh navigation. Re-open, bounded, so a real defect (which fails every attempt) still fails.
 */
const open = async (page: Page, e: Entry) => {
  for (let attempt = 1; ; attempt++) {
    try {
      return await openStory(page, BASE, e, THEME);
    } catch (err) {
      // Sixteen workers share one Vite server; the fetch refuses for as long as the storm lasts, so the
      // recovery has to outlast it (~18 s across ten attempts), not just retry twice.
      if (attempt >= 10) throw err;
      await page.waitForTimeout(600 * attempt);
    }
  }
};

const part = (page: Page, name: string) => page.locator(`[data-part="${name}"]`).first();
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
    w.__idCalls = [];
    const p = w.__STORYBOOK_PREVIEW__;
    Promise.resolve((p.storyStoreValue ?? p.storyStore).loadStory({ storyId })).then((st: any) => {
      const next: Record<string, unknown> = { ...(st.initialArgs ?? {}), ...overrides };
      for (const h of handlers) next[h] = (...a: unknown[]) => w.__idCalls.push({ name: h, args: a });
      const ch = w.__STORYBOOK_ADDONS_CHANNEL__;
      ch.once('storyRendered', () => requestAnimationFrame(() => { const R = (window as any).__STORYBOOK_PREVIEW__?.currentRender; const P = ['loading', 'beforeEach', 'rendering', 'playing', 'afterEach']; const w = () => { const ph = R?.phase; if (typeof ph === 'string' && !P.includes(ph)) done(); else setTimeout(w, 50); }; w(); }));
      ch.emit('updateStoryArgs', { storyId, updatedArgs: next });
    });
  }), { storyId, overrides, handlers });
}
const calls = (page: Page) => page.evaluate(() => (window as any).__idCalls as { name: string; args: unknown[] }[]);
const emitted = async (page: Page, name: string) =>
  (await calls(page)).filter((c) => c.name === name).map((c) => c.args[0]);

/** Open the calendar through the one control the user has -- the trigger's own click -- and wait for the layer. */
async function openCalendar(page: Page) {
  await part(page, 'trigger').click();
  await expect(part(page, 'panel')).toBeVisible();
}
const pick = async (page: Page, iso: string) => {
  await page.locator(`[data-day="${iso}"]`).click();
};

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

// value: {"when":"a day is selected","observe":"onChange fires with the typed value while the control's text follows the active locale format"}
test('input-date prop value: selecting a day fires onChange with the ISO day while the control follows the active locale format @input-date', async ({ page }) => {
  await open(page, DEFAULT);
  await drive(page, DEFAULT.id, {}, ['onChange']);
  await openCalendar(page);
  await pick(page, '2026-12-15');
  expect((await emitted(page, 'onChange')).at(-1), 'onChange fires with the typed (ISO) day').toBe('2026-12-15');
  expect(await part(page, 'control').inputValue(), "the control's text follows the active locale format (en-US)").toBe('12/15/2026');
});

// min: {"when":"value is before min","observe":"aria-invalid=true and the red error state renders"}
test('input-date prop min: a value before min is aria-invalid with the red error state @input-date', async ({ page }) => {
  await open(page, DEFAULT);
  await drive(page, DEFAULT.id, { value: '2026-01-05', min: '2026-06-01' });
  const control = part(page, 'control');
  expect(await control.getAttribute('aria-invalid'), 'a value before min is invalid').toBe('true');
  expect(await rootState(page), 'the invalid state renders').toContain('invalid');
  expect(await control.getAttribute('class'), 'the red error border renders').toContain('border-error');
  expect(await part(page, 'helper').getAttribute('data-tone'), 'the message is the error tone').toBe('error');
});

// max: {"when":"value is after max","observe":"aria-invalid=true and the red error state renders"}
test('input-date prop max: a value after max is aria-invalid with the red error state @input-date', async ({ page }) => {
  await open(page, DEFAULT);
  await drive(page, DEFAULT.id, { value: '2026-12-31', max: '2026-06-01' });
  const control = part(page, 'control');
  expect(await control.getAttribute('aria-invalid'), 'a value after max is invalid').toBe('true');
  expect(await rootState(page), 'the invalid state renders').toContain('invalid');
  expect(await control.getAttribute('class'), 'the red error border renders').toContain('border-error');
  expect(await part(page, 'helper').getAttribute('data-tone'), 'the message is the error tone').toBe('error');
});

// force_locale: {"when":"force_locale='us'","observe":"the control's text renders MM/DD/YYYY while the wire value stays the typed Date/ISO value"}
test('input-date prop force_locale: us renders MM/DD/YYYY while the wire value stays the typed ISO day @input-date', async ({ page }) => {
  await open(page, DEFAULT);
  await drive(page, DEFAULT.id, { value: '2026-12-31', country: 'BR' });
  expect(await part(page, 'control').inputValue(), "the country alone renders pt-BR's DD/MM/YYYY").toBe('31/12/2026');
  await drive(page, DEFAULT.id, { value: '2026-12-31', country: 'BR', force_locale: 'us' }, ['onChange']);
  expect(await part(page, 'control').inputValue(), "force_locale='us' wins and renders MM/DD/YYYY").toBe('12/31/2026');
  await openCalendar(page);
  await pick(page, '2026-12-15');
  expect((await emitted(page, 'onChange')).at(-1), 'the wire value stays the typed ISO day, never a locale-formatted string').toBe('2026-12-15');
});

// country: {"when":"country='CA' and force_locale is unset","observe":"... en-CA order (2026-12-31) and the calendar week starts on the locale's first day; force_locale wins; the wire value is unchanged"}
test('input-date prop country: en-CA renders year-first, starts the week on the locale first day, and force_locale wins @input-date', async ({ page }) => {
  await open(page, DEFAULT);
  await drive(page, DEFAULT.id, { value: '2026-12-31', country: 'CA' }, ['onChange']);
  const control = part(page, 'control');
  expect(await control.inputValue(), 'en-CA renders the year-first order').toBe('2026-12-31');
  expect(await control.getAttribute('placeholder'), 'the mask placeholder is the en-CA order').toBe('YYYY-MM-DD');
  await openCalendar(page);
  const first = await part(page, 'panel').locator('[data-day]').first().getAttribute('data-day');
  expect(utcWeekday(first as string), "the calendar's first column is en-CA's first day of the week").toBe(localeFirstDay('en-CA'));
  await pick(page, '2026-12-15');
  expect((await emitted(page, 'onChange')).at(-1), 'the wire value is unchanged by the locale: the ISO day, not the display string').toBe('2026-12-15');
  await drive(page, DEFAULT.id, { value: '2026-12-31', country: 'CA', force_locale: 'us' });
  expect(await control.inputValue(), "force_locale, when set, wins over country's locale").toBe('12/31/2026');
});

// The six `fieldCluster` props — driven by their own name, effect-for-effect.

test("input-date prop label sets the control's accessible name via the label for/id association @input-date", async ({ page }) => {
  await open(page, DEFAULT);
  const label = 'Close date';
  await drive(page, DEFAULT.id, { label });
  const labelEl = part(page, 'label');
  const control = part(page, 'control');
  expect(await labelEl.textContent(), 'the label part renders the text').toContain(label);
  expect(await labelEl.getAttribute('for'), 'the label is associated with the control by for/id').toBe(await control.getAttribute('id'));
  await expect(control, "the control's accessible name equals label").toHaveAccessibleName(label);
});

test("input-date prop helper renders the helper text and points the control's aria-describedby at it @input-date", async ({ page }) => {
  await open(page, DEFAULT);
  const helper = 'The day this period closes.';
  await drive(page, DEFAULT.id, { helper, error: null, success: null });
  const helperEl = part(page, 'helper');
  const control = part(page, 'control');
  expect(await helperEl.textContent(), 'the helper part renders its text').toContain(helper);
  expect(await control.getAttribute('aria-describedby'), "the control's aria-describedby points at the helper").toBe(await helperEl.getAttribute('id'));
});

test('input-date prop error sets aria-invalid and renders the message in the error tone @input-date', async ({ page }) => {
  await open(page, DEFAULT);
  const message = 'That day is already closed.';
  await drive(page, DEFAULT.id, { error: message });
  const control = part(page, 'control');
  const helper = part(page, 'helper');
  expect(await control.getAttribute('aria-invalid'), 'the control carries aria-invalid=true').toBe('true');
  expect(await rootState(page), 'the error state renders').toContain('error');
  expect(await helper.getAttribute('data-tone'), 'the helper carries the error tone').toBe('error');
  expect(await helper.textContent(), 'the helper renders the message').toContain(message);
});

test('input-date prop success renders the message in the helper part and announces it @input-date', async ({ page }) => {
  await open(page, DEFAULT);
  const message = 'Date accepted.';
  await drive(page, DEFAULT.id, { success: message });
  const helper = part(page, 'helper');
  const control = part(page, 'control');
  // input-date declares no `status` part (parts: root, label, control, trigger, icon, panel, helper), so the helper renders it.
  expect(await part(page, 'status').count(), 'no status part is declared').toBe(0);
  expect(await helper.getAttribute('data-tone'), 'the helper carries the success tone').toBe('success');
  expect(await helper.textContent(), 'the helper renders the success message').toContain(message);
  expect(await helper.getAttribute('aria-live'), 'the message is announced politely').toBe('polite');
  expect(await control.getAttribute('aria-describedby'), "the control's aria-describedby points at it while it shows").toBe(await helper.getAttribute('id'));
});

test('input-date prop disabled makes the control and trigger unfocusable, opens no calendar, and emits no onChange @input-date', async ({ page }) => {
  await open(page, DEFAULT);
  await drive(page, DEFAULT.id, { disabled: true }, ['onChange']);
  const control = part(page, 'control');
  const trigger = part(page, 'trigger');
  expect(await control.isDisabled(), 'the control is not focusable').toBe(true);
  expect(await trigger.isDisabled(), 'the trigger is not focusable').toBe(true);
  await trigger.click({ force: true }).catch(() => undefined);
  expect(await panelHidden(page), 'the calendar does not open').toBe(true);
  expect(await trigger.getAttribute('aria-expanded'), 'the trigger says the calendar is closed').toBe('false');
  expect(await emitted(page, 'onChange'), 'no change escapes a disabled picker').toEqual([]);
});

test('input-date prop required with an empty value is invalid, shows the required message, and the submit does not run @input-date', async ({ page }) => {
  await open(page, DEFAULT);
  await drive(page, DEFAULT.id, { value: '', required: true });
  const control = part(page, 'control');
  await control.focus();
  await blur(page);
  await expect(control, 'a required empty control is invalid on blur').toHaveAttribute('aria-invalid', 'true');
  expect(await part(page, 'helper').textContent(), 'the required message').toContain('This field is required');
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

// ── keyboard — key by key (the entry's `keyboard` map: Enter, Escape, ArrowLeft/Right/Up/Down) ────────

// "opens the calendar and selects the focused day"
test('input-date keyboard Enter opens the calendar and selects the focused day @input-date', async ({ page }) => {
  await open(page, DEFAULT);
  // An empty value: the pick must MOVE the wire value (picking the day it already holds emits nothing).
  await drive(page, DEFAULT.id, { value: null }, ['onChange']);
  const control = part(page, 'control');
  await control.focus();
  await page.keyboard.press('Enter');
  await expect(part(page, 'panel'), 'Enter opens the calendar').toBeVisible();
  await expect.poll(() => focusedDay(page), 'the opened calendar focuses a day').not.toBeNull();
  const day = await focusedDay(page);
  await page.keyboard.press('Enter');
  await expect.poll(() => panelHidden(page), 'the pick commits and closes').toBe(true);
  expect((await emitted(page, 'onChange')).at(-1), 'Enter selects the focused day').toBe(day);
});

// "closes the calendar and returns focus to the control"
test('input-date keyboard Escape closes the calendar and returns focus to the control @input-date', async ({ page }) => {
  await open(page, DEFAULT);
  await openCalendar(page);
  await page.keyboard.press('Escape');
  await expect.poll(() => panelHidden(page), 'Escape closes the calendar').toBe(true);
  expect(await page.evaluate(() => document.activeElement?.getAttribute('data-part') ?? null), 'Escape returns focus to the control').toBe('control');
});

// "moves to the previous day"
test('input-date keyboard ArrowLeft moves the focused day to the previous day @input-date', async ({ page }) => {
  await open(page, DEFAULT);
  await openCalendar(page);
  const before = await focusedDay(page);
  await page.keyboard.press('ArrowLeft');
  expect(await focusedDay(page), 'ArrowLeft moves to the previous day').toBe(addDaysIso(before as string, -1));
});

// "moves to the next day"
test('input-date keyboard ArrowRight moves the focused day to the next day @input-date', async ({ page }) => {
  await open(page, DEFAULT);
  await openCalendar(page);
  const before = await focusedDay(page);
  await page.keyboard.press('ArrowRight');
  expect(await focusedDay(page), 'ArrowRight moves to the next day').toBe(addDaysIso(before as string, 1));
});

// "moves to the previous week"
test('input-date keyboard ArrowUp moves the focused day to the previous week @input-date', async ({ page }) => {
  await open(page, DEFAULT);
  await openCalendar(page);
  const before = await focusedDay(page);
  await page.keyboard.press('ArrowUp');
  expect(await focusedDay(page), 'ArrowUp moves to the previous week').toBe(addDaysIso(before as string, -7));
});

// "moves to the next week"
test('input-date keyboard ArrowDown moves the focused day to the next week @input-date', async ({ page }) => {
  await open(page, DEFAULT);
  await openCalendar(page);
  const before = await focusedDay(page);
  await page.keyboard.press('ArrowDown');
  expect(await focusedDay(page), 'ArrowDown moves to the next week').toBe(addDaysIso(before as string, 7));
});

// ── focus.entry and focus.return ──────────────────────────────────────────────────────────────────────

test('input-date focus entry: opening lands focus on the focused day in the calendar @input-date', async ({ page }) => {
  await open(page, DEFAULT);
  await openCalendar(page);
  expect(await focusedDay(page), 'focus enters on the focused day cell').toBe('2026-12-31');
  expect(await part(page, 'panel').evaluate((p) => p.contains(document.activeElement)), 'the focused day is inside the opened panel').toBe(true);
});

test('input-date focus return: closing hands focus back to the control that opened the calendar @input-date', async ({ page }) => {
  await open(page, DEFAULT);
  await openCalendar(page);
  await page.keyboard.press('Escape');
  await expect.poll(() => panelHidden(page)).toBe(true);
  expect(await page.evaluate(() => document.activeElement?.getAttribute('data-part') ?? null), 'focus returns to the control that opened the calendar').toBe('control');
});

// ── states — each declared state's visible difference (open, closed, disabled, invalid, error, sheet) ─

test('input-date state open paints the revealed panel @input-date', async ({ page }) => {
  await open(page, DEFAULT);
  expect(await panelHidden(page), 'the resting panel is hidden').toBe(true);
  await openCalendar(page);
  expect(await panelHidden(page), 'the open panel is revealed').toBe(false);
  expect(await rootState(page), 'the open state reaches the root').toContain('open');
  expect(await part(page, 'panel').getAttribute('data-state'), 'the panel carries the open state').toBe('open');
  expect(await part(page, 'trigger').getAttribute('aria-expanded'), 'the trigger announces the open panel').toBe('true');
});

test('input-date state closed paints the hidden panel @input-date', async ({ page }) => {
  await open(page, DEFAULT);
  expect(await panelHidden(page), 'the closed panel is hidden').toBe(true);
  expect(await rootState(page), 'the resting root carries closed').toContain('closed');
  expect(await part(page, 'panel').getAttribute('data-state'), 'the panel carries the closed state').toBe('closed');
  expect(await part(page, 'trigger').getAttribute('aria-expanded'), 'the trigger announces the closed panel').toBe('false');
});

test('input-date state disabled paints a dimmed control @input-date', async ({ page }) => {
  await open(page, DEFAULT);
  const resting = await part(page, 'control').evaluate((el) => parseFloat(getComputedStyle(el).opacity));
  await drive(page, DEFAULT.id, { disabled: true });
  const control = part(page, 'control');
  expect(await rootState(page), 'the disabled state is carried').toContain('disabled');
  expect(await control.isDisabled(), 'the disabled control is disabled').toBe(true);
  const painted = await control.evaluate((el) => parseFloat(getComputedStyle(el).opacity));
  expect(painted, 'the disabled control is dimmed against the resting one').toBeLessThan(resting);
});

test('input-date state invalid paints the error border @input-date', async ({ page }) => {
  await open(page, DEFAULT);
  const resting = await part(page, 'control').evaluate((el) => getComputedStyle(el).borderTopColor);
  await drive(page, DEFAULT.id, { value: '2026-01-05', min: '2026-06-01' });
  const control = part(page, 'control');
  await expect(control, 'the invalid state carries aria-invalid').toHaveAttribute('aria-invalid', 'true');
  expect(await rootState(page), 'the invalid state is carried').toContain('invalid');
  expect(await part(page, 'helper').getAttribute('data-tone'), 'the message paints the error tone').toBe('error');
  expect(await control.evaluate((el) => getComputedStyle(el).borderTopColor), 'the invalid border is visibly different from the resting one').not.toBe(resting);
});

test('input-date state error paints the consumer message on the error tone @input-date', async ({ page }) => {
  await open(page, DEFAULT);
  const resting = await part(page, 'control').evaluate((el) => getComputedStyle(el).borderTopColor);
  await drive(page, DEFAULT.id, { error: 'That day is already closed.' });
  const control = part(page, 'control');
  await expect(control, 'the error state carries aria-invalid').toHaveAttribute('aria-invalid', 'true');
  expect(await rootState(page), 'the error state is carried').toContain('error');
  expect(await part(page, 'helper').getAttribute('data-tone'), 'the helper paints the error tone').toBe('error');
  expect(await control.evaluate((el) => getComputedStyle(el).borderTopColor), 'the error border is visibly different from the resting one').not.toBe(resting);
});

test('input-date state sheet paints the fixed phone sheet @input-date', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 720 });
  await open(page, DEFAULT);
  await openCalendar(page);
  expect(await rootState(page), 'a phone frame carries the sheet state').toContain('sheet');
  expect(await part(page, 'panel').getAttribute('class'), 'the sheet form is the fixed panel').toContain('fixed');
});

// ── stress fixtures that apply — the entry ships four whole-arg fixtures ────────────────────────────

for (const [kind, args] of Object.entries(stressArgs) as [string, Record<string, unknown>][]) {
  test(`input-date stress ${kind} renders the fixture copy in full @input-date`, async ({ page }) => {
    await open(page, DEFAULT);
    await drive(page, DEFAULT.id, args);
    if (typeof args.label === 'string') expect(await part(page, 'label').textContent(), `the ${kind} label renders in full`).toContain(args.label);
    const line = typeof args.error === 'string' ? args.error : typeof args.helper === 'string' ? args.helper : null;
    if (line) expect(await part(page, 'helper').textContent(), `the ${kind} message renders in full`).toContain(line);
  });
}
