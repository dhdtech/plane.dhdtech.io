// Author spec for the "document-browser" entry (§58). The generated document-browser.spec.ts carries the
// generic layers (frame, text, sizing, contrast, motion, gestures); THIS file adds what only the contract's
// prose can say -- each props[].effect, the keyboard map key by key, focus.entry/return, each declared
// state's visible difference and the stress fixtures that apply. Every title carries `@document-browser`,
// so `--grep @document-browser` selects exactly this file.
//
// Storybook runs a story's `play` on every preview navigation, so a frame here is opened at rest and
// DRIVEN from the harness: `updateStoryArgs` is emitted on the preview channel IN-PAGE, so an installed
// `dataSource`/`onOpenDocument` survives and fires, and every query issued / document opened is read back
// off `window.__db`. The rail renders every row it will ever show and hides the closed ones, so the tree
// is measured on VISIBLE rows (`:visible`), never on the raw `li` count.
import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { openStory, type Entry } from '../harness/story';
import { stressArgs } from '../../document-browser/DocumentBrowser.fixtures';

const BASE = process.env.SB_URL ?? 'http://127.0.0.1:6006';
const INDEX = JSON.parse(readFileSync(process.env.SB_INDEX ?? 'storybook-static/index.json', 'utf8'));
const contract = JSON.parse(readFileSync(new URL('../../contract.json', import.meta.url), 'utf8'));
const C = (contract as any).components.find((k: any) => k.id === 'document-browser');
const THEME = 'light';

const STORIES: Entry[] = (Object.values(INDEX.entries) as Entry[])
  .filter((e) => e.type === 'story' && e.title.endsWith('/DocumentBrowser'))
  .map((e) => ({ ...e, sizing: (C as any).sizing }));
const story = (name: string): Entry => {
  const e = STORIES.find((s) => s.name === name);
  if (!e) throw new Error(`the DocumentBrowser group has no "${name}" story`);
  return e;
};

const DEFAULT = story('Default');
const LOADING = story('Loading');
const EMPTY = story('Empty');
const ERROR = story('Error');
const DISABLED = story('Disabled');
const READONLY = story('Read Only');
const COLLAPSED = story('Collapsed');

/** `openStory`'s one flaky gate is the `data-theme` assertion: under the sweep's 16 workers against a
 *  single dev server the theme decorator lags its 5 s bound (the sibling specs flake the same way, so it
 *  is the server, not this file). The frame itself is deterministic, so a bounded re-open is enough; the
 *  assertions that follow are never retried. */
const open = async (page: Page, e: Entry) => {
  for (let attempt = 1; ; attempt++) {
    try { return await openStory(page, BASE, e, THEME); }
    catch (err) { if (attempt >= 8) throw err; await page.waitForTimeout(750 * attempt); }
  }
};

type Boot = {
  treeId?: string; nodes?: unknown[]; selectionMode?: 'single' | 'multiple';
  onOpenDocument?: 'record' | 'none';
  dataSource?: 'fixture' | 'rows' | 'rows-never-second';
};

/**
 * Set args at runtime, installing the function props IN-PAGE so they are observable: `onOpenDocument`
 * records every document the frame opens, and a custom `dataSource` records every query the pane issued
 * (and, in `rows-never-second`, leaves the second folder's fetch unanswered so the `stale` frame holds).
 * The merged args preserve the story's OWN functions and nodes -- `{...st.initialArgs}` never drops them.
 */
async function boot(page: Page, storyId: string, cfg: Boot = {}) {
  await page.evaluate(({ storyId, cfg }) => new Promise<void>((done) => {
    const w = window as any;
    w.__db = { queries: [], opened: [] };
    const p = w.__STORYBOOK_PREVIEW__;
    Promise.resolve((p.storyStoreValue ?? p.storyStore).loadStory({ storyId })).then((st: any) => {
      const next: Record<string, unknown> = { ...(st.initialArgs ?? {}) };
      if (cfg.treeId !== undefined) next.treeId = cfg.treeId;
      if (cfg.nodes !== undefined) next.nodes = cfg.nodes;
      if (cfg.selectionMode !== undefined) next.selectionMode = cfg.selectionMode;
      if (cfg.onOpenDocument === 'none') next.onOpenDocument = undefined;
      else next.onOpenDocument = (r: unknown) => w.__db.opened.push(r);
      if (cfg.dataSource === 'rows' || cfg.dataSource === 'rows-never-second') {
        const never = cfg.dataSource === 'rows-never-second';
        next.dataSource = (query: any, _signal?: AbortSignal) => {
          w.__db.queries.push(query);
          if (never && w.__db.queries.length > 1) return new Promise(() => {});
          const folder = (query.filters ?? []).find((f: any) => f.field === 'folder');
          const id = String(folder?.value ?? '');
          return Promise.resolve({ count: 1, next: null, previous: null, results: [{ id: `row-${id}`, label: `doc in ${id}`, kind: 'contract', href: null }] });
        };
      }
      const ch = w.__STORYBOOK_ADDONS_CHANNEL__;
      ch.once('storyRendered', () => requestAnimationFrame(() => { const R = (window as any).__STORYBOOK_PREVIEW__?.currentRender; const P = ['loading', 'beforeEach', 'rendering', 'playing', 'afterEach']; const w = () => { const ph = R?.phase; if (typeof ph === 'string' && !P.includes(ph)) done(); else setTimeout(w, 50); }; w(); }));
      ch.emit('updateStoryArgs', { storyId, updatedArgs: next });
    });
  }), { storyId, cfg });
}
const read = (page: Page) => page.evaluate(() => (window as any).__db);

const root = (page: Page) => page.locator('[data-ui="document-browser"][data-part="root"]');
// §40's rail root, marked with the rail's own `data-ui`; a part name both own (`item`, `label`, `icon`,
// `empty`) is never read unscoped -- the tree inside the rail, the content inside the pane.
const rail = (page: Page) => page.locator('[data-ui="sidebar-menu"][data-part="root"]');
const railItems = (page: Page) => rail(page).locator('li[data-part="item"]:visible');
const pane = (page: Page) => root(page).locator('[data-part="pane"]');
const docItems = (page: Page) => pane(page).locator('[data-part="doc-item"]');
const stateOf = (page: Page) => root(page).evaluate((el) => el.getAttribute('data-state') ?? '');
const ariaOf = (page: Page) => root(page).evaluate((el) => el.getAttribute('aria-label') ?? '');
const railRow = (page: Page, id: string) => page.locator(`[data-node="${id}"]`);
const railControl = (page: Page, id: string) => page.locator(`[data-node="${id}"] [data-part="trigger"], [data-node="${id}"] [data-part="link"]`).first();
/** A click dispatched in-page: the rail rows and the pane carry the library's entrance motion, so
 *  Playwright's stability gate never clears and a real click would never land. */
const click = (page: Page, sel: string) => page.locator(sel).first().evaluate((el) => (el as HTMLElement).click());
const active = (page: Page) => page.evaluate(() => {
  const a = document.activeElement as HTMLElement | null;
  return a ? { tag: a.tagName, part: a.getAttribute('data-part'), doc: a.getAttribute('data-doc'), node: a.closest('[data-node]')?.getAttribute('data-node') ?? null } : null;
});

// The trees the effects are driven with: a folder with a nested leaf, a root-level href leaf, a second
// folder whose selection makes the pane's fetch observable, and a tree whose bound folder points at a
// saved view (the one shape the `filtered` state needs).
const NODES = [
  { id: 'f-root', label: 'Root', icon: null, href: null, children: [{ id: 'd-in', label: 'Inside', icon: null, href: '/docs/inside', children: [] }] },
  { id: 'd-top', label: 'TopDoc', icon: null, href: '/docs/top', children: [] },
];
const TWO = [
  { id: 'f-a', label: 'A', icon: null, href: null, children: [{ id: 'd-a', label: 'A-doc', icon: null, href: '/docs/a', children: [] }] },
  { id: 'f-b', label: 'B', icon: null, href: null, children: [{ id: 'd-b', label: 'B-doc', icon: null, href: '/docs/b', children: [] }] },
];
const VIEW = [
  { id: 'f-a', label: 'A', icon: null, href: '/views/recent', children: [{ id: 'd-a', label: 'A-doc', icon: null, href: '/docs/a', children: [] }] },
  { id: 'f-b', label: 'B', icon: null, href: null, children: [{ id: 'd-b', label: 'B-doc', icon: null, href: '/docs/b', children: [] }] },
];

// ── props[].effect — one exact expect per declared effect ────────────────────────────────────────────

test('document-browser prop treeId is forwarded verbatim as the menu id @document-browser', async ({ page }) => {
  await open(page, DEFAULT);
  await boot(page, DEFAULT.id, { treeId: 'browser-forwarded-1' });
  await expect.poll(() => root(page).getAttribute('id'), 'the browser root carries the id it was handed').toBe('browser-forwarded-1');
  expect(await rail(page).getAttribute('data-menu-id'), 'the id is forwarded to the tree unchanged').toBe('browser-forwarded-1');
});

test('document-browser prop nodes renders a node with children as a folder and an href leaf as a document @document-browser', async ({ page }) => {
  await open(page, DEFAULT);
  await boot(page, DEFAULT.id, { nodes: NODES });
  const folder = railControl(page, 'f-root');
  await expect(folder).toHaveCount(1);
  expect(await folder.getAttribute('aria-expanded'), 'a node that declares children renders as a folder').not.toBeNull();
  const leaf = railControl(page, 'd-top');
  await expect(leaf).toHaveCount(1);
  expect(await leaf.getAttribute('aria-expanded'), 'a node with an href and no children renders as a document row').toBeNull();
  await click(page, '[data-node="d-top"] [data-part="trigger"], [data-node="d-top"] [data-part="link"]');
  await expect.poll(async () => (await read(page)).opened.length, 'activating the document row opens its document').toBe(1);
  const rec = (await read(page)).opened[0];
  expect(rec.id).toBe('d-top');
  expect(rec.href, 'the document it opens is the href it carries').toBe('/docs/top');
});

test('document-browser prop dataSource is queried with the folder in its filters, and the previous folder tiles are never relabelled @document-browser', async ({ page }) => {
  await open(page, DEFAULT);
  await boot(page, DEFAULT.id, { nodes: TWO, dataSource: 'rows' });
  await expect.poll(async () => (await read(page)).queries.length, 'the pane issues a fetch for the folder it is bound to').toBeGreaterThan(0);
  const first = (await read(page)).queries[0] as any;
  expect(first.filters.find((f: any) => f.field === 'folder')?.value, 'the folder travels in the query filters').toBe('f-a');
  await expect.poll(() => docItems(page).count(), 'the resolved rows render as doc-items').toBe(1);
  expect(await docItems(page).first().textContent()).toContain('doc in f-a');
  await click(page, '[data-node="f-b"] [data-part="trigger"]');
  await expect.poll(async () => ((await read(page)).queries.at(-1) as any).filters.find((f: any) => f.field === 'folder')?.value, 'changing the folder issues a new query').toBe('f-b');
  await expect.poll(() => docItems(page).first().textContent()).toContain('doc in f-b');
  expect(await docItems(page).filter({ hasText: 'f-a' }).count(), 'the previous folder tiles are never shown as the new folder content').toBe(0);
});

test('document-browser prop selectionMode multiple gives every doc-item the same checkbox the tree uses @document-browser', async ({ page }) => {
  await open(page, DEFAULT);
  await boot(page, DEFAULT.id, { selectionMode: 'multiple' });
  await expect.poll(() => docItems(page).count()).toBeGreaterThan(0);
  const n = await docItems(page).count();
  const boxes = pane(page).locator('li[data-part="item"] input[data-part="control"][type="checkbox"]');
  expect(await boxes.count(), 'each doc-item renders exactly the one checkbox control').toBe(n);
  expect(await boxes.first().getAttribute('aria-label'), 'the checkbox is the row control, not a second selection model').toBeTruthy();
});

test('document-browser prop onOpenDocument unset renders a doc-item as plain text with no open control @document-browser', async ({ page }) => {
  await open(page, DEFAULT);
  await boot(page, DEFAULT.id, { onOpenDocument: 'none' });
  await expect.poll(() => docItems(page).count()).toBeGreaterThan(0);
  expect(await docItems(page).first().evaluate((el) => el.tagName), 'without an open act a doc-item is plain text').toBe('SPAN');
  expect(await pane(page).locator('[data-part="doc-item"][href]').count(), 'no control that opens a document is in the DOM').toBe(0);
  expect(await stateOf(page)).toContain('read-only');
});

// ── keyboard — key by key ─────────────────────────────────────────────────────────────────────────────

test('document-browser keyboard Tab moves through the tree rows and then the pane doc-items @document-browser', async ({ page }) => {
  await open(page, DEFAULT);
  await railControl(page, 'f-contracts').focus();
  const seen: (Awaited<ReturnType<typeof active>>)[] = [];
  for (let i = 0; i < 12; i += 1) { await page.keyboard.press('Tab'); seen.push(await active(page)); }
  const second = seen.findIndex((s) => s?.node === 'f-invoices');
  const firstDoc = seen.findIndex((s) => s?.part === 'doc-item');
  expect(second, 'Tab moves through the tree rows').toBeGreaterThanOrEqual(0);
  expect(firstDoc, 'and then on to the pane doc-items').toBeGreaterThan(second);
});

test('document-browser keyboard Enter toggles the focused folder and opens the focused doc-item @document-browser', async ({ page }) => {
  await open(page, DEFAULT);
  const folder = railControl(page, 'f-contracts');
  await expect(folder).toHaveAttribute('aria-expanded', 'false');
  await folder.focus();
  await page.keyboard.press('Enter');
  await expect.poll(() => folder.getAttribute('aria-expanded'), 'Enter toggles the focused folder').toBe('true');
  await boot(page, DEFAULT.id, {});
  await expect.poll(() => docItems(page).count()).toBeGreaterThan(0);
  await docItems(page).first().focus();
  await page.keyboard.press('Enter');
  await expect.poll(async () => (await read(page)).opened.length, 'Enter opens the focused doc-item').toBe(1);
});

test('document-browser keyboard Space opens the focused doc-item @document-browser', async ({ page }) => {
  await open(page, DEFAULT);
  await boot(page, DEFAULT.id, {});
  await expect.poll(() => docItems(page).count()).toBeGreaterThan(0);
  await docItems(page).first().focus();
  await page.keyboard.press('Space');
  await expect.poll(async () => (await read(page)).opened.length, 'Space opens the focused doc-item').toBe(1);
});

test('document-browser keyboard Backspace moves up one folder when the pane has focus @document-browser', async ({ page }) => {
  await open(page, DEFAULT);
  await click(page, '[data-node="f-contracts"] [data-part="trigger"]');
  await expect(railRow(page, 'f-2026')).toHaveCount(1);
  await click(page, '[data-node="f-2026"] [data-part="trigger"]');
  await expect.poll(() => ariaOf(page), 'the pane is bound to the child folder').toContain('2026');
  await pane(page).focus();
  await page.keyboard.press('Backspace');
  await expect.poll(() => ariaOf(page), 'Backspace walks exactly one level up').not.toContain('2026');
});

// ── focus — entry and return, where the contract declares them ───────────────────────────────────────

test('document-browser focus enters at the pane first doc-item, or the bound folder row when the pane is empty @document-browser', async ({ page }) => {
  await open(page, DEFAULT);
  await expect.poll(async () => (await active(page))?.part, 'focus enters at the pane first doc-item').toBe('doc-item');
  expect((await active(page))?.doc).toBe('d1');
  await open(page, EMPTY);
  await expect.poll(async () => (await active(page))?.node, 'an empty pane hands focus to the row of the folder it is showing').toBe('f-contracts');
});

test('document-browser focus returns to the doc-item that was last opened @document-browser', async ({ page }) => {
  await open(page, DEFAULT);
  await boot(page, DEFAULT.id, {});
  await expect.poll(() => docItems(page).count()).toBeGreaterThan(0);
  await docItems(page).first().evaluate((el) => (el as HTMLElement).click());
  await expect.poll(async () => (await read(page)).opened.length).toBe(1);
  await click(page, '[data-node="f-contracts"] [data-part="trigger"]');
  await expect(railRow(page, 'f-2026')).toHaveCount(1);
  await click(page, '[data-node="f-2026"] [data-part="trigger"]');
  await expect.poll(() => ariaOf(page)).toContain('2026');
  await pane(page).focus();
  await page.keyboard.press('Backspace');
  await expect.poll(() => ariaOf(page)).not.toContain('2026');
  await expect.poll(async () => (await active(page))?.doc, 'focus returns to the document last opened in the folder').toBe('d1');
});

// ── states — each declared state's visible difference ────────────────────────────────────────────────

test('document-browser state loading paints the reserved rows and exposes the wait @document-browser', async ({ page }) => {
  await open(page, LOADING);
  await expect.poll(() => stateOf(page), 'an in-flight pane is loading').toContain('loading');
  expect(await pane(page).locator('[data-part="skeleton"]').count(), 'the skeleton reserves the rows it will draw').toBe(4);
  expect(await docItems(page).count(), 'no row is shown while loading').toBe(0);
  expect(await root(page).getAttribute('aria-busy'), 'the wait is exposed to assistive tech').toBe('true');
});

test('document-browser state empty paints the empty message in the pane @document-browser', async ({ page }) => {
  await open(page, EMPTY);
  await expect.poll(() => stateOf(page), 'a folder with no documents is empty').toContain('empty');
  const empty = pane(page).locator('[data-part="empty"]').first();
  expect(await empty.isVisible(), 'the empty body is painted').toBe(true);
  expect(await empty.textContent()).toContain('No documents');
  expect(await docItems(page).count()).toBe(0);
});

test('document-browser state error paints the failure and its recovery control @document-browser', async ({ page }) => {
  await open(page, ERROR);
  await expect.poll(() => stateOf(page), 'a failed fetch is the error state').toContain('error');
  const err = pane(page).locator('[data-part="error"]').first();
  expect(await err.isVisible(), 'the failure body is painted').toBe(true);
  expect(await err.textContent()).toContain('Could not load documents.');
  expect(await err.locator('[data-part="control"]').count(), 'the recovery control sits beside the failure').toBeGreaterThan(0);
});

test('document-browser state selected fills the row that was opened @document-browser', async ({ page }) => {
  await open(page, DEFAULT);
  await boot(page, DEFAULT.id, {});
  await expect.poll(() => docItems(page).count()).toBeGreaterThan(0);
  const tile = docItems(page).first();
  const rest = await tile.evaluate((el) => getComputedStyle(el).backgroundColor);
  await tile.evaluate((el) => (el as HTMLElement).click());
  await expect.poll(() => stateOf(page), 'opening a row is a selection').toContain('selected');
  expect(await tile.getAttribute('aria-current'), 'the opened row announces itself current').toBe('true');
  await expect.poll(() => tile.evaluate((el) => getComputedStyle(el).backgroundColor), 'the opened row paints a fill the resting row does not').not.toBe(rest);
});

test('document-browser state current marks the bound folder as the tree current row @document-browser', async ({ page }) => {
  await open(page, DEFAULT);
  await expect.poll(() => stateOf(page), 'the pane is bound to a folder').toContain('current');
  const row = railControl(page, 'f-contracts');
  expect(await row.getAttribute('aria-current'), 'the bound folder is the tree current row').toBe('page');
  expect(parseFloat(await row.evaluate((el) => getComputedStyle(el).fontWeight)), 'the current row is weighted, not only marked').toBeGreaterThan(400);
});

test('document-browser state disabled dims a blocked doc-item and makes it inert @document-browser', async ({ page }) => {
  await open(page, DISABLED);
  await expect.poll(() => stateOf(page), 'a folder holding a blocked document says so').toContain('disabled');
  const blocked = pane(page).locator('[data-part="doc-item"][aria-disabled="true"]');
  await expect(blocked).toHaveCount(1);
  expect(await blocked.evaluate((el) => parseFloat(getComputedStyle(el).opacity)), 'the blocked row is dimmed against its siblings').toBeLessThan(1);
  expect(await blocked.evaluate((el) => getComputedStyle(el).pointerEvents), 'the blocked row is inert to the pointer').toBe('none');
});

test('document-browser state read-only renders a doc-item as plain text with no link @document-browser', async ({ page }) => {
  await open(page, READONLY);
  await expect.poll(() => stateOf(page), 'a browser that cannot open anything is read-only').toContain('read-only');
  await expect.poll(() => docItems(page).count()).toBeGreaterThan(0);
  expect(await docItems(page).first().evaluate((el) => el.tagName), 'a doc-item is plain text').toBe('SPAN');
  expect(await pane(page).locator('[data-part="doc-item"][href]').count()).toBe(0);
});

test('document-browser state stale clears the previous folder rows while the new fetch is in flight @document-browser', async ({ page }) => {
  await open(page, DEFAULT);
  await boot(page, DEFAULT.id, { nodes: TWO, dataSource: 'rows-never-second' });
  await expect.poll(() => docItems(page).count(), 'the first folder settles with its rows').toBe(1);
  await click(page, '[data-node="f-b"] [data-part="trigger"]');
  await expect.poll(() => stateOf(page), 'a pane whose folder moved under it is stale').toContain('stale');
  expect(await docItems(page).count(), 'the previous folder rows are dropped, never relabelled as the new content').toBe(0);
});

test('document-browser state filtered shows the pane own Clear filters act @document-browser', async ({ page }) => {
  await open(page, DEFAULT);
  await boot(page, DEFAULT.id, { nodes: VIEW, dataSource: 'rows' });
  await expect.poll(() => stateOf(page), 'a pane bound to a saved view is filtered').toContain('filtered');
  const clear = pane(page).locator('[data-part="toolbar"] [data-part="control"]').filter({ hasText: 'Clear filters' });
  await expect(clear).toHaveCount(1);
  expect(await clear.isVisible(), 'the pane offers to clear the view').toBe(true);
  await clear.evaluate((el) => (el as HTMLElement).click());
  await expect.poll(() => stateOf(page), 'clearing the view settles the filtered state').not.toContain('filtered');
});

test('document-browser state expanded opens a folder and lists its children @document-browser', async ({ page }) => {
  await open(page, DEFAULT);
  await expect.poll(() => stateOf(page), 'a tree nobody has opened is collapsed').toContain('collapsed');
  const before = await railItems(page).count();
  await click(page, '[data-node="f-contracts"] [data-part="trigger"]');
  await expect.poll(() => stateOf(page), 'an opened folder is the expanded state').toContain('expanded');
  expect(await railItems(page).count(), 'the child rows join the rail').toBeGreaterThan(before);
});

test('document-browser state collapsed lists only the top-level folders @document-browser', async ({ page }) => {
  await open(page, COLLAPSED);
  await expect.poll(() => stateOf(page), 'a tree nobody has opened is collapsed').toContain('collapsed');
  expect(await stateOf(page)).not.toContain('expanded');
  expect(await railItems(page).count(), 'only the top-level folders are listed').toBe(2);
});

// ── stress fixtures that apply ───────────────────────────────────────────────────────────────────────

test('document-browser stress nodes a one-folder tree lists one top-level row @document-browser', async ({ page }) => {
  await open(page, DEFAULT);
  await boot(page, DEFAULT.id, { nodes: (stressArgs as any).nodes.nodes as unknown[] });
  await expect.poll(() => railItems(page).count(), 'the one-node stress tree renders one visible row').toBe(1);
});

test('document-browser stress long-text, emoji, diacritics and rtl render in the tree labels @document-browser', async ({ page }) => {
  await open(page, DEFAULT);
  const cases: Array<[string, string]> = [
    ['long-text', 'considerably longer'],
    ['emoji', '✅'],
    ['diacritics', 'Ação'],
    ['rtl', 'اتجاه'],
  ];
  for (const [kind, expected] of cases) {
    await boot(page, DEFAULT.id, { nodes: (stressArgs as any)[kind].nodes });
    await expect.poll(() => railRow(page, 'f-contracts').locator('[data-part="label"]').first().textContent(), `the ${kind} label renders`).toContain(expected);
  }
});
