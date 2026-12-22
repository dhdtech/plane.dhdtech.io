// Author spec for the "spinner" entry (§17). The generated spinner.spec.ts carries the generic layers
// (frame, text, sizing, contrast, motion, gestures); THIS file adds what only the contract's prose can
// say -- each props[].effect, the keyboard map, focus.entry/return, the declared states' visible
// difference and the stress fixtures. Every title carries `@spinner`, so `--grep @spinner` selects
// exactly this file.
//
// The spinner declares almost nothing, and this file asserts nothing it was not told: `size` and `tone`
// are its only props and NEITHER declares an `effect`, `keyboard` is `{}`, `focus.entry` and
// `focus.return` are both null, and `Spinner.fixtures` declares no stress data. What remains is the one
// declared state, `loading`, whose visible treatment is the indeterminate ring (contract-reference §632:
// a state is a visual treatment, not an attribute).
import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { openStory, type Entry } from '../harness/story';
import { stressArgs } from '../../spinner/Spinner.fixtures';

const BASE = process.env.SB_URL ?? 'http://127.0.0.1:6006';
const INDEX = JSON.parse(readFileSync(process.env.SB_INDEX ?? 'storybook-static/index.json', 'utf8'));
const contract = JSON.parse(readFileSync(new URL('../../contract.json', import.meta.url), 'utf8'));
const C = (contract as any).components.find((k: any) => k.id === 'spinner');
const THEME = 'light';

const STORIES: Entry[] = (Object.values(INDEX.entries) as Entry[])
  .filter((e) => e.type === 'story' && e.title.endsWith('/Spinner'))
  .map((e) => ({ ...e, sizing: (C as any).sizing }));
const story = (name: string): Entry => {
  const e = STORIES.find((s) => s.name === name);
  if (!e) throw new Error(`the Spinner group has no "${name}" story`);
  return e;
};

const DEFAULT = story('Default');
const LOADING = story('Loading');

const part = (name: string) => `[data-part="${name}"]`;
const partOf = (page: Page, name: string) => page.locator(part(name)).first();

// ── props[].effect -- one exact expect per declared effect ───────────────────────────────────────────
// The contract declares NO effect on either prop: `size.effect` and `tone.effect` are both null. There
// is no `when` to drive and no `observe` to assert, so this section carries no test -- asserting a size
// or tone behaviour here would assert a fact the contract never stated (contract-reference §8: an
// affordance the contract declares nowhere is a gap row, never a check).

// ── keyboard -- key by key ───────────────────────────────────────────────────────────────────────────
// `keyboard` is `{}`. A spinner is a passive indicator, not a control, so it owns no key.

// ── focus.entry / focus.return -- where the contract declares them ────────────────────────────────────
// Both are null: the spinner is never a tab stop, and there is nowhere for it to return focus to.

// ── states -- each declared state's visible difference ────────────────────────────────────────────────

test('spinner state loading paints the indeterminate ring @spinner', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  // The state is carried, so the DOM names which frame this is...
  const root = partOf(page, 'root');
  expect(await root.getAttribute('data-state'), 'the declared loading state is carried on the root').toContain('loading');
  // ...and it is a VISUAL treatment: the ring is painted at a real size and it rotates -- the loop is
  // what makes the frame read as loading, and it is the entry's only state.
  const ring = partOf(page, 'indicator');
  const box = await ring.boundingBox();
  expect((box?.width ?? 0) * (box?.height ?? 0), 'the loading state paints a ring, not an empty box').toBeGreaterThan(0);
  const ink = ring.locator('circle');
  expect(await ink.count(), 'the ring is drawn as one circle').toBe(1);
  expect(await ink.evaluate((el) => getComputedStyle(el).animationName), 'the ring rotates -- loading is visible as motion, never as the attribute alone').not.toBe('none');
});

test('spinner state loading is the same frame in the Loading story as in Default @spinner', async ({ page }) => {
  await openStory(page, BASE, LOADING, THEME);
  const root = partOf(page, 'root');
  expect(await root.getAttribute('data-state'), 'the Loading story reaches the same declared state').toContain('loading');
  expect(await partOf(page, 'indicator').count(), 'the Loading story paints the same ring').toBe(1);
});

// ── stress fixtures that apply ───────────────────────────────────────────────────────────────────────
// `Spinner.fixtures.stressArgs` declares none: the spinner carries no text (both parts are `text: none`,
// §17), so the sweep's string stress has nothing to land on. The loop is kept contract-driven, so the
// day the fixtures gain a stressed prop it is exercised here.
for (const [prop, kinds] of Object.entries(stressArgs)) for (const [kind, value] of Object.entries(kinds as Record<string, unknown>))
  test(`spinner stress ${prop} ${kind} keeps the ring painted @spinner`, async ({ page }) => {
    await openStory(page, BASE, DEFAULT, THEME);
    await page.evaluate(({ storyId, args }) => new Promise<void>((done) => {
      const ch = (window as any).__STORYBOOK_ADDONS_CHANNEL__;
      ch.once('storyRendered', () => requestAnimationFrame(() => { const R = (window as any).__STORYBOOK_PREVIEW__?.currentRender; const P = ['loading', 'beforeEach', 'rendering', 'playing', 'afterEach']; const w = () => { const ph = R?.phase; if (typeof ph === 'string' && !P.includes(ph)) done(); else setTimeout(w, 50); }; w(); }));
      ch.emit('updateStoryArgs', { storyId, updatedArgs: args });
    }), { storyId: DEFAULT.id, args: { [prop]: value } });
    const box = await partOf(page, 'indicator').boundingBox();
    expect((box?.width ?? 0) * (box?.height ?? 0), `the ${prop}=${kind} ring is still painted`).toBeGreaterThan(0);
  });
