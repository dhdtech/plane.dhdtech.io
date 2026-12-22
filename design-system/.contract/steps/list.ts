// Steps for list: one per prose fact. Each step drives the fact its own case states and asserts the value the
// contract declares (contract.json, the `list` entry). Only declared exports are imported; the list module
// exports `List` and nothing the steps reach for. Every fact the shipped frame carries matches its
// declaration, so no step needs a gap annotation.
import { act } from 'react';
import { readFileSync } from 'node:fs';
import { type Step } from '../runtime';

type Row = { id: string; title: string; subtitle?: string; disabled?: boolean };
type Mounted = { host: HTMLElement; unmount: () => unknown };

const ok = (cond: unknown, msg: string): void => { if (!cond) throw new Error(msg); };

/** A frame of rows whose ids the cases name without depending on the fixtures' own data. */
const rowsOf = (n: number, over: Partial<Row> = {}): Row[] =>
  Array.from({ length: n }, (_, i) => ({ id: `row-${i}`, title: `Row ${i}`, subtitle: i % 2 === 0 ? 'Even' : 'Odd', ...over }));

const rootEl = (m: Mounted): HTMLElement => {
  const el = m.host.querySelector('[data-part="root"]');
  ok(el, 'the frame renders no [data-part="root"]');
  return el as HTMLElement;
};
const parts = (m: Mounted, name: string): HTMLElement[] => Array.from(m.host.querySelectorAll(`[data-part="${name}"]`)) as HTMLElement[];
const tokens = (el: HTMLElement): string[] => (el.getAttribute('data-state') ?? '').split(/\s+/).filter(Boolean);

const click = async (el: HTMLElement): Promise<void> => {
  await act(async () => { el.dispatchEvent(new MouseEvent('click', { bubbles: true })); });
};
const press = async (el: HTMLElement, key: string): Promise<void> => {
  await act(async () => { el.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })); });
};

export const steps: Record<string, Step> = {
  // {"when":"items has five entries","observe":"five item parts render"}
  'list:2:prop:items': async (c, env) => {
    const m = await env.mount({ items: rowsOf(5), 'aria-label': 'Rows' });
    try { ok(parts(m, 'item').length === 5, `items has five entries but ${parts(m, 'item').length} item parts render`); }
    finally { await m.unmount(); }
  },

  // {"when":"dividers=true","observe":"a separator renders between adjacent rows"}
  'list:2:prop:dividers': async (c, env) => {
    const m = await env.mount({ items: rowsOf(5), dividers: true, 'aria-label': 'Rows' });
    try {
      const seps = parts(m, 'separator').length;
      ok(seps === 4, `dividers=true must render one separator between each of the five adjacent row pairs (four), not ${seps}`);
    } finally { await m.unmount(); }
  },

  // {"when":"grouped=true","observe":"the rows render under group parts"}
  'list:2:prop:grouped': async (c, env) => {
    const m = await env.mount({ items: rowsOf(5), grouped: true, 'aria-label': 'Rows' });
    try {
      const groups = parts(m, 'group');
      ok(groups.length >= 1, 'grouped=true renders no [data-part="group"] to hold the rows');
      for (const g of groups) ok(g.tagName === 'LI', `the group part is a ${g.tagName}, not the declared li`);
    } finally { await m.unmount(); }
  },

  // {"when":"selectable=true","observe":"the rows are focusable and the selected row renders the selected state"}
  'list:2:prop:selectable': async (c, env) => {
    const m = await env.mount({ items: rowsOf(4), selectable: true, 'aria-label': 'Rows' });
    try {
      const items = parts(m, 'item');
      ok(items.some((el) => el.tabIndex === 0), 'selectable=true leaves no row in the tab order, so no row is focusable');
      await click(items[1]);
      ok(tokens(items[1]).includes('selected'), 'the activated row does not carry the selected state');
    } finally { await m.unmount(); }
  },

  // {"via":"select","on":"item"}
  'list:2:event:onChange': async (c, env) => {
    const calls: string[] = [];
    const m = await env.mount({ items: rowsOf(3), 'aria-label': 'Rows', onChange: (id: string) => calls.push(id) });
    try {
      await click(parts(m, 'item')[1]);
      ok(calls.at(-1) === 'row-1', `selecting an item must fire onChange with the item id "row-1", got ${JSON.stringify(calls)}`);
    } finally { await m.unmount(); }
  },

  // {"element":"li","multiplicity":"many"}
  'list:2:part:item': async (c, env) => {
    const m = await env.mount({ items: rowsOf(4), 'aria-label': 'Rows' });
    try {
      const items = parts(m, 'item');
      ok(items.length > 1, `the item part is declared many but ${items.length} render`);
      for (const el of items) ok(el.tagName === 'LI', `an item part is a ${el.tagName}, not the declared li`);
    } finally { await m.unmount(); }
  },

  // {"element":"li","multiplicity":"many"}
  'list:2:part:group': async (c, env) => {
    const m = await env.mount({ items: rowsOf(4), grouped: true, 'aria-label': 'Rows' });
    try {
      const groups = parts(m, 'group');
      ok(groups.length > 1, `the group part is declared many but ${groups.length} render`);
      for (const el of groups) ok(el.tagName === 'LI', `a group part is a ${el.tagName}, not the declared li`);
    } finally { await m.unmount(); }
  },

  // {"element":"li","multiplicity":"many"}
  'list:2:part:separator': async (c, env) => {
    const m = await env.mount({ items: rowsOf(4), dividers: true, 'aria-label': 'Rows' });
    try {
      const seps = parts(m, 'separator');
      ok(seps.length > 1, `the separator part is declared many but ${seps.length} render`);
      for (const el of seps) ok(el.tagName === 'LI', `a separator part is a ${el.tagName}, not the declared li`);
    } finally { await m.unmount(); }
  },

  // {"element":"span","multiplicity":"many"}
  'list:2:part:indicator': async (c, env) => {
    const m = await env.mount({ items: rowsOf(4), 'aria-label': 'Rows' });
    try {
      const inds = parts(m, 'indicator');
      ok(inds.length > 1, `the indicator part is declared many but ${inds.length} render`);
      for (const el of inds) ok(el.tagName === 'SPAN', `an indicator part is a ${el.tagName}, not the declared span`);
    } finally { await m.unmount(); }
  },

  // {"element":"li","multiplicity":"many"}
  'list:2:part:empty': async (c, env) => {
    const m = await env.mount({ items: [], 'aria-label': 'Rows' });
    try {
      const empties = parts(m, 'empty');
      ok(empties.length >= 1, 'an itemless list renders no [data-part="empty"]');
      for (const el of empties) ok(el.tagName === 'LI', `the empty part is a ${el.tagName}, not the declared li`);
    } finally { await m.unmount(); }
  },

  // {"states":["selected","active","disabled","empty"]} -- the selected state's own carrier and perceivable form
  'list:2:state:selected': async (c, env) => {
    const m = await env.mount({ items: rowsOf(4), selectable: true, 'aria-label': 'Rows' });
    try {
      const items = parts(m, 'item');
      ok(items.every((el) => !tokens(el).includes('selected')), 'a row carries the selected state at rest');
      await click(items[2]);
      ok(tokens(items[2]).includes('selected'), 'the activated row does not carry the selected state');
      ok(items[2].getAttribute('role') === 'option', 'a selectable row is not the declared option');
      ok(items[2].getAttribute('aria-selected') === 'true', 'the selected row does not announce aria-selected=true');
    } finally { await m.unmount(); }
  },

  // {"states":["selected","active","disabled","empty"]} -- the rollover, which no prop names
  'list:2:state:active': async (c, env) => {
    const m = await env.mount({ items: rowsOf(4), 'aria-label': 'Rows' });
    try {
      const items = parts(m, 'item');
      await act(async () => { rootEl(m).focus(); });
      await press(rootEl(m), 'ArrowDown');
      ok(tokens(items[0]).includes('active'), 'the rollover never carries the active state');
      ok(items[0].tabIndex === 0, 'the active row does not carry the tab stop');
    } finally { await m.unmount(); }
  },

  // {"states":["selected","active","disabled","empty"]} -- a disabled row's own carrier
  'list:2:state:disabled': async (c, env) => {
    const items = rowsOf(3);
    items[1] = { ...items[1], disabled: true };
    const m = await env.mount({ items, 'aria-label': 'Rows' });
    try {
      const rendered = parts(m, 'item');
      ok(tokens(rendered[1]).includes('disabled'), 'a row with disabled=true does not carry the disabled state');
      ok(rendered[1].getAttribute('aria-disabled') === 'true', 'a disabled row does not mirror aria-disabled=true');
    } finally { await m.unmount(); }
  },

  // {"states":["selected","active","disabled","empty"]} -- the empty frame
  'list:2:state:empty': async (c, env) => {
    const m = await env.mount({ items: [], 'aria-label': 'Rows' });
    try {
      ok(rootEl(m).getAttribute('data-state') === 'empty', 'an itemless list does not carry data-state="empty" on its root');
      ok(parts(m, 'item').length === 0, 'an itemless list still draws rows');
    } finally { await m.unmount(); }
  },

  // "list"
  'list:2:a11y:role': async (c, env) => {
    const m = await env.mount({ items: rowsOf(3), 'aria-label': 'Rows' });
    try { ok(rootEl(m).getAttribute('role') === 'list', `a plain list must carry role="list", not "${rootEl(m).getAttribute('role')}"`); }
    finally { await m.unmount(); }
  },

  // "moves the rollover to the next row"
  'list:2:keyboard:ArrowDown': async (c, env) => {
    const m = await env.mount({ items: rowsOf(4), 'aria-label': 'Rows' });
    try {
      const items = parts(m, 'item');
      await act(async () => { rootEl(m).focus(); });
      await press(rootEl(m), 'ArrowDown');
      ok(tokens(items[0]).includes('active'), 'the first ArrowDown does not land the rollover on the first row');
      await press(rootEl(m), 'ArrowDown');
      ok(tokens(items[1]).includes('active'), 'a second ArrowDown does not move the rollover to the next row');
      ok(!tokens(items[0]).includes('active'), 'the row the rollover left still carries the active state');
    } finally { await m.unmount(); }
  },

  // "moves the rollover to the previous row"
  'list:2:keyboard:ArrowUp': async (c, env) => {
    const m = await env.mount({ items: rowsOf(4), 'aria-label': 'Rows' });
    try {
      const items = parts(m, 'item');
      await act(async () => { rootEl(m).focus(); });
      await press(rootEl(m), 'ArrowDown');
      await press(rootEl(m), 'ArrowDown');
      ok(tokens(items[1]).includes('active'), 'the rollover did not reach the second row to step back from');
      await press(rootEl(m), 'ArrowUp');
      ok(tokens(items[0]).includes('active'), 'ArrowUp does not move the rollover to the previous row');
      ok(!tokens(items[1]).includes('active'), 'the row the rollover left still carries the active state');
    } finally { await m.unmount(); }
  },

  // "activates the rollover row"
  'list:2:keyboard:Enter': async (c, env) => {
    const calls: string[] = [];
    const m = await env.mount({ items: rowsOf(4), 'aria-label': 'Rows', onChange: (id: string) => calls.push(id) });
    try {
      await act(async () => { rootEl(m).focus(); });
      await press(rootEl(m), 'ArrowDown');
      await press(rootEl(m), 'Enter');
      ok(calls.at(-1) === 'row-0', `Enter must activate the rollover row "row-0", got ${JSON.stringify(calls)}`);
    } finally { await m.unmount(); }
  },

  // "activates the rollover row"
  'list:2:keyboard:Space': async (c, env) => {
    const calls: string[] = [];
    const m = await env.mount({ items: rowsOf(4), 'aria-label': 'Rows', onChange: (id: string) => calls.push(id) });
    try {
      await act(async () => { rootEl(m).focus(); });
      await press(rootEl(m), 'ArrowDown');
      await press(rootEl(m), ' ');
      ok(calls.at(-1) === 'row-0', `Space must activate the rollover row "row-0", got ${JSON.stringify(calls)}`);
    } finally { await m.unmount(); }
  },

  // "no motion" -- the reduced-motion path: every motion utility is either `motion-safe:`-gated or a `ds-`
  // class the shipped stylesheet declares inside `@media (prefers-reduced-motion: no-preference)`.
  'list:2:motion:reducedMotion': async (c, env) => {
    const m = await env.mount({ items: rowsOf(4), 'aria-label': 'Rows' });
    try {
      const MOTION = /transition|animate|duration|ease|scale|transform|translate|rotate/i;
      const all = new Set(Array.from(m.host.querySelectorAll('*')).flatMap((el) => (el.getAttribute('class') ?? '').split(/\s+/)).filter(Boolean));
      const ungated = [...all].filter((t) => MOTION.test(t) && !t.startsWith('motion-safe:') && !t.startsWith('motion-reduce:') && !t.startsWith('ds-'));
      ok(ungated.length === 0, `no-motion is broken -- the frame carries motion utilities that run under reduced motion: ${ungated.join(', ')}`);
    } finally { await m.unmount(); }
  },

  // {"minW":44,"minH":44} -- the row floor holds at the declared 44px via the field-height token.
  'list:2:target:min': async (c, env) => {
    const css = readFileSync(`${process.cwd()}/tokens.css`, 'utf8');
    const match = /--component-field-height:\s*([\d.]+)px/.exec(css);
    ok(match, 'tokens.css declares no --component-field-height to carry the 44px row floor');
    const floor = Number(match![1]);
    ok(floor >= 44, `the row floor token is ${floor}px, under the declared 44px minimum`);
    const m = await env.mount({ items: rowsOf(4), 'aria-label': 'Rows' });
    try {
      ok(parts(m, 'item').some((el) => el.className.includes('min-h-[var(--component-field-height)]')), 'no row binds its minimum height to the declared field-height token');
    } finally { await m.unmount(); }
  },

  // {"extra":"props"} -- no prop beyond items/dividers/grouped/selectable/onChange is honoured.
  'list:3:extra-props:List': async (c, env) => {
    const m = await env.mount({ items: rowsOf(3), 'aria-label': 'Rows', selectedId: 'row-1' });
    try {
      ok(parts(m, 'item').every((el) => !tokens(el).includes('selected')), 'an undeclared `selectedId` prop drove a row into the selected state');
    } finally { await m.unmount(); }
  },

  // {"extra":"events"} -- the only callback the list invokes while driven is the declared onChange.
  'list:3:extra-events:List': async (c, env) => {
    const fired: string[] = [];
    const m = await env.mount({
      items: rowsOf(3), 'aria-label': 'Rows',
      onChange: () => fired.push('onChange'),
      onSelect: () => fired.push('onSelect'),
      onActivate: () => fired.push('onActivate'),
      onChoose: () => fired.push('onChoose'),
      onPick: () => fired.push('onPick'),
    });
    try {
      await click(parts(m, 'item')[1]);
      await act(async () => { rootEl(m).focus(); });
      await press(rootEl(m), 'ArrowDown');
      await press(rootEl(m), 'Enter');
      const extra = fired.filter((x) => x !== 'onChange');
      ok(extra.length === 0, `the list invoked a callback it does not declare: ${[...new Set(extra)].join(', ')}`);
      ok(fired.includes('onChange'), 'the declared onChange never fired while the rows were driven');
    } finally { await m.unmount(); }
  },

  // {"extra":"keys"} -- the list writes no storage key while driven (it declares keys: []).
  'list:3:extra-keys:List': async (c, env) => {
    let writes = 0;
    const realSet = Storage.prototype.setItem;
    const realRemove = Storage.prototype.removeItem;
    Storage.prototype.setItem = function (...a: unknown[]) { writes++; return (realSet as (...x: unknown[]) => void).apply(this, a); };
    Storage.prototype.removeItem = function (...a: unknown[]) { writes++; return (realRemove as (...x: unknown[]) => void).apply(this, a); };
    try {
      const m = await env.mount({ items: rowsOf(3), 'aria-label': 'Rows' });
      try {
        await click(parts(m, 'item')[1]);
        await act(async () => { rootEl(m).focus(); });
        await press(rootEl(m), 'ArrowDown');
        ok(writes === 0, `the list wrote storage ${writes} time(s) while driven but declares keys: []`);
      } finally { await m.unmount(); }
    } finally { Storage.prototype.setItem = realSet; Storage.prototype.removeItem = realRemove; }
  },

  // {"kind":"fill","a":"root"} -- sizing.mode=fill: the root stretches to its containing block's width.
  'list:geometry:fill': async (c, env) => {
    const m = await env.mount({ items: rowsOf(4), 'aria-label': 'Rows' });
    try {
      ok(rootEl(m).className.includes('w-full'), 'the root (sizing.mode=fill) carries no rule that stretches it to its containing block');
    } finally { await m.unmount(); }
  },

  // {"kind":"containing-block","a":"root"} -- the root is the containing block its positioned rows resolve against.
  'list:geometry:containing-block': async (c, env) => {
    const m = await env.mount({ items: rowsOf(4), 'aria-label': 'Rows' });
    try {
      ok(rootEl(m).className.includes('relative'), 'the root carries no positioning rule, so its in-flow rows resolve against a further ancestor');
    } finally { await m.unmount(); }
  },
};
