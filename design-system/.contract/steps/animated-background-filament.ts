// Steps for animated-background-filament: one per prose fact, each asserting the fact its case declares.
// jsdom has no layout engine (every rect reads 0x0) and applies no stylesheet, so a paint or geometry fact
// is read off the declared class token / the pair that must agree, never a measured box; every other fact is
// asserted on the DOM, the palette the effect emits, the ARIA surface and the motion hook surface. Every
// part lookup is scoped to the mount host, never the document, so a nested primitive's part can never be
// read as this component's.
import type { Case, Env, Step } from '../runtime';

const rootOf = (host: HTMLElement): HTMLElement => {
  const el = host.querySelector('[data-part="root"]') as HTMLElement | null;
  if (!el) throw new Error('the frame carries no [data-part="root"]');
  return el;
};
const partsOf = (host: HTMLElement, name: string): HTMLElement[] =>
  [...host.querySelectorAll(`[data-part="${name}"]`)] as HTMLElement[];
const one = (host: HTMLElement, name: string): HTMLElement => {
  const found = partsOf(host, name);
  if (found.length !== 1) throw new Error(`expected exactly one [data-part="${name}"], found ${found.length}`);
  return found[0];
};
const stateHas = (el: Element, token: string): boolean =>
  (el.getAttribute('data-state') ?? '').split(/\s+/).includes(token);
const cls = (el: Element): string[] => (el.getAttribute('class') ?? '').split(/\s+/).filter(Boolean);
const css = (host: HTMLElement, el: Element): CSSStyleDeclaration =>
  host.ownerDocument.defaultView!.getComputedStyle(el);
const allElements = (host: HTMLElement): Element[] => [host, ...host.querySelectorAll('*')];

/** The React handlers attached to a node, read off the fiber's props -- React sets handlers as props, not attributes. */
const handlersOf = (host: HTMLElement, match: RegExp): string[] => {
  const out: string[] = [];
  for (const el of allElements(host)) {
    const key = Object.keys(el).find((k) => k.startsWith('__reactProps$'));
    const props = key ? (el as unknown as Record<string, Record<string, unknown>>)[key] : null;
    if (!props) continue;
    for (const [name, value] of Object.entries(props)) {
      if (match.test(name) && typeof value === 'function') out.push(`${(el as HTMLElement).tagName.toLowerCase()}.${name}`);
    }
  }
  return out;
};

/** The motion hooks the effect carries -- the `ab-motion` class and the scene's own `ab-filament-*` keyframe names. */
const motionHooks = (host: HTMLElement): string[] => {
  const out: string[] = [];
  for (const el of allElements(host)) {
    if (cls(el).includes('ab-motion')) out.push('ab-motion');
    const an = (el as HTMLElement).style?.animationName ?? '';
    if (an.startsWith('ab-filament-')) out.push(an);
  }
  return out;
};

/** Mount, run the checks, unmount -- the mount host is never left behind. */
async function withMount(env: Env, args: Record<string, unknown>, body: (host: HTMLElement) => Promise<void> | void): Promise<void> {
  const m = await env.mount(args);
  try { await body(m.host); } finally { await m.unmount(); }
}

/** Run a body with the media query reporting reduced motion, then restore it. */
async function withReducedMotion<T>(body: () => Promise<T>): Promise<T> {
  const view = globalThis as unknown as { matchMedia?: (q: string) => MediaQueryList };
  const orig = view.matchMedia;
  view.matchMedia = ((query: string): MediaQueryList => ({
    matches: query.includes('no-preference') ? false : query.includes('reduce'),
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  })) as unknown as typeof view.matchMedia;
  try {
    return await body();
  } finally {
    if (orig) view.matchMedia = orig;
    else delete (view as { matchMedia?: unknown }).matchMedia;
  }
}

export const steps: Record<string, Step> = {
  // {"when":"color supplies a CSS color and colors has no usable entries","observe":"the effect uses this single-color palette; omitted color uses design tokens"}
  'animated-background-filament:2:prop:color': async (_c: Case, env: Env) => {
    const HEX = '#123456';
    // A lone color IS the palette: the effect paints it (the scene lowers every palette ink into the emitted
    // `color-mix(...)` stops and gradient fills, so the supplied value is the observable).
    await withMount(env, { ...env.args, color: HEX }, (host) => {
      if (!one(host, 'effect').outerHTML.includes(HEX)) {
        throw new Error('the supplied color did not reach the effect palette');
      }
    });
    // An unusable (blank) `colors` entry is discarded, so the palette falls back to the color.
    await withMount(env, { ...env.args, color: HEX, colors: ['   '] }, (host) => {
      if (!one(host, 'effect').outerHTML.includes(HEX)) {
        throw new Error('a whitespace-only palette displaced the supplied color');
      }
    });
    // Omitted color: the palette is the component's design tokens, and no caller color leaks in.
    await withMount(env, env.args, (host) => {
      const html = one(host, 'effect').outerHTML;
      if (!html.includes('--color-artwork-1')) throw new Error('the omitted color did not fall back to the artwork tokens');
      if (html.includes(HEX)) throw new Error('an omitted-color frame painted a caller color');
    });
  },

  // {"when":"colors supplies a nonempty palette of CSS colors","observe":"the effect uses this palette in order, taking precedence over color; an empty palette falls back to color then tokens"}
  'animated-background-filament:2:prop:colors': async (_c: Case, env: Env) => {
    const A = '#111111';
    const B = '#222222';
    const C = '#aaaaaa';
    // A nonempty palette wins over color, and its entries are consumed in order.
    await withMount(env, { ...env.args, color: C, colors: [A, B] }, (host) => {
      const html = one(host, 'effect').outerHTML;
      if (!html.includes(A) || !html.includes(B)) throw new Error('the supplied palette did not reach the effect');
      if (html.includes(C)) throw new Error('the palette did not take precedence over color');
      if (html.indexOf(A) > html.indexOf(B) || html.indexOf(A) < 0) {
        throw new Error('the palette was not used in the order it was supplied');
      }
    });
    // An empty palette falls back to the color, not to any prior palette.
    await withMount(env, { ...env.args, color: C, colors: [] }, (host) => {
      const html = one(host, 'effect').outerHTML;
      if (!html.includes(C)) throw new Error('the empty palette did not fall back to color');
      if (html.includes(A)) throw new Error('the empty palette still used a supplied entry');
    });
    // With neither usable palette nor color, the tokens carry the palette.
    await withMount(env, { ...env.args, colors: [] }, (host) => {
      if (!one(host, 'effect').outerHTML.includes('--color-artwork-1')) {
        throw new Error('the empty palette with no color did not fall back to the artwork tokens');
      }
    });
  },

  // {"when":"opacity changes","observe":"only the effect layer changes opacity; finite values clamp to 0..1 and nonfinite values use the default; content remains fully opaque"}
  'animated-background-filament:2:prop:opacity': async (_c: Case, env: Env) => {
    // Only the effect layer moves; the content slot keeps its own opacity.
    await withMount(env, { ...env.args, opacity: 0.5 }, (host) => {
      if (one(host, 'effect').style.opacity !== '0.5') throw new Error(`the effect opacity is "${one(host, 'effect').style.opacity}", not 0.5`);
      const content = one(host, 'content');
      if (content.style.opacity !== '' && content.style.opacity !== '1') {
        throw new Error(`the content layer's opacity moved to "${content.style.opacity}" -- it must stay fully opaque`);
      }
    });
    // Finite values clamp to 0..1.
    await withMount(env, { ...env.args, opacity: 2 }, (host) => {
      if (one(host, 'effect').style.opacity !== '1') throw new Error('opacity above 1 did not clamp to 1');
    });
    await withMount(env, { ...env.args, opacity: -3 }, (host) => {
      if (one(host, 'effect').style.opacity !== '0') throw new Error('opacity below 0 did not clamp to 0');
    });
    // Nonfinite values use the default (1).
    await withMount(env, { ...env.args, opacity: Number.NaN }, (host) => {
      if (one(host, 'effect').style.opacity !== '1') throw new Error('a nonfinite opacity did not use the default');
    });
    await withMount(env, { ...env.args, opacity: Number.POSITIVE_INFINITY }, (host) => {
      if (one(host, 'effect').style.opacity !== '1') throw new Error('an infinite opacity did not use the default');
    });
  },

  // {"when":"paused is true","observe":"animation stops at its current frame and resumes from that frame when false"}
  'animated-background-filament:2:prop:paused': async (_c: Case, env: Env) => {
    // The paused frame carries the declared paused state, which the stylesheet turns into a paused clock.
    await withMount(env, { ...env.args, paused: true }, (host) => {
      if (!stateHas(rootOf(host), 'paused')) throw new Error('paused=true carries no paused state on the root');
    });
    // Resumed: the same frame returns to the running state.
    await withMount(env, { ...env.args, paused: false }, (host) => {
      if (!stateHas(rootOf(host), 'running')) throw new Error('paused=false does not carry the running state');
    });
  },

  // {"element":"svg","multiplicity":"one"}
  'animated-background-filament:2:part:effect': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const effect = one(host, 'effect');
      if (effect.tagName.toLowerCase() !== 'svg') throw new Error(`the effect part is a <${effect.tagName.toLowerCase()}>, not an svg`);
    });
  },

  // {"element":"div","multiplicity":"one"}
  'animated-background-filament:2:part:scrim': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const scrim = one(host, 'scrim');
      if (scrim.tagName.toLowerCase() !== 'div') throw new Error(`the scrim part is a <${scrim.tagName.toLowerCase()}>, not a div`);
    });
  },

  // {"element":"div","multiplicity":"one"}
  'animated-background-filament:2:part:content': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const content = one(host, 'content');
      if (content.tagName.toLowerCase() !== 'div') throw new Error(`the content part is a <${content.tagName.toLowerCase()}>, not a div`);
    });
  },

  // null -- the declared `running` state has a carrier
  'animated-background-filament:2:state:running': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      // The resting frame animates: the declared running state is on the root in the default frame.
      if (!stateHas(rootOf(host), 'running')) throw new Error('the resting frame carries no running state');
    });
  },

  // null -- the declared `paused` state has a carrier
  'animated-background-filament:2:state:paused': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, paused: true }, (host) => {
      if (!stateHas(rootOf(host), 'paused')) throw new Error('the paused state has no data-state carrier');
    });
  },

  // null -- the declared `static-frame` state has a carrier
  'animated-background-filament:2:state:static-frame': async (_c: Case, env: Env) => {
    // The platform's prefers-reduced-motion setting enters the still frame, never an arg.
    await withReducedMotion(async () => {
      await withMount(env, env.args, (host) => {
        if (!stateHas(rootOf(host), 'static-frame')) throw new Error('the reduced-motion frame carries no static-frame state');
      });
    });
  },

  // "presentation -- the effect layer is aria-hidden and the content slot carries accessible content"
  'animated-background-filament:2:a11y:role': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, children: 'Foreground content' }, (host) => {
      // The effect layer is presentation: hidden from the accessibility tree.
      if (one(host, 'effect').getAttribute('aria-hidden') !== 'true') throw new Error('the effect layer is not aria-hidden');
      // The content slot is the accessible surface: not hidden, and it carries the caller's content.
      const content = one(host, 'content');
      if (content.getAttribute('aria-hidden') === 'true') throw new Error('the content slot is aria-hidden -- it must carry the accessible content');
      if (!(content.textContent ?? '').includes('Foreground content')) {
        throw new Error('the content slot did not carry the caller content it is the accessible surface for');
      }
    });
  },

  // null -- the declared `running` motion state has a carrier
  'animated-background-filament:2:motion:running': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      // The running frame animates: the root carries the state and the effect carries the motion hooks.
      if (!stateHas(rootOf(host), 'running')) throw new Error('the running motion state has no carrier on the root');
      if (!motionHooks(host).length) throw new Error('the running frame carries no motion hooks -- it cannot be animating');
    });
  },

  // null -- the declared `paused` motion state has a carrier
  'animated-background-filament:2:motion:paused': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, paused: true }, (host) => {
      // The paused clock: the state the stylesheet's animation-play-state rule reads.
      if (!stateHas(rootOf(host), 'paused')) throw new Error('the paused motion state has no carrier on the root');
      if (!motionHooks(host).length) throw new Error('the paused frame carries no motion hooks -- there is nothing to pause');
    });
  },

  // null -- the declared `static-frame` motion state has a carrier
  'animated-background-filament:2:motion:static-frame': async (_c: Case, env: Env) => {
    // The reduced-motion still carries its own state, which the stylesheet's reduce rule reads to still the clock.
    await withReducedMotion(async () => {
      await withMount(env, env.args, (host) => {
        if (!stateHas(rootOf(host), 'static-frame')) throw new Error('the static-frame motion state has no carrier on the root');
      });
    });
  },

  // "paints a composed non-blank still and stops; content remains available"
  'animated-background-filament:2:motion:reducedMotion': async (_c: Case, env: Env) => {
    await withReducedMotion(async () => {
      await withMount(env, { ...env.args, children: 'Foreground content' }, (host) => {
        // Stopped: the still frame is the state the reduce media query reads.
        if (!stateHas(rootOf(host), 'static-frame')) throw new Error('the reduced-motion frame does not carry the still state');
        // Composed and non-blank: the effect still paints its composition (silk threads, glints, ground).
        const effect = one(host, 'effect');
        const painted = effect.querySelectorAll('path, rect, circle').length;
        if (painted === 0) throw new Error('the reduced-motion still is blank -- the effect painted nothing');
        // Content remains available.
        const content = one(host, 'content');
        if (!(content.textContent ?? '').includes('Foreground content')) throw new Error('the still frame dropped the foreground content');
      });
    });
  },

  // {"minW":0,"minH":0}
  'animated-background-filament:2:target:min': async (c: Case, env: Env) => {
    const fact = c.fact as { minW: number; minH: number };
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      // The declared floor is 0x0 -- the surface is inert, not a target -- so the frame must declare no
      // positive minimum box of its own. jsdom resolves no custom property, so the class surface is the read.
      const fromClass = (axis: string) => {
        const m = new RegExp(`(?:^|\\s)min-${axis}-\\[(\\d+(?:\\.\\d+)?)px\\]`).exec(root.getAttribute('class') ?? '');
        return m ? Number(m[1]) : null;
      };
      const px = (s: string) => { const m = /^(\d+(?:\.\d+)?)px$/.exec(s.trim()); return m ? Number(m[1]) : null; };
      const minW = Number(px(css(host, root).getPropertyValue('min-width')) ?? fromClass('w') ?? 0);
      const minH = Number(px(css(host, root).getPropertyValue('min-height')) ?? fromClass('h') ?? 0);
      if (minW > fact.minW) throw new Error(`the frame declares a ${minW}px minimum width, over the declared ${fact.minW}px floor`);
      if (minH > fact.minH) throw new Error(`the frame declares a ${minH}px minimum height, over the declared ${fact.minH}px floor`);
    });
  },

  // null -- the module carries no prop beyond the contract's surface
  'animated-background-filament:3:extra-props:AnimatedBackgroundFilament': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      // The declared props are consumed by the component; any other prop can only reach the DOM by landing
      // on the root (the component spreads the rest there), so the root's own attribute surface is the closure.
      const declared = new Set(['class', 'data-ui', 'data-part', 'data-state']);
      const extra = [...rootOf(host).attributes].map((a) => a.name).filter((n) => !declared.has(n));
      if (extra.length) throw new Error(`the root carries undeclared prop attributes: ${extra.join(', ')}`);
    });
  },

  // null -- the module carries no event beyond the contract's surface
  'animated-background-filament:3:extra-events:AnimatedBackgroundFilament': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      // The entry declares no event: the frame wires no handler.
      const wired = handlersOf(host, /^on[A-Z]/);
      if (wired.length) throw new Error(`the frame wires undeclared event handlers: ${wired.join(', ')}`);
    });
  },

  // null -- the module carries no key binding beyond the contract's surface
  'animated-background-filament:3:extra-keys:AnimatedBackgroundFilament': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const wired = handlersOf(host, /^onKey/);
      if (wired.length) throw new Error(`the frame binds undeclared keys: ${wired.join(', ')}`);
      // With no keyboard handler anywhere, a keydown on the frame is inert.
      const root = rootOf(host);
      for (const k of ['Enter', ' ', 'ArrowDown', 'ArrowUp', 'Escape', 'Tab', 'a']) {
        root.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true }));
      }
    });
  },

  // {"kind":"glyph","a":"effect"}
  'animated-background-filament:geometry:glyph:effect': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const effect = one(host, 'effect');
      if (effect.tagName.toLowerCase() !== 'svg') throw new Error('the effect part holds no glyph');
      // The pair that must agree is the glyph and the frame it is drawn in. jsdom lays nothing out (both
      // rects read 0x0), so the agreement is read off the declared box: the glyph is drawn to fill its frame.
      if (effect.getAttribute('width') !== '100%' || effect.getAttribute('height') !== '100%') {
        throw new Error('the effect glyph is not drawn to fill its slot');
      }
      const gb = effect.getBoundingClientRect();
      const sb = (effect.parentElement as HTMLElement).getBoundingClientRect();
      if (gb.width > sb.width + 1 || gb.height > sb.height + 1) throw new Error('the effect glyph overflows its slot');
    });
  },

  // {"kind":"fill","a":"root"}
  'animated-background-filament:geometry:fill': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      const parent = root.parentElement;
      if (!parent) throw new Error('the root has no containing block to fill');
      // `sizing.mode: fill`: the root takes the full width of its containing block -- `ab-svg-root` is that
      // fill (the component's own stylesheet declares `width: 100%` on it), and the pair's rects must agree
      // (jsdom lays nothing out, so both read 0 and only the token proves the fill).
      if (!cls(root).includes('ab-svg-root')) throw new Error('the root declares no full-width fill token');
      const rb = root.getBoundingClientRect();
      const pb = parent.getBoundingClientRect();
      if (rb.width > pb.width + 1) throw new Error('the root overflows the containing block it must fill');
    });
  },

  // {"kind":"containing-block","a":"root"}
  'animated-background-filament:geometry:containing-block': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      const parent = root.parentElement;
      if (!parent) throw new Error('the root has no containing block');
      // A pinned root resolves against its wrapper, which collapses to 0x0 with no in-flow child. The root is
      // in flow, so its containing block must have extent whenever the root is pinned.
      if (['fixed', 'absolute'].includes(css(host, root).position)) {
        const pb = parent.getBoundingClientRect();
        if (pb.width * pb.height <= 0) throw new Error("the pinned root's containing block has no extent");
      }
    });
  },
};
