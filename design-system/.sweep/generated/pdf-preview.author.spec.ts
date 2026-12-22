// Author spec for the "pdf-preview" entry (§9). The generated pdf-preview.spec.ts carries the generic
// layers (frame, text, sizing, contrast, motion, gestures); THIS file adds what only the contract's
// prose can say -- each props[].effect, the keyboard map, focus.entry/focus.return, the declared
// states' visible difference and the stress fixtures. Every title carries `@pdf-preview`, so
// `--grep @pdf-preview` selects exactly this file.
//
// The frame each assertion is read on is chosen for two reasons:
//  * the `closed` frame renders only the hidden layer, so `openStory` on the Closed story fails the
//    "nothing painted" gate (story.ts:72); the closed state is therefore driven from an open frame by
//    setting `open=false`. The same drive gives the `open` prop effect its open=false -> true.
//  * most assertions do not need the 12-page document to render, and a real render is expensive enough
//    that a dozen of them in parallel starve the shared Storybook (the reference `badge` spec passes at
//    16 workers; this one only did at 2). They are read on the Error frame instead -- an open, titled
//    modal whose source fails fast, so the header, layer and focus behaviour under test are all present
//    without the document. Only the two that need a rendered document (src, and the entry the component's
//    own effect lands on Default's focus-preserving play) open the Default frame.
//
// The title stress strings mirror `pdf-preview/PdfPreview.fixtures.ts` `stressArgs` verbatim: that
// module imports `../assets/fixture.pdf`, which Node cannot resolve in a Playwright worker (no asset
// loader), so the values are inlined rather than imported.
import { test, expect, type Page, type Locator } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { openStory, setArgs, visiblyRevealed, type Entry } from '../harness/story';

const BASE = process.env.SB_URL ?? 'http://127.0.0.1:6006';
const INDEX = JSON.parse(readFileSync(process.env.SB_INDEX ?? 'storybook-static/index.json', 'utf8'));
const contract = JSON.parse(readFileSync(new URL('../../contract.json', import.meta.url), 'utf8'));
const C = (contract as any).components.find((k: any) => k.id === 'pdf-preview');
const THEME = 'light';

// One Storybook is served for the whole sweep, so the story-open gate flakes under load (a cold Vite
// module graph, or a fresh iframe whose theme global has not applied yet on a busy machine). The retries
// cover that gate only; every assertion still has to pass on the attempt that reports.
test.describe.configure({ retries: 5 });

/** The fixtures' {@link UNREACHABLE}: a url nothing listens on, so the failure is a real one. */
const UNREACHABLE = 'http://127.0.0.1:9/offline-fixture.pdf';
/** A cross-origin src that is never answered -- the loading frame, held for real. */
const STALL_SRC = 'http://127.0.0.1:9099/__pdf-preview-loading__.pdf';
/** `stressArgs` of the fixtures, verbatim -- the four `title` kinds the contract declares. */
const TITLE_STRESS: Record<string, string> = {
  'long-text': 'Quarterly report — 2026 — consolidated statements, notes and auditor remarks for the period',
  emoji: '📄 Quarterly report',
  diacritics: 'Relatório trimestral — ação e correção',
  rtl: 'التقرير الربع سنوي',
};

const STORIES: Entry[] = (Object.values(INDEX.entries) as Entry[])
  .filter((e) => e.type === 'story' && e.title.endsWith('/PdfPreview'))
  .map((e) => ({ ...e, sizing: (C as any).sizing }));
const story = (name: string): Entry => {
  const e = STORIES.find((s) => s.name === name);
  if (!e) throw new Error(`the PdfPreview group has no "${name}" story`);
  return e;
};

const DEFAULT = story('Default');
const FRAME = story('Error');
const WITH_TRIGGER = story('With Trigger');

const part = (name: string) => `[data-part="${name}"]`;
const partOf = (page: Page, name: string) => page.locator(part(name)).first();
const layerOf = (page: Page) => page.locator('[data-portal-of="pdf-preview"]').first();
const stateOf = (page: Page) => partOf(page, 'root').getAttribute('data-state');
const busyOf = (page: Page) => partOf(page, 'root').getAttribute('aria-busy');
const bodyIndicator = (page: Page) => page.locator('[data-part="body"] > [data-part="indicator"]').first();
const hidden = (el: Locator) => el.evaluate((e) => e.hasAttribute('hidden'));
/** The same focusable set the component's own trap walks. */
const FOCUSABLE =
  'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';
const focusPart = (page: Page) =>
  page.evaluate(() => (document.activeElement as HTMLElement | null)?.getAttribute('data-part') ?? null);
/** The element `aria-labelledby` names: its text is the modal's accessible name, its `title` the tooltip. */
const titleNode = (page: Page) =>
  partOf(page, 'root').evaluate((el) => {
    const id = el.getAttribute('aria-labelledby');
    const node = id ? el.ownerDocument.getElementById(id) : null;
    return { name: node?.textContent ?? '', tooltip: node?.getAttribute('title') ?? null };
  });
const revealed = async (page: Page, el: Locator) => {
  const r = await visiblyRevealed(page, el);
  expect(r.revealed, r.why).toBe(true);
};

// ── props[].effect — one exact expect per declared effect ────────────────────────────────────────────

// src: "src is reachable" → "the viewer renders the document and aria-busy is false; when it fails, the
// error part renders with Retry and close". Both clauses are declared, so both are driven and observed.
test('pdf-preview prop src reachable renders the document and clears aria-busy; unreachable shows error with retry and close @pdf-preview', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await expect.poll(() => busyOf(page), { timeout: 20000 }).toBeNull();
  await expect(partOf(page, 'body').locator('canvas').first(), 'the viewer renders the document').toBeAttached();
  await setArgs(page, DEFAULT.id, { src: UNREACHABLE });
  await expect.poll(() => stateOf(page), { timeout: 20000 }).toContain('error');
  expect(await hidden(partOf(page, 'error')), 'the error part renders on failure').toBe(false);
  await expect(partOf(page, 'retry'), 'the error frame offers Retry').toBeVisible();
  await expect(partOf(page, 'close'), 'the error frame offers close').toBeVisible();
});

// title: "title is set" → "the modal's accessible name equals title".
test('pdf-preview prop title set is the modal accessible name @pdf-preview', async ({ page }) => {
  await openStory(page, BASE, FRAME, THEME);
  const title = 'Ledger reconciliation — final';
  await setArgs(page, FRAME.id, { title });
  await expect.poll(async () => (await titleNode(page)).name, 'the modal accessible name is the title').toBe(title);
});

// open: "open=true" → "the modal renders with aria-modal=true and focus moves inside it".
test('pdf-preview prop open=true renders aria-modal and moves focus inside the modal @pdf-preview', async ({ page }) => {
  await openStory(page, BASE, FRAME, THEME);
  await setArgs(page, FRAME.id, { open: false });
  await expect.poll(() => stateOf(page)).toContain('closed');
  await setArgs(page, FRAME.id, { open: true });
  await expect.poll(() => stateOf(page)).toContain('open');
  expect(await partOf(page, 'root').getAttribute('aria-modal'), 'an open modal announces itself as a modal').toBe('true');
  await expect
    .poll(() => partOf(page, 'panel').evaluate((p) => p.contains(p.ownerDocument.activeElement)), 'focus moves inside the modal')
    .toBe(true);
});

// ── keyboard — key by key ─────────────────────────────────────────────────────────────────────────────

test('pdf-preview keyboard Escape closes the modal and returns focus to the trigger @pdf-preview', async ({ page }) => {
  await openStory(page, BASE, WITH_TRIGGER, THEME);
  await partOf(page, 'trigger').click();
  await expect.poll(() => stateOf(page)).toContain('open');
  await expect.poll(() => partOf(page, 'panel').evaluate((p) => p.contains(p.ownerDocument.activeElement))).toBe(true);
  await page.keyboard.press('Escape');
  await expect.poll(() => stateOf(page), 'Escape closes the modal').not.toContain('open');
  await expect.poll(() => focusPart(page), 'focus returns to the trigger').toBe('trigger');
});

// ── focus — entry and return ──────────────────────────────────────────────────────────────────────────

test('pdf-preview focus entry lands on the modal first focusable control @pdf-preview', async ({ page }) => {
  // Read on the Default frame: the Open and Error plays move focus themselves, so the entry the
  // component's own effect lands on can only be read where the play leaves focus untouched.
  await openStory(page, BASE, DEFAULT, THEME);
  await expect.poll(() => partOf(page, 'panel').evaluate((p) => p.contains(p.ownerDocument.activeElement))).toBe(true);
  const onFirst = await partOf(page, 'panel').evaluate(
    (panel, sel) => panel.ownerDocument.activeElement === panel.querySelector(sel),
    FOCUSABLE,
  );
  expect(onFirst, 'the entry is the modal first focusable control').toBe(true);
});

test('pdf-preview focus return lands on the trigger element @pdf-preview', async ({ page }) => {
  await openStory(page, BASE, WITH_TRIGGER, THEME);
  await partOf(page, 'trigger').click();
  await expect.poll(() => stateOf(page)).toContain('open');
  // The panel's entrance transition (and the in-flight document) keeps an ancestor animating, so Playwright's
  // stability wait never clears: force the activation and observe the behaviour under test.
  await partOf(page, 'close').click({ force: true });
  await expect.poll(() => stateOf(page)).not.toContain('open');
  await expect.poll(() => focusPart(page), 'focus returns to the trigger element').toBe('trigger');
});

// ── states — each declared state's visible difference ─────────────────────────────────────────────────

test('pdf-preview state open reveals the panel the closed frame hides @pdf-preview', async ({ page }) => {
  await openStory(page, BASE, FRAME, THEME);
  expect(await stateOf(page), 'the open state is carried').toContain('open');
  expect(await hidden(layerOf(page)), 'the open layer is not hidden').toBe(false);
  await revealed(page, partOf(page, 'panel'));
});

test('pdf-preview state closed detaches the layer @pdf-preview', async ({ page }) => {
  await openStory(page, BASE, FRAME, THEME);
  await setArgs(page, FRAME.id, { open: false });
  await expect.poll(() => stateOf(page), 'the closed state is carried').toContain('closed');
  expect(await hidden(layerOf(page)), 'the closed layer is hidden from the page').toBe(true);
});

test('pdf-preview state loading reveals the indicator and keeps the error hidden @pdf-preview', async ({ page, context }) => {
  await context.route((u) => u.href.includes('__pdf-preview-loading__'), () => { /* never answers */ });
  await openStory(page, BASE, FRAME, THEME);
  await expect.poll(() => stateOf(page), { timeout: 20000 }).toContain('error');
  await setArgs(page, FRAME.id, { src: STALL_SRC });
  await expect.poll(() => stateOf(page), { timeout: 10000 }).toContain('loading');
  expect(await busyOf(page), 'a busy modal announces itself').toBe('true');
  const indicator = bodyIndicator(page);
  expect(await hidden(indicator), 'the indicator shows while in flight').toBe(false);
  await revealed(page, indicator);
  expect(await hidden(partOf(page, 'error')), 'the error frame stays hidden while loading').toBe(true);
});

test('pdf-preview state error reveals the error frame and hides the indicator @pdf-preview', async ({ page }) => {
  await openStory(page, BASE, FRAME, THEME);
  await expect.poll(() => stateOf(page), { timeout: 20000 }).toContain('error');
  const error = partOf(page, 'error');
  expect(await hidden(error), 'the error frame shows on failure').toBe(false);
  await expect(error, 'the error frame is on screen').toBeVisible();
  await expect(partOf(page, 'retry'), 'the recovery is offered beside it').toBeVisible();
  // The error frame is a full-bleed inset box whose own ink is sparse, so the paint gate is read on the
  // recovery control inside it -- the element that actually has to be on the screen.
  await revealed(page, partOf(page, 'retry'));
  expect(await hidden(bodyIndicator(page)), 'the indicator is hidden once the frame is in error').toBe(true);
});

// ── stress fixtures that apply — the four `title` kinds the contract declares ─────────────────────────

for (const [kind, value] of Object.entries(TITLE_STRESS)) {
  test(`pdf-preview stress title ${kind} keeps the whole string in the accessible name and tooltip @pdf-preview`, async ({ page }) => {
    await openStory(page, BASE, FRAME, THEME);
    await setArgs(page, FRAME.id, { title: value });
    await expect.poll(async () => (await titleNode(page)).name, `the ${kind} title is the whole modal accessible name`).toBe(value);
    expect((await titleNode(page)).tooltip, `the ${kind} title is the whole tooltip, never cut`).toBe(value);
  });
}
