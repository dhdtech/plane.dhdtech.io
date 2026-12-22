// Author spec for the "popover" entry (§35). The generated popover.spec.ts carries the generic layers
// (frame, text, sizing, contrast, motion, gestures, overlay); THIS file adds what only the contract's prose
// can say -- each props[].effect, the keyboard map, focus.entry / focus.return, each declared state's
// visible difference and the stress fixtures. Every title carries `@popover`, so `--grep @popover` selects
// exactly this file.
//
// The `anchor` effect is driven through the component's OWN channel (the `updateStoryArgs` emit the harness
// uses at `story.ts:92`): an anchor is an `ElementRef` -- a live node -- which JSON-cloned args cannot
// carry, so the element is built IN-PAGE and handed to the same `updateStoryArgs` the harness emits.
import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { openStory, setArgs, type Entry } from '../harness/story';
import { stressArgs } from '../../popover/Popover.fixtures';

const BASE = process.env.SB_URL ?? 'http://127.0.0.1:6006';
const INDEX = JSON.parse(readFileSync(process.env.SB_INDEX ?? 'storybook-static/index.json', 'utf8'));
const contract = JSON.parse(readFileSync(new URL('../../contract.json', import.meta.url), 'utf8'));
const C = (contract as any).components.find((k: any) => k.id === 'popover');
const THEME = 'light';

const STORIES: Entry[] = (Object.values(INDEX.entries) as Entry[])
  .filter((e) => e.type === 'story' && e.title.endsWith('/Popover'))
  .map((e) => ({ ...e, sizing: (C as any).sizing }));
const story = (name: string): Entry => {
  const e = STORIES.find((s) => s.name === name);
  if (!e) throw new Error(`the Popover group has no "${name}" story`);
  return e;
};

const DEFAULT = story('Default');
const OPEN = story('Open');
const CLOSED = story('Closed');

// `openStory` returns BEFORE the story's play has finished. Measured on Default: the root is still toggling
// at t=1180..1260 ms (closed/open/closed/open) and `storyRendered` fires at t=1792 ms, AFTER the last
// toggle -- so the post-play `storyRendered` is the frame-at-rest signal, and every read waits for it.
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    const w = window as any;
    w.__storyRendered = 0;
    const t = setInterval(() => {
      const ch = w.__STORYBOOK_ADDONS_CHANNEL__;
      if (ch && !w.__srHooked) {
        w.__srHooked = true;
        ch.on('storyRendered', () => { w.__storyRendered += 1; });
        clearInterval(t);
      }
    }, 5);
  });
});
const settle = (page: Page) =>
  page.waitForFunction(() => (window as any).__storyRendered > 0, undefined, { timeout: 20000 });

const part = (name: string) => `[data-part="${name}"]`;
const partOf = (page: Page, name: string) => page.locator(part(name)).first();
const panelOf = (page: Page) => partOf(page, 'panel');
const rootOf = (page: Page) => partOf(page, 'root');
const rootState = (page: Page) => rootOf(page).getAttribute('data-state');
const holdsFocus = (page: Page, locator: ReturnType<Page['locator']>) =>
  locator.evaluate((el) => el.ownerDocument.activeElement === el || el.contains(el.ownerDocument.activeElement));
const focusInPanel = (page: Page) =>
  page.evaluate(() => {
    const p = document.querySelector('[data-part="panel"]');
    return !!p && p.contains(document.activeElement);
  });
/** The panel's first focusable control, per the contract's focus.entry -- the element active === it. */
const entryIsFirstFocusable = (page: Page) =>
  page.evaluate(() => {
    const panel = document.querySelector('[data-part="panel"]');
    if (!panel) return false;
    const first = panel.querySelector<HTMLElement>(
      'button, a[href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
    );
    return !!first && panel.contains(document.activeElement) && document.activeElement === first;
  });

/** Build a live anchor element IN-PAGE and hand it to the component through the same channel the harness
 *  uses. Args are JSON-cloned by `setArgs`, and an `ElementRef` is a node, so a ref cannot travel as an
 *  arg -- the element has to be constructed where the story is. */
const driveAnchor = (page: Page, storyId: string, css: string) =>
  page.evaluate(({ id, css }) => {
    const a = document.createElement('div');
    a.id = 'popover-anchor';
    a.style.cssText = `position:fixed;${css}`;
    document.body.appendChild(a);
    (window as any).__STORYBOOK_ADDONS_CHANNEL__.emit('updateStoryArgs', {
      storyId: id,
      updatedArgs: { anchor: a, open: true },
    });
  }, { id: storyId, css });

// ── props[].effect — one exact expect per declared effect ────────────────────────────────────────────

test('popover prop anchor positions the panel against that anchor element @popover', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await openStory(page, BASE, DEFAULT, THEME);
  await settle(page);
  // The anchor is pinned hard against the viewport top. There is no room above it, so a placement resolved
  // against THAT element flips the panel to `bottom`; a panel positioned against its mid-screen trigger
  // stays `top`. `data-side` is the side the engine resolved from the anchor -- where the panel is placed.
  await driveAnchor(page, DEFAULT.id, 'left:600px;top:6px;width:80px;height:40px');
  await expect.poll(
    () => panelOf(page).getAttribute('data-side'),
    { message: 'the panel is positioned relative to the anchor element, not the trigger' },
  ).toBe('bottom');
});

test('popover prop placement flips to the opposite placement when the declared side overflows the viewport @popover', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await settle(page);
  // Pin the trigger to the viewport top, so the declared `top` has no room and the collision middleware
  // must flip it. A later re-position would already have resolved `top`.
  await page.addStyleTag({
    content: '[data-part="root"]{position:fixed!important;top:0!important;left:50%!important;transform:translateX(-50%)!important}',
  });
  await setArgs(page, DEFAULT.id, { placement: 'top', open: true });
  await expect.poll(
    () => panelOf(page).getAttribute('data-side'),
    { message: 'the engine flips the overflowing top to its opposite, bottom' },
  ).toBe('bottom');
});

test('popover prop open=true renders the panel with role=dialog and moves focus into it @popover', async ({ page }) => {
  await openStory(page, BASE, CLOSED, THEME);
  await settle(page);
  await setArgs(page, CLOSED.id, { open: true });
  const panel = panelOf(page);
  await expect(panel, 'open=true renders the panel the closed frame does not').toBeAttached();
  expect(await panel.getAttribute('role'), 'the panel renders with role=dialog').toBe('dialog');
  await expect.poll(() => focusInPanel(page), 'focus moves into the panel').toBe(true);
});

// ── keyboard — key by key ─────────────────────────────────────────────────────────────────────────────

test('popover keyboard Escape closes the panel and returns focus to the trigger @popover', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await settle(page);
  await expect(panelOf(page), 'the frame starts open').toBeAttached();
  const trigger = partOf(page, 'trigger');
  await page.keyboard.press('Escape');
  await expect(panelOf(page), 'Escape closes the panel').toHaveCount(0);
  await expect.poll(() => holdsFocus(page, trigger), 'Escape returns focus to the trigger').toBe(true);
});

test('popover keyboard Enter opens the panel from the trigger @popover', async ({ page }) => {
  await openStory(page, BASE, CLOSED, THEME);
  await settle(page);
  await expect(panelOf(page), 'the frame starts closed').toHaveCount(0);
  await partOf(page, 'trigger').focus();
  await page.keyboard.press('Enter');
  await expect(panelOf(page), 'Enter on the trigger opens the panel').toBeAttached();
});

test('popover keyboard Space opens the panel from the trigger @popover', async ({ page }) => {
  await openStory(page, BASE, CLOSED, THEME);
  await settle(page);
  await expect(panelOf(page), 'the frame starts closed').toHaveCount(0);
  await partOf(page, 'trigger').focus();
  await page.keyboard.press('Space');
  await expect(panelOf(page), 'Space on the trigger opens the panel').toBeAttached();
});

// ── focus — entry and return where the contract declares them ─────────────────────────────────────────

test("popover focus.entry is the panel's first focusable control @popover", async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await settle(page);
  await expect.poll(() => entryIsFirstFocusable(page), 'focus enters the panel on its first focusable control').toBe(true);
});

test('popover focus.return restores focus to the anchor trigger @popover', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await settle(page);
  const trigger = partOf(page, 'trigger');
  await expect(panelOf(page), 'the frame starts open').toBeAttached();
  await page.keyboard.press('Escape');
  await expect(panelOf(page), 'Escape closes it').toHaveCount(0);
  await expect.poll(() => holdsFocus(page, trigger), 'focus returns to the anchor trigger').toBe(true);
});

// ── states — each declared state's visible difference ─────────────────────────────────────────────────

test('popover state open draws its panel and carries the open state @popover', async ({ page }) => {
  await openStory(page, BASE, OPEN, THEME);
  await settle(page);
  expect(await rootState(page), 'the open state is carried on the root').toContain('open');
  await expect(panelOf(page), 'the open state renders its panel').toBeAttached();
});

test('popover state closed renders no panel over the resting trigger @popover', async ({ page }) => {
  await openStory(page, BASE, CLOSED, THEME);
  await settle(page);
  expect(await rootState(page), 'the closed state is carried on the root').toContain('closed');
  await expect(panelOf(page), 'the closed state renders no panel the open state shows').toHaveCount(0);
});

// ── stress fixtures that apply — the component declares none ──────────────────────────────────────────
// Popover.fixtures declares `stressArgs = {}`, so this loop emits no test: there is no stress fixture to
// assert. The loop is kept as the contract's hook, never as a pretend pass.
for (const [kind, value] of Object.entries(stressArgs)) {
  test(`popover stress ${kind} renders without a console problem @popover`, async ({ page }) => {
    await openStory(page, BASE, DEFAULT, THEME);
    await settle(page);
    await setArgs(page, DEFAULT.id, value as Record<string, unknown>);
  });
}
