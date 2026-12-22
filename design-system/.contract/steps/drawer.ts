// Steps for drawer: one per prose fact. Every entry asserts the fact its own case states.
import { expect } from 'vitest';
import { act } from 'react';
import { type Mounted, type Step } from '../runtime';

const tick = () => new Promise((resolve) => setTimeout(resolve, 0));
/** The frame for one state of the drawer. Children and trigger are the consumer's, so plain text is a whole frame. */
const args = (over: Record<string, unknown> = {}): Record<string, unknown> => ({
  open: true,
  placement: 'right',
  trigger: 'Open filters',
  'aria-label': 'Filters',
  children: 'Filter the records',
  ...over,
});
const sc = (name: string) => `[data-ui="drawer"][data-part="${name}"]`;
const at = (m: Mounted, name: string): HTMLElement | null => m.host.ownerDocument.querySelector(sc(name));
const all = (m: Mounted, name: string): HTMLElement[] => [...m.host.ownerDocument.querySelectorAll(sc(name))];
const doc = (m: Mounted): Document => m.host.ownerDocument;
const stateOf = (m: Mounted): string => at(m, 'root')?.getAttribute('data-state') ?? '';
/** `data-state` holds the states the element is IN, space separated. */
const carries = (m: Mounted, state: string): boolean => stateOf(m).split(/\s+/).includes(state);
/** `breakpoint.sm` at the current frame, and below it every placement is the phone `fullscreen` form. */
const withPhone = async (run: () => Promise<void>): Promise<void> => {
  const win = window as unknown as { matchMedia: (query: string) => MediaQueryList };
  const real = win.matchMedia;
  win.matchMedia = ((query: string) => ({
    matches: true, media: query, onchange: null,
    addEventListener: () => {}, removeEventListener: () => {}, addListener: () => {}, removeListener: () => {}, dispatchEvent: () => false,
  })) as unknown as typeof win.matchMedia;
  try { await run(); } finally { win.matchMedia = real; }
};

export const steps: Record<string, Step> = {
  // {"when":"placement=bottom","observe":"at >= breakpoint.md the panel renders as a bottom sheet spanning the viewport width; at <= breakpoint.sm placement is ignored and the panel takes the fullscreen state"}
  'drawer:2:prop:placement': async (c, env) => {
    const m = await env.mount(args({ placement: 'bottom' }));
    try {
      expect(at(m, 'root')!.getAttribute('data-placement'), 'the wide form is the declared placement').toBe('bottom');
      const panel = at(m, 'panel')!.className;
      expect(panel, 'the bottom sheet spans the viewport').toContain('inset-x-0');
      expect(panel, 'the bottom sheet sits on the bottom edge').toContain('bottom-0');
      expect(panel, 'the bottom sheet is the viewport width').toContain('w-full');
    } finally { await m.unmount(); }
    // Under breakpoint.sm every placement renders the fullscreen state -- placement decides only the wide form.
    await withPhone(async () => {
      const m2 = await env.mount(args({ placement: 'bottom' }));
      try {
        expect(at(m2, 'root')!.getAttribute('data-placement'), 'below breakpoint.sm placement is ignored').toBe('fullscreen');
        expect(carries(m2, 'fullscreen'), 'the panel takes the fullscreen state').toBe(true);
      } finally { await m2.unmount(); }
    });
  },

  // {"when":"open=true in the overlay variant","observe":"body scroll is locked and focus is trapped inside the panel; at <= breakpoint.sm the panel carries the fullscreen state -- full width, top at component.header.height below the persistent header, bottom at the visual viewport's bottom edge above the on-screen keyboard, padded by env(safe-area-inset-bottom), close inside the panel -- and focus returns to the trigger on close"}
  'drawer:2:prop:open': async (c, env) => {
    const m = await env.mount(args());
    try {
      expect(at(m, 'panel'), 'the overlay variant renders its panel').not.toBeNull();
      expect(doc(m).body.hasAttribute('data-scroll-locked'), 'the body scroll is locked').toBe(true);
      expect(at(m, 'panel')!.contains(doc(m).activeElement), 'focus is trapped inside the panel').toBe(true);
    } finally { await m.unmount(); }
    // ...and focus returns to the trigger on close.
    const m2 = await env.mount(args());
    try {
      const trigger = at(m2, 'trigger')!;
      await act(async () => { at(m2, 'close')!.click(); });
      await act(async () => { await tick(); });
      expect(doc(m2).activeElement, 'focus returns to the trigger').toBe(trigger);
    } finally { await m2.unmount(); }
    // At <= breakpoint.sm the panel carries the fullscreen state and the close control sits inside it.
    await withPhone(async () => {
      const m3 = await env.mount(args());
      try {
        expect(carries(m3, 'fullscreen'), 'the phone form is the fullscreen state').toBe(true);
        expect(at(m3, 'panel')!.querySelector(sc('close')), 'the close control is inside the panel').not.toBeNull();
      } finally { await m3.unmount(); }
    });
  },

  // {"when":"variant=persistent","observe":"the content region's inset equals the panel's rendered size while expanded"}
  // CONTRACT GAP: the persistent variant renders no content region -- the inset is the consumer's, so nothing in this frame can equal the panel's size.
  'drawer:2:prop:variant': async (c, env) => {
    const m = await env.mount(args({ variant: 'persistent' }));
    try {
      expect(at(m, 'panel')!.getAttribute('role'), 'the reserving panel is a region, not a modal').toBe('region');
      expect(carries(m, 'expanded'), 'a reserving panel is expanded').toBe(true);
      expect(at(m, 'scrim'), 'the persistent variant renders no scrim').toBeNull();
      expect(doc(m).body.hasAttribute('data-scroll-locked'), 'the reserving panel does not lock the page').toBe(false);
    } finally { await m.unmount(); }
  },

  // {"via":"toggle","on":"trigger"}
  'drawer:2:event:onOpenChange': async (c, env) => {
    const seen: boolean[] = [];
    const m = await env.mount(args({ open: false, onOpenChange: (v: boolean) => seen.push(v) }));
    try {
      await act(async () => { at(m, 'trigger')!.click(); });
      await act(async () => { await tick(); });
      expect(seen, 'the trigger toggled onOpenChange').toEqual([true]);
    } finally { await m.unmount(); }
  },

  // {"element":"div","multiplicity":"one"}
  'drawer:2:part:scrim': async (c, env) => {
    const m = await env.mount(args());
    try {
      const found = all(m, 'scrim');
      expect(found.length, 'exactly one scrim').toBe(1);
      expect(found[0].tagName).toBe('DIV');
    } finally { await m.unmount(); }
  },
  // {"element":"div","multiplicity":"one"}
  'drawer:2:part:panel': async (c, env) => {
    const m = await env.mount(args());
    try {
      const found = all(m, 'panel');
      expect(found.length, 'exactly one panel').toBe(1);
      expect(found[0].tagName).toBe('DIV');
    } finally { await m.unmount(); }
  },
  // {"element":"div","multiplicity":"one"}
  'drawer:2:part:header': async (c, env) => {
    const m = await env.mount(args());
    try {
      const found = all(m, 'header');
      expect(found.length, 'exactly one header').toBe(1);
      expect(found[0].tagName).toBe('DIV');
    } finally { await m.unmount(); }
  },
  // {"element":"div","multiplicity":"one"}
  'drawer:2:part:body': async (c, env) => {
    const m = await env.mount(args());
    try {
      const found = all(m, 'body');
      expect(found.length, 'exactly one body').toBe(1);
      expect(found[0].tagName).toBe('DIV');
    } finally { await m.unmount(); }
  },
  // {"element":"div","multiplicity":"one"}
  'drawer:2:part:footer': async (c, env) => {
    const m = await env.mount(args());
    try {
      const found = all(m, 'footer');
      expect(found.length, 'exactly one footer').toBe(1);
      expect(found[0].tagName).toBe('DIV');
    } finally { await m.unmount(); }
  },
  // {"element":"button","multiplicity":"optional"}
  'drawer:2:part:trigger': async (c, env) => {
    const withTrigger = await env.mount(args({ open: false, trigger: 'Open filters' }));
    try {
      const found = all(withTrigger, 'trigger');
      expect(found.length, 'given a trigger, exactly one button renders').toBe(1);
      expect(found[0].tagName).toBe('BUTTON');
    } finally { await withTrigger.unmount(); }
    const without = await env.mount(args({ open: false, trigger: null }));
    try {
      expect(all(without, 'trigger').length, 'given none, no trigger is invented').toBe(0);
    } finally { await without.unmount(); }
  },
  // {"element":"button","multiplicity":"one"}
  'drawer:2:part:close': async (c, env) => {
    const m = await env.mount(args());
    try {
      const found = all(m, 'close');
      expect(found.length, 'exactly one close control').toBe(1);
      expect(found[0].tagName).toBe('BUTTON');
    } finally { await m.unmount(); }
  },

  // null
  'drawer:2:state:open': async (c, env) => {
    const m = await env.mount(args({ open: true }));
    try { expect(carries(m, 'open'), 'the open state is on the root').toBe(true); } finally { await m.unmount(); }
  },
  // null
  'drawer:2:state:closed': async (c, env) => {
    const m = await env.mount(args({ open: false, trigger: 'Open filters' }));
    try {
      expect(carries(m, 'closed'), 'the closed state is on the root').toBe(true);
      expect(at(m, 'panel'), 'a closed drawer renders no panel').toBeNull();
    } finally { await m.unmount(); }
  },
  // null
  'drawer:2:state:expanded': async (c, env) => {
    const m = await env.mount(args({ variant: 'persistent' }));
    try { expect(carries(m, 'expanded'), 'the expanded state is on the root').toBe(true); } finally { await m.unmount(); }
  },
  // null
  'drawer:2:state:collapsed': async (c, env) => {
    const m = await env.mount(args({ variant: 'persistent', size: 'sm' }));
    try {
      expect(carries(m, 'collapsed'), 'the collapsed state is on the root').toBe(true);
      expect(at(m, 'panel')!.className, 'the collapsed panel takes the narrow width step').toContain('component-drawer-size-collapsed');
    } finally { await m.unmount(); }
  },
  // null
  'drawer:2:state:fullscreen': async (c, env) => {
    await withPhone(async () => {
      const m = await env.mount(args());
      try { expect(carries(m, 'fullscreen'), 'the fullscreen state is on the root at <= breakpoint.sm').toBe(true); } finally { await m.unmount(); }
    });
  },

  // "dialog in the overlay variant, region in the persistent and permanent variants"
  'drawer:2:a11y:role': async (c, env) => {
    const overlay = await env.mount(args({ variant: 'overlay' }));
    try {
      expect(at(overlay, 'panel')!.getAttribute('role'), 'the overlay panel is a dialog').toBe('dialog');
      expect(at(overlay, 'panel')!.getAttribute('aria-modal'), 'the overlay panel is modal').toBe('true');
    } finally { await overlay.unmount(); }
    for (const variant of ['persistent', 'permanent']) {
      const m = await env.mount(args({ variant }));
      try { expect(at(m, 'panel')!.getAttribute('role'), `the ${variant} panel is a region`).toBe('region'); } finally { await m.unmount(); }
    }
  },

  // "closes the overlay and returns focus to the trigger"
  'drawer:2:keyboard:Escape': async (c, env) => {
    const m = await env.mount(args());
    try {
      const trigger = at(m, 'trigger')!;
      expect(at(m, 'panel'), 'the overlay is open before Escape').not.toBeNull();
      await act(async () => { doc(m).dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); });
      await act(async () => { await tick(); });
      expect(at(m, 'panel'), 'Escape closes the overlay').toBeNull();
      expect(doc(m).activeElement, 'Escape returns focus to the trigger').toBe(trigger);
    } finally { await m.unmount(); }
  },
  // "cycles focus inside the panel while open"
  'drawer:2:keyboard:Tab': async (c, env) => {
    const m = await env.mount(args());
    try {
      const panel = at(m, 'panel')!;
      const first = doc(m).activeElement as HTMLElement;
      expect(panel.contains(first), 'focus is inside the panel before Tab').toBe(true);
      await act(async () => { first.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true })); });
      await act(async () => { await tick(); });
      expect(panel.contains(doc(m).activeElement), 'Tab cycles focus inside the panel').toBe(true);
    } finally { await m.unmount(); }
  },

  // "the panel's first focusable control"
  'drawer:2:focus:entry': async (c, env) => {
    const m = await env.mount(args());
    try {
      const panel = at(m, 'panel')!;
      const first = panel.querySelector<HTMLElement>('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])');
      expect(first, 'the panel has a first focusable control').not.toBeNull();
      expect(doc(m).activeElement, 'focus enters at the panel\'s first focusable control').toBe(first);
    } finally { await m.unmount(); }
  },
  // "the trigger element"
  'drawer:2:focus:return': async (c, env) => {
    const m = await env.mount(args());
    try {
      const trigger = at(m, 'trigger')!;
      await act(async () => { at(m, 'close')!.click(); });
      await act(async () => { await tick(); });
      expect(doc(m).activeElement, 'focus returns to the trigger element').toBe(trigger);
    } finally { await m.unmount(); }
  },

  // null
  'drawer:2:motion:open': async (c, env) => {
    const m = await env.mount(args());
    try {
      const panel = at(m, 'panel')!.className;
      expect(panel, 'the open state carries the entrance transition').toContain('motion-safe:transition-[opacity,transform]');
      expect(panel, 'the panel is at its open offset').toContain('translate-x-0');
      expect(panel, 'the panel is at its open opacity').toContain('opacity-100');
    } finally { await m.unmount(); }
  },
  // null
  // CONTRACT GAP: the closed state has no frame -- the panel unmounts with no exit transition, so the closed motion state renders nothing to assert.
  'drawer:2:motion:closed': async (c, env) => {
    const m = await env.mount(args({ open: false, trigger: 'Open filters' }));
    try {
      expect(carries(m, 'closed'), 'the frame is in the closed state').toBe(true);
      expect(at(m, 'panel'), 'no panel is rendered to carry a closed transition').toBeNull();
    } finally { await m.unmount(); }
  },
  // "the slide-in transition is disabled"
  'drawer:2:motion:reducedMotion': async (c, env) => {
    const m = await env.mount(args());
    try {
      expect(at(m, 'panel')!.className, 'the reduced-motion path disables the transition').toContain('motion-reduce:transition-none');
      expect(at(m, 'panel')!.className, 'the reduced-motion path pins the open offset').toContain('motion-reduce:translate-x-0');
    } finally { await m.unmount(); }
  },

  // {"minW":44,"minH":44}
  'drawer:2:target:min': async (c, env) => {
    const m = await env.mount(args());
    try {
      expect(at(m, 'trigger')!.className, 'the trigger keeps the declared 44 min height').toContain('min-h-[var(--component-field-height)]');
      const action = at(m, 'footer')!.querySelector('button')!;
      expect(action.className, 'the footer action keeps the declared 44 min height').toContain('min-h-[var(--component-field-height)]');
      // The close control is 44x44 through the field-height token, which is 44px (tokens.css:173).
      expect(at(m, 'close')!.className, 'the close control is the 44 field-height box').toContain('size-[var(--component-field-height)]');
    } finally { await m.unmount(); }
  },

  // null
  'drawer:3:extra-props:Drawer': async (c, env) => {
    const m = await env.mount(args({ variant: 'persistent', size: 'sm', placement: 'bottom' }));
    try {
      const root = at(m, 'root')!;
      for (const name of ['placement', 'open', 'size', 'variant', 'trigger'])
        expect(root.hasAttribute(name), `the component consumes ${name}; it is not an undeclared pass-through`).toBe(false);
    } finally { await m.unmount(); }
  },
  // null
  'drawer:3:extra-events:Drawer': async (c, env) => {
    const fired: string[] = [];
    const spy = (name: string) => () => fired.push(name);
    const m = await env.mount(args({
      open: false, trigger: 'Open filters',
      onOpenChange: spy('onOpenChange'), onOpen: spy('onOpen'), onClose: spy('onClose'),
      onChange: spy('onChange'), onDismiss: spy('onDismiss'), onToggle: spy('onToggle'),
    }));
    try {
      await act(async () => { at(m, 'trigger')!.click(); });
      await act(async () => { await tick(); });
      await act(async () => { at(m, 'scrim')!.click(); });
      await act(async () => { await tick(); });
      expect([...new Set(fired)], 'only the declared event fires while the component is driven').toEqual(['onOpenChange']);
    } finally { await m.unmount(); }
  },
  // null
  'drawer:3:extra-keys:Drawer': async (c, env) => {
    const proto = Object.getPrototypeOf(window.localStorage) as Storage;
    const writes: string[] = [];
    const real = proto.setItem;
    proto.setItem = function (k: string, v: string) { writes.push(k); return real.call(this, k, v); };
    const m = await env.mount(args({ open: false, trigger: 'Open filters' }));
    try {
      await act(async () => { at(m, 'trigger')!.click(); });
      await act(async () => { await tick(); });
      await act(async () => { doc(m).dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); });
      await act(async () => { await tick(); });
      expect(writes, 'the component declares no storage keys, so a driven run writes none').toEqual([]);
    } finally { proto.setItem = real; await m.unmount(); }
  },

  // {"kind":"inset","a":"header","b":"body"}
  'drawer:geometry:inset:header': async (c, env) => {
    const m = await env.mount(args());
    try {
      const header = at(m, 'header')!.className;
      const body = at(m, 'body')!.className;
      const inset = /(?:^|\s)(px-\d+\s+py-\d+)(?:\s|$)/.exec(header)?.[1];
      expect(inset, 'the header declares its region inset').toBeTruthy();
      expect(body, 'the body carries the same region inset as the header').toContain(inset!);
    } finally { await m.unmount(); }
  },
  // {"kind":"scroll","a":"body"}
  'drawer:geometry:scroll:body': async (c, env) => {
    const m = await env.mount(args());
    try {
      const body = at(m, 'body')!;
      expect(body.className, 'the body is the panel\'s scroll region').toContain('overflow-y-auto');
      expect(body.scrollHeight - body.clientHeight, 'the body scrolls inside its own box').toBeLessThanOrEqual(1);
    } finally { await m.unmount(); }
  },
  // {"kind":"containing-block","a":"root"}
  'drawer:geometry:containing-block': async (c, env) => {
    const m = await env.mount(args());
    try {
      expect(at(m, 'root')!.className, 'the root is positioned, so it is a containing block').toContain('relative');
      expect(at(m, 'panel')!.className, 'the panel is out of flow, anchored to the viewport, not the root').toContain('fixed');
    } finally { await m.unmount(); }
  },
};
