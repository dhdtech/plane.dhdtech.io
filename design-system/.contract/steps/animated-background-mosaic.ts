// Steps for animated-background-mosaic: one per prose fact. Every entry below asserts the fact its own case
// states, read off the shipped frame -- the `data-part` slots, the root's `data-state`, the effect svg's own
// markup. Only the contract's declared surface is imported: the runtime's step types, and nothing else.
import { expect } from 'vitest';
import { type Env, type Mounted, type Step } from '../runtime';

/** The frame's root part, the read every state case makes. */
const rootOf = (m: Mounted): HTMLElement => m.host.querySelector('[data-part="root"]') as HTMLElement;
/** A declared part of the frame. */
const partOf = (m: Mounted, name: string): Element => {
  const el = m.host.querySelector(`[data-part="${name}"]`);
  if (!el) throw new Error(`no [data-part="${name}"] in the frame`);
  return el;
};
/** The effect layer -- the `svg` the scene paints into. */
const effectOf = (m: Mounted): SVGElement => partOf(m, 'effect') as SVGElement;
/** The effect layer's own markup, where a resolved palette lands. */
const effectHtml = (m: Mounted): string => effectOf(m).outerHTML;
/** The drawn geometry the scene paints into the effect slot: a non-blank still has at least one. */
const drawn = (m: Mounted): number => effectOf(m).querySelectorAll('path, rect, circle, ellipse, polygon, polyline, line').length;
/** The states the frame is IN, read off the root's `data-state` (space separated). */
const statesOf = (m: Mounted): string[] => (rootOf(m).getAttribute('data-state') ?? '').split(/\s+/).filter(Boolean);

/** Run `body` against a fresh mount, always unmounting -- the frame never leaks into the next case. */
const withMount = async (env: Env, args: Record<string, unknown>, body: (m: Mounted) => void | Promise<void>): Promise<void> => {
  const m = await env.mount(args);
  try { await body(m); } finally { await m.unmount(); }
};

/**
 * Give the mounted frame a MEASURED box. jsdom performs no layout, so a mounted root reports `clientWidth`
 * and `clientHeight` 0 -- and the scene sizes its tile grid from exactly those (AnimatedBackgroundSvg.tsx:58),
 * so at 0x0 it paints a single tile whose seeded animation happens to be null. Supplying the box is the same
 * class of gap `setup.ts` stubs for `ResizeObserver`: a browser API the component is entitled to find, never
 * a faked behaviour. The grid, the motion hooks and the palette the scene draws are the shipped ones.
 */
const withBox = async <T>(w: number, h: number, fn: () => Promise<T>): Promise<T> => {
  const pw = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'clientWidth');
  const ph = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'clientHeight');
  Object.defineProperty(HTMLElement.prototype, 'clientWidth', { configurable: true, get() { return w; } });
  Object.defineProperty(HTMLElement.prototype, 'clientHeight', { configurable: true, get() { return h; } });
  try { return await fn(); } finally {
    if (pw) Object.defineProperty(HTMLElement.prototype, 'clientWidth', pw); else delete (HTMLElement.prototype as unknown as Record<string, unknown>).clientWidth;
    if (ph) Object.defineProperty(HTMLElement.prototype, 'clientHeight', ph); else delete (HTMLElement.prototype as unknown as Record<string, unknown>).clientHeight;
  }
};

/**
 * Pin `prefers-reduced-motion` to one value for the duration of the mount. The component reads the query on
 * mount (AnimatedBackgroundSvg.tsx:67), so the stub must be in place BEFORE `env.mount`; mirrors
 * `motionPreference` in the component's own preview. Returns the restore fn.
 */
const motionPreference = (reduce: boolean): (() => void) => {
  const original = window.matchMedia;
  window.matchMedia = ((query: string) => query.includes('prefers-reduced-motion')
    ? { matches: reduce, media: query, onchange: null, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, dispatchEvent: () => false } as unknown as MediaQueryList
    : original(query)) as typeof window.matchMedia;
  return () => { window.matchMedia = original; };
};

export const steps: Record<string, Step> = {
  // {"when":"color supplies a CSS color and colors has no usable entries","observe":"the effect uses this single-color palette; omitted color uses design tokens"}
  'animated-background-mosaic:2:prop:color': async (_c, env) => {
    // The declared palette is [color]: every ink the scene paints resolves to that one color.
    await withMount(env, { color: '#123456', colors: [] }, (m) => {
      expect(effectHtml(m), 'the single color is not the palette the effect paints').toContain('#123456');
    });
    // Omitted color (and no usable colors) falls back to the design tokens.
    await withMount(env, { color: '   ' }, (m) => {
      expect(effectHtml(m), 'an omitted color must fall back to the design tokens').toContain('var(--color-artwork-1');
    });
  },

  // {"when":"colors supplies a nonempty palette of CSS colors","observe":"the effect uses this palette in order, taking precedence over color; an empty palette falls back to color then tokens"}
  'animated-background-mosaic:2:prop:colors': async (_c, env) => {
    await withBox(800, 600, async () => {
      // A nonempty palette is used IN ORDER and takes precedence over color.
      await withMount(env, { colors: ['#aa0000', '#00bb00'], color: '#cccccc' }, (m) => {
        const html = effectHtml(m);
        expect(html, 'the palette is not used in order').toContain('#aa0000');
        expect(html, 'the second palette entry is never painted').toContain('#00bb00');
        expect(html.indexOf('#aa0000'), 'the palette is not used in order').toBeLessThan(html.indexOf('#00bb00'));
        expect(html, 'color must not leak while colors supplies a palette').not.toContain('#cccccc');
      });
      // An empty palette falls back to color.
      await withMount(env, { colors: [], color: '#dd0000' }, (m) => {
        expect(effectHtml(m), 'an empty palette must fall back to color').toContain('#dd0000');
      });
      // A palette of blank entries is not usable, so color falls through to the tokens.
      await withMount(env, { colors: ['   '] }, (m) => {
        expect(effectHtml(m), 'an unusable palette must fall back to the design tokens').toContain('var(--color-artwork-1');
      });
    });
  },

  // {"when":"opacity changes","observe":"only the effect layer changes opacity; finite values clamp to 0..1 and nonfinite values use the default; content remains fully opaque"}
  'animated-background-mosaic:2:prop:opacity': async (_c, env) => {
    const samples: Array<[number, string]> = [[0.5, '0.5'], [2, '1'], [-1, '0'], [Number.NaN, '1']];
    for (const [value, expected] of samples) {
      await withMount(env, { opacity: value, children: 'Foreground' }, (m) => {
        const effect = effectOf(m);
        const content = partOf(m, 'content') as HTMLElement;
        const scrim = partOf(m, 'scrim') as HTMLElement;
        expect(effect.style.opacity, `opacity ${String(value)} did not resolve to ${expected}`).toBe(expected);
        // Only the effect layer changes: the content slot stays fully opaque.
        expect(getComputedStyle(content).opacity, 'content must remain fully opaque').toBe('1');
        expect(scrim.style.opacity, 'the scrim must not carry the artwork opacity').toBe('');
      });
    }
  },

  // {"when":"paused is true","observe":"animation stops at its current frame and resumes from that frame when false"}
  'animated-background-mosaic:2:prop:paused': async (_c, env) => {
    await withMount(env, { paused: true }, (m) => {
      expect(statesOf(m), 'paused=true must stop the frame at its current state').toContain('paused');
      expect(statesOf(m), 'a paused frame is not running').not.toContain('running');
    });
    await withMount(env, { paused: false }, (m) => {
      expect(statesOf(m), 'paused=false must resume the frame').toContain('running');
    });
  },

  // {"element":"svg","multiplicity":"one"}
  'animated-background-mosaic:2:part:effect': async (_c, env) => {
    await withMount(env, {}, (m) => {
      const els = m.host.querySelectorAll('[data-part="effect"]');
      expect(els.length, 'the effect part is declared once').toBe(1);
      expect(els[0].tagName.toLowerCase(), 'the effect part is a declared svg').toBe('svg');
    });
  },

  // {"element":"div","multiplicity":"one"}
  'animated-background-mosaic:2:part:scrim': async (_c, env) => {
    await withMount(env, {}, (m) => {
      const els = m.host.querySelectorAll('[data-part="scrim"]');
      expect(els.length, 'the scrim part is declared once').toBe(1);
      expect(els[0].tagName.toLowerCase(), 'the scrim part is a declared div').toBe('div');
    });
  },

  // {"element":"div","multiplicity":"one"}
  'animated-background-mosaic:2:part:content': async (_c, env) => {
    await withMount(env, { children: 'Accessible content' }, (m) => {
      const els = m.host.querySelectorAll('[data-part="content"]');
      expect(els.length, 'the content part is declared once').toBe(1);
      const content = els[0] as HTMLElement;
      expect(content.tagName.toLowerCase(), 'the content part is a declared div').toBe('div');
      expect(content.textContent, 'the content slot wraps the consumer content').toContain('Accessible content');
    });
  },

  // null
  'animated-background-mosaic:2:state:running': async (_c, env) => {
    await withMount(env, {}, (m) => {
      expect(statesOf(m), 'the default frame is not in the running state').toContain('running');
    });
  },

  // null
  'animated-background-mosaic:2:state:paused': async (_c, env) => {
    await withMount(env, { paused: true }, (m) => {
      expect(statesOf(m), 'the paused state is not reachable').toContain('paused');
    });
  },

  // null
  'animated-background-mosaic:2:state:static-frame': async (_c, env) => {
    // The static frame is entered by the platform's prefers-reduced-motion setting, never by an arg.
    const restore = motionPreference(true);
    try {
      await withMount(env, {}, (m) => {
        expect(statesOf(m), 'reduced motion must reach the static-frame state').toContain('static-frame');
      });
    } finally { restore(); }
  },

  // "presentation -- the effect layer is aria-hidden and the content slot carries accessible content"
  'animated-background-mosaic:2:a11y:role': async (_c, env) => {
    await withMount(env, { children: 'Accessible content' }, (m) => {
      expect(effectOf(m).getAttribute('aria-hidden'), 'the effect layer must be aria-hidden').toBe('true');
      expect(partOf(m, 'scrim').getAttribute('aria-hidden'), 'the decorative scrim must be aria-hidden').toBe('true');
      const content = partOf(m, 'content') as HTMLElement;
      expect(content.getAttribute('aria-hidden'), 'the content slot must not be hidden from assistive tech').toBeNull();
      expect(content.textContent, 'the content slot carries the accessible content').toContain('Accessible content');
    });
  },

  // null
  'animated-background-mosaic:2:motion:running': async (_c, env) => {
    await withBox(800, 600, async () => {
      await withMount(env, {}, (m) => {
        expect(statesOf(m)).toContain('running');
        const moving = m.host.querySelectorAll('.ab-motion');
        expect(moving.length, 'a running frame declares the ambient motion').toBeGreaterThan(0);
        expect((moving[0] as HTMLElement).style.animationName, 'the running frame applies the declared motion names').toContain('ab-mosaic-');
      });
    });
  },

  // null
  'animated-background-mosaic:2:motion:paused': async (_c, env) => {
    await withBox(800, 600, async () => {
      await withMount(env, { paused: true }, (m) => {
        const root = rootOf(m);
        expect(statesOf(m)).toContain('paused');
        expect(root.querySelectorAll('.ab-motion').length, 'the frozen frame retains the motion layer it freezes').toBeGreaterThan(0);
        // The pause is carried by the state stylesheet keys on (animated-background-svg.css:6) and the
        // matching variant on the root (AnimatedBackgroundSvg.tsx:80).
        expect(root.className, 'the paused frame must carry the play-state pause binding').toContain('data-[state=paused]:[animation-play-state:paused]');
      });
    });
  },

  // null
  'animated-background-mosaic:2:motion:static-frame': async (_c, env) => {
    const restore = motionPreference(true);
    try {
      await withBox(800, 600, async () => {
        await withMount(env, {}, (m) => {
          const root = rootOf(m);
          expect(statesOf(m)).toContain('static-frame');
          expect(root.querySelectorAll('.ab-motion').length, 'the still retains the motion layer it freezes').toBeGreaterThan(0);
          expect(root.className, 'the static frame must carry the play-state pause binding').toContain('data-[state=static-frame]:[animation-play-state:paused]');
        });
      });
    } finally { restore(); }
  },

  // "paints a composed non-blank still and stops; content remains available"
  'animated-background-mosaic:2:motion:reducedMotion': async (_c, env) => {
    const restore = motionPreference(true);
    try {
      await withBox(800, 600, async () => {
        await withMount(env, { children: 'Accessible content' }, (m) => {
          expect(statesOf(m), 'reduced motion must stop the frame').toContain('static-frame');
          // Non-blank: the still is the complete composition, drawn from real geometry.
          expect(drawn(m), 'the reduced-motion still must paint the composition').toBeGreaterThan(1);
          // Content remains available.
          expect((partOf(m, 'content') as HTMLElement).textContent, 'content must remain available under reduced motion').toContain('Accessible content');
        });
      });
    } finally { restore(); }
  },

  // {"minW":0,"minH":0}
  'animated-background-mosaic:2:target:min': async (c, env) => {
    const { minW, minH } = c.fact as { minW: number; minH: number };
    await withMount(env, {}, (m) => {
      const root = rootOf(m);
      // A declared minimum of 0 is a floor the frame must not impose above: the root carries no intrinsic
      // min-size, so the target is satisfied by any measured box.
      expect(root.style.minWidth, 'the root must not impose a minimum width').toBe('');
      expect(root.style.minHeight, 'the root must not impose a minimum height').toBe('');
      const box = root.getBoundingClientRect();
      expect(box.width, `the rendered box ${box.width} is under the declared minimum width ${minW}`).toBeGreaterThanOrEqual(minW);
      expect(box.height, `the rendered box ${box.height} is under the declared minimum height ${minH}`).toBeGreaterThanOrEqual(minH);
    });
  },

  // null -- group 3: the rendered surface carries no prop the contract does not declare.
  'animated-background-mosaic:3:extra-props:AnimatedBackgroundMosaic': async (_c, env) => {
    await withMount(env, {}, (m) => {
      const allowed = new Set(['class', 'style', 'id', 'data-ui', 'data-part', 'data-state']);
      const extra = [...rootOf(m).attributes].map((a) => a.name).filter((n) => !allowed.has(n) && !n.startsWith('aria-'));
      expect(extra, 'the root carries an attribute no declared prop or hook accounts for').toEqual([]);
    });
  },

  // null -- group 3: the contract declares no events, so the frame carries no handler attribute anywhere.
  'animated-background-mosaic:3:extra-events:AnimatedBackgroundMosaic': async (_c, env) => {
    await withMount(env, {}, (m) => {
      const handlers = [...m.host.querySelectorAll('*')]
        .flatMap((el) => [...el.attributes].map((a) => a.name))
        .filter((n) => n.startsWith('on'));
      expect(handlers).toEqual([]);
    });
  },

  // null -- group 3: the contract declares no keys, so the frame invents no keyboard affordance.
  'animated-background-mosaic:3:extra-keys:AnimatedBackgroundMosaic': async (_c, env) => {
    await withMount(env, {}, (m) => {
      const frame = [...m.host.querySelectorAll('*')];
      expect(frame.some((el) => el.hasAttribute('tabindex')), 'the frame invents no tab stop').toBe(false);
      expect(frame.some((el) => el.hasAttribute('accesskey')), 'the frame invents no access key').toBe(false);
      expect(frame.some((el) => el.getAttribute('role') === 'button'), 'the frame invents no button role').toBe(false);
    });
  },

  // {"kind":"glyph","a":"effect"}
  'animated-background-mosaic:geometry:glyph:effect': async (_c, env) => {
    await withMount(env, {}, (m) => {
      const glyph = effectOf(m);
      expect(glyph.tagName.toLowerCase(), 'the effect glyph is a declared svg').toBe('svg');
      expect(drawn(m), 'the effect glyph is drawn, not blank').toBeGreaterThan(0);
      // The glyph fits the slot it is drawn in (the root); a glyph overflowing its slot is the pair's defect.
      const slot = glyph.parentElement as HTMLElement;
      const gb = glyph.getBoundingClientRect();
      const sb = slot.getBoundingClientRect();
      expect(gb.width, 'the effect glyph fits its slot').toBeLessThanOrEqual(sb.width + 1);
      expect(gb.height, 'the effect glyph fits its slot').toBeLessThanOrEqual(sb.height + 1);
    });
  },

  // {"kind":"fill","a":"root"}
  'animated-background-mosaic:geometry:fill': async (_c, env) => {
    await withMount(env, {}, (m) => {
      // A fill root hands its whole box to the effect layer, which stretches to it.
      expect(effectOf(m).getAttribute('width'), 'the effect layer fills the root width').toBe('100%');
      expect(effectOf(m).getAttribute('height'), 'the effect layer fills the root height').toBe('100%');
      expect(effectOf(m).getAttribute('preserveAspectRatio'), 'the effect layer stretches to the fill box').toBe('none');
    });
  },

  // {"kind":"containing-block","a":"root"}
  'animated-background-mosaic:geometry:containing-block': async (_c, env) => {
    await withMount(env, {}, (m) => {
      const root = rootOf(m);
      // The layers a pinned root would anchor are inside the root's own containing block, not the page.
      for (const name of ['effect', 'scrim', 'content']) expect(partOf(m, name).closest('[data-part="root"]')).toBe(root);
      const position = getComputedStyle(root).position;
      if (position === 'fixed' || position === 'absolute') {
        const pb = root.parentElement?.getBoundingClientRect();
        expect((pb?.width ?? 0) * (pb?.height ?? 0), 'the root containing block has extent').toBeGreaterThan(0);
      }
    });
  },
};
