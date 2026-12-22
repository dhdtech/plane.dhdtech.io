// Author spec for the "logo" entry (§79). The generated logo.spec.ts carries the generic layers (frame,
// text, sizing, contrast, motion); THIS file adds what only the contract's prose can say -- each
// props[].effect, the keyboard map, the declared state's visible difference and the stress fixtures.
// Every title carries `@logo`, so `--grep @logo` selects exactly this file.
//
// The logo draws the run's OWN asset registry (logo/assets.ts: mark+full, light+dark, no wordmark). The
// registry is a context value, so `variant`, `tone` and the `fallback` state are exercised by what the
// frame reads out of it -- the `src` the image part was handed, and whether an image part drew at all.
import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { openStory, storyArgs, type Entry } from '../harness/story';
import { stateArgs, stressArgs } from '../../logo/Logo.fixtures';

const BASE = process.env.SB_URL ?? 'http://127.0.0.1:6006';
const INDEX = JSON.parse(readFileSync(process.env.SB_INDEX ?? 'storybook-static/index.json', 'utf8'));
const contract = JSON.parse(readFileSync(new URL('../../contract.json', import.meta.url), 'utf8'));
const C = (contract as any).components.find((k: any) => k.id === 'logo');
const THEME = 'light';

const STORIES: Entry[] = (Object.values(INDEX.entries) as Entry[])
  .filter((e) => e.type === 'story' && e.title.endsWith('/Logo'))
  .map((e) => ({ ...e, sizing: (C as any).sizing }));
const story = (name: string): Entry => {
  const e = STORIES.find((s) => s.name === name);
  if (!e) throw new Error(`the Logo group has no "${name}" story`);
  return e;
};

const DEFAULT = story('Default');
const FALLBACK = story('Fallback');

// The app name the resting frame carries -- the same value the generated story renders.
const ALT = String((stateArgs.default as Record<string, unknown>).alt);
// The five declared rungs and the component.logo.size px the entry states (24, 24, 24, 32, 48) -- the 24px floor.
const SIZE_PX: Record<string, number> = { xs: 24, sm: 24, md: 24, lg: 32, xl: 48 };

/**
 * `openStory`'s one flaky gate is the `data-theme` assertion: under the sweep's 16 workers against a
 * single dev server the theme decorator lags its bound (the sibling badge/accordion specs flake the same
 * way, so it is the server, not this file). The frame itself is deterministic, so a bounded re-open is
 * enough; the assertions that follow are never retried.
 */
const open = async (page: Page, e: Entry, theme: string = THEME) => {
  for (let attempt = 1; ; attempt++) {
    try {
      return await openStory(page, BASE, e, theme);
    } catch (err) {
      if (attempt >= 4) throw err;
      await page.waitForTimeout(500 * attempt);
    }
  }
};

const part = (name: string) => `[data-part="${name}"]`;
const partAt = (page: Page, name: string, i: number) => page.locator(part(name)).nth(i);
const first = (page: Page, name: string) => page.locator(part(name)).first();
const countPart = (page: Page, name: string) => page.locator(part(name)).count();
const rootAttr = (page: Page, attr: string) => first(page, 'root').getAttribute(attr);
const rootText = (page: Page) => first(page, 'root').textContent();
const titleText = (page: Page) => first(page, 'title').textContent();
const imgSrc = async (page: Page) => (await first(page, 'image').getAttribute('src')) ?? '';
/** The image box's own height, read as the stylesheet resolves it (`h-[var(--component-logo-size-*)]`),
 *  never the transformed box the ambient `ds-*` entrance animates. */
const imgHeight = (page: Page) => first(page, 'image').evaluate((el) => parseFloat(getComputedStyle(el).height));
const titleFontSize = (page: Page) => first(page, 'title').evaluate((el) => getComputedStyle(el).fontSize);

/**
 * Drive args at runtime. The override is merged into the story's OWN args IN THE PAGE, so `alt` (required)
 * survives a drive that only names another prop, and the props under test are the only thing that moves.
 */
async function drive(page: Page, storyId: string, overrides: Record<string, unknown>) {
  await page.evaluate(({ storyId, overrides }) => new Promise<void>((done) => {
    const w = window as any;
    const p = w.__STORYBOOK_PREVIEW__;
    Promise.resolve((p.storyStoreValue ?? p.storyStore).loadStory({ storyId })).then((st: any) => {
      const next: Record<string, unknown> = { ...(st.initialArgs ?? {}), ...overrides };
      const ch = w.__STORYBOOK_ADDONS_CHANNEL__;
      ch.once('storyRendered', () => requestAnimationFrame(() => { const R = (window as any).__STORYBOOK_PREVIEW__?.currentRender; const P = ['loading', 'beforeEach', 'rendering', 'playing', 'afterEach']; const w = () => { const ph = R?.phase; if (typeof ph === 'string' && !P.includes(ph)) done(); else setTimeout(w, 50); }; w(); }));
      ch.emit('updateStoryArgs', { storyId, updatedArgs: next });
    });
  }), { storyId, overrides });
}

// ── props[].effect — one exact expect per declared effect ────────────────────────────────────────────

test('logo prop variant picks the drawn form and falls back to the full lockup @logo', async ({ page }) => {
  await open(page, DEFAULT);
  // full (the default): the mark beside the app name.
  expect(await rootAttr(page, 'data-variant'), 'an unset variant is the full form').toBe('full');
  const fullSrc = await imgSrc(page);
  expect(fullSrc, 'the full form draws the run’s mark').not.toBe('');
  expect(await titleText(page), 'the full form draws the app name beside the mark').toBe(ALT);

  // mark: the mark alone -- no title, no text.
  await drive(page, DEFAULT.id, { variant: 'mark' });
  expect(await rootAttr(page, 'data-variant'), 'variant=mark is stated on the root').toBe('mark');
  const markSrc = await imgSrc(page);
  expect(markSrc, 'the mark form draws the mark').not.toBe('');
  expect(await countPart(page, 'title'), 'the mark form draws the mark alone, no title').toBe(0);
  expect(await rootText(page), 'the mark form renders no text').toBe('');
  expect(markSrc, 'the full form draws the SAME mark the mark form draws').toBe(fullSrc);

  // wordmark: the run supplied no wordmark asset, so the requested form falls back to the full lockup.
  await drive(page, DEFAULT.id, { variant: 'wordmark' });
  expect(await rootAttr(page, 'data-variant'), 'a form with no asset falls back to the full lockup').toBe('full');
  expect(await titleText(page), 'the fallback lockup is the mark beside the app name').toBe(ALT);
});

test('logo prop size sets the mark height to its rung token and steps the title @logo', async ({ page }) => {
  await open(page, DEFAULT);
  const titleSizes = new Set<string>();
  for (const rung of Object.keys(SIZE_PX)) {
    await drive(page, DEFAULT.id, { size: rung });
    expect(await rootAttr(page, 'data-size'), `size=${rung} is stated on the root`).toBe(rung);
    const h = await imgHeight(page);
    expect(h, `the mark at size=${rung} is drawn at component.logo.size.${rung} (${SIZE_PX[rung]}px)`).toBe(SIZE_PX[rung]);
    expect(h, `the mark at size=${rung} is never below the 24px floor`).toBeGreaterThanOrEqual(24);
    titleSizes.add(await titleFontSize(page));
  }
  expect(titleSizes.size, 'the title steps with the size -- one type token for every rung').toBeGreaterThan(1);
});

test('logo prop tone picks the cut for its surface and auto follows the active theme @logo', async ({ page }) => {
  // The two cuts are two assets, not one file under two names: tone=light vs tone=dark on one surface.
  await open(page, DEFAULT);
  await drive(page, DEFAULT.id, { tone: 'light' });
  const lightCut = await imgSrc(page);
  await drive(page, DEFAULT.id, { tone: 'dark' });
  const darkCut = await imgSrc(page);
  expect(lightCut, 'the tone axis renders a cut').not.toBe('');
  expect(darkCut, 'light and dark name two assets, never one file under two names').not.toBe(lightCut);
  // auto follows the light surface it is drawn on.
  await drive(page, DEFAULT.id, { tone: 'auto' });
  expect(await imgSrc(page), 'tone=auto follows the light theme').toBe(lightCut);

  // On a dark surface auto follows it -- and an explicit light tone still reads the light cut.
  await open(page, DEFAULT, 'dark');
  await drive(page, DEFAULT.id, { tone: 'auto' });
  expect(await imgSrc(page), 'tone=auto follows the dark theme').toBe(darkCut);
  await drive(page, DEFAULT.id, { tone: 'light' });
  expect(await imgSrc(page), 'tone=light reads the light cut under the dark theme').toBe(lightCut);
});

test('logo prop alt names the root and draws the visible title beside the mark @logo', async ({ page }) => {
  await open(page, DEFAULT);
  expect(await rootAttr(page, 'role'), 'the logo is one image').toBe('img');
  expect(await rootAttr(page, 'aria-label'), 'the root’s accessible name is alt').toBe(ALT);
  expect(await titleText(page), 'the full form renders alt as the visible title').toBe(ALT);
  // beside the mark: the image part is drawn, and the title follows it.
  expect(await partAt(page, 'image', 0).evaluate((img) => {
    const title = document.querySelector('[data-part="title"]')!;
    return (img.compareDocumentPosition(title) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;
  }), 'the title is drawn beside (after) the mark').toBe(true);

  const renamed = 'Renamed App';
  await drive(page, DEFAULT.id, { alt: renamed });
  expect(await rootAttr(page, 'aria-label'), 'a new alt is the root’s accessible name').toBe(renamed);
  expect(await titleText(page), 'the full form renders the new alt as the visible title').toBe(renamed);
});

// ── keyboard — key by key ─────────────────────────────────────────────────────────────────────────────
// The entry declares no keyboard map (`keyboard: {}`), so there is no key to drive. The map being empty is
// itself the observable: the root is not focusable and carries no interactive role. If the contract gains a
// key, the guard below fails loudly and a key-by-key test must be written here.

test('logo keyboard map is empty, so the root takes no keyboard surface @logo', async ({ page }) => {
  await open(page, DEFAULT);
  expect(Object.keys((C as any).keyboard ?? {}).length, 'the contract declares no keyboard binding').toBe(0);
  const root = await first(page, 'root').evaluate((el) => ({ tabIndex: (el as HTMLElement).tabIndex, role: el.getAttribute('role') }));
  expect(root.tabIndex, 'the root is not focusable').toBe(-1);
  expect(['button', 'link', 'textbox', 'tab', 'switch'], 'the root carries no interactive role').not.toContain(root.role);
});

// ── focus — entry and return ──────────────────────────────────────────────────────────────────────────
// The entry declares neither (`focus: { entry: null, return: null }`): the logo is not a control and takes
// no focus, so there is no entry point to place and nothing to return to. Nothing to assert.

// ── states — the declared state's visible difference ──────────────────────────────────────────────────

test('logo state fallback paints the app name alone with no image part @logo', async ({ page }) => {
  // The frame WITH an asset: the mark is drawn, and the fallback state is not carried.
  await open(page, DEFAULT);
  expect(await countPart(page, 'image'), 'the resting frame draws the supplied mark').toBeGreaterThan(0);
  expect(await rootAttr(page, 'data-state'), 'the frame with an asset is not the fallback state').not.toBe('fallback');

  // The frame with NO asset at all: the name alone -- no image, no broken icon, no placeholder.
  await open(page, FALLBACK);
  const alt = String((await storyArgs(page, FALLBACK.id)).alt ?? '');
  expect(alt, 'the fallback frame carries a name to render').not.toBe('');
  const roots = await countPart(page, 'root');
  expect(roots, 'the fallback frame renders a logo per variant').toBeGreaterThan(0);
  for (let i = 0; i < roots; i++) {
    expect(await partAt(page, 'root', i).getAttribute('data-state'), 'a frame with no asset carries the fallback state').toBe('fallback');
    expect(await partAt(page, 'root', i).getAttribute('aria-label'), 'the fallback is still named by alt').toBe(alt);
    expect(await partAt(page, 'title', i).textContent(), 'the fallback renders the app name as plain text').toBe(alt);
  }
  expect(await countPart(page, 'image'), 'the fallback omits the image, never a broken one').toBe(0);
});

// ── stress fixtures that apply ────────────────────────────────────────────────────────────────────────
// the fixtures drive `alt` (the one string prop) through the three declared stress kinds: long-text,
// diacritics and rtl. The contract's prose holds under all three -- the name is the root's accessible name
// AND the visible title, whole.

for (const [kind, args] of Object.entries(stressArgs as Record<string, Record<string, unknown>>)) {
  test(`logo stress alt ${kind} renders the name in full and keeps it as the accessible name @logo`, async ({ page }) => {
    await open(page, DEFAULT);
    const alt = String(args.alt ?? '');
    await drive(page, DEFAULT.id, args);
    expect(await rootAttr(page, 'aria-label'), `the ${kind} name is the root’s accessible name`).toBe(alt);
    expect(await titleText(page), `the ${kind} name renders in full, never cut`).toBe(alt);
  });
}
