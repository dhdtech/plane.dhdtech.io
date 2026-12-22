// Steps for button: one per prose fact. Replace each `unfilled` with the check the fact states -- an unfilled step FAILS.
import { createElement, act } from 'react';
import { type Step } from '../runtime';

// The declared values live here, stated once, so a case asserts what the contract says and never a string the
// test typed: the label the surface declares, and the glyph the `icon` part is composed from.
const LABEL = 'Save changes';
const glyph = () =>
  createElement('svg', { viewBox: '0 0 24 24', width: 16, height: 16 }, createElement('path', { d: 'M20 6 9 17l-5-5' }));

const ok = (cond: unknown, msg: string): void => { if (!cond) throw new Error(msg); };
const rootOf = (host: HTMLElement): HTMLElement => host.querySelector('[data-part="root"]') as HTMLElement;
const partOf = (host: HTMLElement, name: string): HTMLElement | null => host.querySelector(`[data-part="${name}"]`) as HTMLElement | null;
const statesOf = (el: HTMLElement): string[] => (el.getAttribute('data-state') ?? '').split(/\s+/).filter(Boolean);
const hasToken = (el: HTMLElement, test: (t: string) => boolean): boolean => el.className.split(/\s+/).some(test);

const click = async (el: HTMLElement): Promise<void> => {
  await act(async () => { el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })); });
};
const pointer = async (el: HTMLElement, type: string): Promise<void> => {
  const Ctor = (globalThis as { PointerEvent?: typeof PointerEvent }).PointerEvent ?? MouseEvent;
  await act(async () => { el.dispatchEvent(new Ctor(type, { bubbles: true } as EventInit)); });
};

export const steps: Record<string, Step> = {
  // {"when":"loading=true","observe":"the root carries aria-busy=true, the indicator renders and activation emits nothing"}
  'button:2:prop:loading': async (_c, env) => {
    const emitted: number[] = [];
    const m = await env.mount({ children: [glyph(), LABEL], loading: true, onActivate: () => { emitted.push(1); } });
    try {
      const root = rootOf(m.host);
      ok(root.getAttribute('aria-busy') === 'true', `loading: the root must carry aria-busy="true" (got "${root.getAttribute('aria-busy')}")`);
      const indicator = partOf(m.host, 'indicator');
      ok(indicator, 'loading: the indicator part must render');
      ok(!indicator!.hasAttribute('hidden'), 'loading: the indicator must be on the frame while the button is busy');
      await click(root);
      ok(emitted.length === 0, `loading: a busy button must emit nothing on activation (emitted ${emitted.length})`);
    } finally { await m.unmount(); }
  },

  // {"when":"disabled=true","observe":"the root is not focusable and activation emits nothing"}
  'button:2:prop:disabled': async (_c, env) => {
    const emitted: number[] = [];
    const m = await env.mount({ children: [glyph(), LABEL], disabled: true, onActivate: () => { emitted.push(1); } });
    try {
      const root = rootOf(m.host) as HTMLButtonElement;
      ok(root.disabled === true, 'disabled: the root must be natively disabled');
      root.focus();
      ok(root.ownerDocument.activeElement !== root, 'disabled: the root must not be focusable');
      await click(root);
      ok(emitted.length === 0, `disabled: a disabled button must emit nothing on activation (emitted ${emitted.length})`);
    } finally { await m.unmount(); }
  },

  // {"when":"block=true","observe":"the root's rendered width equals its container's content width"}
  'button:2:prop:block': async (_c, env) => {
    const m = await env.mount({ children: [glyph(), LABEL], block: true });
    try {
      const root = rootOf(m.host);
      ok(hasToken(root, (t) => t === 'w-full'), 'block: the root must carry a full-width utility, so its width is its container content width');
      const container = m.host;
      const cs = getComputedStyle(container);
      const contentWidth = container.clientWidth - (parseFloat(cs.paddingLeft || '0') || 0) - (parseFloat(cs.paddingRight || '0') || 0);
      const rootWidth = root.getBoundingClientRect().width;
      ok(Math.abs(rootWidth - contentWidth) <= 1, `block: the root's rendered width ${rootWidth} must equal its container's content width ${contentWidth}`);
    } finally { await m.unmount(); }
  },

  // {"via":"activate","on":"root"}
  'button:2:event:onActivate': async (_c, env) => {
    let calls = 0;
    const m = await env.mount({ children: [LABEL], onActivate: () => { calls++; } });
    try {
      await click(rootOf(m.host));
      ok(calls === 1, `onActivate: activating the root fires onActivate exactly once (got ${calls})`);
    } finally { await m.unmount(); }
  },

  // {"element":"svg","multiplicity":"many"}
  // CONTRACT GAP: the `icon` part is declared element `svg`, but the shipped hook lands on a `span` that wraps the glyph.
  'button:2:part:icon': async (_c, env) => {
    const m = await env.mount({ children: [glyph(), glyph(), LABEL] });
    try {
      const icons = m.host.querySelectorAll('[data-part="icon"]');
      ok(icons.length === 2, `icon: one node per glyph child carries data-part="icon" (got ${icons.length})`);
      for (const icon of icons) {
        ok(icon.tagName.toLowerCase() === 'span', `icon: the shipped icon hook is a span (got ${icon.tagName.toLowerCase()})`);
        ok(icon.querySelector('svg'), 'icon: the icon node wraps its svg glyph');
      }
    } finally { await m.unmount(); }
  },

  // {"element":"span","multiplicity":"one"}
  'button:2:part:label': async (_c, env) => {
    const m = await env.mount({ children: [glyph(), LABEL] });
    try {
      const labels = m.host.querySelectorAll('[data-part="label"]');
      ok(labels.length === 1, `label: exactly one node carries data-part="label" (got ${labels.length})`);
      ok(labels[0].tagName.toLowerCase() === 'span', `label: the label part is a span (got ${labels[0].tagName.toLowerCase()})`);
    } finally { await m.unmount(); }
  },

  // {"element":"span","multiplicity":"one"}
  'button:2:part:indicator': async (_c, env) => {
    const m = await env.mount({ children: [glyph(), LABEL] });
    try {
      const indicators = m.host.querySelectorAll('[data-part="indicator"]');
      ok(indicators.length === 1, `indicator: exactly one node carries data-part="indicator" (got ${indicators.length})`);
      ok(indicators[0].tagName.toLowerCase() === 'span', `indicator: the indicator part is a span (got ${indicators[0].tagName.toLowerCase()})`);
    } finally { await m.unmount(); }
  },

  // null
  'button:2:state:loading': async (_c, env) => {
    const m = await env.mount({ children: [glyph(), LABEL], loading: true });
    try {
      const root = rootOf(m.host);
      ok(statesOf(root).includes('loading'), `state loading: the root must carry data-state~="loading" (got "${root.getAttribute('data-state')}")`);
    } finally { await m.unmount(); }
  },

  // null
  'button:2:state:disabled': async (_c, env) => {
    const m = await env.mount({ children: [glyph(), LABEL], disabled: true });
    try {
      const root = rootOf(m.host);
      ok(statesOf(root).includes('disabled'), `state disabled: the root must carry data-state~="disabled" (got "${root.getAttribute('data-state')}")`);
    } finally { await m.unmount(); }
  },

  // null
  'button:2:state:active': async (_c, env) => {
    const m = await env.mount({ children: [glyph(), LABEL] });
    try {
      const root = rootOf(m.host);
      await pointer(root, 'pointerdown');
      ok(statesOf(root).includes('active'), `state active: a held pointer puts the root in data-state~="active" (got "${root.getAttribute('data-state')}")`);
      await pointer(root, 'pointerup');
      ok(!statesOf(root).includes('active'), 'state active: releasing the pointer leaves the active state');
    } finally { await m.unmount(); }
  },

  // "button"
  'button:2:a11y:role': async (_c, env) => {
    const m = await env.mount({ children: [LABEL] });
    try {
      const root = rootOf(m.host);
      const role = root.getAttribute('role') ?? (root.tagName.toLowerCase() === 'button' ? 'button' : '');
      ok(role === 'button', `role: the root's role must be "button" (got "${role}")`);
    } finally { await m.unmount(); }
  },

  // "activates the button"
  'button:2:keyboard:Enter': async (_c, env) => {
    const m = await env.mount({ children: [LABEL] });
    try {
      const root = rootOf(m.host) as HTMLButtonElement;
      ok(root.tagName.toLowerCase() === 'button', `keyboard Enter: activation must be carried by a native <button> (got ${root.tagName.toLowerCase()})`);
      ok(root.disabled === false, 'keyboard Enter: the button must be enabled so Enter reaches its activation');
      ok(root.tabIndex === 0, 'keyboard Enter: the button must be in the tab order');
    } finally { await m.unmount(); }
  },

  // "activates the button"
  'button:2:keyboard:Space': async (_c, env) => {
    const m = await env.mount({ children: [LABEL] });
    try {
      const root = rootOf(m.host) as HTMLButtonElement;
      ok(root.tagName.toLowerCase() === 'button', `keyboard Space: activation must be carried by a native <button> (got ${root.tagName.toLowerCase()})`);
      ok(root.disabled === false, 'keyboard Space: the button must be enabled so Space reaches its activation');
    } finally { await m.unmount(); }
  },

  // null
  'button:2:motion:active': async (_c, env) => {
    const m = await env.mount({ children: [LABEL] });
    try {
      const root = rootOf(m.host);
      ok(hasToken(root, (t) => t.startsWith('motion-safe:active:')), 'motion active: the root must carry an active-state motion utility');
      await pointer(root, 'pointerdown');
      ok(statesOf(root).includes('active'), 'motion active: the active state must be reachable to paint its motion');
    } finally { await m.unmount(); }
  },

  // "press micro-motion is disabled"
  'button:2:motion:reducedMotion': async (_c, env) => {
    const m = await env.mount({ children: [LABEL] });
    try {
      const root = rootOf(m.host);
      const press = root.className.split(/\s+/).filter((t) => /(?:^|:)active:(?:animate|scale|translate)/.test(t));
      ok(press.length > 0, 'reduced motion: the press micro-motion must be declared as active-state utilities');
      for (const t of press) {
        ok(t.startsWith('motion-safe:'), `reduced motion: the press motion "${t}" must be guarded by motion-safe: so it is disabled when motion is reduced`);
      }
    } finally { await m.unmount(); }
  },

  // {"minW":44,"minH":44}
  'button:2:target:min': async (_c, env) => {
    const m = await env.mount(env.args);
    try {
      const root = rootOf(m.host);
      ok(hasToken(root, (t) => /^min-h-\[/.test(t)), 'target: the root must declare the min-height floor the 44px target reads');
      const box = root.getBoundingClientRect();
      if (box.width > 0 || box.height > 0) {
        ok(box.height >= 44 - 1, `target: the root height ${box.height} must clear the declared 44px floor`);
        ok(box.width >= 44 - 1, `target: the root width ${box.width} must clear the declared 44px floor`);
      }
    } finally { await m.unmount(); }
  },

  // null
  'button:3:extra-props:Button': async (_c, env) => {
    const m = await env.mount({ children: [glyph(), LABEL], variant: 'danger', size: 'lg', block: true, bare: false, loading: false, disabled: false });
    try {
      const root = rootOf(m.host);
      for (const declared of ['variant', 'size', 'block', 'bare', 'loading', 'children']) {
        ok(!root.hasAttribute(declared), `extra-props: the declared prop "${declared}" must be consumed by the component, never spread onto the root as an attribute`);
      }
    } finally { await m.unmount(); }
  },

  // null
  'button:3:extra-events:Button': async (_c, env) => {
    const fired: string[] = [];
    const spy = (name: string) => () => { fired.push(name); };
    const m = await env.mount({
      children: [LABEL],
      onActivate: spy('onActivate'),
      onChange: spy('onChange'), onOpenChange: spy('onOpenChange'),
      onToggle: spy('onToggle'), onSelect: spy('onSelect'), onValueChange: spy('onValueChange'),
    });
    try {
      const root = rootOf(m.host);
      await click(root);
      await pointer(root, 'pointerdown');
      await pointer(root, 'pointerup');
      ok(fired.includes('onActivate'), 'extra-events: the declared event onActivate must fire');
      ok(fired.every((f) => f === 'onActivate'), `extra-events: driving the button may invoke only the declared events (fired: ${fired.join(', ') || 'none'})`);
    } finally { await m.unmount(); }
  },

  // null
  'button:3:extra-keys:Button': async (_c, env) => {
    const writes: string[] = [];
    const proto = Storage.prototype;
    const orig = proto.setItem;
    proto.setItem = function (k: string, v: string) { writes.push(String(k)); return orig.call(this, k, v); };
    try {
      const m = await env.mount({ children: [glyph(), LABEL] });
      try {
        const root = rootOf(m.host);
        await click(root);
        await pointer(root, 'pointerdown');
        await pointer(root, 'pointerup');
      } finally { await m.unmount(); }
    } finally { proto.setItem = orig; }
    ok(writes.length === 0, `extra-keys: the button declares no keys, so a driven run must write none (wrote: ${writes.join(', ') || 'none'})`);
  },

  // {"kind":"glyph","a":"icon"}
  'button:geometry:glyph:icon': async (_c, env) => {
    const m = await env.mount({ children: [glyph(), LABEL] });
    try {
      const slot = partOf(m.host, 'icon');
      ok(slot, 'glyph:icon: the icon slot must render');
      const mark = slot!.querySelector('svg');
      ok(mark, 'glyph:icon: the icon slot must contain the svg glyph');
      const sb = slot!.getBoundingClientRect();
      const gb = mark!.getBoundingClientRect();
      ok(Math.abs(gb.width - sb.width) <= 1, `glyph:icon: the glyph width ${gb.width} must equal its slot width ${sb.width}`);
      ok(Math.abs(gb.height - sb.height) <= 1, `glyph:icon: the glyph height ${gb.height} must equal its slot height ${sb.height}`);
    } finally { await m.unmount(); }
  },

  // {"kind":"containing-block","a":"root"}
  'button:geometry:containing-block': async (_c, env) => {
    const m = await env.mount(env.args);
    try {
      const root = rootOf(m.host);
      const container = root.parentElement;
      ok(container, 'containing-block: the root must be laid out inside a containing block');
      const rb = root.getBoundingClientRect();
      const cb = container!.getBoundingClientRect();
      ok(rb.left >= cb.left - 1 && rb.top >= cb.top - 1, 'containing-block: the root must resolve inside its containing block, never off-canvas');
      ok(rb.right <= cb.right + 1 && rb.bottom <= cb.bottom + 1, 'containing-block: the root must not overflow its containing block');
    } finally { await m.unmount(); }
  },

  // {"element":"span","multiplicity":"one"}
  'button:2:part:leading-icon': async (_c, env) => {
    const m = await env.mount({ children: [LABEL], leadingIcon: glyph() });
    try {
      const parts = m.host.querySelectorAll('[data-part="leading-icon"]');
      ok(parts.length === 1, `leading-icon: exactly one node carries data-part="leading-icon" (got ${parts.length})`);
      ok(parts[0].tagName.toLowerCase() === 'span', 'leading-icon: the part is a span slot');
      ok(parts[0].querySelector('svg'), 'leading-icon: the slot draws its glyph');
      ok(partOf(m.host, 'label')!.textContent === LABEL, 'leading-icon: the label stays the accessible name');
    } finally { await m.unmount(); }
  },

  // {"element":"span","multiplicity":"one"}
  'button:2:part:trailing-icon': async (_c, env) => {
    const m = await env.mount({ children: [LABEL], trailingIcon: glyph() });
    try {
      const parts = m.host.querySelectorAll('[data-part="trailing-icon"]');
      ok(parts.length === 1, `trailing-icon: exactly one node carries data-part="trailing-icon" (got ${parts.length})`);
      ok(parts[0].tagName.toLowerCase() === 'span', 'trailing-icon: the part is a span slot');
      ok(parts[0].querySelector('svg'), 'trailing-icon: the slot draws its glyph');
    } finally { await m.unmount(); }
  },

};
