// Steps for page-transition: one per prose fact. Replace each `unfilled` with the check the fact states -- an unfilled step FAILS.
import { expect, vi } from 'vitest';
import { act } from 'react';
import type { Env, Mounted, Step } from '../runtime';

/** The four patterns the entry declares (`pattern` is `curtain|iris|train|dive|randomize`). */
const PATTERNS: readonly string[] = ['curtain', 'iris', 'train', 'dive'];
/** The declared clamp: `duration` is clamped to 1200-2000 ms, never rejected. */
const clamp = (ms: number): number => Math.min(2000, Math.max(1200, ms));

const rootOf = (host: ParentNode): HTMLElement => host.querySelector('[data-part="root"]') as HTMLElement;
const partOf = (host: ParentNode, name: string): HTMLElement => host.querySelector(`[data-part="${name}"]`) as HTMLElement;
const pageOf = (host: ParentNode, which: 'incoming' | 'outgoing'): HTMLElement | null =>
  host.querySelector(`[data-page="${which}"]`) as HTMLElement | null;
/** The consumer's control: the wrapped outlet's own button is the router that publishes the navigation signal. */
const navBtn = (host: ParentNode): HTMLButtonElement | null => host.querySelector('section button') as HTMLButtonElement | null;
const states = (el: Element | null): string[] => (el?.getAttribute('data-state') ?? '').split(/\s+/).filter(Boolean);

const click = async (el: Element | null): Promise<void> => {
  expect(el, 'the control that drives the frame is not in the frame').not.toBeNull();
  await act(async () => { el!.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })); });
};
const drive = (host: ParentNode): Promise<void> => click(navBtn(host));

const withFrame = async (env: Env, args: Record<string, unknown>, body: (m: Mounted) => Promise<void> | void): Promise<void> => {
  const m = await env.mount(args);
  try { await body(m); } finally { await m.unmount(); }
};

/** Mount under a platform that reports `prefers-reduced-motion: reduce`, restore it after. */
const withReducedMedia = async (env: Env, args: Record<string, unknown>, body: (m: Mounted) => Promise<void> | void): Promise<void> => {
  const g = globalThis as { matchMedia?: (q: string) => MediaQueryList };
  const original = g.matchMedia;
  g.matchMedia = ((query: string) => ({
    matches: /reduce/.test(query), media: query, onchange: null,
    addEventListener: () => {}, removeEventListener: () => {}, addListener: () => {}, removeListener: () => {},
    dispatchEvent: () => false,
  })) as unknown as (q: string) => MediaQueryList;
  try { await withFrame(env, args, body); } finally { g.matchMedia = original; }
};

export const steps: Record<string, Step> = {
  // {"when":"pattern='randomize'","observe":"each navigation plays one of the four patterns, chosen at navigation time, never the pattern the previous navigation played"}
  'page-transition:2:prop:pattern': async (c, env) => {
    await withFrame(env, { ...env.args, pattern: 'randomize' }, async (m) => {
      const root = rootOf(m.host);
      // Chosen at NAVIGATION time, never at build time: nothing is drawn before the first navigation.
      expect(root.getAttribute('data-pattern'), `${c.id}: a pattern is chosen before any navigation`).toBeNull();
      const plays: Array<string | null> = [];
      for (let i = 0; i < 3; i += 1) {
        await drive(m.host);
        plays.push(root.getAttribute('data-pattern'));
      }
      for (const p of plays) expect(PATTERNS, `${c.id}: "${p}" is not one of the four declared patterns`).toContain(p);
      for (let i = 1; i < plays.length; i += 1) {
        expect(plays[i], `${c.id}: navigation ${i + 1} replayed the previous pattern "${plays[i - 1]}"`).not.toBe(plays[i - 1]);
      }
    });
  },

  // {"when":"duration is set","observe":"the transition's total run equals duration clamped to 1200-2000 ms"}
  'page-transition:2:prop:duration': async (c, env) => {
    for (const d of [1200, 1600, 2000, 300, 9999]) {
      await withFrame(env, { ...env.args, duration: d }, (m) => {
        // The frame's own clock: `--pt-half` is the declared total, halved per phase, so the total is 2x it.
        const half = rootOf(m.host).style.getPropertyValue('--pt-half');
        expect(parseFloat(half) * 2, `${c.id}: duration=${d} runs for ${parseFloat(half) * 2}ms, not the clamped ${clamp(d)}ms`).toBe(clamp(d));
      });
    }
  },

  // {"element":"div","multiplicity":"one"}
  'page-transition:2:part:overlay': async (c, env) => {
    await withFrame(env, env.args, (m) => {
      const overlays = m.host.querySelectorAll('[data-part="overlay"]');
      expect(overlays.length, `${c.id}: the frame carries ${overlays.length} overlay parts, not one`).toBe(1);
      expect(overlays[0].tagName.toLowerCase(), `${c.id}: the overlay part is not a div`).toBe('div');
    });
  },

  // null
  'page-transition:2:state:running': async (c, env) => {
    await withFrame(env, env.args, async (m) => {
      const root = rootOf(m.host);
      expect(root.getAttribute('data-state'), `${c.id}: the frame announces a run at rest`).toBeNull();
      await drive(m.host);
      expect(states(root), `${c.id}: the running state has no carrier on the root`).toContain('running');
      expect(partOf(m.host, 'overlay').hidden, `${c.id}: the running overlay is not a real layer`).toBe(false);
    });
  },

  // "presentation -- the overlay is aria-hidden and the wrapped route carries the accessible content; the non-destination page (the retained outgoing page, and the incoming page during the cover) is inert and aria-hidden, so only the destination page is in the accessibility tree and tab order while a run is in flight"
  'page-transition:2:a11y:role': async (c, env) => {
    vi.useFakeTimers();
    try {
      await withFrame(env, env.args, async (m) => {
        const overlay = partOf(m.host, 'overlay');
        expect(overlay.getAttribute('aria-hidden'), `${c.id}: the overlay is in the accessibility tree`).toBe('true');
        const resting = pageOf(m.host, 'incoming')!;
        expect((resting.textContent ?? '').trim().length > 0, `${c.id}: the wrapped route does not carry the accessible content`).toBe(true);
        expect(resting.hasAttribute('inert'), `${c.id}: the destination is out of the tab order at rest`).toBe(false);

        await drive(m.host);
        const outgoing = pageOf(m.host, 'outgoing');
        const incoming = pageOf(m.host, 'incoming')!;
        expect(outgoing, `${c.id}: the retained outgoing page is not mounted while the run is in flight`).not.toBeNull();
        expect(outgoing!.hasAttribute('inert'), `${c.id}: the retained outgoing page stays in the tab order`).toBe(true);
        expect(outgoing!.getAttribute('aria-hidden'), `${c.id}: the retained outgoing page stays in the accessibility tree`).toBe('true');
        expect(incoming.hasAttribute('inert'), `${c.id}: the incoming page stays in the tab order during the cover`).toBe(true);
        expect(incoming.getAttribute('aria-hidden'), `${c.id}: the incoming page stays in the accessibility tree during the cover`).toBe('true');

        // Run the transition to its end: the destination alone is left in the tree and the tab order. Each
        // phase is advanced and committed on its own, so the next phase's timer is scheduled before it is due.
        await act(async () => { vi.advanceTimersByTime(40); }); // pre -> cover
        await act(async () => { vi.advanceTimersByTime(700); }); // cover -> reveal
        await act(async () => { vi.advanceTimersByTime(700); }); // reveal -> end
        expect(pageOf(m.host, 'outgoing'), `${c.id}: the outgoing page survives the run's end`).toBeNull();
        expect(pageOf(m.host, 'incoming')!.hasAttribute('inert'), `${c.id}: the destination is still out of the tab order when the run ends`).toBe(false);
        expect(overlay.hidden, `${c.id}: the overlay stays in the layer stack after the run`).toBe(true);
      });
    } finally { vi.useRealTimers(); }
  },

  // null
  'page-transition:2:motion:running': async (c, env) => {
    await withFrame(env, env.args, async (m) => {
      const root = rootOf(m.host);
      expect(root.style.getPropertyValue('--pt-half').trim(), `${c.id}: the run's clock is not on the frame`).toMatch(/^\d+(?:\.\d+)?ms$/);
      await drive(m.host);
      expect(states(root), `${c.id}: the running motion has no carrier on the root`).toContain('running');
      const moving = [pageOf(m.host, 'incoming'), pageOf(m.host, 'outgoing')].filter((e): e is HTMLElement => e !== null);
      expect(moving.length, `${c.id}: both pages are not mounted while the transition runs`).toBe(2);
      for (const el of moving) expect(el.className, `${c.id}: a running page carries no motion transition`).toContain('motion-safe:transition-');
    });
  },

  // "the route swap is instant and no overlay renders"
  'page-transition:2:motion:reducedMotion': async (c, env) => {
    await withReducedMedia(env, env.args, async (m) => {
      const root = rootOf(m.host);
      await drive(m.host);
      expect(root.getAttribute('data-state'), `${c.id}: a run starts under reduced motion`).toBeNull();
      expect(root.getAttribute('data-step'), `${c.id}: the frame enters a step under reduced motion`).toBeNull();
      expect(partOf(m.host, 'overlay').hidden, `${c.id}: an overlay renders under reduced motion`).toBe(true);
      expect(pageOf(m.host, 'outgoing'), `${c.id}: a page is retained -- the swap is not instant`).toBeNull();
      // The destination is on screen immediately: the route swap is instant, never held behind a cover.
      const incoming = pageOf(m.host, 'incoming')!;
      expect(incoming.hasAttribute('inert'), `${c.id}: the destination is held out of the tab order`).toBe(false);
      expect((incoming.textContent ?? '').trim().length > 0, `${c.id}: the swapped-in route does not render`).toBe(true);
    });
  },

  // {"minW":0,"minH":0}
  'page-transition:2:target:min': async (c, env) => {
    const { minW, minH } = c.fact as { minW: number; minH: number };
    await withFrame(env, env.args, (m) => {
      const root = rootOf(m.host);
      const box = root.getBoundingClientRect();
      expect(box.width, `${c.id}: the root meets the declared ${minW}px minimum width`).toBeGreaterThanOrEqual(minW);
      expect(box.height, `${c.id}: the root meets the declared ${minH}px minimum height`).toBeGreaterThanOrEqual(minH);
      // minW=0: a frame with no width floor declares no positive minimum-width utility.
      const forced = [...root.classList].filter((t) => /^min-w-/.test(t));
      expect(forced, `${c.id}: the frame forces a width floor above the declared ${minW}px: ${forced.join(', ')}`).toEqual([]);
    });
  },

  // null
  'page-transition:3:extra-props:PageTransition': async (c, env) => {
    await withFrame(env, { ...env.args, 'data-probe': 'forwards' }, (m) => {
      const root = rootOf(m.host);
      // The declared props are CONSUMED by the component and never leak onto the node...
      for (const p of ['pattern', 'duration', 'children']) {
        expect(root.hasAttribute(p), `${c.id}: the declared prop ${p} leaks onto the node`).toBe(false);
      }
      // ...and a prop the contract does not declare is forwarded verbatim, never interpreted.
      expect(root.getAttribute('data-probe'), `${c.id}: an undeclared prop was swallowed instead of forwarded`).toBe('forwards');
    });
  },

  // null
  'page-transition:3:extra-events:PageTransition': async (c, env) => {
    const fired: string[] = [];
    const probes: Record<string, unknown> = {};
    for (const p of ['onNavigate', 'onTransitionStart', 'onTransitionEnd', 'onPlay', 'onEnter', 'onExit']) {
      probes[p] = () => fired.push(p);
    }
    await withFrame(env, { ...env.args, ...probes }, async (m) => {
      const root = rootOf(m.host);
      // Drive every surface the frame exposes, so a hidden callback the contract does not declare has a chance to fire.
      await drive(m.host);
      root.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true }));
      root.dispatchEvent(new MouseEvent('pointermove', { bubbles: true }));
      root.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    });
    expect(fired, `${c.id}: the component invokes a callback the contract does not declare`).toEqual([]);
  },

  // null
  'page-transition:3:extra-keys:PageTransition': async (c, env) => {
    const written: string[] = [];
    const proto = Storage.prototype;
    const setItem = proto.setItem;
    proto.setItem = function (this: Storage, k: string, v: string) { written.push(k); return setItem.call(this, k, v); };
    try {
      await withFrame(env, env.args, async (m) => { await drive(m.host); });
    } finally {
      proto.setItem = setItem;
    }
    expect(written, `${c.id}: the component persists a key the contract does not declare`).toEqual([]);
  },

  // {"kind":"fill","a":"root"}
  'page-transition:geometry:fill': async (c, env) => {
    await withFrame(env, env.args, (m) => {
      const root = rootOf(m.host);
      expect(root.classList.contains('w-full'), `${c.id}: the fill root does not span the width it is given`).toBe(true);
      // The room the frame is given is the host's content box (the read the generated story makes).
      const cs = getComputedStyle(m.host);
      const given = m.host.clientWidth - parseFloat(cs.paddingLeft || '0') - parseFloat(cs.paddingRight || '0');
      expect(given - root.getBoundingClientRect().width, `${c.id}: the root does not fill the room it is given`).toBeLessThanOrEqual(2);
    });
  },

  // {"kind":"containing-block","a":"root"}
  'page-transition:geometry:containing-block': async (c, env) => {
    await withFrame(env, env.args, (m) => {
      const root = rootOf(m.host);
      expect(root.classList.contains('relative'), `${c.id}: the root declares no positioning context for its layers`).toBe(true);
      expect(partOf(m.host, 'overlay').classList.contains('absolute'), `${c.id}: the overlay is not positioned against the root`).toBe(true);
      expect(pageOf(m.host, 'incoming')!.classList.contains('absolute'), `${c.id}: the page is not positioned against the root`).toBe(true);
    });
  },
};
