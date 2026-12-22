// Steps for animated-background-topography: one per prose fact. Each entry asserts the fact its own case
// states, read off this component's contract. Every step mounts the shipped frame through `env.mount` and
// reads what it renders; nothing here imports the component or a helper the contract does not declare.
import { expect, vi } from 'vitest';
import type { Step } from '../runtime';

/** The one part of a given name -- a missing part is a fail, never an undefined read. */
const part = (host: HTMLElement, name: string): HTMLElement => {
  const found = host.querySelector(`[data-part="${name}"]`) as HTMLElement | null;
  if (!found) throw new Error(`no [data-part="${name}"] in the frame`);
  return found;
};

const countOf = (host: HTMLElement, selector: string): number => host.querySelectorAll(selector).length;

/** The two plain inks of the composition's ground gradient, in stop order -- the single/palette read. */
const groundInks = (host: HTMLElement): string[] =>
  Array.from(host.querySelector('radialGradient[id$="-ground"]')?.querySelectorAll('stop') ?? [])
    .map((s) => (s as SVGElement).style.stopColor);

/** Every non-gradient ink the artwork paints with -- what an undeclared palette entry would show up in. */
const plainInks = (host: HTMLElement): string[] =>
  Array.from(host.querySelectorAll('stop'))
    .map((s) => (s as SVGElement).style.stopColor)
    .filter((v) => v.length > 0 && !v.startsWith('color-mix'));

/** A minimum box read, where `auto`/absent means no minimum (0). */
const minPx = (value: string): number => {
  const n = parseFloat(value);
  return Number.isFinite(n) ? n : 0;
};

/**
 * The reduced-motion state is entered by the platform setting, not by an arg (`stateArgs.static-frame` is
 * `{}`): freeze `prefers-reduced-motion` to `reduce` before mount, exactly as the story's `motionPreference`
 * does, so the frame reaches `static-frame` deterministically.
 */
const underReducedMotion = async <T>(run: () => Promise<T>): Promise<T> => {
  const original = window.matchMedia;
  const win = window as unknown as { matchMedia: typeof window.matchMedia };
  win.matchMedia = ((query: string) => (query.includes('prefers-reduced-motion')
    ? ({ matches: true, media: query, onchange: null, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, dispatchEvent: () => false } as unknown as MediaQueryList)
    : original(query))) as typeof window.matchMedia;
  try {
    return await run();
  } finally {
    win.matchMedia = original;
  }
};

export const steps: Record<string, Step> = {
  // {"when":"color supplies a CSS color and colors has no usable entries","observe":"the effect uses this single-color palette; omitted color uses design tokens"}
  'animated-background-topography:2:prop:color': async (_c, env) => {
    const single = 'var(--probe-single)';
    const withColor = await env.mount({ color: single });
    try {
      const inks = groundInks(withColor.host);
      expect(inks[0], 'the supplied color is the palette').toBe(single);
      expect(inks[1], 'a one-entry palette repeats its single color').toBe(single);
      expect(new Set(plainInks(withColor.host)), 'the effect paints with this one color only').toEqual(new Set([single]));
    } finally { await withColor.unmount(); }

    const omitted = await env.mount({});
    try {
      expect(groundInks(omitted.host)[0], 'an omitted color falls back to the first design token').toBe('var(--color-artwork-1, currentColor)');
      expect(groundInks(omitted.host)[1], 'an omitted color falls back to the second design token').toBe('var(--color-artwork-2, currentColor)');
    } finally { await omitted.unmount(); }
  },

  // {"when":"colors supplies a nonempty palette of CSS colors","observe":"the effect uses this palette in order, taking precedence over color; an empty palette falls back to color then tokens"}
  'animated-background-topography:2:prop:colors': async (_c, env) => {
    const a = 'var(--probe-a)', b = 'var(--probe-b)', c = 'var(--probe-c)';
    const palette = await env.mount({ colors: [a, b, c], color: 'var(--probe-overridden)' });
    try {
      const inks = groundInks(palette.host);
      expect(inks[0], 'the palette is used in declared order').toBe(a);
      expect(inks[1], 'the palette is used in declared order').toBe(b);
      expect(new Set(plainInks(palette.host)), 'every palette entry is painted, still in order').toEqual(new Set([a, b, c]));
      expect(palette.host.innerHTML, 'a nonempty palette takes precedence over color').not.toContain('var(--probe-overridden)');
    } finally { await palette.unmount(); }

    const empty = await env.mount({ colors: [''], color: 'var(--probe-single)' });
    try {
      expect(groundInks(empty.host)[0], 'an empty palette falls back to color').toBe('var(--probe-single)');
    } finally { await empty.unmount(); }

    const noColor = await env.mount({ colors: [] });
    try {
      expect(groundInks(noColor.host)[0], 'an empty palette with no color falls back to tokens').toBe('var(--color-artwork-1, currentColor)');
    } finally { await noColor.unmount(); }
  },

  // {"when":"opacity changes","observe":"only the effect layer changes opacity; finite values clamp to 0..1 and nonfinite values use the default; content remains fully opaque"}
  'animated-background-topography:2:prop:opacity': async (_c, env) => {
    const effectOpacityAt = async (opacity: number): Promise<number> => {
      const m = await env.mount({ opacity, children: 'Foreground' });
      try {
        const effect = part(m.host, 'effect');
        expect(part(m.host, 'content').style.opacity, 'only the effect layer changes opacity').toBe('');
        expect(part(m.host, 'root').style.opacity, 'only the effect layer changes opacity').toBe('');
        return Number(effect.style.opacity);
      } finally { await m.unmount(); }
    };
    expect(await effectOpacityAt(0.3), 'a finite opacity is applied to the effect').toBeCloseTo(0.3);
    expect(await effectOpacityAt(1.5), 'a value above 1 clamps to 1').toBe(1);
    expect(await effectOpacityAt(-1), 'a value below 0 clamps to 0').toBe(0);
    expect(await effectOpacityAt(NaN), 'a nonfinite opacity uses the default').toBe(1);
    expect(await effectOpacityAt(Infinity), 'a nonfinite opacity uses the default').toBe(1);
  },

  // {"when":"paused is true","observe":"animation stops at its current frame and resumes from that frame when false"}
  'animated-background-topography:2:prop:paused': async (_c, env) => {
    const running = await env.mount({ paused: false });
    try {
      expect(part(running.host, 'root').getAttribute('data-state'), 'paused false resumes the running state').toBe('running');
    } finally { await running.unmount(); }

    const paused = await env.mount({ paused: true });
    try {
      expect(part(paused.host, 'root').getAttribute('data-state'), 'paused true carries the paused state').toBe('paused');
      expect(countOf(paused.host, '.ab-motion'), 'the frame it stops on is composed').toBeGreaterThan(0);
      expect(countOf(paused.host, 'path, circle, rect, ellipse'), 'the frame it stops on is painted').toBeGreaterThan(0);
    } finally { await paused.unmount(); }
  },

  // {"element":"svg","multiplicity":"one"}
  'animated-background-topography:2:part:effect': async (_c, env) => {
    const m = await env.mount({});
    try {
      expect(m.host.querySelectorAll('[data-part="effect"]').length, 'exactly one effect part').toBe(1);
      expect(part(m.host, 'effect').tagName.toLowerCase(), 'the effect is an svg').toBe('svg');
      expect(countOf(m.host, '[data-part="effect"] path, [data-part="effect"] circle, [data-part="effect"] rect, [data-part="effect"] ellipse'), 'the effect svg is drawn').toBeGreaterThan(0);
    } finally { await m.unmount(); }
  },

  // {"element":"div","multiplicity":"one"}
  'animated-background-topography:2:part:content': async (_c, env) => {
    const m = await env.mount({ children: 'Foreground content' });
    try {
      expect(m.host.querySelectorAll('[data-part="content"]').length, 'exactly one content part').toBe(1);
      const content = part(m.host, 'content');
      expect(content.tagName.toLowerCase(), 'the content slot is a div').toBe('div');
      expect(content.textContent, 'the content slot wraps the children').toBe('Foreground content');
    } finally { await m.unmount(); }
  },

  // {"element":"div","multiplicity":"one"}
  'animated-background-topography:2:part:scrim': async (_c, env) => {
    const m = await env.mount({});
    try {
      expect(m.host.querySelectorAll('[data-part="scrim"]').length, 'exactly one scrim part').toBe(1);
      expect(part(m.host, 'scrim').tagName.toLowerCase(), 'the scrim is a div').toBe('div');
    } finally { await m.unmount(); }
  },

  // null
  'animated-background-topography:2:state:running': async (_c, env) => {
    const m = await env.mount({});
    try {
      expect(part(m.host, 'root').getAttribute('data-state'), 'the resting frame is running').toBe('running');
      expect(countOf(m.host, '.ab-motion'), 'a running frame carries motion').toBeGreaterThan(0);
    } finally { await m.unmount(); }
  },

  // null
  'animated-background-topography:2:state:paused': async (_c, env) => {
    const m = await env.mount({ paused: true });
    try {
      expect(part(m.host, 'root').getAttribute('data-state'), 'paused is reachable and carried').toBe('paused');
      expect(countOf(m.host, 'path, circle, rect, ellipse'), 'a paused frame is still the complete artwork').toBeGreaterThan(0);
    } finally { await m.unmount(); }
  },

  // null
  'animated-background-topography:2:state:static-frame': async (_c, env) => {
    await underReducedMotion(async () => {
      const m = await env.mount(env.args);
      try {
        expect(part(m.host, 'root').getAttribute('data-state'), 'reduced motion renders its declared state').toBe('static-frame');
        expect(countOf(m.host, '.ab-motion'), 'a static frame is still composed').toBeGreaterThan(0);
      } finally { await m.unmount(); }
    });
  },

  // "presentation -- the effect layer is aria-hidden and the content slot carries accessible content"
  'animated-background-topography:2:a11y:role': async (_c, env) => {
    const m = await env.mount({ children: 'Accessible content' });
    try {
      expect(part(m.host, 'effect').getAttribute('aria-hidden'), 'the effect layer is aria-hidden').toBe('true');
      expect(part(m.host, 'scrim').getAttribute('aria-hidden'), 'the scrim layer is aria-hidden').toBe('true');
      const content = part(m.host, 'content');
      expect(content.getAttribute('aria-hidden'), 'the content slot is not hidden').not.toBe('true');
      expect(content.textContent, 'the content slot carries the accessible content').toBe('Accessible content');
      expect(part(m.host, 'root').getAttribute('role'), 'the frame is presentational, not an image').not.toBe('img');
    } finally { await m.unmount(); }
  },

  // null
  'animated-background-topography:2:motion:running': async (_c, env) => {
    const m = await env.mount({});
    try {
      expect(part(m.host, 'root').getAttribute('data-state'), 'the running state is carried').toBe('running');
      const names = Array.from(m.host.querySelectorAll('.ab-motion')).map((e) => (e as SVGElement).style.animationName);
      expect(names.length, 'the running frame animates').toBeGreaterThan(0);
      expect(names.every((n) => n.length > 0), 'every motion layer carries an animation').toBe(true);
    } finally { await m.unmount(); }
  },

  // null
  'animated-background-topography:2:motion:paused': async (_c, env) => {
    const m = await env.mount({ paused: true });
    try {
      expect(part(m.host, 'root').getAttribute('data-state'), 'the paused state is carried').toBe('paused');
      const names = Array.from(m.host.querySelectorAll('.ab-motion')).map((e) => (e as SVGElement).style.animationName);
      expect(names.length, 'the paused frame keeps its motion layers to freeze').toBeGreaterThan(0);
    } finally { await m.unmount(); }
  },

  // null
  'animated-background-topography:2:motion:static-frame': async (_c, env) => {
    await underReducedMotion(async () => {
      const m = await env.mount(env.args);
      try {
        expect(part(m.host, 'root').getAttribute('data-state'), 'the static-frame state is carried').toBe('static-frame');
        expect(countOf(m.host, '.ab-motion'), 'the static frame keeps its artwork layers').toBeGreaterThan(0);
        expect(countOf(m.host, 'path, circle, rect, ellipse'), 'the static frame is painted, never blank').toBeGreaterThan(0);
      } finally { await m.unmount(); }
    });
  },

  // "paints a composed non-blank still and stops; content remains available"
  'animated-background-topography:2:motion:reducedMotion': async (_c, env) => {
    await underReducedMotion(async () => {
      const m = await env.mount({ children: 'Still holds the content' });
      try {
        expect(part(m.host, 'root').getAttribute('data-state'), 'reduced motion paints the static frame').toBe('static-frame');
        expect(countOf(m.host, 'path, circle, rect, ellipse'), 'the still is composed and non-blank').toBeGreaterThan(1);
        expect(part(m.host, 'content').textContent, 'content remains available').toBe('Still holds the content');
      } finally { await m.unmount(); }
    });
  },

  // {"minW":0,"minH":0}
  'animated-background-topography:2:target:min': async (c, env) => {
    const { minW, minH } = c.fact as { minW: number; minH: number };
    expect(minW, 'the declared minimum width').toBe(0);
    expect(minH, 'the declared minimum height').toBe(0);
    const m = await env.mount(env.args);
    try {
      const frame = getComputedStyle(part(m.host, 'root'));
      expect(minPx(frame.minWidth), 'the frame imposes no minimum wider than declared').toBeLessThanOrEqual(minW);
      expect(minPx(frame.minHeight), 'the frame imposes no minimum taller than declared').toBeLessThanOrEqual(minH);
    } finally { await m.unmount(); }
  },

  // null
  'animated-background-topography:3:extra-props:AnimatedBackgroundTopography': async (_c, env) => {
    const baseline = await env.mount({});
    let base: { inks: string[]; drawn: number; motion: number };
    try {
      base = { inks: plainInks(baseline.host), drawn: countOf(baseline.host, 'path, circle, rect, ellipse'), motion: countOf(baseline.host, '.ab-motion') };
    } finally { await baseline.unmount(); }
    const extra = await env.mount({ variant: 'ghost', size: 'lg', tone: 'brand' });
    try {
      expect(plainInks(extra.host), 'an undeclared prop paints no differently').toEqual(base.inks);
      expect(countOf(extra.host, 'path, circle, rect, ellipse'), 'an undeclared prop draws no differently').toBe(base.drawn);
      expect(countOf(extra.host, '.ab-motion'), 'an undeclared prop animates no differently').toBe(base.motion);
    } finally { await extra.unmount(); }
  },

  // null
  'animated-background-topography:3:extra-events:AnimatedBackgroundTopography': async (_c, env) => {
    const fired: string[] = [];
    const record = (name: string) => () => { fired.push(name); };
    const handlers = { onClick: record('click'), onLoad: record('load'), onError: record('error'), onChange: record('change'), onInput: record('input'), onFocus: record('focus') };
    const atRest = await env.mount({ ...handlers });
    try {
      expect(fired, 'the component declares no events, so mounting invokes none').toEqual([]);
    } finally { await atRest.unmount(); }
    const driven = await env.mount({ ...handlers, paused: true });
    try {
      expect(fired, 'changing the frame state invokes no callback').toEqual([]);
    } finally { await driven.unmount(); }
  },

  // null
  'animated-background-topography:3:extra-keys:AnimatedBackgroundTopography': async (_c, env) => {
    const setItem = vi.spyOn(Storage.prototype, 'setItem');
    const removeItem = vi.spyOn(Storage.prototype, 'removeItem');
    try {
      const atRest = await env.mount(env.args);
      try { /* mounting writes nothing */ } finally { await atRest.unmount(); }
      const driven = await env.mount({ paused: true });
      try { /* a state change writes nothing */ } finally { await driven.unmount(); }
      expect(setItem, 'the component declares no persisted key and writes none').not.toHaveBeenCalled();
      expect(removeItem, 'the component declares no persisted key and removes none').not.toHaveBeenCalled();
    } finally {
      setItem.mockRestore();
      removeItem.mockRestore();
    }
  },

  // {"kind":"glyph","a":"effect"}
  'animated-background-topography:geometry:glyph:effect': async (_c, env) => {
    const m = await env.mount({});
    try {
      const effect = part(m.host, 'effect');
      expect(effect.tagName.toLowerCase(), 'the effect slot holds a glyph').toBe('svg');
      expect(countOf(m.host, '[data-part="effect"] path, [data-part="effect"] circle, [data-part="effect"] rect, [data-part="effect"] ellipse'), 'the glyph is drawn, not an empty slot').toBeGreaterThan(0);
    } finally { await m.unmount(); }
  },

  // {"kind":"fill","a":"root"}
  'animated-background-topography:geometry:fill': async (_c, env) => {
    const m = await env.mount({});
    try {
      const effect = part(m.host, 'effect') as unknown as SVGElement;
      expect(effect.getAttribute('width'), 'the artwork fills the width it is given').toBe('100%');
      expect(effect.getAttribute('height'), 'the artwork fills the height it is given').toBe('100%');
      expect(effect.getAttribute('preserveAspectRatio'), 'the artwork stretches to the exact box').toBe('none');
      expect(effect.parentElement, 'the artwork fills its root').toBe(part(m.host, 'root'));
    } finally { await m.unmount(); }
  },

  // {"kind":"containing-block","a":"root"}
  'animated-background-topography:geometry:containing-block': async (_c, env) => {
    const m = await env.mount({});
    try {
      const root = part(m.host, 'root');
      expect(root.classList.contains('ab-svg-root'), 'the root carries the rule that makes it a containing block').toBe(true);
      expect(part(m.host, 'effect').parentElement, 'the pinned effect resolves against the root').toBe(root);
      expect(part(m.host, 'scrim').parentElement, 'the pinned scrim resolves against the root').toBe(root);
      expect(part(m.host, 'content').parentElement, 'the content resolves against the root').toBe(root);
    } finally { await m.unmount(); }
  },
};
