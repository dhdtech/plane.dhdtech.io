// Author spec for the "typography" entry (§2). The generated typography.spec.ts carries the generic
// layers (frame, text, sizing, contrast, motion, orphans); THIS file adds what only the contract's prose
// can say. Every title carries `@typography`, so `--grep @typography` selects exactly this file.
//
// WHAT THE CONTRACT DECLARES — read it before the titles below, because it is why they are these and no
// others. `props` is one entry (`variant`, `effect: null`), `keyboard` is `{}`, `focus.entry` and
// `focus.return` are both `null`, `states` is `[]` and the component's `.fixtures.ts` exports an empty
// `stressArgs` — so there is no effect to drive, no key to press, no focus to place, no state to paint and
// no stress fixture to apply. Each of those categories is asserted by asserting NOTHING, which is what
// "assert nothing you were not told" asks for. What remains is the prose: `notes` (one specimen per style,
// each with four metrics), `parts` (root/item/label/caption/specimen, their elements and multiplicity) and
// `a11y` (role `region`, `accessibleNameFrom` the specimen grid's `aria-label`).
//
// The expected metrics are resolved HERE, from `contract.json`, the same way `Typography.fixtures.ts`
// resolves them — the fixtures file is not imported because it does `import { tokens } from
// '../contract.json' with { type: 'json' }`, which Playwright's loader rejects ("does not provide an
// export named 'tokens'"). Reading the contract directly keeps the comparison against the CONTRACT, never
// against the component.
import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { openStory, type Entry } from '../harness/story';

const BASE = process.env.SB_URL ?? 'http://127.0.0.1:6006';
const INDEX = JSON.parse(readFileSync(process.env.SB_INDEX ?? 'storybook-static/index.json', 'utf8'));
const contract = JSON.parse(readFileSync(new URL('../../contract.json', import.meta.url), 'utf8'));
const C = (contract as any).components.find((k: any) => k.id === 'typography');
const THEME = 'light';

const STORIES: Entry[] = (Object.values(INDEX.entries) as Entry[])
  .filter((e) => e.type === 'story' && e.title.endsWith('/Typography'))
  .map((e) => ({ ...e, sizing: (C as any).sizing }));
const story = (name: string): Entry => {
  const e = STORIES.find((s) => s.name === name);
  if (!e) throw new Error(`the Typography group has no "${name}" story`);
  return e;
};
const DEFAULT = story('Default');

// The scale, in contract order — §2's notes name it: "display, heading, body, caption, mono".
const ORDERS = ['display', 'heading', 'body', 'caption', 'mono'] as const;
type StyleName = (typeof ORDERS)[number];

const T = (contract as any).tokens as Record<string, { value: string }>;
/** A token's custom property back to the token that declares it — `--font-size-2xl` is `font.size.2xl`. */
const BY_VAR = new Map(Object.keys(T).map((name) => [`--${name.replace(/\./g, '-')}`, name]));
/** A style token's value, one `var()` hop resolved — the rendering, not the reference (`Typography.fixtures`). */
const resolvedValue = (name: string): string | null => {
  const raw = T[name]?.value;
  if (typeof raw !== 'string') return null;
  const ref = /^var\(--([a-z0-9-]+)\)$/i.exec(raw);
  if (!ref) return raw;
  const base = BY_VAR.get(`--${ref[1]}`);
  const value = base ? T[base]?.value : undefined;
  return value !== undefined && !/^var\(/.test(value) ? value : null;
};
/** §2's four metrics, in §2's own words. */
const METRIC_NAMES = ['size', 'weight', 'line-height', 'letter-spacing'];
/** The captions one style must state — each metric's name, then the token value, and narrow-first for a size that steps at `breakpoint.sm`. */
const expectedMetrics = (style: StyleName): string[] =>
  METRIC_NAMES.flatMap((metric) => {
    const value = resolvedValue(`type.${style}.${metric}`);
    if (value === null) return [metric];
    const narrow = metric === 'size' ? resolvedValue(`type.${style}.size.narrow`) : null;
    if (narrow !== null && narrow !== value) return [metric, narrow, value];
    return [metric, value];
  });

/** The resting frame's rows, in DOM order — one `[data-part="item"]` per specimen. */
const rows = (page: any) => page.locator('#storybook-root [data-part="item"]');

// ── a11y — role and accessible name ─────────────────────────────────────────────────────────────────
// `a11y.role: "region"`, `accessibleNameFrom: "the specimen grid's aria-label"`. The name itself is not
// written in the contract (no `messages` key), so this asserts the CARRIER the contract names — a non-empty
// aria-label — never a literal it never declared.

test('typography declares role=region and takes its accessible name from the specimen grid aria-label @typography', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  const root = page.locator('#storybook-root [data-part="root"]');
  expect(await root.getAttribute('role'), 'the root section declares its region role').toBe('region');
  expect((await root.getAttribute('aria-label'))?.trim(), 'the region carries the accessible name §2 points at').toBeTruthy();
});

// ── notes — one specimen per style, in the contract's own order ──────────────────────────────────────
// §2: "One specimen per style: display, heading, body, caption, mono". The resting frame is the whole
// scale, and the order it names is the order the rows render in.

test('typography renders one specimen per style in contract order — display, heading, body, caption, mono @typography', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  const items = rows(page);
  expect(await items.count(), 'the resting frame is the whole scale, one row per style').toBe(ORDERS.length);
  expect(await items.evaluateAll((els) => els.map((el) => (el as HTMLElement).dataset.variant)), 'the rows render in the order §2 names them').toEqual([...ORDERS]);
  expect(await page.locator('#storybook-root [data-part="specimen"]').count(), 'the `specimen` part is `many`: one per style row').toBe(ORDERS.length);
});

// ── notes — each style states its four metrics ───────────────────────────────────────────────────────
// §2: "each with size, weight, line-height and letter-spacing". A row's `caption` parts are those metrics,
// each the token §2 declares — resolved from `contract.json` (above), so the rendering is compared against
// the contract, not against itself.

test('typography each style row states its four metrics — size, weight, line-height, letter-spacing @typography', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  const items = rows(page);
  for (let i = 0; i < ORDERS.length; i++) {
    const style = ORDERS[i];
    const captions = await items.nth(i).locator('[data-part="caption"]').allTextContents();
    expect(captions, `the ${style} row states the metrics §2 names, as the contract resolves them`).toEqual(expectedMetrics(style));
    for (const metric of METRIC_NAMES) {
      expect(captions, `the ${style} row carries its ${metric} metric`).toContain(metric);
    }
  }
});

// ── parts — the declared elements and multiplicity ───────────────────────────────────────────────────
// `parts[]` names the element each part is: root `section` (`one`), item `div` (`many`), label `span`
// (`many`), caption `span` (`many`), specimen `p` (`many`). The generated spec's `assertText(textPolicy)`
// holds the parts' `text` policy; this holds the parts themselves.

test('typography renders the declared parts — section, div, span, span, p — with their multiplicity @typography', async ({ page }) => {
  await openStory(page, BASE, DEFAULT, THEME);
  const tag = (name: string) => page.locator(`#storybook-root [data-part="${name}"]`).first().evaluate((el) => el.tagName.toLowerCase());
  expect(await page.locator('#storybook-root [data-part="root"]').count(), 'the `root` part is `one`').toBe(1);
  expect(await tag('root'), 'the root part is a section').toBe('section');
  expect(await tag('item'), 'the item part is a div').toBe('div');
  expect(await tag('label'), 'the label part is a span').toBe('span');
  expect(await tag('caption'), 'the caption part is a span').toBe('span');
  expect(await tag('specimen'), 'the specimen part is a paragraph').toBe('p');
});
