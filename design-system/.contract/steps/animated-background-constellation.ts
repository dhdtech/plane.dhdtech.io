// Steps for animated-background-constellation: one per prose fact. Replace each `unfilled` with the check the fact states -- an unfilled step FAILS.
import type { Case, Env, Step } from '../runtime';

const ok = (cond: unknown, msg: string): void => { if (!cond) throw new Error(msg); };

/** The mounted host, run through `fn`, unmounted whatever happens. */
const withMount = async <T>(env: Env, args: Record<string, unknown>, fn: (host: HTMLElement) => T): Promise<T> => {
  const m = await env.mount(args);
  try { return fn(m.host); } finally { await m.unmount(); }
};

const part = (host: HTMLElement, name: string): HTMLElement[] =>
  Array.from(host.querySelectorAll<HTMLElement>(`[data-part="${name}"]`));

const one = (host: HTMLElement, name: string): HTMLElement => {
  const found = part(host, name);
  ok(found.length === 1, `${name}: the contract declares multiplicity "one" and the frame renders ${found.length}`);
  return found[0]!;
};

const root = (host: HTMLElement): HTMLElement => one(host, 'root');
/** The frame's scene, serialized: the effect layer's computed palette and geometry land here, whatever the CSS does. */
const scene = (host: HTMLElement): string => one(host, 'effect').innerHTML;
/** A mount-stable structural fingerprint of the effect -- element counts, never a generated id. */
const shape = (host: HTMLElement): string => {
  const effect = one(host, 'effect');
  return [effect.querySelectorAll('path').length, effect.querySelectorAll('stop').length, host.querySelectorAll('.ab-motion').length].join('/');
};
/** The platform's reduced-motion preference, stubbed for one mount. `setup.ts` stubs `matchMedia` as "no preference". */
const underReducedMotion = async (env: Env, args: Record<string, unknown>, fn: (host: HTMLElement) => void): Promise<void> => {
  const original = window.matchMedia;
  window.matchMedia = ((query: string) => ({
    matches: query.includes('prefers-reduced-motion'), media: query, onchange: null,
    addEventListener: () => {}, removeEventListener: () => {}, addListener: () => {}, removeListener: () => {},
    dispatchEvent: () => false,
  })) as unknown as typeof window.matchMedia;
  try { await withMount(env, args, fn); } finally { window.matchMedia = original; }
};

export const steps: Record<string, Step> = {
  // {"when":"color supplies a CSS color and colors has no usable entries","observe":"the effect uses this single-color palette; omitted color uses design tokens"}
  'animated-background-constellation:2:prop:color': async (_c: Case, env: Env) => {
    await withMount(env, { color: 'rgb(1, 2, 3)' }, (host) => {
      ok(scene(host).includes('rgb(1, 2, 3)'), 'color: the single css color is not painted into the effect');
    });
    await withMount(env, {}, (host) => {
      ok(scene(host).includes('var(--color-artwork-1'), 'color: an omitted color does not fall back to the design tokens');
    });
  },
  // {"when":"colors supplies a nonempty palette of CSS colors","observe":"the effect uses this palette in order, taking precedence over color; an empty palette falls back to color then tokens"}
  'animated-background-constellation:2:prop:colors': async (_c: Case, env: Env) => {
    await withMount(env, { color: 'rgb(1, 2, 3)', colors: ['rgb(10, 20, 30)', 'rgb(40, 50, 60)'] }, (host) => {
      const html = scene(host);
      ok(html.includes('rgb(10, 20, 30)') && html.includes('rgb(40, 50, 60)'), 'colors: the palette is not painted into the effect');
      ok(!html.includes('rgb(1, 2, 3)'), 'colors: the palette does not take precedence over color');
    });
    await withMount(env, { color: 'rgb(1, 2, 3)', colors: [] }, (host) => {
      ok(scene(host).includes('rgb(1, 2, 3)'), 'colors: an empty palette does not fall back to color');
    });
    await withMount(env, {}, (host) => {
      ok(scene(host).includes('var(--color-artwork-1'), 'colors: an empty palette with no color does not fall back to the design tokens');
    });
  },
  // {"when":"opacity changes","observe":"only the effect layer changes opacity; finite values clamp to 0..1 and nonfinite values use the default; content remains fully opaque"}
  'animated-background-constellation:2:prop:opacity': async (_c: Case, env: Env) => {
    const opacityOf = (host: HTMLElement): string => one(host, 'effect').getAttribute('style') ?? '';
    await withMount(env, { opacity: 0.5 }, (host) => ok(opacityOf(host).includes('opacity: 0.5'), 'opacity: a finite value is not painted on the effect layer'));
    await withMount(env, { opacity: 2 }, (host) => ok(opacityOf(host).includes('opacity: 1'), 'opacity: a value above 1 is not clamped'));
    await withMount(env, { opacity: -1 }, (host) => ok(opacityOf(host).includes('opacity: 0'), 'opacity: a value below 0 is not clamped'));
    await withMount(env, { opacity: NaN }, (host) => ok(opacityOf(host).includes('opacity: 1'), 'opacity: a nonfinite value does not use the default'));
    await withMount(env, { opacity: 0.5, children: 'kept' }, (host) => {
      const content = one(host, 'content');
      ok(!(content.getAttribute('style') ?? '').includes('opacity'), 'opacity: the content slot does not remain fully opaque');
      ok(content.textContent === 'kept', 'opacity: the content is not available');
    });
  },
  // {"when":"paused is true","observe":"animation stops at its current frame and resumes from that frame when false"}
  'animated-background-constellation:2:prop:paused': async (_c: Case, env: Env) => {
    await withMount(env, { paused: true }, (host) => {
      ok(root(host).getAttribute('data-state') === 'paused', 'paused: the pause has no carrier on the root');
      ok(one(host, 'effect').querySelectorAll('path').length > 0, 'paused: the current frame is not retained');
    });
    await withMount(env, { paused: false }, (host) => {
      ok(root(host).getAttribute('data-state') === 'running', 'paused=false: the animation does not resume');
    });
  },
  // {"element":"svg","multiplicity":"one"}
  'animated-background-constellation:2:part:effect': async (_c: Case, env: Env) => {
    await withMount(env, {}, (host) => {
      ok(one(host, 'effect').tagName.toLowerCase() === 'svg', 'effect: the part is not an <svg>');
    });
  },
  // {"element":"div","multiplicity":"one"}
  'animated-background-constellation:2:part:scrim': async (_c: Case, env: Env) => {
    await withMount(env, {}, (host) => {
      ok(one(host, 'scrim').tagName.toLowerCase() === 'div', 'scrim: the part is not a <div>');
    });
  },
  // {"element":"div","multiplicity":"one"}
  'animated-background-constellation:2:part:content': async (_c: Case, env: Env) => {
    await withMount(env, { children: 'slot-content' }, (host) => {
      const content = one(host, 'content');
      ok(content.tagName.toLowerCase() === 'div', 'content: the part is not a <div>');
      ok(content.textContent === 'slot-content', 'content: the part does not wrap the supplied content');
    });
  },
  // null
  'animated-background-constellation:2:state:running': async (_c: Case, env: Env) => {
    await withMount(env, {}, (host) => {
      const tokens = (root(host).getAttribute('data-state') ?? '').split(/\s+/).filter(Boolean);
      ok(tokens.includes('running'), 'running: the declared running state has no carrier at rest');
    });
  },
  // null
  'animated-background-constellation:2:state:paused': async (_c: Case, env: Env) => {
    await withMount(env, { paused: true }, (host) => {
      const tokens = (root(host).getAttribute('data-state') ?? '').split(/\s+/).filter(Boolean);
      ok(tokens.includes('paused'), 'paused: the declared paused state has no carrier while paused is true');
    });
  },
  // null
  'animated-background-constellation:2:state:static-frame': async (_c: Case, env: Env) => {
    await underReducedMotion(env, {}, (host) => {
      const tokens = (root(host).getAttribute('data-state') ?? '').split(/\s+/).filter(Boolean);
      ok(tokens.includes('static-frame'), 'static-frame: the declared static-frame state has no carrier under reduced motion');
    });
  },
  // "presentation -- the effect layer is aria-hidden and the content slot carries accessible content"
  'animated-background-constellation:2:a11y:role': async (_c: Case, env: Env) => {
    await withMount(env, { children: 'accessible' }, (host) => {
      ok(one(host, 'effect').getAttribute('aria-hidden') === 'true', 'a11y: the effect layer is not aria-hidden');
      ok(one(host, 'scrim').getAttribute('aria-hidden') === 'true', 'a11y: the scrim is not aria-hidden');
      const content = one(host, 'content');
      ok(content.getAttribute('aria-hidden') === null, 'a11y: the content slot is hidden from the accessibility tree');
      ok(content.textContent === 'accessible', 'a11y: the content slot carries no accessible content');
    });
  },
  // null
  'animated-background-constellation:2:motion:running': async (_c: Case, env: Env) => {
    await withMount(env, {}, (host) => {
      ok(root(host).getAttribute('data-state') === 'running', 'motion running: the frame is not running at rest');
      const animated = host.querySelectorAll('.ab-motion');
      ok(animated.length > 0, 'motion running: the frame carries no animated layer');
      ok(Array.from(animated).some((el) => (el.getAttribute('style') ?? '').includes('animation-name')), 'motion running: the animated layers carry no animation');
    });
  },
  // null
  'animated-background-constellation:2:motion:paused': async (_c: Case, env: Env) => {
    await withMount(env, { paused: true }, (host) => {
      ok(root(host).getAttribute('data-state') === 'paused', 'motion paused: the frame does not carry the paused state');
      ok(host.querySelectorAll('.ab-motion').length > 0, 'motion paused: the animated layers are removed instead of paused');
    });
  },
  // null
  'animated-background-constellation:2:motion:static-frame': async (_c: Case, env: Env) => {
    await underReducedMotion(env, {}, (host) => {
      ok(root(host).getAttribute('data-state') === 'static-frame', 'motion static-frame: the frame does not carry the static-frame state');
      ok(host.querySelectorAll('.ab-motion').length > 0, 'motion static-frame: the still drops its layers instead of freezing them');
    });
  },
  // "paints a composed non-blank still and stops; content remains available"
  'animated-background-constellation:2:motion:reducedMotion': async (_c: Case, env: Env) => {
    await underReducedMotion(env, { children: 'still-content' }, (host) => {
      ok(root(host).getAttribute('data-state') === 'static-frame', 'reducedMotion: the animation does not stop');
      const effect = one(host, 'effect');
      ok(effect.querySelectorAll('path').length > 0 && effect.querySelectorAll('stop').length > 0, 'reducedMotion: the still is blank');
      ok(one(host, 'content').textContent === 'still-content', 'reducedMotion: the content is not available');
    });
  },
  // {"minW":0,"minH":0}
  'animated-background-constellation:2:target:min': async (_c: Case, env: Env) => {
    await withMount(env, {}, (host) => {
      const r = root(host);
      ok(!r.style.minWidth && !r.style.minHeight, 'target: the frame imposes a non-zero minimum hit target');
      const box = r.getBoundingClientRect();
      ok(box.width >= 0 && box.height >= 0, 'target: the frame reports a negative target');
    });
  },
  // null
  'animated-background-constellation:3:extra-props:AnimatedBackgroundConstellation': async (_c: Case, env: Env) => {
    let baseline = '';
    await withMount(env, {}, (host) => { baseline = shape(host); });
    await withMount(env, { sparkle: true, children: 'x' }, (host) => {
      ok(shape(host) === baseline, 'extra-props: a prop outside the declared surface changes the rendered effect');
    });
  },
  // null
  'animated-background-constellation:3:extra-events:AnimatedBackgroundConstellation': async (_c: Case, env: Env) => {
    await withMount(env, {}, (host) => {
      const before = shape(host);
      const state = root(host).getAttribute('data-state');
      root(host).dispatchEvent(new MouseEvent('click', { bubbles: true }));
      ok(shape(host) === before && root(host).getAttribute('data-state') === state, 'extra-events: the frame reacts to a click outside the declared surface');
    });
  },
  // null
  'animated-background-constellation:3:extra-keys:AnimatedBackgroundConstellation': async (_c: Case, env: Env) => {
    await withMount(env, {}, (host) => {
      ok(root(host).getAttribute('tabindex') === null, 'extra-keys: the root is focusable with no declared key binding');
      const before = shape(host);
      const state = root(host).getAttribute('data-state');
      root(host).dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
      ok(shape(host) === before && root(host).getAttribute('data-state') === state, 'extra-keys: the frame reacts to a key outside the declared surface');
    });
  },
  // {"kind":"glyph","a":"effect"}
  'animated-background-constellation:geometry:glyph:effect': async (_c: Case, env: Env) => {
    await withMount(env, {}, (host) => {
      const glyph = one(host, 'effect');
      ok(glyph.getAttribute('width') === '100%' && glyph.getAttribute('height') === '100%', 'glyph: the effect glyph does not fill its slot');
      const slot = glyph.parentElement as HTMLElement | null;
      ok(slot !== null, 'glyph: the effect glyph has no slot');
      const gb = glyph.getBoundingClientRect();
      const sb = (slot as HTMLElement).getBoundingClientRect();
      ok(gb.width === sb.width && gb.height === sb.height, 'glyph: the glyph box does not equal its slot');
    });
  },
  // {"kind":"fill","a":"root"}
  'animated-background-constellation:geometry:fill': async (_c: Case, env: Env) => {
    await withMount(env, {}, (host) => {
      const r = root(host);
      ok(!r.style.width && !r.style.minWidth && !r.style.maxWidth, 'fill: the root imposes a fixed width where the contract declares fill');
      ok(r.getBoundingClientRect().width === host.getBoundingClientRect().width, 'fill: the root does not fill its container');
    });
  },
  // {"kind":"containing-block","a":"root"}
  'animated-background-constellation:geometry:containing-block': async (_c: Case, env: Env) => {
    await withMount(env, {}, (host) => {
      const r = root(host);
      ok(one(host, 'effect').parentElement === r && one(host, 'scrim').parentElement === r && one(host, 'content').parentElement === r,
        'containing-block: an out-of-flow layer is not contained by the root');
      ok(r.getBoundingClientRect().width === host.getBoundingClientRect().width, 'containing-block: the root collapses against its wrapper');
    });
  },
};
