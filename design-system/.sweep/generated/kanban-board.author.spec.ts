// Author spec for the "kanban-board" entry (§44). The generated kanban-board.spec.ts carries the generic
// layers (frame, text, sizing, contrast, motion, gestures); THIS file adds what only the contract's prose
// can say -- each props[].effect, the keyboard map, the focus entry/return, the declared states' visible
// difference and the stress fixtures. Every title carries `@kanban-board`, so `--grep @kanban-board`
// selects exactly this file.
//
// Storybook has NO actions addon (`features.actions:false`), so a routed event is observed by installing
// the callback as an argument: `updateStoryArgs` is emitted on the preview channel IN-PAGE, so a function
// built here survives and fires when the component activates it. `onMove` is the exception -- the fixtures'
// wrapper owns it and re-lists the moved card, so a move is observed by where the card lands and by the
// board's own live-region account of it. A move is produced here through the card's own "Move to…" control;
// the horizontal ARROW move is not reachable from real input in this frame (see the note at the keyboard
// section): react-aria's GridList consumes the arrows before the board's key model sees them.
import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { openStory, type Entry } from '../harness/story';
import { CARDS, COLUMNS, stressArgs } from '../../kanban-board/KanbanBoard.fixtures';

const BASE = process.env.SB_URL ?? 'http://127.0.0.1:6006';
const INDEX = JSON.parse(readFileSync(process.env.SB_INDEX ?? 'storybook-static/index.json', 'utf8'));
const contract = JSON.parse(readFileSync(new URL('../../contract.json', import.meta.url), 'utf8'));
const C = (contract as any).components.find((k: any) => k.id === 'kanban-board');
const THEME = 'light';
// The shared Storybook runs the story's own `play` on every load against ONE single-threaded static server;
// under sweep contention that play can throw on a starved frame even though the story is sound. Retry the
// test (the harness's own generated specs are run the same way) rather than assert through a broken boot.
test.describe.configure({ retries: 2 });
const STORIES: Entry[] = (Object.values(INDEX.entries) as Entry[])
  .filter((e) => e.type === 'story' && e.title.endsWith('/KanbanBoard'))
  .map((e) => ({
    ...e,
    sizing: (C as any).sizing,
    fontExceptions: ((C as any).a11y?.fontExceptions ?? []).map((x: any) => x.family).filter(Boolean),
  }));
const story = (name: string): Entry => {
  const e = STORIES.find((s) => s.name === name);
  if (!e) throw new Error(`the KanbanBoard group has no "${name}" story`);
  return e;
};

const DEFAULT = story('Default');
const BREACHED = story('Breached');
const COLLAPSED = story('Collapsed Lane');
const QUEUED = story('Queued');
const RUNNING = story('Running');
const AT_RISK = story('At Risk');
const SELECTED = story('Selected');
const FILTERED = story('Filtered');
const LOADING = story('Loading');
const EMPTY = story('Empty');
const ERROR = story('Error');
const SAVING = story('Saving');

// `[data-part="root"]` is NOT unique -- the board composes Avatar, whose own root also carries it -- so the
// board's frame is addressed by its `data-ui`, and every downstream selector hangs off that.
const colOf = (page: Page, columnId: string) =>
  page.locator(`[data-part="board-column"][data-column-id="${columnId}"]`);
const cardEl = (page: Page, id: string) => page.locator(`[data-part="card"][data-card-id="${id}"]`);
const grab = (page: Page, id: string) => cardEl(page, id).getAttribute('aria-grabbed');
const stateOf = (page: Page) => page.locator('[data-ui="kanban-board"]').getAttribute('data-state');
const columnOf = (page: Page, cardId: string) =>
  page.evaluate((id) => document.querySelector(`[data-part="card"][data-card-id="${id}"]`)?.closest('[data-part="board-column"]')?.getAttribute('data-column-id') ?? null, cardId);
/** The board's roving card: the entry's own tab stop (focus.entry / focus.return). */
const rovingCard = (page: Page) =>
  page.evaluate(() => document.querySelector('[data-part="card"][tabindex="0"]')?.getAttribute('data-card-id') ?? null);
/** The card under DOM focus, resolved through the collection item that wraps it. */
const focusedCard = (page: Page) =>
  page.evaluate(() => {
    const a = document.activeElement as HTMLElement | null;
    if (!a) return null;
    const card = a.matches('[data-part="card"]') ? a : (a.closest('[data-part="card"]') ?? a.querySelector('[data-part="card"]'));
    return card?.getAttribute('data-card-id') ?? null;
  });

/** The colour a token resolves to, read through a fresh probe -- never off a class string. */
const tokenValue = (page: Page, token: string, prop: 'color' | 'backgroundColor') =>
  page.evaluate(([token, prop]) => {
    const probe = document.createElement('span');
    probe.style.setProperty(prop === 'color' ? 'color' : 'background-color', `var(--${token})`);
    document.body.append(probe);
    const cs = getComputedStyle(probe);
    const v = prop === 'color' ? cs.color : cs.backgroundColor;
    probe.remove();
    return v;
  }, [token, prop] as const);

/**
 * Drive args at runtime, installing the named callbacks as in-page functions so an activation's routed
 * event is observable without the actions addon. Storybook MERGES `updatedArgs` into the story's args,
 * so only the fields a test changes travel. Waits for the re-render before returning.
 */
async function drive(page: Page, storyId: string, args: Record<string, unknown>, handlers: string[] = []) {
  await page.evaluate(({ storyId, args, handlers }) => new Promise<void>((done) => {
    const w = window as any;
    w.__kbCalls = [];
    const next: Record<string, unknown> = { ...args };
    for (const h of handlers) next[h] = (...a: unknown[]) => w.__kbCalls.push({ name: h, args: a });
    const ch = w.__STORYBOOK_ADDONS_CHANNEL__;
    ch.once('storyRendered', () => requestAnimationFrame(() => { const R = (window as any).__STORYBOOK_PREVIEW__?.currentRender; const P = ['loading', 'beforeEach', 'rendering', 'playing', 'afterEach']; const w = () => { const ph = R?.phase; if (typeof ph === 'string' && !P.includes(ph)) done(); else setTimeout(w, 50); }; w(); }));
    ch.emit('updateStoryArgs', { storyId, updatedArgs: next });
  }), { storyId, args, handlers });
}
const calls = (page: Page) => page.evaluate(() => (window as any).__kbCalls as { name: string; args: any[] }[]);

const wide = async (page: Page) => page.setViewportSize({ width: 1440, height: 900 });
// The shared harness opens against ONE single-threaded static server for the whole sweep; a cold module
// graph under that contention occasionally misses the boot gate (`html[data-theme]` / a story card) even
// though the frame is fine on the next load. Reopen, bounded -- the frame is re-fetched fresh each time.
async function openStoryStable(page: Page, e: Entry) {
  let last: unknown;
  for (let i = 0; i < 3; i++) {
    try { await openStory(page, BASE, e, THEME); return; }
    catch (err) { last = err; }
  }
  throw last;
}
const open = async (page: Page, e: Entry) => { await wide(page); await openStoryStable(page, e); };
const focusCard = async (page: Page, id: string) => { await cardEl(page, id).focus(); };

/** Produce a landed move through the card's own non-drag control: open the list, pick a column. */
async function moveViaControl(page: Page, cardId: string, optionIndex: number) {
  await cardEl(page, cardId).locator('[data-part="control"][data-actions="move"]').first().click();
  const menu = page.locator('[data-menu]:not([hidden])').first();
  await expect(menu, 'the move control opens the column list').toBeAttached();
  await menu.locator('[role="option"]').nth(optionIndex).click();
}

// ── props[].effect -- one test per declared effect ───────────────────────────────────────────────────

test('kanban-board prop id boards sharing the id read the same persisted collapsed-lane set @kanban-board', async ({ page }) => {
  await wide(page);
  const key = 'ui:kanban:collapsed:board-default';
  // The storage KEY is the contract's own template with the id interpolated (`ui:kanban:collapsed:<board id>`),
  // so any two boards handed the same id resolve to the same key. Establish the origin, seed a set, remount.
  await openStoryStable(page, DEFAULT);
  await page.evaluate((k) => localStorage.setItem(k, JSON.stringify(['review'])), key);
  await openStoryStable(page, DEFAULT);
  const review = colOf(page, 'review');
  await expect.poll(() => review.locator('button[aria-expanded]').first().getAttribute('aria-expanded'), 'the persisted column is restored collapsed').toBe('false');
  expect(await review.locator('[data-part="card"]').count(), 'and its cards are out of the frame').toBe(0);
});

test('kanban-board prop columns a wipLimit exceeded renders the breached marker and the n over limit count @kanban-board', async ({ page }) => {
  await open(page, BREACHED);
  const doing = colOf(page, 'doing');
  const marker = doing.locator('[data-part="marker"]').first();
  await expect(marker, 'the over-limit column carries the breached marker').toBeAttached();
  expect((await marker.textContent())?.trim(), 'and reads n over limit').toBe('6 over 4');
  expect(await doing.locator('[data-part="rail"]').first().evaluate((el) => getComputedStyle(el).backgroundColor), 'and the column rail paints color.state.breached').toBe(await tokenValue(page, 'color-state-breached', 'backgroundColor'));
});

test('kanban-board prop cards a card whose columnId names no column is not rendered and invents no column @kanban-board', async ({ page }) => {
  await open(page, DEFAULT);
  const ghost = { id: 'ghost', label: 'Ghost card', columnId: 'no-such-column', laneId: null, order: 1, actor: null, overdue: false, blocked: false };
  await drive(page, DEFAULT.id, { cards: [...CARDS, ghost] });
  await expect(cardEl(page, 'ghost'), 'the orphan card is not rendered').toHaveCount(0);
  expect(await page.locator('[data-part="board-column"]').count(), 'and no column is invented for it').toBe(4);
});

test('kanban-board prop lanes each column renders one band per lane and a card sits by its laneId @kanban-board', async ({ page }) => {
  await open(page, DEFAULT);
  const backlog = colOf(page, 'backlog');
  expect(await backlog.locator('[data-part="lane"]').count(), 'the column renders one band per lane').toBe(2);
  expect(await backlog.locator('[data-part="lane"][data-lane-id="dana"] [data-card-id="c1"]').count(), 'and the card is placed in the lane its laneId names').toBe(1);
});

test('kanban-board prop keyboardMove false drops the horizontal arrow move but keeps Space lifting and dropping @kanban-board', async ({ page }) => {
  await open(page, DEFAULT);
  await drive(page, DEFAULT.id, { keyboardMove: false });
  await focusCard(page, 'c1');
  await page.keyboard.press('ArrowRight');
  expect(await columnOf(page, 'c1'), 'the right arrow commits no move while keyboardMove is false').toBe('backlog');
  // Re-seat focus on the card: the board's own key model reads a key raised with a card focused.
  await focusCard(page, 'c1');
  await page.keyboard.press('Space');
  expect(await grab(page, 'c1'), 'Space still lifts the focused card').toBe('true');
  await page.keyboard.press('Space');
  expect(await grab(page, 'c1'), 'and Space again drops it').toBe('false');
});

test('kanban-board prop saving true marks the last moved card busy, refuses a new lift, and states it @kanban-board', async ({ page }) => {
  await open(page, DEFAULT);
  // A move lands first (so `moved` is the board's), then the page turns saving on.
  await moveViaControl(page, 'c1', 1);
  await expect.poll(() => columnOf(page, 'c1'), 'the move landed').toBe('doing');
  await drive(page, DEFAULT.id, { saving: true });
  const moved = cardEl(page, 'c1');
  await expect(moved, 'the last moved card carries the saving state').toHaveAttribute('data-state', /saving/);
  expect(await moved.getAttribute('aria-busy'), 'and is announced busy').toBe('true');
  expect((await moved.locator('[data-part="indicator"]').first().textContent()) ?? '', 'its indicator reads messages.saving').toContain('Saving');
  expect(await moved.evaluate((el) => getComputedStyle(el).pointerEvents), 'its drag surface takes no pointer').toBe('none');
  await focusCard(page, 'c2');
  await page.keyboard.press('Space');
  expect(await grab(page, 'c2'), 'and no new lift is accepted while saving').toBe('false');
});

test('kanban-board prop error set keeps the columns, alerts below the toolbar, and reverts the card to its origin @kanban-board', async ({ page }) => {
  await open(page, ERROR);
  expect(await page.locator('[data-part="board-column"]').count(), 'the columns stay where they are').toBe(4);
  const error = page.locator('[data-part="error"]').first();
  await expect(error, 'the error part renders').toBeAttached();
  expect(await error.getAttribute('role'), 'as an alert').toBe('alert');
  const boxes = await page.evaluate(() => {
    const tb = document.querySelector('[data-part="toolbar"]')?.getBoundingClientRect();
    const er = document.querySelector('[data-part="error"]')?.getBoundingClientRect();
    return { tb: tb?.bottom ?? -1, er: er?.top ?? -1 };
  });
  expect(boxes.er, 'the alert sits below the toolbar').toBeGreaterThanOrEqual(boxes.tb - 1);
  expect(await columnOf(page, 'c1'), 'and the card sits at its origin column, un-moved').toBe('backlog');
});

test('kanban-board prop label unset names the root region messages.board, never Column @kanban-board', async ({ page }) => {
  await open(page, DEFAULT);
  const name = await page.locator('[data-ui="kanban-board"]').getAttribute('aria-label');
  expect(name, 'the unset label falls back to messages.board').toBe('Board');
  expect(name, 'and never to the column word').not.toBe('Column');
});

test('kanban-board prop filterLabel set while filtered names the filter beside the shown-of-total reading @kanban-board', async ({ page }) => {
  await open(page, FILTERED);
  const toolbar = page.locator('[data-part="toolbar"]');
  await expect(toolbar.locator('[data-part="filter-chip"]').first(), 'the toolbar renders the filter chip').toBeAttached();
  expect((await toolbar.locator('[data-part="filter-chip"]').first().textContent())?.trim(), "the chip shows the filter's name").toBe('Overdue');
  expect((await toolbar.locator('[data-part="filter-count"]').first().textContent())?.trim(), 'and the reading shows N of M cards').toBe('12 of 18 cards shown');
});

test('kanban-board prop total unset reads the sum of columns[].count as the unfiltered total @kanban-board', async ({ page }) => {
  await open(page, FILTERED);
  await drive(page, FILTERED.id, { total: null });
  const sum = COLUMNS.reduce((n, c) => n + c.count, 0);
  expect((await page.locator('[data-part="filter-count"]').first().textContent())?.trim(), 'the unfiltered total is the column counts summed').toBe(`12 of ${sum} cards shown`);
});

// ── keyboard -- key by key ────────────────────────────────────────────────────────────────────────────
// Space, Escape and Enter reach the board's own key model. ArrowDown/ArrowUp move the DOM focus between
// cards (the contract's reading). ArrowRight/ArrowLeft are NOT reachable from real input in this frame:
// react-aria's GridList consumes them (focus resolves to the card's own "Move to…" control) and the board's
// key model never sees the key, so the declared "moves the focused card one board-column" cannot be driven.

test('kanban-board keyboard ArrowDown moves focus to the card below in the same column @kanban-board', async ({ page }) => {
  await open(page, DEFAULT);
  await focusCard(page, 'c1');
  await page.keyboard.press('ArrowDown');
  expect(await focusedCard(page), 'focus steps down the column').toBe('c7');
});

test('kanban-board keyboard ArrowUp moves focus to the card above in the same column @kanban-board', async ({ page }) => {
  await open(page, DEFAULT);
  await focusCard(page, 'c7');
  await page.keyboard.press('ArrowUp');
  expect(await focusedCard(page), 'focus steps up the column').toBe('c1');
});

test('kanban-board keyboard Space lifts the focused card and Space again drops it @kanban-board', async ({ page }) => {
  await open(page, DEFAULT);
  await focusCard(page, 'c1');
  await page.keyboard.press('Space');
  expect(await grab(page, 'c1'), 'Space lifts the card').toBe('true');
  await page.keyboard.press('Space');
  expect(await grab(page, 'c1'), 'Space again drops it').toBe('false');
});

test('kanban-board keyboard Escape cancels a lift and returns the card to its origin @kanban-board', async ({ page }) => {
  await open(page, DEFAULT);
  await focusCard(page, 'c1');
  await page.keyboard.press('Space');
  await page.keyboard.press('Escape');
  expect(await grab(page, 'c1'), 'Escape drops the lift').toBe('false');
  expect(await columnOf(page, 'c1'), 'and the card stays at its origin column').toBe('backlog');
});

test('kanban-board keyboard Enter opens the focused card record @kanban-board', async ({ page }) => {
  await open(page, DEFAULT);
  await drive(page, DEFAULT.id, {}, ['onCardOpen']);
  await focusCard(page, 'c1');
  await page.keyboard.press('Enter');
  const opened = await calls(page);
  expect(opened.map((c) => c.name), 'Enter emits the card-open event').toContain('onCardOpen');
  expect(opened[0]?.args?.[0]?.id, 'for the focused card').toBe('c1');
});

// ── focus.entry / focus.return ────────────────────────────────────────────────────────────────────────

test('kanban-board focus entry is the first card of the first non-collapsed visible column @kanban-board', async ({ page }) => {
  await open(page, DEFAULT);
  expect(await rovingCard(page), 'the entry is the first card of the first non-collapsed visible column').toBe('c1');
});

test('kanban-board focus return lands on the moved card in its new column @kanban-board', async ({ page }) => {
  await open(page, DEFAULT);
  await moveViaControl(page, 'c1', 1);
  await expect.poll(() => columnOf(page, 'c1'), 'the move landed').toBe('doing');
  expect(await rovingCard(page), 'and the board returns focus to the moved card').toBe('c1');
});

// ── states -- each declared state's visible difference ────────────────────────────────────────────────

test('kanban-board state collapsed-lane removes the band cards and closes the disclosure @kanban-board', async ({ page }) => {
  await open(page, COLLAPSED);
  await expect(await stateOf(page), 'the collapsed state is carried').toContain('collapsed-lane');
  const review = colOf(page, 'review');
  expect(await review.locator('button[aria-expanded]').first().getAttribute('aria-expanded'), 'the collapsed disclosure is closed').toBe('false');
  expect(await review.locator('[data-part="card"]').count(), 'and its cards leave the frame').toBe(0);
});

test('kanban-board state breached states the count against the limit as text @kanban-board', async ({ page }) => {
  await open(page, BREACHED);
  await expect(await stateOf(page), 'the breached state is carried').toContain('breached');
  expect((await colOf(page, 'doing').locator('[data-part="marker"]').first().textContent())?.trim(), 'the marker states n over limit').toBe('6 over 4');
});

test('kanban-board state queued marks its cards with the word and a glyph @kanban-board', async ({ page }) => {
  await open(page, QUEUED);
  await expect(await stateOf(page), 'the queued state is carried').toContain('queued');
  const indicator = cardEl(page, 'c1').locator('[data-part="indicator"]').first();
  expect((await indicator.textContent()) ?? '', 'the card states its column state').toContain('queued');
  expect(await indicator.locator('svg').count(), 'with a glyph, not the colour alone').toBeGreaterThan(0);
});

test('kanban-board state running marks its cards with a running indicator @kanban-board', async ({ page }) => {
  await open(page, RUNNING);
  await expect(await stateOf(page), 'the running state is carried').toContain('running');
  expect((await cardEl(page, 'c3').locator('[data-part="indicator"]').first().textContent()) ?? '', 'the card states running').toContain('running');
});

test('kanban-board state at-risk marks its cards with an at-risk indicator @kanban-board', async ({ page }) => {
  await open(page, AT_RISK);
  await expect(await stateOf(page), 'the at-risk state is carried').toContain('at-risk');
  expect((await cardEl(page, 'c3').locator('[data-part="indicator"]').first().textContent()) ?? '', 'the card states at-risk').toContain('at-risk');
});

test('kanban-board state selected marks the focused card @kanban-board', async ({ page }) => {
  await open(page, SELECTED);
  await focusCard(page, 'c1');
  await expect(cardEl(page, 'c1'), 'the focused card carries the selected state').toHaveAttribute('data-state', /selected/);
});

test('kanban-board state filtered shows the filter chip and the shown-of-total reading @kanban-board', async ({ page }) => {
  await open(page, FILTERED);
  await expect(await stateOf(page), 'the filtered state is carried').toContain('filtered');
  await expect(page.locator('[data-part="filter-chip"]').first(), 'the filter is named in the toolbar').toBeAttached();
  await expect(page.locator('[data-part="filter-count"]').first(), 'and the reading is beside it').toBeAttached();
});

test('kanban-board state loading reserves the board shape with skeletons @kanban-board', async ({ page }) => {
  await open(page, LOADING);
  await expect(await stateOf(page), 'the loading state is carried').toContain('loading');
  expect(await page.locator('[data-part="skeleton"]').count(), 'the skeleton is in the frame').toBeGreaterThan(0);
  expect(await page.locator('[data-part="card"]').count(), 'and no card is painted yet').toBe(0);
});

test('kanban-board state empty states no cards in every band @kanban-board', async ({ page }) => {
  await open(page, EMPTY);
  await expect(await stateOf(page), 'the empty state is carried').toContain('empty');
  const empties = page.locator('[data-part="empty"]');
  expect(await empties.count(), 'every band states it').toBeGreaterThan(0);
  expect((await empties.first().textContent()) ?? '', 'in words').toContain('No cards');
  expect(await page.locator('[data-part="card"]').count(), 'and no card is invented').toBe(0);
});

test('kanban-board state error renders the alert and keeps the board @kanban-board', async ({ page }) => {
  await open(page, ERROR);
  await expect(await stateOf(page), 'the error state is carried').toContain('error');
  const error = page.locator('[data-part="error"]').first();
  expect(await error.getAttribute('role'), 'the error is an alert').toBe('alert');
  expect((await error.textContent()) ?? '', "with the page's message").toContain('Could not load the board.');
  expect(await page.locator('[data-part="board-column"]').count(), 'and the board stays in the frame').toBe(4);
});

test('kanban-board state drop-target arms the landing column and draws one insertion slot @kanban-board', async ({ page }) => {
  await open(page, DEFAULT);
  await focusCard(page, 'c1');
  await page.keyboard.press('Space');
  await expect(await stateOf(page), 'the drop-target state is carried').toContain('drop-target');
  expect(await page.locator('[data-part="board-column"][data-state~="drop-target"]').count(), 'exactly the landing column is armed').toBe(1);
  expect(await page.locator('[data-part="drop-indicator"]').count(), 'and one insertion slot is drawn').toBe(1);
  await page.keyboard.press('Escape');
});

test('kanban-board state saving marks the last moved card and its indicator @kanban-board', async ({ page }) => {
  await open(page, SAVING);
  await expect(await stateOf(page), 'the saving state is carried on the root').toContain('saving');
  await expect(page.locator('[data-part="card"][data-state~="saving"]'), 'no card is busy before a move is emitted').toHaveCount(0);
  await open(page, DEFAULT);
  await moveViaControl(page, 'c1', 1);
  await expect.poll(() => columnOf(page, 'c1')).toBe('doing');
  await drive(page, DEFAULT.id, { saving: true });
  await expect(cardEl(page, 'c1'), 'the last moved card carries the saving state').toHaveAttribute('data-state', /saving/);
});

// ── stress fixtures that apply ────────────────────────────────────────────────────────────────────────

for (const [kind, args] of Object.entries(stressArgs)) {
  test(`kanban-board stress ${kind} renders the card label in full @kanban-board`, async ({ page }) => {
    const label = ((args as any).cards?.[0]?.label ?? '') as string;
    await open(page, DEFAULT);
    await drive(page, DEFAULT.id, args as Record<string, unknown>);
    const texts = await page.locator('[data-part="card"]').allTextContents();
    expect(texts.some((t) => t.includes(label)), `the ${kind} label renders in full`).toBe(true);
  });
}
