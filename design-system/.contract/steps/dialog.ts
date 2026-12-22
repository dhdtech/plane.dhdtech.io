// Steps for dialog: one per prose fact. Every entry asserts the fact its own case states.
import { expect } from 'vitest';
import { act } from 'react';
import { type Mounted, type Step } from '../runtime';

const tick = () => new Promise((resolve) => setTimeout(resolve, 0));
/** The frame for one state of the dialog; every prop the component declares gets a value here. */
const args = (over: Record<string, unknown> = {}): Record<string, unknown> => ({
  open: true,
  trigger: 'Open dialog',
  title: 'Invite teammates',
  content: 'Dialog content',
  ...over,
});
const doc = (m: Mounted): Document => m.host.ownerDocument;
/** The dialog's own root part. `data-part="root"` alone also matches a Button's default root, so it is scoped by `data-ui`. */
const root = (m: Mounted): HTMLElement | null => doc(m).querySelector('[data-ui="dialog"][data-part="root"]');
/** Every part of the one mounted dialog, by its declared name. */
const byPart = (m: Mounted, name: string): HTMLElement[] => [...doc(m).querySelectorAll<HTMLElement>(`[data-part="${name}"]`)];
const at = (m: Mounted, name: string): HTMLElement | null => byPart(m, name)[0] ?? null;
const stateOf = (m: Mounted): string => root(m)?.getAttribute('data-state') ?? '';
/** `data-state` holds the states the element is IN, space separated. */
const carries = (m: Mounted, state: string): boolean => stateOf(m).split(/\s+/).includes(state);
/** The built-in footer pair: [cancel, confirm]. Present when the page supplies no `footer`. */
const footerButtons = (m: Mounted): HTMLButtonElement[] => [...(at(m, 'footer')?.querySelectorAll<HTMLButtonElement>('button') ?? [])];
const confirmOf = (m: Mounted): HTMLButtonElement => footerButtons(m)[1];
/** `breakpoint.sm` at the current frame -- below it the dialog is the phone `sheet` form. */
const withPhone = async (run: () => Promise<void>): Promise<void> => {
  const win = window as unknown as { matchMedia: (query: string) => MediaQueryList };
  const real = win.matchMedia;
  win.matchMedia = ((query: string) => ({
    matches: true, media: query, onchange: null,
    addEventListener: () => {}, removeEventListener: () => {}, addListener: () => {}, removeListener: () => {}, dispatchEvent: () => false,
  })) as unknown as typeof win.matchMedia;
  try { await run(); } finally { win.matchMedia = real; }
};
/** Cancelable, so a layer that holds the key -- the loading guard -- can `preventDefault()` it. */
const escape = async (m: Mounted): Promise<void> => {
  await act(async () => { doc(m).dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })); });
  await act(async () => { await tick(); });
};

export const steps: Record<string, Step> = {
  // {"when":"open=true","observe":"the root renders with aria-modal=true, body scroll is locked and focus is inside the dialog"}
  'dialog:2:prop:open': async (c, env) => {
    const m = await env.mount(args({ open: true }));
    try {
      // The declared aria-modal lands on the panel -- the one element that carries dialog semantics.
      expect(at(m, 'panel')?.getAttribute('aria-modal'), 'the open dialog is modal').toBe('true');
      expect(doc(m).body.hasAttribute('data-scroll-locked'), 'the body scroll is locked').toBe(true);
      expect(at(m, 'panel')!.contains(doc(m).activeElement), 'focus is inside the dialog').toBe(true);
    } finally { await m.unmount(); }
  },
  // {"when":"title is set","observe":"the dialog's accessible name equals title via aria-labelledby"}
  'dialog:2:prop:title': async (c, env) => {
    const m = await env.mount(args({ title: 'Invite teammates' }));
    try {
      const id = at(m, 'panel')!.getAttribute('aria-labelledby');
      expect(id, 'the panel names itself via aria-labelledby').toBeTruthy();
      expect(doc(m).getElementById(id!)?.textContent, 'the accessible name equals the title').toBe('Invite teammates');
    } finally { await m.unmount(); }
  },
  // {"when":"size=sm","observe":"the panel's rendered width equals the sm step of the dialog size map"}
  'dialog:2:prop:size': async (c, env) => {
    const m = await env.mount(args({ size: 'sm' }));
    try {
      expect(at(m, 'panel')!.getAttribute('data-size'), 'the panel is on the sm step').toBe('sm');
      expect(at(m, 'panel')!.className, "the panel takes the sm step of the dialog size map").toContain('w-[var(--component-dialog-width-sm)]');
    } finally { await m.unmount(); }
  },
  // {"when":"variant=confirm","observe":"the root carries role=alertdialog and the confirm control receives focus on open"}
  'dialog:2:prop:variant': async (c, env) => {
    const m = await env.mount(args({ variant: 'confirm' }));
    try {
      expect(at(m, 'panel')!.getAttribute('role'), 'the confirm variant is an alertdialog').toBe('alertdialog');
      await act(async () => { await tick(); });
      expect(doc(m).activeElement, 'the confirm control receives focus on open').toBe(confirmOf(m));
    } finally { await m.unmount(); }
  },
  // {"when":"tone=danger","observe":"the confirm control uses the error tone tokens"}
  'dialog:2:prop:tone': async (c, env) => {
    const m = await env.mount(args({ variant: 'confirm', tone: 'danger' }));
    try {
      expect(confirmOf(m).getAttribute('data-tone'), 'the confirm control is painted in the error tone').toBe('error');
    } finally { await m.unmount(); }
  },
  // {"when":"loading=true","observe":"the body renders the indicator, aria-busy=true and the confirm control is inert; while loading=true the dialog is not dismissable -- Escape and an outside/scrim press are held, so an in-flight operation is never cut off"}
  'dialog:2:prop:loading': async (c, env) => {
    const m = await env.mount(args({ loading: true }));
    try {
      const body = at(m, 'body')!;
      expect(body.querySelector('[class*="ds-spin"]'), 'the body renders the busy indicator').not.toBeNull();
      expect(body.getAttribute('aria-busy'), 'the body is marked busy').toBe('true');
      expect(confirmOf(m).disabled, 'the confirm control is inert while loading').toBe(true);
      // Not dismissable while an operation is in flight: neither Escape nor the scrim press may close it.
      await escape(m);
      expect(at(m, 'panel'), 'Escape is held while loading').not.toBeNull();
      await act(async () => { at(m, 'scrim')!.click(); });
      await act(async () => { await tick(); });
      expect(at(m, 'panel'), 'the scrim press is held while loading').not.toBeNull();
    } finally { await m.unmount(); }
  },
  // {"via":"toggle","on":"trigger"}
  'dialog:2:event:onOpenChange': async (c, env) => {
    const seen: boolean[] = [];
    const m = await env.mount(args({ open: false, trigger: 'Open dialog', onOpenChange: (v: boolean) => seen.push(v) }));
    try {
      await act(async () => { at(m, 'trigger')!.click(); });
      await act(async () => { await tick(); });
      expect(seen[0], 'the trigger fires the declared event on open').toBe(true);
      await act(async () => { at(m, 'trigger')!.click(); });
      await act(async () => { await tick(); });
      expect([...new Set(seen)], 'the trigger toggles onOpenChange on every activation').toEqual([true, false]);
    } finally { await m.unmount(); }
  },
  // {"element":"div","multiplicity":"one"}
  'dialog:2:part:scrim': async (c, env) => {
    const m = await env.mount(args());
    try {
      const found = byPart(m, 'scrim');
      expect(found.length, 'exactly one scrim').toBe(1);
      expect(found[0].tagName).toBe('DIV');
    } finally { await m.unmount(); }
  },
  // {"element":"div[role=dialog]","multiplicity":"one"}
  'dialog:2:part:panel': async (c, env) => {
    const m = await env.mount(args());
    try {
      const found = byPart(m, 'panel');
      expect(found.length, 'exactly one panel').toBe(1);
      expect(found[0].tagName).toBe('DIV');
      expect(found[0].getAttribute('role'), 'the panel is the dialog element').toBe('dialog');
    } finally { await m.unmount(); }
  },
  // {"part":"panel","element":"div[role=dialog]","attr":"role=dialog"}
  'dialog:2:attr:panel[role=dialog]': async (c, env) => {
    const m = await env.mount(args());
    try {
      expect(at(m, 'panel')!.getAttribute('role'), 'the panel carries role=dialog').toBe('dialog');
    } finally { await m.unmount(); }
  },
  // {"element":"div","multiplicity":"one"}
  'dialog:2:part:header': async (c, env) => {
    const m = await env.mount(args());
    try {
      const found = byPart(m, 'header');
      expect(found.length, 'exactly one header').toBe(1);
      expect(found[0].tagName).toBe('DIV');
    } finally { await m.unmount(); }
  },
  // {"element":"div","multiplicity":"one"}
  'dialog:2:part:body': async (c, env) => {
    const m = await env.mount(args());
    try {
      const found = byPart(m, 'body');
      expect(found.length, 'exactly one body').toBe(1);
      expect(found[0].tagName).toBe('DIV');
    } finally { await m.unmount(); }
  },
  // {"element":"div","multiplicity":"one"}
  'dialog:2:part:footer': async (c, env) => {
    const m = await env.mount(args());
    try {
      const found = byPart(m, 'footer');
      expect(found.length, 'exactly one footer').toBe(1);
      expect(found[0].tagName).toBe('DIV');
    } finally { await m.unmount(); }
  },
  // {"element":"button","multiplicity":"one"}
  'dialog:2:part:close': async (c, env) => {
    const m = await env.mount(args());
    try {
      const found = byPart(m, 'close');
      expect(found.length, 'exactly one close control').toBe(1);
      expect(found[0].tagName).toBe('BUTTON');
    } finally { await m.unmount(); }
  },
  // {"element":"button","multiplicity":"optional"}
  'dialog:2:part:trigger': async (c, env) => {
    const withTrigger = await env.mount(args({ open: false, trigger: 'Open dialog' }));
    try {
      const found = byPart(withTrigger, 'trigger');
      expect(found.length, 'given a trigger, exactly one button renders').toBe(1);
      expect(found[0].tagName).toBe('BUTTON');
    } finally { await withTrigger.unmount(); }
    const without = await env.mount(args({ open: false, trigger: null }));
    try {
      expect(byPart(without, 'trigger').length, 'given none, no trigger is invented').toBe(0);
    } finally { await without.unmount(); }
  },

  // null
  'dialog:2:state:open': async (c, env) => {
    const m = await env.mount(args({ open: true }));
    try { expect(carries(m, 'open'), 'the open state is on the root').toBe(true); } finally { await m.unmount(); }
  },
  // null
  'dialog:2:state:closed': async (c, env) => {
    const m = await env.mount(args({ open: false, trigger: 'Open dialog' }));
    try {
      expect(carries(m, 'closed'), 'the closed state is on the root').toBe(true);
      expect(at(m, 'panel'), 'a closed dialog renders no panel').toBeNull();
    } finally { await m.unmount(); }
  },
  // null
  'dialog:2:state:loading': async (c, env) => {
    const m = await env.mount(args({ open: true, loading: true }));
    try { expect(carries(m, 'loading'), 'the loading state is on the root').toBe(true); } finally { await m.unmount(); }
  },
  // null
  'dialog:2:state:sheet': async (c, env) => {
    await withPhone(async () => {
      const m = await env.mount(args({ open: true }));
      try { expect(carries(m, 'sheet'), 'the sheet state is on the root at <= breakpoint.sm').toBe(true); } finally { await m.unmount(); }
    });
  },

  // "dialog, or alertdialog in the confirm variant"
  'dialog:2:a11y:role': async (c, env) => {
    const dflt = await env.mount(args({ variant: 'default' }));
    try { expect(at(dflt, 'panel')!.getAttribute('role'), 'the default variant is a dialog').toBe('dialog'); } finally { await dflt.unmount(); }
    const confirm = await env.mount(args({ variant: 'confirm' }));
    try { expect(at(confirm, 'panel')!.getAttribute('role'), 'the confirm variant is an alertdialog').toBe('alertdialog'); } finally { await confirm.unmount(); }
  },

  // "cancels and closes the dialog"
  'dialog:2:keyboard:Escape': async (c, env) => {
    const m = await env.mount(args({ open: true, trigger: 'Open dialog' }));
    try {
      const trigger = at(m, 'trigger')!;
      expect(at(m, 'panel'), 'the dialog is open before Escape').not.toBeNull();
      await escape(m);
      expect(at(m, 'panel'), 'Escape closes the dialog').toBeNull();
      expect(doc(m).activeElement, 'Escape returns focus to the trigger').toBe(trigger);
    } finally { await m.unmount(); }
  },
  // "cycles focus inside the dialog"
  'dialog:2:keyboard:Tab': async (c, env) => {
    const m = await env.mount(args());
    try {
      const panel = at(m, 'panel')!;
      const first = doc(m).activeElement as HTMLElement;
      expect(panel.contains(first), 'focus is inside the dialog before Tab').toBe(true);
      await act(async () => { first.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true })); });
      await act(async () => { await tick(); });
      expect(panel.contains(doc(m).activeElement), 'Tab cycles focus inside the dialog').toBe(true);
    } finally { await m.unmount(); }
  },

  // "the first focusable control, or the confirm control in the confirm variant"
  'dialog:2:focus:entry': async (c, env) => {
    const m = await env.mount(args({ variant: 'default' }));
    try {
      const panel = at(m, 'panel')!;
      const first = panel.querySelector<HTMLElement>('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])');
      expect(first, 'the dialog has a first focusable control').not.toBeNull();
      expect(doc(m).activeElement, "focus enters at the dialog's first focusable control").toBe(first);
    } finally { await m.unmount(); }
    const confirm = await env.mount(args({ variant: 'confirm' }));
    try {
      await act(async () => { await tick(); });
      expect(doc(confirm).activeElement, 'the confirm variant enters at the confirm control').toBe(confirmOf(confirm));
    } finally { await confirm.unmount(); }
  },
  // "the trigger element"
  'dialog:2:focus:return': async (c, env) => {
    const m = await env.mount(args({ open: true, trigger: 'Open dialog' }));
    try {
      const trigger = at(m, 'trigger')!;
      await act(async () => { at(m, 'close')!.click(); });
      await act(async () => { await tick(); });
      expect(doc(m).activeElement, 'focus returns to the trigger element').toBe(trigger);
    } finally { await m.unmount(); }
  },

  // null
  'dialog:2:motion:open': async (c, env) => {
    const m = await env.mount(args());
    try {
      const panel = at(m, 'panel')!.className;
      expect(panel, 'the open state carries the entrance transition').toContain('motion-safe:transition-[opacity,transform]');
      expect(panel, 'the entrance runs at the declared duration').toContain('motion-safe:duration-[var(--duration-slow)]');
      expect(panel, 'the entrance eases on the declared curve').toContain('ease-[var(--easing-standard)]');
    } finally { await m.unmount(); }
  },
  // null
  // CONTRACT GAP: the closed state has no frame -- the panel unmounts with no exit transition, so the closed motion state renders nothing to assert.
  'dialog:2:motion:closed': async (c, env) => {
    const m = await env.mount(args({ open: false, trigger: 'Open dialog' }));
    try {
      expect(carries(m, 'closed'), 'the frame is in the closed state').toBe(true);
      expect(at(m, 'panel'), 'no panel is rendered to carry a closed transition').toBeNull();
    } finally { await m.unmount(); }
  },
  // "the entrance transition is disabled"
  'dialog:2:motion:reducedMotion': async (c, env) => {
    const m = await env.mount(args());
    try {
      const panel = at(m, 'panel')!.className;
      expect(panel, 'the reduced-motion path disables the entrance transition').toContain('motion-reduce:transition-none');
      expect(panel, 'the reduced-motion path pins the open opacity').toContain('motion-reduce:opacity-100');
    } finally { await m.unmount(); }
  },

  // {"minW":44,"minH":44}
  'dialog:2:target:min': async (c, env) => {
    const m = await env.mount(args({ open: false, trigger: 'Open dialog' }));
    try {
      // The 44px floor is the field-height token (tokens.css:173, 44px), which each control reads.
      expect(at(m, 'trigger')!.className, 'the trigger keeps the declared 44 min height').toContain('min-h-[var(--component-field-height)]');
      await act(async () => { at(m, 'trigger')!.click(); });
      await act(async () => { await tick(); });
      expect(at(m, 'close')!.className, 'the close control keeps the declared 44 min height').toContain('min-h-[var(--component-field-height)]');
      expect(confirmOf(m).className, 'the confirm control keeps the declared 44 min height').toContain('min-h-[var(--component-field-height)]');
    } finally { await m.unmount(); }
  },

  // null
  'dialog:3:extra-props:Dialog': async (c, env) => {
    const m = await env.mount(args({ open: true, title: 'Invite teammates', content: 'c', footer: 'f', size: 'sm', variant: 'confirm', tone: 'danger', loading: false, trigger: 'Open dialog' }));
    try {
      const el = root(m)!;
      for (const name of ['open', 'title', 'content', 'footer', 'size', 'variant', 'tone', 'loading', 'trigger'])
        expect(el.hasAttribute(name), `the component consumes ${name}; it is not an undeclared pass-through`).toBe(false);
    } finally { await m.unmount(); }
  },
  // null
  'dialog:3:extra-events:Dialog': async (c, env) => {
    const fired: string[] = [];
    const spy = (name: string) => () => fired.push(name);
    const m = await env.mount(args({
      open: false, trigger: 'Open dialog',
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
  'dialog:3:extra-keys:Dialog': async (c, env) => {
    const proto = Object.getPrototypeOf(window.localStorage) as Storage;
    const writes: string[] = [];
    const real = proto.setItem;
    proto.setItem = function (k: string, v: string) { writes.push(k); return real.call(this, k, v); };
    const m = await env.mount(args({ open: false, trigger: 'Open dialog' }));
    try {
      await act(async () => { at(m, 'trigger')!.click(); });
      await act(async () => { await tick(); });
      await escape(m);
      expect(writes, 'the component declares no storage keys, so a driven run writes none').toEqual([]);
    } finally { proto.setItem = real; await m.unmount(); }
  },

  // {"kind":"inset","a":"header","b":"body"}
  'dialog:geometry:inset:header': async (c, env) => {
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
  'dialog:geometry:scroll:body': async (c, env) => {
    const m = await env.mount(args());
    try {
      const body = at(m, 'body')!;
      expect(body.className, "the body is the panel's scroll region").toContain('overflow-y-auto');
      expect(body.scrollHeight - body.clientHeight, 'the body scrolls inside its own box').toBeLessThanOrEqual(1);
    } finally { await m.unmount(); }
  },
  // {"kind":"containing-block","a":"root"}
  'dialog:geometry:containing-block': async (c, env) => {
    const m = await env.mount(args());
    try {
      expect(root(m)!.className, 'the root is positioned, so it is a containing block').toContain('relative');
      expect(at(m, 'panel')!.className, 'the panel is out of flow, anchored to the viewport, not the root').toContain('fixed');
    } finally { await m.unmount(); }
  },

  // OVR-01/OVR-02: top placement and the SM-XXXXL width scale.
  // {"when":"position=top","observe":"the panel pins to the top edge instead of the vertical centre"}
  'dialog:2:prop:position': async (c, env) => {
    const top = await env.mount(args({ position: 'top' }));
    try {
      const panel = at(top, 'panel')!;
      expect(panel.getAttribute('data-position'), 'the panel records the top position').toBe('top');
      expect(panel.className, 'the top panel anchors to the top inset').toContain('top-[calc(env(safe-area-inset-top)+var(--space-8))]');
      expect(panel.className, 'the top panel does not centre vertically').not.toContain('-translate-y-1/2');
    } finally { await top.unmount(); }
    const centre = await env.mount(args({ position: 'center' }));
    try {
      const panel = at(centre, 'panel')!;
      expect(panel.getAttribute('data-position'), 'the panel records the centred position').toBe('center');
      expect(panel.className, 'the centred panel keeps the centred placement').toContain('top-1/2');
    } finally { await centre.unmount(); }
  },
  // {"when":"width is set","observe":"the panel takes the requested step of the SM-XXXXL width scale"}
  'dialog:2:prop:width': async (c, env) => {
    const steps: Array<[string, string]> = [
      ['sm', 'w-[var(--component-dialog-width-sm)]'],
      ['md', 'w-[var(--component-dialog-width-md)]'],
      ['lg', 'w-[var(--component-dialog-width-lg)]'],
      ['xl', 'w-[var(--component-dialog-width-xl,960px)]'],
      ['xxl', 'w-[var(--component-dialog-width-xxl,1120px)]'],
      ['xxxl', 'w-[var(--component-dialog-width-xxxl,1280px)]'],
      ['xxxxl', 'w-[var(--component-dialog-width-xxxxl,1440px)]'],
    ];
    for (const [width, cls] of steps) {
      const m = await env.mount(args({ width }));
      try {
        const panel = at(m, 'panel')!;
        expect(panel.getAttribute('data-width'), `the panel records width=${width}`).toBe(width);
        expect(panel.className, `width=${width} takes its scale step`).toContain(cls);
      } finally { await m.unmount(); }
    }
  },
};
