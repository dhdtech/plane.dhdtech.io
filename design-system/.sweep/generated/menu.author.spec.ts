// Author spec for the "menu" entry (§13). The generated menu.spec.ts carries the generic layers (frame,
// text, sizing, contrast, motion, gestures, a11y); THIS file adds what only the contract's prose can say --
// each props[].effect, the keyboard map key by key, focus.entry / focus.return, each declared state's
// visible difference and the stress fixtures that apply. Every title carries `@menu`, so `--grep @menu`
// selects exactly this file.
//
// The panel is rendered INSIDE the root (`#storybook-root`), never portalled -- the entry's own
// `[data-portal-of="menu"]` host is empty -- so every part is read inside `#storybook-root`.
//
// Every effect the contract declares is asserted (all three are non-null: `items`, `open`, `label`);
// nothing the contract does not say is invented.
import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { openStory, storyArgs, setArgs, type Entry } from '../harness/story';
import { stressArgs } from '../../menu/Menu.fixtures';

const BASE = process.env.SB_URL ?? 'http://127.0.0.1:6006';
const INDEX = JSON.parse(readFileSync(process.env.SB_INDEX ?? 'storybook-static/index.json', 'utf8'));
const contract = JSON.parse(readFileSync(new URL('../../contract.json', import.meta.url), 'utf8'));
const C = (contract as any).components.find((k: any) => k.id === 'menu');
const THEME = 'light';
/** The declared settle point: a state read right after the dispatching frame can be gone one frame later. */
const SETTLE = 350;

const STORIES: Entry[] = (Object.values(INDEX.entries) as Entry[])
  .filter((e) => e.type === 'story' && e.title === 'Overlays/Menu')
  .map((e) => ({ ...e }));
const story = (name: string): Entry => {
  const e = STORIES.find((s) => s.name === name);
  if (!e) throw new Error(`the Overlays/Menu group has no "${name}" story`);
  return e;
};
const DEFAULT = story('Default');
const OPEN = story('Open');
const CLOSED = story('Closed');
const DISABLED = story('Disabled');
const SELECTED = story('Selected');
const ACTIVE = story('Active');

/**
 * `openStory`'s one flaky gate is the `data-theme` assertion: under the sweep's workers against a single
 * dev server the theme decorator lags its bound. The frame itself is deterministic, so a bounded re-open is
 * enough; the assertions that follow are never retried.
 */
const open = async (page: Page, e: Entry) => {
  for (let attempt = 1; ; attempt++) {
    try {
      return await openStory(page, BASE, e, THEME);
    } catch (err) {
      if (attempt >= 6) throw err;
      await page.waitForTimeout(700 * attempt);
    }
  }
};

const ROOT = '#storybook-root';
const SEL = (name: string) => `${ROOT} [data-part="${name}"]`;
const panel = (page: Page) => page.locator(SEL('panel'));
const items = (page: Page) => page.locator(SEL('item'));
const separators = (page: Page) => page.locator(SEL('separator'));
const trigger = (page: Page) => page.locator(SEL('trigger')).first();
const back = (page: Page) => page.locator(SEL('back'));
const rootState = (page: Page) => page.locator(SEL('root')).getAttribute('data-state');
const activeDesc = (page: Page) => panel(page).getAttribute('aria-activedescendant');
const itemId = (page: Page, i: number) => items(page).nth(i).getAttribute('id');
const focusItem = async (page: Page, i: number) => {
  await items(page).nth(i).focus();
  await page.waitForTimeout(50);
};
/** The index of the item element holding document focus, or -1. */
const focusedItemIndex = (page: Page) =>
  page.evaluate((root) => {
    const els = Array.from(document.querySelector(root)!.querySelectorAll('[data-part="item"]'));
    return els.findIndex((el) => el === document.activeElement);
  }, ROOT);
/** Merge an override into the story's OWN args in-page, then wait for the render to settle. */
const applyArgs = async (page: Page, e: Entry, overrides: Record<string, unknown>) => {
  const base = await storyArgs(page, e.id);
  await setArgs(page, e.id, { ...base, ...overrides });
  await page.waitForTimeout(SETTLE);
};
const opacityOf = (page: Page, loc: ReturnType<typeof page.locator>) =>
  loc.evaluate((el) => parseFloat(getComputedStyle(el).opacity));
const holdsFocus = (page: Page, loc: ReturnType<typeof page.locator>) =>
  loc.evaluate((el) => el.ownerDocument.activeElement === el);
/** Activate through the element's own click: the disabled row carries `aria-disabled` and a Playwright
 *  click's actionability gate can never clear on it, but its own click is the same activation. */
const press = async (page: Page, loc: ReturnType<typeof page.locator>) => {
  await loc.evaluate((el) => (el as HTMLElement).click());
  await page.waitForTimeout(SETTLE);
};

// ── props[].effect — one exact expect per declared, non-null effect ──────────────────────────────────

test('menu prop items: a row declared disabled=true carries aria-disabled=true and does not activate @menu', async ({ page }) => {
  await open(page, DISABLED);
  const row = page.locator(`${SEL('item')}[aria-disabled="true"]`);
  expect(await row.count(), 'the disabled row is in the frame').toBe(1);
  expect(await row.getAttribute('aria-disabled'), 'the disabled row states it').toBe('true');
  const before = await panel(page).count();
  await press(page, row);
  expect(await panel(page).count(), 'a disabled row never activates, so the menu stays open').toBe(before);
});

test('menu prop open=true renders the panel and moves focus to its first item @menu', async ({ page }) => {
  await open(page, CLOSED);
  expect(await panel(page).count(), 'the closed story renders no panel').toBe(0);
  await applyArgs(page, CLOSED, { open: true });
  expect(await panel(page).count(), 'open=true renders the panel').toBe(1);
  expect(await focusedItemIndex(page), 'focus lands on the first item').toBe(0);
});

test('menu prop label sets the trigger’s visible text and its accessible name, overriding the default "Options" @menu', async ({ page }) => {
  await open(page, DEFAULT);
  expect(await trigger(page).getAttribute('aria-label'), 'with no label the accessible name is the catalogue default').toBe('Options');
  await applyArgs(page, DEFAULT, { label: 'Actions' });
  expect(await trigger(page).getAttribute('aria-label'), 'the accessible name is the label').toBe('Actions');
  expect(await trigger(page).locator('[data-part="label"]').first().textContent(), 'the trigger’s visible text is the label').toBe('Actions');
});

// ── keyboard — key by key, the contract’s nine keys ─────────────────────────────────────────────────

test('menu keyboard ArrowDown moves to the next item @menu', async ({ page }) => {
  await open(page, DEFAULT);
  await focusItem(page, 0);
  await page.keyboard.press('ArrowDown');
  await page.waitForTimeout(SETTLE);
  expect(await activeDesc(page), 'ArrowDown moves to the next item').toBe(await itemId(page, 1));
});

test('menu keyboard ArrowUp moves to the previous item @menu', async ({ page }) => {
  await open(page, DEFAULT);
  await focusItem(page, 1);
  await page.keyboard.press('ArrowUp');
  await page.waitForTimeout(SETTLE);
  expect(await activeDesc(page), 'ArrowUp moves to the previous item').toBe(await itemId(page, 0));
});

test('menu keyboard ArrowRight opens the focused item’s submenu @menu', async ({ page }) => {
  await open(page, OPEN);
  await focusItem(page, 0);
  await page.keyboard.press('ArrowRight');
  await page.waitForTimeout(SETTLE);
  expect(await items(page).first().textContent(), 'the submenu is the level shown').toContain('To a project');
  expect(await back(page).count(), 'the drilled level carries its back control').toBe(1);
  expect(await back(page).getAttribute('aria-label'), 'the back control names the parent it returns to').toBe('Move to…');
});

test('menu keyboard ArrowLeft closes the open submenu and returns to its parent @menu', async ({ page }) => {
  await open(page, OPEN);
  await focusItem(page, 0);
  await page.keyboard.press('ArrowRight');
  await page.waitForTimeout(SETTLE);
  expect(await back(page).count(), 'the submenu is open').toBe(1);
  await page.keyboard.press('ArrowLeft');
  await page.waitForTimeout(SETTLE);
  expect(await items(page).first().textContent(), 'ArrowLeft returns to the parent level').toContain('Move to…');
  expect(await back(page).count(), 'the root level carries no back control').toBe(0);
});

test('menu keyboard Enter activates the focused item @menu', async ({ page }) => {
  await open(page, DEFAULT);
  await focusItem(page, 0);
  await page.keyboard.press('Enter');
  await page.waitForTimeout(SETTLE);
  expect(await panel(page).count(), 'activating a leaf closes the menu').toBe(0);
});

test('menu keyboard Space activates the focused item @menu', async ({ page }) => {
  await open(page, DEFAULT);
  await focusItem(page, 0);
  await page.keyboard.press('Space');
  await page.waitForTimeout(SETTLE);
  expect(await panel(page).count(), 'activating a leaf closes the menu').toBe(0);
});

test('menu keyboard Home moves to the first item @menu', async ({ page }) => {
  await open(page, DEFAULT);
  await focusItem(page, 1);
  await page.keyboard.press('Home');
  await page.waitForTimeout(SETTLE);
  expect(await activeDesc(page), 'Home moves to the first item').toBe(await itemId(page, 0));
});

test('menu keyboard End moves to the last item @menu', async ({ page }) => {
  await open(page, DEFAULT);
  await focusItem(page, 0);
  const last = (await items(page).count()) - 1;
  await page.keyboard.press('End');
  await page.waitForTimeout(SETTLE);
  expect(await activeDesc(page), 'End moves to the last selectable item').toBe(await itemId(page, last));
});

test('menu keyboard Escape closes the menu and returns focus to the trigger @menu', async ({ page }) => {
  await open(page, DEFAULT);
  await focusItem(page, 0);
  await page.keyboard.press('Escape');
  await page.waitForTimeout(SETTLE);
  expect(await panel(page).count(), 'Escape closes the menu').toBe(0);
  expect(await holdsFocus(page, trigger(page)), 'focus returns to the trigger').toBe(true);
});

// ── focus — entry and return where the contract declares them ────────────────────────────────────────

/** Click the trigger to open from the closed story, and wait for the `onOpenChange` arg round-trip to
 *  land: the story binds `onOpenChange` to its `open` arg, so a second dispatch (Escape) issued before the
 *  first settles re-opens on the late arg. The wait is for the trigger's own reported state, not a literal. */
const openByTrigger = async (page: Page) => {
  await trigger(page).click();
  await expect.poll(() => panel(page).count(), 'the trigger opens the panel').toBe(1);
  await expect.poll(() => trigger(page).getAttribute('aria-expanded'), 'the trigger reports the open menu').toBe('true');
  await page.waitForTimeout(SETTLE);
};

test('menu focus.entry is the first item when the menu opens @menu', async ({ page }) => {
  await open(page, CLOSED);
  await openByTrigger(page);
  expect(await focusedItemIndex(page), 'focus entry is the first item').toBe(0);
});

test('menu focus.return is the trigger element on close @menu', async ({ page }) => {
  await open(page, CLOSED);
  await openByTrigger(page);
  await page.keyboard.press('Escape');
  await expect.poll(() => panel(page).count(), 'Escape closes the menu').toBe(0);
  expect(await holdsFocus(page, trigger(page)), 'focus returns to the trigger element').toBe(true);
});

// ── states — each declared state's visible difference ────────────────────────────────────────────────

test('menu state open paints the panel @menu', async ({ page }) => {
  await open(page, DEFAULT);
  expect(await rootState(page), 'the open state is on the root').toContain('open');
  expect(await panel(page).count(), 'the open frame paints its panel').toBe(1);
});

test('menu state closed renders no panel @menu', async ({ page }) => {
  await open(page, CLOSED);
  expect(await rootState(page), 'the closed state is on the root').toContain('closed');
  expect(await rootState(page), 'a closed menu is not open').not.toContain('open');
  expect(await panel(page).count(), 'the closed frame renders no panel').toBe(0);
});

test('menu state disabled dims the disabled row against an enabled one @menu', async ({ page }) => {
  await open(page, DISABLED);
  const disabledRow = page.locator(`${SEL('item')}[aria-disabled="true"]`);
  expect(await disabledRow.getAttribute('data-state'), 'the disabled state is on the row').toContain('disabled');
  const enabledRow = page.locator(`${SEL('item')}:not([aria-disabled="true"])`).first();
  expect(
    await opacityOf(page, disabledRow),
    'the disabled row is dimmed against an enabled sibling',
  ).toBeLessThan(await opacityOf(page, enabledRow));
});

test('menu state selected marks the checked row @menu', async ({ page }) => {
  await open(page, SELECTED);
  expect(await rootState(page), 'the selected state is on the root').toContain('selected');
  const checked = page.locator(`${SEL('item')}[role="menuitemcheckbox"][aria-checked="true"]`);
  expect(await checked.count(), 'the checked row is a checkbox item').toBe(1);
  expect(await checked.getAttribute('data-state'), 'and it carries the selected state').toContain('selected');
  const unchecked = page.locator(`${SEL('item')}[role="menuitemcheckbox"][aria-checked="false"]`).first();
  const checkGlyphs = await checked.locator('[data-part="icon"]').count();
  const plainGlyphs = await unchecked.locator('[data-part="icon"]').count();
  expect(checkGlyphs, 'the checked row draws the check glyph the unchecked row does not').toBeGreaterThan(plainGlyphs);
});

test('menu state active marks exactly one row at a time @menu', async ({ page }) => {
  await open(page, ACTIVE);
  expect(await rootState(page), 'the active state is on the root').toContain('active');
  expect(await page.locator(`${SEL('item')}[data-active]`).count(), 'exactly one row is active').toBe(1);
  // A rollover moves the active row. The event is DISPATCHED rather than driven by a pointer move: the
  // long frame's panel lays out below the fold, so a coordinate hover depends on the entrance animation
  // having settled first — which is not this assertion's subject. `mouseover` is the same event React maps
  // to the row's `onMouseEnter`, so it is the identical input the contract's "rollover" names.
  const rollover = async (i: number) => {
    await items(page).nth(i).dispatchEvent('mouseover', { bubbles: true });
    await page.waitForTimeout(SETTLE);
  };
  await rollover(1);
  const before = await activeDesc(page);
  expect(before, 'the rolled-over row is the active one').toBe(await itemId(page, 1));
  await rollover(5);
  expect(await activeDesc(page), 'a rollover moves the active row').toBe(await itemId(page, 5));
  expect(await activeDesc(page), 'and the previous row gives it up').not.toBe(before);
  expect(await page.locator(`${SEL('item')}[data-active]`).count(), 'still exactly one row is active').toBe(1);
});

// ── stress fixtures that apply — the contract stress-lists `items` ───────────────────────────────────
// The GENERATED spec already asserts `no console problem` on each of these; this file asserts the
// contract's own claim — the rows the fixture hands the component still render, row for row.
const rowsOf = (v: unknown): { separator?: boolean }[] => (v as { separator?: boolean }[]) ?? [];
for (const [kind, value] of Object.entries(stressArgs.items)) {
  const entries = rowsOf(value);
  const wantItems = entries.filter((r) => !r.separator).length;
  const wantSeparators = entries.filter((r) => r.separator).length;
  test(`menu stress items:${kind} renders every row the fixture declares @menu`, async ({ page }) => {
    await open(page, DEFAULT);
    await applyArgs(page, DEFAULT, { items: value as unknown[] });
    expect(await panel(page).count(), 'the panel still renders').toBe(1);
    expect(await items(page).count(), 'every non-separator row the fixture declares is one item').toBe(wantItems);
    expect(await separators(page).count(), 'every separator row the fixture declares is one separator').toBe(wantSeparators);
  });
}
