// Steps for animated-background-undertow: one per prose fact. Each entry asserts the fact its own case states.
// The suite runs in jsdom, which lays nothing out -- so a step reads the frame's structure, its attributes and
// its inline style (what React writes), never a resolved pixel box.
import { act } from 'react';
import { type Env, type Mounted, type Step } from '../runtime';

const must = (cond: unknown, message: string): void => { if (!cond) throw new Error(message); };
const find = (scope: ParentNode, name: string): HTMLElement | null => scope.querySelector(`[data-part="${name}"]`) as HTMLElement | null;
const root = (m: Mounted): HTMLElement => {
  const el = find(m.host, 'root');
  must(el, 'the frame renders no [data-part="root"]');
  return el as HTMLElement;
};
const part = (m: Mounted, name: string): HTMLElement => {
  const el = find(m.host, name);
  must(el, `the frame renders no [data-part="${name}"]`);
  return el as HTMLElement;
};
const states = (el: HTMLElement): Set<string> => new Set((el.getAttribute('data-state') ?? '').split(/\s+/).filter(Boolean));
const paints = (m: Mounted): boolean => part(m, 'effect').innerHTML.length > 0;

const withMount = async <T>(env: Env, args: Record<string, unknown>, fn: (m: Mounted) => Promise<T> | T): Promise<T> => {
  const m = await env.mount(args);
  try { return await fn(m); } finally { await m.unmount(); }
};

/** The reduced-motion state is read off `prefers-reduced-motion`, the only driver of `static-frame`. */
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
  'animated-background-undertow:2:prop:color': async (_c, env) => {
    await withMount(env, { color: 'rgb(12, 34, 56)' }, (m) => {
      must(part(m, 'effect').innerHTML.includes('rgb(12, 34, 56)'), 'the effect does not paint the colour the color prop supplies');
    });
    await withMount(env, {}, (m) => {
      must(/var\(--color-artwork-1/.test(part(m, 'effect').innerHTML), 'an omitted color does not fall back to the design-token palette');
    });
  },

  // {"when":"colors supplies a nonempty palette of CSS colors","observe":"the effect uses this palette in order, taking precedence over color; an empty palette falls back to color then tokens"}
  'animated-background-undertow:2:prop:colors': async (_c, env) => {
    await withMount(env, { color: 'rgb(9, 9, 9)', colors: ['rgb(1, 1, 1)', 'rgb(2, 2, 2)'] }, (m) => {
      const html = part(m, 'effect').innerHTML;
      must(html.includes('rgb(1, 1, 1)') && html.includes('rgb(2, 2, 2)'), 'the effect does not paint the supplied palette');
      must(!html.includes('rgb(9, 9, 9)'), 'color is painted while a nonempty colors palette must take precedence');
    });
    await withMount(env, { color: 'rgb(9, 9, 9)', colors: ['', '  '] }, (m) => {
      must(part(m, 'effect').innerHTML.includes('rgb(9, 9, 9)'), 'an empty palette does not fall back to color');
    });
    await withMount(env, { colors: [] }, (m) => {
      must(/var\(--color-artwork-1/.test(part(m, 'effect').innerHTML), 'an empty palette with no color does not fall back to the design tokens');
    });
  },

  // {"when":"opacity changes","observe":"only the effect layer changes opacity; finite values clamp to 0..1 and nonfinite values use the default; content remains fully opaque"}
  'animated-background-undertow:2:prop:opacity': async (_c, env) => {
    const observed = async (opacity: number, want: string): Promise<void> => {
      await withMount(env, { opacity, children: 'content' }, (m) => {
        const effect = part(m, 'effect');
        must(effect.style.opacity === want, `opacity ${String(opacity)} set the effect layer to "${effect.style.opacity}", not "${want}"`);
        const content = part(m, 'content');
        must(content.style.opacity === '', 'the content slot carries an opacity of its own; only the effect layer may change opacity');
        must(getComputedStyle(content).opacity === '1', 'the content is not fully opaque');
      });
    };
    await observed(0.5, '0.5');
    await observed(5, '1');
    await observed(-3, '0');
    await observed(Number.NaN, '1');
  },

  // {"when":"paused is true","observe":"animation stops at its current frame and resumes from that frame when false"}
  'animated-background-undertow:2:prop:paused': async (_c, env) => {
    await withMount(env, { paused: true }, (m) => {
      must(states(root(m)).has('paused'), 'paused=true does not put the frame in the paused state');
      must(paints(m), 'the paused frame paints nothing; a stopped frame keeps its current frame');
    });
    await withMount(env, { paused: false }, (m) => {
      must(states(root(m)).has('running'), 'paused=false does not return the frame to the running state');
    });
  },

  // {"element":"svg","multiplicity":"one"}
  'animated-background-undertow:2:part:effect': async (_c, env) => {
    await withMount(env, {}, (m) => {
      const all = m.host.querySelectorAll('[data-part="effect"]');
      must(all.length === 1, `the frame renders ${all.length} [data-part="effect"] nodes, not one`);
      must((all[0] as Element).tagName.toLowerCase() === 'svg', 'the effect part is not the declared <svg>');
    });
  },

  // {"element":"div","multiplicity":"one"}
  'animated-background-undertow:2:part:scrim': async (_c, env) => {
    await withMount(env, {}, (m) => {
      const all = m.host.querySelectorAll('[data-part="scrim"]');
      must(all.length === 1, `the frame renders ${all.length} [data-part="scrim"] nodes, not one`);
      must((all[0] as Element).tagName.toLowerCase() === 'div', 'the scrim part is not the declared <div>');
    });
  },

  // {"element":"div","multiplicity":"one"}
  'animated-background-undertow:2:part:content': async (_c, env) => {
    await withMount(env, {}, (m) => {
      const all = m.host.querySelectorAll('[data-part="content"]');
      must(all.length === 1, `the frame renders ${all.length} [data-part="content"] nodes, not one`);
      must((all[0] as Element).tagName.toLowerCase() === 'div', 'the content part is not the declared <div>');
    });
  },

  // null
  'animated-background-undertow:2:state:running': async (_c, env) => {
    await withMount(env, {}, (m) => {
      must(states(root(m)).has('running'), 'the resting frame does not carry the running state');
      must(paints(m), 'the running state renders no perceivable frame');
    });
  },

  // null
  'animated-background-undertow:2:state:paused': async (_c, env) => {
    await withMount(env, { paused: true }, (m) => {
      must(states(root(m)).has('paused'), 'the paused state is not reachable, or carries no data-state');
    });
  },

  // null
  'animated-background-undertow:2:state:static-frame': async (_c, env) => {
    await withReducedMotion(() => withMount(env, {}, (m) => {
      must(states(root(m)).has('static-frame'), 'reduced motion does not reach the static-frame state');
    }));
  },

  // "presentation -- the effect layer is aria-hidden and the content slot carries accessible content"
  'animated-background-undertow:2:a11y:role': async (_c, env) => {
    await withMount(env, { children: 'accessible copy' }, (m) => {
      must(part(m, 'effect').getAttribute('aria-hidden') === 'true', 'the effect layer is not aria-hidden');
      must(part(m, 'scrim').getAttribute('aria-hidden') === 'true', 'the scrim is not aria-hidden');
      const content = part(m, 'content');
      must(content.getAttribute('aria-hidden') === null, 'the content slot is aria-hidden; it must carry accessible content');
      must((content.textContent ?? '').includes('accessible copy'), 'the content slot does not carry the accessible content');
    });
  },

  // null
  'animated-background-undertow:2:motion:running': async (_c, env) => {
    await withMount(env, {}, (m) => {
      must(states(root(m)).has('running'), 'the running motion state is not carried on the frame');
      must(m.host.querySelectorAll('.ab-motion').length > 0, 'the running frame carries no motion to run');
    });
  },

  // null
  'animated-background-undertow:2:motion:paused': async (_c, env) => {
    await withMount(env, { paused: true }, (m) => {
      const frame = root(m);
      must(states(frame).has('paused'), 'the paused motion state is not carried on the frame');
      must(frame.className.includes('data-[state=paused]:[animation-play-state:paused]'), 'the paused frame carries no rule that stops its motion');
      must(m.host.querySelectorAll('.ab-motion').length > 0, 'the paused frame discarded its artwork; it must keep the current frame');
    });
  },

  // null
  'animated-background-undertow:2:motion:static-frame': async (_c, env) => {
    await withReducedMotion(() => withMount(env, {}, (m) => {
      const frame = root(m);
      must(states(frame).has('static-frame'), 'the static-frame motion state is not carried on the frame');
      must(frame.className.includes('data-[state=static-frame]:[animation-play-state:paused]'), 'the static frame carries no rule that stops its motion');
    }));
  },

  // "paints a composed non-blank still and stops; content remains available"
  'animated-background-undertow:2:motion:reducedMotion': async (_c, env) => {
    await withReducedMotion(() => withMount(env, { children: 'still available' }, (m) => {
      must(states(root(m)).has('static-frame'), 'reduced motion does not stop the frame at a still');
      const drawn = m.host.querySelectorAll('[data-part="effect"] rect, [data-part="effect"] path, [data-part="effect"] circle, [data-part="effect"] stop');
      must(drawn.length > 1, 'the reduced-motion still is blank; it must paint a composed still');
      must((part(m, 'content').textContent ?? '').includes('still available'), 'content is not available in the reduced-motion still');
    }));
  },

  // {"minW":0,"minH":0}
  'animated-background-undertow:2:target:min': async (_c, env) => {
    await withMount(env, {}, (m) => {
      const frame = root(m);
      const cs = getComputedStyle(frame);
      const minW = parseFloat(cs.minWidth) || 0;
      const minH = parseFloat(cs.minHeight) || 0;
      must(minW <= 0 && minH <= 0, `the frame imposes a ${minW}x${minH} minimum target the contract does not declare`);
      must(frame.style.minWidth === '' && frame.style.minHeight === '', 'the frame sets an inline minimum the contract does not declare');
    });
  },

  // null
  'animated-background-undertow:3:extra-props:AnimatedBackgroundUndertow': async (_c, env) => {
    await withMount(env, { color: 'rgb(1, 2, 3)', colors: ['rgb(1, 2, 3)'], opacity: 0.5, paused: true }, (m) => {
      const frame = root(m);
      const names = new Set([...frame.attributes].map((a) => a.name));
      for (const declared of ['color', 'colors', 'opacity', 'paused']) {
        must(!names.has(declared), `the declared prop "${declared}" leaks onto the frame as an attribute instead of being consumed`);
      }
      const allowed = new Set(['class', 'data-ui', 'data-part', 'data-state', 'style']);
      const extra = [...names].filter((n) => !allowed.has(n));
      must(extra.length === 0, `the frame carries attribute(s) no prop declares: ${extra.join(', ')}`);
    });
  },

  // null
  'animated-background-undertow:3:extra-events:AnimatedBackgroundUndertow': async (_c, env) => {
    await withMount(env, {}, async (m) => {
      const frame = root(m);
      await act(async () => {
        frame.dispatchEvent(new MouseEvent('click', { bubbles: true }));
        frame.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
      });
      const bound = [...m.host.querySelectorAll('*')].flatMap((el) => [...el.attributes].map((a) => a.name)).filter((n) => /^on/i.test(n));
      must(bound.length === 0, `the frame binds event(s) the contract does not declare: ${bound.join(', ')}`);
    });
  },

  // null
  'animated-background-undertow:3:extra-keys:AnimatedBackgroundUndertow': async (_c, env) => {
    const store = window.localStorage;
    const writes: string[] = [];
    const original = store.setItem.bind(store);
    (store as unknown as { setItem: (k: string, v: string) => void }).setItem = (k, v) => { writes.push(String(k)); original(k, v); };
    try {
      await withMount(env, {}, async (m) => {
        await act(async () => { root(m).dispatchEvent(new MouseEvent('click', { bubbles: true })); });
      });
    } finally {
      (store as unknown as { setItem: (k: string, v: string) => void }).setItem = original;
    }
    must(writes.length === 0, `the component writes storage key(s) the contract does not declare: ${writes.join(', ')}`);
  },

  // {"kind":"glyph","a":"effect"}
  'animated-background-undertow:geometry:glyph:effect': async (_c, env) => {
    await withMount(env, {}, (m) => {
      const frame = root(m);
      const effect = part(m, 'effect');
      must(effect.parentElement === frame, 'the effect glyph is not drawn in the frame it belongs to');
      must(effect.tagName.toLowerCase() === 'svg', 'the effect part is not the declared glyph');
      const vb = (effect.getAttribute('viewBox') ?? '').split(/\s+/).map(Number);
      must(vb.length === 4 && vb[2] > 0 && vb[3] > 0, 'the effect glyph is drawn in a degenerate 0x0 viewport');
      must(effect.querySelectorAll('rect, path, circle, ellipse').length > 1, 'the effect glyph draws no artwork');
    });
  },

  // {"kind":"fill","a":"root"}
  'animated-background-undertow:geometry:fill': async (_c, env) => {
    await withMount(env, {}, (m) => {
      const cs = getComputedStyle(m.host);
      const given = m.host.clientWidth - (parseFloat(cs.paddingLeft) || 0) - (parseFloat(cs.paddingRight) || 0);
      const width = root(m).getBoundingClientRect().width;
      must(given - width <= 2, `the root is ${width}px against the ${given}px it is given; a fill-mode root tracks the room it is given`);
    });
  },

  // {"kind":"containing-block","a":"root"}
  'animated-background-undertow:geometry:containing-block': async (_c, env) => {
    await withMount(env, {}, (m) => {
      const frame = root(m);
      const parent = frame.parentElement;
      must(parent, 'the root has no containing block to resolve against');
      const position = getComputedStyle(frame).position;
      if (position === 'fixed' || position === 'absolute') {
        const pb = (parent as HTMLElement).getBoundingClientRect();
        must(pb.width * pb.height > 0, 'the pinned root resolves against a containing block with no extent');
      }
    });
  },
};
