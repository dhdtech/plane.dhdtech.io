// Author spec for the "icon" entry (§27). The generated icon.spec.ts carries the generic layers
// (frame, text, sizing, contrast, motion, the axe a11y pass); THIS file adds what only the contract's
// prose can say -- the two props[].effect, and the declared a11y fork (an `img` when a label is
// forwarded, `aria-hidden` when the glyph is decorative). Every title carries `@icon`, so a scoped
// run selects exactly this file.
//
// The contract declares NOTHING else to assert here, and this file invents none of it:
//   * `keyboard` is an empty map                     -> no key to press.
//   * `focus.entry` and `focus.return` are both null -> the glyph takes no focus.
//   * `states` is empty                              -> no state carries a visible difference.
//   * the `.fixtures` stress map is empty (`name`/`size` are strings the sweep's own stress covers)
//                                                    -> no stress fixture applies.
import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { openStory, setArgs, type Entry } from '../harness/story';

const BASE = process.env.SB_URL ?? 'http://127.0.0.1:6006';
const INDEX = JSON.parse(readFileSync(process.env.SB_INDEX ?? 'storybook-static/index.json', 'utf8'));
const contract = JSON.parse(readFileSync(new URL('../../contract.json', import.meta.url), 'utf8'));
const C = (contract as any).components.find((k: any) => k.id === 'icon');
const THEME = 'light';

const STORIES: Entry[] = (Object.values(INDEX.entries) as Entry[])
  .filter((e) => e.type === 'story' && e.title === 'Foundations/Icon')
  .map((e) => ({ ...e, sizing: (C as any).sizing }));
const story = (name: string): Entry => {
  const e = STORIES.find((s) => s.name === name);
  if (!e) throw new Error(`the Icon group has no "${name}" story`);
  return e;
};

const DEFAULT = story('Default');

const part = (name: string) => `[data-part="${name}"]`;
const partOf = (page: Page, name: string) => page.locator(part(name)).first();

/** The pack's own `<svg>` nested in the slot, read as its markup (the drawn glyph, path data and all). */
const glyphMarkup = (page: Page) =>
  page.evaluate(() => {
    const root = document.querySelector('[data-part="root"]');
    const glyph = root?.querySelector('svg');
    return glyph ? glyph.innerHTML : '';
  });

/** The slot's rendered box, and the glyph's rendered box. The nested pack `<svg>` carries
 *  `width/height="100%"`, so its own `getBoundingClientRect` reports the drawn ink (12x13.33 in a 16
 *  slot), not the box it is drawn into; the glyph's RENDERED box is its viewBox mapped to the screen,
 *  which `getScreenCTM` returns. Both keyframes the root runs (`ds-link-enter`, `ds-mdb-bob`) translate
 *  on Y only, so neither box moves. */
const metrics = (page: Page) =>
  page.evaluate(() => {
    const root = document.querySelector('[data-part="root"]') as SVGSVGElement | null;
    const glyph = root?.querySelector('svg') as SVGSVGElement | null;
    const rb = root?.getBoundingClientRect();
    const ctm = glyph?.getScreenCTM() ?? null;
    const vb = glyph?.viewBox?.baseVal ?? null;
    return {
      slot: rb ? { w: rb.width, h: rb.height } : null,
      glyph: ctm && vb ? { w: vb.width * ctm.a, h: vb.height * ctm.d } : null,
    };
  });

// ── props[].effect — one exact expect per declared effect ────────────────────────────────────────────

test('icon prop name=trash renders that glyph from the chosen pack @icon', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await setArgs(page, DEFAULT.id, { name: 'trash', 'aria-label': 'Delete' });
  const trash = await glyphMarkup(page);
  await setArgs(page, DEFAULT.id, { name: 'check', 'aria-label': 'Delete' });
  const check = await glyphMarkup(page);
  expect(
    { drawn: trash.length > 10, selectedByName: trash !== check },
    'the root renders the glyph the name selects, from the pack',
  ).toEqual({ drawn: true, selectedByName: true });
});

test('icon prop size set sizes the glyph to the slot, not the pack intrinsic @icon', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await setArgs(page, DEFAULT.id, { name: 'trash', 'aria-label': 'Delete', size: 'sm' });
  const b = await metrics(page);
  expect(
    {
      glyphFillsSlot:
        !!b.glyph && !!b.slot && Math.abs(b.glyph.w - b.slot.w) <= 1 && Math.abs(b.glyph.h - b.slot.h) <= 1,
      // The pack draws on a 24 grid (Icon.plays.ts asserts the viewBox); `sm` is the 16px step, so a
      // glyph still at 24 would be the pack's intrinsic box, not the slot's.
      notPackIntrinsic: !!b.slot && Math.abs(b.slot.w - 24) > 1,
    },
    "the glyph's rendered box equals the slot's, not the pack's intrinsic size",
  ).toEqual({ glyphFillsSlot: true, notPackIntrinsic: true });
});

// ── a11y — the declared fork: `img` when labelled, `aria-hidden` when decorative ─────────────────────

test('icon a11y with a forwarded aria-label the root is an img carrying that name @icon', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await setArgs(page, DEFAULT.id, { name: 'trash', 'aria-label': 'Delete' });
  const root = partOf(page, 'root');
  expect(
    { role: await root.getAttribute('role'), accessibleName: await root.getAttribute('aria-label') },
    'a labelled glyph is an img carrying the forwarded name',
  ).toEqual({ role: 'img', accessibleName: 'Delete' });
});

test('icon a11y with no label the glyph is hidden from assistive tech @icon', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await setArgs(page, DEFAULT.id, { name: 'trash', 'aria-label': null });
  const root = partOf(page, 'root');
  expect(
    { ariaHidden: await root.getAttribute('aria-hidden'), role: await root.getAttribute('role') },
    'with no label the glyph is decorative, hidden rather than a nameless image',
  ).toEqual({ ariaHidden: 'true', role: null });
});
