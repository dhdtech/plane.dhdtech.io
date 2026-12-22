// Author spec for the "segmented-control" entry (§15). The generated segmented-control.spec.ts carries the
// generic layers (frame, text, sizing, contrast, motion, gestures); THIS file adds what only the contract's
// prose can say -- each props[].effect, the keyboard map, focus.entry, each declared state's visible
// difference and the stress fixtures that apply. Every title carries `@segmented-control`, so
// `--grep @segmented-control` selects exactly this file.
//
// Storybook has NO actions addon (`features.actions:false`), so a routed event is observed by installing
// the callback as an argument: `updateStoryArgs` is emitted on the preview channel IN-PAGE, so a function
// built here survives and fires when the component calls it.
import { test, expect, type Page, type Locator } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { openStory, type Entry } from '../harness/story';
import { OPTIONS, stressArgs } from '../../segmented-control/SegmentedControl.fixtures';

const BASE = process.env.SB_URL ?? 'http://127.0.0.1:6006';
const INDEX = JSON.parse(readFileSync(process.env.SB_INDEX ?? 'storybook-static/index.json', 'utf8'));
const contract = JSON.parse(readFileSync(new URL('../../contract.json', import.meta.url), 'utf8'));
const C = (contract as any).components.find((k: any) => k.id === 'segmented-control');
const THEME = 'light';

const STORIES: Entry[] = (Object.values(INDEX.entries) as Entry[])
  .filter((e) => e.type === 'story' && e.title.endsWith('/SegmentedControl'))
  .map((e) => ({ ...e, sizing: (C as any).sizing }));
const story = (name: string): Entry => {
  const e = STORIES.find((s) => s.name === name);
  if (!e) throw new Error(`the SegmentedControl group has no "${name}" story`);
  return e;
};
const DEFAULT = story('Default');

const part = (name: string) => `[data-part="${name}"]`;
const items = (page: Page) => page.locator(part('item'));
const root = (page: Page) => page.locator(part('root')).first();

/** The item whose whole label is `label`, located by role, so a missing/incorrect role fails the assertion. */
const itemByLabel = (page: Page, label: string) => page.getByRole('radio', { name: label, exact: true });

/**
 * Drive args at runtime, installing the named callbacks as in-page functions so an activation's routed
 * event is observable without the actions addon. Waits for the re-render before returning.
 */
async function drive(page: Page, storyId: string, args: Record<string, unknown>, handlers: string[] = []) {
  await page.evaluate(({ storyId, args, handlers }) => new Promise<void>((done) => {
    const w = window as any;
    w.__scCalls = [];
    const next: Record<string, unknown> = { ...args };
    for (const h of handlers) next[h] = (...a: unknown[]) => w.__scCalls.push({ name: h, args: a });
    const ch = w.__STORYBOOK_ADDONS_CHANNEL__;
    ch.once('storyRendered', () => requestAnimationFrame(() => { const R = (window as any).__STORYBOOK_PREVIEW__?.currentRender; const P = ['loading', 'beforeEach', 'rendering', 'playing', 'afterEach']; const w = () => { const ph = R?.phase; if (typeof ph === 'string' && !P.includes(ph)) done(); else setTimeout(w, 50); }; w(); }));
    ch.emit('updateStoryArgs', { storyId, updatedArgs: next });
  }), { storyId, args, handlers });
}
const calls = (page: Page) => page.evaluate(() => (window as any).__scCalls as { name: string; args: unknown[] }[]);

/**
 * Put the control on a known selection regardless of the args it mounted with: drive to a DIFFERENT
 * value first, then the target. A single drive to the value the story already carries is a no-op at the
 * args level -- no prop change, no re-render -- so a control whose own picked value had drifted would
 * stay there. Two writes always land on the target.
 */
const labelFor = (value: string) => OPTIONS.find((o) => o.value === value)?.label ?? value;

async function selectValue(page: Page, target: string) {
  const other = OPTIONS.find((o) => o.value !== target)?.value ?? 'day';
  await drive(page, DEFAULT.id, { options: OPTIONS, value: other });
  await drive(page, DEFAULT.id, { options: OPTIONS, value: target });
  // The component re-seats the selection from `value` in a post-paint effect, so a render can be up before
  // the move has landed; wait for the target item to actually carry the selection before returning.
  await expect.poll(() => checkedLabel(page), { timeout: 5000 }).toBe(labelFor(target));
}

/** The item's press scale -- the `scale` property Tailwind v4 sets, `none` at rest. */
const pressScale = (page: Page, item: Locator) => item.evaluate((e) => {
  const s = getComputedStyle(e).scale;
  return s === 'none' || s === '' ? 1 : parseFloat(s);
});

const focusedLabel = (page: Page) => page.evaluate(() => {
  const el = document.activeElement as HTMLElement | null;
  return el?.getAttribute('data-part') === 'item' ? el.textContent : null;
});
const checkedLabel = (page: Page) => page.evaluate(() => {
  const el = document.querySelector('[data-part="item"][aria-checked="true"]');
  return el ? el.textContent : null;
});

/** The thumb's box against the item it tracks -- the pair the contract says must agree. Polled, because the
 *  thumb travels (a slow, eased slide) and a mid-flight read is a false negative. */
const thumbAlignsTo = async (page: Page, item: Locator) => {
  await expect.poll(async () => {
    const t = await page.locator(part('thumb')).first().boundingBox();
    const i = await item.boundingBox();
    if (!t || !i) return Number.POSITIVE_INFINITY;
    return Math.max(Math.abs(t.x - i.x), Math.abs(t.width - i.width));
  }, { timeout: 5000 }).toBeLessThanOrEqual(1);
};

/** Every label span in the frame that is cut (clipped by its own box, or ellipsised). */
const cutLabels = (page: Page) => page.evaluate(() => {
  const bad: string[] = [];
  document.querySelectorAll('[data-part="item"], [data-part="narrow-select"]').forEach((el) => {
    el.querySelectorAll('span').forEach((s) => {
      if (s.scrollWidth - s.clientWidth > 1) bad.push(s.textContent ?? '');
      if (getComputedStyle(s).textOverflow === 'ellipsis') bad.push(s.textContent ?? '');
    });
  });
  return bad;
});

// ── props[].effect — one test per declared effect, asserting only what the contract observes ──────────

test('segmented-control prop options non-empty renders one item part per option @segmented-control', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await drive(page, DEFAULT.id, { options: OPTIONS });
  expect(await items(page).count(), 'one item part renders per option').toBe(OPTIONS.length);
});

test('segmented-control prop value marks the matching item aria-checked and aligns the thumb to it @segmented-control', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await selectValue(page, 'month');
  const target = itemByLabel(page, 'Month');
  await expect(target, 'the item the value names carries aria-checked=true').toHaveAttribute('aria-checked', 'true');
  await thumbAlignsTo(page, target);
});

test('segmented-control prop disabled makes no item focusable and fires no onChange @segmented-control', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await selectValue(page, 'week');
  await drive(page, DEFAULT.id, { options: OPTIONS, value: 'week', disabled: true }, ['onChange']);
  expect(await items(page).count(), 'the disabled control still renders its items').toBeGreaterThan(0);
  expect(
    await items(page).evaluateAll((els) => els.every((e) => (e as HTMLButtonElement).disabled)),
    'no item is focusable while disabled=true',
  ).toBe(true);
  await items(page).first().click({ force: true });
  expect((await calls(page)).map((c) => c.name), 'a disabled control fires no onChange').toEqual([]);
});

// ── keyboard — the contract's map, key by key ─────────────────────────────────────────────────────────

test('segmented-control keyboard ArrowRight moves to and selects the next item @segmented-control', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await selectValue(page, 'day');
  await itemByLabel(page, 'Day').focus();
  await page.keyboard.press('ArrowRight');
  await expect.poll(() => focusedLabel(page), { message: 'ArrowRight moves focus to the next item', timeout: 5000 }).toBe('Week');
  await expect.poll(() => checkedLabel(page), { message: 'ArrowRight selects the item it moved to', timeout: 5000 }).toBe('Week');
});

test('segmented-control keyboard ArrowLeft moves to and selects the previous item @segmented-control', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await selectValue(page, 'month');
  await itemByLabel(page, 'Month').focus();
  await page.keyboard.press('ArrowLeft');
  await expect.poll(() => focusedLabel(page), { message: 'ArrowLeft moves focus to the previous item', timeout: 5000 }).toBe('Week');
  await expect.poll(() => checkedLabel(page), { message: 'ArrowLeft selects the item it moved to', timeout: 5000 }).toBe('Week');
});

test('segmented-control keyboard Home moves to and selects the first item @segmented-control', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await selectValue(page, 'month');
  await itemByLabel(page, 'Month').focus();
  await page.keyboard.press('Home');
  await expect.poll(() => focusedLabel(page), { message: 'Home moves focus to the first item', timeout: 5000 }).toBe('Day');
  await expect.poll(() => checkedLabel(page), { message: 'Home selects the first item', timeout: 5000 }).toBe('Day');
});

test('segmented-control keyboard End moves to and selects the last item @segmented-control', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await selectValue(page, 'day');
  await itemByLabel(page, 'Day').focus();
  await page.keyboard.press('End');
  await expect.poll(() => focusedLabel(page), { message: 'End moves focus to the last item', timeout: 5000 }).toBe('Month');
  await expect.poll(() => checkedLabel(page), { message: 'End selects the last item', timeout: 5000 }).toBe('Month');
});

test('segmented-control keyboard Space selects the focused item @segmented-control', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await selectValue(page, 'day');
  await itemByLabel(page, 'Month').focus();
  await page.keyboard.press('Space');
  await expect.poll(() => checkedLabel(page), { message: 'Space selects the focused item', timeout: 5000 }).toBe('Month');
});

// ── focus.entry / focus.return ────────────────────────────────────────────────────────────────────────

test('segmented-control focus.entry is the selected item @segmented-control', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await selectValue(page, 'month');
  expect(
    await page.locator('[data-part="item"][tabindex="0"]').evaluateAll((els) => els.map((e) => e.textContent)),
    'the selected item is the row sole tab stop, so focus enters on it',
  ).toEqual(['Month']);
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await page.keyboard.press('Tab');
  expect(await focusedLabel(page), 'a Tab lands on the selected item').toBe('Month');
});
// focus.return is null in the contract, so there is nothing to assert on return.

// ── states — each declared state's visible difference ─────────────────────────────────────────────────

test('segmented-control state selected paints a visible difference @segmented-control', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await selectValue(page, 'week');
  const selected = itemByLabel(page, 'Week');
  const other = itemByLabel(page, 'Day');
  await expect(selected, 'the selected state is carried by the item').toHaveAttribute('data-state', /selected/);
  const selectedInk = await selected.evaluate((e) => getComputedStyle(e).color);
  const otherInk = await other.evaluate((e) => getComputedStyle(e).color);
  expect(selectedInk, 'the selected item paints its own ink, visibly different from an unselected item').not.toBe(otherInk);
});

test('segmented-control state disabled paints a visible difference @segmented-control', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  const restingOpacity = await items(page).first().evaluate((e) => getComputedStyle(e).opacity);
  await drive(page, DEFAULT.id, { options: OPTIONS, value: 'week', disabled: true });
  expect(await root(page).getAttribute('data-state'), 'the disabled state is carried by the root').toContain('disabled');
  const disabledOpacity = await items(page).first().evaluate((e) => getComputedStyle(e).opacity);
  expect(disabledOpacity, 'the disabled frame is dimmed, visibly different from the resting frame').not.toBe(restingOpacity);
});

test('segmented-control state active paints a visible difference @segmented-control', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await selectValue(page, 'day');
  const item = itemByLabel(page, 'Month');
  const box = (await item.boundingBox())!;
  const resting = await pressScale(page, item);
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await expect(item, 'the held item carries the active state').toHaveAttribute('data-state', /active/);
  // The press scale is the visible difference: the held item is scaled down from its resting frame.
  await expect.poll(() => pressScale(page, item), { timeout: 4000 }).toBeLessThan(resting);
  await page.mouse.up();
});

// ── stress fixtures that apply ────────────────────────────────────────────────────────────────────────

test('segmented-control stress options empty renders no item and keeps the frame @segmented-control', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await drive(page, DEFAULT.id, { options: stressArgs.options.empty });
  expect(await root(page).count(), 'the frame renders with no options').toBe(1);
  expect(await items(page).count(), 'no item renders when there are no options').toBe(0);
});

test('segmented-control stress options one renders exactly one whole item @segmented-control', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await drive(page, DEFAULT.id, { options: stressArgs.options.one, value: 'day' });
  expect(await items(page).count(), 'one option renders one item').toBe(1);
  expect(await items(page).first().textContent(), 'the single item renders its whole label').toBe('Day');
});

test('segmented-control stress options many takes the narrow form with every option whole @segmented-control', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  const many = stressArgs.options.many as Array<{ value: string; label: string }>;
  await drive(page, DEFAULT.id, { options: many, value: 'w' });
  const trigger = page.locator(part('narrow-select'));
  await expect(trigger, 'more than three options is the narrow form, never a scrolling strip').toHaveCount(1);
  // The row carries an ambient bob, so the trigger's box never settles; the activation is what is asserted.
  await trigger.click({ force: true });
  const opts = page.locator(`${part('item')}[role="option"]`);
  expect(await opts.count(), 'one option renders per option in the narrow form').toBe(many.length);
  expect(await opts.evaluateAll((els) => els.map((e) => e.textContent)), 'every option renders its whole label').toEqual(many.map((o) => o.label));
});

test('segmented-control stress options long-text never cuts a label to make the row fit @segmented-control', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await drive(page, DEFAULT.id, { options: stressArgs.options['long-text'], value: 'a' });
  if (await page.locator(part('narrow-select')).count()) await page.locator(part('narrow-select')).click({ force: true });
  expect(await cutLabels(page), 'no label is clipped or ellipsised to make the row fit').toEqual([]);
  expect(
    await root(page).evaluate((e) => e.scrollWidth - e.clientWidth),
    'the control never becomes a horizontally scrolling strip',
  ).toBeLessThanOrEqual(1);
});

for (const kind of ['emoji', 'diacritics', 'rtl'] as const) {
  test(`segmented-control stress options ${kind} renders each label in full @segmented-control`, async ({ page }) => {
    await openStory(page, BASE, DEFAULT, THEME);
    const opts = stressArgs.options[kind] as Array<{ value: string; label: string }>;
    await drive(page, DEFAULT.id, { options: opts, value: opts[0].value });
    const shown = await items(page).evaluateAll((els) =>
      els.map((e) => (e.querySelector('span.whitespace-nowrap') as HTMLElement | null)?.textContent ?? ''));
    expect(shown, `the ${kind} labels render in full, never transliterated or cut`).toEqual(opts.map((o) => o.label));
    expect(await cutLabels(page), `no ${kind} label is clipped or ellipsised`).toEqual([]);
  });
}
