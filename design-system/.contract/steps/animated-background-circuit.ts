// Steps for animated-background-circuit: one per prose fact. Each step states the value the contract
// declares and lets the case that owns the fact assert it (SKILL.md Step 7). Nothing here imports the
// component's own exports -- the frame is observed through the DOM the mount returns.
import { expect, vi } from 'vitest';
import type { Case, Env, Mounted, Step } from '../runtime';

/** The frame's scope: the mount host, plus the component's OWN `data-ui` scope in the document (a frame
 *  may render outside the host). The read the runtime's mechanical kinds make, reused here. */
const scopes = (m: Mounted, component: string): Element[] => [
  m.host,
  ...Array.from(m.host.ownerDocument.querySelectorAll(`[data-ui="${component}"]`)),
];

/** Every node carrying `data-part="<name>"`, deduped across the frame's scopes. */
const partsIn = (m: Mounted, component: string, name: string): Element[] => {
  const found = new Set<Element>();
  const consider = (s: Element): void => {
    if (s.matches(`[data-part="${name}"]`)) found.add(s);
    s.querySelectorAll(`[data-part="${name}"]`).forEach((e) => found.add(e));
  };
  scopes(m, component).forEach(consider);
  return [...found];
};

/** The one node of a part the contract declares once; fails the case if it is missing or doubled. */
const one = (m: Mounted, component: string, name: string): HTMLElement => {
  const nodes = partsIn(m, component, name);
  if (nodes.length !== 1) throw new Error(`expected exactly one [data-part="${name}"], found ${nodes.length}`);
  return nodes[0] as HTMLElement;
};

const rootOf = (m: Mounted, component: string): HTMLElement => one(m, component, 'root');
const effectOf = (m: Mounted, component: string): SVGElement => one(m, component, 'effect') as unknown as SVGElement;
const stateOf = (m: Mounted, component: string): string => rootOf(m, component).getAttribute('data-state') ?? '';

/** Install a `prefers-reduced-motion: reduce` stub for one mount, restoring the host's own query after.
 *  The platform setting is what enters `static-frame`; it is never an arg (see the fixtures). */
const underReducedMotion = async <T>(run: () => Promise<T>): Promise<T> => {
  const original = window.matchMedia;
  window.matchMedia = ((query: string) =>
    query.includes('prefers-reduced-motion')
      ? ({ matches: true, media: query, onchange: null, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, dispatchEvent: () => false } as unknown as MediaQueryList)
      : original(query)) as typeof window.matchMedia;
  try { return await run(); } finally { window.matchMedia = original; }
};

export const steps: Record<string, Step> = {
  // color supplies a CSS color and colors has no usable entries -> the effect uses this single-color
  // palette; an omitted color uses design tokens. The palette inks every drawn stroke/stop, so the
  // supplied color (or the token fallback) is visible in the effect layer's own markup.
  'animated-background-circuit:2:prop:color': async (c: Case, env: Env) => {
    const m = await env.mount({ color: '#ff0000', colors: [] });
    try { expect(effectOf(m, c.component).outerHTML).toContain('#ff0000'); } finally { await m.unmount(); }
    const fallback = await env.mount({});
    try { expect(effectOf(fallback, c.component).outerHTML).toContain('var(--color-artwork-1'); } finally { await fallback.unmount(); }
  },

  // colors supplies a nonempty palette -> the effect uses it in order and it takes precedence over
  // color; an empty palette falls back to color, then to the design tokens.
  'animated-background-circuit:2:prop:colors': async (c: Case, env: Env) => {
    const m = await env.mount({ color: '#ff0000', colors: ['#00ff00', '#0000ff'] });
    try {
      const html = effectOf(m, c.component).outerHTML;
      expect(html, 'the palette is used in order').toContain('#00ff00');
      expect(html, 'the palette is used in order').toContain('#0000ff');
      expect(html, 'the palette takes precedence over color').not.toContain('#ff0000');
    } finally { await m.unmount(); }
    const toColor = await env.mount({ color: '#ff0000', colors: [] });
    try { expect(effectOf(toColor, c.component).outerHTML, 'an empty palette falls back to color').toContain('#ff0000'); } finally { await toColor.unmount(); }
    const toTokens = await env.mount({ colors: [] });
    try { expect(effectOf(toTokens, c.component).outerHTML, 'an empty palette with no color falls back to tokens').toContain('var(--color-artwork-1'); } finally { await toTokens.unmount(); }
  },

  // opacity changes -> only the effect layer changes opacity; finite values clamp to 0..1 and nonfinite
  // values use the default (1); the content slot stays fully opaque.
  'animated-background-circuit:2:prop:opacity': async (c: Case, env: Env) => {
    const declared: [Record<string, unknown>, number][] = [
      [{}, 1], [{ opacity: 0.4 }, 0.4], [{ opacity: 5 }, 1], [{ opacity: -2 }, 0], [{ opacity: NaN }, 1],
    ];
    for (const [args, expected] of declared) {
      const m = await env.mount(args);
      try {
        expect(parseFloat(effectOf(m, c.component).style.opacity || '0'), `opacity ${JSON.stringify(args)}`).toBeCloseTo(expected, 5);
        expect(one(m, c.component, 'content').getAttribute('style') ?? '', 'content is not faded').not.toMatch(/opacity/);
      } finally { await m.unmount(); }
    }
  },

  // paused is true -> the animation stops on the frame it is on (the play-state carrier is present and
  // the root is in the paused state); false -> it is running again.
  'animated-background-circuit:2:prop:paused': async (c: Case, env: Env) => {
    const frozen = await env.mount({ paused: true });
    try {
      const root = rootOf(frozen, c.component);
      expect(stateOf(frozen, c.component)).toContain('paused');
      expect(root.getAttribute('class') ?? '', 'the frame carries the frozen play-state declaration')
        .toContain('data-[state=paused]:[animation-play-state:paused]');
      expect(root.querySelectorAll('.ab-motion').length, 'there is motion to freeze').toBeGreaterThan(0);
    } finally { await frozen.unmount(); }
    const resumed = await env.mount({ paused: false });
    try { expect(stateOf(resumed, c.component)).toBe('running'); } finally { await resumed.unmount(); }
  },

  // effect: one <svg>.
  'animated-background-circuit:2:part:effect': async (c: Case, env: Env) => {
    const m = await env.mount(env.args);
    try { expect(effectOf(m, c.component).tagName.toLowerCase()).toBe('svg'); } finally { await m.unmount(); }
  },

  // scrim: one <div>.
  'animated-background-circuit:2:part:scrim': async (c: Case, env: Env) => {
    const m = await env.mount(env.args);
    try { expect(one(m, c.component, 'scrim').tagName.toLowerCase()).toBe('div'); } finally { await m.unmount(); }
  },

  // content: one <div>.
  'animated-background-circuit:2:part:content': async (c: Case, env: Env) => {
    const m = await env.mount(env.args);
    try { expect(one(m, c.component, 'content').tagName.toLowerCase()).toBe('div'); } finally { await m.unmount(); }
  },

  // running at rest.
  'animated-background-circuit:2:state:running': async (c: Case, env: Env) => {
    const m = await env.mount(env.args);
    try { expect(stateOf(m, c.component)).toBe('running'); } finally { await m.unmount(); }
  },

  // paused is entered by the paused arg.
  'animated-background-circuit:2:state:paused': async (c: Case, env: Env) => {
    const m = await env.mount({ paused: true });
    try { expect(stateOf(m, c.component)).toContain('paused'); } finally { await m.unmount(); }
  },

  // static-frame is entered by prefers-reduced-motion, never by an arg.
  'animated-background-circuit:2:state:static-frame': async (c: Case, env: Env) => {
    await underReducedMotion(async () => {
      const m = await env.mount(env.args);
      try { expect(stateOf(m, c.component)).toBe('static-frame'); } finally { await m.unmount(); }
    });
  },

  // the effect layer is aria-hidden; the content slot stays available to carry accessible content.
  'animated-background-circuit:2:a11y:role': async (c: Case, env: Env) => {
    const m = await env.mount(env.args);
    try {
      const effect = effectOf(m, c.component);
      expect(effect.getAttribute('aria-hidden')).toBe('true');
      expect(one(m, c.component, 'content').getAttribute('aria-hidden'), 'the content slot is not hidden').toBeNull();
    } finally { await m.unmount(); }
  },

  // the declared motion is applied at the running state: the artwork carries animatable nodes and the
  // root is in the running state.
  'animated-background-circuit:2:motion:running': async (c: Case, env: Env) => {
    const m = await env.mount(env.args);
    try {
      expect(stateOf(m, c.component)).toBe('running');
      expect(effectOf(m, c.component).querySelectorAll('.ab-motion').length, 'the artwork carries motion').toBeGreaterThan(0);
    } finally { await m.unmount(); }
  },

  // the declared motion is applied at the paused state: the artwork is present and the frame is frozen.
  'animated-background-circuit:2:motion:paused': async (c: Case, env: Env) => {
    const m = await env.mount({ paused: true });
    try {
      expect(stateOf(m, c.component)).toContain('paused');
      expect(effectOf(m, c.component).querySelectorAll('.ab-motion').length, 'the artwork is still drawn').toBeGreaterThan(0);
    } finally { await m.unmount(); }
  },

  // the declared motion is applied at the static-frame state.
  'animated-background-circuit:2:motion:static-frame': async (c: Case, env: Env) => {
    await underReducedMotion(async () => {
      const m = await env.mount(env.args);
      try {
        expect(stateOf(m, c.component)).toBe('static-frame');
        expect(effectOf(m, c.component).querySelectorAll('.ab-motion').length, 'the frozen frame is still the artwork').toBeGreaterThan(0);
      } finally { await m.unmount(); }
    });
  },

  // prefers-reduced-motion -> a composed, non-blank still that stops, with content still available.
  'animated-background-circuit:2:motion:reducedMotion': async (c: Case, env: Env) => {
    await underReducedMotion(async () => {
      const m = await env.mount(env.args);
      try {
        expect(stateOf(m, c.component)).toBe('static-frame');
        expect(effectOf(m, c.component).querySelectorAll('path,circle,rect,ellipse,polyline,polygon').length, 'the still is composed, not blank').toBeGreaterThan(1);
        expect(partsIn(m, c.component, 'content').length, 'content remains available').toBe(1);
      } finally { await m.unmount(); }
    });
  },

  // the declared minimum target (0x0) holds: the root meets it at whatever size it is drawn.
  'animated-background-circuit:2:target:min': async (c: Case, env: Env) => {
    const { minW, minH } = (c.fact ?? {}) as { minW: number; minH: number };
    const m = await env.mount(env.args);
    try {
      const box = rootOf(m, c.component).getBoundingClientRect();
      expect(box.width, 'the root meets its declared minimum width').toBeGreaterThanOrEqual(minW);
      expect(box.height, 'the root meets its declared minimum height').toBeGreaterThanOrEqual(minH);
    } finally { await m.unmount(); }
  },

  // No extras, props half (SKILL.md Step 7 §3): the surface exposes no carrier no declared prop put
  // there -- an undeclared prop that materialised one would show as an extra attribute on the root.
  'animated-background-circuit:3:extra-props:AnimatedBackgroundCircuit': async (c: Case, env: Env) => {
    const declared = new Set(['class', 'style', 'data-ui', 'data-part', 'data-state']);
    const m = await env.mount(env.args);
    try {
      const extra = rootOf(m, c.component).getAttributeNames().filter((name) => !declared.has(name));
      expect(extra, 'the frame carries only the declared prop carriers').toEqual([]);
    } finally { await m.unmount(); }
  },

  // No extras, events half (SKILL.md Step 7 §3): the component invokes no callback of its own while it
  // is driven -- the contract declares no event.
  'animated-background-circuit:3:extra-events:AnimatedBackgroundCircuit': async (c: Case, env: Env) => {
    const invoked = vi.fn();
    const m = await env.mount({ ...env.args, onCircuitEvent: invoked });
    try {
      const root = rootOf(m, c.component);
      root.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      root.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, key: 'Enter' }));
      root.dispatchEvent(new Event('input', { bubbles: true }));
      expect(invoked, 'the component invokes no event callback').not.toHaveBeenCalled();
    } finally { await m.unmount(); }
  },

  // No extras, keys half (SKILL.md Step 7 §3): the component writes no storage key while it is driven.
  'animated-background-circuit:3:extra-keys:AnimatedBackgroundCircuit': async (c: Case, env: Env) => {
    const writes: string[] = [];
    const store = window.localStorage;
    const setItem = vi.spyOn(store, 'setItem').mockImplementation((key: string) => { writes.push(String(key)); });
    const removeItem = vi.spyOn(store, 'removeItem').mockImplementation(() => {});
    try {
      const m = await env.mount(env.args);
      try {
        rootOf(m, c.component).dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, key: 'Enter' }));
      } finally { await m.unmount(); }
      expect(writes, 'the component writes no storage key').toEqual([]);
    } finally { setItem.mockRestore(); removeItem.mockRestore(); }
  },

  // geometry 6.4 glyph: the effect slot holds a glyph that is drawn and fits the slot it is drawn in.
  'animated-background-circuit:geometry:glyph:effect': async (c: Case, env: Env) => {
    const m = await env.mount(env.args);
    try {
      const effect = effectOf(m, c.component);
      const slot = effect.parentElement as Element;
      expect(effect.querySelectorAll('path,circle,rect,ellipse,polyline,polygon').length, 'the glyph is drawn').toBeGreaterThan(1);
      expect(effect.getBoundingClientRect().width, 'the glyph fits its slot').toBeLessThanOrEqual(slot.getBoundingClientRect().width + 1);
      expect(effect.getBoundingClientRect().height, 'the glyph fits its slot').toBeLessThanOrEqual(slot.getBoundingClientRect().height + 1);
    } finally { await m.unmount(); }
  },

  // geometry 6.4 fill: the root fills the room the host gives it.
  'animated-background-circuit:geometry:fill': async (c: Case, env: Env) => {
    const m = await env.mount(env.args);
    try {
      const cs = getComputedStyle(m.host);
      const given = m.host.clientWidth - parseFloat(cs.paddingLeft || '0') - parseFloat(cs.paddingRight || '0');
      expect(given - rootOf(m, c.component).getBoundingClientRect().width, 'the root fills the room it is given').toBeLessThanOrEqual(2);
    } finally { await m.unmount(); }
  },

  // geometry 6.4 containing-block: a positioned root resolves against a containing block with extent.
  'animated-background-circuit:geometry:containing-block': async (c: Case, env: Env) => {
    const m = await env.mount(env.args);
    try {
      const root = rootOf(m, c.component);
      if (['fixed', 'absolute'].includes(getComputedStyle(root).position)) {
        const box = root.parentElement?.getBoundingClientRect();
        expect((box?.width ?? 0) * (box?.height ?? 0), 'the containing block has extent').toBeGreaterThan(0);
      }
    } finally { await m.unmount(); }
  },
};
