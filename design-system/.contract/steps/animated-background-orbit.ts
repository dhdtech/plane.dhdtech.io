// Steps for animated-background-orbit: one per prose fact. Replace each `unfilled` with the check the fact states -- an unfilled step FAILS.
import type { Mounted, Step } from '../runtime';

const fail = (msg: string): never => { throw new Error(msg); };
const ok = (cond: unknown, msg: string): void => { if (!cond) fail(msg); };

/** The one node carrying a declared part, or a failure naming what is missing. */
const part = (m: Mounted, name: string): HTMLElement => {
  const nodes = m.host.querySelectorAll(`[data-part="${name}"]`);
  ok(nodes.length === 1, `expected exactly one [data-part="${name}"], found ${nodes.length}`);
  return nodes[0] as HTMLElement;
};
const root = (m: Mounted): HTMLElement => part(m, 'root');
const effect = (m: Mounted): SVGSVGElement => part(m, 'effect') as unknown as SVGSVGElement;
/** The frame the root is in: `data-state` holds the states it is IN, space separated (contract-reference.md 3). */
const states = (m: Mounted): string[] => (root(m).getAttribute('data-state') ?? '').split(/\s+/).filter(Boolean);
/** The elements that carry the ambient animation -- what "the effect animates" reads off. */
const animated = (m: Mounted): number => effect(m).querySelectorAll('.ab-motion').length;

/** Run `body` with the effect palette driven by `args`. */
const driven = async (env: { mount: (a: Record<string, unknown>) => Promise<Mounted> }, args: Record<string, unknown>, body: (m: Mounted) => void): Promise<void> => {
  const m = await env.mount(args);
  try { body(m); } finally { await m.unmount(); }
};

/** Mount the frame under `prefers-reduced-motion: reduce`; the component listens for the preference (AnimatedBackgroundSvg.tsx). */
const reducedMotion = async (mount: (a: Record<string, unknown>) => Promise<Mounted>, args: Record<string, unknown>, body: (m: Mounted) => void): Promise<void> => {
  const original = window.matchMedia;
  window.matchMedia = ((query: string) => ({
    matches: /prefers-reduced-motion/.test(query), media: query, onchange: null,
    addEventListener: () => {}, removeEventListener: () => {}, addListener: () => {}, removeListener: () => {}, dispatchEvent: () => false,
  })) as unknown as typeof window.matchMedia;
  try { await driven({ mount }, args, body); } finally { window.matchMedia = original; }
};

export const steps: Record<string, Step> = {
  // {"when":"color supplies a CSS color and colors has no usable entries","observe":"the effect uses this single-color palette; omitted color uses design tokens"}
  'animated-background-orbit:2:prop:color': async (c, env) => {
    await driven(env, { color: '#12ab34' }, (m) => {
      const html = effect(m).outerHTML;
      ok(html.includes('#12ab34'), `${c.id}: a supplied color is not the effect palette`);
      ok(!html.includes('var(--color-artwork-1'), `${c.id}: a supplied color still fell back to the design tokens`);
    });
    await driven(env, {}, (m) => {
      ok(effect(m).outerHTML.includes('var(--color-artwork-1'), `${c.id}: an omitted color did not fall back to the design tokens`);
    });
  },
  // {"when":"colors supplies a nonempty palette of CSS colors","observe":"the effect uses this palette in order, taking precedence over color; an empty palette falls back to color then tokens"}
  'animated-background-orbit:2:prop:colors': async (c, env) => {
    await driven(env, { colors: ['#111111', '#222222'], color: '#abcdef' }, (m) => {
      const html = effect(m).outerHTML;
      ok(html.includes('#111111') && html.includes('#222222'), `${c.id}: the supplied palette is not used`);
      ok(!html.includes('#abcdef'), `${c.id}: color leaked through a nonempty colors palette`);
    });
    await driven(env, { colors: [], color: '#abcdef' }, (m) => {
      ok(effect(m).outerHTML.includes('#abcdef'), `${c.id}: an empty palette did not fall back to color`);
    });
    await driven(env, { colors: ['   '], color: '#abcdef' }, (m) => {
      ok(effect(m).outerHTML.includes('#abcdef') && !effect(m).outerHTML.includes('var(--color-artwork-1'), `${c.id}: a blank palette is not "no usable entries" -- it must fall back to color`);
    });
    await driven(env, {}, (m) => {
      ok(effect(m).outerHTML.includes('var(--color-artwork-1'), `${c.id}: no palette and no color did not fall back to the design tokens`);
    });
  },
  // {"when":"opacity changes","observe":"only the effect layer changes opacity; finite values clamp to 0..1 and nonfinite values use the default; content remains fully opaque"}
  'animated-background-orbit:2:prop:opacity': async (c, env) => {
    const expected: [number, string][] = [[0.4, '0.4'], [2, '1'], [-1, '0'], [NaN, '1']];
    for (const [value, want] of expected) {
      await driven(env, { opacity: value }, (m) => {
        ok(effect(m).style.opacity === want, `${c.id}: opacity ${String(value)} -> ${effect(m).style.opacity}, expected ${want}`);
        ok(part(m, 'content').style.opacity === '', `${c.id}: opacity ${String(value)} reached the content layer`);
        ok(root(m).style.opacity === '', `${c.id}: opacity ${String(value)} reached the root`);
      });
    }
  },
  // {"when":"paused is true","observe":"animation stops at its current frame and resumes from that frame when false"}
  'animated-background-orbit:2:prop:paused': async (c, env) => {
    await driven(env, { paused: true }, (m) => {
      ok(states(m).includes('paused'), `${c.id}: paused=true left the frame in ${states(m).join(' ') || 'no state'}`);
      ok(root(m).className.includes('data-[state=paused]:[animation-play-state:paused]'), `${c.id}: the root carries no pause hold`);
    });
    await driven(env, { paused: false }, (m) => {
      ok(states(m).includes('running') && !states(m).includes('paused'), `${c.id}: paused=false left the frame in ${states(m).join(' ') || 'no state'}`);
    });
  },
  // {"element":"svg","multiplicity":"one"}
  'animated-background-orbit:2:part:effect': async (c, env) => {
    await driven(env, {}, (m) => {
      const e = effect(m);
      ok(e.tagName.toLowerCase() === 'svg', `${c.id}: the effect part is <${e.tagName.toLowerCase()}>, not an svg`);
      ok(m.host.querySelectorAll('[data-part="effect"]').length === 1, `${c.id}: the effect part is not singular`);
    });
  },
  // {"element":"div","multiplicity":"one"}
  'animated-background-orbit:2:part:scrim': async (c, env) => {
    await driven(env, {}, (m) => {
      const s = part(m, 'scrim');
      ok(s.tagName.toLowerCase() === 'div', `${c.id}: the scrim part is <${s.tagName.toLowerCase()}>, not a div`);
    });
  },
  // {"element":"div","multiplicity":"one"}
  'animated-background-orbit:2:part:content': async (c, env) => {
    await driven(env, { children: 'Foreground' }, (m) => {
      const c2 = part(m, 'content');
      ok(c2.tagName.toLowerCase() === 'div', `${c.id}: the content part is <${c2.tagName.toLowerCase()}>, not a div`);
      ok(c2.textContent === 'Foreground', `${c.id}: the content slot rendered "${c2.textContent}", not its children`);
    });
  },
  // null
  'animated-background-orbit:2:state:running': async (c, env) => {
    await driven(env, {}, (m) => {
      ok(states(m).includes('running'), `${c.id}: the resting frame is not in the running state`);
    });
  },
  // null
  'animated-background-orbit:2:state:paused': async (c, env) => {
    await driven(env, { paused: true }, (m) => {
      ok(states(m).includes('paused'), `${c.id}: paused=true did not put the frame in the paused state`);
    });
  },
  // null
  'animated-background-orbit:2:state:static-frame': async (c, env) => {
    await reducedMotion(env.mount, {}, (m) => {
      ok(states(m).includes('static-frame'), `${c.id}: prefers-reduced-motion did not put the frame in the static-frame state`);
    });
  },
  // "presentation -- the effect layer is aria-hidden and the content slot carries accessible content"
  'animated-background-orbit:2:a11y:role': async (c, env) => {
    await driven(env, { children: 'Sign in' }, (m) => {
      ok(effect(m).getAttribute('aria-hidden') === 'true', `${c.id}: the effect layer is not aria-hidden`);
      ok(effect(m).getAttribute('focusable') === 'false', `${c.id}: the effect layer is focusable`);
      ok(part(m, 'scrim').getAttribute('aria-hidden') === 'true', `${c.id}: the scrim is not aria-hidden`);
      ok(part(m, 'content').getAttribute('aria-hidden') === null, `${c.id}: the content slot is hidden from assistive technology`);
      ok(part(m, 'content').textContent === 'Sign in', `${c.id}: the content slot carries no accessible content`);
      ok(root(m).getAttribute('role') === null, `${c.id}: the root declares a role; it is a presentation surface`);
    });
  },
  // null
  'animated-background-orbit:2:motion:running': async (c, env) => {
    await driven(env, {}, (m) => {
      ok(states(m).includes('running'), `${c.id}: the resting frame is not running`);
      ok(animated(m) > 0, `${c.id}: no animated layer is rendered in the running frame`);
    });
  },
  // null
  'animated-background-orbit:2:motion:paused': async (c, env) => {
    await driven(env, { paused: true }, (m) => {
      ok(states(m).includes('paused'), `${c.id}: the frame is not paused`);
      ok(animated(m) > 0, `${c.id}: the paused frame dropped its animated layer instead of holding it`);
    });
  },
  // null
  'animated-background-orbit:2:motion:static-frame': async (c, env) => {
    await reducedMotion(env.mount, {}, (m) => {
      ok(states(m).includes('static-frame'), `${c.id}: the frame is not static-frame`);
      ok(animated(m) > 0, `${c.id}: the static frame dropped its composition instead of holding it`);
    });
  },
  // "paints a composed non-blank still and stops; content remains available"
  'animated-background-orbit:2:motion:reducedMotion': async (c, env) => {
    await reducedMotion(env.mount, { children: 'Sign in' }, (m) => {
      const e = effect(m);
      ok(states(m).includes('static-frame'), `${c.id}: prefers-reduced-motion did not reach the frame`);
      ok(e.querySelectorAll('rect').length >= 1, `${c.id}: the reduced still has no painted ground`);
      ok(e.querySelectorAll('radialGradient,linearGradient').length >= 1, `${c.id}: the reduced still has no composed paint`);
      ok(e.querySelectorAll('circle,path,ellipse').length >= 1, `${c.id}: the reduced still is blank`);
      ok(part(m, 'content').textContent === 'Sign in', `${c.id}: content is unavailable in the reduced still`);
    });
  },
  // {"minW":0,"minH":0}
  'animated-background-orbit:2:target:min': async (c, env) => {
    await driven(env, {}, (m) => {
      ok(root(m).tagName.toLowerCase() === 'div', `${c.id}: the root is a control, not an inert surface`);
      ok(root(m).getAttribute('tabindex') === null, `${c.id}: the root is focusable; its target floor is 0`);
      ok(root(m).getAttribute('role') === null, `${c.id}: the root announces an interactive role`);
      ok(effect(m).getAttribute('focusable') === 'false', `${c.id}: the effect layer takes focus`);
    });
  },
  // null
  'animated-background-orbit:3:extra-props:AnimatedBackgroundOrbit': async (c, env) => {
    // The legacy canvas props the removed `AnimatedBackground` declared: they must be inert here.
    await driven(env, { tone: 'x', intensity: 0.5, dim: 0.2, effect: 'canvas' }, (m) => {
      ok(m.host.querySelectorAll('[data-part]').length === 4, `${c.id}: an undeclared prop changed the declared part set`);
      ok(states(m).length === 1 && states(m)[0] === 'running', `${c.id}: an undeclared prop changed the declared state`);
    });
  },
  // null
  'animated-background-orbit:3:extra-events:AnimatedBackgroundOrbit': async (c, env) => {
    const fired: string[] = [];
    const spies: Record<string, () => void> = {};
    for (const name of ['onPauseChange', 'onColorChange', 'onColorsChange', 'onOpacityChange', 'onFrameChange']) spies[name] = () => { fired.push(name); };
    await driven(env, { ...spies }, (m) => {
      root(m).dispatchEvent(new MouseEvent('click', { bubbles: true }));
      root(m).dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    });
    ok(fired.length === 0, `${c.id}: the component invoked an undeclared event: ${fired.join(', ')}`);
  },
  // null
  'animated-background-orbit:3:extra-keys:AnimatedBackgroundOrbit': async (c, env) => {
    const before = localStorage.length;
    await driven(env, { color: '#12ab34', paused: true }, () => {});
    ok(localStorage.length === before, `${c.id}: the component wrote a persistence key it does not declare`);
  },
  // {"kind":"glyph","a":"effect"}
  'animated-background-orbit:geometry:glyph:effect': async (c, env) => {
    await driven(env, {}, (m) => {
      const e = effect(m);
      ok(e.parentElement === root(m), `${c.id}: the glyph is not drawn in its slot`);
      ok(e.getAttribute('width') === '100%' && e.getAttribute('height') === '100%', `${c.id}: the glyph does not fill its slot`);
      ok(e.getAttribute('preserveAspectRatio') === 'none', `${c.id}: the glyph does not fill without letterboxing`);
    });
  },
  // {"kind":"fill","a":"root"}
  'animated-background-orbit:geometry:fill': async (c, env) => {
    await driven(env, {}, (m) => {
      const r = root(m);
      const w = Math.max(1, r.clientWidth), h = Math.max(1, r.clientHeight);
      ok(effect(m).getAttribute('viewBox') === `0 0 ${w} ${h}`, `${c.id}: the viewBox ${effect(m).getAttribute('viewBox')} does not follow the measured box ${w}x${h}`);
      ok(effect(m).getAttribute('width') === '100%' && effect(m).getAttribute('height') === '100%', `${c.id}: the effect does not fill the root`);
      ok(r.style.width === '' && r.style.height === '', `${c.id}: the root is pinned to a fixed size instead of filling its container`);
    });
  },
  // {"kind":"containing-block","a":"root"}
  'animated-background-orbit:geometry:containing-block': async (c, env) => {
    await driven(env, {}, (m) => {
      ok(effect(m).closest('[data-part="root"]') === root(m), `${c.id}: the effect layer escapes its containing block`);
      ok(root(m).contains(effect(m)) && root(m).contains(part(m, 'content')), `${c.id}: the root does not contain its layers`);
      ok(effect(m).ownerDocument === root(m).ownerDocument, `${c.id}: the effect layer is portalled off the root`);
    });
  },
};
