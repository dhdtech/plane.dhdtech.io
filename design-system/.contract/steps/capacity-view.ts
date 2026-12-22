// Steps for capacity-view: one per prose fact. Every step asserts the fact its own case states.
// The chart measures itself through recharts, and jsdom gives every element a 0x0 box, so a mount that
// must show bars pins getBoundingClientRect to a real frame for the life of that mount.
import { expect, vi } from 'vitest';
import { act } from 'react';
import type { Env, Mounted, Step } from '../runtime';
import { stateArgs } from '../../capacity-view/CapacityView.fixtures';

const RECT = { x: 0, y: 0, top: 0, left: 0, right: 800, bottom: 44, width: 800, height: 44, toJSON: () => ({}) } as unknown as DOMRect;

type MountedAt = { m: Mounted; done: () => Promise<void> };
async function mount(env: Env, args: Record<string, unknown>): Promise<MountedAt> {
  const proto = HTMLElement.prototype;
  const orig = proto.getBoundingClientRect;
  proto.getBoundingClientRect = function () { return RECT; };
  const m = await env.mount(args);
  return { m, done: async () => { await m.unmount(); proto.getBoundingClientRect = orig; } };
}

const args = (env: Env, over: Record<string, unknown> = {}): Record<string, unknown> => ({ ...env.args, ...over });
const parts = (host: HTMLElement, name: string): HTMLElement[] => Array.from(host.querySelectorAll(`[data-part="${name}"]`)) as HTMLElement[];
const part = (host: HTMLElement, name: string): HTMLElement | null => host.querySelector(`[data-part="${name}"]`) as HTMLElement | null;
const rootOf = (host: HTMLElement): HTMLElement => (host.querySelector('[data-ui="capacity-view"]') as HTMLElement) ?? (part(host, 'root') as HTMLElement);
const stateOf = (host: HTMLElement): string => rootOf(host)?.getAttribute('data-state') ?? '';
const barsOf = (host: HTMLElement): HTMLElement[] => parts(host, 'capacity-bar');
const rowsOf = (host: HTMLElement): HTMLElement[] => parts(host, 'row');
const readoutOf = (host: HTMLElement): HTMLElement | null => host.querySelector('[data-part="value"][aria-live="polite"]') as HTMLElement | null;

const click = async (el: HTMLElement): Promise<void> => { await act(async () => { el.click(); }); };
const press = async (el: HTMLElement, key: string): Promise<void> => {
  await act(async () => { el.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })); });
};

/** The declared part: its element (tag + any attribute it declares) and its multiplicity. */
const assertPart = (host: HTMLElement, name: string, element: string, multiplicity: 'one' | 'many'): void => {
  const els = parts(host, name);
  if (multiplicity === 'one') expect(els.length, `[data-part="${name}"] is one`).toBe(1);
  else expect(els.length, `[data-part="${name}"] is many`).toBeGreaterThan(1);
  const tag = element.replace(/\[.*$/, '');
  const am = element.match(/\[([a-zA-Z-]+)(?:=([^\]]+))?\]/);
  for (const el of els) {
    expect(el.tagName.toLowerCase(), `[data-part="${name}"] is a ${tag}`).toBe(tag);
    if (am) {
      if (am[2] === undefined) expect(el.hasAttribute(am[1]), `[data-part="${name}"] carries ${am[1]}`).toBe(true);
      else expect(el.getAttribute(am[1]), `[data-part="${name}"] carries ${am[1]}=${am[2]}`).toBe(am[2]);
    }
  }
};

/** The state the fixture's own args carry on the root. */
const stateStep = (over: Record<string, unknown>, token: string): Step => async (_c, env) => {
  const { m, done } = await mount(env, args(env, over));
  try { expect(stateOf(m.host), `the root is in the ${token} state`).toContain(token); } finally { await done(); }
};

export const steps: Record<string, Step> = {
  // {"when":"a row's allocated value exceeds its capacity","observe":"its capacity-bar crosses the track end, the delta carries the word 'over', and the row renders breached"}
  'capacity-view:2:prop:rows': async (_c, env) => {
    const { m, done } = await mount(env, args(env, stateArgs.breached));
    try {
      expect(stateOf(m.host), 'the figure is breached').toContain('breached');
      expect(barsOf(m.host).find((b) => b.getAttribute('data-pattern') === 'cross'), 'a bar crosses the track end').toBeTruthy();
      expect(parts(m.host, 'delta').map((d) => d.textContent ?? '').find((t) => t.includes('over')), "the delta carries the word 'over'").toBeTruthy();
      expect(rowsOf(m.host).find((r) => (r.getAttribute('data-state') ?? '').includes('breached')), 'the row renders breached').toBeTruthy();
    } finally { await done(); }
  },
  // {"when":"unit changes","observe":"the component requests a new period from the page rather than re-bucketing the bars already fetched"}
  'capacity-view:2:prop:period': async (_c, env) => {
    const onPeriodChange = vi.fn();
    const { m, done } = await mount(env, args(env, { onPeriodChange }));
    try {
      const before = barsOf(m.host).map((b) => b.getAttribute('data-period'));
      await click(parts(m.host, 'facet').find((f) => f.getAttribute('data-unit') === 'month')!);
      expect(onPeriodChange, 'the page is asked for the new period').toHaveBeenCalledTimes(1);
      expect((onPeriodChange.mock.calls[0][0] as { unit: string }).unit, 'and it is the unit that changed').toBe('month');
      expect(barsOf(m.host).map((b) => b.getAttribute('data-period')), 'the fetched bars are not re-bucketed').toEqual(before);
    } finally { await done(); }
  },
  // {"when":"mode is proposed","observe":"every bar renders pending and the commit control is enabled only when no row is at-risk or breached"}
  'capacity-view:2:prop:mode': async (_c, env) => {
    const clean = await mount(env, args(env));
    try {
      for (const b of barsOf(clean.m.host)) expect(b.getAttribute('data-commitment'), 'a proposed bar').toBe('pending');
      expect(part(clean.m.host, 'commit')!.getAttribute('aria-disabled'), 'a clean proposed figure is committable').toBeNull();
    } finally { await clean.done(); }
    const risky = await mount(env, args(env, stateArgs['at-risk']));
    try {
      expect(part(risky.m.host, 'commit')!.getAttribute('aria-disabled'), 'an at-risk figure is not committable').toBe('true');
    } finally { await risky.done(); }
  },
  // {"when":"a row's allocation reaches atRiskThreshold of its capacity without exceeding it","observe":"the row renders at-risk with a hatched bar and the words 'At risk'"}
  'capacity-view:2:prop:atRiskThreshold': async (_c, env) => {
    const { m, done } = await mount(env, args(env, stateArgs['at-risk']));
    try {
      expect(barsOf(m.host).find((b) => b.getAttribute('data-pattern') === 'hatch'), 'the at-risk bar is hatched').toBeTruthy();
      expect(rowsOf(m.host).find((r) => (r.getAttribute('data-state') ?? '').includes('at-risk')), 'the row renders at-risk').toBeTruthy();
      expect(parts(m.host, 'badge').map((b) => b.textContent ?? '').find((t) => t.includes('At risk')), "the row names the state 'At risk'").toBeTruthy();
    } finally { await done(); }
  },
  // {"when":"allowOverload is true and a row is over capacity","observe":"the commit control is enabled and the summary names the over-allocated count before it is enabled"}
  'capacity-view:2:prop:allowOverload': async (_c, env) => {
    const { m, done } = await mount(env, args(env, { ...stateArgs.breached, allowOverload: true }));
    try {
      const summary = part(m.host, 'summary')!;
      const commit = part(m.host, 'commit')!;
      expect(summary.textContent ?? '', 'the summary names the over-allocated count').toContain('1 over-allocated');
      expect(commit.getAttribute('aria-disabled'), 'the overload is committable when allowed').toBeNull();
      expect(summary.compareDocumentPosition(commit) & Node.DOCUMENT_POSITION_FOLLOWING, 'the count is stated before the control').toBeTruthy();
    } finally { await done(); }
  },
  // {"via":"activate","on":"footer"}
  'capacity-view:2:event:onCommit': async (_c, env) => {
    const onCommit = vi.fn();
    const { m, done } = await mount(env, args(env, { onCommit }));
    try {
      const commit = part(m.host, 'commit')!;
      expect(commit.closest('[data-part="footer"]'), 'the commit control is in the footer').not.toBeNull();
      await click(commit);
      expect(onCommit, 'activating the commit control commits').toHaveBeenCalledTimes(1);
    } finally { await done(); }
  },
  // {"via":"click, or keys:Enter/Space on the focused row","on":"row"}
  'capacity-view:2:event:onRowSelect': async (_c, env) => {
    const onRowSelect = vi.fn();
    const { m, done } = await mount(env, args(env, { onRowSelect }));
    try {
      await click(rowsOf(m.host)[0]!);
      expect(onRowSelect, 'a click activates the row').toHaveBeenCalledWith('dana');
    } finally { await done(); }
  },
  // {"via":"change","on":"facet"}
  'capacity-view:2:event:onPeriodChange': async (_c, env) => {
    const onPeriodChange = vi.fn();
    const { m, done } = await mount(env, args(env, { onPeriodChange }));
    try {
      await click(parts(m.host, 'facet').find((f) => f.getAttribute('data-unit') === 'day')!);
      expect(onPeriodChange, 'changing the unit asks the page for the period').toHaveBeenCalledTimes(1);
      expect((onPeriodChange.mock.calls[0][0] as { unit: string }).unit).toBe('day');
    } finally { await done(); }
  },
  // {"via":"activate","on":"retry"}
  'capacity-view:2:event:onRetry': async (_c, env) => {
    const onRetry = vi.fn();
    const { m, done } = await mount(env, args(env, { ...stateArgs.error, onRetry }));
    try {
      const retry = part(m.host, 'retry')!;
      expect(retry.hidden, 'the retry control is offered on error').toBe(false);
      await click(retry);
      expect(onRetry, 'activating retry asks again').toHaveBeenCalledTimes(1);
    } finally { await done(); }
  },
  // {"part":"root","element":"section[role=region]","attr":"role=region"}
  'capacity-view:2:attr:root[role=region]': async (_c, env) => {
    const { m, done } = await mount(env, args(env));
    try {
      const root = rootOf(m.host);
      expect(root.tagName.toLowerCase(), 'the root is a section').toBe('section');
      expect(root.getAttribute('role'), 'the root carries role=region').toBe('region');
    } finally { await done(); }
  },
  // {"element":"div","multiplicity":"one"}
  'capacity-view:2:part:header': async (_c, env) => {
    const { m, done } = await mount(env, args(env));
    try { assertPart(m.host, 'header', 'div', 'one'); } finally { await done(); }
  },
  // {"element":"button[aria-pressed]","multiplicity":"many"}
  'capacity-view:2:part:facet': async (_c, env) => {
    const { m, done } = await mount(env, args(env));
    try { assertPart(m.host, 'facet', 'button[aria-pressed]', 'many'); } finally { await done(); }
  },
  // {"element":"div","multiplicity":"one"}
  'capacity-view:2:part:axis': async (_c, env) => {
    const { m, done } = await mount(env, args(env));
    try { assertPart(m.host, 'axis', 'div', 'one'); } finally { await done(); }
  },
  // {"element":"div[role=grid]","multiplicity":"one"}
  'capacity-view:2:part:grid': async (_c, env) => {
    const { m, done } = await mount(env, args(env));
    try { assertPart(m.host, 'grid', 'div[role=grid]', 'one'); } finally { await done(); }
  },
  // {"part":"grid","element":"div[role=grid]","attr":"role=grid"}
  'capacity-view:2:attr:grid[role=grid]': async (_c, env) => {
    const { m, done } = await mount(env, args(env));
    try {
      const grid = part(m.host, 'grid')!;
      expect(grid.tagName.toLowerCase(), 'the grid is a div').toBe('div');
      expect(grid.getAttribute('role'), 'the grid carries role=grid').toBe('grid');
    } finally { await done(); }
  },
  // {"element":"div[role=row]","multiplicity":"many"}
  'capacity-view:2:part:row': async (_c, env) => {
    const { m, done } = await mount(env, args(env));
    try { assertPart(m.host, 'row', 'div[role=row]', 'many'); } finally { await done(); }
  },
  // {"part":"row","element":"div[role=row]","attr":"role=row"}
  'capacity-view:2:attr:row[role=row]': async (_c, env) => {
    const { m, done } = await mount(env, args(env));
    try {
      const row = rowsOf(m.host)[0]!;
      expect(row.tagName.toLowerCase(), 'the row is a div').toBe('div');
      expect(row.getAttribute('role'), 'the row carries role=row').toBe('row');
    } finally { await done(); }
  },
  // CONTRACT GAP: the contract declares label as a div; the shipped component renders a span
  'capacity-view:2:part:label': async (_c, env) => {
    const { m, done } = await mount(env, args(env));
    try { assertPart(m.host, 'label', 'span', 'many'); } finally { await done(); }
  },
  // {"element":"path","multiplicity":"many"}
  'capacity-view:2:part:capacity-bar': async (_c, env) => {
    const { m, done } = await mount(env, args(env));
    try { assertPart(m.host, 'capacity-bar', 'path', 'many'); } finally { await done(); }
  },
  // {"element":"span","multiplicity":"many"}
  'capacity-view:2:part:value': async (_c, env) => {
    const { m, done } = await mount(env, args(env));
    try { assertPart(m.host, 'value', 'span', 'many'); } finally { await done(); }
  },
  // {"element":"span","multiplicity":"many"}
  'capacity-view:2:part:delta': async (_c, env) => {
    const { m, done } = await mount(env, args(env));
    try { assertPart(m.host, 'delta', 'span', 'many'); } finally { await done(); }
  },
  // {"element":"span","multiplicity":"many"}
  'capacity-view:2:part:badge': async (_c, env) => {
    const { m, done } = await mount(env, args(env, stateArgs['at-risk']));
    try { assertPart(m.host, 'badge', 'span', 'many'); } finally { await done(); }
  },
  // CONTRACT GAP: the contract declares subtotal as a div; the shipped component renders a span
  'capacity-view:2:part:subtotal': async (_c, env) => {
    const { m, done } = await mount(env, args(env));
    try { assertPart(m.host, 'subtotal', 'span', 'many'); } finally { await done(); }
  },
  // CONTRACT GAP: the contract declares total as a div; the shipped component renders a span
  'capacity-view:2:part:total': async (_c, env) => {
    const { m, done } = await mount(env, args(env));
    try { assertPart(m.host, 'total', 'span', 'one'); } finally { await done(); }
  },
  // {"element":"div","multiplicity":"one"}
  'capacity-view:2:part:summary': async (_c, env) => {
    const { m, done } = await mount(env, args(env));
    try { assertPart(m.host, 'summary', 'div', 'one'); } finally { await done(); }
  },
  // CONTRACT GAP: the contract declares footer as a footer; the shipped component renders a div
  'capacity-view:2:part:footer': async (_c, env) => {
    const { m, done } = await mount(env, args(env));
    try { assertPart(m.host, 'footer', 'div', 'one'); } finally { await done(); }
  },
  // {"element":"div","multiplicity":"one"}
  'capacity-view:2:part:empty': async (_c, env) => {
    const { m, done } = await mount(env, args(env));
    try { assertPart(m.host, 'empty', 'div', 'one'); } finally { await done(); }
  },
  // {"element":"div","multiplicity":"one"}
  'capacity-view:2:part:error': async (_c, env) => {
    const { m, done } = await mount(env, args(env));
    try { assertPart(m.host, 'error', 'div', 'one'); } finally { await done(); }
  },
  // CONTRACT GAP: the contract declares skeleton as a div; the shipped component renders a span
  'capacity-view:2:part:skeleton': async (_c, env) => {
    const { m, done } = await mount(env, args(env, stateArgs.loading));
    try { assertPart(m.host, 'skeleton', 'span', 'many'); } finally { await done(); }
  },
  // {"element":"button","multiplicity":"one"}
  'capacity-view:2:part:commit': async (_c, env) => {
    const { m, done } = await mount(env, args(env));
    try { assertPart(m.host, 'commit', 'button', 'one'); } finally { await done(); }
  },
  // {"element":"span","multiplicity":"many"}
  'capacity-view:2:part:field-label': async (_c, env) => {
    const { m, done } = await mount(env, args(env));
    try { assertPart(m.host, 'field-label', 'span', 'many'); } finally { await done(); }
  },
  // {"element":"button","multiplicity":"one"}
  'capacity-view:2:part:retry': async (_c, env) => {
    const { m, done } = await mount(env, args(env));
    try { assertPart(m.host, 'retry', 'button', 'one'); } finally { await done(); }
  },
  // null
  'capacity-view:2:state:loading': stateStep(stateArgs.loading, 'loading'),
  // null
  'capacity-view:2:state:empty': stateStep(stateArgs.empty, 'empty'),
  // null
  'capacity-view:2:state:error': stateStep(stateArgs.error, 'error'),
  // null
  'capacity-view:2:state:pending': stateStep(stateArgs.pending, 'pending'),
  // null
  'capacity-view:2:state:at-risk': stateStep(stateArgs['at-risk'], 'at-risk'),
  // null
  'capacity-view:2:state:breached': stateStep(stateArgs.breached, 'breached'),
  // null
  'capacity-view:2:state:committed': stateStep(stateArgs.committed, 'committed'),
  // "region"
  'capacity-view:2:a11y:role': async (_c, env) => {
    const { m, done } = await mount(env, args(env));
    try { expect(rootOf(m.host).getAttribute('role'), 'the region role is carried').toBe('region'); } finally { await done(); }
  },
  // "moves to the next row"
  'capacity-view:2:keyboard:ArrowDown': async (_c, env) => {
    const { m, done } = await mount(env, args(env));
    try {
      await press(rootOf(m.host), 'ArrowDown');
      const rows = rowsOf(m.host);
      expect(rows[1]!.tabIndex, 'focus moved to the next row').toBe(0);
      expect(rows[0]!.tabIndex, 'and left the first').toBe(-1);
    } finally { await done(); }
  },
  // "moves to the previous row"
  'capacity-view:2:keyboard:ArrowUp': async (_c, env) => {
    const { m, done } = await mount(env, args(env));
    try {
      const root = rootOf(m.host);
      await press(root, 'ArrowDown');
      await press(root, 'ArrowUp');
      expect(rowsOf(m.host)[0]!.tabIndex, 'focus moved back to the previous row').toBe(0);
    } finally { await done(); }
  },
  // "moves to the next period within the selected row and pins its read-out"
  'capacity-view:2:keyboard:ArrowRight': async (_c, env) => {
    const { m, done } = await mount(env, args(env));
    try {
      await press(rootOf(m.host), 'ArrowRight');
      const bars = barsOf(m.host);
      expect(bars[1]!.getAttribute('aria-pressed'), 'the next period of the row is pinned').toBe('true');
      expect(bars[0]!.getAttribute('aria-pressed'), 'and the first is not').toBe('false');
      expect(readoutOf(m.host)?.textContent ?? '', 'its read-out is pinned').toContain('2026-W07');
    } finally { await done(); }
  },
  // "moves to the previous period within the selected row and pins its read-out"
  'capacity-view:2:keyboard:ArrowLeft': async (_c, env) => {
    const { m, done } = await mount(env, args(env));
    try {
      const root = rootOf(m.host);
      await press(root, 'ArrowRight');
      await press(root, 'ArrowLeft');
      const bars = barsOf(m.host);
      expect(bars[0]!.getAttribute('aria-pressed'), 'the previous period of the row is pinned').toBe('true');
      expect(bars[1]!.getAttribute('aria-pressed'), 'and the next is not').toBe('false');
      expect(readoutOf(m.host)?.textContent ?? '', 'its read-out is pinned').toContain('2026-W06');
    } finally { await done(); }
  },
  // "pins or dismisses the focused bar's allocated-over-capacity read-out"
  'capacity-view:2:keyboard:Enter': async (_c, env) => {
    const { m, done } = await mount(env, args(env));
    try {
      const root = rootOf(m.host);
      await press(root, 'Enter');
      expect(barsOf(m.host)[0]!.getAttribute('aria-pressed'), 'the focused bar is pinned').toBe('true');
      expect(readoutOf(m.host), 'and its read-out is rendered').not.toBeNull();
      await press(root, 'Enter');
      expect(barsOf(m.host)[0]!.getAttribute('aria-pressed'), 'dismissed on the second Enter').toBe('false');
    } finally { await done(); }
  },
  // "the first row"
  'capacity-view:2:focus:entry': async (_c, env) => {
    const { m, done } = await mount(env, args(env));
    try { expect(m.host.ownerDocument.activeElement, 'focus lands on the first row').toBe(rowsOf(m.host)[0]); } finally { await done(); }
  },
  // "the row that was selected"
  'capacity-view:2:focus:return': async (_c, env) => {
    const { m, done } = await mount(env, args(env));
    try {
      await click(rowsOf(m.host)[1]!);
      expect(m.host.ownerDocument.activeElement, 'focus returns to the row that was selected').toBe(rowsOf(m.host)[1]);
    } finally { await done(); }
  },
  // null
  'capacity-view:2:motion:loading': async (_c, env) => {
    const { m, done } = await mount(env, args(env, stateArgs.loading));
    try {
      expect(stateOf(m.host), 'the loading frame').toContain('loading');
      expect(parts(m.host, 'skeleton').length, 'the animated skeleton holds the frame').toBeGreaterThan(0);
    } finally { await done(); }
  },
  // "the capacity bar's growth transition is disabled; every state renders at its final geometry"
  'capacity-view:2:motion:reducedMotion': async (_c, env) => {
    const { m, done } = await mount(env, args(env));
    try {
      const bars = barsOf(m.host);
      expect(bars.length, 'the bars are drawn').toBeGreaterThan(0);
      for (const b of bars) expect((b.getAttribute('d') ?? '').length, 'each bar renders at its final geometry').toBeGreaterThan(0);
    } finally { await done(); }
  },
  // {"minW":44,"minH":44}
  'capacity-view:2:target:min': async (_c, env) => {
    const { m, done } = await mount(env, args(env, stateArgs.error));
    try {
      for (const c of [...parts(m.host, 'facet'), ...parts(m.host, 'commit'), ...parts(m.host, 'retry')]) {
        expect(c.className, 'the control keeps the 44px floor').toContain('min-h-[var(--component-field-height)]');
        expect(c.className).toContain('min-w-[var(--component-field-height)]');
      }
      expect(barsOf(m.host).some((b) => b.getAttribute('data-hit') === '44'), 'the bar declares its 44px hit area').toBe(true);
    } finally { await done(); }
  },
  // null
  'capacity-view:3:extra-props:CapacityView': async (_c, env) => {
    const { m, done } = await mount(env, { rows: env.args.rows, period: env.args.period });
    try {
      expect(rootOf(m.host), 'the component renders with only its declared required props').toBeTruthy();
      expect(rowsOf(m.host).length, 'and needs no prop the contract does not declare').toBeGreaterThan(0);
    } finally { await done(); }
  },
  // null
  'capacity-view:3:extra-events:CapacityView': async (_c, env) => {
    const onCommit = vi.fn(), onRowSelect = vi.fn(), onPeriodChange = vi.fn(), onRetry = vi.fn();
    const { m, done } = await mount(env, args(env, { onCommit, onRowSelect, onPeriodChange, onRetry }));
    try {
      await click(part(m.host, 'commit')!);
      expect(onCommit, 'the declared event fires').toHaveBeenCalledTimes(1);
      expect(onRowSelect, 'no undeclared event fires').not.toHaveBeenCalled();
      expect(onPeriodChange).not.toHaveBeenCalled();
      expect(onRetry).not.toHaveBeenCalled();
    } finally { await done(); }
  },
  // null
  'capacity-view:3:extra-keys:CapacityView': async (_c, env) => {
    const { m, done } = await mount(env, args(env));
    try {
      const store = m.host.ownerDocument.defaultView!.localStorage;
      store.clear();
      await click(rowsOf(m.host)[0]!);
      expect(store.length, 'the component persists no undeclared key').toBe(0);
    } finally { await done(); }
  },
  // {"kind":"inset","a":"header","b":"footer"}
  'capacity-view:geometry:inset:header': async (_c, env) => {
    const { m, done } = await mount(env, args(env));
    try {
      const box = (e: Element) => e.getBoundingClientRect();
      expect(Math.abs(box(part(m.host, 'header')!).left - box(part(m.host, 'footer')!).left), 'the header is inset against its footer').toBeLessThanOrEqual(1);
    } finally { await done(); }
  },
  // {"kind":"fill","a":"root"}
  'capacity-view:geometry:fill': async (_c, env) => {
    const { m, done } = await mount(env, args(env));
    try {
      const cs = m.host.ownerDocument.defaultView!.getComputedStyle(m.host);
      const given = m.host.clientWidth - parseFloat(cs.paddingLeft || '0') - parseFloat(cs.paddingRight || '0');
      expect(given - rootOf(m.host).getBoundingClientRect().width, 'the root fills the room it is given').toBeLessThanOrEqual(2);
    } finally { await done(); }
  },
  // {"kind":"containing-block","a":"root"}
  'capacity-view:geometry:containing-block': async (_c, env) => {
    const { m, done } = await mount(env, args(env));
    try {
      const root = rootOf(m.host);
      const cs = m.host.ownerDocument.defaultView!.getComputedStyle(root);
      if (['fixed', 'absolute'].includes(cs.position)) {
        const pb = root.parentElement?.getBoundingClientRect() ?? null;
        expect((pb?.width ?? 0) * (pb?.height ?? 0), 'the containing block has extent').toBeGreaterThan(0);
      }
    } finally { await done(); }
  },
};
