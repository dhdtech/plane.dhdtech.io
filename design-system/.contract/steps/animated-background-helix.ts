// Steps for animated-background-helix: one per prose fact. Replace each `unfilled` with the check the fact states -- an unfilled step FAILS.
import { expect } from 'vitest';
import { createElement } from 'react';
import { type Case, type Env, type Mounted, type Step } from '../runtime';

/** The component's own root, scoped to this mount. */
const rootOf = (m: Mounted): HTMLElement => m.host.querySelector('[data-part="root"]') as HTMLElement;
/** The declared `effect` part: the SVG glyph that paints the artwork. */
const effectOf = (m: Mounted): SVGElement => m.host.querySelector('[data-part="effect"]') as SVGElement;

/**
 * Pin `prefers-reduced-motion` to one value for the duration of the mount. The component reads the query on
 * mount (AnimatedBackgroundSvg.tsx:67), so the stub must be in place BEFORE `env.mount`. Mirrors
 * `motionPreference` in the component's own preview; returns the restore fn.
 */
const motionPreference = (reduce: boolean): (() => void) => {
  const original = window.matchMedia;
  window.matchMedia = ((query: string) => query.includes('prefers-reduced-motion')
    ? { matches: reduce, media: query, onchange: null, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, dispatchEvent: () => false } as unknown as MediaQueryList
    : original(query)) as typeof window.matchMedia;
  return () => { window.matchMedia = original; };
};

/** Run `body` against a fresh mount, always unmounting -- the frame never leaks into the next case. */
const withMount = async (env: Env, args: Record<string, unknown>, body: (m: Mounted) => void | Promise<void>): Promise<void> => {
  const m = await env.mount(args);
  try { await body(m); } finally { await m.unmount(); }
};

export const steps: Record<string, Step> = {
  // {"when":"color supplies a CSS color and colors has no usable entries","observe":"the effect uses this single-color palette; omitted color uses design tokens"}
  'animated-background-helix:2:prop:color': async (_c: Case, env: Env) => {
    const single = '#ff0000';
    await withMount(env, { color: single }, (m) => {
      // The declared palette is [color]; the artwork's first ink (the ground gradient's stops) is that color.
      expect(effectOf(m).innerHTML, 'the single color is not the palette the effect paints').toContain(single);
    });
    await withMount(env, {}, (m) => {
      // Omitted color: the design tokens are the palette the effect paints.
      const html = effectOf(m).innerHTML;
      expect(html, 'an omitted color must fall back to the design tokens').toContain('var(--color-artwork-1');
      expect(html, 'an omitted color must not paint a supplied color').not.toContain(single);
    });
  },

  // {"when":"colors supplies a nonempty palette of CSS colors","observe":"the effect uses this palette in order, taking precedence over color; an empty palette falls back to color then tokens"}
  'animated-background-helix:2:prop:colors': async (_c: Case, env: Env) => {
    const first = '#111111', second = '#222222', fallback = '#ff0000';
    await withMount(env, { colors: [first, second], color: fallback }, (m) => {
      const stops = effectOf(m).querySelectorAll('stop');
      // In order: the ground gradient's first stop is palette[0], its next is palette[1].
      expect(stops[0]?.getAttribute('style'), 'the palette is not used in order').toContain(first);
      expect(stops[1]?.getAttribute('style'), 'the palette is not used in order').toContain(second);
      // Precedence: the color that would otherwise be used is not painted at all.
      expect(effectOf(m).innerHTML, 'color must not leak while colors supplies a palette').not.toContain(fallback);
    });
    await withMount(env, { colors: [], color: fallback }, (m) => {
      // An empty palette falls back to color.
      expect(effectOf(m).innerHTML, 'an empty palette must fall back to color').toContain(fallback);
    });
  },

  // {"when":"opacity changes","observe":"only the effect layer changes opacity; finite values clamp to 0..1 and nonfinite values use the default; content remains fully opaque"}
  'animated-background-helix:2:prop:opacity': async (_c: Case, env: Env) => {
    const samples: Array<[number, string]> = [[0.5, '0.5'], [2, '1'], [-1, '0'], [NaN, '1'], [Infinity, '1']];
    for (const [value, expected] of samples) {
      await withMount(env, { opacity: value }, (m) => {
        const effect = effectOf(m);
        const content = m.host.querySelector('[data-part="content"]') as HTMLElement;
        expect(effect.getAttribute('style'), `opacity ${String(value)} did not resolve to ${expected}`).toContain('opacity: ' + expected);
        // Only the effect layer changes: the content slot stays fully opaque.
        expect(getComputedStyle(content).opacity, 'content must remain fully opaque').toBe('1');
      });
    }
  },

  // {"when":"paused is true","observe":"animation stops at its current frame and resumes from that frame when false"}
  'animated-background-helix:2:prop:paused': async (_c: Case, env: Env) => {
    await withMount(env, { paused: true }, (m) => {
      expect(rootOf(m).getAttribute('data-state'), 'paused=true must stop the frame at its current state').toBe('paused');
      expect(rootOf(m).querySelectorAll('.ab-motion').length, 'the frozen frame still carries the motion layer it freezes').toBeGreaterThan(0);
    });
    await withMount(env, { paused: false }, (m) => {
      expect(rootOf(m).getAttribute('data-state'), 'paused=false must resume the frame').toBe('running');
    });
  },

  // {"element":"svg","multiplicity":"one"}
  'animated-background-helix:2:part:effect': async (_c: Case, env: Env) => {
    await withMount(env, {}, (m) => {
      const els = m.host.querySelectorAll('[data-part="effect"]');
      expect(els.length, 'the effect part is declared once').toBe(1);
      expect(els[0]?.tagName.toLowerCase(), 'the effect part is a declared svg').toBe('svg');
    });
  },

  // {"element":"div","multiplicity":"one"}
  'animated-background-helix:2:part:scrim': async (_c: Case, env: Env) => {
    await withMount(env, {}, (m) => {
      const els = m.host.querySelectorAll('[data-part="scrim"]');
      expect(els.length, 'the scrim part is declared once').toBe(1);
      expect(els[0]?.tagName.toLowerCase(), 'the scrim part is a declared div').toBe('div');
    });
  },

  // {"element":"div","multiplicity":"one"}
  'animated-background-helix:2:part:content': async (_c: Case, env: Env) => {
    await withMount(env, {}, (m) => {
      const els = m.host.querySelectorAll('[data-part="content"]');
      expect(els.length, 'the content part is declared once').toBe(1);
      expect(els[0]?.tagName.toLowerCase(), 'the content part is a declared div').toBe('div');
    });
  },

  // null
  'animated-background-helix:2:state:running': async (_c: Case, env: Env) => {
    await withMount(env, {}, (m) => {
      expect(rootOf(m).getAttribute('data-state'), 'the default frame is not in the running state').toBe('running');
      expect(rootOf(m).querySelectorAll('.ab-motion').length, 'a running frame carries motion').toBeGreaterThan(0);
    });
  },

  // null
  'animated-background-helix:2:state:paused': async (_c: Case, env: Env) => {
    await withMount(env, { paused: true }, (m) => {
      expect(rootOf(m).getAttribute('data-state'), 'the paused state is not reachable').toBe('paused');
    });
  },

  // null
  'animated-background-helix:2:state:static-frame': async (_c: Case, env: Env) => {
    // The static frame is entered by the platform's prefers-reduced-motion setting, never by an arg.
    const restore = motionPreference(true);
    try {
      await withMount(env, {}, (m) => {
        expect(rootOf(m).getAttribute('data-state'), 'reduced motion must reach the static-frame state').toBe('static-frame');
      });
    } finally { restore(); }
  },

  // "presentation -- the effect layer is aria-hidden and the content slot carries accessible content"
  'animated-background-helix:2:a11y:role': async (_c: Case, env: Env) => {
    const child = createElement('button', { type: 'button', 'aria-label': 'Sample action' }, 'Go');
    await withMount(env, { ...env.args, children: child }, (m) => {
      // The effect layer is decorative and hidden from assistive tech.
      expect(effectOf(m).getAttribute('aria-hidden'), 'the effect layer must be aria-hidden').toBe('true');
      // The content slot is exposed and carries the consumer's accessible content.
      const content = m.host.querySelector('[data-part="content"]') as HTMLElement;
      expect(content.getAttribute('aria-hidden'), 'the content slot must not be hidden from assistive tech').toBeNull();
      expect(content.querySelector('button'), 'the content slot must carry the accessible content passed to it').not.toBeNull();
    });
  },

  // null
  'animated-background-helix:2:motion:running': async (_c: Case, env: Env) => {
    await withMount(env, {}, (m) => {
      expect(rootOf(m).getAttribute('data-state')).toBe('running');
      const moving = rootOf(m).querySelectorAll('.ab-motion');
      expect(moving.length, 'a running frame declares the ambient motion').toBeGreaterThan(0);
      expect(moving[0]?.getAttribute('style'), 'the running frame applies the declared motion names').toContain('animation-name: ab-helix');
    });
  },

  // null
  'animated-background-helix:2:motion:paused': async (_c: Case, env: Env) => {
    await withMount(env, { paused: true }, (m) => {
      const root = rootOf(m);
      expect(root.getAttribute('data-state')).toBe('paused');
      expect(root.querySelectorAll('.ab-motion').length, 'the frozen frame retains the motion layer').toBeGreaterThan(0);
      // The pause is carried by the state the stylesheet keys on (animated-background-svg.css:6) and the
      // matching variant on the root (AnimatedBackgroundSvg.tsx:80).
      expect(root.className, 'the paused frame must carry the play-state pause binding').toContain('data-[state=paused]:[animation-play-state:paused]');
    });
  },

  // null
  'animated-background-helix:2:motion:static-frame': async (_c: Case, env: Env) => {
    const restore = motionPreference(true);
    try {
      await withMount(env, {}, (m) => {
        const root = rootOf(m);
        expect(root.getAttribute('data-state')).toBe('static-frame');
        expect(root.querySelectorAll('.ab-motion').length, 'the still retains the motion layer it freezes').toBeGreaterThan(0);
        expect(root.className, 'the static frame must carry the play-state pause binding').toContain('data-[state=static-frame]:[animation-play-state:paused]');
      });
    } finally { restore(); }
  },

  // "paints a composed non-blank still and stops; content remains available"
  'animated-background-helix:2:motion:reducedMotion': async (_c: Case, env: Env) => {
    const restore = motionPreference(true);
    try {
      await withMount(env, {}, (m) => {
        const root = rootOf(m);
        expect(root.getAttribute('data-state'), 'reduced motion must stop the frame').toBe('static-frame');
        // Non-blank: the still is the complete composition, drawn from real geometry.
        expect(effectOf(m).querySelectorAll('path, circle, rect, ellipse').length, 'the reduced-motion still must paint the composition').toBeGreaterThan(1);
        // Content remains available.
        expect(m.host.querySelector('[data-part="content"]'), 'content must remain available under reduced motion').not.toBeNull();
      });
    } finally { restore(); }
  },

  // {"minW":0,"minH":0}
  'animated-background-helix:2:target:min': async (c: Case, env: Env) => {
    const { minW, minH } = c.fact as { minW: number; minH: number };
    await withMount(env, {}, (m) => {
      // The declared target is a minimum: the rendered box must hold it, measured by computed box.
      const box = rootOf(m).getBoundingClientRect();
      expect(box.width, `the rendered box ${box.width} is under the declared minimum width ${minW}`).toBeGreaterThanOrEqual(minW);
      expect(box.height, `the rendered box ${box.height} is under the declared minimum height ${minH}`).toBeGreaterThanOrEqual(minH);
    });
  },

  // null
  'animated-background-helix:3:extra-props:AnimatedBackgroundHelix': async (_c: Case, env: Env) => {
    // The declared surface is color, colors, opacity, paused -- and the standard div attributes. An undeclared
    // prop must not be consumed by the component: the frame it paints is unchanged when one is passed. The
    // fingerprint reads the surface the component OWNS and not `useId`'s per-mount ids, so it is stable.
    const fingerprint = (m: Mounted): string => {
      const effect = effectOf(m);
      const stops = [...effect.querySelectorAll('stop')].map((s) => s.getAttribute('style')).join(';');
      return `${rootOf(m).getAttribute('data-state')}|${effect.querySelectorAll('path').length}|${stops}`;
    };
    let baseline = '';
    await withMount(env, {}, (m) => { baseline = fingerprint(m); });
    await withMount(env, { variant: 'fancy', size: 'xl', tone: 'brand', appearance: 'minimal' }, (m) => {
      expect(fingerprint(m), 'an undeclared prop changed the frame the component owns -- it handles a prop the contract does not declare').toBe(baseline);
    });
  },

  // null
  'animated-background-helix:3:extra-events:AnimatedBackgroundHelix': async (_c: Case, env: Env) => {
    // The entry declares no events, so no callback the component owns may fire while it is driven. The spies
    // are the event-shaped callbacks a consumer would bind; none may be invoked. (A standard DOM handler such
    // as onClick is forwarded by ...rest and is not an event the component owns, so it is not probed here.)
    const fired: string[] = [];
    const spy = (name: string) => () => { fired.push(name); };
    await withMount(env, {
      onChange: spy('onChange'), onOpenChange: spy('onOpenChange'), onValueChange: spy('onValueChange'),
      onSelectionChange: spy('onSelectionChange'), onPauseChange: spy('onPauseChange'),
    }, (m) => {
      const root = rootOf(m);
      root.click();
      root.querySelectorAll('.ab-motion').forEach((node) => (node as SVGElement).dispatchEvent(new Event('click', { bubbles: true })));
      expect(fired, 'the component fired a callback the contract does not declare as an event').toEqual([]);
    });
  },

  // null
  'animated-background-helix:3:extra-keys:AnimatedBackgroundHelix': async (_c: Case, env: Env) => {
    // The entry declares no keys, so a driven run must write no key to storage. Intercept every write and diff.
    const writes: string[] = [];
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function (this: Storage, key: string, value: string): void { writes.push(key); return original.call(this, key, value); };
    try {
      await withMount(env, {}, (m) => {
        const root = rootOf(m);
        root.click();
        root.dispatchEvent(new Event('keydown', { bubbles: true }));
      });
      expect(writes, 'the component wrote a storage key the contract does not declare').toEqual([]);
    } finally { Storage.prototype.setItem = original; }
  },

  // {"kind":"glyph","a":"effect"}
  'animated-background-helix:geometry:glyph:effect': async (_c: Case, env: Env) => {
    await withMount(env, {}, (m) => {
      const glyph = effectOf(m);
      const root = rootOf(m);
      // A glyph against its slot: the effect is an SVG that fills the frame it is drawn in -- 100% in both axes.
      expect(glyph.getAttribute('width'), 'the glyph must fill its slot horizontally').toBe('100%');
      expect(glyph.getAttribute('height'), 'the glyph must fill its slot vertically').toBe('100%');
      // ...and its rendered box agrees with its container's.
      const slot = root.getBoundingClientRect(), art = glyph.getBoundingClientRect();
      expect(Math.abs(slot.width - art.width), 'the glyph box does not agree with its slot').toBeLessThanOrEqual(1);
      expect(Math.abs(slot.height - art.height), 'the glyph box does not agree with its slot').toBeLessThanOrEqual(1);
    });
  },

  // {"kind":"fill","a":"root"}
  'animated-background-helix:geometry:fill': async (_c: Case, env: Env) => {
    await withMount(env, {}, (m) => {
      const root = rootOf(m);
      // sizing.mode = fill: the root resolves to the frame that hosts it, never smaller than it.
      const host = m.host.getBoundingClientRect(), box = root.getBoundingClientRect();
      expect(box.width, 'a fill root must span its host width').toBeGreaterThanOrEqual(host.width - 1);
      expect(box.height, 'a fill root must span its host height').toBeGreaterThanOrEqual(host.height - 1);
    });
  },

  // {"kind":"containing-block","a":"root"}
  'animated-background-helix:geometry:containing-block': async (_c: Case, env: Env) => {
    await withMount(env, {}, (m) => {
      const root = rootOf(m);
      // The root resolves against its containing block: its box stays inside the frame, never off-canvas.
      const host = m.host.getBoundingClientRect(), box = root.getBoundingClientRect();
      expect(box.left, 'the root falls left of its containing block').toBeGreaterThanOrEqual(host.left - 1);
      expect(box.top, 'the root falls above its containing block').toBeGreaterThanOrEqual(host.top - 1);
      expect(box.right, 'the root falls right of its containing block').toBeLessThanOrEqual(host.right + 1);
      expect(box.bottom, 'the root falls below its containing block').toBeLessThanOrEqual(host.bottom + 1);
    });
  },
};
