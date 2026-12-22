// Author spec for the "breadcrumb" entry (§32). The generated breadcrumb.spec.ts carries the generic
// layers (frame, text, sizing, contrast, motion, gestures); THIS file adds what only the contract's
// prose can say -- each props[].effect, the keyboard map, the declared state's visible difference and
// the stress fixtures that apply. Every title carries `@breadcrumb`, so `--grep @breadcrumb` selects
// exactly this file.
//
// The contract declares NO events (`events: []`) and NO focus entry or return (`focus.entry: null`,
// `focus.return: null`), so neither is asserted here: nothing beyond what the contract says is invented.
// A crumb is composed through <Link>, which follows its href on Enter with a real navigation, so the
// keyboard's Enter is observed by intercepting that navigation -- the destination the reader follows.
import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { openStory, setArgs, type Entry } from '../harness/story';
import { PATH, stressArgs } from '../../breadcrumb/Breadcrumb.fixtures';

const BASE = process.env.SB_URL ?? 'http://127.0.0.1:6006';
const INDEX = JSON.parse(readFileSync(process.env.SB_INDEX ?? 'storybook-static/index.json', 'utf8'));
const contract = JSON.parse(readFileSync(new URL('../../contract.json', import.meta.url), 'utf8'));
const C = (contract as any).components.find((k: any) => k.id === 'breadcrumb');
const THEME = 'light';

const STORIES: Entry[] = (Object.values(INDEX.entries) as Entry[])
  .filter((e) => e.type === 'story' && e.title.endsWith('/Breadcrumb'))
  .map((e) => ({ ...e, sizing: (C as any).sizing }));
const story = (name: string): Entry => {
  const e = STORIES.find((s) => s.name === name);
  if (!e) throw new Error(`the Breadcrumb group has no "${name}" story`);
  return e;
};

const DEFAULT = story('Default');

const part = (name: string) => `[data-part="${name}"]`;
const crumbItems = (page: Page) => page.locator(`ol ${part('item')}`);
const crumbLabels = (page: Page) => page.locator(`ol ${part('item')} ${part('label')}`);
const currentCrumbs = (page: Page) => page.locator(`${part('item')}[aria-current="page"]`);
const inkOf = (loc: ReturnType<typeof crumbItems>) => loc.evaluate((el) => getComputedStyle(el).color);

const THREE = [
  { label: 'One', href: '/one' },
  { label: 'Two', href: '/two' },
  { label: 'Three' },
];

// ── props[].effect — one exact expect per declared effect ────────────────────────────────────────────

test('breadcrumb prop items with three entries renders three crumbs, the last current @breadcrumb', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  // effect.when: "items has three entries"
  await setArgs(page, DEFAULT.id, { items: THREE });
  const crumbs = crumbItems(page);
  // effect.observe: "three item parts render and the last carries aria-current=page"
  expect(await crumbs.count(), 'three entries render three item parts').toBe(3);
  expect(await crumbs.nth(2).getAttribute('aria-current'), 'the last crumb is the page the reader is on').toBe('page');
});

test('breadcrumb prop separator renders its glyph in every separator, hidden from assistive tech @breadcrumb', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  // effect.when: "separator='/'"
  await setArgs(page, DEFAULT.id, { separator: '/' });
  // effect.observe: "each separator part renders / and is hidden from assistive tech"
  const seps = page.locator(part('separator'));
  const n = await seps.count();
  expect(n, 'the path is separated at every gap').toBeGreaterThan(0);
  for (let i = 0; i < n; i++) {
    expect((await seps.nth(i).textContent())?.trim(), 'the separator renders the glyph it was given').toBe('/');
    expect(await seps.nth(i).getAttribute('aria-hidden'), 'the separator is hidden from assistive tech').toBe('true');
  }
});

// ── keyboard — key by key ─────────────────────────────────────────────────────────────────────────────

test('breadcrumb keyboard Tab moves through the crumb links @breadcrumb', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  // Three crumbs: short enough that the frame does not collapse, so the overflow control is hidden and
  // the crumb links stand next to each other in the tab order.
  await setArgs(page, DEFAULT.id, { items: THREE });
  await crumbItems(page).nth(0).focus();
  await page.keyboard.press('Tab');
  const where = await page.evaluate(() => {
    const el = document.activeElement as HTMLElement | null;
    const t = el?.closest('[data-part="item"]') as HTMLElement | null;
    const all = Array.from(document.querySelectorAll('[data-part="item"]'));
    return t ? all.indexOf(t) : -1;
  });
  expect(where, 'Tab moves through the crumb links to the next crumb').toBe(1);
});

test('breadcrumb keyboard Enter follows the focused crumb @breadcrumb', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  const target = '/breadcrumb-enter-target';
  await setArgs(page, DEFAULT.id, { items: [{ label: 'Start', href: target }, { label: 'Now' }] });
  // <Link> follows its href on Enter with a real navigation; intercept that navigation at its destination
  // so the URL the reader is taken to is the observable, and abort it so the frame stays for the read.
  const seen: string[] = [];
  await page.route(`**${target}`, (route) => { seen.push(route.request().url()); return route.abort(); });
  await crumbItems(page).nth(0).focus();
  await page.keyboard.press('Enter');
  await expect.poll(() => seen.length, { timeout: 5000 }).toBeGreaterThan(0);
  expect(new URL(seen[0]).pathname, 'Enter follows the focused crumb to its destination').toBe(target);
});

// ── states — each declared state's visible difference ────────────────────────────────────────────────

test('breadcrumb state current paints a visible difference @breadcrumb', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  const current = currentCrumbs(page);
  expect(await current.count(), 'exactly one crumb is the current page').toBe(1);
  expect(await current.getAttribute('data-state'), 'the current crumb carries the current state').toContain('current');
  const currentInk = await inkOf(current);
  const crumbInk = await inkOf(crumbItems(page).first());
  expect(currentInk, 'the current crumb paints its own ink against a navigating crumb').not.toBe(crumbInk);
});

// ── stress fixtures that apply — the whole surface is the one prop, so each is driven and read back ──

for (const [kind, args] of Object.entries(stressArgs) as [string, Record<string, unknown>][]) {
  test(`breadcrumb stress items ${kind} renders the crumbs it was given, the last current @breadcrumb`, async ({ page }) => {
    await openStory(page, BASE, DEFAULT, THEME);
    const given = (args.items as { label: string }[]) ?? [];
    await setArgs(page, DEFAULT.id, { items: given });
    const crumbs = crumbItems(page);
    const n = await crumbs.count();
    if (kind === 'empty') {
      expect(n, 'an empty path renders no crumb').toBe(0);
      expect(await currentCrumbs(page).count(), 'an empty path has no current crumb').toBe(0);
      return;
    }
    expect(n, 'a non-empty path renders its crumbs').toBeGreaterThan(0);
    // text: single — each rendered crumb shows the label it was given, in full, never cut.
    const wanted = new Set(given.map((i) => i.label));
    for (const text of await crumbLabels(page).allTextContents()) {
      expect(wanted.has(text.trim()), `the crumb "${text}" renders a label it was given, in full`).toBe(true);
    }
    expect(await crumbs.last().getAttribute('aria-current'), 'the last crumb is the page the reader is on').toBe('page');
    expect(await currentCrumbs(page).count(), 'exactly one crumb is the current page').toBe(1);
  });
}
