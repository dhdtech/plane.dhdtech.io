// Steps for animated-background-prism: one per prose fact. Replace each `unfilled` with the check the fact states -- an unfilled step FAILS.
import { type Step, type Env, type Mounted } from '../runtime';

const part = (host: HTMLElement, name: string): HTMLElement => {
  const el = host.querySelector(`[data-part="${name}"]`) as HTMLElement | null;
  if (!el) throw new Error(`the ${name} part is not rendered`);
  return el;
};
const rootState = (host: HTMLElement): string => part(host, 'root').getAttribute('data-state') ?? '';
const hasToken = (host: HTMLElement, token: string): boolean => rootState(host).split(/\s+/).includes(token);
const styleOf = (host: HTMLElement, name: string): string => part(host, name).getAttribute('style') ?? '';

/** A frame mounted for the duration of `fn`, always unmounted -- a leaked host would satisfy a later case. */
const withFrame = async <T>(env: Env, args: Record<string, unknown>, fn: (m: Mounted) => T | Promise<T>): Promise<T> => {
  const m = await env.mount(args);
  try { return await fn(m); } finally { await m.unmount(); }
};

/** Mount under `prefers-reduced-motion: reduce`, restoring the media query the setup stub installed. */
const withReducedMotion = async <T>(fn: () => Promise<T>): Promise<T> => {
  const win = window as unknown as { matchMedia: typeof window.matchMedia };
  const original = win.matchMedia;
  win.matchMedia = ((query: string) => ({ matches: true, media: query, onchange: null, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, dispatchEvent: () => false })) as unknown as typeof window.matchMedia;
  try { return await fn(); } finally { win.matchMedia = original; }
};

const effectHtml = (host: HTMLElement): string => part(host, 'effect').outerHTML;
const containsColor = (html: string, value: string): boolean =>
  new RegExp(value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/,\s*/g, '\\s*,\\s*')).test(html);

export const steps: Record<string, Step> = {
  // {"when":"color supplies a CSS color and colors has no usable entries","observe":"the effect uses this single-color palette; omitted color uses design tokens"}
  'animated-background-prism:2:prop:color': async (c, env) => {
    await withFrame(env, { color: 'rgb(1,2,3)' }, (m) => {
      const html = effectHtml(m.host);
      if (!containsColor(html, 'rgb(1,2,3)')) throw new Error(`${c.id}: the supplied color is not the effect palette`);
      if (html.includes('var(--color-artwork-1')) throw new Error(`${c.id}: the design-token palette is used while color is supplied`);
    });
    await withFrame(env, {}, (m) => {
      if (!effectHtml(m.host).includes('var(--color-artwork-1')) throw new Error(`${c.id}: an omitted color does not fall back to design tokens`);
    });
  },
  // {"when":"colors supplies a nonempty palette of CSS colors","observe":"the effect uses this palette in order, taking precedence over color; an empty palette falls back to color then tokens"}
  'animated-background-prism:2:prop:colors': async (c, env) => {
    await withFrame(env, { colors: ['markerz', 'markery'], color: 'rgb(1,2,3)' }, (m) => {
      const html = effectHtml(m.host);
      if (!html.includes('markerz') || !html.includes('markery')) throw new Error(`${c.id}: the supplied palette is not used`);
      if (containsColor(html, 'rgb(1,2,3)')) throw new Error(`${c.id}: color leaks in while a nonempty colors palette takes precedence`);
    });
    await withFrame(env, { colors: [], color: 'rgb(9,9,9)' }, (m) => {
      if (!containsColor(effectHtml(m.host), 'rgb(9,9,9)')) throw new Error(`${c.id}: an empty palette does not fall back to color`);
    });
  },
  // {"when":"opacity changes","observe":"only the effect layer changes opacity; finite values clamp to 0..1 and nonfinite values use the default; content remains fully opaque"}
  'animated-background-prism:2:prop:opacity': async (c, env) => {
    const cases: [number, string][] = [[0.5, '0.5'], [5, '1'], [-2, '0'], [Number.NaN, '1']];
    for (const [value, want] of cases) {
      await withFrame(env, { opacity: value, children: 'content' }, (m) => {
        const eff = part(m.host, 'effect');
        const got = getComputedStyle(eff).opacity;
        if (got !== want) throw new Error(`${c.id}: opacity ${String(value)} rendered ${got}, want ${want}`);
        if (styleOf(m.host, 'content').includes('opacity') || getComputedStyle(part(m.host, 'content')).opacity !== '1') {
          throw new Error(`${c.id}: the content slot is faded with the effect`);
        }
      });
    }
  },
  // {"when":"paused is true","observe":"animation stops at its current frame and resumes from that frame when false"}
  'animated-background-prism:2:prop:paused': async (c, env) => {
    await withFrame(env, { paused: true }, (m) => {
      if (!hasToken(m.host, 'paused')) throw new Error(`${c.id}: paused=true does not carry the paused state`);
      if (part(m.host, 'effect').querySelectorAll('path,rect,circle').length === 0) throw new Error(`${c.id}: the effect holds no frame while paused`);
    });
    await withFrame(env, { paused: false }, (m) => {
      if (!hasToken(m.host, 'running')) throw new Error(`${c.id}: paused=false does not resume the running state`);
    });
  },
  // {"element":"svg","multiplicity":"one"}
  'animated-background-prism:2:part:effect': async (c, env) => {
    await withFrame(env, {}, (m) => {
      const found = m.host.querySelectorAll('[data-part="effect"]');
      if (found.length !== 1) throw new Error(`${c.id}: ${found.length} effect parts, want one`);
      if (found[0].tagName.toLowerCase() !== 'svg') throw new Error(`${c.id}: the effect part is <${found[0].tagName.toLowerCase()}>, not <svg>`);
    });
  },
  // {"element":"div","multiplicity":"one"}
  'animated-background-prism:2:part:scrim': async (c, env) => {
    await withFrame(env, {}, (m) => {
      const found = m.host.querySelectorAll('[data-part="scrim"]');
      if (found.length !== 1) throw new Error(`${c.id}: ${found.length} scrim parts, want one`);
      if (found[0].tagName.toLowerCase() !== 'div') throw new Error(`${c.id}: the scrim part is <${found[0].tagName.toLowerCase()}>, not <div>`);
    });
  },
  // {"element":"div","multiplicity":"one"}
  'animated-background-prism:2:part:content': async (c, env) => {
    await withFrame(env, { children: 'foreground' }, (m) => {
      const found = m.host.querySelectorAll('[data-part="content"]');
      if (found.length !== 1) throw new Error(`${c.id}: ${found.length} content parts, want one`);
      if (found[0].tagName.toLowerCase() !== 'div') throw new Error(`${c.id}: the content part is <${found[0].tagName.toLowerCase()}>, not <div>`);
      if (!found[0].textContent?.includes('foreground')) throw new Error(`${c.id}: the content part does not wrap the children`);
    });
  },
  // null
  'animated-background-prism:2:state:running': async (c, env) => {
    await withFrame(env, env.args, (m) => {
      if (!hasToken(m.host, 'running')) throw new Error(`${c.id}: the resting frame does not carry the running state`);
    });
  },
  // null
  'animated-background-prism:2:state:paused': async (c, env) => {
    await withFrame(env, { paused: true }, (m) => {
      if (!hasToken(m.host, 'paused')) throw new Error(`${c.id}: paused=true does not carry the paused state`);
    });
  },
  // null
  'animated-background-prism:2:state:static-frame': async (c, env) => {
    await withReducedMotion(async () => {
      await withFrame(env, {}, (m) => {
        if (!hasToken(m.host, 'static-frame')) throw new Error(`${c.id}: prefers-reduced-motion does not carry the static-frame state`);
      });
    });
  },
  // "presentation -- the effect layer is aria-hidden and the content slot carries accessible content"
  'animated-background-prism:2:a11y:role': async (c, env) => {
    await withFrame(env, { children: 'Accessible content' }, (m) => {
      for (const name of ['effect', 'scrim']) {
        if (part(m.host, name).getAttribute('aria-hidden') !== 'true') throw new Error(`${c.id}: the ${name} layer is not aria-hidden`);
      }
      const effectRole = part(m.host, 'effect').getAttribute('role');
      if (effectRole && effectRole !== 'presentation') throw new Error(`${c.id}: the effect layer exposes the role "${effectRole}"`);
      if (!part(m.host, 'content').textContent?.includes('Accessible content')) throw new Error(`${c.id}: the content slot carries no accessible content`);
    });
  },
  // null
  'animated-background-prism:2:motion:running': async (c, env) => {
    await withFrame(env, env.args, (m) => {
      if (!hasToken(m.host, 'running')) throw new Error(`${c.id}: the running frame carries no running state`);
      if (!/animation-name/.test(effectHtml(m.host))) throw new Error(`${c.id}: the running effect carries no ambient animation`);
    });
  },
  // null
  'animated-background-prism:2:motion:paused': async (c, env) => {
    await withFrame(env, { paused: true }, (m) => {
      if (!hasToken(m.host, 'paused')) throw new Error(`${c.id}: the paused frame carries no paused state`);
      if (!/animation-name/.test(effectHtml(m.host))) throw new Error(`${c.id}: the paused effect holds no frame`);
    });
  },
  // null
  'animated-background-prism:2:motion:static-frame': async (c, env) => {
    await withReducedMotion(async () => {
      await withFrame(env, {}, (m) => {
        if (!hasToken(m.host, 'static-frame')) throw new Error(`${c.id}: the reduced-motion frame carries no static-frame state`);
        if (part(m.host, 'effect').querySelectorAll('path,rect,circle').length === 0) throw new Error(`${c.id}: the static frame is blank`);
      });
    });
  },
  // "paints a composed non-blank still and stops; content remains available"
  'animated-background-prism:2:motion:reducedMotion': async (c, env) => {
    await withReducedMotion(async () => {
      await withFrame(env, { children: 'still content' }, (m) => {
        if (!hasToken(m.host, 'static-frame')) throw new Error(`${c.id}: prefers-reduced-motion does not stop the animation`);
        if (part(m.host, 'effect').querySelectorAll('path,rect,circle,line,polygon').length === 0) throw new Error(`${c.id}: the reduced-motion still is blank`);
        if (!part(m.host, 'content').textContent?.includes('still content')) throw new Error(`${c.id}: content is unavailable under reduced motion`);
      });
    });
  },
  // {"minW":0,"minH":0}
  'animated-background-prism:2:target:min': async (c, env) => {
    await withFrame(env, {}, (m) => {
      const root = part(m.host, 'root');
      const cs = getComputedStyle(root);
      const positive = (v: string) => v !== 'auto' && v !== 'none' && v !== '' && parseFloat(v) > 0;
      if (positive(cs.minWidth) || positive(cs.minHeight)) throw new Error(`${c.id}: the frame enforces a minimum of ${cs.minWidth} x ${cs.minHeight}, not 0 x 0`);
    });
  },
  // null
  'animated-background-prism:3:extra-props:AnimatedBackgroundPrism': async (c, env) => {
    // The four declared props are the whole surface: each one is real, and the div's own attributes pass through.
    await withFrame(env, { color: 'rgb(4,5,6)' }, (m) => {
      if (!containsColor(effectHtml(m.host), 'rgb(4,5,6)')) throw new Error(`${c.id}: the color prop does not drive the effect`);
    });
    await withFrame(env, { colors: ['markerz'] }, (m) => {
      if (!effectHtml(m.host).includes('markerz')) throw new Error(`${c.id}: the colors prop does not drive the effect`);
    });
    await withFrame(env, { opacity: 0.25 }, (m) => {
      if (getComputedStyle(part(m.host, 'effect')).opacity !== '0.25') throw new Error(`${c.id}: the opacity prop does not drive the effect`);
    });
    await withFrame(env, { paused: true }, (m) => {
      if (!hasToken(m.host, 'paused')) throw new Error(`${c.id}: the paused prop does not drive the frame`);
    });
    const seen: { current: unknown } = { current: null };
    await withFrame(env, { id: 'prism-frame', className: 'custom', 'data-x': 'y', style: { marginTop: '3px' }, ref: (node: unknown) => { seen.current = node; } }, (m) => {
      const root = part(m.host, 'root');
      if (root.getAttribute('id') !== 'prism-frame' || !root.getAttribute('class')?.includes('custom') || root.getAttribute('data-x') !== 'y') {
        throw new Error(`${c.id}: the standard div attributes are not forwarded to the root`);
      }
      if (seen.current !== root) throw new Error(`${c.id}: the forwarded ref is not the root element`);
    });
  },
  // null
  'animated-background-prism:3:extra-events:AnimatedBackgroundPrism': async (c, env) => {
    // events is empty: the frame owns no event. A standard click is the div's own, and the declared state is untouched.
    let clicks = 0;
    await withFrame(env, { onClick: () => { clicks += 1; } }, (m) => {
      part(m.host, 'root').dispatchEvent(new MouseEvent('click', { bubbles: true }));
      if (clicks !== 1) throw new Error(`${c.id}: a standard click is not forwarded to the root`);
      if (!hasToken(m.host, 'running')) throw new Error(`${c.id}: an undeclared event moved the frame out of running`);
    });
  },
  // null
  'animated-background-prism:3:extra-keys:AnimatedBackgroundPrism': async (c, env) => {
    // keys is empty: no key binding of the component's own, so a keydown leaves the declared state where it was.
    await withFrame(env, {}, (m) => {
      const root = part(m.host, 'root');
      root.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
      root.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true }));
      if (!hasToken(m.host, 'running')) throw new Error(`${c.id}: a keydown moved the frame while the component declares no keys`);
    });
  },
  // {"kind":"glyph","a":"effect"}
  'animated-background-prism:geometry:glyph:effect': async (c, env) => {
    await withFrame(env, {}, (m) => {
      const effect = part(m.host, 'effect');
      const root = part(m.host, 'root');
      if (effect.tagName.toLowerCase() !== 'svg') throw new Error(`${c.id}: the effect part is not the glyph`);
      if (effect.parentElement !== root) throw new Error(`${c.id}: the glyph is not drawn in the root slot`);
      if (effect.getAttribute('width') !== '100%' || effect.getAttribute('height') !== '100%') throw new Error(`${c.id}: the glyph does not fill its slot`);
      if (effect.childNodes.length === 0) throw new Error(`${c.id}: the glyph draws nothing`);
    });
  },
  // {"kind":"fill","a":"root"}
  'animated-background-prism:geometry:fill': async (c, env) => {
    await withFrame(env, {}, (m) => {
      const root = part(m.host, 'root');
      if (root.parentElement !== m.host) throw new Error(`${c.id}: the root is not the frame's own child`);
      const given = m.host.clientWidth;
      if (Math.abs(given - root.getBoundingClientRect().width) > 2) throw new Error(`${c.id}: the root does not fill the room it is given`);
      const effect = part(m.host, 'effect');
      if (effect.getAttribute('width') !== '100%' || effect.getAttribute('height') !== '100%') throw new Error(`${c.id}: the effect does not fill the root`);
    });
  },
  // {"kind":"containing-block","a":"root"}
  'animated-background-prism:geometry:containing-block': async (c, env) => {
    await withFrame(env, {}, (m) => {
      const root = part(m.host, 'root');
      const parent = root.parentElement as HTMLElement | null;
      if (!parent) throw new Error(`${c.id}: the root resolves against no containing block`);
      if (['fixed', 'absolute'].includes(getComputedStyle(root).position)) {
        const box = parent.getBoundingClientRect();
        if (box.width * box.height <= 0) throw new Error(`${c.id}: the pinned root's containing block has no extent`);
      }
    });
  },
};
