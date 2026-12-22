// Author spec for the "org-chart" entry (§70). The generated org-chart.spec.ts carries the generic layers
// (frame, text, sizing, contrast, motion, gestures, the whole story × theme × width matrix); THIS file adds
// what only the contract's prose can say — each props[].effect, the keyboard map key by key, focus.entry /
// focus.return, every declared state's visible difference, and the stress fixtures the fixture module ships.
// Every title carries `@org-chart`, so `--grep @org-chart` selects exactly this file.
//
// Storybook has NO actions addon (`features.actions:false`), so a routed event is observed by installing the
// callback as an argument: `updateStoryArgs` is emitted on the preview channel IN-PAGE, so a function built
// inside `page.evaluate` survives there (a function built here in Node cannot cross the boundary) and fires
// when the component activates it. `drive` does that.
//
// The chart's roving tabindex, never DOM focus, is what moves: the core's `focus` state re-renders the node
// with `tabindex="0"` and no effect moves the real caret, so a keyboard step is read off the tab stop, not
// off `document.activeElement`. A key event only reaches the root's handler when the caret sits inside it,
// so a node is focused before a key is pressed.
import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { openStory, type Entry } from '../harness/story';
import { stressArgs } from '../../org-chart/OrgChart.fixtures';

const BASE = process.env.SB_URL ?? 'http://127.0.0.1:6006';
const INDEX = JSON.parse(readFileSync(process.env.SB_INDEX ?? 'storybook-static/index.json', 'utf8'));
const contract = JSON.parse(readFileSync(new URL('../../contract.json', import.meta.url), 'utf8'));
const C = (contract as any).components.find((k: any) => k.id === 'org-chart');
const THEME = 'light';

const STORIES: Entry[] = (Object.values(INDEX.entries) as Entry[])
  .filter((e) => e.type === 'story' && e.title.endsWith('/OrgChart'))
  .map((e) => ({
    ...e,
    sizing: (C as any).sizing,
    fontExceptions: ((C as any).a11y?.fontExceptions ?? []).map((x: any) => x.family).filter(Boolean),
  }));
const story = (name: string): Entry => {
  const e = STORIES.find((s) => s.name === name);
  if (!e) throw new Error(`the OrgChart group has no "${name}" story`);
  return e;
};

const DEFAULT = story('Default');
const EXPANDED = story('Expanded');
const COLLAPSED = story('Collapsed');
const LOADING = story('Loading');
const EMPTY = story('Empty');
const ERROR = story('Error');

// ── locators, scoped to the chart's OWN parts ────────────────────────────────────────────────────────
// The chart's own root carries `data-ui="org-chart"`: the composed Skeleton/EmptyState/ErrorState render a
// `data-part="root"` of their own inside it, so `[data-part="root"]` alone would resolve to two nodes.
const root = (page: Page) => page.locator('#storybook-root [data-ui="org-chart"]');
const part = (page: Page, name: string) => page.locator(`#storybook-root [data-part="${name}"]`);
const nodes = (page: Page) => page.locator('#storybook-root [data-part="org-node"]');
const node = (page: Page, id: string) => page.locator(`#storybook-root [data-part="org-node"][data-node="${id}"]`);
const toggle = (page: Page, id: string) => node(page, id).locator('[data-part="toggle"]');
const expandedOf = (page: Page, id: string) => toggle(page, id).getAttribute('aria-expanded');
/** The single node carrying the roving tab stop — the one DOM focus lands on when it re-enters the tree. */
const roving = (page: Page) => page.evaluate(() =>
  document.querySelector('#storybook-root [data-part="org-node"][tabindex="0"]')?.getAttribute('data-node') ?? null);
const field = (page: Page) => part(page, 'field');
const value = (page: Page) => part(page, 'value');

const open = (page: Page, e: Entry) => openStory(page, BASE, e, THEME);
const storageKeys = (page: Page) => page.evaluate(() => [...Object.keys(localStorage), ...Object.keys(sessionStorage)]);

// ── driving args through the preview channel ─────────────────────────────────────────────────────────
/** Set plain args at runtime, installing event callbacks as in-page functions so a routed event is observable
 *  without the actions addon. Waits for the re-render before returning. */
async function drive(page: Page, storyId: string, args: Record<string, unknown>, handlers: string[] = []) {
  await page.evaluate(({ storyId, args, handlers }) => new Promise<void>((done) => {
    const w = window as any;
    w.__ocCalls = [];
    const next: Record<string, unknown> = { ...args };
    for (const h of handlers) next[h] = (...a: unknown[]) => w.__ocCalls.push({ name: h, args: a });
    const ch = w.__STORYBOOK_ADDONS_CHANNEL__;
    ch.once('storyRendered', () => requestAnimationFrame(() => { const R = (window as any).__STORYBOOK_PREVIEW__?.currentRender; const P = ['loading', 'beforeEach', 'rendering', 'playing', 'afterEach']; const w = () => { const ph = R?.phase; if (typeof ph === 'string' && !P.includes(ph)) done(); else setTimeout(w, 50); }; w(); }));
    ch.emit('updateStoryArgs', { storyId, updatedArgs: next });
  }), { storyId, args, handlers });
}
const calls = (page: Page) => page.evaluate(() => (window as any).__ocCalls ?? []);

/** A three-level tree with a unit that reports a headcount, mirroring the fixture's shape but inline. */
const BIG_HEADCOUNT = [{ id: 'ceo', name: 'Ada Okonkwo', title: 'Chief Executive', type: 'person', parentId: null, avatar: null, headcount: 1234, children: [] }];

// ── props[].effect — one exact expect per declared effect ────────────────────────────────────────────

test('org-chart prop id: nothing is persisted under the id @org-chart', async ({ page }) => {
  await open(page, DEFAULT);
  await node(page, 'ceo').focus();
  await page.keyboard.press('Enter');
  await page.keyboard.press('Space');
  await expect(node(page, 'ceo'), 'a selection now exists, so anything persisted under the id would be here').toHaveAttribute('data-state', /selected/);
  expect((await storageKeys(page)).filter((k) => k.includes('org-default')), 'the chart keeps its control state itself and persists nothing under the id').toEqual([]);
});

test('org-chart prop nodes: an empty nodes renders the empty state in place of the chart @org-chart', async ({ page }) => {
  await open(page, DEFAULT);
  await drive(page, DEFAULT.id, { nodes: [] });
  await expect.poll(async () => [await part(page, 'empty').isVisible(), await nodes(page).count()],
    { message: 'the empty state stands in the chart\'s place and no chart is drawn' }).toEqual([true, 0]);
});

test('org-chart prop types: a node type absent from the map prints its raw key and draws no glyph @org-chart', async ({ page }) => {
  await open(page, DEFAULT);
  await drive(page, DEFAULT.id, { types: { person: { label: 'Person' } } });
  const badge = node(page, 'ceo').locator('[data-part="badge"]');
  await expect.poll(async () => [await badge.textContent(), await badge.locator('svg').count()],
    { message: "the absent 'unit' type prints its raw key and draws no glyph, never a word of its own" }).toEqual(['unit', 0]);
});

test('org-chart prop selectedId: exactly one named node carries selected and the inspector renders the host rows @org-chart', async ({ page }) => {
  await open(page, DEFAULT);
  await drive(page, DEFAULT.id, { selectedId: 'cto' });
  const marked = page.locator('#storybook-root [data-part="org-node"][data-state~="selected"]');
  await expect(marked).toHaveCount(1);
  expect([await marked.getAttribute('data-node'), await value(page).first().textContent()],
    'the named node alone carries selected and the inspector renders the host rows').toEqual(['cto', '41']);
});

test('org-chart prop expandedIds: the chart renders exactly that set and a press is reported through onToggle @org-chart', async ({ page }) => {
  // Opened on the story that already fits the two-deep set, and only the onToggle callback is installed: the
  // load fit does not re-run for an args change, so a deeper tree driven onto the Default frame can be laid
  // out past the canvas and its toggle unreachable.
  await open(page, EXPANDED);
  await drive(page, EXPANDED.id, {}, ['onToggle']);
  await expect(toggle(page, 'eng')).toBeVisible({ timeout: 30000 });
  // The press is the contract's own keyboard — Space toggles the focused node — rather than a pointer click:
  // the nodes sit in a transformed, animating layer, so the toggle's box never settles enough for a click.
  await node(page, 'ceo').focus();
  await page.keyboard.press('Space');
  await expect.poll(async () => [await expandedOf(page, 'ceo'), await expandedOf(page, 'cto'), await expandedOf(page, 'eng'),
    (await calls(page)).map((c: any) => `${c.name}:${c.args[0]?.id}:${c.args[0]?.expanded}`)],
    { message: 'exactly the set the host named is open, and a press is reported through onToggle rather than applied' })
    .toEqual(['true', 'true', 'false', ['onToggle:ceo:false']]);
});

test('org-chart prop direction: direction=horizontal lays each level along the inline axis; the narrow frame always renders vertical @org-chart', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await open(page, DEFAULT);
  await drive(page, DEFAULT.id, { direction: 'horizontal' });
  await expect(root(page)).toHaveAttribute('data-direction', 'horizontal');
  await expect(node(page, 'cto')).toBeAttached({ timeout: 30000 });
  const ceo = (await node(page, 'ceo').boundingBox())!;
  const cto = (await node(page, 'cto').boundingBox())!;
  expect(cto.x, 'a deeper level lays out to the trailing edge of its parent').toBeGreaterThan(ceo.x);
  await page.setViewportSize({ width: 320, height: 568 });
  await expect(root(page), 'the narrow frame always renders vertical').toHaveAttribute('data-direction', 'vertical');
});

test('org-chart prop summary: the chart accessible description carries that text @org-chart', async ({ page }) => {
  await open(page, DEFAULT);
  await drive(page, DEFAULT.id, { summary: 'Revenue org reporting lines' });
  await expect.poll(async () => [await root(page).getAttribute('aria-label'), await root(page).getAttribute('aria-description')],
    { message: 'the summary is the non-visual statement of the reporting lines' }).toEqual(['Revenue org reporting lines', 'Revenue org reporting lines']);
});

test('org-chart prop selection: the inspector renders exactly those rows, label and value @org-chart', async ({ page }) => {
  await open(page, DEFAULT);
  await drive(page, DEFAULT.id, { selectedId: 'cto', selection: [{ label: 'Reports', value: '41' }, { label: 'Based in', value: 'Lisbon' }] });
  await expect.poll(async () => [await field(page).allTextContents(), await value(page).allTextContents()],
    { message: 'the panel prints the host label and value and owns no field name of its own' }).toEqual([['Reports', 'Based in'], ['41', 'Lisbon']]);
});

test('org-chart prop force_locale: force_locale=pt-BR writes the headcount in the pt-BR number format @org-chart', async ({ page }) => {
  await open(page, DEFAULT);
  await drive(page, DEFAULT.id, { nodes: BIG_HEADCOUNT, force_locale: 'pt-BR' });
  await expect(node(page, 'ceo').locator('[data-part="indicator"]'), 'the 1234 headcount groups with the pt-BR separator').toHaveText('1.234 reports');
});

// ── keyboard — key by key ─────────────────────────────────────────────────────────────────────────────

test('org-chart keyboard ArrowDown moves to the next visible org-node @org-chart', async ({ page }) => {
  await open(page, DEFAULT);
  await node(page, 'ceo').focus();
  await page.keyboard.press('ArrowDown');
  await expect.poll(() => roving(page), { message: 'ArrowDown moves to the next visible org-node' }).toBe('cto');
});

test('org-chart keyboard ArrowUp moves to the previous visible org-node @org-chart', async ({ page }) => {
  await open(page, DEFAULT);
  await node(page, 'ceo').focus();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowUp');
  await expect.poll(() => roving(page), { message: 'ArrowUp moves to the previous visible org-node' }).toBe('ceo');
});

test('org-chart keyboard ArrowRight expands a collapsed parent, then moves to its first child @org-chart', async ({ page }) => {
  await open(page, DEFAULT);
  await node(page, 'ceo').focus();
  await page.keyboard.press('ArrowRight');
  await expect.poll(() => roving(page), { message: 'on an expanded parent ArrowRight moves to its first child' }).toBe('cto');
  await page.keyboard.press('ArrowRight');
  await expect(toggle(page, 'cto'), 'on a collapsed parent ArrowRight expands it').toHaveAttribute('aria-expanded', 'true');
});

test('org-chart keyboard ArrowLeft collapses an expanded parent, then moves to its parent @org-chart', async ({ page }) => {
  await open(page, DEFAULT);
  await node(page, 'ceo').focus();
  await page.keyboard.press('ArrowRight');
  await expect.poll(() => roving(page)).toBe('cto');
  await page.keyboard.press('ArrowLeft');
  await expect.poll(() => roving(page), { message: 'from a collapsed parent ArrowLeft moves to its parent' }).toBe('ceo');
  await page.keyboard.press('ArrowLeft');
  await expect(toggle(page, 'ceo'), 'on an expanded parent ArrowLeft collapses it').toHaveAttribute('aria-expanded', 'false');
});

test('org-chart keyboard Home moves to the first org-node @org-chart', async ({ page }) => {
  await open(page, DEFAULT);
  await node(page, 'ceo').focus();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Home');
  await expect.poll(() => roving(page), { message: 'Home moves to the first org-node' }).toBe('ceo');
});

test('org-chart keyboard End moves to the last visible org-node @org-chart', async ({ page }) => {
  await open(page, DEFAULT);
  await node(page, 'ceo').focus();
  await page.keyboard.press('End');
  await expect.poll(() => roving(page), { message: 'End moves to the last visible org-node' }).toBe('cfo');
});

test('org-chart keyboard Enter selects the focused org-node @org-chart', async ({ page }) => {
  await open(page, DEFAULT);
  await node(page, 'ceo').focus();
  await page.keyboard.press('Enter');
  await expect(node(page, 'ceo'), 'Enter selects the focused org-node').toHaveAttribute('data-state', /selected/);
});

test('org-chart keyboard Space toggles the focused org-node subtree @org-chart', async ({ page }) => {
  await open(page, DEFAULT);
  await node(page, 'ceo').focus();
  await page.keyboard.press('Space');
  await expect(toggle(page, 'ceo'), 'Space toggles the focused node subtree').toHaveAttribute('aria-expanded', 'false');
});

test('org-chart keyboard + expands the focused org-node @org-chart', async ({ page }) => {
  await open(page, DEFAULT);
  await node(page, 'ceo').focus();
  await page.keyboard.press('ArrowDown');
  await expect.poll(() => roving(page)).toBe('cto');
  await page.keyboard.press('+');
  await expect(toggle(page, 'cto'), 'the plus expands the focused node').toHaveAttribute('aria-expanded', 'true');
});

test('org-chart keyboard - collapses the focused org-node @org-chart', async ({ page }) => {
  await open(page, DEFAULT);
  await node(page, 'ceo').focus();
  await page.keyboard.press('-');
  await expect(toggle(page, 'ceo'), 'the minus collapses the focused node').toHaveAttribute('aria-expanded', 'false');
});

// ── focus — entry and return ──────────────────────────────────────────────────────────────────────────

test('org-chart focus entry is the first org-node on mount @org-chart', async ({ page }) => {
  await open(page, DEFAULT);
  await expect.poll(() => roving(page), { message: 'the first org-node holds the roving tab stop on mount' }).toBe('ceo');
});

test('org-chart focus return is the org-node that was selected @org-chart', async ({ page }) => {
  await open(page, DEFAULT);
  await node(page, 'ceo').focus();
  await page.keyboard.press('End');
  await expect.poll(() => roving(page)).toBe('cfo');
  await page.keyboard.press('Enter');
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await expect.poll(() => roving(page), { message: 'the tab stop focus returns to is the org-node that was selected' }).toBe('cfo');
});

// ── states — each declared state's visible difference ────────────────────────────────────────────────

test('org-chart state selected marks one node and opens the inspector on it @org-chart', async ({ page }) => {
  // Driven on the Default frame, not opened as the Selected story: that story renders the inspector beside
  // the chart, and this entry's `sizing.mode` is `fill` — the frame gate (`assertCanvas`) then measures the
  // root against the whole canvas and the panel's width is the difference it fails on.
  await open(page, DEFAULT);
  await drive(page, DEFAULT.id, { selectedId: 'cto' });
  await expect(node(page, 'cto')).toHaveAttribute('data-state', /selected/);
  expect([await part(page, 'inspector').isVisible(), await page.locator('#storybook-root [data-part="org-node"][data-state~="selected"]').count()],
    'the selected node draws a treatment its siblings do not and the inspector opens on it').toEqual([true, 1]);
});

test('org-chart state expanded reveals the subtree @org-chart', async ({ page }) => {
  await open(page, EXPANDED);
  await expect(node(page, 'ceo')).toHaveAttribute('data-state', /expanded/);
  await expect(node(page, 'eng')).toBeVisible({ timeout: 30000 });
  expect([await nodes(page).count(), await node(page, 'eng').isVisible()], 'the expanded set draws its subtree').toEqual([5, true]);
});

test('org-chart state collapsed hides the subtree @org-chart', async ({ page }) => {
  await open(page, COLLAPSED);
  await expect(node(page, 'ceo')).toHaveAttribute('data-state', /collapsed/);
  expect([await nodes(page).count(), await node(page, 'cto').count()], 'a collapsed node leaves only the roots, its subtree not drawn').toEqual([1, 0]);
});

test('org-chart state loading holds the frame with a skeleton and announces busy @org-chart', async ({ page }) => {
  await open(page, LOADING);
  await expect(root(page)).toHaveAttribute('aria-busy', 'true');
  expect([(await part(page, 'skeleton').count()) > 0, await nodes(page).count()],
    'the loading frame is announced busy and reserves the frame with a skeleton, nothing half-built drawn').toEqual([true, 0]);
});

test('org-chart state empty shows the empty message with no chart @org-chart', async ({ page }) => {
  await open(page, EMPTY);
  await expect(part(page, 'empty')).toBeVisible();
  expect([(await part(page, 'empty').textContent())?.includes('No people'), await nodes(page).count()],
    'the empty message is a catalogue string and no chart stands behind it').toEqual([true, 0]);
});

test('org-chart state error shows the error message with one Retry and no chart @org-chart', async ({ page }) => {
  await open(page, ERROR);
  await expect(part(page, 'retry')).toBeVisible();
  expect([(await part(page, 'retry').textContent())?.trim(), await nodes(page).count()],
    'the broken graph is never half-drawn and offers exactly one Retry').toEqual(['Retry', 0]);
});

// ── stress fixtures that apply (the fixture module ships stressArgs; every kind carries its own data) ──
const LABEL = (page: Page, id: string) => node(page, id).locator('[data-part="label"]');

for (const [kind, args] of Object.entries(stressArgs as Record<string, Record<string, unknown>>)) {
  test(`org-chart stress ${kind} @org-chart`, async ({ page }) => {
    await open(page, DEFAULT);
    // Only `nodes` is driven: the fixture's `types` map carries React elements (a lucide glyph per type),
    // and an args frame is serialized to the preview channel, so passing it would not cross. The nodes'
    // `person`/`unit` keys resolve against the story's own map.
    await drive(page, DEFAULT.id, { nodes: (args as any).nodes });
    if (kind === 'empty') await expect.poll(() => nodes(page).count(), { message: 'an empty scope draws no node' }).toBe(0);
    else if (kind === 'one') await expect.poll(() => nodes(page).count(), { message: 'a one-person scope draws that one node' }).toBe(1);
    else if (kind === 'many') await expect.poll(() => nodes(page).count(), { message: 'the wide scope draws the root and its eight reports' }).toBe(9);
    else if (kind === 'long-text') {
      await expect(LABEL(page, 'ceo')).toBeAttached({ timeout: 30000 });
      const clamp = await LABEL(page, 'ceo').evaluate((el) => getComputedStyle(el).webkitLineClamp);
      expect(clamp, 'the long name is clamped to the contract\'s two lines').toBe('2');
    } else if (kind === 'emoji') await expect(LABEL(page, 'ceo'), 'the emoji name renders whole').toContainText('🚀');
    else if (kind === 'diacritics') await expect(LABEL(page, 'ceo'), 'the diacritic name renders whole').toContainText('Conceição');
    else if (kind === 'rtl') await expect(LABEL(page, 'ceo'), 'the RTL name renders whole').toContainText('عالية');
  });
}

/** The `summary` prop's own declared stress values (the fixture module carries none for it). */
const SUMMARY_STRESS: Record<string, string> = {
  'long-text': 'Supercalifragilisticexpialidocious Supercalifragilisticexpialidocious Supercalifragilisticexpialidocious Supercalifragilisticexpialidocious Supercalifragilisticexpialidocious Supercalifragilisticexpialidocious Supercalifragilisticexpialidocious Supercalifragilisticexpialidocious',
  emoji: 'Launch 🚀 Team 👩🏽‍💻 Done ✅',
  diacritics: 'Ação Çedilha Ñandú Übermäßig Ærø',
  rtl: 'مرحبا بالعالم — שלום עולם',
};
for (const [kind, text] of Object.entries(SUMMARY_STRESS)) {
  test(`org-chart stress summary ${kind} @org-chart`, async ({ page }) => {
    await open(page, DEFAULT);
    await drive(page, DEFAULT.id, { summary: text });
    await expect(root(page), 'the summary survives any script').toHaveAttribute('aria-label', text);
  });
}
