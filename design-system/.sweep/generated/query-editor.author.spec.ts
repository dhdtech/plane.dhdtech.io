// Author spec for the "query-editor" entry (§76). The generated query-editor.spec.ts carries the generic
// layers (frame, text, sizing, contrast, motion, gestures); THIS file adds what only the contract's prose
// can say -- each props[].effect, the keyboard map key by key, focus.entry/return, each declared state's
// visible difference and the stress fixture that applies. Every title carries `@query-editor`, so
// `--grep @query-editor` selects exactly this file.
//
// Two harness facts shape the assertions below:
//  * `updateStoryArgs` is emitted on the preview channel IN-PAGE, so a callback or a runner built inside
//    the page survives and fires -- that is how an emitted event or the runner's own arguments are read;
//  * a story's `play` may run and mutate the frame (it types and runs the statement), so every measured
//    statement here is a DISTINCT string and every run is identified by that string, never by a bare
//    count that a play could have moved.
import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { openStory, type Entry } from '../harness/story';
import { stressArgs, SELECT } from '../../query-editor/QueryEditor.fixtures';

const BASE = process.env.SB_URL ?? 'http://127.0.0.1:6006';
const INDEX = JSON.parse(readFileSync(process.env.SB_INDEX ?? 'storybook-static/index.json', 'utf8'));
const contract = JSON.parse(readFileSync(new URL('../../contract.json', import.meta.url), 'utf8'));
const C = (contract as any).components.find((k: any) => k.id === 'query-editor');
const THEME = 'light';

const STORIES: Entry[] = (Object.values(INDEX.entries) as Entry[])
  .filter((e) => e.type === 'story' && e.title.endsWith('/QueryEditor'))
  .map((e) => ({ ...e, sizing: (C as any).sizing }));
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
const story = (name: string): Entry => {
  const e = STORIES.find((s) => norm(s.name) === norm(name));
  if (!e) throw new Error(`the QueryEditor group has no "${name}" story`);
  return e;
};

const DEFAULT = story('Default');
// The one story whose play types nothing: it measures the frame, so a seeded draft survives it and the
// id's read half can be observed unmolested.
const GEOMETRY = story('Geometry');
const READONLY = story('Read Only');

// The result literals the runner answers with: plain column descriptors, so the result set renders every
// row the engine returned without the fixture module's own `Intl` formatter crossing the boundary.
const COLS = [{ key: 'id', header: 'Id' }, { key: 'email', header: 'Email' }, { key: 'total', header: 'Total' }];
const OK = { columns: COLS, rows: [['1042', 'ana@example.com', 4200.5], ['1041', 'joao@example.com', 1180], ['1040', 'maria@example.com', 96.25]], rowCount: 3, truncated: false, durationMs: 42, error: null, errorPosition: null };
const NONE = { columns: COLS, rows: [], rowCount: 0, truncated: false, durationMs: 7, error: null, errorPosition: null };
const SYNTAX = { columns: COLS, rows: [], rowCount: 0, truncated: false, durationMs: 12, error: 'syntax error at or near "SELCT"', errorPosition: { line: 1, column: 8 } };
const CAPPED = { columns: COLS, rows: [['1042', 'ana@example.com', 4200.5]], rowCount: 5000, truncated: true, durationMs: 91, error: null, errorPosition: null };
const CAP = stressArgs.runner.maxRows as number;

const surface = (page: Page) => page.locator('[data-part="surface"]').first();
const control = (page: Page) => page.locator('[data-part="control"]').first();

/** A part THIS component owns -- never one of the same name a composed component renders inside it. */
type Owned = { present: boolean; hidden?: boolean; text?: string; aria?: string | null };
const own = (page: Page, part: string): Promise<Owned> =>
  page.evaluate(([part, owner]) => {
    const scope = document.querySelector('[data-ui="query-editor"]');
    if (!scope) return { present: false } as Owned;
    const found = [...scope.querySelectorAll(`[data-part="${part}"]`)]
      .find((el) => el.closest('[data-ui]')?.getAttribute('data-ui') === owner) as HTMLElement | undefined;
    return found ? { present: true, hidden: found.hidden, text: found.textContent ?? '', aria: found.getAttribute('aria-label') } : { present: false };
  }, [part, 'query-editor'] as const);

const rootState = (page: Page) => page.locator('[data-part="root"]').first().evaluate((el) => el.getAttribute('data-state') ?? '');
const surfaceText = (page: Page) => surface(page).evaluate((el) => (el as HTMLElement).textContent ?? '');
const codeLanguage = (page: Page) => page.evaluate(() => {
  const scope = document.querySelector('[data-ui="query-editor"]');
  const el = scope && [...scope.querySelectorAll('[data-part="code"]')].find((x) => x.closest('[data-ui]')?.getAttribute('data-ui') === 'query-editor');
  return el ? el.getAttribute('data-language') : null;
});
const bodyRows = (page: Page) => page.locator('[data-part="body"] [data-part="row"]').count();
const activePart = (page: Page) => page.evaluate(() => (document.activeElement as HTMLElement | null)?.getAttribute('data-part') ?? null);

/** Whether the page's own runner was handed this exact statement -- distinct strings keep a play's runs out. */
const ran = (qe: any, statement: string) => (qe.run as { statement?: string }[]).some((r) => r?.statement === statement);

/** Replace the statement through the composed code-editor's own editable surface. */
async function type(page: Page, text: string) {
  await surface(page).click();
  await page.keyboard.press('Meta+A');
  await page.keyboard.press('Backspace');
  if (text) await page.keyboard.type(text);
  if (text) await expect.poll(() => surfaceText(page)).toBe(text);
}

/**
 * Set args at runtime, installing the emitted callbacks as in-page functions so each one is observable
 * without the actions addon. A `result`/`reject`/`never` names an in-page runner that records the
 * request and the abort signal it was handed.
 */
type Cfg = { args?: Record<string, unknown>; result?: unknown; reject?: string; never?: boolean };
async function boot(page: Page, storyId: string, cfg: Cfg = {}) {
  await page.evaluate(({ storyId, cfg }) => new Promise<void>((done) => {
    const w = window as any;
    w.__qe = { run: [], result: [], error: [], cancel: [], runner: null };
    const next: Record<string, unknown> = { ...(cfg.args ?? {}) };
    next.onRun = (request: unknown) => w.__qe.run.push(request);
    next.onResult = (result: unknown) => w.__qe.result.push(result);
    next.onError = (error: unknown) => w.__qe.error.push(error);
    next.onCancel = () => w.__qe.cancel.push(true);
    const record = (request: unknown, signal: unknown) => {
      const s = signal as AbortSignal | null;
      w.__qe.runner = { request, signal: !!s && typeof s.aborted === 'boolean' };
    };
    if (cfg.result !== undefined) next.runner = (request: unknown, signal: unknown) => { record(request, signal); return Promise.resolve(cfg.result); };
    if (cfg.reject) next.runner = (request: unknown, signal: unknown) => { record(request, signal); return Promise.reject(new Error(cfg.reject as string)); };
    if (cfg.never) next.runner = (request: unknown, signal: unknown) => { record(request, signal); return new Promise(() => {}); };
    const ch = w.__STORYBOOK_ADDONS_CHANNEL__;
    ch.once('storyRendered', () => requestAnimationFrame(() => { const R = (window as any).__STORYBOOK_PREVIEW__?.currentRender; const P = ['loading', 'beforeEach', 'rendering', 'playing', 'afterEach']; const w = () => { const ph = R?.phase; if (typeof ph === 'string' && !P.includes(ph)) done(); else setTimeout(w, 50); }; w(); }));
    ch.emit('updateStoryArgs', { storyId, updatedArgs: next });
  }), { storyId, cfg });
}
const read = (page: Page) => page.evaluate(() => (window as any).__qe);

/**
 * Open one entry AND wait for its own `play` to finish. The harness gate clears when the story PREPARES,
 * while the play runs on -- it types the statement, runs it, and hands focus back to the run control --
 * so a case that reads the frame right after opening races it: the run the play started is still in
 * flight (the control is one control with two actions, so a press would CANCEL it, not run the case's
 * own), and a focus that lands mid-tabbing. Storybook emits `storyFinished` once the play has resolved,
 * so record that event from before the story loads and wait for THIS story's finish before touching the
 * frame. (The harness `openStory` is left untouched: this is the spec's own wait, layered on top.)
 */
async function open(page: Page, e: Entry) {
  await page.addInitScript((id) => {
    const w = window as any;
    w.__sbFinished = [];
    const attach = () => {
      const ch = w.__STORYBOOK_ADDONS_CHANNEL__;
      if (!ch) { setTimeout(attach, 2); return; }
      ch.on('storyFinished', (p: { storyId?: string } | undefined) => w.__sbFinished.push(p?.storyId));
    };
    attach();
  }, e.id);
  await openStory(page, BASE, e, THEME);
  await expect.poll(
    () => page.evaluate((id) => ((window as any).__sbFinished as string[]).includes(id), e.id),
    'the story’s own play finished',
  ).toBe(true);
}

/**
 * Start the case's own run from the toolbar control, deterministically. A story's `play` can still be
 * in flight when `boot` swaps in the never-runner: its own later step then leaves a run on screen, and
 * the control -- one control with two actions -- would CANCEL that stray run instead of starting the
 * case's, so the frame would never be in the in-flight state the case is about. Press until the page's
 * runner has been handed THIS statement: while the frame is busy the press cancels the stray run, and
 * the next press, from rest, starts the case's own -- which the distinct statement proves it is.
 */
async function startRun(page: Page, statement: string) {
  for (let i = 0; i < 40 && !ran(await read(page), statement); i += 1) {
    await control(page).click();
    await page.waitForTimeout(25);
  }
  await expect.poll(async () => ran(await read(page), statement), 'the case’s own statement reached the runner').toBe(true);
}

// ── props[].effect — one exact expect per declared effect ────────────────────────────────────────────

test('query-editor prop id keys the shared persisted draft: an editor reads the draft stored under its id and writes back the same key @query-editor', async ({ page }) => {
  const KEY = 'ui:query:draft:qe-resting';
  // A draft another editor left under this id, installed before the page's own scripts run.
  await page.addInitScript(([k, v]) => { try { window.localStorage.setItem(k, v); } catch { /* a blocked store is not an error */ } }, [KEY, JSON.stringify({ v: 1, text: 'select 123' })] as const);
  await open(page, GEOMETRY);
  await expect.poll(() => surfaceText(page), 'the editor reads the draft persisted under its id').toContain('select 123');
  await type(page, 'select 456');
  await expect.poll(async () => JSON.parse((await page.evaluate((k) => localStorage.getItem(k), KEY)) ?? '{"text":null}').text, 'and its edit writes back the same id-keyed draft').toBe('select 456');
});

test('query-editor prop language labels and tokenizes the statement surface and rides the QueryRequest @query-editor', async ({ page }) => {
  await open(page, DEFAULT);
  await boot(page, DEFAULT.id, { args: { language: 'json' }, result: OK });
  await expect.poll(() => codeLanguage(page), 'the surface is labelled for the language it was set to').toBe('json');
  await type(page, 'select 141');
  await control(page).click();
  await expect.poll(async () => (await read(page)).runner?.request?.language, 'the QueryRequest carries the language').toBe('json');
});

test('query-editor prop runner receives the QueryRequest and an abort signal, and its result renders @query-editor', async ({ page }) => {
  await open(page, DEFAULT);
  await boot(page, DEFAULT.id, { result: OK });
  await type(page, 'select 314');
  await control(page).click();
  await expect.poll(async () => (await read(page)).runner?.request?.statement, 'the runner receives the QueryRequest').toBe('select 314');
  await expect.poll(async () => (await read(page)).runner?.signal, 'and an abort signal').toBe(true);
  await expect.poll(() => bodyRows(page), 'the resolved QueryResult renders in the result-set').toBe(3);
});

test('query-editor prop destructiveGuard shows the classification as text and names it on the two-press control @query-editor', async ({ page }) => {
  await open(page, DEFAULT);
  await boot(page, DEFAULT.id, { result: OK });
  await type(page, 'delete from author_orders');
  const badge = await own(page, 'badge');
  expect(badge.hidden, 'the classification is shown as text').toBe(false);
  expect(badge.text, 'the classification states the effect').toBe('This statement changes data.');
  await control(page).click();
  expect(await control(page).getAttribute('aria-label'), 'the run control states the effect it will take').toContain('This statement changes data.');
  expect(ran(await read(page), 'delete from author_orders'), 'the first press only asks').toBe(false);
});

test('query-editor prop maxRows renders the truncation notice naming the cap and the returned count @query-editor', async ({ page }) => {
  await open(page, DEFAULT);
  await boot(page, DEFAULT.id, { args: { maxRows: CAP }, result: CAPPED });
  await type(page, 'select 152');
  await control(page).click();
  await expect.poll(async () => (await own(page, 'notice')).hidden, 'the truncation notice renders').toBe(false);
  const notice = await own(page, 'notice');
  expect(notice.text, 'the notice names the cap').toContain(String(CAP));
  expect(notice.aria ?? '', 'and the returned count').toContain('5000');
});

test('query-editor prop readOnly renders the statement read-only and removes the run control @query-editor', async ({ page }) => {
  await open(page, READONLY);
  expect(await page.locator('[data-part="control"]').count(), 'the run control is absent from the DOM').toBe(0);
  expect(await surface(page).getAttribute('aria-readonly'), 'the statement surface announces itself read-only').toBe('true');
});

test('query-editor prop engine rides every QueryRequest the runner receives @query-editor', async ({ page }) => {
  await open(page, DEFAULT);
  await boot(page, DEFAULT.id, { args: { engine: 'postgres' }, result: OK });
  await type(page, 'select 160');
  await control(page).click();
  await expect.poll(async () => (await read(page)).runner?.request?.engine, 'the QueryRequest carries the engine name').toBe('postgres');
});

test('query-editor prop classify asks for confirmation before the runner is called @query-editor', async ({ page }) => {
  await open(page, DEFAULT);
  await boot(page, DEFAULT.id, { result: OK });
  await type(page, 'delete from author_orders');
  await control(page).click();
  expect(await control(page).textContent(), 'the control is asking for confirmation').toBe('Run anyway');
  expect(ran(await read(page), 'delete from author_orders'), 'the runner has not been called for the destructive statement').toBe(false);
});

// ── keyboard — key by key ─────────────────────────────────────────────────────────────────────────────

test('query-editor keyboard Tab moves through the toolbar control and the statement surface @query-editor', async ({ page }) => {
  await open(page, DEFAULT);
  await expect(surface(page)).toHaveAttribute('contenteditable', 'true');
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  const seen: (string | null)[] = [];
  for (let i = 0; i < 16; i += 1) {
    await page.keyboard.press('Tab');
    seen.push(await activePart(page));
  }
  expect(seen, 'Tab moves through the toolbar run control').toContain('control');
  expect(seen, 'and through the statement surface').toContain('surface');
});

test('query-editor keyboard Enter activates the focused control and inserts a newline inside the surface @query-editor', async ({ page }) => {
  await open(page, DEFAULT);
  await boot(page, DEFAULT.id, { result: OK });
  await type(page, 'select 314');
  await control(page).focus();
  await page.keyboard.press('Enter');
  await expect.poll(async () => ran(await read(page), 'select 314'), 'Enter on the focused run control runs the statement').toBe(true);
  // Inside the surface Enter is CodeMirror's newline: it inserts a line break and runs nothing by itself.
  await type(page, 'select 271');
  await surface(page).click();
  await page.keyboard.press('End');
  await page.keyboard.press('Enter');
  expect(ran(await read(page), 'select 271'), 'Enter inside the surface runs nothing').toBe(false);
  await surface(page).click();
  await page.keyboard.press('Meta+Enter');
  await expect.poll(async () => ran(await read(page), 'select 271\n'), 'Enter inserted a newline into the statement').toBe(true);
});

test('query-editor keyboard Mod-Enter runs from the surface inserting nothing, inert while a run is in flight @query-editor', async ({ page }) => {
  await open(page, DEFAULT);
  await boot(page, DEFAULT.id, { result: OK });
  await type(page, 'select 909');
  await surface(page).click();
  await page.keyboard.press('Meta+Enter');
  await expect.poll(async () => ran(await read(page), 'select 909'), 'Mod-Enter runs the statement from anywhere in the surface').toBe(true);
  expect(await surfaceText(page), 'and inserted nothing').toBe('select 909');
  // Inert while a run is in flight: a second run would abort the first.
  await boot(page, DEFAULT.id, { never: true });
  await type(page, 'select 505');
  await control(page).click();
  await expect.poll(async () => ran(await read(page), 'select 505'), 'the run is in flight').toBe(true);
  const before = (await read(page)).run.length;
  await surface(page).click();
  await page.keyboard.press('Meta+Enter');
  await page.waitForTimeout(200);
  expect((await read(page)).run.length, 'Mod-Enter is inert while a run is in flight').toBe(before);
});

test('query-editor keyboard Escape dismisses the destructive confirm and returns focus to the run control @query-editor', async ({ page }) => {
  await open(page, DEFAULT);
  await boot(page, DEFAULT.id, { result: OK });
  await type(page, 'delete from author_orders');
  await control(page).click();
  expect(await control(page).textContent(), 'the destructive confirm is open').toBe('Run anyway');
  await control(page).focus();
  await page.keyboard.press('Escape');
  await expect.poll(() => control(page).textContent(), 'the confirm is dismissed').toBe('Run');
  expect(await activePart(page), 'and focus returns to the run control').toBe('control');
});

// ── focus — entry and return, where the contract declares them ───────────────────────────────────────

test('query-editor focus enters at the statement surface @query-editor', async ({ page }) => {
  await open(page, DEFAULT);
  await expect(surface(page)).toHaveAttribute('contenteditable', 'true');
  // The entry point is the composed code-editor's own editable surface, not the table beside it.
  const at = await surface(page).evaluate((el) => ({ ui: el.closest('[data-ui]')?.getAttribute('data-ui') ?? null, part: el.getAttribute('data-part'), ce: el.getAttribute('contenteditable') }));
  expect(at.ui, 'the surface belongs to the composed code-editor').toBe('code-editor');
  expect(at.part, 'the focus entry is the statement surface').toBe('surface');
  expect(at.ce, 'and it is the editable statement surface').toBe('true');
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  const seen: (string | null)[] = [];
  for (let i = 0; i < 16; i += 1) {
    await page.keyboard.press('Tab');
    seen.push(await activePart(page));
  }
  expect(seen, 'the statement surface is where Tab enters').toContain('surface');
});

test('query-editor focus returns to the run control after a result or a failure @query-editor', async ({ page }) => {
  await open(page, DEFAULT);
  await boot(page, DEFAULT.id, { result: OK });
  await type(page, 'select 611');
  await control(page).click();
  await expect.poll(() => activePart(page), 'a landed result returns focus to the run control').toBe('control');
  await boot(page, DEFAULT.id, { reject: 'connection reset by peer' });
  await type(page, 'select 612');
  await control(page).click();
  await expect.poll(() => activePart(page), 'a landed failure returns focus to the run control').toBe('control');
});

// ── states — each declared state's visible difference ────────────────────────────────────────────────

test('query-editor state draft dims the last result behind an unrun edit @query-editor', async ({ page }) => {
  await open(page, DEFAULT);
  await boot(page, DEFAULT.id, { result: OK });
  await type(page, SELECT);
  await control(page).click();
  await expect.poll(() => bodyRows(page), 'the run landed').toBe(3);
  await type(page, `${SELECT} limit 10`);
  await expect.poll(() => rootState(page), 'the edited frame is a draft').toContain('draft');
  expect(await page.locator('[data-part="result-set"]').first().getAttribute('data-dimmed'), 'the last result stays visible behind the draft, dimmed').toBe('true');
  expect(await bodyRows(page), 'and keeps its rows').toBe(3);
});

test('query-editor state dirty renders the unsaved indicator @query-editor', async ({ page }) => {
  await open(page, DEFAULT);
  await boot(page, DEFAULT.id, { result: OK });
  await type(page, 'select 720');
  await expect.poll(() => rootState(page), 'the edited frame is dirty').toContain('dirty');
  expect((await own(page, 'indicator')).hidden, 'the unsaved indicator renders').toBe(false);
});

test('query-editor state running marks the result region busy @query-editor', async ({ page }) => {
  await open(page, DEFAULT);
  await boot(page, DEFAULT.id, { never: true });
  await type(page, 'select 733');
  await startRun(page, 'select 733');
  await expect.poll(() => rootState(page), 'the frame is running').toContain('running');
  expect(await page.locator('[data-part="result-set"]').first().getAttribute('aria-busy'), 'the result region announces it is busy').toBe('true');
});

test('query-editor state succeeded renders the rows and the footer count @query-editor', async ({ page }) => {
  await open(page, DEFAULT);
  await boot(page, DEFAULT.id, { result: OK });
  await type(page, 'select 744');
  await control(page).click();
  await expect.poll(() => rootState(page), 'the frame succeeded').toContain('succeeded');
  await expect.poll(() => bodyRows(page), 'the rows render').toBe(3);
  expect((await own(page, 'footer')).text, 'the footer counts the rows').toContain('3 rows');
});

test('query-editor state failed renders the engine message where the rows would be @query-editor', async ({ page }) => {
  await open(page, DEFAULT);
  await boot(page, DEFAULT.id, { result: SYNTAX });
  await type(page, 'select 755');
  await control(page).click();
  await expect.poll(() => rootState(page), 'the frame failed').toContain('failed');
  const err = await own(page, 'error');
  expect(err.hidden, 'the failure renders in the result region, never as a toast').toBe(false);
  expect(err.text, "the engine's own message, never a generic one").toContain('syntax error at or near "SELCT"');
  expect(await page.locator('[data-ui="paginated-table"]').count(), 'a failure is not a table state: the grid is not rendered').toBe(0);
});

test('query-editor state empty renders the empty frame, not a failure @query-editor', async ({ page }) => {
  await open(page, DEFAULT);
  await boot(page, DEFAULT.id, { result: NONE });
  await type(page, 'select id from orders where false');
  await control(page).click();
  await expect.poll(() => rootState(page), 'a matched-nothing run is empty').toContain('empty');
  expect((await own(page, 'empty')).hidden, 'the empty state renders').toBe(false);
  expect((await own(page, 'footer')).text, 'the count says zero').toContain('0 rows');
  expect(await page.locator('[data-ui="paginated-table"]').count(), 'the grid is not drawn for a set with no rows').toBe(0);
});

test('query-editor state loading reserves the placeholder while the run is in flight @query-editor', async ({ page }) => {
  await open(page, DEFAULT);
  await boot(page, DEFAULT.id, { never: true });
  await type(page, 'select 766');
  await startRun(page, 'select 766');
  await expect.poll(() => rootState(page), 'the frame is loading').toContain('loading');
  expect(await page.locator('[data-part="skeleton"]').count(), 'the region reserves a placeholder').toBeGreaterThan(0);
});

test('query-editor state error renders the runner failure message in the region @query-editor', async ({ page }) => {
  await open(page, DEFAULT);
  await boot(page, DEFAULT.id, { reject: 'connection reset by peer' });
  await type(page, 'select 777');
  await control(page).click();
  await expect.poll(() => rootState(page), 'the frame carries the error state').toContain('error');
  const err = await own(page, 'error');
  expect(err.hidden, 'the error frame renders').toBe(false);
  expect(err.text, "the runner's own message").toContain('connection reset by peer');
});

test('query-editor state read-only removes the run control from the frame @query-editor', async ({ page }) => {
  await open(page, READONLY);
  await expect.poll(() => rootState(page), 'the read-only state is on the root').toContain('read-only');
  expect(await page.locator('[data-part="control"]').count(), 'the run control is absent from the DOM').toBe(0);
});

// ── stress fixtures that apply ───────────────────────────────────────────────────────────────────────

test('query-editor stress runner empty renders the empty frame with zero rows @query-editor', async ({ page }) => {
  await open(page, DEFAULT);
  await boot(page, DEFAULT.id, { result: NONE });
  await type(page, 'select 818');
  await control(page).click();
  await expect.poll(async () => (await own(page, 'empty')).hidden, 'an empty result renders the empty frame').toBe(false);
  expect((await own(page, 'footer')).text, 'and no rows').toContain('0 rows');
});

test('query-editor stress runner many renders every row the engine returned @query-editor', async ({ page }) => {
  await open(page, DEFAULT);
  await boot(page, DEFAULT.id, { result: OK });
  await type(page, 'select 829');
  await control(page).click();
  await expect.poll(() => bodyRows(page), 'every returned row renders').toBe(3);
});

test('query-editor stress runner huge-number renders the truncation notice naming the cap and the returned count @query-editor', async ({ page }) => {
  await open(page, DEFAULT);
  await boot(page, DEFAULT.id, { args: { maxRows: CAP }, result: CAPPED });
  await type(page, 'select * from orders');
  await control(page).click();
  await expect.poll(async () => (await own(page, 'notice')).hidden, 'an over-cap result notices').toBe(false);
  const notice = await own(page, 'notice');
  expect(notice.text, 'the notice names the cap').toContain(String(CAP));
  expect(notice.aria ?? '', 'and the returned count').toContain('5000');
});
