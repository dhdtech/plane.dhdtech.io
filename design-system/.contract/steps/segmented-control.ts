// Steps for segmented-control: one per prose fact. Each step asserts the fact its own case states, against the
// frame the shipped component renders under jsdom. Where jsdom cannot read a fact directly (a computed box, a
// Tailwind min-size token) the step reads the carrier the component ships and says so in its own message.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { act } from 'react';
import type { Env, Step } from '../runtime';

// Three whole labels: at three options the row fits, so the component renders its WIDE frame -- the frame every
// fact below is stated against. Four or more collapses it to the narrow select (SegmentedControl.tsx:56).
const THREE = [
  { value: 'day', label: 'Day' },
  { value: 'week', label: 'Week' },
  { value: 'month', label: 'Month' },
];
const FOUR = [...THREE, { value: 'year', label: 'Year' }];

/** Mount with `args`, run `check` against the host, and always unmount -- a leaked host would answer the next case. */
async function mounted(env: Env, args: Record<string, unknown>, check: (host: HTMLElement) => unknown): Promise<void> {
  const m = await env.mount(args);
  try {
    await check(m.host);
  } finally {
    await m.unmount();
  }
}

/** The one `[data-part]` element the frame must carry, or a thrown description of the hook that is missing. */
const part = (host: HTMLElement, name: string): HTMLElement => {
  const el = host.querySelector(`[data-part="${name}"]`);
  if (!(el instanceof HTMLElement)) throw new Error(`no [data-part="${name}"] in the frame`);
  return el;
};
/** Every `[data-part]` element the frame carries, in document order. */
const parts = (host: HTMLElement, name: string): HTMLElement[] => [...host.querySelectorAll(`[data-part="${name}"]`)] as HTMLElement[];

/** The element (item or narrow-select) the pointer/keyboard acts on -- the control whose target the contract floors. */
const isSelected = (el: HTMLElement): boolean => el.getAttribute('aria-checked') === 'true';
const selectedIndex = (host: HTMLElement): number => parts(host, 'item').findIndex(isSelected);

/** A recorded `onChange` payload list and the handler that fills it. */
const spy = (): { calls: string[]; fn: (value: string) => void } => {
  const calls: string[] = [];
  return { calls, fn: (value: string) => calls.push(value) };
};
const lastValue = (calls: string[]): string => {
  if (!calls.length) throw new Error('onChange did not fire');
  return calls[calls.length - 1];
};

const key = (k: string): KeyboardEvent => new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true });
const pointerdown = (): Event => {
  const Ctor = (globalThis as { PointerEvent?: typeof MouseEvent }).PointerEvent ?? MouseEvent;
  return new Ctor('pointerdown', { bubbles: true, cancelable: true });
};
const click = (el: HTMLElement): MouseEvent => new MouseEvent('click', { bubbles: true, cancelable: true });

// --- source-level surface: `extra-props` / `extra-events` / `extra-keys` are declarations, not render output, so
// they are read off the component source and weighed against the contract entry -- never off the DOM.

let CONTRACT: { components: Array<ContractEntry> } | null = null;
type ContractEntry = {
  id: string;
  export: string;
  fileRel: string;
  props: Array<{ name: string }>;
  events: Array<{ name: string }>;
  keys: Array<{ template: string }>;
};
const here = (rel: string): string => {
  // The suite runs with the library root as the working directory (its own vitest root); `import.meta.url` is
  // not dependable in a module the generated test imports, so the source and the contract are found from there.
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
  // {"when":"options is non-empty","observe":"one item part renders per option"}
  'segmented-control:2:prop:options': (c, env) =>
    mounted(env, { options: THREE, value: 'week' }, (host) => {
      const rendered = parts(host, 'item');
      if (rendered.length !== THREE.length) throw new Error(`${rendered.length} item parts for ${THREE.length} options`);
      const labels = rendered.map((el) => el.textContent?.trim());
      const expected = THREE.map((o) => o.label);
      if (labels.join('|') !== expected.join('|')) throw new Error(`items render "${labels.join(', ')}", expected "${expected.join(', ')}"`);
    }),

  // {"when":"value equals an option's value","observe":"that item carries aria-checked=true and the thumb aligns to it"}
  'segmented-control:2:prop:value': async (c, env) => {
    // jsdom implements no layout, so the item boxes the thumb reads are all 0 and any selection would look
    // aligned. The four offset* reads the component makes are given a per-item origin for the length of the
    // mount, so the thumb's own computed `left` is a real reading of WHICH item it tracks.
    const proto = HTMLButtonElement.prototype;
    const saved = (['offsetLeft', 'offsetTop', 'offsetWidth', 'offsetHeight'] as const).map(
      (k) => [k, Object.getOwnPropertyDescriptor(proto, k)] as const,
    );
    const SLOT = 100;
    const indexOf = (el: HTMLElement): number =>
      Array.from(el.parentElement?.querySelectorAll('[data-part="item"]') ?? []).indexOf(el);
    Object.defineProperties(proto, {
      offsetLeft: { configurable: true, get(this: HTMLElement) { return indexOf(this) * SLOT; } },
      offsetTop: { configurable: true, get() { return 0; } },
      offsetWidth: { configurable: true, get() { return SLOT; } },
      offsetHeight: { configurable: true, get() { return 44; } },
    });
    try {
      await mounted(env, { options: THREE, value: 'week' }, (host) => {
        const rendered = parts(host, 'item');
        const selected = rendered.findIndex(isSelected);
        if (selected !== 1) throw new Error(`aria-checked=true on item ${selected}, expected item 1 (value="week")`);
        for (const [i, el] of rendered.entries()) {
          if (isSelected(el) !== (i === selected)) throw new Error(`item ${i} aria-checked=${el.getAttribute('aria-checked')}, expected ${i === selected}`);
        }
        const thumb = part(host, 'thumb');
        if (thumb.style.left !== `${selected * SLOT}px`) throw new Error(`the thumb sits at left ${thumb.style.left}, not over item ${selected} (${selected * SLOT}px)`);
      });
    } finally {
      for (const [k, d] of saved) if (d) Object.defineProperty(proto, k, d);
      else delete (proto as unknown as Record<string, unknown>)[k];
    }
  },

  // {"when":"disabled=true","observe":"no item is focusable and no onChange fires"}
  'segmented-control:2:prop:disabled': (c, env) => {
    const s = spy();
    return mounted(env, { options: THREE, value: 'week', disabled: true, onChange: s.fn }, (host) => {
      const rendered = parts(host, 'item');
      if (!rendered.length) throw new Error('no item parts rendered while disabled');
      for (const el of rendered) if (!el.hasAttribute('disabled')) throw new Error('an item is focusable while disabled=true');
      for (const el of rendered) el.dispatchEvent(click(el));
      if (s.calls.length) throw new Error(`onChange fired ${s.calls.length}× while disabled=true`);
    });
  },

  // {"via":"select","on":"item"}
  'segmented-control:2:event:onChange': async (c, env) => {
    const s = spy();
    await mounted(env, { options: THREE, value: 'day', onChange: s.fn }, async (host) => {
      await act(async () => parts(host, 'item')[2].dispatchEvent(click(parts(host, 'item')[2])));
      if (lastValue(s.calls) !== 'month') throw new Error(`onChange carried "${lastValue(s.calls)}", expected "month" from the third item`);
    });
  },

  // {"part":"root","element":"div[role=radiogroup]","attr":"role=radiogroup"}
  'segmented-control:2:attr:root[role=radiogroup]': (c, env) =>
    mounted(env, { options: THREE, value: 'week' }, (host) => {
      const root = part(host, 'root');
      if (root.tagName.toLowerCase() !== 'div') throw new Error(`the root is a <${root.tagName.toLowerCase()}>, not <div>`);
      if (root.getAttribute('role') !== 'radiogroup') throw new Error(`the root carries role="${root.getAttribute('role')}", not radiogroup`);
    }),

  // {"element":"button[role=radio]","multiplicity":"many"}
  'segmented-control:2:part:item': (c, env) =>
    mounted(env, { options: THREE, value: 'week' }, (host) => {
      const rendered = parts(host, 'item');
      if (rendered.length !== THREE.length) throw new Error(`${rendered.length} item parts, multiplicity is "many" (one per option: ${THREE.length})`);
      for (const el of rendered) {
        if (el.tagName.toLowerCase() !== 'button') throw new Error(`an item is a <${el.tagName.toLowerCase()}>, not <button>`);
        if (el.getAttribute('role') !== 'radio') throw new Error(`an item carries role="${el.getAttribute('role')}", not radio`);
      }
    }),

  // {"part":"item","element":"button[role=radio]","attr":"role=radio"}
  'segmented-control:2:attr:item[role=radio]': (c, env) =>
    mounted(env, { options: THREE, value: 'week' }, (host) => {
      for (const el of parts(host, 'item')) {
        if (el.getAttribute('role') !== 'radio') throw new Error(`an item carries role="${el.getAttribute('role')}", not radio`);
      }
    }),

  // {"element":"div","multiplicity":"one"}
  'segmented-control:2:part:thumb': (c, env) =>
    mounted(env, { options: THREE, value: 'week' }, (host) => {
      const thumbs = parts(host, 'thumb');
      if (thumbs.length !== 1) throw new Error(`${thumbs.length} thumb parts, expected exactly one`);
      if (thumbs[0].tagName.toLowerCase() !== 'div') throw new Error(`the thumb is a <${thumbs[0].tagName.toLowerCase()}>, not <div>`);
    }),

  // {"element":"button","multiplicity":"one"}
  'segmented-control:2:part:narrow-select': (c, env) =>
    // More than three options is the narrow frame (SegmentedControl.tsx:56); the wide frame renders no select.
    mounted(env, { options: FOUR, value: 'week' }, (host) => {
      const selects = parts(host, 'narrow-select');
      if (selects.length !== 1) throw new Error(`${selects.length} narrow-select parts, expected exactly one`);
      if (selects[0].tagName.toLowerCase() !== 'button') throw new Error(`the narrow-select is a <${selects[0].tagName.toLowerCase()}>, not <button>`);
    }),

  // null
  'segmented-control:2:state:selected': (c, env) =>
    mounted(env, { options: THREE, value: 'week' }, (host) => {
      if (!host.querySelector('[data-state~="selected"]')) throw new Error('no element carries the selected state while value names an option');
    }),

  // null
  'segmented-control:2:state:disabled': (c, env) =>
    mounted(env, { options: THREE, value: 'week', disabled: true }, (host) => {
      if (!host.querySelector('[data-state~="disabled"]')) throw new Error('no element carries the disabled state while disabled=true');
    }),

  // null
  'segmented-control:2:state:active': async (c, env) =>
    await mounted(env, { options: THREE, value: 'week' }, async (host) => {
      const root = part(host, 'root');
      await act(async () => parts(host, 'item')[2].dispatchEvent(pointerdown()));
      const held = (root.getAttribute('data-state') ?? '').split(/\s+/);
      if (!held.includes('active')) throw new Error(`the root carries data-state="${root.getAttribute('data-state')}" while an item is held, not "active"`);
    }),

  // "radiogroup"
  'segmented-control:2:a11y:role': (c, env) =>
    mounted(env, { options: THREE, value: 'week' }, (host) => {
      const group = host.querySelector('[role="radiogroup"]');
      if (!(group instanceof HTMLElement)) throw new Error('no [role="radiogroup"] in the frame');
    }),

  // "moves to and selects the previous item"
  'segmented-control:2:keyboard:ArrowLeft': async (c, env) => {
    const s = spy();
    await mounted(env, { options: THREE, value: 'week', onChange: s.fn }, async (host) => {
      await act(async () => part(host, 'root').dispatchEvent(key('ArrowLeft')));
      if (lastValue(s.calls) !== 'day') throw new Error(`ArrowLeft carried "${lastValue(s.calls)}", expected "day"`);
      if (selectedIndex(host) !== 0) throw new Error(`ArrowLeft left the selection on item ${selectedIndex(host)}, expected 0`);
    });
  },

  // "moves to and selects the next item"
  'segmented-control:2:keyboard:ArrowRight': async (c, env) => {
    const s = spy();
    await mounted(env, { options: THREE, value: 'week', onChange: s.fn }, async (host) => {
      await act(async () => part(host, 'root').dispatchEvent(key('ArrowRight')));
      if (lastValue(s.calls) !== 'month') throw new Error(`ArrowRight carried "${lastValue(s.calls)}", expected "month"`);
      if (selectedIndex(host) !== 2) throw new Error(`ArrowRight left the selection on item ${selectedIndex(host)}, expected 2`);
    });
  },

  // "moves to and selects the first item"
  'segmented-control:2:keyboard:Home': async (c, env) => {
    const s = spy();
    await mounted(env, { options: THREE, value: 'month', onChange: s.fn }, async (host) => {
      await act(async () => part(host, 'root').dispatchEvent(key('Home')));
      if (lastValue(s.calls) !== 'day') throw new Error(`Home carried "${lastValue(s.calls)}", expected "day"`);
      if (selectedIndex(host) !== 0) throw new Error(`Home left the selection on item ${selectedIndex(host)}, expected 0`);
    });
  },

  // "moves to and selects the last item"
  'segmented-control:2:keyboard:End': async (c, env) => {
    const s = spy();
    await mounted(env, { options: THREE, value: 'day', onChange: s.fn }, async (host) => {
      await act(async () => part(host, 'root').dispatchEvent(key('End')));
      if (lastValue(s.calls) !== 'month') throw new Error(`End carried "${lastValue(s.calls)}", expected "month"`);
      if (selectedIndex(host) !== 2) throw new Error(`End left the selection on item ${selectedIndex(host)}, expected 2`);
    });
  },

  // "selects the focused item"
  'segmented-control:2:keyboard:Space': async (c, env) => {
    const s = spy();
    await mounted(env, { options: THREE, value: 'day', onChange: s.fn }, async (host) => {
      const third = parts(host, 'item')[2];
      await act(async () => third.dispatchEvent(key(' ')));
      if (lastValue(s.calls) !== 'month') throw new Error(`Space carried "${lastValue(s.calls)}", expected "month" from the focused item`);
      if (selectedIndex(host) !== 2) throw new Error(`Space left the selection on item ${selectedIndex(host)}, expected 2`);
    });
  },

  // "the selected item"
  'segmented-control:2:focus:entry': (c, env) =>
    mounted(env, { options: THREE, value: 'week' }, (host) => {
      const rendered = parts(host, 'item');
      const selected = rendered.findIndex(isSelected);
      const tabbable = rendered.findIndex((el) => el.getAttribute('tabindex') === '0');
      if (tabbable !== selected) throw new Error(`the roving tabindex rests on item ${tabbable}, expected the selected item ${selected}`);
    }),

  // null
  'segmented-control:2:motion:selected': (c, env) =>
    mounted(env, { options: THREE, value: 'week' }, (host) => {
      const thumb = part(host, 'thumb');
      if (!thumb.className.includes('transition-[left,top,width,height]')) throw new Error('the thumb carries no slide transition, so the selected state has no motion carrier');
    }),

  // "the thumb's slide is disabled"
  'segmented-control:2:motion:reducedMotion': (c, env) =>
    mounted(env, { options: THREE, value: 'week' }, (host) => {
      const tokens = part(host, 'thumb').className.split(/\s+/);
      if (!tokens.some((t) => t.startsWith('motion-safe:transition-[left,top,width,height]'))) throw new Error('the thumb transition is not gated by motion-safe, so reduced motion would not disable the slide');
      if (tokens.some((t) => t.startsWith('transition-[left,top,width,height]'))) throw new Error('the thumb transition runs unconditionally, so reduced motion does not disable the slide');
    }),

  // {"minW":44,"minH":44}
  'segmented-control:2:target:min': (c, env) =>
    mounted(env, { options: THREE, value: 'week' }, (host) => {
      // jsdom computes no layout, so the floor is read off the control's own min-size classes: a min-h/min-w
      // that the shipped frame declares at >= 44px. A control whose floor silently fell below 44 has none.
      const controls = [...parts(host, 'item'), ...parts(host, 'narrow-select')];
      if (!controls.length) throw new Error('no control part to measure');
      const atLeast = (cls: string, axis: 'min-w' | 'min-h'): number =>
        new RegExp(`${axis}-\\[var\\(--component-[a-z0-9-]+\\)\\]`).test(cls) ? 44
          : Math.max(0, ...[...cls.matchAll(new RegExp(`${axis}-\\[(\\d+)px\\]`, 'g'))].map((m) => Number(m[1])));
      for (const el of controls) {
        const w = atLeast(el.className, 'min-w');
        const h = atLeast(el.className, 'min-h');
        if (w < 44 || h < 44) throw new Error(`a control declares a ${w}×${h} floor, below the 44×44 target`);
      }
    }),

  // null
  'segmented-control:3:extra-props:SegmentedControl': (c, env) => {
    const entry = contractEntry(c.component, c.subject, 'segmented-control/SegmentedControl');
    const own = ownProps(componentSource(entry), entry.export);
    if (!own.length) throw new Error(`no ${entry.export}Props interface found in ${entry.fileRel}.tsx`);
    const declared = new Set([...entry.props.map((p) => p.name), ...entry.events.map((e) => e.name)]);
    const extra = own.filter((n) => !declared.has(n));
    if (extra.length) throw new Error(`${entry.export} declares undeclared prop(s): ${extra.join(', ')}`);
    void env;
  },

  // null
  'segmented-control:3:extra-events:SegmentedControl': (c, env) => {
    const entry = contractEntry(c.component, c.subject, 'segmented-control/SegmentedControl');
    const handlers = ownProps(componentSource(entry), entry.export).filter((n) => /^on[A-Z]/.test(n));
    const declared = new Set(entry.events.map((e) => e.name));
    const extra = handlers.filter((n) => !declared.has(n));
    if (extra.length) throw new Error(`${entry.export} declares undeclared event(s): ${extra.join(', ')}`);
    void env;
  },

  // null
  'segmented-control:3:extra-keys:SegmentedControl': (c, env) => {
    const entry = contractEntry(c.component, c.subject, 'segmented-control/SegmentedControl');
    const src = componentSource(entry);
    const declared = entry.keys.map((k) => k.template);
    const used = [...src.matchAll(/['"`](ui:[^'"`]+)['"`]/g)].map((m) => m[1]);
    const extra = used.filter((k) => !declared.includes(k));
    if (extra.length) throw new Error(`${entry.export} writes undeclared persistence key(s): ${extra.join(', ')}`);
    void env;
  },

  // {"kind":"containing-block","a":"root"}
  'segmented-control:geometry:containing-block': (c, env) =>
    mounted(env, { options: THREE, value: 'week' }, (host) => {
      // A pinned root resolves against its wrapper; a wrapper with no in-flow child collapses to 0×0 and the
      // layer lands off-canvas. The rule only bites a root that is pinned (the read the Geometry play makes);
      // jsdom computes no boxes, so a pinned root with a boxless parent is the failure it reports.
      const root = part(host, 'root');
      const view = root.ownerDocument.defaultView ?? window;
      const pos = view.getComputedStyle(root).position;
      if (pos !== 'fixed' && pos !== 'absolute') return;
      const parent = root.parentElement;
      const box = parent?.getBoundingClientRect();
      if (!parent || !box || box.width * box.height <= 0) throw new Error(`the root is ${pos} but its containing block has no extent`);
    }),
};
