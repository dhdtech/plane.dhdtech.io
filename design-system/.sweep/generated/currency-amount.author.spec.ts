// Author spec for the "currency-amount" entry (§69). The generated currency-amount.spec.ts carries the
// generic layers (frame, text, sizing, contrast, motion, gestures); THIS file adds what only the
// contract's prose can say -- each props[].effect, the keyboard map, the declared states' visible
// difference and the stress fixtures. Every title carries `@currency-amount`, so `--grep @currency-amount`
// selects exactly this file.
import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { openStory, setArgs, type Entry } from '../harness/story';
import { stressArgs } from '../../currency-amount/CurrencyAmount.fixtures';

const BASE = process.env.SB_URL ?? 'http://127.0.0.1:6006';
const INDEX = JSON.parse(readFileSync(process.env.SB_INDEX ?? 'storybook-static/index.json', 'utf8'));
const contract = JSON.parse(readFileSync(new URL('../../contract.json', import.meta.url), 'utf8'));
const C = (contract as any).components.find((k: any) => k.id === 'currency-amount');
const THEME = 'light';

const STORIES: Entry[] = (Object.values(INDEX.entries) as Entry[])
  .filter((e) => e.type === 'story' && e.title.endsWith('/CurrencyAmount'))
  .map((e) => ({ ...e, sizing: (C as any).sizing }));
const story = (name: string): Entry => {
  const e = STORIES.find((s) => s.name === name);
  if (!e) throw new Error(`the CurrencyAmount group has no "${name}" story`);
  return e;
};

// The Default/Read Only/Disabled/Error stories each render the component with a play that only checks or
// types its own frame; Geometry renders the same component with the same args and a play that only
// measures, so it is the stable frame to drive args on.
const DRIVER = story('Geometry');
const DISABLED = story('Disabled');
const ERROR = story('Error');

const part = (name: string) => `[data-part="${name}"]`;
const partOf = (page: Page, name: string) => page.locator(part(name)).first();
const control = (page: Page) => partOf(page, 'control');

/** Intl writes the locale's own space flavour where the library joins the symbol with a plain space, so
 *  both are compared with one normal form -- exactly what the .plays file does. */
const plain = (text: string | null | undefined): string => (text ?? '').replace(/[   ]/g, ' ');
const renderedControl = (page: Page) => expect.poll(async () => plain(await control(page).inputValue()));
const renderedPart = (page: Page, name: string) => expect.poll(async () => plain(await partOf(page, name).textContent()));
/** The rate part is a field while the record may still move and text once it is posted: read whichever
 *  one the frame carries, so the same spelling serves the applied rate in either frame. */
const renderedRate = (page: Page) => expect.poll(async () => {
  const el = partOf(page, 'rate');
  return plain((await el.evaluate((n) => n.tagName)) === 'INPUT' ? await el.inputValue() : await el.textContent());
});
const rootState = (page: Page) => expect.poll(async () => (await partOf(page, 'root').getAttribute('data-state')) ?? '');

/** The paint a token resolves to, read through the SAME `var(--token)` declaration, never a literal. */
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
const styled = (page: Page, name: string, prop: string) =>
  partOf(page, name).evaluate((el, p) => getComputedStyle(el).getPropertyValue(p), prop);

/** The field formats its text from the `value` prop on every change of `value`: prime with 0, then set
 *  the target, so the reformat under the target's own locale/currency is what is read back. */
async function drive(page: Page, e: Entry, args: Record<string, unknown>) {
  // The fixture args carry the spies (`onChange`, `onRateChange`); a function cannot cross into the page,
  // so the callbacks are dropped and only the data a contract effect names is driven.
  const data = Object.fromEntries(Object.entries(args).filter(([, v]) => typeof v !== 'function'));
  await setArgs(page, e.id, { ...data, value: 0 });
  await setArgs(page, e.id, data);
}
/** The one editable frame: the rate is still a field and `value * rate` is the preview. */
const UNLOCKED = { value: 2000, currency: 'BRL', baseCurrency: 'USD', force_locale: 'en-US', rate: 5.4321, rateLocked: false, serverBase: null, precision: 2 };

async function open(page: Page, e: Entry) {
  await openStory(page, BASE, e, THEME);
}

// ── props[].effect — one exact expect per declared effect ─────────────────────────────────────────────
// The effect's `when` names `value` and `force_locale`; the `$` symbol it observes additionally needs
// `currency="USD"`, so that is driven with them and named here rather than left implicit.

test('currency-amount prop value=2000 with force_locale=en-US renders $ 2,000.00 @currency-amount', async ({ page }) => {
  await open(page, DRIVER);
  await drive(page, DRIVER, { value: 2000, currency: 'USD', baseCurrency: 'BRL', force_locale: 'en-US' });
  await renderedControl(page).toBe('$ 2,000.00');
});

test('currency-amount prop currency=BRL with baseCurrency=USD symbols both amounts @currency-amount', async ({ page }) => {
  await open(page, DRIVER);
  await drive(page, DRIVER, { value: 2000, currency: 'BRL', baseCurrency: 'USD', force_locale: 'en-US', rate: 5.4321, rateLocked: true, serverBase: 372.4 });
  await renderedControl(page).toBe('R$ 2,000.00');
  await renderedPart(page, 'value').toBe('$ 372.40');
});

test('currency-amount prop baseCurrency derived from currency renders the base amount @currency-amount', async ({ page }) => {
  await open(page, DRIVER);
  await drive(page, DRIVER, { value: 2000, currency: 'BRL', baseCurrency: 'USD', force_locale: 'en-US', rate: 5.4321, rateLocked: false, serverBase: null });
  await expect(partOf(page, 'value')).toBeVisible();
  await renderedPart(page, 'value').toBe('$ 10,864.20');
});

test('currency-amount prop rate renders the applied rate and value*rate @currency-amount', async ({ page }) => {
  await open(page, DRIVER);
  await drive(page, DRIVER, { value: 2000, currency: 'BRL', baseCurrency: 'USD', force_locale: 'en-US', rate: 5.4321, rateLocked: false, serverBase: null });
  await renderedRate(page).toBe('5.4321');
  await renderedPart(page, 'value').toBe('$ 10,864.20');
});

test('currency-amount prop rateLocked=true read-onlys the control and draws the lock @currency-amount', async ({ page }) => {
  await open(page, DRIVER);
  await drive(page, DRIVER, { value: 2000, currency: 'BRL', baseCurrency: 'USD', force_locale: 'en-US', rate: 5.4321, rateLocked: true, serverBase: 372.4 });
  await expect(control(page)).toHaveJSProperty('readOnly', true);
  expect(await partOf(page, 'rate').evaluate((n) => n.tagName), 'a posted rate is text, never an editable field').toBe('SPAN');
  await expect(partOf(page, 'lock')).not.toHaveAttribute('hidden', '');
});

test('currency-amount prop precision=2 rounds to two decimals and errors past them @currency-amount', async ({ page }) => {
  await open(page, DRIVER);
  await drive(page, DRIVER, UNLOCKED);
  const c = control(page);
  await c.click();
  await c.fill('');
  await c.pressSequentially('12.345');
  await rootState(page).toContain('error');
  await renderedPart(page, 'helper').toBe('At most 2 decimal places');
});

test('currency-amount prop force_locale=pt-BR formats both amounts in pt-BR @currency-amount', async ({ page }) => {
  await open(page, DRIVER);
  await drive(page, DRIVER, { value: 2000, currency: 'BRL', baseCurrency: 'USD', force_locale: 'pt-BR', rate: 5.4321, rateLocked: true, serverBase: 372.4 });
  await renderedControl(page).toBe('R$ 2.000,00');
  await renderedPart(page, 'value').toBe('US$ 372,40');
});

test('currency-amount prop country=BR formats in pt-BR and force_locale wins over it @currency-amount', async ({ page }) => {
  await open(page, DRIVER);
  await drive(page, DRIVER, { value: 2000, country: 'BR', currency: 'BRL', baseCurrency: 'USD', force_locale: null, rate: 5.4321, rateLocked: true, serverBase: 372.4 });
  await renderedControl(page).toBe('R$ 2.000,00');
  await renderedPart(page, 'value').toBe('US$ 372,40');
  await drive(page, DRIVER, { value: 2000, country: 'BR', currency: 'BRL', baseCurrency: 'USD', force_locale: 'en-US', rate: 5.4321, rateLocked: true, serverBase: 372.4 });
  await renderedControl(page).toBe('R$ 2,000.00');
});

test('currency-amount prop serverBase renders the server amount, never value*rate @currency-amount', async ({ page }) => {
  await open(page, DRIVER);
  await drive(page, DRIVER, { value: 2000, currency: 'BRL', baseCurrency: 'USD', force_locale: 'en-US', rate: 5.4321, rateLocked: true, serverBase: 372.4 });
  await renderedPart(page, 'value').toBe('$ 372.40');
  await renderedPart(page, 'source').toBe('Confirmed');
});

test('currency-amount prop rateRefused shows the refusal, errors the root and keeps the entry @currency-amount', async ({ page }) => {
  await open(page, DRIVER);
  await drive(page, DRIVER, { value: 2000, currency: 'BRL', baseCurrency: 'USD', force_locale: 'en-US', rateLocked: true, serverBase: null, rateRefused: true });
  await expect(partOf(page, 'refusal')).not.toHaveAttribute('hidden', '');
  await renderedPart(page, 'refusal').toBe('The rate could not be applied.');
  await rootState(page).toContain('error');
  await renderedControl(page).toBe('R$ 2,000.00');
});

// ── keyboard — key by key ─────────────────────────────────────────────────────────────────────────────

test('currency-amount keyboard Tab moves between the control, the rate field and out @currency-amount', async ({ page }) => {
  await open(page, DRIVER);
  await drive(page, DRIVER, UNLOCKED);
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  const active = () => page.evaluate(() => (document.activeElement as HTMLElement | null)?.getAttribute('data-part') ?? 'none');
  const walked: string[] = [];
  for (let i = 0; i < 6; i += 1) {
    await page.keyboard.press('Tab');
    walked.push(await active());
  }
  const at = walked.indexOf('control');
  expect(at, 'Tab reaches the control').toBeGreaterThanOrEqual(0);
  expect(walked.slice(at, at + 3), 'Tab: control -> rate field -> out').toEqual(['control', 'rate', 'none']);
});

// focus.entry and focus.return are both null on this entry, so nothing is asserted for them.

// ── states — each declared state's visible difference ────────────────────────────────────────────────

test('currency-amount state read-only paints the read-only surface and takes no edit @currency-amount', async ({ page }) => {
  await open(page, DRIVER);
  await drive(page, DRIVER, { value: 2000, currency: 'BRL', baseCurrency: 'USD', force_locale: 'en-US', rate: 5.4321, rateLocked: true, serverBase: 372.4 });
  await rootState(page).toContain('read-only');
  await expect(control(page)).toHaveJSProperty('readOnly', true);
  const painted = await styled(page, 'control', 'background-color');
  expect(painted, 'the read-only control paints the hover surface').toBe(await tokenValue(page, 'color-surface-hover', 'backgroundColor'));
  expect(painted, 'the read-only frame is visibly different from the enabled surface').not.toBe(await tokenValue(page, 'color-surface-raised', 'backgroundColor'));
});

test('currency-amount state disabled paints the disabled surface and refuses focus @currency-amount', async ({ page }) => {
  await open(page, DISABLED);
  const c = control(page);
  await expect(c).toBeDisabled();
  await rootState(page).toContain('disabled');
  const painted = await styled(page, 'control', 'background-color');
  expect(painted, 'the disabled control paints the disabled surface').toBe(await tokenValue(page, 'color-surface-disabled', 'backgroundColor'));
  expect(painted, 'the disabled frame is visibly different from the enabled surface').not.toBe(await tokenValue(page, 'color-surface-raised', 'backgroundColor'));
});

test('currency-amount state invalid paints the error tone on the helper @currency-amount', async ({ page }) => {
  await open(page, DRIVER);
  await drive(page, DRIVER, UNLOCKED);
  const c = control(page);
  await c.click();
  await c.fill('');
  await c.pressSequentially('.');
  await rootState(page).toContain('invalid');
  await expect(c).toHaveAttribute('aria-invalid', 'true');
  const helper = partOf(page, 'helper');
  await expect(helper).toHaveAttribute('data-tone', 'error');
  await renderedPart(page, 'helper').toBe('Enter a valid number');
  expect(await styled(page, 'helper', 'color'), 'the invalid frame paints the error token').toBe(await tokenValue(page, 'color-error', 'color'));
});

test('currency-amount state error shows the refusal and marks the control invalid @currency-amount', async ({ page }) => {
  await open(page, ERROR);
  await rootState(page).toContain('error');
  await expect(control(page)).toHaveAttribute('aria-invalid', 'true');
  // The refusal owns the error surface: it is the visible difference this state carries, and the helper
  // is deliberately left on its plain tone rather than printing the same sentence a second time.
  const refusal = partOf(page, 'refusal');
  await expect(refusal, 'the refusal part renders').toBeVisible();
  await expect(refusal).toHaveAttribute('role', 'alert');
  expect(await styled(page, 'refusal', 'color'), 'the refusal is painted as the error tone').toBe(await tokenValue(page, 'color-error', 'color'));
});

// ── stress fixtures that apply ───────────────────────────────────────────────────────────────────────

test('currency-amount stress value huge-number renders the whole amount @currency-amount', async ({ page }) => {
  await open(page, DRIVER);
  await drive(page, DRIVER, stressArgs['value']);
  await renderedControl(page).toBe('R$ 999,999,999.99');
});

test('currency-amount stress rate huge-number renders the whole rate @currency-amount', async ({ page }) => {
  await open(page, DRIVER);
  await drive(page, DRIVER, stressArgs['rate']);
  await renderedRate(page).toBe('12,345.6789');
});
