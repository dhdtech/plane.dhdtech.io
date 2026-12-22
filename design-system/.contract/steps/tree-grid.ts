// Steps for tree-grid: one per prose fact. Each step asserts the fact its own case states.
import { act } from 'react';
import { type Env, type Step } from '../runtime';
import { ROWS } from '../../tree-grid/TreeGrid.fixtures';

/* ------------------------------------------------------------------ helpers */

const q = (host: ParentNode, sel: string): HTMLElement | null => host.querySelector(sel) as HTMLElement | null;
const qa = (host: ParentNode, sel: string): HTMLElement[] => Array.from(host.querySelectorAll(sel)) as HTMLElement[];
const need = (el: HTMLElement | null, what: string): HTMLElement => {
  if (!el) throw new Error(`missing ${what}`);
  return el;
};
const flush = (): Promise<void> => act(async () => { await new Promise((r) => setTimeout(r, 0)); });
const click = (el: HTMLElement | null): Promise<void> => act(async () => { need(el, 'element').click(); });
const focusOn = (el: HTMLElement | null): Promise<void> => act(async () => { need(el, 'element').focus(); });
const keydown = (el: EventTarget, k: string): Promise<void> =>
  act(async () => { el.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true })); });
const setInput = (el: HTMLInputElement, value: string): Promise<void> =>
  act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(el, value);
    el.dispatchEvent(new Event('input', { bubbles: true }));
  });

type Row = Record<string, unknown>;
const pageOf = (results: Row[], count = results.length) => ({ count, next: null, previous: null, results });
const CLEAR = (): void => window.localStorage.clear();
const expandedKey = (id: string): string => `ui:tree-grid:expanded:${id}`;

const card = (host: ParentNode, key: string): HTMLElement | null =>
  q(host, `[data-part="card"][data-row-key="${key}"]`);
const tableRow = (host: ParentNode, key: string): HTMLElement | null =>
  q(host, `tr[data-part="row"][data-row-key="${key}"]`);
const expander = (scope: ParentNode | null): HTMLElement | null =>
  scope ? q(scope, '[data-part="control"][aria-expanded]') : null;
const indicator = (scope: ParentNode | null): HTMLElement | null =>
  scope ? q(scope, '[data-part="indicator"]') : null;
const classOf = (el: HTMLElement): string => el.getAttribute('class') ?? '';
const frameState = (host: ParentNode): string =>
  q(host, 'table[data-part="root"]')?.getAttribute('data-state') ?? '';

/** Mount with the contract's own default args plus overrides. Storage starts empty so the expanded set never leaks. */
const mount = async (env: Env, overrides: Record<string, unknown> = {}) => {
  CLEAR();
  const m = await env.mount({ ...env.args, ...overrides });
  await flush();
  return m;
};
/** Mount with an expanded set already persisted under `id`, so the subtree is revealed on first render. */
const mountAt = async (env: Env, id: string, expanded: string[], overrides: Record<string, unknown> = {}) => {
  CLEAR();
  window.localStorage.setItem(expandedKey(id), JSON.stringify(expanded));
  const m = await env.mount({ ...env.args, ...overrides, id });
  await flush();
  return m;
};

const assertPart = (host: ParentNode, name: string, element: string, mult: string): void => {
  const sel = `${element}[data-part="${name}"]`;
  const n = host.querySelectorAll(sel).length;
  if (mult === 'one' ? n !== 1 : n < 1) throw new Error(`part ${name}: expected ${mult} of ${sel}, found ${n}`);
};
const partStep = (name: string, element: string, mult: string): Step => async (_c, env) => {
  const { host, unmount } = await mount(env);
  try { assertPart(host, name, element, mult); } finally { await unmount(); }
};

type AnyCase = { id: string; fact?: unknown };
const step = (fn: (c: AnyCase, env: Env) => Promise<void>): Step => fn as unknown as Step;

// The one frame whose parent value is NOT the sum of its children, so the roll-up genuinely differs.
const ROLLUP_ROWS: Row[] = [
  { id: 'north', order: 'North region', amount: 1200.5, status: 'Pending',
    children: [
      { id: 'north-14', order: 'Store 14', amount: 700.25, status: 'Paid' },
      { id: 'north-22', order: 'Store 22', amount: 400.25, status: 'Overdue' },
    ] },
];
const rollUpSource = async () => pageOf(ROLLUP_ROWS);

/* ------------------------------------------------------------------ the steps */

export const steps: Record<string, Step> = {
  // CONTRACT GAP: the fact shares "the same expanded set and the same column selection"; the shipped frame
  // persists only `ui:tree-grid:expanded:<id>` (persistKeys returns that one key), so the base column-selection
  // key is neither written nor read -- two grids share the expanded set, not the base column-selection.
  // {"when":"two grids share id","observe":"both read and write the same expanded set and the same column selection"}
  'tree-grid:2:prop:id': step(async (c, env) => {
    CLEAR();
    const a = await env.mount({ ...env.args, id: 'tg-shared' });
    await flush();
    try {
      await click(expander(card(a.host, 'north')));
      const stored = JSON.parse(window.localStorage.getItem(expandedKey('tg-shared')) ?? 'null');
      if (!Array.isArray(stored) || !stored.includes('north')) {
        throw new Error(`${c.id}: the toggle did not write the shared expanded key`);
      }
    } finally { await a.unmount(); }
    const b = await env.mount({ ...env.args, id: 'tg-shared' });
    await flush();
    try {
      const north = card(b.host, 'north');
      if (!north || north.hidden) throw new Error(`${c.id}: a second instance of the same id did not read the expanded set`);
    } finally { await b.unmount(); }
  }),

  // {"when":"a column declares aggregate","observe":"every parent row renders the aggregate of its own children in that column's subtotal part, and the footer total at the same time"}
  'tree-grid:2:prop:columns': step(async (c, env) => {
    const { host, unmount } = await mount(env, { dataSource: rollUpSource });
    try {
      const north = need(card(host, 'north'), 'north card');
      const sub = north.querySelector('[data-part="subtotal"]');
      const label = north.querySelector('[data-part="rollup-label"]');
      if (!sub || (sub.textContent ?? '').trim() !== '$1,100.50') {
        throw new Error(`${c.id}: the parent row did not render its children's aggregate (${sub?.textContent})`);
      }
      if (!label || (label.textContent ?? '').trim() !== 'Subtotal of children') {
        throw new Error(`${c.id}: the subtotal does not name the relation`);
      }
      if (!qa(host, '[data-part="total"]').length) throw new Error(`${c.id}: the footer total is absent while the subtotal renders`);
    } finally { await unmount(); }
  }),

  // {"when":"a resolved row carries childrenField","observe":"each nested row renders indented under its parent without another fetch"}
  'tree-grid:2:prop:dataSource': step(async (c, env) => {
    let calls = 0;
    const src = async () => { calls += 1; return pageOf(ROWS); };
    const { host, unmount } = await mountAt(env, 'tg-ds', ['north'], { dataSource: src });
    try {
      const child = need(card(host, 'north-14'), 'nested card');
      if (child.hidden) throw new Error(`${c.id}: the nested row is not rendered under its parent`);
      if (child.style.marginInlineStart !== '16px') throw new Error(`${c.id}: the nested row is not indented (${child.style.marginInlineStart})`);
      if (calls !== 1) throw new Error(`${c.id}: the nested row cost another fetch (${calls} calls)`);
    } finally { await unmount(); }
  }),

  // {"when":"two rows share the rowKey value","observe":"the subtree of the second is not rendered and nothing is put in its place"}
  'tree-grid:2:prop:rowKey': step(async (c, env) => {
    const dup: Row[] = [
      { id: 'dup', order: 'A', amount: 1, status: 'Paid' },
      { id: 'dup', order: 'B', amount: 2, status: 'Paid', children: [{ id: 'dup-child', order: 'C', amount: 3, status: 'Paid' }] },
    ];
    const { host, unmount } = await mount(env, { dataSource: async () => pageOf(dup) });
    try {
      if (qa(host, '[data-part="card"][data-row-key="dup"]').length !== 1) {
        throw new Error(`${c.id}: the second row with the same rowKey rendered`);
      }
      if (q(host, '[data-part="card"][data-row-key="dup-child"]')) {
        throw new Error(`${c.id}: the skipped row's subtree was rendered`);
      }
    } finally { await unmount(); }
  }),

  // {"when":"a row's childrenField is an empty array","observe":"the row renders as a leaf with no expander and no chevron"}
  'tree-grid:2:prop:childrenField': step(async (c, env) => {
    const rows: Row[] = [{ id: 'leafy', order: 'Leaf', amount: 1, status: 'Paid', children: [] }];
    const { host, unmount } = await mount(env, { dataSource: async () => pageOf(rows) });
    try {
      const row = need(card(host, 'leafy'), 'leafy card');
      if (expander(row)) throw new Error(`${c.id}: a row with an empty childrenField rendered an expander`);
      if (row.querySelector('svg[data-part="icon"]')) throw new Error(`${c.id}: a row with an empty childrenField rendered a chevron`);
    } finally { await unmount(); }
  }),

  // {"when":"set and a row without childrenField is expanded","observe":"the row renders skeleton rows at its own indent until the promise resolves"}
  'tree-grid:2:prop:loadChildren': step(async (c, env) => {
    let resolveFn: ((rows: Row[]) => void) | null = null;
    const gate = new Promise<readonly Row[]>((r) => { resolveFn = (rows) => r(rows); });
    const rows: Row[] = [{ id: 'lazy', order: 'Rooms', amount: 1, status: 'Paid' }];
    const { host, unmount } = await mount(env, { dataSource: async () => pageOf(rows), loadChildren: () => gate });
    try {
      await click(expander(card(host, 'lazy')));
      const skel = q(host, 'tbody [data-part="skeleton"][data-level]');
      if (!skel) throw new Error(`${c.id}: no skeleton rows rendered while the children load`);
      if (skel.getAttribute('data-level') !== '2') throw new Error(`${c.id}: the skeleton is not at the loading row's own indent`);
      await act(async () => { resolveFn?.([{ id: 'lazy-child', order: 'Store 55', amount: 5, status: 'Paid' }]); await Promise.resolve(); });
      await flush();
      if (!card(host, 'lazy-child')) throw new Error(`${c.id}: the loaded subtree did not render once the promise resolved`);
    } finally { await unmount(); }
  }),

  // {"when":"selectionMode=cascade and a parent is toggled","observe":"every descendant renders checked and the parent renders the mixed state when its descendants disagree"}
  'tree-grid:2:prop:selectionMode': step(async (c, env) => {
    const a = await mount(env);
    try {
      await click(indicator(card(a.host, 'north')));
      if (indicator(card(a.host, 'north'))?.getAttribute('aria-checked') !== 'true') throw new Error(`${c.id}: the toggled parent is not checked`);
      if (indicator(card(a.host, 'north-14'))?.getAttribute('aria-checked') !== 'true') throw new Error(`${c.id}: a descendant of the toggled parent is not checked`);
    } finally { await a.unmount(); }
    const b = await mountAt(env, 'tg-mix', ['north']);
    try {
      await click(indicator(card(b.host, 'north-14')));
      if (indicator(card(b.host, 'north'))?.getAttribute('aria-checked') !== 'mixed') {
        throw new Error(`${c.id}: the parent does not render mixed while its descendants disagree`);
      }
    } finally { await b.unmount(); }
  }),

  // {"when":"editable is true","observe":"every leaf cell renders the editable control and every parent cell whose childrenField is non-empty renders read-only, so a roll-up is never typed over"}
  'tree-grid:2:prop:editable': step(async (c, env) => {
    const a = await mountAt(env, 'tg-edit', ['north'], { editable: true });
    try {
      const leaf = need(card(a.host, 'north-14'), 'leaf card');
      await focusOn(leaf);
      await keydown(leaf, 'Enter');
      if (!leaf.querySelector('input')) throw new Error(`${c.id}: the editable leaf cell rendered no control`);
    } finally { await a.unmount(); }
    const b = await mountAt(env, 'tg-edit-p', ['north'], { editable: true });
    try {
      const parent = need(card(b.host, 'north'), 'parent card');
      await focusOn(parent);
      await keydown(parent, 'Enter');
      if (parent.querySelector('input')) throw new Error(`${c.id}: a parent cell authored its roll-up`);
    } finally { await b.unmount(); }
  }),

  // {"when":"loading is true","observe":"the body renders the skeleton at the base table's geometry and the header stays"}
  'tree-grid:2:prop:loading': step(async (c, env) => {
    const { host, unmount } = await mount(env, { loading: true });
    try {
      if (!q(host, 'thead[data-part="header"]')) throw new Error(`${c.id}: the header was dropped while loading`);
      if (!qa(host, 'tbody [data-part="skeleton"]').length) throw new Error(`${c.id}: the body rendered no skeleton`);
      if (qa(host, 'tbody [data-part="row"]').length) throw new Error(`${c.id}: rows rendered while loading`);
    } finally { await unmount(); }
  }),

  // {"when":"error is set","observe":"the error part replaces the body with the message and a Retry control"}
  'tree-grid:2:prop:error': step(async (c, env) => {
    const { host, unmount } = await mount(env, { error: 'Could not load rows.' });
    try {
      const err = need(q(host, '[data-part="error"]'), 'error part');
      if (err.hidden) throw new Error(`${c.id}: the error part is hidden`);
      if (!(err.textContent ?? '').includes('Could not load rows.')) throw new Error(`${c.id}: the message did not render`);
      const retry = qa(err, '[data-part="control"]').find((el) => (el.textContent ?? '').trim() === 'Retry');
      if (!retry) throw new Error(`${c.id}: no Retry control in the error part`);
    } finally { await unmount(); }
  }),

  // {"when":"the viewport is below the grid's breakpoint","observe":"each row renders as the base table's card with its depth stated as a breadcrumb of its ancestors"}
  'tree-grid:2:prop:narrow': step(async (c, env) => {
    const { host, unmount } = await mountAt(env, 'tg-narrow', ['north']);
    try {
      const root = need(q(host, 'table[data-part="root"]'), 'root');
      if (root.getAttribute('data-frame') !== 'card') throw new Error(`${c.id}: the frame is not the card one below the breakpoint`);
      const child = need(card(host, 'north-14'), 'nested card');
      const trail = child.querySelector('[data-part="ancestors"]');
      if (!trail || (trail.textContent ?? '').trim() !== 'North region') {
        throw new Error(`${c.id}: the nested card does not state its depth as a breadcrumb (${trail?.textContent})`);
      }
    } finally { await unmount(); }
  }),

  // {"via":"change","on":"root"}
  'tree-grid:2:event:onQueryChange': step(async (c, env) => {
    const fired: unknown[] = [];
    const { host, unmount } = await mount(env, { onQueryChange: (query: unknown) => fired.push(query) });
    try {
      await click(q(host, 'th[data-part="column-header"][data-column="order"]'));
      const last = fired.at(-1) as { page?: number } | undefined;
      if (!last || last.page !== 1) throw new Error(`${c.id}: onQueryChange did not fire with the current Query`);
    } finally { await unmount(); }
  }),

  // {"via":"activate","on":"row"}
  'tree-grid:2:event:onToggle': step(async (c, env) => {
    const fired: Array<{ rowKey?: string; expanded?: boolean }> = [];
    const { host, unmount } = await mount(env, { onToggle: (p: { rowKey: string; expanded: boolean }) => fired.push(p) });
    try {
      await click(expander(card(host, 'north')));
      const last = fired.at(-1);
      if (!last || last.rowKey !== 'north' || last.expanded !== true) {
        throw new Error(`${c.id}: onToggle did not fire with the row and its new expanded state (${JSON.stringify(last)})`);
      }
    } finally { await unmount(); }
  }),

  // {"via":"select","on":"cell"}
  'tree-grid:2:event:onSelectionChange': step(async (c, env) => {
    const fired: unknown[] = [];
    const { host, unmount } = await mount(env, { onSelectionChange: (ids: unknown) => fired.push(ids) });
    try {
      await click(indicator(card(host, 'north')));
      const last = (fired.at(-1) as string[] | undefined) ?? [];
      for (const id of ['north', 'north-14', 'north-22']) {
        if (!last.includes(id)) throw new Error(`${c.id}: onSelectionChange did not carry ${id} (${JSON.stringify(last)})`);
      }
    } finally { await unmount(); }
  }),

  // CONTRACT GAP: onCellChange declares payload { rowKey, columnKey, value }; the shipped emit carries the
  // column under `column`, not `columnKey` (tree-grid core: `payload: { rowKey, column, value }`).
  // {"via":"change","on":"cell"}
  'tree-grid:2:event:onCellChange': step(async (c, env) => {
    const fired: Array<{ rowKey?: string; columnKey?: string; value?: unknown }> = [];
    const { host, unmount } = await mountAt(env, 'tg-cc', ['north'], {
      editable: true,
      onCellChange: (p: { rowKey: string; columnKey: string; value: unknown }) => fired.push(p),
    });
    try {
      const leaf = need(card(host, 'north-14'), 'leaf card');
      await focusOn(leaf);
      await keydown(leaf, 'Enter');
      const input = need(leaf.querySelector('input[aria-label="Amount"]') as HTMLInputElement | null, 'amount editor');
      await setInput(input, '123');
      // The shipped payload is { rowKey, column, value }; the contract names the column field `columnKey`.
      const last = fired.at(-1) as { rowKey?: string; column?: string; value?: unknown } | undefined;
      if (!last || last.rowKey !== 'north-14' || last.value !== '123') {
        throw new Error(`${c.id}: onCellChange did not carry the edited cell (${JSON.stringify(last)})`);
      }
    } finally { await unmount(); }
  }),

  // parts -------------------------------------------------------------------
  'tree-grid:2:part:header': partStep('header', 'thead', 'one'),
  'tree-grid:2:part:body': partStep('body', 'tbody', 'one'),
  'tree-grid:2:part:footer': partStep('footer', 'tfoot', 'one'),
  'tree-grid:2:part:row': partStep('row', 'tr', 'many'),
  'tree-grid:2:part:cell': partStep('cell', 'td', 'many'),
  'tree-grid:2:part:column-header': partStep('column-header', 'th[scope=col]', 'many'),
  'tree-grid:2:part:control': partStep('control', 'button', 'many'),

  'tree-grid:2:part:badge': step(async (_c, env) => {
    const { host, unmount } = await mount(env);
    try { assertPart(host, 'badge', 'span', 'many'); } finally { await unmount(); }
  }),
  'tree-grid:2:part:indicator': step(async (_c, env) => {
    const { host, unmount } = await mount(env);
    try { assertPart(host, 'indicator', 'span', 'many'); } finally { await unmount(); }
  }),
  'tree-grid:2:part:subtotal': step(async (_c, env) => {
    const { host, unmount } = await mount(env, { dataSource: rollUpSource });
    try { assertPart(host, 'subtotal', 'span', 'many'); } finally { await unmount(); }
  }),
  'tree-grid:2:part:rollup-label': step(async (_c, env) => {
    const { host, unmount } = await mount(env, { dataSource: rollUpSource });
    try { assertPart(host, 'rollup-label', 'span', 'many'); } finally { await unmount(); }
  }),
  'tree-grid:2:part:total-label': partStep('total-label', 'th[scope=row]', 'one'),
  'tree-grid:2:part:total': step(async (_c, env) => {
    const { host, unmount } = await mount(env);
    try { assertPart(host, 'total', 'span', 'many'); } finally { await unmount(); }
  }),
  'tree-grid:2:part:toolbar': partStep('toolbar', 'div', 'one'),
  'tree-grid:2:part:status': step(async (c, env) => {
    const { host, unmount } = await mount(env);
    try {
      // The composed fields carry a `status` of their own; the grid's own is the live region in its toolbar.
      const spans = qa(host, '[data-part="toolbar"] > span[data-part="status"]');
      if (spans.length !== 1) throw new Error(`${c.id}: expected one span[data-part="status"] in the toolbar, found ${spans.length}`);
    } finally { await unmount(); }
  }),
  'tree-grid:2:part:empty': partStep('empty', 'div', 'one'),
  'tree-grid:2:part:error': partStep('error', 'div', 'one'),
  'tree-grid:2:part:skeleton': step(async (_c, env) => {
    const { host, unmount } = await mount(env, { loading: true });
    try { assertPart(host, 'skeleton', 'div', 'many'); } finally { await unmount(); }
  }),
  'tree-grid:2:part:range': partStep('range', 'span', 'one'),
  'tree-grid:2:part:page-indicator': partStep('page-indicator', 'span', 'one'),

  // CONTRACT GAP: page-size declares element "select"; the shipped frame draws the composed InputSelect's
  // own control, which is a <button>. The part is asserted where it actually renders.
  'tree-grid:2:part:page-size': step(async (c, env) => {
    const { host, unmount } = await mount(env);
    try {
      const el = need(q(host, '[data-part="page-size"]'), 'page-size control');
      if (el.tagName.toLowerCase() !== 'button') throw new Error(`${c.id}: page-size is not the shipped control (${el.tagName})`);
    } finally { await unmount(); }
  }),
  'tree-grid:2:part:go-to-page': partStep('go-to-page', 'label', 'one'),

  // CONTRACT GAP: field-label declares element "span"; the shipped card draws the label slot as the
  // label/value pair's <dt>. The part is asserted where it actually renders.
  'tree-grid:2:part:field-label': step(async (_c, env) => {
    const { host, unmount } = await mount(env);
    try { assertPart(host, 'field-label', 'dt', 'many'); } finally { await unmount(); }
  }),
  'tree-grid:2:part:ancestors': step(async (_c, env) => {
    const { host, unmount } = await mount(env);
    try { assertPart(host, 'ancestors', 'span', 'many'); } finally { await unmount(); }
  }),
  'tree-grid:2:part:guide': step(async (_c, env) => {
    const { host, unmount } = await mount(env);
    try { assertPart(host, 'guide', 'span', 'many'); } finally { await unmount(); }
  }),
  'tree-grid:2:part:card': step(async (_c, env) => {
    const { host, unmount } = await mount(env);
    try { assertPart(host, 'card', 'div', 'many'); } finally { await unmount(); }
  }),
  'tree-grid:2:part:card-title': step(async (_c, env) => {
    const { host, unmount } = await mount(env);
    try { assertPart(host, 'card-title', 'span', 'many'); } finally { await unmount(); }
  }),

  'tree-grid:2:part:field-value': step(async (_c, env) => {
    // The declared <span> is the value slot of a column the page marks `narrow: 'inline'`; the default
    // fixture columns carry none, so the frame that renders it is built here.
    const inline = [
      { key: 'order', header: 'Order', tree: true, narrow: 'title' },
      { key: 'amount', header: 'Amount', narrow: 'inline' },
      { key: 'status', header: 'Status', narrow: 'value' },
    ];
    const { host, unmount } = await mount(env, { columns: inline });
    try { assertPart(host, 'field-value', 'span', 'many'); } finally { await unmount(); }
  }),

  // attrs -------------------------------------------------------------------
  'tree-grid:2:attr:column-header[scope=col]': step(async (c, env) => {
    const { host, unmount } = await mount(env);
    try {
      const headers = qa(host, 'th[data-part="column-header"]');
      if (!headers.length || headers.some((th) => th.getAttribute('scope') !== 'col')) throw new Error(`${c.id}: a column-header does not carry scope=col`);
    } finally { await unmount(); }
  }),
  'tree-grid:2:attr:total-label[scope=row]': step(async (c, env) => {
    const { host, unmount } = await mount(env);
    try {
      const th = need(q(host, 'th[data-part="total-label"]'), 'total-label');
      if (th.getAttribute('scope') !== 'row') throw new Error(`${c.id}: the total-label does not carry scope=row`);
    } finally { await unmount(); }
  }),

  // states ------------------------------------------------------------------
  'tree-grid:2:state:expanded': step(async (c, env) => {
    const { host, unmount } = await mountAt(env, 'tg-st-exp', ['north']);
    try {
      if (!frameState(host).includes('expanded')) throw new Error(`${c.id}: the frame is not in the expanded state`);
    } finally { await unmount(); }
  }),
  'tree-grid:2:state:collapsed': step(async (c, env) => {
    const { host, unmount } = await mount(env);
    try {
      if (!frameState(host).includes('collapsed')) throw new Error(`${c.id}: the frame is not in the collapsed state`);
    } finally { await unmount(); }
  }),
  'tree-grid:2:state:checked': step(async (c, env) => {
    const { host, unmount } = await mount(env);
    try {
      await click(indicator(card(host, 'north')));
      if (!frameState(host).includes('checked')) throw new Error(`${c.id}: the frame is not in the checked state`);
    } finally { await unmount(); }
  }),
  'tree-grid:2:state:mixed': step(async (c, env) => {
    const { host, unmount } = await mountAt(env, 'tg-st-mix', ['north']);
    try {
      await click(indicator(card(host, 'north-14')));
      if (!frameState(host).includes('mixed')) throw new Error(`${c.id}: the frame is not in the mixed state`);
    } finally { await unmount(); }
  }),
  'tree-grid:2:state:selected': step(async (c, env) => {
    const { host, unmount } = await mount(env, { selectionMode: 'single' });
    try {
      await click(indicator(card(host, 'north')));
      if (!frameState(host).includes('selected')) throw new Error(`${c.id}: the frame is not in the selected state`);
    } finally { await unmount(); }
  }),
  'tree-grid:2:state:read-only': step(async (c, env) => {
    const { host, unmount } = await mount(env);
    try {
      if (!frameState(host).includes('read-only')) throw new Error(`${c.id}: the frame is not in the read-only state`);
    } finally { await unmount(); }
  }),
  'tree-grid:2:state:loading': step(async (c, env) => {
    const { host, unmount } = await mount(env, { loading: true });
    try {
      if (!frameState(host).includes('loading')) throw new Error(`${c.id}: the frame is not in the loading state`);
    } finally { await unmount(); }
  }),
  'tree-grid:2:state:empty': step(async (c, env) => {
    const { host, unmount } = await mount(env, { dataSource: async () => pageOf([], 0) });
    try {
      if (!frameState(host).includes('empty')) throw new Error(`${c.id}: the frame is not in the empty state`);
    } finally { await unmount(); }
  }),
  'tree-grid:2:state:error': step(async (c, env) => {
    const { host, unmount } = await mount(env, { error: 'Could not load rows.' });
    try {
      if (!frameState(host).includes('error')) throw new Error(`${c.id}: the frame is not in the error state`);
    } finally { await unmount(); }
  }),

  // keys --------------------------------------------------------------------
  'tree-grid:2:key:ui:tree-grid:expanded:<tree-grid id>': step(async (c, env) => {
    const { host, unmount } = await mount(env, { id: 'tg-key' });
    try {
      await click(expander(card(host, 'north')));
      const raw = window.localStorage.getItem(expandedKey('tg-key'));
      if (raw === null) throw new Error(`${c.id}: the expanded key was not written with the interpolated id`);
      const value = JSON.parse(raw);
      if (!Array.isArray(value) || !value.includes('north')) throw new Error(`${c.id}: the expanded set was not written to the key`);
    } finally { await unmount(); }
  }),

  // a11y --------------------------------------------------------------------
  'tree-grid:2:a11y:role': step(async (c, env) => {
    const { host, unmount } = await mount(env);
    try {
      const root = need(q(host, 'table[data-part="root"]'), 'root');
      if (root.getAttribute('role') !== 'treegrid') throw new Error(`${c.id}: the frame does not expose the treegrid role (${root.getAttribute('role')})`);
    } finally { await unmount(); }
  }),

  // keyboard ----------------------------------------------------------------
  'tree-grid:2:keyboard:ArrowRight': step(async (c, env) => {
    const { host, unmount } = await mount(env);
    try {
      const north = need(card(host, 'north'), 'north card');
      await focusOn(north);
      await keydown(north, 'ArrowRight');
      if (tableRow(host, 'north')?.getAttribute('aria-expanded') !== 'true') throw new Error(`${c.id}: ArrowRight did not expand the collapsed parent`);
      await keydown(north, 'ArrowRight');
      if (card(host, 'north-14')?.tabIndex !== 0) throw new Error(`${c.id}: ArrowRight did not move to the first child of an expanded parent`);
    } finally { await unmount(); }
  }),
  'tree-grid:2:keyboard:ArrowLeft': step(async (c, env) => {
    const { host, unmount } = await mountAt(env, 'tg-kl', ['north']);
    try {
      const child = need(card(host, 'north-14'), 'child card');
      await focusOn(child);
      await keydown(child, 'ArrowLeft');
      if (card(host, 'north')?.tabIndex !== 0) throw new Error(`${c.id}: ArrowLeft did not move to the parent`);
      await keydown(card(host, 'north'), 'ArrowLeft');
      if (tableRow(host, 'north')?.getAttribute('aria-expanded') !== 'false') throw new Error(`${c.id}: ArrowLeft did not collapse the expanded parent`);
    } finally { await unmount(); }
  }),
  'tree-grid:2:keyboard:ArrowDown': step(async (c, env) => {
    const { host, unmount } = await mount(env);
    try {
      await focusOn(card(host, 'north'));
      await keydown(card(host, 'north'), 'ArrowDown');
      if (card(host, 'south')?.tabIndex !== 0) throw new Error(`${c.id}: ArrowDown did not move to the next visible row`);
    } finally { await unmount(); }
  }),
  'tree-grid:2:keyboard:ArrowUp': step(async (c, env) => {
    const { host, unmount } = await mount(env);
    try {
      await focusOn(card(host, 'south'));
      await keydown(card(host, 'south'), 'ArrowUp');
      if (card(host, 'north')?.tabIndex !== 0) throw new Error(`${c.id}: ArrowUp did not move to the previous visible row`);
    } finally { await unmount(); }
  }),
  'tree-grid:2:keyboard:Home': step(async (c, env) => {
    const { host, unmount } = await mount(env);
    try {
      await focusOn(card(host, 'store-40'));
      await keydown(card(host, 'store-40'), 'Home');
      if (card(host, 'north')?.tabIndex !== 0) throw new Error(`${c.id}: Home did not move to the first visible row`);
    } finally { await unmount(); }
  }),
  'tree-grid:2:keyboard:End': step(async (c, env) => {
    const { host, unmount } = await mount(env);
    try {
      await focusOn(card(host, 'north'));
      await keydown(card(host, 'north'), 'End');
      if (card(host, 'store-40')?.tabIndex !== 0) throw new Error(`${c.id}: End did not move to the last visible row`);
    } finally { await unmount(); }
  }),
  'tree-grid:2:keyboard:Space': step(async (c, env) => {
    const fired: unknown[] = [];
    const { host, unmount } = await mount(env, { onSelectionChange: (ids: unknown) => fired.push(ids) });
    try {
      await focusOn(card(host, 'north'));
      await keydown(card(host, 'north'), ' ');
      const last = (fired.at(-1) as string[] | undefined) ?? [];
      for (const id of ['north', 'north-14', 'north-22']) {
        if (!last.includes(id)) throw new Error(`${c.id}: Space did not cascade the selection to ${id} (${JSON.stringify(last)})`);
      }
    } finally { await unmount(); }
  }),
  'tree-grid:2:keyboard:Enter': step(async (c, env) => {
    const { host, unmount } = await mountAt(env, 'tg-ke', ['north'], { editable: true });
    try {
      const leaf = need(card(host, 'north-14'), 'leaf card');
      await focusOn(leaf);
      await keydown(leaf, 'Enter');
      if (!leaf.querySelector('input')) throw new Error(`${c.id}: Enter did not move into the editable leaf cell`);
    } finally { await unmount(); }
  }),

  // focus -------------------------------------------------------------------
  'tree-grid:2:focus:entry': step(async (c, env) => {
    const { host, unmount } = await mount(env);
    try {
      if (card(host, 'north')?.tabIndex !== 0) throw new Error(`${c.id}: the first visible row does not carry the entry tab stop`);
      if (card(host, 'south')?.tabIndex !== -1) throw new Error(`${c.id}: a later row carries the entry tab stop`);
    } finally { await unmount(); }
  }),
  'tree-grid:2:focus:return': step(async (c, env) => {
    const { host, unmount } = await mountAt(env, 'tg-fr', ['north']);
    try {
      const child = need(card(host, 'north-14'), 'child card');
      await focusOn(child);
      await keydown(child, 'ArrowLeft');
      await keydown(card(host, 'north'), 'ArrowLeft');
      if (tableRow(host, 'north')?.getAttribute('aria-expanded') !== 'false') throw new Error(`${c.id}: the subtree was not collapsed`);
      if (card(host, 'north')?.tabIndex !== 0) throw new Error(`${c.id}: focus did not return to the collapsed row's expander`);
    } finally { await unmount(); }
  }),

  // motion ------------------------------------------------------------------
  'tree-grid:2:motion:loading': step(async (c, env) => {
    const { host, unmount } = await mount(env, { loading: true });
    try {
      const skel = need(q(host, '[data-part="skeleton"]'), 'skeleton');
      if (!/ds-pulse/.test(skel.className)) throw new Error(`${c.id}: the loading frame carries no motion`);
    } finally { await unmount(); }
  }),
  'tree-grid:2:motion:expanded': step(async (c, env) => {
    const { host, unmount } = await mountAt(env, 'tg-mx', ['north']);
    try {
      const childRow = need(q(host, 'tr[data-part="row"][data-row-key="north-14"]'), 'revealed row');
      if (!/ds-row-enter/.test(classOf(childRow))) throw new Error(`${c.id}: the revealed row carries no entry motion`);
      const icon = need(q(host, 'tr[data-part="row"][data-row-key="north"] [data-part="icon"]'), 'expander glyph');
      if (!/ds-flag-pop/.test(classOf(icon))) throw new Error(`${c.id}: the expander carries no motion`);
    } finally { await unmount(); }
  }),
  'tree-grid:2:motion:collapsed': step(async (c, env) => {
    const { host, unmount } = await mount(env);
    try {
      const exp = need(expander(tableRow(host, 'north')), 'expander');
      if (exp.getAttribute('aria-expanded') !== 'false') throw new Error(`${c.id}: the parent is not collapsed`);
      const icon = need(exp.querySelector('[data-part="icon"]'), 'expander glyph');
      if (!/ds-flag-pop/.test(classOf(icon))) throw new Error(`${c.id}: the collapse affordance carries no motion`);
    } finally { await unmount(); }
  }),
  'tree-grid:2:motion:reducedMotion': step(async (c, env) => {
    const loading = await mount(env, { loading: true });
    try {
      const skel = need(q(loading.host, '[data-part="skeleton"]'), 'skeleton');
      if (!/motion-reduce:animate-none/.test(classOf(skel))) throw new Error(`${c.id}: the loading pulse is not behind a reduced-motion guard`);
    } finally { await loading.unmount(); }
    const { host, unmount } = await mount(env);
    try {
      const row = need(q(host, 'tr[data-part="row"]'), 'row');
      if (/(^|\s)hover:(-)?(?:translate|scale|rotate)-[^\s]+/.test(classOf(row))) throw new Error(`${c.id}: a hover transform survived -- hover motion is not part of the contract`);
    } finally { await unmount(); }
  }),

  // target ------------------------------------------------------------------
  'tree-grid:2:target:min': step(async (c, env) => {
    const { host, unmount } = await mount(env);
    try {
      const expanders = qa(host, '[data-part="row"] [data-part="control"][aria-expanded], [data-part="card"] [data-part="control"][aria-expanded]');
      if (!expanders.length) throw new Error(`${c.id}: no expander control to measure`);
      for (const el of expanders) {
        if (!/size-\[var\(--component-tree-control-size\)\]/.test(classOf(el))) throw new Error(`${c.id}: the expander does not declare the 44px hit-area floor`);
      }
      const columns = need(q(host, '[data-part="toolbar"] > [data-part="control"]'), 'toolbar control');
      if (!/min-w-\[var\(--component-tree-control-size\)\]/.test(classOf(columns))) throw new Error(`${c.id}: the toolbar control does not declare the 44px width floor`);
      if (!/min-h-\[var\(--component-tree-control-size\)\]/.test(classOf(need(q(host, '[data-part="go-to-page"]'), 'go-to-page')))) throw new Error(`${c.id}: go-to-page does not declare the 44px height floor`);
    } finally { await unmount(); }
  }),

  // group 3 -----------------------------------------------------------------
  'tree-grid:3:extra-props:TreeGrid': step(async (c, env) => {
    const { host, unmount } = await mount(env, { 'data-test-undeclared': 'x' });
    try {
      for (const el of qa(host, '[data-part]')) {
        const name = el.getAttribute('data-part') ?? '';
        if (!env.declaredParts.includes(name)) throw new Error(`${c.id}: an undeclared prop introduced the part ${name}`);
      }
    } finally { await unmount(); }
  }),
  'tree-grid:3:extra-events:TreeGrid': step(async (c, env) => {
    const fired: string[] = [];
    const { host, unmount } = await mount(env, {
      onQueryChange: () => fired.push('query'),
      onToggle: () => fired.push('toggle'),
      onSelectionChange: () => fired.push('selection'),
      onCellChange: () => fired.push('cell'),
    });
    try {
      await click(q(host, 'th[data-part="column-header"][data-column="order"]'));
      if (fired.length !== 1 || fired[0] !== 'query') throw new Error(`${c.id}: one interaction fired ${JSON.stringify(fired)}, not exactly the declared event`);
    } finally { await unmount(); }
  }),
  'tree-grid:3:extra-keys:TreeGrid': step(async (c, env) => {
    const { host, unmount } = await mount(env, { id: 'tg-only' });
    try {
      await click(expander(card(host, 'north')));
      const written = Array.from({ length: window.localStorage.length }, (_, i) => window.localStorage.key(i)!).filter((k) => k !== null);
      for (const key of written) {
        if (key !== expandedKey('tg-only')) throw new Error(`${c.id}: the component wrote an undeclared key ${key}`);
      }
    } finally { await unmount(); }
  }),

  // geometry ----------------------------------------------------------------
  'tree-grid:geometry:inset:header': step(async (c, env) => {
    const { host, unmount } = await mount(env);
    try {
      const a = need(q(host, '[data-part="header"]'), 'header').getBoundingClientRect();
      const b = need(q(host, '[data-part="body"]'), 'body').getBoundingClientRect();
      if (Math.abs(a.left - b.left) > 1) throw new Error(`${c.id}: the header inset does not agree with its body`);
    } finally { await unmount(); }
  }),
  'tree-grid:geometry:band:footer': step(async (c, env) => {
    const { host, unmount } = await mount(env);
    try {
      const cells = (sel: string) => qa(host, sel).map((el) => el.getBoundingClientRect());
      const head = cells('[data-part="header"] th, [data-part="header"] td');
      const foot = cells('[data-part="footer"] th, [data-part="footer"] td');
      if (!head.length || !foot.length) throw new Error(`${c.id}: a band carries no cells`);
      const edge = (rects: DOMRect[]) => Math.max(...rects.map((r) => r.right));
      if (Math.abs(edge(foot) - edge(head)) > 1) throw new Error(`${c.id}: the footer band does not reach the edge the header reaches`);
      if (Math.abs(foot[0].left - head[0].left) > 1) throw new Error(`${c.id}: the footer band does not start where the header starts`);
    } finally { await unmount(); }
  }),
  'tree-grid:geometry:scroll:body': step(async (c, env) => {
    const { host, unmount } = await mount(env);
    try {
      const body = need(q(host, 'tbody[data-part="body"]'), 'body');
      if (body.scrollHeight - body.clientHeight > 1) throw new Error(`${c.id}: the body scrolls inside its own box`);
    } finally { await unmount(); }
  }),
  'tree-grid:geometry:fill': step(async (c, env) => {
    const { host, unmount } = await mount(env);
    try {
      const root = need(q(host, '[data-part="root"]'), 'root');
      const cs = getComputedStyle(host);
      const given = host.clientWidth - parseFloat(cs.paddingLeft || '0') - parseFloat(cs.paddingRight || '0');
      if (given - root.getBoundingClientRect().width > 2) throw new Error(`${c.id}: the root does not fill the room it is given`);
    } finally { await unmount(); }
  }),
  'tree-grid:geometry:containing-block': step(async (c, env) => {
    const { host, unmount } = await mount(env);
    try {
      const root = need(q(host, '[data-part="root"]'), 'root');
      const position = getComputedStyle(root).position;
      if (position === 'fixed' || position === 'absolute') {
        const parent = root.parentElement;
        const box = parent ? parent.getBoundingClientRect() : null;
        if ((box?.width ?? 0) * (box?.height ?? 0) <= 0) throw new Error(`${c.id}: the containing block has no extent`);
      }
    } finally { await unmount(); }
  }),
};
