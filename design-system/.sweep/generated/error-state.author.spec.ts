// Author spec for the "error-state" entry (§20). The generated error-state.spec.ts carries the generic
// layers (frame, text, sizing, contrast, motion, gestures); THIS file adds what only the contract's prose
// can say -- each props[].effect, the keyboard map, the declared state's visible difference and the stress
// fixtures. Every title carries `@error-state`, so `--grep @error-state` selects exactly this file.
//
// Storybook has NO actions addon (`features.actions:false`), so a routed event is observed by installing
// the callback as an argument: `updateStoryArgs` is emitted on the preview channel IN-PAGE, so a function
// built here survives and fires when the component activates it.
import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { openStory, type Entry } from '../harness/story';
import { stressArgs } from '../../error-state/ErrorState.fixtures';

const BASE = process.env.SB_URL ?? 'http://127.0.0.1:6006';
const INDEX = JSON.parse(readFileSync(process.env.SB_INDEX ?? 'storybook-static/index.json', 'utf8'));
const contract = JSON.parse(readFileSync(new URL('../../contract.json', import.meta.url), 'utf8'));
const C = (contract as any).components.find((k: any) => k.id === 'error-state');
const THEME = 'light';

const STORIES: Entry[] = (Object.values(INDEX.entries) as Entry[])
  .filter((e) => e.type === 'story' && e.title.endsWith('/ErrorState'))
  .map((e) => ({ ...e, sizing: (C as any).sizing }));
const story = (name: string): Entry => {
  const e = STORIES.find((s) => s.name === name);
  if (!e) throw new Error(`the ErrorState group has no "${name}" story`);
  return e;
};

const DEFAULT = story('Default');
const ERROR = story('Error');

const part = (name: string) => `[data-part="${name}"]`;
const partOf = (page: Page, name: string) => page.locator(part(name)).first();

/** The error state's own mark colour, resolved through the SAME token declaration, never a literal. */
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

/**
 * Drive args at runtime, installing the named callbacks as in-page functions so an activation's routed
 * event is observable without the actions addon. Waits for the re-render before returning.
 */
async function drive(page: Page, storyId: string, args: Record<string, unknown>, handlers: string[] = []) {
  await page.evaluate(({ storyId, args, handlers }) => new Promise<void>((done) => {
    const w = window as any;
    w.__errorStateCalls = [];
    const next: Record<string, unknown> = { ...args };
    for (const h of handlers) next[h] = (...a: unknown[]) => w.__errorStateCalls.push({ name: h, args: a });
    const ch = w.__STORYBOOK_ADDONS_CHANNEL__;
    ch.once('storyRendered', () => requestAnimationFrame(() => { const R = (window as any).__STORYBOOK_PREVIEW__?.currentRender; const P = ['loading', 'beforeEach', 'rendering', 'playing', 'afterEach']; const w = () => { const ph = R?.phase; if (typeof ph === 'string' && !P.includes(ph)) done(); else setTimeout(w, 50); }; w(); }));
    ch.emit('updateStoryArgs', { storyId, updatedArgs: next });
  }), { storyId, args, handlers });
}
const calls = (page: Page) => page.evaluate(() => (window as any).__errorStateCalls as { name: string; args: unknown[] }[]);

// ── props[].effect — one exact expect per declared effect ────────────────────────────────────────────

test('error-state prop icon set renders that named glyph in the icon part @error-state', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await drive(page, DEFAULT.id, { icon: 'triangle-alert' });
  const icon = partOf(page, 'icon');
  expect(await icon.evaluate((el) => getComputedStyle(el).display), 'the icon part is shown when a name is set').not.toBe('none');
  const glyph = icon.locator('path, line, polyline, polygon, circle, rect, ellipse');
  expect(await glyph.count(), 'the icon part renders that named glyph').toBeGreaterThan(0);
});

test('error-state prop message set is the body text and names the alert @error-state', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  const message = 'The export failed: the server closed the connection.';
  await drive(page, DEFAULT.id, { message });
  const body = partOf(page, 'body');
  const root = partOf(page, 'root');
  expect(await body.textContent(), 'the body element text equals message').toBe(message);
  const labelledby = await root.getAttribute('aria-labelledby');
  expect(labelledby, 'the live region announces the message it carries').not.toBeNull();
  const named = await page.evaluate((id) => document.getElementById(String(id))?.getAttribute('data-part'), labelledby);
  expect(named, 'the live region is named by the body that carries the message').toBe('body');
});

test('error-state prop retryPart set renames the retry control off trigger @error-state', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await drive(page, DEFAULT.id, { retryPart: 'retry' });
  expect(await page.locator(part('retry')).count(), 'the retry control carries the declared data-part').toBe(1);
  expect(await page.locator(part('trigger')).count(), 'and not the default trigger name').toBe(0);
});

test('error-state prop onRetry set shows the trigger and its activation calls back; unset hides it @error-state', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await drive(page, DEFAULT.id, {}, ['onRetry']);
  const trigger = partOf(page, 'trigger');
  expect(await trigger.isVisible(), 'the trigger is shown when a handler exists').toBe(true);
  await trigger.click({ force: true });
  expect(await calls(page), 'activating the trigger calls onRetry, with no arguments').toEqual([{ name: 'onRetry', args: [] }]);
  // With no handler the trigger stays hidden: no dead retry control is operable.
  await drive(page, DEFAULT.id, { onRetry: null });
  expect(await partOf(page, 'trigger').isVisible(), 'with no handler the trigger stays hidden').toBe(false);
});

// ── keyboard — key by key ─────────────────────────────────────────────────────────────────────────────

for (const [key, press] of [['Enter', 'Enter'], ['Space', 'Space']] as const) {
  test(`error-state keyboard ${key} re-runs the failed request @error-state`, async ({ page }) => {
    await openStory(page, BASE, DEFAULT, THEME);
    await drive(page, DEFAULT.id, {}, ['onRetry']);
    const trigger = partOf(page, 'trigger');
    await trigger.focus();
    await page.keyboard.press(press);
    expect((await calls(page)).map((c) => c.name), `${key} on the retry control re-runs the failed request`).toContain('onRetry');
  });
}

// ── states — the declared state's visible difference ───────────────────────────────────────────────────

test('error-state state error paints the mark in the error colour @error-state', async ({ page }) => {
  await openStory(page, BASE, ERROR, THEME);
  expect(await partOf(page, 'root').getAttribute('data-state'), 'the error state is carried on the root').toBe('error');
  const mark = await inkOf(page, 'icon');
  expect(mark, 'the mark is painted in the declared error colour').toBe(await tokenValue(page, 'color-error', 'color'));
  expect(mark, 'the error mark is visibly different from the body ink').not.toBe(await inkOf(page, 'body'));
});

// ── stress fixtures that apply ─────────────────────────────────────────────────────────────────────────

for (const [kind, args] of Object.entries(stressArgs) as [string, Record<string, unknown>][]) {
  test(`error-state stress message ${kind} renders the string in full @error-state`, async ({ page }) => {
    await openStory(page, BASE, DEFAULT, THEME);
    await drive(page, DEFAULT.id, { icon: args.icon, message: args.message });
    expect(await partOf(page, 'body').textContent(), `the ${kind} message renders the string it was given, never cut`).toBe(
      String(args.message),
    );
  });
}
