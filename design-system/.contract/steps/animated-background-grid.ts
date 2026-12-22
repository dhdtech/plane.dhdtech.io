// Steps for animated-background-grid: one per prose fact. Each check asserts the fact its own case states -- an unfilled step FAILS.
import { type Env, type Step } from '../runtime';

/** A single-color / token palette is only observable in the scene's own inline `stop-color` paints, so the
 *  canvas SVG is read as markup: `ink()` and `mix()` bake the palette entry straight into every gradient stop. */
const effectOf = (host: HTMLElement): SVGElement | null => host.querySelector('[data-part="effect"]');
const rootOf = (host: HTMLElement): HTMLElement | null => host.querySelector('[data-part="root"]');
const classesOf = (el: Element | null): string[] => (el?.getAttribute('class') ?? '').split(/\s+/).filter(Boolean);
const statesOf = (el: HTMLElement | null): string[] => (el?.getAttribute('data-state') ?? '').split(/\s+/).filter(Boolean);
const ok = (cond: unknown, msg: string): void => { if (!cond) throw new Error(msg); };

/** The scene's drawn primitives -- a composed still is a frame with geometry in it, never a blank box. */
const drawn = (effect: SVGElement): number => effect.querySelectorAll('path, rect, ellipse, circle, polygon').length;

/** The `.ab-motion` carriers of the grid keyframes, each bearing its inline animation in the frame. */
const motionCarriers = (effect: SVGElement): Element[] => [...effect.querySelectorAll('.ab-motion')];

/** Mount the frame under a stubbed reduced-motion preference, restore the real media query afterwards. */
async function underReducedMotion<T>(env: Env, run: (effect: SVGElement, root: HTMLElement) => T): Promise<T> {
  const real = window.matchMedia;
  window.matchMedia = ((query: string) => ({
    matches: true, media: query, onchange: null,
    addEventListener: () => {}, removeEventListener: () => {}, addListener: () => {}, removeListener: () => {},
    dispatchEvent: () => false,
  })) as unknown as typeof window.matchMedia;
  try {
    const m = await env.mount(env.args);
    try {
      const root = rootOf(m.host);
      const effect = effectOf(m.host);
      ok(root, 'no [data-part="root"]');
      ok(effect, 'no [data-part="effect"]');
      return run(effect as SVGElement, root as HTMLElement);
    } finally { await m.unmount(); }
  } finally { window.matchMedia = real; }
}

export const steps: Record<string, Step> = {
  // {"when":"color supplies a CSS color and colors has no usable entries","observe":"the effect uses this single-color palette; omitted color uses design tokens"}
  'animated-background-grid:2:prop:color': async (_c, env) => {
    const COLOR = '#123456';
    const single = await env.mount({ color: COLOR });
    try {
      const effect = effectOf(single.host);
      ok(effect, 'color: no [data-part="effect"]');
      ok(effect!.outerHTML.includes(COLOR), 'color: the single supplied color is not used by the effect');
    } finally { await single.unmount(); }
    const omitted = await env.mount(env.args);
    try {
      const effect = effectOf(omitted.host);
      ok(effect, 'color: no [data-part="effect"]');
      ok(effect!.outerHTML.includes('var(--color-artwork-1'), 'color: an omitted color does not fall back to the design tokens');
    } finally { await omitted.unmount(); }
  },

  // {"when":"colors supplies a nonempty palette of CSS colors","observe":"the effect uses this palette in order, taking precedence over color; an empty palette falls back to color then tokens"}
  'animated-background-grid:2:prop:colors': async (_c, env) => {
    const C0 = '#111111', C1 = '#222222', FALLBACK = '#999999';
    const palette = await env.mount({ colors: [C0, C1], color: FALLBACK });
    try {
      const effect = effectOf(palette.host);
      ok(effect, 'colors: no [data-part="effect"]');
      const html = effect!.outerHTML;
      ok(html.includes(C0) && html.includes(C1), 'colors: the supplied palette is not used by the effect');
      ok(!html.includes(FALLBACK), 'colors: the single color is used although a nonempty palette takes precedence');
      ok(html.indexOf(C0) < html.indexOf(C1), 'colors: the palette is not used in the order it is supplied');
    } finally { await palette.unmount(); }
    const empty = await env.mount({ colors: [], color: FALLBACK });
    try {
      const effect = effectOf(empty.host);
      ok(effect, 'colors: no [data-part="effect"]');
      ok(effect!.outerHTML.includes(FALLBACK), 'colors: an empty palette does not fall back to color');
    } finally { await empty.unmount(); }
    const blanks = await env.mount({ colors: ['   '], color: FALLBACK });
    try {
      const effect = effectOf(blanks.host);
      ok(effect, 'colors: no [data-part="effect"]');
      ok(effect!.outerHTML.includes(FALLBACK), 'colors: a palette of unusable entries does not fall back to color');
    } finally { await blanks.unmount(); }
  },

  // {"when":"opacity changes","observe":"only the effect layer changes opacity; finite values clamp to 0..1 and nonfinite values use the default; content remains fully opaque"}
  'animated-background-grid:2:prop:opacity': async (_c, env) => {
    const cases: [number, string][] = [[0.25, '0.25'], [5, '1'], [-3, '0'], [Number.NaN, '1']];
    for (const [value, expected] of cases) {
      const m = await env.mount({ opacity: value });
      try {
        const effect = effectOf(m.host) as SVGElement | null;
        const content = m.host.querySelector('[data-part="content"]') as HTMLElement | null;
        const root = rootOf(m.host) as HTMLElement | null;
        ok(effect, `opacity=${value}: no [data-part="effect"]`);
        ok(effect!.style.opacity === expected, `opacity=${value}: the effect layer opacity is "${effect!.style.opacity}", not "${expected}"`);
        ok((content?.style.opacity ?? '') === '', `opacity=${value}: the content layer is tinted by the artwork opacity`);
        ok(getComputedStyle(content!).opacity === '1', `opacity=${value}: the content is not fully opaque`);
        ok((root?.style.opacity ?? '') === '', `opacity=${value}: the root itself is tinted by the artwork opacity`);
      } finally { await m.unmount(); }
    }
  },

  // {"when":"paused is true","observe":"animation stops at its current frame and resumes from that frame when false"}
  'animated-background-grid:2:prop:paused': async (_c, env) => {
    const on = await env.mount({ paused: true });
    try {
      const root = rootOf(on.host);
      ok(root, 'paused: no [data-part="root"]');
      ok(statesOf(root).includes('paused'), 'paused: the root does not carry the paused state');
      ok(classesOf(root).includes('data-[state=paused]:[animation-play-state:paused]'), 'paused: the frame carries no freeze-at-current-frame carrier');
      ok(!classesOf(root).some((t) => /animation:[^;]*none/.test(t)), 'paused: the animation is removed rather than held at its current frame');
    } finally { await on.unmount(); }
    const off = await env.mount({ paused: false });
    try {
      const root = rootOf(off.host);
      ok(root, 'paused: no [data-part="root"]');
      ok(statesOf(root).includes('running') && !statesOf(root).includes('paused'), 'paused: paused=false does not resume the declared running state');
    } finally { await off.unmount(); }
  },

  // {"element":"svg","multiplicity":"one"}
  'animated-background-grid:2:part:effect': async (_c, env) => {
    const m = await env.mount(env.args);
    try {
      const effects = m.host.querySelectorAll('[data-part="effect"]');
      ok(effects.length === 1, `effect: the contract declares one, the frame renders ${effects.length}`);
      ok(effects[0].tagName.toLowerCase() === 'svg', `effect: the effect part is a <${effects[0].tagName.toLowerCase()}>, not an <svg>`);
    } finally { await m.unmount(); }
  },

  // {"element":"div","multiplicity":"one"}
  'animated-background-grid:2:part:content': async (_c, env) => {
    const m = await env.mount({ ...env.args, children: 'Foreground' });
    try {
      const parts = m.host.querySelectorAll('[data-part="content"]');
      ok(parts.length === 1, `content: the contract declares one, the frame renders ${parts.length}`);
      ok(parts[0].tagName.toLowerCase() === 'div', `content: the content part is a <${parts[0].tagName.toLowerCase()}>, not a <div>`);
      ok(parts[0].textContent === 'Foreground', 'content: the content slot does not wrap its children');
    } finally { await m.unmount(); }
  },

  // {"element":"div","multiplicity":"one"}
  'animated-background-grid:2:part:scrim': async (_c, env) => {
    const m = await env.mount(env.args);
    try {
      const parts = m.host.querySelectorAll('[data-part="scrim"]');
      ok(parts.length === 1, `scrim: the contract declares one, the frame renders ${parts.length}`);
      ok(parts[0].tagName.toLowerCase() === 'div', `scrim: the scrim part is a <${parts[0].tagName.toLowerCase()}>, not a <div>`);
    } finally { await m.unmount(); }
  },

  // null
  'animated-background-grid:2:state:running': async (_c, env) => {
    const m = await env.mount(env.args);
    try {
      const root = rootOf(m.host);
      ok(root, 'state running: no [data-part="root"]');
      const tokens = statesOf(root);
      ok(tokens.includes('running'), `state running: the root carries ${JSON.stringify(root!.getAttribute('data-state'))}, without running`);
      ok(!tokens.includes('paused') && !tokens.includes('static-frame'), 'state running: the resting frame carries a halted state');
    } finally { await m.unmount(); }
  },

  // null
  'animated-background-grid:2:state:paused': async (_c, env) => {
    const m = await env.mount({ ...env.args, paused: true });
    try {
      const root = rootOf(m.host);
      ok(root, 'state paused: no [data-part="root"]');
      ok(statesOf(root).includes('paused'), 'state paused: the paused prop is not carried as the paused state');
    } finally { await m.unmount(); }
  },

  // null
  'animated-background-grid:2:state:static-frame': async (_c, env) => {
    await underReducedMotion(env, (_effect, root) => {
      ok(statesOf(root).includes('static-frame'), 'state static-frame: reduced motion does not carry the static-frame state');
    });
  },

  // "presentation -- the effect layer is aria-hidden and the content slot carries accessible content"
  'animated-background-grid:2:a11y:role': async (_c, env) => {
    const m = await env.mount({ ...env.args, children: 'Accessible content' });
    try {
      const effect = effectOf(m.host);
      const scrim = m.host.querySelector('[data-part="scrim"]');
      const content = m.host.querySelector('[data-part="content"]') as HTMLElement | null;
      ok(effect, 'a11y role: no [data-part="effect"]');
      ok(effect!.getAttribute('aria-hidden') === 'true', 'a11y role: the decorative effect layer is not hidden from assistive technology');
      ok(scrim?.getAttribute('aria-hidden') === 'true', 'a11y role: the decorative scrim layer is not hidden from assistive technology');
      ok(content, 'a11y role: no [data-part="content"]');
      ok(content!.getAttribute('aria-hidden') !== 'true', 'a11y role: the content slot is hidden from assistive technology');
      ok(content!.textContent === 'Accessible content', 'a11y role: the content slot does not carry the accessible content');
    } finally { await m.unmount(); }
  },

  // null
  'animated-background-grid:2:motion:running': async (_c, env) => {
    const m = await env.mount(env.args);
    try {
      const effect = effectOf(m.host);
      const root = rootOf(m.host);
      ok(effect, 'motion running: no [data-part="effect"]');
      const carriers = motionCarriers(effect!);
      ok(carriers.length > 0, 'motion running: the running frame carries no animated element');
      ok(carriers.some((el) => /^ab-grid-/.test((el as HTMLElement).style.animationName)), 'motion running: no running element carries a grid animation');
      ok(statesOf(root).includes('running'), 'motion running: the declared motion state is not the running frame');
    } finally { await m.unmount(); }
  },

  // null
  'animated-background-grid:2:motion:paused': async (_c, env) => {
    const m = await env.mount({ ...env.args, paused: true });
    try {
      const effect = effectOf(m.host);
      const root = rootOf(m.host);
      ok(effect, 'motion paused: no [data-part="effect"]');
      const carriers = motionCarriers(effect!);
      ok(carriers.length > 0, 'motion paused: the paused frame dropped its animated elements instead of holding them');
      ok(carriers.some((el) => /^ab-grid-/.test((el as HTMLElement).style.animationName)), 'motion paused: the frozen frame holds no animation to resume');
      ok(statesOf(root).includes('paused'), 'motion paused: the paused state is not carried on the root');
    } finally { await m.unmount(); }
  },

  // null
  'animated-background-grid:2:motion:static-frame': async (_c, env) => {
    await underReducedMotion(env, (effect, root) => {
      ok(motionCarriers(effect).length > 0, 'motion static-frame: the still frame carries no composed motion');
      ok(statesOf(root).includes('static-frame'), 'motion static-frame: the still frame is not carried as the static-frame state');
    });
  },

  // "paints a composed non-blank still and stops; content remains available"
  'animated-background-grid:2:motion:reducedMotion': async (_c, env) => {
    const real = window.matchMedia;
    window.matchMedia = ((query: string) => ({
      matches: true, media: query, onchange: null,
      addEventListener: () => {}, removeEventListener: () => {}, addListener: () => {}, removeListener: () => {},
      dispatchEvent: () => false,
    })) as unknown as typeof window.matchMedia;
    try {
      const m = await env.mount({ ...env.args, children: 'Accessible content' });
      try {
        const effect = effectOf(m.host);
        const root = rootOf(m.host) as HTMLElement | null;
        const content = m.host.querySelector('[data-part="content"]') as HTMLElement | null;
        ok(effect, 'motion reducedMotion: no [data-part="effect"]');
        ok(drawn(effect!) > 0, 'motion reducedMotion: the still frame is blank');
        ok(classesOf(root).includes('data-[state=static-frame]:[animation-play-state:paused]'), 'motion reducedMotion: the still frame is not stopped');
        ok(statesOf(root).includes('static-frame'), 'motion reducedMotion: reduced motion does not reach the static-frame state');
        ok(content?.textContent === 'Accessible content', 'motion reducedMotion: the content does not remain available');
      } finally { await m.unmount(); }
    } finally { window.matchMedia = real; }
  },

  // {"minW":0,"minH":0}
  'animated-background-grid:2:target:min': async (c, env) => {
    const fact = c.fact as { minW: number; minH: number };
    const m = await env.mount(env.args);
    try {
      const root = rootOf(m.host);
      ok(root, 'target:min: no [data-part="root"]');
      const box = root!.getBoundingClientRect();
      ok(box.width >= fact.minW, `target:min: the root width ${box.width} is below the declared ${fact.minW}px floor`);
      ok(box.height >= fact.minH, `target:min: the root height ${box.height} is below the declared ${fact.minH}px floor`);
    } finally { await m.unmount(); }
  },

  // null
  'animated-background-grid:3:extra-props:AnimatedBackgroundGrid': async (_c, env) => {
    // The entry declares color, colors, opacity and paused and nothing else: a declared prop is consumed by
    // the component, so it never lands on the root as a plain DOM attribute.
    const m = await env.mount({ ...env.args, color: '#123456', colors: ['#111111', '#222222'], opacity: 0.5, paused: true });
    try {
      const root = rootOf(m.host);
      ok(root, 'extra-props: no [data-part="root"]');
      for (const declared of ['color', 'colors', 'opacity', 'paused']) {
        ok(!root!.hasAttribute(declared), `extra-props: the declared prop "${declared}" leaked onto the root as an attribute`);
      }
    } finally { await m.unmount(); }
  },

  // null
  'animated-background-grid:3:extra-events:AnimatedBackgroundGrid': async (_c, env) => {
    // No event is declared: the frame carries no event surface of its own, so driving it changes nothing --
    // a hidden toggle the contract does not declare would move the frame here.
    const m = await env.mount(env.args);
    try {
      const root = rootOf(m.host);
      ok(root, 'extra-events: no [data-part="root"]');
      const before = root!.outerHTML;
      root!.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      root!.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true }));
      root!.dispatchEvent(new MouseEvent('pointerup', { bubbles: true }));
      root!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
      ok(root!.outerHTML === before, 'extra-events: driving the frame changed it although the entry declares no events');
    } finally { await m.unmount(); }
  },

  // null
  'animated-background-grid:3:extra-keys:AnimatedBackgroundGrid': async (_c, env) => {
    // No key is declared: a driven run writes no persistence, and the root takes no keyboard surface.
    const writes: string[] = [];
    const orig = Storage.prototype.setItem;
    Storage.prototype.setItem = function (this: Storage, k: string, v: string) { writes.push(String(k)); return orig.call(this, k, v); };
    try {
      const m = await env.mount(env.args);
      try {
        const root = rootOf(m.host);
        ok(root, 'extra-keys: no [data-part="root"]');
        root!.dispatchEvent(new MouseEvent('click', { bubbles: true }));
        if (root!.hasAttribute('tabindex')) throw new Error(`extra-keys: the root carries tabindex="${root!.getAttribute('tabindex')}" although the entry declares no keys`);
        if (root!.tabIndex !== -1) throw new Error(`extra-keys: the root is focusable although the entry declares no keys`);
        if (['button', 'link', 'textbox', 'tab', 'switch'].includes(root!.getAttribute('role') ?? '')) throw new Error(`extra-keys: the root carries the interactive role "${root!.getAttribute('role')}" although the entry declares no keys`);
      } finally { await m.unmount(); }
    } finally { Storage.prototype.setItem = orig; }
    ok(writes.length === 0, `extra-keys: the entry declares no keys, so a driven run must write none (wrote: ${writes.join(', ') || 'none'})`);
  },

  // {"kind":"glyph","a":"effect"}
  'animated-background-grid:geometry:glyph:effect': async (_c, env) => {
    const m = await env.mount(env.args);
    try {
      const glyph = effectOf(m.host);
      ok(glyph, 'glyph:effect: no [data-part="effect"]');
      ok(glyph!.tagName.toLowerCase() === 'svg', `glyph:effect: the effect is a <${glyph!.tagName.toLowerCase()}>, not a glyph`);
      ok((glyph!.getAttribute('viewBox') ?? '').length > 0, 'glyph:effect: the glyph is not drawn on its own grid (no viewBox)');
      ok(glyph!.getAttribute('preserveAspectRatio') === 'none', 'glyph:effect: the glyph does not stretch to the slot it is given');
      ok(drawn(glyph!) > 0, 'glyph:effect: the glyph carries no drawn ink');
      const slot = glyph!.parentElement;
      ok(slot?.getAttribute('data-part') === 'root', 'glyph:effect: the glyph is not drawn inside the root slot');
    } finally { await m.unmount(); }
  },

  // {"kind":"fill","a":"root"}
  'animated-background-grid:geometry:fill': async (_c, env) => {
    const m = await env.mount(env.args);
    try {
      const root = rootOf(m.host);
      ok(root, 'geometry fill: no [data-part="root"]');
      // The sizing mode is `fill`: the root takes the width it is given (the `ab-svg-root` rule sets width:100%).
      ok(classesOf(root).includes('ab-svg-root'), 'geometry fill: the root does not carry the class that makes it fill its room');
      const cs = getComputedStyle(m.host);
      const given = m.host.clientWidth - (parseFloat(cs.paddingLeft || '0') || 0) - (parseFloat(cs.paddingRight || '0') || 0);
      ok(given - root!.getBoundingClientRect().width <= 2, 'geometry fill: the root does not fill the room it is given');
    } finally { await m.unmount(); }
  },

  // {"kind":"containing-block","a":"root"}
  'animated-background-grid:geometry:containing-block': async (_c, env) => {
    const m = await env.mount(env.args);
    try {
      const root = rootOf(m.host);
      ok(root, 'geometry containing-block: no [data-part="root"]');
      // The root is the positioning containing block its layer parts resolve against (the `ab-svg-root` rule sets position:relative).
      ok(classesOf(root).includes('ab-svg-root'), 'geometry containing-block: the root carries none of the positioning its layers resolve against');
      ok(root!.querySelector('[data-part="effect"]'), 'geometry containing-block: the effect layer does not resolve against the root');
      ok(root!.querySelector('[data-part="scrim"]'), 'geometry containing-block: the scrim layer does not resolve against the root');
    } finally { await m.unmount(); }
  },
};
