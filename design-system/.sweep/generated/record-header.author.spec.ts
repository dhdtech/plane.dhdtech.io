// Author spec for the "record-header" entry (§42). The generated record-header.spec.ts carries the
// generic layers (frame, text, sizing, contrast, motion, gestures); THIS file adds what only the
// contract's prose can say -- each props[].effect, the keyboard map, each declared state's visible
// difference and the stress fixtures that apply. Every title carries `@record-header`, so
// `--grep @record-header` selects exactly this file.
//
// `focus.entry` and `focus.return` are both null on this entry, so nothing is asserted for them -- the
// contract declares no focus behaviour of its own, and the two composed popovers own their own entry
// and return (stated in the contract's `notes`). Asserting a focus move the contract does not declare
// would be asserting something nobody was told.
//
// Args are driven through the Storybook channel. A function handler cannot cross the Node boundary, so
// `drive` merges the override into the story's OWN args IN THE PAGE and installs the named callbacks
// there, which is how an activation's routed event (`onTransition`, `onAssign`) is observed without an
// actions addon.
import { test, expect, type Page, type Locator } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { openStory, setArgs, type Entry } from '../harness/story';
import {
  ASSIGNEES, ATTRIBUTES, DEADLINE, DEADLINE_AT_RISK, DEADLINE_BREACHED, OWNER, RECORD, TRANSITIONS, UPDATED,
  stateArgs, stressArgs,
} from '../../record-header/RecordHeader.fixtures';

const BASE = process.env.SB_URL ?? 'http://127.0.0.1:6006';
const INDEX = JSON.parse(readFileSync(process.env.SB_INDEX ?? 'storybook-static/index.json', 'utf8'));
const contract = JSON.parse(readFileSync(new URL('../../contract.json', import.meta.url), 'utf8'));
const C = (contract as any).components.find((k: any) => k.id === 'record-header');
const THEME = 'light';

const STORIES: Entry[] = (Object.values(INDEX.entries) as Entry[])
  .filter((e) => e.type === 'story' && e.title.endsWith('/RecordHeader'))
  .map((e) => ({ ...e, sizing: (C as any).sizing }));
const story = (name: string): Entry => {
  const e = STORIES.find((s) => s.name === name);
  if (!e) throw new Error(`the RecordHeader group has no "${name}" story`);
  return e;
};
const DEFAULT = story('Default');

const part = (name: string) => `[data-part="${name}"]`;
const at = (page: Page, name: string) => page.locator(part(name));
const first = (page: Page, name: string) => page.locator(part(name)).first();
const root = (page: Page) => page.locator('[data-ui="record-header"]');
const ownerTrigger = (page: Page) => page.locator(`${part('actor')} ${part('trigger')}`);

/** What a reader SEES: the visually-hidden text a part carries is not on the screen and is not read. */
const seen = (loc: Locator) =>
  loc.evaluate((el) => {
    const copy = el.cloneNode(true) as Element;
    copy.querySelectorAll('.sr-only').forEach((x) => x.remove());
    return (copy.textContent ?? '').replace(/\s+/g, ' ').trim();
  });
/** The full accessible text, visually-hidden words included. */
const accessible = (loc: Locator) => loc.evaluate((el) => (el.textContent ?? '').replace(/\s+/g, ' ').trim());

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

/** The word, the ink and the glyph the state part paints -- one signature, so a swap is one comparison. */
const stateSignature = async (page: Page) => {
  const el = first(page, 'state');
  const ink = await el.evaluate((n) => getComputedStyle(n).color);
  const glyph = await el.locator('svg').first().evaluate((n) => (n as SVGElement).innerHTML).catch(() => '');
  return `${await seen(el)}|${ink}|${glyph}`;
};

/** The reachable move labels on offer, in DOM order -- the phone's folded sheet is left unopened. */
const moveLabels = async (page: Page) => {
  const controls = at(page, 'control');
  const n = await controls.count();
  const out: string[] = [];
  for (let i = 0; i < n; i++) {
    const c = controls.nth(i);
    if (await c.isVisible()) out.push(await seen(c));
  }
  return out;
};

const focusPart = (page: Page) =>
  page.evaluate(() => (document.activeElement as HTMLElement | null)?.closest?.('[data-part]')?.getAttribute('data-part') ?? null);
const holdsFocus = (page: Page, loc: Locator) =>
  loc.evaluate((el) => el.ownerDocument.activeElement === el || el.contains(el.ownerDocument.activeElement));

/** `openStory`'s `data-theme` gate can lag under a shared dev server; the frame itself is deterministic. */
const open = async (page: Page, e: Entry) => {
  for (let attempt = 1; ; attempt++) {
    try {
      return await openStory(page, BASE, e, THEME);
    } catch (err) {
      if (attempt >= 8) throw err;
      await page.waitForTimeout(400 * attempt);
    }
  }
};

/**
 * Drive args at runtime: the override is merged into the story's OWN args IN THE PAGE and the named
 * callbacks are installed as in-page functions, so an activation's routed event is observable without
 * the actions addon and the React object args never cross the Node boundary as functions.
 */
async function drive(page: Page, storyId: string, overrides: Record<string, unknown>, handlers: string[] = []) {
  await page.evaluate(({ storyId, overrides, handlers }) => new Promise<void>((done) => {
    const w = window as any;
    w.__rhCalls = [];
    const p = w.__STORYBOOK_PREVIEW__;
    Promise.resolve((p.storyStoreValue ?? p.storyStore).loadStory({ storyId })).then((st: any) => {
      const next: Record<string, unknown> = { ...(st.initialArgs ?? {}), ...overrides };
      for (const h of handlers) next[h] = (...a: unknown[]) => w.__rhCalls.push({ name: h, args: a });
      const ch = w.__STORYBOOK_ADDONS_CHANNEL__;
      ch.once('storyRendered', () => requestAnimationFrame(() => { const R = (window as any).__STORYBOOK_PREVIEW__?.currentRender; const P = ['loading', 'beforeEach', 'rendering', 'playing', 'afterEach']; const w = () => { const ph = R?.phase; if (typeof ph === 'string' && !P.includes(ph)) done(); else setTimeout(w, 50); }; w(); }));
      ch.emit('updateStoryArgs', { storyId, updatedArgs: next });
    });
  }), { storyId, overrides, handlers });
}
const calls = (page: Page) =>
  page.evaluate(() => (window as any).__rhCalls as { name: string; args: unknown[] }[]);

const lifecycleWord = (s: string): string => {
  const t = s.replace(/[-_]+/g, ' ').trim();
  return t.charAt(0).toUpperCase() + t.slice(1);
};

// ── props[].effect — one exact assert per declared effect ─────────────────────────────────────────────

test('record-header prop record: a new record.id re-renders the parts and the header is not remounted @record-header', async ({ page }) => {
  await open(page, DEFAULT);
  // A JS marker on the mounted node: a remount would drop it, a re-render keeps it.
  await root(page).evaluate((el) => { (el as any).__mounted = true; });
  const next = { ...RECORD, id: 'REC-9001', label: 'Northwind renewal — superseded Q3 amendment' };
  await drive(page, DEFAULT.id, { record: next });
  expect(await root(page).getAttribute('data-record'), 'the bar re-renders for the new record').toBe('REC-9001');
  expect(await seen(first(page, 'summary')), 'and every part reads the new record').toContain('superseded Q3 amendment');
  expect(await root(page).evaluate((el) => (el as any).__mounted === true), 'the header is not remounted').toBe(true);
});

test('record-header prop state: a new state swaps the word, glyph and colour and recomputes the toolbar @record-header', async ({ page }) => {
  await open(page, DEFAULT);
  const before = await stateSignature(page);
  await drive(page, DEFAULT.id, { state: 'approved' });
  expect(await stateSignature(page), 'the state part swaps its glyph, its word and its colour').not.toBe(before);
  expect(await moveLabels(page), 'and the toolbar enables exactly the transitions the new state reaches')
    .toEqual(TRANSITIONS.filter((t) => t.from === 'approved').map((t) => t.label));
});

test('record-header prop transitions: an empty list leaves no move control and a read-only header @record-header', async ({ page }) => {
  await open(page, DEFAULT);
  await drive(page, DEFAULT.id, { transitions: [] });
  expect(await moveLabels(page), 'the toolbar renders no move control').toEqual([]);
  expect(await first(page, 'toolbar').getAttribute('hidden'), 'and the header is read-only in this frame').not.toBeNull();
});

test('record-header prop owner: owner is null renders Unassigned and exposes the assign control @record-header', async ({ page }) => {
  await open(page, DEFAULT);
  await drive(page, DEFAULT.id, { owner: null });
  const actor = first(page, 'actor');
  expect(await seen(actor), 'the actor part renders the word Unassigned').toContain('Unassigned');
  expect(await ownerTrigger(page).count(), 'and exposes the assign control').toBeGreaterThan(0);
});

test('record-header prop deadline: a breached deadline inks the overdue token with the breach glyph as text @record-header', async ({ page }) => {
  await open(page, DEFAULT);
  await drive(page, DEFAULT.id, { deadline: DEADLINE_BREACHED });
  const dl = first(page, 'deadline');
  expect(await dl.getAttribute('data-state'), 'the deadline carries the overdue state').toBe('overdue');
  expect(await dl.evaluate((el) => getComputedStyle(el).color), 'and is inked with color.state.overdue')
    .toBe(await tokenValue(page, 'color-state-overdue', 'color'));
  expect(await seen(dl), 'the overdue time is text, with its unit').toMatch(/\d\s*[a-zA-Z]/);
  expect(await dl.locator('svg').count(), 'and the breach glyph is drawn').toBeGreaterThan(0);
});

test('record-header prop attributes: an attribute with visible=false is not rendered in the summary @record-header', async ({ page }) => {
  await open(page, DEFAULT);
  await drive(page, DEFAULT.id, {
    attributes: [
      { key: 'reference', label: 'Reference', type: 'text', current: 'NW-2026-0918' },
      { key: 'internal', label: 'Internal identifier', type: 'text', current: 'SEED-ONLY', visible: false },
    ],
  });
  const html = await root(page).innerHTML();
  expect(html.includes('SEED-ONLY'), 'a hidden identifier cannot be re-derived from the DOM').toBe(false);
});

test('record-header prop assignees: an actor the record does not own is offered and assigning it emits onAssign @record-header', async ({ page }) => {
  await open(page, DEFAULT);
  await drive(page, DEFAULT.id, {}, ['onAssign']);
  await ownerTrigger(page).click();
  const panel = at(page, 'panel');
  await expect(panel).toBeAttached();
  const offered = await panel.locator(part('control')).allInnerTexts();
  const stranger = ASSIGNEES.find((a) => a.id !== OWNER.id)!;
  expect(offered.join(' | '), 'the list offers an actor the record does not own').toContain(stranger.name);
  // The panel carries the ambient `ds-*` entrance, so Playwright's "element is stable" gate never clears
  // and a real click never lands. Dispatching the activation is the same activation without that gate.
  await panel.locator(part('control')).filter({ hasText: stranger.name }).first()
    .evaluate((el) => (el as HTMLElement).click());
  const fired = await calls(page);
  expect((fired.find((c) => c.name === 'onAssign')?.args?.[0] as { id?: string } | undefined)?.id,
    'activating a stranger emits onAssign with that actor').toBe(stranger.id);
});

test('record-header prop assignees unset: the list offers only the actor already on the record @record-header', async ({ page }) => {
  await open(page, DEFAULT);
  await drive(page, DEFAULT.id, { assignees: null });
  await ownerTrigger(page).click();
  const panel = at(page, 'panel');
  await expect(panel).toBeAttached();
  const rows = panel.locator(part('control'));
  expect(await rows.count(), 'the read offers only the actor already on the record').toBe(1);
  expect(await seen(rows.first()), 'and it is that actor').toContain(OWNER.name);
});

test('record-header prop updatedAt: set renders the elapsed time with the instant in its accessible name @record-header', async ({ page }) => {
  await open(page, DEFAULT);
  const stamp = first(page, 'timestamp');
  expect(await stamp.getAttribute('hidden'), 'the timestamp part is in the frame').toBeNull();
  expect(await seen(stamp), 'the elapsed time is rendered as text').toMatch(/\d\s*[a-zA-Z]/);
  const hidden = await stamp.locator('.sr-only').textContent();
  expect((hidden ?? '').includes(String(new Date(Date.parse(UPDATED)).getFullYear())), 'the instant rides in the accessible name').toBe(true);
});

test('record-header prop updatedAt unset: the timestamp part is hidden rather than inventing an instant @record-header', async ({ page }) => {
  await open(page, DEFAULT);
  await drive(page, DEFAULT.id, { updatedAt: null });
  expect(await first(page, 'timestamp').getAttribute('hidden'), 'the timestamp part is hidden').not.toBeNull();
});

test('record-header prop dirty: dirty=true renders the unsaved indicator with color.state.dirty @record-header', async ({ page }) => {
  await open(page, DEFAULT);
  await drive(page, DEFAULT.id, { dirty: true });
  // §12's Button renders an `indicator` of its own inside every control; this component's own part is
  // the one NOT inside a button, which is the lookup this contract owes (Button.tsx says so).
  const own = await page.evaluate(() => {
    const all = Array.from(document.querySelectorAll('#storybook-root [data-part="indicator"]')) as HTMLElement[];
    const el = all.find((n) => n.closest('[data-ui="button"]') === null);
    if (!el) return null;
    return {
      hidden: el.hasAttribute('hidden'),
      color: getComputedStyle(el).color,
      text: (el.textContent ?? '').replace(/\s+/g, ' ').trim(),
    };
  });
  expect(own, 'the frame carries an indicator of its own').not.toBeNull();
  expect(own!.hidden, 'the indicator part is shown, not hidden').toBe(false);
  expect(own!.color, 'the dot is inked with color.state.dirty').toBe(await tokenValue(page, 'color-state-dirty', 'color'));
  expect(own!.text, 'and the unsaved word is carried').toContain('Unsaved changes');
});

test('record-header prop loading: loading=true renders skeleton in each named part and the toolbar is absent @record-header', async ({ page }) => {
  await open(page, DEFAULT);
  await drive(page, DEFAULT.id, { loading: true });
  const names = ['summary', 'state', 'actor', 'deadline'];
  const withSkeleton: string[] = [];
  for (const n of names) if (await at(page, n).locator('[data-ui="skeleton"]').count() > 0) withSkeleton.push(n);
  expect(withSkeleton, 'the summary, state, actor and deadline render skeleton').toEqual(names);
  expect(await first(page, 'toolbar').getAttribute('hidden'), 'and the toolbar is absent').not.toBeNull();
});

// ── keyboard — key by key ─────────────────────────────────────────────────────────────────────────────

test('record-header keyboard Tab moves through the owner control and each toolbar action in order @record-header', async ({ page }) => {
  await open(page, DEFAULT);
  // The focusables the header carries, in DOM order: every toolbar action and the owner control.
  const order = await page.evaluate(() => Array.from(
    document.querySelectorAll('#storybook-root [data-ui="record-header"] button, #storybook-root [data-ui="record-header"] a[href], #storybook-root [data-ui="record-header"] [tabindex]:not([tabindex="-1"])'),
  ).map((el) => el.getAttribute('data-part')));
  expect(order.length, 'the header carries its reachable controls').toBeGreaterThan(1);
  expect(order, 'the owner control and each toolbar action are in the order').toEqual(expect.arrayContaining(['trigger', 'control']));
  await page.locator(`${part(order[0]!)}`).first().focus();
  const visited: (string | null)[] = [];
  for (let i = 1; i < order.length; i++) {
    await page.keyboard.press('Tab');
    visited.push(await focusPart(page));
  }
  expect(visited, 'Tab steps through the header controls in logical order').toEqual(order.slice(1));
});

test('record-header keyboard Enter activates the focused toolbar action @record-header', async ({ page }) => {
  await open(page, DEFAULT);
  await drive(page, DEFAULT.id, {}, ['onTransition']);
  const enabled = at(page, 'control').filter({ hasNot: page.locator('[aria-disabled="true"]') }).first();
  await enabled.focus();
  await page.keyboard.press('Enter');
  expect((await calls(page)).some((c) => c.name === 'onTransition'), 'Enter activates the focused action').toBe(true);
});

test('record-header keyboard Space activates the focused toolbar action @record-header', async ({ page }) => {
  await open(page, DEFAULT);
  await drive(page, DEFAULT.id, {}, ['onTransition']);
  const enabled = at(page, 'control').filter({ hasNot: page.locator('[aria-disabled="true"]') }).first();
  await enabled.focus();
  await page.keyboard.press('Space');
  expect((await calls(page)).some((c) => c.name === 'onTransition'), 'Space activates the focused action').toBe(true);
});

test('record-header keyboard Escape closes the owner list and returns focus to the control that opened it @record-header', async ({ page }) => {
  await open(page, DEFAULT);
  const trigger = ownerTrigger(page);
  await trigger.click();
  await expect(at(page, 'panel'), 'the owner list opens').toBeAttached();
  await page.keyboard.press('Escape');
  await expect(at(page, 'panel'), 'Escape closes the owner list').toHaveCount(0);
  expect(await holdsFocus(page, trigger), 'and returns focus to the control that opened it').toBe(true);
});

// ── states — each declared state's visible difference ────────────────────────────────────────────────

const LIFECYCLE_STATES = ['draft', 'pending', 'approved', 'rejected', 'escalated', 'on-hold', 'resolved', 'at-risk', 'overdue'];
for (const s of LIFECYCLE_STATES) {
  test(`record-header state ${s} paints its own word in the state part @record-header`, async ({ page }) => {
    await open(page, DEFAULT);
    await drive(page, DEFAULT.id, stateArgs[s] ?? { state: s });
    expect(await seen(first(page, 'state')), `the ${s} state says so in words`).toBe(lifecycleWord(s));
  });
}

test('record-header state at-risk moves the deadline to the at-risk token @record-header', async ({ page }) => {
  await open(page, DEFAULT);
  await drive(page, DEFAULT.id, { state: 'at-risk', deadline: DEADLINE_AT_RISK });
  expect(await seen(first(page, 'state')), 'the record reads the at-risk word').toBe('At risk');
  expect(await first(page, 'deadline').getAttribute('data-state'), 'and the deadline carries the at-risk state').toBe('at-risk');
});

test('record-header state overdue moves the deadline to the overdue token @record-header', async ({ page }) => {
  await open(page, DEFAULT);
  await drive(page, DEFAULT.id, { state: 'overdue', deadline: DEADLINE_BREACHED });
  expect(await seen(first(page, 'state')), 'the record reads the overdue word').toBe('Overdue');
  expect(await first(page, 'deadline').getAttribute('data-state'), 'and the deadline carries the overdue state').toBe('overdue');
});

test('record-header state loading replaces the facts with skeleton and drops the toolbar @record-header', async ({ page }) => {
  await open(page, DEFAULT);
  await drive(page, DEFAULT.id, stateArgs.loading);
  expect(await at(page, 'skeleton').count(), 'the placeholders are drawn').toBeGreaterThan(0);
  expect(await first(page, 'toolbar').getAttribute('hidden'), 'and no action is offered').not.toBeNull();
});

// ── stress fixtures that apply — the props that carry stress data ─────────────────────────────────────

for (const [kind, value] of Object.entries(stressArgs.record)) {
  test(`record-header stress record ${kind} renders the record title in full @record-header`, async ({ page }) => {
    await open(page, DEFAULT);
    await drive(page, DEFAULT.id, { record: value });
    expect(await seen(first(page, 'summary')), `the ${kind} record title renders`).toContain((value as { label: string }).label);
  });
}

for (const [kind, value] of Object.entries(stressArgs.transitions)) {
  test(`record-header stress transitions ${kind} offers exactly the reachable moves @record-header`, async ({ page }) => {
    await open(page, DEFAULT);
    await drive(page, DEFAULT.id, { transitions: value });
    const reachable = (value as { from: string }[]).filter((t) => t.from === 'pending');
    expect((await moveLabels(page)).length, `the ${kind} set offers its own reachable moves`).toBe(reachable.length);
  });
}

for (const [kind, value] of Object.entries(stressArgs.owner)) {
  test(`record-header stress owner ${kind} names the owner in the actor part @record-header`, async ({ page }) => {
    await open(page, DEFAULT);
    await drive(page, DEFAULT.id, { owner: value });
    expect(await seen(first(page, 'actor')), `the ${kind} owner name renders`).toContain((value as { name: string }).name);
  });
}

for (const [kind, value] of Object.entries(stressArgs.attributes)) {
  test(`record-header stress attributes ${kind} renders exactly the visible attributes @record-header`, async ({ page }) => {
    await open(page, DEFAULT);
    await drive(page, DEFAULT.id, { attributes: value });
    const shown = (value as { visible?: boolean }[]).filter((a) => a.visible !== false);
    expect(await at(page, 'badge').count(), `the ${kind} set renders only its visible attributes`).toBe(shown.length);
  });
}
