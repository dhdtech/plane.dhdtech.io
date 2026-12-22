// Steps for animated-background-dunes: one per prose fact. Each entry asserts the fact its own case states.
// Only the contract's declared export is imported (none here -- the fixture mount is used); the effect's
// palette, opacity and states are read off the rendered frame, never from an undeclared helper export.
import type { Step } from '../runtime';

const must = (cond: unknown, msg: string): void => { if (!cond) throw new Error(msg); };
const rootOf = (host: HTMLElement): HTMLElement => {
  const r = host.querySelector('[data-part="root"]') as HTMLElement | null;
  must(r, 'the frame has no [data-part="root"]');
  return r as HTMLElement;
};
const one = (host: HTMLElement, name: string, tag: string): HTMLElement => {
  const els = host.querySelectorAll(`[data-part="${name}"]`);
  must(els.length === 1, `[data-part="${name}"] is declared multiplicity "one" but renders ${els.length}`);
  must(els[0].tagName.toLowerCase() === tag, `[data-part="${name}"] is declared as <${tag}> but renders <${els[0].tagName.toLowerCase()}>`);
  return els[0] as HTMLElement;
};
const effectOf = (host: HTMLElement): SVGElement => one(host, 'effect', 'svg') as unknown as SVGElement;
const tokensOf = (el: Element | null): Set<string> => new Set((el?.getAttribute('data-state') ?? '').split(/\s+/).filter(Boolean));

/** Mount the frame with the platform's prefers-reduced-motion set to `matches`, then restore the stub. */
const withReducedMotion = async <T,>(run: () => Promise<T>): Promise<T> => {
  const win = window as unknown as { matchMedia: (query: string) => MediaQueryList };
  const previous = win.matchMedia;
  win.matchMedia = ((query: string) => ({
    matches: /prefers-reduced-motion/.test(query), media: query, onchange: null,
    addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, dispatchEvent() { return false; },
  })) as unknown as (query: string) => MediaQueryList;
  try { return await run(); } finally { win.matchMedia = previous; }
};

const OPEN = (str: string) => (str.match(/var\(--color-artwork-\d/g) ?? []).length;

export const steps: Record<string, Step> = {
  // {"when":"color supplies a CSS color and colors has no usable entries","observe":"the effect uses this single-color palette; omitted color uses design tokens"}
  'animated-background-dunes:2:prop:color': async (_c, env) => {
    const single = await env.mount({ color: 'rgb(1, 2, 3)' });
    const html = effectOf(single.host).outerHTML;
    must(html.includes('rgb(1, 2, 3)'), 'the effect does not use the single color rgb(1, 2, 3) supplied as color');
    must(OPEN(html) === 0, 'the effect still reads --color-artwork tokens while a single color was supplied');
    await single.unmount();
    const omitted = await env.mount({});
    must(OPEN(effectOf(omitted.host).outerHTML) > 0, 'an omitted color does not fall back to the design tokens');
    await omitted.unmount();
  },
  // {"when":"colors supplies a nonempty palette of CSS colors","observe":"the effect uses this palette in order, taking precedence over color; an empty palette falls back to color then tokens"}
  'animated-background-dunes:2:prop:colors': async (_c, env) => {
    const palette = await env.mount({ color: 'rgb(1, 2, 3)', colors: ['rgb(4, 5, 6)', 'rgb(7, 8, 9)'] });
    const html = effectOf(palette.host).outerHTML;
    const first = html.indexOf('rgb(4, 5, 6)'), second = html.indexOf('rgb(7, 8, 9)');
    must(first >= 0 && second >= 0, 'the effect does not use both colors supplied in the palette');
    must(first < second, 'the palette is not used in the supplied order');
    must(!html.includes('rgb(1, 2, 3)'), 'the colors palette does not take precedence over color');
    await palette.unmount();
    const empty = await env.mount({ color: 'rgb(1, 2, 3)', colors: [] });
    must(effectOf(empty.host).outerHTML.includes('rgb(1, 2, 3)'), 'an empty colors palette does not fall back to color');
    await empty.unmount();
    const tokens = await env.mount({ colors: [] });
    must(OPEN(effectOf(tokens.host).outerHTML) > 0, 'an empty palette with no color does not fall back to the design tokens');
    await tokens.unmount();
  },
  // {"when":"opacity changes","observe":"only the effect layer changes opacity; finite values clamp to 0..1 and nonfinite values use the default; content remains fully opaque"}
  'animated-background-dunes:2:prop:opacity': async (_c, env) => {
    const at = async (value: number, expected: string, why: string) => {
      const m = await env.mount({ opacity: value, children: 'KEEP' });
      const effect = effectOf(m.host) as unknown as HTMLElement;
      must(effect.style.opacity === expected, `opacity=${String(value)} paints the effect at ${effect.style.opacity}, expected ${expected} (${why})`);
      const content = one(m.host, 'content', 'div');
      must(content.textContent === 'KEEP', 'the content slot did not survive the opacity change');
      must(content.style.opacity === '', 'the content slot is not fully opaque -- it carries its own opacity');
      await m.unmount();
    };
    await at(0.4, '0.4', 'finite values pass through');
    await at(2, '1', 'finite values clamp up to 1');
    await at(-1, '0', 'finite values clamp down to 0');
    await at(Number.NaN, '1', 'nonfinite uses the default 1');
    await at(Number.POSITIVE_INFINITY, '1', 'nonfinite uses the default 1');
  },
  // {"when":"paused is true","observe":"animation stops at its current frame and resumes from that frame when false"}
  'animated-background-dunes:2:prop:paused': async (_c, env) => {
    const paused = await env.mount({ paused: true });
    const proot = rootOf(paused.host);
    must(tokensOf(proot).has('paused'), 'paused=true does not put the frame in the paused state');
    must(proot.className.includes('animation-play-state:paused'), 'the paused frame carries no animation-play-state:paused rule');
    await paused.unmount();
    const running = await env.mount({ paused: false });
    must(tokensOf(rootOf(running.host)).has('running'), 'paused=false does not resume the frame to running');
    await running.unmount();
  },
  // {"element":"svg","multiplicity":"one"}
  'animated-background-dunes:2:part:effect': async (_c, env) => {
    const m = await env.mount({});
    const effect = effectOf(m.host);
    must(effect.tagName.toLowerCase() === 'svg', 'the effect part is not an <svg>');
    await m.unmount();
  },
  // {"element":"div","multiplicity":"one"}
  'animated-background-dunes:2:part:scrim': async (_c, env) => {
    const m = await env.mount({});
    one(m.host, 'scrim', 'div');
    await m.unmount();
  },
  // {"element":"div","multiplicity":"one"}
  'animated-background-dunes:2:part:content': async (_c, env) => {
    const m = await env.mount({});
    one(m.host, 'content', 'div');
    await m.unmount();
  },
  // null -- the state running is carried by the frame's own root
  'animated-background-dunes:2:state:running': async (_c, env) => {
    const m = await env.mount({});
    must(tokensOf(rootOf(m.host)).has('running'), 'the resting frame does not carry the running state');
    await m.unmount();
  },
  // null -- the state paused is carried while paused is true
  'animated-background-dunes:2:state:paused': async (_c, env) => {
    const m = await env.mount({ paused: true });
    must(tokensOf(rootOf(m.host)).has('paused'), 'the frame while paused does not carry the paused state');
    await m.unmount();
  },
  // null -- the state static-frame is entered by the platform's reduced-motion preference
  'animated-background-dunes:2:state:static-frame': async (_c, env) => {
    await withReducedMotion(async () => {
      const m = await env.mount({});
      must(tokensOf(rootOf(m.host)).has('static-frame'), 'under prefers-reduced-motion the frame does not carry the static-frame state');
      await m.unmount();
    });
  },
  // "presentation -- the effect layer is aria-hidden and the content slot carries accessible content"
  'animated-background-dunes:2:a11y:role': async (_c, env) => {
    const m = await env.mount({ children: 'Accessible' });
    const effect = effectOf(m.host);
    must(effect.getAttribute('aria-hidden') === 'true', 'the effect layer is not aria-hidden');
    const scrim = one(m.host, 'scrim', 'div');
    must(scrim.getAttribute('aria-hidden') === 'true', 'the scrim layer is not aria-hidden');
    const content = one(m.host, 'content', 'div');
    must(content.getAttribute('aria-hidden') === null, 'the content slot is aria-hidden -- it is the accessible surface');
    must(content.textContent === 'Accessible', 'the content slot does not carry the accessible content');
    await m.unmount();
  },
  // null -- the running motion: the ambient layers animate
  'animated-background-dunes:2:motion:running': async (_c, env) => {
    const m = await env.mount({});
    const root = rootOf(m.host);
    must(tokensOf(root).has('running'), 'the resting frame is not in the running motion state');
    const animated = effectOf(m.host).querySelectorAll('.ab-motion');
    must(animated.length > 0, 'the running effect carries no ambient (ab-motion) layer to animate');
    const styled = Array.from(animated).some((el) => (el as HTMLElement).style.animationName !== '');
    must(styled, 'the ambient layers carry no animation to run');
    await m.unmount();
  },
  // null -- the paused motion: the ambient layers stop at their current frame
  'animated-background-dunes:2:motion:paused': async (_c, env) => {
    const m = await env.mount({ paused: true });
    const root = rootOf(m.host);
    must(tokensOf(root).has('paused'), 'the paused frame is not in the paused motion state');
    must(root.className.includes('animation-play-state:paused'), 'the paused frame carries no play-state rule to stop the ambient layers');
    await m.unmount();
  },
  // null -- the static-frame motion: the ambient layers are held still
  'animated-background-dunes:2:motion:static-frame': async (_c, env) => {
    await withReducedMotion(async () => {
      const m = await env.mount({});
      const root = rootOf(m.host);
      must(tokensOf(root).has('static-frame'), 'under reduced motion the frame is not in the static-frame motion state');
      must(root.className.includes('animation-play-state:paused'), 'the static frame carries no play-state rule to hold the ambient layers still');
      await m.unmount();
    });
  },
  // "paints a composed non-blank still and stops; content remains available"
  'animated-background-dunes:2:motion:reducedMotion': async (_c, env) => {
    await withReducedMotion(async () => {
      const m = await env.mount({ children: 'Still' });
      const effect = effectOf(m.host);
      const primitives = effect.querySelectorAll('path,circle,rect,ellipse,polygon').length;
      must(primitives > 0, 'under reduced motion the effect paints a blank still');
      must(tokensOf(rootOf(m.host)).has('static-frame'), 'under reduced motion the still does not stop (no static-frame state)');
      const content = one(m.host, 'content', 'div');
      must(content.textContent === 'Still', 'under reduced motion the content is not available');
      await m.unmount();
    });
  },
  // {"minW":0,"minH":0}
  'animated-background-dunes:2:target:min': async (_c, env) => {
    const m = await env.mount({});
    const cs = getComputedStyle(rootOf(m.host));
    const minW = Number.parseFloat(cs.minWidth || '0') || 0, minH = Number.parseFloat(cs.minHeight || '0') || 0;
    must(minW <= 0, `the root enforces a minimum width of ${String(minW)}; the declared target minimum is 0`);
    must(minH <= 0, `the root enforces a minimum height of ${String(minH)}; the declared target minimum is 0`);
    await m.unmount();
  },
  // null -- the component declares no prop beyond the contract
  'animated-background-dunes:3:extra-props:AnimatedBackgroundDunes': async (_c, env) => {
    const m = await env.mount({ color: '#fff', colors: ['#000'], opacity: 0.5, paused: false });
    const root = rootOf(m.host);
    const allowed = new Set(['class', 'style', 'data-ui', 'data-part', 'data-state']);
    const foreign = root.getAttributeNames().filter((name) => !allowed.has(name));
    must(foreign.length === 0, `the root carries undeclared attributes: ${foreign.join(', ')}`);
    must(root.getAttribute('color') === null && root.getAttribute('colors') === null && root.getAttribute('opacity') === null && root.getAttribute('paused') === null, 'a declared prop leaked onto the DOM as an attribute');
    await m.unmount();
  },
  // null -- the component declares no event beyond the contract (events is empty)
  'animated-background-dunes:3:extra-events:AnimatedBackgroundDunes': async (_c, env) => {
    const declared = ['running', 'paused', 'static-frame'];
    const m = await env.mount({ onClick: () => {}, onChange: () => {} });
    const tokens = [...tokensOf(rootOf(m.host))];
    must(tokens.length > 0, 'the frame carries no data-state');
    const extra = tokens.filter((t) => !declared.includes(t));
    must(extra.length === 0, `the frame carries event-driven states the contract does not declare: ${extra.join(', ')}`);
    await m.unmount();
  },
  // null -- the component declares no key binding beyond the contract (keys is empty)
  'animated-background-dunes:3:extra-keys:AnimatedBackgroundDunes': async (_c, env) => {
    const m = await env.mount({});
    const root = rootOf(m.host);
    must(root.getAttribute('tabindex') === null, 'the background is focusable -- it declares no key binding');
    must(root.getAttribute('role') === null, 'the background carries a role that would bind keys');
    const before = root.getAttribute('data-state');
    root.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    root.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    must(root.getAttribute('data-state') === before, 'a key the contract does not declare changed the frame');
    await m.unmount();
  },
  // {"kind":"glyph","a":"effect"}
  'animated-background-dunes:geometry:glyph:effect': async (_c, env) => {
    const m = await env.mount({});
    const effect = effectOf(m.host);
    must(effect.getAttribute('viewBox') !== null, 'the effect glyph is drawn with no viewBox');
    must(effect.getAttribute('width') === '100%' && effect.getAttribute('height') === '100%', 'the effect glyph does not fit the slot it is drawn in');
    must(effect.querySelectorAll('path,circle,rect,ellipse,polygon').length > 0, 'the effect glyph slot is empty');
    await m.unmount();
  },
  // {"kind":"fill","a":"root"}
  'animated-background-dunes:geometry:fill': async (_c, env) => {
    const m = await env.mount({});
    const host = m.host;
    const root = rootOf(host);
    const cs = getComputedStyle(host);
    const given = host.clientWidth - (Number.parseFloat(cs.paddingLeft || '0') || 0) - (Number.parseFloat(cs.paddingRight || '0') || 0);
    const filled = root.getBoundingClientRect().width;
    must(given - filled <= 2, `the root fills ${String(filled)}px of the ${String(given)}px it is given`);
    must(root.className.includes('ab-svg-root'), 'the root does not carry the fill sizing rule');
    await m.unmount();
  },
  // {"kind":"containing-block","a":"root"}
  'animated-background-dunes:geometry:containing-block': async (_c, env) => {
    const m = await env.mount({});
    const root = rootOf(m.host);
    const parent = root.parentElement;
    must(parent, 'the root has no containing block');
    const position = getComputedStyle(root).position;
    if (position === 'fixed' || position === 'absolute') {
      const pb = (parent as HTMLElement).getBoundingClientRect();
      must(pb.width * pb.height > 0, 'the pinned root resolves against a containing block with no extent');
    }
    await m.unmount();
  },
};
