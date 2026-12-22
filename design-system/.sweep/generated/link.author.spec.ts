// Author spec for the "link" entry (§8). The generated link.spec.ts carries the generic layers
// (frame, text, sizing, contrast, motion, gestures); THIS file adds what only the contract's prose can
// say -- each props[].effect, the keyboard map, focus.entry, the declared state's visible difference and
// the stress fixtures. Every title carries `@link`, so `--grep @link` selects exactly this file.
//
// Storybook has NO actions addon (`features.actions:false`), so a routed event is observed by installing
// the callback as an argument: `updateStoryArgs` is emitted on the preview channel IN-PAGE, so a function
// built here survives and fires when the component activates it.
import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { openStory, type Entry } from '../harness/story';
import { stressArgs } from '../../link/Link.fixtures';

const BASE = process.env.SB_URL ?? 'http://127.0.0.1:6006';
const INDEX = JSON.parse(readFileSync(process.env.SB_INDEX ?? 'storybook-static/index.json', 'utf8'));
const contract = JSON.parse(readFileSync(new URL('../../contract.json', import.meta.url), 'utf8'));
const C = (contract as any).components.find((k: any) => k.id === 'link');
const THEME = 'light';
const HREF = 'https://example.com/quarterly-report';

const STORIES: Entry[] = (Object.values(INDEX.entries) as Entry[])
  .filter((e) => e.type === 'story' && e.title.endsWith('/Link'))
  .map((e) => ({ ...e, sizing: (C as any).sizing }));
const story = (name: string): Entry => {
  const e = STORIES.find((s) => s.name === name);
  if (!e) throw new Error(`the Link group has no "${name}" story`);
  return e;
};

const DEFAULT = story('Default');

const part = (name: string) => `[data-part="${name}"]`;
const partOf = (page: Page, name: string) => page.locator(part(name)).first();

/** The root's ink as a probe resolves the SAME token declaration, never a literal. */
const tokenValue = (page: Page, token: string) =>
  page.evaluate((token) => {
    const probe = document.createElement('span');
    probe.style.color = `var(--${token})`;
    document.body.append(probe);
    const v = getComputedStyle(probe).color;
    probe.remove();
    return v;
  }, token);
const inkOf = (page: Page) => partOf(page, 'root').evaluate((el) => getComputedStyle(el).color);

/**
 * Drive args at runtime, installing `onActivate` (the declared event) and a pass-through `onClick` so a
 * native anchor activation is observable without the actions addon and its default navigation is stopped.
 * Waits for the re-render before returning.
 */
async function drive(page: Page, storyId: string, args: Record<string, unknown>) {
  await page.evaluate(({ storyId, args }) => new Promise<void>((done) => {
    const w = window as any;
    w.__linkCalls = [];
    const next: Record<string, unknown> = { ...args };
    next.onActivate = (href: unknown) => w.__linkCalls.push({ name: 'onActivate', href });
    next.onClick = (e: any) => { e?.preventDefault?.(); w.__linkCalls.push({ name: 'onClick' }); };
    const ch = w.__STORYBOOK_ADDONS_CHANNEL__;
    ch.once('storyRendered', () => requestAnimationFrame(() => { const R = (window as any).__STORYBOOK_PREVIEW__?.currentRender; const P = ['loading', 'beforeEach', 'rendering', 'playing', 'afterEach']; const w = () => { const ph = R?.phase; if (typeof ph === 'string' && !P.includes(ph)) done(); else setTimeout(w, 50); }; w(); }));
    ch.emit('updateStoryArgs', { storyId, updatedArgs: next });
  }), { storyId, args });
}
const calls = (page: Page) => page.evaluate(() => (window as any).__linkCalls as { name: string; href?: string }[]);

// ── props[].effect — one exact expect per declared effect ────────────────────────────────────────────

test('link prop href resolves the root href to that destination and the root is focusable @link', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await drive(page, DEFAULT.id, { href: HREF });
  const root = partOf(page, 'root');
  expect(await root.getAttribute('href'), "the root's href resolves to that destination").toBe(HREF);
  await root.focus();
  const landed = await page.evaluate(() => (document.activeElement as HTMLElement | null)?.getAttribute('data-part'));
  expect(landed, 'the root is focusable').toBe('root');
});

test('link prop variant=external renders the icon part and carries rel=noopener noreferrer @link', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await drive(page, DEFAULT.id, { variant: 'external', href: HREF });
  expect(await partOf(page, 'icon').isVisible(), 'the icon part renders in the external variant').toBe(true);
  expect(await partOf(page, 'root').getAttribute('rel'), 'the anchor carries rel=noopener noreferrer').toBe('noopener noreferrer');
});

test('link prop inline=true drops the 44x44 hit area the stand-alone root keeps @link', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await drive(page, DEFAULT.id, { inline: true, variant: 'default', href: HREF });
  const inline = partOf(page, 'root');
  expect(await inline.evaluate((el) => getComputedStyle(el).display), 'the inline root sits in the running text').toBe('inline');
  expect((await inline.boundingBox())!.height, 'the inline root paints no 44x44 hit area').toBeLessThan(44);

  await drive(page, DEFAULT.id, { inline: false, variant: 'default', href: HREF });
  const standAlone = partOf(page, 'root');
  expect((await standAlone.boundingBox())!.height, 'the stand-alone root keeps a 44x44 hit area').toBeGreaterThanOrEqual(44);
});

// ── keyboard — key by key ─────────────────────────────────────────────────────────────────────────────

test('link keyboard Enter follows the link @link', async ({ page }) => {
  // A safety net for the one keyboard path that is a real navigation: if the default is ever taken, this
  // aborts it rather than unloading the frame mid-assertion.
  await page.route('**/quarterly-report', (r) => r.abort());
  await openStory(page, BASE, DEFAULT, THEME);
  await drive(page, DEFAULT.id, { href: HREF });
  await partOf(page, 'root').focus();
  await page.keyboard.press('Enter');
  const fired = await calls(page);
  expect(fired.map((c) => c.name), 'Enter follows the link').toContain('onActivate');
  expect(fired.find((c) => c.name === 'onActivate')?.href, 'Enter follows the link to its destination').toBe(HREF);
});

// ── focus — entry and return, where the contract declares them (return is null here) ─────────────────

test('link focus enters at the anchor @link', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await page.keyboard.press('Tab');
  const where = await page.evaluate(() => {
    const a = document.activeElement as HTMLElement | null;
    return { tag: a?.tagName.toLowerCase(), part: a?.getAttribute('data-part') };
  });
  expect(where.part, 'focus entry is the anchor (the root part)').toBe('root');
  expect(where.tag, 'the focus entry is an anchor').toBe('a');
});

// ── states — the declared state's visible difference ─────────────────────────────────────────────────

test('link state active paints a visible difference @link', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  const root = partOf(page, 'root');
  const resting = await inkOf(page);
  await root.dispatchEvent('pointerdown');
  expect(await root.getAttribute('data-state'), 'the pointer-held state is carried').toContain('active');
  const painted = await inkOf(page);
  expect(painted, 'the pressed link inks with the heading token').toBe(await tokenValue(page, 'color-text-heading'));
  expect(painted, 'the pressed frame is visibly different from the resting frame').not.toBe(resting);
});

// ── stress fixtures that apply ───────────────────────────────────────────────────────────────────────

for (const [kind, args] of Object.entries(stressArgs) as [string, Record<string, unknown>][]) {
  test(`link stress ${kind} renders the label in full @link`, async ({ page }) => {
    await openStory(page, BASE, DEFAULT, THEME);
    await drive(page, DEFAULT.id, { variant: 'default', href: HREF, ...args });
    const text = (await partOf(page, 'root').textContent()) ?? '';
    expect(text, `the ${kind} label renders the string it was given, never cut`).toContain(args.children as string);
  });
}
