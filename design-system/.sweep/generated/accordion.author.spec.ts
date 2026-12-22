// Author spec for the "accordion" entry (§14). The generated accordion.spec.ts carries the generic
// layers (frame, text, sizing, contrast, motion, gestures); THIS file adds what only the contract's
// prose can say -- each props[].effect, the keyboard map, the declared states' visible difference and
// the stress fixtures that apply. Every title carries `@accordion`, so `--grep @accordion` selects
// exactly this file.
//
// The component renders its own header/panel/body over the sections it is given, and the open set is
// the one piece of state (`openIds`); `openNodes` seeds it synchronously. `drive` merges an override
// into the story's OWN args IN-PAGE (never round-tripping the React element children through
// page.evaluate), which is how a prop is exercised without dropping the sections.
import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { openStory, type Entry } from '../harness/story';
import { SECTIONS } from '../../accordion/Accordion.fixtures';

const BASE = process.env.SB_URL ?? 'http://127.0.0.1:6006';
const INDEX = JSON.parse(readFileSync(process.env.SB_INDEX ?? 'storybook-static/index.json', 'utf8'));
const contract = JSON.parse(readFileSync(new URL('../../contract.json', import.meta.url), 'utf8'));
const C = (contract as any).components.find((k: any) => k.id === 'accordion');
const THEME = 'light';

// The section ids the frames are drawn from, in declared order -- trigger[i] owns SECTIONS[i].
const IDS = (SECTIONS as { id: string }[]).map((s) => s.id);
const SETTLE = 400;

const STORIES: Entry[] = (Object.values(INDEX.entries) as Entry[])
  .filter((e) => e.type === 'story' && e.title.endsWith('/Accordion'))
  .map((e) => ({ ...e, sizing: (C as any).sizing }));
const story = (name: string): Entry => {
  const e = STORIES.find((s) => s.name === name);
  if (!e) throw new Error(`the Accordion group has no "${name}" story`);
  return e;
};

const DEFAULT = story('Default');
const CLOSED = story('Closed');
const DISABLED = story('Disabled');
const MULTI = story('Multi');
const SECTION_DISABLED = story('Section Disabled');

/**
 * `openStory`'s one flaky gate is the `data-theme` assertion: under the sweep's 16 workers against a
 * single dev server the theme decorator lags its 5 s bound (the sibling badge spec flakes the same way,
 * so it is the server, not this file). The frame itself is deterministic, so a bounded re-open is enough;
 * the assertions that follow are never retried.
 */
const open = async (page: Page, e: Entry) => {
  for (let attempt = 1; ; attempt++) {
    try {
      return await openStory(page, BASE, e, THEME);
    } catch (err) {
      if (attempt >= 4) throw err;
      await page.waitForTimeout(500 * attempt);
    }
  }
};

const part = (name: string) => `[data-part="${name}"]`;
const partAt = (page: Page, name: string, i: number) => page.locator(part(name)).nth(i);
const countPart = (page: Page, name: string) => page.locator(part(name)).count();
const expanded = (page: Page, i: number) => partAt(page, 'trigger', i).getAttribute('aria-expanded');
const height = (page: Page, name: string, i: number) => partAt(page, name, i).evaluate((el) => el.getBoundingClientRect().height);
const opacity = (page: Page, name: string, i: number) => partAt(page, name, i).evaluate((el) => parseFloat(getComputedStyle(el).opacity));

/**
 * Drive args at runtime. The override is merged into the story's OWN args IN THE PAGE, so the React
 * element `children` never leave the page and are never serialized. The named callbacks are installed
 * as in-page functions, so an activation's routed event is observable without the actions addon.
 */
async function drive(page: Page, storyId: string, overrides: Record<string, unknown>, handlers: string[] = []) {
  await page.evaluate(({ storyId, overrides, handlers }) => new Promise<void>((done) => {
    const w = window as any;
    w.__accCalls = [];
    const p = w.__STORYBOOK_PREVIEW__;
    Promise.resolve((p.storyStoreValue ?? p.storyStore).loadStory({ storyId })).then((st: any) => {
      const next: Record<string, unknown> = { ...(st.initialArgs ?? {}), ...overrides };
      for (const h of handlers) next[h] = (...a: unknown[]) => w.__accCalls.push({ name: h, args: a });
      const ch = w.__STORYBOOK_ADDONS_CHANNEL__;
      ch.once('storyRendered', () => requestAnimationFrame(() => { const R = (window as any).__STORYBOOK_PREVIEW__?.currentRender; const P = ['loading', 'beforeEach', 'rendering', 'playing', 'afterEach']; const w = () => { const ph = R?.phase; if (typeof ph === 'string' && !P.includes(ph)) done(); else setTimeout(w, 50); }; w(); }));
      ch.emit('updateStoryArgs', { storyId, updatedArgs: next });
    });
  }), { storyId, overrides, handlers });
}

// The root carries an ambient `ds-mdb-bob` and the header a sheen, so Playwright's "element is stable"
// gate never clears and a real click never lands. Activating the header is a click on a real button
// either way; dispatching it is the same activation without the animation gate.
const clickTrigger = async (page: Page, i: number) => {
  await partAt(page, 'trigger', i).evaluate((el) => (el as HTMLElement).click());
  await page.waitForTimeout(SETTLE);
};

// ── props[].effect — one exact expect per declared effect ────────────────────────────────────────────

test('accordion prop openNodes names the triggers that read aria-expanded=true @accordion', async ({ page }) => {
  await open(page,DEFAULT);
  await drive(page, DEFAULT.id, { openNodes: [IDS[0], IDS[1]] });
  expect(await expanded(page, 0), 'the trigger of the first id in openNodes is expanded').toBe('true');
  expect(await expanded(page, 1), 'the trigger of the second id in openNodes is expanded').toBe('true');
});

test('accordion prop multi=true opening one item leaves every other open item expanded @accordion', async ({ page }) => {
  await open(page,MULTI);
  await drive(page, MULTI.id, { multi: true, openNodes: [IDS[0]] });
  expect(await expanded(page, 0), 'the item openNodes names starts expanded').toBe('true');
  await clickTrigger(page, 1);
  expect(await expanded(page, 0), 'opening a second item leaves the first open').toBe('true');
  expect(await expanded(page, 1), 'the activated item is expanded under multi').toBe('true');
});

test('accordion prop disabled=true sets aria-disabled on the header and activating it does not toggle @accordion', async ({ page }) => {
  await open(page,DISABLED);
  expect(await partAt(page, 'header', 0).getAttribute('aria-disabled'), 'the header announces it is disabled').toBe('true');
  const before = await expanded(page, 1);
  await clickTrigger(page, 1);
  expect(await expanded(page, 1), 'activating a disabled header does not toggle').toBe(before);
});

test('accordion prop headingLevel sets role=heading and aria-level on every header @accordion', async ({ page }) => {
  await open(page,DEFAULT);
  await drive(page, DEFAULT.id, { headingLevel: 4 });
  const n = await countPart(page, 'header');
  expect(n, 'the frame carries the declared headers').toBeGreaterThan(0);
  for (let i = 0; i < n; i++) {
    expect(await partAt(page, 'header', i).getAttribute('role'), 'the header is a heading').toBe('heading');
    expect(await partAt(page, 'header', i).getAttribute('aria-level'), 'the header sits at the level headingLevel names').toBe('4');
  }
});

// ── keyboard — key by key ─────────────────────────────────────────────────────────────────────────────

test('accordion keyboard Enter toggles the focused header @accordion', async ({ page }) => {
  await open(page,CLOSED);
  await partAt(page, 'trigger', 1).focus();
  expect(await expanded(page, 1), 'the focused header starts collapsed').toBe('false');
  await page.keyboard.press('Enter');
  await page.waitForTimeout(SETTLE);
  expect(await expanded(page, 1), 'Enter toggles the focused header').toBe('true');
});

test('accordion keyboard Space toggles the focused header @accordion', async ({ page }) => {
  await open(page,CLOSED);
  await partAt(page, 'trigger', 1).focus();
  expect(await expanded(page, 1), 'the focused header starts collapsed').toBe('false');
  await page.keyboard.press('Space');
  await page.waitForTimeout(SETTLE);
  expect(await expanded(page, 1), 'Space toggles the focused header').toBe('true');
});

test('accordion keyboard Tab moves to the next header @accordion', async ({ page }) => {
  await open(page,CLOSED);
  await partAt(page, 'trigger', 0).focus();
  await page.keyboard.press('Tab');
  const where = await page.evaluate(() => {
    const el = document.activeElement as HTMLElement | null;
    const t = el?.closest('[data-part="trigger"]') as HTMLElement | null;
    const all = Array.from(document.querySelectorAll('[data-part="trigger"]'));
    return { part: t?.getAttribute('data-part') ?? null, index: t ? all.indexOf(t) : -1 };
  });
  expect(where.part, 'focus lands on a header').toBe('trigger');
  expect(where.index, 'Tab moves to the next header').toBe(1);
});

// ── states — each declared state's visible difference ────────────────────────────────────────────────

test('accordion state open paints a visible difference @accordion', async ({ page }) => {
  await open(page,DEFAULT);
  await drive(page, DEFAULT.id, { openNodes: [IDS[0]] });
  await page.waitForTimeout(SETTLE);
  expect(await partAt(page, 'panel', 0).getAttribute('data-state'), 'the open panel carries the open state').toBe('open');
  expect(await partAt(page, 'panel', 1).getAttribute('data-state'), 'the untouched panel carries the closed state').toBe('closed');
  const openH = await height(page, 'panel', 0);
  const closedH = await height(page, 'panel', 1);
  expect(openH, 'the open section is painted where the closed one is not').toBeGreaterThan(closedH);
});

test('accordion state closed paints a visible difference @accordion', async ({ page }) => {
  await open(page,DEFAULT);
  await drive(page, DEFAULT.id, { openNodes: [] });
  await page.waitForTimeout(SETTLE);
  expect(await partAt(page, 'panel', 0).getAttribute('data-state'), 'the collapsed panel carries the closed state').toBe('closed');
  const closedH = await height(page, 'panel', 0);
  expect(closedH, 'a closed panel paints no body').toBeLessThanOrEqual(1);
  await clickTrigger(page, 0);
  const openH = await height(page, 'panel', 0);
  expect(openH, 'the closed frame is visibly different from the open one').toBeGreaterThan(closedH + 1);
});

test('accordion state disabled paints a visible difference @accordion', async ({ page }) => {
  await open(page,SECTION_DISABLED);
  await drive(page, SECTION_DISABLED.id, { openNodes: [] });
  await page.waitForTimeout(SETTLE);
  expect(await partAt(page, 'header', 1).getAttribute('data-state'), 'the disabled section header carries the disabled state').toBe('disabled');
  const disabled = await opacity(page, 'trigger', 1);
  const enabled = await opacity(page, 'trigger', 0);
  expect(disabled, 'the disabled trigger is dimmed against its enabled sibling').toBeLessThan(enabled);
});

// ── stress fixtures that apply ───────────────────────────────────────────────────────────────────────
// Accordion.fixtures.ts declares `stressArgs = {}` -- the entry ships no stress data, so there is none
// to drive. The unrepresentable frames (`multi`, per-section `disabled`) are covered above as declared
// shapes, from the dedicated Multi / SectionDisabled stories rather than a stress fixture.
