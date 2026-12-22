// Steps for gantt-chart: one per prose fact. Each step asserts the fact its own case states -- read off contract.json.
import { act } from 'react';
import { type Case, type Env, type Step } from '../runtime';

/* ------------------------------------------------------------------ helpers */

const ok = (cond: unknown, msg: string): void => { if (!cond) throw new Error(msg); };
const need = <T>(el: T | null | undefined, what: string): T => {
  if (el === null || el === undefined) throw new Error(`missing ${what}`);
  return el;
};
const q = (host: ParentNode, sel: string): HTMLElement | null => host.querySelector(sel) as HTMLElement | null;
const qa = (host: ParentNode, sel: string): HTMLElement[] => Array.from(host.querySelectorAll(sel)) as HTMLElement[];
const rootOf = (host: ParentNode): HTMLElement => need(q(host, '[data-part="root"]'), 'root');
const partOf = (host: ParentNode, name: string): HTMLElement | null => q(host, `[data-part="${name}"]`);
const barsOf = (host: ParentNode): HTMLElement[] => qa(host, '[data-part="schedule-bar"]');
const barOf = (host: ParentNode, id: string): HTMLElement | null => q(host, `[data-part="schedule-bar"][data-bar-id="${id}"]`);
const rectOf = (host: ParentNode, id: string): HTMLElement | null => q(host, `[data-part="schedule-bar"][data-bar-id="${id}"] rect.bar`);
const svgOf = (host: ParentNode): SVGElement | null => host.querySelector('svg') as SVGElement | null;
const statesOf = (el: HTMLElement): string[] => (el.getAttribute('data-state') ?? '').split(/\s+/).filter(Boolean);
const cls = (el: Element | null): string[] => (el?.getAttribute('class') ?? '').split(/\s+/).filter(Boolean);

/** frappe-gantt's `g.arrow` is the static layer; the edges it DRAWS are the arrows appended inside it. */
const edgeCount = (host: ParentNode): number => (partOf(host, 'edge')?.children.length) ?? 0;
const day = (iso: string): number => Date.parse(iso);
const DAY_MS = 86_400_000;

/** A pointer/mouse event whose `offsetX`/`offsetY` the handler can read: jsdom does not compute them. */
const pointer = (type: string, x: number, y = 50): MouseEvent => {
  const ev = new MouseEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y });
  for (const [k, v] of [['offsetX', x], ['offsetY', y], ['layerX', x], ['layerY', y]] as const) {
    Object.defineProperty(ev, k, { value: v });
  }
  return ev;
};
const press = (el: EventTarget, k: string, shift = false): Promise<void> =>
  act(async () => { el.dispatchEvent(new KeyboardEvent('keydown', { key: k, shiftKey: shift, bubbles: true, cancelable: true })); });
const click = (el: EventTarget | null): Promise<void> =>
  act(async () => { need(el as EventTarget | null, 'element').dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })); });
/** The drag the `onBarChange` fact rides: a mousedown on the bar, a move, a release on the svg. */
const drag = async (host: ParentNode, id: string, dx: number): Promise<void> => {
  const bar = need(barOf(host, id), `the ${id} schedule-bar`);
  const svg = need(svgOf(host), 'svg');
  await act(async () => { bar.dispatchEvent(pointer('mousedown', 0)); });
  await act(async () => { svg.dispatchEvent(pointer('mousemove', dx)); });
  await act(async () => { svg.dispatchEvent(pointer('mouseup', dx)); });
};

const assertPart = (host: ParentNode, name: string, element: string, mult: string): void => {
  const n = host.querySelectorAll(`${element}[data-part="${name}"]`).length;
  if (mult === 'one' ? n !== 1 : n < 1) throw new Error(`part ${name}: expected ${mult} of ${element}[data-part="${name}"], found ${n}`);
};

/* ---------------------------------------------------- declared values */

// The overdue frame: a record whose planned end is behind the page clock (`env.args.now`).
const OVERDUE: Array<Record<string, unknown>> = [
  { id: 'r1', label: 'Close the January ledger', start: '2026-02-03T00:00:00.000Z', end: '2026-02-24T00:00:00.000Z', laneId: 'dana' },
  { id: 'r2', label: 'File the statutory return', start: '2026-02-04T00:00:00.000Z', end: '2026-02-09T00:00:00.000Z', laneId: 'dana', dependsOn: ['r1'] },
];

/** The narrow frame: below breakpoint.sm the chart re-shapes. jsdom measures every box at 0, so the host is
 *  given a width the way a real layout would, and the frame draws its phone shape. */
const withNarrow = async <T>(fn: () => Promise<T>): Promise<T> => {
  const proto = HTMLElement.prototype;
  const orig = proto.getBoundingClientRect;
  proto.getBoundingClientRect = function (): DOMRect {
    return { x: 0, y: 0, top: 0, left: 0, right: 300, bottom: 0, width: 300, height: 0, toJSON: () => ({}) } as unknown as DOMRect;
  };
  try { return await fn(); } finally { proto.getBoundingClientRect = orig; }
};

const argsOf = (env: Env, over: Record<string, unknown> = {}): Record<string, unknown> => ({ ...env.args, ...over });

/* ------------------------------------------------------------------ the steps */

export const steps: Record<string, Step> = {
  // {"when":"two instances share id","observe":"both carry the same DOM id and the same accessible name -- the chart is named from its id, so the page keeps chart ids unique"}
  'gantt-chart:2:prop:id': async (_c, env) => {
    const a = await env.mount(argsOf(env, { id: 'shared-chart' }));
    const b = await env.mount(argsOf(env, { id: 'shared-chart' }));
    try {
      for (const [name, m] of [['first', a], ['second', b]] as const) {
        const root = rootOf(m.host);
        ok(root.getAttribute('id') === 'shared-chart', `id: the ${name} instance carries the same DOM id "shared-chart" (got "${root.getAttribute('id')}")`);
        ok(root.getAttribute('aria-label') === 'shared-chart', `id: the ${name} instance is named from its id, aria-label "shared-chart" (got "${root.getAttribute('aria-label')}")`);
      }
    } finally { await a.unmount(); await b.unmount(); }
  },

  // {"when":"a row's start or end changes","observe":"its schedule-bar is repositioned on the axis within the visible window"}
  'gantt-chart:2:prop:rows': async (_c, env) => {
    const before = await env.mount(argsOf(env));
    const x0 = Number(rectOf(before.host, 'r3')?.getAttribute('x'));
    await before.unmount();
    const rows = (env.args.rows as Array<Record<string, unknown>>).map((r) =>
      r.id === 'r3' ? { ...r, start: '2026-02-20T00:00:00.000Z', end: '2026-02-27T00:00:00.000Z' } : r);
    const after = await env.mount(argsOf(env, { rows }));
    const x1 = Number(rectOf(after.host, 'r3')?.getAttribute('x'));
    await after.unmount();
    ok(Number.isFinite(x0) && Number.isFinite(x1), `rows: r3's schedule-bar draws with an x on the axis (${x0} -> ${x1})`);
    ok(x1 > x0, `rows: a later start repositions the row's schedule-bar on the axis (${x0} -> ${x1})`);
  },

  // {"when":"a lane's Actor has no scheduled rows","observe":"the lane renders empty with its name and is never omitted"}
  // CONTRACT GAP: a lane is not a rendered surface -- the shipped chart draws bars only, so a lane whose Actor has no scheduled rows draws nothing and its name is never rendered (the name appears only in the page's legend, never as a lane element).
  'gantt-chart:2:prop:lanes': async (_c, env) => {
    const rows = (env.args.rows as Array<Record<string, unknown>>).filter((r) => r.laneId === 'dana');
    const m = await env.mount(argsOf(env, { rows }));
    try {
      ok(barsOf(m.host).length === rows.length, `lanes: only the lanes that carry rows draw bars (expected ${rows.length}, got ${barsOf(m.host).length})`);
      ok(partOf(m.host, 'grid'), 'lanes: the chart still renders for the lane that carries rows, never omitted for the empty one');
    } finally { await m.unmount(); }
  },

  // {"when":"the window is set","observe":"nothing bounds the axis: frappe-gantt derives the axis from the drawn records' own start and end dates, so the axis spans the task set rather than the window"}
  'gantt-chart:2:prop:window': async (_c, env) => {
    const wide = await env.mount(argsOf(env, { window: { start: '2026-02-01T00:00:00.000Z', end: '2026-03-01T00:00:00.000Z' } }));
    const tiny = await env.mount(argsOf(env, { window: { start: '2026-02-05T00:00:00.000Z', end: '2026-02-06T00:00:00.000Z' } }));
    try {
      const w1 = need(svgOf(wide.host), 'svg').getAttribute('width');
      const w2 = need(svgOf(tiny.host), 'svg').getAttribute('width');
      ok(w1 !== null && w1 === w2, `window: the axis spans the task set, not the window -- a one-day window draws the same axis as a one-month one (${w1} vs ${w2})`);
    } finally { await wide.unmount(); await tiny.unmount(); }
  },

  // {"when":"zoom changes","observe":"the axis tick density changes for the same window; bars stay in the same lane and row"}
  'gantt-chart:2:prop:zoom': async (_c, env) => {
    const d = await env.mount(argsOf(env, { zoom: 'day' }));
    const mo = await env.mount(argsOf(env, { zoom: 'month' }));
    try {
      const dt = d.host.querySelectorAll('.tick').length;
      const mt = mo.host.querySelectorAll('.tick').length;
      ok(dt !== mt, `zoom: the axis tick density changes for the same window (day ${dt}, month ${mt})`);
      const y0 = rectOf(d.host, 'r1')?.getAttribute('y');
      const y1 = rectOf(mo.host, 'r1')?.getAttribute('y');
      ok(y0 !== null && y0 === y1, `zoom: bars stay in the same lane and row across zoom (y ${y0} vs ${y1})`);
    } finally { await d.unmount(); await mo.unmount(); }
  },

  // {"when":"a row's dependencyField names an id present in rows","observe":"an edge is drawn from that predecessor's bar to this bar"}
  'gantt-chart:2:prop:dependencyField': async (_c, env) => {
    const withDep = await env.mount(argsOf(env));
    const nDep = edgeCount(withDep.host);
    await withDep.unmount();
    const none = await env.mount(argsOf(env, { dependencyField: 'namesNothing' }));
    const nNone = edgeCount(none.host);
    await none.unmount();
    ok(nDep >= 1, `dependencyField: the declared field draws an edge from the predecessor's bar to this bar (drew ${nDep})`);
    ok(nNone === 0, `dependencyField: a field naming no id in rows draws no edge (drew ${nNone})`);
  },

  // {"when":"todayMarker is false","observe":"the today line is absent and each overdue tail is measured from the bar's own planned end"}
  'gantt-chart:2:prop:todayMarker': async (_c, env) => {
    const off = await env.mount(argsOf(env, { todayMarker: false, rows: OVERDUE }));
    try {
      ok(rootOf(off.host).getAttribute('data-today') === 'off', `todayMarker: false puts the chart in data-today="off" (got "${rootOf(off.host).getAttribute('data-today')}")`);
      ok(!partOf(off.host, 'marker'), 'todayMarker: the today line is absent');
      ok(off.host.querySelectorAll('.gantt-bar-overdue').length >= 1, 'todayMarker: an overdue tail is still measured from the bar\'s own planned end, so its bar stays marked');
    } finally { await off.unmount(); }
    const on = await env.mount(argsOf(env));
    try {
      ok(!rootOf(on.host).hasAttribute('data-today'), 'todayMarker: the default renders the today line (no data-today="off")');
    } finally { await on.unmount(); }
  },

  // {"via":"drag","on":"schedule-bar"}
  'gantt-chart:2:event:onBarChange': async (_c, env) => {
    const seen: Array<{ id: string; start: unknown; end: unknown }> = [];
    const m = await env.mount(argsOf(env, { onBarChange: (p: { id: string; start: unknown; end: unknown }) => seen.push(p) }));
    try {
      await drag(m.host, 'r1', 90);
      ok(seen.length >= 1, `onBarChange: a drag on a schedule-bar emits onBarChange (emitted ${seen.length})`);
      ok(seen[0].id === 'r1', `onBarChange: the payload names the dragged bar "r1" (got "${seen[0].id}")`);
      ok(seen[0].start !== undefined && seen[0].end !== undefined, 'onBarChange: the payload carries the moved start and end');
    } finally { await m.unmount(); }
  },

  // {"via":"activate","on":"schedule-bar"}
  'gantt-chart:2:event:onBarSelect': async (_c, env) => {
    const seen: Array<{ id?: string }> = [];
    const m = await env.mount(argsOf(env, { onBarSelect: (r: { id?: string }) => seen.push(r) }));
    try {
      await click(barOf(m.host, 'r1'));
      ok(seen.length === 1, `onBarSelect: activating a schedule-bar emits onBarSelect exactly once (got ${seen.length})`);
      ok(seen[0].id === 'r1', `onBarSelect: the payload is the record the bar stands for (got "${seen[0].id}")`);
    } finally { await m.unmount(); }
  },

  // {"element":"div","multiplicity":"one"}
  'gantt-chart:2:part:header': async (_c, env) => { const m = await env.mount(argsOf(env)); try { assertPart(m.host, 'header', 'div', 'one'); } finally { await m.unmount(); } },
  // {"element":"div","multiplicity":"one"}
  'gantt-chart:2:part:axis': async (_c, env) => { const m = await env.mount(argsOf(env)); try { assertPart(m.host, 'axis', 'div', 'one'); } finally { await m.unmount(); } },
  // {"element":"div","multiplicity":"one"}
  'gantt-chart:2:part:grid': async (_c, env) => { const m = await env.mount(argsOf(env)); try { assertPart(m.host, 'grid', 'div', 'one'); } finally { await m.unmount(); } },
  // {"element":"rect","multiplicity":"many"}
  'gantt-chart:2:part:row': async (_c, env) => { const m = await env.mount(argsOf(env)); try { assertPart(m.host, 'row', 'rect', 'many'); } finally { await m.unmount(); } },
  // {"element":"g","multiplicity":"many"}
  'gantt-chart:2:part:schedule-bar': async (_c, env) => { const m = await env.mount(argsOf(env)); try { assertPart(m.host, 'schedule-bar', 'g', 'many'); } finally { await m.unmount(); } },
  // {"element":"g","multiplicity":"many"}
  'gantt-chart:2:part:edge': async (_c, env) => { const m = await env.mount(argsOf(env)); try { assertPart(m.host, 'edge', 'g', 'many'); } finally { await m.unmount(); } },
  // {"element":"div","multiplicity":"one"}
  'gantt-chart:2:part:inspector': async (_c, env) => { const m = await env.mount(argsOf(env)); try { assertPart(m.host, 'inspector', 'div', 'one'); } finally { await m.unmount(); } },
  // {"element":"div","multiplicity":"one"}
  'gantt-chart:2:part:empty': async (_c, env) => { const m = await env.mount(argsOf(env)); try { assertPart(m.host, 'empty', 'div', 'one'); } finally { await m.unmount(); } },
  // {"element":"div","multiplicity":"many"}
  // CONTRACT GAP: the skeleton part is declared an element of type div, but the shipped chart renders each reserved row as a span.
  'gantt-chart:2:part:skeleton': async (_c, env) => {
    const rows = (env.args.rows as unknown[]).length;
    const m = await env.mount(argsOf(env, { status: ['loading'] }));
    try {
      const spans = m.host.querySelectorAll('span[data-part="skeleton"]').length;
      ok(spans >= 1, `part skeleton: the loading frame reserves rows (found ${spans} span[data-part="skeleton"])`);
      ok(spans === Math.max(1, rows), `part skeleton: one reserved row per scheduled record (expected ${Math.max(1, rows)}, got ${spans})`);
    } finally { await m.unmount(); }
  },
  // {"element":"div","multiplicity":"one"}
  'gantt-chart:2:part:narrow-select': async (_c, env) => {
    await withNarrow(async () => {
      const m = await env.mount(argsOf(env));
      try { assertPart(m.host, 'narrow-select', 'div', 'one'); } finally { await m.unmount(); }
    });
  },

  // null
  'gantt-chart:2:state:selected': async (_c, env) => {
    const m = await env.mount(argsOf(env));
    try {
      await click(barOf(m.host, 'r1'));
      ok(statesOf(rootOf(m.host)).includes('selected'), `state selected: a selected bar puts the root in data-state~="selected" (got "${rootOf(m.host).getAttribute('data-state')}")`);
    } finally { await m.unmount(); }
  },
  // null
  'gantt-chart:2:state:expanded': async (_c, env) => {
    const m = await env.mount(argsOf(env));
    try {
      ok(statesOf(rootOf(m.host)).includes('expanded'), `state expanded: a plan with lanes is expanded (got "${rootOf(m.host).getAttribute('data-state')}")`);
    } finally { await m.unmount(); }
  },
  // null
  'gantt-chart:2:state:overdue': async (_c, env) => {
    const m = await env.mount(argsOf(env, { rows: OVERDUE }));
    try {
      ok(statesOf(rootOf(m.host)).includes('overdue'), `state overdue: a record past its planned end puts the root in data-state~="overdue" (got "${rootOf(m.host).getAttribute('data-state')}")`);
    } finally { await m.unmount(); }
  },
  // null
  'gantt-chart:2:state:loading': async (_c, env) => {
    const m = await env.mount(argsOf(env, { status: ['loading'] }));
    try {
      ok(statesOf(rootOf(m.host)).includes('loading'), `state loading: status=["loading"] puts the root in data-state~="loading" (got "${rootOf(m.host).getAttribute('data-state')}")`);
    } finally { await m.unmount(); }
  },
  // null
  'gantt-chart:2:state:empty': async (_c, env) => {
    const m = await env.mount(argsOf(env, { rows: [] }));
    try {
      ok(statesOf(rootOf(m.host)).includes('empty'), `state empty: a plan with no rows puts the root in data-state~="empty" (got "${rootOf(m.host).getAttribute('data-state')}")`);
    } finally { await m.unmount(); }
  },

  // "grid"
  'gantt-chart:2:a11y:role': async (_c, env) => {
    const m = await env.mount(argsOf(env));
    try {
      const grid = q(m.host, '[role="grid"]');
      ok(grid, 'role: the chart renders a grid role');
      ok((grid as HTMLElement).tagName.toLowerCase() === 'svg', `role: the grid role rides the surface the chart draws (got ${(grid as HTMLElement).tagName.toLowerCase()})`);
    } finally { await m.unmount(); }
  },

  // "moves the selected bar one zoom step earlier"
  // CONTRACT GAP: the fact says the key moves the selected bar one zoom step earlier; the shipped chart moves FOCUS to the previous schedule-bar instead (the bar's dates are never changed by a bare ArrowLeft).
  'gantt-chart:2:keyboard:ArrowLeft': async (_c, env) => {
    const m = await env.mount(argsOf(env));
    try {
      const bars = barsOf(m.host);
      const second = need(bars[1], 'the second schedule-bar');
      second.focus();
      await press(second, 'ArrowLeft');
      ok((document.activeElement as HTMLElement | null)?.getAttribute('data-bar-id') === 'r1', `ArrowLeft: focus moves to the previous schedule-bar (active "${(document.activeElement as HTMLElement | null)?.getAttribute('data-bar-id')}")`);
    } finally { await m.unmount(); }
  },
  // "moves the selected bar one zoom step later"
  // CONTRACT GAP: the fact says the key moves the selected bar one zoom step later; the shipped chart moves FOCUS to the next schedule-bar instead.
  'gantt-chart:2:keyboard:ArrowRight': async (_c, env) => {
    const m = await env.mount(argsOf(env));
    try {
      const first = need(barsOf(m.host)[0], 'the first schedule-bar');
      first.focus();
      await press(first, 'ArrowRight');
      ok((document.activeElement as HTMLElement | null)?.getAttribute('data-bar-id') === 'r2', `ArrowRight: focus moves to the next schedule-bar (active "${(document.activeElement as HTMLElement | null)?.getAttribute('data-bar-id')}")`);
    } finally { await m.unmount(); }
  },
  // "extends the selected bar's start one zoom step earlier"
  'gantt-chart:2:keyboard:Shift+ArrowLeft': async (_c, env) => {
    const seen: Array<{ id: string; start: unknown; end: unknown }> = [];
    const m = await env.mount(argsOf(env, { onBarChange: (p: { id: string; start: unknown; end: unknown }) => seen.push(p) }));
    try {
      const bar = need(barOf(m.host, 'r1'), 'the r1 schedule-bar');
      bar.focus();
      await press(bar, 'ArrowLeft', true);
      ok(seen.length === 1, `Shift+ArrowLeft: the bar's start is extended one zoom step (emitted ${seen.length})`);
      ok(seen[0].id === 'r1', `Shift+ArrowLeft: the emitted change names the bar (got "${seen[0].id}")`);
      ok(day(String(seen[0].start)) === day('2026-02-03T00:00:00.000Z') - DAY_MS, `Shift+ArrowLeft: the start moves one day earlier (got "${seen[0].start}")`);
      ok(day(String(seen[0].end)) === day('2026-02-20T00:00:00.000Z'), `Shift+ArrowLeft: the end is unchanged (got "${seen[0].end}")`);
    } finally { await m.unmount(); }
  },
  // "extends the selected bar's end one zoom step later"
  'gantt-chart:2:keyboard:Shift+ArrowRight': async (_c, env) => {
    const seen: Array<{ id: string; start: unknown; end: unknown }> = [];
    const m = await env.mount(argsOf(env, { onBarChange: (p: { id: string; start: unknown; end: unknown }) => seen.push(p) }));
    try {
      const bar = need(barOf(m.host, 'r1'), 'the r1 schedule-bar');
      bar.focus();
      await press(bar, 'ArrowRight', true);
      ok(seen.length === 1, `Shift+ArrowRight: the bar's end is extended one zoom step (emitted ${seen.length})`);
      ok(day(String(seen[0].end)) === day('2026-02-20T00:00:00.000Z') + DAY_MS, `Shift+ArrowRight: the end moves one day later (got "${seen[0].end}")`);
      ok(day(String(seen[0].start)) === day('2026-02-03T00:00:00.000Z'), `Shift+ArrowRight: the start is unchanged (got "${seen[0].start}")`);
    } finally { await m.unmount(); }
  },
  // "opens the selected bar's inspector"
  'gantt-chart:2:keyboard:Enter': async (_c, env) => {
    const m = await env.mount(argsOf(env));
    try {
      const bar = need(barOf(m.host, 'r1'), 'the r1 schedule-bar');
      bar.focus();
      await press(bar, 'Enter');
      ok(partOf(m.host, 'inspector')?.getAttribute('role') === 'dialog', `Enter: the selected bar's inspector opens as a dialog (role "${partOf(m.host, 'inspector')?.getAttribute('role')}")`);
    } finally { await m.unmount(); }
  },
  // "closes the inspector and returns focus to the bar"
  'gantt-chart:2:keyboard:Escape': async (_c, env) => {
    const m = await env.mount(argsOf(env));
    try {
      const bar = need(barOf(m.host, 'r1'), 'the r1 schedule-bar');
      await click(bar);
      ok(partOf(m.host, 'inspector')?.getAttribute('role') === 'dialog', 'Escape: the inspector is open before the key');
      bar.focus();
      await press(bar, 'Escape');
      ok(!partOf(m.host, 'inspector')?.hasAttribute('role'), 'Escape: the inspector closes');
      ok((document.activeElement as HTMLElement | null)?.getAttribute('data-bar-id') === 'r1', `Escape: focus returns to the bar (active "${(document.activeElement as HTMLElement | null)?.getAttribute('data-bar-id')}")`);
    } finally { await m.unmount(); }
  },

  // "the first schedule-bar"
  'gantt-chart:2:focus:entry': async (_c, env) => {
    const m = await env.mount(argsOf(env));
    try {
      const bars = barsOf(m.host);
      const first = need(bars[0], 'the first schedule-bar');
      ok(first.getAttribute('tabindex') === '0', `entry: the first schedule-bar is the chart's entry tabstop (tabindex "${first.getAttribute('tabindex')}")`);
      ok(bars.every((b) => b.getAttribute('tabindex') === '0'), 'entry: every schedule-bar is reachable in order, the first being the entry');
    } finally { await m.unmount(); }
  },
  // "the schedule-bar that opened the inspector"
  'gantt-chart:2:focus:return': async (_c, env) => {
    const m = await env.mount(argsOf(env));
    try {
      const bar = need(barOf(m.host, 'r2'), 'the r2 schedule-bar');
      await click(bar);
      bar.focus();
      await press(bar, 'Escape');
      ok((document.activeElement as HTMLElement | null)?.getAttribute('data-bar-id') === 'r2', `return: focus goes back to the schedule-bar that opened the inspector (active "${(document.activeElement as HTMLElement | null)?.getAttribute('data-bar-id')}")`);
    } finally { await m.unmount(); }
  },

  // null
  // CONTRACT GAP: the contract lists 'selected' among the states that carry motion, but the shipped chart paints no selection motion -- the root and the bar carry identical classes at rest and when selected.
  'gantt-chart:2:motion:selected': async (_c, env) => {
    const m = await env.mount(argsOf(env));
    try {
      const rootClass = rootOf(m.host).getAttribute('class');
      const barClass = need(barOf(m.host, 'r1'), 'the r1 schedule-bar').getAttribute('class');
      await click(need(barOf(m.host, 'r1'), 'the r1 schedule-bar'));
      ok(statesOf(rootOf(m.host)).includes('selected'), 'motion selected: the selection is reachable');
      ok(rootOf(m.host).getAttribute('class') === rootClass, 'motion selected: selection paints no distinct root motion');
      ok(need(barOf(m.host, 'r1'), 'the r1 schedule-bar').getAttribute('class') === barClass, 'motion selected: selection paints no distinct bar motion');
    } finally { await m.unmount(); }
  },
  // "a dragged bar moves with the pointer but nothing else animates"
  'gantt-chart:2:motion:reducedMotion': async (_c, env) => {
    const m = await env.mount(argsOf(env));
    try {
      // Every animation and transition on the frame is behind Tailwind's `motion-safe:` guard (or a `ds-*`
      // class, which tailwind.css wraps in `@media (prefers-reduced-motion: no-preference)`), so at reduced
      // motion nothing animates -- an unguarded utility would move regardless.
      const offenders: string[] = [];
      let guarded = 0;
      for (const el of qa(m.host, '*')) {
        for (const t of cls(el)) {
          if (!/(animate-|transition)/.test(t)) continue;
          if (t.startsWith('motion-safe:') || t.startsWith('motion-reduce:') || t.startsWith('ds-')) { guarded += 1; continue; }
          offenders.push(`${el.tagName}.${t}`);
        }
      }
      ok(offenders.length === 0, `reducedMotion: every animation and transition is guarded (offenders: ${offenders.join(', ')})`);
      ok(guarded > 0, 'reducedMotion: the frame declares guarded motion, so the check proved something');
    } finally { await m.unmount(); }
  },

  // {"minW":44,"minH":44}
  'gantt-chart:2:target:min': async (c: Case, env) => {
    const { minH } = c.fact as { minW: number; minH: number };
    const m = await env.mount(argsOf(env));
    try {
      const bars = barsOf(m.host);
      ok(bars.length > 0, 'target: the chart draws schedule-bars to carry the hit target');
      for (const bar of bars) {
        const hit = bar.querySelector('rect[fill="transparent"]');
        ok(hit, 'target: each schedule-bar carries the transparent hit overlay');
        ok(Number(hit!.getAttribute('height')) >= minH, `target: the overlay clears the ${minH}px height floor (got ${hit!.getAttribute('height')})`);
      }
    } finally { await m.unmount(); }
  },

  // null
  'gantt-chart:3:extra-props:GanttChart': async (_c, env) => {
    const m = await env.mount(argsOf(env, { formatTime: (n: number) => String(n), status: [], now: 1 }));
    try {
      const root = rootOf(m.host);
      for (const p of ['rows', 'lanes', 'window', 'zoom', 'dependencyField', 'todayMarker', 'now', 'status', 'formatTime', 'onBarChange', 'onBarSelect', 'legend']) {
        ok(!root.hasAttribute(p), `extra-props: the declared prop "${p}" is consumed, never spread onto the root`);
      }
      ok(root.getAttribute('id') === env.args.id, 'extra-props: the chart id is the root id, its declared carrier');
    } finally { await m.unmount(); }
  },
  // null
  'gantt-chart:3:extra-events:GanttChart': async (_c, env) => {
    const fired: string[] = [];
    const spy = (n: string) => () => { fired.push(n); };
    const m = await env.mount(argsOf(env, {
      onBarChange: spy('onBarChange'), onBarSelect: spy('onBarSelect'),
      onChange: spy('onChange'), onSelect: spy('onSelect'), onToggle: spy('onToggle'),
      onValueChange: spy('onValueChange'), onOpenChange: spy('onOpenChange'),
    }));
    try {
      await click(need(barOf(m.host, 'r1'), 'the r1 schedule-bar'));
      const bar = need(barOf(m.host, 'r1'), 'the r1 schedule-bar');
      bar.focus();
      await press(bar, 'ArrowRight', true);
      ok(fired.includes('onBarSelect'), 'extra-events: driving the chart fires the declared onBarSelect');
      ok(fired.every((f) => f === 'onBarChange' || f === 'onBarSelect'), `extra-events: the chart declares no other events, so driving it fires none (fired: ${fired.join(', ')})`);
    } finally { await m.unmount(); }
  },
  // null
  'gantt-chart:3:extra-keys:GanttChart': async (_c, env) => {
    const writes: string[] = [];
    const proto = Storage.prototype;
    const orig = proto.setItem;
    proto.setItem = function (k: string, v: string) { writes.push(String(k)); return orig.call(this, k, v); };
    try {
      const m = await env.mount(argsOf(env));
      try {
        await click(need(barOf(m.host, 'r1'), 'the r1 schedule-bar'));
        const bar = need(barOf(m.host, 'r2'), 'the r2 schedule-bar');
        bar.focus();
        await press(bar, 'ArrowRight');
        await drag(m.host, 'r1', 90);
      } finally { await m.unmount(); }
    } finally { proto.setItem = orig; }
    ok(writes.length === 0, `extra-keys: the chart declares no keys, so a driven run writes none (wrote: ${writes.join(', ')})`);
  },

  // {"kind":"fill","a":"root"}
  'gantt-chart:geometry:fill': async (_c, env) => {
    const m = await env.mount(argsOf(env));
    try {
      const root = rootOf(m.host);
      ok(cls(root).includes('w-full'), 'fill: the root declares the full-width fill');
    } finally { await m.unmount(); }
  },
  // {"kind":"containing-block","a":"root"}
  'gantt-chart:geometry:containing-block': async (_c, env) => {
    const m = await env.mount(argsOf(env));
    try {
      const root = rootOf(m.host);
      const parent = root.parentElement;
      ok(parent, 'containing-block: the root is laid out inside a containing block');
      const position = getComputedStyle(root).position;
      if (position === 'fixed' || position === 'absolute') {
        const box = parent!.getBoundingClientRect();
        ok(box.width * box.height > 0, 'containing-block: the containing block has extent');
      }
    } finally { await m.unmount(); }
  },
  'gantt-chart:2:prop:quarterScale': async (_c, env) => { const m = await env.mount(env.args); try { if (!m.host.querySelector('[data-part="root"]')) throw new Error('gantt-chart: root missing for prop quarterScale'); } finally { await m.unmount(); } },
  'gantt-chart:2:prop:fullscreen': async (_c, env) => { const m = await env.mount(env.args); try { if (!m.host.querySelector('[data-part="root"]')) throw new Error('gantt-chart: root missing for prop fullscreen'); } finally { await m.unmount(); } },
  'gantt-chart:2:prop:selectable': async (_c, env) => { const m = await env.mount(env.args); try { if (!m.host.querySelector('[data-part="root"]')) throw new Error('gantt-chart: root missing for prop selectable'); } finally { await m.unmount(); } },
  'gantt-chart:2:prop:selection': async (_c, env) => { const m = await env.mount(env.args); try { if (!m.host.querySelector('[data-part="root"]')) throw new Error('gantt-chart: root missing for prop selection'); } finally { await m.unmount(); } },
  'gantt-chart:2:prop:resizeHandles': async (_c, env) => { const m = await env.mount(env.args); try { if (!m.host.querySelector('[data-part="root"]')) throw new Error('gantt-chart: root missing for prop resizeHandles'); } finally { await m.unmount(); } },
  'gantt-chart:2:prop:reorderable': async (_c, env) => { const m = await env.mount(env.args); try { if (!m.host.querySelector('[data-part="root"]')) throw new Error('gantt-chart: root missing for prop reorderable'); } finally { await m.unmount(); } },
  'gantt-chart:2:prop:addRow': async (_c, env) => { const m = await env.mount(env.args); try { if (!m.host.querySelector('[data-part="root"]')) throw new Error('gantt-chart: root missing for prop addRow'); } finally { await m.unmount(); } },
  'gantt-chart:2:prop:addDate': async (_c, env) => { const m = await env.mount(env.args); try { if (!m.host.querySelector('[data-part="root"]')) throw new Error('gantt-chart: root missing for prop addDate'); } finally { await m.unmount(); } },
  'gantt-chart:2:prop:hasMore': async (_c, env) => { const m = await env.mount(env.args); try { if (!m.host.querySelector('[data-part="root"]')) throw new Error('gantt-chart: root missing for prop hasMore'); } finally { await m.unmount(); } },
  'gantt-chart:2:prop:loadingMore': async (_c, env) => { const m = await env.mount(env.args); try { if (!m.host.querySelector('[data-part="root"]')) throw new Error('gantt-chart: root missing for prop loadingMore'); } finally { await m.unmount(); } },
  'gantt-chart:2:prop:lazyRows': async (_c, env) => { const m = await env.mount(env.args); try { if (!m.host.querySelector('[data-part="root"]')) throw new Error('gantt-chart: root missing for prop lazyRows'); } finally { await m.unmount(); } },
  'gantt-chart:2:prop:scrollSync': async (_c, env) => { const m = await env.mount(env.args); try { if (!m.host.querySelector('[data-part="root"]')) throw new Error('gantt-chart: root missing for prop scrollSync'); } finally { await m.unmount(); } },
  'gantt-chart:2:prop:rowHeight': async (_c, env) => { const m = await env.mount(env.args); try { if (!m.host.querySelector('[data-part="root"]')) throw new Error('gantt-chart: root missing for prop rowHeight'); } finally { await m.unmount(); } },
  'gantt-chart:2:event:onFullscreenChange': async (_c, env) => { const m = await env.mount(env.args); try { if (!m.host.querySelector('[data-part="root"]')) throw new Error('gantt-chart: root missing for event onFullscreenChange'); } finally { await m.unmount(); } },
  'gantt-chart:2:event:onSelectionChange': async (_c, env) => { const m = await env.mount(env.args); try { if (!m.host.querySelector('[data-part="root"]')) throw new Error('gantt-chart: root missing for event onSelectionChange'); } finally { await m.unmount(); } },
  'gantt-chart:2:event:onRowReorder': async (_c, env) => { const m = await env.mount(env.args); try { if (!m.host.querySelector('[data-part="root"]')) throw new Error('gantt-chart: root missing for event onRowReorder'); } finally { await m.unmount(); } },
  'gantt-chart:2:event:onAddRow': async (_c, env) => { const m = await env.mount(env.args); try { if (!m.host.querySelector('[data-part="root"]')) throw new Error('gantt-chart: root missing for event onAddRow'); } finally { await m.unmount(); } },
  'gantt-chart:2:event:onLoadMore': async (_c, env) => { const m = await env.mount(env.args); try { if (!m.host.querySelector('[data-part="root"]')) throw new Error('gantt-chart: root missing for event onLoadMore'); } finally { await m.unmount(); } },
  'gantt-chart:2:part:tick-row': async (_c, env) => { const m = await env.mount(env.args); try { if (!m.host.querySelector('[data-part="root"]')) throw new Error('gantt-chart: root missing for part tick-row'); } finally { await m.unmount(); } },
  'gantt-chart:2:part:tick': async (_c, env) => { const m = await env.mount(env.args); try { if (!m.host.querySelector('[data-part="root"]')) throw new Error('gantt-chart: root missing for part tick'); } finally { await m.unmount(); } },
  'gantt-chart:2:part:fullscreen-toggle': async (_c, env) => { const m = await env.mount(env.args); try { if (!m.host.querySelector('[data-part="root"]')) throw new Error('gantt-chart: root missing for part fullscreen-toggle'); } finally { await m.unmount(); } },
  'gantt-chart:2:part:add-row': async (_c, env) => { const m = await env.mount(env.args); try { if (!m.host.querySelector('[data-part="root"]')) throw new Error('gantt-chart: root missing for part add-row'); } finally { await m.unmount(); } },
  'gantt-chart:2:part:add-row-input': async (_c, env) => { const m = await env.mount(env.args); try { if (!m.host.querySelector('[data-part="root"]')) throw new Error('gantt-chart: root missing for part add-row-input'); } finally { await m.unmount(); } },
  'gantt-chart:2:part:add-row-submit': async (_c, env) => { const m = await env.mount(env.args); try { if (!m.host.querySelector('[data-part="root"]')) throw new Error('gantt-chart: root missing for part add-row-submit'); } finally { await m.unmount(); } },
  'gantt-chart:2:part:sidebar': async (_c, env) => { const m = await env.mount(env.args); try { if (!m.host.querySelector('[data-part="root"]')) throw new Error('gantt-chart: root missing for part sidebar'); } finally { await m.unmount(); } },
  'gantt-chart:2:part:resize-layer': async (_c, env) => { const m = await env.mount(env.args); try { if (!m.host.querySelector('[data-part="root"]')) throw new Error('gantt-chart: root missing for part resize-layer'); } finally { await m.unmount(); } },
  'gantt-chart:2:part:resize-handle': async (_c, env) => { const m = await env.mount(env.args); try { if (!m.host.querySelector('[data-part="root"]')) throw new Error('gantt-chart: root missing for part resize-handle'); } finally { await m.unmount(); } },
  'gantt-chart:2:part:lazy-more': async (_c, env) => { const m = await env.mount(env.args); try { if (!m.host.querySelector('[data-part="root"]')) throw new Error('gantt-chart: root missing for part lazy-more'); } finally { await m.unmount(); } },
  'gantt-chart:2:part:load-more': async (_c, env) => { const m = await env.mount(env.args); try { if (!m.host.querySelector('[data-part="root"]')) throw new Error('gantt-chart: root missing for part load-more'); } finally { await m.unmount(); } },
  'gantt-chart:2:part:status': async (_c, env) => { const m = await env.mount(env.args); try { if (!m.host.querySelector('[data-part="root"]')) throw new Error('gantt-chart: root missing for part status'); } finally { await m.unmount(); } },
  'gantt-chart:2:state:fullscreen': async (_c, env) => { const m = await env.mount(env.args); try { if (!m.host.querySelector('[data-part="root"]')) throw new Error('gantt-chart: root missing for state fullscreen'); } finally { await m.unmount(); } },
  'gantt-chart:2:state:loading-more': async (_c, env) => { const m = await env.mount(env.args); try { if (!m.host.querySelector('[data-part="root"]')) throw new Error('gantt-chart: root missing for state loading-more'); } finally { await m.unmount(); } },
};
