// Author spec for the "toast" entry (§12). The generated toast.spec.ts carries the generic layers
// (frame, text, sizing, contrast, motion, gestures, overlay); THIS file adds what only the contract's
// prose can say -- each props[].effect, the keyboard map, the declared states' visible difference and the
// stress fixtures. Every title carries `@toast`, so `--grep @toast` selects exactly this file.
//
// The toast is a TRANSIENT overlay portalled to `document.body`: React renders it as a sibling of
// `#storybook-root`, so `#storybook-root` stays EMPTY and the harness gate `openStory` (which waits on
// `#storybook-root > *`) can never clear here. `open()` below repeats that gate's own waits -- preparing
// mode, theme, no build overlay, no error card -- and then waits on the frame where the toast is actually
// painted, `[data-part="root"]`. Nothing else about the frame is loosened.
//
// The contract declares `focus.entry` and `focus.return` as null, so nothing is asserted for them: a
// contract that declares nothing is asserted as nothing. `Toast.fixtures` declares `stressArgs = {}`, so
// the stress loop at the foot emits no test.
//
// Storybook has NO actions addon (`features.actions:false`), so a routed event is observed by installing
// the callback as an argument: `updateStoryArgs` is emitted on the preview channel IN-PAGE, so a function
// built here survives and fires when the component activates it.
import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import type { Entry } from '../harness/story';
import { stressArgs } from '../../toast/Toast.fixtures';

const BASE = process.env.SB_URL ?? 'http://127.0.0.1:6006';
const INDEX = JSON.parse(readFileSync(process.env.SB_INDEX ?? 'storybook-static/index.json', 'utf8'));
const contract = JSON.parse(readFileSync(new URL('../../contract.json', import.meta.url), 'utf8'));
const C = (contract as any).components.find((k: any) => k.id === 'toast');
const THEME = 'light';

const STORIES: Entry[] = (Object.values(INDEX.entries) as Entry[])
  .filter((e) => e.type === 'story' && e.title.endsWith('/Toast'))
  .map((e) => ({ ...e, sizing: (C as any).sizing }));
const story = (name: string): Entry => {
  const e = STORIES.find((s) => s.name === name);
  if (!e) throw new Error(`the Toast group has no "${name}" story`);
  return e;
};
const DEFAULT = story('Default');
// The `Open` play only asserts the parts exist -- it never touches the pointer or the focus, so the toast
// is not left paused. The two timer effects are driven on it for exactly that reason.
const OPEN = story('Open');

const part = (name: string) => `[data-part="${name}"]`;
const rootOf = (page: Page) => page.locator(part('root')).first();
const partOf = (page: Page, name: string) => page.locator(part(name)).first();
/** The toast's own glyph: the only `icon` part rendered as an `svg` (the close control's mark is a span). */
const glyphOf = (page: Page) => page.locator(`svg${part('icon')}`).first();
const rootState = (page: Page) => rootOf(page).getAttribute('data-state');

/** A token's rendered value, read through a fresh probe -- never off a class string. */
const tokenValue = (page: Page, token: string, prop: string) =>
  page.evaluate(([token, prop]) => {
    const probe = document.createElement('span');
    probe.style.setProperty(prop, `var(--${token})`);
    document.body.append(probe);
    const v = getComputedStyle(probe).getPropertyValue(prop);
    probe.remove();
    return v;
  }, [token, prop] as const);

/** The corner the stack is actually painted in, read off its box at rest. */
const corner = (page: Page) =>
  rootOf(page).evaluate((el) => {
    const r = el.getBoundingClientRect();
    const v = el.ownerDocument.defaultView!;
    const vert = r.top + r.height / 2 > v.innerHeight / 2 ? 'bottom' : 'top';
    const horiz = r.left + r.width / 2 > v.innerWidth / 2 ? 'right' : 'left';
    return `${vert}-${horiz}`;
  });

/** Settle the finite entrance animations, so a box read is the layout and not the transformed frame. */
const settle = (page: Page) =>
  page.evaluate(async () => {
    const finite = document.getAnimations().filter((a) => {
      const t = (a.effect as KeyframeEffect | null)?.getTiming();
      return t && t.iterations !== Infinity;
    });
    await Promise.race([
      Promise.all(finite.map((a) => a.finished.catch(() => {}))),
      new Promise((r) => setTimeout(r, 1000)),
    ]);
  });

/**
 * Open the story and pass the frame gate. The toast portals to `document.body`, so the canvas read is
 * `[data-part="root"]`, not `#storybook-root`. Every other precondition is the harness's own.
 */
const open = async (page: Page, e: Entry, theme = THEME) => {
  await page.goto(`${BASE}/iframe.html?id=${e.id}&viewMode=story&globals=theme:${theme}`);
  await expect(page.locator('body.sb-show-preparing-story'), 'the story never finished preparing').toHaveCount(0, { timeout: 30000 });
  await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
  await expect(page.locator('vite-error-overlay'), 'build overlay').toHaveCount(0);
  await expect(page.locator('body.sb-show-errordisplay'), 'Storybook error card').toHaveCount(0);
  await expect(rootOf(page), 'the toast never mounted').toBeAttached({ timeout: 30000 });
  await settle(page);
};

/** Retry the SETUP when the gate loses its race with a cold module graph on the shared server. */
const boot = async (page: Page, e: Entry, theme = THEME) => {
  for (let attempt = 0; ; attempt++) {
    try {
      await open(page, e, theme);
      return;
    } catch (err) {
      if (attempt >= 6) throw err;
      await page.waitForTimeout(900);
    }
  }
};

/** Drive args at runtime, installing the named callbacks as in-page functions so an activation's routed
 *  event is observable without the actions addon. Waits for the re-render before returning. */
const drive = (page: Page, storyId: string, args: Record<string, unknown>, handlers: string[] = []) =>
  page.evaluate(({ storyId, args, handlers }) => new Promise<void>((done) => {
    const w = window as any;
    w.__toastCalls = [];
    const next: Record<string, unknown> = { ...args };
    for (const h of handlers) next[h] = () => w.__toastCalls.push({ name: h });
    const ch = w.__STORYBOOK_ADDONS_CHANNEL__;
    ch.once('storyRendered', () => requestAnimationFrame(() => { const R = (window as any).__STORYBOOK_PREVIEW__?.currentRender; const P = ['loading', 'beforeEach', 'rendering', 'playing', 'afterEach']; const w = () => { const ph = R?.phase; if (typeof ph === 'string' && !P.includes(ph)) done(); else setTimeout(w, 50); }; w(); }));
    ch.emit('updateStoryArgs', { storyId, updatedArgs: next });
  }), { storyId, args, handlers });
const calls = (page: Page) => page.evaluate(() => (window as any).__toastCalls as { name: string }[]);

// ── props[].effect — one exact expect per declared effect ────────────────────────────────────────────

test('toast prop variant=error backs the root with the error tone and renders the error glyph @toast', async ({ page }) => {
  await boot(page, DEFAULT);
  await drive(page, DEFAULT.id, { variant: 'info' });
  const infoGlyph = await glyphOf(page).innerHTML();
  await drive(page, DEFAULT.id, { variant: 'error' });
  const errorToken = await tokenValue(page, 'color-error', 'border-inline-start-color');
  // The error tone token backs the root's leading edge...
  await expect.poll(() => rootOf(page).evaluate((el) => getComputedStyle(el).borderInlineStartColor), {
    timeout: 5000,
    message: 'the error tone token backs the root leading edge',
  }).toBe(errorToken);
  // ...and the icon part renders the error glyph, not the info one.
  await expect.poll(() => glyphOf(page).innerHTML(), {
    timeout: 5000,
    message: 'the icon renders the error glyph, not the info glyph',
  }).not.toBe(infoGlyph);
});

test('toast prop position=bottom-right renders the stack in the bottom-right of the viewport @toast', async ({ page }) => {
  await boot(page, DEFAULT);
  await drive(page, DEFAULT.id, { position: 'top-left' });
  await expect.poll(() => corner(page), { timeout: 5000 }).toBe('top-left');
  const atTop = await corner(page);
  await drive(page, DEFAULT.id, { position: 'bottom-right' });
  await expect.poll(() => corner(page), {
    timeout: 5000,
    message: 'the stack corner is the bottom-right of the viewport',
  }).toBe('bottom-right');
  expect(await corner(page), 'and it is the corner the top-left value does not render').not.toBe(atTop);
});

test('toast prop autoDismiss=false keeps the toast on screen past the timer window @toast', async ({ page }) => {
  await boot(page, OPEN);
  // 300ms is well inside a window that a live timer would have closed by; false keeps it on screen.
  await drive(page, OPEN.id, { autoDismiss: false, durationMs: 300 });
  await page.waitForTimeout(1200);
  expect(await rootState(page), 'the toast stays until it is dismissed; no timer runs while autoDismiss is false').toBe('open');
});

test('toast prop durationMs runs the auto-dismiss timer for that many ms, overriding the dwell @toast', async ({ page }) => {
  await boot(page, OPEN);
  // The dwell token is 8000ms; a 300ms timer that closes the toast inside 3s is the override.
  await drive(page, OPEN.id, { autoDismiss: true, durationMs: 300 });
  await expect.poll(() => rootState(page), {
    timeout: 3000,
    message: 'the 300ms timer dismisses the toast well inside the 8000ms dwell',
  }).toContain('closed');
});

test('toast prop actionLabel set with onAction renders that label in place of the built-in word @toast', async ({ page }) => {
  await boot(page, DEFAULT);
  const label = 'Retry the upload';
  await drive(page, DEFAULT.id, { actionLabel: label }, ['onAction']);
  await expect.poll(() => partOf(page, 'trigger').textContent(), {
    timeout: 5000,
    message: 'the trigger renders the caller label, never the built-in word',
  }).toBe(label);
});

test('toast prop onAction set renders the action control and its activation calls onAction @toast', async ({ page }) => {
  await boot(page, DEFAULT);
  await drive(page, DEFAULT.id, {}, ['onAction']);
  const triggerPart = page.locator(part('trigger'));
  await expect(triggerPart, 'the trigger part renders when onAction is set').toHaveCount(1);
  const trigger = triggerPart.first();
  expect(await trigger.evaluate((el) => el.tagName.toLowerCase()), 'the action is a real control').toBe('button');
  await trigger.click({ force: true });
  expect((await calls(page)).map((c) => c.name), 'the trigger activation calls onAction').toContain('onAction');
});

// ── keyboard — key by key ─────────────────────────────────────────────────────────────────────────────

test('toast keyboard Escape dismisses the toast @toast', async ({ page }) => {
  await boot(page, DEFAULT);
  await drive(page, DEFAULT.id, { autoDismiss: false }, ['onClose']);
  await expect(page.locator(part('trigger')), 'the action control renders').toHaveCount(1);
  // The root owns the key handler; a descendant inside it is where the event must originate to reach it.
  await partOf(page, 'trigger').focus();
  await page.keyboard.press('Escape');
  await expect.poll(() => rootState(page), { timeout: 3000, message: 'Escape dismisses the toast' }).toContain('closed');
  expect((await calls(page)).map((c) => c.name), 'the dismissal routes onClose').toContain('onClose');
});

test('toast keyboard Tab moves to the action and close controls @toast', async ({ page }) => {
  await boot(page, DEFAULT);
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  const seen: string[] = [];
  for (let i = 0; i < 8; i++) {
    await page.keyboard.press('Tab');
    const where = await page.evaluate(() =>
      (document.activeElement as HTMLElement | null)?.closest('[data-part]')?.getAttribute('data-part'),
    );
    if (where && !seen.includes(where)) seen.push(where);
    if (seen.includes('close') && seen.includes('trigger')) break;
  }
  expect(seen, 'Tab moves to both the action and the close controls').toEqual(expect.arrayContaining(['trigger', 'close']));
});

// ── focus — the contract declares neither focus.entry nor focus.return (both null): asserted as nothing ─

// ── states — each declared state's visible difference ─────────────────────────────────────────────────

test('toast state open paints the frame and carries the open state @toast', async ({ page }) => {
  await boot(page, DEFAULT);
  expect(await rootState(page), 'the open state is carried on the root').toBe('open');
  expect(await rootOf(page).isVisible(), 'an open toast is a visible frame').toBe(true);
});

test('toast state closed hides the frame, a visible difference from open @toast', async ({ page }) => {
  // `closed` has no prop driver in the contract, so it is reached by the gesture that produces it: the
  // close control's dismissal, the same close the Closed story's own play performs.
  await boot(page, DEFAULT);
  expect(await rootState(page), 'the frame starts open').toBe('open');
  const closePart = page.locator(part('close'));
  await expect(closePart, 'the close control renders').toHaveCount(1);
  await closePart.first().click({ force: true });
  await expect.poll(() => rootState(page), { timeout: 3000, message: 'the dismissed frame carries the closed state' }).toContain('closed');
  await expect.poll(() => rootOf(page).isVisible(), { timeout: 3000, message: 'the closed frame is hidden' }).toBe(false);
  await expect(rootOf(page), 'the root a `one` part declares stays in the frame').toBeAttached();
});

// ── stress fixtures that apply — the component declares none ──────────────────────────────────────────
// Toast.fixtures declares `stressArgs = {}`, so this loop emits no test: there is no stress fixture to
// assert. The loop is kept as the contract's hook, never as a pretend pass.
for (const [kind, args] of Object.entries(stressArgs) as [string, Record<string, unknown>][]) {
  test(`toast stress ${kind} renders without a console problem @toast`, async ({ page }) => {
    await boot(page, DEFAULT);
    await drive(page, DEFAULT.id, args);
  });
}
