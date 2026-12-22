// Author spec for the "messages-provider" entry (§84). The generated messages-provider.spec.ts carries
// the generic layers (frame, text, sizing, contrast, motion, gestures); THIS file adds what only the
// contract's prose can say -- each props[].effect -- and nothing else: the entry declares an EMPTY
// `keyboard` map, no `focus.entry`/`focus.return`, no `states`, and no `keys`, so there is no keyboard,
// focus or state difference to assert (asserting nothing you were not told). Every title carries
// `@messages-provider`, so `--grep @messages-provider` selects exactly this file.
//
// The component renders no UI of its own; it wraps the app and supplies the catalogue. Its `Default`
// story renders the fixture's `Sample` frame -- four probe spans whose copy resolves back through the
// provider's context (`useMessages`) plus a shipped TenantSwitcher -- so driving a prop and reading those
// spans back IS reading the effect. `drive` merges an override into the story's OWN args IN-PAGE (never
// round-tripping the React element `children` through page.evaluate), which is how a prop is exercised
// without dropping the frame.
import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { openStory, type Entry } from '../harness/story';

const BASE = process.env.SB_URL ?? 'http://127.0.0.1:6006';
const INDEX = JSON.parse(readFileSync(process.env.SB_INDEX ?? 'storybook-static/index.json', 'utf8'));
const contract = JSON.parse(readFileSync(new URL('../../contract.json', import.meta.url), 'utf8'));
const C = (contract as any).components.find((k: any) => k.id === 'messages-provider');
const THEME = 'light';

const STORIES: Entry[] = (Object.values(INDEX.entries) as Entry[])
  .filter((e) => e.type === 'story' && e.title.endsWith('/MessagesProvider'))
  .map((e) => ({ ...e, sizing: (C as any).sizing }));
const story = (name: string): Entry => {
  const e = STORIES.find((s) => s.name === name);
  if (!e) throw new Error(`the MessagesProvider group has no "${name}" story`);
  return e;
};
const DEFAULT = story('Default');

/** The story's own args, read in-page, merged with an override -- so the React element `children` stay in the page. */
async function drive(page: Page, storyId: string, overrides: Record<string, unknown>) {
  await page.evaluate(({ storyId, overrides }) => new Promise<void>((done) => {
    const w = window as any;
    const p = w.__STORYBOOK_PREVIEW__;
    Promise.resolve((p.storyStoreValue ?? p.storyStore).loadStory({ storyId })).then((st: any) => {
      const next: Record<string, unknown> = { ...(st.initialArgs ?? {}), ...overrides };
      const ch = w.__STORYBOOK_ADDONS_CHANNEL__;
      ch.once('storyRendered', () => requestAnimationFrame(() => { const R = (window as any).__STORYBOOK_PREVIEW__?.currentRender; const P = ['loading', 'beforeEach', 'rendering', 'playing', 'afterEach']; const w = () => { const ph = R?.phase; if (typeof ph === 'string' && !P.includes(ph)) done(); else setTimeout(w, 50); }; w(); }));
      ch.emit('updateStoryArgs', { storyId, updatedArgs: next });
    });
  }), { storyId, overrides });
  await page.waitForTimeout(200);
}

/** `openStory`'s one flaky gate is the `data-theme` assertion against a shared dev server; a bounded re-open is enough. */
const open = async (page: Page, e: Entry) => {
  for (let attempt = 1; ; attempt++) {
    try { return await openStory(page, BASE, e, THEME); }
    catch (err) { if (attempt >= 4) throw err; await page.waitForTimeout(500 * attempt); }
  }
};

/** The four probe spans the fixture's `Sample` renders, read back as one object -- every built-in string tested at once. */
const samples = (page: Page) => page.evaluate(() => {
  const read = (k: string) => document.querySelector(`[data-sample="${k}"]`)?.textContent ?? null;
  return { title: read('notifications-title'), markAllRead: read('mark-all-read'), dismiss: read('toast-dismiss'), range: read('range') };
});

// ── props[].effect — one exact expect per declared effect ────────────────────────────────────────────

// {"when":"locale is set","observe":"every built-in string renders from the catalogue for that locale"}
test('messages-provider prop locale renders every built-in string from the catalogue for that locale @messages-provider', async ({ page }) => {
  await open(page, DEFAULT);
  await drive(page, DEFAULT.id, { locale: 'pt-BR' });
  expect(await samples(page)).toEqual({
    title: 'Notificações',
    markAllRead: 'Marcar todas como lidas',
    dismiss: 'Dispensar',
    // The pt-BR block omits paginated-table.range, so it keeps its English default -- the catalogue for
    // the locale, not the en-US block.
    range: 'Displaying 1–25 of 340 rows',
  });
});

// {"when":"messages overrides a key","observe":"that component renders the override instead of the English default"}
test('messages-provider prop messages renders the override instead of the English default @messages-provider', async ({ page }) => {
  await open(page, DEFAULT);
  await drive(page, DEFAULT.id, { messages: { 'en-US': { 'notifications-list': { markAllRead: 'Read every one' }, toast: { dismiss: 'Go away' } } } });
  expect(await samples(page)).toEqual({
    title: 'Notifications',
    markAllRead: 'Read every one',
    dismiss: 'Go away',
    range: 'Displaying 1–25 of 340 rows',
  });
});

// ── stress fixtures that apply ───────────────────────────────────────────────────────────────────────
// MessagesProvider.fixtures.ts declares one stress fixture, `long-text`: a `messages` override whose value
// is a full sentence. Driving it here (inline, so the fixtures' React element `children` are never imported
// into the Node runner) proves the long value renders through the same path the shipped copy takes.

test('messages-provider stress long-text renders the long override value @messages-provider', async ({ page }) => {
  await open(page, DEFAULT);
  await drive(page, DEFAULT.id, { messages: { 'en-US': { 'notifications-list': { markAllRead: 'Mark every single notification in this list as read, and close the panel afterwards' } } } });
  const rendered = await samples(page);
  expect(rendered.markAllRead).toBe('Mark every single notification in this list as read, and close the panel afterwards');
});
