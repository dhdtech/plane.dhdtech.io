// Author spec for the "divider" entry (§16). The generated divider.spec.ts carries the generic layers
// (frame, text, sizing, contrast, motion); THIS file adds what only the contract's prose can say -- each
// props[].effect and the stress fixtures. Every title carries `@divider`, so `--grep @divider` selects
// exactly this file.
//
// The contract declares no states, no keyboard map and no focus entry/return, so nothing is asserted for
// them: an effect whose `effect` is null (variant) and a contract that declares nothing are asserted as
// nothing -- the spec never invents a claim the contract does not carry.
import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { openStory, setArgs, type Entry } from '../harness/story';

const BASE = process.env.SB_URL ?? 'http://127.0.0.1:6006';
const INDEX = JSON.parse(readFileSync(process.env.SB_INDEX ?? 'storybook-static/index.json', 'utf8'));
const contract = JSON.parse(readFileSync(new URL('../../contract.json', import.meta.url), 'utf8'));
const C = (contract as any).components.find((k: any) => k.id === 'divider');
const THEME = 'light';

const STORIES: Entry[] = (Object.values(INDEX.entries) as Entry[])
  .filter((e) => e.type === 'story' && e.title.endsWith('/Divider'))
  .map((e) => ({ ...e, sizing: (C as any).sizing }));
const story = (name: string): Entry => {
  const e = STORIES.find((s) => s.name === name);
  if (!e) throw new Error(`the Divider group has no "${name}" story`);
  return e;
};
const DEFAULT = story('Default');

const part = (name: string) => `[data-part="${name}"]`;
const rootOf = (page: Page) => page.locator(part('root')).first();
const labelOf = (page: Page) => page.locator(part('label')).first();

/** The rule is the root's own `::before` (a `before:` border on a zero-height box) -- the only box the
 *  label can sit on. `left`/`width` are the rule's own edges inside the root's padding box. */
const ruleEdges = (page: Page) =>
  page.evaluate(() => {
    const el = document.querySelector('[data-part="root"]') as HTMLElement;
    const cs = getComputedStyle(el, '::before');
    const left = parseFloat(cs.left) || 0;
    const width = parseFloat(cs.width) || 0;
    return { left, right: left + width, rootWidth: el.getBoundingClientRect().width };
  });

/** A declared token's own rendered size, read through a fresh probe -- `space.5` -> `var(--space-5)`. */
const tokenPx = (page: Page, token: string) =>
  page.evaluate((t) => {
    const probe = document.createElement('div');
    probe.style.position = 'absolute';
    probe.style.width = `var(--${t})`;
    document.body.append(probe);
    const w = probe.getBoundingClientRect().width;
    probe.remove();
    return w;
  }, token.replace(/\./g, '-'));

/** Await the finite mount animations (the label's `ds-link-enter`, the rule draw) before measuring a box. */
const settle = (page: Page) =>
  page.evaluate(async () => {
    const finite = document.getAnimations().filter((a) => {
      const t = (a.effect as KeyframeEffect | null)?.getTiming();
      return t && t.iterations !== Infinity;
    });
    await Promise.race([
      Promise.all(finite.map((a) => a.finished.catch(() => {}))),
      new Promise((r) => setTimeout(r, 1000)),
    ]);
  });

const drive = async (page: Page, args: Record<string, unknown>) => {
  await setArgs(page, DEFAULT.id, args);
  await settle(page);
};

// ── props[].effect — one exact expect per declared effect ────────────────────────────────────────────

test('divider prop label renders the label part between the two rule segments and names the separator @divider', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await drive(page, { label: 'or' });
  const label = labelOf(page);
  expect(await label.evaluate((el) => el.hidden), 'the label part is in the frame, not hidden').toBe(false);
  expect(await label.textContent(), 'the label part renders the string it was given').toBe('or');
  // The two rule segments: the word rides the rule's centre while the rule still spans the full root.
  const geom = await page.evaluate(() => {
    const root = document.querySelector('[data-part="root"]') as HTMLElement;
    const lab = document.querySelector('[data-part="label"]') as HTMLElement;
    const rb = root.getBoundingClientRect(), lb = lab.getBoundingClientRect();
    const width = parseFloat(getComputedStyle(root, '::before').width) || 0;
    return {
      rootCentre: rb.left + rb.width / 2,
      labelCentre: lb.left + lb.width / 2,
      ruleWidth: width,
      rootWidth: rb.width,
    };
  });
  expect(Math.abs(geom.labelCentre - geom.rootCentre), 'the label sits on the rule centre, splitting it in two').toBeLessThanOrEqual(1);
  expect(Math.abs(geom.ruleWidth - geom.rootWidth), 'the rule is split by the word, never stopped at it').toBeLessThanOrEqual(2);
  // The separator's accessible name is the label, carried by the root's `aria-labelledby` to the part.
  const nameRef = await rootOf(page).getAttribute('aria-labelledby');
  expect(nameRef, 'the label becomes the separator accessible name through the root').toBe(await label.getAttribute('id'));
});

test('divider prop inset=start insets the rule start edge by the spacing token and leaves the end edge flush @divider', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await settle(page);
  const flush = await ruleEdges(page);
  await drive(page, { inset: 'start' });
  const inset = await ruleEdges(page);
  const token = await tokenPx(page, 'space.5');
  expect(inset.left - flush.left, 'the rule start edge is inset by the spacing token').toBeCloseTo(token, 0);
  expect(inset.right, 'the rule end edge stays flush with the root').toBeCloseTo(flush.right, 1);
});

// ── stress fixtures that apply — the contract stress-lists `label` ───────────────────────────────────

const LABEL_STRESS: Record<string, string> = {
  'long-text':
    'Supercalifragilisticexpialidocious Supercalifragilisticexpialidocious Supercalifragilisticexpialidocious Supercalifragilisticexpialidocious Supercalifragilisticexpialidocious Supercalifragilisticexpialidocious Supercalifragilisticexpialidocious Supercalifragilisticexpialidocious',
  emoji: 'Launch 🚀 Team 👩🏽‍💻 Done ✅',
  diacritics: 'Ação Çedilha Ñandú Übermäßig Ærø',
  rtl: 'مرحبا بالعالم — שלום עולם',
};

for (const [kind, value] of Object.entries(LABEL_STRESS)) {
  test(`divider stress label ${kind} renders the string in full and names the separator @divider`, async ({ page }) => {
    await openStory(page, BASE, DEFAULT, THEME);
    await drive(page, { label: value });
    const label = labelOf(page);
    expect(await label.textContent(), `the ${kind} label renders the string it was given, never cut`).toBe(value);
    expect(await label.getAttribute('title'), `the ${kind} label carries the whole word on its part`).toBe(value);
    const nameRef = await rootOf(page).getAttribute('aria-labelledby');
    expect(nameRef, `the ${kind} label becomes the separator accessible name`).toBe(await label.getAttribute('id'));
  });
}
