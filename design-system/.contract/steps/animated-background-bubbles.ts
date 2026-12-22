// Steps for animated-background-bubbles: one per prose fact. Every entry below asserts the fact its own case states.
import { expect } from 'vitest';
import type { Step } from '../runtime';

/** The one element a part name resolves to, in the frame the mount renders. */
const part = (host: HTMLElement, name: string): Element => {
  const el = host.querySelector(`[data-part="${name}"]`);
  if (!el) throw new Error(`no [data-part="${name}"] in the frame`);
  return el;
};
const root = (host: HTMLElement): Element => part(host, 'root');
/** The effect layer is the SVG the scene paints into: read its serialized markup for the palette it baked in. */
const effectHtml = (host: HTMLElement): string => part(host, 'effect').outerHTML;
const drawnShapes = (host: HTMLElement): number =>
  part(host, 'effect').querySelectorAll('rect, circle, ellipse, path, polygon, polyline, line').length;

/** Mount under a `prefers-reduced-motion: reduce` media query, the platform path the static-frame state is entered by. */
const withReducedMotion = async <T>(fn: () => Promise<T>): Promise<T> => {
  const original = window.matchMedia;
  window.matchMedia = ((query: string) => ({
    matches: query.includes('prefers-reduced-motion'),
    media: query, onchange: null,
    addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, dispatchEvent() { return false; },
  })) as unknown as typeof window.matchMedia;
  try { return await fn(); } finally { window.matchMedia = original; }
};

export const steps: Record<string, Step> = {
  // {"when":"color supplies a CSS color and colors has no usable entries","observe":"the effect uses this single-color palette; omitted color uses design tokens"}
  'animated-background-bubbles:2:prop:color': async (_c, env) => {
    const withColor = await env.mount({ color: '#123456' });
    try { expect(effectHtml(withColor.host)).toContain('#123456'); } finally { await withColor.unmount(); }
    const withoutColor = await env.mount({});
    try { expect(effectHtml(withoutColor.host)).toContain('var(--color-artwork-1'); } finally { await withoutColor.unmount(); }
  },
  // {"when":"colors supplies a nonempty palette of CSS colors","observe":"the effect uses this palette in order, taking precedence over color; an empty palette falls back to color then tokens"}
  'animated-background-bubbles:2:prop:colors': async (_c, env) => {
    const precedence = await env.mount({ color: '#123456', colors: ['#aa0000', '#00bb00'] });
    try {
      const html = effectHtml(precedence.host);
      expect(html).toContain('#aa0000');
      expect(html).toContain('#00bb00');
      expect(html).not.toContain('#123456');
    } finally { await precedence.unmount(); }
    const emptyFallback = await env.mount({ color: '#123456', colors: [] });
    try { expect(effectHtml(emptyFallback.host)).toContain('#123456'); } finally { await emptyFallback.unmount(); }
    const tokens = await env.mount({ colors: [] });
    try { expect(effectHtml(tokens.host)).toContain('var(--color-artwork-1'); } finally { await tokens.unmount(); }
  },
  // {"when":"opacity changes","observe":"only the effect layer changes opacity; finite values clamp to 0..1 and nonfinite values use the default; content remains fully opaque"}
  'animated-background-bubbles:2:prop:opacity': async (_c, env) => {
    for (const [value, expected] of [[0.5, '0.5'], [2, '1'], [-1, '0'], [Number.NaN, '1']] as [number, string][]) {
      const m = await env.mount({ opacity: value });
      try {
        expect((part(m.host, 'effect') as unknown as SVGElement).style.opacity).toBe(expected);
        expect((part(m.host, 'content') as HTMLElement).style.opacity).toBe('');
      } finally { await m.unmount(); }
    }
  },
  // {"when":"paused is true","observe":"animation stops at its current frame and resumes from that frame when false"}
  'animated-background-bubbles:2:prop:paused': async (_c, env) => {
    const on = await env.mount({ paused: true });
    try { expect(root(on.host).getAttribute('data-state')).toContain('paused'); } finally { await on.unmount(); }
    const off = await env.mount({ paused: false });
    try { expect(root(off.host).getAttribute('data-state')).toContain('running'); } finally { await off.unmount(); }
  },
  // {"element":"svg","multiplicity":"one"}
  'animated-background-bubbles:2:part:effect': async (_c, env) => {
    const m = await env.mount(env.args);
    try {
      const effects = m.host.querySelectorAll('[data-part="effect"]');
      expect(effects.length).toBe(1);
      expect(effects[0].tagName.toLowerCase()).toBe('svg');
    } finally { await m.unmount(); }
  },
  // {"element":"div","multiplicity":"one"}
  'animated-background-bubbles:2:part:scrim': async (_c, env) => {
    const m = await env.mount(env.args);
    try {
      const scrims = m.host.querySelectorAll('[data-part="scrim"]');
      expect(scrims.length).toBe(1);
      expect(scrims[0].tagName.toLowerCase()).toBe('div');
    } finally { await m.unmount(); }
  },
  // {"element":"div","multiplicity":"one"}
  'animated-background-bubbles:2:part:content': async (_c, env) => {
    const m = await env.mount({ ...env.args, children: 'accessible copy' });
    try {
      const contents = m.host.querySelectorAll('[data-part="content"]');
      expect(contents.length).toBe(1);
      expect(contents[0].tagName.toLowerCase()).toBe('div');
      expect(contents[0].textContent).toBe('accessible copy');
    } finally { await m.unmount(); }
  },
  // null
  'animated-background-bubbles:2:state:running': async (_c, env) => {
    const m = await env.mount(env.args);
    try { expect(root(m.host).getAttribute('data-state')).toContain('running'); } finally { await m.unmount(); }
  },
  // null
  'animated-background-bubbles:2:state:paused': async (_c, env) => {
    const m = await env.mount({ paused: true });
    try { expect(root(m.host).getAttribute('data-state')).toContain('paused'); } finally { await m.unmount(); }
  },
  // null
  'animated-background-bubbles:2:state:static-frame': async (_c, env) => {
    await withReducedMotion(async () => {
      const m = await env.mount(env.args);
      try { expect(root(m.host).getAttribute('data-state')).toContain('static-frame'); } finally { await m.unmount(); }
    });
  },
  // "presentation -- the effect layer is aria-hidden and the content slot carries accessible content"
  'animated-background-bubbles:2:a11y:role': async (_c, env) => {
    const m = await env.mount({ ...env.args, children: 'accessible copy' });
    try {
      expect(part(m.host, 'effect').getAttribute('aria-hidden')).toBe('true');
      expect(part(m.host, 'scrim').getAttribute('aria-hidden')).toBe('true');
      expect(part(m.host, 'content').hasAttribute('aria-hidden')).toBe(false);
      expect(part(m.host, 'content').textContent).toBe('accessible copy');
    } finally { await m.unmount(); }
  },
  // null
  'animated-background-bubbles:2:motion:running': async (_c, env) => {
    const m = await env.mount(env.args);
    try {
      expect(root(m.host).getAttribute('data-state')).toContain('running');
      const moving = m.host.querySelectorAll('.ab-motion');
      expect(moving.length).toBeGreaterThan(0);
      expect((moving[0] as HTMLElement).style.animationName.length).toBeGreaterThan(0);
    } finally { await m.unmount(); }
  },
  // null
  'animated-background-bubbles:2:motion:paused': async (_c, env) => {
    const m = await env.mount({ paused: true });
    try {
      expect(root(m.host).getAttribute('data-state')).toContain('paused');
      expect((root(m.host) as HTMLElement).className).toContain('animation-play-state:paused');
    } finally { await m.unmount(); }
  },
  // null
  'animated-background-bubbles:2:motion:static-frame': async (_c, env) => {
    await withReducedMotion(async () => {
      const m = await env.mount(env.args);
      try {
        expect(root(m.host).getAttribute('data-state')).toContain('static-frame');
        expect((root(m.host) as HTMLElement).className).toContain('animation-play-state:paused');
      } finally { await m.unmount(); }
    });
  },
  // "paints a composed non-blank still and stops; content remains available"
  'animated-background-bubbles:2:motion:reducedMotion': async (_c, env) => {
    await withReducedMotion(async () => {
      const m = await env.mount({ ...env.args, children: 'accessible copy' });
      try {
        expect(root(m.host).getAttribute('data-state')).toContain('static-frame');
        expect(drawnShapes(m.host)).toBeGreaterThan(0);
        expect(part(m.host, 'content').textContent).toBe('accessible copy');
      } finally { await m.unmount(); }
    });
  },
  // {"minW":0,"minH":0}
  'animated-background-bubbles:2:target:min': async (c, env) => {
    const { minW, minH } = c.fact as { minW: number; minH: number };
    const m = await env.mount(env.args);
    try {
      const box = root(m.host).getBoundingClientRect();
      expect(box.width + 0.5).toBeGreaterThanOrEqual(minW);
      expect(box.height + 0.5).toBeGreaterThanOrEqual(minH);
    } finally { await m.unmount(); }
  },
  // null -- group 3: the rendered surface carries no prop the contract does not declare. The frame's own
  // attributes are the declared carriers (`data-part`, `data-state`, `data-ui`) plus class/style; anything
  // else on the root is a prop the contract never named.
  'animated-background-bubbles:3:extra-props:AnimatedBackgroundBubbles': async (_c, env) => {
    const m = await env.mount(env.args);
    try {
      const allowed = new Set(['class', 'style', 'id', 'data-ui', 'data-part', 'data-state']);
      const extra = [...root(m.host).attributes].map((a) => a.name).filter((n) => !allowed.has(n) && !n.startsWith('aria-'));
      expect(extra).toEqual([]);
    } finally { await m.unmount(); }
  },
  // null -- group 3: the contract declares no events, so the frame carries no handler attribute anywhere.
  'animated-background-bubbles:3:extra-events:AnimatedBackgroundBubbles': async (_c, env) => {
    const m = await env.mount(env.args);
    try {
      const handlers = [...m.host.querySelectorAll('*')]
        .flatMap((el) => [...el.attributes].map((a) => a.name))
        .filter((n) => n.startsWith('on'));
      expect(handlers).toEqual([]);
    } finally { await m.unmount(); }
  },
  // null -- group 3: the contract declares no keys, so the frame invents no keyboard affordance.
  'animated-background-bubbles:3:extra-keys:AnimatedBackgroundBubbles': async (_c, env) => {
    const m = await env.mount(env.args);
    try {
      const frame = [...m.host.querySelectorAll('*')];
      expect(frame.some((el) => el.hasAttribute('tabindex'))).toBe(false);
      expect(frame.some((el) => el.getAttribute('role') === 'button')).toBe(false);
    } finally { await m.unmount(); }
  },
  // {"kind":"glyph","a":"effect"}
  'animated-background-bubbles:geometry:glyph:effect': async (_c, env) => {
    const m = await env.mount(env.args);
    try {
      expect(part(m.host, 'effect').tagName.toLowerCase()).toBe('svg');
      expect(drawnShapes(m.host)).toBeGreaterThan(0);
    } finally { await m.unmount(); }
  },
  // {"kind":"fill","a":"root"}
  'animated-background-bubbles:geometry:fill': async (_c, env) => {
    const m = await env.mount(env.args);
    try {
      const cs = getComputedStyle(m.host);
      const given = m.host.clientWidth - parseFloat(cs.paddingLeft || '0') - parseFloat(cs.paddingRight || '0');
      expect(given - root(m.host).getBoundingClientRect().width).toBeLessThanOrEqual(2);
    } finally { await m.unmount(); }
  },
  // {"kind":"containing-block","a":"root"}
  'animated-background-bubbles:geometry:containing-block': async (_c, env) => {
    const m = await env.mount(env.args);
    try {
      const r = root(m.host);
      for (const name of ['effect', 'scrim', 'content']) expect(r.contains(part(m.host, name))).toBe(true);
      const position = getComputedStyle(r).position;
      if (position === 'fixed' || position === 'absolute') {
        const box = r.parentElement?.getBoundingClientRect();
        expect((box?.width ?? 0) * (box?.height ?? 0)).toBeGreaterThan(0);
      }
    } finally { await m.unmount(); }
  },
};
