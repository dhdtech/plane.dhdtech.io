// Author spec for the "tooltip" entry (§29). The generated tooltip.spec.ts carries the generic layers
// (frame, text, sizing, contrast, motion, gestures, overlay); THIS file adds what only the contract's prose
// can say -- each props[].effect, the keyboard map, the declared states' visible difference and the stress
// fixtures. Every title carries `@tooltip`, so `--grep @tooltip` selects exactly this file.
//
// The panel is portalled into the component's own `data-portal-of` host INSIDE the root, so every read here
// is `[data-part="..."]` in the page. The contract declares no `focus.entry` and no `focus.return` (both
// null), so nothing is asserted for them: a contract that declares nothing is asserted as nothing.
//
// The panel stays MOUNTED at rest (`data-state="closed"`, opacity 0) once a frame has opened it, so "drawn"
// and "not drawn" are read through the harness's own visibility gate -- `visiblyRevealed` -- never a count.
import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { openStory, setArgs, visiblyRevealed, type Entry } from '../harness/story';

const BASE = process.env.SB_URL ?? 'http://127.0.0.1:6006';
const INDEX = JSON.parse(readFileSync(process.env.SB_INDEX ?? 'storybook-static/index.json', 'utf8'));
const contract = JSON.parse(readFileSync(new URL('../../contract.json', import.meta.url), 'utf8'));
const C = (contract as any).components.find((k: any) => k.id === 'tooltip');
const THEME = 'light';

const STORIES: Entry[] = (Object.values(INDEX.entries) as Entry[])
  .filter((e) => e.type === 'story' && e.title.endsWith('/Tooltip'))
  .map((e) => ({ ...e, sizing: (C as any).sizing }));
const story = (name: string): Entry => {
  const e = STORIES.find((s) => s.name === name);
  if (!e) throw new Error(`the Tooltip group has no "${name}" story`);
  return e;
};
const DEFAULT = story('Default');

const part = (name: string) => `[data-part="${name}"]`;
const rootOf = (page: any) => page.locator(part('root')).first();
const triggerOf = (page: any) => page.locator(part('trigger')).first();
const panelOf = (page: any) => page.locator(part('panel')).first();
const contentOf = (page: any) => page.locator(part('content')).first();

/** Drive args at runtime through the preview channel and wait for the re-render, as the generated spec does. */
const drive = async (page: any, args: Record<string, unknown>) => {
  await setArgs(page, DEFAULT.id, args);
};

/** The pointer arrival the hover path listens for. The harness moves the raw pointer rather than a
 *  `locator.hover()`: the trigger carries an ambient animation, so its box never reports stable and the
 *  actionability wait never returns. `page.mouse.move` dispatches the real pointer event with no such wait. */
const hoverTrigger = async (page: any) => {
  const box = (await triggerOf(page).boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
};

/** Whether the panel is actually painted -- the harness's own gate, not a count and not opacity !== 0.
 *  The `count()` guard is non-waiting: after a dismissal the panel unmounts, and `locator.evaluate` on an
 *  absent element blocks until the action timeout, which would stall the poll instead of returning false. */
const isDrawn = async (page: any) => {
  if ((await panelOf(page).count()) === 0) return false;
  return (await visiblyRevealed(page, panelOf(page))).revealed;
};
const drawn = (page: any, want: boolean) => expect.poll(() => isDrawn(page), { timeout: 5000 }).toBe(want);

// ── props[].effect — one exact expect per declared effect ────────────────────────────────────────────

test('tooltip prop content is the panel text and the trigger aria-describedby target @tooltip', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  const tip = 'Copies the record link to the clipboard';
  await drive(page, { content: tip, open: true });
  await drawn(page, true);
  expect(await contentOf(page).textContent(), "the panel's text equals content").toBe(tip);
  expect(await triggerOf(page).getAttribute('aria-describedby'), "the trigger's aria-describedby points at the panel").toBe(
    await panelOf(page).getAttribute('id'),
  );
});

test('tooltip prop placement flips to the opposite side when the declared side has no room @tooltip', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  // Anchor the trigger against the top edge, so the declared `top` placement has no room above it and the
  // collision middleware must flip it. The style is added BEFORE the panel mounts, so the placement is
  // computed against the pinned anchor, not a later re-position.
  await page.addStyleTag({
    content: '[data-part="root"]{position:fixed!important;top:0!important;left:50%!important;transform:translateX(-50%)!important}',
  });
  await drive(page, { placement: 'top', open: true });
  await drawn(page, true);
  expect(await panelOf(page).getAttribute('data-side'), 'the engine flips top to its opposite, bottom, when top overflows').toBe('bottom');
});

test('tooltip prop openDelay=300 holds the panel closed until the declared delay elapses @tooltip', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await drive(page, { openDelay: 300 });
  await hoverTrigger(page);
  // 150ms is well inside the declared 300ms: the tip must still be closed.
  await page.waitForTimeout(150);
  expect(await isDrawn(page), 'the panel does not open before the declared 300ms').toBe(false);
  await drawn(page, true);
});

test('tooltip prop trigger=hover+focus-visible opens on pointer hover and on :focus-visible @tooltip', async ({ page }) => {
  // Pointer hover drives it.
  await openStory(page, BASE, DEFAULT, THEME);
  await drive(page, { trigger: 'hover+focus-visible' });
  await hoverTrigger(page);
  await drawn(page, true);
  // A keyboard focus drives it too (a fresh frame, so the hover path is not the one still holding it open).
  await openStory(page, BASE, DEFAULT, THEME);
  await drive(page, { trigger: 'hover+focus-visible' });
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await page.keyboard.press('Tab');
  await expect(triggerOf(page), 'the keyboard focuses the trigger').toBeFocused();
  await drawn(page, true);
});

test('tooltip prop disabled=true draws the panel on no path @tooltip', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await drive(page, { disabled: true });
  const trigger = triggerOf(page);
  await hoverTrigger(page);
  await trigger.click({ force: true });
  await trigger.evaluate((el: HTMLElement) => el.focus());
  await page.waitForTimeout(200);
  expect(await isDrawn(page), 'no path draws a disabled tip').toBe(false);
  expect(await trigger.getAttribute('aria-describedby'), 'a disabled trigger describes nothing').toBeNull();
});

test('tooltip prop open=true draws the panel with no gesture, and a gesture still drives it when omitted @tooltip', async ({ page }) => {
  // open=true: the panel is drawn with no gesture at all.
  await openStory(page, BASE, DEFAULT, THEME);
  await drive(page, { open: true });
  await drawn(page, true);
  // The prop omitted: the gesture path still drives it.
  await openStory(page, BASE, DEFAULT, THEME);
  await drawn(page, false);
  await hoverTrigger(page);
  await drawn(page, true);
});

// ── keyboard — key by key ────────────────────────────────────────────────────────────────────────────

test('tooltip keyboard Escape dismisses the tip without moving the focus @tooltip', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await drive(page, { open: true });
  await drawn(page, true);
  await triggerOf(page).focus();
  const focused = await page.evaluate(() => (document.activeElement as HTMLElement | null)?.getAttribute('data-part'));
  await page.keyboard.press('Escape');
  await drawn(page, false);
  expect(await rootOf(page).getAttribute('data-state'), 'the escaped tip carries the closed state').toBe('closed');
  expect(
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.getAttribute('data-part')),
    'Escape did not move the focus while dismissing the tip',
  ).toBe(focused);
});

// ── states — each declared state's visible difference ────────────────────────────────────────────────

test('tooltip state open draws its panel and carries the open state @tooltip', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await drive(page, { open: true });
  expect(await rootOf(page).getAttribute('data-state'), 'the open state is carried on the root').toBe('open');
  await drawn(page, true);
});

test('tooltip state closed draws no panel over the resting trigger @tooltip', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  expect(await rootOf(page).getAttribute('data-state'), 'the closed state is carried on the root').toBe('closed');
  expect(await isDrawn(page), 'the closed frame paints no panel').toBe(false);
  expect(await triggerOf(page).getAttribute('aria-describedby'), 'a resting trigger describes nothing').toBeNull();
});

test('tooltip state disabled announces the trigger disabled and draws no panel @tooltip', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await drive(page, { disabled: true });
  expect(await rootOf(page).getAttribute('data-state'), 'the disabled state is carried on the root').toBe('disabled');
  expect(await triggerOf(page).getAttribute('aria-disabled'), 'the trigger is announced disabled').toBe('true');
  expect(await isDrawn(page), 'the disabled frame paints no panel').toBe(false);
});

// ── stress fixtures that apply — the contract stress-lists `content` ─────────────────────────────────

const CONTENT_STRESS: Record<string, string> = {
  'long-text':
    'Supercalifragilisticexpialidocious Supercalifragilisticexpialidocious Supercalifragilisticexpialidocious Supercalifragilisticexpialidocious Supercalifragilisticexpialidocious Supercalifragilisticexpialidocious Supercalifragilisticexpialidocious Supercalifragilisticexpialidocious',
  emoji: 'Launch 🚀 Team 👩🏽‍💻 Done ✅',
  diacritics: 'Ação Çedilha Ñandú Übermäßig Ærø',
  rtl: 'مرحبا بالعالم — שלום עולם',
};

for (const [kind, value] of Object.entries(CONTENT_STRESS)) {
  test(`tooltip stress content ${kind} renders the string in full and describes the trigger @tooltip`, async ({ page }) => {
    await openStory(page, BASE, DEFAULT, THEME);
    await drive(page, { content: value, open: true });
    await drawn(page, true);
    expect(await contentOf(page).textContent(), `the ${kind} content renders the string it was given, never cut`).toBe(value);
    expect(await triggerOf(page).getAttribute('aria-describedby'), `the ${kind} tip describes its trigger`).toBe(
      await panelOf(page).getAttribute('id'),
    );
  });
}
