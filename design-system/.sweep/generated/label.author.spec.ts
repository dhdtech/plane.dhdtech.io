// Author spec for the "label" entry (§10). The generated label.spec.ts carries the generic layers
// (frame, text, sizing, contrast, motion); THIS file adds what only the contract's prose can say -- each
// props[].effect and the stress fixtures. Every title carries `@label`, so `--grep @label` selects
// exactly this file.
//
// The contract declares no states (`states: []`), an empty `keyboard` map, `focus.entry`/`focus.return`
// both null, and a `stressArgs` fixture with no keys -- so nothing is asserted for them: a contract that
// declares nothing is asserted as nothing, and the spec never invents a claim the contract does not carry.
import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { openStory, setArgs, type Entry } from '../harness/story';

const BASE = process.env.SB_URL ?? 'http://127.0.0.1:6006';
const INDEX = JSON.parse(readFileSync(process.env.SB_INDEX ?? 'storybook-static/index.json', 'utf8'));
const contract = JSON.parse(readFileSync(new URL('../../contract.json', import.meta.url), 'utf8'));
const C = (contract as any).components.find((k: any) => k.id === 'label');
const THEME = 'light';

const STORIES: Entry[] = (Object.values(INDEX.entries) as Entry[])
  .filter((e) => e.type === 'story' && e.title.endsWith('/Label'))
  .map((e) => ({ ...e, sizing: (C as any).sizing }));
const story = (name: string): Entry => {
  const e = STORIES.find((s) => s.name === name);
  if (!e) throw new Error(`the Label group has no "${name}" story`);
  return e;
};
const DEFAULT = story('Default');

const part = (name: string) => `[data-part="${name}"]`;
const rootOf = (page: Page) => page.locator(part('root')).first();
const textOf = (page: Page) => page.locator(part('label')).first();
const indicatorOf = (page: Page) => page.locator(part('indicator')).first();

const drive = async (page: Page, args: Record<string, unknown>) => {
  await setArgs(page, DEFAULT.id, args);
};

// ── props[].effect — one test per declared effect, driving `when` and asserting `observe` ─────────────

test('label prop required=true renders the required marker while the control keeps its own required as the truth @label', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await drive(page, { required: true });
  const indicator = indicatorOf(page);
  expect(await indicator.evaluate((el) => (el as HTMLElement).hidden), 'the indicator renders the required marker').toBe(false);
  expect(await indicator.textContent(), 'the marker is the catalogue word').toBe('required');
  // The mark is decoration: it never carries the state the control owns.
  expect(await indicator.getAttribute('aria-hidden'), 'the mark is never read out').toBe('true');
  expect(await rootOf(page).getAttribute('aria-required'), 'the label never asserts the control required state, so the control own prop stays the source of truth').toBeNull();
});

test('label prop bare=true yields the DOM to the caller with no label span and no indicator @label', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await drive(page, { bare: true, className: 'inline-flex items-center gap-1' });
  expect(await page.locator(part('label')).count(), 'the bare frame renders no inner label span').toBe(0);
  expect(await page.locator(part('indicator')).count(), 'the bare frame renders no indicator part').toBe(0);
  const root = rootOf(page);
  expect(await root.textContent(), 'the children render verbatim').toContain('E-mail');
  expect(await root.getAttribute('class'), 'the caller className is the whole look').toContain('inline-flex');
});

test('label prop textCase=uppercase paints the row uppercase while the text node and accessible name keep the caller casing @label', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await drive(page, { textCase: 'uppercase' });
  const root = rootOf(page);
  const text = textOf(page);
  expect(await root.evaluate((el) => getComputedStyle(el).textTransform), 'the row computed text-transform is uppercase').toBe('uppercase');
  expect(await text.evaluate((el) => getComputedStyle(el).textTransform), 'the transform is inherited onto the text span').toBe('uppercase');
  expect(await text.textContent(), 'the label own text node stays exactly as the caller wrote it').toBe('E-mail');
  expect(await root.evaluate((el) => el.textContent ?? ''), 'the accessible name it contributes keeps the caller casing').toContain('E-mail');
});

test('label prop marker=symbol draws the bare asterisk outside the truncating span, aria-hidden, instead of the catalogue word @label', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await drive(page, { marker: 'symbol' });
  const indicator = indicatorOf(page);
  expect(await indicator.textContent(), 'the bare asterisk replaces the catalogue word').toBe('*');
  expect(await indicator.getAttribute('data-marker'), 'the row declares the symbol mark it draws').toBe('symbol');
  const geom = await page.evaluate(() => {
    const text = document.querySelector('[data-part="label"]') as HTMLElement;
    const ind = document.querySelector('[data-part="indicator"]') as HTMLElement;
    return { textContains: text.contains(ind), parentPart: ind.parentElement?.getAttribute('data-part') ?? null };
  });
  expect(geom.parentPart, 'the mark sits in the same slot, a child of the root').toBe('root');
  expect(geom.textContains, 'the mark stays outside the truncating span').toBe(false);
  expect(await indicator.getAttribute('aria-hidden'), 'the mark is aria-hidden, so neither spelling reaches the control accessible name').toBe('true');
});

// ── stress fixtures that apply — the contract lists none and the .fixtures file declares none ─────────
// `stressArgs` is empty in Label.fixtures.ts and the contract carries no `stress` list for this entry, so
// no stress fixture applies and nothing is asserted here.
