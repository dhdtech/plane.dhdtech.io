// Steps for breadcrumb: one per prose fact. Each step asserts the fact its own case states, read off the
// case itself -- the declared element, multiplicity, role, target and geometry pair all come from `c.fact`,
// so the case that owns the fact is the one asserting it.
import { act } from 'react';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { type Step } from '../runtime';

/** The component's own source, read once: the extras group is closed by reading the code, the one
 *  instrument that can see a prop the render never touches. (The suite runs from its `--root`.) */
const SOURCE = (() => {
  for (const rel of ['breadcrumb/Breadcrumb.tsx', 'breadcrumb/Breadcrumb.ts']) {
    try {
      return readFileSync(join(process.cwd(), rel), 'utf8');
    } catch {
      /* try the next extension */
    }
  }
  return '';
})();
const INTERFACE = /interface\s+BreadcrumbProps\b[\s\S]*?\{([\s\S]*?)\}/.exec(SOURCE)?.[1] ?? '';
const DECLARED_PROPS = ['items', 'separator', 'variant', 'loading', 'backLabel', 'onBack', 'onSearch'];
const DECLARED_EVENTS = ['onBack', 'onSearch'];

/** Every node carrying `data-part="<name>"` in the frame: the mount host plus the component's own
 *  `data-ui="breadcrumb"` scope in the document, deduped. Element, not HTMLElement -- a declared `svg`
 *  part is an SVGElement and an HTMLElement filter would drop it. */
const collect = (host: HTMLElement, name: string): Element[] => {
  const scopes: Element[] = [host, ...host.ownerDocument.querySelectorAll('[data-ui="breadcrumb"]')];
  const seen = new Set<Element>();
  for (const s of scopes) {
    if (s.getAttribute('data-part') === name) seen.add(s);
    for (const el of s.querySelectorAll(`[data-part="${name}"]`)) seen.add(el);
  }
  return [...seen];
};
const tag = (el: Element): string => el.tagName.toLowerCase();

/** The declared multiplicity: `one` is exactly one node, `many` repeats. */
const multiplicity = (count: number, declared: string, id: string): void => {
  if (declared === 'one') expect(count, `${id}: one node`).toBe(1);
  else expect(count, `${id}: the part repeats`).toBeGreaterThan(1);
};

/** Dispatch a real click inside act so React handlers run. */
const click = async (el: Element): Promise<void> => {
  await act(async () => {
    el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
  });
};

/** The nodes that belong to breadcrumb's OWN frame, never a composed primitive's -- a Link or Button the
 *  component renders carries its own `data-ui`, its own motion and its own parts. */
const ownFrame = (host: HTMLElement): Element[] =>
  [host, ...host.querySelectorAll('*')].filter((el) => el.closest('[data-ui]')?.getAttribute('data-ui') === 'breadcrumb');

/** A `parts[]` step: the node carries `data-part="<name>"` with the declared element and multiplicity. */
const part = (name: string): Step => async (c, env) => {
  const fact = c.fact as { element: string; multiplicity: string };
  const m = await env.mount(env.args);
  try {
    const nodes = collect(m.host, name);
    multiplicity(nodes.length, fact.multiplicity, c.id);
    const element = String(fact.element).split('|')[0].split('[')[0];
    for (const n of nodes) expect(tag(n), `${c.id}: element ${fact.element}`).toBe(element);
  } finally {
    await m.unmount();
  }
};

export const steps: Record<string, Step> = {
  // {"when":"variant is default|dropdown|search","observe":"the dropdown toggle/panel or the search field is revealed for its variant and hidden otherwise"}
  'breadcrumb:2:prop:variant': async (c, env) => {
    const plain = await env.mount(env.args);
    try {
      expect((collect(plain.host, 'toggle')[0] as HTMLElement).hidden, `${c.id}: default variant hides the dropdown toggle`).toBe(true);
      expect((collect(plain.host, 'search')[0] as HTMLElement).hidden, `${c.id}: default variant hides the search field`).toBe(true);
    } finally {
      await plain.unmount();
    }
    const dropdown = await env.mount({ ...env.args, variant: 'dropdown' });
    try {
      const toggle = collect(dropdown.host, 'toggle')[0] as HTMLElement;
      expect(toggle.hidden, `${c.id}: dropdown variant reveals its toggle`).toBe(false);
      expect(toggle.getAttribute('aria-expanded'), `${c.id}: the dropdown starts closed`).toBe('false');
      await click(toggle);
      expect(toggle.getAttribute('aria-expanded'), `${c.id}: activating the toggle opens the path menu`).toBe('true');
      expect((collect(dropdown.host, 'panel')[0] as HTMLElement).hidden, `${c.id}: the path menu is revealed`).toBe(false);
    } finally {
      await dropdown.unmount();
    }
    const search = await env.mount({ ...env.args, variant: 'search' });
    try {
      expect((collect(search.host, 'search')[0] as HTMLElement).hidden, `${c.id}: search variant reveals the search field`).toBe(false);
    } finally {
      await search.unmount();
    }
  },
  // {"when":"loading=true","observe":"the nav carries data-state=loading and aria-busy=true and the stable skeleton is shown"}
  'breadcrumb:2:prop:loading': async (c, env) => {
    const m = await env.mount({ ...env.args, loading: true });
    try {
      const root = collect(m.host, 'root')[0];
      expect(root.getAttribute('data-state'), `${c.id}: the loading state is carried`).toContain('loading');
      expect(root.getAttribute('aria-busy'), `${c.id}: the nav is marked busy`).toBe('true');
      expect((collect(m.host, 'skeleton')[0] as HTMLElement).hidden, `${c.id}: the skeleton is shown`).toBe(false);
    } finally {
      await m.unmount();
    }
  },
  // {"when":"backLabel is set","observe":"the back control's accessible name equals backLabel and it emits onBack"}
  'breadcrumb:2:prop:backLabel': async (c, env) => {
    const seen: number[] = [];
    const m = await env.mount({ ...env.args, backLabel: 'Back to projects', onBack: () => seen.push(1) });
    try {
      const back = collect(m.host, 'back')[0] as HTMLElement;
      expect(back.hidden, `${c.id}: a labelled back control is shown`).toBe(false);
      expect(back.getAttribute('aria-label'), `${c.id}: the back name is backLabel`).toBe('Back to projects');
      await click(back);
      expect(seen.length, `${c.id}: the back control emits onBack`).toBe(1);
    } finally {
      await m.unmount();
    }
  },
  // {"when":"onBack fires","observe":"the back control emits onBack"}
  'breadcrumb:2:event:onBack': async (c, env) => {
    let fired = 0;
    const m = await env.mount({ ...env.args, onBack: () => { fired += 1; } });
    try {
      await click(collect(m.host, 'back')[0]);
      expect(fired, `${c.id}: onBack fired once`).toBe(1);
    } finally {
      await m.unmount();
    }
  },
  // {"when":"the search field changes","observe":"onSearch receives the current query"}
  'breadcrumb:2:event:onSearch': async (c, env) => {
    const seen: Array<string> = [];
    const m = await env.mount({ ...env.args, variant: 'search', onSearch: (q: string) => seen.push(q) });
    try {
      const input = collect(m.host, 'search')[0] as HTMLInputElement;
      await act(async () => {
        const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;
        setter?.call(input, 'PLANE');
        input.dispatchEvent(new Event('input', { bubbles: true }));
      });
      expect(seen, `${c.id}: onSearch reports the query`).toEqual(['PLANE']);
    } finally {
      await m.unmount();
    }
  },
  // {"element":"button","multiplicity":"one"}
  'breadcrumb:2:part:back': part('back'),
  // {"element":"div","multiplicity":"one"}
  'breadcrumb:2:part:skeleton': async (c, env) => {
    const m = await env.mount({ ...env.args, loading: true });
    try {
      const nodes = collect(m.host, 'skeleton');
      expect(nodes.length, `${c.id}: one skeleton while loading`).toBe(1);
      expect(tag(nodes[0]), `${c.id}: skeleton element`).toBe('div');
    } finally { await m.unmount(); }
  },
  // {"element":"button","multiplicity":"one"}
  'breadcrumb:2:part:toggle': part('toggle'),
  // {"element":"div[role=menu]","multiplicity":"one"}
  'breadcrumb:2:part:panel': async (c, env) => {
    const m = await env.mount({ ...env.args, variant: 'dropdown' });
    try {
      const panel = collect(m.host, 'panel');
      expect(panel.length, `${c.id}: one path menu`).toBe(1);
      expect(tag(panel[0]), `${c.id}: the path menu is a div`).toBe('div');
      expect(panel[0].getAttribute('role'), `${c.id}: the path menu declares role=menu`).toBe('menu');
    } finally {
      await m.unmount();
    }
  },
  // {"element":"input","multiplicity":"one"}
  'breadcrumb:2:part:search': part('search'),
  // {"part":"panel","element":"div[role=menu]","attr":"role=menu"}
  'breadcrumb:2:attr:panel[role=menu]': async (c, env) => {
    const m = await env.mount({ ...env.args, variant: 'dropdown' });
    try {
      const panel = collect(m.host, 'panel')[0];
      expect(panel.getAttribute('role'), `${c.id}: panel role=menu`).toBe('menu');
    } finally {
      await m.unmount();
    }
  },
  // {"state":"loading"}
  'breadcrumb:2:state:loading': async (c, env) => {
    const m = await env.mount({ ...env.args, loading: true });
    try {
      const carriers = [...m.host.querySelectorAll('[data-state~="loading"]')];
      expect(carriers.length, `${c.id}: the loading state reaches data-state`).toBeGreaterThan(0);
      expect(carriers.some((el) => el.getAttribute('aria-busy') === 'true'), `${c.id}: loading exposes aria-busy`).toBe(true);
    } finally {
      await m.unmount();
    }
  },
  // {"when":"items has three entries","observe":"three item parts render and the last carries aria-current=page"}
  'breadcrumb:2:prop:items': async (c, env) => {
    // The fact's own `when`: three entries -- a path short enough that the frame never collapses it.
    const items = [
      { label: 'Alpha', href: '/a' },
      { label: 'Beta', href: '/b' },
      { label: 'Gamma' },
    ];
    const m = await env.mount({ items });
    try {
      const crumbs = collect(m.host, 'item');
      expect(crumbs.length, `${c.id}: three item parts`).toBe(3);
      expect(crumbs[crumbs.length - 1].getAttribute('aria-current'), `${c.id}: the last crumb is where the reader is`).toBe('page');
    } finally {
      await m.unmount();
    }
  },
  // {"when":"separator='/'","observe":"each separator part renders / and is hidden from assistive tech"}
  'breadcrumb:2:prop:separator': async (c, env) => {
    const fact = c.fact as { when: string };
    const sep = /separator='([^']*)'/.exec(fact.when)?.[1] ?? '/';
    const items = [
      { label: 'Alpha', href: '/a' },
      { label: 'Beta', href: '/b' },
      { label: 'Gamma' },
    ];
    const m = await env.mount({ items, separator: sep });
    try {
      const separators = collect(m.host, 'separator');
      expect(separators.length, `${c.id}: the frame carries separators`).toBeGreaterThan(0);
      for (const s of separators) {
        expect(s.textContent, `${c.id}: the separator renders ${sep}`).toBe(sep);
        expect(s.getAttribute('aria-hidden'), `${c.id}: a separator is decoration, hidden from assistive tech`).toBe('true');
      }
    } finally {
      await m.unmount();
    }
  },
  // {"element":"a","multiplicity":"many"}
  'breadcrumb:2:part:item': part('item'),
  // {"element":"span","multiplicity":"many"}
  'breadcrumb:2:part:separator': part('separator'),
  // {"element":"svg","multiplicity":"many"}
  'breadcrumb:2:part:icon': part('icon'),
  // {"element":"span","multiplicity":"many"}
  'breadcrumb:2:part:label': part('label'),
  // {"element":"button","multiplicity":"one"}
  'breadcrumb:2:part:overflow': part('overflow'),
  // {"element":"li","multiplicity":"many"}
  'breadcrumb:2:part:path-item': part('path-item'),
  // null -- the state `current`: reachable, and rendering its declared perceivable form
  'breadcrumb:2:state:current': async (c, env) => {
    const m = await env.mount(env.args);
    try {
      const carriers = [...m.host.querySelectorAll('[data-state~="current"]')];
      expect(carriers.length, `${c.id}: the current crumb reaches data-state~=current`).toBeGreaterThan(0);
      expect(carriers.some((el) => el.getAttribute('aria-current') === 'page'), `${c.id}: the state renders its perceivable form`).toBe(true);
    } finally {
      await m.unmount();
    }
  },
  // "navigation"
  'breadcrumb:2:a11y:role': async (c, env) => {
    const m = await env.mount(env.args);
    try {
      const root = m.host.querySelector('[data-part="root"]');
      expect(root, `${c.id}: the root part is in the frame`).toBeTruthy();
      expect(tag(root as Element), `${c.id}: the landmark is a nav`).toBe('nav');
      expect((root as Element).getAttribute('role'), `${c.id}: the declared role`).toBe(String(c.fact));
    } finally {
      await m.unmount();
    }
  },
  // "moves through the crumb links"
  'breadcrumb:2:keyboard:Tab': async (c, env) => {
    const m = await env.mount(env.args);
    try {
      // Tab reaches the crumb links: a crumb that leads somewhere is a native anchor with an href, and so
      // is a tab stop; the overflow control is one too. The current crumb is where the reader is and is
      // deliberately not a tab stop.
      const stops = [
        ...collect(m.host, 'item').filter((el) => tag(el) === 'a' && el.hasAttribute('href')),
        // A frame wide enough to show every crumb hides the overflow control, so it is not a tab stop there.
        ...collect(m.host, 'overflow').filter((el) => el.closest('[hidden]') === null),
      ];
      expect(stops.length, `${c.id}: the crumb links are tab stops`).toBeGreaterThan(0);
      for (const el of stops) {
        (el as HTMLElement).focus();
        expect(document.activeElement, `${c.id}: Tab reaches ${tag(el)}`).toBe(el);
      }
      const current = collect(m.host, 'item').find((el) => el.getAttribute('aria-current') === 'page');
      if (current) expect(current.hasAttribute('href'), `${c.id}: the current crumb is not a tab stop`).toBe(false);
    } finally {
      await m.unmount();
    }
  },
  // "follows the focused crumb"
  'breadcrumb:2:keyboard:Enter': async (c, env) => {
    const m = await env.mount(env.args);
    try {
      const link = collect(m.host, 'item').find((el) => tag(el) === 'a' && el.hasAttribute('href')) as HTMLElement | undefined;
      expect(link, `${c.id}: a crumb leads somewhere`).toBeTruthy();
      const target = link as HTMLElement;
      target.focus();
      const event = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true });
      await act(async () => {
        target.dispatchEvent(event);
      });
      // A crumb with a destination is followed: nothing cancels the anchor's own activation.
      expect(event.defaultPrevented, `${c.id}: Enter follows the focused crumb`).toBe(false);
      expect(target.getAttribute('href'), `${c.id}: the crumb names the destination it follows`).toBeTruthy();
    } finally {
      await m.unmount();
    }
  },
  // "no motion"
  'breadcrumb:2:motion:reducedMotion': async (c, env) => {
    expect(c.fact, `${c.id}: the contract declares the reduced-motion path`).toBe('no motion');
    const m = await env.mount(env.args);
    try {
      // No motion runs when motion is not wanted: within breadcrumb's OWN frame every animation utility is
      // gated behind `motion-safe:`, and nothing animates from an inline style. A composed primitive's own
      // motion belongs to that primitive, so the frame is scoped to this component's own `data-ui`.
      const frame = ownFrame(m.host);
      const tokens = frame.flatMap((el) => (el.getAttribute('class') ?? '').split(/\s+/).filter(Boolean));
      const unconditional = tokens.filter((t) => t.includes('animate-') && !t.includes('motion-safe:'));
      expect(unconditional, `${c.id}: no animation runs ungated`).toEqual([]);
      const inline = frame.filter((el) => /(^|;)\s*(animation|transition)\s*:/.test(el.getAttribute('style') ?? ''));
      expect(inline, `${c.id}: no element animates from inline style`).toEqual([]);
    } finally {
      await m.unmount();
    }
  },
  // {"minW":44,"minH":44}
  'breadcrumb:2:target:min': async (c, env) => {
    const fact = c.fact as { minW: number; minH: number };
    const m = await env.mount(env.args);
    try {
      const crumbs = collect(m.host, 'item');
      expect(crumbs.length, `${c.id}: an interactive crumb is in the frame`).toBeGreaterThan(0);
      for (const el of crumbs) {
        const cls = el.getAttribute('class') ?? '';
        expect(cls, `${c.id}: the crumb keeps the ${fact.minW}px width floor`).toContain(`min-w-[var(--component-field-height)]`);
        expect(cls, `${c.id}: the crumb keeps the ${fact.minH}px height floor`).toContain(`min-h-[var(--component-field-height)]`);
      }
    } finally {
      await m.unmount();
    }
  },
  // null -- no extras: the props the component accepts are the ones the contract declares
  'breadcrumb:3:extra-props:Breadcrumb': async (c) => {
    expect(SOURCE.length, `${c.id}: the component source is readable`).toBeGreaterThan(0);
    const names = [...INTERFACE.matchAll(/(?:^|\n)\s*([A-Za-z_$][\w$]*)\s*\??\s*:/g)].map((m) => m[1]);
    const extra = names.filter((n) => !DECLARED_PROPS.includes(n));
    expect(extra, `${c.id}: the component accepts no prop the contract does not declare`).toEqual([]);
  },
  // null -- no extras: no callback the contract does not declare
  'breadcrumb:3:extra-events:Breadcrumb': async (c) => {
    expect(SOURCE.length, `${c.id}: the component source is readable`).toBeGreaterThan(0);
    const handlers = [...INTERFACE.matchAll(/(?:^|\n)\s*(on[A-Z][\w$]*)\s*\??\s*:/g)].map((m) => m[1]);
    const extra = handlers.filter((n) => !DECLARED_EVENTS.includes(n));
    expect(extra, `${c.id}: the component declares no event the contract does not`).toEqual([]);
  },
  // null -- no extras: no stored key the contract does not declare
  'breadcrumb:3:extra-keys:Breadcrumb': async (c) => {
    expect(SOURCE.length, `${c.id}: the component source is readable`).toBeGreaterThan(0);
    const storage = SOURCE.match(/\b(?:localStorage|sessionStorage|indexedDB|document\.cookie)\b/g) ?? [];
    expect(storage, `${c.id}: the component persists no key the contract does not declare`).toEqual([]);
  },
  // {"kind":"glyph","a":"icon"}
  'breadcrumb:geometry:glyph:icon': async (c, env) => {
    const fact = c.fact as { a: string };
    const m = await env.mount(env.args);
    try {
      const a = collect(m.host, fact.a)[0];
      expect(a, `${c.id}: the ${fact.a} part is in the frame`).toBeTruthy();
      const slot = (a as Element).parentElement as HTMLElement;
      expect(slot, `${c.id}: the ${fact.a} has a slot`).toBeTruthy();
      const own = tag(a) === 'svg';
      const glyph = own ? a : a.querySelector('svg');
      expect(glyph, `${c.id}: the ${fact.a} slot holds a glyph`).not.toBeNull();
      // The slot constrains its glyph, which is what keeps the separator's centre equal to the label's.
      expect((glyph as Element).getAttribute('class') ?? '', `${c.id}: the glyph is sized by its own slot token`).toMatch(/size-\[var\(--icon-size-sm\)\]|size-full/);
      const gb = (glyph as Element).getBoundingClientRect();
      const sb = slot.getBoundingClientRect();
      expect(gb.width, `${c.id}: the glyph fits its slot`).toBeLessThanOrEqual(sb.width + 1);
      expect(gb.height, `${c.id}: the glyph fits its slot`).toBeLessThanOrEqual(sb.height + 1);
    } finally {
      await m.unmount();
    }
  },
  // {"kind":"scroll","a":"overflow"}
  'breadcrumb:geometry:scroll:overflow': async (c, env) => {
    const fact = c.fact as { a: string };
    const m = await env.mount(env.args);
    try {
      const a = collect(m.host, fact.a)[0] as HTMLElement | undefined;
      expect(a, `${c.id}: the ${fact.a} part is in the frame`).toBeTruthy();
      const el = a as HTMLElement;
      expect(el.scrollHeight - el.clientHeight, `${c.id}: the ${fact.a} does not scroll inside its own box`).toBeLessThanOrEqual(1);
    } finally {
      await m.unmount();
    }
  },
  // {"kind":"fill","a":"root"}
  'breadcrumb:geometry:fill': async (c, env) => {
    const fact = c.fact as { a: string };
    const m = await env.mount(env.args);
    try {
      const root = m.host.querySelector('[data-part="root"]') as HTMLElement | null;
      expect(root, `${c.id}: the ${fact.a} part is in the frame`).toBeTruthy();
      const cs = m.host.ownerDocument.defaultView!.getComputedStyle(m.host);
      const given = m.host.clientWidth - parseFloat(cs.paddingLeft || '0') - parseFloat(cs.paddingRight || '0');
      expect(given - (root as HTMLElement).getBoundingClientRect().width, `${c.id}: the ${fact.a} fills the room it is given`).toBeLessThanOrEqual(2);
    } finally {
      await m.unmount();
    }
  },
  // {"kind":"containing-block","a":"root"}
  'breadcrumb:geometry:containing-block': async (c, env) => {
    const m = await env.mount(env.args);
    try {
      const root = m.host.querySelector('[data-part="root"]') as HTMLElement | null;
      expect(root, `${c.id}: the root part is in the frame`).toBeTruthy();
      const el = root as HTMLElement;
      const cs = m.host.ownerDocument.defaultView!.getComputedStyle(el);
      if (['fixed', 'absolute'].includes(cs.position)) {
        const pb = el.parentElement?.getBoundingClientRect() ?? null;
        expect((pb?.width ?? 0) * (pb?.height ?? 0), `${c.id}: the root's containing block has extent`).toBeGreaterThan(0);
      }
    } finally {
      await m.unmount();
    }
  },
};
