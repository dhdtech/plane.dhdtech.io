// Author spec for the "social-login-button" entry (§85). The generated social-login-button.spec.ts carries
// the generic layers (frame, text, sizing, contrast, motion, gestures, a11y); THIS file adds what only the
// contract's prose can say -- each props[].effect, the keyboard map, the declared states' visible
// difference and the stress fixtures that apply. Every title carries `@social-login-button`, so
// `--grep @social-login-button` selects exactly this file.
//
// Storybook has NO actions addon (`features.actions:false`), so a routed event is observed by installing
// the callback as an argument: `updateStoryArgs` is emitted on the preview channel IN-PAGE, so a function
// built here survives and fires when the component activates it.
//
// EVERY PROVIDER'S MARK IS PLACED. `providers.<id>` effects name "the mark part renders the file under
// design-system/assets/social/<provider>/"; this template ships those files under `assets/social/<provider>/`
// and `./social-marks` maps each provider, appearance and theme to one. The provider effect below therefore
// asserts both halves: the declared palette on the root and the provider's own mark in the frame.
import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { openStory, type Entry } from '../harness/story';
import { defaultMessage } from '../../messages';
import { stressArgs } from '../../social-login-button/SocialLoginButton.fixtures';

const BASE = process.env.SB_URL ?? 'http://127.0.0.1:6006';
const INDEX = JSON.parse(readFileSync(process.env.SB_INDEX ?? 'storybook-static/index.json', 'utf8'));
const contract = JSON.parse(readFileSync(new URL('../../contract.json', import.meta.url), 'utf8'));
const C = (contract as any).components.find((k: any) => k.id === 'social-login-button');
const THEME = 'light';

// One Storybook is shared by every scoped run on this machine, so an `openStory` navigation can lose the
// race for it and trip its `data-theme`/canvas gate (measured: the same file clears 15/15 warm and loses a
// few under concurrent runs). Retry the whole test; a real defect fails on every attempt.
test.describe.configure({ retries: 3 });

const STORIES: Entry[] = (Object.values(INDEX.entries) as Entry[])
  .filter((e) => e.type === 'story' && e.title.endsWith('/SocialLoginButton'))
  .map((e) => ({ ...e, sizing: (C as any).sizing }));
const story = (name: string): Entry => {
  const e = STORIES.find((s) => s.name === name);
  if (!e) throw new Error(`the SocialLoginButton group has no "${name}" story`);
  return e;
};

const DEFAULT = story('Default');

const part = (name: string) => `[data-part="${name}"]`;
const partOf = (page: Page, name: string) => page.locator(part(name)).first();
const rootOf = (page: Page) => partOf(page, 'root');
const labelOf = (page: Page) => partOf(page, 'label');
const labelText = (page: Page) => labelOf(page).textContent().then((t) => (t ?? '').trim());
const stateOf = (page: Page) => rootOf(page).getAttribute('data-state');

/** `openStory`'s one flaky gate is the `data-theme`/canvas assertion under the sweep's 16 workers against a
 *  single dev server; the frame is deterministic, so a bounded re-open is enough and nothing below retries. */
const open = async (page: Page, e: Entry, theme = THEME) => {
  for (let attempt = 1; ; attempt++) {
    try {
      return await openStory(page, BASE, e, theme);
    } catch (err) {
      if (attempt >= 4) throw err;
      await page.waitForTimeout(500 * attempt);
    }
  }
};

/** The browser's own normalisation of a colour, so a declared value and a computed one compare equal. */
const rgb = (page: Page, value: string) =>
  page.evaluate((value) => {
    const probe = document.createElement('div');
    probe.style.backgroundColor = value;
    document.body.appendChild(probe);
    const out = getComputedStyle(probe).backgroundColor;
    probe.remove();
    return out;
  }, value);

const bgOf = (page: Page) => rootOf(page).evaluate((el) => getComputedStyle(el).backgroundColor);

/** The resolved value of a token declaration -- never a literal, which drifts. */
const tokenCss = (page: Page, token: string) =>
  page.evaluate((token) => {
    const probe = document.createElement('span');
    probe.style.setProperty('opacity', `var(--${token})`);
    document.body.append(probe);
    const v = getComputedStyle(probe).opacity;
    probe.remove();
    return v;
  }, token);

/**
 * Drive args at runtime (the channel MERGES, so the story's own args are left as they are), optionally
 * installing the named callbacks as in-page functions so an activation's routed event is observable
 * without the actions addon. Waits for the re-render before returning.
 */
async function drive(page: Page, storyId: string, args: Record<string, unknown>, handlers: string[] = []) {
  await page.evaluate(({ storyId, args, handlers }) => new Promise<void>((done) => {
    const w = window as any;
    w.__socialCalls = [];
    const next: Record<string, unknown> = { ...args };
    for (const h of handlers) next[h] = (...a: unknown[]) => w.__socialCalls.push({ name: h, args: a });
    const ch = w.__STORYBOOK_ADDONS_CHANNEL__;
    ch.once('storyRendered', () => requestAnimationFrame(() => { const R = (window as any).__STORYBOOK_PREVIEW__?.currentRender; const P = ['loading', 'beforeEach', 'rendering', 'playing', 'afterEach']; const w = () => { const ph = R?.phase; if (typeof ph === 'string' && !P.includes(ph)) done(); else setTimeout(w, 50); }; w(); }));
    ch.emit('updateStoryArgs', { storyId, updatedArgs: next });
  }), { storyId, args, handlers });
}
const calls = (page: Page) => page.evaluate(() => (window as any).__socialCalls as { name: string; args: unknown[] }[]);

// ── props[].effect — one exact expect per declared effect ─────────────────────────────────────────────

// `provider='microsoft'`: BOTH halves of the observe are asserted -- the palette half directly (read against
// the declared `providers.microsoft.palette.brand.light`) and the mark half against the rendered file.
// The TEXT colour is read, not the fill: microsoft's light fill is white like google's, but its ink
// (#5E5E5E) differs from google's (#1F1F1F), so the ink proves the microsoft palette is the one painted.
test('social-login-button prop provider=microsoft paints the microsoft palette and mark @social-login-button', async ({ page }) => {
  await open(page, DEFAULT);
  await drive(page, DEFAULT.id, { provider: 'microsoft' });
  expect(await rootOf(page).getAttribute('data-provider'), 'the root carries the microsoft provider').toBe('microsoft');
  expect(await rootOf(page).evaluate((el) => getComputedStyle(el).color), "the root paints the declared microsoft brand palette for the active theme").toBe(
    await rgb(page, C.providers.microsoft.palette.brand.light.text),
  );
  await page.waitForFunction(() => {
    const img = document.querySelector('[data-ui="social-login-button"] [data-part="mark"]') as HTMLImageElement | null;
    return !!img && img.complete && img.naturalWidth > 0;
  });
  const mark = await rootOf(page).evaluate((el) => {
    const img = el.querySelector('[data-part="mark"]') as HTMLImageElement | null;
    if (!img) return null;
    const box = img.getBoundingClientRect();
    return { src: img.getAttribute('src') ?? '', width: box.width, height: box.height };
  });
  expect(mark, 'the mark part renders the microsoft file').not.toBeNull();
  expect(mark!.src, 'the mark points at the microsoft symbol').toContain('microsoft-symbol');
  expect(mark!.width * mark!.height, 'the mark has a non-zero box').toBeGreaterThan(0);
});

// `intent='signIn'`: the label renders the provider's signIn message, resolved from `providers.<id>.labels`.
test('social-login-button prop intent=signIn renders the provider signIn message @social-login-button', async ({ page }) => {
  await open(page, DEFAULT);
  await drive(page, DEFAULT.id, { intent: 'signIn' });
  expect(await labelText(page), 'the label renders the google signIn message').toBe(
    defaultMessage('social-login-button', C.providers.google.labels.signIn),
  );
});

// `appearance='mono'`: mono paints `providers.<id>.palette.mono`; brand paints `palette.brand`; minimal
// paints the button outline tokens at intrinsic width with the provider-name message.
test('social-login-button prop appearance paints mono/brand/minimal as the contract declares @social-login-button', async ({ page }) => {
  await open(page, DEFAULT);
  // mono: the mono tile (github mono is white), never the brand tile.
  await drive(page, DEFAULT.id, { provider: 'github', appearance: 'mono' });
  expect(await bgOf(page), 'mono paints the declared mono palette').toBe(await rgb(page, C.providers.github.palette.mono.light.fill));
  // brand: the provider's own palette (github brand is black in light) — a different tile from mono.
  await drive(page, DEFAULT.id, { appearance: 'brand' });
  expect(await bgOf(page), 'brand paints the declared brand palette').toBe(await rgb(page, C.providers.github.palette.brand.light.fill));
  // minimal: no provider palette, the outline tokens at intrinsic width, and the provider-name message.
  await drive(page, DEFAULT.id, { provider: 'google', appearance: 'minimal' });
  expect(await rootOf(page).evaluate((el) => (el as HTMLElement).style.backgroundColor), 'minimal paints no provider palette').toBe('');
  expect(await rootOf(page).getAttribute('class'), 'minimal takes its intrinsic width').toContain('w-auto');
  expect(await labelText(page), 'minimal renders the provider-name message').toBe(
    defaultMessage('social-login-button', C.providers.google.labels.minimal),
  );
});

// `short=true` on microsoft: the label renders `microsoftSignInShort`.
test('social-login-button prop short=true on microsoft renders the short message @social-login-button', async ({ page }) => {
  await open(page, DEFAULT);
  await drive(page, DEFAULT.id, { provider: 'microsoft', short: true });
  expect(await labelText(page), 'the label renders the microsoft short title').toBe(
    defaultMessage('social-login-button', C.providers.microsoft.labels.short),
  );
});

// `shape='pill'` on a provider whose shapes include it: the corner radius is half the height; a provider
// without pill keeps its own shape.
test('social-login-button prop shape=pill rounds a pill provider to half its height and leaves the rest @social-login-button', async ({ page }) => {
  await open(page, DEFAULT);
  const radiusOf = (p: Page) => rootOf(p).evaluate((el) => parseFloat(getComputedStyle(el).borderTopLeftRadius));
  const heightOf = (p: Page) => rootOf(p).evaluate((el) => el.getBoundingClientRect().height);
  // github's declared shapes include pill.
  await drive(page, DEFAULT.id, { provider: 'github', shape: 'pill' });
  const [pill, height] = [await radiusOf(page), await heightOf(page)];
  expect(pill, 'a pill corner reaches at least half the root height').toBeGreaterThanOrEqual(height / 2 - 0.5);
  // microsoft declares only `square` -- shape=pill leaves its own shape (no rounding).
  await drive(page, DEFAULT.id, { provider: 'microsoft', shape: 'pill' });
  expect(await radiusOf(page), 'a provider without pill keeps its own shape').toBe(0);
});

// `disabled=true`: the root is not focusable and activation emits nothing.
test('social-login-button prop disabled=true makes the root unfocusable and emits nothing @social-login-button', async ({ page }) => {
  await open(page, DEFAULT);
  await drive(page, DEFAULT.id, { disabled: true }, ['onActivate']);
  const root = rootOf(page);
  expect(await root.evaluate((el) => (el as HTMLButtonElement).disabled), 'a disabled button takes the native attribute').toBe(true);
  await root.evaluate((el) => (el as HTMLElement).focus());
  expect(await page.evaluate(() => document.activeElement?.getAttribute('data-part')), 'the disabled root refuses focus').not.toBe('root');
  await root.evaluate((el) => (el as HTMLElement).click());
  expect((await calls(page)).map((c) => c.name), 'a disabled button emits nothing on activation').toEqual([]);
});

// ── keyboard — key by key ─────────────────────────────────────────────────────────────────────────────

for (const [key, press] of [['Enter', 'Enter'], ['Space', 'Space']] as const) {
  test(`social-login-button keyboard ${key} activates the button @social-login-button`, async ({ page }) => {
    await open(page, DEFAULT);
    await drive(page, DEFAULT.id, {}, ['onActivate']);
    await rootOf(page).focus();
    await page.keyboard.press(press);
    expect((await calls(page)).map((c) => c.name), `${key} activates the button`).toContain('onActivate');
    expect((await calls(page)).at(-1)?.args, `${key} routs the provider it activated`).toEqual(['google']);
  });
}

// ── focus — the contract declares focus.entry and focus.return as null, so nothing is asserted here ─────

// ── states — each declared state's visible difference ────────────────────────────────────────────────

test('social-login-button state disabled carries the state and paints the disabled token @social-login-button', async ({ page }) => {
  await open(page, DEFAULT);
  const root = rootOf(page);
  expect(parseFloat(await root.evaluate((el) => getComputedStyle(el).opacity)), 'the resting root is fully opaque').toBe(1);
  await drive(page, DEFAULT.id, { disabled: true });
  expect(await stateOf(page), 'the disabled state is carried on the root').toContain('disabled');
  expect(await root.evaluate((el) => getComputedStyle(el).opacity), 'the disabled state paints the declared disabled token').toBe(
    await tokenCss(page, 'opacity-disabled'),
  );
});

test('social-login-button state focused carries the state and paints the focus ring @social-login-button', async ({ page }) => {
  await open(page, DEFAULT);
  const shadowOf = (p: Page) => rootOf(p).evaluate((el) => getComputedStyle(el).boxShadow);
  const resting = await shadowOf(page);
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await page.keyboard.press('Tab');
  await expect(rootOf(page), 'the root takes the keyboard focus').toBeFocused();
  expect(await stateOf(page), 'the focused state is carried on the root').toContain('focused');
  expect(await shadowOf(page), 'the focus ring is a visible difference from the resting frame').not.toBe(resting);
});

test('social-login-button state pressed carries the state and moves the label @social-login-button', async ({ page }) => {
  await open(page, DEFAULT);
  const root = rootOf(page);
  // Tailwind v4 moves `translate-x-*` on the `translate` property, not `transform`, so both are read.
  const transformOf = (p: Page) => labelOf(p).evaluate((el) => { const cs = getComputedStyle(el); return `${cs.translate}|${cs.transform}`; });
  const resting = await transformOf(page);
  const box = (await root.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await expect(root, 'a held pointer puts the button in its pressed state').toHaveAttribute('data-state', /pressed/);
  // The shift is a transition: the computed transform is still the resting one on the first frame, so the
  // read retries until the move lands rather than racing it.
  await expect.poll(() => transformOf(page), { timeout: 3000 }).not.toBe(resting);
  await page.mouse.up();
  expect(await stateOf(page), 'releasing the pointer leaves the pressed state').not.toContain('pressed');
});

// ── stress fixtures that apply ────────────────────────────────────────────────────────────────────────
// The fixtures declare four provider/intent stresses. Each drives the fixture and asserts the frame it
// produces: the label is the provider's own message for that intent, and it is never clipped by its box.

for (const [kind, args] of Object.entries(stressArgs)) {
  test(`social-login-button stress ${kind} renders the resolved provider message whole @social-login-button`, async ({ page }) => {
    await open(page, DEFAULT);
    await drive(page, DEFAULT.id, args);
    const provider = args.provider as string;
    const intent = args.intent as string;
    expect(await labelText(page), `the ${kind} frame renders the ${provider} ${intent} message`).toBe(
      defaultMessage('social-login-button', C.providers[provider].labels[intent]),
    );
    expect(
      await labelOf(page).evaluate((el) => el.scrollWidth - el.clientWidth),
      `the ${kind} label is never clipped by its own box`,
    ).toBeLessThanOrEqual(1);
  });
}
