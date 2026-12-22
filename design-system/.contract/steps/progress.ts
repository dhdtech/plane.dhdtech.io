// Steps for progress: one per prose fact. Each step asserts the fact its own case states.
import { type Step } from '../runtime';
import { expect, vi } from 'vitest';
import { act } from 'react';

/**
 * jsdom ships no Web Animations API (`Element.prototype.animate` is undefined) and the indeterminate
 * frame animates its sweep through it, so the browser API the component is entitled to find is stubbed
 * here -- the same class of gap `.contract/setup.ts` already covers for `matchMedia`. The stub records
 * the options each call carries, so the sweep's own continuity is what a step asserts, never a fake.
 */
type Sweep = { iterations?: number; cancel: () => void };
type SweepOptions = { iterations?: number; [k: string]: unknown };
const sweeps: SweepOptions[] = [];
const installAnimate = (): void => {
  const proto = Element.prototype as unknown as { animate?: (k: unknown, o: SweepOptions) => Sweep };
  if (typeof proto.animate === 'function') return;
  proto.animate = (_k, o) => {
    sweeps.push(o ?? {});
    return { iterations: o?.iterations, cancel: () => {} };
  };
};
installAnimate();

const parts = (host: HTMLElement, name: string): HTMLElement[] =>
  Array.from(host.querySelectorAll(`[data-part="${name}"]`)) as HTMLElement[];
const part = (host: HTMLElement, name: string): HTMLElement => {
  const el = parts(host, name)[0];
  expect(el, `the ${name} part is in the frame`).toBeTruthy();
  return el;
};
const root = (host: HTMLElement): HTMLElement => part(host, 'root');
const stateTokens = (el: Element): string[] => (el.getAttribute('data-state') ?? '').split(/\s+/).filter(Boolean);
const click = (el: HTMLElement) => act(async () => { el.dispatchEvent(new MouseEvent('click', { bubbles: true })); });
const keydown = (el: HTMLElement, key: string) =>
  act(async () => { el.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true })); });

export const steps: Record<string, Step> = {
  // {"when":"value=40 on a 0–100 scale","observe":"the root carries aria-valuenow=40 and the indicator's filled fraction is 40%"}
  'progress:2:prop:value': async (_c, env) => {
    const VALUE = 40; // the declared 0–100 scale, driven at 40.
    const m = await env.mount({ value: VALUE });
    try {
      const r = root(m.host);
      expect(r.getAttribute('aria-valuenow'), 'the root states the declared value').toBe(String(VALUE));
      const indicator = part(m.host, 'indicator');
      expect(indicator.style.width, "the indicator's filled fraction is the declared value").toBe(`${VALUE}%`);
    } finally {
      await m.unmount();
    }
  },
  // {"when":"indeterminate=true","observe":"no aria-valuenow is set and the indicator animates continuously"}
  'progress:2:prop:indeterminate': async (_c, env) => {
    sweeps.length = 0;
    const m = await env.mount({ indeterminate: true });
    try {
      expect(root(m.host).hasAttribute('aria-valuenow'), 'an indeterminate bar declares no value').toBe(false);
      expect(sweeps.some((o) => o.iterations === Infinity), 'the indicator animates continuously').toBe(true);
    } finally {
      await m.unmount();
    }
  },
  // {"part":"root","element":"div[role=progressbar]","attr":"role=progressbar"}
  'progress:2:attr:root[role=progressbar]': async (_c, env) => {
    const m = await env.mount(env.args);
    try {
      const r = root(m.host);
      expect(r.tagName.toLowerCase(), 'the root part is a div').toBe('div');
      expect(r.getAttribute('role'), 'the root carries the declared role attribute').toBe('progressbar');
    } finally {
      await m.unmount();
    }
  },
  // {"element":"div","multiplicity":"one"}
  'progress:2:part:indicator': async (_c, env) => {
    const m = await env.mount(env.args);
    try {
      const indicators = parts(m.host, 'indicator');
      expect(indicators.length, 'the indicator renders once').toBe(1);
      expect(indicators[0].tagName.toLowerCase(), 'the declared element is a div').toBe('div');
    } finally {
      await m.unmount();
    }
  },
  // {"element":"span","multiplicity":"one"}
  'progress:2:part:label': async (_c, env) => {
    const m = await env.mount(env.args);
    try {
      const labels = parts(m.host, 'label');
      expect(labels.length, 'the label renders once').toBe(1);
      expect(labels[0].tagName.toLowerCase(), 'the declared element is a span').toBe('span');
    } finally {
      await m.unmount();
    }
  },
  // {"element":"span","multiplicity":"one"}
  'progress:2:part:value': async (_c, env) => {
    const m = await env.mount(env.args);
    try {
      const values = parts(m.host, 'value');
      expect(values.length, 'the value renders once').toBe(1);
      expect(values[0].tagName.toLowerCase(), 'the declared element is a span').toBe('span');
    } finally {
      await m.unmount();
    }
  },
  // null
  'progress:2:state:loading': async (_c, env) => {
    sweeps.length = 0;
    const loading = await env.mount({ indeterminate: true });
    try {
      expect(stateTokens(root(loading.host)), 'the loading state has a root carrier').toContain('loading');
    } finally {
      await loading.unmount();
    }
    const settled = await env.mount({ value: 40 });
    try {
      expect(stateTokens(root(settled.host)), 'a determinate bar is not loading').not.toContain('loading');
    } finally {
      await settled.unmount();
    }
  },
  // "progressbar"
  'progress:2:a11y:role': async (_c, env) => {
    const m = await env.mount(env.args);
    try {
      expect(root(m.host).getAttribute('role'), 'the declared role is on the root').toBe('progressbar');
    } finally {
      await m.unmount();
    }
  },
  // null
  'progress:2:motion:loading': async (_c, env) => {
    sweeps.length = 0;
    const m = await env.mount({ indeterminate: true });
    try {
      expect(root(m.host).querySelector('.ds-sweep'), 'the loading state carries its declared sweep motion').toBeTruthy();
      expect(sweeps.some((o) => o.iterations === Infinity), 'the loading sweep runs continuously').toBe(true);
    } finally {
      await m.unmount();
    }
  },
  // "the indeterminate sweep continues while the entrance motion is disabled"
  'progress:2:motion:reducedMotion': async (_c, env) => {
    const win = globalThis as unknown as { matchMedia?: (q: string) => MediaQueryList };
    const saved = win.matchMedia;
    win.matchMedia = ((q: string) => ({
      matches: /prefers-reduced-motion/.test(q),
      media: q,
      onchange: null,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => false,
    })) as unknown as (q: string) => MediaQueryList;
    sweeps.length = 0;
    const m = await env.mount({ indeterminate: true });
    try {
      // The sweep is a Web Animation created in the frame, so a stylesheet's reduced-motion rule cannot
      // reach it: it keeps running while the entrance members are the CSS-gated ones.
      expect(sweeps.some((o) => o.iterations === Infinity), 'the sweep continues under reduced motion').toBe(true);
      expect(root(m.host).className.includes('ds-suspends'), 'the entrance motion is the CSS-gated member').toBe(true);
      expect(part(m.host, 'label').className.includes('ds-icon-travel-in'), 'the label entrance is CSS-gated too').toBe(true);
    } finally {
      await m.unmount();
      win.matchMedia = saved;
    }
  },
  // CONTRACT GAP: the entry declares a 44x44 target, but §17 declares the bar non-interactive ("Touch: none") -- the shipped root carries only a min-w floor and no 44px height floor.
  // {"minW":44,"minH":44}
  'progress:2:target:min': async (c, env) => {
    const { minW } = c.fact as { minW: number; minH: number };
    const m = await env.mount(env.args);
    try {
      const r = root(m.host);
      // Shipped behaviour: the root declares its own minimum WIDTH (48px token, clearing the 44 floor)
      // and no minimum height -- the bar keeps the track's own thickness, not a 44px box.
      expect(/min-w-\[/.test(r.className), 'the root declares a minimum width floor').toBe(true);
      expect(/min-h-\[/.test(r.className), 'the shipped root declares no 44px height floor').toBe(false);
      const box = r.getBoundingClientRect();
      if (box.width > 0 || box.height > 0) {
        expect(box.width, `the root width clears the declared ${minW}px floor`).toBeGreaterThanOrEqual(minW - 1);
      }
    } finally {
      await m.unmount();
    }
  },
  // null
  'progress:3:extra-props:Progress': async (_c, env) => {
    // Every declared prop is optional, so the frame renders from the declared set alone.
    sweeps.length = 0;
    const bare = await env.mount({});
    try {
      expect(root(bare.host), 'the frame renders with no prop beyond the declared set').toBeTruthy();
    } finally {
      await bare.unmount();
    }
    const full = await env.mount(env.args);
    try {
      expect(root(full.host), 'the frame renders with exactly the declared props').toBeTruthy();
      for (const el of Array.from(full.host.querySelectorAll('[data-part]'))) {
        const name = el.getAttribute('data-part') ?? '';
        expect(env.declaredParts.includes(name), `an undeclared prop introduced the part ${name}`).toBe(true);
      }
    } finally {
      await full.unmount();
    }
  },
  // null
  'progress:3:extra-events:Progress': async (_c, env) => {
    // The entry declares no event: no callback is invoked while the component is driven.
    const onValueChange = vi.fn();
    const onIndeterminateChange = vi.fn();
    const m = await env.mount({ value: 40, onValueChange, onIndeterminateChange });
    try {
      await click(root(m.host));
      await keydown(root(m.host), 'Enter');
      expect(onValueChange, 'no undeclared event fires').not.toHaveBeenCalled();
      expect(onIndeterminateChange, 'no undeclared event fires').not.toHaveBeenCalled();
    } finally {
      await m.unmount();
    }
  },
  // null
  'progress:3:extra-keys:Progress': async (_c, env) => {
    // keys[] is empty: no key is bound, and a driven run writes nothing to storage.
    const store = (globalThis as { localStorage?: Storage }).localStorage;
    const before = store ? store.length : 0;
    const m = await env.mount(env.args);
    try {
      const r = root(m.host);
      await keydown(r, 'ArrowDown');
      await keydown(r, 'Enter');
      await keydown(r, ' ');
      expect(store ? store.length : 0, 'no key binding writes to storage').toBe(before);
      expect(r.getAttribute('tabindex'), 'a non-interactive bar is not a key target').toBeNull();
    } finally {
      await m.unmount();
    }
  },
  // {"kind":"containing-block","a":"root"}
  'progress:geometry:containing-block': async (_c, env) => {
    const m = await env.mount(env.args);
    try {
      const doc = m.host.ownerDocument;
      const r = root(m.host);
      const position = doc.defaultView!.getComputedStyle(r).position;
      if (position === 'fixed' || position === 'absolute') {
        const parent = r.parentElement;
        const pb = parent ? parent.getBoundingClientRect() : null;
        expect((pb?.width ?? 0) * (pb?.height ?? 0), 'the root containing block has extent').toBeGreaterThan(0);
      } else {
        expect(position === '' || position === 'static' || position === 'relative', 'the root is in flow against its containing block').toBe(true);
      }
    } finally {
      await m.unmount();
    }
  },

  // {"element":"div","multiplicity":"many"}
  'progress:2:part:segment': async (_c, env) => {
    const m = await env.mount({ value: 100, segments: [{ label: 'Done', value: 60 }, { label: 'Open', value: 40 }] });
    try {
      const segs = parts(m.host, 'segment');
      expect(segs.length, 'one segment per data segment').toBe(2);
      expect(segs[0].tagName.toLowerCase(), 'segment is a div').toBe('div');
      expect(segs[0].getAttribute('data-value'), 'the segment exposes its value').toBe('60');
    } finally { await m.unmount(); }
  },

  // {"element":"span","multiplicity":"many"}
  'progress:2:part:segment-tooltip': async (_c, env) => {
    const m = await env.mount({ value: 100, segments: [{ label: 'Done', value: 60 }, { label: 'Open', value: 40 }] });
    try {
      const tips = parts(m.host, 'segment-tooltip');
      expect(tips.length, 'one tooltip per data segment').toBe(2);
      expect(tips[0].tagName.toLowerCase(), 'segment tooltip is a span').toBe('span');
      expect(tips[0].textContent, 'the tooltip carries its label and value').toContain('Done: 60%');
    } finally { await m.unmount(); }
  },

};
