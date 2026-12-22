// Author spec for the "button" entry (§7). The generated button.spec.ts carries the generic layers
// (frame, text, sizing, contrast, motion, gestures); THIS file adds what only the contract's prose can
// say -- each props[].effect, the keyboard map, the declared states' visible difference and the stress
// fixtures. Every title carries `@button`, so `--grep @button` selects exactly this file.
//
// Storybook has NO actions addon (`features.actions:false`), so a routed event is observed by installing
// the callback as an argument: `updateStoryArgs` is emitted on the preview channel IN-PAGE, so a function
// built here survives and fires when the component activates it.
import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { openStory, type Entry } from '../harness/story';
import { stressArgs } from '../../button/Button.fixtures';

// One Storybook is shared by every scoped run on this machine, so an `openStory` navigation can lose the
// race for it and time out on a frame a moment later is fine (measured: the same file clears 12/12 warm
// and stalls under concurrent runs). Retry the whole test; a real defect fails on every attempt.
test.describe.configure({ retries: 3 });

const BASE = process.env.SB_URL ?? 'http://127.0.0.1:6006';
const INDEX = JSON.parse(readFileSync(process.env.SB_INDEX ?? 'storybook-static/index.json', 'utf8'));
const contract = JSON.parse(readFileSync(new URL('../../contract.json', import.meta.url), 'utf8'));
const C = (contract as any).components.find((k: any) => k.id === 'button');
const THEME = 'light';

const STORIES: Entry[] = (Object.values(INDEX.entries) as Entry[])
  .filter((e) => e.type === 'story' && e.title.endsWith('/Button'))
  .map((e) => ({ ...e, sizing: (C as any).sizing }));
const story = (name: string): Entry => {
  const e = STORIES.find((s) => s.name === name);
  if (!e) throw new Error(`the Button group has no "${name}" story`);
  return e;
};

const DEFAULT = story('Default');
const LOADING = story('Loading');
const DISABLED = story('Disabled');
const ACTIVE = story('Active');

const part = (name: string) => `[data-part="${name}"]`;
const partOf = (page: Page, name: string) => page.locator(part(name)).first();

/** The root's rendered width, and its container's content width (block: w-full = 100% of that box). */
const rootWidth = (page: Page) => partOf(page, 'root').evaluate((el) => el.getBoundingClientRect().width);
const containerContentWidth = (page: Page) =>
  partOf(page, 'root').evaluate((el) => {
    const p = el.parentElement as HTMLElement;
    const cs = getComputedStyle(p);
    return p.clientWidth - parseFloat(cs.paddingLeft || '0') - parseFloat(cs.paddingRight || '0');
  });

/** The declared disabled token, resolved exactly the way the component's own CSS resolves it. */
const disabledToken = (page: Page) =>
  page.evaluate(() => {
    const probe = document.createElement('div');
    probe.style.setProperty('opacity', 'var(--opacity-disabled)');
    document.body.append(probe);
    const v = getComputedStyle(probe).opacity;
    probe.remove();
    return v;
  });

/**
 * Drive args at runtime, installing the named callbacks as in-page functions so an activation's routed
 * event is observable without the actions addon. Waits for the re-render before returning.
 */
async function drive(page: Page, storyId: string, args: Record<string, unknown>, handlers: string[] = []) {
  await page.evaluate(({ storyId, args, handlers }) => new Promise<void>((done) => {
    const w = window as any;
    w.__buttonCalls = [];
    const next: Record<string, unknown> = { ...args };
    for (const h of handlers) next[h] = (...a: unknown[]) => w.__buttonCalls.push({ name: h, args: a });
    const ch = w.__STORYBOOK_ADDONS_CHANNEL__;
    ch.once('storyRendered', () => requestAnimationFrame(() => { const R = (window as any).__STORYBOOK_PREVIEW__?.currentRender; const P = ['loading', 'beforeEach', 'rendering', 'playing', 'afterEach']; const w = () => { const ph = R?.phase; if (typeof ph === 'string' && !P.includes(ph)) done(); else setTimeout(w, 50); }; w(); }));
    ch.emit('updateStoryArgs', { storyId, updatedArgs: next });
  }), { storyId, args, handlers });
}
const calls = (page: Page) => page.evaluate(() => (window as any).__buttonCalls as { name: string; args: unknown[] }[]);

// ── props[].effect — one test per declared effect ───────────────────────────────────────────────────
// `variant` and `size` declare `effect: null` and `bare` declares no effect; nothing is asserted for them.

test('button prop loading=true announces busy, renders the indicator and emits nothing on activation @button', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await drive(page, DEFAULT.id, { loading: true }, ['onActivate']);
  const root = partOf(page, 'root');
  expect(await root.getAttribute('aria-busy'), 'the root carries aria-busy=true').toBe('true');
  expect(await root.getAttribute('data-state'), 'the busy state is carried on the root').toContain('loading');
  expect(await partOf(page, 'indicator').getAttribute('hidden'), 'the indicator renders, unhidden').toBeNull();
  await root.evaluate((el) => (el as HTMLElement).click());
  expect((await calls(page)).map((c) => c.name), 'a busy button emits nothing').toEqual([]);
});

test('button prop disabled=true is not focusable and emits nothing on activation @button', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await drive(page, DEFAULT.id, { disabled: true }, ['onActivate']);
  const root = partOf(page, 'root');
  expect(await root.isDisabled(), 'a disabled button cannot take focus').toBe(true);
  await root.evaluate((el) => (el as HTMLElement).click());
  expect((await calls(page)).map((c) => c.name), 'a disabled button emits nothing').toEqual([]);
});

test('button prop block=true fills its container content width @button', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await drive(page, DEFAULT.id, { block: true });
  const [box, given] = [await rootWidth(page), await containerContentWidth(page)];
  expect(Math.abs(box - given), "the root's rendered width equals its container's content width").toBeLessThanOrEqual(2);
});

// ── keyboard — key by key ─────────────────────────────────────────────────────────────────────────────

for (const [key, press] of [['Enter', 'Enter'], ['Space', 'Space']] as const) {
  test(`button keyboard ${key} activates the button @button`, async ({ page }) => {
    await openStory(page, BASE, DEFAULT, THEME);
    await drive(page, DEFAULT.id, {}, ['onActivate']);
    const root = partOf(page, 'root');
    await root.evaluate((el) => (el as HTMLElement).focus());
    await page.keyboard.press(press);
    expect((await calls(page)).map((c) => c.name), `${key} activates the button`).toContain('onActivate');
  });
}

// ── states — each declared state's visible difference ─────────────────────────────────────────────────
// `focus.entry` and `focus.return` are both null in the contract, so no focus test is emitted.

test('button state loading shows the indicator the resting frame hides @button', async ({ page }) => {
  await openStory(page, BASE, LOADING, THEME);
  expect(await partOf(page, 'root').getAttribute('data-state'), 'the loading state is carried').toContain('loading');
  expect(await partOf(page, 'indicator').getAttribute('hidden'), 'the busy frame reveals the indicator').toBeNull();
  await drive(page, LOADING.id, { loading: false });
  expect(await partOf(page, 'indicator').getAttribute('hidden'), 'the resting frame hides the indicator').not.toBeNull();
});

test('button state disabled dims the root to the declared disabled token @button', async ({ page }) => {
  await openStory(page, BASE, DISABLED, THEME);
  const root = partOf(page, 'root');
  expect(await root.getAttribute('data-state'), 'the disabled state is carried').toContain('disabled');
  const painted = await root.evaluate((el) => getComputedStyle(el).opacity);
  expect(parseFloat(painted), 'a disabled button is dimmed').toBeLessThan(1);
  expect(parseFloat(painted), 'the dim is the declared disabled token').toBeCloseTo(parseFloat(await disabledToken(page)), 2);
});

test('button state active shrinks the pressed frame below the resting one @button', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  const root = partOf(page, 'root');
  const resting = await rootWidth(page);
  const box = (await root.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.waitForTimeout(60);
  expect(await root.getAttribute('data-state'), 'a held pointer puts the button in its pressed state').toContain('active');
  const pressed = await rootWidth(page);
  await page.mouse.up();
  expect(pressed, 'the pressed frame is visibly smaller than the resting frame').toBeLessThan(resting);
});

// ── stress fixtures that apply ────────────────────────────────────────────────────────────────────────

for (const [kind, args] of Object.entries(stressArgs) as [string, { children: string[] }][]) {
  test(`button stress ${kind} renders the whole label @button`, async ({ page }) => {
    await openStory(page, BASE, DEFAULT, THEME);
    await drive(page, DEFAULT.id, args);
    const text = args.children.join('');
    const label = partOf(page, 'label');
    expect(await label.textContent(), `the ${kind} label renders the string it was given, never cut`).toBe(text);
    expect(await label.evaluate((el) => el.scrollWidth - el.clientWidth), `the ${kind} label is never clipped by its own box`).toBeLessThanOrEqual(1);
  });
}
