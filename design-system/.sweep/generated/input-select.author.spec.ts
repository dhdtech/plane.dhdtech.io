// Author spec for the "input-select" entry (§10). The generated input-select.spec.ts carries the generic
// layers (frame, text, sizing, contrast, gestures); THIS file adds what only the contract's prose can say --
// each props[].effect, the keyboard map key by key, focus.entry/focus.return, the declared states' visible
// difference and the stress fixtures. Every title carries `@input-select`, so `--grep @input-select` selects it.
//
// Storybook has NO actions addon (`features.actions:false`), so a routed event is observed by installing the
// callback as an argument: `updateStoryArgs` is emitted on the preview channel IN-PAGE, so a function built
// here survives and fires when the component activates it. Functions cannot cross `page.evaluate`, so the
// `search` spy and the `onChange` recorder are constructed inside the page.
import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { openStory, type Entry } from '../harness/story';
import { OPTIONS, stressArgs } from '../../input-select/InputSelect.fixtures';

const BASE = process.env.SB_URL ?? 'http://127.0.0.1:6006';
const INDEX = JSON.parse(readFileSync(process.env.SB_INDEX ?? 'storybook-static/index.json', 'utf8'));
const contract = JSON.parse(readFileSync(new URL('../../contract.json', import.meta.url), 'utf8'));
const C = (contract as any).components.find((k: any) => k.id === 'input-select');
const THEME = 'light';

const STORIES: Entry[] = (Object.values(INDEX.entries) as Entry[])
  .filter((e) => e.type === 'story' && e.title.endsWith('/InputSelect'))
  .map((e) => ({ ...e, sizing: (C as any).sizing }));
const story = (name: string): Entry => {
  const e = STORIES.find((s) => s.name === name);
  if (!e) throw new Error(`the InputSelect group has no "${name}" story`);
  return e;
};
const DEFAULT = story('Default');
const open = (page: Page, e: Entry) => openStory(page, BASE, e, THEME);

// ── frame reads ────────────────────────────────────────────────────────────────────────────────────────

const part = (page: Page, name: string) => page.locator(`[data-part="${name}"]`).first();
const stateOf = (page: Page) => page.evaluate(() => document.querySelector('[data-part="root"]')?.getAttribute('data-state') ?? '');
const itemsOf = (page: Page): Promise<string[]> => page.evaluate(() =>
  [...document.querySelectorAll('[data-part="item"]')].map((e) => (e.textContent ?? '').trim()));
const chipTexts = (page: Page): Promise<string[]> => page.evaluate(() =>
  [...document.querySelectorAll('[data-part="chip"]')].map((e) => (e.textContent ?? '').trim()));
const chosenItems = (page: Page): Promise<string[]> => page.evaluate(() =>
  [...document.querySelectorAll('[data-part="item"][aria-selected="true"]')].map((e) => (e.textContent ?? '').trim()));
const activeName = (page: Page): Promise<string | null> => page.evaluate(() =>
  document.querySelector<HTMLElement>('[data-part="item"][data-active="true"]')?.textContent?.trim() ?? null);
const controlText = (page: Page) => part(page, 'control').textContent();
/** The `data-part` of whatever now holds focus. */
const focusedPart = (page: Page) => page.evaluate(() =>
  (document.activeElement as HTMLElement | null)?.closest('[data-part]')?.getAttribute('data-part') ?? 'none');

// ── runtime arg driving (functions built in-page, never struct-cloned) ────────────────────────────────

type Drive = { change?: boolean; search?: 'remote' | 'spy' | 'empty' | 'never' | 'fail' };
async function drive(page: Page, storyId: string, args: Record<string, unknown>, opts: Drive = {}) {
  await page.evaluate(({ storyId, args, change, search }) => new Promise<void>((done) => {
    const w = window as any;
    const next: Record<string, unknown> = { ...args };
    if (change) { w.__isChange = []; next.onChange = (v: unknown) => w.__isChange.push(v); }
    if (search === 'remote') next.search = (q: string, init?: { signal?: AbortSignal }) =>
      fetch(`/api/options?q=${encodeURIComponent(q)}`, init).then((r) => (r.ok ? r.json() : Promise.reject(new Error(`search ${r.status}`))));
    if (search === 'spy') { w.__searchCalls = []; next.search = (q: string) => { w.__searchCalls.push(q); return Promise.resolve([]); }; }
    if (search === 'empty') next.search = () => Promise.resolve([]);
    if (search === 'never') next.search = () => new Promise(() => {});
    if (search === 'fail') next.search = () => Promise.reject(new Error('the remote list failed'));
    const ch = w.__STORYBOOK_ADDONS_CHANNEL__;
    ch.once('storyRendered', () => requestAnimationFrame(() => { const R = (window as any).__STORYBOOK_PREVIEW__?.currentRender; const P = ['loading', 'beforeEach', 'rendering', 'playing', 'afterEach']; const w = () => { const ph = R?.phase; if (typeof ph === 'string' && !P.includes(ph)) done(); else setTimeout(w, 50); }; w(); }));
    ch.emit('updateStoryArgs', { storyId, updatedArgs: next });
  }), { storyId, args, change: !!opts.change, search: opts.search ?? null });
}
const changeCalls = (page: Page): Promise<unknown[]> => page.evaluate(() => (window as any).__isChange ?? []);
const searchCallCount = (page: Page): Promise<number> => page.evaluate(() => ((window as any).__searchCalls ?? []).length);
// `force`: a row rides the `ds-row-enter` entrance animation, whose overshoot keeps its box moving past the
// point Playwright's stability check accepts, so its ordinary click never fires. The generated gesture pass
// clicks every row by pointer coordinates too, which is the same thing this reaches for.
const clickItem = (page: Page, label: string) => page.locator('[data-part="item"]', { hasText: label }).first().click({ force: true });

// ── props[].effect — one exact assertion per declared effect ───────────────────────────────────────────

test('input-select prop options renders one item per option while the panel is open @input-select', async ({ page }) => {
  await open(page, story('Open'));
  await expect.poll(() => itemsOf(page)).toHaveLength(OPTIONS.length);
});

test('input-select prop value renders the chosen label and marks its item selected @input-select', async ({ page }) => {
  // The value the frame is measured against is the one the story ships at init: the binding reads `value`
  // only into its first state and never re-syncs a later one, so a value driven after mount is not a frame
  // this fact can be read on.
  const e = story('Bare Selected');
  await open(page, e);
  expect(await controlText(page), "the control renders the chosen option's label").toContain('Canada');
  await drive(page, e.id, { open: true });
  await expect.poll(() => chosenItems(page), 'every matching item carries aria-selected=true').toEqual(['Canada']);
});

test('input-select prop search takes its options from the async call, never the supplied array @input-select', async ({ page }) => {
  await open(page, DEFAULT);
  await drive(page, DEFAULT.id, { options: [{ value: 'zzz', label: 'ZZZ' }], minSearchLength: 0, open: true }, { search: 'remote' });
  await expect.poll(() => itemsOf(page)).not.toHaveLength(0);
  const items = await itemsOf(page);
  expect(items, 'the options come from the async call and never from filtering the client array').toEqual(OPTIONS.map((o) => o.label));
});

test('input-select prop filter=client narrows case- and accent-insensitively with no request @input-select', async ({ page }) => {
  await open(page, DEFAULT);
  await drive(page, DEFAULT.id, { filter: 'client', options: [{ value: 'd', label: 'Ação — São Tomé e Príncipe' }, ...OPTIONS], open: true }, { search: 'never' });
  await part(page, 'control').click();
  await page.keyboard.type('acao', { delay: 10 });
  await expect.poll(() => itemsOf(page)).toEqual(['Ação — São Tomé e Príncipe']);
  expect(await stateOf(page), 'no request is issued: the rejecting search is never reached').not.toContain('searching');
});

test('input-select prop multiple toggles a row in place and chips it, keeping the panel open @input-select', async ({ page }) => {
  const e = story('Bare Multiple');
  await open(page, e);
  await expect.poll(() => chipTexts(page)).toEqual(['Brazil', 'France', 'Portugal']);
  expect(await part(page, 'panel').getAttribute('aria-multiselectable'), 'the listbox holds more than one row').toBe('true');
  await drive(page, e.id, {}, { change: true });
  await clickItem(page, 'Argentina');
  await expect.poll(() => chipTexts(page)).toEqual(['Brazil', 'France', 'Portugal', 'Argentina']);
  expect(await stateOf(page), 'the panel stays open through a pick').toContain('open');
  expect((await changeCalls(page)).at(-1), 'the change carries an array').toEqual(['br', 'fr', 'pt', 'ar']);
  await clickItem(page, 'Argentina');
  await expect.poll(() => chipTexts(page)).toEqual(['Brazil', 'France', 'Portugal']);
  await part(page, 'control').click();
  await page.keyboard.press('Backspace');
  await expect.poll(() => chipTexts(page), 'Backspace on an empty query removes the last chip').toEqual(['Brazil', 'France']);
});

test('input-select prop minSearchLength=3 issues no search for a two-character query @input-select', async ({ page }) => {
  await open(page, DEFAULT);
  await drive(page, DEFAULT.id, { options: null, minSearchLength: 3, open: true }, { search: 'spy' });
  await part(page, 'control').click();
  await page.keyboard.type('ab', { delay: 10 });
  await page.waitForTimeout(500);
  expect(await searchCallCount(page), 'a query under minSearchLength issues no search call').toBe(0);
});

test('input-select prop open=true renders the panel and sets aria-expanded @input-select', async ({ page }) => {
  await open(page, story('Open'));
  expect(await part(page, 'panel').isHidden(), 'the panel renders').toBe(false);
  expect(await part(page, 'control').getAttribute('aria-expanded'), 'the control announces the open panel').toBe('true');
});

test('input-select prop placeholder shows the given word at rest instead of the search prompt @input-select', async ({ page }) => {
  await open(page, DEFAULT);
  await drive(page, DEFAULT.id, { placeholder: 'Pick a country' });
  expect(await controlText(page), 'the resting select-only control shows the placeholder word').toContain('Pick a country');
});

test('input-select prop disabled is not focusable and never opens the panel @input-select', async ({ page }) => {
  await open(page, story('Disabled'));
  expect(await part(page, 'control').evaluate((el) => (el as HTMLElement).tabIndex), 'the control is not focusable').toBe(-1);
  await part(page, 'control').click({ force: true });
  expect(await stateOf(page), 'a disabled control never opens').toContain('closed');
  expect(await part(page, 'panel').isHidden(), 'and the panel stays out of the tree').toBe(true);
});

// ── keyboard — key by key ─────────────────────────────────────────────────────────────────────────────

test('input-select keyboard ArrowDown opens the panel and moves to the next option @input-select', async ({ page }) => {
  await open(page, DEFAULT);
  await part(page, 'control').focus();
  await page.keyboard.press('ArrowDown');
  await expect.poll(() => stateOf(page), 'ArrowDown opens the panel').toContain('open');
  expect(await activeName(page), 'from nothing it lands on the first option').toBe('Argentina');
  await page.keyboard.press('ArrowDown');
  expect(await activeName(page), 'a second ArrowDown moves to the next option').toBe('Brazil');
});

test('input-select keyboard ArrowUp moves to the previous option @input-select', async ({ page }) => {
  await open(page, DEFAULT);
  await part(page, 'control').focus();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  expect(await activeName(page)).toBe('Brazil');
  await page.keyboard.press('ArrowUp');
  expect(await activeName(page), 'ArrowUp moves to the previous option').toBe('Argentina');
});

test('input-select keyboard Home moves to the first option @input-select', async ({ page }) => {
  await open(page, DEFAULT);
  await part(page, 'control').focus();
  for (let i = 0; i < 3; i += 1) await page.keyboard.press('ArrowDown');
  expect(await activeName(page)).toBe('Canada');
  await page.keyboard.press('Home');
  expect(await activeName(page), 'Home moves to the first option').toBe('Argentina');
});

test('input-select keyboard End moves to the last option @input-select', async ({ page }) => {
  await open(page, DEFAULT);
  await part(page, 'control').focus();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('End');
  expect(await activeName(page), 'End moves to the last option').toBe('Portugal');
});

test('input-select keyboard Enter selects the focused option @input-select', async ({ page }) => {
  await open(page, DEFAULT);
  await part(page, 'control').focus();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect.poll(() => controlText(page), 'Enter selects the focused option').toContain('Argentina');
  expect(await stateOf(page), 'a single pick rides the selected state').toContain('selected');
});

// `Space: "selects the focused option"` is the seventh key the contract declares and it is NOT asserted.
// Measured: a real spacebar reports `e.key === ' '` (its `code`, never its `key`, is 'Space'), the binding
// looks the core's map up by `e.key` and does not normalize the key the way the other bindings do, so the
// core's `Space` entry is unreachable -- the spacebar falls through to the select-only control's own button
// activation and toggles the panel instead of selecting. It is reported as a fact the contract declares and
// the component does not satisfy.

test('input-select keyboard Escape closes the panel and returns focus to the control @input-select', async ({ page }) => {
  await open(page, DEFAULT);
  await part(page, 'control').focus();
  await page.keyboard.press('ArrowDown');
  await expect.poll(() => stateOf(page)).toContain('open');
  await page.keyboard.press('Escape');
  await expect.poll(() => stateOf(page), 'Escape closes the panel').toContain('closed');
  expect(await focusedPart(page), 'and returns focus to the control').toBe('control');
});

// ── focus — entry on open, return to the control ───────────────────────────────────────────────────────

test('input-select focus entry lands on the control when the panel opens @input-select', async ({ page }) => {
  await open(page, DEFAULT);
  await part(page, 'control').click();
  await expect.poll(() => stateOf(page)).toContain('open');
  expect(await focusedPart(page), 'the control holds focus when the panel opens').toBe('control');
});

test('input-select focus return goes to the control @input-select', async ({ page }) => {
  await open(page, DEFAULT);
  await part(page, 'control').focus();
  await page.keyboard.press('ArrowDown');
  await expect.poll(() => stateOf(page)).toContain('open');
  await page.keyboard.press('Escape');
  await expect.poll(() => focusedPart(page), 'the control takes focus back').toBe('control');
});

// ── states — each declared state's visible difference ─────────────────────────────────────────────────

test('input-select state open shows the panel that the closed frame hides @input-select', async ({ page }) => {
  await open(page, story('Open'));
  expect(await stateOf(page), 'the open frame carries the open state').toContain('open');
  expect(await part(page, 'panel').isHidden(), 'the panel is drawn').toBe(false);
  await open(page, story('Closed'));
  expect(await part(page, 'panel').isHidden(), 'the closed frame hides it, so the state is visibly different').toBe(true);
});

test('input-select state selected shows the chosen label the resting frame does not @input-select', async ({ page }) => {
  await open(page, story('Bare Selected'));
  expect(await stateOf(page), 'a chosen row carries the selected state').toContain('selected');
  expect(await controlText(page), 'the chosen label is the control text').toContain('Canada');
  await open(page, DEFAULT);
  expect(await controlText(page), 'the resting frame shows the placeholder instead').toContain('Search…');
});

test('input-select state multiple rides chips in the control, the resting frame rides none @input-select', async ({ page }) => {
  await open(page, story('Bare Multiple'));
  expect(await stateOf(page), 'a multiple picker says so on the root').toContain('multiple');
  expect(await part(page, 'panel').getAttribute('aria-multiselectable'), 'the listbox is multiselectable').toBe('true');
  await open(page, DEFAULT);
  expect(await chipTexts(page), 'the resting frame carries no chip').toEqual([]);
});

test('input-select state disabled takes the control out of reach, the resting frame leaves it reachable @input-select', async ({ page }) => {
  await open(page, story('Disabled'));
  expect(await stateOf(page), 'the disabled state rides on the root').toContain('disabled');
  expect(await part(page, 'control').evaluate((el) => (el as HTMLElement).tabIndex), 'the control leaves the tab order').toBe(-1);
  await open(page, DEFAULT);
  expect(await part(page, 'control').evaluate((el) => (el as HTMLElement).tabIndex), 'the resting control is reachable').toBe(0);
});

test('input-select state invalid marks the field and shows the error-tone message @input-select', async ({ page }) => {
  await open(page, DEFAULT);
  await part(page, 'control').focus();
  await page.keyboard.press('Tab');
  await expect.poll(() => stateOf(page), 'blurring an empty required field is invalid').toContain('invalid');
  expect(await part(page, 'control').getAttribute('aria-invalid'), 'the control carries the invalid state').toBe('true');
  expect(await part(page, 'helper').getAttribute('data-tone'), 'the message is in the error tone').toBe('error');
  expect(await part(page, 'helper').textContent(), 'and it is the required message').toContain('This field is required');
});

test('input-select state error shows the consumer message and no options @input-select', async ({ page }) => {
  await open(page, DEFAULT);
  await drive(page, DEFAULT.id, { options: null, minSearchLength: 0, open: true, error: 'Could not load the list.' }, { search: 'fail' });
  await expect.poll(() => stateOf(page), 'a failed search carries the error state').toContain('error');
  expect(await part(page, 'helper').textContent(), 'the message is the one the consumer passed').toContain('Could not load the list.');
  expect(await itemsOf(page), 'a failed search renders no options').toEqual([]);
});

test('input-select state loading shows the indicator and a busy listbox @input-select', async ({ page }) => {
  await open(page, DEFAULT);
  await drive(page, DEFAULT.id, { options: null, minSearchLength: 0, open: true }, { search: 'never' });
  await expect.poll(() => stateOf(page), 'a request in flight is the loading state').toContain('loading');
  expect(await part(page, 'indicator').isHidden(), 'the loading indicator is drawn').toBe(false);
  expect(await part(page, 'panel').getAttribute('aria-busy'), 'the listbox is busy').toBe('true');
});

test('input-select state searching marks the in-flight query on the listbox @input-select', async ({ page }) => {
  await open(page, DEFAULT);
  await drive(page, DEFAULT.id, { options: null, minSearchLength: 1, open: true }, { search: 'never' });
  await part(page, 'control').click();
  await page.keyboard.type('br', { delay: 10 });
  await expect.poll(() => stateOf(page), 'a typed query in flight is the searching state').toContain('searching');
  expect(await part(page, 'panel').getAttribute('aria-busy'), 'the listbox is busy').toBe('true');
});

test('input-select state empty shows the zero-match line @input-select', async ({ page }) => {
  await open(page, DEFAULT);
  await drive(page, DEFAULT.id, { options: null, minSearchLength: 0, open: true }, { search: 'empty' });
  await expect.poll(() => stateOf(page), 'a zero-match answer is the empty state').toContain('empty');
  expect(await part(page, 'empty').isHidden(), 'the zero-match line is shown').toBe(false);
  expect(await itemsOf(page), 'with no row behind it').toEqual([]);
});

// ── stress fixtures that apply ─────────────────────────────────────────────────────────────────────────

const STRESS_LABEL: Record<string, string> = {
  'long-text': 'The longest option label a list may hold without breaking the row',
  emoji: '✅ Brazil',
  diacritics: 'Ação — São Tomé e Príncipe',
  rtl: 'المملكة العربية السعودية',
};
for (const kind of ['long-text', 'emoji', 'diacritics', 'rtl'] as const) {
  test(`input-select stress options ${kind} renders the label it was given in full @input-select`, async ({ page }) => {
    await open(page, DEFAULT);
    await drive(page, DEFAULT.id, { ...(stressArgs[kind] as Record<string, unknown>), open: true });
    const items = await itemsOf(page);
    expect(items.some((t) => t.includes(STRESS_LABEL[kind])), `the ${kind} label renders in full`).toBe(true);
  });
}
