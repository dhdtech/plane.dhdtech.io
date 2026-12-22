// Author spec for the "badge" entry (§14). The generated badge.spec.ts carries the generic layers
// (frame, text, sizing, contrast, motion, gestures); THIS file adds what only the contract's prose can
// say -- each props[].effect, the keyboard map, the declared states' visible difference and the stress
// fixtures. Every title carries `@badge`, so `--grep @badge` selects exactly this file.
//
// Storybook has NO actions addon (`features.actions:false`), so a routed event is observed by installing
// the callback as an argument: `updateStoryArgs` is emitted on the preview channel IN-PAGE, so a function
// built here survives and fires when the component activates it.
import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { openStory, type Entry } from '../harness/story';
import { stressArgs } from '../../badge/Badge.fixtures';

const BASE = process.env.SB_URL ?? 'http://127.0.0.1:6006';
const INDEX = JSON.parse(readFileSync(process.env.SB_INDEX ?? 'storybook-static/index.json', 'utf8'));
const contract = JSON.parse(readFileSync(new URL('../../contract.json', import.meta.url), 'utf8'));
const C = (contract as any).components.find((k: any) => k.id === 'badge');
const THEME = 'light';

const STORIES: Entry[] = (Object.values(INDEX.entries) as Entry[])
  .filter((e) => e.type === 'story' && e.title.endsWith('/Badge'))
  .map((e) => ({ ...e, sizing: (C as any).sizing }));
const story = (name: string): Entry => {
  const e = STORIES.find((s) => s.name === name);
  if (!e) throw new Error(`the Badge group has no "${name}" story`);
  return e;
};

const DEFAULT = story('Default');
const ACTIVE = story('Active');

const part = (name: string) => `[data-part="${name}"]`;
const partOf = (page: Page, name: string) => page.locator(part(name)).first();

/** The badge's paint and ink as a probe resolves the SAME token declaration, never a literal. */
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

/**
 * Drive args at runtime, installing the named callbacks as in-page functions so an activation's routed
 * event is observable without the actions addon. Waits for the re-render before returning.
 */
async function drive(page: Page, storyId: string, args: Record<string, unknown>, handlers: string[] = []) {
  await page.evaluate(({ storyId, args, handlers }) => new Promise<void>((done) => {
    const w = window as any;
    w.__badgeCalls = [];
    const next: Record<string, unknown> = { ...args };
    for (const h of handlers) next[h] = (...a: unknown[]) => w.__badgeCalls.push({ name: h, args: a });
    const ch = w.__STORYBOOK_ADDONS_CHANNEL__;
    ch.once('storyRendered', () => requestAnimationFrame(() => { const R = (window as any).__STORYBOOK_PREVIEW__?.currentRender; const P = ['loading', 'beforeEach', 'rendering', 'playing', 'afterEach']; const w = () => { const ph = R?.phase; if (typeof ph === 'string' && !P.includes(ph)) done(); else setTimeout(w, 50); }; w(); }));
    ch.emit('updateStoryArgs', { storyId, updatedArgs: next });
  }), { storyId, args, handlers });
}
const calls = (page: Page) => page.evaluate(() => (window as any).__badgeCalls as { name: string; args: unknown[] }[]);

// ── props[].effect — one exact expect per declared effect ────────────────────────────────────────────

test('badge prop tone=error backs the root with the error tone token @badge', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await drive(page, DEFAULT.id, { tone: 'error' });
  expect(await inkOf(page), 'the error tone token backs the root').toBe(await tokenValue(page, 'color-error', 'color'));
});

test('badge prop dot=true renders the badge part as a dot with no count text @badge', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await drive(page, DEFAULT.id, { dot: true });
  const badge = partOf(page, 'badge');
  expect(await badge.locator('svg').count(), 'the badge part renders as a dot, drawn with its tone glyph').toBeGreaterThan(0);
  expect((await badge.textContent()) ?? '', 'a dot renders no count text').toBe('');
});

test('badge prop count=5 renders the number 5 in the badge part @badge', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await drive(page, DEFAULT.id, { count: 5 });
  expect(await partOf(page, 'badge').textContent(), 'the badge part renders the number it was given').toBe('5');
});

test('badge prop dismissible=true renders a real close button whose activation emits onDelete @badge', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await drive(page, DEFAULT.id, { dismissible: true }, ['onDelete']);
  const close = partOf(page, 'close');
  expect(await close.evaluate((el) => el.tagName.toLowerCase()), 'the close part is a real button').toBe('button');
  await close.click({ force: true });
  expect((await calls(page)).map((c) => c.name), 'the close activation emits onDelete').toContain('onDelete');
});

test('badge prop selectable=true makes the root focusable and its activation emits onChange @badge', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await drive(page, DEFAULT.id, { selectable: true, dismissible: false }, ['onChange']);
  const root = partOf(page, 'root');
  expect(await root.getAttribute('tabindex'), 'the selectable root is focusable').toBe('0');
  await root.click();
  expect((await calls(page)).map((c) => c.name), 'the root activation emits onChange').toContain('onChange');
});

test('badge prop selected=true puts the selected state and aria-pressed on the root @badge', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await drive(page, DEFAULT.id, { selectable: true, selected: true, dismissible: false });
  const root = partOf(page, 'root');
  expect(await root.getAttribute('data-state'), 'the root carries the selected state').toContain('selected');
  expect(await root.getAttribute('aria-pressed'), 'the selected chip is pressed').toBe('true');
});

test('badge prop label is the label part text and the badge accessible name @badge', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  const label = 'Review queue';
  await drive(page, DEFAULT.id, { label });
  expect(await partOf(page, 'label').textContent(), 'the label part renders the text in full').toBe(label);
  expect(await partOf(page, 'root').getAttribute('aria-label'), "the label is the badge's accessible name").toBe(label);
});

test('badge prop disabled=true paints the disabled tokens and takes no activation @badge', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await drive(page, DEFAULT.id, { selectable: true, dismissible: false, disabled: true }, ['onChange']);
  const root = partOf(page, 'root');
  expect(await root.getAttribute('aria-disabled'), 'a span cannot take the native attribute, so disabled is announced').toBe('true');
  expect(await bgOf(page), 'the root paints the disabled surface token').toBe(await tokenValue(page, 'color-surface-hover', 'backgroundColor'));
  await root.click({ force: true });
  expect((await calls(page)).map((c) => c.name), 'a disabled chip takes no activation').toEqual([]);
});

// ── keyboard — key by key ─────────────────────────────────────────────────────────────────────────────

for (const [key, press] of [['Enter', 'Enter'], ['Space', 'Space']] as const) {
  test(`badge keyboard ${key} toggles the selectable chip @badge`, async ({ page }) => {
    await openStory(page, BASE, DEFAULT, THEME);
    await drive(page, DEFAULT.id, { selectable: true, dismissible: false });
    const root = partOf(page, 'root');
    await root.focus();
    await page.keyboard.press(press);
    expect(await root.getAttribute('aria-pressed'), `${key} toggles the selectable chip`).toBe('true');
  });
}

test('badge keyboard Tab moves to the close control when dismissible @badge', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await page.keyboard.press('Tab');
  const where = await page.evaluate(() => (document.activeElement as HTMLElement | null)?.closest('[data-part]')?.getAttribute('data-part'));
  expect(where, 'Tab moves to the close control when dismissible').toBe('close');
});

// ── states — each declared state's visible difference ────────────────────────────────────────────────

test('badge state selected paints a visible difference @badge', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  const resting = await bgOf(page);
  await drive(page, DEFAULT.id, { selectable: true, selected: true, dismissible: false });
  expect(await partOf(page, 'root').getAttribute('data-state'), 'the selected state is carried').toContain('selected');
  const painted = await bgOf(page);
  expect(painted, 'the selected state paints its own surface').toBe(await tokenValue(page, 'color-surface-selected', 'backgroundColor'));
  expect(painted, 'the selected frame is visibly different from the resting frame').not.toBe(resting);
});

test('badge state disabled paints a visible difference @badge', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  const resting = await bgOf(page);
  await drive(page, DEFAULT.id, { disabled: true });
  expect(await partOf(page, 'root').getAttribute('data-state'), 'the disabled state is carried').toContain('disabled');
  const painted = await bgOf(page);
  expect(painted, 'the disabled state paints its own surface').toBe(await tokenValue(page, 'color-surface-hover', 'backgroundColor'));
  expect(painted, 'the disabled frame is visibly different from the resting frame').not.toBe(resting);
});

test('badge state active paints a visible difference @badge', async ({ page }) => {
  await openStory(page, BASE, ACTIVE, THEME);
  expect(await partOf(page, 'root').getAttribute('data-state'), 'the pressed state is carried').toContain('active');
  const painted = await bgOf(page);
  expect(painted, 'the pressed state paints its own surface').toBe(await tokenValue(page, 'color-surface-pressed', 'backgroundColor'));
  expect(painted, 'the pressed frame is visibly different from the resting badge surface').not.toBe(await tokenValue(page, 'component-badge-bg', 'backgroundColor'));
});

// ── stress fixtures that apply ───────────────────────────────────────────────────────────────────────

test('badge stress count huge-number renders the short form and keeps the exact count accessible @badge', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  const huge = stressArgs.count['huge-number'] as number;
  await drive(page, DEFAULT.id, { count: huge });
  const badge = partOf(page, 'badge');
  expect(await badge.getAttribute('aria-label'), 'the exact count stays in the accessible name').toBe(String(huge));
  const shown = (await badge.textContent()) ?? '';
  expect(shown, 'above the display maximum the short form renders, never the exact number').not.toBe(String(huge));
  expect(shown.endsWith('+'), 'the short form follows the messages overflow template').toBe(true);
});

for (const [kind, value] of Object.entries(stressArgs.label) as [string, string][]) {
  test(`badge stress label ${kind} renders the string in full @badge`, async ({ page }) => {
    await openStory(page, BASE, DEFAULT, THEME);
    await drive(page, DEFAULT.id, { label: value });
    const label = partOf(page, 'label');
    expect(await label.textContent(), `the ${kind} label renders the string it was given, never cut`).toBe(value);
    expect(await partOf(page, 'root').getAttribute('aria-label'), `the ${kind} label is the badge accessible name`).toBe(value);
  });
}
