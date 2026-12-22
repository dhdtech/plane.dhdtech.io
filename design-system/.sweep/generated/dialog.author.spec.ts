// Author spec for the "dialog" entry (§28). The generated dialog.spec.ts carries the generic layers
// (frame, text, sizing, contrast, motion, gestures); THIS file adds what only the contract's prose can
// say -- each props[].effect, the keyboard map, focus.entry/focus.return, each declared state's visible
// difference and the stress fixtures. Every title carries `@dialog`, so `--grep @dialog` selects exactly
// this file.
//
// The contract's two Slot props (`content`, `footer`) declare `effect: null`, so nothing is asserted for
// them -- nothing the contract does not say is invented. The `onOpenChange` event is the component's own
// close routing and is driven through the real inputs the contract names (the trigger, Escape, the scrim,
// the close control); Storybook has no actions addon, so the routed event is observed at the frame.
import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { openStory, setArgs, type Entry } from '../harness/story';
import { defaultMessage } from '../../messages';
import { stressArgs } from '../../dialog/Dialog.fixtures';

const BASE = process.env.SB_URL ?? 'http://127.0.0.1:6006';
const INDEX = JSON.parse(readFileSync(process.env.SB_INDEX ?? 'storybook-static/index.json', 'utf8'));
const contract = JSON.parse(readFileSync(new URL('../../contract.json', import.meta.url), 'utf8'));
const C = (contract as any).components.find((k: any) => k.id === 'dialog');
const THEME = 'light';

const STORIES: Entry[] = (Object.values(INDEX.entries) as Entry[])
  .filter((e) => e.type === 'story' && e.title.endsWith('/Dialog'))
  .map((e) => ({ ...e, sizing: (C as any).sizing }));
const story = (name: string): Entry => {
  const e = STORIES.find((s) => s.name === name);
  if (!e) throw new Error(`the Dialog group has no "${name}" story`);
  return e;
};

const DEFAULT = story('Default');
const CLOSED = story('Closed');
const LOADING = story('Loading');
const SHEET = story('Sheet');
const WITH_TRIGGER = story('With Trigger');
const CONFIRM = story('Confirm');
const DANGER = story('Danger Confirm');

const part = (name: string) => `[data-part="${name}"]`;
const partOf = (page: Page, name: string) => page.locator(part(name)).first();
const panelOf = (page: Page) => partOf(page, 'panel');
const rootOf = (page: Page) => partOf(page, 'root');
/** The confirm control the variant/tone/loading effects name: the footer's last built-in button. */
const confirmOf = (page: Page) => page.locator(`${part('footer')} button`).last();

/** A token's rendered value, read through a fresh probe -- never off a class string. */
const tokenValue = (page: Page, token: string, prop: 'color' | 'backgroundColor') =>
  page.evaluate(([token, prop]) => {
    const probe = document.createElement('span');
    probe.style.setProperty(prop === 'color' ? 'color' : 'background-color', `var(--${token})`);
    document.body.append(probe);
    const v = getComputedStyle(probe)[prop];
    probe.remove();
    return v;
  }, [token, prop] as const);
const tokenPx = (page: Page, token: string) =>
  page.evaluate((t) => {
    const probe = document.createElement('div');
    probe.style.position = 'absolute';
    probe.style.visibility = 'hidden';
    probe.style.width = `var(--${t})`;
    document.body.append(probe);
    const w = probe.getBoundingClientRect().width;
    probe.remove();
    return w;
  }, token.replace(/\./g, '-'));

/**
 * Open one entry through the harness's own gate, retrying the SETUP when the gate loses its race with a
 * cold module graph (its `data-theme` check allows 5 s, and the shared dev server serves one request at a
 * time, so a busy server can boot a story slower than that). A retry repeats nothing the contract says --
 * every assertion below still runs exactly once against a booted frame.
 */
const boot = async (page: Page, e: Entry, theme = THEME) => {
  for (let attempt = 0; ; attempt++) {
    try {
      await openStory(page, BASE, e, theme);
      return;
    } catch (err) {
      if (attempt >= 5) throw err;
      await page.waitForTimeout(1000);
    }
  }
};

/** The entrance is a finite transition; a box (or width) read mid-flight is the scaled one. */
const settled = (page: Page) =>
  expect.poll(() => panelOf(page).evaluate((el) => getComputedStyle(el).opacity), 'the panel is at rest').toBe('1');
/** The lock the engine takes: a body attribute plus the overflow it computes from it. */
const locked = (page: Page) =>
  page.evaluate(() => document.body.hasAttribute('data-scroll-locked') || getComputedStyle(document.body).overflow === 'hidden');
const focusInPanel = (page: Page) =>
  page.evaluate(() => {
    const p = document.querySelector('[data-part="panel"]');
    return !!p && p.contains(document.activeElement);
  });
const focusPart = (page: Page) =>
  page.evaluate(() => (document.activeElement as HTMLElement | null)?.closest?.('[data-part]')?.getAttribute('data-part') ?? null);
const holdsFocus = (page: Page, locator: ReturnType<Page['locator']>) =>
  locator.evaluate((el) => el.ownerDocument.activeElement === el || el.contains(el.ownerDocument.activeElement));
/** The dialog's accessible name: the text of the element `aria-labelledby` points at. */
const titleText = (page: Page) =>
  page.evaluate(() => {
    const panel = document.querySelector('[data-part="panel"]');
    const id = panel?.getAttribute('aria-labelledby');
    return (id ? document.getElementById(id)?.textContent : '') ?? '';
  });
/** Drive args until the frame carries them -- the story's own play and this update share one channel. */
const driveUntil = (page: Page, storyId: string, args: Record<string, unknown>, read: () => Promise<string>, expected: string, message: string) =>
  expect.poll(async () => { await setArgs(page, storyId, args); return read(); }, { message, timeout: 15000 }).toBe(expected);

// ── props[].effect — one exact expect per declared effect ────────────────────────────────────────────

test('dialog prop open=true renders the modal, locks the body scroll and holds focus inside @dialog', async ({ page }) => {
  await boot(page, DEFAULT);
  await setArgs(page, DEFAULT.id, { open: true });
  // The modal role and aria-modal belong to the panel -- the one element that carries dialog semantics.
  const panel = panelOf(page);
  await expect(panel, 'the open frame renders the panel').toBeAttached();
  expect(await panel.getAttribute('aria-modal'), 'the open dialog announces itself as a modal').toBe('true');
  expect(await locked(page), 'the body scroll is locked while the dialog is open').toBe(true);
  await expect.poll(() => focusInPanel(page), 'focus is inside the dialog').toBe(true);
});

test('dialog prop title equals the dialog accessible name through aria-labelledby @dialog', async ({ page }) => {
  await boot(page, DEFAULT);
  const title = 'Archive workspace';
  await driveUntil(page, DEFAULT.id, { title }, () => titleText(page), title, 'the dialog accessible name equals title');
  expect(await panelOf(page).getAttribute('aria-labelledby'), 'the panel is named by the title element').not.toBeNull();
});

test('dialog prop size=sm renders the panel at the sm step of the dialog size map @dialog', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await boot(page, DEFAULT);
  const sm = await tokenPx(page, 'component-dialog-width-sm');
  // Drive until the panel rests at the sm step: the entrance is a transform, so the box scrolled to zero
  // until the transition settles, and the arg update and the story's own play share one channel.
  await expect.poll(
    async () => { await setArgs(page, DEFAULT.id, { size: 'sm' }); return Math.round(await panelOf(page).evaluate((el) => el.getBoundingClientRect().width)); },
    { message: 'the panel width equals the sm step of the size map', timeout: 20000 },
  ).toBeCloseTo(sm, 0);
});

test('dialog prop variant=confirm renders the panel as an alertdialog and focuses the confirm control @dialog', async ({ page }) => {
  await boot(page, CONFIRM);
  await expect(panelOf(page), 'the confirm variant renders the panel as an alertdialog').toHaveAttribute('role', 'alertdialog');
  await expect.poll(
    () => holdsFocus(page, confirmOf(page)),
    'the confirm control receives focus on open',
  ).toBe(true);
});

test('dialog prop tone=danger inks the confirm control with the error tone tokens @dialog', async ({ page }) => {
  await boot(page, DANGER);
  const confirm = confirmOf(page);
  expect(await confirm.getAttribute('data-tone'), 'the confirm control is marked with the error tone').toBe('error');
  expect(
    await confirm.evaluate((el) => getComputedStyle(el).backgroundColor),
    'the confirm control is inked with the error tone token, never a literal',
  ).toBe(await tokenValue(page, 'color-error', 'backgroundColor'));
});

test('dialog prop loading=true shows the indicator, marks the body busy and holds every dismissal @dialog', async ({ page }) => {
  await boot(page, LOADING);
  const body = partOf(page, 'body');
  expect(await body.getAttribute('aria-busy'), 'a busy body announces itself').toBe('true');
  expect(await body.textContent(), 'the indicator replaces the content').toContain(defaultMessage('dialog', 'loading'));
  expect(await confirmOf(page).evaluate((el) => (el as HTMLButtonElement).disabled), 'the confirm control is inert while loading').toBe(true);
  // While loading=true the dialog is not dismissable: Escape and a scrim press are both held.
  await page.keyboard.press('Escape');
  await expect(panelOf(page), 'a busy dialog is not closed by Escape').toBeAttached();
  await partOf(page, 'scrim').click({ force: true, position: { x: 4, y: 4 } });
  await expect(panelOf(page), 'a busy dialog is not closed by a scrim press').toBeAttached();
});

// ── keyboard — key by key ─────────────────────────────────────────────────────────────────────────────

test('dialog keyboard Escape cancels and closes the dialog @dialog', async ({ page }) => {
  await boot(page, DEFAULT);
  await expect(panelOf(page), 'the frame starts open').toBeAttached();
  await page.keyboard.press('Escape');
  await expect(panelOf(page), 'Escape cancels and closes the dialog').toHaveCount(0);
});

test('dialog keyboard Tab cycles focus inside the dialog @dialog', async ({ page }) => {
  await boot(page, DEFAULT);
  await expect.poll(() => focusInPanel(page), 'focus starts inside the dialog').toBe(true);
  for (let i = 0; i < 8; i++) {
    await page.keyboard.press('Tab');
    expect(await focusInPanel(page), `Tab ${i + 1} keeps focus inside the dialog`).toBe(true);
  }
});

// ── focus — entry and return where the contract declares them ─────────────────────────────────────────

test('dialog focus.entry is the first focusable control inside the panel @dialog', async ({ page }) => {
  await boot(page, DEFAULT);
  await expect.poll(() => focusPart(page), 'focus enters the dialog on its first focusable control').toBe('close');
});

test('dialog focus.return restores focus to the trigger element @dialog', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await boot(page, WITH_TRIGGER);
  const trigger = partOf(page, 'trigger');
  // The control carries the ambient `ds-nudge` transform animation (tailwind.css:248, infinite), so it is
  // never "stable" for a synthetic click: the box moves 2px forever. The press is dispatched for real.
  await trigger.click({ force: true });
  await expect(panelOf(page), 'the trigger opens the dialog').toBeAttached();
  await page.keyboard.press('Escape');
  await expect(panelOf(page), 'Escape closes it').toHaveCount(0);
  await expect.poll(() => holdsFocus(page, trigger), 'focus returns to the trigger element').toBe(true);
});

// ── states — each declared state's visible difference ────────────────────────────────────────────────

test('dialog state open differs from closed: the panel is in the frame and the root carries open @dialog', async ({ page }) => {
  await boot(page, CLOSED);
  await expect(panelOf(page), 'the closed frame renders no panel').toHaveCount(0);
  expect(await rootOf(page).getAttribute('data-state'), 'the closed state is on the root').toContain('closed');
  await expect.poll(
    async () => { await setArgs(page, CLOSED.id, { open: true }); return panelOf(page).count(); },
    { message: 'the open frame renders the panel the closed frame does not', timeout: 15000 },
  ).toBeGreaterThan(0);
  expect(await rootOf(page).getAttribute('data-state'), 'the open state is on the root').toContain('open');
});

test('dialog state loading replaces the body content with the indicator @dialog', async ({ page }) => {
  await boot(page, LOADING);
  expect(await rootOf(page).getAttribute('data-state'), 'the loading state is on the root').toContain('loading');
  const body = partOf(page, 'body');
  expect(await body.locator('ul').count(), 'the content is replaced by the indicator, never shown beside it').toBe(0);
  expect(await body.textContent(), 'the indicator renders the loading message').toContain(defaultMessage('dialog', 'loading'));
});

test('dialog state sheet is a full-width bottom sheet at the phone frame @dialog', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 720 });
  await boot(page, SHEET);
  expect(await rootOf(page).getAttribute('data-state'), 'the sheet state is on the root').toContain('sheet');
  await settled(page);
  const box = await panelOf(page).evaluate((el) => {
    const r = el.getBoundingClientRect();
    return { width: r.width, left: r.left, bottom: r.bottom };
  });
  const inner = await page.evaluate(() => ({ w: window.innerWidth, h: window.innerHeight }));
  expect(Math.abs(box.width - inner.w), 'the sheet is full width').toBeLessThanOrEqual(1);
  expect(Math.abs(box.left), 'the sheet is flush to the start edge').toBeLessThanOrEqual(1);
  expect(Math.abs(box.bottom - inner.h), 'the sheet sits on the bottom edge').toBeLessThanOrEqual(1);
});

// ── stress fixtures that apply — the contract stress-lists `title` ───────────────────────────────────

for (const [kind, value] of Object.entries(stressArgs.title) as [string, string][]) {
  test(`dialog stress title ${kind} renders the title in full and names the dialog @dialog`, async ({ page }) => {
    await boot(page, DEFAULT);
    await driveUntil(page, DEFAULT.id, { title: value }, () => titleText(page), value, `the ${kind} title renders the string it was given, never cut`);
  });
}
