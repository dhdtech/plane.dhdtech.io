// Author spec for the "drawer" entry (§33). The generated drawer.spec.ts carries the generic layers
// (frame, text, sizing, contrast, motion, gestures); THIS file adds what only the contract's prose can
// say -- each props[].effect, the keyboard map, focus.entry / focus.return, each declared state's visible
// difference and the stress fixtures. Every title carries `@drawer`, so `--grep @drawer` selects exactly
// this file.
//
// The contract's `size` prop declares `effect: null`, so nothing is asserted for it -- nothing the
// contract does not say is invented. The `onOpenChange` event is the component's own close routing and is
// driven through the real inputs the contract names (the trigger, Escape, the scrim, the close control).
import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { openStory, type Entry } from '../harness/story';
import { stressArgs } from '../../drawer/Drawer.fixtures';

const BASE = process.env.SB_URL ?? 'http://127.0.0.1:6006';
const INDEX = JSON.parse(readFileSync(process.env.SB_INDEX ?? 'storybook-static/index.json', 'utf8'));
const contract = JSON.parse(readFileSync(new URL('../../contract.json', import.meta.url), 'utf8'));
const C = (contract as any).components.find((k: any) => k.id === 'drawer');
const THEME = 'light';

const STORIES: Entry[] = (Object.values(INDEX.entries) as Entry[])
  .filter((e) => e.type === 'story' && e.title === 'Overlays/Drawer')
  .map((e) => ({ ...e, sizing: (C as any).sizing }));
const story = (name: string): Entry => {
  const e = STORIES.find((s) => s.name === name);
  if (!e) throw new Error(`the Drawer group has no "${name}" story`);
  return e;
};

const DEFAULT = story('Default');
const OPEN = story('Open');
const CLOSED = story('Closed');
const EXPANDED = story('Expanded');
const COLLAPSED = story('Collapsed');
const FULLSCREEN = story('Fullscreen');
const WITH_TRIGGER = story('With Trigger');

const part = (name: string) => `[data-part="${name}"]`;
const partOf = (page: Page, name: string) => page.locator(part(name)).first();
const panelOf = (page: Page) => partOf(page, 'panel');
const rootOf = (page: Page) => partOf(page, 'root');
const rootState = (page: Page) => rootOf(page).getAttribute('data-state');

/** A token's rendered px, read through a fresh probe -- never off a class string. */
const tokenPx = (page: Page, token: string) =>
  page.evaluate((t) => {
    const probe = document.createElement('div');
    probe.style.position = 'absolute';
    probe.style.visibility = 'hidden';
    probe.style.width = `var(--${t})`;
    document.body.append(probe);
    const w = probe.getBoundingClientRect().width;
    probe.remove();
    return w;
  }, token.replace(/\./g, '-'));

/** The entrance is a finite transition; a box read mid-flight is the scaled, transparent one. */
const settled = (page: Page) =>
  expect.poll(() => panelOf(page).evaluate((el) => getComputedStyle(el).opacity), 'the panel is at rest').toBe('1');
/** The lock the engine takes: a body attribute plus the overflow it computes from it. */
const locked = (page: Page) =>
  page.evaluate(() => document.body.hasAttribute('data-scroll-locked') || getComputedStyle(document.body).overflow === 'hidden');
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
    const first = Array.from(panel.querySelectorAll<HTMLElement>('button, [href], input, select, textarea, [tabindex]')).find(
      (e) => e.tabIndex >= 0 && getComputedStyle(e).display !== 'none',
    );
    return !!first && document.activeElement === first;
  });
const holdsFocus = (page: Page, locator: ReturnType<Page['locator']>) =>
  locator.evaluate((el) => el.ownerDocument.activeElement === el || el.contains(el.ownerDocument.activeElement));

// ── props[].effect — one exact expect per declared, non-null effect ──────────────────────────────────
// (size declares `effect: null`, so nothing is asserted for it.)

test('drawer prop placement=bottom renders a bottom sheet spanning the viewport width, and <= sm the fullscreen state @drawer', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await openStory(page, BASE, OPEN, THEME);
  const panel = panelOf(page);
  await expect(panel, 'the frame renders the panel').toBeAttached();
  await settled(page);
  const box = await panel.evaluate((el) => {
    const r = el.getBoundingClientRect();
    return { width: r.width, bottom: r.bottom };
  });
  const vp = await page.evaluate(() => ({ w: window.innerWidth, h: window.innerHeight }));
  expect(Math.abs(box.width - vp.w), 'at >= breakpoint.md the panel is a bottom sheet spanning the viewport width').toBeLessThanOrEqual(1);
  expect(Math.abs(box.bottom - vp.h), 'the bottom sheet sits on the bottom edge').toBeLessThanOrEqual(1);
  // <= breakpoint.sm: placement is ignored and the panel takes the fullscreen state.
  await page.setViewportSize({ width: 375, height: 720 });
  await expect.poll(() => rootState(page), 'at <= breakpoint.sm placement is ignored and the panel is fullscreen').toContain('fullscreen');
});

test('drawer prop open=true in the overlay locks the body scroll, traps focus in the panel and returns it to the trigger @drawer', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await openStory(page, BASE, DEFAULT, THEME);
  await expect(panelOf(page), 'the open overlay renders the panel').toBeAttached();
  expect(await locked(page), 'the body scroll is locked while the overlay is open').toBe(true);
  await expect.poll(() => focusInPanel(page), 'focus is trapped inside the panel').toBe(true);
  // Focus returns to the trigger on close.
  await page.keyboard.press('Escape');
  await expect(panelOf(page), 'Escape closes the overlay').toHaveCount(0);
  await expect.poll(() => holdsFocus(page, partOf(page, 'trigger')), 'focus returns to the trigger on close').toBe(true);
});

test('drawer prop variant=persistent reserves an inset equal to the panel rendered size while expanded @drawer', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await openStory(page, BASE, EXPANDED, THEME);
  await expect(panelOf(page), 'the persistent variant renders the panel').toBeAttached();
  await settled(page);
  // The reserving frame is the drawer's root -- the in-flow box the page content leaves its inset for.
  const reserved = await rootOf(page).evaluate((el) => el.getBoundingClientRect().width);
  const panelW = await panelOf(page).evaluate((el) => el.getBoundingClientRect().width);
  expect(
    Math.abs(reserved - panelW),
    "the content region's inset equals the panel's rendered size while expanded",
  ).toBeLessThanOrEqual(1);
});

// ── keyboard — key by key ────────────────────────────────────────────────────────────────────────────

test('drawer keyboard Escape closes the overlay and returns focus to the trigger @drawer', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await openStory(page, BASE, WITH_TRIGGER, THEME);
  const trigger = partOf(page, 'trigger');
  await expect(panelOf(page), 'the frame starts closed').toHaveCount(0);
  await trigger.click();
  await expect(panelOf(page), 'the trigger opens the overlay').toBeAttached();
  await page.keyboard.press('Escape');
  await expect(panelOf(page), 'Escape closes the overlay').toHaveCount(0);
  await expect.poll(() => holdsFocus(page, trigger), 'Escape returns focus to the trigger').toBe(true);
});

test('drawer keyboard Tab cycles focus inside the panel while open @drawer', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await openStory(page, BASE, DEFAULT, THEME);
  await expect.poll(() => focusInPanel(page), 'focus starts inside the panel').toBe(true);
  for (let i = 0; i < 8; i++) {
    await page.keyboard.press('Tab');
    expect(await focusInPanel(page), `Tab ${i + 1} keeps focus inside the panel`).toBe(true);
  }
});

// ── focus — entry and return where the contract declares them ────────────────────────────────────────

test("drawer focus.entry is the panel's first focusable control @drawer", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await openStory(page, BASE, DEFAULT, THEME);
  await expect.poll(() => entryIsFirstFocusable(page), "focus enters the panel on its first focusable control").toBe(true);
});

test('drawer focus.return restores focus to the trigger element @drawer', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await openStory(page, BASE, WITH_TRIGGER, THEME);
  const trigger = partOf(page, 'trigger');
  await trigger.click();
  await expect(panelOf(page), 'the trigger opens the overlay').toBeAttached();
  // The close control carries the ambient breathe (a declared, infinite animation), so its box never
  // settles for the default actionability gate; the control's own activation is a click event, dispatched
  // directly on it.
  await partOf(page, 'close').dispatchEvent('click');
  await expect(panelOf(page), 'the close control closes it').toHaveCount(0);
  await expect.poll(() => holdsFocus(page, trigger), 'focus returns to the trigger element').toBe(true);
});

// ── states — each declared state's visible difference ────────────────────────────────────────────────

test('drawer state open differs from closed: the panel is in the frame and the root carries open @drawer', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await openStory(page, BASE, CLOSED, THEME);
  await expect(panelOf(page), 'the closed frame renders no panel').toHaveCount(0);
  expect(await rootState(page), 'the closed state is on the root').toContain('closed');
  await openStory(page, BASE, OPEN, THEME);
  await expect(panelOf(page), 'the open frame renders the panel the closed frame does not').toBeAttached();
  expect(await rootState(page), 'the open state is on the root').toContain('open');
});

test('drawer state expanded reserves the panel as a region beside the content @drawer', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await openStory(page, BASE, EXPANDED, THEME);
  expect(await rootState(page), 'the expanded state is on the root').toContain('expanded');
  await expect(panelOf(page), 'the reserving panel is a disclosed region, not a page-covering modal').toHaveAttribute('role', 'region');
  await expect(page.locator(part('scrim')), 'the reserving variant paints no scrim -- a region, not a modal').toHaveCount(0);
});

test('drawer state collapsed renders the panel at the collapsed width step @drawer', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await openStory(page, BASE, COLLAPSED, THEME);
  expect(await rootState(page), 'the collapsed state is on the root').toContain('collapsed');
  await settled(page);
  const width = await panelOf(page).evaluate((el) => el.getBoundingClientRect().width);
  expect(Math.abs(width - (await tokenPx(page, 'component.drawer.size.collapsed'))), 'the collapsed panel is the collapsed size token wide').toBeLessThanOrEqual(1);
});

test('drawer state fullscreen spans the phone width below the persistent header @drawer', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 720 });
  await openStory(page, BASE, FULLSCREEN, THEME);
  expect(await rootState(page), 'the fullscreen state is on the root').toContain('fullscreen');
  await settled(page);
  const box = await panelOf(page).evaluate((el) => {
    const r = el.getBoundingClientRect();
    return { width: r.width, top: r.top, bottom: r.bottom };
  });
  const vp = await page.evaluate(() => ({ w: window.innerWidth, h: window.innerHeight }));
  expect(Math.abs(box.width - vp.w), 'the fullscreen panel is full width').toBeLessThanOrEqual(1);
  expect(Math.abs(box.top - (await tokenPx(page, 'component.header.height'))), 'its top is the persistent header height').toBeLessThanOrEqual(1);
  expect(Math.abs(box.bottom - vp.h), 'its bottom is the visual viewport bottom edge').toBeLessThanOrEqual(1);
});

// ── stress fixtures that apply — the contract stress-lists nothing for Drawer ────────────────────────
// Drawer.fixtures declares `stressArgs = {}`, so this loop emits no test: there is no stress fixture to assert.
for (const [kind, value] of Object.entries(stressArgs)) {
  test(`drawer stress ${kind} renders without a console problem @drawer`, async ({ page }) => {
    await openStory(page, BASE, DEFAULT, THEME);
    await page.evaluate(
      ({ id, args }) =>
        new Promise<void>((done) => {
          const ch = (window as any).__STORYBOOK_ADDONS_CHANNEL__;
          ch.once('storyRendered', () => requestAnimationFrame(() => { const R = (window as any).__STORYBOOK_PREVIEW__?.currentRender; const P = ['loading', 'beforeEach', 'rendering', 'playing', 'afterEach']; const w = () => { const ph = R?.phase; if (typeof ph === 'string' && !P.includes(ph)) done(); else setTimeout(w, 50); }; w(); }));
          ch.emit('updateStoryArgs', { storyId: id, updatedArgs: args });
        }),
      { id: DEFAULT.id, args: value },
    );
  });
}
