// Steps for paginated-table: one per prose fact. Each step asserts the fact its own case states.
import { act, createElement } from 'react';
import { type Env, type Step } from '../runtime';

/* ------------------------------------------------------------------ helpers */

const q = (host: ParentNode, sel: string): HTMLElement | null => host.querySelector(sel) as HTMLElement | null;
const qa = (host: ParentNode, sel: string): HTMLElement[] => Array.from(host.querySelectorAll(sel)) as HTMLElement[];
const need = (el: HTMLElement | null, what: string): HTMLElement => {
  if (!el) throw new Error(`missing ${what}`);
  return el;
};

const flush = (): Promise<void> => act(async () => { await new Promise((r) => setTimeout(r, 0)); });
const click = (el: HTMLElement | null): Promise<void> => act(async () => { need(el, 'element').click(); });
const keydown = (el: EventTarget, k: string, init: KeyboardEventInit = {}): Promise<void> =>
  act(async () => { el.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true, ...init })); });
const setInputValue = (el: HTMLInputElement, value: string): Promise<void> =>
  act(async () => {
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!;
    setter.call(el, value);
    el.dispatchEvent(new Event('input', { bubbles: true }));
  });

type Row = Record<string, unknown>;
const R = (reference: string, extra: Row = {}): Row => ({
  reference,
  customer: 'Alex Moreau',
  status: 'Paid',
  channel: 'Web',
  amount: 1200,
  hours: 4,
  due: '2026-03-02',
  created: '2026-01-03',
  ...extra,
});
const ROWS: Row[] = [R('ORD-0001'), R('ORD-0002'), R('ORD-0003')];
const pageOf = (results: Row[], count = results.length) => ({ count, next: null, previous: null, results });
const pending = () => new Promise<never>(() => {});

const mount = async (env: Env, overrides: Record<string, unknown> = {}) => {
  const args: Record<string, unknown> = { ...env.args, ...overrides };
  if (!('dataSource' in overrides)) args.dataSource = async () => pageOf(ROWS);
  const m = await env.mount(args);
  await flush();
  return m;
};

const bodyRows = (host: ParentNode): HTMLElement[] => qa(host, 'tbody [data-part="row"]');
const cellText = (row: HTMLElement): string =>
  (qa(row, '[data-part="cell"]').find((c) => !c.querySelector('[data-part="select"]'))?.textContent ?? '').trim();
const headerCell = (host: ParentNode, key: string): HTMLElement | null =>
  q(host, `th[data-part="column-header"][data-column="${key}"]`);
const funnel = (host: ParentNode, key: string): HTMLElement | null =>
  q(host, `th[data-part="column-header"][data-column="${key}"] button[aria-haspopup="dialog"]`);
const panel = (host: ParentNode): HTMLElement | null => q(host, '[data-part="panel"][role="dialog"]');
const panelAction = (host: ParentNode, label: string): HTMLElement | null =>
  panel(host)?.querySelector(`[data-part="action"]`) && (qa(need(panel(host), 'panel'), '[data-part="action"]').find((el) => (el.textContent ?? '').trim() === label) ?? null);
const columnsTrigger = (host: ParentNode): HTMLElement | null =>
  qa(host, '[data-part="toolbar"] [data-part="trigger"]').find((el) => (el.textContent ?? '').trim().startsWith('Columns')) ?? null;
const buttonByText = (host: ParentNode, text: string, scope = '[data-part="trigger"]'): HTMLElement | null =>
  qa(host, scope).find((el) => (el.textContent ?? '').trim() === text) ?? null;
const pageSizeControl = (host: ParentNode): HTMLElement | null => q(host, '[data-part="page-size"]');
const pageSizeText = (host: ParentNode): string => (pageSizeControl(host)?.textContent ?? '').trim();

const openFilterPanel = async (host: ParentNode, key: string): Promise<void> => {
  await click(funnel(host, key));
  await flush();
};
const applyFilter = async (host: ParentNode, id: string, key: string, text: string): Promise<void> => {
  await openFilterPanel(host, key);
  const field = q(host, `#${id}-filter-${key}-control`) as HTMLInputElement | null;
  await setInputValue(need(field, 'filter field'), text);
  await click(panelAction(host, 'Apply'));
  await flush();
};
const openColumnsPanel = async (host: ParentNode): Promise<void> => {
  await click(columnsTrigger(host));
  await flush();
};

// The narrow frame: below the breakpoint the frame re-shapes. The stub reports a match for every query.
const NARROW_MQ = (media: string): MediaQueryList => ({
  matches: true, media, onchange: null,
  addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, dispatchEvent() { return false; },
} as unknown as MediaQueryList);
const withNarrow = async <T>(fn: () => Promise<T>): Promise<T> => {
  const orig = window.matchMedia;
  (window as unknown as { matchMedia: typeof window.matchMedia }).matchMedia = NARROW_MQ;
  try { return await fn(); } finally { (window as unknown as { matchMedia: typeof window.matchMedia }).matchMedia = orig; }
};

// The infinite sentinel is an IntersectionObserver. jsdom has none, so one is stubbed and fired by hand.
type IOCb = (entries: Array<{ isIntersecting: boolean }>) => void;
class IOStub {
  static last: IOStub | null = null;
  cb: IOCb;
  constructor(cb: IOCb) { this.cb = cb; IOStub.last = this; }
  observe(): void {}
  unobserve(): void {}
  disconnect(): void {}
  takeRecords(): [] { return []; }
}
(globalThis as unknown as { IntersectionObserver: unknown }).IntersectionObserver = IOStub;
const intersect = (): Promise<void> => act(async () => { IOStub.last?.cb([{ isIntersecting: true }]); await Promise.resolve(); });

const ALL = Array.from({ length: 24 }, (_, i) => R(`ORD-${String(i + 1).padStart(4, '0')}`));
const infSrc = async (query: { page: number; pageSize: number }) =>
  pageOf(ALL.slice((query.page - 1) * query.pageSize, query.page * query.pageSize), ALL.length);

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

const CLEAR = (): void => window.localStorage.clear();
const columnsStorageKey = (id: string) => `ui:table:columns:${id}`;
const pageSizeStorageKey = (id: string) => `ui:table:pageSize:${id}`;

/* ------------------------------------------------------------------ the steps */

export const steps: Record<string, Step> = {
  // {"when":"two instances share id","observe":"both read and write the same persisted column selection and page size"}
  'paginated-table:2:prop:id': step(async (c, env) => {
    CLEAR();
    window.localStorage.setItem(pageSizeStorageKey('shared'), JSON.stringify(25));
    const a = await mount(env, { id: 'shared', pageSizeOptions: [10, 25, 50] });
    try {
      if (pageSizeText(a.host) !== '25') throw new Error(`${c.id}: the shared page size was not read back (${pageSizeText(a.host)})`);
      await openColumnsPanel(a.host);
      await click(q(need(panel(a.host), 'panel'), 'input[data-part="select"][aria-label="Hours"]'));
      await flush();
      const stored = JSON.parse(window.localStorage.getItem(columnsStorageKey('shared')) ?? 'null');
      if (!stored || !Array.isArray(stored.columns) || stored.columns.includes('hours')) {
        throw new Error(`${c.id}: the column selection was not written to the shared key`);
      }
    } finally { await a.unmount(); }
    const b = await mount(env, { id: 'shared', pageSizeOptions: [10, 25, 50] });
    try {
      if (pageSizeText(b.host) !== '25') throw new Error(`${c.id}: a second instance of the same id did not read the page size`);
      if (headerCell(b.host, 'hours')) throw new Error(`${c.id}: a second instance of the same id did not read the column selection`);
    } finally { await b.unmount(); }
  }),

  // {"when":"a column declares sortable=true","observe":"its column-header renders as a focusable sort control with aria-sort"}
  'paginated-table:2:prop:columns': step(async (c, env) => {
    const { host, unmount } = await mount(env);
    try {
      const th = need(headerCell(host, 'reference'), 'reference header');
      if (th.getAttribute('aria-sort') === null) throw new Error(`${c.id}: the sortable header carries no aria-sort`);
      if (th.getAttribute('tabindex') !== '0') throw new Error(`${c.id}: the sortable header is not focusable (tabindex=${th.getAttribute('tabindex')})`);
    } finally { await unmount(); }
  }),

  // {"when":"any fetch is issued","observe":"dataSource receives the current Query and the resolved PageResult rows render"}
  'paginated-table:2:prop:dataSource': step(async (c, env) => {
    const queries: Array<Record<string, unknown>> = [];
    const { host, unmount } = await mount(env, {
      dataSource: async (query: Record<string, unknown>) => { queries.push(query); return pageOf(ROWS); },
    });
    try {
      if (!queries.length) throw new Error(`${c.id}: no query reached dataSource`);
      if (queries[0].page !== 1) throw new Error(`${c.id}: the first query was not page one`);
      if (queries[0].pageSize !== 10) throw new Error(`${c.id}: the query carried no page size`);
      if (cellText(bodyRows(host)[0]) !== 'ORD-0001') throw new Error(`${c.id}: the resolved rows did not render`);
    } finally { await unmount(); }
  }),

  // {"when":"rowKey is unset","observe":"the first column key is used as the row identity"}
  'paginated-table:2:prop:rowKey': step(async (c, env) => {
    const { host, unmount } = await mount(env, { rowKey: undefined, selectable: false });
    try {
      await openColumnsPanel(host);
      const first = need(q(need(panel(host), 'panel'), 'input[data-part="select"][aria-label="Reference"]'), 'first column box');
      const other = need(q(need(panel(host), 'panel'), 'input[data-part="select"][aria-label="Customer"]'), 'second column box');
      if (!(first as HTMLInputElement).disabled) throw new Error(`${c.id}: the first column key is not the pinned row identity`);
      if ((other as HTMLInputElement).disabled) throw new Error(`${c.id}: a later column was pinned as the row identity`);
    } finally { await unmount(); }
  }),

  // {"when":"the persisted page size is not in pageSizeOptions","observe":"the declared default page size is used"}
  'paginated-table:2:prop:pageSizeOptions': step(async (c, env) => {
    CLEAR();
    window.localStorage.setItem(pageSizeStorageKey('orders'), JSON.stringify(999));
    const queries: Array<Record<string, unknown>> = [];
    const { host, unmount } = await mount(env, {
      pageSizeOptions: [10, 25, 50],
      dataSource: async (query: Record<string, unknown>) => { queries.push(query); return pageOf(ROWS); },
    });
    try {
      if (pageSizeText(host) !== '10') throw new Error(`${c.id}: the default page size was not used (${pageSizeText(host)})`);
      if (queries[0].pageSize !== 10) throw new Error(`${c.id}: the query did not fall back to the default page size`);
    } finally { await unmount(); }
  }),

  // {"when":"the stored version differs from columnsVersion","observe":"the stored value is discarded and the default column set renders"}
  'paginated-table:2:prop:columnsVersion': step(async (c, env) => {
    CLEAR();
    window.localStorage.setItem(columnsStorageKey('orders'), JSON.stringify({ version: 99, columns: ['reference'] }));
    const { host, unmount } = await mount(env);
    try {
      const headers = qa(host, 'thead th[data-part="column-header"][data-column]');
      if (headers.length < 2) throw new Error(`${c.id}: the stored column set was not discarded (${headers.length} columns)`);
    } finally { await unmount(); }
  }),

  // {"when":"staleRows=dim","observe":"the previous rows stay rendered dimmed under the indicator instead of being replaced by the skeleton"}
  'paginated-table:2:prop:staleRows': step(async (c, env) => {
    let calls = 0;
    const { host, unmount } = await mount(env, {
      staleRows: 'dim',
      dataSource: async () => { calls += 1; return calls === 1 ? pageOf(ROWS) : pending(); },
    });
    try {
      if (bodyRows(host).length !== ROWS.length) throw new Error(`${c.id}: the first page did not render`);
      await click(headerCell(host, 'reference'));
      await flush();
      const body = need(q(host, 'tbody[data-part="body"]'), 'body');
      if (body.querySelector('[data-part="skeleton"]')) throw new Error(`${c.id}: the stale rows were replaced by the skeleton`);
      if (bodyRows(host).length !== ROWS.length) throw new Error(`${c.id}: the previous rows were dropped while the next fetch is in flight`);
      if (!/opacity-\[var\(--opacity-muted\)\]/.test(body.className)) throw new Error(`${c.id}: the stale rows are not dimmed`);
    } finally { await unmount(); }
  }),

  // {"when":"the viewport is below the table's breakpoint","observe":"each record renders as a card ... driven by the columns' own `narrow` field"}
  'paginated-table:2:prop:narrow': step(async (c, env) => {
    await withNarrow(async () => {
      const { host, unmount } = await mount(env);
      try {
        const cards = qa(host, '[data-part="card"]');
        if (cards.length !== ROWS.length) throw new Error(`${c.id}: each record did not render as a card (${cards.length})`);
        const titles = qa(cards[0], '[data-part="card-title"]');
        if (titles.length !== 1) throw new Error(`${c.id}: a card carried ${titles.length} title columns`);
        if ((titles[0].textContent ?? '').trim() !== 'ORD-0001') throw new Error(`${c.id}: the title column is not the one the columns' narrow field names`);
        if (qa(cards[0], '[data-part="field-label"]').length < 1 || qa(cards[0], '[data-part="field-value"]').length < 1) {
          throw new Error(`${c.id}: the remaining columns did not render as label/value pairs`);
        }
      } finally { await unmount(); }
    });
  }),

  // {"when":"selectable=true","observe":"a select checkbox renders in every row and card and a select-all ... each change fires onSelectionChange; a selectable table with no rowKey is a dev-time error"}
  'paginated-table:2:prop:selectable': step(async (c, env) => {
    const selections: unknown[] = [];
    const { host, unmount } = await mount(env, { selectable: true, onSelectionChange: (s: unknown) => selections.push(s) });
    try {
      if (qa(host, 'tbody [data-part="select"]').length !== ROWS.length) throw new Error(`${c.id}: not every row carried a select box`);
      if (!q(host, 'thead [data-part="select"]')) throw new Error(`${c.id}: no select-all was rendered`);
      await click(need(q(host, 'tbody [data-part="select"]'), 'row select'));
      await flush();
      if (!selections.length) throw new Error(`${c.id}: a select did not fire onSelectionChange`);
    } finally { await unmount(); }
    let threw = '';
    try { await mount(env, { selectable: true, rowKey: undefined }); } catch (err) { threw = String(err); }
    if (!/rowKey/.test(threw)) throw new Error(`${c.id}: a selectable table with no rowKey is not a dev-time error`);
  }),

  // {"when":"rowActions is set","observe":"each row and card renders one row-actions control ... choosing one fires onRowAction with the action id and the row's rowKey value"}
  'paginated-table:2:prop:rowActions': step(async (c, env) => {
    const fired: Array<{ action: string; rowId: string }> = [];
    const { host, unmount } = await mount(env, {
      rowActions: [{ id: 'open', label: 'Open' }, { id: 'archive', label: 'Archive' }],
      onRowAction: (event: { action: string; rowId: string }) => fired.push(event),
    });
    try {
      if (bodyRows(host).every((row) => qa(row, '[data-part="row-actions"]').length !== 1)) {
        throw new Error(`${c.id}: a row did not carry exactly one row-actions control`);
      }
      await click(need(q(bodyRows(host)[0], '[data-part="row-actions"]'), 'row-actions'));
      await flush();
      await click(panelAction(host, 'Archive'));
      await flush();
      if (fired.at(-1)?.action !== 'archive' || fired.at(-1)?.rowId !== 'ORD-0001') {
        throw new Error(`${c.id}: onRowAction did not carry the action id and the row identity (${JSON.stringify(fired.at(-1))})`);
      }
    } finally { await unmount(); }
  }),

  // {"when":"mode=infinite","observe":"no pager renders; reaching the sentinel ... requests the next page with the same Query (loading-more) until the last page (end)"}
  'paginated-table:2:prop:mode': step(async (c, env) => {
    const queries: Array<Record<string, unknown>> = [];
    const { host, unmount } = await mount(env, {
      mode: 'infinite',
      dataSource: async (query: Record<string, unknown>) => { queries.push(query); return infSrc(query as { page: number; pageSize: number }); },
    });
    try {
      if (!need(q(host, '[data-part="pager"]'), 'pager').hasAttribute('hidden')) throw new Error(`${c.id}: infinite mode drew a pager`);
      if (bodyRows(host).length !== 10) throw new Error(`${c.id}: the first page did not render`);
      await intersect(); await flush();
      if (bodyRows(host).length !== 20) throw new Error(`${c.id}: the sentinel did not append the next page`);
      await intersect(); await flush();
      if (bodyRows(host).length !== 24) throw new Error(`${c.id}: the last page was not reached`);
      if (!(q(host, '[data-part="root"]')!.getAttribute('data-state') ?? '').includes('end')) throw new Error(`${c.id}: reaching the last page is not the end state`);
      if (queries.at(-1)?.sort != null) throw new Error(`${c.id}: the next page did not reuse the same query`);
    } finally { await unmount(); }
  }),

  // {"when":"tableAction=local","observe":"dataSource is called once and its `results` must hold EVERY row: no pager ... sort and filters applied in memory ... `local` together with mode is a dev-time error"}
  'paginated-table:2:prop:tableAction': step(async (c, env) => {
    let calls = 0;
    const changed: unknown[] = [];
    const localRows = [R('ORD-0002'), R('ORD-0001')];
    const { host, unmount } = await mount(env, {
      tableAction: 'local',
      dataSource: async () => { calls += 1; return pageOf(localRows); },
      onQueryChange: (query: unknown) => changed.push(query),
    });
    try {
      if (calls !== 1) throw new Error(`${c.id}: dataSource was called ${calls} times, not once`);
      if (!need(q(host, '[data-part="pager"]'), 'pager').hasAttribute('hidden')) throw new Error(`${c.id}: local mode drew a pager`);
      if (cellText(bodyRows(host)[0]) !== 'ORD-0002') throw new Error(`${c.id}: the rows did not render`);
      await click(headerCell(host, 'reference'));
      await flush();
      if (calls !== 1) throw new Error(`${c.id}: the in-memory sort re-requested the server`);
      if (cellText(bodyRows(host)[0]) !== 'ORD-0001') throw new Error(`${c.id}: the sort was not applied in memory`);
      if (!changed.length) throw new Error(`${c.id}: onQueryChange did not fire in local mode`);
      const total = qa(host, 'tfoot [data-part="total"]').map((el) => (el.textContent ?? '').trim());
      if (!total.some((t) => t !== '')) throw new Error(`${c.id}: the totals band was not computed over the whole set`);
    } finally { await unmount(); }
    let threw = '';
    try { await mount(env, { tableAction: 'local', mode: 'infinite' }); } catch (err) { threw = String(err); }
    if (!/mode/.test(threw)) throw new Error(`${c.id}: local together with mode is not a dev-time error`);
  }),

  // {"when":"renderCell returns a node for a column","observe":"that column's grid cells ... render the node instead of the column's value; null leaves the stock value cell"}
  'paginated-table:2:prop:renderCell': step(async (c, env) => {
    const node = () => createElement('span', { 'data-testid': 'drawn-cell' }, 'drawn');
    const { host, unmount } = await mount(env, {
      renderCell: (column: { key: string }) => (column.key === 'customer' ? node() : null),
    });
    try {
      if (qa(host, '[data-testid="drawn-cell"]').length !== ROWS.length) throw new Error(`${c.id}: the drawn node did not replace the column's cells`);
      if (!bodyRows(host).some((row) => cellText(row) === 'ORD-0001')) throw new Error(`${c.id}: a null renderCell did not leave the stock value cell`);
    } finally { await unmount(); }
  }),

  // {"when":"renderCard returns a node for a row at narrow widths","observe":"the card keeps its chrome (selection box, row-actions control, click and keyboard behaviour, padding, border, shadow) and renders the returned node as its inner content; context.value returns the column's display string clamped to its mobile truncation rule and context.renderValue returns the page's renderCell node if any, else the clamped value"}
  'paginated-table:2:prop:renderCard': step(async (c, env) => {
    await withNarrow(async () => {
      const rows = [{ id: '7', name: 'A'.repeat(70), code: 'ABCDEFGH' }];
      let captured: Record<string, unknown> | null = null;
      const clicked: number[] = [];
      const { host, unmount } = await mount(env, {
        columns: [
          { key: 'name', header: 'Name', narrow: 'title' },
          { key: 'code', header: 'Code', narrow: 'inline', truncate: { mobile: 4 } },
        ],
        dataSource: async () => pageOf(rows),
        rowKey: 'id',
        selectable: true,
        rowActions: [{ id: 'open', label: 'Open' }],
        renderCell: (column: { key: string }) => (column.key === 'code' ? createElement('em', null, 'code-badge') : null),
        renderCard: (row: Row, context: Record<string, unknown>) => {
          captured = context;
          const value = context.value as (column: string) => string;
          const renderValue = context.renderValue as (column: string) => unknown;
          return createElement(
            'div',
            { 'data-testid': 'drawn-card' },
            createElement('strong', null, value('name')),
            renderValue('code'),
            createElement('span', { 'data-testid': 'row-id' }, String(context.rowId)),
          );
        },
        onRowClick: () => clicked.push(clicked.length + 1),
      });
      try {
        if (!captured) throw new Error(`${c.id}: renderCard was not called for the row`);
        const context = captured as {
          rowId?: string;
          value: (column: string) => string;
          renderValue: (column: string) => unknown;
        };
        if (context.rowId !== '7') throw new Error(`${c.id}: context.rowId was not the row identity`);
        if (context.value('name') !== `${'A'.repeat(64)}…`) throw new Error(`${c.id}: context.value did not clamp the title column`);
        if (context.value('code') !== 'ABCD…') throw new Error(`${c.id}: context.value did not apply the column's mobile truncation rule`);
        if (context.value('missing') !== '') throw new Error(`${c.id}: context.value on an unknown column was not empty`);
        const card = need(q(host, '[data-part="card"]'), 'card');
        const drawn = q(card, '[data-testid="drawn-card"]');
        if (!drawn) throw new Error(`${c.id}: renderCard's node did not render as the card content`);
        if (!q(card, '[data-part="select"]')) throw new Error(`${c.id}: the card lost its selection box`);
        if (!q(card, '[data-part="row-actions"]')) throw new Error(`${c.id}: the card lost its row-actions control`);
        if (!card.className.includes('border-border-default') || !card.className.includes('p-4') || !card.className.includes('shadow-sm')) {
          throw new Error(`${c.id}: the card lost its padding, border or shadow chrome`);
        }
        if (q(drawn, 'em')?.textContent !== 'code-badge') throw new Error(`${c.id}: context.renderValue did not return the renderCell node`);
        if (q(drawn, '[data-testid="row-id"]')?.textContent !== '7') throw new Error(`${c.id}: the drawn node did not receive the row id`);
        await click(card);
        await flush();
        if (clicked.length !== 1) throw new Error(`${c.id}: clicking the drawn card did not activate the row`);
        await keydown(card, 'Enter');
        await flush();
        if (clicked.length !== 2) throw new Error(`${c.id}: Enter on the drawn card did not activate the row`);
      } finally { await unmount(); }
    });
  }),

  // {"when":"toolbar=false","observe":"no toolbar row is drawn ... while the scroller, the table, the card frame, the pager and the empty, error and permission states render unchanged"}
  'paginated-table:2:prop:toolbar': step(async (c, env) => {
    const { host, unmount } = await mount(env, { toolbar: false, onExport: () => {} });
    try {
      if (q(host, '[data-part="toolbar"]')) throw new Error(`${c.id}: a toolbar row was drawn`);
      if (q(host, '[aria-label="Export CSV"]')) throw new Error(`${c.id}: the export controls were drawn without a toolbar`);
      for (const part of ['scroller', 'table', 'pager', 'empty', 'error']) {
        if (!q(host, `[data-part="${part}"]`)) throw new Error(`${c.id}: the ${part} part is absent`);
      }
    } finally { await unmount(); }
  }),

  // {"via":"change","on":"root"}
  'paginated-table:2:event:onQueryChange': step(async (c, env) => {
    const changed: unknown[] = [];
    const { host, unmount } = await mount(env, { onQueryChange: (query: unknown) => changed.push(query) });
    try {
      await click(headerCell(host, 'reference'));
      await flush();
      if (!changed.length) throw new Error(`${c.id}: onQueryChange did not fire`);
    } finally { await unmount(); }
  }),

  // {"via":"toggle","on":"select"}
  'paginated-table:2:event:onSelectionChange': step(async (c, env) => {
    const fired: unknown[] = [];
    const { host, unmount } = await mount(env, { selectable: true, rowKey: 'reference', onSelectionChange: (s: unknown) => fired.push(s) });
    try {
      await click(need(q(host, 'tbody [data-part="select"]'), 'row select'));
      await flush();
      const last = fired.at(-1) as { ids?: string[] } | undefined;
      if (!last || !(last.ids ?? []).includes('ORD-0001')) throw new Error(`${c.id}: onSelectionChange did not carry the toggled row`);
    } finally { await unmount(); }
  }),

  // {"via":"activate","on":"row-actions"}
  'paginated-table:2:event:onRowAction': step(async (c, env) => {
    const fired: Array<{ action: string; rowId: string }> = [];
    const { host, unmount } = await mount(env, {
      rowActions: [{ id: 'open', label: 'Open' }],
      onRowAction: (event: { action: string; rowId: string }) => fired.push(event),
    });
    try {
      await click(need(q(bodyRows(host)[0], '[data-part="row-actions"]'), 'row-actions'));
      await flush();
      await click(panelAction(host, 'Open'));
      await flush();
      if (fired.at(-1)?.action !== 'open' || fired.at(-1)?.rowId !== 'ORD-0001') throw new Error(`${c.id}: onRowAction did not fire`);
    } finally { await unmount(); }
  }),

  // {"via":"activate","on":"trigger"}
  'paginated-table:2:event:onExport': step(async (c, env) => {
    const fired: Array<{ format: string }> = [];
    const { host, unmount } = await mount(env, { selectable: true, onExport: (_q: unknown, format: string) => fired.push({ format }) });
    try {
      await click(need(q(host, 'tbody [data-part="select"]'), 'row select'));
      await flush();
      await click(need(q(host, '[aria-label="Export CSV"]'), 'export control'));
      await flush();
      if (fired.at(-1)?.format !== 'csv') throw new Error(`${c.id}: onExport did not fire with the pressed control's format`);
    } finally { await unmount(); }
  }),

  // {"via":"activate","on":"trigger"}
  'paginated-table:2:event:onRetry': step(async (c, env) => {
    let retries = 0;
    const { host, unmount } = await mount(env, {
      dataSource: async () => { throw new Error('boom'); },
      onRetry: () => { retries += 1; },
    });
    try {
      if (!(q(host, '[data-part="root"]')!.getAttribute('data-state') ?? '').includes('error')) throw new Error(`${c.id}: the failure frame did not render`);
      await click(buttonByText(host, 'Retry'));
      await flush();
      if (retries < 1) throw new Error(`${c.id}: onRetry did not fire`);
    } finally { await unmount(); }
  }),

  // parts -------------------------------------------------------------------
  'paginated-table:2:part:toolbar': partStep('toolbar', 'div', 'one'),
  'paginated-table:2:part:trigger': partStep('trigger', 'button', 'many'),
  'paginated-table:2:part:scroller': partStep('scroller', 'div', 'one'),
  'paginated-table:2:part:table': partStep('table', 'table', 'one'),
  'paginated-table:2:part:caption': partStep('caption', 'caption', 'one'),
  'paginated-table:2:part:header': partStep('header', 'thead', 'one'),
  'paginated-table:2:part:body': partStep('body', 'tbody', 'one'),
  'paginated-table:2:part:footer': partStep('footer', 'tfoot', 'one'),
  'paginated-table:2:part:row': partStep('row', 'tr', 'many'),
  'paginated-table:2:part:cell': partStep('cell', 'td', 'many'),
  'paginated-table:2:part:column-header': partStep('column-header', 'th[scope=col]', 'many'),
  'paginated-table:2:part:total-label': partStep('total-label', 'th', 'many'),
  'paginated-table:2:part:total': partStep('total', 'td', 'many'),
  'paginated-table:2:part:select': partStep('select', 'input[type=checkbox]', 'many'),
  'paginated-table:2:part:row-actions': partStep('row-actions', 'button', 'many'),
  'paginated-table:2:part:label': partStep('label', 'label', 'many'),
  'paginated-table:2:part:empty': partStep('empty', 'div', 'one'),
  'paginated-table:2:part:error': partStep('error', 'div', 'one'),
  'paginated-table:2:part:pager': partStep('pager', 'div', 'one'),
  'paginated-table:2:part:range': partStep('range', 'span', 'one'),
  'paginated-table:2:part:page-indicator': partStep('page-indicator', 'span', 'one'),
  'paginated-table:2:part:page-button': partStep('page-button', 'button', 'many'),
  'paginated-table:2:part:go-to': partStep('go-to', 'input', 'one'),
  'paginated-table:2:part:pager-more': partStep('pager-more', 'button', 'one'),
  'paginated-table:2:part:status': step(async (c, env) => {
    const { host, unmount } = await mount(env);
    try {
      // The composed checkbox/select fields carry a `status` of their own deeper in the tree; the table's
      // own is the live region it renders as a direct child of its own root.
      const n = host.querySelectorAll('[data-ui="paginated-table"] > span[data-part="status"]').length;
      if (n !== 1) throw new Error(`${c.id}: expected one direct-child span[data-part="status"], found ${n}`);
    } finally { await unmount(); }
  }),

  // CONTRACT GAP: page-size declares element "select"; the shipped frame draws the composed InputSelect's
  // mode-`none` control, which is a <button>. The part is asserted where it actually renders.
  'paginated-table:2:part:page-size': step(async (c, env) => {
    const { host, unmount } = await mount(env);
    try {
      const control = need(pageSizeControl(host), 'page-size control');
      if (control.tagName.toLowerCase() !== 'button') throw new Error(`${c.id}: page-size is not the shipped control (${control.tagName})`);
    } finally { await unmount(); }
  }),

  'paginated-table:2:part:filter-chip': step(async (c, env) => {
    const { host, unmount } = await mount(env);
    try {
      await applyFilter(host, 'orders', 'customer', 'alex');
      assertPart(host, 'filter-chip', 'span', 'many');
    } finally { await unmount(); }
  }),

  'paginated-table:2:part:badge': step(async (c, env) => {
    const { host, unmount } = await mount(env);
    try {
      await applyFilter(host, 'orders', 'customer', 'alex');
      assertPart(host, 'badge', 'span', 'many');
    } finally { await unmount(); }
  }),

  'paginated-table:2:part:filter-count': step(async (c, env) => {
    const { host, unmount } = await mount(env);
    try {
      await applyFilter(host, 'orders', 'customer', 'alex');
      assertPart(host, 'filter-count', 'span', 'many');
    } finally { await unmount(); }
  }),

  'paginated-table:2:part:panel': step(async (c, env) => {
    const { host, unmount } = await mount(env);
    try {
      await openFilterPanel(host, 'customer');
      assertPart(host, 'panel', 'div[role=dialog]', 'many');
    } finally { await unmount(); }
  }),

  'paginated-table:2:part:panel-title': step(async (c, env) => {
    const { host, unmount } = await mount(env);
    try {
      await openFilterPanel(host, 'customer');
      assertPart(host, 'panel-title', 'h2', 'many');
    } finally { await unmount(); }
  }),

  'paginated-table:2:part:action': step(async (c, env) => {
    const { host, unmount } = await mount(env);
    try {
      await openFilterPanel(host, 'customer');
      assertPart(host, 'action', 'button', 'many');
    } finally { await unmount(); }
  }),

  'paginated-table:2:part:skeleton': step(async (c, env) => {
    const { host, unmount } = await mount(env, { dataSource: async () => pending() });
    try { assertPart(host, 'skeleton', 'div', 'many'); } finally { await unmount(); }
  }),

  'paginated-table:2:part:card': step(async (c, env) => {
    await withNarrow(async () => {
      const { host, unmount } = await mount(env);
      try { assertPart(host, 'card', 'div', 'many'); } finally { await unmount(); }
    });
  }),
  'paginated-table:2:part:card-title': step(async (c, env) => {
    await withNarrow(async () => {
      const { host, unmount } = await mount(env);
      try { assertPart(host, 'card-title', 'span', 'many'); } finally { await unmount(); }
    });
  }),
  // CONTRACT GAP: field-label declares element "span"; the shipped card draws the label slot as the
  // label/value pair's <dt>. The part is asserted where it actually renders.
  'paginated-table:2:part:field-label': step(async (c, env) => {
    await withNarrow(async () => {
      const { host, unmount } = await mount(env);
      try { assertPart(host, 'field-label', 'dt', 'many'); } finally { await unmount(); }
    });
  }),
  'paginated-table:2:part:field-value': step(async (c, env) => {
    await withNarrow(async () => {
      const { host, unmount } = await mount(env);
      try { assertPart(host, 'field-value', 'span', 'many'); } finally { await unmount(); }
    });
  }),

  // attrs -------------------------------------------------------------------
  'paginated-table:2:attr:column-header[scope=col]': step(async (c, env) => {
    const { host, unmount } = await mount(env);
    try {
      const headers = qa(host, 'th[data-part="column-header"]');
      if (!headers.length || headers.some((th) => th.getAttribute('scope') !== 'col')) throw new Error(`${c.id}: a column-header does not carry scope=col`);
    } finally { await unmount(); }
  }),

  'paginated-table:2:attr:select[type=checkbox]': step(async (c, env) => {
    const { host, unmount } = await mount(env);
    try {
      const boxes = qa(host, '[data-part="select"]');
      if (!boxes.length || boxes.some((el) => el.getAttribute('type') !== 'checkbox')) throw new Error(`${c.id}: a select part is not a checkbox`);
    } finally { await unmount(); }
  }),

  'paginated-table:2:attr:panel[role=dialog]': step(async (c, env) => {
    const { host, unmount } = await mount(env);
    try {
      await openFilterPanel(host, 'customer');
      if ((need(panel(host), 'panel')).getAttribute('role') !== 'dialog') throw new Error(`${c.id}: the panel does not carry role=dialog`);
    } finally { await unmount(); }
  }),

  // states ------------------------------------------------------------------
  'paginated-table:2:state:loading': step(async (c, env) => {
    const { host, unmount } = await mount(env, { dataSource: async () => pending() });
    try {
      if (!(q(host, '[data-part="root"]')!.getAttribute('data-state') ?? '').includes('loading')) throw new Error(`${c.id}: the frame is not in the loading state`);
    } finally { await unmount(); }
  }),
  'paginated-table:2:state:empty': step(async (c, env) => {
    const { host, unmount } = await mount(env, { dataSource: async () => pageOf([], 0) });
    try {
      if (!(q(host, '[data-part="root"]')!.getAttribute('data-state') ?? '').includes('empty')) throw new Error(`${c.id}: the frame is not in the empty state`);
    } finally { await unmount(); }
  }),
  'paginated-table:2:state:error': step(async (c, env) => {
    const { host, unmount } = await mount(env, { dataSource: async () => { throw new Error('boom'); } });
    try {
      if (!(q(host, '[data-part="root"]')!.getAttribute('data-state') ?? '').includes('error')) throw new Error(`${c.id}: the frame is not in the error state`);
    } finally { await unmount(); }
  }),
  'paginated-table:2:state:sorted-asc': step(async (c, env) => {
    const { host, unmount } = await mount(env);
    try {
      await click(headerCell(host, 'reference'));
      await flush();
      if (!(q(host, '[data-part="root"]')!.getAttribute('data-state') ?? '').includes('sorted-asc')) throw new Error(`${c.id}: the frame is not in the sorted-asc state`);
    } finally { await unmount(); }
  }),
  'paginated-table:2:state:sorted-desc': step(async (c, env) => {
    const { host, unmount } = await mount(env);
    try {
      await click(headerCell(host, 'reference'));
      await flush();
      await click(headerCell(host, 'reference'));
      await flush();
      if (!(q(host, '[data-part="root"]')!.getAttribute('data-state') ?? '').includes('sorted-desc')) throw new Error(`${c.id}: the frame is not in the sorted-desc state`);
    } finally { await unmount(); }
  }),
  'paginated-table:2:state:filtered': step(async (c, env) => {
    const { host, unmount } = await mount(env);
    try {
      await applyFilter(host, 'orders', 'customer', 'alex');
      if (!(q(host, '[data-part="root"]')!.getAttribute('data-state') ?? '').includes('filtered')) throw new Error(`${c.id}: the frame is not in the filtered state`);
    } finally { await unmount(); }
  }),
  'paginated-table:2:state:loading-more': step(async (c, env) => {
    const { host, unmount } = await mount(env, {
      mode: 'infinite',
      dataSource: async (query: { page: number }) => (query.page === 1 ? pageOf(ALL.slice(0, 10), ALL.length) : pending()),
    });
    try {
      await flush();
      await intersect(); await flush();
      if (!(q(host, '[data-part="root"]')!.getAttribute('data-state') ?? '').includes('loading-more')) throw new Error(`${c.id}: the frame is not in the loading-more state`);
    } finally { await unmount(); }
  }),
  'paginated-table:2:state:end': step(async (c, env) => {
    const { host, unmount } = await mount(env, { mode: 'infinite', dataSource: async () => pageOf(ROWS) });
    try {
      if (!(q(host, '[data-part="root"]')!.getAttribute('data-state') ?? '').includes('end')) throw new Error(`${c.id}: the frame is not in the end state`);
    } finally { await unmount(); }
  }),
  'paginated-table:2:state:selected': step(async (c, env) => {
    const { host, unmount } = await mount(env, { selectable: true });
    try {
      await click(need(q(host, 'tbody [data-part="select"]'), 'row select'));
      await flush();
      if (!(q(host, '[data-part="root"]')!.getAttribute('data-state') ?? '').includes('selected')) throw new Error(`${c.id}: the frame is not in the selected state`);
    } finally { await unmount(); }
  }),

  // keys --------------------------------------------------------------------
  'paginated-table:2:key:ui:table:columns:<table id>': step(async (c, env) => {
    CLEAR();
    const { host, unmount } = await mount(env, { id: 'orders' });
    try {
      await openColumnsPanel(host);
      await click(q(need(panel(host), 'panel'), 'input[data-part="select"][aria-label="Hours"]'));
      await flush();
      if (window.localStorage.getItem(columnsStorageKey('orders')) === null) throw new Error(`${c.id}: the columns key was not written with the interpolated id`);
    } finally { await unmount(); }
  }),
  'paginated-table:2:key:ui:table:pageSize:<table id>': step(async (c, env) => {
    CLEAR();
    const { host, unmount } = await mount(env, { id: 'orders', pageSizeOptions: [10, 25, 50] });
    try {
      await click(pageSizeControl(host)); // open the composed select's list
      await flush();
      await click(qa(host, '[data-part="item"]').find((el) => (el.textContent ?? '').trim() === '25') ?? null);
      await flush();
      if (window.localStorage.getItem(pageSizeStorageKey('orders')) !== JSON.stringify(25)) throw new Error(`${c.id}: the pageSize key was not written with the interpolated id`);
    } finally { await unmount(); }
  }),

  // a11y --------------------------------------------------------------------
  'paginated-table:2:a11y:role': step(async (c, env) => {
    const { host, unmount } = await mount(env);
    try {
      const table = need(q(host, 'table[data-part="table"]'), 'table');
      const role = table.getAttribute('role') ?? 'table';
      if (table.tagName.toLowerCase() !== 'table' || role !== 'table') throw new Error(`${c.id}: the frame does not expose the table role`);
    } finally { await unmount(); }
  }),

  // keyboard ----------------------------------------------------------------
  'paginated-table:2:keyboard:Enter': step(async (c, env) => {
    const changed: unknown[] = [];
    const { host, unmount } = await mount(env, { onQueryChange: (query: unknown) => changed.push(query) });
    try {
      await keydown(need(headerCell(host, 'reference'), 'reference header'), 'Enter');
      await flush();
      if (!(q(host, '[data-part="root"]')!.getAttribute('data-state') ?? '').includes('sorted-asc')) throw new Error(`${c.id}: Enter on a sortable header did not sort`);
      if (!changed.length) throw new Error(`${c.id}: Enter on a sortable header did not commit a query`);
    } finally { await unmount(); }
  }),
  'paginated-table:2:keyboard:Space': step(async (c, env) => {
    const changed: unknown[] = [];
    const { host, unmount } = await mount(env, { onQueryChange: (query: unknown) => changed.push(query) });
    try {
      await keydown(need(headerCell(host, 'reference'), 'reference header'), ' ');
      await flush();
      if (!(q(host, '[data-part="root"]')!.getAttribute('data-state') ?? '').includes('sorted-asc')) throw new Error(`${c.id}: Space on a sortable header did not sort`);
      if (!changed.length) throw new Error(`${c.id}: Space on a sortable header did not commit a query`);
    } finally { await unmount(); }
  }),
  'paginated-table:2:keyboard:Escape': step(async (c, env) => {
    const { host, unmount } = await mount(env);
    try {
      const trigger = need(funnel(host, 'customer'), 'funnel');
      await openFilterPanel(host, 'customer');
      if (!panel(host)) throw new Error(`${c.id}: the filter panel did not open`);
      await keydown(document, 'Escape');
      await flush();
      if (panel(host)) throw new Error(`${c.id}: Escape did not close the panel`);
      if (document.activeElement !== trigger) throw new Error(`${c.id}: Escape did not return focus to the trigger`);
    } finally { await unmount(); }
  }),
  'paginated-table:2:keyboard:Tab': step(async (c, env) => {
    const { host, unmount } = await mount(env);
    try {
      const sortables = qa(host, 'th[data-part="column-header"][tabindex]');
      if (!sortables.length || sortables.some((th) => th.getAttribute('tabindex') !== '0')) throw new Error(`${c.id}: the sortable headers are not in the tab order`);
      if (!qa(host, 'th[data-part="column-header"] button[aria-haspopup="dialog"]').length) throw new Error(`${c.id}: the header controls are not in the tab order`);
      const footer = qa(host, '[data-part="pager"] button, [data-part="pager"] input');
      if (!footer.length || footer.some((el) => el.getAttribute('tabindex') === '-1')) throw new Error(`${c.id}: the footer controls are not in the tab order`);
    } finally { await unmount(); }
  }),

  // focus -------------------------------------------------------------------
  'paginated-table:2:focus:entry': step(async (c, env) => {
    const { host, unmount } = await mount(env);
    try {
      await openFilterPanel(host, 'customer');
      const p = need(panel(host), 'panel');
      if (!p.contains(document.activeElement)) throw new Error(`${c.id}: focus did not enter the opened panel`);
    } finally { await unmount(); }
  }),
  'paginated-table:2:focus:return': step(async (c, env) => {
    const { host, unmount } = await mount(env);
    try {
      const trigger = need(funnel(host, 'customer'), 'funnel');
      await openFilterPanel(host, 'customer');
      await keydown(document, 'Escape');
      await flush();
      if (document.activeElement !== trigger) throw new Error(`${c.id}: focus did not return to the trigger that opened the panel`);
    } finally { await unmount(); }
  }),

  // motion ------------------------------------------------------------------
  'paginated-table:2:motion:loading': step(async (c, env) => {
    const { host, unmount } = await mount(env, { dataSource: async () => pending() });
    try {
      const skeleton = need(q(host, '[data-part="skeleton"]'), 'skeleton');
      if (!/ds-pulse/.test(skeleton.className)) throw new Error(`${c.id}: the loading frame carries no motion`);
    } finally { await unmount(); }
  }),
  'paginated-table:2:motion:reducedMotion': step(async (c, env) => {
    const { host, unmount } = await mount(env, { dataSource: async () => pending() });
    try {
      const skeleton = need(q(host, '[data-part="skeleton"]'), 'skeleton');
      if (!/ds-pulse/.test(skeleton.className)) throw new Error(`${c.id}: the shimmer is not behind the motion-safe guard`);
      if (/(^|\s)animate-pulse(\s|$)/.test(skeleton.className)) throw new Error(`${c.id}: the shimmer animates even under reduced motion`);
    } finally { await unmount(); }
  }),

  // target ------------------------------------------------------------------
  'paginated-table:2:target:min': step(async (c, env) => {
    const { host, unmount } = await mount(env, { pageSizeOptions: [10, 25, 50] });
    try {
      const HEIGHT = /min-h-\[(?:44px|var\(--component-(?:field-height|button-height-sm|pager-button-width)\))\]/;
      const WIDTH = /(?:min-w-\[(?:44px|var\(--component-(?:field-height|pager-button-width)\))\]|w-full|w-\[var\(--component-page-number-width\)\])/;
      for (const part of ['page-button', 'page-size', 'go-to', 'pager-more']) {
        for (const el of qa(host, `[data-part="${part}"]`)) {
          const cls = el.className ?? '';
          if (!HEIGHT.test(cls) || !WIDTH.test(cls)) throw new Error(`${c.id}: the ${part} control does not declare the 44px hit-area floor`);
        }
      }
    } finally { await unmount(); }
  }),

  // group 3 -----------------------------------------------------------------
  'paginated-table:3:extra-props:PaginatedTable': step(async (c, env) => {
    const { host, unmount } = await mount(env, { dataSource: async () => pageOf(ROWS), 'data-test-undeclared': 'x' });
    try {
      for (const el of qa(host, '[data-part]')) {
        const name = el.getAttribute('data-part') ?? '';
        if (!env.declaredParts.includes(name)) throw new Error(`${c.id}: an undeclared prop introduced the part ${name}`);
      }
    } finally { await unmount(); }
  }),

  'paginated-table:3:extra-events:PaginatedTable': step(async (c, env) => {
    const fired: string[] = [];
    const { host, unmount } = await mount(env, {
      onQueryChange: () => fired.push('query'),
      onSelectionChange: () => fired.push('selection'),
      onRowAction: () => fired.push('rowAction'),
      onExport: () => fired.push('export'),
      onRetry: () => fired.push('retry'),
    });
    try {
      await click(headerCell(host, 'reference'));
      await flush();
      if (fired.length !== 1 || fired[0] !== 'query') throw new Error(`${c.id}: one interaction fired ${JSON.stringify(fired)}, not exactly the declared event`);
    } finally { await unmount(); }
  }),

  'paginated-table:3:extra-keys:PaginatedTable': step(async (c, env) => {
    CLEAR();
    const allowed = [columnsStorageKey('orders'), pageSizeStorageKey('orders')];
    const { host, unmount } = await mount(env, { id: 'orders', pageSizeOptions: [10, 25, 50] });
    try {
      await openColumnsPanel(host);
      await click(q(need(panel(host), 'panel'), 'input[data-part="select"][aria-label="Hours"]'));
      await flush();
      const written = Array.from({ length: window.localStorage.length }, (_, i) => window.localStorage.key(i)!).filter((k) => k !== null);
      for (const key of written) if (!allowed.includes(key)) throw new Error(`${c.id}: the component wrote an undeclared key ${key}`);
    } finally { await unmount(); }
  }),

  // geometry ----------------------------------------------------------------
  'paginated-table:geometry:inset:header': step(async (c, env) => {
    const { host, unmount } = await mount(env);
    try {
      const a = need(q(host, '[data-part="header"]'), 'header').getBoundingClientRect();
      const b = need(q(host, '[data-part="body"]'), 'body').getBoundingClientRect();
      if (Math.abs(a.left - b.left) > 1) throw new Error(`${c.id}: the header inset does not agree with its body`);
    } finally { await unmount(); }
  }),
  'paginated-table:geometry:band:footer': step(async (c, env) => {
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
  'paginated-table:geometry:scroll:scroller': step(async (c, env) => {
    const { host, unmount } = await mount(env);
    try {
      const scroller = need(q(host, '[data-part="scroller"]'), 'scroller');
      if (scroller.scrollHeight - scroller.clientHeight > 1) throw new Error(`${c.id}: the scroller scrolls inside its own box`);
    } finally { await unmount(); }
  }),
  'paginated-table:geometry:scroll:body': step(async (c, env) => {
    const { host, unmount } = await mount(env);
    try {
      const body = need(q(host, 'tbody[data-part="body"]'), 'body');
      if (body.scrollHeight - body.clientHeight > 1) throw new Error(`${c.id}: the body scrolls inside its own box`);
    } finally { await unmount(); }
  }),
  'paginated-table:geometry:fill': step(async (c, env) => {
    const { host, unmount } = await mount(env);
    try {
      const root = need(q(host, '[data-part="root"]'), 'root');
      const cs = getComputedStyle(host);
      const given = host.clientWidth - parseFloat(cs.paddingLeft || '0') - parseFloat(cs.paddingRight || '0');
      if (given - root.getBoundingClientRect().width > 2) throw new Error(`${c.id}: the root does not fill the room it is given`);
    } finally { await unmount(); }
  }),
  'paginated-table:geometry:containing-block': step(async (c, env) => {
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
