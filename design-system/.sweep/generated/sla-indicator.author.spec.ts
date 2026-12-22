// Author spec for the "sla-indicator" entry (§51). The generated sla-indicator.spec.ts carries the
// generic layers (frame, text, sizing, contrast, motion, gestures); THIS file adds what only the
// contract's prose can say -- each props[].effect, the keyboard map, focus.entry/return, the declared
// states' visible difference and the stress fixtures. Every title carries `@sla-indicator`, so
// `--grep @sla-indicator` selects exactly this file.
//
// Storybook has NO actions addon (`features.actions:false`), so an event is observed by installing a
// listener in-page (or, for the anchor's own Enter, a capture-phase click listener): the preview runs
// in the page, so a callback installed here survives and fires when the browser activates the target.
import { test, expect, type Page, type Locator } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { openStory, setArgs, storyArgs, type Entry } from '../harness/story';
import { RECORD, NOW, stressArgs } from '../../sla-indicator/SlaIndicator.fixtures';

const BASE = process.env.SB_URL ?? 'http://127.0.0.1:6006';
const INDEX = JSON.parse(readFileSync(process.env.SB_INDEX ?? 'storybook-static/index.json', 'utf8'));
const contract = JSON.parse(readFileSync(new URL('../../contract.json', import.meta.url), 'utf8'));
const C = (contract as any).components.find((k: any) => k.id === 'sla-indicator');
const THEME = 'light';

// The entry, with the contract metadata `openStory`'s canvas gate reads (`assertCanvas`). Same shape the
// generated spec attaches, so this file opens a story the exact way the generic layers do.
const STORIES: Entry[] = (Object.values(INDEX.entries) as Entry[])
  .filter((e) => e.type === 'story' && e.title.endsWith('/SlaIndicator'))
  .map((e) => ({
    ...e,
    sizing: (C as any).sizing,
    fontExceptions: ((C as any).a11y?.fontExceptions ?? []).map((x: any) => x.family).filter(Boolean),
  }));
const story = (name: string): Entry => {
  const e = STORIES.find((s) => s.name === name);
  if (!e) throw new Error(`the SlaIndicator group has no "${name}" story`);
  return e;
};

const DEFAULT = story('Default');
const RECORD_STORY = story('Record');

// EVERY lookup is scoped to this component's own instance: §29's Tooltip renders its own
// `data-part="root"`, so a document-wide `[data-part]` selector would read whichever node came first.
const rootEl = (page: Page) => page.locator('[data-ui="sla-indicator"]').first();
const partOf = (page: Page, name: string) => page.locator(`[data-ui="sla-indicator"] [data-part="${name}"]`).first();
const stateOf = (page: Page) => rootEl(page).getAttribute('data-state');

/** A token resolved through the SAME `var()` the component declares -- never a literal. */
const tokenValue = (page: Page, token: string) =>
  page.evaluate((token) => {
    const probe = document.createElement('span');
    probe.style.setProperty('background-color', `var(--${token})`);
    document.body.append(probe);
    const v = getComputedStyle(probe).backgroundColor;
    probe.remove();
    return v;
  }, token);
/** The ink the marker is painted with: the state's token, resolved off the axis. */
const markerInk = (page: Page) => partOf(page, 'marker').evaluate((el) => getComputedStyle(el).backgroundColor);
/** What a reader SEES -- the visually-hidden text a part carries is not on the screen (mirrors the plays). */
const seen = (loc: Locator) =>
  loc.evaluate((el) => {
    const copy = el.cloneNode(true) as Element;
    copy.querySelectorAll('.sr-only').forEach((x) => x.parentNode?.removeChild(x));
    return (copy.textContent ?? '').replace(/\s+/g, ' ').trim();
  });
/** How far a part sits from the axis's INLINE START edge -- the reading the plays use, sidestepped per side. */
async function fromStart(page: Page, name: string) {
  const axis = (await partOf(page, 'axis').boundingBox())!;
  const el = (await partOf(page, name).boundingBox())!;
  return (await rootEl(page).evaluate((e) => getComputedStyle(e).direction)) === 'rtl' ? axis.x + axis.width - (el.x + el.width) : el.x - axis.x;
}
/** The anchor activates natively on Enter; a capture listener records (and swallows) the navigation. */
async function guardLinkOpen(page: Page) {
  await page.evaluate(() => {
    (window as any).__slaOpened = 0;
    document.addEventListener('click', (e) => {
      const a = (e.target as HTMLElement | null)?.closest('a[data-part="link"]');
      if (a) { (window as any).__slaOpened += 1; e.preventDefault(); }
    }, true);
  });
}
const opened = (page: Page) => page.evaluate(() => ((window as any).__slaOpened ?? 0) as number);

// ── props[].effect -- one test per declared effect; `spec.now`, `spec` and `mode` are driven here ─────

test('sla-indicator prop spec crossing dueAt switches at-risk to breached @sla-indicator', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  // §51: the crossing is driven deterministically by injecting `now` past `spec.dueAt`.
  await setArgs(page, DEFAULT.id, { now: NOW.atRisk });
  const beforeState = await stateOf(page);
  const beforeWord = await seen(partOf(page, 'state'));
  const beforeGlyph = await partOf(page, 'icon').innerHTML();
  const beforeMarker = await fromStart(page, 'marker');
  const deadline = await fromStart(page, 'deadline');
  expect(beforeState, 'the frame is at-risk before the deadline').toBe('at-risk');
  expect(beforeMarker, 'and its marker still sits before the deadline line').toBeLessThan(deadline + 1);
  await setArgs(page, DEFAULT.id, { now: NOW.breached });
  expect(await stateOf(page), 'past the deadline the indicator switches to breached').toBe('breached');
  expect(await seen(partOf(page, 'state')), 'and the word changes').not.toBe(beforeWord);
  expect(await partOf(page, 'icon').innerHTML(), 'and the glyph changes').not.toBe(beforeGlyph);
  expect(await fromStart(page, 'marker'), 'and the marker moves past the deadline marker').toBeGreaterThan(deadline);
});

test('sla-indicator prop now computes the reading and the marker against the injected instant @sla-indicator', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await setArgs(page, DEFAULT.id, { now: NOW.current });
  const atCurrent = await partOf(page, 'value').textContent();
  const markerCurrent = await fromStart(page, 'marker');
  await setArgs(page, DEFAULT.id, { now: NOW.atRisk });
  expect(await partOf(page, 'value').textContent(), 'the reading is computed against the injected now, not the clock')
    .not.toBe(atCurrent);
  expect(await fromStart(page, 'marker'), 'and the marker is placed against the injected now').toBeGreaterThan(markerCurrent);
  // Deterministic: re-injecting the SAME instant reads the SAME value (a clock would have moved on).
  await setArgs(page, DEFAULT.id, { now: NOW.current });
  expect(await partOf(page, 'value').textContent(), 'and the same injected instant reads the same value').toBe(atCurrent);
});

test('sla-indicator prop mode=elapsed anchors the value to startedAt, not dueAt @sla-indicator', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  // The fixture derives its instants from `Date.now()` at load, so the browser's copy — read back off the
  // story's own args — is the ONLY correct oracle; the test process's copy differs by seconds.
  const spec = (await storyArgs(page, DEFAULT.id)).spec as { startedAt: string; dueAt: string };
  const value = partOf(page, 'value');
  const remaining = await value.textContent();
  expect(await value.getAttribute('datetime'), 'remaining anchors the value to spec.dueAt')
    .toBe(new Date(Date.parse(spec.dueAt)).toISOString());
  await setArgs(page, DEFAULT.id, { mode: 'elapsed' });
  expect(await value.getAttribute('datetime'), 'elapsed reads time since spec.startedAt instead')
    .toBe(new Date(Date.parse(spec.startedAt)).toISOString());
  expect(await value.textContent(), 'and the reading differs from the remaining one').not.toBe(remaining);
});

test('sla-indicator prop record renders a >=44x44 anchor named by the record; unset it is hidden @sla-indicator', async ({ page }) => {
  await openStory(page, BASE, RECORD_STORY, THEME);
  const link = partOf(page, 'link');
  expect(await link.evaluate((el) => el.tagName.toLowerCase()), 'the record link is a real anchor').toBe('a');
  expect(await link.getAttribute('href'), 'pointing at record.href').toBe(RECORD.href);
  const box = (await link.boundingBox())!;
  expect(box.width >= 44, 'the link clears the declared 44x44 target (width)').toBe(true);
  expect(box.height >= 44, 'the link clears the declared 44x44 target (height)').toBe(true);
  expect(await seen(link), 'and it is named by record.label').toContain(RECORD.label);
  // Unset: the part keeps its node and hides (a record nobody named is not one a reader can open).
  await openStory(page, BASE, DEFAULT, THEME);
  expect(await page.locator('[data-ui="sla-indicator"] [data-part="link"]').count(), 'with no record the part keeps its box').toBe(1);
  expect(await partOf(page, 'link').isVisible(), 'and it is hidden').toBe(false);
  expect(await partOf(page, 'link').getAttribute('href'), 'and it claims no href').toBeNull();
});

// ── keyboard -- key by key (the contract's `keyboard` map) ───────────────────────────────────────────

test('sla-indicator keyboard Enter opens the record the commitment belongs to @sla-indicator', async ({ page }) => {
  await openStory(page, BASE, RECORD_STORY, THEME);
  await guardLinkOpen(page);
  await partOf(page, 'link').focus();
  await page.keyboard.press('Enter');
  expect(await opened(page), 'Enter opens the record the commitment belongs to').toBeGreaterThan(0);
});

test('sla-indicator keyboard Tab moves to the record link @sla-indicator', async ({ page }) => {
  await openStory(page, BASE, RECORD_STORY, THEME);
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await page.keyboard.press('Tab');
  const where = await page.evaluate(() => (document.activeElement as HTMLElement | null)?.closest('[data-part]')?.getAttribute('data-part'));
  expect(where, 'Tab moves to the record link').toBe('link');
});

// ── focus -- contract.focus.entry is null (the frame captures nothing), so nothing is asserted for it;
//    focus.return names "the element that opened the record", which is the record link itself. ─────────

test('sla-indicator focus.return is the element that opened the record @sla-indicator', async ({ page }) => {
  await openStory(page, BASE, RECORD_STORY, THEME);
  await guardLinkOpen(page);
  await partOf(page, 'link').focus();
  await page.keyboard.press('Enter');
  const where = await page.evaluate(() => (document.activeElement as HTMLElement | null)?.closest('[data-part]')?.getAttribute('data-part'));
  expect(where, 'focus is held by the element that opened the record').toBe('link');
});

// ── states -- each declared state's visible difference: its own token ink and its word (never colour alone) ─

const STATES: [string, string, string, string][] = [
  ['Current', 'current', 'color-text-muted', ''],
  ['At Risk', 'at-risk', 'color-state-at-risk', 'At risk'],
  ['Breached', 'breached', 'color-state-breached', 'Breached'],
  ['Overdue', 'overdue', 'color-state-overdue', 'Overdue'],
  ['Resolved', 'resolved', 'color-state-resolved', 'Met'],
  ['On Hold', 'on-hold', 'color-state-on-hold', 'On hold'],
];

for (const [name, state, token, word] of STATES) {
  test(`sla-indicator state ${state} paints a visible difference @sla-indicator`, async ({ page }) => {
    await openStory(page, BASE, story(name), THEME);
    expect(await stateOf(page), `the ${state} state is carried`).toBe(state);
    expect(await markerInk(page), `the ${state} state reads its own token`).toBe(await tokenValue(page, token));
    expect(await seen(partOf(page, 'state')), `the ${state} state says its declared word`).toBe(word);
    const resting = await tokenValue(page, 'color-text-muted');
    if (state !== 'current') {
      expect(await markerInk(page), `the ${state} frame is visibly different from the resting frame`).not.toBe(resting);
    }
  });
}

// ── stress fixtures that apply -- the `spec` prop's declared stress list, one test per kind ──────────

for (const [kind, args] of Object.entries(stressArgs) as [string, Record<string, unknown>][]) {
  test(`sla-indicator stress ${kind} renders the policy in full @sla-indicator`, async ({ page }) => {
    await openStory(page, BASE, DEFAULT, THEME);
    await setArgs(page, DEFAULT.id, args);
    const policy = (args.spec as { policy: string }).policy;
    expect(await seen(partOf(page, 'label')), `the ${kind} policy renders in full, never cut`).toBe(policy);
    expect((await partOf(page, 'value').textContent()) ?? '', `the ${kind} frame still carries its reading`).not.toBe('');
  });
}
