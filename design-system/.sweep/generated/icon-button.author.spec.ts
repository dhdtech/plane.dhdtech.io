// Author spec for the "icon-button" entry (§3 / §14). The generated icon-button.spec.ts carries the generic
// layers (frame, text, sizing, contrast, motion, gestures); THIS file adds what only the contract's prose
// can say -- each props[].effect, the keyboard map, the declared states' visible difference and the stress
// fixtures. Every title carries `@icon-button`, so `--grep @icon-button` selects exactly this file.
//
// Storybook has NO actions addon (`features.actions:false`), so a routed event is observed by installing
// the callback as an argument: `updateStoryArgs` is emitted on the preview channel IN-PAGE, so a function
// built here survives and fires when the component activates it.
import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { openStory, type Entry } from '../harness/story';

const BASE = process.env.SB_URL ?? 'http://127.0.0.1:6006';
const INDEX = JSON.parse(readFileSync(process.env.SB_INDEX ?? 'storybook-static/index.json', 'utf8'));
const contract = JSON.parse(readFileSync(new URL('../../contract.json', import.meta.url), 'utf8'));
const C = (contract as any).components.find((k: any) => k.id === 'icon-button');
const THEME = 'light';

const STORIES: Entry[] = (Object.values(INDEX.entries) as Entry[])
  .filter((e) => e.type === 'story' && e.title.endsWith('/IconButton'))
  .map((e) => ({ ...e, sizing: (C as any).sizing }));
const story = (name: string): Entry => {
  const e = STORIES.find((s) => s.name === name);
  if (!e) throw new Error(`the IconButton group has no "${name}" story`);
  return e;
};
const DEFAULT = story('Default');

const part = (name: string) => `[data-part="${name}"]`;
const partOf = (page: Page, name: string) => page.locator(part(name)).first();

// The contract's `label` stress vocabulary, from the generator's one source (sweep-specs.mjs STRESS).
const LABEL_STRESS: Record<string, string> = {
  'long-text': 'Supercalifragilisticexpialidocious '.repeat(8).trim(),
  emoji: 'Launch 🚀 Team 👩🏽‍💻 Done ✅',
  diacritics: 'Ação Çedilha Ñandú Übermäßig Ærø',
  rtl: 'مرحبا بالعالم — שלום עולם',
};

/** The resolved value of a token declaration — never a literal, which drifts. */
const tokenCss = (page: Page, prop: 'opacity', token: string) =>
  page.evaluate(([prop, token]) => {
    const probe = document.createElement('span');
    probe.style.setProperty(prop, `var(--${token})`);
    document.body.append(probe);
    const v = getComputedStyle(probe).getPropertyValue(prop);
    probe.remove();
    return v;
  }, [prop, token] as const);

/**
 * Drive args at runtime, installing the named callbacks as in-page functions so an activation's routed
 * event is observable without the actions addon. Waits for the re-render before returning.
 */
async function drive(page: Page, storyId: string, args: Record<string, unknown>, handlers: string[] = []) {
  await page.evaluate(({ storyId, args, handlers }) => new Promise<void>((done) => {
    const w = window as any;
    w.__iconButtonCalls = [];
    const next: Record<string, unknown> = { ...args };
    for (const h of handlers) next[h] = (...a: unknown[]) => w.__iconButtonCalls.push({ name: h, args: a });
    const ch = w.__STORYBOOK_ADDONS_CHANNEL__;
    ch.once('storyRendered', () => requestAnimationFrame(() => { const R = (window as any).__STORYBOOK_PREVIEW__?.currentRender; const P = ['loading', 'beforeEach', 'rendering', 'playing', 'afterEach']; const w = () => { const ph = R?.phase; if (typeof ph === 'string' && !P.includes(ph)) done(); else setTimeout(w, 50); }; w(); }));
    ch.emit('updateStoryArgs', { storyId, updatedArgs: next });
  }), { storyId, args, handlers });
}
const calls = (page: Page) => page.evaluate(() => (window as any).__iconButtonCalls as { name: string; args: unknown[] }[]);

// ── props[].effect — one exact expect per declared effect (size/style/tone declare null: asserted nowhere) ──

test('icon-button prop loading=true sets aria-busy, reveals the indicator and emits nothing on activation @icon-button', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await drive(page, DEFAULT.id, { loading: true }, ['onActivate']);
  const root = partOf(page, 'root');
  expect(await root.getAttribute('aria-busy'), 'a loading button carries aria-busy').toBe('true');
  expect(await partOf(page, 'indicator').isVisible(), 'the loading indicator renders').toBe(true);
  await root.click({ force: true });
  expect((await calls(page)).map((c) => c.name), 'a loading button emits nothing on activation').toEqual([]);
});

test('icon-button prop disabled=true makes the root unfocusable and emits nothing on activation @icon-button', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await drive(page, DEFAULT.id, { disabled: true }, ['onActivate']);
  const root = partOf(page, 'root');
  expect(await root.evaluate((el) => (el as HTMLButtonElement).disabled), 'a disabled button takes the native attribute').toBe(true);
  await root.evaluate((el) => (el as HTMLElement).focus());
  expect(await page.evaluate(() => document.activeElement?.getAttribute('data-part')), 'the disabled root refuses focus').not.toBe('root');
  await root.click({ force: true });
  expect((await calls(page)).map((c) => c.name), 'a disabled button emits nothing on activation').toEqual([]);
});

test('icon-button prop label is the accessible name and differs from every visible text @icon-button', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  const label = 'Duplicate row';
  await drive(page, DEFAULT.id, { label });
  const root = partOf(page, 'root');
  expect(await root.getAttribute('aria-label'), "the label is the root's accessible name").toBe(label);
  expect((await root.innerText()).trim(), 'the icon-only root renders no visible text, so the name differs from all of it').toBe('');
});

// ── keyboard — key by key ─────────────────────────────────────────────────────────────────────────────

for (const [key, press] of [['Enter', 'Enter'], ['Space', 'Space']] as const) {
  test(`icon-button keyboard ${key} activates the button @icon-button`, async ({ page }) => {
    await openStory(page, BASE, DEFAULT, THEME);
    await drive(page, DEFAULT.id, {}, ['onActivate']);
    const root = partOf(page, 'root');
    await root.focus();
    await page.keyboard.press(press);
    expect((await calls(page)).map((c) => c.name), `${key} activates the button`).toContain('onActivate');
  });
}

// ── focus — the contract declares focus.entry and focus.return as null, so nothing is asserted here ─────

// ── states — each declared state's visible difference ────────────────────────────────────────────────

test('icon-button state loading reveals the indicator the resting frame hides @icon-button', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await expect(partOf(page, 'indicator'), 'the indicator slot is hidden at rest').toBeHidden();
  await drive(page, DEFAULT.id, { loading: true });
  expect(await partOf(page, 'root').getAttribute('data-state'), 'the loading state is carried').toContain('loading');
  await expect(partOf(page, 'indicator'), 'the loading state reveals the indicator').toBeVisible();
});

test('icon-button state disabled paints the disabled opacity @icon-button', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  const root = partOf(page, 'root');
  expect(await root.evaluate((el) => getComputedStyle(el).opacity), 'the resting root is fully opaque').toBe('1');
  await drive(page, DEFAULT.id, { disabled: true });
  expect(await root.getAttribute('data-state'), 'the disabled state is carried').toContain('disabled');
  expect(await root.evaluate((el) => getComputedStyle(el).opacity), 'the disabled state paints the disabled token').toBe(await tokenCss(page, 'opacity', 'opacity-disabled'));
});

test('icon-button state active scales the root while the pointer is held @icon-button', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  const root = partOf(page, 'root');
  await expect(root, 'the resting root is unscaled').toHaveCSS('scale', 'none');
  const box = (await root.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await expect(root, 'a held pointer puts the button in its pressed state').toHaveAttribute('data-state', /active/);
  await expect(root, 'the pressed state visibly shrinks the root').toHaveCSS('scale', '0.97');
  await page.mouse.up();
});

// ── stress fixtures that apply — the label vocabulary the contract declares ─────────────────────────────

for (const [kind, value] of Object.entries(LABEL_STRESS)) {
  test(`icon-button stress label ${kind} keeps the string as the accessible name, unrendered @icon-button`, async ({ page }) => {
    await openStory(page, BASE, DEFAULT, THEME);
    await drive(page, DEFAULT.id, { label: value });
    const root = partOf(page, 'root');
    expect(await root.getAttribute('aria-label'), `the ${kind} label is the accessible name in full`).toBe(value);
    expect((await root.innerText()).trim(), `the ${kind} label is never rendered as visible text`).toBe('');
  });
}
