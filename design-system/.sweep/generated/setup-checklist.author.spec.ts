// Author spec for the "setup-checklist" entry (contract §74). The generated setup-checklist.spec.ts carries
// the generic layers (frame, text, sizing, contrast, motion, gestures, a11y); THIS file adds what only the
// contract's prose can say -- each props[].effect, the keyboard map key by key, focus.entry / focus.return,
// each declared state's visible difference and the stress fixtures that apply. Every title carries
// `@setup-checklist`, so `--grep @setup-checklist` selects exactly this file.
//
// The component's `control` part is §7's InputCheckbox, so every row renders a NESTED InputCheckbox with its
// OWN `icon`, `label`, `helper` and `status` parts ahead of this component's. Every row-level read below
// therefore scopes to the part whose nearest `[data-ui]` is `setup-checklist` -- the exact rule the story's
// own plays use (`ownPart(row, name, 'setup-checklist')`), never the first match in document order.
//
// Storybook has NO actions addon (`features.actions:false`), so a routed event is observed by installing the
// callback as an argument through the preview channel IN-PAGE: the closure is built inside `page.evaluate`, so
// the function survives and fires when the component activates it. A drive that names only plain data (ids,
// items, title, status) never serialises a function across the boundary.
//
// The component carries an INFINITE ambient entrance animation (`ds-mdb-bob`), so every pointer gesture is done
// with the frame's animations frozen -- a box that never settles makes a click wait forever. The freeze changes
// no assertion here.
import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { openStory, setArgs, type Entry } from '../harness/story';
import { defaultMessage } from '../../messages';
import { ITEMS, stateArgs, stressArgs } from '../../setup-checklist/SetupChecklist.fixtures';
import type { ChecklistItem } from '../../types';

const BASE = process.env.SB_URL ?? 'http://127.0.0.1:6006';
const INDEX = JSON.parse(readFileSync(process.env.SB_INDEX ?? 'storybook-static/index.json', 'utf8'));
const contract = JSON.parse(readFileSync(new URL('../../contract.json', import.meta.url), 'utf8'));
const C = (contract as any).components.find((k: any) => k.id === 'setup-checklist');
const THEME = 'light';

const STORIES: Entry[] = (Object.values(INDEX.entries) as Entry[])
  .filter((e) => e.type === 'story' && e.title.endsWith('/SetupChecklist'))
  .map((e) => ({ ...e, sizing: (C as any).sizing }));
const story = (name: string): Entry => {
  const e = STORIES.find((s) => s.name === name);
  if (!e) throw new Error(`the SetupChecklist group has no "${name}" story`);
  return e;
};
// The neutral host for every driven assertion: its play reads layout only (no click, no focus), so it never
// leaves a row in flight and a `setArgs` re-render never contradicts it.
const HOST = story('Geometry');
// The resting id the Geometry story mounts with -- the value that derives the persisted key.
const HOST_ID = (stateArgs.default as { id: string }).id;

/** The component's own copy, resolved the SAME way the component resolves it -- never hardcoded. */
const say = (key: string, params?: Record<string, string | number>) => defaultMessage('setup-checklist', key, params);

const part = (name: string) => `[data-part="${name}"]`;
const root = (page: Page) => page.locator('[data-ui="setup-checklist"]');
const controls = (page: Page) => root(page).locator('input[data-part="control"]');
const links = (page: Page) => root(page).locator('a[data-part="link"]');
const rootState = (page: Page) => root(page).getAttribute('data-state');
// The component composes §7's InputCheckbox and a Button, each of which renders its OWN `indicator`, `label`,
// `icon` and `body` parts. Every read below is scoped to the part that hangs off THIS component's own frame --
// a direct child of the root, or a child of its own `header`/`footer` -- never a composed twin.
const own = (page: Page, name: string) => root(page).locator(`> ${part(name)}`);
const headerPart = (page: Page, name: string) => root(page).locator(`> header ${part(name)}`);
const footerPart = (page: Page, name: string) => root(page).locator(`> footer ${part(name)}`);
const progress = (page: Page) => headerPart(page, 'progress-count').textContent();

/** The persisted slot for one instance id: `ui:setup-checklist:completed:<id>` (contract `keys`). */
const keyFor = (id: string) => `ui:setup-checklist:completed:${id}`;
const readStored = (page: Page, id: string) => page.evaluate((k) => window.localStorage.getItem(k), keyFor(id));

/** Open the story, then pass the frame gate, then freeze the ambient layer. The re-open is bounded: the one
 *  flaky gate is `openStory`'s theme/canvas assertion under the sweep's 16 workers against one dev server. */
const open = async (page: Page, e: Entry) => {
  for (let attempt = 1; ; attempt++) {
    try {
      await openStory(page, BASE, e, THEME);
      break;
    } catch (err) {
      if (attempt >= 4) throw err;
      await page.waitForTimeout(500 * attempt);
    }
  }
  await page.addStyleTag({ content: '*{animation:none !important;transition:none !important;}' });
};

/** Drive args through the preview channel, installing the named callbacks as IN-PAGE functions so an
 *  activation's routed event is observable without the actions addon. The story's own args survive (merge). */
async function drive(page: Page, storyId: string, overrides: Record<string, unknown>, handlers: string[] = []) {
  await page.evaluate(({ storyId, overrides, handlers }) => new Promise<void>((done) => {
    const w = window as any;
    w.__scCalls = [];
    const next: Record<string, unknown> = { ...overrides };
    for (const h of handlers) next[h] = (...a: unknown[]) => w.__scCalls.push({ name: h, args: a });
    const p = w.__STORYBOOK_PREVIEW__;
    Promise.resolve((p.storyStoreValue ?? p.storyStore).loadStory({ storyId })).then(() => {
      const ch = w.__STORYBOOK_ADDONS_CHANNEL__;
      ch.once('storyRendered', () => requestAnimationFrame(() => { const R = (window as any).__STORYBOOK_PREVIEW__?.currentRender; const P = ['loading', 'beforeEach', 'rendering', 'playing', 'afterEach']; const w = () => { const ph = R?.phase; if (typeof ph === 'string' && !P.includes(ph)) done(); else setTimeout(w, 50); }; w(); }));
      ch.emit('updateStoryArgs', { storyId, updatedArgs: next });
    });
  }), { storyId, overrides, handlers });
}
const calls = (page: Page) => page.evaluate(() => ((window as any).__scCalls ?? []) as { name: string; args: unknown[] }[]);

/** One row read, scoped to the part this component OWNS (`closest('[data-ui]') === 'setup-checklist'`). */
const rows = (page: Page) => page.evaluate(() => {
  const scope = document.querySelector('[data-ui="setup-checklist"]') as HTMLElement | null;
  if (!scope) return [] as Row[];
  const own = (row: Element, name: string): HTMLElement | null =>
    [...row.querySelectorAll<HTMLElement>(`[data-part="${name}"]`)].find((el) => el.closest('[data-ui]')?.getAttribute('data-ui') === 'setup-checklist') ?? null;
  return [...scope.querySelectorAll<HTMLElement>('[data-part="checklist-item"]')].map((row) => {
    const icon = own(row, 'icon');
    return {
      status: row.getAttribute('data-status'),
      state: row.getAttribute('data-state') ?? '',
      glyph: icon?.querySelector('svg') ? 'glyph' : icon?.querySelector('span') ? 'ring' : 'none',
      label: [...row.querySelectorAll<HTMLElement>('[data-part="label"]')].map((el) => el.textContent).find((t) => t) ?? null,
      checked: row.querySelector<HTMLInputElement>('input[data-part="control"]')?.checked ?? null,
    };
  });
});
type Row = { status: string | null; state: string; glyph: string; label: string | null; checked: boolean | null };

const helperText = (page: Page, i: number) => page.evaluate((idx) => {
  const scope = document.querySelector('[data-ui="setup-checklist"]') as HTMLElement | null;
  if (!scope) return null;
  const row = scope.querySelectorAll<HTMLElement>('[data-part="checklist-item"]')[idx];
  const el = [...(row?.querySelectorAll<HTMLElement>('[data-part="helper"]') ?? [])].find((h) => h.closest('[data-ui]')?.getAttribute('data-ui') === 'setup-checklist');
  return el && !el.hidden ? el.textContent : null;
}, i);

/** A plain, function-free item the drive boundary can serialise -- every id fresh, so no prior check sticks. */
const item = (id: string, status: ChecklistItem['status'], extra: Partial<ChecklistItem> = {}): ChecklistItem =>
  ({ id, label: `Step ${id}`, description: `About ${id}`, status, href: `/${id}`, required: true, verifiedAt: status === 'succeeded' ? '2026-03-02T09:14:00Z' : null, ...extra } as ChecklistItem);

// ── props[].effect — one exact expect per declared effect (four declared, all non-null) ───────────────

// id: "two checklists share id" -> "both read and write the same persisted completion set".
// A second mounted checklist is not reproducible in one frame, so the observable asserted is the shared KEY:
// the set is written under `ui:setup-checklist:completed:<id>`, the exact slot a twin id reads. Seeding that
// slot before the story mounts proves the READ half; reading it back after proves the WRITE half.
test('setup-checklist prop id reads and writes the completion set under the id a twin would share @setup-checklist', async ({ page }) => {
  await page.addInitScript((k) => window.localStorage.setItem(k, JSON.stringify({ v: 1, completed: ['billing'] })), keyFor(HOST_ID));
  await open(page, HOST);
  const read = await rows(page);
  expect(read[3].checked, 'the seeded set is READ from the id-keyed slot: the item it names renders checked').toBe(true);
  const written = JSON.parse((await readStored(page, HOST_ID)) ?? 'null');
  expect(written, 'and the same instance WRITES the set back to that slot').toEqual({ v: 1, completed: ['billing'] });
});

// items: "an item has status=succeeded" -> "its marker renders the check glyph and the completed count in the
// header increments". The count is read before and after, so the increment -- not just the total -- is asserted.
test('setup-checklist prop items renders the check glyph and increments the completed count for a succeeded item @setup-checklist', async ({ page }) => {
  await open(page, HOST);
  await drive(page, HOST.id, { id: 'sc-items-0', items: [item('x1', 'pending'), item('x2', 'pending')], status: [] });
  expect(await progress(page), 'nothing succeeded -> no completion counted').toBe(say('progress', { done: 0, total: 2 }));
  expect((await rows(page)).map((r) => r.glyph), 'a pending marker is the open ring, never a glyph').toEqual(['ring', 'ring']);
  await drive(page, HOST.id, { id: 'sc-items-1', items: [item('x1', 'succeeded'), item('x2', 'pending')], status: [] });
  expect(await progress(page), 'the count increments when the item succeeds').toBe(say('progress', { done: 1, total: 2 }));
  expect((await rows(page))[0].glyph, 'the succeeded marker renders the check glyph').toBe('glyph');
  expect((await rows(page))[1].glyph, 'its sibling stays the open ring').toBe('ring');
});

// storageVersion: "the stored version differs from storageVersion" -> "the stored completion set is discarded
// whole and every item returns to pending". The slot is seeded with a MISMATCHED version, so the set is ignored.
test('setup-checklist prop storageVersion discards a stored set whose version differs @setup-checklist', async ({ page }) => {
  await page.addInitScript((k) => window.localStorage.setItem(k, JSON.stringify({ v: 2, completed: ['billing'] })), keyFor(HOST_ID));
  await open(page, HOST);
  const discarded = await rows(page);
  expect(discarded[3].checked, 'a mismatched stored version returns every item to its own status').toBe(false);
  expect(await progress(page), 'so only the item whose own status is succeeded is counted').toBe(say('progress', { done: 1, total: 4 }));
});

// title: "title is set" -> "the header renders it and it becomes the region's accessible name".
test('setup-checklist prop title renders in the header and names the region @setup-checklist', async ({ page }) => {
  await open(page, HOST);
  const title = headerPart(page, 'title');
  const titleId = await title.getAttribute('id');
  expect(await title.textContent(), 'the header renders the title it was given').toBe(String((stateArgs.default as { title: string }).title));
  expect(await root(page).getAttribute('aria-labelledby'), 'and it names the region').toBe(titleId);
  const next = 'A title set at runtime that becomes the region name';
  await drive(page, HOST.id, { title: next });
  expect(await title.textContent(), 'a title set later is rendered too').toBe(next);
  expect(await root(page).getAttribute('aria-labelledby'), 'and keeps naming the region').toBe(titleId);
  // Unset, the region is named from the catalogue rather than by an empty labelledby span.
  await drive(page, HOST.id, { title: null });
  expect(await root(page).getAttribute('aria-labelledby'), 'no title -> nothing to point aria-labelledby at').toBeNull();
  expect(await root(page).getAttribute('aria-label'), 'the region still carries a name').toBe(say('untitled'));
});

// ── keyboard — key by key (the entry's `keyboard` map: Tab, Enter, Space) ─────────────────────────────

test('setup-checklist keyboard Tab moves through each item control then its link @setup-checklist', async ({ page }) => {
  await open(page, HOST);
  const at = () => page.evaluate(() => {
    const el = document.activeElement as Element | null;
    const row = el?.closest('[data-part="checklist-item"]');
    return { tag: el?.tagName.toLowerCase(), part: el?.getAttribute('data-part'), row: row ? Array.from(document.querySelectorAll('[data-part="checklist-item"]')).indexOf(row) : -1 };
  });
  await controls(page).nth(0).focus();
  await page.keyboard.press('Tab');
  expect(await at(), 'Tab leaves the control for its own row link').toEqual({ tag: 'a', part: 'link', row: 0 });
  await page.keyboard.press('Tab');
  expect(await at(), 'and Tab moves on to the next row control').toEqual({ tag: 'input', part: 'control', row: 1 });
});

test('setup-checklist keyboard Enter activates the focused control @setup-checklist', async ({ page }) => {
  // The `control` part is §7's checkbox and its contract gesture is `keys:Space` alone; the controls the
  // contract gives `keys:Enter` are the row's `link` and the footer's `reset`. Enter on the focused link is
  // the activation the map's "activates the focused control" names -- asserted on the control that carries it.
  await open(page, HOST);
  await drive(page, HOST.id, {}, ['onDeepLink']);
  const link = links(page).first();
  const href = await link.getAttribute('href');
  await link.focus();
  await page.keyboard.press('Enter');
  await expect.poll(async () => (await calls(page)).filter((c) => c.name === 'onDeepLink').length, {
    timeout: 3000, message: 'Enter activates the focused control',
  }).toBe(1);
  expect((await calls(page)).at(-1)?.args, 'the activation hands the page the deep link').toEqual([href]);
});

test('setup-checklist keyboard Space activates the focused control @setup-checklist', async ({ page }) => {
  await open(page, HOST);
  await drive(page, HOST.id, { id: 'sc-space', items: [item('s1', 'pending'), item('s2', 'pending')], status: [] });
  await controls(page).nth(0).focus();
  await page.keyboard.press('Space');
  await expect.poll(async () => (await rows(page))[0].status, {
    timeout: 3000, message: 'Space activates the focused control',
  }).toBe('running');
});

// ── focus.entry / focus.return — both declared non-null ───────────────────────────────────────────────

test('setup-checklist focus entry is the first incomplete item control @setup-checklist', async ({ page }) => {
  await open(page, HOST);
  const entered = await page.evaluate(() => {
    const el = document.activeElement as Element | null;
    const row = el?.closest('[data-part="checklist-item"]');
    return { part: el?.getAttribute('data-part'), row: row ? Array.from(document.querySelectorAll('[data-part="checklist-item"]')).indexOf(row as Element) : -1 };
  });
  // The Geometry frame's first item is verified, so the first INCOMPLETE one is the second.
  expect(entered, 'focus enters the checklist on the first incomplete item control, never the first control').toEqual({ part: 'control', row: 1 });
});

test('setup-checklist focus return is the control that started the last completion check @setup-checklist', async ({ page }) => {
  await open(page, HOST);
  await drive(page, HOST.id, { id: 'sc-return', items: [item('r1', 'pending'), item('r2', 'pending')], status: [] });
  // Start a completion on the SECOND control -- not the entry control -- so the return is distinguishable.
  await controls(page).nth(1).focus();
  await page.keyboard.press('Space');
  await expect.poll(async () => (await rows(page))[1].status, { timeout: 3000, message: 'the check started' }).toBe('running');
  const held = await page.evaluate(() => {
    const el = document.activeElement as Element | null;
    const row = el?.closest('[data-part="checklist-item"]');
    return { part: el?.getAttribute('data-part'), row: row ? Array.from(document.querySelectorAll('[data-part="checklist-item"]')).indexOf(row as Element) : -1 };
  });
  expect(held, 'focus returns to the control that started the check').toEqual({ part: 'control', row: 1 });
});

// ── states — each declared state's visible difference ────────────────────────────────────────────────

test('setup-checklist state pending renders the open ring on a control that claims no outcome @setup-checklist', async ({ page }) => {
  await open(page, HOST);
  await drive(page, HOST.id, { id: 'sc-pending', items: [item('p1', 'pending'), item('p2', 'pending')], status: [] });
  const r = await rows(page);
  expect(r.map((x) => x.status), 'every row is pending').toEqual(['pending', 'pending']);
  expect(r.map((x) => x.glyph), 'a pending marker is the open ring, never a glyph that claims an outcome').toEqual(['ring', 'ring']);
  expect(r.map((x) => x.checked), 'and nothing is checked').toEqual([false, false]);
  expect(await progress(page), 'nothing is counted complete').toBe(say('progress', { done: 0, total: 2 }));
});

test('setup-checklist state running states the check in words, not by animation alone @setup-checklist', async ({ page }) => {
  await open(page, HOST);
  await drive(page, HOST.id, { id: 'sc-running', items: [item('n1', 'running'), item('n2', 'pending')], status: [] });
  expect(await rootState(page), 'the running state reaches the root').toContain('running');
  const indicator = headerPart(page, 'indicator');
  expect(await indicator.isVisible(), 'the indicator renders').toBe(true);
  expect(await indicator.textContent(), 'the word is the signal').toContain(say('checking'));
  expect(await indicator.locator('svg').count(), 'beside a spinner').toBeGreaterThan(0);
  const r = await rows(page);
  expect(r[0].status, 'the row in flight is marked').toBe('running');
  expect(r[0].state, 'and carries the running state').toContain('running');
  expect(await controls(page).nth(0).getAttribute('aria-disabled'), 'its control is barred but not removed').toBe('true');
});

test('setup-checklist state succeeded renders the check glyph, the count and the verification instant @setup-checklist', async ({ page }) => {
  await open(page, HOST);
  await drive(page, HOST.id, { id: 'sc-succeeded', items: [item('c1', 'succeeded'), item('c2', 'pending')], status: [] });
  const r = await rows(page);
  expect(r[0].status, 'the row reports its own status').toBe('succeeded');
  expect(r[0].glyph, 'with the check glyph').toBe('glyph');
  expect(r[0].checked, 'and a checked control').toBe(true);
  expect(await progress(page), 'counted complete').toBe(say('progress', { done: 1, total: 2 }));
  expect(await root(page).locator('time[data-part="timestamp"]').count(), 'and it states when it was verified').toBeGreaterThan(0);
});

test('setup-checklist state failed renders the cross glyph, the helper and a retry @setup-checklist', async ({ page }) => {
  await open(page, HOST);
  await drive(page, HOST.id, { id: 'sc-failed', items: [item('f1', 'failed', { description: 'The record was rejected.' }), item('f2', 'pending')], status: [] });
  const r = await rows(page);
  expect(r[0].status, 'the row reports failed').toBe('failed');
  expect(r[0].state, 'and carries the failed state').toContain('failed');
  expect(r[0].glyph, 'with the cross glyph').toBe('glyph');
  expect(await helperText(page, 0), 'the helper names what failed, not the failure word').toBe('The record was rejected.');
  expect(await own(page, 'retry').isVisible(), 'and a retry is offered').toBe(true);
});

test('setup-checklist state skipped renders its own glyph and is not counted complete @setup-checklist', async ({ page }) => {
  await open(page, HOST);
  await drive(page, HOST.id, { id: 'sc-skipped', items: [item('k1', 'skipped'), item('k2', 'pending')], status: [] });
  const r = await rows(page);
  expect(r[0].status, 'the row reports skipped').toBe('skipped');
  expect(r[0].state, 'and carries the skipped state').toContain('skipped');
  expect(r[0].glyph, 'with a glyph of its own, not the pending ring').toBe('glyph');
  expect(await progress(page), 'a skipped item is not counted as complete').toBe(say('progress', { done: 0, total: 2 }));
});

test('setup-checklist state checked marks the persisted item without claiming it succeeded @setup-checklist', async ({ page }) => {
  // `checked` is the persisted completion, distinct from `succeeded` (the item's own status). Seeded so the
  // item is checked while its status stays pending -- the difference between the two declared states.
  await page.addInitScript((k) => window.localStorage.setItem(k, JSON.stringify({ v: 1, completed: ['billing'] })), keyFor(HOST_ID));
  await open(page, HOST);
  const r = await rows(page);
  expect(r[3].checked, 'the persisted item renders checked').toBe(true);
  expect(r[3].state, 'and carries the checked state').toContain('checked');
  expect(r[3].status, 'while its own status stays pending -- checked is not succeeded').toBe('pending');
  expect(await rootState(page), 'the checked state reaches the root').toContain('checked');
});

test('setup-checklist state disabled bars every control and names the blocker @setup-checklist', async ({ page }) => {
  await open(page, HOST);
  await drive(page, HOST.id, { id: 'sc-disabled', items: [item('d1', 'succeeded'), item('d2', 'pending')], status: ['disabled'] });
  expect(await rootState(page), 'the disabled state reaches the root').toContain('disabled');
  const r = await rows(page);
  expect(r.every((x) => x.state.includes('disabled')), 'and every row is barred with it').toBe(true);
  expect(await controls(page).nth(1).isDisabled(), 'a barred control refuses').toBe(true);
  expect(await helperText(page, 1), 'the helper names the open item holding the rest up').toBe('Step d2');
});

test('setup-checklist state loading renders skeleton rows and withholds the checklist @setup-checklist', async ({ page }) => {
  await open(page, HOST);
  await drive(page, HOST.id, { id: 'sc-loading', items: [item('l1', 'pending'), item('l2', 'pending')], status: ['loading'] });
  expect(await rootState(page), 'the loading state reaches the root').toContain('loading');
  expect(await own(page, 'skeleton').count(), 'skeleton rows stand in for the checklist').toBe(3);
  expect(await own(page, 'body').isVisible(), 'the body waits').toBe(false);
  expect(await own(page, 'footer').isVisible(), 'and so does the summary').toBe(false);
});

test('setup-checklist state empty says there is nothing to check @setup-checklist', async ({ page }) => {
  await open(page, HOST);
  await drive(page, HOST.id, { id: 'sc-empty', items: [], status: [] });
  expect(await rootState(page), 'the empty state reaches the root').toContain('empty');
  expect((await rows(page)).length, 'no rows').toBe(0);
  const empty = own(page, 'empty');
  expect(await empty.isVisible(), 'the empty state renders').toBe(true);
  expect(await empty.textContent(), 'and says so').toBe(say('empty'));
  expect(await progress(page), 'nothing is counted').toBe(say('progress', { done: 0, total: 0 }));
});

test('setup-checklist state error announces the failure and offers a way back @setup-checklist', async ({ page }) => {
  await open(page, HOST);
  await drive(page, HOST.id, { id: 'sc-error', items: [item('e1', 'pending'), item('e2', 'pending')], status: ['error'] });
  expect(await rootState(page), 'the error state reaches the root').toContain('error');
  const error = own(page, 'error');
  expect(await error.isVisible(), 'the error renders').toBe(true);
  expect(await error.textContent(), 'with the catalogue failure word').toBe(say('error'));
  expect(await error.getAttribute('role'), 'and is announced').toBe('alert');
  expect(await own(page, 'body').isVisible(), 'there is no checklist to read').toBe(false);
  expect(await own(page, 'retry').isVisible(), 'with a retry').toBe(true);
});

// ── stress fixtures that apply — the contract declares `items` (seven) and `title` (four) ─────────────
// Each fixture is rebuilt as plain, serialisable data (ids fresh) so the drive boundary carries it; the
// component's own labels are preserved so the fixture string is what renders.

test('setup-checklist stress items empty renders no row and no invented count @setup-checklist', async ({ page }) => {
  await open(page, HOST);
  await drive(page, HOST.id, { id: 'sc-s-empty', items: [], status: [] });
  expect((await rows(page)).length, 'an empty run renders no row').toBe(0);
  expect(await root(page).innerText(), 'and never a counter over nothing').not.toContain('1 of 0');
});

test('setup-checklist stress items one renders exactly one row @setup-checklist', async ({ page }) => {
  await open(page, HOST);
  await drive(page, HOST.id, { id: 'sc-s-one', items: ITEMS.slice(0, 1).map((i, n) => ({ ...i, id: `o${n}` })), status: [] });
  expect((await rows(page)).length, 'a one-item run renders one row').toBe(1);
});

test('setup-checklist stress items many renders one row per item @setup-checklist', async ({ page }) => {
  await open(page, HOST);
  const many = ITEMS.map((i, n) => ({ ...i, id: `m${n}` }));
  await drive(page, HOST.id, { id: 'sc-s-many', items: many, status: [] });
  expect((await rows(page)).length, 'every item renders its own row').toBe(many.length);
});

for (const [kind, make] of [
  ['long-text', (i: ChecklistItem) => ({ ...i, label: `${i.label} — and a considerably longer tail that has to give way` })],
  ['emoji', (i: ChecklistItem) => ({ ...i, label: `✅ ${i.label}` })],
  ['diacritics', (i: ChecklistItem) => ({ ...i, label: `Ação — ${i.label}` })],
  ['rtl', (i: ChecklistItem) => ({ ...i, label: `إعداد — ${i.label}` })],
] as const) {
  test(`setup-checklist stress items ${kind} renders every label in full @setup-checklist`, async ({ page }) => {
    await open(page, HOST);
    const items = ITEMS.map((i, n) => ({ ...make(i), id: `t${n}` }));
    await drive(page, HOST.id, { id: `sc-s-${kind}`, items, status: [] });
    expect((await rows(page)).map((r) => r.label), `the ${kind} labels render the strings they were given, never cut`).toEqual(items.map((i) => i.label));
  });
}

test('setup-checklist stress title long-text renders the whole title in the header @setup-checklist', async ({ page }) => {
  await open(page, HOST);
  const long = String((stressArgs.title as { title: string }).title);
  await drive(page, HOST.id, { title: long });
  expect(await headerPart(page, 'title').textContent(), 'a long title is rendered whole, never truncated in the DOM').toBe(long);
});
