// Author spec for the "chat-thread" entry (§54). The generated chat-thread.spec.ts carries the generic
// layers (frame, text, sizing, contrast, motion, gestures); THIS file adds what only the contract's prose
// can say -- each props[].effect, the keyboard map, focus entry/return, the declared states' visible
// difference and the stress fixtures that apply. Every title carries `@chat-thread`, so `--grep @chat-thread`
// selects exactly this file.
//
// Storybook has NO actions addon (`features.actions:false`), so a routed event is observed by installing
// the callback as an argument: `updateStoryArgs` is emitted on the preview channel IN-PAGE, so a function
// built here survives and fires when the component activates it.
import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { openStory, type Entry } from '../harness/story';
import { stateArgs, stressArgs } from '../../chat-thread/ChatThread.fixtures';

const BASE = process.env.SB_URL ?? 'http://127.0.0.1:6006';
const INDEX = JSON.parse(readFileSync(process.env.SB_INDEX ?? 'storybook-static/index.json', 'utf8'));
const contract = JSON.parse(readFileSync(new URL('../../contract.json', import.meta.url), 'utf8'));
const C = (contract as any).components.find((k: any) => k.id === 'chat-thread');
const THEME = 'light';

const STORIES: Entry[] = (Object.values(INDEX.entries) as Entry[])
  .filter((e) => e.type === 'story' && e.title.endsWith('/ChatThread'))
  .map((e) => ({ ...e, sizing: (C as any).sizing }));
const story = (name: string): Entry => {
  const e = STORIES.find((s) => s.name === name);
  if (!e) throw new Error(`the ChatThread group has no "${name}" story`);
  return e;
};
const DEFAULT = story('Default');
// A story whose own play never touches the composer. `Default`'s play types a long draft into the
// composer on mount (ChatThread.plays.ts:219), so a test that drives the composer by hand must open a
// frame whose play leaves the field alone; this one does. Its args are replaced by `drive()` anyway.
const QUIET = story('Summarized');

const part = (name: string) => `[data-part="${name}"]`;
const all = (page: Page, name: string) => page.locator(part(name));
const partOf = (page: Page, name: string) => page.locator(part(name)).first();

/** A story's args are `{ ...default, ...entry }` (the fixture entries are partial overrides). */
const argsFor = (key: string): Record<string, unknown> => ({ ...stateArgs.default, ...stateArgs[key] });
const messagesOf = (args: Record<string, unknown>): any[] => (args.messages as any[]) ?? [];

/**
 * Drive args at runtime, installing the named callbacks as in-page functions so an activation's routed
 * event is observable without the actions addon. Waits for the re-render before returning.
 */
async function drive(page: Page, storyId: string, args: Record<string, unknown>, handlers: string[] = []) {
  await page.evaluate(({ storyId, args, handlers }) => new Promise<void>((done) => {
    const w = window as any;
    w.__chatCalls = [];
    const next: Record<string, unknown> = { ...args };
    for (const h of handlers) next[h] = (...a: unknown[]) => w.__chatCalls.push({ name: h, args: a });
    const ch = w.__STORYBOOK_ADDONS_CHANNEL__;
    ch.once('storyRendered', () => requestAnimationFrame(() => { const R = (window as any).__STORYBOOK_PREVIEW__?.currentRender; const P = ['loading', 'beforeEach', 'rendering', 'playing', 'afterEach']; const w = () => { const ph = R?.phase; if (typeof ph === 'string' && !P.includes(ph)) done(); else setTimeout(w, 50); }; w(); }));
    ch.emit('updateStoryArgs', { storyId, updatedArgs: next });
  }), { storyId, args, handlers });
}
const calls = (page: Page) => page.evaluate(() => (window as any).__chatCalls as { name: string; args: unknown[] }[]);

// ── props[].effect — one exact expect per declared effect ────────────────────────────────────────────

// A second instance sharing the id reads and writes the SAME two keys: both are derived from `id` alone.
test('chat-thread prop id two instances sharing an id read and write the same steps and read keys @chat-thread', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  const id = 'chat-shared';
  await drive(page, DEFAULT.id, { ...stateArgs.default, id });
  await partOf(page, 'body').focus();
  const keys = await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('ui:chat:')));
  expect(keys, 'the steps store is keyed on the id alone').toContain(`ui:chat:steps:${id}`);
  expect(keys, 'and the read store on the same id').toContain(`ui:chat:read:${id}`);
});

test('chat-thread prop messages appending a message appends a row to the polite log @chat-thread', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  const before = await all(page, 'row').count();
  const appended = { id: 'm9', author: { id: 'copilot', name: 'Copilot', avatar: null }, timestamp: '2026-03-04T09:20:00.000Z', body: 'Done.', role: 'assistant', unread: false, quote: null, state: null, error: null, steps: [] };
  await drive(page, DEFAULT.id, { ...stateArgs.default, messages: [...messagesOf(stateArgs.default), appended] });
  expect(await partOf(page, 'body').getAttribute('aria-live'), 'the log announces its additions politely').toBe('polite');
  expect(await all(page, 'row').count(), 'the appended message is a new row in the log').toBe(before + 1);
});

test('chat-thread prop streaming=true makes the tail partial and turns the send control into Stop @chat-thread', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await drive(page, DEFAULT.id, { ...stateArgs.default, streaming: true });
  const tail = all(page, 'row').last();
  expect(await tail.locator('.ds-caret').count(), 'the arriving answer trails a caret').toBeGreaterThan(0);
  expect(await partOf(page, 'composer-action').getAttribute('aria-label'), "the composer's send control becomes Stop").toBe('Stop');
});

test('chat-thread prop streamSteps with a failed call renders its error text and a retry control @chat-thread', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await drive(page, DEFAULT.id, argsFor('stream-failed'));
  expect(await all(page, 'step').locator(part('error')).first().textContent(), 'the failed step states its error text').toBe('upstream 502');
  expect(await all(page, 'step').locator(part('row-action')).count(), 'and offers a retry control in the row').toBeGreaterThan(0);
});

test('chat-thread prop threadState.awaitingReply keeps the composer enabled and the tail partial @chat-thread', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await drive(page, DEFAULT.id, argsFor('awaiting'));
  expect(await partOf(page, 'control').isDisabled(), 'the composer stays enabled while the reply is awaited').toBe(false);
  expect(await all(page, 'row').last().getAttribute('aria-busy'), 'the tail row renders partial').toBe('true');
});

test('chat-thread prop readOnly=true replaces the composer with a notice and no send control @chat-thread', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await drive(page, DEFAULT.id, { ...stateArgs.default, readOnly: true });
  await expect(partOf(page, 'notice'), 'the composer is replaced by a static notice').toBeVisible();
  expect(await all(page, 'composer-action').count(), 'and no send control is present').toBe(0);
});

// ── keyboard — key by key ─────────────────────────────────────────────────────────────────────────────

// The composer's FIELD is owned by the composed `InputTextarea` core (`value={state.text}`), so a routed
// event is observed through the installed callback, never by reading the field back. Drives ONLY the
// handler (merge), so the story's own args -- and therefore its play -- are left untouched.
const onHandlers = (page: Page, storyId: string, handlers: string[]) => drive(page, storyId, {}, handlers);
const typeDraft = async (page: Page, text: string) => { await partOf(page, 'control').focus(); await page.keyboard.type(text); };

test('chat-thread keyboard Enter sends the composer draft @chat-thread', async ({ page }) => {
  await openStory(page, BASE, QUIET, THEME);
  await onHandlers(page, QUIET.id, ['onSend']);
  await typeDraft(page, 'hi there');
  await page.keyboard.press('Enter');
  await expect.poll(async () => (await calls(page)).map((c) => c.args[0]), 'Enter sends the composer draft').toEqual(['hi there']);
});

test('chat-thread keyboard Shift+Enter inserts a newline and does not send @chat-thread', async ({ page }) => {
  await openStory(page, BASE, QUIET, THEME);
  await onHandlers(page, QUIET.id, ['onSend']);
  await typeDraft(page, 'line');
  await page.keyboard.press('Shift+Enter');
  await page.waitForTimeout(150);
  expect((await calls(page)).map((c) => c.name), 'Shift+Enter does not send').toEqual([]);
  expect(await partOf(page, 'control').inputValue(), 'Shift+Enter inserts a newline in the composer').toContain('\n');
});

test('chat-thread keyboard Escape stops a streaming answer @chat-thread', async ({ page }) => {
  await openStory(page, BASE, QUIET, THEME);
  await drive(page, QUIET.id, { streaming: true }, ['onStop']);
  await partOf(page, 'control').focus();
  await page.keyboard.press('Escape');
  await expect.poll(async () => (await calls(page)).filter((c) => c.name === 'onStop').map((c) => c.args[0]), 'Escape stops the streaming answer and names the tail turn').toEqual(['m2']);
});

// The recall puts the previous question back in the composer; the composer's field is core-owned, so the
// recall is observed by its consequence -- the recalled draft is what the next Enter sends.
test('chat-thread keyboard ArrowUp recalls the previous question when the composer is empty @chat-thread', async ({ page }) => {
  await openStory(page, BASE, QUIET, THEME);
  await onHandlers(page, QUIET.id, ['onSend']);
  await typeDraft(page, 'prior question');
  await page.keyboard.press('Enter');
  await expect.poll(async () => (await calls(page)).length, 'the first question is sent').toBe(1);
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('Enter');
  await expect.poll(async () => (await calls(page)).map((c) => c.args[0]), 'ArrowUp recalls the question into the empty composer').toEqual(['prior question', 'prior question']);
});

test('chat-thread keyboard Tab moves between the composer and a turn control @chat-thread', async ({ page }) => {
  await openStory(page, BASE, QUIET, THEME);
  await partOf(page, 'control').focus();
  await page.keyboard.press('Shift+Tab');
  const where = await page.evaluate(() => (document.activeElement as HTMLElement | null)?.closest('[data-part]')?.getAttribute('data-part') ?? null);
  expect(['row-action', 'step-action', 'summary-chip', 'toolbar'], 'the composer and a turn control share one tab ring').toContain(where);
});

// ── focus — entry and return where the contract declares them ─────────────────────────────────────────

test('chat-thread focus entry is the composer @chat-thread', async ({ page }) => {
  await openStory(page, BASE, QUIET, THEME);
  const control = partOf(page, 'control');
  await control.focus();
  expect(await page.evaluate(() => document.activeElement?.getAttribute('data-part')), 'focus enters the thread at the composer').toBe('control');
});

test('chat-thread focus return is the composer after a message action @chat-thread', async ({ page }) => {
  await openStory(page, BASE, QUIET, THEME);
  // force: the ds entrance/hover transforms keep the button moving, so actionability never settles.
  await partOf(page, 'row-action').click({ force: true });
  await expect.poll(async () => page.evaluate(() => document.activeElement?.getAttribute('data-part')), 'a message action returns focus to the composer').toBe('control');
});

// ── states — each declared state's visible difference ─────────────────────────────────────────────────

// `unread` is asserted on `Default` with the unread args driven in: the `Unread` story's own play focuses
// the transcript, which advances the read mark and clears the very state it is named for. A far-future
// timestamp keeps the marker unread however far the read mark advances, so nothing races the focus.
test('chat-thread state unread is a visible difference @chat-thread', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  const actor = (id: string, name: string) => ({ id, name, avatar: null });
  await drive(page, DEFAULT.id, {
    id: 'chat-unread',
    threadState: { threadId: 'case-4821', messageCount: 2, awaitingReply: false, lastError: null },
    messages: [
      { id: 'm1', author: actor('dana', 'Dana Alves'), timestamp: '2099-01-01T00:00:00.000Z', body: 'Which invoices are open?', role: 'user', unread: false, quote: null, state: null, error: null, steps: [] },
      { id: 'm2', author: actor('copilot', 'Copilot'), timestamp: '2099-01-02T00:00:00.000Z', body: 'Fourteen invoices are open.', role: 'assistant', unread: true, quote: null, state: null, error: null, steps: [] },
    ],
  });
  expect(await partOf(page, 'root').getAttribute('data-state'), 'the unread state is on the root').toContain('unread');
  await expect(page.locator('.ds-unread-beacon').first(), 'the unread state paints a visible difference').toBeVisible();
});

const STATE_MARKER: Record<string, [string, string]> = {
  'partial': ['Partial', '.ds-caret'],
  'running': ['Running', '[data-part="header"] [data-part="state"]'],
  'failed': ['Failed', '[data-part="error"]:visible'],
  'summarized': ['Summarized', '[data-part="summary-chip"]'],
  'read-only': ['Read Only', '[data-part="notice"]'],
  'loading': ['Loading', '[data-part="skeleton"]'],
  'empty': ['Empty', '[data-part="empty"]'],
};
for (const [state, [name, marker]] of Object.entries(STATE_MARKER)) {
  test(`chat-thread state ${state} is a visible difference @chat-thread`, async ({ page }) => {
    await openStory(page, BASE, story(name), THEME);
    expect(await partOf(page, 'root').getAttribute('data-state'), `the ${state} state is on the root`).toContain(state);
    await expect(page.locator(marker).first(), `the ${state} state paints a visible difference`).toBeVisible();
  });
}

// ── stress fixtures that apply ────────────────────────────────────────────────────────────────────────

for (const [kind, args] of Object.entries(stressArgs)) {
  test(`chat-thread stress ${kind} renders the message text in full @chat-thread`, async ({ page }) => {
    await openStory(page, BASE, DEFAULT, THEME);
    await drive(page, DEFAULT.id, args);
    const body = messagesOf(args)[0]?.body ?? '';
    expect(await all(page, 'body-text').first().textContent(), `the ${kind} message renders the string it was given`).toBe(body);
  });
}
