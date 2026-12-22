// Author spec for the "notifications-list" entry (§38). The generated notifications-list.spec.ts carries the
// generic layers (frame, text, sizing, contrast, motion, gestures); THIS file adds what only the contract's
// prose can say -- each props[].effect, the keyboard map key by key, focus.entry/focus.return, each declared
// state's visible difference and the stress fixtures that apply. Every title carries `@notifications-list`,
// so `--grep @notifications-list` selects exactly this file.
//
// The component portals its whole surface to `document.body` (`createPortal(..., languageRoot)`), so
// `#storybook-root` is empty and `openStory`'s "empty canvas" gate cannot be used here. The `open` below is
// the same gate keyed on the component's own root instead, and the parts are read through the component's
// `data-ui="notifications-list"` hook -- the composed `Skeleton`/`EmptyState`/`ErrorState` each render their
// OWN `data-part="item"/"body"/"header"/"icon"`, so an unscoped selector matches the wrong node.
//
// The contract's two observed effects that name a second clause ("or notifications is null") are asserted in
// the one test that drives their `when`, exactly as the observe reads.
import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { setArgs, type Entry } from '../harness/story';
import { defaultMessage } from '../../messages';
import { stressArgs } from '../../notifications-list/NotificationsList.fixtures';

const BASE = process.env.SB_URL ?? 'http://127.0.0.1:6006';
const INDEX = JSON.parse(readFileSync(process.env.SB_INDEX ?? 'storybook-static/index.json', 'utf8'));
const STORIES: Entry[] = (Object.values(INDEX.entries) as Entry[]).filter(
  (e) => e.type === 'story' && e.title.endsWith('/NotificationsList'),
);
const story = (name: string): Entry => {
  const e = STORIES.find((s) => s.name === name);
  if (!e) throw new Error(`the NotificationsList group has no "${name}" story`);
  return e;
};
const DEFAULT = story('Default');
const CLOSED = story('Closed');
const LOADING = story('Loading');
const EMPTY = story('Empty');
const ERROR = story('Error');

const THEME = 'light';
const UI = '[data-ui="notifications-list"]';
/** Every part is read through the component's own hook and, where a composed primitive shares the name, by
 *  the exact relationship the component renders -- never a bare `[data-part]`, which the composed
 *  Skeleton/EmptyState/ErrorState also carry. */
const root = (p: Page) => p.locator(UI);
const panel = (p: Page) => p.locator(`${UI} > [data-part="panel"]`);
const header = (p: Page) => p.locator(`${UI} > [data-part="panel"] > [data-part="header"]`);
const body = (p: Page) => p.locator(`${UI} > [data-part="panel"] > [data-part="body"]`);
const items = (p: Page) => body(p).locator('> [data-part="item"]');
const emptyPart = (p: Page) => p.locator(`${UI} > [data-part="panel"] > [data-part="empty"]`);
const errorPart = (p: Page) => p.locator(`${UI} > [data-part="panel"] > [data-part="error"]`);
const retry = (p: Page) => errorPart(p).locator('[data-part="retry"]');
const markAll = (p: Page) => header(p).locator('[data-part="mark-all"]');
const headerBadge = (p: Page) => markAll(p).locator('[data-part="badge"]');
const rowBadge = (p: Page) => items(p).first().locator('[data-part="badge"]');

/** The frame the story is reviewed in. `openStory` cannot be used: the component's surface is portalled to
 *  `document.body`, so `#storybook-root` is empty and the harness's "empty canvas" assertion never clears.
 *  The same waits, keyed on the component's own root. */
const openOnce = async (page: Page, e: Entry, theme = THEME) => {
  await page.goto(`${BASE}/iframe.html?id=${e.id}&viewMode=story&globals=theme:${theme}`);
  await expect(page.locator('body.sb-show-preparing-story'), 'the story never finished preparing').toHaveCount(0, { timeout: 15_000 });
  await expect(page.locator('vite-error-overlay'), 'build overlay').toHaveCount(0);
  await expect(page.locator('body.sb-show-errordisplay'), 'Storybook error card').toHaveCount(0);
  await expect(root(page), 'the component root is portalled into the frame').toBeAttached({ timeout: 15_000 });
  await page.evaluate(async () => {
    const finite = document.getAnimations().filter((a) => {
      const t = (a.effect as KeyframeEffect | null)?.getTiming();
      return t && t.iterations !== Infinity;
    });
    await Promise.race([Promise.all(finite.map((a) => a.finished.catch(() => {}))), new Promise((r) => setTimeout(r, 1000))]);
  });
};

/** Retry the SETUP while a wall-clock budget lasts, when the gate loses its race with a cold module graph or
 *  a re-hashed chunk on the shared dev server -- a retry repeats nothing the contract says; every assertion
 *  below still runs exactly once against a booted frame. Bounded so a test never overruns its own timeout. */
const BOOT_BUDGET_MS = 150_000;
const open = async (page: Page, e: Entry, theme = THEME) => {
  const deadline = Date.now() + BOOT_BUDGET_MS;
  for (;;) {
    try {
      await openOnce(page, e, theme);
      return;
    } catch (err) {
      if (Date.now() > deadline) throw err;
      await page.waitForTimeout(500);
    }
  }
};

const focusInPanel = (page: Page) =>
  page.evaluate(() => {
    const p = document.querySelector('[data-part="panel"]');
    return !!p && p.contains(document.activeElement);
  });
const activeIsInside = (page: Page, sel: string) =>
  page.evaluate((s) => !!document.activeElement?.closest?.(s), sel);

/** The five declared callbacks, installed IN the page. The channel emit is in-page, so a function survives
 *  it -- the harness's `setArgs` could not carry one across `page.evaluate`. */
const instrument = (page: Page, storyId: string, opts: { wireClose?: boolean; probeId?: string } = {}) =>
  page.evaluate(
    ({ id, wireClose, probeId }) =>
      new Promise<void>((done) => {
        const w = window as any;
        w.__ntl = { close: 0, click: [] as string[], mark: 0, retry: 0 };
        if (probeId && !document.getElementById(probeId)) {
          const probe = document.createElement('button');
          probe.id = probeId;
          probe.textContent = 'opener';
          document.body.appendChild(probe);
        }
        const ch = w.__STORYBOOK_ADDONS_CHANNEL__;
        ch.once('storyRendered', () => requestAnimationFrame(() => { const R = (window as any).__STORYBOOK_PREVIEW__?.currentRender; const P = ['loading', 'beforeEach', 'rendering', 'playing', 'afterEach']; const w = () => { const ph = R?.phase; if (typeof ph === 'string' && !P.includes(ph)) done(); else setTimeout(w, 50); }; w(); }));
        ch.emit('updateStoryArgs', {
          storyId: id,
          updatedArgs: {
            // The page owns `open`: the component only EMITS onClose, so a wired dismissal is the page
            // applying it -- which is what the contract's "closes the panel" describes.
            onClose: () => {
              w.__ntl.close += 1;
              if (wireClose) ch.emit('updateStoryArgs', { storyId: id, updatedArgs: { open: false } });
            },
            onNotificationClick: (n: any) => { w.__ntl.click.push(n.id); },
            onMarkAllRead: () => { w.__ntl.mark += 1; },
            onRetry: () => { w.__ntl.retry += 1; },
          },
        });
      }),
    { id: storyId, wireClose: opts.wireClose ?? false, probeId: opts.probeId ?? '' },
  );
const counters = (page: Page) => page.evaluate(() => (window as any).__ntl as { close: number; click: string[]; mark: number; retry: number });

// ── props[].effect — one test per declared effect, driving the effect's own `when` ────────────────────

test('notifications-list prop notifications: a read=false row renders the badge indicator, and null renders the error part with its retry and the error state @notifications-list', async ({ page }) => {
  await open(page, DEFAULT);
  // `when`: a notification has read=false -- the FIRST row is unread, so it carries the badge indicator.
  const first = items(page).first();
  await expect(first, 'the first row is the unread one the contract names').toHaveAttribute('data-state', /unread/);
  await expect(rowBadge(page), 'the unread row renders the badge indicator').toBeVisible();
  await expect(rowBadge(page), 'the badge carries the unread word, never the tone alone').toContainText(
    defaultMessage('notifications-list', 'unread'),
  );

  // `when`: notifications is null -- the sentinel is the page's failed load, not an empty list.
  await setArgs(page, DEFAULT.id, { notifications: null });
  await expect(root(page), 'the null sentinel is the error state, not the empty one').toHaveAttribute('data-state', /error/);
  await expect(errorPart(page), 'the error part renders').toBeVisible();
  await expect(retry(page), 'the error part keeps its retry control').toBeVisible();
});

test('notifications-list prop unreadCount=3 renders a trigger badge with 3 and announces the count @notifications-list', async ({ page }) => {
  await open(page, DEFAULT);
  await setArgs(page, DEFAULT.id, { unreadCount: 3 });
  await expect(headerBadge(page), 'the trigger renders the count it was given').toHaveText('3');
  await expect(headerBadge(page), 'the count is announced through a polite live region').toHaveAttribute('aria-live', 'polite');
});

test('notifications-list prop open=true renders the panel as a dialog and moves focus inside it @notifications-list', async ({ page }) => {
  await open(page, CLOSED);
  await expect(panel(page), 'the closed frame shows no panel').toBeHidden();
  await setArgs(page, CLOSED.id, { open: true });
  await expect(panel(page), 'the open frame renders the panel').toBeVisible();
  await expect(panel(page), 'the panel is a dialog').toHaveAttribute('role', 'dialog');
  await expect.poll(() => focusInPanel(page), 'focus moves inside the panel').toBe(true);
});

test('notifications-list prop loading=true renders skeleton rows and marks the body busy @notifications-list', async ({ page }) => {
  await open(page, DEFAULT);
  await setArgs(page, DEFAULT.id, { loading: true });
  await expect(body(page), 'the list announces it is busy').toHaveAttribute('aria-busy', 'true');
  expect(await body(page).locator('[data-part="skeleton"]').count(), 'skeleton rows stand in the list').toBeGreaterThan(0);
  expect(await items(page).count(), 'no real rows render while loading').toBe(0);
});

// ── keyboard — key by key ──────────────────────────────────────────────────────────────────────────────

test('notifications-list keyboard Escape emits the dismissal, closes the wired panel and returns focus to the opener @notifications-list', async ({ page }) => {
  await open(page, CLOSED);
  await instrument(page, CLOSED.id, { wireClose: true, probeId: 'ntl-opener' });
  await page.evaluate(() => (document.getElementById('ntl-opener') as HTMLElement).focus());
  await setArgs(page, CLOSED.id, { open: true });
  await expect(panel(page), 'the panel is open before the key').toBeVisible();

  await page.keyboard.press('Escape');
  expect((await counters(page)).close, 'Escape emits the dismissal').toBeGreaterThan(0);
  await expect(panel(page), 'the wired page closes the panel').toBeHidden();
  await expect.poll(
    () => page.evaluate(() => (document.activeElement as HTMLElement | null)?.id ?? null),
    'focus returns to the control that opened the panel',
  ).toBe('ntl-opener');
});

test('notifications-list keyboard Enter activates the focused notification @notifications-list', async ({ page }) => {
  await open(page, DEFAULT);
  await instrument(page, DEFAULT.id);
  await items(page).first().locator('button').focus();
  await page.keyboard.press('Enter');
  const c = await counters(page);
  expect(c.click, 'Enter activates the focused row').toEqual(['n-1']);
});

test('notifications-list keyboard Space activates the focused notification @notifications-list', async ({ page }) => {
  await open(page, DEFAULT);
  await instrument(page, DEFAULT.id);
  await items(page).first().locator('button').focus();
  await page.keyboard.press('Space');
  const c = await counters(page);
  expect(c.click, 'Space activates the focused row').toEqual(['n-1']);
});

test('notifications-list keyboard Tab cycles focus inside the panel @notifications-list', async ({ page }) => {
  await open(page, DEFAULT);
  await expect.poll(() => focusInPanel(page), 'focus starts inside the panel').toBe(true);
  for (let i = 0; i < 6; i += 1) {
    await page.keyboard.press('Tab');
    expect(await focusInPanel(page), `Tab ${i + 1} keeps focus inside the panel`).toBe(true);
  }
});

// ── focus — entry and return where the contract declares them ──────────────────────────────────────────

test('notifications-list focus.entry is the Mark all as read control, or the first item @notifications-list', async ({ page }) => {
  await open(page, DEFAULT);
  const onMarkAll = await activeIsInside(page, '[data-part="mark-all"]');
  const onFirstItem = await activeIsInside(page, `${UI} > [data-part="panel"] > [data-part="body"] > [data-part="item"]`);
  expect(onMarkAll || onFirstItem, 'focus enters on the Mark all control or the first item').toBe(true);
});

test('notifications-list focus.return restores focus to the control that opened the panel @notifications-list', async ({ page }) => {
  await open(page, CLOSED);
  await page.evaluate(() => {
    const probe = document.createElement('button');
    probe.id = 'ntl-return';
    probe.textContent = 'opener';
    document.body.appendChild(probe);
    probe.focus();
  });
  await setArgs(page, CLOSED.id, { open: true });
  await expect(panel(page), 'the panel opened from the focused control').toBeVisible();
  await setArgs(page, CLOSED.id, { open: false });
  await expect.poll(
    () => page.evaluate(() => (document.activeElement as HTMLElement | null)?.id ?? null),
    'focus returns to the control the panel opened from',
  ).toBe('ntl-return');
});

// ── states — each declared state's visible difference ──────────────────────────────────────────────────

test('notifications-list state open renders the panel the closed state hides @notifications-list', async ({ page }) => {
  await open(page, DEFAULT);
  await expect(root(page), 'the open state is on the root').toHaveAttribute('data-state', /open/);
  await expect(panel(page), 'the open frame renders the panel').toBeVisible();
  await open(page, CLOSED);
  await expect(root(page), 'the closed state is on the root').toHaveAttribute('data-state', /closed/);
  await expect(panel(page), 'the closed frame hides the panel').toBeHidden();
});

test('notifications-list state loading replaces the rows with skeleton rows @notifications-list', async ({ page }) => {
  await open(page, LOADING);
  await expect(root(page), 'the loading state is on the root').toHaveAttribute('data-state', /loading/);
  expect(await body(page).locator('[data-part="skeleton"]').count(), 'skeleton rows stand in the list').toBeGreaterThan(0);
  expect(await items(page).count(), 'the real rows are replaced, never shown beside the skeletons').toBe(0);
});

test('notifications-list state empty renders the empty note and hides the list @notifications-list', async ({ page }) => {
  await open(page, EMPTY);
  await expect(root(page), 'the empty state is on the root').toHaveAttribute('data-state', /empty/);
  await expect(emptyPart(page), 'the empty note renders').toBeVisible();
  await expect(body(page), 'the empty frame hides the list').toBeHidden();
  await expect(markAll(page), 'nothing is unread, so no mark-all control').toBeHidden();
});

test('notifications-list state error renders the error part with retry and hides the list @notifications-list', async ({ page }) => {
  await open(page, ERROR);
  await expect(root(page), 'the error state is on the root').toHaveAttribute('data-state', /error/);
  await expect(errorPart(page), 'the error frame renders').toBeVisible();
  await expect(retry(page), 'the error frame offers retry').toBeVisible();
  await expect(body(page), 'a failed load shows no list').toBeHidden();
});

// ── stress fixtures that apply — the contract stress-lists `notifications` ──────────────────────────────

for (const [kind, args] of Object.entries(stressArgs)) {
  const rows = (args.notifications ?? []) as { title?: string }[];
  test(`notifications-list stress notifications ${kind} renders every row it is given @notifications-list`, async ({ page }) => {
    await open(page, DEFAULT);
    await setArgs(page, DEFAULT.id, args);
    await expect(root(page), `the ${kind} frame is open`).toHaveAttribute('data-state', /open/);
    expect(await items(page).count(), `the ${kind} frame renders every row`).toBe(rows.length);
    if (rows[0]?.title) {
      await expect(items(page).first().locator('[data-part="title"]'), `the ${kind} title renders in full, never cut`).toHaveText(rows[0].title);
    }
  });
}
