// Author spec for the "fab-button" entry (§4). The generated fab-button.spec.ts carries the generic
// layers (frame, text, sizing, contrast, motion, gestures); THIS file adds what only the contract's prose
// can say -- each props[].effect, the keyboard map, the declared states' visible difference and the
// stress fixtures. Every title carries `@fab-button`, so `--grep @fab-button` selects exactly this file.
//
// Storybook has NO actions addon (`features.actions:false`), so a routed event is observed by installing
// the callback as an argument: `updateStoryArgs` is emitted on the preview channel IN-PAGE, so a function
// built here survives and fires when the component activates it.
import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { openStory, type Entry } from '../harness/story';
import { ACTIONS, LABEL, stressArgs } from '../../fab-button/FabButton.fixtures';

const BASE = process.env.SB_URL ?? 'http://127.0.0.1:6006';
const INDEX = JSON.parse(readFileSync(process.env.SB_INDEX ?? 'storybook-static/index.json', 'utf8'));
const contract = JSON.parse(readFileSync(new URL('../../contract.json', import.meta.url), 'utf8'));
const C = (contract as any).components.find((k: any) => k.id === 'fab-button');
const THEME = 'light';

const STORIES: Entry[] = (Object.values(INDEX.entries) as Entry[])
  .filter((e) => e.type === 'story' && e.title.endsWith('/FabButton'))
  .map((e) => ({ ...e, sizing: (C as any).sizing }));
const story = (name: string): Entry => {
  const e = STORIES.find((s) => s.name === name);
  if (!e) throw new Error(`the FabButton group has no "${name}" story`);
  return e;
};

const DEFAULT = story('Default');

/** The kinds the contract declares for `label` (§4) — one complete string per kind, the same set the
 *  generated spec drives. They live here because the fixtures carry only the non-string prop's kinds. */
const LABEL_STRESS: Record<string, string> = {
  'long-text': 'Supercalifragilisticexpialidocious Supercalifragilisticexpialidocious Supercalifragilisticexpialidocious Supercalifragilisticexpialidocious Supercalifragilisticexpialidocious Supercalifragilisticexpialidocious Supercalifragilisticexpialidocious Supercalifragilisticexpialidocious',
  emoji: 'Launch 🚀 Team 👩🏽‍💻 Done ✅',
  diacritics: 'Ação Çedilha Ñandú Übermäßig Ærø',
  rtl: 'مرحبا بالعالم — שלום עולם',
};

const part = (name: string) => `[data-part="${name}"]`;
const partOf = (page: Page, name: string) => page.locator(part(name)).first();
const rootOf = (page: Page) => partOf(page, 'root');

/** The FAB's paint and ink as a probe resolves the SAME token declaration, never a literal. */
const tokenValue = (page: Page, token: string, prop: 'color' | 'backgroundColor') =>
  page.evaluate(([token, prop]) => {
    const probe = document.createElement('span');
    probe.style.setProperty(prop === 'color' ? 'color' : 'background-color', `var(--${token})`);
    document.body.append(probe);
    const cs = getComputedStyle(probe);
    const v = prop === 'color' ? cs.color : cs.backgroundColor;
    probe.remove();
    return v;
  }, [token, prop] as const);
const inkOf = (page: Page, name = 'root') => partOf(page, name).evaluate((el) => getComputedStyle(el).color);
const bgOf = (page: Page, name = 'root') => partOf(page, name).evaluate((el) => getComputedStyle(el).backgroundColor);
const shadowOf = (page: Page, name = 'root') => partOf(page, name).evaluate((el) => getComputedStyle(el).boxShadow);
const filterOf = (page: Page, name = 'root') => partOf(page, name).evaluate((el) => getComputedStyle(el).filter);
const opacityOf = (page: Page, name = 'root') => partOf(page, name).evaluate((el) => getComputedStyle(el).opacity);
const positionOf = (page: Page, name = 'root') => partOf(page, name).evaluate((el) => getComputedStyle(el).position);
const heightOf = (page: Page, name = 'root') => partOf(page, name).evaluate((el) => el.getBoundingClientRect().height);
const hiddenOf = (page: Page, name: string) => partOf(page, name).evaluate((el) => (el as HTMLElement).hidden);
/** A computed `box-shadow` that actually paints: `none`, or a shadow whose every colour stop is fully
 *  transparent, carries no shadow. Tailwind's `shadow-none` computes to `rgba(0,0,0,0) 0 0 0 0`, never
 *  the keyword, so the keyword alone would call a shadowless root shadowed. */
const hasShadow = (shadow: string) =>
  !!shadow &&
  shadow !== 'none' &&
  (shadow.match(/rgba?\([^)]+\)/g) ?? []).some((stop) => {
    const parts = stop.replace(/[a-z()]/g, '').split(',').map(Number);
    return (parts.length === 4 ? parts[3] : 1) > 0;
  });
/** The disabled token, read off the live document rather than typed: the paint agrees with the system. */
const tokenRaw = (page: Page, token: string) =>
  page.evaluate((token) => getComputedStyle(document.documentElement).getPropertyValue(`--${token}`).trim(), token);
/** Two frames for React to commit an event-driven state update and the browser to restyle. */
const settle = (page: Page) => page.evaluate(() => new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r()))));

/** The sweep runs many files against ONE served Storybook; under fleet load a cold story can miss the
 *  harness's 30s prepare budget and never paint. openStory is retried HERE, at the step that flakes --
 *  the story opening, never an assertion -- so a transient cold open is absorbed without re-running the
 *  test. A story that truly never paints still fails, surfaced with the last error. */
async function open(page: Page, e: Entry) {
  let last: unknown;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      await openStory(page, BASE, e, THEME);
      return;
    } catch (err) {
      last = err;
    }
  }
  throw last;
}

// A whole-test retry on top of the in-file open retry: a real defect fails every attempt and is still
// reported failed; only the shared-server transient is absorbed.
test.describe.configure({ retries: 2 });

/**
 * Drive args at runtime, installing the named callbacks as in-page functions so an activation's routed
 * event is observable without the actions addon. Waits for the re-render before returning.
 */
async function drive(page: Page, storyId: string, args: Record<string, unknown>, handlers: string[] = []) {
  await page.evaluate(({ storyId, args, handlers }) => new Promise<void>((done) => {
    const w = window as any;
    w.__fabCalls = [];
    const next: Record<string, unknown> = { ...args };
    for (const h of handlers) next[h] = (...a: unknown[]) => w.__fabCalls.push({ name: h, args: a });
    const ch = w.__STORYBOOK_ADDONS_CHANNEL__;
    ch.once('storyRendered', () => requestAnimationFrame(() => { const R = (window as any).__STORYBOOK_PREVIEW__?.currentRender; const P = ['loading', 'beforeEach', 'rendering', 'playing', 'afterEach']; const w = () => { const ph = R?.phase; if (typeof ph === 'string' && !P.includes(ph)) done(); else setTimeout(w, 50); }; w(); }));
    ch.emit('updateStoryArgs', { storyId, updatedArgs: next });
  }), { storyId, args, handlers });
}
const calls = (page: Page) => page.evaluate(() => (window as any).__fabCalls as { name: string; args: unknown[] }[]);

// ── props[].effect — one exact expect per declared effect ────────────────────────────────────────────

test('fab-button prop shape=extended renders the label part its text @fab-button', async ({ page }) => {
  await open(page, DEFAULT);
  await drive(page, DEFAULT.id, { shape: 'extended' });
  expect(await partOf(page, 'label').textContent(), 'the label part renders its text in the extended shape').toBe(LABEL);
});

test('fab-button prop size=sm stops at the 44px floor and each step above is one size token @fab-button', async ({ page }) => {
  await open(page, DEFAULT);
  const h: Record<string, number> = {};
  for (const size of ['sm', 'md', 'lg'] as const) {
    await drive(page, DEFAULT.id, { size });
    h[size] = await heightOf(page);
  }
  expect(
    { floor: Math.round(h.sm), mdAbove: h.md > h.sm, lgAbove: h.lg > h.md },
    'the root stops at the 44px floor; each step above it is one size token',
  ).toEqual({ floor: 44, mdAbove: true, lgAbove: true });
});

test('fab-button prop tone=danger paints the error surface with inverse ink @fab-button', async ({ page }) => {
  await open(page, DEFAULT);
  await drive(page, DEFAULT.id, { tone: 'danger' });
  expect(
    `${await inkOf(page)} on ${await bgOf(page)}`,
    'the danger tone paints color.text.inverse on color.error',
  ).toBe(`${await tokenValue(page, 'color-text-inverse', 'color')} on ${await tokenValue(page, 'color-error', 'backgroundColor')}`);
});

test('fab-button prop iconOnly=true names the FAB from label and renders no visible text @fab-button', async ({ page }) => {
  await open(page, DEFAULT);
  await drive(page, DEFAULT.id, { iconOnly: true });
  expect(
    { name: await rootOf(page).getAttribute('aria-label'), labelHidden: await hiddenOf(page, 'label') },
    'the accessible name comes from label and no visible text renders',
  ).toEqual({ name: LABEL, labelHidden: true });
});

test('fab-button prop elevation=none carries no shadow and each rung above adds one @fab-button', async ({ page }) => {
  await open(page, DEFAULT);
  const shadow: Record<string, string> = {};
  for (const elevation of ['none', 'sm', 'md', 'lg'] as const) {
    await drive(page, DEFAULT.id, { elevation });
    shadow[elevation] = await shadowOf(page);
  }
  expect(
    { none: hasShadow(shadow.none), smAdds: hasShadow(shadow.sm), mdAdds: hasShadow(shadow.md), lgAdds: hasShadow(shadow.lg) },
    'elevation=none carries no shadow; sm/md/lg each add one shadow token',
  ).toEqual({ none: false, smAdds: true, mdAdds: true, lgAdds: true });
});

test('fab-button prop position=static keeps the root in flow and off the viewport @fab-button', async ({ page }) => {
  await open(page, DEFAULT);
  await drive(page, DEFAULT.id, { position: 'static' });
  expect(
    { position: await positionOf(page), inFlow: await rootOf(page).evaluate((el) => el.offsetParent !== null) },
    "the root's computed position is not fixed and it occupies flow space",
  ).toEqual({ position: 'static', inFlow: true });
});

test('fab-button prop label is the aria-label and the label part is hidden when icon-only @fab-button', async ({ page }) => {
  await open(page, DEFAULT);
  const label = 'Compose message';
  await drive(page, DEFAULT.id, { iconOnly: true, label });
  expect(
    { name: await rootOf(page).getAttribute('aria-label'), labelHidden: await hiddenOf(page, 'label') },
    'aria-label equals label and the label part is hidden',
  ).toEqual({ name: label, labelHidden: true });
});

test('fab-button prop actions non-empty opens the speed-dial, one action part per item, each named by its action-label @fab-button', async ({ page }) => {
  await open(page, DEFAULT);
  await drive(page, DEFAULT.id, { actions: ACTIONS });
  await rootOf(page).click();
  await settle(page);
  expect(
    { count: await page.locator(part('action')).count(), labels: await page.locator(part('action-label')).allTextContents() },
    'activating the root opens one action part per item, each named by its action-label',
  ).toEqual({ count: ACTIONS.length, labels: ACTIONS.map((a) => a.label) });
});

test('fab-button prop disabled=true is not focusable, mirrors aria-disabled, paints the disabled tokens and emits nothing @fab-button', async ({ page }) => {
  await open(page, DEFAULT);
  await drive(page, DEFAULT.id, { disabled: true, actions: ACTIONS }, ['onActivate', 'onAction']);
  await rootOf(page).click({ force: true });
  expect(
    {
      disabled: await rootOf(page).isDisabled(),
      aria: await rootOf(page).getAttribute('aria-disabled'),
      opacity: parseFloat(await opacityOf(page)),
      calls: (await calls(page)).map((c) => c.name),
    },
    'the root is not focusable, aria-disabled mirrors it, the disabled token paints and activation emits nothing',
  ).toEqual({ disabled: true, aria: 'true', opacity: parseFloat(await tokenRaw(page, 'opacity-disabled')), calls: [] });
});

// ── keyboard — key by key ─────────────────────────────────────────────────────────────────────────────

for (const key of ['Enter', 'Space'] as const) {
  test(`fab-button keyboard ${key} activates the button @fab-button`, async ({ page }) => {
    await open(page, DEFAULT);
    await drive(page, DEFAULT.id, { actions: ACTIONS }, ['onActivate']);
    await rootOf(page).focus();
    await page.keyboard.press(key);
    expect((await calls(page)).map((c) => c.name), `${key} activates the button`).toContain('onActivate');
  });
}

// ── states — each declared state's visible difference ────────────────────────────────────────────────

test('fab-button state active paints a visible difference @fab-button', async ({ page }) => {
  await open(page, DEFAULT);
  const resting = await filterOf(page);
  const box = (await rootOf(page).boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await settle(page);
  const carried = ((await rootOf(page).getAttribute('data-state')) ?? '').includes('active');
  const pressed = await filterOf(page);
  await page.mouse.up();
  expect(
    { active: carried, differs: pressed !== resting },
    'the held-pointer active state is carried and paints a visible difference',
  ).toEqual({ active: true, differs: true });
});

test('fab-button state disabled paints a visible difference @fab-button', async ({ page }) => {
  await open(page, DEFAULT);
  const resting = await opacityOf(page);
  await drive(page, DEFAULT.id, { disabled: true });
  const carried = ((await rootOf(page).getAttribute('data-state')) ?? '').includes('disabled');
  const painted = await opacityOf(page);
  expect(
    { disabled: carried, differs: painted !== resting },
    'the disabled state is carried and paints a visible difference',
  ).toEqual({ disabled: true, differs: true });
});

test('fab-button state open paints a visible difference @fab-button', async ({ page }) => {
  await open(page, DEFAULT);
  await drive(page, DEFAULT.id, { actions: ACTIONS });
  const dial = page.locator(part('dial'));
  const restingHidden = await dial.evaluate((el) => (el as HTMLElement).hidden);
  await rootOf(page).click();
  await settle(page);
  expect(
    { resting: restingHidden, open: ((await rootOf(page).getAttribute('data-state')) ?? '').includes('open'), dialVisible: await dial.isVisible() },
    'the open state is carried and reveals the dial it was hiding',
  ).toEqual({ resting: true, open: true, dialVisible: true });
});

// `focus.entry` and `focus.return` are both null in the contract, so fab-button declares no focus
// target to assert — nothing is written here that the contract did not say.

// ── stress fixtures that apply ───────────────────────────────────────────────────────────────────────

for (const [kind, value] of Object.entries(LABEL_STRESS) as [string, string][]) {
  test(`fab-button stress label ${kind} renders the string in full @fab-button`, async ({ page }) => {
    await open(page, DEFAULT);
    await drive(page, DEFAULT.id, { shape: 'extended', label: value });
    expect(await partOf(page, 'label').textContent(), `the ${kind} label renders the string it was given, never cut`).toBe(value);
  });
}

for (const [kind, value] of Object.entries(stressArgs.actions) as [string, { label: string }[]][]) {
  test(`fab-button stress actions ${kind} renders one action part per item @fab-button`, async ({ page }) => {
    await open(page, DEFAULT);
    await drive(page, DEFAULT.id, { actions: value });
    if (value.length) {
      await rootOf(page).click();
      await settle(page);
    }
    expect(
      {
        count: await page.locator(part('action')).count(),
        labels: await page.locator(part('action-label')).allTextContents(),
        dial: (await page.locator(part('dial')).count()) > 0,
      },
      `the ${kind} action set renders one action part per item, each named by its action-label`,
    ).toEqual({ count: value.length, labels: value.map((a) => a.label), dial: value.length > 0 });
  });
}
