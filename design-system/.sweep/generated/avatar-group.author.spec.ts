// Author spec for the "avatar-group" entry (§31). The generated avatar-group.spec.ts carries the
// generic layers (frame, text, sizing, contrast, motion, gestures); THIS file adds what only the
// contract's prose can say -- each props[].effect, the one declared event and the stress fixtures.
// The contract declares NO keyboard map (`keyboard` is empty), NO focus entry/return (`focus` is null)
// and NO state vocabulary (`states` is []), so none of those are asserted: nothing is asserted that the
// contract did not state. Every title carries `@avatar-group`, so `--grep @avatar-group` selects it.
//
// Storybook has NO actions addon (`features.actions:false`), so a routed event is observed by installing
// the callback as an argument: `updateStoryArgs` is emitted on the preview channel IN-PAGE, so a function
// built here survives and fires when the component activates it.
import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { openStory, type Entry } from '../harness/story';
import { TEAM, stressArgs } from '../../avatar-group/AvatarGroup.fixtures';

const BASE = process.env.SB_URL ?? 'http://127.0.0.1:6006';
const INDEX = JSON.parse(readFileSync(process.env.SB_INDEX ?? 'storybook-static/index.json', 'utf8'));
const contract = JSON.parse(readFileSync(new URL('../../contract.json', import.meta.url), 'utf8'));
const C = (contract as any).components.find((k: any) => k.id === 'avatar-group');
const THEME = 'light';

const STORIES: Entry[] = (Object.values(INDEX.entries) as Entry[])
  .filter((e) => e.type === 'story' && e.title.endsWith('/AvatarGroup'))
  .map((e) => ({ ...e, sizing: (C as any).sizing }));
const story = (name: string): Entry => {
  const e = STORIES.find((s) => s.name === name);
  if (!e) throw new Error(`the AvatarGroup group has no "${name}" story`);
  return e;
};

const DEFAULT = story('Default');
const MAX = story('Max');

/** The `+N` badge is the ONE `button[data-part="badge"]`: the composed Avatar carries a `span[data-part="badge"]`
 *  of its own (its status dot), so a bare `[data-part="badge"]` reaches the wrong node. The contract declares
 *  this part's element `button`, and it is the control the overflow event routes from. */
const overflowBadge = (page: Page) => page.locator('button[data-part="badge"]').first();

/**
 * Drive args at runtime, installing the named callbacks as in-page functions so an activation's routed
 * event is observable without the actions addon. Waits for the re-render before returning.
 */
async function drive(page: Page, storyId: string, args: Record<string, unknown>, handlers: string[] = []) {
  await page.evaluate(({ storyId, args, handlers }) => new Promise<void>((done) => {
    const w = window as any;
    w.__agCalls = [];
    const next: Record<string, unknown> = { ...args };
    for (const h of handlers) next[h] = (...a: unknown[]) => w.__agCalls.push({ name: h, args: a });
    const ch = w.__STORYBOOK_ADDONS_CHANNEL__;
    ch.once('storyRendered', () => requestAnimationFrame(() => { const R = (window as any).__STORYBOOK_PREVIEW__?.currentRender; const P = ['loading', 'beforeEach', 'rendering', 'playing', 'afterEach']; const w = () => { const ph = R?.phase; if (typeof ph === 'string' && !P.includes(ph)) done(); else setTimeout(w, 50); }; w(); }));
    ch.emit('updateStoryArgs', { storyId, updatedArgs: next });
  }), { storyId, args, handlers });
}
const calls = (page: Page) => page.evaluate(() => (window as any).__agCalls as { name: string; args: unknown[] }[]);

/** The frame as the component renders it: the stack's item slots, the `+N` badge and the roster list. */
const frame = (page: Page): Promise<any> => page.evaluate(() => {
  const root = document.querySelector<HTMLElement>('[data-part="root"]');
  // Scoped to the button: the composed Avatar renders its own `span[data-part="badge"]` status dot, which
  // sits earlier in the DOM and would win an unscoped `[data-part="badge"]`.
  const badge = document.querySelector<HTMLElement>('button[data-part="badge"]');
  const roster = root?.querySelector('ul') ?? null;
  const shown = (el: Element | null) => !!el && el.getClientRects().length > 0;
  return {
    items: [...document.querySelectorAll<HTMLElement>('[data-part="item"]')].map((el) => ({
      title: el.getAttribute('title'),
      text: (el.textContent ?? '').trim(),
    })),
    badge: badge
      ? {
          shown: shown(badge),
          tag: badge.tagName.toLowerCase(),
          text: (badge.textContent ?? '').trim(),
          ariaLabel: badge.getAttribute('aria-label'),
          dataCount: badge.getAttribute('data-count'),
        }
      : null,
    roster: roster
      ? {
          shown: shown(roster),
          state: roster.getAttribute('data-state'),
          members: [...roster.querySelectorAll<HTMLElement>('[data-part="member"]')].map((el) => (el.textContent ?? '').trim()),
        }
      : null,
  };
});

// ── props[].effect — one exact assertion per declared effect ─────────────────────────────────────────

test('avatar-group prop avatars renders the +N overflow badge when the list is longer than the slots @avatar-group', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  const f = await frame(page);
  expect(f.items.length, 'the rendered slots are fewer than the list, so the rest overflow').toBeLessThan(TEAM.length);
  expect(f.badge?.shown, 'a badge part renders in the frame, standing for the overflow').toBe(true);
  expect(f.badge?.text, 'the badge reads the +N overflow count').toBe(`+${TEAM.length - f.items.length}`);
});

test('avatar-group prop max=3 renders three item parts and a badge reading +4 whose name is that count @avatar-group', async ({ page }) => {
  await openStory(page, BASE, MAX, THEME);
  const f = await frame(page);
  expect(f.items.length, 'max caps the stack at three of the seven entries').toBe(3);
  expect(f.badge?.text, 'the +N accounts for the avatars max hides').toBe('+4');
  expect(f.badge?.ariaLabel, "the badge's accessible name is the count it stands for").toBe('+4');
  expect(f.badge?.dataCount, 'the bare count rides beside the visible label').toBe('4');
});

// ── the one declared event — activate on the badge ────────────────────────────────────────────────────

test('avatar-group event onOverflowClick fires when the +N badge is activated @avatar-group', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await drive(page, DEFAULT.id, {}, ['onOverflowClick']);
  const badge = overflowBadge(page);
  await expect(badge, 'the +N badge is present to be activated').toBeAttached();
  await badge.evaluate((el) => (el as HTMLElement).click());
  expect((await calls(page)).map((c) => c.name), 'activating the +N badge emits onOverflowClick').toContain('onOverflowClick');
});

// ── stress fixtures that apply — the `avatars` list, kind by kind ─────────────────────────────────────

test('avatar-group stress avatars empty renders no item and stands the badge down @avatar-group', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await drive(page, DEFAULT.id, { avatars: (stressArgs.empty as any).avatars });
  const f = await frame(page);
  expect(f.items.length, 'an empty list is no item').toBe(0);
  expect(f.badge?.shown, 'nothing overflows, so the +N badge is not on the screen').toBe(false);
});

test('avatar-group stress avatars one renders the single item and stands the badge down @avatar-group', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await drive(page, DEFAULT.id, { avatars: (stressArgs.one as any).avatars });
  const f = await frame(page);
  expect(f.items.length, 'one avatar is one item').toBe(1);
  expect(f.badge?.shown, 'one avatar overflows nothing, so the +N badge is not on the screen').toBe(false);
});

test('avatar-group stress avatars many overflows the cap and counts the rest on the badge @avatar-group', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  const many = (stressArgs.many as any).avatars as unknown[];
  await drive(page, DEFAULT.id, { avatars: many });
  const f = await frame(page);
  expect(f.items.length, 'the slots are capped, so the stack holds fewer than the list').toBeLessThan(many.length);
  expect(f.badge?.shown, 'the +N badge renders for the overflow').toBe(true);
  expect(f.badge?.text, 'and reads the exact count it stands for').toBe(`+${many.length - f.items.length}`);
});

for (const kind of ['long-text', 'emoji', 'diacritics', 'rtl'] as const) {
  test(`avatar-group stress avatars ${kind} carries each name whole on its item @avatar-group`, async ({ page }) => {
    await openStory(page, BASE, DEFAULT, THEME);
    const people = (stressArgs[kind] as any).avatars as { name: string }[];
    await drive(page, DEFAULT.id, { avatars: people });
    const f = await frame(page);
    expect(f.items.map((i: any) => i.title), `the ${kind} names ride on the items in full, never cut`).toEqual(people.map((p) => p.name));
  });
}
