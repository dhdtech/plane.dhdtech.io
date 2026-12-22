// Author spec for the "input-money" entry (§10). The generated input-money.spec.ts carries the generic
// layers (frame, text, sizing, contrast, motion, gestures); THIS file adds what only the contract's prose
// can say -- each props[].effect, the keyboard map, the declared states' visible difference and the stress
// fixtures. Every title carries `@input-money`, so `--grep @input-money` selects exactly this file.
import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { openStory, setArgs, type Entry } from '../harness/story';
import { stressArgs } from '../../input-money/InputMoney.fixtures';

const BASE = process.env.SB_URL ?? 'http://127.0.0.1:6006';
const INDEX = JSON.parse(readFileSync(process.env.SB_INDEX ?? 'storybook-static/index.json', 'utf8'));
const contract = JSON.parse(readFileSync(new URL('../../contract.json', import.meta.url), 'utf8'));
const C = (contract as any).components.find((k: any) => k.id === 'input-money');
const THEME = 'light';

const STORIES: Entry[] = (Object.values(INDEX.entries) as Entry[])
  .filter((e) => e.type === 'story' && e.title.endsWith('/InputMoney'))
  .map((e) => ({ ...e, sizing: (C as any).sizing }));
const story = (name: string): Entry => {
  const e = STORIES.find((s) => s.name === name);
  if (!e) throw new Error(`the InputMoney group has no "${name}" story`);
  return e;
};

const DISABLED = story('Disabled');
const ERROR = story('Error');
// The Default story's play TYPES into the control, and `openStory` returns before it finishes -- driving
// args then interleaves with its keystrokes and a focused field ignores `value`. Geometry renders the same
// component with the same args and a play that only measures, so it is the stable frame to drive from.
const DRIVER = story('Geometry');

const part = (name: string) => `[data-part="${name}"]`;
const partOf = (page: Page, name: string) => page.locator(part(name)).first();
const control = (page: Page) => partOf(page, 'control');

/** Intl writes the locale's own space characters -- en-US none, pt-BR a no-break space, fr-FR a narrow one.
 *  Normalising them is what makes one expected string readable, exactly as the .plays file does. */
const plain = (text: string): string => text.replace(/[   ]/g, ' ');
const fraction = (text: string): string => text.slice(text.lastIndexOf('.') + 1);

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

/**
 * Drive the story to the args a contract effect names. The field formats its text from the `value` prop at
 * mount and on every change of `value`, so the target's locale/currency ride the priming call and the final
 * `value` (which differs from the priming 0) is what forces the reformat under those args.
 */
async function show(page: Page, storyId: string, args: Record<string, unknown>) {
  await setArgs(page, storyId, { ...args, value: 0 });
  await setArgs(page, storyId, args);
}
const rendered = (page: Page) => expect.poll(async () => plain(await control(page).inputValue()));

/**
 * Open an entry and wait for its own play to finish. The driver story's play only measures, so this passes
 * at once; the wait is kept so a story that ever focuses its control is not driven mid-play.
 */
async function open(page: Page, e: Entry) {
  await openStory(page, BASE, e, THEME);
  await expect(control(page)).not.toBeFocused({ timeout: 20000 });
}

// ── props[].effect — one exact expect per declared effect ─────────────────────────────────────────────

test('input-money prop value=2000 with force_locale=en-US renders $ 2,000.00 @input-money', async ({ page }) => {
  await open(page, DRIVER);
  await show(page, DRIVER.id,{ value: 2000, force_locale: 'en-US' });
  await rendered(page).toBe('$ 2,000.00');
});

test('input-money prop precision unset carries the currency own minor-unit digits @input-money', async ({ page }) => {
  await open(page, DRIVER);
  await show(page, DRIVER.id,{ value: 2000 });
  await expect.poll(async () => fraction(plain(await control(page).inputValue())).length, 'USD has 2 minor digits').toBe(2);
});

test('input-money prop force_locale=pt-BR renders R$ 2.000,00 @input-money', async ({ page }) => {
  await open(page, DRIVER);
  await show(page, DRIVER.id,{ value: 2000, force_locale: 'pt-BR' });
  await rendered(page).toBe('R$ 2.000,00');
});

test('input-money prop country=FR with force_locale and currency unset renders 1 234,56 € @input-money', async ({ page }) => {
  await open(page, DRIVER);
  await show(page, DRIVER.id,{ country: 'FR', value: 1234.56, force_locale: null, currency: null });
  await rendered(page).toBe('1 234,56 €');
});

test('input-money prop currency=EUR with country=US carries the EUR symbol and en-US separators @input-money', async ({ page }) => {
  await open(page, DRIVER);
  await show(page, DRIVER.id,{ country: 'US', currency: 'EUR', value: 1234.56 });
  await rendered(page).toBe('€ 1,234.56');
});

// ── keyboard — key by key ─────────────────────────────────────────────────────────────────────────────

test('input-money keyboard Tab moves into and out of the control @input-money', async ({ page }) => {
  await open(page, DRIVER);
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  const holdsFocus = () => control(page).evaluate((el) => el === document.activeElement);
  // A single Tab lands on the preview's own chrome before the field, so walk the tab order: a forward Tab
  // reaching the control is "moves into", the next one leaving it is "moves out".
  let entered = false;
  for (let i = 0; i < 30 && !entered; i += 1) {
    await page.keyboard.press('Tab');
    entered = await holdsFocus();
  }
  expect(entered, 'Tab moves into the control').toBe(true);
  await page.keyboard.press('Tab');
  expect(await holdsFocus(), 'Tab moves out of the control').toBe(false);
});

// focus.entry and focus.return are both null on this entry, so nothing is asserted for them.

// ── states — each declared state's visible difference ────────────────────────────────────────────────

test('input-money state disabled paints the disabled surface and takes no focus @input-money', async ({ page }) => {
  await open(page, DISABLED);
  const c = control(page);
  await expect(c).toBeDisabled();
  await expect(partOf(page, 'root')).toHaveAttribute('data-state', /disabled/);
  const painted = await styled(page, 'control', 'background-color');
  expect(painted, 'the disabled control paints the disabled surface').toBe(await tokenValue(page, 'color-surface-disabled', 'backgroundColor'));
  expect(painted, 'the disabled frame is visibly different from the enabled surface').not.toBe(await tokenValue(page, 'color-surface-raised', 'backgroundColor'));
});

test('input-money state invalid paints the error tone on the helper @input-money', async ({ page }) => {
  await open(page, DRIVER);
  const c = control(page);
  await c.fill('');
  await c.pressSequentially('12.345');
  await expect(c, 'a text past the precision is invalid').toHaveAttribute('aria-invalid', 'true');
  await expect(partOf(page, 'root')).toHaveAttribute('data-state', /invalid/);
  const helper = partOf(page, 'helper');
  await expect(helper).toHaveAttribute('data-tone', 'error');
  expect(await styled(page, 'helper', 'color'), 'the invalid frame paints the error token').toBe(await tokenValue(page, 'color-error', 'color'));
});

test('input-money state error paints the error tone on the helper @input-money', async ({ page }) => {
  await open(page, ERROR);
  await expect(control(page), 'a consumer error marks the control invalid').toHaveAttribute('aria-invalid', 'true');
  await expect(partOf(page, 'root')).toHaveAttribute('data-state', /error/);
  const helper = partOf(page, 'helper');
  await expect(helper).toHaveAttribute('data-tone', 'error');
  await expect(helper, 'the consumer message is the helper text').toContainText('Over the approved budget');
  expect(await styled(page, 'helper', 'color'), 'the error frame paints the error token').toBe(await tokenValue(page, 'color-error', 'color'));
});

// ── stress fixtures that apply ───────────────────────────────────────────────────────────────────────

test('input-money stress value huge-number renders the whole amount @input-money', async ({ page }) => {
  await open(page, DRIVER);
  const huge = stressArgs['huge-number'].value as number;
  await show(page, DRIVER.id,{ value: huge });
  await rendered(page).toBe('$ 9,876,543,210.99');
});
