// Author spec for the "line-item-editor" entry (§57). The generated line-item-editor.spec.ts carries the
// generic layers (frame, text, sizing, contrast, motion, gestures); THIS file adds what only the contract's
// prose can say -- each props[].effect, the keyboard map, focus.entry/focus.return, the declared states'
// visible difference and the stress fixtures that apply. Every title carries `@line-item-editor`, so
// `--grep @line-item-editor` selects exactly this file.
//
// Storybook has NO actions addon (`features.actions:false`), so a routed event is observed by installing the
// callback as an argument: `updateStoryArgs` is emitted on the preview channel IN-PAGE, so a function built
// here survives and fires when the component activates it.
import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { openStory, remount, type Entry } from '../harness/story';
import { stressArgs } from '../../line-item-editor/LineItemEditor.fixtures';

const BASE = process.env.SB_URL ?? 'http://127.0.0.1:6006';
const INDEX = JSON.parse(readFileSync(process.env.SB_INDEX ?? 'storybook-static/index.json', 'utf8'));
const contract = JSON.parse(readFileSync(new URL('../../contract.json', import.meta.url), 'utf8'));
const C = (contract as any).components.find((k: any) => k.id === 'line-item-editor');
const THEME = 'light';

const STORIES: Entry[] = (Object.values(INDEX.entries) as Entry[])
  .filter((e) => e.type === 'story' && e.title.endsWith('/LineItemEditor'))
  .map((e) => ({ ...e, sizing: (C as any).sizing }));
const story = (name: string): Entry => {
  const e = STORIES.find((s) => s.name === name);
  if (!e) throw new Error(`the LineItemEditor group has no "${name}" story`);
  return e;
};
const DEFAULT = story('Default');

const part = (name: string) => `[data-part="${name}"]`;
const root = (page: Page) => page.locator('[data-ui="line-item-editor"]');
const partOf = (page: Page, name: string) => page.locator(part(name)).first();
const rows = (page: Page) => page.locator('[data-part="body"] [data-part="row"]');
const row = (page: Page, i: number) => rows(page).nth(i);
/** The three editable fields of a line, in the order the contract names them: description, quantity, unitPrice. */
const fields = (page: Page, i: number) => row(page, i).locator('input');
const amount = (page: Page, i: number) => row(page, i).locator(`${part('value')}`).first();
const toolbar = (page: Page, label: string) =>
  page.locator(`[data-part="toolbar"] ${part('toolbar-control')}`).filter({ hasText: label }).first();
const usd = (v: number, locale = 'en-US') => new Intl.NumberFormat(locale, { style: 'currency', currency: 'USD' }).format(v);

/**
 * Drive args at runtime, installing the named callbacks as in-page functions so a routed event is
 * observable without the actions addon. Only serializable args travel: a fixture function is dropped
 * (structured clone refuses a function) and the story's own args keep it. Waits for the re-render.
 */
async function drive(page: Page, storyId: string, args: Record<string, unknown>, handlers: string[] = []) {
  const safe = Object.fromEntries(Object.entries(args).filter(([, v]) => typeof v !== 'function'));
  await page.evaluate(({ storyId, args, handlers }) => new Promise<void>((done) => {
    const w = window as any;
    w.__lieCalls = [];
    const next: Record<string, unknown> = { ...args };
    for (const h of handlers) next[h] = (...a: unknown[]) => w.__lieCalls.push({ name: h, args: a });
    const ch = w.__STORYBOOK_ADDONS_CHANNEL__;
    ch.once('storyRendered', () => requestAnimationFrame(() => { const R = (window as any).__STORYBOOK_PREVIEW__?.currentRender; const P = ['loading', 'beforeEach', 'rendering', 'playing', 'afterEach']; const w = () => { const ph = R?.phase; if (typeof ph === 'string' && !P.includes(ph)) done(); else setTimeout(w, 50); }; w(); }));
    ch.emit('updateStoryArgs', { storyId, updatedArgs: next });
  }), { storyId, args: safe, handlers });
}
const calls = (page: Page) => page.evaluate(() => ((window as any).__lieCalls ?? []) as { name: string; args: unknown[] }[]);
const active = (page: Page, fn: () => unknown) => expect.poll(() => page.evaluate(fn));

// ── props[].effect -- one test per declared effect ───────────────────────────────────────────────────

// id: "an authoring error the page must prevent, never something the component rescues at runtime". The
// component's own half is the shared persistence key the contract declares -- the mechanism by which two
// editors that share an id clobber one another.
test('line-item-editor prop id keys the persisted draft under the declared storage key @line-item-editor', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await fields(page, 0).nth(1).fill('9');
  const key = (C.keys[0].template as string).replace('<id>', 'lie-default');
  await expect.poll(() => page.evaluate((k) => window.localStorage.getItem(k), key)).not.toBeNull();
  const stored = await page.evaluate((k) => JSON.parse(window.localStorage.getItem(k) as string), key);
  expect(stored.version, 'the draft is the editor\'s one legal payload').toBe(1);
});

test('line-item-editor prop items recomputes the changed line and the footer in the same frame @line-item-editor', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await fields(page, 0).nth(1).fill('5');
  await expect(amount(page, 0), 'the row amount renders quantity times unit price').toHaveText(usd(5 * 450));
  await expect(partOf(page, 'subtotal')).toContainText(usd(2495));
  await expect(partOf(page, 'tax')).toContainText(usd(2495 * 0.2));
  await expect(partOf(page, 'total')).toContainText(usd(2495 * 1.2));
});

test('line-item-editor prop taxRate adds subtotal times the rate as the tax line, and none when null @line-item-editor', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await expect(partOf(page, 'tax'), 'a set tax rate renders the tax line').toBeVisible();
  await expect(partOf(page, 'tax')).toContainText(usd(1595 * 0.2));
  await expect(partOf(page, 'total'), 'the total includes it').toContainText(usd(1595 * 1.2));
  await drive(page, DEFAULT.id, { taxRate: null });
  await expect(partOf(page, 'tax'), 'a null tax rate renders no tax line').toBeHidden();
  await expect(partOf(page, 'total'), 'the total is then the subtotal alone').toContainText(usd(1595));
});

test('line-item-editor prop mode=claim drops the unit-price column while order, invoice and quote agree @line-item-editor', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  const headers = () => page.locator(part('column-header')).allTextContents();
  const orderHeaders = await headers();
  const orderFields = await fields(page, 0).count();
  for (const m of ['invoice', 'quote']) {
    await drive(page, DEFAULT.id, { mode: m });
    expect(await headers(), `${m} renders the same headers as order`).toEqual(orderHeaders);
    expect(await fields(page, 0).count(), `${m} renders the same fields as order`).toBe(orderFields);
  }
  await drive(page, DEFAULT.id, { mode: 'claim' });
  expect(await page.locator(part('column-header')).count(), 'claim renders no unit-price column').toBe(orderHeaders.length - 1);
  expect(await fields(page, 0).count(), 'claim renders no unit-price field').toBe(orderFields - 1);
  await expect(partOf(page, 'total'), 'the totals rules are the same in every mode').toContainText(usd(1595 * 1.2));
});

test('line-item-editor prop readOnly renders each row as its value alone with the controls absent from the DOM @line-item-editor', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await drive(page, DEFAULT.id, { readOnly: true });
  expect(await row(page, 0).locator('input').count(), 'a read-only row renders no editable control').toBe(0);
  expect(await row(page, 0).locator(part('value')).count(), 'a read-only row renders its value alone').toBeGreaterThan(0);
  expect(await page.locator(part('row-action')).count(), 'the remove controls are absent, never disabled').toBe(0);
  expect(await page.locator(part('toolbar-control')).count(), 'the add-line and save controls are absent, never disabled').toBe(0);
});

test('line-item-editor prop locale=pt-BR renders the money values in the pt-BR format @line-item-editor', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await drive(page, DEFAULT.id, { locale: 'pt-BR' });
  expect(usd(1350, 'pt-BR'), 'the pt-BR format differs from the en-US one').not.toBe(usd(1350));
  await expect(amount(page, 0), 'the line amount is in the pt-BR format').toHaveText(usd(1350, 'pt-BR'));
  await expect(partOf(page, 'subtotal'), 'the subtotal is in the pt-BR format').toContainText(usd(1595, 'pt-BR'));
  await expect(partOf(page, 'total'), 'the total is in the pt-BR format').toContainText(usd(1595 * 1.2, 'pt-BR'));
});

test('line-item-editor prop disabled=true renders every control disabled and reports no edit @line-item-editor', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await drive(page, DEFAULT.id, { disabled: true }, ['onLinesChange']);
  await expect(root(page)).toHaveAttribute('data-state', /disabled/);
  for (const input of await fields(page, 0).all()) await expect(input, 'every row control is disabled').toBeDisabled();
  await expect(toolbar(page, 'Add line'), 'the add control is disabled').toBeDisabled();
  await expect(page.locator(part('row-action')).first(), 'the remove controls are disabled').toBeDisabled();
  await page.locator(part('toolbar-control')).first().dispatchEvent('click');
  expect(await calls(page), 'no edit is reported from a disabled editor').toEqual([]);
});

test('line-item-editor prop error renders role=alert above the lines and keeps every typed value @line-item-editor', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  const quantity = fields(page, 0).nth(1);
  await quantity.fill('7');
  await expect(quantity).toHaveValue('7');
  await drive(page, DEFAULT.id, { error: 'The document could not be saved.' });
  const errorPart = partOf(page, 'error');
  await expect(errorPart, 'the error part renders').toBeVisible();
  await expect(errorPart).toHaveAttribute('role', 'alert');
  await expect(errorPart).toContainText('The document could not be saved.');
  const errorBox = (await errorPart.boundingBox())!;
  const bodyBox = (await partOf(page, 'body').boundingBox())!;
  expect(errorBox.y, 'the error sits above the lines').toBeLessThan(bodyBox.y);
  await expect(quantity, 'every typed value is kept behind the error').toHaveValue('7');
});

// ── keyboard -- key by key ────────────────────────────────────────────────────────────────────────────

test('line-item-editor keyboard Enter commits the focused field value @line-item-editor', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  const quantity = fields(page, 0).nth(1);
  await quantity.fill('7');
  await quantity.press('Enter');
  await expect(quantity, 'the committed value stands').toHaveValue('7');
  await expect(amount(page, 0), 'the committed quantity drives the amount').toHaveText(usd(7 * 450));
});

test('line-item-editor keyboard ArrowUp increments the focused quantity @line-item-editor', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  const quantity = fields(page, 0).nth(1);
  await quantity.focus();
  await expect(quantity).toHaveValue('3');
  await quantity.press('ArrowUp');
  await expect(quantity).toHaveValue('4');
  await expect(amount(page, 0)).toHaveText(usd(4 * 450));
});

test('line-item-editor keyboard ArrowDown decrements the focused quantity @line-item-editor', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  const quantity = fields(page, 0).nth(1);
  await quantity.focus();
  await expect(quantity).toHaveValue('3');
  await quantity.press('ArrowDown');
  await expect(quantity).toHaveValue('2');
  await expect(amount(page, 0)).toHaveText(usd(2 * 450));
});

test('line-item-editor keyboard Tab moves through the line fields @line-item-editor', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await fields(page, 0).nth(0).focus();
  const index = () => page.evaluate(() => {
    const a = document.activeElement as HTMLElement | null;
    const body = document.querySelector('[data-part="body"]');
    if (!a || !body) return -1;
    return Array.from(body.querySelectorAll('input')).indexOf(a as HTMLInputElement);
  });
  await expect.poll(index).toBe(0);
  await page.keyboard.press('Tab');
  await expect.poll(index, { message: 'Tab moves on through the line fields' }).toBeGreaterThan(0);
});

// ── focus -- entry and return, where the contract declares them ────────────────────────────────────────

test('line-item-editor focus.entry lands on the first line description field @line-item-editor', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await active(page, () => {
    const a = document.activeElement;
    const first = document.querySelector('[data-part="body"] [data-part="row"] input');
    return a === first && !!first;
  }).toBe(true);
});

test('line-item-editor focus.return moves to the add-line control after a line is added @line-item-editor', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await toolbar(page, 'Add line').click();
  await expect(rows(page), 'Add line adds one line').toHaveCount(4);
  await active(page, () => {
    const a = document.activeElement as HTMLElement | null;
    return a?.closest('[data-part="toolbar-control"]')?.textContent?.trim() ?? '';
  }).toContain('Add line');
});

test('line-item-editor focus.return moves to the removed line neighbour after a line is removed @line-item-editor', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await row(page, 0).locator(part('row-action')).first().click();
  await expect(rows(page), 'a line is removed').toHaveCount(2);
  await active(page, () => {
    const a = document.activeElement as HTMLElement | null;
    const first = document.querySelector('[data-part="body"] [data-part="row"]');
    return !!(a && first && first.contains(a) && a.closest('[data-part="row-action"]'));
  }).toBe(true);
});

// ── states -- each declared state's visible difference ─────────────────────────────────────────────────

test('line-item-editor state draft is carried and the badge states the draft @line-item-editor', async ({ page }) => {
  await openStory(page, BASE, story('Draft'), THEME);
  await expect(root(page)).toHaveAttribute('data-state', /draft/);
  await expect(partOf(page, 'badge'), 'the badge states the draft, not a saved document').toHaveText('Draft');
});

test('line-item-editor state dirty is carried and a delta against the supplied line shows @line-item-editor', async ({ page }) => {
  await openStory(page, BASE, story('Dirty'), THEME);
  await expect(root(page)).toHaveAttribute('data-state', /dirty/);
  await expect(page.locator(part('delta')).first(), 'the changed line shows its delta').toBeVisible();
  await expect(partOf(page, 'badge')).toHaveText('Unsaved');
});

test('line-item-editor state saving is carried and the in-flight spinner shows @line-item-editor', async ({ page }) => {
  await openStory(page, BASE, story('Saving'), THEME);
  await expect(root(page)).toHaveAttribute('data-state', /saving/);
  await expect(page.locator('[data-part="header"] .animate-spin'), 'the save spinner is drawn').toBeVisible();
});

test('line-item-editor state committed is carried and the badge states it is saved @line-item-editor', async ({ page }) => {
  await openStory(page, BASE, story('Committed'), THEME);
  await expect(root(page)).toHaveAttribute('data-state', /committed/);
  await expect(root(page), 'a saved document is not also a draft').not.toHaveAttribute('data-state', /draft/);
  await expect(partOf(page, 'badge')).toHaveText('Saved');
});

test('line-item-editor state invalid is carried on the root, the row and the field @line-item-editor', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  // The invalid frame is the touched rule: an empty description the reader has seen. Drive the clear on
  // the resting story -- the Invalid story's own play clears the DOM but does not land the edit here.
  await fields(page, 0).nth(0).fill('');
  await expect(root(page)).toHaveAttribute('data-state', /invalid/);
  await expect(row(page, 0), 'the offending line is marked too').toHaveAttribute('data-state', 'invalid');
  await expect(fields(page, 0).nth(0), 'the offending field declares itself invalid').toHaveAttribute('aria-invalid', 'true');
});

test('line-item-editor state empty is carried and the empty body is shown with no lines @line-item-editor', async ({ page }) => {
  await openStory(page, BASE, story('Empty'), THEME);
  await expect(root(page)).toHaveAttribute('data-state', /empty/);
  await expect(partOf(page, 'empty')).toBeVisible();
  await expect(rows(page)).toHaveCount(0);
});

test('line-item-editor state error is carried and the error part is shown @line-item-editor', async ({ page }) => {
  await openStory(page, BASE, story('Error'), THEME);
  await expect(root(page)).toHaveAttribute('data-state', /error/);
  await expect(partOf(page, 'error')).toBeVisible();
});

test('line-item-editor state loading is carried and the skeleton reserves the rows @line-item-editor', async ({ page }) => {
  await openStory(page, BASE, story('Loading'), THEME);
  await expect(root(page)).toHaveAttribute('data-state', /loading/);
  await expect(page.locator('[data-part="body"] [data-part="skeleton"]'), 'the skeleton reserves the rows it will replace').toHaveCount(3);
});

test('line-item-editor state read-only is carried and each row is a value alone @line-item-editor', async ({ page }) => {
  await openStory(page, BASE, story('Read Only'), THEME);
  await expect(root(page)).toHaveAttribute('data-state', /read-only/);
  await expect(row(page, 0).locator('input'), 'a read-only row carries no editable control').toHaveCount(0);
});

test('line-item-editor state disabled is carried and every control is disabled @line-item-editor', async ({ page }) => {
  await openStory(page, BASE, story('Disabled'), THEME);
  await expect(root(page)).toHaveAttribute('data-state', /disabled/);
  await expect(fields(page, 0).first()).toBeDisabled();
  await expect(toolbar(page, 'Add line')).toBeDisabled();
  await expect(toolbar(page, 'Save')).toBeDisabled();
});

// ── stress fixtures that apply -- the declared `items` stress kinds the fixtures carry ─────────────────

for (const kind of ['items', 'long-text', 'emoji', 'diacritics', 'rtl', 'huge-number'] as const) {
  test(`line-item-editor stress items ${kind} keeps the lines and the editor's arithmetic @line-item-editor`, async ({ page }) => {
    await openStory(page, BASE, DEFAULT, THEME);
    const args = stressArgs[kind] as Record<string, unknown>;
    const lines = args.items as Array<{ quantity: number; unitPrice: { amount: number } }>;
    // `items` seeds the working set only on mount, so a new arg is applied by remounting, not by a re-render.
    await drive(page, DEFAULT.id, args);
    await remount(page, DEFAULT.id);
    await expect(rows(page), 'every supplied line is in the frame').toHaveCount(lines.length);
    for (let i = 0; i < lines.length; i++) {
      await expect(amount(page, i), 'a line amount is its quantity times its unit price').toHaveText(usd(lines[i].quantity * lines[i].unitPrice.amount));
    }
  });
}
