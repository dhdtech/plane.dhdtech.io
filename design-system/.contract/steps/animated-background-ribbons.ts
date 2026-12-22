// Steps for animated-background-ribbons: one per prose fact. Each entry asserts the fact its own case states.
// The suite runs in jsdom, which lays nothing out -- a step therefore reads the frame's structure, its
// attributes and the inline style React writes, never a resolved pixel box.
import { act } from 'react';
import { type Env, type Mounted, type Step } from '../runtime';

const must = (cond: unknown, message: string): void => { if (!cond) throw new Error(message); };
const part = (host: HTMLElement, name: string): HTMLElement => {
  const el = host.querySelector(`[data-part="${name}"]`) as HTMLElement | null;
  must(el, `the frame renders no [data-part="${name}"]`);
  return el as HTMLElement;
};
const root = (m: Mounted): HTMLElement => part(m.host, 'root');
const states = (el: HTMLElement): Set<string> => new Set((el.getAttribute('data-state') ?? '').split(/\s+/).filter(Boolean));
const effectHtml = (m: Mounted): string => part(m.host, 'effect').outerHTML;
const paints = (m: Mounted): boolean => part(m.host, 'effect').querySelectorAll('path, rect, circle, ellipse, line, polygon, stop').length > 1;

/** A palette color compared by value, tolerating the whitespace a browser normalises around commas. */
const colorRe = (value: string): RegExp => new RegExp(value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/,\s*/g, '\\s*,\\s*'));
const hasColor = (html: string, value: string): boolean => colorRe(value).test(html);
const colorAt = (html: string, value: string): number => html.search(colorRe(value));

const withFrame = async <T>(env: Env, args: Record<string, unknown>, fn: (m: Mounted) => T | Promise<T>): Promise<T> => {
  const m = await env.mount(args);
  try { return await fn(m); } finally { await m.unmount(); }
};

/** The reduced-motion still is driven by `prefers-reduced-motion`, the only reach to `static-frame`. */
const withReducedMotion = async <T>(fn: () => Promise<T> | T): Promise<T> => {
  const w = window as typeof window & { matchMedia: (q: string) => MediaQueryList };
  const original = w.matchMedia;
  w.matchMedia = ((query: string) => (String(query).includes('prefers-reduced-motion')
    ? {
      matches: true, media: query, onchange: null,
      addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, dispatchEvent: () => false,
    }
    : original(query))) as typeof w.matchMedia;
  try { return await fn(); } finally { w.matchMedia = original; }
};

export const steps: Record<string, Step> = {
  // {"when":"color supplies a CSS color and colors has no usable entries","observe":"the effect uses this single-color palette; omitted color uses design tokens"}
  'animated-background-ribbons:2:prop:color': async (_c, env) => {
    await withFrame(env, { color: 'rgb(12,34,56)' }, (m) => {
      const html = effectHtml(m);
      must(hasColor(html, 'rgb(12,34,56)'), 'the effect does not paint the colour the color prop supplies');
      must(!html.includes('--color-artwork-1'), 'the design-token palette is used while color is supplied');
    });
    await withFrame(env, {}, (m) => {
      must(/var\(--color-artwork-1/.test(effectHtml(m)), 'an omitted color does not fall back to the design tokens');
    });
  },

  // {"when":"colors supplies a nonempty palette of CSS colors","observe":"the effect uses this palette in order, taking precedence over color; an empty palette falls back to color then tokens"}
  'animated-background-ribbons:2:prop:colors': async (_c, env) => {
    await withFrame(env, { color: 'rgb(9,9,9)', colors: ['rgb(101,102,103)', 'rgb(201,202,203)'] }, (m) => {
      const html = effectHtml(m);
      must(hasColor(html, 'rgb(101,102,103)') && hasColor(html, 'rgb(201,202,203)'), 'the effect does not paint the supplied palette');
      must(colorAt(html, 'rgb(101,102,103)') < colorAt(html, 'rgb(201,202,203)'), 'the palette is painted out of order');
      must(!hasColor(html, 'rgb(9,9,9)'), 'color is painted while a nonempty colors palette must take precedence');
    });
    await withFrame(env, { color: 'rgb(9,9,9)', colors: ['', '  '] }, (m) => {
      must(hasColor(effectHtml(m), 'rgb(9,9,9)'), 'an empty palette does not fall back to color');
    });
    await withFrame(env, { colors: [] }, (m) => {
      must(/var\(--color-artwork-1/.test(effectHtml(m)), 'an empty palette with no color does not fall back to the design tokens');
    });
  },

  // {"when":"opacity changes","observe":"only the effect layer changes opacity; finite values clamp to 0..1 and nonfinite values use the default; content remains fully opaque"}
  'animated-background-ribbons:2:prop:opacity': async (_c, env) => {
    const observed = async (opacity: number, want: string): Promise<void> => {
      await withFrame(env, { opacity, children: 'content' }, (m) => {
        const effect = part(m.host, 'effect');
        must(effect.style.opacity === want, `opacity ${String(opacity)} set the effect layer to "${effect.style.opacity}", not "${want}"`);
        const content = part(m.host, 'content');
        must(content.style.opacity === '', 'the content slot carries an opacity of its own; only the effect layer may change opacity');
        must(getComputedStyle(content).opacity === '1', 'the content is not fully opaque');
      });
    };
    await observed(0.5, '0.5');
    await observed(5, '1');
    await observed(-3, '0');
    await observed(Number.NaN, '1');
    await observed(Infinity, '1');
  },

  // {"when":"paused is true","observe":"animation stops at its current frame and resumes from that frame when false"}
  'animated-background-ribbons:2:prop:paused': async (_c, env) => {
    await withFrame(env, { paused: true }, (m) => {
      must(states(root(m)).has('paused'), 'paused=true does not put the frame in the paused state');
      must(paints(m), 'the paused frame paints nothing; a stopped frame keeps its current frame');
    });
    await withFrame(env, { paused: false }, (m) => {
      must(states(root(m)).has('running'), 'paused=false does not resume the frame from its current frame');
    });
  },

  // {"element":"svg","multiplicity":"one"}
  'animated-background-ribbons:2:part:effect': async (_c, env) => {
    await withFrame(env, {}, (m) => {
      const all = m.host.querySelectorAll('[data-part="effect"]');
      must(all.length === 1, `the frame renders ${all.length} [data-part="effect"] nodes, not one`);
      must((all[0] as Element).tagName.toLowerCase() === 'svg', 'the effect part is not the declared <svg>');
    });
  },

  // {"element":"div","multiplicity":"one"}
  'animated-background-ribbons:2:part:scrim': async (_c, env) => {
    await withFrame(env, {}, (m) => {
      const all = m.host.querySelectorAll('[data-part="scrim"]');
      must(all.length === 1, `the frame renders ${all.length} [data-part="scrim"] nodes, not one`);
      must((all[0] as Element).tagName.toLowerCase() === 'div', 'the scrim part is not the declared <div>');
    });
  },

  // {"element":"div","multiplicity":"one"}
  'animated-background-ribbons:2:part:content': async (_c, env) => {
    await withFrame(env, { children: 'foreground' }, (m) => {
      const all = m.host.querySelectorAll('[data-part="content"]');
      must(all.length === 1, `the frame renders ${all.length} [data-part="content"] nodes, not one`);
      must((all[0] as Element).tagName.toLowerCase() === 'div', 'the content part is not the declared <div>');
      must(((all[0] as HTMLElement).textContent ?? '').includes('foreground'), 'the content part does not wrap the children');
    });
  },

  // null
  'animated-background-ribbons:2:state:running': async (_c, env) => {
    await withFrame(env, env.args, (m) => {
      must(states(root(m)).has('running'), 'the resting frame does not carry the running state');
      must(paints(m), 'the running state renders no perceivable frame');
    });
  },

  // null
  'animated-background-ribbons:2:state:paused': async (_c, env) => {
    await withFrame(env, { paused: true }, (m) => {
      must(states(root(m)).has('paused'), 'the paused state is not reachable, or carries no data-state');
    });
  },

  // null
  'animated-background-ribbons:2:state:static-frame': async (_c, env) => {
    await withReducedMotion(() => withFrame(env, {}, (m) => {
      must(states(root(m)).has('static-frame'), 'reduced motion does not reach the static-frame state');
    }));
  },

  // "presentation -- the effect layer is aria-hidden and the content slot carries accessible content"
  'animated-background-ribbons:2:a11y:role': async (_c, env) => {
    await withFrame(env, { children: 'accessible copy' }, (m) => {
      must(part(m.host, 'effect').getAttribute('aria-hidden') === 'true', 'the effect layer is not aria-hidden');
      must(part(m.host, 'scrim').getAttribute('aria-hidden') === 'true', 'the scrim is not aria-hidden');
      const content = part(m.host, 'content');
      must(content.getAttribute('aria-hidden') === null, 'the content slot is aria-hidden; it must carry accessible content');
      must((content.textContent ?? '').includes('accessible copy'), 'the content slot does not carry the accessible content');
    });
  },

  // null
  'animated-background-ribbons:2:motion:running': async (_c, env) => {
    await withFrame(env, env.args, (m) => {
      must(states(root(m)).has('running'), 'the running motion state is not carried on the frame');
      must(m.host.querySelectorAll('.ab-motion').length > 0, 'the running frame carries no motion to run');
      must(/animation-name/.test(effectHtml(m)), 'the running effect carries no ambient animation');
    });
  },

  // null
  'animated-background-ribbons:2:motion:paused': async (_c, env) => {
    await withFrame(env, { paused: true }, (m) => {
      const frame = root(m);
      must(states(frame).has('paused'), 'the paused motion state is not carried on the frame');
      must(frame.className.includes('data-[state=paused]:[animation-play-state:paused]'), 'the paused frame carries no rule that stops its motion');
      must(m.host.querySelectorAll('.ab-motion').length > 0, 'the paused frame discarded its artwork; it must keep the current frame');
    });
  },

  // null
  'animated-background-ribbons:2:motion:static-frame': async (_c, env) => {
    await withReducedMotion(() => withFrame(env, {}, (m) => {
      const frame = root(m);
      must(states(frame).has('static-frame'), 'the static-frame motion state is not carried on the frame');
      must(frame.className.includes('data-[state=static-frame]:[animation-play-state:paused]'), 'the static frame carries no rule that stops its motion');
    }));
  },

  // "paints a composed non-blank still and stops; content remains available"
  'animated-background-ribbons:2:motion:reducedMotion': async (_c, env) => {
    await withReducedMotion(() => withFrame(env, { children: 'still available' }, (m) => {
      must(states(root(m)).has('static-frame'), 'reduced motion does not stop the frame at a still');
      must(paints(m), 'the reduced-motion still is blank; it must paint a composed still');
      must((part(m.host, 'content').textContent ?? '').includes('still available'), 'content is not available in the reduced-motion still');
    }));
  },

  // {"minW":0,"minH":0}
  'animated-background-ribbons:2:target:min': async (c, env) => {
    const { minW, minH } = c.fact as { minW: number; minH: number };
    must(minW === 0 && minH === 0, `the contract declares a ${minW}x${minH} target floor this step was written for 0x0`);
    await withFrame(env, {}, (m) => {
      const frame = root(m);
      const cs = getComputedStyle(frame);
      const positive = (v: string): boolean => v !== 'auto' && v !== 'none' && v !== '' && parseFloat(v) > 0;
      must(!positive(cs.minWidth) && !positive(cs.minHeight), `the frame enforces a ${cs.minWidth} x ${cs.minHeight} minimum the inert surface does not declare`);
      must(frame.style.minWidth === '' && frame.style.minHeight === '', 'the frame sets an inline minimum the contract does not declare');
    });
  },

  // null
  'animated-background-ribbons:3:extra-props:AnimatedBackgroundRibbons': async (_c, env) => {
    // The four declared props are the whole surface: each drives the frame, and the div's own
    // attributes (the contract's notes) pass through to the root, never an undeclared prop.
    await withFrame(env, { color: 'rgb(4,5,6)' }, (m) => {
      must(hasColor(effectHtml(m), 'rgb(4,5,6)'), 'the color prop does not drive the effect');
    });
    await withFrame(env, { colors: ['rgb(7,8,9)'] }, (m) => {
      must(hasColor(effectHtml(m), 'rgb(7,8,9)'), 'the colors prop does not drive the effect');
    });
    await withFrame(env, { opacity: 0.25 }, (m) => {
      must(part(m.host, 'effect').style.opacity === '0.25', 'the opacity prop does not drive the effect');
    });
    await withFrame(env, { paused: true }, (m) => {
      must(states(root(m)).has('paused'), 'the paused prop does not drive the frame');
    });
    await withFrame(env, { color: 'rgb(1,2,3)', colors: ['rgb(1,2,3)'], opacity: 1, paused: false }, (m) => {
      const names = new Set([...root(m).attributes].map((a) => a.name));
      for (const declared of ['color', 'colors', 'opacity', 'paused']) {
        must(!names.has(declared), `the declared prop "${declared}" leaks onto the frame as an attribute instead of being consumed`);
      }
    });
    const seen: { current: unknown } = { current: null };
    await withFrame(env, { id: 'ribbons-frame', className: 'custom', 'data-x': 'y', style: { marginTop: '3px' }, ref: (node: unknown) => { seen.current = node; } }, (m) => {
      const frame = root(m);
      must(frame.getAttribute('id') === 'ribbons-frame' && (frame.getAttribute('class') ?? '').includes('custom') && frame.getAttribute('data-x') === 'y', 'the standard div attributes are not forwarded to the root');
      must(seen.current === frame, 'the forwarded ref is not the root element');
    });
  },

  // null
  'animated-background-ribbons:3:extra-events:AnimatedBackgroundRibbons': async (_c, env) => {
    // events is empty: the frame owns no event. A standard click is the div's own and the declared state is untouched.
    let clicks = 0;
    await withFrame(env, { onClick: () => { clicks += 1; } }, async (m) => {
      await act(async () => { root(m).dispatchEvent(new MouseEvent('click', { bubbles: true })); });
      must(clicks === 1, 'a standard click is not forwarded to the root');
      must(states(root(m)).has('running'), 'an undeclared event moved the frame out of running');
    });
  },

  // null
  'animated-background-ribbons:3:extra-keys:AnimatedBackgroundRibbons': async (_c, env) => {
    // keys is empty: no key binding of the component's own, so a keydown leaves the declared state where it was.
    await withFrame(env, {}, async (m) => {
      await act(async () => {
        root(m).dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
        root(m).dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true }));
      });
      must(states(root(m)).has('running'), 'a keydown moved the frame while the component declares no keys');
    });
  },

  // {"kind":"glyph","a":"effect"}
  'animated-background-ribbons:geometry:glyph:effect': async (_c, env) => {
    await withFrame(env, {}, (m) => {
      const frame = root(m);
      const effect = part(m.host, 'effect');
      must(effect.parentElement === frame, 'the effect glyph is not drawn in the frame it belongs to');
      must(effect.tagName.toLowerCase() === 'svg', 'the effect part is not the declared glyph');
      must(effect.getAttribute('width') === '100%' && effect.getAttribute('height') === '100%', 'the glyph does not fill its slot');
      const vb = (effect.getAttribute('viewBox') ?? '').split(/\s+/).map(Number);
      must(vb.length === 4 && vb[2] > 0 && vb[3] > 0, 'the effect glyph is drawn in a degenerate 0x0 viewport');
      must(effect.querySelectorAll('path, rect, circle, ellipse').length > 1, 'the effect glyph draws no artwork');
    });
  },

  // {"kind":"fill","a":"root"}
  'animated-background-ribbons:geometry:fill': async (_c, env) => {
    await withFrame(env, {}, (m) => {
      const frame = root(m);
      must(frame.parentElement === m.host, 'the root is not the frame owner the suite mounts');
      must(frame.classList.contains('ab-svg-root'), 'the root does not carry the fill rule (width: 100% / min-height: 100%)');
      const effect = part(m.host, 'effect');
      must(effect.getAttribute('width') === '100%' && effect.getAttribute('height') === '100%', 'the effect does not fill the root');
    });
  },

  // {"kind":"containing-block","a":"root"}
  'animated-background-ribbons:geometry:containing-block': async (_c, env) => {
    await withFrame(env, {}, (m) => {
      const frame = root(m);
      must(frame.parentElement, 'the root resolves against no containing block');
      must(frame.classList.contains('ab-svg-root'), 'the root carries no rule establishing a containing block for its layers');
      for (const name of ['effect', 'scrim']) {
        must(part(m.host, name).parentElement === frame, `the ${name} layer is not drawn inside the root it anchors to`);
      }
      if (['fixed', 'absolute'].includes(getComputedStyle(frame).position)) {
        const box = (frame.parentElement as HTMLElement).getBoundingClientRect();
        must(box.width * box.height > 0, 'the pinned root resolves against a containing block with no extent');
      }
    });
  },
};
