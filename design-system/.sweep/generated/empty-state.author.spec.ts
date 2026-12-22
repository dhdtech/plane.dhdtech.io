// Author spec for the "empty-state" entry (§19). The generated empty-state.spec.ts carries the generic
// layers (frame, text, sizing, contrast, motion, gestures); THIS file adds what only the contract's prose
// can say -- each props[].effect, the keyboard map, the declared state's visible difference and the stress
// fixtures. Every title carries `@empty-state`, so `--grep @empty-state` selects exactly this file.
//
// Storybook has NO actions addon (`features.actions:false`), so a routed effect is observed by installing
// the callback as an argument: `updateStoryArgs` is emitted on the preview channel IN-PAGE, so a function
// built here survives and fires when the component activates it.
import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { openStory, type Entry } from '../harness/story';
import { stressArgs } from '../../empty-state/EmptyState.fixtures';

const BASE = process.env.SB_URL ?? 'http://127.0.0.1:6006';
const INDEX = JSON.parse(readFileSync(process.env.SB_INDEX ?? 'storybook-static/index.json', 'utf8'));
const contract = JSON.parse(readFileSync(new URL('../../contract.json', import.meta.url), 'utf8'));
const C = (contract as any).components.find((k: any) => k.id === 'empty-state');
const THEME = 'light';

const STORIES: Entry[] = (Object.values(INDEX.entries) as Entry[])
  .filter((e) => e.type === 'story' && e.title.endsWith('/EmptyState'))
  .map((e) => ({ ...e, sizing: (C as any).sizing }));
const story = (name: string): Entry => {
  const e = STORIES.find((s) => s.name === name);
  if (!e) throw new Error(`the EmptyState group has no "${name}" story`);
  return e;
};

const DEFAULT = story('Default');
const EMPTY = story('Empty');

const part = (name: string) => `[data-part="${name}"]`;
const partOf = (page: Page, name: string) => page.locator(part(name)).first();
const textOf = (page: Page, name: string) => partOf(page, name).textContent();

/**
 * Drive args at runtime, installing the named callbacks as in-page functions so an activation's routed
 * effect is observable without the actions addon. Waits for the re-render before returning.
 */
async function drive(page: Page, storyId: string, args: Record<string, unknown>, handlers: string[] = []) {
  await page.evaluate(({ storyId, args, handlers }) => new Promise<void>((done) => {
    const w = window as any;
    w.__emptyCalls = [];
    const next: Record<string, unknown> = { ...args };
    for (const h of handlers) next[h] = (...a: unknown[]) => w.__emptyCalls.push({ name: h, args: a });
    const ch = w.__STORYBOOK_ADDONS_CHANNEL__;
    ch.once('storyRendered', () => requestAnimationFrame(() => { const R = (window as any).__STORYBOOK_PREVIEW__?.currentRender; const P = ['loading', 'beforeEach', 'rendering', 'playing', 'afterEach']; const w = () => { const ph = R?.phase; if (typeof ph === 'string' && !P.includes(ph)) done(); else setTimeout(w, 50); }; w(); }));
    ch.emit('updateStoryArgs', { storyId, updatedArgs: next });
  }), { storyId, args, handlers });
}
const calls = (page: Page) => page.evaluate(() => (window as any).__emptyCalls as { name: string; args: unknown[] }[]);

// ── props[].effect — one exact expect per declared effect ────────────────────────────────────────────

test('empty-state prop icon set renders that named glyph in the icon part @empty-state', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await drive(page, DEFAULT.id, { icon: 'folder' });
  const icon = partOf(page, 'icon');
  await expect(icon, 'the icon part renders the named glyph').toBeVisible();
  expect(await icon.locator('svg').count(), 'the named glyph is drawn inside the icon part').toBeGreaterThan(0);
});

test('empty-state prop title set is the header text and names the state @empty-state', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  const title = 'Review queue';
  await drive(page, DEFAULT.id, { title });
  expect(await textOf(page, 'header'), 'the header element text equals title').toBe(title);
  const labelledby = await partOf(page, 'root').getAttribute('aria-labelledby');
  const name = await page.evaluate((id) => (id ? document.getElementById(id)?.textContent ?? null : null), labelledby);
  expect(name, 'the header names the state').toBe(title);
});

test('empty-state prop description set is the body text @empty-state', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  const description = 'Create your first project to start tracking its work.';
  await drive(page, DEFAULT.id, { description });
  expect(await textOf(page, 'body'), 'the body element text equals description').toBe(description);
});

test('empty-state prop action set renders the trigger and its activation calls action @empty-state', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await drive(page, DEFAULT.id, {}, ['action']);
  const trigger = partOf(page, 'trigger');
  await expect(trigger, 'the trigger part renders when action is set').toBeVisible();
  await trigger.click();
  expect((await calls(page)).map((c) => c.name), 'activating the trigger calls action').toContain('action');
});

test('empty-state prop actionLabel set is the trigger text, and unset falls back to the catalogue default @empty-state', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await drive(page, DEFAULT.id, { actionLabel: 'Create project' }, ['action']);
  expect(await textOf(page, 'trigger'), 'the trigger text equals actionLabel').toBe('Create project');
  await drive(page, DEFAULT.id, { actionLabel: null }, ['action']);
  expect(await textOf(page, 'trigger'), "unset, it is the messages catalogue's empty-state action default").toBe('Get started');
});

// ── keyboard — key by key ─────────────────────────────────────────────────────────────────────────────

for (const [key, press] of [['Enter', 'Enter'], ['Space', 'Space']] as const) {
  test(`empty-state keyboard ${key} activates the action @empty-state`, async ({ page }) => {
    await openStory(page, BASE, DEFAULT, THEME);
    await drive(page, DEFAULT.id, {}, ['action']);
    await partOf(page, 'trigger').focus();
    await page.keyboard.press(press);
    expect((await calls(page)).map((c) => c.name), `${key} activates the action`).toContain('action');
  });
}

// focus.entry and focus.return are null in the contract, so nothing is asserted here — assert nothing you
// were not told.

// ── states — the declared state's visible difference ─────────────────────────────────────────────────

test('empty-state state empty paints a visible difference @empty-state', async ({ page }) => {
  await openStory(page, BASE, EMPTY, THEME);
  const root = partOf(page, 'root');
  expect(await root.getAttribute('data-state'), 'the state is what this component IS').toBe('empty');
  const painted = await root.boundingBox();
  expect((painted?.width ?? 0) * (painted?.height ?? 0), 'the empty frame paints its message and mark').toBeGreaterThan(0);
  // Strip the frame's own content: the declared state keeps its carrier, but the frame it paints collapses,
  // so the empty state's content is a visible difference and not just a data attribute.
  await drive(page, EMPTY.id, { icon: '', title: '', description: '', action: null, actionLabel: null });
  const bare = await root.boundingBox();
  expect((bare?.width ?? 0) * (bare?.height ?? 0), 'the empty frame is visibly taller than a bare frame').toBeLessThan(
    (painted?.width ?? 0) * (painted?.height ?? 0),
  );
});

// ── stress fixtures that apply ────────────────────────────────────────────────────────────────────────

for (const [kind, args] of Object.entries(stressArgs) as [string, Record<string, unknown>][]) {
  const title = args.title as string;
  const description = args.description as string;
  const actionLabel = args.actionLabel as string;

  test(`empty-state stress title ${kind} renders the title string in full @empty-state`, async ({ page }) => {
    await openStory(page, BASE, DEFAULT, THEME);
    await drive(page, DEFAULT.id, { title });
    expect(await textOf(page, 'header'), `the ${kind} title renders the string it was given, never cut`).toBe(title);
  });

  test(`empty-state stress description ${kind} renders the description string in full @empty-state`, async ({ page }) => {
    await openStory(page, BASE, DEFAULT, THEME);
    await drive(page, DEFAULT.id, { description });
    expect(await textOf(page, 'body'), `the ${kind} description renders the string it was given, never cut`).toBe(description);
  });

  test(`empty-state stress actionLabel ${kind} renders the action label string in full @empty-state`, async ({ page }) => {
    await openStory(page, BASE, DEFAULT, THEME);
    await drive(page, DEFAULT.id, { actionLabel }, ['action']);
    expect(await textOf(page, 'trigger'), `the ${kind} action label renders the string it was given, never cut`).toBe(actionLabel);
  });
}
