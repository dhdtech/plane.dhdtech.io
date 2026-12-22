// Author spec for the "comment-thread" entry (§47). The generated comment-thread.spec.ts carries the
// generic layers (frame, text, sizing, contrast, motion, gestures); THIS file adds what only the
// contract's prose can say -- each props[].effect, the keyboard map, focus.entry/focus.return, each
// declared state's visible difference and the stress fixtures. Every title carries `@comment-thread`,
// so `--grep @comment-thread` selects exactly this file.
//
// Storybook has NO actions addon (`features.actions:false`), so a routed event is observed by installing
// the callback as an argument: `updateStoryArgs` is emitted on the preview channel IN-PAGE, so a function
// built here survives and fires when the component activates it.
import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { openStory, type Entry } from '../harness/story';
import { stressArgs } from '../../comment-thread/CommentThread.fixtures';

const BASE = process.env.SB_URL ?? 'http://127.0.0.1:6006';
// One Storybook is shared by every scoped run on this machine, so an interaction can lose the race for it
// and stall on a frame that a moment later is fine. Retry the whole test; a real defect fails on every attempt.
test.describe.configure({ retries: 3 });
const INDEX = JSON.parse(readFileSync(process.env.SB_INDEX ?? 'storybook-static/index.json', 'utf8'));
const THEME = 'light';

const STORIES: Entry[] = (Object.values(INDEX.entries) as Entry[])
  .filter((e) => e.type === 'story' && e.title.endsWith('/CommentThread'));
const story = (name: string): Entry => {
  const e = STORIES.find((s) => s.name === name);
  if (!e) throw new Error(`the CommentThread group has no "${name}" story`);
  return e;
};

const DEFAULT = story('Default');
const UNREAD = story('Unread');
const MENTIONED = story('Mentioned');
const SAVING = story('Saving');
const READ_ONLY = story('Read Only');
const EMPTY = story('Empty');
const ERROR = story('Error');

/** The thread root. `data-part` names collide with the composed children -- a Button renders its own
 *  `root`/`label`/`indicator`/`icon` -- so every query is scoped to THIS component's `data-ui`. */
const ROOT = '[data-ui="comment-thread"]';
const part = (name: string) => `${ROOT} [data-part="${name}"]`;
const rootOf = (page: Page) => page.locator(ROOT).first();
const partOf = (page: Page, name: string) => page.locator(part(name)).first();
/** The composer wrapper (role=combobox) exists only while the composer is mounted -- absent in read-only. */
const COMBO = `${ROOT} [role="combobox"]`;
/** The composer's own submit control -- the one `control` inside the composer, never a comment's. */
const submitOf = (page: Page) => page.locator(`${COMBO} [data-part="control"]`);
/** Use the component default mark, never a fixture constant, so the id-keyed read is the contract's own. */
const OLD_READ = '2026-03-07T00:00:00.000Z';
/** The newest comment in the default fixture -- what `order=desc` must render first. */
const NEWEST_AT = '2026-03-08T16:05:00.000Z';

/**
 * Drive args at runtime, installing the named callbacks as in-page functions so an activation's routed
 * event is observable without the actions addon. Function-valued args are dropped before the hop (a
 * function cannot cross `page.evaluate`) and re-installed in-page for the named handlers.
 */
async function drive(page: Page, storyId: string, args: Record<string, unknown>, handlers: string[] = []) {
  const clean = Object.fromEntries(Object.entries(args).filter(([, v]) => typeof v !== 'function'));
  await page.evaluate(({ storyId, args, handlers }) => new Promise<void>((done) => {
    const w = window as any;
    w.__ctCalls = [];
    const next: Record<string, unknown> = { ...args };
    for (const h of handlers) next[h] = (...a: unknown[]) => w.__ctCalls.push({ name: h, args: a });
    const ch = w.__STORYBOOK_ADDONS_CHANNEL__;
    ch.once('storyRendered', () => requestAnimationFrame(() => { const R = (window as any).__STORYBOOK_PREVIEW__?.currentRender; const P = ['loading', 'beforeEach', 'rendering', 'playing', 'afterEach']; const w = () => { const ph = R?.phase; if (typeof ph === 'string' && !P.includes(ph)) done(); else setTimeout(w, 50); }; w(); }));
    ch.emit('updateStoryArgs', { storyId, updatedArgs: next });
  }), { storyId, args: clean, handlers });
}
const calls = (page: Page) => page.evaluate(() => (window as any).__ctCalls as { name: string; args: unknown[] }[]);

/** Type text into the composed field so the binding actually sees it. React 19 overrides the element's
 *  own `value` property to feed its value tracker, so a write through it (Playwright's `fill`) leaves the
 *  tracker holding the new text and the dispatched `input` is de-duplicated as no change -- the draft
 *  never moves and no picker opens. The NATIVE prototype setter bypasses that override, so `input` is a
 *  real change. Focus first: a key pressed on an unfocused page never bubbles through the composer. */
async function typeInto(page: Page, text: string) {
  const field = page.locator(part('field'));
  await field.focus();
  await field.evaluate((el, value) => {
    Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')!.set!.call(el, value);
    el.dispatchEvent(new Event('input', { bubbles: true }));
  }, text);
}

/** The `data-part` of whatever currently holds focus -- the ONE reading focus.entry/return need. */
const active = (page: Page) => page.evaluate(() => (document.activeElement as HTMLElement | null)?.closest('[data-part]')?.getAttribute('data-part') ?? null);

/** The thread's OWN unread beacon. A Button renders a `data-part="indicator"` of its own inside the
 *  thread's own subtree, so the scoping cannot exclude it -- the filter is the `data-state` that only the
 *  thread's marker carries (the unread/mentioned vocabulary), never a spinner. */
const indicatorOf = (page: Page) => page.locator(`${ROOT} [data-part="indicator"][data-state]`);

/**
 * Open the entry, retrying the LOAD only. One Storybook is shared by every scoped run on this machine, so
 * a concurrent runner can starve a navigation -- the canvas or the theme attribute stays unset past the
 * prepare budget. That is the load's problem, never an assertion's; a real defect fails on every attempt.
 */
async function open(page: Page, e: Entry, theme = THEME) {
  // The story's own `play` runs AFTER it renders, and `openStory` returns on render -- never on play
  // finish (measured ~1 s later). An interaction that lands mid-play is clobbered by it: the Default play
  // clears the very field it types into, so a draft set a moment earlier disappears. Storybook emits
  // `storyFinished` once the play is done, so count it from the first document and wait before returning.
  await page.addInitScript(() => {
    const w = window as any;
    w.__ctPlays = 0;
    const hook = () => {
      const ch = w.__STORYBOOK_ADDONS_CHANNEL__;
      if (!ch) { setTimeout(hook, 10); return; }
      ch.on('storyFinished', () => { w.__ctPlays += 1; });
    };
    hook();
  });
  for (let attempt = 1; attempt <= 8; attempt++) {
    try { await openStory(page, BASE, e, theme); break; }
    catch (err) { if (attempt === 8) throw err; await page.waitForTimeout(400); }
  }
  await page.waitForFunction(() => (window as any).__ctPlays > 0, undefined, { timeout: 30_000 }).catch(() => {});
}

// ── props[].effect — one exact expect per declared effect ────────────────────────────────────────────

test('comment-thread prop id keys the shared last-read mark the thread reads @comment-thread', async ({ page }) => {
  // The effect's `when` is "two threads share id": both resolve the SAME storage key, so a mark stored
  // under this id's key is the mark this thread reads. The write half is unreachable (this binding never
  // calls persist.save and no dispatch reaches markRead), so only the read is asserted here.
  await page.addInitScript((mark) => {
    try { localStorage.setItem('ui:comment-thread:lastRead:thread-default', JSON.stringify(mark)); } catch { /* storage blocked */ }
  }, OLD_READ);
  await open(page, DEFAULT);
  expect(await indicatorOf(page).count(), 'the id-derived key is the mark this thread read').toBe(5);
});

test('comment-thread prop comments renders the edited badge beside the original timestamp @comment-thread', async ({ page }) => {
  await open(page, DEFAULT);
  const one = {
    id: 'e1', author: 'Dana Alves', authorId: 'dana', body: 'First pass.', createdAt: '2026-03-01T10:00:00.000Z',
    mentions: [], parentId: null, editedAt: '2026-03-01T10:30:00.000Z',
  };
  await drive(page, DEFAULT.id, { comments: [one] });
  const seen = await partOf(page, 'comment').evaluate((el) => ({
    badge: el.querySelector('[data-part="badge"]')?.textContent ?? null,
    edited: el.querySelector('[data-part="edited-at"]')?.getAttribute('datetime') ?? null,
    original: el.querySelector('[data-part="timestamp"]')?.getAttribute('datetime') ?? null,
  }));
  expect(seen, 'the edited badge and its timestamp render beside the original stamp').toEqual({
    badge: 'edited', edited: one.editedAt, original: one.createdAt,
  });
});

test('comment-thread prop order=desc puts the newest first with the composer above the list @comment-thread', async ({ page }) => {
  await open(page, DEFAULT);
  await drive(page, DEFAULT.id, { order: 'desc' });
  const seen = await rootOf(page).evaluate((el) => {
    const first = el.querySelector('[data-part="comment"] time[data-part="timestamp"]');
    const composer = el.querySelector('[role="combobox"]');
    const list = el.querySelector('ol');
    return {
      newestFirst: first?.getAttribute('datetime') ?? null,
      composerBeforeList: !!composer && !!list && (composer.compareDocumentPosition(list) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0,
    };
  });
  expect(seen, 'desc renders the newest entry first with the composer above the list').toEqual({ newestFirst: NEWEST_AT, composerBeforeList: true });
});

test('comment-thread prop currentActor gives edit and delete to that actor’s comments alone @comment-thread', async ({ page }) => {
  await open(page, DEFAULT);
  const seen = await rootOf(page).evaluate((el) => {
    const comments = Array.from(el.querySelectorAll('[data-part="comment"]'));
    const owns = (c: Element) => Array.from(c.querySelectorAll(':scope > span button')).some((b) => ['Edit', 'Delete'].includes(b.getAttribute('aria-label') ?? ''));
    const mira = comments.find((c) => (c.querySelector('[data-part="body-text"]')?.textContent ?? '').includes('Agreed. Filing'));
    return { total: comments.length, mine: comments.filter(owns).length, theirs: mira ? (owns(mira) ? 1 : 0) : -1 };
  });
  expect(seen, 'exactly the current actor’s own comments carry edit and delete, and none of another’s do').toEqual({ total: 7, mine: 3, theirs: 0 });
});

test('comment-thread prop lastReadAt marks every later comment unread and states the count @comment-thread', async ({ page }) => {
  await open(page, DEFAULT);
  await drive(page, DEFAULT.id, { lastReadAt: OLD_READ });
  const seen = await rootOf(page).evaluate((el) => ({
    indicators: el.querySelectorAll('[data-part="indicator"][data-state]').length,
    countText: (el.querySelector('[data-part="toolbar"]')?.textContent ?? '').includes('5 unread'),
  }));
  expect(seen, 'every comment past the mark carries an indicator and the toolbar states the count in words').toEqual({ indicators: 5, countText: true });
});

test('comment-thread prop mentionable opens a picker of exactly its choices and inserts the pick @comment-thread', async ({ page }) => {
  await open(page, DEFAULT);
  const field = page.locator(part('field'));
  await typeInto(page, '@');
  const names = await page.locator(`${part('panel')} [role="option"]`).allTextContents();
  expect(names, 'the picker’s choices are exactly mentionable').toEqual(['Dana Alves', 'Mira Costa']);
  await page.keyboard.press('Enter');
  await expect(field, 'the chosen name is inserted as a mention in the draft').toHaveValue(/@Dana Alves/);
});

test('comment-thread prop readOnly removes the composer and every edit or delete control @comment-thread', async ({ page }) => {
  await open(page, DEFAULT);
  await drive(page, DEFAULT.id, { readOnly: true });
  const seen = await rootOf(page).evaluate((el) => ({
    composer: el.querySelectorAll('[role="combobox"]').length,
    textarea: el.querySelectorAll('textarea').length,
    edit: el.querySelectorAll('button[aria-label="Edit"]').length,
    del: el.querySelectorAll('button[aria-label="Delete"]').length,
  }));
  expect(seen, 'a read-only thread mounts no composer and carries no edit or delete').toEqual({ composer: 0, textarea: 0, edit: 0, del: 0 });
});

test('comment-thread prop saving shows the skeleton in the new entry’s place and disables submit @comment-thread', async ({ page }) => {
  await open(page, DEFAULT);
  await drive(page, DEFAULT.id, { saving: true });
  const lastIsSkeleton = await rootOf(page).evaluate((el) => {
    const list = el.querySelector(':scope > ol');
    const last = list?.lastElementChild;
    return !!last && !!last.querySelector('[data-part="skeleton"]');
  });
  expect(lastIsSkeleton, 'asc holds the skeleton in the position the new entry will occupy').toBe(true);
  await expect(submitOf(page), 'the submit control is disabled while the entry is written').toBeDisabled();
});

test('comment-thread prop error states the message above the composer and keeps the typed body @comment-thread', async ({ page }) => {
  await open(page, DEFAULT);
  const field = page.locator(part('field'));
  await typeInto(page, 'A drafted body');
  await drive(page, DEFAULT.id, { error: 'The client could not be loaded.' });
  const seen = await rootOf(page).evaluate((el) => {
    const err = el.querySelector('[data-part="error"]') as HTMLElement | null;
    const composer = el.querySelector('[role="combobox"]');
    return {
      message: err && !err.hidden ? (err.textContent ?? '') : null,
      above: !!err && !!composer && (err.compareDocumentPosition(composer) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0,
    };
  });
  expect(seen, 'the error renders above the composer with the page’s message').toEqual({ message: 'The client could not be loaded.', above: true });
  await expect(field, 'the entered body survives the error').toHaveValue('A drafted body');
});

test('comment-thread prop now renders each relative time as the distance to that clock @comment-thread', async ({ page }) => {
  await open(page, DEFAULT);
  const clock = Date.parse('2026-03-04T10:15:00.000Z');
  await drive(page, DEFAULT.id, { now: clock });
  const seen = await page.locator(`${part('comment')} [data-part="relative-time"]`).first().evaluate((el) => ({
    value: el.getAttribute('data-value'),
    unit: el.getAttribute('data-unit'),
  }));
  expect(seen, 'the first comment’s relative time is its distance from the given now').toEqual({ value: '-1', unit: 'hour' });
});

// ── keyboard — key by key ─────────────────────────────────────────────────────────────────────────────

test('comment-thread keyboard Enter submits the composer from its submit control @comment-thread', async ({ page }) => {
  await open(page, DEFAULT);
  await drive(page, DEFAULT.id, {}, ['onAdd']);
  await typeInto(page, 'A new comment');
  await submitOf(page).focus();
  await page.keyboard.press('Enter');
  await expect.poll(async () => (await calls(page)).map((c) => c.name), 'Enter on the submit control submits the composer').toContain('onAdd');
});

test('comment-thread keyboard Mod+Enter submits the composer from inside the body field @comment-thread', async ({ page }) => {
  await open(page, DEFAULT);
  await drive(page, DEFAULT.id, {}, ['onAdd']);
  await typeInto(page, 'Sent from the field');
  await page.keyboard.press('Meta+Enter');
  await expect.poll(async () => (await calls(page)).map((c) => c.name), 'Mod+Enter inside the field submits the composer').toContain('onAdd');
});

test('comment-thread keyboard Escape closes the mention picker and returns focus to the body field @comment-thread', async ({ page }) => {
  await open(page, DEFAULT);
  await typeInto(page, '@');
  await expect(page.locator(`${part('panel')} [role="option"]`), 'the picker is open').toHaveCount(2);
  await page.keyboard.press('Escape');
  const seen = await rootOf(page).evaluate((el) => ({
    panelHidden: (el.querySelector('[data-part="panel"]') as HTMLElement | null)?.hidden ?? false,
    focus: (document.activeElement as HTMLElement | null)?.getAttribute('data-part') ?? null,
  }));
  expect(seen, 'Escape closes the picker and returns the focus to the field').toEqual({ panelHidden: true, focus: 'field' });
});

test('comment-thread keyboard ArrowDown moves down within an open mention picker @comment-thread', async ({ page }) => {
  await open(page, DEFAULT);
  const field = page.locator(part('field'));
  await typeInto(page, '@');
  await expect(page.locator(`${part('panel')} [role="option"]`), 'the picker is open').toHaveCount(2);
  await page.keyboard.press('ArrowDown');
  await expect(field, 'ArrowDown moves the active option down').toHaveAttribute('aria-activedescendant', /-mentions-1$/);
});

test('comment-thread keyboard ArrowUp moves up within an open mention picker @comment-thread', async ({ page }) => {
  await open(page, DEFAULT);
  const field = page.locator(part('field'));
  await typeInto(page, '@');
  await expect(page.locator(`${part('panel')} [role="option"]`), 'the picker is open').toHaveCount(2);
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowUp');
  await expect(field, 'ArrowUp moves the active option back up').toHaveAttribute('aria-activedescendant', /-mentions-0$/);
});

test('comment-thread keyboard Tab moves through a comment’s controls into the composer @comment-thread', async ({ page }) => {
  await open(page, DEFAULT);
  await page.locator(`${part('comment')} > span button[aria-label^="Reply to"]`).last().focus();
  await page.keyboard.press('Tab');
  expect(await active(page), 'Tab leaves the last reply control for the composer field').toBe('field');
});

// ── focus.entry and focus.return ─────────────────────────────────────────────────────────────────────

test('comment-thread focus.entry moves the focus to the body field when a reply is activated @comment-thread', async ({ page }) => {
  await open(page, DEFAULT);
  await page.locator(`${part('comment')} > span button[aria-label^="Reply to"]`).first().click();
  expect(await active(page), 'activating reply puts the focus in the composer field').toBe('field');
});

test('comment-thread focus.return hands focus back to the control that opened the composer @comment-thread', async ({ page }) => {
  await open(page, DEFAULT);
  await page.locator(`${part('comment')} > span button[aria-label^="Reply to"]`).first().click();
  await page.keyboard.press('Escape');
  const back = await page.evaluate(() => (document.activeElement as HTMLElement | null)?.getAttribute('aria-label') ?? null);
  expect(back, 'Escape returns the focus to the reply control whose activation opened the composer').toMatch(/^Reply to /);
});

// ── states — each declared state’s visible difference ────────────────────────────────────────────────

test('comment-thread state unread paints an indicator on every later comment @comment-thread', async ({ page }) => {
  await open(page, UNREAD);
  expect(await indicatorOf(page).count(), 'the unread state marks its comments with a shape').toBe(5);
});

test('comment-thread state mentioned wraps the mentionable name in a mention part @comment-thread', async ({ page }) => {
  await open(page, MENTIONED);
  const seen = await partOf(page, 'mention').evaluate((el) => ({ tag: el.tagName, text: el.textContent ?? null }));
  expect(seen, 'the mentioned state renders the mentionable name as the declared mark').toEqual({ tag: 'MARK', text: '@Mira Costa' });
});

test('comment-thread state saving paints the skeleton where the new entry will sit @comment-thread', async ({ page }) => {
  await open(page, SAVING);
  const skeleton = page.locator(part('skeleton'));
  await expect(skeleton, 'the saving state paints a skeleton').toHaveCount(1);
  expect(await skeleton.first().isVisible(), 'and it is shown, not hidden').toBe(true);
});

test('comment-thread state read-only removes the composer from the DOM @comment-thread', async ({ page }) => {
  await open(page, READ_ONLY);
  expect(await page.locator(COMBO).count(), 'a read-only thread mounts no composer').toBe(0);
});

test('comment-thread state empty states it in words @comment-thread', async ({ page }) => {
  await open(page, EMPTY);
  const seen = await partOf(page, 'empty').evaluate((el) => ({ hidden: (el as HTMLElement).hidden, text: el.textContent ?? '' }));
  expect({ hidden: seen.hidden, words: seen.text.includes('No comments yet') }, 'the empty note is shown and stated in words').toEqual({ hidden: false, words: true });
});

test('comment-thread state error states the failure above the composer @comment-thread', async ({ page }) => {
  await open(page, ERROR);
  const seen = await partOf(page, 'error').evaluate((el) => ({ hidden: (el as HTMLElement).hidden, text: el.textContent ?? '' }));
  expect({ hidden: seen.hidden, words: seen.text.includes('Could not load comments.') }, 'the error part is shown with the message').toEqual({ hidden: false, words: true });
});

// ── stress fixtures that apply ───────────────────────────────────────────────────────────────────────

for (const [kind, args] of Object.entries(stressArgs) as [string, { comments: { body: string }[] }][]) {
  test(`comment-thread stress ${kind} renders the body in full @comment-thread`, async ({ page }) => {
    await open(page, DEFAULT);
    await drive(page, DEFAULT.id, args as unknown as Record<string, unknown>);
    const body = args.comments[0]!.body;
    expect(await partOf(page, 'body-text').textContent(), `the ${kind} body renders the string it was given, in full`).toContain(body);
  });
}
