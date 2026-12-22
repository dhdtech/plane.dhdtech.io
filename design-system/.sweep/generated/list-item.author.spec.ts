// Author spec for the "list-item" entry (§36). The generated list-item.spec.ts carries the generic
// layers (frame, text, sizing, contrast, motion, gestures); THIS file adds what only the contract's
// prose can say -- each props[].effect, the keyboard map key by key, the declared states' visible
// difference and the stress fixtures that apply. Every title carries `@list-item`, so
// `--grep @list-item` selects exactly this file.
//
// The contract declares NO focus entry and NO focus return (`focus.entry: null`, `focus.return: null`),
// so neither is asserted here: nothing beyond what the contract says is invented.
//
// Storybook has NO actions addon (`features.actions:false`), so a routed event is observed by installing
// the callback as an argument: `updateStoryArgs` is emitted on the preview channel IN-PAGE, so a function
// built here survives and fires when the component activates it.
import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { openStory, setArgs, type Entry } from '../harness/story';
import { AVATAR, stressArgs } from '../../list-item/ListItem.fixtures';

const BASE = process.env.SB_URL ?? 'http://127.0.0.1:6006';
const INDEX = JSON.parse(readFileSync(process.env.SB_INDEX ?? 'storybook-static/index.json', 'utf8'));
const contract = JSON.parse(readFileSync(new URL('../../contract.json', import.meta.url), 'utf8'));
const C = (contract as any).components.find((k: any) => k.id === 'list-item');
const THEME = 'light';

const STORIES: Entry[] = (Object.values(INDEX.entries) as Entry[])
  .filter((e) => e.type === 'story' && e.title.endsWith('/ListItem'))
  .map((e) => ({ ...e, sizing: (C as any).sizing }));
const story = (name: string): Entry => {
  const e = STORIES.find((s) => s.name === name);
  if (!e) throw new Error(`the ListItem group has no "${name}" story`);
  return e;
};
const DEFAULT = story('Default');

// ── selectors ─────────────────────────────────────────────────────────────────────────────────────────
// The row is the LIST-ITEM's own node, never a primitive composed into it: it is the <li> that carries
// `data-ui="list-item"`. Every own part is a descendant of it, and list-item's own label/icon come before
// the composed Button in DOM order, so `.first()` never reaches into the trailing control.
const LI = '[data-part="root"][data-ui="list-item"]';
const liRoot = (page: Page) => page.locator(LI).first();
const part = (page: Page, name: string) => page.locator(`${LI} [data-part="${name}"]`).first();
const rootBg = (page: Page) => liRoot(page).evaluate((el) => getComputedStyle(el).backgroundColor);
const settle = (page: Page) => page.waitForTimeout(250);
/** One animation frame — React flushes a discrete event's state on it, so a read after it sees the frame. */
const tick = (page: Page) => page.evaluate(() => new Promise<void>((r) => requestAnimationFrame(() => r())));

/**
 * Drive args at runtime, installing the named callbacks as in-page functions so an activation's routed
 * event is observable without the actions addon. Waits for the re-render before returning.
 */
async function drive(page: Page, storyId: string, args: Record<string, unknown>, handlers: string[] = []) {
  await page.evaluate(({ storyId, args, handlers }) => new Promise<void>((done) => {
    const w = window as any;
    w.__liCalls = [];
    const next: Record<string, unknown> = { ...args };
    for (const h of handlers) next[h] = (...a: unknown[]) => w.__liCalls.push({ name: h, args: a });
    const ch = w.__STORYBOOK_ADDONS_CHANNEL__;
    ch.once('storyRendered', () => requestAnimationFrame(() => { const R = (window as any).__STORYBOOK_PREVIEW__?.currentRender; const P = ['loading', 'beforeEach', 'rendering', 'playing', 'afterEach']; const w = () => { const ph = R?.phase; if (typeof ph === 'string' && !P.includes(ph)) done(); else setTimeout(w, 50); }; w(); }));
    ch.emit('updateStoryArgs', { storyId, updatedArgs: next });
  }), { storyId, args, handlers });
}
const calls = (page: Page) => page.evaluate(() => (window as any).__liCalls as { name: string; args: any[] }[]);

// ── props[].effect — one exact expect per declared effect ────────────────────────────────────────────

test('list-item prop avatar set renders that image in the icon part @list-item', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  // effect.when: "avatar is set"
  await setArgs(page, DEFAULT.id, { avatar: AVATAR });
  const icon = part(page, 'icon');
  // effect.observe: "the icon part renders that avatar image"
  expect(await icon.getAttribute('src'), 'the icon part renders that avatar image').toBe(AVATAR);
  expect(await icon.evaluate((el) => (el as HTMLImageElement).hidden), 'the set avatar is shown').toBe(false);
});

test('list-item prop title set makes the label element carry it @list-item', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  const TITLE = 'Grace Hopper';
  // effect.when: "title is set"
  await setArgs(page, DEFAULT.id, { title: TITLE });
  // effect.observe: "the label element's text equals title"
  expect(await part(page, 'label').textContent(), "the label element's text equals title").toBe(TITLE);
});

test('list-item prop subtitle set makes the caption element carry it @list-item', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  const SUBTITLE = 'Compilers · Arlington';
  // effect.when: "subtitle is set"
  await setArgs(page, DEFAULT.id, { subtitle: SUBTITLE });
  // effect.observe: "the caption element's text equals subtitle"
  expect(await part(page, 'caption').textContent(), "the caption element's text equals subtitle").toBe(SUBTITLE);
});

test('list-item prop action set renders the trigger and its activation calls action @list-item', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  // effect.when: "action is set" — shown against the unset frame the trigger renders hidden for.
  await drive(page, DEFAULT.id, { action: undefined });
  expect(await part(page, 'trigger').evaluate((el) => (el as HTMLButtonElement).hidden), 'with no action the trigger is hidden').toBe(true);
  await drive(page, DEFAULT.id, {}, ['action']);
  // effect.observe: "the trigger part renders and its activation calls action"
  expect(await part(page, 'trigger').evaluate((el) => (el as HTMLButtonElement).hidden), 'the trigger part renders when action is set').toBe(false);
  await part(page, 'trigger').click();
  await tick(page);
  expect((await calls(page)).map((c) => c.name), 'its activation calls action').toEqual(['action']);
});

test('list-item prop selected true carries data-state=selected and paints the selected surface @list-item', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  const resting = await rootBg(page);
  // effect.when: "selected=true"
  await setArgs(page, DEFAULT.id, { selected: true });
  await settle(page);
  // effect.observe: "the root carries data-state=selected and paints the selected surface"
  expect(await liRoot(page).getAttribute('data-state'), 'the root carries data-state=selected').toBe('selected');
  expect(await rootBg(page), 'the selected frame paints the selected surface').not.toBe(resting);
});

test('list-item prop active true carries data-state=active and paints the pressed surface, and a real press drives it too @list-item', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  const root = liRoot(page);
  const resting = await rootBg(page);
  // effect.observe, second half: "a real press drives it too"
  await root.dispatchEvent('pointerdown');
  await tick(page);
  expect(await root.getAttribute('data-state'), 'a real press drives the active state').toBe('active');
  await root.dispatchEvent('pointerup');
  await tick(page);
  // effect.when: "active=true"
  await setArgs(page, DEFAULT.id, { active: true });
  await settle(page);
  // effect.observe, first half: "the root carries data-state=active and paints the pressed surface"
  expect(await root.getAttribute('data-state'), 'the root carries data-state=active').toBe('active');
  expect(await rootBg(page), 'the active frame paints the pressed surface').not.toBe(resting);
});

test('list-item prop disabled true leaves the row unfocusable, its control inert, the row dimmed and aria-disabled mirrored @list-item', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  // effect.when: "disabled=true"
  await drive(page, DEFAULT.id, { disabled: true }, ['onActivate', 'action']);
  const root = liRoot(page);
  // effect.observe: "the row is not focusable" — a <li> with no tab stop reports -1.
  expect(await root.evaluate((el) => (el as HTMLElement).tabIndex), 'the row is not focusable').toBe(-1);
  // effect.observe: "aria-disabled mirrors it"
  expect(await root.getAttribute('aria-disabled'), 'aria-disabled mirrors the disabled state').toBe('true');
  // effect.observe: "the disabled tokens paint" — the row rides the --opacity-disabled token.
  expect(parseFloat(await root.evaluate((el) => getComputedStyle(el).opacity)), 'the disabled tokens paint the row').toBeLessThan(1);
  // effect.observe: "its control takes no activation" — neither the trailing action nor the row routes one.
  await part(page, 'trigger').focus();
  await page.keyboard.press('Enter');
  await part(page, 'label').click();
  await tick(page);
  expect((await calls(page)).map((c) => c.name), 'its control takes no activation').toEqual([]);
});

// ── keyboard — key by key ─────────────────────────────────────────────────────────────────────────────

for (const key of ['Enter', 'Space'] as const) {
  test(`list-item keyboard ${key} activates the focused row, and the trailing button activates its own action @list-item`, async ({ page }) => {
    await openStory(page, BASE, DEFAULT, THEME);
    await drive(page, DEFAULT.id, {}, ['onActivate', 'action']);
    const row = liRoot(page);
    // "activates the row while the row itself is focused"
    await row.focus();
    await page.keyboard.press(key);
    await tick(page);
    expect((await calls(page)).map((c) => c.name), `${key} activates the row while the row itself is focused`).toEqual(['onActivate']);
    // "(the trailing button activates its own action)" — the key while the trigger is focused reaches the action.
    await part(page, 'trigger').focus();
    await page.keyboard.press(key);
    await tick(page);
    expect((await calls(page)).map((c) => c.name), `${key} on the trailing button activates its own action, never the row`).toEqual(['onActivate', 'action']);
  });
}

// ── states — each declared state's visible difference ─────────────────────────────────────────────────

test('list-item state selected paints a surface of its own against the resting row @list-item', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  const resting = await rootBg(page);
  await openStory(page, BASE, story('Selected'), THEME);
  await settle(page);
  expect(await liRoot(page).getAttribute('data-state'), 'the selected frame carries the selected state').toBe('selected');
  expect(await rootBg(page), 'the selected frame paints a surface of its own').not.toBe(resting);
});

test('list-item state active paints a surface of its own against the resting row @list-item', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  const resting = await rootBg(page);
  await openStory(page, BASE, story('Active'), THEME);
  await settle(page);
  expect(await liRoot(page).getAttribute('data-state'), 'the active frame carries the active state').toBe('active');
  expect(await rootBg(page), 'the active frame paints a surface of its own').not.toBe(resting);
});

test('list-item state disabled dims the row against the resting one @list-item', async ({ page }) => {
  await openStory(page, BASE, story('Disabled'), THEME);
  const dimmed = parseFloat(await liRoot(page).evaluate((el) => getComputedStyle(el).opacity));
  expect(await liRoot(page).getAttribute('data-state'), 'the disabled frame carries the disabled state').toBe('disabled');
  await openStory(page, BASE, DEFAULT, THEME);
  const resting = parseFloat(await liRoot(page).evaluate((el) => getComputedStyle(el).opacity));
  expect(dimmed, 'the disabled frame is dimmed where the resting row is not').toBeLessThan(resting);
});

// ── stress fixtures that apply — title and subtitle each declare long-text, emoji, diacritics and rtl ──

for (const [kind, args] of Object.entries(stressArgs) as [string, Record<string, unknown>][]) {
  test(`list-item stress ${kind} renders the line it was given, in full @list-item`, async ({ page }) => {
    await openStory(page, BASE, DEFAULT, THEME);
    await setArgs(page, DEFAULT.id, args);
    // text: single — each line renders the string it was given, never cut.
    if ('title' in args) {
      expect(await part(page, 'label').textContent(), `the ${kind} title renders the string it was given`).toBe(args.title);
    } else {
      expect(await part(page, 'caption').textContent(), `the ${kind} subtitle renders the string it was given`).toBe(args.subtitle);
    }
  });
}
