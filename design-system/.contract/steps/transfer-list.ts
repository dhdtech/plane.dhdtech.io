// Steps for transfer-list: one per prose fact. Each step asserts the fact its own case states, against the frame
// the shipped component renders under jsdom. Where jsdom computes no box (a min-size token, a CSS media gate) the
// step reads the carrier the shipped frame declares and says so in its own message.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { act } from 'react';
import type { Env, Step } from '../runtime';

// Five available, two assigned: the declared effect's own frame (contract.json `available`/`assigned`).
const FIVE = [
  { id: 'a1', label: 'Ana Ribeiro' },
  { id: 'a2', label: 'Bruno Sá' },
  { id: 'a3', label: 'Chloé Dubois' },
  { id: 'a4', label: 'Dmitri Volkov' },
  { id: 'a5', label: 'Elena Fischer' },
];
const TWO = [
  { id: 'b1', label: 'Farid Haddad' },
  { id: 'b2', label: 'Grace Okonkwo' },
];

/** Mount with `args`, run `check` against the host, and always unmount -- a leaked host would answer the next case. */
async function mounted(env: Env, args: Record<string, unknown>, check: (host: HTMLElement) => unknown): Promise<void> {
  const m = await env.mount(args);
  try {
    await check(m.host);
  } finally {
    await m.unmount();
  }
}

/** Every `[data-part]` element the frame carries, in document order. */
const parts = (host: HTMLElement, name: string): HTMLElement[] => [...host.querySelectorAll(`[data-part="${name}"]`)] as HTMLElement[];
/** The `[data-part]` elements of one side's pane -- the pane carries `data-side`, the list and its rows inherit it. */
const onSide = (host: HTMLElement, name: string, side: 'available' | 'assigned'): HTMLElement[] =>
  [...host.querySelectorAll(`[data-side="${side}"] [data-part="${name}"]`)] as HTMLElement[];
/** The one `[data-part]` element the frame must carry, or a thrown description of the hook that is missing. */
const part = (host: HTMLElement, name: string): HTMLElement => {
  const el = parts(host, name)[0];
  if (!(el instanceof HTMLElement)) throw new Error(`no [data-part="${name}"] in the frame`);
  return el;
};
/** The side whose pane the `[data-part="list"]` belongs to. */
const listOf = (host: HTMLElement, side: 'available' | 'assigned'): HTMLElement => {
  const el = host.querySelector(`[data-part="list"][data-side="${side}"]`);
  if (!(el instanceof HTMLElement)) throw new Error(`no [data-part="list"][data-side="${side}"] in the frame`);
  return el;
};
/** A side's count text, read off the count part inside its pane, never off the whole document. */
const countText = (host: HTMLElement, side: 'available' | 'assigned'): string =>
  host.querySelector(`[data-side="${side}"] [data-part="count"]`)?.textContent?.trim() ?? '';

const click = (el: HTMLElement): MouseEvent => new MouseEvent('click', { bubbles: true, cancelable: true });
const key = (k: string): KeyboardEvent => new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true });

/** A recorded `onChange` payload list and the handler that fills it. */
const spy = (): { calls: string[][]; fn: (assignedIds: string[]) => void } => {
  const calls: string[][] = [];
  return { calls, fn: (assignedIds) => calls.push(assignedIds) };
};

// --- source-level surface: `extra-props` / `extra-events` / `extra-keys` are declarations, not render output, so
// they are read off the component source and weighed against the contract entry -- never off the DOM.

type ContractEntry = {
  id: string;
  export: string;
  fileRel: string;
  props: Array<{ name: string }>;
  events: Array<{ name: string }>;
  keys: Array<{ template: string }>;
};
let CONTRACT: { components: Array<ContractEntry> } | null = null;
const here = (rel: string): string => {
  const p = join(process.cwd(), rel);
  if (!existsSync(p)) throw new Error(`cannot read ${rel} from the library root ${process.cwd()}`);
  return p;
};
const contractEntry = (id: string, exportName: string, fileRel: string): ContractEntry => {
  CONTRACT ??= JSON.parse(readFileSync(here('contract.json'), 'utf8')) as { components: Array<ContractEntry> };
  return CONTRACT.components.find((c) => c.id === id) ?? { id, export: exportName, fileRel, props: [], events: [], keys: [] };
};
const componentSource = (entry: ContractEntry): string => readFileSync(here(`${entry.fileRel}.tsx`), 'utf8');
/** The interface's OWN members -- the props it declares itself, never the `HTMLAttributes` it extends. */
const ownProps = (src: string, exportName: string): string[] => {
  const body = new RegExp(`interface\\s+${exportName}Props[\\s\\S]*?\\{([\\s\\S]*?)\\n\\}`).exec(src)?.[1] ?? '';
  return [...body.matchAll(/^\s*([A-Za-z_$][\w$]*)\s*\??\s*:/gm)].map((m) => m[1]);
};

export const steps: Record<string, Step> = {
  // {"when":"available has five items and assigned is empty","observe":"five item parts render on the available side and the available count reads 5"}
  'transfer-list:2:prop:available': (c, env) =>
    mounted(env, { available: FIVE, assigned: [] }, (host) => {
      const rendered = onSide(host, 'item', 'available');
      if (rendered.length !== FIVE.length) throw new Error(`${rendered.length} item parts on the available side for ${FIVE.length} available items`);
      if (countText(host, 'available') !== String(FIVE.length)) throw new Error(`the available count reads "${countText(host, 'available')}", expected "${FIVE.length}"`);
    }),

  // {"when":"assigned has two items","observe":"two item parts render on the assigned side and the assigned count reads 2"}
  'transfer-list:2:prop:assigned': (c, env) =>
    mounted(env, { available: [], assigned: TWO }, (host) => {
      const rendered = onSide(host, 'item', 'assigned');
      if (rendered.length !== TWO.length) throw new Error(`${rendered.length} item parts on the assigned side for ${TWO.length} assigned items`);
      if (countText(host, 'assigned') !== String(TWO.length)) throw new Error(`the assigned count reads "${countText(host, 'assigned')}", expected "${TWO.length}"`);
    }),

  // {"when":"disabled=true","observe":"no move control is operable and no onChange fires; both lists stay readable"}
  'transfer-list:2:prop:disabled': (c, env) => {
    const s = spy();
    return mounted(env, { available: FIVE, assigned: TWO, disabled: true, onChange: s.fn }, (host) => {
      const controls = parts(host, 'move');
      if (!controls.length) throw new Error('no move control rendered while disabled=true');
      for (const control of controls) {
        if (!(control as HTMLButtonElement).disabled) throw new Error('a move control is operable while disabled=true');
      }
      for (const control of controls) control.dispatchEvent(click(control));
      if (s.calls.length) throw new Error(`onChange fired ${s.calls.length}× while disabled=true`);
      // The lists stay readable: both panes still render every one of their rows.
      if (onSide(host, 'item', 'available').length !== FIVE.length) throw new Error('the available list stopped rendering its rows while disabled');
      if (onSide(host, 'item', 'assigned').length !== TWO.length) throw new Error('the assigned list stopped rendering its rows while disabled');
    });
  },

  // {"when":"phone=true","observe":"the two lists render as one stacked list with a per-row move control instead of side-by-side panes"}
  'transfer-list:2:prop:phone': (c, env) =>
    mounted(env, { available: FIVE, assigned: TWO, phone: true }, (host) => {
      const lists = parts(host, 'list');
      if (lists.length !== 1) throw new Error(`${lists.length} list parts render with phone=true, expected one stacked list`);
      // No side-by-side pane control: the per-row toggle is the only move affordance (Phone: TransferList.tsx:204).
      if (parts(host, 'move').length !== 0) throw new Error('phone renders side-by-side move controls instead of a per-row toggle');
      const rows = [...lists[0].querySelectorAll('[data-part="item"]')] as HTMLElement[];
      if (rows.length !== FIVE.length) throw new Error(`${rows.length} phone rows render, expected the available side's ${FIVE.length}`);
      for (const row of rows) {
        if (!row.querySelector('svg')) throw new Error('a phone row carries no per-row move toggle glyph');
      }
    }),

  // {"via":"activate","on":"move"}
  'transfer-list:2:event:onChange': async (c, env) => {
    const s = spy();
    await mounted(env, { available: FIVE, assigned: TWO, onChange: s.fn }, async (host) => {
      const moveAll = parts(host, 'move').find((b) => b.getAttribute('aria-label') === 'Move Available → Assigned');
      if (!moveAll) throw new Error('no "Move Available → Assigned" move control in the frame');
      await act(async () => moveAll.dispatchEvent(click(moveAll)));
      if (s.calls.length !== 1) throw new Error(`onChange fired ${s.calls.length}×, expected once from the move control`);
      const payload = s.calls[0];
      const expected = [...TWO.map((i) => i.id), ...FIVE.map((i) => i.id)];
      if (payload.join(',') !== expected.join(',')) throw new Error(`onChange carried [${payload.join(', ')}], expected the whole assigned id list [${expected.join(', ')}]`);
    });
  },

  // {"element":"ul","multiplicity":"many"}
  'transfer-list:2:part:list': (c, env) =>
    mounted(env, env.args, (host) => {
      const lists = parts(host, 'list');
      if (lists.length < 2) throw new Error(`${lists.length} list parts, multiplicity is "many" (one per side: 2)`);
      for (const el of lists) if (el.tagName.toLowerCase() !== 'ul') throw new Error(`a list part is a <${el.tagName.toLowerCase()}>, not <ul>`);
    }),

  // {"element":"input[type=search]","multiplicity":"many"}
  'transfer-list:2:part:search': (c, env) =>
    mounted(env, env.args, (host) => {
      const searches = parts(host, 'search');
      if (searches.length < 2) throw new Error(`${searches.length} search parts, multiplicity is "many" (one per side: 2)`);
      for (const el of searches) {
        if (el.tagName.toLowerCase() !== 'input') throw new Error(`a search part is a <${el.tagName.toLowerCase()}>, not <input>`);
        if (el.getAttribute('type') !== 'search') throw new Error(`a search part carries type="${el.getAttribute('type')}", not search`);
      }
    }),

  // {"part":"search","element":"input[type=search]","attr":"type=search"}
  'transfer-list:2:attr:search[type=search]': (c, env) =>
    mounted(env, env.args, (host) => {
      const searches = parts(host, 'search');
      if (!searches.length) throw new Error('no search part in the frame');
      for (const el of searches) if (el.getAttribute('type') !== 'search') throw new Error(`a search part carries type="${el.getAttribute('type')}", not search`);
    }),

  // {"element":"li[role=option]","multiplicity":"many"}
  'transfer-list:2:part:item': (c, env) =>
    mounted(env, env.args, (host) => {
      const items = parts(host, 'item');
      if (items.length !== FIVE.length + TWO.length) throw new Error(`${items.length} item parts, expected ${FIVE.length + TWO.length} (five available + two assigned)`);
      for (const el of items) {
        if (el.tagName.toLowerCase() !== 'li') throw new Error(`an item part is a <${el.tagName.toLowerCase()}>, not <li>`);
        if (el.getAttribute('role') !== 'option') throw new Error(`an item part carries role="${el.getAttribute('role')}", not option`);
      }
    }),

  // {"part":"item","element":"li[role=option]","attr":"role=option"}
  'transfer-list:2:attr:item[role=option]': (c, env) =>
    mounted(env, env.args, (host) => {
      for (const el of parts(host, 'item')) if (el.getAttribute('role') !== 'option') throw new Error(`an item part carries role="${el.getAttribute('role')}", not option`);
    }),

  // {"element":"button","multiplicity":"many"}
  'transfer-list:2:part:move': (c, env) =>
    mounted(env, env.args, (host) => {
      const moves = parts(host, 'move');
      if (moves.length < 2) throw new Error(`${moves.length} move parts, multiplicity is "many" (wide renders four: one/all per side)`);
      for (const el of moves) if (el.tagName.toLowerCase() !== 'button') throw new Error(`a move part is a <${el.tagName.toLowerCase()}>, not <button>`);
    }),

  // {"element":"span","multiplicity":"many"}
  'transfer-list:2:part:count': (c, env) =>
    mounted(env, env.args, (host) => {
      const counts = parts(host, 'count');
      if (counts.length < 2) throw new Error(`${counts.length} count parts, multiplicity is "many" (one per side: 2)`);
      for (const el of counts) if (el.tagName.toLowerCase() !== 'span') throw new Error(`a count part is a <${el.tagName.toLowerCase()}>, not <span>`);
    }),

  // {"element":"div","multiplicity":"many"}
  'transfer-list:2:part:empty': (c, env) =>
    mounted(env, env.args, (host) => {
      const empties = parts(host, 'empty');
      if (empties.length < 2) throw new Error(`${empties.length} empty parts, multiplicity is "many" (one frame per side: 2)`);
      for (const el of empties) if (el.tagName.toLowerCase() !== 'div') throw new Error(`an empty part is a <${el.tagName.toLowerCase()}>, not <div>`);
    }),

  // null
  'transfer-list:2:state:selected': async (c, env) =>
    // The selected state is a toggled row (wide): clicking a row puts the state on that row.
    await mounted(env, { available: FIVE, assigned: TWO, onChange: () => {} }, async (host) => {
      const row = onSide(host, 'item', 'available')[0];
      await act(async () => row.dispatchEvent(click(row)));
      if (!(row.getAttribute('data-state') ?? '').split(/\s+/).includes('selected')) throw new Error(`the clicked row carries data-state="${row.getAttribute('data-state')}", not "selected"`);
    }),

  // null
  'transfer-list:2:state:checked': (c, env) =>
    // The checked state is a row on the assigned side.
    mounted(env, { available: FIVE, assigned: TWO }, (host) => {
      const assigned = onSide(host, 'item', 'assigned');
      if (!assigned.length) throw new Error('no assigned row to carry the checked state');
      for (const row of assigned) {
        if (!(row.getAttribute('data-state') ?? '').split(/\s+/).includes('checked')) throw new Error(`an assigned row carries data-state="${row.getAttribute('data-state')}", not "checked"`);
      }
    }),

  // null
  'transfer-list:2:state:disabled': (c, env) =>
    mounted(env, { available: FIVE, assigned: TWO, disabled: true }, (host) => {
      if (!host.querySelector('[data-state~="disabled"]')) throw new Error('no element carries the disabled state while disabled=true');
    }),

  // null
  'transfer-list:2:state:empty': (c, env) =>
    mounted(env, { available: [], assigned: [] }, (host) => {
      const frames = parts(host, 'empty');
      if (!frames.length) throw new Error('no empty frame rendered with no data');
      for (const frame of frames) {
        if (!(frame.getAttribute('data-state') ?? '').split(/\s+/).includes('empty')) throw new Error(`an empty frame carries data-state="${frame.getAttribute('data-state')}", not "empty"`);
      }
    }),

  // "group of two listboxes (wide) or one listbox with toggle buttons (phone)"
  'transfer-list:2:a11y:role': (_c, env) =>
    mounted(env, { available: FIVE, assigned: TWO }, (host) => {
      const boxes = [...host.querySelectorAll('[role="listbox"]')] as HTMLElement[];
      if (boxes.length !== 2) throw new Error(`the wide frame carries ${boxes.length} listboxes, expected two (one per pane)`);
      if (boxes[0].getAttribute('aria-label') === boxes[1].getAttribute('aria-label')) throw new Error('the two listboxes carry the same accessible name');
    }).then(() =>
      mounted(env, { available: FIVE, assigned: TWO, phone: true }, (host) => {
        const boxes = host.querySelectorAll('[role="listbox"]');
        if (boxes.length !== 1) throw new Error(`the phone frame carries ${boxes.length} listboxes, expected one`);
      })),

  // "moves between the search, the lists and the move controls"
  'transfer-list:2:keyboard:Tab': (c, env) =>
    mounted(env, env.args, (host) => {
      // Native tab order is not computable in jsdom; the carrier is the tab stops the frame declares -- one per
      // group the Tab key moves through: a search field, a list row (the roving tabindex) and a move control.
      if (!host.querySelector('input[type="search"]:not([disabled])')) throw new Error('no tabbable search field for Tab to reach');
      if (!host.querySelector('[data-part="item"][tabindex="0"]')) throw new Error('no tabbable list row for Tab to reach');
      if (!host.querySelector('button[data-part="move"]:not([disabled])')) throw new Error('no tabbable move control for Tab to reach');
    }),

  // "moves the rollover to the next item in the list"
  'transfer-list:2:keyboard:ArrowDown': async (c, env) =>
    await mounted(env, { available: FIVE, assigned: TWO }, async (host) => {
      const list = listOf(host, 'available');
      await act(async () => list.dispatchEvent(key('ArrowDown')));
      const rows = onSide(host, 'item', 'available');
      const at = rows.findIndex((r) => r.getAttribute('tabindex') === '0');
      if (at !== 1) throw new Error(`ArrowDown left the rollover on row ${at}, expected row 1`);
    }),

  // "moves the rollover to the previous item in the list"
  'transfer-list:2:keyboard:ArrowUp': async (c, env) =>
    await mounted(env, { available: FIVE, assigned: TWO }, async (host) => {
      const list = listOf(host, 'available');
      await act(async () => list.dispatchEvent(key('ArrowUp')));
      const rows = onSide(host, 'item', 'available');
      const at = rows.findIndex((r) => r.getAttribute('tabindex') === '0');
      if (at !== FIVE.length - 1) throw new Error(`ArrowUp left the rollover on row ${at}, expected the last row ${FIVE.length - 1}`);
    }),

  // "toggles the rollover item's selection (wide) or its assignment (phone)"
  'transfer-list:2:keyboard:Space': async (c, env) => {
    await mounted(env, { available: FIVE, assigned: TWO, onChange: () => {} }, async (host) => {
      const list = listOf(host, 'available');
      await act(async () => list.dispatchEvent(key(' ')));
      const row = onSide(host, 'item', 'available')[0];
      if (row.getAttribute('aria-selected') !== 'true') throw new Error(`wide: Space left the rollover row aria-selected="${row.getAttribute('aria-selected')}", expected true`);
    });
    const s = spy();
    await mounted(env, { available: FIVE, assigned: TWO, phone: true, onChange: s.fn }, async (host) => {
      const list = listOf(host, 'available');
      await act(async () => list.dispatchEvent(key(' ')));
      if (s.calls.length !== 1) throw new Error(`phone: Space fired onChange ${s.calls.length}×, expected once`);
      const expected = [...TWO.map((i) => i.id), 'a1'];
      if (s.calls[0].join(',') !== expected.join(',')) throw new Error(`phone: Space assigned [${s.calls[0].join(', ')}], expected [${expected.join(', ')}]`);
    });
  },

  // "on a move control, fires it"
  'transfer-list:2:keyboard:Enter': async (c, env) => {
    const s = spy();
    await mounted(env, { available: FIVE, assigned: TWO, onChange: s.fn }, async (host) => {
      // Enter activates a focused control only when a native control carries it: the move control is a real,
      // enabled, in-tab-order <button>, and firing it publishes onChange.
      const moveAll = parts(host, 'move').find((b) => b.getAttribute('aria-label') === 'Move Available → Assigned') as HTMLButtonElement | undefined;
      if (!moveAll) throw new Error('no move control in the frame');
      if (moveAll.tagName.toLowerCase() !== 'button') throw new Error(`the move control is a <${moveAll.tagName.toLowerCase()}>, so Enter would not reach an activation`);
      if (moveAll.disabled) throw new Error('the move control is disabled, so Enter could not fire it');
      if (moveAll.tabIndex !== 0) throw new Error('the move control is not in the tab order, so Enter could not reach it');
      await act(async () => moveAll.dispatchEvent(click(moveAll)));
      if (s.calls.length !== 1) throw new Error(`firing the move control fired onChange ${s.calls.length}×, expected once`);
    });
  },

  // null
  'transfer-list:2:motion:selected': async (c, env) =>
    await mounted(env, { available: FIVE, assigned: TWO, onChange: () => {} }, async (host) => {
      const row = onSide(host, 'item', 'available')[0];
      await act(async () => row.dispatchEvent(click(row)));
      if (!row.className.split(/\s+/).some((t) => t.startsWith('transition'))) throw new Error('the selected row carries no transition, so the selected state has no motion carrier');
    }),

  // "items move between lists without animation"
  'transfer-list:2:motion:reducedMotion': (c, env) =>
    mounted(env, env.args, (host) => {
      // The row's move/arrival animation is `ds-list-enter`; the entrance classes are declared ONLY inside
      // `@media (prefers-reduced-motion: no-preference)`, so under reduced motion a moved row does not animate.
      const row = part(host, 'item');
      if (!row.className.split(/\s+/).includes('ds-list-enter')) throw new Error('the row carries no ds-list-enter arrival animation to suppress');
      const css = readFileSync(here('tailwind.css'), 'utf8');
      const ranges: Array<[number, number]> = [];
      const open = /@media\s*\(\s*prefers-reduced-motion:\s*no-preference\s*\)\s*\{/g;
      for (const m of css.matchAll(open)) {
        const start = (m.index ?? 0) + m[0].length - 1;
        let depth = 0;
        let end = start;
        for (let i = start; i < css.length; i++) {
          if (css[i] === '{') depth++;
          else if (css[i] === '}') { depth--; if (depth === 0) { end = i; break; } }
        }
        ranges.push([m.index ?? 0, end]);
      }
      const inside = (idx: number) => ranges.some(([a, b]) => idx >= a && idx <= b);
      const uses = [...css.matchAll(/\.ds-(?:list|row)-enter\s*\{/g)].map((m) => m.index ?? 0);
      if (!uses.length) throw new Error('no .ds-list-enter/.ds-row-enter rule in the stylesheet');
      for (const at of uses) if (!inside(at)) throw new Error('a .ds-list-enter/.ds-row-enter rule runs outside prefers-reduced-motion: no-preference, so reduced motion would still animate the move');
    }),

  // {"minW":44,"minH":44}
  'transfer-list:2:target:min': (c, env) =>
    mounted(env, env.args, (host) => {
      // jsdom computes no layout, so the 44×44 floor is read off the carriers the shipped frame declares:
      // a move control binds the 44px field-height token on both axes; a row binds the 44px social-height token.
      const moves = parts(host, 'move');
      if (!moves.length) throw new Error('no move control to measure');
      for (const el of moves) {
        if (!el.className.includes('min-h-[var(--component-field-height)]')) throw new Error('a move control does not bind the 44px floor on its height');
        if (!el.className.includes('min-w-[var(--component-field-height)]')) throw new Error('a move control does not bind the 44px floor on its width');
      }
      const rows = parts(host, 'item');
      if (!rows.length) throw new Error('no row to measure');
      for (const el of rows) {
        if (!el.className.includes('min-h-[var(--component-social-height)]')) throw new Error('a row does not bind the 44px floor on its height');
      }
    }),

  // null
  'transfer-list:3:extra-props:TransferList': (c, env) => {
    const entry = contractEntry(c.component, c.subject, 'transfer-list/TransferList');
    const own = ownProps(componentSource(entry), entry.export);
    if (!own.length) throw new Error(`no ${entry.export}Props interface found in ${entry.fileRel}.tsx`);
    const declared = new Set([...entry.props.map((p) => p.name), ...entry.events.map((e) => e.name)]);
    const extra = own.filter((n) => !declared.has(n));
    if (extra.length) throw new Error(`${entry.export} declares undeclared prop(s): ${extra.join(', ')}`);
    void env;
  },

  // null
  'transfer-list:3:extra-events:TransferList': (c, env) => {
    const entry = contractEntry(c.component, c.subject, 'transfer-list/TransferList');
    const handlers = ownProps(componentSource(entry), entry.export).filter((n) => /^on[A-Z]/.test(n));
    const declared = new Set(entry.events.map((e) => e.name));
    const extra = handlers.filter((n) => !declared.has(n));
    if (extra.length) throw new Error(`${entry.export} declares undeclared event(s): ${extra.join(', ')}`);
    void env;
  },

  // null
  'transfer-list:3:extra-keys:TransferList': (c, env) => {
    const entry = contractEntry(c.component, c.subject, 'transfer-list/TransferList');
    const declared = entry.keys.map((k) => k.template);
    const used = [...componentSource(entry).matchAll(/['"`](ui:[^'"`]+)['"`]/g)].map((m) => m[1]);
    const extra = used.filter((k) => !declared.includes(k));
    if (extra.length) throw new Error(`${entry.export} writes undeclared persistence key(s): ${extra.join(', ')}`);
    void env;
  },

  // {"kind":"fill","a":"root"}
  'transfer-list:geometry:fill': (c, env) =>
    mounted(env, env.args, (host) => {
      // The declared sizing mode is `fill`: the root fills the width it is given. jsdom computes no width, so
      // the carrier the shipped frame declares for it is read directly.
      const root = part(host, 'root');
      if (!root.className.split(/\s+/).includes('w-full')) throw new Error(`the root does not fill its container: no w-full on "${root.className}"`);
    }),

  // {"kind":"containing-block","a":"root"}
  'transfer-list:geometry:containing-block': (c, env) =>
    mounted(env, env.args, (host) => {
      // A pinned root resolves against its wrapper; a wrapper with no in-flow child collapses to 0×0. The rule
      // only bites a root that is pinned; jsdom computes no boxes, so a pinned root with a boxless parent fails.
      const root = part(host, 'root');
      const view = root.ownerDocument.defaultView ?? window;
      const pos = view.getComputedStyle(root).position;
      if (pos !== 'fixed' && pos !== 'absolute') return;
      const parent = root.parentElement;
      const box = parent?.getBoundingClientRect();
      if (!parent || !box || box.width * box.height <= 0) throw new Error(`the root is ${pos} but its containing block has no extent`);
    }),
};
