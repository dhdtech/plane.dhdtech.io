// Author spec for the "bulk-edit-panel" entry (§56). The generated bulk-edit-panel.spec.ts carries the
// generic layers (frame, text, sizing, contrast, motion, gestures, a11y); THIS file adds what only the
// contract's prose can say -- each props[].effect, the keyboard map, focus.entry, the declared states'
// visible difference and the stress fixtures. Every title carries `@bulk-edit-panel`, so
// `--grep @bulk-edit-panel` selects exactly this file.
//
// focus.return ("the control that opened the panel") is NOT asserted, and is reported as unassertable:
// the panel draws no opener of its own -- the page owns the control that mounts it -- so no frame in this
// Storybook carries the target, and the component ships no focus-restore path to observe. Asserting it
// would invent a claim the frame cannot answer.
//
// Storybook has NO actions addon (`features.actions:false`), so a routed event is observed by installing
// the callback as an argument through the preview channel IN-PAGE: a function built here survives, one
// built in Node and shipped through page.evaluate does not. The same channel swaps `apply` for a stub.
//
// The stories with an interactive play (Error, Dirty, Saving, Partial, Committed, Mixed) are NOT opened
// here: each declared state is driven from the resting `Default` frame instead, so the author assertions
// never race a play's own userEvent. The arg-only frames (Loading, Empty, Disabled, ReadOnly, NoDismiss)
// are static and are opened directly.
import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { openStory, setArgs, type Entry } from '../harness/story';
import { stressArgs } from '../../bulk-edit-panel/BulkEditPanel.fixtures';
import { defaultMessage } from '../../messages';

const BASE = process.env.SB_URL ?? 'http://127.0.0.1:6006';
const INDEX = JSON.parse(readFileSync(process.env.SB_INDEX ?? 'storybook-static/index.json', 'utf8'));
const contract = JSON.parse(readFileSync(new URL('../../contract.json', import.meta.url), 'utf8'));
const C = (contract as any).components.find((k: any) => k.id === 'bulk-edit-panel');
const THEME = 'light';

const STORIES: Entry[] = (Object.values(INDEX.entries) as Entry[])
  .filter((e) => e.type === 'story' && e.title.endsWith('/BulkEditPanel'))
  .map((e) => ({ ...e, sizing: (C as any).sizing }));
const story = (name: string): Entry => {
  const e = STORIES.find((s) => s.name === name);
  if (!e) throw new Error(`the BulkEditPanel group has no "${name}" story`);
  return e;
};

const DEFAULT = story('Default');
const LOADING = story('Loading');
const EMPTY = story('Empty');
const DISABLED = story('Disabled');
const READ_ONLY = story('Read Only');
const NO_DISMISS = story('No Dismiss');

const part = (name: string) => `[data-part="${name}"]`;
const partOf = (page: Page, name: string) => page.locator(part(name)).first();
const fieldOf = (page: Page, key: string) => page.locator(`[data-field="${key}"]`).first();
const controlOf = (page: Page, key: string) => page.locator(`[data-field="${key}"] [data-part="control"]`).first();
const stateOf = (page: Page) => partOf(page, 'root').getAttribute('data-state');
const countText = (page: Page) => partOf(page, 'count').textContent();
const footerControl = (page: Page, label: string) =>
  page.locator('[data-part="footer"] [data-part="control"]').filter({ hasText: label }).first();
const footerLabels = (page: Page) =>
  page.$$eval('[data-part="footer"] [data-part="control"]', (bs) =>
    bs.filter((b) => !b.hasAttribute('hidden') && !b.hasAttribute('disabled')).map((b) => (b.textContent ?? '').trim()),
  );

/** The message a state renders, resolved the SAME way the component resolves it -- never hardcoded. */
const msg = (key: string, params?: Record<string, string | number>) => defaultMessage('bulk-edit-panel', key, params);

type DriveOpts = { args?: Record<string, unknown>; handlers?: string[]; apply?: 'partial' | 'pending' | 'error' };

/**
 * Drive args at runtime through the preview channel, installing named callbacks as IN-PAGE functions so a
 * routed event is observable without the actions addon. `apply` may be swapped for a stub that resolves
 * with a non-empty array (partial), never resolves (saving), or rejects (error). Waits for the re-render.
 */
async function drive(page: Page, storyId: string, opts: DriveOpts = {}) {
  await page.evaluate(
    (o: { storyId: string; args: Record<string, unknown>; handlers: string[]; apply: string }) =>
      new Promise<void>((done) => {
        const w = window as any;
        w.__bepCalls = [];
        const next: Record<string, unknown> = { ...o.args };
        for (const h of o.handlers) next[h] = (...a: unknown[]) => w.__bepCalls.push({ name: h, args: a });
        if (o.apply === 'partial') next.apply = async (_changes: unknown, sel: unknown[]) => [{ record: sel[0], error: 'Locked by an approval.' }];
        if (o.apply === 'pending') next.apply = () => new Promise<never>(() => {});
        if (o.apply === 'error') next.apply = async () => { throw new Error('503'); };
        const ch = w.__STORYBOOK_ADDONS_CHANNEL__;
        ch.once('storyRendered', () => requestAnimationFrame(() => { const R = (window as any).__STORYBOOK_PREVIEW__?.currentRender; const P = ['loading', 'beforeEach', 'rendering', 'playing', 'afterEach']; const w = () => { const ph = R?.phase; if (typeof ph === 'string' && !P.includes(ph)) done(); else setTimeout(w, 50); }; w(); }));
        ch.emit('updateStoryArgs', { storyId: o.storyId, updatedArgs: next });
      }),
    { storyId, args: opts.args ?? {}, handlers: opts.handlers ?? [], apply: opts.apply ?? '' },
  );
}

/**
 * Open an entry and freeze animation/transition. The panel root carries `ds-nudge` — an INFINITE
 * `translateY(±2px)` — so its box never settles and every Playwright click waits forever on "element is
 * not stable". The freeze is the driver's, applied after the frame gate, and changes no assertion here.
 */
async function open(page: Page, e: Entry) {
  await openStory(page, BASE, e, THEME);
  await page.addStyleTag({ content: '*{animation:none !important;transition:none !important;}' });
}
const calls = (page: Page) => page.evaluate(() => (window as any).__bepCalls as { name: string; args: unknown[] }[]);

/** The field keys the resting frame renders, in order. */
const FIELD_KEYS = ['owner', 'amount', 'status', 'archived'];

// ── props[].effect — one exact expect per declared effect (five declared, all non-null) ──────────────

// selection: "selection is empty" -> the body renders the empty part and no apply control exists in the footer.
test('bulk-edit-panel prop selection empty renders the empty part and no apply control @bulk-edit-panel', async ({ page }) => {
  await open(page, EMPTY);
  const empty = partOf(page, 'empty');
  expect(await empty.evaluate((el) => (el as HTMLElement).hidden), 'the empty part is shown when nothing is selected').toBe(false);
  expect(await empty.textContent(), 'the empty part says why').toContain(msg('empty'));
  expect(await footerLabels(page), 'and no control can apply nothing').not.toContain(msg('apply'));
});

// attributes: disagreement -> that field renders the mixed state, marking its control, never one record's value.
test('bulk-edit-panel prop attributes disagreement marks the field mixed and shows no record value @bulk-edit-panel', async ({ page }) => {
  await open(page, DEFAULT);
  const field = fieldOf(page, 'status');
  expect(await field.locator(part('indicator')).first().textContent(), 'the disagreeing field marks itself indeterminate').toBe(msg('mixed'));
  expect(await controlOf(page, 'status').textContent(), "and the control shows the mixed marker, never one record's value").toBe(msg('mixed'));
});

// attributeKey: set -> only that field renders and every other field is absent from the DOM.
test('bulk-edit-panel prop attributeKey set renders only that field and drops the rest @bulk-edit-panel', async ({ page }) => {
  await open(page, DEFAULT);
  await setArgs(page, DEFAULT.id, { attributeKey: 'owner' });
  await expect.poll(() => page.locator(part('field')).count(), 'only the named attribute renders a field').toBe(1);
  expect(await fieldOf(page, 'owner').count(), 'and it is the named one').toBe(1);
  expect(await fieldOf(page, 'amount').count(), 'every other field is absent from the DOM').toBe(0);
});

// apply: resolving a non-empty array -> the partial state, one row per exception, the failed stay selected.
test('bulk-edit-panel prop apply resolving non-empty renders partial with a row per exception @bulk-edit-panel', async ({ page }) => {
  await open(page, DEFAULT);
  await drive(page, DEFAULT.id, { apply: 'partial' });
  await controlOf(page, 'owner').fill('Grace Hopper');
  await footerControl(page, msg('apply')).click();
  await expect.poll(() => stateOf(page)).toContain('partial');
  expect(await page.locator(part('row')).count(), 'one row per exception in the array apply resolved').toBe(1);
  expect(await partOf(page, 'message').textContent(), 'each row carries its message').toContain('Locked by an approval.');
  expect(await countText(page), 'the failed records stay selected').toBe(msg('affected', { count: 3 }));
});

// onDismiss: unset -> the close control is absent from the DOM rather than present and inert.
test('bulk-edit-panel prop onDismiss unset removes the close control from the DOM @bulk-edit-panel', async ({ page }) => {
  await open(page, DEFAULT);
  expect(await footerLabels(page), 'wired, the close control is present').toContain(msg('dismiss'));
  await open(page, NO_DISMISS);
  expect(await footerLabels(page), 'unset, the close control is absent from the DOM').not.toContain(msg('dismiss'));
});

// ── keyboard — key by key ─────────────────────────────────────────────────────────────────────────────

test('bulk-edit-panel keyboard Tab moves through the attribute fields into the footer actions @bulk-edit-panel', async ({ page }) => {
  await open(page, DEFAULT);
  await controlOf(page, 'owner').focus();
  const seen = new Set<string>();
  for (let i = 0; i < 15; i += 1) {
    await page.keyboard.press('Tab');
    const scope = await page.evaluate(() => {
      const a = document.activeElement as HTMLElement | null;
      if (!a) return 'none';
      return a.closest('[data-part="field"]') ? 'field' : a.closest('[data-part="footer"]') ? 'footer' : 'other';
    });
    seen.add(scope);
    if (seen.has('field') && seen.has('footer')) break;
  }
  expect(seen.has('field'), 'Tab moves through the attribute fields').toBe(true);
  expect(seen.has('footer'), "and reaches the footer's actions").toBe(true);
});

test('bulk-edit-panel keyboard Enter activates the focused field control @bulk-edit-panel', async ({ page }) => {
  await open(page, DEFAULT);
  await controlOf(page, 'status').focus();
  await page.keyboard.press('Enter');
  await expect(partOf(page, 'item'), 'Enter opens the focused select control').toBeVisible();
});

test('bulk-edit-panel keyboard Escape dismisses the panel when onDismiss is wired @bulk-edit-panel', async ({ page }) => {
  await open(page, DEFAULT);
  await drive(page, DEFAULT.id, { handlers: ['onDismiss'] });
  await page.keyboard.press('Escape');
  expect((await calls(page)).map((c) => c.name), 'Escape invokes the wired onDismiss').toContain('onDismiss');
});

// ── focus.entry — where the contract declares it (focus.return is unassertable, see the header) ────────

test('bulk-edit-panel focus.entry is the first attribute field @bulk-edit-panel', async ({ page }) => {
  await open(page, DEFAULT);
  await expect
    .poll(() => page.evaluate(() => (document.activeElement as HTMLElement | null)?.closest('[data-field]')?.getAttribute('data-field') ?? null))
    .toBe('owner');
});

test('bulk-edit-panel focus.entry falls back to the panel root when no field is editable @bulk-edit-panel', async ({ page }) => {
  await open(page, READ_ONLY);
  await expect
    .poll(() => page.evaluate(() => (document.activeElement as HTMLElement | null)?.getAttribute('data-part') ?? null))
    .toBe('root');
});

// ── states — each declared state's visible difference ────────────────────────────────────────────────

test('bulk-edit-panel state loading renders the skeletons and no field @bulk-edit-panel', async ({ page }) => {
  await open(page, LOADING);
  expect(await stateOf(page), 'the loading state is carried').toContain('loading');
  expect(await page.locator(part('skeleton')).count(), 'the skeleton is painted').toBeGreaterThan(0);
  expect(await fieldOf(page, 'owner').count(), 'and no field is painted from nothing').toBe(0);
});

test('bulk-edit-panel state empty paints the empty part @bulk-edit-panel', async ({ page }) => {
  await open(page, EMPTY);
  expect(await stateOf(page), 'the empty state is carried').toContain('empty');
  expect(await partOf(page, 'empty').evaluate((el) => (el as HTMLElement).hidden), 'the empty part is on').toBe(false);
});

test('bulk-edit-panel state error reveals the error part as a live alert @bulk-edit-panel', async ({ page }) => {
  await open(page, DEFAULT);
  await drive(page, DEFAULT.id, { apply: 'error' });
  await controlOf(page, 'owner').fill('Grace Hopper');
  await footerControl(page, msg('apply')).click();
  await expect.poll(() => stateOf(page)).toContain('error');
  const error = partOf(page, 'error');
  expect(await error.evaluate((el) => (el as HTMLElement).hidden), 'the error part is on').toBe(false);
  expect(await error.locator('[role="alert"]').textContent(), 'the message reaches the live region').toBeTruthy();
});

test('bulk-edit-panel state dirty shows the review strip and the apply control @bulk-edit-panel', async ({ page }) => {
  await open(page, DEFAULT);
  await controlOf(page, 'owner').fill('Grace Hopper');
  await expect.poll(() => stateOf(page)).toContain('dirty');
  const diff = partOf(page, 'diff-field');
  expect(await diff.count(), 'the review strip shows the change before anything moves').toBe(1);
  expect(await diff.textContent(), 'with the old value beside the new').toContain('Grace Hopper');
  expect(await diff.textContent(), 'and the value it replaces').toContain('Ada Lovelace');
  expect(await footerLabels(page), 'Apply is offered').toContain(msg('apply'));
});

test('bulk-edit-panel state saving marks the region busy and locks every field @bulk-edit-panel', async ({ page }) => {
  await open(page, DEFAULT);
  await drive(page, DEFAULT.id, { apply: 'pending' });
  await controlOf(page, 'owner').fill('Grace Hopper');
  await footerControl(page, msg('apply')).click();
  await expect.poll(() => stateOf(page)).toContain('saving');
  expect(await partOf(page, 'root').getAttribute('aria-busy'), 'the region is busy').toBe('true');
  expect(await controlOf(page, 'owner').isDisabled(), 'every field is read-only while the write is in flight').toBe(true);
});

test('bulk-edit-panel state partial lists the exceptions and withdraws the whole-selection apply @bulk-edit-panel', async ({ page }) => {
  await open(page, DEFAULT);
  await drive(page, DEFAULT.id, { apply: 'partial' });
  await controlOf(page, 'owner').fill('Grace Hopper');
  await footerControl(page, msg('apply')).click();
  await expect.poll(() => stateOf(page)).toContain('partial');
  expect(await page.locator(part('row')).count(), 'one row per exception').toBe(1);
  expect(await partOf(page, 'message').count(), 'each carries a message').toBe(1);
  expect(await footerLabels(page), 'the whole-selection Apply is withdrawn').not.toContain(msg('apply'));
});

test('bulk-edit-panel state committed reports the write and clears dirty @bulk-edit-panel', async ({ page }) => {
  await open(page, DEFAULT);
  await controlOf(page, 'owner').fill('Grace Hopper');
  await footerControl(page, msg('apply')).click();
  await expect.poll(() => stateOf(page)).toContain('committed');
  expect(await partOf(page, 'summary').textContent(), 'the footer reports the write').toContain(msg('committed', { count: 3 }));
  expect(await stateOf(page), 'and the panel is no longer dirty').not.toContain('dirty');
});

test('bulk-edit-panel state mixed marks the field and shows no record value @bulk-edit-panel', async ({ page }) => {
  await open(page, DEFAULT);
  expect(await stateOf(page), 'the mixed state is carried').toContain('mixed');
  expect(await fieldOf(page, 'status').locator(part('indicator')).first().textContent(), 'the field marks itself indeterminate').toBe(msg('mixed'));
  expect(await controlOf(page, 'status').textContent(), "and carries no record's value").toBe(msg('mixed'));
});

test('bulk-edit-panel state disabled makes every field inoperable @bulk-edit-panel', async ({ page }) => {
  await open(page, DISABLED);
  expect(await stateOf(page), 'the disabled state is carried').toContain('disabled');
  for (const key of ['owner', 'amount', 'archived']) {
    expect(await controlOf(page, key).isDisabled(), `${key} is not operable`).toBe(true);
  }
  expect(await footerLabels(page), 'and no control can apply').not.toContain(msg('apply'));
});

test('bulk-edit-panel state read-only renders the value on a field that cannot be typed into @bulk-edit-panel', async ({ page }) => {
  await open(page, READ_ONLY);
  expect(await stateOf(page), 'the read-only state is carried').toContain('read-only');
  expect(await controlOf(page, 'owner').inputValue(), 'the value still renders').not.toBe('');
  expect(await controlOf(page, 'owner').isDisabled(), 'the field cannot be typed into').toBe(true);
});

// ── stress fixtures that apply — the two stress-listed props, each kind a whole value ─────────────────

for (const [kind, value] of Object.entries(stressArgs.selection)) {
  test(`bulk-edit-panel stress selection ${kind} carries the whole selection @bulk-edit-panel`, async ({ page }) => {
    await open(page, DEFAULT);
    await setArgs(page, DEFAULT.id, { selection: value });
    const n = (value as unknown[]).length;
    if (n === 0) {
      await expect.poll(() => partOf(page, 'empty').evaluate((el) => (el as HTMLElement).hidden), `the ${kind} selection paints the empty part`).toBe(false);
    } else {
      await expect.poll(() => countText(page), `the ${kind} selection names all ${n}`).toBe(msg('affected', { count: n }));
    }
  });
}

for (const [kind, value] of Object.entries(stressArgs.attributes)) {
  test(`bulk-edit-panel stress attributes ${kind} renders one field per attribute @bulk-edit-panel`, async ({ page }) => {
    await open(page, DEFAULT);
    await setArgs(page, DEFAULT.id, { attributes: value });
    const n = (value as unknown[]).length;
    await expect.poll(() => page.locator(part('field')).count(), `the ${kind} attributes render one field each`).toBe(n);
  });
}

// The whole surface is these two props; the resting frame must still carry its four default fields.
test('bulk-edit-panel stress baseline renders the default field set @bulk-edit-panel', async ({ page }) => {
  await open(page, DEFAULT);
  expect(await page.locator(part('field')).count(), 'one field per default attribute').toBe(FIELD_KEYS.length);
});
