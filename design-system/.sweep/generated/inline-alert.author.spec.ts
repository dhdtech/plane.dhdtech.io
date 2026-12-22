// Author spec for the "inline-alert" entry (§30). The generated inline-alert.spec.ts carries the generic
// layers (frame, text, sizing, contrast, motion, gestures); THIS file adds what only the contract's prose
// can say -- each props[].effect, the keyboard map, the declared states' visible difference and the stress
// fixtures. Every title carries `@inline-alert`, so `--grep @inline-alert` selects exactly this file.
//
// Storybook has NO actions addon (`features.actions:false`), so a routed event is observed by installing
// the callback as an argument: `updateStoryArgs` is emitted on the preview channel IN-PAGE, so a function
// built here survives and fires when the component activates it.
import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { openStory, type Entry } from '../harness/story';
import { defaultMessage } from '../../messages';
import { stressArgs } from '../../inline-alert/InlineAlert.fixtures';

const BASE = process.env.SB_URL ?? 'http://127.0.0.1:6006';
const INDEX = JSON.parse(readFileSync(process.env.SB_INDEX ?? 'storybook-static/index.json', 'utf8'));
const contract = JSON.parse(readFileSync(new URL('../../contract.json', import.meta.url), 'utf8'));
const C = (contract as any).components.find((k: any) => k.id === 'inline-alert');
const THEME = 'light';

const STORIES: Entry[] = (Object.values(INDEX.entries) as Entry[])
  .filter((e) => e.type === 'story' && e.title.endsWith('/InlineAlert'))
  .map((e) => ({ ...e, sizing: (C as any).sizing }));
const story = (name: string): Entry => {
  const e = STORIES.find((s) => s.name === name);
  if (!e) throw new Error(`the InlineAlert group has no "${name}" story`);
  return e;
};

const DEFAULT = story('Default');
const OPEN = story('Open');

const part = (name: string) => `[data-part="${name}"]`;
const partOf = (page: Page, name: string) => page.locator(part(name)).first();

/** A tone token as it resolves once painted, read through the SAME declaration the class carries. */
const tokenValue = (page: Page, token: string, prop: string) =>
  page.evaluate(([token, prop]) => {
    const probe = document.createElement('span');
    probe.style.setProperty(prop, `var(--${token})`);
    document.body.append(probe);
    const v = getComputedStyle(probe).getPropertyValue(prop);
    probe.remove();
    return v;
  }, [token, prop] as const);
const styleOf = (page: Page, name: string, prop: string) =>
  partOf(page, name).evaluate((el, prop) => getComputedStyle(el).getPropertyValue(prop), prop);

/**
 * Drive args at runtime, installing the named callbacks as in-page functions so an activation's routed
 * event is observable without the actions addon. Waits for the re-render before returning.
 */
async function drive(page: Page, storyId: string, args: Record<string, unknown>, handlers: string[] = []) {
  await page.evaluate(({ storyId, args, handlers }) => new Promise<void>((done) => {
    const w = window as any;
    w.__inlineAlertCalls = [];
    const next: Record<string, unknown> = { ...args };
    for (const h of handlers) next[h] = (...a: unknown[]) => w.__inlineAlertCalls.push({ name: h, args: a });
    const ch = w.__STORYBOOK_ADDONS_CHANNEL__;
    ch.once('storyRendered', () => requestAnimationFrame(() => { const R = (window as any).__STORYBOOK_PREVIEW__?.currentRender; const P = ['loading', 'beforeEach', 'rendering', 'playing', 'afterEach']; const w = () => { const ph = R?.phase; if (typeof ph === 'string' && !P.includes(ph)) done(); else setTimeout(w, 50); }; w(); }));
    ch.emit('updateStoryArgs', { storyId, updatedArgs: next });
  }), { storyId, args, handlers });
}
const calls = (page: Page) => page.evaluate(() => (window as any).__inlineAlertCalls as { name: string; args: unknown[] }[]);

// ── props[].effect — one exact expect per declared effect ────────────────────────────────────────────

test('inline-alert prop tone=warning backs the root and paints the warning glyph @inline-alert', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await drive(page, DEFAULT.id, { tone: 'info' });
  const infoGlyph = await partOf(page, 'icon').innerHTML();
  await drive(page, DEFAULT.id, { tone: 'warning' });
  // The warning tone token backs the root's leading edge...
  expect(await styleOf(page, 'root', 'border-inline-start-color'), 'the warning tone token backs the root').toBe(
    await tokenValue(page, 'color-warning', 'border-inline-start-color'),
  );
  // ...and the icon part carries it and renders the warning glyph, not the info one.
  expect(await styleOf(page, 'icon', 'color'), 'the warning tone token paints the icon').toBe(
    await tokenValue(page, 'color-warning', 'color'),
  );
  expect(await partOf(page, 'icon').innerHTML(), 'the icon renders the warning glyph, not the info glyph').not.toBe(infoGlyph);
});

test('inline-alert prop title set is the header element text @inline-alert', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  const title = 'Your trial ends in three days';
  await drive(page, DEFAULT.id, { title });
  expect(await partOf(page, 'header').textContent(), "the header element's text equals title").toBe(title);
});

test('inline-alert prop description set is the body element text @inline-alert', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  const description = 'Add a payment method to keep your workspace online without interruption.';
  await drive(page, DEFAULT.id, { description });
  expect(await partOf(page, 'body').textContent(), "the body element's text equals description").toBe(description);
});

test('inline-alert prop dismissible=true renders the close part and its activation emits onDismiss @inline-alert', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await drive(page, DEFAULT.id, { dismissible: true }, ['onDismiss']);
  const close = partOf(page, 'close');
  expect(await close.isVisible(), 'the close part renders when dismissible').toBe(true);
  expect(await close.evaluate((el) => el.tagName.toLowerCase()), 'the close part is a real button').toBe('button');
  await close.click({ force: true });
  expect((await calls(page)).map((c) => c.name), 'the close activation emits onDismiss').toContain('onDismiss');
});

test('inline-alert prop action set renders the trigger part and its activation calls action @inline-alert', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await drive(page, DEFAULT.id, {}, ['action']);
  const trigger = partOf(page, 'trigger');
  expect(await trigger.isVisible(), 'the trigger part renders when action is set').toBe(true);
  await trigger.click({ force: true });
  expect((await calls(page)).map((c) => c.name), 'the trigger activation calls action').toContain('action');
});

test('inline-alert prop actionLabel set is the trigger text, and unset falls back to the catalogue default @inline-alert', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  const label = 'Update the card now';
  await drive(page, DEFAULT.id, { actionLabel: label }, ['action']);
  expect(await partOf(page, 'trigger').textContent(), "the trigger part's text equals actionLabel").toBe(label);
  await drive(page, DEFAULT.id, { actionLabel: null });
  expect(await partOf(page, 'trigger').textContent(), 'unset, the trigger is the catalogue default').toBe(
    defaultMessage('inline-alert', 'action'),
  );
});

// ── keyboard — key by key ─────────────────────────────────────────────────────────────────────────────

test('inline-alert keyboard Tab moves to the action and close controls @inline-alert', async ({ page }) => {
  await openStory(page, BASE, OPEN, THEME);
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  const seen: string[] = [];
  for (let i = 0; i < 6; i++) {
    await page.keyboard.press('Tab');
    const where = await page.evaluate(() =>
      (document.activeElement as HTMLElement | null)?.closest('[data-part]')?.getAttribute('data-part'),
    );
    if (where && !seen.includes(where)) seen.push(where);
    if (seen.includes('close') && seen.includes('trigger')) break;
  }
  expect(seen, 'Tab moves to both the action and the close controls').toEqual(expect.arrayContaining(['close', 'trigger']));
});

for (const [key, press] of [['Enter', 'Enter'], ['Space', 'Space']] as const) {
  test(`inline-alert keyboard ${key} activates the focused control @inline-alert`, async ({ page }) => {
    await openStory(page, BASE, OPEN, THEME);
    await drive(page, OPEN.id, { dismissible: true }, ['action']);
    const trigger = partOf(page, 'trigger');
    await trigger.focus();
    await page.keyboard.press(press);
    expect((await calls(page)).map((c) => c.name), `${key} activates the focused control`).toContain('action');
  });
}

// ── states — each declared state's visible difference ─────────────────────────────────────────────────

test('inline-alert state open paints a visible frame @inline-alert', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  const root = partOf(page, 'root');
  expect(await root.getAttribute('data-state'), 'the open state is carried on the root').toBe('open');
  expect(await root.isVisible(), 'an open alert is a visible frame').toBe(true);
});

test('inline-alert state closed paints a visible difference from open @inline-alert', async ({ page }) => {
  // The `Closed` story's own play dismisses the alert, leaving the canvas empty, so the closed state is
  // reached here by the gesture that produces it -- the same dismissal the contract's `closed` state names.
  await openStory(page, BASE, DEFAULT, THEME);
  const root = partOf(page, 'root');
  expect(await root.isVisible(), 'the frame starts visible').toBe(true);
  await drive(page, DEFAULT.id, { dismissible: true });
  await partOf(page, 'close').click({ force: true });
  expect(await root.getAttribute('data-state'), 'the dismissed frame carries the closed state').toContain('closed');
  expect(await root.isVisible(), 'the closed frame is visibly different from the open one').toBe(false);
});

// ── stress fixtures that apply ───────────────────────────────────────────────────────────────────────

for (const [kind, args] of Object.entries(stressArgs) as [string, Record<string, unknown>][]) {
  test(`inline-alert stress title+description ${kind} renders the strings in full @inline-alert`, async ({ page }) => {
    await openStory(page, BASE, DEFAULT, THEME);
    await drive(page, DEFAULT.id, args);
    expect(await partOf(page, 'header').textContent(), `the ${kind} title renders the string it was given, never cut`).toBe(
      String(args.title),
    );
    expect(await partOf(page, 'body').textContent(), `the ${kind} description renders the string it was given, never cut`).toBe(
      String(args.description),
    );
  });
}
