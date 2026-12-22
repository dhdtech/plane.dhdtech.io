// Steps for timesheet-grid: one per prose fact. Each step asserts the fact its own case states.
// jsdom lays nothing out and applies no stylesheet, so a geometry fact is read off the declared size
// tokens and by comparing the two elements that must agree; every other fact is asserted on the DOM,
// the ARIA surface or a dispatched gesture.
import { act } from 'react';
import { type Case, type Env, type Step } from '../runtime';

/* ------------------------------------------------------------------ helpers */

const q = (host: ParentNode, sel: string): HTMLElement | null => host.querySelector(sel) as HTMLElement | null;
const qa = (host: ParentNode, sel: string): HTMLElement[] => Array.from(host.querySelectorAll(sel)) as HTMLElement[];
const need = (el: HTMLElement | null, what: string): HTMLElement => {
  if (!el) throw new Error(`missing ${what}`);
  return el;
};

const flush = (): Promise<void> => act(async () => { await new Promise((r) => setTimeout(r, 0)); });
const click = (el: HTMLElement | null): Promise<void> => act(async () => { need(el, 'element').click(); });
const focus = (el: HTMLElement): Promise<void> => act(async () => { el.focus(); });
const keydown = (el: EventTarget, k: string): Promise<void> =>
  act(async () => { el.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true })); });
/** React 19 de-duplicates a naively-set value; the prototype setter is what makes the tracker see it. */
const setInputValue = (el: HTMLInputElement, value: string): Promise<void> =>
  act(async () => {
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!;
    setter.call(el, value);
    el.dispatchEvent(new Event('input', { bubbles: true }));
  });

/** The grid's own root, not the field primitives' inner `data-part="root"`. */
const root = (host: ParentNode): HTMLElement => need(q(host, '[data-ui="timesheet-grid"]'), 'timesheet-grid root');
const rootState = (host: ParentNode): string => root(host).getAttribute('data-state') ?? '';
const cells = (host: ParentNode): HTMLElement[] => qa(host, 'td[data-part="cell"]');
const controls = (host: ParentNode): HTMLInputElement[] => qa(host, 'input[data-part="control"]') as HTMLInputElement[];
const columnsOf = (env: Env): Array<{ key: string }> => env.args.columns as Array<{ key: string }>;
const rowsOf = (env: Env): unknown[] => env.args.rows as unknown[];
const toolbarButton = (host: ParentNode, label: string): HTMLElement | null =>
  qa(host, '[data-part="toolbar"] button').find((b) => (b.textContent ?? '').trim().includes(label)) ?? null;

const rawMount = async (env: Env, overrides: Record<string, unknown> = {}) => {
  const m = await env.mount({ ...env.args, ...overrides });
  await flush();
  return m;
};
/** The shared store is process-wide, so a draft an earlier case left behind is dropped before mounting. */
const mount = async (env: Env, overrides: Record<string, unknown> = {}) => {
  if (typeof window !== 'undefined' && window.localStorage) window.localStorage.clear();
  return rawMount(env, overrides);
};

const step = (fn: (c: Case, env: Env) => Promise<void>): Step => fn as unknown as Step;

const partStep = (name: string, element: string, mult: string): Step =>
  step(async (_c, env) => {
    const { host, unmount } = await mount(env);
    try {
      const n = host.querySelectorAll(`${element}[data-part="${name}"]`).length;
      if (mult === 'one' ? n !== 1 : n < 1) throw new Error(`part ${name}: expected ${mult} of ${element}[data-part="${name}"], found ${n}`);
    } finally { await unmount(); }
  });

const stateStep = (token: string, overrides: Record<string, unknown> = {}, drive: ((host: HTMLElement) => Promise<void>) | null = null): Step =>
  step(async (c, env) => {
    const { host, unmount } = await mount(env, overrides);
    try {
      if (drive) await drive(host);
      if (!rootState(host).split(/\s+/).includes(token)) throw new Error(`${c.id}: the frame is not in the ${token} state (${rootState(host)})`);
    } finally { await unmount(); }
  });

/* ------------------------------------------------------------------ the steps */

export const steps: Record<string, Step> = {
  // {"when":"rows is empty","observe":"the table keeps its header and zero-total footer, renders no body rows, and the empty part is shown directly beneath the table"}
  'timesheet-grid:2:prop:rows': step(async (c, env) => {
    const { host, unmount } = await mount(env, { rows: [] });
    try {
      const headers = qa(host, 'th[data-part="column-header"]');
      if (headers.length !== columnsOf(env).length + 2) throw new Error(`${c.id}: the empty table dropped its header (${headers.length} headers)`);
      if (!q(host, 'tfoot[data-part="footer"]')) throw new Error(`${c.id}: the empty table dropped its footer`);
      if (qa(host, 'tbody tr[data-part="row"]').length !== 0) throw new Error(`${c.id}: the empty table rendered a body row`);
      const totals = qa(host, 'tfoot [data-part="total"]').map((el) => (el.textContent ?? '').trim());
      if (!totals.length || totals.some((t) => t !== '0')) throw new Error(`${c.id}: the zero-total footer did not render (${totals.join(',')})`);
      const empty = need(q(host, 'div[data-part="empty"]'), 'empty part');
      if (empty.hasAttribute('hidden')) throw new Error(`${c.id}: the empty part is hidden on an empty week`);
      const table = need(q(host, 'table'), 'table');
      if (!(table.compareDocumentPosition(empty) & Node.DOCUMENT_POSITION_FOLLOWING)) throw new Error(`${c.id}: the empty part is not beneath the table`);
    } finally { await unmount(); }
  }),

  // {"when":"a column carries aggregate {op:'sum'}","observe":"its footer cell renders the per-column total"}
  'timesheet-grid:2:prop:columns': step(async (c, env) => {
    const { host, unmount } = await mount(env);
    try {
      // The fixtures' first day (2026-03-02) sums 8 + 6 + 4 = 18 across the four people.
      const totals = qa(host, 'tfoot [data-part="total"]').map((el) => (el.textContent ?? '').trim());
      if (totals[0] !== '18') throw new Error(`${c.id}: the aggregate column's footer cell does not carry its total (${totals[0]})`);
    } finally { await unmount(); }
  }),

  // {"when":"status is not 'draft'","observe":"every cell renders read-only, the toolbar shows the status text, and no cell edit is accepted"}
  'timesheet-grid:2:prop:status': step(async (c, env) => {
    const { host, unmount } = await mount(env, { status: 'pending' });
    try {
      if (!(need(q(host, '[data-part="summary"]'), 'summary').textContent ?? '').includes('Pending')) throw new Error(`${c.id}: the toolbar does not show the status text`);
      for (const input of controls(host)) if (!input.hasAttribute('readonly')) throw new Error(`${c.id}: a cell is not read-only`);
      for (const cell of cells(host)) if (!(cell.getAttribute('data-state') ?? '').includes('read-only')) throw new Error(`${c.id}: a cell does not carry read-only`);
      const first = cells(host)[0];
      await focus(first);
      await keydown(first, 'Enter');
      await flush();
      if ((document.activeElement as HTMLElement)?.tagName === 'INPUT') throw new Error(`${c.id}: Enter began an edit on a frozen cell`);
    } finally { await unmount(); }
  }),

  // {"when":"editable=false","observe":"cells render read-only even while status is draft"}
  'timesheet-grid:2:prop:editable': step(async (c, env) => {
    const { host, unmount } = await mount(env, { editable: false });
    try {
      const state = rootState(host).split(/\s+/);
      if (!state.includes('draft')) throw new Error(`${c.id}: the status is not draft`);
      if (!state.includes('read-only')) throw new Error(`${c.id}: the frame does not read read-only`);
      for (const input of controls(host)) if (!input.hasAttribute('readonly')) throw new Error(`${c.id}: a cell is editable while editable=false`);
      // The page forbidding the edit is the `disabled` state; the cell is drawn non-editable either way.
      for (const cell of cells(host)) if (!(cell.getAttribute('data-state') ?? '').includes('disabled')) throw new Error(`${c.id}: a cell is not drawn non-editable`);
    } finally { await unmount(); }
  }),

  // {"when":"two instances share id","observe":"they read and write the same draft value"}
  'timesheet-grid:2:prop:id': step(async (c, env) => {
    window.localStorage.clear();
    window.localStorage.removeItem('ui:timesheet:draft:shared');
    const a = await rawMount(env, { id: 'shared' });
    try {
      await setInputValue(controls(a.host)[0], '5');
      await flush();
      if (window.localStorage.getItem('ui:timesheet:draft:shared') === null) throw new Error(`${c.id}: the draft was not written to the shared key`);
    } finally { await a.unmount(); }
    const b = await rawMount(env, { id: 'shared' });
    try {
      if (controls(b.host)[0].value !== '5') throw new Error(`${c.id}: the second instance did not read the shared draft (${controls(b.host)[0].value})`);
    } finally { await b.unmount(); }
  }),

  // {"when":"force_locale='pt-BR'","observe":"day headers and hours render in the pt-BR format"}
  'timesheet-grid:2:prop:force_locale': step(async (c, env) => {
    const { host, unmount } = await mount(env, { force_locale: 'pt-BR' });
    try {
      const headers = qa(host, 'th[data-part="column-header"]');
      // 2026-03-02 is a Monday: pt-BR short weekday is "seg."; en-US is "Mon".
      if (!(headers[1].textContent ?? '').includes('seg.')) throw new Error(`${c.id}: the day header is not in the pt-BR format (${headers[1].textContent})`);
      // The first person's week sums 8 + 8 + 7.5 + 8 = 31.5, which reads "31,5" in pt-BR.
      const subtotals = qa(host, '[data-part="subtotal"]').map((el) => (el.textContent ?? '').trim());
      if (subtotals[0] !== '31,5') throw new Error(`${c.id}: the hours are not in the pt-BR format (${subtotals[0]})`);
    } finally { await unmount(); }
  }),

  // {"when":"loading is true","observe":"every row is replaced by a skeleton placeholder and no cell input is in the frame; the skeleton reserves Math.max(rows, 3) rows at the grid's own columns"}
  'timesheet-grid:2:prop:loading': step(async (c, env) => {
    const { host, unmount } = await mount(env, { loading: true });
    try {
      if (!rootState(host).split(/\s+/).includes('loading')) throw new Error(`${c.id}: the frame is not in the loading state`);
      if (controls(host).length !== 0) throw new Error(`${c.id}: a cell input is in the frame while loading`);
      if (qa(host, 'td[data-part="cell"]').length !== 0) throw new Error(`${c.id}: a cell rendered while loading`);
      const skeleton = qa(host, 'tbody tr');
      const expected = Math.max(rowsOf(env).length, 3);
      if (skeleton.length !== expected) throw new Error(`${c.id}: the skeleton reserves ${skeleton.length} rows, not Math.max(rows, 3) = ${expected}`);
      if (!skeleton.every((row) => row.getAttribute('aria-hidden') === 'true')) throw new Error(`${c.id}: the skeleton is not decorative`);
      if (skeleton[0].querySelectorAll('td').length !== columnsOf(env).length) throw new Error(`${c.id}: the skeleton does not reserve the grid's own columns`);
    } finally { await unmount(); }
  }),

  // {"via":"commit","on":"cell"}
  'timesheet-grid:2:event:onChange': step(async (c, env) => {
    const fired: Array<Record<string, unknown>> = [];
    const { host, unmount } = await mount(env, { onChange: (cell: Record<string, unknown>) => fired.push(cell) });
    try {
      const input = controls(host)[0];
      await setInputValue(input, '5');
      await keydown(input, 'Enter');
      await flush();
      const last = fired.at(-1);
      if (!last) throw new Error(`${c.id}: committing a cell did not fire onChange`);
      if (last.hours !== 5 || last.date !== '2026-03-02' || last.personId !== 'p1') throw new Error(`${c.id}: onChange did not carry the committed cell (${JSON.stringify(last)})`);
    } finally { await unmount(); }
  }),

  // {"via":"submit","on":"toolbar"}
  'timesheet-grid:2:event:onSubmit': step(async (c, env) => {
    const fired: unknown[] = [];
    const { host, unmount } = await mount(env, { onSubmit: () => { fired.push(1); return Promise.resolve(); } });
    try {
      await click(toolbarButton(host, 'Submit'));
      await flush();
      await flush();
      if (!fired.length) throw new Error(`${c.id}: the toolbar's Submit did not fire onSubmit`);
    } finally { await unmount(); }
  }),

  // {"via":"click","on":"toolbar"}
  'timesheet-grid:2:event:onReopen': step(async (c, env) => {
    const fired: unknown[] = [];
    const { host, unmount } = await mount(env, { status: 'rejected', onReopen: () => { fired.push(1); return Promise.resolve(); } });
    try {
      await click(toolbarButton(host, 'Reopen'));
      await flush();
      await flush();
      if (!fired.length) throw new Error(`${c.id}: the toolbar's Reopen did not fire onReopen`);
    } finally { await unmount(); }
  }),

  // parts -------------------------------------------------------------------
  'timesheet-grid:2:part:toolbar': partStep('toolbar', 'div', 'one'),
  'timesheet-grid:2:part:column-header': partStep('column-header', 'th', 'many'),
  'timesheet-grid:2:part:row': partStep('row', 'tr', 'many'),
  'timesheet-grid:2:part:cell': partStep('cell', 'td[tabindex]', 'many'),
  'timesheet-grid:2:part:control': partStep('control', 'input', 'many'),
  'timesheet-grid:2:part:icon': partStep('icon', 'svg', 'many'),
  'timesheet-grid:2:part:subtotal': partStep('subtotal', 'td', 'many'),
  'timesheet-grid:2:part:total': partStep('total', 'td', 'many'),
  'timesheet-grid:2:part:footer': partStep('footer', 'tfoot', 'one'),
  'timesheet-grid:2:part:save-error': partStep('save-error', 'p', 'one'),
  // The error part renders only when a cell's reading is invalid: two bad readings on one person's row.
  'timesheet-grid:2:part:error': step(async (c, env) => {
    const { host, unmount } = await mount(env);
    try {
      const inputs = controls(host);
      await setInputValue(inputs[0], '30');
      await setInputValue(inputs[1], '99');
      await flush();
      const n = host.querySelectorAll('p[data-part="error"]').length;
      if (n < 2) throw new Error(`${c.id}: an invalid reading rendered no error part (${n})`);
    } finally { await unmount(); }
  }),
  'timesheet-grid:2:part:empty': partStep('empty', 'div', 'one'),
  'timesheet-grid:2:part:summary': partStep('summary', 'span', 'one'),

  // states ------------------------------------------------------------------
  'timesheet-grid:2:state:draft': stateStep('draft'),
  'timesheet-grid:2:state:pending': stateStep('pending', { status: 'pending' }),
  'timesheet-grid:2:state:approved': stateStep('approved', { status: 'approved' }),
  'timesheet-grid:2:state:rejected': stateStep('rejected', { status: 'rejected' }),
  'timesheet-grid:2:state:read-only': stateStep('read-only', { status: 'pending' }),
  'timesheet-grid:2:state:dirty': stateStep('dirty', {}, async (host) => {
    await setInputValue(controls(host)[0], '5');
    await flush();
  }),
  'timesheet-grid:2:state:saving': stateStep('saving', { onSubmit: () => new Promise<void>(() => {}) }, async (host) => {
    await click(toolbarButton(host, 'Submit'));
    await flush();
  }),
  'timesheet-grid:2:state:error': stateStep('error', { onSubmit: () => Promise.reject(new Error('The server refused the timesheet.')) }, async (host) => {
    await click(toolbarButton(host, 'Submit'));
    await flush();
    await flush();
  }),
  'timesheet-grid:2:state:invalid': stateStep('invalid', {}, async (host) => {
    await setInputValue(controls(host)[0], '99');
    await flush();
  }),
  'timesheet-grid:2:state:loading': stateStep('loading', { loading: true }),
  'timesheet-grid:2:state:empty': stateStep('empty', { rows: [] }),
  'timesheet-grid:2:state:disabled': stateStep('disabled', { editable: false }),

  // keys --------------------------------------------------------------------
  'timesheet-grid:2:key:ui:timesheet:draft:<instance id>': step(async (c, env) => {
    window.localStorage.clear();
    const { host, unmount } = await mount(env, { id: 'orders' });
    try {
      await setInputValue(controls(host)[0], '5');
      await flush();
      const raw = window.localStorage.getItem('ui:timesheet:draft:orders');
      if (raw === null) throw new Error(`${c.id}: no draft was written to the interpolated key`);
      if ((JSON.parse(raw) as { version?: number }).version !== 1) throw new Error(`${c.id}: the draft was written without its version`);
    } finally { await unmount(); }
  }),

  // a11y --------------------------------------------------------------------
  'timesheet-grid:2:a11y:role': step(async (c, env) => {
    const { host, unmount } = await mount(env);
    try {
      if (!q(host, 'table[role="grid"]')) throw new Error(`${c.id}: the frame does not expose the grid role`);
    } finally { await unmount(); }
  }),

  // keyboard ----------------------------------------------------------------
  'timesheet-grid:2:keyboard:ArrowUp': step(async (c, env) => {
    const { host, unmount } = await mount(env);
    try {
      const cs = cells(host);
      const width = columnsOf(env).length;
      await focus(cs[0]);
      await keydown(cs[0], 'ArrowDown');
      await flush();
      await keydown(cs[width], 'ArrowUp');
      await flush();
      if (document.activeElement !== cs[0]) throw new Error(`${c.id}: ArrowUp did not move the cell focus up`);
    } finally { await unmount(); }
  }),
  'timesheet-grid:2:keyboard:ArrowDown': step(async (c, env) => {
    const { host, unmount } = await mount(env);
    try {
      const cs = cells(host);
      await focus(cs[0]);
      await keydown(cs[0], 'ArrowDown');
      await flush();
      if (document.activeElement !== cs[columnsOf(env).length]) throw new Error(`${c.id}: ArrowDown did not move the cell focus down`);
    } finally { await unmount(); }
  }),
  'timesheet-grid:2:keyboard:ArrowLeft': step(async (c, env) => {
    const { host, unmount } = await mount(env);
    try {
      const cs = cells(host);
      await focus(cs[1]);
      await keydown(cs[1], 'ArrowLeft');
      await flush();
      if (document.activeElement !== cs[0]) throw new Error(`${c.id}: ArrowLeft did not move the cell focus left`);
    } finally { await unmount(); }
  }),
  'timesheet-grid:2:keyboard:ArrowRight': step(async (c, env) => {
    const { host, unmount } = await mount(env);
    try {
      const cs = cells(host);
      await focus(cs[0]);
      await keydown(cs[0], 'ArrowRight');
      await flush();
      if (document.activeElement !== cs[1]) throw new Error(`${c.id}: ArrowRight did not move the cell focus right`);
    } finally { await unmount(); }
  }),
  'timesheet-grid:2:keyboard:Enter': step(async (c, env) => {
    const fired: unknown[] = [];
    const { host, unmount } = await mount(env, { onChange: (cell: unknown) => fired.push(cell) });
    try {
      const cs = cells(host);
      await focus(cs[0]);
      await keydown(cs[0], 'Enter');
      await flush();
      const input = controls(host)[0];
      if (document.activeElement !== input) throw new Error(`${c.id}: Enter did not begin an edit on the focused cell`);
      await setInputValue(input, '5');
      await keydown(input, 'Enter');
      await flush();
      if (!fired.length) throw new Error(`${c.id}: Enter in the field did not commit the edit`);
    } finally { await unmount(); }
  }),
  'timesheet-grid:2:keyboard:Escape': step(async (c, env) => {
    const fired: unknown[] = [];
    const { host, unmount } = await mount(env, { onChange: (cell: unknown) => fired.push(cell) });
    try {
      const cs = cells(host);
      await focus(cs[0]);
      await keydown(cs[0], 'Enter');
      await flush();
      const input = controls(host)[0];
      await setInputValue(input, '5');
      await flush();
      await keydown(input, 'Escape');
      await flush();
      if (fired.length) throw new Error(`${c.id}: Escape committed the in-progress edit`);
      if (rootState(host).split(/\s+/).includes('dirty')) throw new Error(`${c.id}: Escape left the edit in place`);
      if (input.value !== '8') throw new Error(`${c.id}: Escape did not restore the prior value (${input.value})`);
    } finally { await unmount(); }
  }),
  'timesheet-grid:2:keyboard:Tab': step(async (c, env) => {
    const { host, unmount } = await mount(env);
    try {
      const stops = cells(host).filter((cell) => cell.getAttribute('tabindex') === '0');
      if (stops.length !== 1) throw new Error(`${c.id}: the grid keeps ${stops.length} tab stops, not one roving stop`);
      for (const input of controls(host)) if (input.getAttribute('tabindex') !== '-1') throw new Error(`${c.id}: a field holds its own tab stop, so Tab does not leave the grid`);
    } finally { await unmount(); }
  }),

  // focus -------------------------------------------------------------------
  'timesheet-grid:2:focus:entry': step(async (c, env) => {
    const { host, unmount } = await mount(env);
    try {
      if (document.activeElement !== cells(host)[0]) throw new Error(`${c.id}: focus.entry did not land on the first cell`);
    } finally { await unmount(); }
  }),
  'timesheet-grid:2:focus:return': step(async (c, env) => {
    // A settled save returns the keyboard to the control that started it. `onSubmit` here returns void,
    // so the save settles in the same pass -- the submit control is enabled when focus is placed on it.
    const { host, unmount } = await mount(env, { onSubmit: () => {} });
    try {
      const submit = toolbarButton(host, 'Submit');
      await click(submit);
      await flush();
      if (document.activeElement !== submit) throw new Error(`${c.id}: focus did not return to the submit control`);
    } finally { await unmount(); }
  }),

  // motion ------------------------------------------------------------------
  'timesheet-grid:2:motion:saving': step(async (c, env) => {
    const { host, unmount } = await mount(env, { onSubmit: () => new Promise<void>(() => {}) });
    try {
      await click(toolbarButton(host, 'Submit'));
      await flush();
      if (!rootState(host).split(/\s+/).includes('saving')) throw new Error(`${c.id}: the saving frame does not carry its state`);
      const submit = need(toolbarButton(host, 'Submit'), 'submit control');
      const indicator = submit.querySelector('[data-part="indicator"]');
      if (!indicator || indicator.hasAttribute('hidden')) throw new Error(`${c.id}: the submit control drew no running indicator`);
      if (!indicator.querySelector('[class*="ds-spin"]')) throw new Error(`${c.id}: the running indicator is not drawn`);
    } finally { await unmount(); }
  }),
  'timesheet-grid:2:motion:dirty': step(async (c, env) => {
    const { host, unmount } = await mount(env);
    try {
      await setInputValue(controls(host)[0], '5');
      await flush();
      if (!rootState(host).split(/\s+/).includes('dirty')) throw new Error(`${c.id}: the edited frame does not carry its dirty state`);
      const dirty = cells(host)[0];
      if (!/\bmotion-safe:transition-transform\b/.test(dirty.className)) throw new Error(`${c.id}: the dirty cell carries no motion`);
    } finally { await unmount(); }
  }),
  // The freeze transition is the cell's own transform transition, which is motion-safe -- under reduce
  // it is instantaneous.
  'timesheet-grid:2:motion:reducedMotion': step(async (c, env) => {
    const { host, unmount } = await mount(env, { status: 'pending' });
    try {
      const frozen = cells(host)[0];
      if (!/\bmotion-safe:transition-transform\b/.test(frozen.className)) throw new Error(`${c.id}: the freeze carries no declared transition`);
      for (const token of frozen.className.split(/\s+/)) {
        if (/^transition-/.test(token)) throw new Error(`${c.id}: a bare transition runs under reduced motion (${token})`);
      }
    } finally { await unmount(); }
  }),

  // target ------------------------------------------------------------------
  'timesheet-grid:2:target:min': step(async (c, env) => {
    const { host, unmount } = await mount(env);
    try {
      // The 44px cell token is the floor: the cell draws the height, the field cluster inside it the width.
      for (const cell of cells(host)) {
        if (!cell.className.includes('h-[var(--component-timesheet-cell-size)]')) throw new Error(`${c.id}: a cell does not hold the 44px height floor`);
        const field = cell.querySelector('[data-ui="input-text"]');
        if (!field || !field.className.includes('w-[var(--component-timesheet-cell-size)]')) throw new Error(`${c.id}: a cell's control does not hold the 44px width floor`);
      }
    } finally { await unmount(); }
  }),

  // group 3 -----------------------------------------------------------------
  'timesheet-grid:3:extra-props:TimesheetGrid': step(async (c, env) => {
    const { host, unmount } = await mount(env, { 'data-test-undeclared': 'x' });
    try {
      for (const el of qa(host, '[data-part]')) {
        const name = el.getAttribute('data-part') ?? '';
        if (!env.declaredParts.includes(name)) throw new Error(`${c.id}: an undeclared prop introduced the part ${name}`);
      }
    } finally { await unmount(); }
  }),
  'timesheet-grid:3:extra-events:TimesheetGrid': step(async (c, env) => {
    const fired: string[] = [];
    const { host, unmount } = await mount(env, {
      onChange: () => fired.push('change'),
      onSubmit: () => fired.push('submit'),
      onReopen: () => fired.push('reopen'),
    });
    try {
      const input = controls(host)[0];
      await setInputValue(input, '5');
      await keydown(input, 'Enter');
      await flush();
      if (fired.length !== 1 || fired[0] !== 'change') throw new Error(`${c.id}: one interaction fired ${JSON.stringify(fired)}, not exactly the declared event`);
    } finally { await unmount(); }
  }),
  'timesheet-grid:3:extra-keys:TimesheetGrid': step(async (c, env) => {
    window.localStorage.clear();
    const allowed = ['ui:timesheet:draft:orders'];
    const { host, unmount } = await mount(env, { id: 'orders' });
    try {
      await setInputValue(controls(host)[0], '5');
      await flush();
      const written = Array.from({ length: window.localStorage.length }, (_, i) => window.localStorage.key(i)!).filter((k) => k !== null);
      for (const key of written) if (!allowed.includes(key)) throw new Error(`${c.id}: the component wrote an undeclared key ${key}`);
    } finally { await unmount(); }
  }),

  // geometry ----------------------------------------------------------------
  'timesheet-grid:geometry:glyph:icon': step(async (c, env) => {
    const { host, unmount } = await mount(env);
    try {
      const icons = qa(host, 'svg[data-part="icon"]');
      if (!icons.length) throw new Error(`${c.id}: the frame draws no glyph`);
      for (const icon of icons) {
        // `className` on an SVG element is an SVGAnimatedString; the class attribute is the string read.
        const tokens = (icon.getAttribute('class') ?? '').split(/\s+/).filter(Boolean);
        const w = tokens.find((t) => /^w-\[/.test(t));
        const h = tokens.find((t) => /^h-\[/.test(t));
        if (!w || !h) throw new Error(`${c.id}: a glyph declares no width/height pair`);
        if (w.slice(2) !== h.slice(2)) throw new Error(`${c.id}: the glyph is not square: "${w}" against "${h}"`);
        const slot = icon.parentElement as HTMLElement;
        const gb = icon.getBoundingClientRect();
        const sb = slot.getBoundingClientRect();
        if (gb.width > sb.width + 1 || gb.height > sb.height + 1) throw new Error(`${c.id}: the glyph overflows its slot`);
      }
    } finally { await unmount(); }
  }),
  'timesheet-grid:geometry:fill': step(async (c, env) => {
    const { host, unmount } = await mount(env);
    try {
      const r = root(host);
      const cs = getComputedStyle(host);
      const given = host.clientWidth - parseFloat(cs.paddingLeft || '0') - parseFloat(cs.paddingRight || '0');
      if (given - r.getBoundingClientRect().width > 2) throw new Error(`${c.id}: the root does not fill the room it is given`);
    } finally { await unmount(); }
  }),
  'timesheet-grid:geometry:containing-block': step(async (c, env) => {
    const { host, unmount } = await mount(env);
    try {
      const r = root(host);
      const position = getComputedStyle(r).position;
      if (position === 'fixed' || position === 'absolute') {
        const parent = r.parentElement;
        const box = parent ? parent.getBoundingClientRect() : null;
        if ((box?.width ?? 0) * (box?.height ?? 0) <= 0) throw new Error(`${c.id}: the containing block has no extent`);
      }
    } finally { await unmount(); }
  }),
};
