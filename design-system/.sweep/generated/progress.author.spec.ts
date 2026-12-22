// Author spec for the "progress" entry (§17). The generated progress.spec.ts carries the generic layers
// (frame, text, sizing, contrast, motion); THIS file adds what only the contract's prose can say -- each
// props[].effect, the keyboard map, focus.entry/return, each state's visible difference and the stress
// fixtures. Every title carries `@progress`, so `--grep @progress` selects exactly this file.
//
// The entry declares no events and no keyboard map (`keyboard: {}`) and no focus entry/return (both null),
// so nothing here is driven by an installed callback: `value` and `indeterminate` are observed off the
// rendered frame, and the two props the contract leaves effect-null (`size`, `tone`) assert nothing -- a
// prop with no declared effect has no expect here.
//
// `sizing` is NOT attached to the entries and the frame layer is deliberately the generated spec's (its own
// header says so). The entry's `sizing.max` names `component.progress.track.width` -- the TRACK's cap, per
// §17 ("A determinate bar keeps its own track width, which is a token and is capped at its container's
// width, so it never exceeds 320"). The harness applies an entry's `sizing` to the ROOT, and §17's Wide form
// puts the label row BESIDE the bar, so the root is legitimately label + track and exceeds the track's own
// cap. The track's cap is asserted directly below, against the token the contract names.
import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { openStory, setArgs, type Entry } from '../harness/story';
import { stressArgs } from '../../progress/Progress.fixtures';

const BASE = process.env.SB_URL ?? 'http://127.0.0.1:6006';
const INDEX = JSON.parse(readFileSync(process.env.SB_INDEX ?? 'storybook-static/index.json', 'utf8'));
const contract = JSON.parse(readFileSync(new URL('../../contract.json', import.meta.url), 'utf8'));
const C = (contract as any).components.find((k: any) => k.id === 'progress');
const THEME = 'light';

const STORIES: Entry[] = (Object.values(INDEX.entries) as Entry[])
  .filter((e) => e.type === 'story' && e.title.endsWith('/Progress'));
const story = (name: string): Entry => {
  const e = STORIES.find((s) => s.name === name);
  if (!e) throw new Error(`the Progress group has no "${name}" story`);
  return e;
};

const DEFAULT = story('Default');
const LOADING = story('Loading');

const part = (name: string) => `[data-part="${name}"]`;
const partOf = (page: Page, name: string) => page.locator(part(name)).first();
/** The indicator's filled fraction against the track it is measured on -- the two sources the play reads. */
const fillFraction = (page: Page) =>
  page.evaluate(() => {
    const ind = document.querySelector('[data-part="indicator"]') as HTMLElement;
    const track = ind.parentElement as HTMLElement;
    return (ind.getBoundingClientRect().width / track.getBoundingClientRect().width) * 100;
  });

// ── props[].effect — one exact expect per declared effect ────────────────────────────────────────────

test('progress prop value=40 states aria-valuenow and paints a 40% fill @progress', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await setArgs(page, DEFAULT.id, { value: 40, indeterminate: false });
  const root = partOf(page, 'root');
  expect(await root.getAttribute('aria-valuenow'), 'the root carries aria-valuenow=40').toBe('40');
  expect(await fillFraction(page), "the indicator's filled fraction is 40%").toBeCloseTo(40, 0);
});

test('progress prop indeterminate=true states no value and sweeps continuously @progress', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await setArgs(page, DEFAULT.id, { indeterminate: true });
  const root = partOf(page, 'root');
  expect(await root.getAttribute('aria-valuenow'), 'no aria-valuenow is set').toBeNull();
  const iterations = await partOf(page, 'indicator').evaluate((el) =>
    el.getAnimations().map((a) => a.effect?.getTiming().iterations),
  );
  expect(iterations.length, 'the indicator animates continuously').toBeGreaterThan(0);
  expect(iterations, 'the sweep never stops').toEqual(iterations.map(() => Infinity));
});

// ── the track's declared cap (§17) — the fact `sizing.max` names ─────────────────────────────────────

test('progress track never exceeds its declared track-width token @progress', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await setArgs(page, DEFAULT.id, { value: 40, indeterminate: false });
  const track = await partOf(page, 'indicator').evaluate((el) => el.parentElement!.getBoundingClientRect().width);
  const cap = await page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--component-progress-track-width')) || 0);
  expect(cap, 'the track-width token the entry names is declared').toBeGreaterThan(0);
  expect(track, 'the determinate track never exceeds its declared cap').toBeLessThanOrEqual(cap + 1);
});

// ── states — the declared state's visible difference ────────────────────────────────────────────────

test('progress state loading hides the percentage and carries the loading state @progress', async ({ page }) => {
  await openStory(page, BASE, LOADING, THEME);
  const root = partOf(page, 'root');
  expect(await root.getAttribute('data-state'), 'the loading state is carried on the root').toContain('loading');
  // The visible difference against the determinate frame is the value part: it states the percentage when
  // determinate and is display:none while the bar sweeps.
  expect(await partOf(page, 'value').evaluate((el) => getComputedStyle(el).display), 'no percentage paints while it sweeps').toBe('none');
});

test('progress determinate frame shows the percentage the loading frame hides @progress', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  await setArgs(page, DEFAULT.id, { value: 40, indeterminate: false });
  const value = partOf(page, 'value');
  expect(await value.evaluate((el) => getComputedStyle(el).display), 'the percentage paints in the determinate frame').not.toBe('none');
  expect((await value.textContent())?.trim(), 'the determinate frame states the percentage').toBe('40%');
});

// ── stress fixtures that apply ───────────────────────────────────────────────────────────────────────

for (const [kind, args] of Object.entries(stressArgs) as [string, Record<string, unknown>][]) {
  test(`progress stress ${kind} renders the label in full @progress`, async ({ page }) => {
    await openStory(page, BASE, DEFAULT, THEME);
    await setArgs(page, DEFAULT.id, args);
    const label = String(args['aria-label']);
    expect(await partOf(page, 'label').textContent(), `the ${kind} label renders the string it was given, never cut`).toBe(label);
    expect(await partOf(page, 'root').getAttribute('aria-label'), `the ${kind} label is the bar's accessible name`).toBe(label);
  });
}
