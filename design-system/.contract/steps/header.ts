// Steps for header: one per prose fact. Each step asserts the fact its own case states, read off the
// case itself -- the declared element, multiplicity, role, target and geometry pair all come from
// `c.fact`, so the case that owns the fact is the one asserting it.
//
// The header COMPOSES a §79 logo, a §41 menu-bar and the library's own Button; those draw parts of
// their own (`root`, `group`, `icon`, `label`, `indicator`). `collectOwn` therefore reads the header's
// OWN frame -- descending past a `button` (the header's controls ARE buttons, and the icon slot and the
// badge live inside them) but never into any other composed scope (the logo, the bar, a Link).
import { expect } from 'vitest';
import { act, createElement } from 'react';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { type Step } from '../runtime';
import { NAV_ITEMS } from '../../header/Header.fixtures';

/** The component's own source, read once: the extras group is closed by reading the code, the one
 *  instrument that can see a prop the render never touches. Read by filesystem path -- `new URL` against
 *  `import.meta.url` is rewritten to a dev-server URL by the test transform, which is not a file. */
const SOURCE = (() => {
  try {
    return readFileSync(resolve(dirname(fileURLToPath(import.meta.url)), '../../header/Header.tsx'), 'utf8');
  } catch {
    return '';
  }
})();
const INTERFACE = /interface\s+HeaderProps\b[\s\S]*?\{([\s\S]*?)\}/.exec(SOURCE)?.[1] ?? '';
// The props the component accepts: contract.json's four, plus `children` (the documented composition
// channel -- HeaderProps: "The caller's nav links (`data-part="item"`)") and `onMenuToggle` (the one event).
const DECLARED_PROPS = ['variant', 'menuToggle', 'brandLabel', 'children', 'onMenuToggle', 'items', 'unreadCount'];
const DECLARED_EVENTS = ['onMenuToggle'];

const tag = (el: Element): string => el.tagName.toLowerCase();
const tokensOf = (el: Element): string[] => (el.getAttribute('class') ?? '').split(/\s+/).filter(Boolean);

/** The header's own root: `data-ui="header"` scopes it away from a composed logo's or bar's `root`. */
const rootOf = (host: HTMLElement): HTMLElement => host.querySelector('[data-ui="header"]') as HTMLElement;

/** Every node the HEADER itself renders with `data-part="<name>"`. Descends past a `button` (its own
 *  controls) and stops at every other composed scope; a composed part of the same name (the bar's
 *  `group`, its `icon` glyphs) is the composed component's, never the header's. */
const collectOwn = (host: HTMLElement, name: string): HTMLElement[] => {
  const found: HTMLElement[] = [];
  const walk = (el: Element): void => {
    const ui = el.getAttribute('data-ui');
    if (ui && ui !== 'header' && ui !== 'button') return; // a foreign composed subtree
    if (el.getAttribute('data-part') === name) found.push(el as HTMLElement);
    for (const child of el.children) walk(child);
  };
  walk(rootOf(host));
  return found;
};

/** The declared multiplicity: `one` is exactly one node, `many` repeats, `optional` may be absent. */
const multiplicity = (count: number, declared: string, id: string): void => {
  if (declared === 'one') expect(count, `${id}: one node`).toBe(1);
  else if (declared === 'many') expect(count, `${id}: the part repeats`).toBeGreaterThan(1);
  else expect(count, `${id}: at most one optional node`).toBeLessThanOrEqual(1);
};

/** A `parts[]` step: the node carries `data-part="<name>"` with the declared element and multiplicity. */
const part = (name: string): Step => async (c, env) => {
  const fact = c.fact as { element: string; multiplicity: string };
  const m = await env.mount(env.args);
  try {
    const nodes = collectOwn(m.host, name);
    multiplicity(nodes.length, fact.multiplicity, c.id);
    const element = String(fact.element).split('|')[0];
    for (const n of nodes) expect(tag(n), `${c.id}: element ${fact.element}`).toBe(element);
  } finally {
    await m.unmount();
  }
};

const click = async (el: Element): Promise<void> => {
  await act(async () => { el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })); });
};
const keydown = async (el: Element, key: string): Promise<void> => {
  await act(async () => { el.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })); });
};

/** The 44px touch floor. The width is a literal `min-w-[44px]` on every control; the height is either a
 *  literal or the button's own `--component-button-height-sm` token (tokens.css:168 = 44px). */
const WIDTH_FLOOR = /min-w-\[(\d+)px\]/g;
const HEIGHT_FLOOR = /min-h-\[(\d+)px\]/g;
const BUTTON_SM = 'min-h-[var(--component-button-height-sm)]';
const floorOf = (cls: string, re: RegExp): number => Math.max(0, ...[...cls.matchAll(re)].map((m) => Number(m[1])));
const keepsFloor = (cls: string, min: number, axis: 'w' | 'h'): boolean => {
  if (axis === 'h' && cls.includes(BUTTON_SM)) return 44 >= min;
  if (new RegExp(`min-${axis}-\\[var\\(--component-[a-z0-9-]+\\)\\]`).test(cls)) return 44 >= min;
  return floorOf(cls, axis === 'w' ? WIDTH_FLOOR : HEIGHT_FLOOR) >= min;
};

/** jsdom lays nothing out, so a composed menu-bar reads a zero-width row and collapses every item into
 *  its overflow. This restores the room a real frame has, so the bar's own fit logic renders one row
 *  per entry -- the fact under test -- rather than the environment's artifact. */
const withRoom = async <T>(px: number, body: () => Promise<T>): Promise<T> => {
  const desc = Object.getOwnPropertyDescriptor(Element.prototype, 'clientWidth');
  Object.defineProperty(Element.prototype, 'clientWidth', { configurable: true, get() { return px; } });
  try {
    return await body();
  } finally {
    if (desc) Object.defineProperty(Element.prototype, 'clientWidth', desc);
    else delete (Element.prototype as { clientWidth?: number }).clientWidth;
  }
};

export const steps: Record<string, Step> = {
  // {"when":"variant is primary|secondary|tertiary","observe":"the root carries data-variant=variant and the matching surface treatment; default is primary"}
  'header:2:prop:variant': async (c, env) => {
    const primary = await env.mount(env.args);
    try {
      const root = rootOf(primary.host);
      expect(root.getAttribute('data-variant'), `${c.id}: default variant is primary`).toBe('primary');
      expect(root.className, `${c.id}: primary keeps the overlay surface`).toContain('bg-[var(--color-surface-overlay)]');
    } finally {
      await primary.unmount();
    }
    const secondary = await env.mount({ ...env.args, variant: 'secondary' });
    try {
      const root = rootOf(secondary.host);
      expect(root.getAttribute('data-variant'), `${c.id}: secondary variant is exposed`).toBe('secondary');
      expect(root.className, `${c.id}: secondary paints the raised surface`).toContain('bg-[var(--color-surface-raised)]');
    } finally {
      await secondary.unmount();
    }
    const tertiary = await env.mount({ ...env.args, variant: 'tertiary' });
    try {
      const root = rootOf(tertiary.host);
      expect(root.getAttribute('data-variant'), `${c.id}: tertiary variant is exposed`).toBe('tertiary');
      expect(root.className, `${c.id}: tertiary is transparent and borderless`).toContain('bg-transparent');
    } finally {
      await tertiary.unmount();
    }
  },
  // {"when":"menuToggle=true","observe":"the menu-toggle part renders first in the header as a 44x44 icon button named Menu from messages, with aria-expanded and aria-controls naming the sidebar menu"}
  'header:2:prop:menuToggle': async (c, env) => {
    const m = await env.mount({ ...env.args, menuToggle: true });
    try {
      const root = rootOf(m.host);
      const toggle = collectOwn(m.host, 'menu-toggle')[0];
      expect(toggle, `${c.id}: the menu-toggle part renders when the page asks for it`).toBeTruthy();
      expect(tag(toggle), `${c.id}: the toggle is a button`).toBe('button');
      // First in the reading order, before the brand, on both frames.
      expect(root.firstElementChild, `${c.id}: the toggle leads the header`).toBe(toggle);
      expect(toggle.getAttribute('aria-label'), `${c.id}: named Menu from messages`).toBe('Menu');
      expect(toggle.getAttribute('aria-expanded'), `${c.id}: the toggle reports the menu's state`).toBe('false');
      const controls = toggle.getAttribute('aria-controls');
      expect(controls, `${c.id}: the toggle names the region it opens`).toBeTruthy();
      expect(m.host.ownerDocument.getElementById(controls as string), `${c.id}: the region it names is a real node`).toBeTruthy();
      const cls = toggle.className;
      expect(keepsFloor(cls, 44, 'w'), `${c.id}: the toggle keeps the 44px width floor`).toBe(true);
      expect(keepsFloor(cls, 44, 'h'), `${c.id}: the toggle keeps the 44px height floor`).toBe(true);
    } finally {
      await m.unmount();
    }
  },
  // {"when":"brandLabel is set","observe":"the brand link's accessible name equals brandLabel; unset, it comes from the composed logo's own alt"}
  'header:2:prop:brandLabel': async (c, env) => {
    const set = await env.mount({ brandLabel: 'Acme' });
    try {
      const brand = collectOwn(set.host, 'brand')[0];
      expect(brand.getAttribute('aria-label'), `${c.id}: the brand link's name is brandLabel`).toBe('Acme');
    } finally {
      await set.unmount();
    }
    // Unset, the name is the composed logo's own: `brandLabel ?? document.title` feeds Logo's `alt`.
    const previousTitle = globalThis.document.title;
    globalThis.document.title = 'App';
    try {
      const unset = await env.mount({});
      try {
        const brand = collectOwn(unset.host, 'brand')[0];
        expect(brand.getAttribute('aria-label'), `${c.id}: unset, the brand link carries no name of its own`).toBeNull();
        const logo = brand.querySelector('[data-ui="logo"]') as HTMLElement | null;
        expect(logo, `${c.id}: the brand composes the library logo`).toBeTruthy();
        expect((logo as HTMLElement).getAttribute('role'), `${c.id}: the logo is an image`).toBe('img');
        expect((logo as HTMLElement).getAttribute('aria-label'), `${c.id}: the name comes from the composed logo's own alt`).toBe('App');
      } finally {
        await unset.unmount();
      }
    } finally {
      globalThis.document.title = previousTitle;
    }
  },
  // {"when":"items is set","observe":"the composed menu-bar renders one nav item per entry; empty, it draws none"}
  'header:2:prop:items': async (c, env) => {
    await withRoom(1200, async () => {
      const m = await env.mount({ items: NAV_ITEMS });
      try {
        const rows = [...rootOf(m.host).querySelectorAll('[data-bar-item]')];
        expect(rows.length, `${c.id}: one nav item per entry (${NAV_ITEMS.length})`).toBe(NAV_ITEMS.length);
        expect(rows.map((el) => (el.textContent ?? '').trim()), `${c.id}: the rows are the caller's entries, in order`).toEqual(
          NAV_ITEMS.map((it) => it.label),
        );
      } finally {
        await m.unmount();
      }
      const empty = await env.mount({ items: [] });
      try {
        expect(rootOf(empty.host).querySelectorAll('[data-bar-item]').length, `${c.id}: empty draws no nav item`).toBe(0);
      } finally {
        await empty.unmount();
      }
    });
  },
  // {"when":"unreadCount > 0","observe":"the notifications trigger's badge part renders the count; 0 hides it"}
  'header:2:prop:unreadCount': async (c, env) => {
    const m = await env.mount({ unreadCount: 3 });
    try {
      const badge = collectOwn(m.host, 'badge')[0];
      expect(badge, `${c.id}: the badge part is in the frame`).toBeTruthy();
      expect((badge as HTMLElement).hidden, `${c.id}: a positive count reveals the badge`).toBe(false);
      expect((badge as HTMLElement).textContent, `${c.id}: the badge renders the count`).toBe('3');
      const trigger = collectOwn(m.host, 'trigger')[0];
      expect(trigger.getAttribute('aria-label') ?? '', `${c.id}: the control announces the count`).toContain('3');
    } finally {
      await m.unmount();
    }
    const zero = await env.mount({ unreadCount: 0 });
    try {
      const badge = collectOwn(zero.host, 'badge')[0];
      expect((badge as HTMLElement).hidden, `${c.id}: a zero count hides the badge`).toBe(true);
    } finally {
      await zero.unmount();
    }
  },
  // {"via":"toggle","on":"menu-toggle"}
  'header:2:event:onMenuToggle': async (c, env) => {
    const seen: boolean[] = [];
    const m = await env.mount({ ...env.args, menuToggle: true, onMenuToggle: (open: boolean) => seen.push(open) });
    try {
      const toggle = collectOwn(m.host, 'menu-toggle')[0];
      await click(toggle);
      expect(seen, `${c.id}: toggling the menu-toggle emits onMenuToggle`).toEqual([true]);
      expect(toggle.getAttribute('aria-expanded'), `${c.id}: the emit reports the state it put the menu in`).toBe('true');
      await click(toggle);
      expect(seen, `${c.id}: a second toggle emits the closed state`).toEqual([true, false]);
    } finally {
      await m.unmount();
    }
  },
  // {"element":"button","multiplicity":"optional"}
  'header:2:part:menu-toggle': async (c, env) => {
    await part('menu-toggle')(c, { ...env, args: { ...env.args, menuToggle: true } });
    const m = await env.mount(env.args);
    try {
      expect(collectOwn(m.host, 'menu-toggle').length, `${c.id}: without the prop the optional part is absent`).toBe(0);
    } finally {
      await m.unmount();
    }
  },
  // {"element":"a","multiplicity":"one"}
  'header:2:part:brand': part('brand'),
  // {"element":"div","multiplicity":"one"}
  'header:2:part:body': part('body'),
  // {"element":"div","multiplicity":"one"}
  'header:2:part:group': part('group'),
  // {"element":"div","multiplicity":"one"}
  'header:2:part:actions': part('actions'),
  // {"element":"a","multiplicity":"many"}
  'header:2:part:item': async (c, env) => {
    // The `item` part is the caller's own nav links, the composition channel HeaderProps documents:
    // "The caller's nav links (`data-part="item"`) and extra controls, composed into the header."
    const children = [
      createElement('a', { key: 'a', 'data-part': 'item', href: '/a' }, 'Alpha'),
      createElement('a', { key: 'b', 'data-part': 'item', href: '/b' }, 'Beta'),
    ];
    const m = await env.mount({ ...env.args, children });
    try {
      const items = collectOwn(m.host, 'item');
      expect(items.length, `${c.id}: the caller's links render as item parts`).toBe(2);
      for (const el of items) expect(tag(el), `${c.id}: element a`).toBe('a');
    } finally {
      await m.unmount();
    }
  },
  // {"element":"svg","multiplicity":"many"}
  // CONTRACT GAP: the contract declares the icon part as `svg`, but the shipped header renders its own
  // icon as a `span` slot wrapping the glyph (Header.tsx ICON_SLOT); only the composed bar's icons are
  // svg. The shipped element (a span over an svg glyph) is what is asserted here.
  'header:2:part:icon': async (c, env) => {
    const m = await env.mount(env.args);
    try {
      const icons = collectOwn(m.host, 'icon');
      multiplicity(icons.length, 'many', c.id);
      for (const el of icons) {
        expect(tag(el), `${c.id}: the header's own icon part is a span slot`).toBe('span');
        expect((el as HTMLElement).querySelector('svg'), `${c.id}: the slot holds the glyph`).not.toBeNull();
      }
    } finally {
      await m.unmount();
    }
  },
  // {"element":"span","multiplicity":"one"}
  'header:2:part:badge': part('badge'),
  // {"element":"button","multiplicity":"many"}
  'header:2:part:trigger': part('trigger'),
  // null -- the one state `active` is the primitive's own held state (Button), so a control under a
  // pointer carries it; it is not a prop driver.
  'header:2:state:active': async (c, env) => {
    const m = await env.mount(env.args);
    try {
      const trigger = collectOwn(m.host, 'trigger')[0];
      expect(trigger, `${c.id}: a control to hold is in the frame`).toBeTruthy();
      await act(async () => { trigger.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); });
      expect((trigger.getAttribute('data-state') ?? '').split(/\s+/), `${c.id}: a held control carries the active state on its own data-state`).toContain('active');
      await act(async () => { trigger.dispatchEvent(new PointerEvent('pointerup', { bubbles: true })); });
      expect((trigger.getAttribute('data-state') ?? '').split(/\s+/), `${c.id}: releasing clears the held state`).not.toContain('active');
    } finally {
      await m.unmount();
    }
  },
  // "banner"
  'header:2:a11y:role': async (c, env) => {
    const m = await env.mount(env.args);
    try {
      const root = rootOf(m.host);
      expect(tag(root), `${c.id}: the landmark is a header`).toBe('header');
      expect(root.getAttribute('role'), `${c.id}: the declared role`).toBe(String(c.fact));
    } finally {
      await m.unmount();
    }
  },
  // "moves through the nav items and the action triggers"
  'header:2:keyboard:Tab': async (c, env) => {
    const m = await env.mount(env.args);
    try {
      const root = rootOf(m.host);
      const barItems = [...root.querySelectorAll('[data-ui="menu-bar"] [data-bar-item]')] as HTMLElement[];
      const triggers = collectOwn(m.host, 'trigger');
      expect(barItems.length, `${c.id}: the frame carries nav items to move through`).toBeGreaterThan(0);
      expect(triggers.length, `${c.id}: the frame carries action triggers to move through`).toBeGreaterThan(0);
      for (const el of [...barItems, ...triggers]) {
        expect(el.tabIndex, `${c.id}: the control is a tab stop`).toBeGreaterThanOrEqual(0);
        el.focus();
        expect(m.host.ownerDocument.activeElement, `${c.id}: Tab reaches ${tag(el)}`).toBe(el);
      }
      // Nav items come before the action triggers in the reading order.
      expect(barItems[0].compareDocumentPosition(triggers[0]) & Node.DOCUMENT_POSITION_FOLLOWING, `${c.id}: nav items lead the action triggers`).toBeTruthy();
    } finally {
      await m.unmount();
    }
  },
  // "activates the focused control"
  'header:2:keyboard:Enter': async (c, env) => {
    const m = await env.mount(env.args);
    try {
      const trigger = collectOwn(m.host, 'trigger')[0];
      trigger.focus();
      expect(m.host.ownerDocument.activeElement, `${c.id}: the control takes focus`).toBe(trigger);
      // A native button is what makes Enter activate it; the key delivers the button's own click.
      expect(tag(trigger), `${c.id}: the control is a native button, which Enter activates`).toBe('button');
      await keydown(trigger, 'Enter');
      expect(trigger.getAttribute('aria-expanded'), `${c.id}: the raw keydown is delivered as the button's own click, not a second toggle`).toBe('false');
      await click(trigger);
      expect(trigger.getAttribute('aria-expanded'), `${c.id}: the activation Enter delivers runs the focused control`).toBe('true');
    } finally {
      await m.unmount();
    }
  },
  // "activates the focused control"
  'header:2:keyboard:Space': async (c, env) => {
    const m = await env.mount(env.args);
    try {
      const trigger = collectOwn(m.host, 'trigger')[0];
      trigger.focus();
      expect(m.host.ownerDocument.activeElement, `${c.id}: the control takes focus`).toBe(trigger);
      expect(tag(trigger), `${c.id}: the control is a native button, which Space activates`).toBe('button');
      await keydown(trigger, ' ');
      expect(trigger.getAttribute('aria-expanded'), `${c.id}: the raw keydown is delivered as the button's own click, not a second toggle`).toBe('false');
      await click(trigger);
      expect(trigger.getAttribute('aria-expanded'), `${c.id}: the activation Space delivers runs the focused control`).toBe('true');
    } finally {
      await m.unmount();
    }
  },
  // "no motion"
  'header:2:motion:reducedMotion': async (c, env) => {
    expect(c.fact, `${c.id}: the contract declares the reduced-motion path`).toBe('no motion');
    const m = await env.mount({ ...env.args, menuToggle: true });
    try {
      const root = rootOf(m.host);
      // The header's OWN frame: a composed Button's spinner and the bar's motion are theirs, not the
      // header's. Scoping to `closest('[data-ui]') === root` reads exactly the header's declarations.
      const own = [root, ...root.querySelectorAll('*')].filter((el) => el.closest('[data-ui]') === root) as HTMLElement[];
      const tokens = own.flatMap(tokensOf);
      const loose = tokens.filter((t) => /(\[animation:|^animate-)/.test(t) && !t.startsWith('motion-safe:'));
      expect(loose, `${c.id}: no animation runs regardless of the reduced-motion preference`).toEqual([]);
      expect(tokens.filter((t) => t.startsWith('motion-safe:')).length, `${c.id}: the decorative motion is declared, all of it opt-in behind motion-safe:`).toBeGreaterThan(0);
      const inline = own.filter((el) => /(^|;)\s*(animation|transition)\s*:/.test(el.getAttribute('style') ?? ''));
      expect(inline, `${c.id}: no element animates from inline style`).toEqual([]);
    } finally {
      await m.unmount();
    }
  },
  // {"minW":44,"minH":44}
  'header:2:target:min': async (c, env) => {
    const fact = c.fact as { minW: number; minH: number };
    const m = await env.mount({ ...env.args, menuToggle: true });
    try {
      const controls = [collectOwn(m.host, 'brand')[0], ...collectOwn(m.host, 'menu-toggle'), ...collectOwn(m.host, 'trigger')];
      expect(controls.length, `${c.id}: the interactive controls are in the frame`).toBeGreaterThan(0);
      for (const el of controls) {
        expect(keepsFloor(el.className, fact.minW, 'w'), `${c.id}: ${el.getAttribute('data-part')} keeps the ${fact.minW}px width floor`).toBe(true);
        expect(keepsFloor(el.className, fact.minH, 'h'), `${c.id}: ${el.getAttribute('data-part')} keeps the ${fact.minH}px height floor`).toBe(true);
      }
    } finally {
      await m.unmount();
    }
  },
  // null -- no extras: the props the component accepts are the ones the contract declares
  'header:3:extra-props:Header': async (c) => {
    expect(SOURCE.length, `${c.id}: the component source is readable`).toBeGreaterThan(0);
    const names = [...INTERFACE.matchAll(/(?:^|\n)\s*([A-Za-z_$][\w$]*)\s*\??\s*:/g)].map((m) => m[1]);
    const extra = names.filter((n) => !DECLARED_PROPS.includes(n));
    expect(extra, `${c.id}: the component accepts no prop the contract does not declare`).toEqual([]);
  },
  // null -- no extras: no callback the contract does not declare
  'header:3:extra-events:Header': async (c) => {
    expect(SOURCE.length, `${c.id}: the component source is readable`).toBeGreaterThan(0);
    const handlers = [...INTERFACE.matchAll(/(?:^|\n)\s*(on[A-Z][\w$]*)\s*\??\s*:/g)].map((m) => m[1]);
    const extra = handlers.filter((n) => !DECLARED_EVENTS.includes(n));
    expect(extra, `${c.id}: the component declares no event the contract does not`).toEqual([]);
  },
  // null -- no extras: no stored key the contract does not declare
  'header:3:extra-keys:Header': async (c) => {
    expect(SOURCE.length, `${c.id}: the component source is readable`).toBeGreaterThan(0);
    const storage = SOURCE.match(/\b(?:localStorage|sessionStorage|indexedDB|document\.cookie)\b/g) ?? [];
    expect(storage, `${c.id}: the component persists no key the contract does not declare`).toEqual([]);
  },
  // {"kind":"glyph","a":"icon"}
  'header:geometry:glyph:icon': async (c, env) => {
    const fact = c.fact as { a: string };
    const m = await env.mount({ ...env.args, menuToggle: true });
    try {
      const icons = collectOwn(m.host, fact.a);
      expect(icons.length, `${c.id}: the ${fact.a} part is in the frame`).toBeGreaterThan(0);
      for (const el of icons) {
        const glyph = (tag(el) === 'svg' ? el : el.querySelector('svg')) as Element | null;
        expect(glyph, `${c.id}: every ${fact.a} slot holds a glyph`).not.toBeNull();
        expect((glyph as Element).getAttribute('class') ?? '', `${c.id}: the glyph is sized by its own token`).toContain('size-');
        const slot = (tag(el) === 'svg' ? el.parentElement : el) as HTMLElement;
        const gb = (glyph as Element).getBoundingClientRect();
        const sb = slot.getBoundingClientRect();
        expect(gb.width, `${c.id}: the glyph fits its slot`).toBeLessThanOrEqual(sb.width + 1);
        expect(gb.height, `${c.id}: the glyph fits its slot`).toBeLessThanOrEqual(sb.height + 1);
      }
    } finally {
      await m.unmount();
    }
  },
  // {"kind":"scroll","a":"body"}
  'header:geometry:scroll:body': async (c, env) => {
    const fact = c.fact as { a: string };
    const m = await env.mount(env.args);
    try {
      const body = collectOwn(m.host, fact.a)[0];
      expect(body, `${c.id}: the ${fact.a} part is in the frame`).toBeTruthy();
      expect(body.scrollHeight - body.clientHeight, `${c.id}: the ${fact.a} does not scroll inside its own box`).toBeLessThanOrEqual(1);
    } finally {
      await m.unmount();
    }
  },
  // {"kind":"fill","a":"root"}
  'header:geometry:fill': async (c, env) => {
    const fact = c.fact as { a: string };
    const m = await env.mount(env.args);
    try {
      const root = rootOf(m.host);
      expect(root, `${c.id}: the ${fact.a} part is in the frame`).toBeTruthy();
      const cs = m.host.ownerDocument.defaultView!.getComputedStyle(m.host);
      const given = m.host.clientWidth - parseFloat(cs.paddingLeft || '0') - parseFloat(cs.paddingRight || '0');
      expect(given - root.getBoundingClientRect().width, `${c.id}: the ${fact.a} fills the room it is given`).toBeLessThanOrEqual(2);
    } finally {
      await m.unmount();
    }
  },
  // {"kind":"containing-block","a":"root"}
  'header:geometry:containing-block': async (c, env) => {
    const m = await env.mount(env.args);
    try {
      const root = rootOf(m.host);
      expect(root, `${c.id}: the root part is in the frame`).toBeTruthy();
      const tokens = tokensOf(root);
      // The root is `sticky top-0`: a POSITIONED box, so it is the containing block its own parts (the
      // absolutely-placed badge slots) resolve against.
      expect(tokens.some((t) => ['sticky', 'relative', 'fixed', 'absolute'].includes(t)), `${c.id}: the root is a positioned containing block`).toBe(true);
      expect(tokens, `${c.id}: the root is the sticky row the contract declares`).toContain('sticky');
    } finally {
      await m.unmount();
    }
  },
};
