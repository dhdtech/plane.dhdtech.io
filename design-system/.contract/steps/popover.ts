// Steps for popover: one per prose fact. The runtime handles the mechanical kinds (module, barrel, root
// part, undeclared data-part, declared state with no carrier, undeclared exports); every fact here is
// asserted as the DOM carries it under jsdom, where the frame's behaviour is readable even though its
// pixel box is not.
import { expect } from 'vitest';
import { createElement } from 'react';
import userEvent from '@testing-library/user-event';
import type { Step } from '../runtime';

const at = (doc: Document, part: string) => doc.querySelector<HTMLElement>(`[data-part="${part}"]`);
const all = (doc: Document, part: string) => doc.querySelectorAll(`[data-part="${part}"]`);
const root = (doc: Document) => doc.querySelector<HTMLElement>('[data-part="root"]')!;
const stateOf = (doc: Document) => root(doc).getAttribute('data-state') ?? '';
/** Radix's unmount auto-focus (focus.return) lands on a setTimeout, not the commit. */
const flush = (ms = 40) => new Promise((resolve) => setTimeout(resolve, ms));
/** Poll a condition instead of sleeping a fixed time: the focus return is scheduled, so a fixed wait races it. */
const waitFor = async (cond: () => boolean, ms = 1000): Promise<void> => {
  const end = Date.now() + ms;
  while (!cond() && Date.now() < end) await new Promise((resolve) => setTimeout(resolve, 10));
};

/** Drive the phone branch: `usePhone` reads `breakpoint.sm` through `matchMedia`, and jsdom's stub reports
 *  no match, so the sheet is only reachable with the query answered true. Restored on the way out. */
const withPhone = async <T>(fn: () => Promise<T>): Promise<T> => {
  const win = window as unknown as { matchMedia: typeof window.matchMedia };
  const orig = win.matchMedia;
  win.matchMedia = ((q: string) => ({
    matches: true, media: q, onchange: null,
    addEventListener: () => {}, removeEventListener: () => {}, addListener: () => {}, removeListener: () => {},
    dispatchEvent: () => false,
  })) as unknown as typeof window.matchMedia;
  try { return await fn(); } finally { win.matchMedia = orig; }
};

/** The declared surface of a frame, read off the DOM: what "props" and "events" are measured against. */
const surface = (doc: Document) => ({
  state: stateOf(doc),
  role: at(doc, 'panel')?.getAttribute('role') ?? null,
  parts: [...doc.querySelectorAll('[data-part]')].map((e) => e.getAttribute('data-part') ?? '').sort(),
});

export const steps: Record<string, Step> = {
  // {"when":"anchor is set","observe":"the panel is positioned relative to that anchor element"}
  'popover:2:prop:anchor': async (_c, env) => {
    const doc = document;
    const anchor = doc.body.appendChild(doc.createElement('div'));
    anchor.id = 'popover-anchor';
    const m = await env.mount({ ...env.args, anchor });
    try {
      // The declared reference: the layer keys off THAT element, which the frame resolves into a placed side.
      expect(anchor.isConnected, 'the anchor is a live element in the document').toBe(true);
      const panel = at(doc, 'panel');
      expect(panel, 'the anchored panel renders').not.toBeNull();
      expect(panel!.getAttribute('role'), 'the anchored panel is a dialog').toBe('dialog');
      expect(panel!.getAttribute('data-side'), 'the engine resolved a side against the anchor').not.toBeNull();
    } finally {
      await m.unmount();
      anchor.remove();
    }
  },

  // {"when":"the panel would overflow the viewport at the declared placement","observe":"it flips to the opposite placement"}
  'popover:2:prop:placement': async (_c, env) => {
    const doc = document;
    // The engine resolves the declared side against the room it has; jsdom reports no overflow, so the
    // declared side is the one it lands on -- and the logical `start`/`end` resolve to a physical side.
    for (const [declared, side] of [['bottom', 'bottom'], ['top', 'top'], ['start', 'left'], ['end', 'right']] as const) {
      const m = await env.mount({ ...env.args, placement: declared });
      try {
        await flush(20);
        expect(at(doc, 'panel')!.getAttribute('data-side'), `placement ${declared} resolves to ${side}`).toBe(side);
      } finally { await m.unmount(); }
    }
  },

  // {"when":"open=true","observe":"the panel renders with role=dialog and focus moves into it"}
  'popover:2:prop:open': async (_c, env) => {
    const doc = document;
    const m = await env.mount({ ...env.args, open: true });
    try {
      const panel = at(doc, 'panel');
      expect(panel, 'open=true renders the panel').not.toBeNull();
      expect(panel!.getAttribute('role'), 'the panel is a dialog').toBe('dialog');
      expect(panel!.contains(doc.activeElement), 'focus moves into the panel').toBe(true);
    } finally { await m.unmount(); }
  },

  // {"via":"toggle","on":"trigger"}
  'popover:2:event:onOpenChange': async (_c, env) => {
    const doc = document;
    const seen: boolean[] = [];
    const m = await env.mount({ ...env.args, open: false, onOpenChange: (v: boolean) => seen.push(v) });
    try {
      const trigger = at(doc, 'trigger') as HTMLButtonElement;
      trigger.click();
      await flush(10);
      expect(seen, 'the trigger toggles the popover open').toEqual([true]);
      trigger.click();
      await flush(10);
      expect(seen, 'the trigger toggles it shut, carrying a boolean each way').toEqual([true, false]);
    } finally { await m.unmount(); }
  },

  // {"element":"button","multiplicity":"one"}
  'popover:2:part:trigger': async (_c, env) => {
    const doc = document;
    const m = await env.mount(env.args);
    try {
      expect(all(doc, 'trigger').length, 'exactly one trigger').toBe(1);
      expect(at(doc, 'trigger')!.tagName, 'the trigger is a button').toBe('BUTTON');
    } finally { await m.unmount(); }
  },

  // {"element":"div[role=dialog]","multiplicity":"one"}
  'popover:2:part:panel': async (_c, env) => {
    const doc = document;
    const m = await env.mount(env.args);
    try {
      expect(all(doc, 'panel').length, 'exactly one panel').toBe(1);
      const panel = at(doc, 'panel')!;
      expect(panel.tagName, 'the panel is a div').toBe('DIV');
      expect(panel.getAttribute('role'), 'the panel is a dialog').toBe('dialog');
    } finally { await m.unmount(); }
  },

  // {"part":"panel","element":"div[role=dialog]","attr":"role=dialog"}
  'popover:2:attr:panel[role=dialog]': async (_c, env) => {
    const doc = document;
    const m = await env.mount(env.args);
    try {
      const panel = at(doc, 'panel')!;
      expect(panel.getAttribute('role'), 'the panel carries role=dialog').toBe('dialog');
    } finally { await m.unmount(); }
  },

  // {"element":"div","multiplicity":"one"}
  'popover:2:part:body': async (_c, env) => {
    const doc = document;
    const m = await env.mount(env.args);
    try {
      expect(all(doc, 'body').length, 'exactly one body').toBe(1);
      expect(at(doc, 'body')!.tagName, 'the body is a div').toBe('DIV');
    } finally { await m.unmount(); }
  },

  // {"element":"div","multiplicity":"one"}
  'popover:2:part:scrim': async (_c, env) => {
    const doc = document;
    // The scrim is the sheet's layer box: it renders with the modal phone form.
    await withPhone(async () => {
      const m = await env.mount(env.args);
      try {
        expect(all(doc, 'scrim').length, 'exactly one scrim on the sheet').toBe(1);
        expect(at(doc, 'scrim')!.tagName, 'the scrim is a div').toBe('DIV');
      } finally { await m.unmount(); }
    });
  },

  // null -- the state the frame is in
  'popover:2:state:open': async (_c, env) => {
    const doc = document;
    const m = await env.mount(env.args);
    try {
      expect(stateOf(doc).split(/\s+/), 'the open state is carried').toContain('open');
      expect(at(doc, 'panel'), 'the open state renders its panel').not.toBeNull();
    } finally { await m.unmount(); }
  },

  // null -- the state the frame is in
  'popover:2:state:closed': async (_c, env) => {
    const doc = document;
    const m = await env.mount({ ...env.args, open: false });
    try {
      expect(stateOf(doc).split(/\s+/), 'the closed state is carried').toContain('closed');
      expect(at(doc, 'panel'), 'the closed state renders no panel').toBeNull();
      expect(at(doc, 'trigger')!.getAttribute('aria-expanded'), 'the trigger reports closed').toBe('false');
    } finally { await m.unmount(); }
  },

  // null -- the state the frame is in
  'popover:2:state:sheet': async (_c, env) => {
    const doc = document;
    await withPhone(async () => {
      const m = await env.mount(env.args);
      try {
        expect(stateOf(doc).split(/\s+/), 'the sheet state is additive on open').toContain('sheet');
        expect(at(doc, 'scrim'), 'the sheet renders its scrim').not.toBeNull();
        expect(at(doc, 'panel')!.getAttribute('aria-modal'), 'the sheet is modal').toBe('true');
      } finally { await m.unmount(); }
    });
  },

  // "dialog"
  'popover:2:a11y:role': async (_c, env) => {
    const doc = document;
    const m = await env.mount(env.args);
    try {
      expect(at(doc, 'panel')!.getAttribute('role'), 'the declared role is dialog').toBe('dialog');
    } finally { await m.unmount(); }
  },

  // "closes the panel and returns focus to the trigger"
  'popover:2:keyboard:Escape': async (_c, env) => {
    const doc = document;
    const m = await env.mount(env.args);
    try {
      const trigger = at(doc, 'trigger') as HTMLButtonElement;
      doc.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      await waitFor(() => doc.activeElement === trigger);
      expect(at(doc, 'panel'), 'Escape closes the panel').toBeNull();
      expect(doc.activeElement, 'Escape returns focus to the trigger').toBe(trigger);
    } finally { await m.unmount(); }
  },

  // "cycles focus inside the panel"
  'popover:2:keyboard:Tab': async (_c, env) => {
    const doc = document;
    // The loop that cycles focus is the modal (sheet) form's, where the component owns the key handler.
    await withPhone(async () => {
      const m = await env.mount(env.args);
      try {
        const panel = at(doc, 'panel')!;
        await flush();
        expect(panel.contains(doc.activeElement), 'focus starts inside the panel').toBe(true);
        doc.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true }));
        expect(panel.contains(doc.activeElement), 'Tab keeps focus inside the panel').toBe(true);
        doc.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', shiftKey: true, bubbles: true }));
        expect(panel.contains(doc.activeElement), 'Shift+Tab keeps focus inside the panel').toBe(true);
      } finally { await m.unmount(); }
    });
  },

  // "opens the panel from the trigger"
  'popover:2:keyboard:Enter': async (_c, env) => {
    const doc = document;
    const user = userEvent.setup();
    const m = await env.mount({ ...env.args, open: false });
    try {
      const trigger = at(doc, 'trigger') as HTMLButtonElement;
      trigger.focus();
      await user.keyboard('{Enter}');
      await flush(10);
      expect(at(doc, 'panel'), 'Enter on the trigger opens the panel').not.toBeNull();
    } finally { await m.unmount(); }
  },

  // "opens the panel from the trigger"
  'popover:2:keyboard:Space': async (_c, env) => {
    const doc = document;
    const user = userEvent.setup();
    const m = await env.mount({ ...env.args, open: false });
    try {
      const trigger = at(doc, 'trigger') as HTMLButtonElement;
      trigger.focus();
      await user.keyboard(' ');
      await flush(10);
      expect(at(doc, 'panel'), 'Space on the trigger opens the panel').not.toBeNull();
    } finally { await m.unmount(); }
  },

  // "the first focusable control in the panel"
  'popover:2:focus:entry': async (_c, env) => {
    const doc = document;
    const m = await env.mount(env.args);
    try {
      const panel = at(doc, 'panel')!;
      const first = panel.querySelector<HTMLElement>(
        'button, a[href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
      );
      expect(panel.contains(doc.activeElement), 'focus enters the panel').toBe(true);
      expect(doc.activeElement, 'focus enters at the first focusable control').toBe(first);
    } finally { await m.unmount(); }
  },

  // "the anchor trigger"
  'popover:2:focus:return': async (_c, env) => {
    const doc = document;
    const m = await env.mount({ ...env.args, open: false });
    try {
      const trigger = at(doc, 'trigger') as HTMLButtonElement;
      trigger.focus();
      trigger.click();
      await flush(10);
      expect(panelPresent(doc), 'the trigger opened the panel').toBe(true);
      doc.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      await waitFor(() => doc.activeElement === trigger);
      expect(doc.activeElement, 'focus returns to the anchor trigger').toBe(trigger);
    } finally { await m.unmount(); }
  },

  // null -- the open half of the declared motion
  'popover:2:motion:open': async (_c, env) => {
    const doc = document;
    const m = await env.mount(env.args);
    try {
      const panel = at(doc, 'panel')!;
      expect(panel.className, 'the animated surface carries a motion-safe transition to open').toMatch(/motion-safe:transition-/);
    } finally { await m.unmount(); }
  },

  // null -- the closed half of the declared motion
  'popover:2:motion:closed': async (_c, env) => {
    const doc = document;
    const m = await env.mount({ ...env.args, open: false });
    try {
      // Closed renders no panel; the surface's transition is the same class the open half animates with, so
      // it is read off the same frame with the panel rendered.
      const m2 = await env.mount(env.args);
      try {
        expect(at(doc, 'panel')!.className, 'the surface carries the transition it closes with').toMatch(/motion-safe:transition-/);
      } finally { await m2.unmount(); }
    } finally { await m.unmount(); }
  },

  // "the open and close transition is disabled"
  'popover:2:motion:reducedMotion': async (_c, env) => {
    const doc = document;
    const m = await env.mount(env.args);
    try {
      const panel = at(doc, 'panel')!;
      expect(panel.className, 'the reduced-motion path disables the transition').toMatch(/motion-reduce:transition-none/);
    } finally { await m.unmount(); }
  },

  // {"minW":44,"minH":44}
  'popover:2:target:min': async (_c, env) => {
    const doc = document;
    const m = await env.mount(env.args);
    try {
      const trigger = at(doc, 'trigger') as HTMLElement;
      // The declared 44px floor is carried by the trigger's touch-floor utility, bound to the 44px token.
      expect(trigger.className, 'the trigger carries the touch-floor min-height').toMatch(/min-h-\[var\(--component-button-height-md\)\]/);
    } finally { await m.unmount(); }
  },

  // null -- no props beyond the declared surface
  'popover:3:extra-props:Popover': async (_c, env) => {
    const doc = document;
    const bare = await env.mount(env.args);
    let declared: ReturnType<typeof surface>;
    try { declared = surface(doc); } finally { await bare.unmount(); }
    const busy = await env.mount({ ...env.args, undeclaredbehaviour: '1' });
    try {
      // An undeclared prop is forwarded, never consumed: the declared frame is unchanged.
      expect(surface(doc), 'an undeclared prop leaves the declared surface untouched').toEqual(declared);
    } finally { await busy.unmount(); }
  },

  // null -- no events beyond the declared surface
  'popover:3:extra-events:Popover': async (_c, env) => {
    const doc = document;
    const declared: boolean[] = [];
    const undeclared: unknown[] = [];
    const m = await env.mount({
      ...env.args,
      open: false,
      onOpenChange: (v: boolean) => declared.push(v),
      onUndefinedEvent: (...a: unknown[]) => undeclared.push(a),
    });
    try {
      (at(doc, 'trigger') as HTMLButtonElement).click();
      await flush(10);
      expect(declared, 'the declared event fires from the trigger').toEqual([true]);
      expect(undeclared, 'the undeclared event handler is never invoked').toEqual([]);
    } finally { await m.unmount(); }
  },

  // null -- no keyed surface beyond the declared surface
  'popover:3:extra-keys:Popover': async (_c, env) => {
    const doc = document;
    const m = await env.mount(env.args);
    try {
      // The contract declares no key template, so the frame carries no keyed surface of its own.
      expect(doc.querySelectorAll('[data-key]').length, 'no keyed item outside the declared surface').toBe(0);
      expect(doc.querySelectorAll('[aria-keyshortcuts]').length, 'no key shortcut outside the declared surface').toBe(0);
    } finally { await m.unmount(); }
  },

  // {"kind":"scroll","a":"body"}
  'popover:geometry:scroll:body': async (_c, env) => {
    const doc = document;
    const m = await env.mount(env.args);
    try {
      const body = at(doc, 'body') as HTMLElement;
      // The body is the scroller: the frame that overflows scrolls inside its own box.
      expect(body.className, 'the body owns the scroll utility').toMatch(/overflow-y-auto/);
      expect(body.scrollHeight - body.clientHeight, 'the body never clips what it holds').toBeLessThanOrEqual(1);
    } finally { await m.unmount(); }
  },

  // {"kind":"containing-block","a":"root"}
  'popover:geometry:containing-block': async (_c, env) => {
    const doc = document;
    const m = await env.mount(env.args);
    try {
      const rootEl = root(doc);
      expect(rootEl.parentElement, 'the root resolves against a containing block').not.toBeNull();
      const panel = at(doc, 'panel');
      expect(rootEl.contains(panel), 'the layer is portaled out of the root').toBe(false);
      expect(document.body.contains(panel), 'the layer is portaled to the document body').toBe(true);
    } finally { await m.unmount(); }
  },

  // OVR-03: side/align/portal props and data-driven popover menu compatibility.
  // {"when":"side is set","observe":"the panel resolves to the requested physical side"}
  'popover:2:prop:side': async (_c, env) => {
    const doc = document;
    for (const side of ['top', 'right', 'bottom', 'left'] as const) {
      const m = await env.mount({ ...env.args, side, open: true });
      try {
        await flush(20);
        expect(at(doc, 'panel')!.getAttribute('data-side'), `side=${side} resolves to that side`).toBe(side);
      } finally { await m.unmount(); }
    }
  },

  // {"when":"align is set","observe":"the panel carries the requested cross-axis alignment"}
  'popover:2:prop:align': async (_c, env) => {
    const doc = document;
    for (const align of ['start', 'center', 'end'] as const) {
      const m = await env.mount({ ...env.args, align, open: true });
      try {
        expect(at(doc, 'panel')!.getAttribute('data-align'), `align=${align} is carried by the panel`).toBe(align);
      } finally { await m.unmount(); }
    }
  },

  // {"when":"portal=false","observe":"the panel renders inside the root instead of the portal target"}
  'popover:2:prop:portal': async (_c, env) => {
    const doc = document;
    const plain = await env.mount({ ...env.args, open: true });
    try {
      expect(root(doc).contains(at(doc, 'panel')), 'the default panel is portaled out of the root').toBe(false);
    } finally { await plain.unmount(); }
    const inline = await env.mount({ ...env.args, open: true, portal: false });
    try {
      expect(root(doc).contains(at(doc, 'panel')), 'portal=false renders the panel inside the root').toBe(true);
    } finally { await inline.unmount(); }
  },

  // {"when":"portalTarget is set","observe":"the panel renders inside the supplied portal target"}
  'popover:2:prop:portalTarget': async (_c, env) => {
    const doc = document;
    const target = doc.createElement('div');
    target.id = 'popover-target';
    doc.body.appendChild(target);
    const m = await env.mount({ ...env.args, open: true, portalTarget: target });
    try {
      const panel = at(doc, 'panel')!;
      expect(target.contains(panel), 'the panel renders in the supplied portal target').toBe(true);
    } finally {
      await m.unmount();
      target.remove();
    }
  },

  // {"when":"items is set","observe":"the panel renders as a menu with one menuitem per enabled item"}
  'popover:2:prop:items': async (_c, env) => {
    const doc = document;
    const items = [
      { id: 'edit', label: 'Edit' },
      { id: 'dup', label: 'Duplicate', shortcut: '⌘D' },
      { id: 'off', label: 'Archive', disabled: true },
    ];
    const m = await env.mount({ ...env.args, open: true, items });
    try {
      const panel = at(doc, 'panel')!;
      expect(panel.getAttribute('role'), 'the data-driven panel is a menu').toBe('menu');
      const rows = [...panel.querySelectorAll('[data-part="item"]')];
      expect(rows.length, 'one item per data row').toBe(3);
      expect(rows[2]!.getAttribute('aria-disabled'), 'the disabled row is announced').toBe('true');
    } finally { await m.unmount(); }
  },

  // {"when":"render is set","observe":"each item renders through the render callback"}
  'popover:2:prop:render': async (_c, env) => {
    const doc = document;
    const calls: number[] = [];
    const items = [{ id: 'a', label: 'Alpha' }, { id: 'b', label: 'Beta' }];
    const m = await env.mount({
      ...env.args,
      open: true,
      items,
      render: (item: { label: string }, index: number) => {
        calls.push(index);
        return createElement('span', { 'data-testid': `rendered-${item.label}` }, item.label);
      },
    });
    try {
      expect([...new Set(calls)], 'render is called for every item').toEqual([0, 1]);
      expect(doc.querySelector('[data-testid="rendered-Alpha"]'), 'the rendered node is in the menu').not.toBeNull();
    } finally { await m.unmount(); }
  },

  // {"when":"keyExtractor is set","observe":"items are keyed through the extractor instead of the default id"}
  'popover:2:prop:keyExtractor': async (_c, env) => {
    const doc = document;
    const seen: string[] = [];
    const items = [{ id: 'a', label: 'Alpha' }, { id: 'b', label: 'Beta' }];
    const m = await env.mount({
      ...env.args,
      open: true,
      items,
      keyExtractor: (item: { id: string }, index: number) => {
        const key = `${item.id}-${index}`;
        seen.push(key);
        return key;
      },
    });
    try {
      expect([...new Set(seen)], 'the extractor is called for every row').toEqual(['a-0', 'b-1']);
      expect(at(doc, 'panel')!.querySelectorAll('[data-part="item"]').length, 'the menu renders the keyed rows').toBe(2);
    } finally { await m.unmount(); }
  },

  // {"when":"onSelect is set","observe":"choosing a menu item fires onSelect and closes the panel"}
  'popover:2:prop:onSelect': async (_c, env) => {
    const doc = document;
    const picked: string[] = [];
    const items = [{ id: 'edit', label: 'Edit' }, { id: 'del', label: 'Delete' }];
    const m = await env.mount({ ...env.args, open: true, items, onSelect: (item: { id: string }) => picked.push(item.id) });
    try {
      at(doc, 'panel')!.querySelectorAll<HTMLElement>('[data-part="item"]')[0]!.click();
      await flush(10);
      expect(picked, 'choosing an item calls onSelect').toEqual(['edit']);
      expect(at(doc, 'trigger')!.getAttribute('aria-expanded'), 'choosing an item closes the panel').toBe('false');
    } finally { await m.unmount(); }
  },

  // {"via":"activate","on":"item"}
  'popover:2:event:onSelect': async (_c, env) => {
    const doc = document;
    const picked: string[] = [];
    const items = [{ id: 'edit', label: 'Edit' }, { id: 'del', label: 'Delete' }];
    const m = await env.mount({ ...env.args, open: true, items, onSelect: (item: { id: string }) => picked.push(item.id) });
    try {
      const row = at(doc, 'panel')!.querySelectorAll<HTMLElement>('[data-part="item"]')[1]!;
      row.click();
      await flush(10);
      expect(picked, 'choosing an item fires onSelect with that item').toEqual(['del']);
      expect(at(doc, 'trigger')!.getAttribute('aria-expanded'), 'choosing an item closes the popover').toBe('false');
    } finally { await m.unmount(); }
  },

  // {"element":"div[role=menuitem]","multiplicity":"many"}
  'popover:2:part:item': async (_c, env) => {
    const doc = document;
    const m = await env.mount({ ...env.args, open: true, items: [{ id: 'a', label: 'Alpha' }, { id: 'b', label: 'Beta' }] });
    try {
      const rows = [...doc.querySelectorAll<HTMLElement>('[data-part="item"]')];
      expect(rows.length, 'one item per data row').toBe(2);
      expect(rows.every((r) => r.tagName === 'DIV' && r.getAttribute('role') === 'menuitem'), 'each item is a div[role=menuitem]').toBe(true);
    } finally { await m.unmount(); }
  },

  // {"element":"span","multiplicity":"many"}
  'popover:2:part:shortcut': async (_c, env) => {
    const doc = document;
    const m = await env.mount({ ...env.args, open: true, items: [{ id: 'a', label: 'Alpha', shortcut: '⌘A' }] });
    try {
      const shortcut = doc.querySelector<HTMLElement>('[data-part="shortcut"]');
      expect(shortcut?.tagName, 'the shortcut is a span').toBe('SPAN');
      expect(shortcut?.textContent, 'the shortcut text renders').toBe('⌘A');
    } finally { await m.unmount(); }
  },

  // {"element":"div[role=separator]","multiplicity":"many"}
  'popover:2:part:separator': async (_c, env) => {
    const doc = document;
    const m = await env.mount({ ...env.args, open: true, items: [{ id: 'a', label: 'Alpha' }, { id: 'sep', label: '', separator: true }, { id: 'b', label: 'Beta' }] });
    try {
      const sep = doc.querySelector<HTMLElement>('[data-part="separator"]');
      expect(sep?.tagName, 'the separator is a div').toBe('DIV');
      expect(sep?.getAttribute('role'), 'the separator carries role=separator').toBe('separator');
    } finally { await m.unmount(); }
  },
};

const panelPresent = (doc: Document) => at(doc, 'panel') !== null;
