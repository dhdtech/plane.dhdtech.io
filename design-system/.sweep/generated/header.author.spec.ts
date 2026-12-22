// Author spec for the "header" entry (§25). The generated header.spec.ts carries the generic layers
// (frame, text, sizing, contrast, motion, gestures); THIS file adds what only the contract's prose can
// say -- each props[].effect, the keyboard map, the declared state's visible difference and the stress
// fixtures. Every title carries `@header`, so `--grep @header` selects exactly this file.
//
// Storybook has NO actions addon (`features.actions:false`), so a routed event is observed by installing
// the callback as an argument: `updateStoryArgs` is emitted on the preview channel IN-PAGE, so a function
// built here survives and fires when the component activates it.
import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { openStory, type Entry } from '../harness/story';
import { NAV_ITEMS, stressArgs } from '../../header/Header.fixtures';

const BASE = process.env.SB_URL ?? 'http://127.0.0.1:6006';
const INDEX = JSON.parse(readFileSync(process.env.SB_INDEX ?? 'storybook-static/index.json', 'utf8'));
const contract = JSON.parse(readFileSync(new URL('../../contract.json', import.meta.url), 'utf8'));
const C = (contract as any).components.find((k: any) => k.id === 'header');
const THEME = 'light';

const STORIES: Entry[] = (Object.values(INDEX.entries) as Entry[])
  .filter((e) => e.type === 'story' && e.title.endsWith('/Header'))
  .map((e) => ({ ...e, sizing: (C as any).sizing }));
const story = (name: string): Entry => {
  const e = STORIES.find((s) => s.name === name);
  if (!e) throw new Error(`the Header group has no "${name}" story`);
  return e;
};

const DEFAULT = story('Default');

const part = (name: string) => `[data-part="${name}"]`;
const partOf = (page: Page, name: string) => page.locator(part(name)).first();
/** The notifications trigger — the first of the two action controls, named from `header.notifications`. */
const navTrigger = (page: Page) => page.locator('[data-part="trigger"]').first();

/**
 * Drive args at runtime through the preview channel, installing the named callbacks as in-page functions
 * so a routed event is observable without the actions addon. Waits for the re-render before returning.
 */
async function drive(page: Page, storyId: string, args: Record<string, unknown>, handlers: string[] = []) {
  await page.evaluate(({ storyId, args, handlers }) => new Promise<void>((done) => {
    const w = window as any;
    w.__headerCalls = [];
    const next: Record<string, unknown> = { ...args };
    for (const h of handlers) next[h] = (...a: unknown[]) => w.__headerCalls.push({ name: h, args: a });
    const ch = w.__STORYBOOK_ADDONS_CHANNEL__;
    ch.once('storyRendered', () => requestAnimationFrame(() => { const R = (window as any).__STORYBOOK_PREVIEW__?.currentRender; const P = ['loading', 'beforeEach', 'rendering', 'playing', 'afterEach']; const w = () => { const ph = R?.phase; if (typeof ph === 'string' && !P.includes(ph)) done(); else setTimeout(w, 50); }; w(); }));
    ch.emit('updateStoryArgs', { storyId, updatedArgs: next });
  }), { storyId, args, handlers });
}

// ── props[].effect — one exact expect per declared effect ────────────────────────────────────────────

test('header prop menuToggle=true renders the leading menu-toggle named Menu, with aria-expanded and aria-controls on the sidebar @header', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await drive(page, DEFAULT.id, { menuToggle: true });
  const toggle = partOf(page, 'menu-toggle');
  await expect(toggle, 'the menu-toggle part renders when the page asks for it').toHaveCount(1);
  expect(await toggle.evaluate((el) => el.tagName.toLowerCase()), 'the menu-toggle is a real icon button').toBe('button');
  await expect(toggle, 'the toggle is named Menu from messages').toHaveAccessibleName('Menu');
  const box = await toggle.boundingBox();
  expect(box!.width, 'the toggle keeps the 44px target in width').toBeGreaterThanOrEqual(43);
  expect(box!.height, 'the toggle keeps the 44px target in height').toBeGreaterThanOrEqual(43);
  await expect(toggle, 'the toggle reports the state it put the menu in').toHaveAttribute('aria-expanded', 'false');
  const controls = await toggle.getAttribute('aria-controls');
  expect(controls, 'the toggle names the sidebar region it opens').toBeTruthy();
  expect(controls!.endsWith('-sidebar'), 'the region it names is the sidebar menu').toBe(true);
  expect(await page.evaluate((id) => !!document.getElementById(id), controls!), 'the region it names is a real node').toBe(true);
  const precedes = await page.evaluate(() => {
    const t = document.querySelector('[data-part="menu-toggle"]')!;
    const b = document.querySelector('[data-part="brand"]')!;
    return !!(t.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
  });
  expect(precedes, 'the menu-toggle leads the header, before the brand').toBe(true);
});

test('header prop brandLabel sets the brand link accessible name @header', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  const brandLabel = 'Acme Billing';
  await drive(page, DEFAULT.id, { brandLabel });
  await expect(partOf(page, 'brand'), 'the brand link is named by brandLabel').toHaveAccessibleName(brandLabel);
});

test('header prop brandLabel unset takes the name from the composed logo own alt @header', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await drive(page, DEFAULT.id, { brandLabel: undefined });
  const brand = partOf(page, 'brand');
  expect(await brand.getAttribute('aria-label'), 'unset, the brand link carries no aria-label of its own').toBeNull();
  const logoAlt = await brand.locator('[data-ui="logo"]').getAttribute('aria-label');
  expect(logoAlt, "the composed logo carries its own alt").toBeTruthy();
  await expect(brand, "the brand link's name comes from the composed logo's own alt").toHaveAccessibleName(logoAlt!);
});

test('header prop items renders one nav item per entry in the composed bar @header', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await drive(page, DEFAULT.id, { items: NAV_ITEMS });
  await expect(page.locator('[data-ui="menu-bar"]'), 'the header composes the §41 bar').toHaveCount(1);
  await expect(page.locator('[data-bar-item]'), 'the bar draws one nav item per entry').toHaveCount(NAV_ITEMS.length);
});

test('header prop items empty draws no nav item @header', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await drive(page, DEFAULT.id, { items: [] });
  await expect(page.locator('[data-bar-item]'), 'an empty items list draws no nav item').toHaveCount(0);
});

test('header prop unreadCount renders the count in the notifications trigger badge @header', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  const unreadCount = 3;
  await drive(page, DEFAULT.id, { unreadCount });
  const badge = partOf(page, 'badge');
  await expect(badge, 'the reported count is shown, never hidden').not.toHaveAttribute('hidden', '');
  expect((await badge.textContent())?.trim(), 'the badge renders the count it was given').toBe(String(unreadCount));
});

test('header prop unreadCount=0 hides the badge @header', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await drive(page, DEFAULT.id, { unreadCount: 0 });
  await expect(partOf(page, 'badge'), 'nothing to report hides the badge').toHaveAttribute('hidden', '');
});

// ── keyboard — key by key ─────────────────────────────────────────────────────────────────────────────

test('header keyboard Tab moves through the nav items and the action triggers @header', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  let sawItem = false;
  let sawTrigger = false;
  for (let i = 0; i < 8 && !(sawItem && sawTrigger); i++) {
    await page.keyboard.press('Tab');
    const hit = await page.evaluate(() => {
      const a = document.activeElement as HTMLElement | null;
      return {
        inHeader: !!a && !!a.closest('[data-ui="header"]'),
        item: !!a && !!a.closest('[data-bar-item]'),
        trigger: !!a && !!a.closest('[data-part="trigger"]'),
      };
    });
    if (hit.inHeader && hit.item) sawItem = true;
    if (hit.inHeader && hit.trigger) sawTrigger = true;
  }
  expect(sawItem, 'Tab moves through the nav items').toBe(true);
  expect(sawTrigger, 'Tab moves through the action triggers').toBe(true);
});

for (const key of ['Enter', 'Space'] as const) {
  test(`header keyboard ${key} activates the focused control @header`, async ({ page }) => {
    await openStory(page, BASE, DEFAULT, THEME);
    const control = navTrigger(page);
    const before = await control.getAttribute('aria-expanded');
    await control.focus();
    await page.keyboard.press(key);
    expect(await control.getAttribute('aria-expanded'), `${key} activates the focused control`).not.toBe(before);
  });
}

// ── states — the declared state's visible difference ─────────────────────────────────────────────────

test('header state active paints a visible difference @header', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  const control = navTrigger(page);
  // The press kick is Tailwind's `scale` PROPERTY, not `transform` (v4 composes the two), so the frame
  // is read from both -- a check on `transform` alone reports `none` while the control is visibly pressed.
  const rest = await control.evaluate((el) => ({ scale: getComputedStyle(el).scale, transform: getComputedStyle(el).transform }));
  const box = (await control.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await expect(control, 'a held control is the active state').toHaveAttribute('data-state', 'active');
  const held = await control.evaluate((el) => ({ scale: getComputedStyle(el).scale, transform: getComputedStyle(el).transform }));
  await page.mouse.up();
  expect(`${held.scale}/${held.transform}`, 'the held frame is visibly different from the resting frame').not.toBe(`${rest.scale}/${rest.transform}`);
  expect(held.scale, 'the held control paints its own pressed frame').not.toBe('none');
});

// ── stress fixtures that apply ───────────────────────────────────────────────────────────────────────

for (const [kind, args] of Object.entries(stressArgs)) {
  test(`header stress brandLabel ${kind} renders the string whole @header`, async ({ page }) => {
    await openStory(page, BASE, DEFAULT, THEME);
    await drive(page, DEFAULT.id, args);
    const value = String((args as Record<string, unknown>).brandLabel);
    await expect(partOf(page, 'brand'), `the ${kind} brand label renders the string in full, never cut`).toHaveAccessibleName(value);
  });
}
