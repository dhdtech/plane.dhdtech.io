// Author spec for the "color-tokens" entry (§1). The generated color-tokens.spec.ts carries the generic
// layers (frame, text, sizing, contrast, motion, gestures, uniqueness); THIS file adds what only the
// contract's prose can say. Every title carries `@color-tokens`, so `--grep @color-tokens` selects exactly
// this file.
//
// The entry is an inert swatch grid over the token set: `props: []`, `events: []`, `states: []`,
// `keys: []`, `keyboard: {}`, `focus.entry/return: null`, no stress surface (`stressArgs` is `{}` in the
// fixtures) and `motion.states: []`. There is therefore NO prop effect to drive, no key to press, no
// declared state, no focus move and no stress fixture — and an assertion the contract did not state would
// be invented, so none is made for them. What the prose DOES state is asserted here: the region's
// accessible name (a11y.accessibleNameFrom), the token coverage the `notes` describe ("the token set ...
// each with its light and dark value"), and the `whole` text each declared part carries. Part element tags
// and multiplicity are asserted by the contract suite (`.contract/steps/color-tokens.ts`).
import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { openStory, type Entry } from '../harness/story';

const BASE = process.env.SB_URL ?? 'http://127.0.0.1:6006';
const INDEX = JSON.parse(readFileSync(process.env.SB_INDEX ?? 'storybook-static/index.json', 'utf8'));
const contract = JSON.parse(readFileSync(new URL('../../contract.json', import.meta.url), 'utf8'));
const C = (contract as any).components.find((k: any) => k.id === 'color-tokens');
const TOKENS = (contract as any).tokens as Record<string, { value: string; dark: string | null }>;
const THEME = 'light';

/** A colour resolves through a paint function — the same filter the component and the fixtures apply, so
 *  the set is read off the contract it renders from and cannot drift from it. */
const PAINT = /^(#|rgb|hsl|hwb|lab|lch|oklch|oklab|color\()/i;
const NAMES = Object.entries(TOKENS).filter(([, t]) => PAINT.test(String(t.value))).map(([n]) => n);
const WITH_DARK = NAMES.filter((n) => TOKENS[n].dark !== null);

const STORIES: Entry[] = (Object.values(INDEX.entries) as Entry[])
  .filter((e) => e.type === 'story' && e.title.endsWith('/ColorTokens'))
  .map((e) => ({ ...e, sizing: (C as any).sizing }));
const story = (name: string): Entry => {
  const e = STORIES.find((s) => s.name === name);
  if (!e) throw new Error(`the ColorTokens group has no "${name}" story`);
  return e;
};
const DEFAULT = story('Default');

const part = (name: string) => `[data-part="${name}"]`;

/** Each item's own three text parts, keyed by the label it renders — the token name is the item's key. */
const grid = (page: Page) => page.evaluate(() => {
  const t = (el: Element | null) => (el ? el.textContent : null);
  return [...document.querySelectorAll('[data-part="item"]')].map((item) => ({
    label: t(item.querySelector('[data-part="label"]')),
    caption: t(item.querySelector('[data-part="caption"]')),
    dark: t(item.querySelector('[data-part="dark-value"]')),
  }));
});

function partOf(page: Page, name: string) {
  return page.locator(part(name)).first();
}

// ── a11y — the region's accessible name (accessibleNameFrom) ──────────────────────────────────────────

test('color-tokens a11y the root is a region whose accessible name comes from its aria-label @color-tokens', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  const root = partOf(page, 'root');
  expect(await root.evaluate((el) => el.getAttribute('role')), 'the swatch grid is a region').toBe((C as any).a11y.role);
  const label = await root.getAttribute('aria-label');
  expect(label ?? '', 'the region carries the aria-label its accessible name comes from').not.toBe('');
  await expect(root, 'the accessible name is that aria-label').toHaveAccessibleName(label!);
});

// ── notes — the grid renders the token set, none dropped, none invented ───────────────────────────────

test('color-tokens notes the grid renders every colour token in the contract, none dropped, none invented @color-tokens', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  const items = await grid(page);
  expect(items.length, 'one item per contract colour token').toBe(NAMES.length);
  const rendered = items.map((i) => i.label).sort();
  expect(rendered, 'the rendered labels are exactly the contract token set').toEqual([...NAMES].sort());
});

// ── parts/text — each declared part carries its whole text ─────────────────────────────────────────────

test('color-tokens part label renders the whole token name @color-tokens', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  for (const { label } of await grid(page)) {
    expect(label, 'each label renders its token name in full').not.toBeNull();
    expect(label!.length, 'the label is the whole token name, never cut').toBeGreaterThan(0);
  }
});

test('color-tokens part caption renders each token its declared light value in full @color-tokens', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  for (const { label, caption } of await grid(page)) {
    expect(caption, `the ${label} caption renders the declared light value`).toBe(TOKENS[label!].value);
  }
});

test('color-tokens part dark-value renders each token its declared dark value in full @color-tokens', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  const byName = new Map((await grid(page)).map((i) => [i.label, i]));
  for (const name of WITH_DARK) {
    expect(byName.get(name)?.dark, `${name} renders its declared dark value`).toBe(TOKENS[name].dark);
  }
  // A token the theme does not change declares a null dark value and renders NO dark-value part.
  for (const name of NAMES.filter((n) => TOKENS[n].dark === null)) {
    expect(byName.get(name)?.dark, `${name} declares no dark value, so no dark-value renders`).toBeNull();
  }
});

test('color-tokens part group-heading is an h3 naming each group the notes list @color-tokens', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  const headings = await page.locator(part('group-heading')).evaluateAll((els) =>
    els.map((e) => ({ tag: e.tagName.toLowerCase(), text: e.textContent ?? '' })),
  );
  expect(headings.length, 'the notes name more than one group').toBeGreaterThan(1);
  for (const h of headings) expect(h.tag, 'a group heading is a real heading').toBe('h3');
  const named = headings.map((h) => h.text);
  for (const group of ['Brand', 'Neutral', 'Semantic', 'Text', 'Border', 'Surface']) {
    expect(named, `the notes name the ${group} group`).toContain(group);
  }
  for (const h of headings) expect(h.text.length, 'a group heading carries its whole name').toBeGreaterThan(0);
});

test('color-tokens part root is the one section host of the grid @color-tokens', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  expect(await page.locator(part('root')).count(), 'the grid has exactly one root').toBe(1);
  expect(await partOf(page, 'root').evaluate((el) => el.tagName.toLowerCase()), 'the root is the declared section').toBe((C as any).parts.find((p: any) => p.name === 'root').element);
});
