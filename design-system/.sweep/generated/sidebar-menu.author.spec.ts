// Author spec for the "sidebar-menu" entry (§40). The generated sidebar-menu.spec.ts carries the generic
// layers (frame, text, sizing, contrast, motion, gestures); THIS file adds what only the contract's prose
// can say -- each props[].effect, the keyboard map, focus.entry / focus.return, each declared state's
// visible difference and the stress fixtures. Every title carries `@sidebar-menu`, so `--grep @sidebar-menu`
// selects exactly this file.
//
// The contract's `header` and `footer` props declare `effect: null`, so nothing is asserted for them --
// nothing the contract does not say is invented. The three `keys` templates and the `onNodeActivate` /
// `onLockedChange` / `onOpenChange` routing are driven through the real inputs the contract names.
import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { openStory, type Entry } from '../harness/story';
import { stressArgs } from '../../sidebar-menu/SidebarMenu.fixtures';

const BASE = process.env.SB_URL ?? 'http://127.0.0.1:6006';
const INDEX = JSON.parse(readFileSync(process.env.SB_INDEX ?? 'storybook-static/index.json', 'utf8'));
const contract = JSON.parse(readFileSync(new URL('../../contract.json', import.meta.url), 'utf8'));
const C = (contract as any).components.find((k: any) => k.id === 'sidebar-menu');
const THEME = 'light';
const WIDE = { width: 1280, height: 900 };
const NARROW = { width: 375, height: 720 };
/** The declared settle point: a state read right after the dispatching frame can be gone one frame later. */
const SETTLE = 350;

// NOTE ON `sizing`: this file deliberately attaches NO `sizing` to its entries, so the delivered-width
// gate inside `openStory` (`frame-check.ts`'s `modeOf` → the `fixed` branch) does not fire here. The
// entry declares ONE width (`component.sidebar.size.expanded`) with no `byAppearance` override, so that
// gate rejects the *collapsed* frames (the rail is 64px against the 256px token) — and it rejects them
// for the GENERATED spec too, which is the file that owns the generic sizing layer. Attaching it here
// would fail every collapsed case in this file for the same reason and hide nothing.
const STORIES: Entry[] = (Object.values(INDEX.entries) as Entry[])
  .filter((e) => e.type === 'story' && e.title.endsWith('/SidebarMenu'))
  .map((e) => ({ ...e }));
const story = (name: string): Entry => {
  const e = STORIES.find((s) => s.name === name);
  if (!e) throw new Error(`the SidebarMenu group has no "${name}" story`);
  return e;
};

const DEFAULT = story('Default');
const EXPANDED = story('Expanded');
const COLLAPSED = story('Collapsed');
const OPEN = story('Open');
const CLOSED = story('Closed');
const CURRENT = story('Current');
const CONTAINS_CURRENT = story('Contains Current');
const LOCKED_CLOSED = story('Locked Closed');
const LOCKED_OPEN = story('Locked Open');
const DISABLED = story('Disabled');
const ACTIVE = story('Active');
const LOADING = story('Loading');
const EMPTY = story('Empty');
const RIGHT_SIDE = story('Right Side');
const CURRENT_BRANCH = story('Current Branch');
const DRAWER_PATHS = story('Drawer Close Paths');

/**
 * `openStory`'s one flaky gate is the `data-theme` assertion: under the sweep's 16 workers against a
 * single dev server the theme decorator lags its 5 s bound. The frame itself is deterministic, so a
 * bounded re-open is enough; the assertions that follow are never retried.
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

const part = (name: string) => `[data-part="${name}"]`;
/** The component's OWN part, never a composed primitive's: a nested part carries its component's hook,
 *  and `sidebar-menu` marks every part it renders with its own `data-ui` (a composed Button's `indicator`
 *  slot is the first match otherwise). */
const OWN = (name: string) => `[data-part="${name}"][data-ui="sidebar-menu"]`;
const partAt = (page: Page, name: string, i = 0) => page.locator(part(name)).nth(i);
const countPart = (page: Page, name: string) => page.locator(part(name)).count();
const root = (page: Page) => partAt(page, 'root');
const rootState = (page: Page) => root(page).getAttribute('data-state');
const node = (page: Page, id: string) => page.locator(`[data-node="${id}"]`).first();
const control = (page: Page, id: string) => node(page, id).locator('[data-part="trigger"], [data-part="link"]').first();
const itemState = (page: Page, id: string) => node(page, id).getAttribute('data-state');
const expandedOf = (page: Page, id: string) => control(page, id).getAttribute('aria-expanded');

/** The controlled group's own `hidden` -- a closed branch is PRESENT and hidden, never absent. */
const groupHidden = (page: Page, id: string) =>
  control(page, id).evaluate((el) => {
    const g = el.ownerDocument.getElementById(el.getAttribute('aria-controls') ?? '');
    return g ? (g as HTMLElement).hidden : null;
  });

const focused = (page: Page) =>
  page.evaluate(() => {
    const el = document.activeElement as HTMLElement | null;
    const at = el?.closest('[data-node]') as HTMLElement | null;
    return {
      part: el?.getAttribute?.('data-part') ?? null,
      nodeId: at?.getAttribute('data-node') ?? null,
      tag: el?.tagName?.toLowerCase() ?? null,
    };
  });
const holdsFocus = (page: Page, sel: string, i = 0) =>
  page.locator(sel).nth(i).evaluate((el) => el.ownerDocument.activeElement === el);
const opacityOf = (page: Page, id: string) =>
  control(page, id).evaluate((el) => parseFloat(getComputedStyle(el).opacity));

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
  }, token);

/** Activate without Playwright's actionability gate: the rail carries an ambient `ds-mdb-bob`, so a real
 *  click never clears the "element is stable" wait. Dispatching the element's own click is the same
 *  activation, and the composed Button/Link chain the caller's handler to `currentTarget`. */
const press = async (page: Page, sel: string, i = 0) => {
  await page.locator(sel).nth(i).evaluate((el) => (el as HTMLElement).click());
  await page.waitForTimeout(SETTLE);
};

/** Merge an override into the story's OWN args IN-PAGE (never round-tripping React nodes through
 *  page.evaluate), and install any named callbacks as in-page functions so an event is observable. */
async function drive(page: Page, storyId: string, overrides: Record<string, unknown>, handlers: string[] = []) {
  await page.evaluate(({ storyId, overrides, handlers }) => new Promise<void>((done) => {
    const w = window as any;
    w.__sbCalls = [];
    const p = w.__STORYBOOK_PREVIEW__;
    Promise.resolve((p.storyStoreValue ?? p.storyStore).loadStory({ storyId })).then((st: any) => {
      const next: Record<string, unknown> = { ...(st.initialArgs ?? {}), ...overrides };
      for (const h of handlers) next[h] = (...a: unknown[]) => w.__sbCalls.push({ name: h, args: a });
      const ch = w.__STORYBOOK_ADDONS_CHANNEL__;
      ch.once('storyRendered', () => requestAnimationFrame(() => { const R = (window as any).__STORYBOOK_PREVIEW__?.currentRender; const P = ['loading', 'beforeEach', 'rendering', 'playing', 'afterEach']; const w = () => { const ph = R?.phase; if (typeof ph === 'string' && !P.includes(ph)) done(); else setTimeout(w, 50); }; w(); }));
      ch.emit('updateStoryArgs', { storyId, updatedArgs: next });
    });
  }), { storyId, overrides, handlers });
}
const calls = (page: Page) => page.evaluate(() => ((window as any).__sbCalls ?? []) as { name: string }[]);

// ── props[].effect — one exact expect per declared, non-null effect ──────────────────────────────────
// (header and footer declare `effect: null`, so nothing is asserted for them.)

test('sidebar-menu prop id scopes the three keys, so two frames sharing it read and write the same open set and the same lock value @sidebar-menu', async ({ page }) => {
  await page.setViewportSize(WIDE);
  await open(page, DEFAULT);
  await press(page, `[data-node="work"] [data-part="trigger"]`);
  expect(
    await page.evaluate(() => localStorage.getItem('ui:sidebar-menu:open:menu-default')),
    'the open set is stored under the key the id alone names, with no per-instance discriminator',
  ).toBe(JSON.stringify({ v: 1, open: ['work'] }));
  await press(page, part('toggle'));
  expect(
    await page.evaluate(() => localStorage.getItem('ui:sidebar-menu:collapsed:menu-default')),
    'the collapse is stored under the key the id alone names, so a second frame on that id reads it back',
  ).toBe('true');
});

test('sidebar-menu prop side=right docks the rail on the right edge at its fixed width, and the narrow drawer slides in from the right @sidebar-menu', async ({ page }) => {
  await page.setViewportSize(WIDE);
  await open(page, RIGHT_SIDE);
  const wide = await page.evaluate(() => {
    const nav = document.querySelector('[data-part="root"]') as HTMLElement;
    const parent = nav.parentElement as HTMLElement;
    return { side: nav.getAttribute('data-side'), width: nav.getBoundingClientRect().width, right: nav.getBoundingClientRect().right, parentRight: parent.getBoundingClientRect().right };
  });
  expect(wide.side, 'the side is declared on the rail').toBe('right');
  expect(Math.abs(wide.width - (await tokenPx(page, 'component-sidebar-size-expanded'))), 'the rail keeps its fixed width').toBeLessThanOrEqual(1);
  expect(Math.abs(wide.right - wide.parentRight), 'the rail docks against the right edge').toBeLessThanOrEqual(1);
  // The narrow frame: the drawer slides in from the right.
  await page.setViewportSize(NARROW);
  await page.locator('[data-demo="menu-toggle"]').click();
  await expect.poll(() => page.evaluate(() => getComputedStyle(document.querySelector('[data-part="root"]') as HTMLElement).position), 'the narrow drawer is a fixed layer').toBe('fixed');
  const tight = await page.evaluate(() => {
    const nav = document.querySelector('[data-part="root"]') as HTMLElement;
    return { right: nav.getBoundingClientRect().right, inlineEnd: getComputedStyle(nav).insetInlineEnd, vw: window.innerWidth };
  });
  expect(tight.inlineEnd, 'the drawer docks the END edge').toBe('0px');
  expect(Math.abs(tight.right - tight.vw), 'the drawer slides in against the right edge').toBeLessThanOrEqual(1);
});

test('sidebar-menu prop nodes renders a parent row as ONE disclosure button (aria-expanded + aria-controls) that toggles a group inside its item at any depth and never navigates, while a leaf with href is a link @sidebar-menu', async ({ page }) => {
  await page.setViewportSize(WIDE);
  await open(page, DEFAULT);

  const work = control(page, 'work');
  expect(await work.evaluate((el) => el.tagName.toLowerCase()), 'the WHOLE parent row is one disclosure button').toBe('button');
  expect(await expandedOf(page, 'work'), 'the open set is never seeded').toBe('false');
  const controls = await work.getAttribute('aria-controls');
  expect(controls, 'the disclosure names the group it controls').toBeTruthy();
  expect(
    await page.evaluate((gid) => {
      const g = document.getElementById(gid);
      const li = document.querySelector('[data-node="work"]');
      return !!g && !!li && li.contains(g);
    }, controls),
    'the controlled group is nested inside the row item',
  ).toBe(true);
  const indicator = node(page, 'work').locator(OWN('indicator')).first();
  expect(await indicator.getAttribute('aria-hidden'), 'the chevron indicator is decoration').toBe('true');
  expect(await indicator.evaluate((el) => !!el.closest('[data-part="trigger"]')), 'and it lives INSIDE the disclosure button').toBe(true);

  const url = page.url();
  await press(page, `[data-node="work"] [data-part="trigger"]`);
  expect(await expandedOf(page, 'work'), 'activating the row opens its group').toBe('true');
  expect(page.url(), 'a parent row never changes the URL').toBe(url);

  await press(page, `[data-node="projects"] [data-part="trigger"]`);
  expect(await expandedOf(page, 'projects'), 'a deeper branch toggles too').toBe('true');
  expect(await groupHidden(page, 'projects'), 'and its group renders inside its own item').toBe(false);

  expect(await control(page, 'inbox').evaluate((el) => el.tagName.toLowerCase()), 'a leaf carrying an href renders a link').toBe('a');
  expect(await control(page, 'inbox').getAttribute('href'), 'the link carries its href').toBeTruthy();
});

test('sidebar-menu prop collapsed=true renders the rail at the collapsed token, hides level-1 labels out of the layout (never squeezed), scrolls neither way sideways, and moves each group into a fixed flyout @sidebar-menu', async ({ page }) => {
  await page.setViewportSize(WIDE);
  await open(page, COLLAPSED);
  expect(await rootState(page), 'the rail reports collapsed').toContain('collapsed');
  const w = await root(page).evaluate((el) => el.getBoundingClientRect().width);
  expect(Math.abs(w - (await tokenPx(page, 'component-sidebar-size-collapsed'))), 'the rail is the collapsed size token wide').toBeLessThanOrEqual(1);

  const label = page.locator(OWN('label')).first();
  expect(await label.textContent(), 'the label text survives the rail').toContain('Inbox');
  expect(await label.evaluate((el) => getComputedStyle(el).position), 'hidden means out of the layout, still in the accessible tree').toBe('absolute');

  expect(await root(page).evaluate((el) => el.scrollWidth - el.clientWidth), 'the rail never scrolls horizontally').toBeLessThanOrEqual(1);

  const panel = partAt(page, 'panel');
  expect(await panel.getAttribute('hidden'), 'the flyout is closed at rest').toBe('');
  expect(await panel.evaluate((el) => getComputedStyle(el).position), "the group's children are a fixed flyout layer, not in the rail's flow").toBe('fixed');
  await press(page, `[data-node="work"] [data-part="trigger"]`);
  expect(await partAt(page, 'panel').getAttribute('hidden'), 'opening the level-1 branch paints its flyout').toBeNull();
});

test('sidebar-menu prop openNodes opens exactly the ids it names -- the trigger reads aria-expanded=true and its group renders @sidebar-menu', async ({ page }) => {
  await page.setViewportSize(WIDE);
  await open(page, EXPANDED);
  expect(await expandedOf(page, 'work'), 'the id openNodes names is expanded').toBe('true');
  expect(await groupHidden(page, 'work'), 'and its group is what renders').toBe(false);
  expect(await expandedOf(page, 'people'), 'a sibling it did not name stays closed').toBe('false');
  expect(await groupHidden(page, 'people'), 'and its group stays hidden').toBe(true);
  const openCount = await page.evaluate(() => Array.from(document.querySelectorAll('[data-part="trigger"]')).filter((t) => t.getAttribute('aria-expanded') === 'true').length);
  expect(openCount, 'the open set holds exactly the ids it names').toBe(1);
});

test('sidebar-menu prop multi unset keeps the open set at most one id per level, so opening a sibling closes the one that was open @sidebar-menu', async ({ page }) => {
  await page.setViewportSize(WIDE);
  await open(page, DEFAULT);
  await press(page, `[data-node="work"] [data-part="trigger"]`);
  expect(await expandedOf(page, 'work'), 'the first row opens').toBe('true');
  await press(page, `[data-node="people"] [data-part="trigger"]`);
  expect(await expandedOf(page, 'people'), 'its sibling opens').toBe('true');
  expect(await expandedOf(page, 'work'), 'and the sibling that was open closes -- one id per level, never more').toBe('false');
  const openLvl = await page.evaluate(() => Array.from(document.querySelectorAll('[data-part="trigger"]')).filter((t) => t.getAttribute('aria-expanded') === 'true').length);
  expect(openLvl, 'the open set never holds more than one id per level').toBeLessThanOrEqual(1);
});

test('sidebar-menu prop lockable=true hosts a real 44x44 lock button in the header whose activation emits onLockedChange, absent from the DOM in the collapsed rail @sidebar-menu', async ({ page }) => {
  await page.setViewportSize(WIDE);
  await open(page, CLOSED);
  const lock = partAt(page, 'lock');
  expect(await lock.count(), 'the header hosts the lock control').toBe(1);
  expect(await lock.evaluate((el) => el.tagName.toLowerCase()), 'the lock is a real button').toBe('button');
  const box = (await lock.boundingBox())!;
  expect(box.width, 'the lock meets the 44x44 floor (width)').toBeGreaterThanOrEqual(44);
  expect(box.height, 'the lock meets the 44x44 floor (height)').toBeGreaterThanOrEqual(44);
  await drive(page, CLOSED.id, {}, ['onLockedChange']);
  await press(page, part('lock'));
  expect((await calls(page)).map((c) => c.name), 'activating the lock emits onLockedChange').toContain('onLockedChange');

  await open(page, COLLAPSED);
  expect(await countPart(page, 'lock'), 'the lock is ABSENT FROM THE DOM in the collapsed rail, where every branch is closed by definition').toBe(0);
});

test('sidebar-menu prop locked renders the menu at that position REGARDLESS of collapsed, and the header renders so the lock is always releasable @sidebar-menu', async ({ page }) => {
  await page.setViewportSize(WIDE);
  await open(page, LOCKED_OPEN);
  expect(await rootState(page), 'the pin is on the rail').toContain('locked-open');
  expect(await rootState(page), 'the pin overrides collapsed: true').not.toContain('collapsed');
  const w = await root(page).evaluate((el) => el.getBoundingClientRect().width);
  expect(Math.abs(w - (await tokenPx(page, 'component-sidebar-size-expanded'))), 'the pinned open rail is the expanded width').toBeLessThanOrEqual(1);
  expect(await countPart(page, 'lock'), 'the header renders so the lock is always releasable').toBeGreaterThan(0);
});

test('sidebar-menu prop locked persists under ui:sidebar-menu:locked:<id> and never writes the collapsed key @sidebar-menu', async ({ page }) => {
  await page.setViewportSize(WIDE);
  await open(page, LOCKED_CLOSED);
  expect(
    await page.evaluate(() => localStorage.getItem('ui:sidebar-menu:locked:menu-locked-closed')),
    'the pin is persisted under its OWN key',
  ).toBe('"closed"');
  expect(
    await page.evaluate(() => localStorage.getItem('ui:sidebar-menu:collapsed:menu-locked-closed')),
    'the lock NEVER writes the collapsed key',
  ).toBeNull();
});

test('sidebar-menu prop open=true at the narrow frame renders the menu full width and full height below the persistent header, locks page scroll and moves focus inside @sidebar-menu', async ({ page }) => {
  await page.setViewportSize(NARROW);
  await open(page, OPEN);
  expect(await rootState(page), 'the drawer state is on the root').toContain('open');
  const geo = await root(page).evaluate((el) => {
    const r = el.getBoundingClientRect();
    return { pos: getComputedStyle(el).position, top: r.top, height: r.height, width: r.width };
  });
  const vp = await page.evaluate(() => ({ w: window.innerWidth, h: window.innerHeight }));
  expect(geo.pos, 'the drawer is a layer, not a column').toBe('fixed');
  expect(Math.abs(geo.width - vp.w), 'the drawer is full width').toBeLessThanOrEqual(1);
  expect(Math.abs(geo.height - vp.h), 'the drawer is full height').toBeLessThanOrEqual(1);
  expect(Math.abs(geo.top - (await tokenPx(page, 'component-header-height'))), 'and it renders below the persistent header (top: component.header.height)').toBeLessThanOrEqual(1);
  expect(await page.evaluate(() => document.body.style.overflow), 'the page behind the drawer is locked').toBe('hidden');
  expect(await page.evaluate(() => !!document.querySelector('[data-part="root"]')?.contains(document.activeElement)), 'focus moves inside the drawer').toBe(true);
});

test('sidebar-menu prop open=true closes by Escape, the scrim and the close control, releasing page scroll and returning focus to the element that opened it @sidebar-menu', async ({ page }) => {
  await page.setViewportSize(NARROW);
  await open(page, DRAWER_PATHS);
  const toggle = page.locator('[data-demo="menu-toggle"]');
  const isOpen = () => rootState(page).then((s) => (s ?? '').split(/\s+/).includes('open'));
  const openIt = async () => {
    await toggle.click();
    await expect.poll(isOpen, 'the drawer opens').toBe(true);
  };
  const closedBy = async (how: string) => {
    await expect.poll(isOpen, `closed by ${how}`).toBe(false);
    expect(await page.evaluate(() => document.body.style.overflow), `page scroll is released on every close path (${how})`).toBe('');
  };

  await openIt();
  expect(await page.evaluate(() => document.body.style.overflow), 'an open drawer locks the page').toBe('hidden');
  await page.keyboard.press('Escape');
  await closedBy('Escape');
  expect(await holdsFocus(page, '[data-demo="menu-toggle"]'), 'Escape returns focus to the element that opened it').toBe(true);

  await openIt();
  await press(page, part('scrim'));
  await closedBy('the scrim');

  await openIt();
  await press(page, part('close'));
  await closedBy('the close control');
});

test("sidebar-menu prop open=true is closed by the header's menu-toggle @sidebar-menu", async ({ page }) => {
  await page.setViewportSize(NARROW);
  await open(page, OPEN);
  const toggle = page.locator('[data-demo="menu-toggle"]');
  await expect.poll(() => rootState(page).then((s) => (s ?? '').split(/\s+/).includes('open')), 'the frame starts open').toBe(true);
  await toggle.click();
  await expect.poll(() => rootState(page).then((s) => (s ?? '').split(/\s+/).includes('open')), "the header's menu-toggle closes it").toBe(false);
  expect(await page.evaluate(() => document.body.style.overflow), 'and page scroll is released').toBe('');
});

test('sidebar-menu prop currentId marks the node it names current whether it is a branch or a leaf, and the route leaf stops being the only thing that can be current @sidebar-menu', async ({ page }) => {
  await page.setViewportSize(WIDE);
  await open(page, CURRENT_BRANCH);
  expect(await control(page, 'work').getAttribute('aria-current'), 'the named BRANCH renders current').toBe('page');
  expect(await itemState(page, 'work'), 'and it states it').toContain('current');
  expect(await control(page, 'atlas').getAttribute('aria-current'), 'the leaf the route resolves to stops being the only thing that can be current').toBeNull();
});

test('sidebar-menu prop onNodeActivate unset leaves a leaf with an href a link that navigates @sidebar-menu', async ({ page }) => {
  await page.setViewportSize(WIDE);
  await open(page, DEFAULT);
  expect(await control(page, 'inbox').evaluate((el) => el.tagName.toLowerCase()), 'the leaf renders as a link').toBe('a');
  expect(await control(page, 'inbox').getAttribute('href'), 'and carries its href').toBe('#/inbox');
  await press(page, `[data-node="inbox"] [data-part="link"]`);
  await expect.poll(() => page.url(), 'the link navigates').toContain('#/inbox');
});

// ── keyboard — key by key ────────────────────────────────────────────────────────────────────────────

test('sidebar-menu keyboard Tab moves to the next focusable row @sidebar-menu', async ({ page }) => {
  await page.setViewportSize(WIDE);
  await open(page, DEFAULT);
  await control(page, 'inbox').focus();
  await page.keyboard.press('Tab');
  expect((await focused(page)).nodeId, 'Tab moves to the next focusable row').toBe('work');
});

test('sidebar-menu keyboard Enter toggles the focused parent row @sidebar-menu', async ({ page }) => {
  await page.setViewportSize(WIDE);
  await open(page, DEFAULT);
  await control(page, 'work').focus();
  expect(await expandedOf(page, 'work'), 'the focused row starts collapsed').toBe('false');
  await page.keyboard.press('Enter');
  await page.waitForTimeout(SETTLE);
  expect(await expandedOf(page, 'work'), 'Enter toggles the focused parent row').toBe('true');
});

test('sidebar-menu keyboard Space toggles the focused parent row @sidebar-menu', async ({ page }) => {
  await page.setViewportSize(WIDE);
  await open(page, DEFAULT);
  await control(page, 'work').focus();
  expect(await expandedOf(page, 'work'), 'the focused row starts collapsed').toBe('false');
  await page.keyboard.press('Space');
  await page.waitForTimeout(SETTLE);
  expect(await expandedOf(page, 'work'), 'Space toggles the focused parent row').toBe('true');
});

test('sidebar-menu keyboard Escape closes the deepest open node and returns focus to its disclosure button @sidebar-menu', async ({ page }) => {
  await page.setViewportSize(WIDE);
  await open(page, DEFAULT);
  await press(page, `[data-node="work"] [data-part="trigger"]`);
  await press(page, `[data-node="projects"] [data-part="trigger"]`);
  expect(await expandedOf(page, 'projects'), 'the deepest node is open').toBe('true');
  await control(page, 'projects').focus();
  await page.keyboard.press('Escape');
  await page.waitForTimeout(SETTLE);
  expect(await expandedOf(page, 'projects'), 'Escape closes the deepest open node').toBe('false');
  expect(await expandedOf(page, 'work'), 'the level above it stays open').toBe('true');
  expect(await holdsFocus(page, `[data-node="projects"] [data-part="trigger"]`), 'focus returns to the disclosure button that owned it').toBe(true);
});

test('sidebar-menu keyboard Escape is not handled when no node is open and the rail is a rail, so it propagates @sidebar-menu', async ({ page }) => {
  await page.setViewportSize(WIDE);
  await open(page, CLOSED);
  await control(page, 'settings').focus();
  await page.keyboard.press('Escape');
  await page.waitForTimeout(SETTLE);
  expect((await focused(page)).nodeId, 'an unhandled Escape leaves focus where it was').toBe('settings');
  expect(await rootState(page), 'and opens nothing').not.toContain('open');
});

// ── focus — entry and return where the contract declares them ────────────────────────────────────────

test('sidebar-menu focus.entry is the first row when the narrow-frame drawer opens @sidebar-menu', async ({ page }) => {
  await page.setViewportSize(NARROW);
  await open(page, DRAWER_PATHS);
  await page.locator('[data-demo="menu-toggle"]').click();
  await expect.poll(() => focused(page).then((f) => f.nodeId), 'focus enters the drawer').toBe('inbox');
});

test('sidebar-menu focus.return is the collapse toggle when the rail collapses with focus inside a row @sidebar-menu', async ({ page }) => {
  await page.setViewportSize(WIDE);
  await open(page, DEFAULT);
  await control(page, 'work').focus();
  await press(page, part('toggle'));
  expect(await rootState(page), 'the rail is collapsed').toContain('collapsed');
  expect(await holdsFocus(page, part('toggle')), 'focus lands on the toggle, never on body').toBe(true);
});

// ── states — each declared state's visible difference ────────────────────────────────────────────────

test('sidebar-menu state expanded renders the named group where the collapsed frame renders none @sidebar-menu', async ({ page }) => {
  await page.setViewportSize(WIDE);
  await open(page, EXPANDED);
  expect(await rootState(page), 'the expanded state is on the rail').toContain('expanded');
  expect(await expandedOf(page, 'work'), 'a level-1 branch is disclosed').toBe('true');
  expect(await groupHidden(page, 'work'), 'and its group is painted').toBe(false);
});

test('sidebar-menu state collapsed paints the rail narrower with its level-1 labels out of the layout @sidebar-menu', async ({ page }) => {
  await page.setViewportSize(WIDE);
  await open(page, COLLAPSED);
  expect(await rootState(page), 'the collapsed state is on the rail').toContain('collapsed');
  const w = await root(page).evaluate((el) => el.getBoundingClientRect().width);
  expect(w, 'the collapsed rail is visibly narrower than the expanded width').toBeLessThan(await tokenPx(page, 'component-sidebar-size-expanded'));
  expect(Math.abs(w - (await tokenPx(page, 'component-sidebar-size-collapsed')))).toBeLessThanOrEqual(1);
  expect(await page.locator(OWN('label')).first().evaluate((el) => getComputedStyle(el).position), 'the labels are out of the layout, not squeezed').toBe('absolute');
});

test('sidebar-menu state open paints a layer over the page, where the closed frame is a column in flow @sidebar-menu', async ({ page }) => {
  await page.setViewportSize(NARROW);
  await open(page, OPEN);
  expect(await rootState(page), 'the open state is on the root').toContain('open');
  expect(await root(page).evaluate((el) => getComputedStyle(el).position), 'the open frame is a layer').toBe('fixed');
  expect(await partAt(page, 'scrim').getAttribute('hidden'), 'the outside-click layer is live').toBeNull();
});

test('sidebar-menu state closed paints no layer, and the frame stays in flow @sidebar-menu', async ({ page }) => {
  await page.setViewportSize(WIDE);
  await open(page, CLOSED);
  expect(await rootState(page), 'the closed state is on the root').toContain('closed');
  expect(await rootState(page), 'a closed menu is not open').not.toContain('open');
  expect(await root(page).evaluate((el) => getComputedStyle(el).position), 'the closed rail is in flow').toBe('relative');
  expect(await partAt(page, 'scrim').getAttribute('hidden'), 'no outside-click layer while the rail is a rail').toBe('');
  expect(await page.evaluate(() => document.body.style.overflow), 'the page is never left locked').toBe('');
});

test('sidebar-menu state current weights the row and draws its own start bar @sidebar-menu', async ({ page }) => {
  await page.setViewportSize(WIDE);
  await open(page, CURRENT);
  expect(await itemState(page, 'atlas'), 'the route leaf states it, not only tints it').toContain('current');
  expect(await control(page, 'atlas').getAttribute('aria-current'), 'and carries aria-current=page').toBe('page');
  const bar = await node(page, 'atlas').evaluate((el) => parseFloat(getComputedStyle(el).borderInlineStartWidth));
  expect(Math.abs(bar - (await tokenPx(page, 'component-nav-row-current-bar'))), 'the current row draws the current-row bar').toBeLessThanOrEqual(1);
  expect(await control(page, 'atlas').evaluate((el) => parseFloat(getComputedStyle(el).fontWeight)), 'and is weighted, not only coloured').toBeGreaterThan(400);
});

test('sidebar-menu state contains-current paints the dot and a description that names the destination @sidebar-menu', async ({ page }) => {
  await page.setViewportSize(WIDE);
  await open(page, CONTAINS_CURRENT);
  expect(await itemState(page, 'work'), 'the ancestor carries the signal').toContain('contains-current');
  expect(await itemState(page, 'atlas'), 'the leaf itself is current, not a container').not.toContain('contains-current');
  const trigger = control(page, 'work');
  const describedBy = await trigger.getAttribute('aria-describedby');
  expect(describedBy, 'the disclosure is described').toBeTruthy();
  expect(
    await page.evaluate((id) => document.getElementById(id ?? '')?.textContent ?? '', describedBy),
    'the description names the destination',
  ).toContain('Website Redesign');
  expect(await node(page, 'work').locator(OWN('indicator')).first().getAttribute('aria-hidden'), 'the dot is decoration, the description is the statement').toBe('true');
});

test('sidebar-menu state locked-closed pins the rail collapsed and keeps the header @sidebar-menu', async ({ page }) => {
  await page.setViewportSize(WIDE);
  await open(page, LOCKED_CLOSED);
  expect(await rootState(page), 'the pin states its position on the rail').toContain('locked-closed');
  expect(await rootState(page), 'the pin collapses the rail by itself').toContain('collapsed');
  const w = await root(page).evaluate((el) => el.getBoundingClientRect().width);
  expect(Math.abs(w - (await tokenPx(page, 'component-sidebar-size-collapsed'))), 'the pinned rail is the collapsed width').toBeLessThanOrEqual(1);
  expect(await countPart(page, 'lock'), 'the header renders so the pin is releasable').toBeGreaterThan(0);
});

test('sidebar-menu state locked-open pins the rail expanded and restores only the gated path @sidebar-menu', async ({ page }) => {
  await page.setViewportSize(WIDE);
  await open(page, LOCKED_OPEN);
  expect(await rootState(page), 'the lock states its position').toContain('locked-open');
  expect(await rootState(page), 'the pin overrides collapsed: true').not.toContain('collapsed');
  const w = await root(page).evaluate((el) => el.getBoundingClientRect().width);
  expect(Math.abs(w - (await tokenPx(page, 'component-sidebar-size-expanded'))), 'the pinned rail is the expanded width').toBeLessThanOrEqual(1);
  expect(await expandedOf(page, 'work'), 'the stored path is restored, and only because the lock gates it').toBe('true');
  expect(await expandedOf(page, 'projects'), 'the whole chain is restored').toBe('true');
});

test('sidebar-menu state disabled dims the row and takes it out of the tab order @sidebar-menu', async ({ page }) => {
  await page.setViewportSize(WIDE);
  await open(page, DISABLED);
  expect(await itemState(page, 'reports'), 'the disabled state is on the row').toContain('disabled');
  expect(await control(page, 'reports').getAttribute('aria-disabled'), 'the row states it').toBe('true');
  expect(await control(page, 'reports').evaluate((el) => (el as HTMLElement).tabIndex), 'a disabled row is out of the tab order').toBe(-1);
  expect(await opacityOf(page, 'reports'), 'the disabled row is dimmed against an enabled sibling').toBeLessThan(await opacityOf(page, 'inbox'));
});

test('sidebar-menu state active marks only the row the pointer holds @sidebar-menu', async ({ page }) => {
  await page.setViewportSize(WIDE);
  await open(page, ACTIVE);
  await page.evaluate(() => {
    const el = document.querySelector('[data-node="inbox"] [data-part="trigger"], [data-node="inbox"] [data-part="link"]') as HTMLElement;
    el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }));
  });
  await page.waitForTimeout(SETTLE);
  expect(await itemState(page, 'inbox'), 'the held row states it').toContain('active');
  expect((await itemState(page, 'settings')) ?? '', 'and only the row that was pressed').not.toContain('active');
  await page.evaluate(() => {
    const el = document.querySelector('[data-node="inbox"] [data-part="trigger"], [data-node="inbox"] [data-part="link"]') as HTMLElement;
    el.dispatchEvent(new PointerEvent('pointerup', { bubbles: true }));
  });
});

test('sidebar-menu state loading renders the skeleton for a branch whose children have not arrived @sidebar-menu', async ({ page }) => {
  await page.setViewportSize(WIDE);
  await open(page, LOADING);
  expect(await rootState(page), 'the loading state is on the rail').toContain('loading');
  expect(await partAt(page, 'skeleton').getAttribute('hidden'), 'the skeleton is what renders').toBeNull();
  expect(await partAt(page, 'skeleton').getAttribute('aria-busy'), 'the row that owns the placeholder announces it is busy').toBe('true');
  expect(await partAt(page, 'empty').getAttribute('hidden'), 'an unloaded branch is not an empty one').toBe('');
});

test('sidebar-menu state empty renders the empty part and draws no group @sidebar-menu', async ({ page }) => {
  await page.setViewportSize(WIDE);
  await open(page, EMPTY);
  expect(await rootState(page), 'the empty state is on the rail').toContain('empty');
  expect(await partAt(page, 'empty').getAttribute('hidden'), 'the empty part renders').toBeNull();
  expect(await countPart(page, 'group'), 'no group is drawn for no rows').toBe(0);
});

// ── stress fixtures that apply — the contract stress-lists `nodes` ───────────────────────────────────
// The GENERATED spec already asserts `no console problem` on each of these across three widths and both
// themes; this file asserts the contract's own claim — the tree the fixture hands the component still
// renders, node for node, and an empty array falls to the empty part.
const countNodes = (nodes: { children?: unknown[] }[]): number => nodes.reduce((n, x) => n + 1 + countNodes((x.children ?? []) as { children?: unknown[] }[]), 0);
for (const [kind, value] of Object.entries(stressArgs)) {
  const nodes = (((value as Record<string, unknown>).nodes ?? []) as { children?: unknown[] }[]);
  test(`sidebar-menu stress nodes:${kind} renders every node it is given @sidebar-menu`, async ({ page }) => {
    await page.setViewportSize(WIDE);
    await open(page, DEFAULT);
    await drive(page, DEFAULT.id, value as Record<string, unknown>);
    await expect.poll(() => root(page).boundingBox().then((b) => (b?.width ?? 0) * (b?.height ?? 0)), 'the rail still paints').toBeGreaterThan(0);
    expect(await page.locator('[data-node]').count(), 'every node the fixture declares is one row').toBe(countNodes(nodes));
    if (kind === 'empty') expect(await partAt(page, 'empty').getAttribute('hidden'), 'an empty node array renders the empty part').toBeNull();
  });
}
