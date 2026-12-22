// Author spec for the "input-search" entry (§10). The generated input-search.spec.ts carries the generic
// layers (frame, text, sizing, contrast, motion, gestures); THIS file adds what only the contract's prose
// can say -- each props[].effect, the keyboard map, the declared states' visible difference and the stress
// fixtures. Every title carries `@input-search`, so `--grep @input-search` selects exactly this file.
//
// Storybook has NO actions addon (`features.actions:false`), so a routed event is observed by installing
// the callback as an argument: `updateStoryArgs` is emitted on the preview channel IN-PAGE, so a function
// built here survives and fires when the component activates it.
//
// The resting frame is `Geometry`: it carries the Default args (label, value, placeholder, results) and its
// play leaves the frame at rest -- blurred, list closed -- which is where these tests drive from.
import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { openStory, type Entry } from '../harness/story';
import { stressArgs } from '../../input-search/InputSearch.fixtures';

const BASE = process.env.SB_URL ?? 'http://127.0.0.1:6006';
const INDEX = JSON.parse(readFileSync(process.env.SB_INDEX ?? 'storybook-static/index.json', 'utf8'));
const contract = JSON.parse(readFileSync(new URL('../../contract.json', import.meta.url), 'utf8'));
const C = (contract as any).components.find((k: any) => k.id === 'input-search');
const THEME = 'light';

const STORIES: Entry[] = (Object.values(INDEX.entries) as Entry[])
  .filter((e) => e.type === 'story' && e.title.endsWith('/InputSearch'))
  .map((e) => ({ ...e, sizing: (C as any).sizing }));
const story = (name: string): Entry => {
  const e = STORIES.find((s) => s.name === name);
  if (!e) throw new Error(`the InputSearch group has no "${name}" story`);
  return e;
};

const REST = story('Geometry');

const part = (name: string) => `[data-part="${name}"]`;
const partOf = (page: Page, name: string) => page.locator(part(name)).first();
const rowsOf = (page: Page) => page.locator(part('result'));
const control = (page: Page) => partOf(page, 'control');
const rootState = (page: Page) => partOf(page, 'root').getAttribute('data-state');

/** A token's own computed value, read off a fresh probe rather than a literal that drifts. */
const tokenValue = (page: Page, token: string, prop: 'color' | 'backgroundColor') =>
  page.evaluate(([token, prop]) => {
    const probe = document.createElement('span');
    probe.style.setProperty(prop === 'color' ? 'color' : 'background-color', `var(--${token})`);
    document.body.append(probe);
    const cs = getComputedStyle(probe);
    const v = prop === 'color' ? cs.color : cs.backgroundColor;
    probe.remove();
    return v;
  }, [token, prop] as const);

/**
 * Drive args at runtime, installing the named callbacks as in-page functions so an activation's routed
 * event is observable without the actions addon. Waits for the re-render before returning.
 */
async function drive(page: Page, storyId: string, args: Record<string, unknown>, handlers: string[] = []) {
  await page.evaluate(({ storyId, args, handlers }) => new Promise<void>((done) => {
    const w = window as any;
    w.__isCalls = [];
    const next: Record<string, unknown> = { ...args };
    for (const h of handlers) next[h] = (...a: unknown[]) => w.__isCalls.push({ name: h, args: a });
    const ch = w.__STORYBOOK_ADDONS_CHANNEL__;
    ch.once('storyRendered', () => requestAnimationFrame(() => { const R = (window as any).__STORYBOOK_PREVIEW__?.currentRender; const P = ['loading', 'beforeEach', 'rendering', 'playing', 'afterEach']; const w = () => { const ph = R?.phase; if (typeof ph === 'string' && !P.includes(ph)) done(); else setTimeout(w, 50); }; w(); }));
    ch.emit('updateStoryArgs', { storyId, updatedArgs: next });
  }), { storyId, args, handlers });
}
const calls = (page: Page) => page.evaluate(() => (window as any).__isCalls as { name: string; args: unknown[] }[]);
const emitted = async (page: Page) => (await calls(page)).map((c) => c.args[0]);

// ── props[].effect — one exact expect per declared effect ────────────────────────────────────────────

// value: "onChange is not declared; the control renders the value handed back and the trigger appears once
// the value is non-empty".
test('input-search prop value: the control renders the value back, the clear trigger lives only while it is non-empty, and no onChange is declared @input-search', async ({ page }) => {
  await openStory(page, BASE, REST, THEME);
  await drive(page, REST.id, {}, ['onChange']);
  const ctl = control(page);
  await expect(ctl, 'the control renders the value it was handed').toHaveValue('login');
  await expect(partOf(page, 'trigger'), 'a non-empty value carries the clear trigger').toHaveCount(1);
  await ctl.fill('ledger');
  await expect(ctl, 'the control renders the value handed back').toHaveValue('ledger');
  await expect(partOf(page, 'trigger'), 'the trigger is present while the value is non-empty').toHaveCount(1);
  await partOf(page, 'trigger').click();
  await expect(ctl, 'the clear trigger empties the control').toHaveValue('');
  await expect(partOf(page, 'trigger'), 'an empty value carries no trigger').toHaveCount(0);
  expect((await calls(page)).map((c) => c.name), 'onChange is not declared, so nothing fires it').toEqual([]);
});

// placeholder: "the control's placeholder attribute equals it and it is never the accessible name".
test('input-search prop placeholder: the control carries it and it is never the accessible name @input-search', async ({ page }) => {
  await openStory(page, BASE, REST, THEME);
  await drive(page, REST.id, { placeholder: 'Find an invoice' });
  const ctl = control(page);
  expect(await ctl.getAttribute('placeholder'), 'the placeholder attribute equals the prop').toBe('Find an invoice');
  await expect(ctl, 'the label, not the placeholder, is the accessible name').toHaveAccessibleName('Search work items');
  await expect(ctl, 'the placeholder is never the accessible name').not.toHaveAccessibleName('Find an invoice');
});

// searchAction: "results are narrowed in the component (localMatch); the typed query is never emitted
// through onSearch; activating a row still emits onSearch with that row's value".
test('input-search prop searchAction: local narrows the results in the component, emits no query, and still emits a row value @input-search', async ({ page }) => {
  await openStory(page, BASE, REST, THEME);
  const LOCAL = [
    { value: 'alpha', label: 'Alpha' },
    { value: 'beta', label: 'Beta' },
    { value: 'gamma', label: 'Gamma' },
  ];
  await drive(page, REST.id, { searchAction: 'local', results: LOCAL }, ['onSearch']);
  const ctl = control(page);
  await ctl.click();
  await ctl.fill('');
  await expect.poll(async () => rowsOf(page).count(), { message: 'an empty query narrows nothing' }).toBe(3);
  await ctl.fill('bet');
  await expect.poll(async () => rowsOf(page).count(), { message: 'the local list narrows in the component' }).toBe(1);
  await expect(rowsOf(page).first(), 'the narrowed row is the one localMatch kept').toHaveText('Beta');
  await new Promise((resolve) => { setTimeout(resolve, 400); });
  expect(await emitted(page), 'the typed query is never emitted through onSearch').not.toContain('bet');
  await rowsOf(page).first().click();
  await expect.poll(async () => (await emitted(page)).at(-1), 'activating a row still emits onSearch with its value').toBe('beta');
});

// results: "one result part renders per option, each named by its label, and activating one emits onSearch
// with that option's value; an empty array renders no result part".
test('input-search prop results: one part per option named by its label, activating emits its value, an empty array renders none @input-search', async ({ page }) => {
  await openStory(page, BASE, REST, THEME);
  await drive(page, REST.id, {}, ['onSearch']);
  const ctl = control(page);
  await ctl.click();
  await expect.poll(async () => rowsOf(page).count(), { message: 'one result part per option' }).toBe(3);
  await expect(rowsOf(page).nth(0), 'each result part is named by its label').toHaveText('Fix login redirect');
  await expect(rowsOf(page).nth(1)).toHaveText('Add dark mode toggle');
  await expect(rowsOf(page).nth(2)).toHaveText('PLANE-142 — Onboarding (ação)');
  await rowsOf(page).nth(1).click();
  await expect.poll(async () => (await emitted(page)).at(-1), "activating a result emits that option's value").toBe('add-dark-mode-toggle');
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await drive(page, REST.id, { results: [] });
  await ctl.click();
  await expect.poll(async () => rowsOf(page).count(), { message: 'an empty results array renders no result part' }).toBe(0);
});

// fieldCluster label (effectOverride): "the control's accessible name equals label".
test('input-search prop label: the control accessible name equals the label @input-search', async ({ page }) => {
  await openStory(page, BASE, REST, THEME);
  const label = 'Search the ledger';
  await drive(page, REST.id, { label });
  await expect(control(page), "the control's accessible name is the label").toHaveAccessibleName(label);
});

// fieldCluster helper: "the helper part renders its text and the control's aria-describedby points at it".
test('input-search prop helper: the helper part renders it and the control describes itself with it @input-search', async ({ page }) => {
  await openStory(page, BASE, REST, THEME);
  const helper = 'Enter an invoice number';
  await drive(page, REST.id, { helper });
  const h = partOf(page, 'helper');
  expect(await h.textContent(), 'the helper part renders the helper text').toContain(helper);
  expect(await control(page).getAttribute('aria-describedby'), "the control's aria-describedby points at the helper").toBe(await h.getAttribute('id'));
});

// fieldCluster error: "the control carries aria-invalid=true and the helper part renders the message in
// the error tone".
test('input-search prop error: the control is aria-invalid and the helper paints the message in the error tone @input-search', async ({ page }) => {
  await openStory(page, BASE, REST, THEME);
  const error = 'Search is unavailable right now';
  await drive(page, REST.id, { error });
  const h = partOf(page, 'helper');
  expect(await control(page).getAttribute('aria-invalid'), 'the control carries aria-invalid=true').toBe('true');
  expect(await h.getAttribute('data-tone'), 'the helper paints the error tone').toBe('error');
  expect(await h.textContent(), 'the helper renders the message itself').toContain(error);
  expect(await h.evaluate((el) => getComputedStyle(el).color), 'the error tone is the error ink').toBe(await tokenValue(page, 'color-error', 'color'));
});

// fieldCluster success: "the status part renders the success message and announces it ... where a
// component declares no status part, the helper part renders it instead".
test('input-search prop success: no status part is declared, so the helper renders and announces it @input-search', async ({ page }) => {
  await openStory(page, BASE, REST, THEME);
  const success = 'Saved!';
  await drive(page, REST.id, { success });
  expect(await page.locator(part('status')).count(), 'the entry declares no status part, so the helper carries it').toBe(0);
  const h = partOf(page, 'helper');
  expect(await h.textContent(), 'the helper part renders the success message').toContain(success);
  expect(await h.getAttribute('aria-live'), 'the success is announced by the live helper').toBe('polite');
  expect(await control(page).getAttribute('aria-describedby'), 'the control describes itself with the success while it shows').toBe(await h.getAttribute('id'));
});

// fieldCluster disabled (effectOverride): "the control is not focusable and no onSearch fires".
test('input-search prop disabled: the control is not focusable and no onSearch fires @input-search', async ({ page }) => {
  await openStory(page, BASE, REST, THEME);
  await drive(page, REST.id, { disabled: true }, ['onSearch']);
  const ctl = control(page);
  expect(await ctl.isDisabled(), 'a disabled control is disabled').toBe(true);
  const took = await ctl.evaluate((el) => { (el as HTMLInputElement).focus(); return document.activeElement === el; });
  expect(took, 'a disabled control refuses focus').toBe(false);
  await page.keyboard.press('Enter').catch(() => undefined);
  expect((await calls(page)).map((c) => c.name), 'a disabled search emits no onSearch').toEqual([]);
});

// fieldCluster required: "aria-invalid=true with the required message and the submit handler does not run".
test('input-search prop required with an empty value: aria-invalid with the required message and no submit @input-search', async ({ page }) => {
  await openStory(page, BASE, REST, THEME);
  await drive(page, REST.id, { required: true });
  const ctl = control(page);
  await ctl.fill('');
  await ctl.evaluate((el) => (el as HTMLInputElement).blur());
  await expect(ctl, 'an empty required query is invalid once touched').toHaveAttribute('aria-invalid', 'true');
  expect(await partOf(page, 'helper').textContent(), 'the required message renders').toContain('This field is required');
  const submit = await page.evaluate(() => {
    const root = document.querySelector('[data-ui="input-search"]') as HTMLElement;
    const holder = root.parentElement as HTMLElement;
    const form = document.createElement('form');
    let ran = false;
    form.addEventListener('submit', (e) => { e.preventDefault(); ran = true; });
    holder.insertBefore(form, root);
    form.append(root);
    // `requestSubmit` runs the form's interactive validation: an empty required control blocks the
    // submit event outright, where a synthetic `dispatchEvent('submit')` would run the handler anyway.
    const button = document.createElement('button');
    button.type = 'submit';
    form.append(button);
    form.requestSubmit(button);
    holder.insertBefore(root, form);
    form.remove();
    return ran;
  });
  expect(submit, 'the submit handler does not run').toBe(false);
});

// ── keyboard — key by key ─────────────────────────────────────────────────────────────────────────────

// Enter: "activates the highlighted row, or submits the typed query when none is highlighted".
test('input-search keyboard Enter activates the highlighted row, or submits the typed query when none is highlighted @input-search', async ({ page }) => {
  await openStory(page, BASE, REST, THEME);
  await drive(page, REST.id, {}, ['onSearch']);
  const ctl = control(page);
  await ctl.click();
  await page.keyboard.press('Enter');
  await expect.poll(async () => (await emitted(page)).at(-1), 'Enter with nothing highlighted submits the typed query').toBe('login');
  await page.keyboard.press('ArrowDown');
  await expect(ctl, 'a row is now highlighted').toHaveAttribute('aria-activedescendant', /-opt-0$/);
  await page.keyboard.press('Enter');
  await expect.poll(async () => (await emitted(page)).at(-1), 'Enter activates the highlighted row').toBe('fix-login-redirect');
});

// Tab: "moves to the clear trigger".
test('input-search keyboard Tab moves to the clear trigger @input-search', async ({ page }) => {
  await openStory(page, BASE, REST, THEME);
  await control(page).click();
  await page.keyboard.press('Tab');
  expect(await page.evaluate(() => (document.activeElement as HTMLElement | null)?.getAttribute('data-part')), 'Tab moves to the clear trigger').toBe('trigger');
});

// ArrowDown: "moves to the next suggestion".
test('input-search keyboard ArrowDown moves to the next suggestion @input-search', async ({ page }) => {
  await openStory(page, BASE, REST, THEME);
  const ctl = control(page);
  await ctl.click();
  await page.keyboard.press('ArrowDown');
  await expect(ctl, 'ArrowDown enters the list at the first suggestion').toHaveAttribute('aria-activedescendant', /-opt-0$/);
  await page.keyboard.press('ArrowDown');
  await expect(ctl, 'ArrowDown moves to the next suggestion').toHaveAttribute('aria-activedescendant', /-opt-1$/);
});

// ArrowUp: "moves to the previous suggestion".
test('input-search keyboard ArrowUp moves to the previous suggestion @input-search', async ({ page }) => {
  await openStory(page, BASE, REST, THEME);
  const ctl = control(page);
  await ctl.click();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await expect(ctl, 'two downs land on the second suggestion').toHaveAttribute('aria-activedescendant', /-opt-1$/);
  await page.keyboard.press('ArrowUp');
  await expect(ctl, 'ArrowUp moves to the previous suggestion').toHaveAttribute('aria-activedescendant', /-opt-0$/);
});

// Home: "moves to the first suggestion".
test('input-search keyboard Home moves to the first suggestion @input-search', async ({ page }) => {
  await openStory(page, BASE, REST, THEME);
  const ctl = control(page);
  await ctl.click();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await expect(ctl, 'a row is highlighted before Home').toHaveAttribute('aria-activedescendant', /-opt-1$/);
  await page.keyboard.press('Home');
  await expect(ctl, 'Home moves to the first suggestion').toHaveAttribute('aria-activedescendant', /-opt-0$/);
});

// End: "moves to the last suggestion".
test('input-search keyboard End moves to the last suggestion @input-search', async ({ page }) => {
  await openStory(page, BASE, REST, THEME);
  const ctl = control(page);
  await ctl.click();
  await page.keyboard.press('ArrowDown');
  await expect(ctl, 'a row is highlighted before End').toHaveAttribute('aria-activedescendant', /-opt-0$/);
  await page.keyboard.press('End');
  await expect(ctl, 'End moves to the last suggestion').toHaveAttribute('aria-activedescendant', /-opt-2$/);
});

// ── states — each declared state's visible difference ────────────────────────────────────────────────

test('input-search state disabled paints a visible difference @input-search', async ({ page }) => {
  await openStory(page, BASE, REST, THEME);
  const ctl = control(page);
  const resting = await ctl.evaluate((el) => getComputedStyle(el).backgroundColor);
  await drive(page, REST.id, { disabled: true });
  expect(await rootState(page), 'the disabled state is carried').toMatch(/disabled/);
  expect(await ctl.evaluate((el) => getComputedStyle(el).backgroundColor), 'the disabled frame is visibly different from the resting frame').not.toBe(resting);
});

test('input-search state invalid paints a visible difference @input-search', async ({ page }) => {
  await openStory(page, BASE, REST, THEME);
  const ctl = control(page);
  const resting = await ctl.evaluate((el) => getComputedStyle(el).borderTopColor);
  await drive(page, REST.id, { required: true });
  await ctl.fill('');
  await ctl.evaluate((el) => (el as HTMLInputElement).blur());
  await expect(ctl, 'the invalid state is carried').toHaveAttribute('data-state', /invalid/);
  expect(await ctl.evaluate((el) => getComputedStyle(el).borderTopColor), 'the invalid frame is visibly different from the resting frame').not.toBe(resting);
});

test('input-search state error paints a visible difference @input-search', async ({ page }) => {
  await openStory(page, BASE, REST, THEME);
  const h = partOf(page, 'helper');
  const resting = await h.evaluate((el) => getComputedStyle(el).color);
  await drive(page, REST.id, { error: 'Search is unavailable right now' });
  expect(await rootState(page), 'the error state is carried').toMatch(/error/);
  const painted = await h.evaluate((el) => getComputedStyle(el).color);
  expect(painted, 'the error state paints the error ink').toBe(await tokenValue(page, 'color-error', 'color'));
  expect(painted, 'the error frame is visibly different from the resting helper ink').not.toBe(resting);
});

test('input-search state open paints the suggestion layer, closed removes it @input-search', async ({ page }) => {
  await openStory(page, BASE, REST, THEME);
  const ctl = control(page);
  expect(await rootState(page), 'the resting frame is closed').toMatch(/closed/);
  await expect.poll(async () => rowsOf(page).count(), { message: 'a closed field shows no suggestion' }).toBe(0);
  await ctl.click();
  expect(await rootState(page), 'a focused field is open').toMatch(/open/);
  await expect.poll(async () => rowsOf(page).count(), { message: 'an open field paints its suggestions' }).toBeGreaterThan(0);
  await ctl.blur();
  expect(await rootState(page), 'blur closes the field').toMatch(/closed/);
  await expect.poll(async () => rowsOf(page).count(), { message: 'a closed field paints no suggestion' }).toBe(0);
});

// ── stress fixtures that apply ───────────────────────────────────────────────────────────────────────

// `stressArgs.results` is a kind -> options map (the prop is not a string), so the outer key is the prop
// and the inner key is the declared kind.
for (const [prop, kinds] of Object.entries(stressArgs) as [string, Record<string, { value: string; label: string }[]>][]) {
  for (const [kind, opts] of Object.entries(kinds)) {
    test(`input-search stress ${prop} ${kind} renders every suggestion's label in full @input-search`, async ({ page }) => {
      await openStory(page, BASE, REST, THEME);
      await drive(page, REST.id, { [prop]: opts });
      await control(page).click();
      await expect.poll(async () => rowsOf(page).count(), { message: `the ${kind} list renders one row per option` }).toBe(opts.length);
      for (let i = 0; i < opts.length; i++) {
        await expect(rowsOf(page).nth(i), `the ${kind} label renders in full, never cut`).toHaveText(opts[i]!.label);
      }
    });
  }
}
