// Author spec for the "footer" entry (§26). The generated footer.spec.ts carries the generic layers
// (frame, text, sizing, contrast, motion, gestures); THIS file adds what only the contract's prose can
// say -- the one props[].effect, the keyboard map, the focus entry and the stress fixtures. Every title
// carries `@footer`, so `--grep @footer` selects exactly this file.
//
// The contract declares NO states (`states: []`) and NO focus return (`focus.return: null`), so neither
// is asserted here: nothing beyond what the contract says is invented. The observe resolves the SAME
// message the component resolves -- `translatorFor('footer')` falls back to DEFAULT_MESSAGES -- so the
// expected string is read from source, never hardcoded.
import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { openStory, setArgs, type Entry } from '../harness/story';
import { defaultMessage } from '../../messages';
import { stressArgs } from '../../footer/Footer.fixtures';

const BASE = process.env.SB_URL ?? 'http://127.0.0.1:6006';
const INDEX = JSON.parse(readFileSync(process.env.SB_INDEX ?? 'storybook-static/index.json', 'utf8'));
const contract = JSON.parse(readFileSync(new URL('../../contract.json', import.meta.url), 'utf8'));
const C = (contract as any).components.find((k: any) => k.id === 'footer');
const THEME = 'light';

const STORIES: Entry[] = (Object.values(INDEX.entries) as Entry[])
  .filter((e) => e.type === 'story' && e.title.endsWith('/Footer'))
  .map((e) => ({ ...e, sizing: (C as any).sizing }));
const story = (name: string): Entry => {
  const e = STORIES.find((s) => s.name === name);
  if (!e) throw new Error(`the Footer group has no "${name}" story`);
  return e;
};

const DEFAULT = story('Default');

const part = (name: string) => `[data-part="${name}"]`;
const partOf = (page: Page, name: string) => page.locator(part(name)).first();

/** The label text the contract's observe names: the current year, then siteName, then the sentence. */
const labelText = (siteName: string) =>
  defaultMessage('footer', 'copyright', { currentYear: new Date().getFullYear(), siteName });
const textOf = (page: Page, name: string) => partOf(page, name).textContent();

// ── props[].effect — one exact expect for the one declared effect ─────────────────────────────────────

test('footer prop siteName labels the bar with year then name then the sentence @footer', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  const siteName = 'Northwind Traders';
  await setArgs(page, DEFAULT.id, { siteName });
  // observe: "the label part reads the current year, then siteName, then All rights reserved."
  expect(await textOf(page, 'label'), 'the label reads the copyright line for the siteName it was given').toBe(labelText(siteName));
});

// ── keyboard — key by key ─────────────────────────────────────────────────────────────────────────────

test('footer keyboard Tab moves to the credit link @footer', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await page.keyboard.press('Tab');
  const where = await page.evaluate(() =>
    (document.activeElement as HTMLElement | null)?.closest('[data-part]')?.getAttribute('data-part'),
  );
  expect(where, 'Tab moves through the credit links').toBe('credit');
});

test('footer keyboard Enter follows the focused credit link @footer', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  const credit = partOf(page, 'credit');
  const href = await credit.getAttribute('href');
  await credit.focus();
  const [popup] = await Promise.all([
    page.waitForEvent('popup', { timeout: 10_000 }).catch(() => null),
    page.keyboard.press('Enter'),
  ]);
  expect(popup ? new URL(popup.url()).origin : 'no navigation', 'Enter follows the focused credit link').toBe(
    new URL(href ?? '').origin,
  );
});

// ── focus — entry where declared (return is null, so nothing is asserted for it) ──────────────────────

test('footer focus.entry is the first credit link @footer', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  const credits = page.locator(part('credit'));
  expect(await credits.count(), 'the first credit link is the entry, so there is at least one').toBeGreaterThan(0);
  const first = credits.first();
  await first.focus();
  expect(
    await first.evaluate((el) => el === el.ownerDocument.activeElement),
    'the first credit link is a real focus target',
  ).toBe(true);
});

// ── stress fixtures that apply — the whole surface is the one prop, so each is driven and read back ──

for (const [kind, args] of Object.entries(stressArgs) as [string, Record<string, unknown>][]) {
  test(`footer stress siteName ${kind} renders the string in full @footer`, async ({ page }) => {
    await openStory(page, BASE, DEFAULT, THEME);
    const siteName = String(args.siteName);
    await setArgs(page, DEFAULT.id, { siteName });
    expect(await textOf(page, 'label'), `the ${kind} siteName renders the copyright line it was given, never cut`).toBe(
      labelText(siteName),
    );
  });
}
