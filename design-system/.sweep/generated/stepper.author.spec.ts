// Author spec for the "stepper" entry (§34). The generated stepper.spec.ts carries the generic layers
// (frame, text, sizing, contrast, motion, gestures, a11y); THIS file adds what only the contract's prose
// can say -- each props[].effect, the keyboard map key by key, focus.entry, each declared state's visible
// difference and the stress fixtures that apply. Every title carries `@stepper`, so `--grep @stepper`
// selects exactly this file.
//
// Args are driven through Storybook's `updateStoryArgs` channel, which MERGES: only the prop under test is
// sent, so the story's own `steps`/`currentStep` survive a drive that names neither. Storybook has no
// actions addon (`features.actions:false`), so a routed event is observed by installing `onChange` as an
// in-page argument -- `updateStoryArgs` is emitted on the preview channel IN-PAGE, so the function survives.
import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { openStory, type Entry } from '../harness/story';
import { stressArgs } from '../../stepper/Stepper.fixtures';

const BASE = process.env.SB_URL ?? 'http://127.0.0.1:6006';
const INDEX = JSON.parse(readFileSync(process.env.SB_INDEX ?? 'storybook-static/index.json', 'utf8'));
const contract = JSON.parse(readFileSync(new URL('../../contract.json', import.meta.url), 'utf8'));
const C = (contract as any).components.find((k: any) => k.id === 'stepper');
const THEME = 'light';

const STORIES: Entry[] = (Object.values(INDEX.entries) as Entry[])
  .filter((e) => e.type === 'story' && e.title.endsWith('/Stepper'))
  .map((e) => ({ ...e, sizing: (C as any).sizing }));
const story = (name: string): Entry => {
  const e = STORIES.find((s) => s.name === name);
  if (!e) throw new Error(`the Stepper group has no "${name}" story`);
  return e;
};

const DEFAULT = story('Default');
const VERTICAL = story('Vertical');
const ERROR = story('Error');
const DISABLED = story('Disabled');

const part = (name: string) => `[data-part="${name}"]`;
const parts = (page: Page, name: string) => page.locator(part(name));
const countPart = (page: Page, name: string) => page.locator(part(name)).count();

/** `openStory`'s one flaky gate is the `data-theme`/canvas assertion under the sweep's 16 workers against a
 *  single dev server; the frame is deterministic, so a bounded re-open is enough and nothing below retries. */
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

/**
 * Drive args at runtime (the channel MERGES, so the story's own args are left as they are), optionally
 * installing the named callbacks as in-page functions so an activation's routed event is observable
 * without the actions addon. Waits for the re-render before returning.
 */
async function drive(page: Page, storyId: string, args: Record<string, unknown>, handlers: string[] = []) {
  await page.evaluate(({ storyId, args, handlers }) => new Promise<void>((done) => {
    const w = window as any;
    w.__stepCalls = [];
    const next: Record<string, unknown> = { ...args };
    for (const h of handlers) next[h] = (...a: unknown[]) => w.__stepCalls.push({ name: h, args: a });
    const ch = w.__STORYBOOK_ADDONS_CHANNEL__;
    ch.once('storyRendered', () => requestAnimationFrame(() => { const R = (window as any).__STORYBOOK_PREVIEW__?.currentRender; const P = ['loading', 'beforeEach', 'rendering', 'playing', 'afterEach']; const w = () => { const ph = R?.phase; if (typeof ph === 'string' && !P.includes(ph)) done(); else setTimeout(w, 50); }; w(); }));
    ch.emit('updateStoryArgs', { storyId, updatedArgs: next });
  }), { storyId, args, handlers });
}
const calls = (page: Page) => page.evaluate(() => (window as any).__stepCalls as { name: string; args: unknown[] }[]);

type Step = { label: string; status: string; optional?: boolean };
const FOUR: Step[] = [
  { label: 'Draft', status: 'complete' },
  { label: 'Review', status: 'current' },
  { label: 'Publish', status: 'error' },
  { label: 'Archive', status: 'disabled' },
];

// ── props[].effect — one exact expect per declared effect ────────────────────────────────────────────

test('stepper prop steps four entries render four items, each with the declared status on its step-marker @stepper', async ({ page }) => {
  await open(page, DEFAULT);
  await drive(page, DEFAULT.id, { steps: FOUR, currentStep: 1 });
  // The status reaches the marker as `data-state` (current/error/disabled) or, where the status has one,
  // as the marker's own glyph (complete/error) — read from the marker itself, never from a sibling.
  const marks = await parts(page, 'item').evaluateAll((items) => items.map((li) => {
    const m = li.querySelector('[data-part="step-marker"]');
    return m?.getAttribute('data-state') ?? (m?.querySelector('svg') ? 'complete' : '');
  }));
  expect(marks, 'four item parts render, each with the declared status on its step-marker').toEqual(FOUR.map((s) => s.status));
});

test('stepper prop orientation=vertical stacks the rows on the block axis and runs the separators vertically @stepper', async ({ page }) => {
  await open(page, VERTICAL);
  const shape = await page.evaluate(() => {
    const root = document.querySelector('#storybook-root [data-part="root"]') as HTMLElement;
    const items = Array.from(root.querySelectorAll('[data-part="item"]')) as HTMLElement[];
    const sep = root.querySelector('[data-part="separator"]') as HTMLElement | null;
    const box = (e: HTMLElement | null) => e?.getBoundingClientRect() ?? ({ width: 0, height: 0, top: 0, left: 0, bottom: 0 } as DOMRect);
    const a = box(items[0]), b = box(items[1]), s = box(sep);
    return {
      direction: getComputedStyle(root).flexDirection,
      stacked: b.top >= a.bottom - 1 && Math.abs(b.left - a.left) <= 1,
      separatorVertical: s.height > s.width && s.width <= 2,
    };
  });
  expect(shape, 'orientation=vertical stacks the rows on the block axis and runs the separators vertically').toEqual({
    direction: 'column',
    stacked: true,
    separatorVertical: true,
  });
});

test('stepper prop clickable=false leaves the step markers unfocusable and activation emits nothing @stepper', async ({ page }) => {
  await open(page, DEFAULT);
  await drive(page, DEFAULT.id, { clickable: false }, ['onChange']);
  await parts(page, 'step-marker').nth(1).evaluate((el) => (el as HTMLElement).click());
  const observed = await page.evaluate(() => {
    const w = window as any;
    const markers = Array.from(document.querySelectorAll('[data-part="step-marker"]')) as HTMLElement[];
    return { focusable: markers.some((m) => m.tabIndex >= 0), emitted: (w.__stepCalls as unknown[]).length };
  });
  expect(observed, 'clickable=false leaves the markers unfocusable and activation emits nothing').toEqual({ focusable: false, emitted: 0 });
});

test('stepper prop currentStep=2 puts aria-current=step on the third step and the current state on its marker @stepper', async ({ page }) => {
  await open(page, DEFAULT);
  await drive(page, DEFAULT.id, { currentStep: 2 });
  const third = await page.evaluate(() => {
    const items = Array.from(document.querySelectorAll('[data-part="item"]'));
    const li = items[2];
    return {
      ariaCurrent: li.getAttribute('aria-current'),
      markerState: (li.querySelector('[data-part="step-marker"]') as HTMLElement).getAttribute('data-state'),
    };
  });
  expect(third, 'the third step carries aria-current=step and its marker renders the current style').toEqual({ ariaCurrent: 'step', markerState: 'current' });
});

// ── keyboard — key by key ─────────────────────────────────────────────────────────────────────────────

for (const [key, press] of [['Enter', 'Enter'], ['Space', 'Space']] as const) {
  test(`stepper keyboard ${key} activates the focused step when clickable @stepper`, async ({ page }) => {
    await open(page, DEFAULT);
    await drive(page, DEFAULT.id, {}, ['onChange']);
    await parts(page, 'step-marker').nth(1).focus();
    await page.keyboard.press(press);
    expect((await calls(page)).at(-1), `${key} activates the focused step under clickable`).toEqual({ name: 'onChange', args: [1] });
  });
}

test('stepper keyboard Tab moves between the step markers when clickable @stepper', async ({ page }) => {
  await open(page, DEFAULT);
  await parts(page, 'step-marker').nth(0).focus();
  await page.keyboard.press('Tab');
  const at = await page.evaluate(() => {
    const markers = Array.from(document.querySelectorAll('[data-part="step-marker"]'));
    return markers.indexOf(document.activeElement as Element);
  });
  expect(at, 'Tab moves focus to the next step marker').toBe(1);
});

// ── focus.entry — the contract declares "the first step marker when clickable"; focus.return is null ────

test('stepper focus entry is the first step marker when clickable @stepper', async ({ page }) => {
  await open(page, DEFAULT);
  // The preview document carries Storybook's own offscreen controls ahead of the canvas, so `Tab` is
  // pressed (bounded) until focus lands inside the stepper, and the landing spot is what is asserted.
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  let landed = -1;
  for (let i = 0; i < 6 && landed < 0; i++) {
    await page.keyboard.press('Tab');
    landed = await page.evaluate(() => {
      const markers = Array.from(document.querySelectorAll('[data-part="step-marker"]'));
      return markers.indexOf(document.activeElement as Element);
    });
  }
  expect(landed, 'the stepper is entered on the first step marker').toBe(0);
});

// ── states — each declared state's visible difference ────────────────────────────────────────────────

const paint = (page: Page, i: number) => parts(page, 'step-marker').nth(i)
  .evaluate((el) => { const cs = getComputedStyle(el); return `${cs.backgroundColor}|${cs.borderTopColor}|${cs.color}`; });

test('stepper state current paints a visible difference on its step-marker @stepper', async ({ page }) => {
  await open(page, DEFAULT);
  expect(await parts(page, 'step-marker').nth(1).getAttribute('data-state'), 'the current state is carried on the marker').toContain('current');
  expect(await paint(page, 1), 'the current marker differs visibly from a resting marker').not.toBe(await paint(page, 0));
});

test('stepper state active paints a visible difference on its step-marker @stepper', async ({ page }) => {
  await open(page, DEFAULT);
  // The resting frame is stable, so it is read once; the pressed frame is not -- `pointerdown` sets React
  // state, and the marker's `data-state=active` (and the paint it drives) lands a frame later. A one-shot
  // read samples before that frame, so both reads below retry.
  const resting = await paint(page, 0);
  await parts(page, 'step-marker').nth(2).dispatchEvent('pointerdown');
  await expect.poll(() => parts(page, 'step-marker').nth(2).getAttribute('data-state'), 'the pressed marker carries the active state').toContain('active');
  await expect.poll(() => paint(page, 2), 'the active marker differs visibly from a resting marker').not.toBe(resting);
});

test('stepper state error paints a visible difference on its step-marker @stepper', async ({ page }) => {
  await open(page, ERROR);
  expect(await parts(page, 'step-marker').nth(2).getAttribute('data-state'), 'the error state is carried on the marker').toContain('error');
  expect(await paint(page, 2), 'the error marker differs visibly from a resting marker').not.toBe(await paint(page, 0));
});

test('stepper state disabled paints a visible difference on its step-marker @stepper', async ({ page }) => {
  await open(page, DISABLED);
  const opacity = (i: number) => parts(page, 'step-marker').nth(i).evaluate((el) => parseFloat(getComputedStyle(el).opacity));
  expect(await parts(page, 'step-marker').nth(2).getAttribute('data-state'), 'the disabled state is carried on the marker').toContain('disabled');
  expect(await opacity(2), 'the disabled marker paints the disabled opacity against its enabled sibling').toBeLessThan(await opacity(0));
});

// ── stress fixtures that apply ───────────────────────────────────────────────────────────────────────
// The contract declares one stress prop for this entry — `steps` — with seven fixtures (empty, one, many,
// long-text, emoji, diacritics, rtl). Each drives the fixture and asserts the frame it produces.

test('stepper stress steps empty renders no step and never the nonsense counter "Step 1 of 0" @stepper', async ({ page }) => {
  await open(page, DEFAULT);
  await drive(page, DEFAULT.id, stressArgs.empty);
  expect(await countPart(page, 'item'), 'an empty run renders no step item').toBe(0);
  expect(await page.locator('#storybook-root').innerText(), 'an empty run never prints a step counter').not.toContain('Step 1 of 0');
});

test('stepper stress steps one renders exactly one step item @stepper', async ({ page }) => {
  await open(page, DEFAULT);
  await drive(page, DEFAULT.id, stressArgs.one);
  expect(await countPart(page, 'item'), 'a one-step run renders one item').toBe(1);
});

test('stepper stress steps many renders one item per step @stepper', async ({ page }) => {
  await open(page, DEFAULT);
  const many = stressArgs.many.steps as Step[];
  await drive(page, DEFAULT.id, stressArgs.many);
  expect(await countPart(page, 'item'), 'each of the many steps renders its own item').toBe(many.length);
});

for (const kind of ['long-text', 'emoji', 'diacritics', 'rtl'] as const) {
  test(`stepper stress steps ${kind} renders every label in full @stepper`, async ({ page }) => {
    await open(page, DEFAULT);
    const steps = stressArgs[kind].steps as Step[];
    await drive(page, DEFAULT.id, { steps });
    expect(await parts(page, 'label').allTextContents(), `the ${kind} labels render the strings they were given, never cut`).toEqual(steps.map((s) => s.label));
  });
}
