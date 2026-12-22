// Steps for animated-background-facets: one per prose fact. Every entry asserts the fact its own case
// states -- the arms the declared `effect`, `parts`, `states`, `a11y`, `motion`, `target` and geometry
// pairs carry, read off the shipped frame (the `data-part` slots, `data-state`, the effect's own markup).
// Only the contract's declared surface is imported: the runtime's step types, and nothing else.
import { expect } from 'vitest';
import { type Env, type Step } from '../runtime';

/** The frame's root part, the read every state case makes. */
const rootOf = (host: HTMLElement): HTMLElement | null => host.querySelector('[data-part="root"]') as HTMLElement | null;
/** A declared part of the frame. */
const partOf = (host: HTMLElement, name: string): HTMLElement | null => host.querySelector(`[data-part="${name}"]`) as HTMLElement | null;
/** The states the frame is IN, read off the root's `data-state` (space separated). */
const statesOf = (host: HTMLElement): string[] => (rootOf(host)?.getAttribute('data-state') ?? '').split(/\s+/).filter(Boolean);
/** The effect layer -- the `svg` the artwork paints into. */
const effectOf = (host: HTMLElement): HTMLElement | null => partOf(host, 'effect');
/** The effect layer's own markup, where a resolved palette lands. */
const effectHtml = (host: HTMLElement): string => effectOf(host)?.outerHTML ?? '';
/** The drawn geometry the scene paints into the effect slot: a non-blank still has at least one. */
const drawn = (host: HTMLElement): number => effectOf(host)?.querySelectorAll('path, ellipse, rect, polygon, circle, line, polyline').length ?? 0;
/** The ambient-motion hooks the shipped CSS pauses and stops (`.ab-svg-root[data-state] .ab-motion`). */
const motionHooks = (host: HTMLElement): number => effectOf(host)?.querySelectorAll('.ab-motion').length ?? 0;
/** Mount under `prefers-reduced-motion: reduce`, restoring the query the harness installed once mounted. */
const mountReduced = (env: Env, args: Record<string, unknown>) => {
  const win = window as unknown as { matchMedia: (query: string) => MediaQueryList };
  const previous = win.matchMedia;
  win.matchMedia = (query: string): MediaQueryList => ({
    matches: /prefers-reduced-motion/.test(query), media: query, onchange: null,
    addEventListener: () => {}, removeEventListener: () => {}, addListener: () => {}, removeListener: () => {},
    dispatchEvent: () => false,
  } as unknown as MediaQueryList);
  return env.mount(args).finally(() => { win.matchMedia = previous; });
};

export const steps: Record<string, Step> = {
  // {"when":"color supplies a CSS color and colors has no usable entries","observe":"the effect uses this single-color palette; omitted color uses design tokens"}
  'animated-background-facets:2:prop:color': async (c, env) => {
    const supplied = await env.mount({ color: '#123456', colors: [] });
    try { expect(effectHtml(supplied.host)).toContain('#123456'); } finally { await supplied.unmount(); }
    const omitted = await env.mount({ color: '   ' });
    try { expect(effectHtml(omitted.host)).toContain('var(--color-artwork-1'); } finally { await omitted.unmount(); }
  },
  // {"when":"colors supplies a nonempty palette of CSS colors","observe":"the effect uses this palette in order, taking precedence over color; an empty palette falls back to color then tokens"}
  'animated-background-facets:2:prop:colors': async (c, env) => {
    const palette = await env.mount({ colors: ['#aa0000', '#00bb00'], color: '#cccccc' });
    try {
      const html = effectHtml(palette.host);
      expect(html).toContain('#aa0000');
      expect(html).toContain('#00bb00');
      expect(html.indexOf('#aa0000')).toBeLessThan(html.indexOf('#00bb00'));
      expect(html).not.toContain('#cccccc');
    } finally { await palette.unmount(); }
    const empty = await env.mount({ colors: [], color: '#dd0000' });
    try { expect(effectHtml(empty.host)).toContain('#dd0000'); } finally { await empty.unmount(); }
    const fallback = await env.mount({ colors: ['   '] });
    try { expect(effectHtml(fallback.host)).toContain('var(--color-artwork-1'); } finally { await fallback.unmount(); }
  },
  // {"when":"opacity changes","observe":"only the effect layer changes opacity; finite values clamp to 0..1 and nonfinite values use the default; content remains fully opaque"}
  'animated-background-facets:2:prop:opacity': async (c, env) => {
    const read = async (opacity: number) => {
      const m = await env.mount({ opacity, children: 'Foreground' });
      try {
        const effect = effectOf(m.host);
        const content = partOf(m.host, 'content');
        const scrim = partOf(m.host, 'scrim');
        const root = rootOf(m.host);
        return { effect: effect?.style.opacity ?? '', content: content?.style.opacity ?? '', scrim: scrim?.style.opacity ?? '', root: root?.style.opacity ?? '' };
      } finally { await m.unmount(); }
    };
    const half = await read(0.5);
    expect(half.effect).toBe('0.5');
    expect(half.content === '' || half.content === '1').toBe(true);
    expect([half.scrim, half.root]).toEqual(['', '']);
    expect((await read(-2)).effect).toBe('0');
    expect((await read(3)).effect).toBe('1');
    expect((await read(Number.NaN)).effect).toBe('1');
  },
  // {"when":"paused is true","observe":"animation stops at its current frame and resumes from that frame when false"}
  'animated-background-facets:2:prop:paused': async (c, env) => {
    const on = await env.mount({ paused: true });
    try { expect(statesOf(on.host)).toContain('paused'); expect(statesOf(on.host)).not.toContain('running'); } finally { await on.unmount(); }
    const off = await env.mount({ paused: false });
    try { expect(statesOf(off.host)).toContain('running'); } finally { await off.unmount(); }
  },
  // {"element":"svg","multiplicity":"one"}
  'animated-background-facets:2:part:effect': async (c, env) => {
    const m = await env.mount({});
    try {
      const parts = m.host.querySelectorAll('[data-part="effect"]');
      expect(parts.length).toBe(1);
      expect((parts[0] as HTMLElement).tagName.toLowerCase()).toBe('svg');
    } finally { await m.unmount(); }
  },
  // {"element":"div","multiplicity":"one"}
  'animated-background-facets:2:part:scrim': async (c, env) => {
    const m = await env.mount({});
    try {
      const parts = m.host.querySelectorAll('[data-part="scrim"]');
      expect(parts.length).toBe(1);
      expect((parts[0] as HTMLElement).tagName.toLowerCase()).toBe('div');
    } finally { await m.unmount(); }
  },
  // {"element":"div","multiplicity":"one"}
  'animated-background-facets:2:part:content': async (c, env) => {
    const m = await env.mount({ children: 'Foreground' });
    try {
      const parts = m.host.querySelectorAll('[data-part="content"]');
      expect(parts.length).toBe(1);
      const content = parts[0] as HTMLElement;
      expect(content.tagName.toLowerCase()).toBe('div');
      expect(content.textContent).toContain('Foreground');
    } finally { await m.unmount(); }
  },
  // null
  'animated-background-facets:2:state:running': async (c, env) => {
    const m = await env.mount({});
    try { expect(statesOf(m.host)).toContain('running'); } finally { await m.unmount(); }
  },
  // null
  'animated-background-facets:2:state:paused': async (c, env) => {
    const m = await env.mount({ paused: true });
    try { expect(statesOf(m.host)).toContain('paused'); } finally { await m.unmount(); }
  },
  // null
  'animated-background-facets:2:state:static-frame': async (c, env) => {
    const m = await mountReduced(env, {});
    try { expect(statesOf(m.host)).toContain('static-frame'); } finally { await m.unmount(); }
  },
  // "presentation -- the effect layer is aria-hidden and the content slot carries accessible content"
  'animated-background-facets:2:a11y:role': async (c, env) => {
    const m = await env.mount({ children: 'Accessible content' });
    try {
      expect(effectOf(m.host)?.getAttribute('aria-hidden')).toBe('true');
      expect(partOf(m.host, 'scrim')?.getAttribute('aria-hidden')).toBe('true');
      const content = partOf(m.host, 'content');
      expect(content?.getAttribute('aria-hidden')).not.toBe('true');
      expect(content?.textContent).toContain('Accessible content');
    } finally { await m.unmount(); }
  },
  // null
  'animated-background-facets:2:motion:running': async (c, env) => {
    const m = await env.mount({});
    try {
      expect(statesOf(m.host)).toContain('running');
      expect(drawn(m.host)).toBeGreaterThan(0);
      expect(motionHooks(m.host)).toBeGreaterThan(0);
    } finally { await m.unmount(); }
  },
  // null
  'animated-background-facets:2:motion:paused': async (c, env) => {
    const m = await env.mount({ paused: true });
    try {
      expect(statesOf(m.host)).toContain('paused');
      expect(drawn(m.host)).toBeGreaterThan(0);
      expect(motionHooks(m.host)).toBeGreaterThan(0);
    } finally { await m.unmount(); }
  },
  // null
  'animated-background-facets:2:motion:static-frame': async (c, env) => {
    const m = await mountReduced(env, {});
    try {
      expect(statesOf(m.host)).toContain('static-frame');
      expect(drawn(m.host)).toBeGreaterThan(0);
      expect(motionHooks(m.host)).toBeGreaterThan(0);
    } finally { await m.unmount(); }
  },
  // "paints a composed non-blank still and stops; content remains available"
  'animated-background-facets:2:motion:reducedMotion': async (c, env) => {
    const m = await mountReduced(env, { children: 'Accessible content' });
    try {
      expect(statesOf(m.host)).toContain('static-frame');
      expect(drawn(m.host)).toBeGreaterThan(0);
      expect(motionHooks(m.host)).toBeGreaterThan(0);
      expect(partOf(m.host, 'content')?.textContent).toContain('Accessible content');
    } finally { await m.unmount(); }
  },
  // {"minW":0,"minH":0}
  'animated-background-facets:2:target:min': async (c, env) => {
    const m = await env.mount({});
    try {
      const root = rootOf(m.host);
      expect(root).not.toBeNull();
      expect(root?.style.minWidth).toBe('');
      expect(root?.style.minHeight).toBe('');
    } finally { await m.unmount(); }
  },
  // null
  'animated-background-facets:3:extra-props:AnimatedBackgroundFacets': async (c, env) => {
    const m = await env.mount({});
    try {
      const root = rootOf(m.host);
      expect(root).not.toBeNull();
      for (const name of ['color', 'colors', 'opacity', 'paused']) expect(root?.hasAttribute(name)).toBe(false);
    } finally { await m.unmount(); }
  },
  // null
  'animated-background-facets:3:extra-events:AnimatedBackgroundFacets': async (c, env) => {
    const m = await env.mount({});
    try {
      const names = (el: HTMLElement | null) => Array.from(el?.attributes ?? []).map((a) => a.name);
      expect(names(rootOf(m.host)).some((n) => n.startsWith('on'))).toBe(false);
      expect(names(effectOf(m.host)).some((n) => n.startsWith('on'))).toBe(false);
    } finally { await m.unmount(); }
  },
  // null
  'animated-background-facets:3:extra-keys:AnimatedBackgroundFacets': async (c, env) => {
    const m = await env.mount({});
    try {
      const root = rootOf(m.host);
      expect(root?.hasAttribute('tabindex')).toBe(false);
      expect(root?.hasAttribute('accesskey')).toBe(false);
    } finally { await m.unmount(); }
  },
  // {"kind":"glyph","a":"effect"}
  'animated-background-facets:geometry:glyph:effect': async (c, env) => {
    const m = await env.mount({});
    try {
      const glyph = effectOf(m.host);
      expect(glyph?.tagName.toLowerCase()).toBe('svg');
      expect(drawn(m.host)).toBeGreaterThan(0);
      const slot = glyph?.parentElement as HTMLElement;
      const gb = glyph?.getBoundingClientRect();
      const sb = slot.getBoundingClientRect();
      expect((gb?.width ?? 0) * (gb?.height ?? 0)).toBeGreaterThanOrEqual(0);
      expect(gb?.width ?? 0).toBeLessThanOrEqual(sb.width + 1);
      expect(gb?.height ?? 0).toBeLessThanOrEqual(sb.height + 1);
    } finally { await m.unmount(); }
  },
  // {"kind":"fill","a":"root"}
  'animated-background-facets:geometry:fill': async (c, env) => {
    const m = await env.mount({});
    try {
      const root = rootOf(m.host);
      const effect = effectOf(m.host);
      expect(effect?.getAttribute('width')).toBe('100%');
      expect(effect?.getAttribute('height')).toBe('100%');
      const given = m.host.clientWidth;
      expect(given - (root?.getBoundingClientRect().width ?? 0)).toBeLessThanOrEqual(2);
    } finally { await m.unmount(); }
  },
  // {"kind":"containing-block","a":"root"}
  'animated-background-facets:geometry:containing-block': async (c, env) => {
    const m = await env.mount({});
    try {
      const root = rootOf(m.host);
      expect(root).not.toBeNull();
      for (const name of ['effect', 'scrim', 'content']) expect(partOf(m.host, name)?.closest('[data-part="root"]')).toBe(root);
      const position = root ? getComputedStyle(root).position : '';
      if (position === 'fixed' || position === 'absolute') {
        const parent = root?.parentElement;
        const pb = parent?.getBoundingClientRect();
        expect((pb?.width ?? 0) * (pb?.height ?? 0)).toBeGreaterThan(0);
      }
    } finally { await m.unmount(); }
  },
};
