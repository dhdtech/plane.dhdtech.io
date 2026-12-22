// Author spec for the "input-datetime" entry (§10). The generated input-datetime.spec.ts carries the
// generic layers (frame, text, sizing, contrast, motion, gestures); THIS file adds what only the
// contract's prose can say -- each props[].effect, the keyboard map, focus.entry/focus.return, each
// declared state's visible difference and the stress fixtures. Every title carries `@input-datetime`, so
// `--grep @input-datetime` selects exactly this file.
//
// Storybook has NO actions addon (`features.actions:false`), so a routed event is observed by installing
// the callback as an argument: `updateStoryArgs` is emitted on the preview channel IN-PAGE, so a function
// built here survives and fires when the component activates it.
//
// The resting frame is `Geometry`: it carries the Default args and its play measures only -- it never
// opens the picker and never types -- so the control's value is the arg itself when the author drives
// from here. `Default`/`Closed` run gestures in their plays, which is why Geometry is the base.
import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { openStory, type Entry } from '../harness/story';
import { firstDayOfWeek, localeOf } from '../../core/_shared/locale/core';
import { stressArgs } from '../../input-datetime/InputDatetime.fixtures';

const BASE = process.env.SB_URL ?? 'http://127.0.0.1:6006';
// The sweep runs one shared Storybook server behind many parallel workers; under that load a module fetch
// can time out and the canvas open empty, which is infra, not the component. Retry the transient open;
// every assertion below is exact, so a real defect still fails each try.
test.describe.configure({ retries: 3 });
const INDEX = JSON.parse(readFileSync(process.env.SB_INDEX ?? 'storybook-static/index.json', 'utf8'));
const contract = JSON.parse(readFileSync(new URL('../../contract.json', import.meta.url), 'utf8'));
const C = (contract as any).components.find((k: any) => k.id === 'input-datetime');
const THEME = 'light';
const AT = '2026-12-31T14:30';

const STORIES: Entry[] = (Object.values(INDEX.entries) as Entry[])
  .filter((e) => e.type === 'story' && e.title.endsWith('/InputDatetime'))
  .map((e) => ({ ...e, sizing: (C as any).sizing }));
const story = (name: string): Entry => {
  const e = STORIES.find((s) => s.name === name);
  if (!e) throw new Error(`the InputDatetime group has no "${name}" story`);
  return e;
};

const REST = story('Geometry');

const part = (name: string) => `[data-part="${name}"]`;
const partOf = (page: Page, name: string) => page.locator(part(name)).first();
const rootOf = (page: Page) => partOf(page, 'root');

/** A token's own computed value, read off a fresh probe rather than a literal that drifts. */
const tokenValue = (page: Page, token: string, prop: 'color' | 'backgroundColor' | 'opacity') =>
  page.evaluate(([token, prop]) => {
    const probe = document.createElement('div');
    if (prop === 'opacity') probe.style.opacity = `var(--${token})`;
    else probe.style.setProperty(prop === 'color' ? 'color' : 'background-color', `var(--${token})`);
    document.body.append(probe);
    const cs = getComputedStyle(probe);
    const v = prop === 'opacity' ? cs.opacity : prop === 'color' ? cs.color : cs.backgroundColor;
    probe.remove();
    return v;
  }, [token, prop] as const);

/** The label part's readable text: the `truncate` span, never the `aria-hidden` required marker beside it. */
const labelText = (page: Page) =>
  partOf(page, 'label').evaluate((el) => (el.querySelector('.truncate')?.textContent ?? '').trim());

/**
 * Drive args at runtime, installing the named callbacks as in-page functions so an activation's routed
 * event is observable without the actions addon. Waits for the re-render before returning.
 */
async function drive(page: Page, storyId: string, args: Record<string, unknown>, handlers: string[] = []) {
  await page.evaluate(({ storyId, args, handlers }) => new Promise<void>((done) => {
    const w = window as any;
    w.__idCalls = [];
    const next: Record<string, unknown> = { ...args };
    for (const h of handlers) next[h] = (...a: unknown[]) => w.__idCalls.push({ name: h, args: a });
    const ch = w.__STORYBOOK_ADDONS_CHANNEL__;
    ch.once('storyRendered', () => requestAnimationFrame(() => { const R = (window as any).__STORYBOOK_PREVIEW__?.currentRender; const P = ['loading', 'beforeEach', 'rendering', 'playing', 'afterEach']; const w = () => { const ph = R?.phase; if (typeof ph === 'string' && !P.includes(ph)) done(); else setTimeout(w, 50); }; w(); }));
    ch.emit('updateStoryArgs', { storyId, updatedArgs: next });
  }), { storyId, args, handlers });
}
const calls = (page: Page) => page.evaluate(() => (window as any).__idCalls as { name: string; args: unknown[] }[]);

const activeDay = (page: Page) =>
  page.evaluate(() => (document.activeElement as HTMLElement | null)?.getAttribute?.('data-day') ?? null);
const activePart = (page: Page) =>
  page.evaluate(() => (document.activeElement as HTMLElement | null)?.getAttribute?.('data-part') ?? null);
const gapDays = (from: string, to: string) =>
  Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);

/**
 * Open one entry through the harness's own gate, retrying the SETUP when the gate loses its race with a
 * cold module graph (its `data-theme` check allows 5 s, and the shared server serves one request at a
 * time, so a busy server can boot a story slower than that). A retry repeats nothing the contract says --
 * every assertion below still runs exactly once against a booted frame.
 */
async function boot(page: Page, e: Entry) {
  for (let attempt = 0; ; attempt++) {
    try {
      await openStory(page, BASE, e, THEME);
      return;
    } catch (err) {
      if (attempt >= 5) throw err;
      await page.waitForTimeout(1000);
    }
  }
}

/** Open the picker with the gesture the contract names (the trigger) and wait for focus onto a day. */
async function openPanel(page: Page, e: Entry) {
  await boot(page, e);
  await partOf(page, 'trigger').click();
  await expect(partOf(page, 'panel'), 'the trigger opened the picker').toHaveAttribute('data-state', 'open');
  await expect.poll(() => activeDay(page), 'the opened picker focuses a day').not.toBeNull();
}

// ── props[].effect — one exact expect per declared effect ────────────────────────────────────────────

test('input-datetime prop value: a picked day confirmed fires onChange with the typed ISO instant and the control renders it in the locale format @input-datetime', async ({ page }) => {
  await boot(page, REST);
  await drive(page, REST.id, {}, ['onChange']);
  await partOf(page, 'trigger').click();
  await expect(partOf(page, 'panel'), 'the trigger opened the picker').toHaveAttribute('data-state', 'open');
  await page.locator(`${part('panel')} [data-day="2026-12-15"]`).first().click();
  await partOf(page, 'confirm').click();
  const emitted = (await calls(page)).filter((c) => c.name === 'onChange').map((c) => c.args[0]);
  expect(emitted.at(-1), 'onChange fires with the typed ISO 8601 instant').toMatch(/^2026-12-15T14:30[+-]\d{2}:\d{2}$/);
  await expect(partOf(page, 'control'), 'the control renders the picked instant in the active locale format').toHaveValue('12/15/2026 14:30');
});

test('input-datetime prop min: a value before min renders aria-invalid=true and the red error state @input-datetime', async ({ page }) => {
  await boot(page, REST);
  const control = partOf(page, 'control');
  await drive(page, REST.id, { value: '2026-01-05T09:00', min: '2026-06-01' });
  await expect(control, 'a value before min is invalid').toHaveAttribute('aria-invalid', 'true');
  expect(await rootOf(page).getAttribute('data-state'), 'the invalid state is carried').toContain('invalid');
  expect(await control.evaluate((el) => getComputedStyle(el).borderTopColor), 'the red error ink renders on the control').toBe(await tokenValue(page, 'color-error', 'color'));
});

test('input-datetime prop max: a value after max renders aria-invalid=true and the red error state @input-datetime', async ({ page }) => {
  await boot(page, REST);
  const control = partOf(page, 'control');
  await drive(page, REST.id, { value: '2027-02-01T09:00', max: '2026-12-31' });
  await expect(control, 'a value after max is invalid').toHaveAttribute('aria-invalid', 'true');
  expect(await rootOf(page).getAttribute('data-state'), 'the invalid state is carried').toContain('invalid');
  expect(await control.evaluate((el) => getComputedStyle(el).borderTopColor), 'the red error ink renders on the control').toBe(await tokenValue(page, 'color-error', 'color'));
});

test('input-datetime prop force_locale: unset the display follows country, set it wins, and the wire value is unchanged @input-datetime', async ({ page }) => {
  await boot(page, REST);
  await drive(page, REST.id, { value: AT, country: 'CA' }, ['onChange']);
  await expect(partOf(page, 'control'), 'with force_locale unset the display follows country (en-CA order)').toHaveValue('2026-12-31 14:30');
  await drive(page, REST.id, { value: AT, country: 'CA', force_locale: 'en-US' });
  await expect(partOf(page, 'control'), 'force_locale, when set, wins over country').toHaveValue('12/31/2026 14:30');
  expect((await calls(page)).map((c) => c.name), 'a locale flip never moves the wire value').toEqual([]);
});

test('input-datetime prop country: country=CA renders en-CA order and starts the calendar week on the locale first day @input-datetime', async ({ page }) => {
  await boot(page, REST);
  await drive(page, REST.id, { value: AT, country: 'CA' });
  await expect(partOf(page, 'control'), 'CA masks and renders in en-CA order').toHaveValue('2026-12-31 14:30');
  await partOf(page, 'trigger').click();
  await expect(partOf(page, 'panel'), 'the trigger opened the picker').toHaveAttribute('data-state', 'open');
  const firstHeader = await page.locator(`${part('panel')} [role="columnheader"]`).first().textContent();
  const loc = localeOf('CA');
  const first = firstDayOfWeek(loc);
  const expected = new Intl.DateTimeFormat(loc, { weekday: 'narrow', timeZone: 'UTC' }).format(Date.UTC(2024, 0, 7 + first));
  expect(firstHeader, 'the calendar week starts on the locale first day').toBe(expected);
});

// ── the shared field cluster (`props[].$ref: fieldCluster`) — one exact expect per declared effect ─────

test('input-datetime prop label: the label element names the control by for/id @input-datetime', async ({ page }) => {
  await boot(page, REST);
  await drive(page, REST.id, { label: 'Review opens at' });
  const label = partOf(page, 'label');
  const control = partOf(page, 'control');
  expect(await label.getAttribute('for'), 'the label element points at the control by for/id').toBe(await control.getAttribute('id'));
  expect(await labelText(page), 'the label part renders the label').toBe('Review opens at');
  await expect(page.getByRole('textbox', { name: 'Review opens at', exact: true }), 'the control accessible name is the label').toHaveCount(1);
});

test('input-datetime prop helper: the helper part renders the text and the control describes itself with it @input-datetime', async ({ page }) => {
  await boot(page, REST);
  await drive(page, REST.id, { helper: 'As it appears in your calendar' });
  const helper = partOf(page, 'helper');
  expect(await helper.textContent(), 'the helper part renders the helper text').toContain('As it appears in your calendar');
  expect(await partOf(page, 'control').getAttribute('aria-describedby'), 'the control describes itself with the helper').toBe(await helper.getAttribute('id'));
});

test('input-datetime prop error: aria-invalid=true and the helper renders the message in the error tone @input-datetime', async ({ page }) => {
  await boot(page, REST);
  await drive(page, REST.id, { error: 'That slot is already taken.' });
  const control = partOf(page, 'control');
  const helper = partOf(page, 'helper');
  expect(await control.getAttribute('aria-invalid'), 'the control carries aria-invalid=true').toBe('true');
  expect(await helper.getAttribute('data-tone'), 'the helper renders in the error tone').toBe('error');
  expect(await helper.textContent(), 'the helper renders the error message').toContain('That slot is already taken.');
});

test('input-datetime prop success: the helper renders and announces the message (no status part is declared) @input-datetime', async ({ page }) => {
  await boot(page, REST);
  await drive(page, REST.id, { success: 'Saved!' });
  const helper = partOf(page, 'helper');
  const control = partOf(page, 'control');
  expect(await page.locator(part('status')).count(), 'the entry declares no status part, so the helper carries it').toBe(0);
  expect(await helper.textContent(), 'the helper renders the success message').toContain('Saved!');
  expect(await helper.getAttribute('aria-live'), 'the success is announced by a live region').toBe('polite');
  expect(await control.getAttribute('aria-describedby'), 'the control describes itself with the success while it shows').toBe(await helper.getAttribute('id'));
});

test('input-datetime prop disabled: the control and its trigger are not focusable, the picker does not open and no onChange fires @input-datetime', async ({ page }) => {
  await boot(page, REST);
  await drive(page, REST.id, { disabled: true }, ['onChange']);
  const control = partOf(page, 'control');
  const trigger = partOf(page, 'trigger');
  expect(await control.evaluate((el) => (el as HTMLInputElement).disabled), 'the disabled control is not focusable').toBe(true);
  expect(await trigger.evaluate((el) => (el as HTMLButtonElement).disabled), 'the disabled trigger is not focusable').toBe(true);
  const took = await control.evaluate((el) => { (el as HTMLInputElement).focus(); return document.activeElement === el; });
  expect(took, 'a disabled control refuses focus').toBe(false);
  await trigger.click({ force: true }).catch(() => undefined);
  await expect(partOf(page, 'panel'), 'a disabled picker never opens').toHaveAttribute('data-state', 'closed');
  expect((await calls(page)).map((c) => c.name), 'a disabled picker emits no change').toEqual([]);
});

test('input-datetime prop required: an empty required field is aria-invalid with the required message and the submit does not run @input-datetime', async ({ page }) => {
  await boot(page, REST);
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

// ── keyboard — key by key ─────────────────────────────────────────────────────────────────────────────

test('input-datetime keyboard Enter opens the closed picker and confirms the focused value @input-datetime', async ({ page }) => {
  await boot(page, REST);
  await drive(page, REST.id, {}, ['onChange']);
  await partOf(page, 'control').click();
  await expect(partOf(page, 'panel'), 'the picker starts closed').toHaveAttribute('data-state', 'closed');
  await page.keyboard.press('Enter');
  await expect(partOf(page, 'panel'), 'Enter opens the closed picker').toHaveAttribute('data-state', 'open');
  // Move off the day the value already holds: a confirm of the SAME value emits nothing, and the point
  // here is the confirm, so the focused day is moved one back before Enter commits it.
  await page.keyboard.press('ArrowLeft');
  await expect.poll(() => activeDay(page), 'the focused day moved').not.toBe('2026-12-31');
  const focused = (await activeDay(page)) as string;
  await page.keyboard.press('Enter');
  await expect(partOf(page, 'panel'), 'Enter confirms the focused value and closes').toHaveAttribute('data-state', 'closed');
  const emitted = (await calls(page)).filter((c) => c.name === 'onChange').map((c) => c.args[0]);
  expect(emitted.at(-1), 'the confirmed value leaves as the typed ISO instant').toMatch(new RegExp(`^${focused}T14:30[+-]\\d{2}:\\d{2}$`));
});

test('input-datetime keyboard Escape closes the picker and returns focus to the control @input-datetime', async ({ page }) => {
  await openPanel(page, REST);
  await page.keyboard.press('Escape');
  await expect(partOf(page, 'panel'), 'Escape closes the picker').toHaveAttribute('data-state', 'closed');
  await expect.poll(() => activePart(page), 'Escape returns focus to the control').toBe('control');
});

for (const [key, delta] of [['ArrowLeft', -1], ['ArrowRight', 1], ['ArrowUp', -7], ['ArrowDown', 7]] as const) {
  test(`input-datetime keyboard ${key} moves the focused day by ${delta} @input-datetime`, async ({ page }) => {
    await openPanel(page, REST);
    const before = (await activeDay(page)) as string;
    await page.keyboard.press(key);
    await expect.poll(() => activeDay(page), `${key} moved the focused day`).not.toBe(before);
    const after = (await activeDay(page)) as string;
    expect(gapDays(before, after), `${key} moves the focused day by ${delta}`).toBe(delta);
  });
}

// ── focus — entry and return where the contract declares them ─────────────────────────────────────────

test('input-datetime focus.entry is the focused day in the opened picker @input-datetime', async ({ page }) => {
  await boot(page, REST);
  await partOf(page, 'trigger').click();
  await expect(partOf(page, 'panel'), 'the trigger opened the picker').toHaveAttribute('data-state', 'open');
  await expect.poll(() => activeDay(page), 'focus enters on the focused day').not.toBeNull();
});

test('input-datetime focus.return is the control that opened the picker @input-datetime', async ({ page }) => {
  await openPanel(page, REST);
  await page.keyboard.press('Escape');
  await expect.poll(() => activePart(page), 'focus returns to the control that opened the picker').toBe('control');
});

// ── states — each declared state's visible difference ────────────────────────────────────────────────

test('input-datetime state open renders the panel the closed frame hides @input-datetime', async ({ page }) => {
  await boot(page, REST);
  expect(await rootOf(page).getAttribute('data-state'), 'the resting frame is closed').toContain('closed');
  await expect(partOf(page, 'panel'), 'the closed frame hides the panel').toBeHidden();
  await partOf(page, 'trigger').click();
  await expect(partOf(page, 'panel'), 'the open frame renders the panel the closed frame hides').toBeVisible();
  expect(await rootOf(page).getAttribute('data-state'), 'the open state is carried').toContain('open');
});

test('input-datetime state closed keeps the panel out of the frame @input-datetime', async ({ page }) => {
  await boot(page, REST);
  expect(await rootOf(page).getAttribute('data-state'), 'the closed state is carried').toContain('closed');
  expect(await partOf(page, 'panel').evaluate((el) => el.closest('[hidden]') !== null), 'the closed panel is out of the tree').toBe(true);
});

test('input-datetime state disabled makes the control and trigger inert and paints the disabled ink @input-datetime', async ({ page }) => {
  await boot(page, REST);
  const control = partOf(page, 'control');
  const resting = await control.evaluate((el) => getComputedStyle(el).opacity);
  await drive(page, REST.id, { disabled: true });
  expect(await control.evaluate((el) => (el as HTMLInputElement).disabled), 'the disabled control is not focusable').toBe(true);
  expect(await partOf(page, 'trigger').evaluate((el) => (el as HTMLButtonElement).disabled), 'the disabled trigger is not focusable').toBe(true);
  const painted = await control.evaluate((el) => getComputedStyle(el).opacity);
  expect(painted, 'the disabled control paints the disabled opacity token').toBe(await tokenValue(page, 'opacity-disabled', 'opacity'));
  expect(painted, 'the disabled frame is visibly different from the resting frame').not.toBe(resting);
});

test('input-datetime state invalid paints the red error ink on the control @input-datetime', async ({ page }) => {
  await boot(page, REST);
  const control = partOf(page, 'control');
  const resting = await control.evaluate((el) => getComputedStyle(el).borderTopColor);
  await drive(page, REST.id, { value: '2026-01-05T09:00', min: '2026-06-01' });
  expect(await rootOf(page).getAttribute('data-state'), 'the invalid state is carried').toContain('invalid');
  const painted = await control.evaluate((el) => getComputedStyle(el).borderTopColor);
  expect(painted, 'the invalid ink is the error token').toBe(await tokenValue(page, 'color-error', 'color'));
  expect(painted, 'the invalid frame is visibly different from the resting frame').not.toBe(resting);
});

test('input-datetime state error renders the consumer message in the error tone @input-datetime', async ({ page }) => {
  await boot(page, REST);
  const helper = partOf(page, 'helper');
  const resting = await helper.evaluate((el) => getComputedStyle(el).color);
  await drive(page, REST.id, { error: 'That slot is already taken.' });
  expect(await rootOf(page).getAttribute('data-state'), 'the error state is carried').toContain('error');
  expect(await helper.getAttribute('data-tone'), 'the helper renders in the error tone').toBe('error');
  expect(await helper.textContent(), 'the helper renders the consumer message').toContain('That slot is already taken.');
  const painted = await helper.evaluate((el) => getComputedStyle(el).color);
  expect(painted, 'the error ink is the error token').toBe(await tokenValue(page, 'color-error', 'color'));
  expect(painted, 'the error frame is visibly different from the resting helper ink').not.toBe(resting);
});

test('input-datetime state sheet spans the phone frame when the picker opens @input-datetime', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 720 });
  await boot(page, REST);
  await partOf(page, 'trigger').click();
  await expect(partOf(page, 'panel'), 'the trigger opened the picker').toHaveAttribute('data-state', 'open');
  expect(await rootOf(page).getAttribute('data-state'), 'a phone frame carries the sheet state').toContain('sheet');
  const box = await partOf(page, 'panel').evaluate((el) => {
    const r = el.getBoundingClientRect();
    return { width: r.width, left: r.left };
  });
  const inner = await page.evaluate(() => window.innerWidth);
  expect(Math.abs(box.width - inner), 'the sheet spans the phone width').toBeLessThanOrEqual(1);
  expect(Math.abs(box.left), 'the sheet is flush to the start edge').toBeLessThanOrEqual(1);
});

// ── stress fixtures that apply — the contract stress-lists label, helper, error, success ──────────────

for (const [kind, raw] of Object.entries(stressArgs) as [string, Record<string, string>][]) {
  test(`input-datetime stress ${kind} renders its label, helper and message in full @input-datetime`, async ({ page }) => {
    await boot(page, REST);
    await drive(page, REST.id, raw);
    if (raw.label) expect(await labelText(page), `the ${kind} label renders in full`).toBe(raw.label);
    if (raw.helper) expect(await partOf(page, 'helper').textContent(), `the ${kind} helper renders in full`).toContain(raw.helper);
    if (raw.error) {
      expect(await partOf(page, 'helper').textContent(), `the ${kind} error renders in full`).toContain(raw.error);
      expect(await partOf(page, 'helper').getAttribute('data-tone'), `the ${kind} error renders in the error tone`).toBe('error');
    }
  });
}
