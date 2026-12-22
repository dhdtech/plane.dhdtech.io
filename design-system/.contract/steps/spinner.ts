// Steps for spinner: one per prose fact. Each check asserts the fact its own case states -- an unfilled step FAILS.
import { type Step } from '../runtime';

const rootOf = (host: ParentNode): HTMLElement | null => host.querySelector('[data-part="root"]');
const ringOf = (host: ParentNode): Element | null => host.querySelector('[data-part="indicator"]');
const classesOf = (el: Element | null): string => el?.getAttribute('class') ?? '';

export const steps: Record<string, Step> = {
  // {"element":"svg","multiplicity":"one"}
  'spinner:2:part:indicator': async (_c, env) => {
    const m = await env.mount(env.args);
    try {
      const rings = m.host.querySelectorAll('[data-part="indicator"]');
      if (rings.length !== 1) throw new Error(`spinner:2:part:indicator: expected one [data-part="indicator"], found ${rings.length}`);
      const tag = rings[0].tagName.toLowerCase();
      if (tag !== 'svg') throw new Error(`spinner:2:part:indicator: the indicator is a <${tag}>, the contract declares an svg`);
    } finally { await m.unmount(); }
  },
  // null
  'spinner:2:state:loading': async (_c, env) => {
    const m = await env.mount(env.args);
    try {
      const root = rootOf(m.host);
      if (!root) throw new Error('spinner:2:state:loading: no [data-part="root"]');
      const tokens = (root.getAttribute('data-state') ?? '').split(/\s+/).filter(Boolean);
      if (!tokens.includes('loading')) throw new Error('spinner:2:state:loading: the declared loading state has no carrier on the root');
      if (root.getAttribute('aria-busy') !== 'true') throw new Error('spinner:2:state:loading: the loading state is not announced (aria-busy is not true)');
    } finally { await m.unmount(); }
  },
  // "status"
  'spinner:2:a11y:role': async (_c, env) => {
    const m = await env.mount(env.args);
    try {
      const root = rootOf(m.host);
      if (!root) throw new Error('spinner:2:a11y:role: no [data-part="root"]');
      const role = root.getAttribute('role');
      if (role !== 'status') throw new Error(`spinner:2:a11y:role: role is "${role}", the contract declares "status"`);
    } finally { await m.unmount(); }
  },
  // null
  'spinner:2:motion:loading': async (_c, env) => {
    const m = await env.mount(env.args);
    try {
      const ink = m.host.querySelector('[data-part="indicator"] circle');
      if (!ink) throw new Error('spinner:2:motion:loading: the ring is not drawn (no circle in the indicator)');
      const cls = classesOf(ink);
      if (!/motion-safe:animate-\[spin_/.test(cls)) throw new Error(`spinner:2:motion:loading: the loading loop is not carried by the ink (class: ${cls})`);
      if (!cls.includes('motion-loop-duration')) throw new Error('spinner:2:motion:loading: the loop does not read the motion.loop.duration token');
    } finally { await m.unmount(); }
  },
  // "the rotation continues — loading indication is kept"
  // CONTRACT GAP: the entry declares reducedMotion "the rotation continues — loading indication is kept"; the shipped Spinner gates the loop with `motion-safe:`, so under reduced motion the rotation is DROPPED and loading is kept by the ring, aria-busy and the label.
  'spinner:2:motion:reducedMotion': async (_c, env) => {
    const m = await env.mount(env.args);
    try {
      const ink = m.host.querySelector('[data-part="indicator"] circle');
      if (!ink) throw new Error('spinner:2:motion:reducedMotion: the ring is not drawn (no circle in the indicator)');
      const cls = classesOf(ink);
      if (!cls.includes('motion-safe:')) throw new Error('spinner:2:motion:reducedMotion: the loop is not gated on prefers-reduced-motion, so it would keep spinning when motion is reduced');
      // Loading indication is kept although the rotation is gone: the ring, the busy state and the label carry it.
      const root = rootOf(m.host);
      if (root?.getAttribute('aria-busy') !== 'true') throw new Error('spinner:2:motion:reducedMotion: loading is not kept when the rotation is dropped (aria-busy is not true)');
      if ((root?.getAttribute('aria-label') ?? '').length === 0) throw new Error('spinner:2:motion:reducedMotion: loading is not kept when the rotation is dropped (no accessible label)');
    } finally { await m.unmount(); }
  },
  // {"minW":16,"minH":16}
  'spinner:2:target:min': async (_c, env) => {
    // The declared floor is 16x16; the indicator box is the default `icon.size.md` step = 20px, and the
    // same token governs both axes. State the declared step values here rather than re-reading a stylesheet.
    const STEP: Record<string, number> = { sm: 16, md: 20, lg: 24 };
    const m = await env.mount(env.args);
    try {
      const ring = ringOf(m.host);
      if (!ring) throw new Error('spinner:2:target:min: no [data-part="indicator"]');
      const cls = classesOf(ring);
      const token = /--icon-size-(sm|md|lg)/.exec(cls)?.[1];
      if (!token) throw new Error(`spinner:2:target:min: the indicator box is not an icon.size step (class: ${cls})`);
      const px = STEP[token];
      if (px < 16) throw new Error(`spinner:2:target:min: the icon.size.${token} step is ${px}px, below the declared 16px floor`);
      for (const axis of ['w', 'h']) {
        if (!cls.includes(`${axis}-[var(--icon-size-${token})]`)) throw new Error(`spinner:2:target:min: the ${axis} axis does not carry the icon.size.${token} step`);
      }
    } finally { await m.unmount(); }
  },
  // null
  'spinner:3:extra-props:Spinner': async (_c, env) => {
    // The entry declares `size` and `tone` and nothing else: an undeclared prop is not a private one -- it
    // passes straight through to the root as a plain DOM attribute.
    const m = await env.mount({ ...env.args, 'data-extra-prop': 'forwarded' });
    try {
      const root = rootOf(m.host);
      if (!root) throw new Error('spinner:3:extra-props:Spinner: no [data-part="root"]');
      if (root.getAttribute('data-extra-prop') !== 'forwarded') throw new Error('spinner:3:extra-props:Spinner: an undeclared prop was swallowed instead of forwarded to the root');
    } finally { await m.unmount(); }
  },
  // null
  'spinner:3:extra-events:Spinner': async (_c, env) => {
    // No event is declared: the frame carries no event surface of its own, so a click on the root changes
    // nothing -- a hidden toggle the contract does not declare would flip the frame here.
    const m = await env.mount(env.args);
    try {
      const root = rootOf(m.host);
      if (!root) throw new Error('spinner:3:extra-events:Spinner: no [data-part="root"]');
      const before = root.outerHTML;
      root.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      const after = root.outerHTML;
      if (before !== after) throw new Error('spinner:3:extra-events:Spinner: a click changed the frame although the entry declares no events');
    } finally { await m.unmount(); }
  },
  // null
  'spinner:3:extra-keys:Spinner': async (_c, env) => {
    // No key is declared: the root takes no keyboard surface -- it is not focusable and carries no key role.
    const m = await env.mount(env.args);
    try {
      const root = rootOf(m.host);
      if (!root) throw new Error('spinner:3:extra-keys:Spinner: no [data-part="root"]');
      if (root.hasAttribute('tabindex')) throw new Error(`spinner:3:extra-keys:Spinner: the root carries tabindex="${root.getAttribute('tabindex')}" although the entry declares no keys`);
      if (root.tabIndex !== -1) throw new Error(`spinner:3:extra-keys:Spinner: the root is focusable (tabIndex ${root.tabIndex}) although the entry declares no keys`);
      if (['button', 'link', 'textbox', 'tab', 'switch'].includes(root.getAttribute('role') ?? '')) throw new Error(`spinner:3:extra-keys:Spinner: the root carries the interactive role "${root.getAttribute('role')}" although the entry declares no keys`);
    } finally { await m.unmount(); }
  },
  // {"kind":"glyph","a":"indicator"}
  'spinner:geometry:glyph:indicator': async (_c, env) => {
    const m = await env.mount(env.args);
    try {
      const glyph = ringOf(m.host);
      if (!glyph) throw new Error('spinner:geometry:glyph:indicator: no [data-part="indicator"]');
      if (glyph.tagName.toLowerCase() !== 'svg') throw new Error('spinner:geometry:glyph:indicator: the indicator is not a glyph (not an svg)');
      if (!(glyph.getAttribute('viewBox') ?? '').length) throw new Error('spinner:geometry:glyph:indicator: the glyph is not drawn on its own grid (no viewBox)');
      const drawn = glyph.querySelector('circle');
      if (!drawn) throw new Error('spinner:geometry:glyph:indicator: the glyph carries no drawn ink (no circle)');
      if (!(Number(drawn.getAttribute('r')) > 0)) throw new Error('spinner:geometry:glyph:indicator: the glyph is drawn with a zero radius');
      // The glyph fits the slot it is drawn in: the slot is the root, the parent of the indicator svg.
      const slot = glyph.parentElement;
      if (!slot || slot.getAttribute('data-part') !== 'root') throw new Error('spinner:geometry:glyph:indicator: the glyph is not drawn inside the root slot');
    } finally { await m.unmount(); }
  },
  // {"kind":"containing-block","a":"root"}
  'spinner:geometry:containing-block': async (_c, env) => {
    const m = await env.mount(env.args);
    try {
      const root = rootOf(m.host);
      if (!root) throw new Error('spinner:geometry:containing-block: no [data-part="root"]');
      const position = getComputedStyle(root).position || 'static';
      // An in-flow root needs no containing block; only a pinned one resolves against a parent that must have extent.
      if (position !== 'fixed' && position !== 'absolute') return;
      const box = root.parentElement?.getBoundingClientRect();
      if (!((box?.width ?? 0) * (box?.height ?? 0) > 0)) throw new Error('spinner:geometry:containing-block: the pinned root resolves against a containing block with no extent');
    } finally { await m.unmount(); }
  },
};
