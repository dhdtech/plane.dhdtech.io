// Author spec for the "input-date-range" entry (§10). The generated input-date-range.spec.ts carries the
// generic layers (frame, text, sizing, contrast, motion, gestures); THIS file adds what only the contract's
// prose can say -- each props[].effect, the keyboard map key by key, the declared focus entry/return, the
// declared states' visible difference and the stress fixtures. Every title carries `@input-date-range`, so
// `--grep @input-date-range` selects exactly this file.
//
// Storybook has NO actions addon (features.actions:false), so a routed event is observed by installing the
// callback as an argument: `updateStoryArgs` is emitted on the preview channel IN-PAGE, so a function built
// here survives and fires when the component activates it.
//
// The resting frame is `Default`: it carries the resting args and its play only asserts the resting frame
// (it never drives the calendar), so the two controls show the value arg itself when the author drives
// from here. `Geometry` is deliberately not the base: its play measures the trigger against the frame and
// that measurement throws in this build (see the note on that story), which would fail every open below.
//
// The entry's own props[] carries five concrete effects (value, min, max, force_locale, country); the
// `fieldCluster` ref it also carries adds label, helper, error, success, disabled and required.
// `effectOverrides.disabled` replaces the fieldCluster disabled effect here ("the control and its trigger
// are not focusable and the picker does not open"). The fieldCluster `success` effect names the `status`
// part, but this entry's `status` part carries the next-bound prompt ("Start date"/"End date") -- as the
// contract steps record, the helper part renders and announces the success message instead.
import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { openStory, type Entry } from '../harness/story';
import { stressArgs } from '../../input-date-range/InputDateRange.fixtures';

const BASE = process.env.SB_URL ?? 'http://127.0.0.1:6006';
const INDEX = JSON.parse(readFileSync(process.env.SB_INDEX ?? 'storybook-static/index.json', 'utf8'));
const contract = JSON.parse(readFileSync(new URL('../../contract.json', import.meta.url), 'utf8'));
const C = (contract as any).components.find((k: any) => k.id === 'input-date-range');
const THEME = 'light';

const FROM = '2026-12-01';
const TO = '2026-12-31';
const ERROR = 'That period is already invoiced.';
const SUCCESS = 'Saved!';

const STORIES: Entry[] = (Object.values(INDEX.entries) as Entry[])
  .filter((e) => e.type === 'story' && e.title.endsWith('/InputDateRange'))
  .map((e) => ({ ...e, sizing: (C as any).sizing }));
const story = (name: string): Entry => {
  const e = STORIES.find((s) => s.name === name);
  if (!e) throw new Error(`the InputDateRange group has no "${name}" story`);
  return e;
};
const REST = story('Default');

const part = (name: string) => `[data-part="${name}"]`;
const partOf = (page: Page, name: string) => page.locator(part(name)).first();
const dayCell = (page: Page, day: string) => page.locator(`[data-day="${day}"]`).first();

/** What the open calendar focused: the part name, the data-day it holds, and whether it is inside the panel. */
const active = (page: Page) =>
  page.evaluate(() => {
    const a = document.activeElement as HTMLElement | null;
    return { part: a?.getAttribute('data-part') ?? null, day: a?.getAttribute('data-day') ?? null, inPanel: !!a?.closest('[data-part="panel"]') };
  });

/** The error ink, read off a fresh probe of the token -- never a literal that drifts. */
const errorInk = (page: Page) =>
  page.evaluate(() => {
    const probe = document.createElement('span');
    probe.style.color = 'var(--color-error)';
    document.body.append(probe);
    const v = getComputedStyle(probe).color;
    probe.remove();
    return v;
  });

const addDays = (iso: string, n: number): string => {
  const [y, m, d] = iso.split('-').map(Number) as [number, number, number];
  const x = new Date(Date.UTC(y, m - 1, d) + n * 86_400_000);
  return `${x.getUTCFullYear()}-${String(x.getUTCMonth() + 1).padStart(2, '0')}-${String(x.getUTCDate()).padStart(2, '0')}`;
};

/** Drive args at runtime, installing the named callbacks as in-page functions so an activation's routed
 *  event is observable without the actions addon. Waits for the re-render before returning. */
async function drive(page: Page, storyId: string, args: Record<string, unknown>, handlers: string[] = []) {
  await page.evaluate(({ storyId, args, handlers }) => new Promise<void>((done) => {
    const w = window as any;
    w.__idrCalls = [];
    const next: Record<string, unknown> = { ...args };
    for (const h of handlers) next[h] = (...a: unknown[]) => w.__idrCalls.push({ name: h, args: a });
    const ch = w.__STORYBOOK_ADDONS_CHANNEL__;
    ch.once('storyRendered', () => requestAnimationFrame(() => { const R = (window as any).__STORYBOOK_PREVIEW__?.currentRender; const P = ['loading', 'beforeEach', 'rendering', 'playing', 'afterEach']; const w = () => { const ph = R?.phase; if (typeof ph === 'string' && !P.includes(ph)) done(); else setTimeout(w, 50); }; w(); }));
    ch.emit('updateStoryArgs', { storyId, updatedArgs: next });
  }), { storyId, args, handlers });
}
const calls = (page: Page) => page.evaluate(() => (window as any).__idrCalls as { name: string; args: unknown[] }[]);

/** Open the calendar the way a reader does, through its trigger, and wait for the open state. */
const openPanel = async (page: Page) => {
  await partOf(page, 'trigger').click();
  await expect(partOf(page, 'root'), 'the picker opened').toHaveAttribute('data-state', /open/);
};

// ── props[].effect — one test per declared effect ─────────────────────────────────────────────────────

test('input-date-range prop value: choosing both bounds fires onChange with the from and to pair @input-date-range', async ({ page }) => {
  await openStory(page, BASE, REST, THEME);
  await drive(page, REST.id, { value: [FROM, TO] }, ['onChange']);
  await openPanel(page);
  await dayCell(page, '2026-12-10').click();
  await dayCell(page, '2026-12-20').click();
  const emitted = (await calls(page)).filter((c) => c.name === 'onChange').map((c) => c.args[0]);
  expect(emitted.at(-1), 'onChange fires with the from and to pair').toEqual(['2026-12-10', '2026-12-20']);
});

test('input-date-range prop min: a bound before min is aria-invalid and paints the red error state @input-date-range', async ({ page }) => {
  await openStory(page, BASE, REST, THEME);
  await drive(page, REST.id, { value: ['2026-01-05', null], min: '2026-06-01', max: '2026-12-31' });
  const control = partOf(page, 'control');
  await expect(control, 'a bound before min is invalid').toHaveAttribute('aria-invalid', 'true');
  await expect(partOf(page, 'helper'), 'the message is in the error tone').toHaveAttribute('data-tone', 'error');
  await expect(partOf(page, 'root'), 'the invalid state is on the root').toHaveAttribute('data-state', /invalid/);
  expect(await partOf(page, 'helper').evaluate((el) => getComputedStyle(el).color), 'the error state renders in the error ink').toBe(await errorInk(page));
});

test('input-date-range prop max: a bound after max is aria-invalid and paints the red error state @input-date-range', async ({ page }) => {
  await openStory(page, BASE, REST, THEME);
  await drive(page, REST.id, { value: [null, '2027-01-05'], min: '2026-01-01', max: '2026-12-31' });
  const end = partOf(page, 'end-control');
  await expect(end, 'a bound after max is invalid').toHaveAttribute('aria-invalid', 'true');
  await expect(partOf(page, 'helper'), 'the message is in the error tone').toHaveAttribute('data-tone', 'error');
  await expect(partOf(page, 'root'), 'the invalid state is on the root').toHaveAttribute('data-state', /invalid/);
  expect(await partOf(page, 'helper').evaluate((el) => getComputedStyle(el).color), 'the error state renders in the error ink').toBe(await errorInk(page));
});

test('input-date-range prop force_locale: unset, the display follows country while the wire value stays the typed date @input-date-range', async ({ page }) => {
  await openStory(page, BASE, REST, THEME);
  await drive(page, REST.id, { country: 'BR', value: [FROM, TO] }, ['onChange']);
  await expect(partOf(page, 'control'), 'the display follows the country locale').toHaveValue('01/12/2026');
  await expect(partOf(page, 'end-control'), 'the end bound follows it too').toHaveValue('31/12/2026');
  await partOf(page, 'control').fill('10122026');
  const emitted = (await calls(page)).filter((c) => c.name === 'onChange').map((c) => c.args[0]);
  expect(emitted.at(-1), 'the wire value is the typed ISO pair, never the formatted string').toEqual(['2026-12-10', TO]);
});

test('input-date-range prop country: CA renders en-CA order and its week start, force_locale wins, the wire value is unchanged @input-date-range', async ({ page }) => {
  await openStory(page, BASE, REST, THEME);
  await drive(page, REST.id, { country: 'CA', value: [FROM, TO] });
  await expect(partOf(page, 'control'), 'en-CA renders YYYY-MM-DD').toHaveValue('2026-12-01');
  await expect(partOf(page, 'end-control'), 'the end bound renders 2026-12-31').toHaveValue('2026-12-31');
  await openPanel(page);
  const firstHeader = ((await page.locator('[data-part="panel"] [role="columnheader"]').first().textContent()) ?? '').trim();
  const weekStart = new Intl.DateTimeFormat('en-CA', { weekday: 'narrow', timeZone: 'UTC' }).format(Date.UTC(2024, 0, 7));
  expect(firstHeader, "the first calendar column is the locale's own week start").toBe(weekStart);
  await drive(page, REST.id, { country: 'CA', force_locale: 'en-US', value: [FROM, TO] });
  await expect(partOf(page, 'control'), 'force_locale overrides the country locale').toHaveValue('12/01/2026');
});

test('input-date-range prop label: the label element names the control by for/id @input-date-range', async ({ page }) => {
  await openStory(page, BASE, REST, THEME);
  await drive(page, REST.id, { label: 'Full legal name', value: [FROM, TO] });
  const label = partOf(page, 'label');
  const control = partOf(page, 'control');
  expect(await label.getAttribute('for'), 'the label element points at the control by for/id').toBe(await control.getAttribute('id'));
  await expect(page.getByRole('textbox', { name: 'Full legal name', exact: true }), 'the control accessible name is the label').toHaveCount(1);
});

test('input-date-range prop helper: the helper part renders the text and aria-describedby points at it @input-date-range', async ({ page }) => {
  await openStory(page, BASE, REST, THEME);
  await drive(page, REST.id, { helper: 'As it appears on your ID', value: [FROM, TO] });
  const helper = partOf(page, 'helper');
  await expect(helper, 'the helper part renders its text').toContainText('As it appears on your ID');
  const describedby = ((await partOf(page, 'control').getAttribute('aria-describedby')) ?? '').split(/\s+/);
  expect(describedby, "the control's aria-describedby points at the helper").toContain(await helper.getAttribute('id'));
});

test('input-date-range prop error: aria-invalid=true and the helper renders the message in the error tone @input-date-range', async ({ page }) => {
  await openStory(page, BASE, REST, THEME);
  await drive(page, REST.id, { error: ERROR, value: [FROM, TO] });
  await expect(partOf(page, 'control'), 'the control carries aria-invalid=true').toHaveAttribute('aria-invalid', 'true');
  await expect(partOf(page, 'helper'), 'the helper renders in the error tone').toHaveAttribute('data-tone', 'error');
  await expect(partOf(page, 'helper'), 'the helper renders the message').toContainText(ERROR);
});

test('input-date-range prop success: the helper renders and announces it (the declared status is the picker prompt) @input-date-range', async ({ page }) => {
  await openStory(page, BASE, REST, THEME);
  await drive(page, REST.id, { success: SUCCESS, value: [FROM, TO] });
  const helper = partOf(page, 'helper');
  await expect(helper, 'the helper renders in the success tone').toHaveAttribute('data-tone', 'success');
  await expect(helper, 'the helper renders the success message').toContainText(SUCCESS);
  await expect(helper, 'the success message is announced').toHaveAttribute('aria-live', 'polite');
  const describedby = ((await partOf(page, 'control').getAttribute('aria-describedby')) ?? '').split(/\s+/);
  expect(describedby, 'the control describes itself with the success while it shows').toContain(await helper.getAttribute('id'));
});

test('input-date-range prop disabled: the control and its trigger are not focusable and the picker does not open @input-date-range', async ({ page }) => {
  await openStory(page, BASE, REST, THEME);
  await drive(page, REST.id, { disabled: true, value: [FROM, TO] });
  const control = partOf(page, 'control');
  expect(await control.evaluate((el) => (el as HTMLInputElement).disabled), 'the start control is not focusable').toBe(true);
  expect(await partOf(page, 'end-control').evaluate((el) => (el as HTMLInputElement).disabled), 'the end control is not focusable').toBe(true);
  const trigger = partOf(page, 'trigger');
  expect(await trigger.evaluate((el) => (el as HTMLButtonElement).disabled), 'the trigger is not focusable').toBe(true);
  const took = await control.evaluate((el) => { (el as HTMLInputElement).focus(); return document.activeElement === el; });
  expect(took, 'a disabled control refuses focus').toBe(false);
  await trigger.evaluate((el) => (el as HTMLButtonElement).click());
  await expect(partOf(page, 'root'), 'a disabled picker never opens').toHaveAttribute('data-state', /closed/);
});

test('input-date-range prop required: an empty pair is invalid with the required message and submission is blocked @input-date-range', async ({ page }) => {
  await openStory(page, BASE, REST, THEME);
  await drive(page, REST.id, { required: true, value: null });
  const control = partOf(page, 'control');
  await control.focus();
  await control.blur();
  await expect(control, 'a touched empty required pair is invalid').toHaveAttribute('aria-invalid', 'true');
  await expect(partOf(page, 'helper'), 'the message is in the error tone').toHaveAttribute('data-tone', 'error');
  await expect(partOf(page, 'helper'), 'the helper states the required message').toContainText('This field is required');
  const valid = await control.evaluate((el) => (el as HTMLInputElement).checkValidity());
  expect(valid, 'the empty required pair blocks the form submission, so no submit handler runs').toBe(false);
});

// ── keyboard — key by key ─────────────────────────────────────────────────────────────────────────────

test('input-date-range keyboard Enter opens the calendar and sets the focused bound @input-date-range', async ({ page }) => {
  await openStory(page, BASE, REST, THEME);
  await drive(page, REST.id, { value: [FROM, TO] });
  await partOf(page, 'control').focus();
  await page.keyboard.press('Enter');
  await expect(partOf(page, 'root'), 'Enter opens the calendar').toHaveAttribute('data-state', /open/);
  const a = await active(page);
  expect(a.day, 'the opened calendar sets the focused bound').not.toBeNull();
  expect(a.inPanel, 'the focused bound is inside the opened calendar').toBe(true);
});

test('input-date-range keyboard Escape closes the calendar and returns focus to the control @input-date-range', async ({ page }) => {
  await openStory(page, BASE, REST, THEME);
  await drive(page, REST.id, { value: [FROM, TO] });
  await openPanel(page);
  await page.keyboard.press('Escape');
  await expect(partOf(page, 'root'), 'Escape closes the calendar').toHaveAttribute('data-state', /closed/);
  expect((await active(page)).part, 'focus returns to the control').toBe('control');
});

test('input-date-range keyboard ArrowLeft moves to the previous day @input-date-range', async ({ page }) => {
  await openStory(page, BASE, REST, THEME);
  await drive(page, REST.id, { value: [FROM, TO] });
  await openPanel(page);
  const day = (await active(page)).day;
  expect(day, 'a day is focused in the open calendar').not.toBeNull();
  await page.keyboard.press('ArrowLeft');
  expect((await active(page)).day, 'the focus moves to the previous day').toBe(addDays(day!, -1));
});

test('input-date-range keyboard ArrowRight moves to the next day @input-date-range', async ({ page }) => {
  await openStory(page, BASE, REST, THEME);
  await drive(page, REST.id, { value: [FROM, TO] });
  await openPanel(page);
  const day = (await active(page)).day;
  expect(day, 'a day is focused in the open calendar').not.toBeNull();
  await page.keyboard.press('ArrowRight');
  expect((await active(page)).day, 'the focus moves to the next day').toBe(addDays(day!, 1));
});

// ── focus — the declared entry and return ─────────────────────────────────────────────────────────────

test('input-date-range focus entry is the focused day inside the opened calendar @input-date-range', async ({ page }) => {
  await openStory(page, BASE, REST, THEME);
  await drive(page, REST.id, { value: [FROM, TO] });
  await openPanel(page);
  const a = await active(page);
  expect(a.day, 'focus enters on the focused day').not.toBeNull();
  expect(a.inPanel, 'the focused day is inside the opened calendar').toBe(true);
});

test('input-date-range focus return is the control that opened the calendar @input-date-range', async ({ page }) => {
  await openStory(page, BASE, REST, THEME);
  await drive(page, REST.id, { value: [FROM, TO] });
  await openPanel(page);
  await page.keyboard.press('Escape');
  expect((await active(page)).part, 'focus returns to the control that opened the calendar').toBe('control');
});

// ── states — each declared state's visible difference ─────────────────────────────────────────────────

test('input-date-range state open: the panel is revealed and the root carries open @input-date-range', async ({ page }) => {
  await openStory(page, BASE, REST, THEME);
  await expect(partOf(page, 'panel'), 'the resting picker hides the panel').toBeHidden();
  await openPanel(page);
  await expect(partOf(page, 'panel'), 'the open picker reveals the panel').toBeVisible();
  await expect(partOf(page, 'root'), 'the open state is carried').toHaveAttribute('data-state', /open/);
});

test('input-date-range state closed: the panel is out of the tree and the root carries closed @input-date-range', async ({ page }) => {
  await openStory(page, BASE, REST, THEME);
  await expect(partOf(page, 'root'), 'the resting picker carries the closed state').toHaveAttribute('data-state', /closed/);
  await expect(partOf(page, 'panel'), 'the closed panel is hidden').toBeHidden();
});

test('input-date-range state disabled: the fields paint the disabled opacity @input-date-range', async ({ page }) => {
  await openStory(page, BASE, REST, THEME);
  const control = partOf(page, 'control');
  const resting = await control.evaluate((el) => Number(getComputedStyle(el).opacity));
  await drive(page, REST.id, { disabled: true, value: [FROM, TO] });
  await expect(partOf(page, 'root'), 'the disabled state is carried').toHaveAttribute('data-state', /disabled/);
  const painted = await control.evaluate((el) => Number(getComputedStyle(el).opacity));
  expect(painted, 'the disabled field is visibly fainter than the resting field').toBeLessThan(resting);
});

test('input-date-range state invalid: the control border paints the error ink @input-date-range', async ({ page }) => {
  await openStory(page, BASE, REST, THEME);
  const control = partOf(page, 'control');
  const resting = await control.evaluate((el) => getComputedStyle(el).borderTopColor);
  await drive(page, REST.id, { value: ['2026-01-05', null], min: '2026-06-01', max: '2026-12-31' });
  await expect(partOf(page, 'root'), 'the invalid state is carried').toHaveAttribute('data-state', /invalid/);
  const painted = await control.evaluate((el) => getComputedStyle(el).borderTopColor);
  expect(painted, 'the invalid border paints the error ink').toBe(await partOf(page, 'helper').evaluate((el) => getComputedStyle(el).color));
  expect(painted, 'the invalid frame is visibly different from the resting frame').not.toBe(resting);
});

test('input-date-range state error: the helper paints the error ink @input-date-range', async ({ page }) => {
  await openStory(page, BASE, REST, THEME);
  const helper = partOf(page, 'helper');
  const resting = await helper.evaluate((el) => getComputedStyle(el).color);
  await drive(page, REST.id, { error: ERROR, value: [FROM, TO] });
  await expect(partOf(page, 'root'), 'the error state is carried').toHaveAttribute('data-state', /error/);
  const painted = await helper.evaluate((el) => getComputedStyle(el).color);
  expect(painted, 'the error message and the control border share the error ink').toBe(
    await partOf(page, 'control').evaluate((el) => getComputedStyle(el).borderTopColor),
  );
  expect(painted, 'the error frame is visibly different from the resting helper ink').not.toBe(resting);
});

test('input-date-range state sheet: at a phone width the panel becomes the fixed sheet @input-date-range', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 640 });
  await openStory(page, BASE, REST, THEME);
  await drive(page, REST.id, { value: [FROM, TO] });
  const panel = partOf(page, 'panel');
  const resting = await panel.evaluate((el) => getComputedStyle(el).position);
  await openPanel(page);
  await expect(partOf(page, 'root'), 'a phone frame carries the sheet state').toHaveAttribute('data-state', /sheet/);
  const painted = await panel.evaluate((el) => getComputedStyle(el).position);
  expect(painted, 'the sheet is a fixed layer').toBe('fixed');
  expect(painted, 'the sheet frame is visibly different from the resting panel').not.toBe(resting);
});

// ── stress fixtures that apply ────────────────────────────────────────────────────────────────────────

for (const [kind, raw] of Object.entries(stressArgs) as [string, Record<string, string>][]) {
  test(`input-date-range stress ${kind} renders its copy in full @input-date-range`, async ({ page }) => {
    await openStory(page, BASE, REST, THEME);
    await drive(page, REST.id, { ...raw, value: [FROM, TO] });
    const label = ((await partOf(page, 'label').textContent()) ?? '').trim();
    expect(label, `the ${kind} label renders in full`).toBe(raw.label);
    if (raw.helper) await expect(partOf(page, 'helper'), `the ${kind} helper renders in full`).toContainText(raw.helper);
    if (raw.error) {
      await expect(partOf(page, 'helper'), `the ${kind} error renders in the error tone`).toHaveAttribute('data-tone', 'error');
      await expect(partOf(page, 'helper'), `the ${kind} error renders in full`).toContainText(raw.error);
    }
  });
}
