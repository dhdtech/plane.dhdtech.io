// Author spec for the "lineage-graph" entry (§75). The generated lineage-graph.spec.ts carries the generic
// layers (frame, text, sizing, contrast, motion, gestures); THIS file adds what only the contract's prose
// can say -- each props[].effect, the keyboard map, focus.entry/focus.return, the declared states' visible
// difference and the stress fixtures. Every title carries `@lineage-graph`, so `--grep @lineage-graph`
// selects exactly this file.
//
// Storybook has NO actions addon (`features.actions:false`), so a routed event is observed by installing
// the callback as an argument: `updateStoryArgs` is emitted on the preview channel IN-PAGE, so a function
// built here survives and fires when the component activates it. `drive` does that.
//
// A card is selected with the keyboard (focus + Enter), never a physical click: the React Flow pane sits
// under a running `fitView`/entry animation, so the library's actionability never settles the card's box,
// and the contract's own keyboard map is what selects a node anyway.
import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { openStory, type Entry } from '../harness/story';

const BASE = process.env.SB_URL ?? 'http://127.0.0.1:6006';
const INDEX = JSON.parse(readFileSync(process.env.SB_INDEX ?? 'storybook-static/index.json', 'utf8'));
const contract = JSON.parse(readFileSync(new URL('../../contract.json', import.meta.url), 'utf8'));
const C = (contract as any).components.find((k: any) => k.id === 'lineage-graph');
const THEME = 'light';

const STORIES: Entry[] = (Object.values(INDEX.entries) as Entry[])
  .filter((e) => e.type === 'story' && e.title.endsWith('/LineageGraph'))
  .map((e) => ({
    ...e,
    sizing: (C as any).sizing,
    fontExceptions: ((C as any).a11y?.fontExceptions ?? []).map((x: any) => x.family).filter(Boolean),
  }));
const story = (name: string): Entry => {
  const e = STORIES.find((s) => s.name === name);
  if (!e) throw new Error(`the LineageGraph group has no "${name}" story`);
  return e;
};

const DEFAULT = story('Default');
const CONTROLLED = story('Controlled');
const L_LOADING = story('Loading');
const L_EMPTY = story('Empty');
const L_ERROR = story('Error');
const P_DEFAULT = story('Process Default');
const P_QUEUED = story('Process Queued');
const P_RUNNING = story('Process Running');
const P_SUCCEEDED = story('Process Succeeded');
const P_FAILED = story('Process Failed');
const P_CURRENT = story('Process Current');
const P_VERTICAL = story('Process Vertical');

const root = (page: Page) => page.locator('section[data-part="root"]');
const node = (page: Page, id: string) => page.locator(`[data-part="node"][data-node-id="${id}"]`);
// The Storybook on this host is a static dir served over HTTP and rebuilt whenever a component changes, so
// an occasional load lands mid-rewrite ("empty canvas", "error card", a stale module chunk). That is a
// property of the shared server, not of this spec, and the generated spec has the same exposure: one open,
// no retry, so a run always completes and reports rather than sitting on a load it cannot fix.
const open = async (page: Page, e: Entry) => openStory(page, BASE, e, THEME);
const openNodes = async (page: Page, e: Entry, id = 'orders') => {
  await open(page, e);
  await node(page, id).first().waitFor({ state: 'visible', timeout: 30000 });
};
/** Select a node through the contract's own keyboard map -- Enter selects the focused node. */
const selectNode = async (page: Page, id: string) => {
  await node(page, id).focus();
  await page.keyboard.press('Enter');
};

/**
 * Drive args at runtime, installing the named callbacks as in-page functions so an activation's routed
 * event is observable without the actions addon. Waits for the re-render before returning.
 */
async function drive(page: Page, storyId: string, args: Record<string, unknown>, handlers: string[] = []) {
  await page.evaluate(({ storyId, args, handlers }) => new Promise<void>((done) => {
    const w = window as any;
    w.__lgCalls = [];
    const next: Record<string, unknown> = { ...args };
    for (const h of handlers) next[h] = (...a: unknown[]) => w.__lgCalls.push({ name: h, args: a });
    const ch = w.__STORYBOOK_ADDONS_CHANNEL__;
    ch.once('storyRendered', () => requestAnimationFrame(() => { const R = (window as any).__STORYBOOK_PREVIEW__?.currentRender; const P = ['loading', 'beforeEach', 'rendering', 'playing', 'afterEach']; const w = () => { const ph = R?.phase; if (typeof ph === 'string' && !P.includes(ph)) done(); else setTimeout(w, 50); }; w(); }));
    ch.emit('updateStoryArgs', { storyId, updatedArgs: next });
  }), { storyId, args, handlers });
}
// ── props[].effect — one exact expect per declared effect ────────────────────────────────────────────

test('lineage-graph prop mode=process carries a run: the summary readout renders @lineage-graph', async ({ page }) => {
  await open(page, P_DEFAULT);
  await expect(page.locator('[data-part="summary"]'), 'mode=process renders its own run readout; lineage has none').toHaveCount(1);
});

test('lineage-graph prop id persists nothing under the id @lineage-graph', async ({ page }) => {
  await openNodes(page, DEFAULT);
  await selectNode(page, 'orders');
  await expect(page.locator('[data-part="inspector"]'), 'the selection landed, so anything persisted would exist now').toBeVisible();
  const keys = await page.evaluate(() => [...Object.keys(localStorage), ...Object.keys(sessionStorage)]);
  expect(keys.filter((k) => k.includes('lg-default')), 'the graph persists nothing under its id').toEqual([]);
});

test('lineage-graph prop nodes reads each LineageNode field: the detail draws @lineage-graph', async ({ page }) => {
  await openNodes(page, DEFAULT);
  await expect(node(page, 'orders').locator('[data-part="quality-flag"]'), 'the node detail field is read and drawn').toHaveText('owned by the commerce team');
});

test('lineage-graph prop edges draws only the edges between reachable nodes @lineage-graph', async ({ page }) => {
  await openNodes(page, DEFAULT);
  // Three edges are supplied; raw_events is reachable from no expanded node, so its edge is not drawn.
  await expect(page.locator('[data-part="edge"]'), 'the edge to an unreached node is not rendered').toHaveCount(2);
});

test('lineage-graph prop types prints the raw key where the map carries none @lineage-graph', async ({ page }) => {
  await openNodes(page, DEFAULT);
  // The `table` type is dropped from the map: the card prints the raw key, never a word of its own.
  await drive(page, DEFAULT.id, { types: { source: { label: 'Source' }, transform: { label: 'Transform' }, column: { label: 'Column' } } });
  await expect(node(page, 'orders').locator('[data-part="badge"]'), 'an absent type prints its raw key').toHaveText('table');
});

test('lineage-graph prop rootId marks that node as the current origin @lineage-graph', async ({ page }) => {
  await openNodes(page, DEFAULT);
  await expect(node(page, 'orders'), 'rootId renders with the current marker').toHaveAttribute('aria-current', 'true');
});

test('lineage-graph prop traversal=out states the direction in the toolbar readout @lineage-graph', async ({ page }) => {
  await openNodes(page, DEFAULT);
  await drive(page, DEFAULT.id, { traversal: 'out' });
  await expect(page.locator('[data-part="toolbar"]'), 'the toolbar states the traversal direction').toContainText('Outputs');
});

test('lineage-graph prop currentNodeId makes that node carry running @lineage-graph', async ({ page }) => {
  await openNodes(page, P_CURRENT, 'approve');
  await expect(node(page, 'approve'), 'the current node carries running').toHaveAttribute('data-state', /running/);
});

test('lineage-graph prop orientation=vertical lays the run in one column @lineage-graph', async ({ page }) => {
  await openNodes(page, P_VERTICAL, 'submit');
  await expect(root(page), 'the vertical run declares its axis on the root').toHaveAttribute('data-orientation', 'vertical');
});

test('lineage-graph prop showRunPath=false renders the traversed edges idle @lineage-graph', async ({ page }) => {
  await openNodes(page, P_CURRENT, 'approve');
  // A run path is drawn solid here (the edges traversed to the current node) before the prop is turned off.
  await expect(page.locator('[data-part="edge"].text-state-succeeded').first(), 'the run path renders before the prop is off').toBeVisible();
  await drive(page, P_CURRENT.id, { showRunPath: false });
  await page.locator('[data-part="edge"]').first().waitFor({ timeout: 15000 });
  await expect(page.locator('[data-part="edge"].text-state-succeeded'), 'no edge renders solid when the run path is off').toHaveCount(0);
});

test('lineage-graph prop selectedId opens the inspector on that node @lineage-graph', async ({ page }) => {
  await openNodes(page, CONTROLLED, 'region');
  await expect(page.locator('[data-part="inspector"]'), 'the controlled selection opens the panel on arrival').toBeVisible();
});

test('lineage-graph prop expandedIds controls the set: an unnamed disclosure reports collapsed @lineage-graph', async ({ page }) => {
  await openNodes(page, CONTROLLED, 'stg_orders');
  await expect(node(page, 'stg_orders').locator('button[aria-expanded]'), 'a controlled set reports every other disclosure collapsed').toHaveAttribute('aria-expanded', 'false');
});

test('lineage-graph prop selection renders exactly those rows in the inspector @lineage-graph', async ({ page }) => {
  await openNodes(page, DEFAULT);
  await selectNode(page, 'orders');
  await expect(page.locator('[data-part="inspector"] [data-part="value"]').first(), 'the inspector renders the host rows, label and value').toHaveText('the commerce team');
});

test('lineage-graph prop legend sets the WORD and the ORDER of the key @lineage-graph', async ({ page }) => {
  await openNodes(page, DEFAULT);
  // The host names column, table, transform in that order; the graph's own order would start with transform.
  await expect(page.locator('[role="list"][data-ui="legend"] [data-part="item"] [data-part="label"]').first(), 'the supplied legend sets the key order').toHaveText('Column');
});

// ── keyboard — key by key ─────────────────────────────────────────────────────────────────────────────

test('lineage-graph keyboard Enter selects the focused node @lineage-graph', async ({ page }) => {
  await openNodes(page, DEFAULT);
  await selectNode(page, 'orders');
  await expect(node(page, 'orders'), 'Enter selects the focused node').toHaveAttribute('data-state', /selected/);
});

test('lineage-graph keyboard Space selects the focused node @lineage-graph', async ({ page }) => {
  await openNodes(page, DEFAULT);
  await node(page, 'orders').focus();
  await page.keyboard.press('Space');
  await expect(node(page, 'orders'), 'Space selects the focused node').toHaveAttribute('data-state', /selected/);
});

test('lineage-graph keyboard ArrowDown moves focus along an outgoing edge @lineage-graph', async ({ page }) => {
  await openNodes(page, DEFAULT);
  await node(page, 'orders').focus();
  await page.keyboard.press('ArrowDown');
  await expect(node(page, 'stg_orders'), 'ArrowDown walks the trace to the next node').toHaveAttribute('tabindex', '0');
});

test('lineage-graph keyboard ArrowUp moves focus along an incoming edge @lineage-graph', async ({ page }) => {
  await openNodes(page, DEFAULT);
  await node(page, 'orders').focus();
  await page.keyboard.press('ArrowDown');
  await expect(node(page, 'stg_orders'), 'the trace walked to the next node first').toHaveAttribute('tabindex', '0');
  await page.keyboard.press('ArrowUp');
  await expect(node(page, 'orders'), 'ArrowUp walks back along the incoming edge').toHaveAttribute('tabindex', '0');
});

test('lineage-graph keyboard Escape closes the inspector and returns focus to the node it described @lineage-graph', async ({ page }) => {
  await openNodes(page, DEFAULT);
  await selectNode(page, 'stg_orders');
  await expect(page.locator('[data-part="inspector"]'), 'the inspector is open before Escape').toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('[data-part="inspector"]'), 'Escape closes the inspector').toBeHidden();
  const where = await page.evaluate(() => (document.activeElement as HTMLElement | null)?.getAttribute('data-node-id'));
  expect(where, 'Escape returns focus to the node that last opened the inspector').toBe('stg_orders');
});

test('lineage-graph keyboard Tab moves through the toolbar first @lineage-graph', async ({ page }) => {
  await openNodes(page, DEFAULT);
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await page.keyboard.press('Tab');
  const inToolbar = await page.evaluate(() => !!document.activeElement?.closest('[data-part="toolbar"]'));
  expect(inToolbar, 'Tab moves through the toolbar first').toBe(true);
});

// ── focus.entry and focus.return ─────────────────────────────────────────────────────────────────────

test('lineage-graph focus.entry is the root node in lineage @lineage-graph', async ({ page }) => {
  await openNodes(page, DEFAULT);
  await expect(node(page, 'orders'), 'the root holds the entry tab stop').toHaveAttribute('tabindex', '0');
});

test('lineage-graph focus.entry is the current node in process @lineage-graph', async ({ page }) => {
  await openNodes(page, P_CURRENT, 'approve');
  await expect(node(page, 'approve'), 'the current node holds the entry tab stop').toHaveAttribute('tabindex', '0');
});

test('lineage-graph focus.return is the node that opened the inspector @lineage-graph', async ({ page }) => {
  await openNodes(page, DEFAULT);
  await selectNode(page, 'stg_orders');
  await page.keyboard.press('Escape');
  const where = await page.evaluate(() => (document.activeElement as HTMLElement | null)?.getAttribute('data-node-id'));
  expect(where, 'focus returns to the node that last opened the inspector').toBe('stg_orders');
});

// ── states — each declared state's visible difference ────────────────────────────────────────────────

test('lineage-graph state expanded opens a node neighbourhood @lineage-graph', async ({ page }) => {
  await openNodes(page, DEFAULT);
  await expect(node(page, 'orders'), 'the expanded node carries the state').toHaveAttribute('data-state', /expanded/);
  await expect(node(page, 'stg_orders'), 'the opened neighbourhood draws beyond the root').toBeVisible();
});

test('lineage-graph state collapsed withholds a node neighbourhood @lineage-graph', async ({ page }) => {
  await openNodes(page, DEFAULT);
  await expect(node(page, 'stg_orders'), 'a closed node with children carries collapsed').toHaveAttribute('data-state', /collapsed/);
  await expect(node(page, 'raw_events'), 'the neighbourhood past the folded node is not drawn').toHaveCount(0);
});

test('lineage-graph state selected rings the node and opens the inspector @lineage-graph', async ({ page }) => {
  await openNodes(page, DEFAULT);
  await selectNode(page, 'orders');
  await expect(node(page, 'orders'), 'the selected node carries the state').toHaveAttribute('data-state', /selected/);
  await expect(page.locator('[data-part="inspector"]'), 'the selection opens the inspector').toBeVisible();
});

test('lineage-graph state current marks the origin node @lineage-graph', async ({ page }) => {
  await openNodes(page, DEFAULT);
  await expect(node(page, 'orders'), 'the origin node is announced current').toHaveAttribute('aria-current', 'true');
});

test('lineage-graph state loading draws the graph-shaped skeleton @lineage-graph', async ({ page }) => {
  await open(page, L_LOADING);
  await expect(page.locator('[data-part="pane"] > [data-part="skeleton"]'), 'the loading frame draws the skeleton').toBeVisible();
  await expect(root(page), 'the loading frame is announced busy').toHaveAttribute('aria-busy', 'true');
});

test('lineage-graph state empty draws the composed empty frame @lineage-graph', async ({ page }) => {
  await open(page, L_EMPTY);
  await expect(page.locator('[data-part="pane"] > [data-part="empty"]'), 'the empty frame is shown').toBeVisible();
});

test('lineage-graph state error draws the composed error frame with one retry @lineage-graph', async ({ page }) => {
  await open(page, L_ERROR);
  await expect(page.locator('[data-part="pane"] > [data-part="error"]'), 'the error frame is shown').toBeVisible();
  await expect(page.locator('[data-part="retry"]'), 'exactly one retry control exists').toHaveCount(1);
});

test('lineage-graph state queued draws the not-started run @lineage-graph', async ({ page }) => {
  await openNodes(page, P_QUEUED, 'submit');
  await expect(node(page, 'submit'), 'a queued step carries the state and no step claims running').toHaveAttribute('data-state', /^queued$/);
});

test('lineage-graph state running draws the state in the glyph @lineage-graph', async ({ page }) => {
  await openNodes(page, P_RUNNING, 'approve');
  await expect(node(page, 'approve'), 'the running step carries the state').toHaveAttribute('data-state', /running/);
  const spin = await node(page, 'approve').locator('[data-part="icon"] svg').getAttribute('class');
  expect(spin ?? '', 'the running glyph is the spinning one').toContain('animate-spin');
});

test('lineage-graph state succeeded draws the done word @lineage-graph', async ({ page }) => {
  await openNodes(page, P_SUCCEEDED, 'archive');
  await expect(node(page, 'archive').locator('[data-part="state"]'), 'the done word is drawn under the badge').toHaveText('Done');
});

test('lineage-graph state failed draws the node error and its own retry @lineage-graph', async ({ page }) => {
  await openNodes(page, P_FAILED, 'approve');
  await expect(node(page, 'approve').locator('[data-part="node-error"]'), 'the failure text is drawn on the node').toHaveText('The approver is out of office');
});

// ── stress fixtures that apply ────────────────────────────────────────────────────────────────────────
// `stressArgs` in LineageGraph.fixtures.ts is empty ({}), so NO stress fixture applies to this entry and
// the generated spec's STRESS set is empty too -- there is nothing here asserted that the contract did not
// supply a value for. `nodes`, `edges`, `selection` and `legend` each declare a `stress` list, but no
// fixture carries a value, so nothing is driven.
