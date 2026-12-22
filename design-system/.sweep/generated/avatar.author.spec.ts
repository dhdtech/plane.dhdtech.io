// Author spec for the "avatar" entry (§31). The generated avatar.spec.ts carries the generic layers
// (frame, text, sizing, contrast, motion); THIS file adds what only the contract's prose can say -- each
// props[].effect, the declared states' visible difference and the stress fixtures. Every title carries
// `@avatar`, so `--grep @avatar` selects exactly this file.
//
// The entry's `keyboard` map is empty and its `focus.entry`/`focus.return` are null, so there is no
// keyboard or focus fact to assert. `src`, `name`, `size`, `status`, `fallback` and `loading` each declare
// a non-null effect; the contract steps (`avatar:2:*`) state the exact values these mirror in the browser.
import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { openStory, setArgs, type Entry } from '../harness/story';
import { stressArgs, BROKEN_SRC } from '../../avatar/Avatar.fixtures';

const BASE = process.env.SB_URL ?? 'http://127.0.0.1:6006';
const INDEX = JSON.parse(readFileSync(process.env.SB_INDEX ?? 'storybook-static/index.json', 'utf8'));
const contract = JSON.parse(readFileSync(new URL('../../contract.json', import.meta.url), 'utf8'));
const C = (contract as any).components.find((k: any) => k.id === 'avatar');
const THEME = 'light';

const STORIES: Entry[] = (Object.values(INDEX.entries) as Entry[])
  .filter((e) => e.type === 'story' && e.title.endsWith('/Avatar'))
  .map((e) => ({ ...e, sizing: (C as any).sizing }));
const story = (name: string): Entry => {
  const e = STORIES.find((s) => s.name === name);
  if (!e) throw new Error(`the Avatar group has no "${name}" story`);
  return e;
};

const DEFAULT = story('Default');
const LOADING = story('Loading');
const ERROR = story('Error');

const part = (name: string) => `[data-part="${name}"]`;
const partOf = (page: Page, name: string) => page.locator(part(name)).first();

/** The declared size token resolved through a fresh probe -- never the literal 56 the token happens to be. */
const tokenPx = (page: Page, token: string) =>
  page.evaluate((token) => {
    const el = document.createElement('span');
    el.style.display = 'block';
    el.style.width = `var(${token})`;
    el.style.height = `var(${token})`;
    document.body.append(el);
    const w = el.getBoundingClientRect().width;
    el.remove();
    return w;
  }, token);

/** The same grapheme rule the component derives its initials with (Intl.Segmenter), read from the browser. */
const graphemes = (page: Page, value: string) =>
  page.evaluate((value) => {
    const Seg = (Intl as unknown as { Segmenter?: new (l?: string, o?: { granularity: 'grapheme' }) => { segment(v: string): Iterable<{ segment: string }> } }).Segmenter;
    return Seg ? [...new Seg('en', { granularity: 'grapheme' }).segment(value)].map((p) => p.segment) : [...value];
  }, value);

// ── props[].effect — one exact expect per declared effect ────────────────────────────────────────────

test('avatar prop src when missing renders the initials from name while the label carries the name @avatar', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await setArgs(page, DEFAULT.id, { name: 'Ada Lovelace', status: null, src: null });
  const initials = partOf(page, 'initials');
  const label = partOf(page, 'label');
  expect([await initials.textContent(), await label.textContent()]).toEqual(['AL', 'Ada Lovelace']);
});

test('avatar prop name sets the accessible name and the initials derive from it @avatar', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await setArgs(page, DEFAULT.id, { name: 'Grace Hopper', status: null, src: null });
  const root = partOf(page, 'root');
  const initials = partOf(page, 'initials');
  expect([await root.getAttribute('aria-label'), await initials.textContent()]).toEqual(['Grace Hopper', 'GH']);
});

test('avatar prop size=lg boxes the root at --component-avatar-size-lg with the initials inside it @avatar', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await setArgs(page, DEFAULT.id, { name: 'Ada Lovelace', status: null, src: null, size: 'lg' });
  // The ambient ds-mdb-bob transform is gated behind prefers-reduced-motion: no-preference, so a reduced
  // motion media emulation settles the frame to its layout box before it is measured.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const root = partOf(page, 'root');
  const initials = partOf(page, 'initials');
  const box = (await root.boundingBox())!;
  const inner = (await initials.boundingBox())!;
  const px = await tokenPx(page, '--component-avatar-size-lg');
  const inside = inner.x >= box.x - 1 && inner.x + inner.width <= box.x + box.width + 1 && inner.y >= box.y - 1 && inner.y + inner.height <= box.y + box.height + 1;
  expect([Math.round(box.width), Math.round(box.height), inside]).toEqual([Math.round(px), Math.round(px), true]);
});

test('avatar prop status renders the status dot in the badge part @avatar', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await setArgs(page, DEFAULT.id, { name: 'Ada Lovelace', status: 'busy', src: null });
  const badge = partOf(page, 'badge');
  expect([await badge.getAttribute('hidden'), await badge.locator('svg').count()]).toEqual([null, 1]);
});

test('avatar prop fallback renders in place of the initials when the image is unavailable @avatar', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await setArgs(page, DEFAULT.id, { name: 'Ada Lovelace', status: null, src: BROKEN_SRC, fallback: 'Sem imagem' });
  const root = partOf(page, 'root');
  await expect(root).toHaveAttribute('data-state', /error/);
  const initials = partOf(page, 'initials');
  expect([await initials.getAttribute('hidden'), await initials.textContent()]).toEqual([null, 'Se']);
});

test('avatar prop loading=true reaches data-state="loading" and draws the skeleton with no image mounted @avatar', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await setArgs(page, DEFAULT.id, { name: 'Ada Lovelace', status: null, src: BROKEN_SRC, loading: true });
  const root = partOf(page, 'root');
  expect([
    await root.getAttribute('data-state'),
    await root.locator('.ds-avatar-shimmer').count(),
    await root.locator('img').count(),
  ]).toEqual(['loading', 1, 0]);
});

// ── states — each declared state's visible difference ────────────────────────────────────────────────

test('avatar state loading paints the skeleton and withholds the initials @avatar', async ({ page }) => {
  await openStory(page, BASE, LOADING, THEME);
  const root = partOf(page, 'root');
  const initials = partOf(page, 'initials');
  // The loading frame differs from the resting frame by the shimmer it draws and the initials it hides.
  expect([
    await root.getAttribute('data-state'),
    await root.locator('.ds-avatar-shimmer').count(),
    await initials.isVisible(),
  ]).toEqual(['loading', 1, false]);
});

test('avatar state error carries data-state="error" and draws the initials with no image mounted @avatar', async ({ page }) => {
  await openStory(page, BASE, ERROR, THEME);
  const root = partOf(page, 'root');
  await expect(root).toHaveAttribute('data-state', /error/);
  const initials = partOf(page, 'initials');
  // The error frame differs from the resting frame by the state it carries and the failed image it unmounts.
  expect([await root.locator('img').count(), await initials.isVisible(), await initials.textContent()]).toEqual([0, true, 'AL']);
});

// ── stress fixtures that apply ───────────────────────────────────────────────────────────────────────

for (const [kind, value] of Object.entries(stressArgs) as [string, Record<string, unknown>][]) {
  const fallback = value['fallback'];
  const name = value['name'];

  if (typeof fallback === 'string') {
    test(`avatar stress fallback ${kind} renders the clamped fallback in place of the initials @avatar`, async ({ page }) => {
      await openStory(page, BASE, DEFAULT, THEME);
      await setArgs(page, DEFAULT.id, { name: 'Ada Lovelace', status: null, src: BROKEN_SRC, fallback });
      await expect(partOf(page, 'root')).toHaveAttribute('data-state', /error/);
      const expected = (await graphemes(page, fallback)).slice(0, 2).join('');
      expect(await partOf(page, 'initials').textContent()).toBe(expected);
    });
  } else if (typeof name === 'string') {
    test(`avatar stress name ${kind} keeps the full name accessible and derives the initials from it @avatar`, async ({ page }) => {
      await openStory(page, BASE, DEFAULT, THEME);
      await setArgs(page, DEFAULT.id, { name, status: null, src: null });
      const root = partOf(page, 'root');
      const text = (await partOf(page, 'initials').textContent()) ?? '';
      expect([
        await root.getAttribute('aria-label'),
        text.length > 0,
        (await graphemes(page, text)).length <= 2,
      ]).toEqual([name, true, true]);
    });
  }
}
