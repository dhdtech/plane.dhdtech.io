// Author spec for the "theme-switcher" entry (§37). The generated theme-switcher.spec.ts carries the
// generic layers (frame, text, sizing, contrast, motion, gestures); THIS file adds what only the
// contract's prose can say -- each props[].effect, the keyboard map, focus.entry and each declared
// state's visible difference. Every title carries `@theme-switcher`, so `--grep @theme-switcher`
// selects exactly this file.
//
// The entry OWNS the theme (`theme:mutates`): the component writes `<html data-theme>` and the declared
// storage key `ui:theme:mode`, so every test drives the story and then reads the DOCUMENT back -- the
// key holds the CHOICE (light|dark|system) and the attribute holds the RESOLVED value.
import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { assertCanvas, type Entry } from '../harness/story';

const BASE = process.env.SB_URL ?? 'http://127.0.0.1:6006';
const INDEX = JSON.parse(readFileSync(process.env.SB_INDEX ?? 'storybook-static/index.json', 'utf8'));
const contract = JSON.parse(readFileSync(new URL('../../contract.json', import.meta.url), 'utf8'));
const C = (contract as any).components.find((k: any) => k.id === 'theme-switcher');
const THEME = 'light';

// The one key the entry declares (keys[0], interpolate null) and the mode vocabulary it stores.
const KEY = 'ui:theme:mode';
const MODES = ['light', 'dark', 'system'] as const;
const WORD: Record<string, string> = { light: 'Light', dark: 'Dark', system: 'System' };

// The declared DARK value of every literal-valued semantic token, read from the run's own tokens.css --
// never a literal in this file -- so "every semantic token resolves to its dark value" is checked
// against the token set the theme flips.
const TOKENS = readFileSync(new URL('../../tokens.css', import.meta.url), 'utf8');
const darkLiterals: Record<string, string> = (() => {
  const block = TOKENS.match(/\[data-theme="dark"\]\s*\{([\s\S]*?)\n\}/)?.[1] ?? '';
  const out: Record<string, string> = {};
  for (const m of block.matchAll(/--([\w-]+):\s*(#[0-9a-fA-F]{3,8}|rgba?\([^)]*\));/g)) out[m[1]] = m[2].trim();
  return out;
})();

const STORIES: Entry[] = (Object.values(INDEX.entries) as Entry[])
  .filter((e) => e.type === 'story' && e.title.endsWith('/ThemeSwitcher'))
  .map((e) => ({ ...e, sizing: (C as any).sizing }));
const story = (name: string): Entry => {
  const e = STORIES.find((s) => s.name === name);
  if (!e) throw new Error(`the ThemeSwitcher group has no "${name}" story`);
  return e;
};
const DEFAULT = story('Default');
const MENU = story('Menu');
const INLINE = story('Inline');

/**
 * The entry's OWN gate. `openStory` asserts `<html data-theme>` equals the global, and this is the one
 * component that OWNS the theme: its plays write `data-theme`/`ui:theme:mode` and restore them, so that
 * assertion races the decorator and flakes under the sweep's worker pool. The generated spec's own
 * `theme:mutates` branch takes the same shortcut -- goto the iframe, clear the preparing/overlay/error
 * gates, assert the canvas -- so this mirrors it, with a bounded re-open for the shared server's load.
 */
const open = async (page: Page, e: Entry, theme: string = THEME) => {
  for (let attempt = 1; ; attempt++) {
    try {
      await page.goto(`${BASE}/iframe.html?id=${e.id}&viewMode=story&globals=theme:${theme}`);
      await expect(page.locator('body.sb-show-preparing-story'), 'the story never finished preparing').toHaveCount(0, { timeout: 30000 });
      await expect(page.locator('vite-error-overlay'), 'build overlay').toHaveCount(0);
      await expect(page.locator('body.sb-show-errordisplay'), 'Storybook error card').toHaveCount(0);
      await expect(page.locator('#storybook-root > *').first(), 'empty canvas').toBeAttached({ timeout: 30000 });
      await assertCanvas(page, e, theme);
      return;
    } catch (err) {
      if (attempt >= 4) throw err;
      await page.waitForTimeout(500 * attempt);
    }
  }
};

const part = (name: string) => `[data-part="${name}"]`;
const parts = (page: Page, name: string) => page.locator(part(name));

/** Drive args at runtime, IN-PAGE, so the story's own functions survive; waits for the re-render. */
async function drive(page: Page, storyId: string, overrides: Record<string, unknown>) {
  await page.evaluate(({ storyId, overrides }) => new Promise<void>((done) => {
    const w = window as any;
    const p = w.__STORYBOOK_PREVIEW__;
    Promise.resolve((p.storyStoreValue ?? p.storyStore).loadStory({ storyId })).then((st: any) => {
      const ch = w.__STORYBOOK_ADDONS_CHANNEL__;
      ch.once('storyRendered', () => requestAnimationFrame(() => { const R = (window as any).__STORYBOOK_PREVIEW__?.currentRender; const P = ['loading', 'beforeEach', 'rendering', 'playing', 'afterEach']; const w = () => { const ph = R?.phase; if (typeof ph === 'string' && !P.includes(ph)) done(); else setTimeout(w, 50); }; w(); }));
      ch.emit('updateStoryArgs', { storyId, updatedArgs: { ...(st.initialArgs ?? {}), ...overrides } });
    });
  }), { storyId, overrides });
}

/** A real activation without Playwright's "element is stable" gate: the root carries an infinite `ds-nudge`. */
const clickPart = async (page: Page, name: string, i = 0) =>
  parts(page, name).nth(i).evaluate((el) => (el as HTMLElement).click());

/** Settle the FINITE animations (the dropdown's `ds-menu-drop` entrance); the infinite `ds-nudge` never
 *  ends, but it translates the whole root subtree uniformly, so a TRIGGER-vs-PANEL delta is invariant. */
const settle = (page: Page) => page.evaluate(async () => {
  const finite = document.getAnimations().filter((a) => {
    const t = (a.effect as KeyframeEffect | null)?.getTiming();
    return t && t.iterations !== Infinity;
  });
  await Promise.race([
    Promise.all(finite.map((a) => a.finished.catch(() => {}))),
    new Promise((r) => setTimeout(r, 1000)),
  ]);
});

const labelOf = (page: Page) => parts(page, 'control').first().getAttribute('aria-label');
const modeOf = (page: Page) => page.evaluate(() => {
  const el = document.querySelector('[data-part="control"]') as HTMLElement | null;
  return el?.getAttribute('aria-label') ?? null;
});
const docState = (page: Page) => page.evaluate((k) => ({
  key: (() => { try { return localStorage.getItem(k); } catch { return null; } })(),
  theme: document.documentElement.getAttribute('data-theme'),
  scheme: document.documentElement.style.colorScheme,
}), KEY);

// ── props[].effect — one exact read per declared effect ──────────────────────────────────────────────

test('theme-switcher prop value=dark holds the mode, carries data-theme="dark", sets color-scheme dark and resolves every semantic token to its dark value @theme-switcher', async ({ page }) => {
  await open(page, DEFAULT);
  await drive(page, DEFAULT.id, { value: 'dark' });
  // Read the settled state ATOMICALLY: the entry's own play re-runs on the arg change, so a read racing
  // it sees a transient; the poll waits for the frame the prop actually declares.
  await expect.poll(async () => { const s = await docState(page); return `${s.key}/${s.theme}/${s.scheme}`; }, { timeout: 10000 })
    .toBe('dark/dark/dark');
  const state = await docState(page);
  expect(state.key, 'ui:theme:mode holds the chosen mode, dark').toBe('dark');
  expect(state.theme, '<html> carries data-theme="dark"').toBe('dark');
  expect(state.scheme, "the document's color-scheme is dark").toBe('dark');
  const resolved = await page.evaluate((tokens) => Object.fromEntries(tokens.map((t) => [t, getComputedStyle(document.documentElement).getPropertyValue(`--${t}`).trim()])), Object.keys(darkLiterals));
  expect(resolved, 'every semantic token resolves to its dark value').toEqual(darkLiterals);
});

test('theme-switcher prop variant=menu opens an anchored dropdown of Light/Dark/System rows, compact is one control that cycles light->dark->system and inline renders the three as radio rows @theme-switcher', async ({ page }) => {
  // variant=menu -- an anchored dropdown under the trigger, holding the three rows.
  await open(page, MENU);
  const trigger = parts(page, 'control').first();
  expect(await trigger.getAttribute('aria-haspopup'), 'the menu trigger advertises the menu it opens').toBe('menu');
  // The Menu story's own play opens and Escape-closes the menu, so the resting read waits it out.
  await expect(parts(page, 'panel'), 'the dropdown is closed at rest').toHaveCount(0, { timeout: 10000 });
  await clickPart(page, 'control');
  await expect(parts(page, 'panel'), 'activating the trigger opens the dropdown').toHaveCount(1);
  const panel = parts(page, 'panel');
  expect(await panel.evaluate((el) => getComputedStyle(el).position), 'the dropdown is anchored, not in flow').toBe('absolute');
  const rows = parts(page, 'item');
  expect(await rows.count(), 'the dropdown holds one row per mode').toBe(3);
  expect(await rows.evaluateAll((els) => els.map((e) => e.textContent?.trim())), 'the rows are Light, Dark and System').toEqual(['Light', 'Dark', 'System']);
  await settle(page);
  const gap = async () => {
    const tb = (await trigger.boundingBox())!;
    const pb = (await panel.boundingBox())!;
    return { under: pb.y - (tb.y + tb.height), end: Math.abs(pb.x + pb.width - (tb.x + tb.width)) };
  };
  await expect.poll(async () => (await gap()).under, { timeout: 5000 }).toBeGreaterThanOrEqual(-2);
  const g = await gap();
  expect(g.under, 'the dropdown sits under the trigger, not over it or off-canvas').toBeGreaterThanOrEqual(-2);
  expect(g.under, 'the dropdown sits just under the trigger').toBeLessThanOrEqual(14);
  expect(g.end, 'the dropdown is anchored to the trigger end').toBeLessThanOrEqual(2);

  // variant=compact -- one control that cycles light->dark->system on each activation.
  await open(page, DEFAULT);
  expect(await parts(page, 'control').count(), 'compact is one control').toBe(1);
  expect(await labelOf(page), 'the compact control starts on Light').toBe('Light');
  await clickPart(page, 'control');
  await expect.poll(() => labelOf(page), { timeout: 5000 }).toBe('Dark');
  await clickPart(page, 'control');
  await expect.poll(() => labelOf(page), { timeout: 5000 }).toBe('System');

  // variant=inline -- the three modes as radio rows.
  await open(page, INLINE);
  const radios = parts(page, 'control');
  expect(await radios.count(), 'inline renders the three modes as rows').toBe(3);
  expect(await radios.evaluateAll((els) => els.map((e) => e.getAttribute('role'))), 'the inline rows are radios').toEqual(['radio', 'radio', 'radio']);
  expect(await radios.evaluateAll((els) => els.map((e) => e.textContent?.trim())), 'the inline rows are Light, Dark and System').toEqual(['Light', 'Dark', 'System']);
});

// ── keyboard — the contract's map, key by key ────────────────────────────────────────────────────────

for (const key of ['Enter', 'Space'] as const) {
  test(`theme-switcher keyboard ${key} advances the control to the next mode @theme-switcher`, async ({ page }) => {
    await open(page, DEFAULT);
    const control = parts(page, 'control').first();
    await control.focus();
    expect(await modeOf(page), 'the control starts on the current mode, Light').toBe('Light');
    await page.keyboard.press(key);
    await expect.poll(() => labelOf(page), { timeout: 5000, message: `${key} advances to the next mode` }).toBe('Dark');
  });
}

// ── focus.entry ──────────────────────────────────────────────────────────────────────────────────────

test('theme-switcher focus.entry is the control @theme-switcher', async ({ page }) => {
  await open(page, DEFAULT);
  const control = parts(page, 'control').first();
  expect(await control.evaluate((el) => (el as HTMLElement).tabIndex), 'the control is a tab stop').toBeGreaterThanOrEqual(0);
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await page.keyboard.press('Tab');
  expect(await page.evaluate(() => (document.activeElement as HTMLElement | null)?.getAttribute('data-part')), 'a Tab lands on the control').toBe('control');
});
// focus.return is null in the contract, so there is nothing to assert on return.

// ── states — each declared state's visible difference ────────────────────────────────────────────────

test('theme-switcher state selected paints a visible difference @theme-switcher', async ({ page }) => {
  await open(page, INLINE);
  const rows = await parts(page, 'control').evaluateAll((els) => els.map((e) => ({
    state: e.getAttribute('data-state') ?? '',
    color: getComputedStyle(e).color,
  })));
  const selected = rows.filter((r) => r.state.split(/\s+/).includes('selected'));
  expect(selected.length, 'exactly one inline row carries the selected state').toBe(1);
  const other = rows.find((r) => !r.state.split(/\s+/).includes('selected'))!;
  expect(other, 'the frame carries an unselected row to compare against').toBeTruthy();
  expect(selected[0].color, 'the selected row paints its own ink, visibly different from an unselected row').not.toBe(other.color);
});

test('theme-switcher state active paints a visible difference @theme-switcher', async ({ page }) => {
  await open(page, DEFAULT);
  const control = parts(page, 'control').first();
  expect((await control.getAttribute('data-state')) ?? '', 'the resting control is not active').not.toContain('active');
  const restingScale = await control.evaluate((el) => getComputedStyle(el).scale);
  const box = (await control.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await expect(control, 'a held pointer puts the control in its active state').toHaveAttribute('data-state', /active/);
  // The visible difference is the held control's own scale -- `motion-safe:active:scale-[0.94]`, applied
  // while the pointer is down and released with it.
  await expect.poll(() => control.evaluate((el) => getComputedStyle(el).scale), { timeout: 4000 }).not.toBe(restingScale);
  await page.mouse.up();
});

// ── stress fixtures that apply ───────────────────────────────────────────────────────────────────────
// ThemeSwitcher.fixtures.ts declares `stressArgs = {}` -- the entry ships no stress data, so there is
// none to drive. The unrepresentable frames (the menu and inline variants, the held pointer) are covered
// above as declared shapes, from the dedicated Menu/Inline stories rather than a stress fixture.
