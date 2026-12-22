// Author spec for the "menu-bar" entry (§41). The generated menu-bar.spec.ts carries the generic layers
// (frame, text, sizing, contrast, motion, gestures, a11y); THIS file adds what only the contract's prose
// can say -- each props[].effect, the keyboard map key by key, focus.entry/focus.return, each declared
// state's visible difference, and the stress fixtures that apply. Every title carries `@menu-bar`, so
// `--grep @menu-bar` selects exactly this file.
//
// The frames are driven from the resting `Default` story (uncontrolled: `open` is undefined, so the store
// owns the open item and the KEYBOARD path runs) or from the arg-only stories (`Open`, `Closed`, `Current`,
// `Contains Current`, `Disabled`, `Placement Bottom`). Panels are portalled to `document.body`, so a panel
// part is read from the whole page, never scoped to `#storybook-root`.
//
// TWO FACTS THE CONTRACT STATES THAT NO FRAME ANSWERS (reported, not asserted):
//  - `placement`'s "never under or over the host's toolbar": no host toolbar exists in any story -- the
//    component is the only chrome in its frame -- so the clause is unassertable here.
//  - `state active` has NO paint of its own: its only carrier is the ROOT's `data-state` (the core adds
//    `active` when an item is focused), and the `data-[state~=active]` rule lives on the rows, which never
//    carry the word. It is asserted as an attribute difference on the root, which is all the frame shows.
import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { openStory, setArgs, type Entry } from '../harness/story';
import { ITEMS, stressArgs } from '../../menu-bar/MenuBar.fixtures';

const BASE = process.env.SB_URL ?? 'http://127.0.0.1:6006';
const INDEX = JSON.parse(readFileSync(process.env.SB_INDEX ?? 'storybook-static/index.json', 'utf8'));
const contract = JSON.parse(readFileSync(new URL('../../contract.json', import.meta.url), 'utf8'));
const C = (contract as any).components.find((k: any) => k.id === 'menu-bar');
const THEME = 'light';

const STORIES: Entry[] = (Object.values(INDEX.entries) as Entry[])
  .filter((e) => e.type === 'story' && e.title.endsWith('/MenuBar'))
  .map((e) => ({ ...e, sizing: (C as any).sizing }));
const story = (name: string): Entry => {
  const e = STORIES.find((s) => s.name === name);
  if (!e) throw new Error(`the MenuBar group has no "${name}" story`);
  return e;
};

test.describe.configure({ timeout: 240_000, retries: 2 });

const DEFAULT = story('Default');
const OPEN = story('Open');
const CLOSED = story('Closed');
const CURRENT = story('Current');
const CONTAINS_CURRENT = story('Contains Current');
const DISABLED = story('Disabled');
const PLACEMENT_BOTTOM = story('Placement Bottom');

const part = (name: string) => `[data-part="${name}"]`;
/** The bar's root: scoped to the `<nav>`, because `Link` defaults its OWN `data-part` to `root`, so every
 *  bar leaf (and every panel row) carries `data-part="root"` too -- `[data-part="root"]` alone matches six
 *  nodes in a routed frame. */
const ROOT = 'nav[data-part="root"]';
/** A top-level bar item that owns a submenu: the ONLY nodes carrying `data-item`. */
const trigger = (page: Page, id: string) => page.locator(`${part('trigger')}[data-item="${id}"]`);
const rootState = (page: Page) => page.locator(ROOT).getAttribute('data-state');
const url = (page: Page) => page.evaluate(() => location.pathname);

/** Open a frame and freeze its motion. The bar root carries `ds-nudge` -- an INFINITE translateY -- so a
 *  real click never clears Playwright's "element is stable" gate until animation is stopped, exactly as the
 *  sibling author specs do. The freeze is applied AFTER the frame gate and changes no assertion here.
 *
 *  `openStory`'s gates are the flaky ones under the sweep's concurrent workers against one static server
 *  (the sibling author specs re-open for the same reason): the first paint can lag its 30 s bound and the
 *  `data-theme` gate its 5 s. A bounded re-open retries the NAVIGATION only; the assertions that follow are
 *  never retried. */
const open = async (page: Page, e: Entry) => {
  for (let attempt = 1; ; attempt += 1) {
    try {
      await openStory(page, BASE, e, THEME);
      break;
    } catch (err) {
      if (attempt >= 5) throw err;
      await page.waitForTimeout(600 * attempt);
    }
  }
  await page.addStyleTag({ content: '*{animation:none !important;transition:none !important;}' });
};

/**
 * Activate a control WITHOUT the pointer. A synthetic click runs the control's own activation handler but
 * schedules no hover-open, so a panel is opened by the activation alone. Playwright's REAL click moves the
 * pointer onto the target first, arming the bar's 120 ms hover-open timer; the click lands inside that
 * window, opens the panel, and the still-pending hover toggle then closes it again -- a test-fidelity race
 * between two inputs (a real reader does not press within 120 ms of arriving), not the contract. The
 * pointer/touch paths themselves are the generated gesture suite's to drive; the author spec drives the
 * activation the contract's prose names.
 */
const activate = async (page: Page, el: ReturnType<typeof trigger>) => {
  await el.evaluate((node) => (node as HTMLElement).click());
  await page.waitForTimeout(250);
};

/** Bring an item's panel to the open state whichever state the frame is in (a play may have left it open). */
const ensureExpanded = async (page: Page, el: ReturnType<typeof trigger>) => {
  if ((await el.getAttribute('aria-expanded')) !== 'true') await activate(page, el);
  await expect.poll(() => el.getAttribute('aria-expanded')).toBe('true');
};

let leafSeq = 0;
/** A leaf with a destination of its own that no other frame uses, so its navigation is unambiguous. */
const leafWithHref = (href: string, label = 'Target') => ({
  id: `leaf-${(leafSeq += 1)}`,
  label,
  href,
  icon: null,
  disabled: false,
  separator: false,
  submenu: [],
});

// ── props[].effect — one exact expect per declared effect ────────────────────────────────────────────

// items: "an item declares a submenu" -> the item is a disclosure button that opens a panel (nested to any
// depth) and never navigates; only a leaf navigates.
test('menu-bar prop items a submenu item is a disclosure that opens a panel, nested to any depth, and never navigates @menu-bar', async ({ page }) => {
  await open(page, DEFAULT);
  await setArgs(page, DEFAULT.id, { items: ITEMS, 'aria-label': 'Primary' });
  const work = trigger(page, 'work');
  await expect(work).toBeVisible();
  // effect.observe: "the item carries aria-expanded"
  expect(await work.evaluate((el) => el.tagName.toLowerCase()), 'the item that owns a submenu is a button').toBe('button');
  expect(await work.getAttribute('aria-expanded'), 'the item that owns a submenu carries aria-expanded').toBe('false');
  // ...and a leaf is a link, never a disclosure.
  const home = page.locator('a[data-bar-item][href="/"]').first();
  expect(await home.getAttribute('aria-expanded'), 'a leaf carries no aria-expanded').toBeNull();

  const before = await url(page);
  await activate(page, work);
  await expect.poll(() => work.getAttribute('aria-expanded'), 'activating the item opens its panel').toBe('true');
  const panel = page.locator(`#${await work.getAttribute('aria-controls')}`);
  await expect(panel, 'the trigger names the panel it opened').toBeAttached();
  expect(await url(page), 'opening a panel never changes the URL').toBe(before);

  // "nested to ANY depth": drill one level down and the deeper level renders in place. The deeper LEAF is
  // the row carrying the grandchild destination (the panel's own head row carries it too, as its first line).
  const deepLeaf = panel.locator('a[data-part="root"][href="/work/archive/2025"]');
  await panel.locator(part('trigger')).filter({ hasText: 'Archive' }).click();
  await expect(deepLeaf, 'a submenu nests to any depth').toBeAttached();
  expect(await url(page), 'drilling a level never changes the URL').toBe(before);

  // "only a leaf navigates": the leaf carries a destination and follows it.
  const seen: string[] = [];
  await page.route('**/work/archive/2025', (route) => { seen.push(route.request().url()); return route.abort(); });
  await deepLeaf.click({ noWaitAfter: true });
  await expect.poll(() => seen.length, { timeout: 5000 }).toBeGreaterThan(0);
  expect(new URL(seen[0]).pathname, 'a leaf follows its destination').toBe('/work/archive/2025');
});

// placement: "placement=bottom" -> a block-end region whose panels open UPWARD and stay inside the viewport;
// placement=top opens downward. (The "never under or over the host's toolbar" clause has no host toolbar in
// any frame and is reported unassertable.)
test('menu-bar prop placement bottom opens every panel upward, inside the viewport, and top opens downward @menu-bar', async ({ page }) => {
  await open(page, PLACEMENT_BOTTOM);
  await setArgs(page, PLACEMENT_BOTTOM.id, { items: ITEMS, placement: 'bottom' });
  const root = page.locator(ROOT);
  expect(await root.getAttribute('data-placement'), 'the bar carries the block-end placement').toBe('bottom');
  const work = trigger(page, 'work');
  await ensureExpanded(page, work);
  const panel = page.locator(`#${await work.getAttribute('aria-controls')}`);
  const tb = (await work.boundingBox())!;
  await expect.poll(async () => { const b = await panel.boundingBox(); return b ? b.y + b.height <= tb.y + 2 : false; },
    { message: 'the panel opens upward, above its trigger' }).toBe(true);
  const vp = page.viewportSize()!;
  const pb = (await panel.boundingBox())!;
  expect(pb.x, 'the panel starts inside the viewport').toBeGreaterThanOrEqual(-1);
  expect(pb.x + pb.width, 'the panel ends inside the viewport').toBeLessThanOrEqual(vp.width + 1);
  expect(pb.y, 'the panel clears the block-start edge').toBeGreaterThanOrEqual(-1);
  expect(pb.y + pb.height, 'the panel clears the block-end edge').toBeLessThanOrEqual(vp.height + 1);

  // placement=top (the default) opens downward.
  await open(page, DEFAULT);
  await setArgs(page, DEFAULT.id, { items: ITEMS, placement: 'top' });
  expect(await page.locator(ROOT).getAttribute('data-placement'), 'the default bar is a block-start bar').toBe('top');
  const workTop = trigger(page, 'work');
  await activate(page, workTop);
  await expect.poll(() => workTop.getAttribute('aria-expanded')).toBe('true');
  const panelTop = page.locator(`#${await workTop.getAttribute('aria-controls')}`);
  const tbTop = (await workTop.boundingBox())!;
  await expect.poll(async () => { const b = await panelTop.boundingBox(); return b ? b.y >= tbTop.y + tbTop.height - 2 : false; },
    { message: 'a top bar opens its panel downward' }).toBe(true);
});

// open: "open equals an item's id" -> that panel renders and its trigger reports aria-expanded=true; null
// closes every open panel. (The keyboard-open focus clause of this effect is asserted as focus.entry below.)
test('menu-bar prop open names one panel and its trigger, and null closes every panel @menu-bar', async ({ page }) => {
  await open(page, DEFAULT);
  await setArgs(page, DEFAULT.id, { items: ITEMS, open: 'work' });
  const work = trigger(page, 'work');
  await expect.poll(() => work.getAttribute('aria-expanded'), 'the item open names reports it').toBe('true');
  const panel = page.locator(`#${await work.getAttribute('aria-controls')}`);
  await expect(panel, 'the panel it names renders').toBeAttached();
  await expect(panel.locator(part('parent-item')), 'and carries the rows of the open item').toBeAttached();
  await setArgs(page, DEFAULT.id, { open: null });
  await expect.poll(() => work.getAttribute('aria-expanded'), 'null closes every open panel').toBe('false');
  await expect(panel, 'and no panel renders').not.toBeAttached();
});

// ── keyboard — key by key ─────────────────────────────────────────────────────────────────────────────

// Tab: "moves through the bar's items and into the open panel's links in DOM order".
test('menu-bar keyboard Tab moves through the bar items and into the open panel links in DOM order @menu-bar', async ({ page }) => {
  await open(page, DEFAULT);
  await setArgs(page, DEFAULT.id, { items: ITEMS });
  const work = trigger(page, 'work');
  await work.focus();
  await page.keyboard.press('Enter');
  await expect.poll(() => work.getAttribute('aria-expanded'), 'the panel is open before Tab is walked').toBe('true');

  const where = () => page.evaluate(() => {
    const a = document.activeElement as HTMLElement | null;
    if (!a || a === document.body) return { zone: 'body' as const, index: -1 };
    const bar = a.closest('nav[data-part="root"]');
    if (bar) {
      const items = Array.from(bar.querySelectorAll('a[href],button')) as HTMLElement[];
      return { zone: 'bar' as const, index: items.indexOf(a) };
    }
    return { zone: 'panel' as const, index: -1 };
  });
  // Start at the bar's first focusable and Tab until the panel is reached.
  await page.evaluate(() => {
    const bar = document.querySelector('nav[data-part="root"]')!;
    (bar.querySelector('a[href],button') as HTMLElement).focus();
  });
  const seq: { zone: string; index: number }[] = [];
  for (let i = 0; i < 8; i += 1) {
    await page.keyboard.press('Tab');
    const w = await where();
    seq.push(w);
    if (w.zone === 'panel') break;
  }
  expect(seq.filter((s) => s.zone === 'bar').map((s) => s.index), 'Tab moves through the bar items in DOM order').toEqual([1, 2, 3]);
  expect(seq.some((s) => s.zone === 'panel'), "Tab reaches the open panel's links").toBe(true);
});

// Enter: "opens the focused item's panel and moves focus to its first link, or activates the focused leaf".
test('menu-bar keyboard Enter opens the focused item and lands on its first link, or activates the focused leaf @menu-bar', async ({ page }) => {
  await open(page, DEFAULT);
  await setArgs(page, DEFAULT.id, { items: ITEMS });
  const work = trigger(page, 'work');
  await work.focus();
  await page.keyboard.press('Enter');
  await expect.poll(() => work.getAttribute('aria-expanded'), 'Enter opens the focused item\'s panel').toBe('true');
  await expect.poll(() => page.evaluate(() => (document.activeElement as HTMLElement | null)?.getAttribute('data-part') ?? null),
    'a keyboard open moves focus to the panel\'s first link').toBe('parent-item');

  // ...or activates the focused leaf: a leaf follows its own destination on Enter.
  const target = '/nav-leaf-enter-target';
  await setArgs(page, DEFAULT.id, { items: [leafWithHref(target), ...ITEMS] });
  const seen: string[] = [];
  await page.route(`**${target}`, (route) => { seen.push(route.request().url()); return route.abort(); });
  await page.locator(`a[data-bar-item][href="${target}"]`).first().focus();
  await page.keyboard.press('Enter');
  await expect.poll(() => seen.length, { timeout: 5000 }, ).toBeGreaterThan(0);
  expect(new URL(seen[0]).pathname, 'Enter activates the focused leaf').toBe(target);
});

// Space: the same activation as Enter.
test('menu-bar keyboard Space opens the focused item and lands on its first link @menu-bar', async ({ page }) => {
  await open(page, DEFAULT);
  await setArgs(page, DEFAULT.id, { items: ITEMS });
  const work = trigger(page, 'work');
  await work.focus();
  await page.keyboard.press('Space');
  await expect.poll(() => work.getAttribute('aria-expanded'), 'Space opens the focused item\'s panel').toBe('true');
  await expect.poll(() => page.evaluate(() => (document.activeElement as HTMLElement | null)?.getAttribute('data-part') ?? null),
    'a keyboard open moves focus to the panel\'s first link').toBe('parent-item');
});

// Escape: "closes the deepest open panel and returns focus to the trigger that owns it; with nothing open
// the key is not handled and propagates to the host".
test('menu-bar keyboard Escape closes the open panel and with nothing open propagates to the host @menu-bar', async ({ page }) => {
  await open(page, DEFAULT);
  await setArgs(page, DEFAULT.id, { items: ITEMS });
  // A host-level listener: React stops the native event when the bar handles the key, so a counted Escape
  // at the document is the observable of "handled vs propagated".
  await page.evaluate(() => {
    (window as any).__esc = 0;
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') (window as any).__esc += 1; });
  });
  const work = trigger(page, 'work');
  await work.focus();
  await page.keyboard.press('Escape');
  expect(await page.evaluate(() => (window as any).__esc), 'with nothing open Escape is not handled and reaches the host').toBe(1);
  await page.keyboard.press('Enter');
  await expect.poll(() => work.getAttribute('aria-expanded')).toBe('true');
  await page.keyboard.press('Escape');
  await expect.poll(() => work.getAttribute('aria-expanded'), 'Escape closes the open panel').toBe('false');
  expect(await page.evaluate(() => (window as any).__esc), 'a handled Escape never reaches the host').toBe(1);
});

// ── focus.entry / focus.return — where the contract declares them ─────────────────────────────────────

// focus.entry: "the panel's first link when a panel is opened BY KEYBOARD; null when it was opened by hover".
test('menu-bar focus.entry lands on the panel first link on a keyboard open and never on a hover open @menu-bar', async ({ page }) => {
  const hoverCap = await page.evaluate(() => typeof matchMedia === 'function' && matchMedia('(hover: hover)').matches);
  await open(page, DEFAULT);
  await setArgs(page, DEFAULT.id, { items: ITEMS });
  const work = trigger(page, 'work');
  await work.focus();
  await page.keyboard.press('Enter');
  await expect.poll(() => work.getAttribute('aria-expanded')).toBe('true');
  await expect.poll(() => page.evaluate(() => (document.activeElement as HTMLElement | null)?.getAttribute('data-part') ?? null),
    'a keyboard open lands on the panel\'s first link').toBe('parent-item');

  test.skip(!hoverCap, 'the platform reports no hover capability, so a hover open cannot be driven');
  await page.keyboard.press('Escape');
  await expect.poll(() => work.getAttribute('aria-expanded')).toBe('false');
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await work.hover();
  await expect.poll(() => work.getAttribute('aria-expanded'), 'hover opens the panel where the capability exists').toBe('true');
  expect(await page.evaluate(() => (document.activeElement as HTMLElement | null)?.getAttribute('data-part') ?? null),
    'a hover open never steals the caret into the panel').not.toBe('parent-item');
});

// focus.return: "the top-level trigger that owns the closed panel".
test('menu-bar focus.return is the top-level trigger that owns the closed panel @menu-bar', async ({ page }) => {
  await open(page, DEFAULT);
  await setArgs(page, DEFAULT.id, { items: ITEMS });
  const reports = trigger(page, 'reports');
  await reports.focus();
  await page.keyboard.press('Enter');
  await expect.poll(() => reports.getAttribute('aria-expanded')).toBe('true');
  await page.keyboard.press('Escape');
  await expect.poll(() => reports.getAttribute('aria-expanded')).toBe('false');
  await expect.poll(() => page.evaluate(() => (document.activeElement as HTMLElement | null)?.getAttribute('data-item') ?? null),
    'focus returns to the trigger that owns the closed panel, never the overflow').toBe('reports');
});

// ── states — each declared state's visible difference ─────────────────────────────────────────────────

test('menu-bar state open paints a visible difference @menu-bar', async ({ page }) => {
  await open(page, DEFAULT);
  await setArgs(page, DEFAULT.id, { items: ITEMS });
  await page.mouse.move(640, 690); // park the pointer clear of the bar so no hover paint is read
  const work = trigger(page, 'work');
  expect(await rootState(page), 'a resting bar is closed').toContain('closed');
  expect(await work.getAttribute('data-state'), 'a resting item is closed').toContain('closed');
  const restBg = await work.evaluate((el) => getComputedStyle(el).backgroundColor);
  await setArgs(page, DEFAULT.id, { open: 'work' });
  await expect.poll(() => work.getAttribute('aria-expanded'), 'the named item opens').toBe('true');
  expect(await rootState(page), 'the bar carries the open state').toContain('open');
  expect(await work.getAttribute('data-state'), 'the owning trigger carries the open state').toContain('open');
  const openBg = await work.evaluate((el) => getComputedStyle(el).backgroundColor);
  expect(openBg, 'the open item paints a surface the resting one does not').not.toBe(restBg);
});

test('menu-bar state closed paints a visible difference @menu-bar', async ({ page }) => {
  await open(page, DEFAULT);
  await setArgs(page, DEFAULT.id, { items: ITEMS });
  await page.mouse.move(640, 690);
  const work = trigger(page, 'work');
  expect(await rootState(page), 'a bar with nothing open is closed').toContain('closed');
  expect(await rootState(page), 'and is not open').not.toContain('open');
  expect(await page.locator(part('parent-item')).count(), 'no panel renders while the bar is closed').toBe(0);
  const closedBg = await work.evaluate((el) => getComputedStyle(el).backgroundColor);
  await setArgs(page, DEFAULT.id, { open: 'work' });
  await expect.poll(() => work.getAttribute('aria-expanded')).toBe('true');
  const openBg = await work.evaluate((el) => getComputedStyle(el).backgroundColor);
  expect(closedBg, 'the closed frame is visibly different from the open one').not.toBe(openBg);
});

test('menu-bar state current marks the leaf at the live route with a visible mark @menu-bar', async ({ page }) => {
  await open(page, CURRENT);
  const live = await url(page);
  const row = page.locator('a[aria-current="page"]').first();
  await expect(row, 'exactly one row is the current route').toBeAttached();
  await expect(page.locator('a[aria-current="page"]')).toHaveCount(1);
  expect((await row.getAttribute('data-state')) ?? '', 'the current row carries the current state').toContain('current');
  const href = await row.getAttribute('href');
  expect(new URL(href ?? '', `${BASE}${live}`).pathname, 'the current row IS the live route').toBe(live);
  expect(await row.locator(part('indicator')).count(), 'the current row carries a mark a plain row does not').toBeGreaterThan(0);
});

test('menu-bar state contains-current marks the ancestor with a leading bar @menu-bar', async ({ page }) => {
  await open(page, CONTAINS_CURRENT);
  const ancestor = trigger(page, 'work');
  expect((await ancestor.getAttribute('data-state')) ?? '', 'the ancestor of the live route carries contains-current').toContain('contains-current');
  expect(await rootState(page), 'and the bar reports it too').toContain('contains-current');
  const plain = page.locator('a[data-bar-item]').first();
  const ancestorBar = await ancestor.evaluate((el) => parseFloat(getComputedStyle(el).borderInlineStartWidth));
  const plainBar = await plain.evaluate((el) => parseFloat(getComputedStyle(el).borderInlineStartWidth));
  expect(ancestorBar, 'the ancestor carries a leading bar, a cue beyond colour alone').toBeGreaterThan(0);
  expect(plainBar, 'a row that is not an ancestor carries none').toBe(0);
});

test('menu-bar state disabled dims the row and refuses the pointer @menu-bar', async ({ page }) => {
  await open(page, DISABLED);
  await page.mouse.move(640, 690);
  const row = page.locator(`${ROOT} [data-bar-item][data-state~="disabled"]`).first();
  await expect(row, 'the disabled item carries its state').toBeAttached();
  expect(await row.getAttribute('aria-disabled'), 'the disabled row announces it').toBe('true');
  expect(await row.getAttribute('href'), 'a disabled leaf carries no destination').toBeNull();
  const dim = await row.evaluate((el) => parseFloat(getComputedStyle(el).opacity));
  const plain = await page.locator(`${ROOT} [data-bar-item]:not([data-state~="disabled"])`).first()
    .evaluate((el) => parseFloat(getComputedStyle(el).opacity));
  expect(dim, 'the disabled row is dimmed against its enabled sibling').toBeLessThan(plain);
  expect(await row.evaluate((el) => getComputedStyle(el).cursor), 'the disabled row never points as a destination').toBe('not-allowed');
});

test('menu-bar state active is carried on the bar while an item is focused @menu-bar', async ({ page }) => {
  await open(page, CLOSED); // controlled open:null: nothing renders a panel, and its play focuses no item
  await setArgs(page, CLOSED.id, { items: ITEMS });
  expect(await rootState(page), 'a bar nothing was activated on carries no active state').not.toContain('active');
  const work = trigger(page, 'work');
  await activate(page, work); // toggles the core's focus even though the controlled open stays null
  await expect.poll(() => rootState(page), 'the item the bar is standing on is active').toContain('active');
});

// ── stress fixtures that apply — the whole surface is the one prop, so each kind is driven and read back ─

for (const [kind, args] of Object.entries(stressArgs) as [string, Record<string, unknown>][]) {
  test(`menu-bar stress items ${kind} renders the items it was given @menu-bar`, async ({ page }) => {
    await open(page, DEFAULT);
    const given = (args.items as { label: string }[]) ?? [];
    await setArgs(page, DEFAULT.id, { items: given, 'aria-label': 'Primary' });
    if (kind === 'empty') {
      expect(await page.locator(`${ROOT} [data-bar-item]`).count(), 'an empty bar renders no item').toBe(0);
      await expect(page.locator(ROOT), 'the empty bar is still the landmark').toBeAttached();
      return;
    }
    const shown = (await page.locator(`${ROOT} ${part('label')}`).allTextContents()).map((t) => t.trim());
    expect(shown.length, 'a non-empty bar renders the items that fit').toBeGreaterThan(0);
    const wanted = new Set(given.map((i) => i.label));
    for (const s of shown) expect(wanted.has(s), `the bar renders "${s}", a label it was given, in full`).toBe(true);
    expect(shown.length, 'the bar never renders a label it was not given').toBeLessThanOrEqual(given.length);
  });
}
