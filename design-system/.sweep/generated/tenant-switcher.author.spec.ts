// Author spec for the "tenant-switcher" entry (§67). The generated tenant-switcher.spec.ts carries the
// generic layers (frame, text, sizing, contrast, motion, gestures); THIS file adds what only the contract's
// prose can say -- each props[].effect, the keyboard map, focus.entry / focus.return, each declared state's
// visible difference and the stress fixtures that apply. Every title carries `@tenant-switcher`, so
// `--grep @tenant-switcher` selects exactly this file.
//
// The component is a VARIANT of `menu`: the trigger/panel/item/keyboard model is menu's, plus the acting
// scope and its risk state. The contract fires onScopeChange (select an item) and onOpenChange (toggle the
// trigger / any close path); those are exercised WHERE a keyboard key or a click is the drive, never as a
// separate DOM guess. The `open`, `scopes`, `label` and `marker` props all declare effects and every one is
// asserted -- the component ships no `props[].effect: null`, so nothing is skipped.
import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { openStory, type Entry } from '../harness/story';
import { SCOPES, stressArgs } from '../../tenant-switcher/TenantSwitcher.fixtures';

const BASE = process.env.SB_URL ?? 'http://127.0.0.1:6006';
const INDEX = JSON.parse(readFileSync(process.env.SB_INDEX ?? 'storybook-static/index.json', 'utf8'));
const contract = JSON.parse(readFileSync(new URL('../../contract.json', import.meta.url), 'utf8'));
const C = (contract as any).components.find((k: any) => k.id === 'tenant-switcher');
const THEME = 'light';
/** The declared settle point: a state read right after the dispatching frame can be gone one frame later. */
const SETTLE = 350;

const STORIES: Entry[] = (Object.values(INDEX.entries) as Entry[])
  .filter((e) => e.type === 'story' && e.title.endsWith('/TenantSwitcher'))
  .map((e) => ({ ...e, sizing: (C as any).sizing }));
const story = (name: string): Entry => {
  const e = STORIES.find((s) => s.name === name);
  if (!e) throw new Error(`the TenantSwitcher group has no "${name}" story`);
  return e;
};

const DEFAULT = story('Default');
const OPEN = story('Open');
const CLOSED = story('Closed');
const SELECTED = story('Selected');
const DISABLED = story('Disabled');

/**
 * `openStory`'s one flaky gate is the `data-theme` assertion: under the sweep's many workers against a
 * single dev server the theme decorator lags its bound. The frame itself is deterministic, so a bounded
 * re-open is enough; the assertions that follow are never retried.
 */
const open = async (page: Page, e: Entry) => {
  for (let attempt = 1; ; attempt++) {
    try {
      return await openStory(page, BASE, e, THEME);
    } catch (err) {
      // A closed page is a teardown, not a flake: retrying would throw over the real cause.
      if (attempt >= 5 || page.isClosed()) throw err;
      await page.waitForTimeout(600 * attempt);
    }
  }
};

/**
 * Activate without Playwright's actionability gate. The trigger carries `motion-safe:hover:-translate-y-px
 * hover:scale-[1.02]` and each item `hover:translate-x-[2px]`, so the pointer's own hover moves the target
 * and "element is stable" never clears — a real click on either never lands. Dispatching the element's own
 * click is the same activation: the composed Button routes it to its `onActivate`, and the item to its
 * `choose`.
 */
const click = async (page: Page, sel: string, n = 0) => {
  await page.locator(sel).nth(n).evaluate((el) => (el as HTMLElement).click());
  await page.waitForTimeout(SETTLE);
};

const part = (name: string) => `#storybook-root [data-part="${name}"]`;
const trigger = (page: Page) => page.locator(part('trigger')).first();
const panel = (page: Page) => page.locator(part('panel')).first();
const items = (page: Page) => page.locator(part('item'));
const visibleText = (page: Page, sel: string) => page.locator(sel).first().textContent();

/** The index of the item the core marks active -- `data-active` is the state, not the DOM's focus guess. */
const activeIndex = (page: Page) =>
  page.evaluate(() => {
    const all = Array.from(document.querySelectorAll('#storybook-root [data-part="item"]'));
    return all.findIndex((el) => el.getAttribute('data-active') === 'true');
  });
/** The index of the item that currently holds the keyboard. */
const focusedIndex = (page: Page) =>
  page.evaluate(() => {
    const all = Array.from(document.querySelectorAll('#storybook-root [data-part="item"]'));
    return all.indexOf(document.activeElement as Element);
  });
const holdsFocus = (page: Page, sel: string) =>
  page.locator(sel).first().evaluate((el) => el.ownerDocument.activeElement === el);
const checkIndexOf = (page: Page) =>
  page.evaluate(() => {
    const all = Array.from(document.querySelectorAll('#storybook-root [data-part="item"]'));
    return all.findIndex((el) => el.getAttribute('aria-checked') === 'true');
  });

/**
 * Drive args at runtime: the override is merged into the story's OWN args IN-PAGE, so a prop is exercised
 * through the story's own fixtures without round-tripping them through `page.evaluate`.
 */
async function drive(page: Page, storyId: string, overrides: Record<string, unknown>) {
  await page.evaluate(({ storyId, overrides }) => new Promise<void>((done) => {
    const w = window as any;
    const p = w.__STORYBOOK_PREVIEW__;
    Promise.resolve((p.storyStoreValue ?? p.storyStore).loadStory({ storyId })).then((st: any) => {
      const next: Record<string, unknown> = { ...(st.initialArgs ?? {}), ...overrides };
      const ch = w.__STORYBOOK_ADDONS_CHANNEL__;
      ch.once('storyRendered', () => requestAnimationFrame(() => { const R = (window as any).__STORYBOOK_PREVIEW__?.currentRender; const P = ['loading', 'beforeEach', 'rendering', 'playing', 'afterEach']; const w = () => { const ph = R?.phase; if (typeof ph === 'string' && !P.includes(ph)) done(); else setTimeout(w, 50); }; w(); }));
      ch.emit('updateStoryArgs', { storyId, updatedArgs: next });
    });
  }), { storyId, overrides });
}
const press = async (page: Page, key: string) => {
  await page.keyboard.press(key);
  await page.waitForTimeout(SETTLE);
};

// ── props[].effect — one exact expect per declared effect ─────────────────────────────────────────────

// id: two instances sharing id read and write the same last-scope value. The persisted key is
// `ui:tenant:last:<id>` -- a function of `id` alone -- so a story with id `switcher` reads and writes
// exactly that key. Proved by BOTH verbs on one key: the seeded value is READ (the panel marks it as the
// acting scope) and a choice is WRITTEN back to the same key.
test('tenant-switcher prop id keys the shared last-scope value under ui:tenant:last:<id> @tenant-switcher', async ({ page }) => {
  const KEY = 'ui:tenant:last:switcher';
  await page.addInitScript(([k]) => window.localStorage.setItem(k, JSON.stringify('northwind')), [KEY]);
  await open(page, DEFAULT);
  await click(page, part('trigger'));
  expect(await checkIndexOf(page), 'an instance reads the last-scope value stored under its own id').toBe(2);
  await click(page, part('item'), 0);
  const written = await page.evaluate((k) => window.localStorage.getItem(k), KEY);
  expect(JSON.parse(written as string), 'the same instance writes its new scope back to the same key').toBe('acme-prod');
});

// scope: a scope that changes to another tenant/environment carries the new scope. The trigger label and
// the state marker text are the frame's own copies of the acting scope; the "acting-scope header on every
// subsequent request" is the shell's, not this component's, so it has no element here.
test('tenant-switcher prop scope changed to another tenant carries it in the trigger label and the marker @tenant-switcher', async ({ page }) => {
  await open(page, DEFAULT);
  await drive(page, DEFAULT.id, { scope: SCOPES[2] });
  await page.waitForTimeout(SETTLE);
  expect(await trigger(page).getAttribute('aria-label'), 'the trigger label carries the new scope').toBe('Northwind Traders');
  expect((await visibleText(page, part('state')))?.trim(), 'the state marker text carries the new environment').toBe('SANDBOX');
});

// scopes: scopes.length === 1 is not a choice -- static chrome, no panel, no aria-haspopup, no menu.
test('tenant-switcher prop scopes with one entry renders static chrome with no menu semantics @tenant-switcher', async ({ page }) => {
  await open(page, DEFAULT);
  await drive(page, DEFAULT.id, { scopes: (stressArgs.scopes as any).scopes, scope: SCOPES[0] });
  await page.waitForTimeout(SETTLE);
  expect(await trigger(page).getAttribute('data-static'), 'a one-scope trigger is static chrome').not.toBeNull();
  expect(await trigger(page).getAttribute('aria-haspopup'), 'static chrome announces no popup').toBeNull();
  expect(await panel(page).getAttribute('role'), 'static chrome carries no menu semantics').toBeNull();
});

// label: the trigger's accessible name is `label`, never the visible tenant name alone.
test('tenant-switcher prop label names the trigger with the label and not the tenant name @tenant-switcher', async ({ page }) => {
  await open(page, DEFAULT);
  await drive(page, DEFAULT.id, { label: 'Acting organisation' });
  await page.waitForTimeout(SETTLE);
  expect(await trigger(page).getAttribute('aria-label'), "the trigger's accessible name equals label").toBe('Acting organisation');
  expect(await trigger(page).getAttribute('aria-label'), 'and is never the visible tenant name alone').not.toBe('Acme Industries — Staging');
});

// marker: marker=true and a non-production environment renders the environment name as text beside the
// trigger, readable without opening the panel.
test('tenant-switcher prop marker renders the non-production environment name as text beside the trigger @tenant-switcher', async ({ page }) => {
  await open(page, DEFAULT);
  const marker = page.locator(part('state')).first();
  await expect(marker, 'a non-production scope renders its marker').toBeVisible();
  expect((await marker.textContent())?.trim(), 'as the environment name in words').toBe('STAGING');
});

// open: open=true renders the panel and lands focus on the first item.
test('tenant-switcher prop open renders the panel and lands focus on the first item @tenant-switcher', async ({ page }) => {
  await open(page, OPEN);
  expect(await panel(page).evaluate((el) => (el as HTMLElement).hidden), 'open renders the panel').toBe(false);
  expect(await focusedIndex(page), 'focus.entry is the first item').toBe(0);
});

// ── keyboard — key by key ─────────────────────────────────────────────────────────────────────────────
// Driven through the component's own key handler (the root's onKeyDown): open at the first item, move, and
// read the state the handler produced. `data-active` is the core's own active index, never a DOM guess.

test('tenant-switcher keyboard ArrowDown moves to the next scope @tenant-switcher', async ({ page }) => {
  await open(page, OPEN);
  expect(await activeIndex(page), 'the panel opens active on the first scope').toBe(0);
  await press(page, 'ArrowDown');
  expect(await activeIndex(page), 'ArrowDown moves to the next scope').toBe(1);
});

test('tenant-switcher keyboard ArrowUp moves to the previous scope @tenant-switcher', async ({ page }) => {
  await open(page, OPEN);
  await press(page, 'ArrowDown');
  expect(await activeIndex(page), 'ArrowDown first moves off the first scope').toBe(1);
  await press(page, 'ArrowUp');
  expect(await activeIndex(page), 'ArrowUp moves to the previous scope').toBe(0);
});

test('tenant-switcher keyboard Enter selects the focused scope @tenant-switcher', async ({ page }) => {
  await open(page, OPEN);
  expect(await activeIndex(page), 'the panel opens on the first scope, ahead of the acting one').toBe(0);
  await press(page, 'Enter');
  expect(await panel(page).evaluate((el) => (el as HTMLElement).hidden), 'Enter closes the panel behind the choice').toBe(true);
  expect(await checkIndexOf(page), 'the focused scope becomes the acting one').toBe(0);
});

test('tenant-switcher keyboard Space selects the focused scope @tenant-switcher', async ({ page }) => {
  await open(page, OPEN);
  expect(await activeIndex(page), 'the panel opens on the first scope, ahead of the acting one').toBe(0);
  await press(page, 'Space');
  expect(await panel(page).evaluate((el) => (el as HTMLElement).hidden), 'Space closes the panel behind the choice').toBe(true);
  expect(await checkIndexOf(page), 'the focused scope becomes the acting one').toBe(0);
});

test('tenant-switcher keyboard Home moves to the first scope @tenant-switcher', async ({ page }) => {
  await open(page, OPEN);
  await press(page, 'ArrowDown');
  await press(page, 'End');
  expect(await activeIndex(page), 'End has moved to the last enabled scope').toBe(2);
  await press(page, 'Home');
  expect(await activeIndex(page), 'Home moves to the first scope').toBe(0);
});

test('tenant-switcher keyboard End moves to the last scope @tenant-switcher', async ({ page }) => {
  await open(page, OPEN);
  expect(await activeIndex(page), 'the panel opens on the first scope').toBe(0);
  await press(page, 'End');
  expect(await activeIndex(page), 'End moves to the last enabled scope').toBe(2);
});

test('tenant-switcher keyboard Escape closes the panel @tenant-switcher', async ({ page }) => {
  await open(page, OPEN);
  expect(await panel(page).evaluate((el) => (el as HTMLElement).hidden), 'the panel starts open').toBe(false);
  await press(page, 'Escape');
  expect(await panel(page).evaluate((el) => (el as HTMLElement).hidden), 'Escape closes the panel').toBe(true);
});

// ── focus.entry / focus.return — where the contract declares them ─────────────────────────────────────

test('tenant-switcher focus entry is the first item when the panel opens @tenant-switcher', async ({ page }) => {
  await open(page, CLOSED);
  await click(page, part('trigger'));
  expect(await holdsFocus(page, part('item')), 'focus.entry lands on the first item').toBe(true);
  expect(await focusedIndex(page), 'and it is the first item').toBe(0);
});

test('tenant-switcher focus return is the trigger on close @tenant-switcher', async ({ page }) => {
  await open(page, OPEN);
  await press(page, 'Escape');
  expect(await holdsFocus(page, part('trigger')), 'focus.return is the trigger').toBe(true);
});

// ── states — each declared state's visible difference ─────────────────────────────────────────────────

test('tenant-switcher state open paints a visible difference @tenant-switcher', async ({ page }) => {
  await open(page, DEFAULT);
  expect(await panel(page).evaluate((el) => (el as HTMLElement).hidden), 'the closed frame hides the panel').toBe(true);
  await click(page, part('trigger'));
  expect(await page.locator(part('root')).first().getAttribute('data-state'), 'the open root carries the open state').toBe('open');
  expect(await panel(page).evaluate((el) => (el as HTMLElement).hidden), 'the open frame paints the panel where the closed one does not').toBe(false);
});

test('tenant-switcher state closed paints a visible difference @tenant-switcher', async ({ page }) => {
  await open(page, CLOSED);
  expect(await page.locator(part('root')).first().getAttribute('data-state'), 'the closed root carries the closed state').toBe('closed');
  const closedH = await panel(page).evaluate((el) => (el as HTMLElement).getBoundingClientRect().height);
  await click(page, part('trigger'));
  const openH = await panel(page).evaluate((el) => (el as HTMLElement).getBoundingClientRect().height);
  expect(openH, 'the closed panel is drawn with no height and the open one is not').toBeGreaterThan(closedH + 1);
});

test('tenant-switcher state selected paints a visible difference @tenant-switcher', async ({ page }) => {
  await open(page, SELECTED);
  await click(page, part('trigger'));
  const checked = await checkIndexOf(page);
  expect(checked, 'one scope carries the selected state').toBeGreaterThanOrEqual(0);
  expect(await items(page).nth(checked).getAttribute('data-state'), 'the acting item carries the selected state').toBe('selected');
  expect(await items(page).nth(checked).locator('svg').count(), 'beside a check glyph, never the tint alone').toBeGreaterThan(0);
});

test('tenant-switcher state disabled paints a visible difference @tenant-switcher', async ({ page }) => {
  await open(page, DISABLED);
  await click(page, part('trigger'));
  const disabledIndex = await page.evaluate(() => {
    const all = Array.from(document.querySelectorAll('#storybook-root [data-part="item"]'));
    return all.findIndex((el) => el.getAttribute('aria-disabled') === 'true');
  });
  expect(disabledIndex, 'a granted-but-barred scope is declared, not inferred').toBeGreaterThanOrEqual(0);
  expect(await items(page).nth(disabledIndex).getAttribute('data-state'), 'and it renders disabled').toBe('disabled');
  const dim = await items(page).nth(disabledIndex).evaluate((el) => parseFloat(getComputedStyle(el).opacity));
  const live = await items(page).nth(0).evaluate((el) => parseFloat(getComputedStyle(el).opacity));
  expect(dim, 'the disabled item is dimmed against its enabled sibling').toBeLessThan(live);
});

// ── stress fixtures that apply ────────────────────────────────────────────────────────────────────────
// The entry's fixtures ship one stress fixture per declared kind (`long-text`, `emoji`, `diacritics`,
// `rtl`), each restating the acting scope's name, plus the `scopes: one` frame above. The declared effect
// must still hold under the stress, so each drives its fixture and re-reads the trigger's accessible name.

for (const kind of ['long-text', 'emoji', 'diacritics', 'rtl'] as const) {
  test(`tenant-switcher stress ${kind} keeps the acting scope in the trigger's accessible name @tenant-switcher`, async ({ page }) => {
    await open(page, DEFAULT);
    const args = stressArgs[kind] as any;
    await drive(page, DEFAULT.id, { scope: args.scope, scopes: args.scopes });
    await page.waitForTimeout(SETTLE);
    expect(await trigger(page).getAttribute('aria-label'), `the trigger carries the ${kind} scope name`).toBe(args.scope.name);
  });
}

test('tenant-switcher stress label fixture names the trigger with the label @tenant-switcher', async ({ page }) => {
  await open(page, DEFAULT);
  const args = stressArgs.label as any;
  await drive(page, DEFAULT.id, { label: args.label });
  await page.waitForTimeout(SETTLE);
  expect(await trigger(page).getAttribute('aria-label'), 'the label survives as the accessible name').toBe(args.label);
});
