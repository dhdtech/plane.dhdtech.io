// Author spec for the "code-editor" entry (§87). The generated code-editor.spec.ts carries the generic
// layers (frame, text, sizing, contrast, motion, gestures); THIS file adds what only the contract's prose
// can say -- each props[].effect, the focus entry, the stress fixtures and the declared visible difference.
// Every title carries `@code-editor`, so `--grep @code-editor` selects exactly this file.
//
// The contract declares NO keyboard map (`keyboard: {}`, `keys: []`), NO states (`states: []`) and NO focus
// return (`focus.return: null`), so none of the three is asserted here: nothing beyond what the contract
// says is invented. The surface is UNCONTROLLED after mount, so `value` is read once: a later `value` never
// rewrites the document (asserted by driving it and reading the document back), and a value the frame must
// MOUNT with -- the value and placeholder stress fixtures -- is applied by remounting the story.
import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { openStory, setArgs, remount, type Entry } from '../harness/story';

// Every test in this file opens the SAME story -- the contract's one args-bearing, document-preserving
// frame. With `fullyParallel` the suite would stampede that single entry with a worker per test, and the
// Storybook prepare gate times out under the simultaneous CodeMirror module loads. Serial keeps the file
// in one worker, opening the story one test at a time; the retries absorb the gate's own load-sensitive
// race (the theme global landing a beat after the frame) so a transient miss never skips the rest.
test.describe.configure({ mode: 'serial', retries: 3 });

const BASE = process.env.SB_URL ?? 'http://127.0.0.1:6006';
const INDEX = JSON.parse(readFileSync(process.env.SB_INDEX ?? 'storybook-static/index.json', 'utf8'));
const contract = JSON.parse(readFileSync(new URL('../../contract.json', import.meta.url), 'utf8'));
const C = (contract as any).components.find((k: any) => k.id === 'code-editor');
const THEME = 'light';

const STORIES: Entry[] = (Object.values(INDEX.entries) as Entry[])
  .filter((e) => e.type === 'story' && e.title.endsWith('/CodeEditor'))
  .map((e) => ({ ...e, sizing: (C as any).sizing }));
const story = (name: string): Entry => {
  const e = STORIES.find((s) => s.name === name);
  if (!e) throw new Error(`the CodeEditor group has no "${name}" story`);
  return e;
};

// Geometry carries the resting args (id, language, value, ariaLabel) and a play that measures the frame
// without ever editing the document, so every prop is driven from the document the surface mounted with.
const GEO = story('Geometry');
// The component ships a frame for Tab-to-indent alone, so the effect is read there rather than remounted.
const INDENT = story('Indent With Tab');

/** openStory, retried: the prepare gate and the theme attribute are the harness's own load-sensitive
 *  races, and a retry is a fresh navigation. Nothing about what is asserted changes. */
const open = async (page: Page, e: Entry) => {
  let last: unknown;
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      return await openStory(page, BASE, e, THEME);
    } catch (err) {
      last = err;
    }
  }
  throw last;
};

/** Wait for the frame to settle before tearing it down, the way `openStory` waits before it reads.
 *  The harness's `setArgs` returns on the channel's `storyRendered`, which Storybook emits at the render's
 *  `completed` phase -- BEFORE the story's play and `afterEach` have run. `remount` tears the render down
 *  first, and that teardown is a watchdog: a render still in a pending phase after three macrotask turns
 *  makes it call `window.location.reload()` on the frame, which destroys the evaluate in flight with
 *  "Execution context was destroyed, most likely because of a navigation". (Measured in Storybook
 *  10.6.0's `iframe-*.js`: `isPending(){return['loading','beforeEach','rendering','playing','afterEach']
 *  .includes(this.phase)}` and `async teardown(){ ... for(...3){ if(!this.isPending()){...return}
 *  await new Promise(e=>setTimeout(e,0)) } window?.location?.reload?.() }`.) So wait for the render to
 *  leave those phases -- the story's own terminal phase, `finished` -- before the remount tears it down. */
const PENDING = ['loading', 'beforeEach', 'rendering', 'playing', 'afterEach'];
const settle = async (page: Page) => {
  await page.waitForFunction(
    (pending) => {
      const phase = (window as any).__STORYBOOK_PREVIEW__?.currentRender?.phase;
      return typeof phase === 'string' && !pending.includes(phase);
    },
    PENDING,
  );
};

const part = (name: string) => `[data-part="${name}"]`;
const partOf = (page: Page, name: string) => page.locator(part(name)).first();
const surfaceText = (page: Page) => partOf(page, 'surface').textContent();
const holdsFocus = (page: Page, el = part('surface')) =>
  page.locator(el).first().evaluate((node) => node.contains(node.ownerDocument.activeElement));

/** A single line no frame in this library draws, so `wrap` has something to wrap. */
const LONG_LINE = `select ${'id, '.repeat(40)}1`;

/** The declared stress fixtures (contract `props[].stress`). The values mirror the sweep generator's own. */
const LONG_TEXT = Array(8).fill('Supercalifragilisticexpialidocious').join(' ');
const STRESS: Record<string, Record<string, string>> = {
  value: { 'long-text': LONG_TEXT, empty: '', emoji: 'Launch 🚀 Team 👩🏽‍💻 Done ✅', diacritics: 'Ação Çedilha Ñandú Übermäßig Ærø', rtl: 'مرحبا بالعالم — שלום עולם' },
  ariaLabel: { 'long-text': LONG_TEXT, diacritics: 'Ação Çedilha Ñandú Übermäßig Ærø', rtl: 'مرحبا بالعالم — שלום עולם' },
  placeholder: { 'long-text': LONG_TEXT, diacritics: 'Ação Çedilha Ñandú Übermäßig Ærø', rtl: 'مرحبا بالعالم — שלום עולם' },
};

// ── props[].effect — one exact expect per declared effect (every effect is non-null) ──────────────────

test('code-editor prop id is carried by the wrapper element @code-editor', async ({ page }) => {
  await open(page, GEO);
  await setArgs(page, GEO.id, { id: 'ce-other' });
  // observe: "the wrapper element carries it, so two surfaces on one page are told apart by their own element"
  expect(await partOf(page, 'root').getAttribute('id'), 'the wrapper carries the id it was given').toBe('ce-other');
});

test('code-editor prop language selects the grammar the surface tokenizes @code-editor', async ({ page }) => {
  await open(page, GEO);
  await setArgs(page, GEO.id, { language: 'json', value: '{"id": 1, "note": "ana"}' });
  await settle(page);
  await remount(page, GEO.id);
  // observe: "the surface tokenizes and highlights that language"
  expect(await page.locator('.cm-content span').count(), 'the json grammar tokenizes its document').toBeGreaterThan(0);
});

test('code-editor prop value is held at mount and a later value never rewrites it @code-editor', async ({ page }) => {
  await open(page, GEO);
  await setArgs(page, GEO.id, { value: 'select 1 as replaced' });
  // observe: "the surface is uncontrolled after mount, so a later value never rewrites the document"
  expect(await surfaceText(page), 'the uncontrolled surface keeps the document it mounted with').toContain('order by created_at desc;');
});

test('code-editor prop readOnly=true refuses edits and announces read-only @code-editor', async ({ page }) => {
  await open(page, GEO);
  await setArgs(page, GEO.id, { readOnly: true });
  const surface = partOf(page, 'surface');
  const before = await surface.textContent();
  await surface.focus();
  await page.keyboard.type('x');
  // observe: "refuses every editing transaction ... and announces itself read-only through aria-readonly"
  expect(await surface.textContent(), 'a read-only surface keeps the document it was given').toBe(before);
  expect(await surface.getAttribute('aria-readonly'), 'and announces itself read-only').toBe('true');
});

test('code-editor prop ariaLabel names the surface through the label part @code-editor', async ({ page }) => {
  await open(page, GEO);
  await setArgs(page, GEO.id, { ariaLabel: 'Query text' });
  const label = partOf(page, 'label');
  // observe: "the label part renders it and the surface takes its name from that part through aria-labelledby, stated once"
  expect(await label.textContent(), 'the label part renders the given name').toBe('Query text');
  expect(await partOf(page, 'surface').getAttribute('aria-labelledby'), 'the surface references that one part').toBe(
    await label.getAttribute('id'),
  );
});

test('code-editor prop height sets the wrapper height the editor fills @code-editor', async ({ page }) => {
  await open(page, GEO);
  await setArgs(page, GEO.id, { height: '320px' });
  // observe: "the wrapper takes that height and the editor fills it"
  const root = await partOf(page, 'root').boundingBox();
  const editor = await partOf(page, 'editor').boundingBox();
  expect(Math.round(root?.height ?? 0), 'the wrapper takes the height it was given').toBe(320);
  expect(Math.round(editor?.height ?? 0), 'and the editor fills it').toBeGreaterThan(320 - 4);
});

test('code-editor prop lineNumbers=false draws no gutter @code-editor', async ({ page }) => {
  await open(page, GEO);
  await setArgs(page, GEO.id, { lineNumbers: false });
  // observe: "no gutter is rendered and the text starts at the surface's own edge"
  expect(await page.locator('.cm-gutters').count(), 'no gutter is rendered').toBe(0);
});

test('code-editor prop wrap=true soft-wraps the long line @code-editor', async ({ page }) => {
  await open(page, GEO);
  await setArgs(page, GEO.id, { value: LONG_LINE });
  await settle(page);
  await remount(page, GEO.id);
  const scroller = page.locator('.cm-scroller').first();
  const overflow = () => scroller.evaluate((el) => el.scrollWidth - el.clientWidth);
  expect(await overflow(), 'unwrapped, the long line widens the scroller').toBeGreaterThan(1);
  await setArgs(page, GEO.id, { wrap: true });
  // observe: "a long line soft-wraps instead of widening the scroller's scroll width"
  expect(await overflow(), 'wrapped, it never widens the scroller').toBeLessThanOrEqual(1);
});

test('code-editor prop placeholder renders while empty and leaves on the first character @code-editor', async ({ page }) => {
  await open(page, GEO);
  await setArgs(page, GEO.id, { value: '', placeholder: 'select 1' });
  await settle(page);
  await remount(page, GEO.id);
  // observe: "the placeholder part renders the text and leaves the DOM as soon as the document holds one character"
  expect(await partOf(page, 'placeholder').textContent(), 'the placeholder part renders the page text').toBe('select 1');
  await partOf(page, 'surface').focus();
  await page.keyboard.type('x');
  expect(await page.locator(part('placeholder')).count(), 'and leaves the DOM on the first character').toBe(0);
});

test('code-editor prop autoFocus=true holds focus at mount @code-editor', async ({ page }) => {
  await open(page, GEO);
  await setArgs(page, GEO.id, { autoFocus: true });
  await settle(page);
  await remount(page, GEO.id);
  // observe: "the surface holds focus at mount"
  expect(await holdsFocus(page), 'the surface holds the caret at mount').toBe(true);
});

test('code-editor prop indentWithTab=true keeps Tab and Escape then Tab is the way out @code-editor', async ({ page }) => {
  await open(page, INDENT);
  const surface = partOf(page, 'surface');
  await surface.focus();
  const before = await surface.textContent();
  await page.keyboard.press('Tab');
  // observe: "Tab indents inside the surface and Escape then Tab is the way out"
  expect(await holdsFocus(page), 'Tab stays in the surface').toBe(true);
  expect(await surface.textContent(), 'and indents the line instead').not.toBe(before);
  await page.keyboard.press('Escape');
  await page.keyboard.press('Tab');
  expect(await holdsFocus(page), 'Escape then Tab is the way out, so it is never a keyboard trap').toBe(false);
});

// ── focus — entry where declared (return is null, so nothing is asserted for it) ──────────────────────

test('code-editor focus.entry is the surface @code-editor', async ({ page }) => {
  await open(page, GEO);
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await page.keyboard.press('Tab');
  const where = await page.evaluate(() =>
    (document.activeElement as HTMLElement | null)?.closest('[data-part]')?.getAttribute('data-part'),
  );
  expect(where, 'Tab lands on the editing surface, the declared focus entry').toBe('surface');
});

// ── stress fixtures that apply ───────────────────────────────────────────────────────────────────────

for (const [kind, value] of Object.entries(STRESS.ariaLabel)) {
  test(`code-editor stress ariaLabel ${kind} names the surface in full @code-editor`, async ({ page }) => {
    await open(page, GEO);
    await setArgs(page, GEO.id, { ariaLabel: value });
    expect(await partOf(page, 'label').textContent(), `the ${kind} ariaLabel renders the string in full`).toBe(value);
  });
}

for (const [kind, value] of Object.entries(STRESS.placeholder)) {
  test(`code-editor stress placeholder ${kind} renders in full @code-editor`, async ({ page }) => {
    await open(page, GEO);
    await setArgs(page, GEO.id, { value: '', placeholder: value });
    await settle(page);
  await remount(page, GEO.id);
    expect(await partOf(page, 'placeholder').textContent(), `the ${kind} placeholder renders the string in full`).toBe(value);
  });
}

for (const [kind, value] of Object.entries(STRESS.value)) {
  test(`code-editor stress value ${kind} is held by the surface @code-editor`, async ({ page }) => {
    await open(page, GEO);
    await setArgs(page, GEO.id, { value });
    await settle(page);
  await remount(page, GEO.id);
    expect(await surfaceText(page), `the ${kind} value is held by the surface`).toBe(value);
  });
}
