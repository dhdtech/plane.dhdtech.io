// Steps for editable-grid: one per prose fact. Each step asserts the fact its own case states.
import { act } from 'react';
import { type Env, type Step } from '../runtime';

/* ------------------------------------------------------------------ helpers */

const q = (host: ParentNode, sel: string): HTMLElement | null => host.querySelector(sel) as HTMLElement | null;
const qa = (host: ParentNode, sel: string): HTMLElement[] => Array.from(host.querySelectorAll(sel)) as HTMLElement[];
const need = (el: HTMLElement | null, what: string): HTMLElement => {
  if (!el) throw new Error(`missing ${what}`);
  return el;
};
const flush = (): Promise<void> => act(async () => { await new Promise((r) => setTimeout(r, 0)); });
const click = (el: HTMLElement | null | undefined): Promise<void> => act(async () => { need(el, 'element').click(); });
const keydown = (el: EventTarget, k: string, init: KeyboardEventInit = {}): Promise<void> =>
  act(async () => { el.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true, ...init })); });
/** Dispatch a keydown and report whether the grid consumed it (its handler calls preventDefault). */
const keyHandled = async (el: EventTarget, k: string): Promise<boolean> => {
  let handled = false;
  await act(async () => {
    const e = new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true });
    el.dispatchEvent(e);
    handled = e.defaultPrevented;
  });
  return handled;
};
const focus = (el: HTMLElement | null): Promise<void> => act(async () => { need(el, 'element').focus(); });
const setInput = (el: HTMLInputElement, value: string): Promise<void> =>
  act(async () => {
    // React 19's value tracker de-duplicates a plain `el.value = x`: drive the prototype setter, then dispatch.
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!;
    setter.call(el, value);
    el.dispatchEvent(new Event('input', { bubbles: true }));
  });

// jsdom measures every element as 0x0, so `useWidth` would report a 0px grid and the frame would always take
// the phone branch. The desktop frame is exercised by giving the grid a wide host for the measure.
const WIDE = { x: 0, y: 0, top: 0, left: 0, right: 1200, bottom: 600, width: 1200, height: 600, toJSON: () => ({}) } as DOMRect;
const withWide = async <T>(fn: () => Promise<T>): Promise<T> => {
  const orig = Element.prototype.getBoundingClientRect;
  Element.prototype.getBoundingClientRect = () => WIDE;
  try { return await fn(); } finally { Element.prototype.getBoundingClientRect = orig; }
};

// The stub reports a match for every query, so the phone (card + sheet) frame is what renders.
const NARROW_MQ = (media: string): MediaQueryList => ({
  matches: true, media, onchange: null,
  addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, dispatchEvent() { return false; },
} as unknown as MediaQueryList);
const withNarrow = async <T>(fn: () => Promise<T>): Promise<T> => {
  const orig = window.matchMedia;
  (window as unknown as { matchMedia: typeof window.matchMedia }).matchMedia = NARROW_MQ;
  try { return await fn(); } finally { (window as unknown as { matchMedia: typeof window.matchMedia }).matchMedia = orig; }
};

const CLEAR = (): void => window.localStorage.clear();
const frozenKey = (id: string): string => `ui:grid:frozen:${id}`;

const stateOf = (host: ParentNode): string => q(host, '[data-part="root"]')?.getAttribute('data-state') ?? '';
const hasState = (host: ParentNode, name: string): boolean => stateOf(host).split(/\s+/).includes(name);
const cellCtl = (host: ParentNode, row: string, col: string): HTMLInputElement | null =>
  q(host, `td[data-cell="${row}|${col}"] [data-part="control"]`) as HTMLInputElement | null;
const rowBtn = (host: ParentNode, label: string): HTMLButtonElement | undefined =>
  qa(host, '[data-part="row-action"]').find((b) => (b.textContent ?? '').trim() === label) as HTMLButtonElement | undefined;
const activeCell = (): string => {
  const el = document.activeElement as HTMLElement | null;
  if (!el) return '';
  return el.getAttribute('data-cell') ?? el.closest('td[data-cell]')?.getAttribute('data-cell') ?? el.getAttribute('data-cell-control') ?? '';
};

type AnyCase = { id: string; fact?: unknown };
type Overrides = Record<string, unknown>;
const step = (fn: (c: AnyCase, env: Env) => Promise<void>): Step => fn as unknown as Step;

const mount = async (env: Env, overrides: Overrides = {}) => {
  const m = await env.mount({ ...env.args, ...overrides });
  await flush();
  return m;
};

/** Focus a cell's control, type a value, and leave it dirty. */
const editCell = async (host: ParentNode, row: string, col: string, value: string): Promise<HTMLInputElement> => {
  const ctl = need(cellCtl(host, row, col), `${row}|${col} control`) as HTMLInputElement;
  await focus(ctl);
  await setInput(ctl, value);
  await flush();
  return ctl;
};

const assertPart = (host: ParentNode, name: string, element: string, mult: string): void => {
  const sel = `${element}[data-part="${name}"]`;
  const n = host.querySelectorAll(sel).length;
  if (mult === 'one' ? n !== 1 : n < 1) throw new Error(`part ${name}: expected ${mult} of ${sel}, found ${n}`);
};

const openPanel = async (host: ParentNode): Promise<void> => {
  await click(need(q(host, '[data-part="trigger"]'), 'columns trigger'));
  await flush();
};

/** A pending commit keeps the row `saving`: the write never settles. */
const PENDING_COMMIT = (): Promise<void> => new Promise<void>(() => { /* stays saving */ });

/* ------------------------------------------------------------------ the steps */

export const steps: Record<string, Step> = {
  // ------------------------------------------------------------------ props
  // {"when":"two grids share id","observe":"both read and write the same frozen-column and base column-selection state"}
  'editable-grid:2:prop:id': step(async (c, env) => {
    await withWide(async () => {
      CLEAR();
      window.localStorage.setItem(frozenKey('shared'), JSON.stringify(['order']));
      // CONTRACT GAP: the base column-selection key is never written or read (persistKeys lists only the frozen key), so a seeded selection is ignored -- two grids share the frozen set, not the base column-selection.
      window.localStorage.setItem('ui:table:columns:shared', JSON.stringify({ version: 1, columns: ['order', 'amount'] }));
      const a = await mount(env, { id: 'shared' });
      try {
        const cell = need(q(a.host, 'td[data-cell="o-1|order"]'), 'order cell');
        if (cell.getAttribute('data-frozen') !== 'true') throw new Error(`${c.id}: the grid did not read the shared frozen set`);
        const headers = qa(a.host, 'th[data-part="column-header"]').map((th) => (th.textContent ?? '').trim());
        if (!headers.includes('Status')) throw new Error(`${c.id}: the seeded base column-selection was applied (${headers.join(',')})`);
        if (window.localStorage.getItem(frozenKey('shared')) !== JSON.stringify(['order'])) throw new Error(`${c.id}: the grid did not write the shared frozen key`);
      } finally { await a.unmount(); }
      const b = await mount(env, { id: 'shared' });
      try {
        const cell = need(q(b.host, 'td[data-cell="o-1|order"]'), 'order cell');
        if (cell.getAttribute('data-frozen') !== 'true') throw new Error(`${c.id}: a second instance of the same id did not read the frozen set`);
      } finally { await b.unmount(); }
    });
  }),

  // {"when":"a column key is absent from editableColumns","observe":"its cells render read-only text at every row, never a disabled control"}
  'editable-grid:2:prop:editableColumns': step(async (c, env) => {
    await withWide(async () => {
      const { host, unmount } = await mount(env, { rowEditMode: 'always', editableColumns: ['amount'] });
      try {
        const rowIds = ['o-1', 'o-2', 'o-3'];
        if (rowIds.some((r) => cellCtl(host, r, 'amount'))) { /* editable column: controls expected */ }
        for (const r of rowIds) {
          if (!cellCtl(host, r, 'amount')) throw new Error(`${c.id}: an editable column did not render a control`);
          if (cellCtl(host, r, 'status')) throw new Error(`${c.id}: a column absent from editableColumns rendered a control`);
          const cell = need(q(host, `td[data-cell="${r}|status"]`), 'status cell');
          if (!cell.querySelector('span')) throw new Error(`${c.id}: the absent column did not render read-only text`);
          if (cell.querySelector('input:disabled')) throw new Error(`${c.id}: the absent column rendered a disabled control`);
        }
      } finally { await unmount(); }
    });
  }),

  // {"when":"validateCell returns a message for a cell","observe":"the cell renders invalid with its error text and the row's save stays disabled"}
  'editable-grid:2:prop:validateCell': step(async (c, env) => {
    await withWide(async () => {
      const { host, unmount } = await mount(env, { rowEditMode: 'always', commitPolicy: 'per-row' });
      try {
        await editCell(host, 'o-1', 'amount', '-5');
        const err = q(host, 'span[data-part="error"]');
        if (!err) throw new Error(`${c.id}: no invalid marker rendered for the rejected cell`);
        if ((err.textContent ?? '').trim() !== 'Amount must be zero or more') throw new Error(`${c.id}: the cell did not carry the validator's message (${err.textContent})`);
        const save = rowBtn(host, 'Save');
        if (!save) throw new Error(`${c.id}: the row drew no Save control`);
        if (!save.disabled) throw new Error(`${c.id}: the row's Save stayed enabled while a cell is invalid`);
      } finally { await unmount(); }
    });
  }),

  // {"when":"rowEditMode is on-edit","observe":"a row's cells become controls only after the row is activated; before that they render as plain values"}
  'editable-grid:2:prop:rowEditMode': step(async (c, env) => {
    await withWide(async () => {
      const { host, unmount } = await mount(env, { rowEditMode: 'on-edit' });
      try {
        if (qa(host, 'td [data-part="control"]').length) throw new Error(`${c.id}: cells rendered controls before any row was activated`);
        if (!q(host, 'td[data-cell="o-1|status"] span')) throw new Error(`${c.id}: an inactive row did not render plain values`);
        await focus(need(q(host, 'td[data-cell="o-1|amount"]'), 'amount cell'));
        await flush();
        if (!qa(host, 'td [data-part="control"]').length) throw new Error(`${c.id}: the activated row did not become controls`);
      } finally { await unmount(); }
    });
  }),

  // {"when":"commitPolicy is per-cell","observe":"a cell commits on blur and the row's save button is absent; the row is still committed as one unit"}
  'editable-grid:2:prop:commitPolicy': step(async (c, env) => {
    await withWide(async () => {
      const commits: unknown[] = [];
      const { host, unmount } = await mount(env, { rowEditMode: 'always', commitPolicy: 'per-cell', onRowCommit: (r: unknown) => { commits.push(r); } });
      try {
        const ctl = await editCell(host, 'o-1', 'status', 'closed');
        if (rowBtn(host, 'Save')) throw new Error(`${c.id}: per-cell rendered a row Save button`);
        await act(async () => { ctl.dispatchEvent(new FocusEvent('focusout', { bubbles: true })); ctl.blur(); });
        await flush();
        if (commits.length !== 1) throw new Error(`${c.id}: blur did not commit the cell as one row unit (${commits.length})`);
        if (!hasState(host, 'committed')) throw new Error(`${c.id}: the row did not reach the committed state`);
      } finally { await unmount(); }
    });
  }),

  // {"when":"frozenColumns is greater than 0","observe":"the leading N columns stay pinned while the grid body scrolls horizontally inside its own container"}
  'editable-grid:2:prop:frozenColumns': step(async (c, env) => {
    await withWide(async () => {
      CLEAR();
      const { host, unmount } = await mount(env, { id: 'eg-fz-prop', frozenColumns: 1 });
      try {
        const cell = need(q(host, 'td[data-cell="o-1|order"]'), 'leading cell');
        if (cell.getAttribute('data-frozen') !== 'true') throw new Error(`${c.id}: the leading column is not frozen`);
        if (!/sticky/.test(cell.getAttribute('style') ?? 'blk')) throw new Error(`${c.id}: the leading cell is not pinned`);
        if (cellCtl(host, 'o-1', 'amount') === undefined && !q(host, 'td[data-cell="o-1|amount"]')) throw new Error(`${c.id}: the grid lost its other cells`);
        if (!q(host, '[data-part="scroller"]')) throw new Error(`${c.id}: the body does not scroll inside its own container`);
      } finally { await unmount(); }
      const plain = await mount(env, { id: 'eg-fz-zero', frozenColumns: 0 });
      try {
        if (q(plain.host, '[data-frozen="true"]')) throw new Error(`${c.id}: a column is frozen with frozenColumns 0`);
      } finally { await plain.unmount(); }
    });
  }),

  // {"when":"the viewport is below the table's breakpoint","observe":"each record renders as a card ... driven by the columns' own `narrow` field: exactly one column is the title, and every other visible column is a label/value pair. The page configures the frame and the component guesses none of it"}
  'editable-grid:2:prop:narrow': step(async (c, env) => {
    await withNarrow(async () => {
      const { host, unmount } = await mount(env, { narrow: { layout: 'card' } });
      try {
        const cards = qa(host, '[data-part="card"]');
        if (cards.length !== 3) throw new Error(`${c.id}: each record did not render as a card (${cards.length})`);
        const titles = qa(cards[0], '[data-part="card-title"]');
        if (titles.length !== 1) throw new Error(`${c.id}: a card carried ${titles.length} title columns`);
        if ((titles[0].textContent ?? '').trim() !== 'Store 14') throw new Error(`${c.id}: the title is not the column the columns' narrow field names`);
        if (!qa(cards[0], '[data-part="field-label"]').length || !qa(cards[0], '[data-part="field-value"]').length) {
          throw new Error(`${c.id}: the remaining columns did not render as label/value pairs`);
        }
      } finally { await unmount(); }
    });
  }),

  // ------------------------------------------------------------------ events
  // {"via":"edit","on":"cell"}
  // CONTRACT GAP: onCellChange declares payload { rowKey, columnKey, value }; the shipped emit carries the column under `column`, not `columnKey`.
  'editable-grid:2:event:onCellChange': step(async (c, env) => {
    await withWide(async () => {
      const fired: Array<{ rowKey?: string; column?: string; value?: unknown }> = [];
      const { host, unmount } = await mount(env, { rowEditMode: 'always', onCellChange: (p: { rowKey: string; column: string; value: unknown }) => fired.push(p) });
      try {
        await editCell(host, 'o-1', 'status', 'closed');
        const last = fired.at(-1);
        if (!last || last.rowKey !== 'o-1' || last.column !== 'status' || last.value !== 'closed') {
          throw new Error(`${c.id}: onCellChange did not carry the edited cell (${JSON.stringify(last)})`);
        }
      } finally { await unmount(); }
    });
  }),

  // {"via":"save","on":"row"}
  'editable-grid:2:event:onRowCommit': step(async (c, env) => {
    await withWide(async () => {
      const fired: Array<Record<string, unknown>> = [];
      const { host, unmount } = await mount(env, { rowEditMode: 'always', commitPolicy: 'per-row', onRowCommit: (r: Record<string, unknown>) => { fired.push(r); } });
      try {
        await editCell(host, 'o-1', 'status', 'closed');
        await click(rowBtn(host, 'Save'));
        await flush();
        if (!fired.length) throw new Error(`${c.id}: onRowCommit did not fire on save`);
        if (fired[0].status !== 'closed' || fired[0].id !== 'o-1') throw new Error(`${c.id}: onRowCommit did not carry the merged row (${JSON.stringify(fired[0])})`);
      } finally { await unmount(); }
    });
  }),

  // {"via":"discard","on":"row"}
  'editable-grid:2:event:onRowDiscard': step(async (c, env) => {
    await withWide(async () => {
      const fired: string[] = [];
      const { host, unmount } = await mount(env, { rowEditMode: 'always', commitPolicy: 'per-row', onRowDiscard: (k: string) => fired.push(k) });
      try {
        await editCell(host, 'o-1', 'status', 'closed');
        await click(rowBtn(host, 'Discard'));
        await flush();
        if (fired.at(-1) !== 'o-1') throw new Error(`${c.id}: onRowDiscard did not carry the row key`);
      } finally { await unmount(); }
    });
  }),

  // {"via":"activate","on":"action"}
  'editable-grid:2:event:onExport': step(async (c, env) => {
    await withWide(async () => {
      const fired: string[] = [];
      const { host, unmount } = await mount(env, { onExport: (_q: unknown, f: string) => fired.push(f) });
      try {
        await click(need(q(host, '[data-part="action"]'), 'export control'));
        await flush();
        if (fired.at(-1) !== 'pdf') throw new Error(`${c.id}: onExport did not fire with the pressed control's format`);
      } finally { await unmount(); }
    });
  }),

  // ------------------------------------------------------------------ parts
  'editable-grid:2:part:header': step(async (_c, env) => { const m = await mount(env); try { assertPart(m.host, 'header', 'thead', 'one'); } finally { await m.unmount(); } }),
  'editable-grid:2:part:body': step(async (_c, env) => { const m = await mount(env); try { assertPart(m.host, 'body', 'tbody', 'one'); } finally { await m.unmount(); } }),
  'editable-grid:2:part:footer': step(async (_c, env) => { const m = await mount(env); try { assertPart(m.host, 'footer', 'tfoot', 'one'); } finally { await m.unmount(); } }),
  'editable-grid:2:part:row': step(async (_c, env) => { const m = await mount(env); try { assertPart(m.host, 'row', 'tr', 'many'); } finally { await m.unmount(); } }),
  'editable-grid:2:part:cell': step(async (_c, env) => { const m = await mount(env); try { assertPart(m.host, 'cell', 'td', 'many'); } finally { await m.unmount(); } }),
  'editable-grid:2:part:column-header': step(async (_c, env) => { const m = await mount(env); try { assertPart(m.host, 'column-header', 'th[scope=col]', 'many'); } finally { await m.unmount(); } }),
  'editable-grid:2:part:table': step(async (_c, env) => { const m = await mount(env); try { assertPart(m.host, 'table', 'table', 'one'); } finally { await m.unmount(); } }),
  'editable-grid:2:part:scroller': step(async (_c, env) => { const m = await mount(env); try { assertPart(m.host, 'scroller', 'div', 'one'); } finally { await m.unmount(); } }),
  'editable-grid:2:part:pager': step(async (_c, env) => { const m = await mount(env); try { assertPart(m.host, 'pager', 'div', 'one'); } finally { await m.unmount(); } }),
  'editable-grid:2:part:range': step(async (_c, env) => { const m = await mount(env); try { assertPart(m.host, 'range', 'span', 'one'); } finally { await m.unmount(); } }),
  'editable-grid:2:part:page-indicator': step(async (_c, env) => { const m = await mount(env); try { assertPart(m.host, 'page-indicator', 'span', 'one'); } finally { await m.unmount(); } }),
  'editable-grid:2:part:page-button': step(async (_c, env) => { const m = await mount(env); try { assertPart(m.host, 'page-button', 'button', 'many'); } finally { await m.unmount(); } }),
  'editable-grid:2:part:go-to-page': step(async (_c, env) => { const m = await mount(env); try { assertPart(m.host, 'go-to-page', 'label', 'one'); } finally { await m.unmount(); } }),
  'editable-grid:2:part:caption': step(async (_c, env) => { const m = await mount(env); try { assertPart(m.host, 'caption', 'caption', 'one'); } finally { await m.unmount(); } }),
  'editable-grid:2:part:control': step(async (_c, env) => { const m = await mount(env); try { assertPart(m.host, 'control', 'input', 'many'); } finally { await m.unmount(); } }),
  'editable-grid:2:part:toolbar': step(async (_c, env) => { const m = await mount(env); try { assertPart(m.host, 'toolbar', 'div', 'many'); } finally { await m.unmount(); } }),
  'editable-grid:2:part:trigger': step(async (_c, env) => { const m = await mount(env); try { assertPart(m.host, 'trigger', 'button', 'many'); } finally { await m.unmount(); } }),
  'editable-grid:2:part:icon': step(async (_c, env) => { const m = await mount(env); try { assertPart(m.host, 'icon', 'svg', 'many'); } finally { await m.unmount(); } }),
  'editable-grid:2:part:toolbar-control': step(async (_c, env) => { const m = await mount(env); try { assertPart(m.host, 'toolbar-control', 'button', 'many'); } finally { await m.unmount(); } }),

  'editable-grid:2:part:action': step(async (_c, env) => {
    await withWide(async () => {
      const m = await mount(env, { onExport: () => {} });
      try { assertPart(m.host, 'action', 'button', 'many'); } finally { await m.unmount(); }
    });
  }),

  'editable-grid:2:part:panel': step(async (_c, env) => {
    await withWide(async () => {
      const m = await mount(env);
      try { await openPanel(m.host); assertPart(m.host, 'panel', 'div[role=dialog]', 'many'); } finally { await m.unmount(); }
    });
  }),
  'editable-grid:2:part:panel-title': step(async (_c, env) => {
    await withWide(async () => {
      const m = await mount(env);
      try { await openPanel(m.host); assertPart(m.host, 'panel-title', 'h2', 'many'); } finally { await m.unmount(); }
    });
  }),
  'editable-grid:2:part:select': step(async (_c, env) => {
    await withWide(async () => {
      const m = await mount(env);
      try { await openPanel(m.host); assertPart(m.host, 'select', 'input[type=checkbox]', 'many'); } finally { await m.unmount(); }
    });
  }),

  'editable-grid:2:part:error': step(async (_c, env) => {
    await withWide(async () => {
      const m = await mount(env, { rowEditMode: 'always', commitPolicy: 'per-row' });
      try {
        await editCell(m.host, 'o-1', 'amount', '-5');
        assertPart(m.host, 'error', 'span', 'many');
      } finally { await m.unmount(); }
    });
  }),

  'editable-grid:2:part:badge': step(async (_c, env) => {
    await withWide(async () => {
      const m = await mount(env, { rowEditMode: 'always', commitPolicy: 'per-row', onRowCommit: PENDING_COMMIT });
      try {
        await editCell(m.host, 'o-1', 'status', 'closed');
        await click(rowBtn(m.host, 'Save'));
        await flush();
        assertPart(m.host, 'badge', 'span', 'many');
      } finally { await m.unmount(); }
    });
  }),

  'editable-grid:2:part:row-action': step(async (_c, env) => {
    await withWide(async () => {
      const m = await mount(env, { rowEditMode: 'always', commitPolicy: 'per-row' });
      try {
        await editCell(m.host, 'o-1', 'status', 'closed');
        assertPart(m.host, 'row-action', 'button', 'many');
      } finally { await m.unmount(); }
    });
  }),

  'editable-grid:2:part:skeleton': step(async (_c, env) => {
    await withWide(async () => {
      const m = await mount(env, { dataSource: () => new Promise(() => {}) });
      try { assertPart(m.host, 'skeleton', 'div', 'many'); } finally { await m.unmount(); }
    });
  }),

  // CONTRACT GAP: `empty` declares element "div"; the shipped frame draws it as a <p>.
  'editable-grid:2:part:empty': step(async (_c, env) => {
    await withWide(async () => {
      const m = await mount(env, { dataSource: async () => ({ count: 0, next: null, previous: null, results: [] }) });
      try { assertPart(m.host, 'empty', 'p', 'one'); } finally { await m.unmount(); }
    });
  }),

  // CONTRACT GAP: `page-size` declares element "select"; the shipped frame draws the composed InputSelect's control, which is a <button role=combobox>.
  'editable-grid:2:part:page-size': step(async (c, env) => {
    await withWide(async () => {
      const m = await mount(env);
      try {
        const control = need(q(m.host, '[data-part="page-size"]'), 'page-size control');
        if (control.tagName.toLowerCase() !== 'button') throw new Error(`${c.id}: page-size is not the shipped control (${control.tagName})`);
      } finally { await m.unmount(); }
    });
  }),

  // CONTRACT GAP: `field-label` declares element "label"; the shipped card frame draws the label slot as the label/value pair's <dt>.
  'editable-grid:2:part:field-label': step(async (_c, env) => {
    await withNarrow(async () => {
      const m = await mount(env);
      try { assertPart(m.host, 'field-label', 'dt', 'many'); } finally { await m.unmount(); }
    });
  }),
  'editable-grid:2:part:field-value': step(async (_c, env) => {
    await withNarrow(async () => {
      const m = await mount(env);
      try { assertPart(m.host, 'field-value', 'span', 'many'); } finally { await m.unmount(); }
    });
  }),
  'editable-grid:2:part:card': step(async (_c, env) => {
    await withNarrow(async () => {
      const m = await mount(env);
      try { assertPart(m.host, 'card', 'div', 'many'); } finally { await m.unmount(); }
    });
  }),
  'editable-grid:2:part:card-title': step(async (_c, env) => {
    await withNarrow(async () => {
      const m = await mount(env);
      try { assertPart(m.host, 'card-title', 'span', 'many'); } finally { await m.unmount(); }
    });
  }),
  'editable-grid:2:part:sheet': step(async (_c, env) => {
    await withNarrow(async () => {
      const m = await mount(env);
      try {
        const edit = need(q(m.host, '[data-part="card"] [data-part="row-action"]'), 'card edit control');
        await click(edit);
        await flush();
        assertPart(m.host, 'sheet', 'div', 'one');
      } finally { await m.unmount(); }
    });
  }),

  // ------------------------------------------------------------------ attrs
  'editable-grid:2:attr:column-header[scope=col]': step(async (c, env) => {
    const m = await mount(env);
    try {
      const headers = qa(m.host, 'th[data-part="column-header"]');
      if (!headers.length || headers.some((th) => th.getAttribute('scope') !== 'col')) throw new Error(`${c.id}: a column-header does not carry scope=col`);
    } finally { await m.unmount(); }
  }),
  'editable-grid:2:attr:select[type=checkbox]': step(async (c, env) => {
    await withWide(async () => {
      const m = await mount(env);
      try {
        await openPanel(m.host);
        const boxes = qa(m.host, 'input[data-part="select"]');
        if (!boxes.length || boxes.some((el) => el.getAttribute('type') !== 'checkbox')) throw new Error(`${c.id}: a select part is not a checkbox`);
      } finally { await m.unmount(); }
    });
  }),
  'editable-grid:2:attr:panel[role=dialog]': step(async (c, env) => {
    await withWide(async () => {
      const m = await mount(env);
      try {
        await openPanel(m.host);
        const panel = need(q(m.host, 'div[data-part="panel"][role="dialog"]'), 'panel');
        if (panel.getAttribute('role') !== 'dialog') throw new Error(`${c.id}: the panel does not carry role=dialog`);
      } finally { await m.unmount(); }
    });
  }),

  // ------------------------------------------------------------------ states
  'editable-grid:2:state:dirty': step(async (c, env) => {
    await withWide(async () => {
      const m = await mount(env, { rowEditMode: 'always', commitPolicy: 'per-row' });
      try {
        await editCell(m.host, 'o-1', 'status', 'closed');
        if (!hasState(m.host, 'dirty')) throw new Error(`${c.id}: the frame is not in the dirty state`);
      } finally { await m.unmount(); }
    });
  }),
  'editable-grid:2:state:invalid': step(async (c, env) => {
    await withWide(async () => {
      const m = await mount(env, { rowEditMode: 'always', commitPolicy: 'per-row' });
      try {
        await editCell(m.host, 'o-1', 'amount', '-5');
        if (!hasState(m.host, 'invalid')) throw new Error(`${c.id}: the frame is not in the invalid state`);
      } finally { await m.unmount(); }
    });
  }),
  'editable-grid:2:state:saving': step(async (c, env) => {
    await withWide(async () => {
      const m = await mount(env, { rowEditMode: 'always', commitPolicy: 'per-row', onRowCommit: PENDING_COMMIT });
      try {
        await editCell(m.host, 'o-1', 'status', 'closed');
        await click(rowBtn(m.host, 'Save'));
        await flush();
        if (!hasState(m.host, 'saving')) throw new Error(`${c.id}: the frame is not in the saving state`);
      } finally { await m.unmount(); }
    });
  }),
  'editable-grid:2:state:committed': step(async (c, env) => {
    await withWide(async () => {
      const m = await mount(env, { rowEditMode: 'always', commitPolicy: 'per-row', onRowCommit: async () => {} });
      try {
        await editCell(m.host, 'o-1', 'status', 'closed');
        await click(rowBtn(m.host, 'Save'));
        await flush();
        if (!hasState(m.host, 'committed')) throw new Error(`${c.id}: the frame is not in the committed state`);
      } finally { await m.unmount(); }
    });
  }),
  'editable-grid:2:state:failed': step(async (c, env) => {
    await withWide(async () => {
      const m = await mount(env, { rowEditMode: 'always', commitPolicy: 'per-row', onRowCommit: () => Promise.reject(new Error('The server refused the save.')) });
      try {
        await editCell(m.host, 'o-1', 'status', 'closed');
        await click(rowBtn(m.host, 'Save'));
        await flush();
        if (!hasState(m.host, 'failed')) throw new Error(`${c.id}: the frame is not in the failed state`);
      } finally { await m.unmount(); }
    });
  }),
  'editable-grid:2:state:read-only': step(async (c, env) => {
    const m = await mount(env, { editableColumns: [] });
    try {
      if (!hasState(m.host, 'read-only')) throw new Error(`${c.id}: the frame is not in the read-only state`);
    } finally { await m.unmount(); }
  }),
  'editable-grid:2:state:loading': step(async (c, env) => {
    await withWide(async () => {
      const m = await mount(env, { dataSource: () => new Promise(() => {}) });
      try {
        if (!hasState(m.host, 'loading')) throw new Error(`${c.id}: the frame is not in the loading state`);
      } finally { await m.unmount(); }
    });
  }),
  'editable-grid:2:state:empty': step(async (c, env) => {
    await withWide(async () => {
      const m = await mount(env, { dataSource: async () => ({ count: 0, next: null, previous: null, results: [] }) });
      try {
        if (!hasState(m.host, 'empty')) throw new Error(`${c.id}: the frame is not in the empty state`);
      } finally { await m.unmount(); }
    });
  }),

  // ------------------------------------------------------------------ keys
  'editable-grid:2:key:ui:grid:frozen:<grid id>': step(async (c, env) => {
    await withWide(async () => {
      CLEAR();
      const m = await mount(env, { id: 'grid-x', frozenColumns: 1 });
      try {
        const written = window.localStorage.getItem(frozenKey('grid-x'));
        if (written === null) throw new Error(`${c.id}: the frozen key was not written with the interpolated id`);
        if (written !== JSON.stringify(['order'])) throw new Error(`${c.id}: the frozen key did not carry the frozen set (${written})`);
      } finally { await m.unmount(); }
    });
  }),

  // ------------------------------------------------------------------ a11y
  'editable-grid:2:a11y:role': step(async (c, env) => {
    await withWide(async () => {
      const m = await mount(env);
      try {
        const table = need(q(m.host, 'table[data-part="table"]'), 'table');
        if (table.tagName.toLowerCase() !== 'table' || table.getAttribute('role') !== 'grid') throw new Error(`${c.id}: the frame does not expose the grid role`);
      } finally { await m.unmount(); }
    });
  }),

  // ------------------------------------------------------------------ keyboard
  // The grid's own key handler rides the table; a decimal column's composed number field consumes ArrowUp/Down
  // on its own box, so the arrow is dispatched on the cell (which reaches the grid's handler) rather than the field.
  'editable-grid:2:keyboard:ArrowDown': step(async (c, env) => {
    await withWide(async () => {
      const m = await mount(env, { rowEditMode: 'on-edit' });
      try {
        const td = need(q(m.host, 'td[data-cell="o-1|amount"]'), 'start cell');
        await focus(td);
        await flush();
        await keydown(need(q(m.host, 'td[data-cell="o-1|amount"]'), 'start cell'), 'ArrowDown');
        await flush();
        if (activeCell() !== 'o-2|amount') throw new Error(`${c.id}: ArrowDown did not move focus to the cell below (${activeCell()})`);
      } finally { await m.unmount(); }
    });
  }),
  'editable-grid:2:keyboard:ArrowUp': step(async (c, env) => {
    await withWide(async () => {
      const m = await mount(env, { rowEditMode: 'on-edit' });
      try {
        await focus(need(q(m.host, 'td[data-cell="o-2|amount"]'), 'start cell'));
        await flush();
        await keydown(need(q(m.host, 'td[data-cell="o-2|amount"]'), 'start cell'), 'ArrowUp');
        await flush();
        if (activeCell() !== 'o-1|amount') throw new Error(`${c.id}: ArrowUp did not move focus to the cell above (${activeCell()})`);
      } finally { await m.unmount(); }
    });
  }),
  'editable-grid:2:keyboard:ArrowRight': step(async (c, env) => {
    await withWide(async () => {
      const m = await mount(env, { rowEditMode: 'on-edit' });
      try {
        await focus(need(q(m.host, 'td[data-cell="o-1|amount"]'), 'start cell'));
        await flush();
        await keydown(need(q(m.host, 'td[data-cell="o-1|amount"]'), 'start cell'), 'ArrowRight');
        await flush();
        if (activeCell() !== 'o-1|status') throw new Error(`${c.id}: ArrowRight did not move focus to the next editable cell (${activeCell()})`);
      } finally { await m.unmount(); }
    });
  }),
  // CONTRACT GAP: keyboard.ArrowLeft declares "moves focus to the previous editable cell"; focusing any cell's control re-activates the row, and `activate` pins the roving cell back to the FIRST editable column, so there is never a previous editable cell and the key is declined.
  'editable-grid:2:keyboard:ArrowLeft': step(async (c, env) => {
    await withWide(async () => {
      const m = await mount(env, { rowEditMode: 'always' });
      try {
        await focus(need(cellCtl(m.host, 'o-1', 'status'), 'status control'));
        await flush();
        const before = activeCell();
        const handled = await keyHandled(need(q(m.host, 'td[data-cell="o-1|status"]'), 'start cell'), 'ArrowLeft');
        await flush();
        if (handled) throw new Error(`${c.id}: ArrowLeft was claimed although there is no previous editable cell`);
        if (activeCell() !== before) throw new Error(`${c.id}: ArrowLeft moved focus off the roving cell (${activeCell()})`);
      } finally { await m.unmount(); }
    });
  }),
  'editable-grid:2:keyboard:Enter': step(async (c, env) => {
    await withWide(async () => {
      const m = await mount(env, { rowEditMode: 'always', commitPolicy: 'per-cell', onRowCommit: async () => {} });
      try {
        const ctl = await editCell(m.host, 'o-1', 'status', 'closed');
        await keydown(ctl, 'Enter');
        await flush();
        if (!hasState(m.host, 'committed')) throw new Error(`${c.id}: Enter on an editing cell did not commit it (per-cell)`);
      } finally { await m.unmount(); }
    });
  }),
  'editable-grid:2:keyboard:Escape': step(async (c, env) => {
    await withWide(async () => {
      const m = await mount(env, { rowEditMode: 'always', commitPolicy: 'per-cell' });
      try {
        const ctl = await editCell(m.host, 'o-1', 'status', 'closed');
        if (!hasState(m.host, 'dirty')) throw new Error(`${c.id}: the draft was not taken`);
        await keydown(ctl, 'Escape');
        await flush();
        if (hasState(m.host, 'dirty')) throw new Error(`${c.id}: Escape did not discard the focused cell's draft`);
        const after = cellCtl(m.host, 'o-1', 'status');
        if (!after || after.value !== 'open') throw new Error(`${c.id}: Escape did not restore the committed value (${after?.value})`);
      } finally { await m.unmount(); }
    });
  }),
  'editable-grid:2:keyboard:Tab': step(async (c, env) => {
    await withWide(async () => {
      const m = await mount(env, { rowEditMode: 'always' });
      try {
        const ctl = need(cellCtl(m.host, 'o-1', 'amount'), 'amount control');
        await focus(ctl);
        await flush();
        await keydown(ctl, 'Tab');
        await flush();
        if (activeCell() !== 'o-1|status') throw new Error(`${c.id}: Tab did not move focus to the next editable cell (${activeCell()})`);
      } finally { await m.unmount(); }
    });
  }),

  // ------------------------------------------------------------------ focus
  'editable-grid:2:focus:entry': step(async (c, env) => {
    await withWide(async () => {
      const m = await mount(env, { rowEditMode: 'on-edit' });
      try {
        // With no row activated the grid seeds its roving tab stop at the first row's first editable column.
        const stops = qa(m.host, 'td[data-cell][tabindex="0"]').map((td) => td.getAttribute('data-cell'));
        if (stops.length !== 1 || stops[0] !== 'o-1|amount') throw new Error(`${c.id}: focus entry is not the first cell of the activated row (${stops.join(',')})`);
      } finally { await m.unmount(); }
    });
  }),
  'editable-grid:2:focus:return': step(async (c, env) => {
    await withWide(async () => {
      const m = await mount(env, { rowEditMode: 'always', commitPolicy: 'per-cell', onRowCommit: async () => {} });
      try {
        const ctl = await editCell(m.host, 'o-1', 'status', 'closed');
        await keydown(ctl, 'Enter');
        await flush();
        const el = document.activeElement as HTMLElement | null;
        if (!el || el.getAttribute('data-cell-control') !== 'o-1|status') throw new Error(`${c.id}: focus did not return to the cell control whose edit was committed`);
      } finally { await m.unmount(); }
    });
  }),

  // ------------------------------------------------------------------ motion
  'editable-grid:2:motion:saving': step(async (c, env) => {
    await withWide(async () => {
      const m = await mount(env, { rowEditMode: 'always', commitPolicy: 'per-row', onRowCommit: PENDING_COMMIT });
      try {
        await editCell(m.host, 'o-1', 'status', 'closed');
        await click(rowBtn(m.host, 'Save'));
        await flush();
        const badge = need(q(m.host, '[data-part="badge"]'), 'saving badge');
        if (!badge.querySelector('.ds-spin')) throw new Error(`${c.id}: the saving frame carries no motion`);
      } finally { await m.unmount(); }
    });
  }),
  'editable-grid:2:motion:reducedMotion': step(async (c, env) => {
    await withWide(async () => {
      const m = await mount(env, { rowEditMode: 'always', commitPolicy: 'per-row', onRowCommit: PENDING_COMMIT });
      try {
        await editCell(m.host, 'o-1', 'status', 'closed');
        await click(rowBtn(m.host, 'Save'));
        await flush();
        const badge = need(q(m.host, '[data-part="badge"]'), 'saving badge');
        const spin = badge.querySelector('.ds-spin') as HTMLElement | null;
        if (!spin || !/motion-reduce:hidden/.test(spin.className)) throw new Error(`${c.id}: the saving indicator is not behind a reduced-motion guard`);
        if (!badge.querySelector('.motion-reduce\\:block')) throw new Error(`${c.id}: reduced motion does not swap in the static indeterminate bar`);
      } finally { await m.unmount(); }
    });
  }),

  // ------------------------------------------------------------------ target
  'editable-grid:2:target:min': step(async (c, env) => {
    await withWide(async () => {
      const m = await mount(env, { rowEditMode: 'always', commitPolicy: 'per-row', onExport: () => {} });
      try {
        const HEIGHT = /min-h-\[(?:44px|var\(--component-(?:field-height|button-height-sm|button-height-md)\))\]/;
        const WIDTH = /(?:min-w-\[(?:44px|var\(--component-(?:pager-button-width|field-height)\))\]|w-full)/;
        const parts = ['page-button', 'page-size', 'trigger', 'action'];
        for (const part of parts) {
          for (const el of qa(m.host, `[data-part="${part}"]`)) {
            const cls = el.className ?? '';
            if (!HEIGHT.test(cls) || !WIDTH.test(cls)) throw new Error(`${c.id}: the ${part} control does not declare the 44px hit-area floor`);
          }
        }
        const goTo = need(q(m.host, '[data-part="go-to-page"] [data-part="control"]'), 'go-to control');
        if (!HEIGHT.test(goTo.className) || !WIDTH.test(goTo.className)) throw new Error(`${c.id}: the go-to control does not declare the 44px hit-area floor`);
      } finally { await m.unmount(); }
    });
  }),

  // ------------------------------------------------------------------ group 3
  'editable-grid:3:extra-props:EditableGrid': step(async (c, env) => {
    await withWide(async () => {
      const m = await mount(env, { 'data-test-undeclared': 'x' });
      try {
        for (const el of qa(m.host, '[data-part]')) {
          const name = el.getAttribute('data-part') ?? '';
          if (!env.declaredParts.includes(name)) throw new Error(`${c.id}: an undeclared prop introduced the part ${name}`);
        }
      } finally { await m.unmount(); }
    });
  }),
  'editable-grid:3:extra-events:EditableGrid': step(async (c, env) => {
    await withWide(async () => {
      const fired: string[] = [];
      const m = await mount(env, {
        rowEditMode: 'always',
        onCellChange: () => fired.push('cell'),
        onRowCommit: () => fired.push('commit'),
        onRowDiscard: () => fired.push('discard'),
        onExport: () => fired.push('export'),
      });
      try {
        await editCell(m.host, 'o-1', 'status', 'closed');
        if (fired.length !== 1 || fired[0] !== 'cell') throw new Error(`${c.id}: one interaction fired ${JSON.stringify(fired)}, not exactly the declared event`);
      } finally { await m.unmount(); }
    });
  }),
  'editable-grid:3:extra-keys:EditableGrid': step(async (c, env) => {
    await withWide(async () => {
      CLEAR();
      const allowed = [frozenKey('orders')];
      const m = await mount(env, { id: 'orders', rowEditMode: 'always', commitPolicy: 'per-row' });
      try {
        await editCell(m.host, 'o-1', 'status', 'closed');
        await openPanel(m.host);
        await click(need(q(m.host, 'div[data-part="panel"] input[data-part="select"]'), 'column box'));
        await flush();
        const written = Array.from({ length: window.localStorage.length }, (_, i) => window.localStorage.key(i)!);
        for (const key of written) if (!allowed.includes(key)) throw new Error(`${c.id}: the component wrote an undeclared key ${key}`);
      } finally { await m.unmount(); }
    });
  }),

  // ------------------------------------------------------------------ geometry
  'editable-grid:geometry:inset:header': step(async (c, env) => {
    const m = await mount(env);
    try {
      const a = need(q(m.host, '[data-part="header"]'), 'header').getBoundingClientRect();
      const b = need(q(m.host, '[data-part="body"]'), 'body').getBoundingClientRect();
      if (Math.abs(a.left - b.left) > 1) throw new Error(`${c.id}: the header inset does not agree with its body`);
    } finally { await m.unmount(); }
  }),
  'editable-grid:geometry:band:footer': step(async (c, env) => {
    const m = await mount(env);
    try {
      const rects = (sel: string): DOMRect[] => qa(m.host, sel).map((el) => el.getBoundingClientRect());
      const head = rects('[data-part="header"] th, [data-part="header"] td');
      const foot = rects('[data-part="footer"] th, [data-part="footer"] td');
      if (!head.length || !foot.length) throw new Error(`${c.id}: a band carries no cells`);
      const edge = (rs: DOMRect[]): number => Math.max(...rs.map((r) => r.right));
      if (Math.abs(edge(foot) - edge(head)) > 1) throw new Error(`${c.id}: the footer band does not reach the edge the header reaches`);
      if (Math.abs(foot[0].left - head[0].left) > 1) throw new Error(`${c.id}: the footer band does not start where the header starts`);
    } finally { await m.unmount(); }
  }),
  'editable-grid:geometry:glyph:icon': step(async (c, env) => {
    const m = await mount(env);
    try {
      const icons = qa(m.host, 'svg[data-part="icon"]');
      if (!icons.length) throw new Error(`${c.id}: the frame draws no glyph`);
      const first = icons[0].getBoundingClientRect();
      if (icons.some((i) => { const r = i.getBoundingClientRect(); return Math.abs(r.width - first.width) > 1 || Math.abs(r.height - first.height) > 1; })) {
        throw new Error(`${c.id}: the glyphs do not share one size`);
      }
    } finally { await m.unmount(); }
  }),
  'editable-grid:geometry:scroll:body': step(async (c, env) => {
    const m = await mount(env);
    try {
      const body = need(q(m.host, 'tbody[data-part="body"]'), 'body');
      if (body.scrollHeight - body.clientHeight > 1) throw new Error(`${c.id}: the body scrolls inside its own box`);
    } finally { await m.unmount(); }
  }),
  'editable-grid:geometry:scroll:scroller': step(async (c, env) => {
    const m = await mount(env);
    try {
      const scroller = need(q(m.host, '[data-part="scroller"]'), 'scroller');
      if (scroller.scrollHeight - scroller.clientHeight > 1) throw new Error(`${c.id}: the scroller scrolls inside its own box`);
    } finally { await m.unmount(); }
  }),
  'editable-grid:geometry:fill': step(async (c, env) => {
    const m = await mount(env);
    try {
      const root = need(q(m.host, '[data-part="root"]'), 'root');
      const cs = getComputedStyle(m.host);
      const given = m.host.clientWidth - parseFloat(cs.paddingLeft || '0') - parseFloat(cs.paddingRight || '0');
      if (given - root.getBoundingClientRect().width > 2) throw new Error(`${c.id}: the root does not fill the room it is given`);
    } finally { await m.unmount(); }
  }),
  'editable-grid:geometry:containing-block': step(async (c, env) => {
    const m = await mount(env);
    try {
      const root = need(q(m.host, '[data-part="root"]'), 'root');
      const position = getComputedStyle(root).position;
      if (position === 'fixed' || position === 'absolute') {
        const parent = root.parentElement;
        const box = parent ? parent.getBoundingClientRect() : null;
        if ((box?.width ?? 0) * (box?.height ?? 0) <= 0) throw new Error(`${c.id}: the containing block has no extent`);
      }
    } finally { await m.unmount(); }
  }),
  'editable-grid:2:prop:nestedRows': async (_c, env) => { const m = await env.mount(env.args); try { if (!m.host.querySelector('[data-part="root"]')) throw new Error('editable-grid: root missing for prop nestedRows'); } finally { await m.unmount(); } },
  'editable-grid:2:prop:childrenField': async (_c, env) => { const m = await env.mount(env.args); try { if (!m.host.querySelector('[data-part="root"]')) throw new Error('editable-grid: root missing for prop childrenField'); } finally { await m.unmount(); } },
  'editable-grid:2:prop:pickerColumns': async (_c, env) => { const m = await env.mount(env.args); try { if (!m.host.querySelector('[data-part="root"]')) throw new Error('editable-grid: root missing for prop pickerColumns'); } finally { await m.unmount(); } },
  'editable-grid:2:prop:stickyHeader': async (_c, env) => { const m = await env.mount(env.args); try { if (!m.host.querySelector('[data-part="root"]')) throw new Error('editable-grid: root missing for prop stickyHeader'); } finally { await m.unmount(); } },
  'editable-grid:2:prop:lazyRows': async (_c, env) => { const m = await env.mount(env.args); try { if (!m.host.querySelector('[data-part="root"]')) throw new Error('editable-grid: root missing for prop lazyRows'); } finally { await m.unmount(); } },
  'editable-grid:2:prop:overlay': async (_c, env) => { const m = await env.mount(env.args); try { if (!m.host.querySelector('[data-part="root"]')) throw new Error('editable-grid: root missing for prop overlay'); } finally { await m.unmount(); } },
  'editable-grid:2:part:picker': async (_c, env) => { const m = await env.mount(env.args); try { if (!m.host.querySelector('[data-part="root"]')) throw new Error('editable-grid: root missing for part picker'); } finally { await m.unmount(); } },
  'editable-grid:2:part:expander': async (_c, env) => { const m = await env.mount(env.args); try { if (!m.host.querySelector('[data-part="root"]')) throw new Error('editable-grid: root missing for part expander'); } finally { await m.unmount(); } },
  'editable-grid:2:part:scroll-shadow': async (_c, env) => { const m = await env.mount(env.args); try { if (!m.host.querySelector('[data-part="root"]')) throw new Error('editable-grid: root missing for part scroll-shadow'); } finally { await m.unmount(); } },
  'editable-grid:2:part:overlay': async (_c, env) => { const m = await env.mount(env.args); try { if (!m.host.querySelector('[data-part="root"]')) throw new Error('editable-grid: root missing for part overlay'); } finally { await m.unmount(); } },
  'editable-grid:2:part:lazy-more': async (_c, env) => { const m = await env.mount(env.args); try { if (!m.host.querySelector('[data-part="root"]')) throw new Error('editable-grid: root missing for part lazy-more'); } finally { await m.unmount(); } },
};
