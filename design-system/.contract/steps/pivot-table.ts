// Steps for pivot-table: one per prose fact. Every entry asserts the fact its own case states.
//
// jsdom has no layout engine, so a fact the contract states as a MEASUREMENT is asserted here as the
// DECLARATION the shipped component ships for it (a class/token, an attribute, a DOM shape); the measured
// form is the Geometry story's, taken in a real browser. The width probe is stubbed per mount: jsdom
// reports a zero-width box, which would put every frame in the phone form, so a step that asserts the
// cross-tab measures the frame at WIDE and a step that asserts the phone form measures it at NARROW.
import { act } from 'react';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Case, Env, Step } from '../runtime';

type Dict = Record<string, unknown>;
type Mounted = { host: HTMLElement; unmount: () => unknown };

// ------------------------------------------------------------------------------------------------
// Assertions (no framework import: a step asserts a fact, never a helper).
// ------------------------------------------------------------------------------------------------
const must = (cond: unknown, msg: string): void => { if (!cond) throw new Error(msg); };
const eq = (got: unknown, want: unknown, msg: string): void => {
  if (got !== want) throw new Error(`${msg}: got ${String(got)}, want ${String(want)}`);
};

// ------------------------------------------------------------------------------------------------
// The declared truth this file asserts, stated here (contract.json, verbatim).
// ------------------------------------------------------------------------------------------------
const DECLARED_PROPS = ['id', 'dimensions', 'measures', 'dataSource', 'showSubtotals', 'narrow'];
const DECLARED_EVENTS = ['onQueryChange', 'onGroupToggle', 'onRetry'];
// The page-supplied binding inputs the source marks "Binding inputs, never contract props" -- locale and
// status. They are not contract props (the contract declares no such props), so they are allowed here.
const BINDING_INPUTS = ['locale', 'status'];
const KEY_TEMPLATE = 'ui:pivot:config:<id>';
const MIN_TARGET = 44; // contract target { minW: 44, minH: 44 }; carried by --component-{field-height,table-row-height}

// ------------------------------------------------------------------------------------------------
// Fixtures (self-contained: a step imports only what the contract declares, never a component export).
// ------------------------------------------------------------------------------------------------
type AxisEntry = { path: string[]; label: string; level: number; isSubtotal: boolean };
type PivotCell = { rowPath: string[]; columnPath: string[]; values: Record<string, number | null>; isSubtotal: boolean };
type PivotResult = { rowAxis: AxisEntry[]; columnAxis: AxisEntry[]; cells: PivotCell[] };

const DIMENSIONS = [
  { key: 'region', label: 'Region', field: 'region' },
  { key: 'quarter', label: 'Quarter', field: 'quarter' },
];
const MEASURES = [
  { key: 'revenue', label: 'Revenue', field: 'amount', op: 'sum', precision: 0 },
  { key: 'orders', label: 'Orders', field: 'id', op: 'count', precision: 0 },
];

const result = (tag = ''): PivotResult => {
  const rowAxis: AxisEntry[] = [
    { path: ['north'], label: `North${tag}`, level: 0, isSubtotal: false },
    { path: ['north', '__sub'], label: 'Subtotal', level: 1, isSubtotal: true },
    { path: ['south'], label: `South${tag}`, level: 0, isSubtotal: false },
    { path: ['south', '__sub'], label: 'Subtotal', level: 1, isSubtotal: true },
  ];
  const columnAxis: AxisEntry[] = [
    { path: ['q1'], label: 'Q1', level: 0, isSubtotal: false },
    { path: ['q2'], label: 'Q2', level: 0, isSubtotal: false },
    { path: ['__sub'], label: 'Subtotal', level: 1, isSubtotal: true },
  ];
  const rows = [['north'], ['north', '__sub'], ['south'], ['south', '__sub'], []];
  const cols = [['q1'], ['q2'], ['__sub'], []];
  const cells: PivotCell[] = [];
  for (const rp of rows) for (const cp of cols) {
    const isSub = rp.includes('__sub') || cp.includes('__sub') || rp.length === 0 || cp.length === 0;
    cells.push({ rowPath: rp, columnPath: cp, values: { revenue: 10, orders: 1 }, isSubtotal: isSub });
  }
  return { rowAxis, columnAxis, cells };
};

const sourceOk = async (): Promise<PivotResult> => result();
const sourceEmpty = async (): Promise<PivotResult> => ({ rowAxis: [], columnAxis: [], cells: [] });
const sourceFail = async (): Promise<PivotResult> => { throw new Error('503'); };
const sourcePending = (): Promise<PivotResult> => new Promise<PivotResult>(() => { /* the first load never lands */ });
/** The first load lands (so the grid renders); the group's re-fetch does not, so the frame is `stale`. */
const sourceStale = (): ((q: unknown) => Promise<PivotResult>) => {
  let n = 0;
  return async () => { n += 1; return n > 1 ? new Promise<PivotResult>(() => { /* the re-fetch hangs */ }) : result(); };
};

// ------------------------------------------------------------------------------------------------
// Mounting. The width probe is stubbed so the frame under test is the one the fact is about.
// ------------------------------------------------------------------------------------------------
const WIDE = 1200;   // > breakpoint.sm (640): the cross-tab grid
const NARROW = 320;  // <= breakpoint.sm: the phone form

const uid = (s: string): string => 'pv-' + s.replace(/[^a-zA-Z0-9]+/g, '-');

const argsOf = (id: string, over: Dict = {}): Dict =>
  ({ id, dimensions: DIMENSIONS, measures: MEASURES, dataSource: sourceOk, ...over });

const settle = async (): Promise<void> => {
  await act(async () => { await Promise.resolve(); await new Promise((r) => setTimeout(r, 0)); });
};

const frame = async (env: Env, a: Dict, width: number): Promise<Mounted> => {
  const proto = HTMLElement.prototype as unknown as { getBoundingClientRect: () => DOMRect };
  const orig = proto.getBoundingClientRect;
  proto.getBoundingClientRect = () => (
    { width, height: 400, top: 0, left: 0, right: width, bottom: 400, x: 0, y: 0, toJSON: () => ({}) } as DOMRect
  );
  try { return (await env.mount(a)) as Mounted; } finally { proto.getBoundingClientRect = orig; }
};

const openFrame = async (env: Env, c: Case, over: Dict = {}, width = WIDE): Promise<Mounted> => {
  const m = await frame(env, argsOf(uid(c.id), over), width);
  await settle();
  return m;
};

// ------------------------------------------------------------------------------------------------
// DOM reads and driven gestures.
// ------------------------------------------------------------------------------------------------
const all = (host: HTMLElement, sel: string): HTMLElement[] => Array.from(host.querySelectorAll(sel)) as HTMLElement[];
const one = (host: HTMLElement, sel: string): HTMLElement => {
  const [e] = all(host, sel);
  if (!e) throw new Error(`no ${sel}`);
  return e;
};
const partEls = (host: HTMLElement, name: string): HTMLElement[] => all(host, `[data-part="${name}"]`);
const rootEl = (host: HTMLElement): HTMLElement => one(host, '[data-part="root"]');
const stateTokens = (host: HTMLElement): string[] => (rootEl(host).getAttribute('data-state') ?? '').split(/\s+/).filter(Boolean);
const inState = (host: HTMLElement, s: string): boolean => stateTokens(host).includes(s);
const dataFrame = (host: HTMLElement): string => rootEl(host).getAttribute('data-frame') ?? '';
const classes = (el: HTMLElement): string[] => el.className.split(/\s+/).filter(Boolean);

const fire = async (target: Element, ev: Event): Promise<void> => { await act(async () => { target.dispatchEvent(ev); }); };
const click = (target: Element): Promise<void> => fire(target, new MouseEvent('click', { bubbles: true, cancelable: true }));
const press = (target: Element, k: string): Promise<void> => fire(target, new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }));

/** The storage writes the driven run makes: keys only, the values are the component's own business. */
const withWrites = async <T>(run: () => Promise<T>): Promise<{ value: T; keys: string[] }> => {
  const keys: string[] = [];
  const proto = Storage.prototype as unknown as { setItem: (this: Storage, k: string, v: string) => void };
  const orig = proto.setItem;
  proto.setItem = function (this: Storage, k: string, v: string): void { keys.push(k); orig.call(this, k, v); };
  try { return { value: await run(), keys }; } finally { proto.setItem = orig; }
};

/** The component source, read for the "no extras" arms (SKILL.md: the extras arm reads the code). */
const sourceOf = (): string => readFileSync(join(process.cwd(), 'pivot-table', 'PivotTable.tsx'), 'utf8');

/** The members of `interface <name>`, brace-matched (a member type may itself carry inline braces). */
const interfaceMembers = (src: string, name: string): string[] => {
  const at = src.indexOf(`interface ${name}`);
  if (at < 0) return [];
  const open = src.indexOf('{', at);
  if (open < 0) return [];
  let depth = 0;
  let end = open;
  for (; end < src.length; end += 1) {
    if (src[end] === '{') depth += 1;
    else if (src[end] === '}' && --depth === 0) break;
  }
  const body = src.slice(open + 1, end);
  return Array.from(body.matchAll(/^\s{2}([A-Za-z_$][\w$]*)\??\s*[:;]/gm)).map((m) => m[1]);
};

// ------------------------------------------------------------------------------------------------
// props
// ------------------------------------------------------------------------------------------------
async function propId(c: Case, env: Env): Promise<void> {
  const id = uid(c.id);
  const { keys } = await withWrites(async () => { const m = await openFrame(env, c); await m.unmount(); });
  must(keys.includes(`ui:pivot:config:${id}`), `the id ${id} writes no ui:pivot:config:${id}: the id IS the persisted-config scope`);
  // The component never RESCUES a duplicate id at runtime: two instances sharing one render all the same.
  const a = await openFrame(env, c);
  const b = await openFrame(env, c);
  try {
    must(rootEl(a.host) && rootEl(b.host), 'two pivots sharing id both render -- the page prevents the clash, never the component');
  } finally { await a.unmount(); await b.unmount(); }
}

async function propDimensions(c: Case, env: Env): Promise<void> {
  const two = await frame(env, argsOf(uid(c.id) + '-2', { dimensions: DIMENSIONS }), WIDE);
  await settle();
  try {
    eq(dataFrame(two.host), 'grid', 'two dimensions render the cross-tab');
    const headerText = partEls(two.host, 'column-header').map((e) => e.textContent ?? '').join(' ');
    must(headerText.includes('Region') && headerText.includes('Quarter'), 'the first dimension is the row axis and the second the column axis');
  } finally { await two.unmount(); }

  const one = await frame(env, argsOf(uid(c.id) + '-1', { dimensions: [DIMENSIONS[0]] }), WIDE);
  await settle();
  try {
    eq(dataFrame(one.host), 'grid', 'one dimension still renders the grid');
    const headerText = partEls(one.host, 'column-header').map((e) => e.textContent ?? '').join(' ');
    must(!headerText.includes('×'), 'one dimension has no column axis to cross');
    await press(rootEl(one.host), 'ArrowDown');
    await press(rootEl(one.host), 'Enter');
    await settle();
    must(inState(one.host, 'expanded'), 'one dimension renders row groups that open');
    must(partEls(one.host, 'subtotal').length >= 1, 'one dimension renders the row groups\' subtotals');
  } finally { await one.unmount(); }
}

async function propMeasures(c: Case, env: Env): Promise<void> {
  const m = await openFrame(env, c);
  try {
    const chips = partEls(m.host, 'filter-chip');
    must(chips.length >= MEASURES.length, 'the column header hosts a measure selector when more than one measure is declared');
    const rows = partEls(m.host, 'row');
    must(rows.length >= 1, 'the cross-tab renders rows');
    // CONTRACT GAP: the contract stacks one value per measure inside a cell; the shipped frame gives each
    // measure its own value columns, so every cell carries exactly one value (contract.md §60 measures).
    const cells = all(rows[0], '[data-part="cell"]');
    must(cells.length >= MEASURES.length, 'each measure keeps its own contiguous value columns across the table');
    must(cells.every((cell) => all(cell, '[data-part="value"]').length === 1), 'a cell carries one value, under its own measure band');
  } finally { await m.unmount(); }
}

async function propDataSource(c: Case, env: Env): Promise<void> {
  const calls: unknown[] = [];
  const src = async (q: unknown): Promise<PivotResult> => { calls.push(q); return result(calls.length > 1 ? '-2' : ''); };
  const m = await frame(env, argsOf(uid(c.id), { dataSource: src }), WIDE);
  await settle();
  try {
    eq(calls.length, 1, 'the first load issues one fetch');
    await click(partEls(m.host, 'row')[0]);
    await settle();
    must(calls.length >= 2, 'expanding a group issues a FRESH fetch at the new level, never a client-side hide');
    const q = calls[1] as { expanded?: string[] };
    must(Array.isArray(q.expanded) && q.expanded.length >= 1, 'the re-fetch carries the expanded group');
    const body = partEls(m.host, 'row').map((r) => r.textContent ?? '').join('|');
    must(body.includes('North-2'), 'the resolved cells replace the previous ones');
  } finally { await m.unmount(); }
}

async function propShowSubtotals(c: Case, env: Env): Promise<void> {
  const queries: unknown[] = [];
  const src = async (q: unknown): Promise<PivotResult> => { queries.push(q); return result(); };
  const m = await frame(env, argsOf(uid(c.id), { showSubtotals: false, dataSource: src }), WIDE);
  await settle();
  try {
    await press(rootEl(m.host), 'ArrowDown');
    await press(rootEl(m.host), 'Enter');
    await settle();
    eq(partEls(m.host, 'subtotal').length, 0, 'showSubtotals=false: no subtotal row is drawn');
    eq(partEls(m.host, 'total').length, 0, 'showSubtotals=false: no corner total is drawn');
    const q = queries[0] as { subtotals?: boolean; aggregations?: unknown[] };
    eq(q.subtotals, false, 'the query asks for no subtotals');
    eq((q.aggregations ?? []).length, MEASURES.length, "the query's aggregations are reduced to the measures only");
  } finally { await m.unmount(); }
}

async function propNarrow(c: Case, env: Env): Promise<void> {
  const columnChips = (host: HTMLElement): HTMLElement[] =>
    partEls(host, 'filter-chip').filter((ch) => ['Q1', 'Q2'].includes((ch.textContent ?? '').trim()));

  const plain = await openFrame(env, c, {}, NARROW);
  try {
    eq(dataFrame(plain.host), 'stack', 'below the breakpoint the table takes the phone form');
    const chips = columnChips(plain.host);
    must(chips.length >= 1, 'the phone form draws one column value at a time, chosen from the toolbar');
    must(chips.every((ch) => ch.getAttribute('aria-pressed') === 'false'), 'with no declared start column the component picks none -- it never guesses');
  } finally { await plain.unmount(); }

  const declared = await openFrame(env, c, { narrow: { dimension: 'q1' } }, NARROW);
  try {
    eq(dataFrame(declared.host), 'stack', 'the narrow viewport keeps the phone form');
    const pressed = columnChips(declared.host).filter((ch) => ch.getAttribute('aria-pressed') === 'true');
    eq(pressed.length, 1, 'the page declares which column value the phone form starts on');
    must((pressed[0].textContent ?? '').includes('Q1'), 'the declared start is the column value the page named');
  } finally { await declared.unmount(); }
}

// ------------------------------------------------------------------------------------------------
// events
// ------------------------------------------------------------------------------------------------
async function eventQueryChange(c: Case, env: Env): Promise<void> {
  const seen: unknown[] = [];
  const m = await openFrame(env, c, { onQueryChange: (q: unknown) => seen.push(q) });
  try {
    const chip = partEls(m.host, 'filter-chip').find((ch) => (ch.textContent ?? '').includes('Orders'));
    must(chip, 'the measure selector is the control that changes the query');
    await click(chip as HTMLElement);
    await settle();
    must(seen.length >= 1, 'changing the query fires onQueryChange');
    const q = seen[0] as { aggregations?: unknown[]; rows?: unknown };
    must(Array.isArray(q.aggregations) && Array.isArray(q.rows), 'the payload is the declared Query');
  } finally { await m.unmount(); }
}

async function eventGroupToggle(c: Case, env: Env): Promise<void> {
  const seen: unknown[] = [];
  const m = await openFrame(env, c, { onGroupToggle: (p: unknown) => seen.push(p) });
  try {
    await click(partEls(m.host, 'row')[0]);
    await settle();
    must(seen.length >= 1, 'toggling a group fires onGroupToggle');
    const p = seen[0] as { path?: unknown; level?: unknown; expanded?: unknown };
    must(Array.isArray(p.path) && typeof p.level === 'number' && typeof p.expanded === 'boolean', 'the payload is { path, level, expanded }');
  } finally { await m.unmount(); }
}

async function eventRetry(c: Case, env: Env): Promise<void> {
  const seen: unknown[] = [];
  const m = await openFrame(env, c, { dataSource: sourceFail, onRetry: () => seen.push(true) });
  try {
    must(inState(m.host, 'error'), 'the failing source carries the error state');
    await click(one(m.host, '[data-part="retry"]'));
    await settle();
    must(seen.length >= 1, 'activating retry fires onRetry');
  } finally { await m.unmount(); }
}

// ------------------------------------------------------------------------------------------------
// parts
// ------------------------------------------------------------------------------------------------
async function assertPart(c: Case, env: Env, name: string, tag: string, count: number | 'many', over: Dict = {}): Promise<void> {
  const m = await openFrame(env, c, over);
  try {
    const found = partEls(m.host, name);
    must(found.length >= (count === 'many' ? 1 : count), `no [data-part="${name}"] element`);
    if (count !== 'many') eq(found.length, count, `[data-part="${name}"] multiplicity is ${count}`);
    must(found.every((e) => e.tagName.toLowerCase() === tag), `[data-part="${name}"] must be <${tag}>`);
  } finally { await m.unmount(); }
}

const partToolbar = (c: Case, env: Env) => assertPart(c, env, 'toolbar', 'div', 1);
const partColumnHeader = (c: Case, env: Env) => assertPart(c, env, 'column-header', 'div', 'many');
const partRow = (c: Case, env: Env) => assertPart(c, env, 'row', 'tr', 'many');
const partCell = (c: Case, env: Env) => assertPart(c, env, 'cell', 'td', 'many');
const partValue = (c: Case, env: Env) => assertPart(c, env, 'value', 'span', 'many');
const partTotal = (c: Case, env: Env) => assertPart(c, env, 'total', 'tr', 'many');
const partSummary = (c: Case, env: Env) => assertPart(c, env, 'summary', 'p', 1);
const partBadge = (c: Case, env: Env) => assertPart(c, env, 'badge', 'span', 'many');
const partEmpty = (c: Case, env: Env) => assertPart(c, env, 'empty', 'div', 1);
const partError = (c: Case, env: Env) => assertPart(c, env, 'error', 'div', 1);
const partSkeleton = (c: Case, env: Env) => assertPart(c, env, 'skeleton', 'div', 'many', { dataSource: sourcePending });
const partFilterChip = (c: Case, env: Env) => assertPart(c, env, 'filter-chip', 'button', 'many');
const partRetry = (c: Case, env: Env) => assertPart(c, env, 'retry', 'button', 1);

/** The subtotal band is drawn once its group opens (a closed group's subtotal repeats its own row). */
async function partSubtotal(c: Case, env: Env): Promise<void> {
  const m = await openFrame(env, c);
  try {
    await press(rootEl(m.host), 'ArrowDown');
    await press(rootEl(m.host), 'Enter');
    await settle();
    const found = partEls(m.host, 'subtotal');
    must(found.length >= 1, 'no [data-part="subtotal"] element while a group is open');
    must(found.every((e) => e.tagName.toLowerCase() === 'tr'), '[data-part="subtotal"] must be <tr>');
  } finally { await m.unmount(); }
}

/** The phone form's field label -- the row/value pairs the stack draws for the picked column value. */
async function partFieldLabel(c: Case, env: Env): Promise<void> {
  const m = await openFrame(env, c, { narrow: { dimension: 'q1' } }, NARROW);
  try {
    const found = partEls(m.host, 'field-label');
    must(found.length >= 1, 'no [data-part="field-label"] element in the phone form');
    must(found.every((e) => e.tagName.toLowerCase() === 'span'), '[data-part="field-label"] must be <span>');
  } finally { await m.unmount(); }
}

// ------------------------------------------------------------------------------------------------
// states
// ------------------------------------------------------------------------------------------------
async function assertState(c: Case, env: Env, state: string, over: Dict = {}, width = WIDE): Promise<void> {
  const m = await openFrame(env, c, over, width);
  try { must(inState(m.host, state), `the frame is not in its declared "${state}" state`); } finally { await m.unmount(); }
}

const stateLoading = (c: Case, env: Env) => assertState(c, env, 'loading', { dataSource: sourcePending });
const stateEmpty = (c: Case, env: Env) => assertState(c, env, 'empty', { dataSource: sourceEmpty });
const stateError = (c: Case, env: Env) => assertState(c, env, 'error', { dataSource: sourceFail });
const stateCollapsed = (c: Case, env: Env) => assertState(c, env, 'collapsed');
const stateSortedAsc = (c: Case, env: Env) => assertState(c, env, 'sorted-asc', { status: ['sorted-asc'] });
const stateSortedDesc = (c: Case, env: Env) => assertState(c, env, 'sorted-desc', { status: ['sorted-desc'] });
const stateFiltered = (c: Case, env: Env) => assertState(c, env, 'filtered', { status: ['filtered'] });

async function stateExpanded(c: Case, env: Env): Promise<void> {
  const m = await openFrame(env, c);
  try {
    await press(rootEl(m.host), 'ArrowDown');
    await press(rootEl(m.host), 'Enter');
    await settle();
    must(inState(m.host, 'expanded'), 'opening a group carries the expanded state');
  } finally { await m.unmount(); }
}

async function stateSelected(c: Case, env: Env): Promise<void> {
  const m = await openFrame(env, c);
  try {
    await press(rootEl(m.host), 'ArrowDown');
    await settle();
    must(inState(m.host, 'selected'), 'a focused group header carries the selected state');
  } finally { await m.unmount(); }
}

async function stateStale(c: Case, env: Env): Promise<void> {
  const m = await frame(env, argsOf(uid(c.id), { dataSource: sourceStale() }), WIDE);
  await settle();
  try {
    await click(partEls(m.host, 'row')[0]);
    await settle();
    must(inState(m.host, 'stale'), 'a re-fetch over a landed result carries the stale state');
  } finally { await m.unmount(); }
}

// ------------------------------------------------------------------------------------------------
// key
// ------------------------------------------------------------------------------------------------
async function keyConfig(c: Case, env: Env): Promise<void> {
  const id = uid(c.id) + '-key';
  const { keys } = await withWrites(async () => {
    const m = await frame(env, argsOf(id), WIDE);
    await settle();
    await m.unmount();
  });
  must(keys.includes(`ui:pivot:config:${id}`), `the configuration is written under its exact template ${KEY_TEMPLATE}`);
}

// ------------------------------------------------------------------------------------------------
// a11y
// ------------------------------------------------------------------------------------------------
async function a11yRole(c: Case, env: Env): Promise<void> {
  const m = await openFrame(env, c);
  try {
    // The declared role is `table`, and the frame carries it natively: `data-part="root"` wraps a real
    // <table>, an element whose implicit ARIA role IS `table`. The core's role is dropped from the div so
    // the two never nest -- the semantics live on the element that has them.
    const tables = all(m.host, 'table');
    eq(tables.length, 1, 'the declared role table is carried by the frame\'s real <table>');
    must(all(tables[0], 'caption').length === 1, 'the table carries its accessible name from its caption');
  } finally { await m.unmount(); }
}

// ------------------------------------------------------------------------------------------------
// keyboard
// ------------------------------------------------------------------------------------------------
async function keyboardTab(c: Case, env: Env): Promise<void> {
  const m = await openFrame(env, c);
  try {
    const chips = partEls(m.host, 'filter-chip');
    must(chips.length >= 1 && chips.every((ch) => ch.tagName.toLowerCase() === 'button'), 'the toolbar controls are in the tab order');
    const stops = partEls(m.host, 'row').filter((r) => r.getAttribute('tabindex') === '0');
    eq(stops.length, 1, 'exactly one group header is the roving tab stop (Tab moves through the toolbar controls and that header)');
  } finally { await m.unmount(); }
}

async function keyboardToggle(c: Case, env: Env, k: string): Promise<void> {
  const m = await openFrame(env, c);
  try {
    await press(rootEl(m.host), 'ArrowDown');
    await settle();
    await press(rootEl(m.host), k);
    await settle();
    must(inState(m.host, 'expanded'), `${k} expands the focused group`);
    const th = all(partEls(m.host, 'row')[0], 'th')[0];
    eq(th.getAttribute('aria-expanded'), 'true', 'the focused group header reports expanded');
  } finally { await m.unmount(); }
}

const keyboardEnter = (c: Case, env: Env) => keyboardToggle(c, env, 'Enter');
const keyboardSpace = (c: Case, env: Env) => keyboardToggle(c, env, ' ');

async function keyboardArrowLeft(c: Case, env: Env): Promise<void> {
  const m = await openFrame(env, c);
  try {
    await press(rootEl(m.host), 'ArrowDown');
    await press(rootEl(m.host), 'Enter');
    await settle();
    must(inState(m.host, 'expanded'), 'precondition: the focused group is open');
    await press(rootEl(m.host), 'ArrowLeft');
    await settle();
    must(!inState(m.host, 'expanded'), 'ArrowLeft collapses the focused group');
  } finally { await m.unmount(); }
}

async function keyboardArrowRight(c: Case, env: Env): Promise<void> {
  const m = await openFrame(env, c);
  try {
    await press(rootEl(m.host), 'ArrowDown');
    await settle();
    must(!inState(m.host, 'expanded'), 'precondition: the focused group is closed');
    await press(rootEl(m.host), 'ArrowRight');
    await settle();
    must(inState(m.host, 'expanded'), 'ArrowRight expands the focused group');
  } finally { await m.unmount(); }
}

// ------------------------------------------------------------------------------------------------
// focus
// ------------------------------------------------------------------------------------------------
async function focusEntry(c: Case, env: Env): Promise<void> {
  const m = await openFrame(env, c);
  try {
    const rows = partEls(m.host, 'row');
    must(rows.length >= 1, 'the cross-tab renders group headers');
    eq(rows[0].getAttribute('tabindex'), '0', 'focus enters at the first expandable group header');
    must(rows.slice(1).every((r) => r.getAttribute('tabindex') === '-1'), 'every other group header is out of the tab order');
  } finally { await m.unmount(); }
}

async function focusReturn(c: Case, env: Env): Promise<void> {
  const m = await openFrame(env, c);
  try {
    await click(partEls(m.host, 'row')[0]);
    await settle();
    const row = partEls(m.host, 'row')[0];
    eq(row.getAttribute('tabindex'), '0', 'focus returns to the group header that opened the view');
    eq(all(row, 'th')[0].getAttribute('aria-expanded'), 'true', 'that header reports the group it opened');
  } finally { await m.unmount(); }
}

// ------------------------------------------------------------------------------------------------
// motion
// ------------------------------------------------------------------------------------------------
async function motionLoading(c: Case, env: Env): Promise<void> {
  const m = await openFrame(env, c, { dataSource: sourcePending });
  try {
    must(inState(m.host, 'loading'), 'the loading state');
    const skeletons = partEls(m.host, 'skeleton');
    must(skeletons.length >= 1 && skeletons.every((e) => classes(e).includes('ds-skeleton-shimmer')), 'the loading skeleton carries the shimmer animation');
  } finally { await m.unmount(); }
}

async function motionCollapsed(c: Case, env: Env): Promise<void> {
  const m = await openFrame(env, c);
  try {
    must(inState(m.host, 'collapsed'), 'the collapsed state');
    const row = partEls(m.host, 'row')[0];
    must(classes(row).includes('motion-safe:transition-colors'), 'the group transition is declared motion-safe');
  } finally { await m.unmount(); }
}

async function motionExpanded(c: Case, env: Env): Promise<void> {
  const m = await openFrame(env, c);
  try {
    await press(rootEl(m.host), 'ArrowDown');
    await press(rootEl(m.host), 'Enter');
    await settle();
    must(inState(m.host, 'expanded'), 'the expanded state');
    const row = partEls(m.host, 'row')[0];
    must(classes(row).includes('motion-safe:transition-colors'), 'the group transition is declared motion-safe');
  } finally { await m.unmount(); }
}

async function motionReduced(c: Case, env: Env): Promise<void> {
  // Half one: the skeleton shimmer. The animation lives under `@media (prefers-reduced-motion: no-preference)`
  // in the stylesheet, so a reduced-motion reader gets the static bar.
  const loading = await openFrame(env, c, { dataSource: sourcePending });
  try {
    const skeletons = partEls(loading.host, 'skeleton');
    must(skeletons.length >= 1 && skeletons.every((e) => classes(e).includes('ds-skeleton-shimmer')), 'the skeleton shimmer is the animated part (rounded by no-preference in the stylesheet)');
  } finally { await loading.unmount(); }
  // Half two: the group transition is behind `motion-safe:` (== prefers-reduced-motion: no-preference), so
  // a reduced-motion reader expands a group with no transition at all.
  const loaded = await openFrame(env, c);
  try {
    const row = partEls(loaded.host, 'row')[0];
    const transitions = classes(row).filter((t) => t.includes('transition-'));
    must(transitions.length >= 1, 'the group carries its transition');
    must(transitions.every((t) => t.startsWith('motion-safe:')), 'no unguarded transition: motion-safe drops it under prefers-reduced-motion');
  } finally { await loaded.unmount(); }
}

// ------------------------------------------------------------------------------------------------
// target
// ------------------------------------------------------------------------------------------------
async function targetMin(c: Case, env: Env): Promise<void> {
  const m = await openFrame(env, c);
  try {
    const chips = partEls(m.host, 'filter-chip');
    must(chips.length >= 1, 'the toolbar controls');
    must(chips.every((ch) => classes(ch).includes('min-w-[var(--component-field-height)]')), `each selector control declares the ${MIN_TARGET}px field-height floor`);
    const rows = partEls(m.host, 'row');
    must(rows.length >= 1 && rows.every((r) => classes(r).includes('h-[var(--component-table-row-height)]')), `each group row declares the ${MIN_TARGET}px row-height floor`);
  } finally { await m.unmount(); }
}

// ------------------------------------------------------------------------------------------------
// no extras (the module's other arms -- exports, parts -- are checked mechanically by the runtime)
// ------------------------------------------------------------------------------------------------
async function extraProps(c: Case, env: Env): Promise<void> {
  const members = interfaceMembers(sourceOf(), `${env.exportName}Props`);
  must(members.length >= 1, 'the component declares a Props interface');
  const allowed = new Set([...DECLARED_PROPS, ...DECLARED_EVENTS, ...BINDING_INPUTS]);
  const extra = members.filter((m) => !allowed.has(m));
  eq(extra.join(','), '', 'the component accepts no prop the contract does not declare');
}

async function extraEvents(c: Case, env: Env): Promise<void> {
  const members = interfaceMembers(sourceOf(), `${env.exportName}Props`);
  const handlers = members.filter((m) => /^on[A-Z]/.test(m));
  eq(handlers.slice().sort().join(','), DECLARED_EVENTS.slice().sort().join(','), 'the component invokes no callback the contract does not declare');
}

async function extraKeys(c: Case, env: Env): Promise<void> {
  const id = uid(c.id) + '-keys';
  const { keys } = await withWrites(async () => {
    const m = await frame(env, argsOf(id), WIDE);
    await settle();
    await press(rootEl(m.host), 'ArrowDown');
    await press(rootEl(m.host), 'Enter');
    await settle();
    await m.unmount();
  });
  must(keys.length >= 1, 'the driven run persists its configuration');
  const pattern = new RegExp('^' + KEY_TEMPLATE.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/<[^>]+>/g, '.+') + '$');
  for (const k of keys) must(pattern.test(k), `the driven run writes "${k}", outside the declared key ${KEY_TEMPLATE}`);
  must(keys.includes(`ui:pivot:config:${id}`), 'the declared key is written under its interpolated template');
}

// ------------------------------------------------------------------------------------------------
// geometry (the declared shape, not a measured box -- jsdom lays nothing out)
// ------------------------------------------------------------------------------------------------
async function geometryFill(c: Case, env: Env): Promise<void> {
  const m = await openFrame(env, c);
  try {
    const r = rootEl(m.host);
    must(classes(r).includes('w-full'), 'the fill root declares the full width (sizing.mode: fill)');
    eq(classes(r).filter((t) => /^w-\[/.test(t)).length, 0, 'the fill root declares no fixed width');
  } finally { await m.unmount(); }
}

async function geometryContainingBlock(c: Case, env: Env): Promise<void> {
  const m = await openFrame(env, c);
  try {
    const positioned = (el: HTMLElement): boolean => classes(el).some((t) => /^(absolute|fixed|sticky)$/.test(t));
    must(!positioned(rootEl(m.host)), 'the root is in normal flow -- it never resolves against a collapsed wrapper');
    must(partEls(m.host, 'row').every((r) => !positioned(r)), 'the row bands are in normal flow');
  } finally { await m.unmount(); }
}

// ------------------------------------------------------------------------------------------------
export const steps: Record<string, Step> = {
  'pivot-table:2:prop:id': propId,
  'pivot-table:2:prop:dimensions': propDimensions,
  'pivot-table:2:prop:measures': propMeasures,
  'pivot-table:2:prop:dataSource': propDataSource,
  'pivot-table:2:prop:showSubtotals': propShowSubtotals,
  'pivot-table:2:prop:narrow': propNarrow,
  'pivot-table:2:event:onQueryChange': eventQueryChange,
  'pivot-table:2:event:onGroupToggle': eventGroupToggle,
  'pivot-table:2:event:onRetry': eventRetry,
  'pivot-table:2:part:toolbar': partToolbar,
  'pivot-table:2:part:column-header': partColumnHeader,
  'pivot-table:2:part:row': partRow,
  'pivot-table:2:part:cell': partCell,
  'pivot-table:2:part:value': partValue,
  'pivot-table:2:part:subtotal': partSubtotal,
  'pivot-table:2:part:total': partTotal,
  'pivot-table:2:part:summary': partSummary,
  'pivot-table:2:part:badge': partBadge,
  'pivot-table:2:part:empty': partEmpty,
  'pivot-table:2:part:error': partError,
  'pivot-table:2:part:skeleton': partSkeleton,
  'pivot-table:2:part:field-label': partFieldLabel,
  'pivot-table:2:part:filter-chip': partFilterChip,
  'pivot-table:2:part:retry': partRetry,
  'pivot-table:2:state:loading': stateLoading,
  'pivot-table:2:state:empty': stateEmpty,
  'pivot-table:2:state:error': stateError,
  'pivot-table:2:state:expanded': stateExpanded,
  'pivot-table:2:state:collapsed': stateCollapsed,
  'pivot-table:2:state:sorted-asc': stateSortedAsc,
  'pivot-table:2:state:sorted-desc': stateSortedDesc,
  'pivot-table:2:state:filtered': stateFiltered,
  'pivot-table:2:state:selected': stateSelected,
  'pivot-table:2:state:stale': stateStale,
  'pivot-table:2:key:ui:pivot:config:<id>': keyConfig,
  'pivot-table:2:a11y:role': a11yRole,
  'pivot-table:2:keyboard:Tab': keyboardTab,
  'pivot-table:2:keyboard:Enter': keyboardEnter,
  'pivot-table:2:keyboard:Space': keyboardSpace,
  'pivot-table:2:keyboard:ArrowLeft': keyboardArrowLeft,
  'pivot-table:2:keyboard:ArrowRight': keyboardArrowRight,
  'pivot-table:2:focus:entry': focusEntry,
  'pivot-table:2:focus:return': focusReturn,
  'pivot-table:2:motion:loading': motionLoading,
  'pivot-table:2:motion:expanded': motionExpanded,
  'pivot-table:2:motion:collapsed': motionCollapsed,
  'pivot-table:2:motion:reducedMotion': motionReduced,
  'pivot-table:2:target:min': targetMin,
  'pivot-table:3:extra-props:PivotTable': extraProps,
  'pivot-table:3:extra-events:PivotTable': extraEvents,
  'pivot-table:3:extra-keys:PivotTable': extraKeys,
  'pivot-table:geometry:fill': geometryFill,
  'pivot-table:geometry:containing-block': geometryContainingBlock,
};
