// Author spec for the "metric-data-badge" entry (§22). The generated metric-data-badge.spec.ts carries
// the generic layers (frame, text, sizing, contrast, motion, uniqueness); THIS file adds only what the
// contract's prose can say -- each props[].effect, the keyboard map, focus.entry, and the stress
// fixtures that apply. Every title carries `@metric-data-badge`, so `--grep @metric-data-badge` selects
// exactly the generated spec's stress/geometry tests plus these.
//
// The entry declares NO events (`events: []`) and NO actions addon ships, so there is nothing to route:
// args are driven through the preview channel with the harness's own `setArgs`, which is the import the
// generated sibling already uses. Every expected string is produced by the PAGE's own Intl, and every
// expected colour resolves the SAME token the component paints -- a literal would drift.
import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { openStory, setArgs, storyArgs, type Entry } from '../harness/story';
import { resolveLocale, countryOfLocale, currencyOf } from '../../core/_shared/locale/core';
import { stressArgs } from '../../metric-data-badge/MetricDataBadge.fixtures';

const BASE = process.env.SB_URL ?? 'http://127.0.0.1:6006';
const INDEX = JSON.parse(readFileSync(process.env.SB_INDEX ?? 'storybook-static/index.json', 'utf8'));
const contract = JSON.parse(readFileSync(new URL('../../contract.json', import.meta.url), 'utf8'));
const C = (contract as any).components.find((k: any) => k.id === 'metric-data-badge');
const THEME = 'light';

const STORIES: Entry[] = (Object.values(INDEX.entries) as Entry[])
  .filter((e) => e.type === 'story' && e.title.endsWith('/MetricDataBadge'))
  .map((e) => ({ ...e, sizing: (C as any).sizing }));
const story = (name: string): Entry => {
  const e = STORIES.find((s) => s.name === name);
  if (!e) throw new Error(`the MetricDataBadge group has no "${name}" story`);
  return e;
};

const DEFAULT = story('Default');
const LONG = story('Long Label');

const part = (name: string) => `[data-part="${name}"]`;
const partOf = (page: Page, name: string) => page.locator(part(name)).first();

/** Drive args at runtime through the channel the harness already owns, waiting for the re-render. */
const drive = (page: Page, args: Record<string, unknown>) => setArgs(page, DEFAULT.id, args);

/** The locale/currency the component resolves from the field chain -- mirrored, never a literal. */
const resolvedLocale = async (page: Page) => {
  const chain = await page.evaluate(() => ({
    stored: (() => { try { return localStorage.getItem('ui:locale'); } catch { return null; } })(),
    browser: (typeof navigator === 'undefined' ? null : navigator.language) || null,
  }));
  const locale = resolveLocale({ stored: chain.stored, browser: chain.browser });
  return { locale, ccy: currencyOf(countryOfLocale(locale) ?? 'US') };
};
/** Format in the PAGE, so the expected string is drawn with the same Intl the component uses. */
const moneyText = (page: Page, locale: string, ccy: string, value: number) =>
  page.evaluate(([locale, ccy, value]) =>
    new Intl.NumberFormat(locale, { style: 'currency', currency: ccy }).format(value), [locale, ccy, value] as const);
const plainText = (page: Page, locale: string, value: number) =>
  page.evaluate(([locale, value]) =>
    new Intl.NumberFormat(locale, { maximumFractionDigits: 2 }).format(value), [locale, value] as const);

/** The resolved colour of a token on a probe, so a token name is never restated as a literal. */
const tokenColor = (page: Page, token: string) =>
  page.evaluate((token) => {
    const probe = document.createElement('span');
    probe.style.color = `var(--${token})`;
    document.body.append(probe);
    const value = getComputedStyle(probe).color;
    probe.remove();
    return value;
  }, token);
const colorOf = (page: Page, name: string) => partOf(page, name).evaluate((el) => getComputedStyle(el).color);

// ── props[].effect — one exact expect per declared effect ────────────────────────────────────────────

test('metric-data-badge prop label set renders that text in the label part @metric-data-badge', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  const label = 'Review queue';
  await drive(page, { label });
  await expect(partOf(page, 'label'), "the label element's text equals label").toHaveText(label);
  expect(await partOf(page, 'root').getAttribute('aria-label'), 'the label is the group accessible name').toBe(label);
});

test('metric-data-badge prop value=1234.5 formatting=money renders the locale money form, the prop a number @metric-data-badge', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await drive(page, { value: 1234.5, formatting: 'money' });
  const { locale, ccy } = await resolvedLocale(page);
  await expect(partOf(page, 'value'), 'the rendered text is that number in the active money format').toHaveText(await moneyText(page, locale, ccy, 1234.5));
  expect(typeof (await storyArgs(page, DEFAULT.id)).value, 'the value stays a number').toBe('number');
});

test('metric-data-badge prop formatting=percentage renders text carrying the percent suffix @metric-data-badge', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await drive(page, { value: 42.5, formatting: 'percentage' });
  const { locale } = await resolvedLocale(page);
  expect(await partOf(page, 'value').textContent(), 'the rendered text carries the percent suffix').toBe(`${await plainText(page, locale, 42.5)}%`);
});

test('metric-data-badge prop trend=up renders the up direction in the indicator part @metric-data-badge', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await drive(page, { trend: 'up' });
  const indicator = partOf(page, 'indicator');
  await expect(indicator, 'the indicator part is not hidden while a trend is set').not.toHaveAttribute('hidden');
  expect(await indicator.locator('svg').count(), 'the indicator part renders the up direction glyph').toBeGreaterThan(0);
  expect((await indicator.textContent())?.trim(), 'the direction word names the up direction').toBe('up');
});

test('metric-data-badge prop delta=12 renders with its sign alongside the trend indicator @metric-data-badge', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await drive(page, { delta: 12, trend: 'up' });
  const { locale, ccy } = await resolvedLocale(page);
  await expect(partOf(page, 'delta'), 'the delta renders with its positive sign').toHaveText(`+${await moneyText(page, locale, ccy, 12)}`);
  expect(await partOf(page, 'indicator').locator('svg').count(), 'the trend indicator stands beside it').toBeGreaterThan(0);
});

test('metric-data-badge prop icon set renders that named glyph in the icon part @metric-data-badge', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await drive(page, { icon: 'trending-up' });
  const icon = partOf(page, 'icon');
  expect(await icon.evaluate((el) => el.tagName.toLowerCase()), 'the icon part is an svg').toBe('svg');
  await expect(icon, 'the icon part is shown once a name is set').not.toHaveAttribute('hidden');
  expect(await icon.evaluate((el) => el.innerHTML.trim().length), 'the icon part draws that named glyph').toBeGreaterThan(0);
});

test('metric-data-badge prop tone inks indicator and delta; unset the trend decides @metric-data-badge', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  const error = await tokenColor(page, 'color-error');
  const success = await tokenColor(page, 'color-success');
  await drive(page, { tone: 'error', trend: 'down', delta: -12 });
  expect(await colorOf(page, 'indicator'), 'tone=error inks the indicator with the error token').toBe(error);
  expect(await colorOf(page, 'delta'), 'tone=error inks the delta with the error token').toBe(error);
  await drive(page, { tone: undefined, trend: 'up', delta: 12 });
  expect(await colorOf(page, 'delta'), 'unset, an up trend inks success').toBe(success);
  await drive(page, { tone: undefined, trend: 'down', delta: -12 });
  expect(await colorOf(page, 'delta'), 'unset, a down trend inks error').toBe(error);
});

test('metric-data-badge prop currency=EUR draws the EUR symbol, not the country own currency @metric-data-badge', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await drive(page, { value: 1284.5, formatting: 'money', currency: 'EUR', country: undefined });
  const { locale, ccy } = await resolvedLocale(page);
  const value = partOf(page, 'value');
  await expect(value, 'the money form carries the EUR symbol').toHaveText(await moneyText(page, locale, 'EUR', 1284.5));
  expect((await value.textContent()) ?? '', 'the EUR symbol is drawn').toContain('€');
  if (ccy !== 'EUR') expect((await value.textContent()) ?? '', "the country's own currency is not drawn").not.toBe(await moneyText(page, locale, ccy, 1284.5));
});

test('metric-data-badge prop country=FR draws the money form in fr-FR EUR, the value a number @metric-data-badge', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await drive(page, { value: 1284.5, formatting: 'money', country: 'FR', currency: undefined, force_locale: undefined });
  await expect(partOf(page, 'value'), 'the money form is drawn in fr-FR EUR').toHaveText(await moneyText(page, 'fr-FR', 'EUR', 1284.5));
  expect(typeof (await storyArgs(page, DEFAULT.id)).value, 'the value stays a number').toBe('number');
});

test('metric-data-badge prop force_locale=pt-BR uses the pt-BR format, winning over country locale @metric-data-badge', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await drive(page, { value: 1284.5, formatting: 'number', country: 'FR', force_locale: 'pt-BR' });
  const value = partOf(page, 'value');
  await expect(value, 'the number uses the pt-BR format').toHaveText(await plainText(page, 'pt-BR', 1284.5));
  expect((await value.textContent()) ?? '', "country's own locale does not win").not.toBe(await plainText(page, 'fr-FR', 1284.5));
});

// ── keyboard — key by key ─────────────────────────────────────────────────────────────────────────────

test('metric-data-badge keyboard Tab reaches the root while its label is cut @metric-data-badge', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 900 });
  await openStory(page, BASE, LONG, THEME);
  const root = partOf(page, 'root');
  await expect(root, 'a cut label makes the root focusable').toHaveAttribute('tabindex', '0');
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await page.keyboard.press('Tab');
  const where = await page.evaluate(() => (document.activeElement as HTMLElement | null)?.closest('[data-part]')?.getAttribute('data-part'));
  expect(where, 'Tab reaches the root while its label is cut').toBe('root');
});

// ── focus — entry where the contract declares it (return is null, so there is nothing to assert) ────

test('metric-data-badge focus entry is the root only while its label is cut @metric-data-badge', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 900 });
  await openStory(page, BASE, LONG, THEME);
  await expect(partOf(page, 'root'), 'a cut label puts the root in the tab order').toHaveAttribute('tabindex', '0');
  await openStory(page, BASE, DEFAULT, THEME);
  await expect(partOf(page, 'root'), 'a label that is not cut leaves the root out of the tab order').not.toHaveAttribute('tabindex');
});

// ── stress fixtures that apply (label: long-text/emoji/diacritics/rtl; value+delta: huge-number) ─────

for (const [kind, value] of Object.entries(stressArgs.label) as [string, string][]) {
  test(`metric-data-badge stress label ${kind} renders the string in full @metric-data-badge`, async ({ page }) => {
    await openStory(page, BASE, DEFAULT, THEME);
    await drive(page, { label: value });
    await expect(partOf(page, 'label'), `the ${kind} label renders the string it was given, never cut`).toHaveText(value);
    expect(await partOf(page, 'root').getAttribute('aria-label'), `the ${kind} label is the group accessible name`).toBe(value);
  });
}

test('metric-data-badge stress value huge-number renders the whole form unclipped @metric-data-badge', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  const huge = stressArgs.value['huge-number'] as number;
  await drive(page, { value: huge, formatting: 'money' });
  const { locale, ccy } = await resolvedLocale(page);
  const value = partOf(page, 'value');
  await expect(value, 'the huge number renders in full').toHaveText(await moneyText(page, locale, ccy, huge));
  const spill = await value.evaluate((el) => el.scrollWidth - el.clientWidth);
  expect(spill, 'a whole value is never clipped by its own box').toBeLessThanOrEqual(1);
});

test('metric-data-badge stress delta huge-number keeps its sign unclipped @metric-data-badge', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  const huge = stressArgs.delta['huge-number'] as number;
  await drive(page, { delta: huge, trend: 'down', formatting: 'money' });
  const { locale, ccy } = await resolvedLocale(page);
  const delta = partOf(page, 'delta');
  await expect(delta, 'a falling huge delta keeps its minus').toHaveText(`-${await moneyText(page, locale, ccy, Math.abs(huge))}`);
  const spill = await delta.evaluate((el) => el.scrollWidth - el.clientWidth);
  expect(spill, 'a whole delta is never clipped by its own box').toBeLessThanOrEqual(1);
});
