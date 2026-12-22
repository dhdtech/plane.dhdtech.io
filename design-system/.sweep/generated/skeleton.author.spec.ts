// Author spec for the "skeleton" entry (§18). The generated skeleton.spec.ts carries the generic layers
// (frame, text, sizing, contrast, motion, gestures, a11y); THIS file adds what only the contract's prose
// can say -- the two props[].effect branches and the declared state's visible signature. Every title
// carries `@skeleton`, so `--grep @skeleton` selects exactly this file.
//
// The entry declines the rest of the list, so nothing is asserted for it -- the contract says so in as
// many words: `events: []` (nothing is routed), `keyboard: {}` (no key map to walk), `focus.entry` and
// `focus.return` both `null` (a presentational placeholder takes no focus and returns none), and
// `stressArgs: {}` in Skeleton.fixtures (every declared part is `text: none` -- a placeholder bar is a
// fixed box whose width never comes from measuring text, so there is no string to stress).
import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { openStory, type Entry } from '../harness/story';

const BASE = process.env.SB_URL ?? 'http://127.0.0.1:6006';
const INDEX = JSON.parse(readFileSync(process.env.SB_INDEX ?? 'storybook-static/index.json', 'utf8'));
const contract = JSON.parse(readFileSync(new URL('../../contract.json', import.meta.url), 'utf8'));
const C = (contract as any).components.find((k: any) => k.id === 'skeleton');
const THEME = 'light';

const STORIES: Entry[] = (Object.values(INDEX.entries) as Entry[])
  .filter((e) => e.type === 'story' && e.title.endsWith('/Skeleton'))
  .map((e) => ({ ...e, sizing: (C as any).sizing }));
const story = (name: string): Entry => {
  const e = STORIES.find((s) => s.name === name);
  if (!e) throw new Error(`the Skeleton group has no "${name}" story`);
  return e;
};

const part = (name: string) => `[data-part="${name}"]`;
const partOf = (page: Page, name: string) => page.locator(part(name)).first();

/** A length token resolved through a real element, so the reference is the token's own computed value
 *  and never a number written here -- a literal drifts the moment the token moves. */
const lengthOf = (page: Page, token: string) =>
  page.evaluate((token) => {
    const probe = document.createElement('div');
    probe.style.cssText = `position:absolute;left:-9999px;top:0;width:var(--${token});height:var(--${token})`;
    document.body.append(probe);
    const r = probe.getBoundingClientRect();
    probe.remove();
    return { w: r.width, h: r.height };
  }, token);

/** A colour token resolved the SAME way, so the ink is measured against the declaration, not a literal. */
const colorOf = (page: Page, token: string) =>
  page.evaluate((token) => {
    const probe = document.createElement('span');
    probe.style.setProperty('background-color', `var(--${token})`);
    document.body.append(probe);
    const v = getComputedStyle(probe).backgroundColor;
    probe.remove();
    return v;
  }, token);

// ── props[].effect — one exact expect per declared effect ────────────────────────────────────────────
// The entry declares two, both with a non-null `effect`, so neither is skipped. Each is driven by the
// story whose own args ARE that `effect.when` (Table → variant=table, Heatmap → variant=heatmap).

test('skeleton prop variant=table reserves the table row height and fills the frame it is consumed in @skeleton', async ({ page }) => {
  await openStory(page, BASE, story('Table'), THEME);
  const root = partOf(page, 'root');
  // The reserved dimension IS the row height the table component renders its rows at -- the same token
  // ("component.table.row.height") the table's own consumption frames reserve against.
  const row = await lengthOf(page, 'component-table-row-height');
  const heights = await page.locator(part('item')).evaluateAll((els) => els.map((e) => e.getBoundingClientRect().height));
  expect(heights.length > 0 && heights.every((h) => Math.abs(h - row.h) <= 1), 'every reserved row equals the table row height token').toBe(true);
  const [rootW, widths] = [await root.evaluate((e) => e.getBoundingClientRect().width), await page.locator(part('item')).evaluateAll((els) => els.map((e) => e.getBoundingClientRect().width))];
  expect(widths.every((w) => Math.abs(w - rootW) <= 1), 'every reserved row spans the frame the table is drawn in, never a width of its own').toBe(true);
});

test('skeleton prop variant=heatmap reserves one heat-cell square per x/y pair @skeleton', async ({ page }) => {
  await openStory(page, BASE, story('Heatmap'), THEME);
  const cell = await lengthOf(page, 'component-heat-cell-size');
  const boxes = await page.locator(part('skeleton')).evaluateAll((els) => els.map((e) => { const r = e.getBoundingClientRect(); return [r.width, r.height]; }));
  expect(boxes.length, 'the matrix reserves real cells').toBeGreaterThan(0);
  expect(
    boxes.every(([w, h]) => Math.abs(w - cell.w) <= 1 && Math.abs(h - cell.h) <= 1),
    'every reserved cell is the heat matrix square -- one --component-heat-cell-size square per x/y pair',
  ).toBe(true);
});

// ── states — each declared state's visible difference ────────────────────────────────────────────────
// The entry declares ONE state (`loading`) and the frame IS loading in every render, so no arg reaches it
// and there is no second state to differ from. Its visible difference is that the placeholder paints its
// own ink rather than reading as an empty box.

test('skeleton state loading is carried on the root and every block paints the skeleton ink @skeleton', async ({ page }) => {
  await openStory(page, BASE, story('Loading'), THEME);
  expect(await partOf(page, 'root').getAttribute('data-state'), 'the loading state is carried by the root').toContain('loading');
  const ink = await colorOf(page, 'color-skeleton-ink');
  const painted = await page.locator(part('skeleton')).evaluateAll((els) => els.map((e) => getComputedStyle(e).backgroundColor));
  expect(painted.length > 0 && painted.every((c) => c === ink), 'the loading frame is visible because every placeholder block paints the skeleton ink').toBe(true);
});
