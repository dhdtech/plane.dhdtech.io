// Author spec for the "locale-switcher" entry (§83). The generated locale-switcher.spec.ts carries the
// generic layers (frame, text, sizing, contrast, motion, gestures, a11y); THIS file adds what only the
// contract's prose can say -- each props[].effect, the keyboard map key by key, focus.entry / focus.return,
// each declared state's visible difference and the stress fixtures that apply. Every title carries
// `@locale-switcher`, so `--grep @locale-switcher` selects exactly this file.
//
// Every option renders its locale tag beside the flag; three of the six locales are English and share a
// flag family, so the tag is the only on-screen cue that tells them apart. A `profile` variant renders the
// same options inline as a radio group and supplies no trigger and no panel.
//
// Storybook has NO actions addon (`features.actions:false`), so a routed event is observed by installing the
// callback as an argument: `updateStoryArgs` is emitted on the preview channel IN-PAGE, so a function built
// here survives and fires when the component calls it.
import { test, expect, type Page, type Locator } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { openStory, visiblyRevealed, type Entry } from '../harness/story';
import { stressArgs } from '../../locale-switcher/LocaleSwitcher.fixtures';

const BASE = process.env.SB_URL ?? 'http://127.0.0.1:6006';
const INDEX = JSON.parse(readFileSync(process.env.SB_INDEX ?? 'storybook-static/index.json', 'utf8'));
const contract = JSON.parse(readFileSync(new URL('../../contract.json', import.meta.url), 'utf8'));
const C = (contract as any).components.find((k: any) => k.id === 'locale-switcher');
const THEME = 'light';

// The six locales the library defines, in the core's declared order (§83).
const LOCALES = ['pt-BR', 'en-US', 'en-CA', 'fr-FR', 'es-ES', 'en-AU'];

const STORIES: Entry[] = (Object.values(INDEX.entries) as Entry[])
  .filter((e) => e.type === 'story' && e.title.endsWith('/LocaleSwitcher'))
  .map((e) => ({ ...e, sizing: (C as any).sizing }));
const story = (name: string): Entry => {
  const e = STORIES.find((s) => s.name === name);
  if (!e) throw new Error(`the LocaleSwitcher group has no "${name}" story`);
  return e;
};
const DEFAULT = story('Default');

/** `openStory`'s two flaky gates are the `data-theme` assertion and a story whose module chunk fails to
 *  fetch -- under the sweep's worker pool against a single dev server both are the server, not the frame
 *  (the sibling badge/accordion specs flake the same way). The frame itself is deterministic, so a bounded
 *  re-open is enough; the assertions that follow never retry. */
const open = async (page: Page, e: Entry) => {
  for (let attempt = 1; ; attempt++) {
    try { return await openStory(page, BASE, e, THEME); }
    catch (err) { if (attempt >= 10) throw err; await page.waitForTimeout(700 * attempt); }
  }
};

const P = (name: string) => `[data-part="${name}"]`;
const root = (page: Page) => page.locator('[data-ui="locale-switcher"]');
const trigger = (page: Page) => page.locator(P('trigger')).first();
const panel = (page: Page) => page.locator(P('panel')).first();
const items = (page: Page) => page.locator(P('item'));
const itemTags = (page: Page) => items(page).evaluateAll((els) => els.map((e) => (e.textContent ?? '').trim()));
const panelHidden = (page: Page) => panel(page).evaluate((e) => e.hasAttribute('hidden'));
const rootState = (page: Page) => root(page).getAttribute('data-state');
const triggerFlag = (page: Page) => trigger(page).locator(P('image')).first().getAttribute('data-country');
const selectedIndex = (page: Page) => items(page).evaluateAll((els) => els.findIndex((e) => e.getAttribute('aria-selected') === 'true'));
const focusedIndex = (page: Page) => page.evaluate(() => {
  const el = document.activeElement as HTMLElement | null;
  if (!el || el.getAttribute('data-part') !== 'item') return -1;
  return [...document.querySelectorAll('[data-part="item"]')].indexOf(el);
});
const focusedPart = (page: Page) => page.evaluate(() =>
  (document.activeElement as HTMLElement | null)?.getAttribute('data-part') ?? null);
const cueOf = (l: Locator) => l.evaluate((e) => {
  const s = getComputedStyle(e);
  return `${s.backgroundColor}|${s.boxShadow}|${s.color}|${s.fontWeight}`;
});

/**
 * Drive args at runtime. The override is merged into the story's OWN args IN-PAGE (never round-tripping a
 * React element through page.evaluate), and the promise resolves on the channel's `storyRendered` OR a
 * bounded fallback, so an update that does not re-render cannot hang the test.
 */
async function drive(page: Page, storyId: string, overrides: Record<string, unknown>, handlers: string[] = []) {
  await page.evaluate(({ storyId, overrides, handlers }) => new Promise<void>((done) => {
    const w = window as any;
    w.__lsCalls = [];
    const ch = w.__STORYBOOK_ADDONS_CHANNEL__;
    let settled = false;
    const fin = () => { if (!settled) { settled = true; done(); } };
    ch.once('storyRendered', () => requestAnimationFrame(fin));
    setTimeout(fin, 1500);
    const p = w.__STORYBOOK_PREVIEW__;
    Promise.resolve((p.storyStoreValue ?? p.storyStore).loadStory({ storyId })).then((st: any) => {
      const next: Record<string, unknown> = { ...(st.initialArgs ?? {}), ...overrides };
      for (const h of handlers) next[h] = (...a: unknown[]) => w.__lsCalls.push({ name: h, args: a });
      ch.emit('updateStoryArgs', { storyId, updatedArgs: next });
    });
  }), { storyId, overrides, handlers });
}

/** Open one story and let the story's own play settle, so nothing the spec asserts races it. */
const prepare = async (page: Page, e: Entry) => { await open(page, e); await page.waitForTimeout(600); };

/** Put the panel in the wanted open/closed state through the control a reader has, from either starting frame. */
const setOpen = async (page: Page, want: boolean) => {
  if ((await panelHidden(page)) !== want) return;
  await trigger(page).evaluate((el) => (el as HTMLElement).click());
  await expect.poll(() => panelHidden(page), { timeout: 5000 }).toBe(!want);
};
const openPanel = (page: Page) => setOpen(page, true);
const closePanel = (page: Page) => setOpen(page, false);

/** Set `value` to `target`, driving through a value the frame is NOT already on first: a one-write drive to
 *  the value the frame already carries is a no-op, so a frame whose chosen locale had drifted would stay. */
const setValue = async (page: Page, storyId: string, target: string) => {
  const cur = (await trigger(page).textContent() ?? '').trim();
  const first = LOCALES.find((v) => v !== cur) ?? 'en-US';
  await drive(page, storyId, { value: first });
  if (first !== target) await drive(page, storyId, { value: target });
};

/** Open the panel and wait until the SELECTED item holds DOM focus -- the entry the contract declares, and
 *  the cursor every item-scoped key moves from. Returns that item's index. Polled, because the focus is
 *  applied by an effect one commit after the panel opens. */
const focusSelected = async (page: Page) => {
  await openPanel(page);
  const start = await selectedIndex(page);
  await expect.poll(() => focusedIndex(page), { timeout: 10_000, message: 'the panel opens with the selected item focused' }).toBe(start);
  return start;
};

// ── props[].effect — one exact expect per declared effect ────────────────────────────────────────────

// Every driven read POLLS: a runtime args update renders a frame later, and under the sweep's worker pool
// the render can clear the drive's own bounded wait -- a read taken on the promise's resolution races it.
test('locale-switcher prop value="fr-FR" shows the FR flag on the header trigger @locale-switcher', async ({ page }) => {
  await prepare(page, DEFAULT);
  await setValue(page, DEFAULT.id, 'fr-FR');
  await expect.poll(() => triggerFlag(page), { timeout: 10_000, message: 'the trigger shows the FR flag' }).toBe('FR');
});

test('locale-switcher prop locales unset renders one item per country in the library order @locale-switcher', async ({ page }) => {
  await prepare(page, DEFAULT);
  await openPanel(page);
  expect(await itemTags(page), 'one item per declared country, in pt-BR, en-US, en-CA, fr-FR, es-ES, en-AU').toEqual(LOCALES);
});

test('locale-switcher prop variant="profile" renders an inline radiogroup and no trigger or panel @locale-switcher', async ({ page }) => {
  await prepare(page, DEFAULT);
  await drive(page, DEFAULT.id, { variant: 'profile' });
  await expect.poll(async () => ({
    role: await root(page).getAttribute('role'),
    variant: await root(page).getAttribute('data-variant'),
    triggers: await page.locator(P('trigger')).count(),
    panels: await page.locator(P('panel')).count(),
    radios: await page.locator('input[data-part="item"][type="radio"]').count(),
  }), { timeout: 10_000, message: 'a radiogroup of radios, no trigger, no panel' })
    .toEqual({ role: 'radiogroup', variant: 'profile', triggers: 0, panels: 0, radios: LOCALES.length });
});

// ── keyboard — the contract's map, key by key ─────────────────────────────────────────────────────────

// Every read after a keypress POLLS: the key routes an action and the frame re-renders a commit later.
for (const key of ['Enter', 'Space'] as const) {
  test(`locale-switcher keyboard ${key} on the trigger opens the panel @locale-switcher`, async ({ page }) => {
    await prepare(page, DEFAULT);
    await closePanel(page);
    await trigger(page).focus();
    expect(await panelHidden(page), 'the panel starts hidden').toBe(true);
    await page.keyboard.press(key);
    await expect.poll(() => panelHidden(page), { timeout: 10_000, message: `${key} on the trigger opens the panel` }).toBe(false);
  });

  test(`locale-switcher keyboard ${key} on an item selects it @locale-switcher`, async ({ page }) => {
    await prepare(page, DEFAULT);
    const start = await focusSelected(page);
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press(key);
    await expect.poll(() => selectedIndex(page), { timeout: 10_000, message: `${key} selects the item the cursor moved onto` }).toBe((start + 1) % LOCALES.length);
  });
}

test('locale-switcher keyboard ArrowDown on the trigger opens the panel @locale-switcher', async ({ page }) => {
  await prepare(page, DEFAULT);
  await closePanel(page);
  await trigger(page).focus();
  await page.keyboard.press('ArrowDown');
  await expect.poll(() => panelHidden(page), { timeout: 10_000, message: 'ArrowDown opens the panel from the trigger' }).toBe(false);
});

test('locale-switcher keyboard ArrowDown on an item moves to the next item @locale-switcher', async ({ page }) => {
  await prepare(page, DEFAULT);
  const start = await focusSelected(page);
  await page.keyboard.press('ArrowDown');
  await expect.poll(async () => [await focusedPart(page), await focusedIndex(page)], { timeout: 10_000, message: 'ArrowDown moves to the next item' })
    .toEqual(['item', (start + 1) % LOCALES.length]);
});

test('locale-switcher keyboard ArrowUp moves to the previous item @locale-switcher', async ({ page }) => {
  await prepare(page, DEFAULT);
  const start = await focusSelected(page);
  await page.keyboard.press('ArrowUp');
  await expect.poll(async () => [await focusedPart(page), await focusedIndex(page)], { timeout: 10_000, message: 'ArrowUp moves to the previous item' })
    .toEqual(['item', (start - 1 + LOCALES.length) % LOCALES.length]);
});

test('locale-switcher keyboard ArrowLeft moves to the previous item in the flag grid @locale-switcher', async ({ page }) => {
  await prepare(page, DEFAULT);
  const start = await focusSelected(page);
  await page.keyboard.press('ArrowLeft');
  await expect.poll(async () => [await focusedPart(page), await focusedIndex(page)], { timeout: 10_000, message: 'ArrowLeft moves to the previous item' })
    .toEqual(['item', (start - 1 + LOCALES.length) % LOCALES.length]);
});

test('locale-switcher keyboard ArrowRight moves to the next item in the flag grid @locale-switcher', async ({ page }) => {
  await prepare(page, DEFAULT);
  const start = await focusSelected(page);
  await page.keyboard.press('ArrowRight');
  await expect.poll(async () => [await focusedPart(page), await focusedIndex(page)], { timeout: 10_000, message: 'ArrowRight moves to the next item' })
    .toEqual(['item', (start + 1) % LOCALES.length]);
});

test('locale-switcher keyboard Escape closes the panel and returns focus to the trigger @locale-switcher', async ({ page }) => {
  await prepare(page, DEFAULT);
  await focusSelected(page);
  await page.keyboard.press('Escape');
  await expect.poll(async () => [await panelHidden(page), await focusedPart(page)], { timeout: 10_000, message: 'Escape closes the panel and hands focus back' })
    .toEqual([true, 'trigger']);
});

// ── focus.entry / focus.return ────────────────────────────────────────────────────────────────────────

test('locale-switcher focus entry is the selected item when the panel opens @locale-switcher', async ({ page }) => {
  await prepare(page, DEFAULT);
  const start = await focusSelected(page);
  await expect.poll(() => focusedPart(page), { timeout: 10_000, message: 'the panel opens with focus on an item' }).toBe('item');
  expect(await focusedIndex(page), 'the focused item is the selected one').toBe(start);
});

test('locale-switcher focus return is the trigger after an item is selected @locale-switcher', async ({ page }) => {
  await prepare(page, DEFAULT);
  await focusSelected(page);
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect.poll(() => focusedPart(page), { timeout: 10_000, message: 'selecting an item returns focus to the trigger' }).toBe('trigger');
});

// ── states — each declared state's visible difference ─────────────────────────────────────────────────

test('locale-switcher state open reveals the panel and swaps the root state @locale-switcher', async ({ page }) => {
  await prepare(page, DEFAULT);
  await closePanel(page);
  expect(await rootState(page), 'the resting frame is the closed state').toBe('closed');
  await openPanel(page);
  expect(await rootState(page), 'the open state reaches the root').toBe('open');
  const r = await visiblyRevealed(page, panel(page));
  expect(r.revealed, `the open panel is revealed (${r.why})`).toBe(true);
});

test('locale-switcher state closed hides the panel @locale-switcher', async ({ page }) => {
  await prepare(page, DEFAULT);
  await closePanel(page);
  expect([await rootState(page), await panelHidden(page)], 'the closed frame carries the closed state on a hidden panel').toEqual(['closed', true]);
  const r = await visiblyRevealed(page, panel(page));
  expect(r.revealed, `the closed panel paints nothing (${r.why})`).toBe(false);
});

test('locale-switcher state selected marks the chosen item and paints it differently @locale-switcher', async ({ page }) => {
  await prepare(page, DEFAULT);
  const chosen = page.locator('[data-part="item"][aria-selected="true"]');
  expect(await chosen.count(), 'exactly one option is the chosen one').toBe(1);
  expect(await chosen.getAttribute('data-state'), 'the chosen item carries the selected state').toBe('selected');
  const other = page.locator('[data-part="item"][aria-selected="false"]').first();
  expect(await cueOf(chosen), 'the chosen item paints a visible difference from a resting one').not.toBe(await cueOf(other));
});

// ── stress fixtures that apply ───────────────────────────────────────────────────────────────────────

test('locale-switcher stress locales empty renders no item and keeps the frame @locale-switcher', async ({ page }) => {
  await prepare(page, DEFAULT);
  await drive(page, DEFAULT.id, stressArgs.empty);
  await expect.poll(() => items(page).count(), { timeout: 10_000, message: 'an empty list renders no item (§83 behaviour 3)' }).toBe(0);
  expect(await root(page).count(), 'the frame stays with no item').toBe(1);
});

test('locale-switcher stress locales one renders exactly one item @locale-switcher', async ({ page }) => {
  await prepare(page, DEFAULT);
  await drive(page, DEFAULT.id, stressArgs.one);
  await expect.poll(() => itemTags(page), { timeout: 10_000, message: 'the single option renders its tag' }).toEqual(['fr-FR']);
});

test('locale-switcher stress locales many renders one item per locale @locale-switcher', async ({ page }) => {
  await prepare(page, DEFAULT);
  await drive(page, DEFAULT.id, stressArgs.many);
  await expect.poll(() => itemTags(page), { timeout: 10_000, message: 'one item per locale in the list' }).toEqual(stressArgs.many.locales);
});
