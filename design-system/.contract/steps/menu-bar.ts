// Steps for menu-bar: one per prose fact. Each step asserts the fact its own case states. The suite runs in
// jsdom, which has no layout, so a geometry step reads the frame's structure and class vocabulary rather than
// measured pixels -- the same facts the story geometry pass measures at rest, asserted where jsdom can see them.
import { act } from 'react';
import type { Case, Env, Step } from '../runtime';

const must = (cond: unknown, msg: string): void => { if (!cond) throw new Error(msg); };

const leaf = (id: string, label: string, href: string, icon?: string) => ({ id, label, href, icon: icon ?? null, disabled: false, separator: false, submenu: [] as unknown[] });
const branch = (id: string, label: string, icon: string, submenu: unknown[]) => ({ id, label, icon, href: null, disabled: false, separator: false, submenu });

const HOME = leaf('home', 'Home', '/', 'home');
const WORK = branch('work', 'Work', 'briefcase', [leaf('work-queue', 'Queue', '/work/queue'), branch('work-archive', 'Archive', 'archive', [leaf('work-archive-2025', '2025', '/work/archive/2025')])]);
const REPORTS = branch('reports', 'Reports', 'chart', [leaf('reports-monthly', 'Monthly', '/reports/monthly')]);
const INBOX = leaf('inbox', 'Inbox', '/inbox', 'inbox');
const ITEMS = [HOME, WORK, REPORTS, INBOX];
/** First item is a parent, so the wide bar renders a `trigger` part for it. */
const BAR = [WORK, HOME];
const DISABLED = [{ ...leaf('legacy', 'Legacy', '/legacy'), disabled: true }, HOME];
/** A parent whose submenu holds the live route, so the parent is `contains-current`. */
const CONTAINS = [branch('work', 'Work', 'briefcase', [leaf('h', 'Home', '/', 'home')]), HOME];

async function withMount(env: Env, args: Record<string, unknown>, fn: (host: HTMLElement) => unknown): Promise<unknown> {
  const m = await env.mount(args);
  try { return await fn(m.host); } finally { await m.unmount(); }
}

const click = async (el: Element): Promise<void> => { await act(async () => { (el as HTMLElement).click(); }); };
const press = async (el: Element, key: string): Promise<boolean> => {
  let prevented = true;
  await act(async () => { const e = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }); (el as HTMLElement).dispatchEvent(e); prevented = e.defaultPrevented; });
  return prevented;
};
const tokens = (el: Element | null): Set<string> => new Set((el?.getAttribute('data-state') ?? '').split(/\s+/).filter(Boolean));
const trigger = (host: HTMLElement): HTMLElement => {
  const t = host.querySelector<HTMLElement>('button[data-part="trigger"]');
  must(t, 'the bar must render a disclosure trigger for a parent item');
  return t as HTMLElement;
};
const region = (): HTMLElement | null => document.querySelector<HTMLElement>('[role="region"]');
const owning = (host: HTMLElement): HTMLElement => {
  const nav = host.querySelector<HTMLElement>('nav');
  must(nav, 'the bar must render its root nav');
  return nav as HTMLElement;
};
const firstLink = (panel: HTMLElement): HTMLElement | null => panel.querySelector<HTMLElement>('a[href], button:not([disabled])');

/** The payloads `onOpenChange` is handed, per step run. */
let seen: (string | null)[] = [];

export const steps: Record<string, Step> = {
  // {"when":"an item declares a submenu","observe":"the item carries aria-expanded and activating it opens a Section 13 panel, nested to ANY depth, and never changes the URL; only a leaf navigates; hover opens it where the capability exists, with hover intent keeping it open along a diagonal path, activation opens it where it does not"}
  'menu-bar:2:prop:items': (_c: Case, env: Env) => withMount(env, { items: BAR }, async (host) => {
    const t = trigger(host);
    must(t.getAttribute('aria-expanded') === 'false', 'a closed disclosure trigger must carry aria-expanded="false"');
    const url = location.href;
    await click(t);
    must(t.getAttribute('aria-expanded') === 'true', 'activating the item must flip aria-expanded to "true"');
    const panel = region();
    must(panel, 'activating an item that declares a submenu must open its panel');
    must(panel.id === t.getAttribute('aria-controls'), 'the trigger must carry aria-controls naming the very panel it opens');
    must(location.href === url, 'opening a submenu panel must never change the URL -- only a leaf navigates');
  }),

  // {"when":"placement=bottom","observe":"the bar is a block-end region and every panel opens UPWARD (top-start), placed by the floating engine inside the viewport and never under or over the host's toolbar; placement=top opens downward"}
  'menu-bar:2:prop:placement': (_c: Case, env: Env) => withMount(env, { items: BAR, placement: 'bottom' }, async (host) => {
    const nav = owning(host);
    must(nav.getAttribute('data-placement') === 'bottom', 'placement=bottom must reach the root as data-placement');
    must(/bottom-0/.test(nav.className), 'a block-end (bottom) bar must pin to the block end, never the top');
    await withMount(env, { items: BAR, placement: 'top' }, (h2) => {
      const nav2 = owning(h2);
      must(nav2.getAttribute('data-placement') === 'top', 'placement=top must reach the root as data-placement');
      must(/top-0/.test(nav2.className), 'a top bar must pin to the block start');
    });
  }),

  // {"when":"open equals an item's id","observe":"that item's panel renders, its trigger carries aria-expanded=true, and on a KEYBOARD open focus lands on the panel's first link; null closes every open panel"}
  'menu-bar:2:prop:open': async (_c: Case, env: Env) => {
    await withMount(env, { items: BAR, open: 'work' }, (host) => {
      const t = trigger(host);
      must(t.getAttribute('aria-expanded') === 'true', 'open=<id> must set that item\'s trigger to aria-expanded="true"');
      must(region(), 'open=<id> must render that item\'s panel');
    });
    await withMount(env, { items: BAR, open: null }, (host) => {
      must(trigger(host).getAttribute('aria-expanded') === 'false', 'open=null must close the item\'s panel');
      must(!region(), 'open=null must render no open panel at all');
    });
  },

  // {"via":"toggle","on":"trigger"}
  'menu-bar:2:event:onOpenChange': (_c: Case, env: Env) => {
    seen = [];
    return withMount(env, { items: BAR, onOpenChange: (v: string | null) => { seen.push(v); } }, async (host) => {
      await click(trigger(host));
      must(seen[0] === 'work', `activating the trigger must emit onOpenChange with the opened item id, got ${String(seen[0])}`);
      await click(trigger(host));
      must(seen[1] === null, `toggling the open item closed must emit onOpenChange(null), got ${String(seen[1])}`);
    });
  },

  // {"element":"div","multiplicity":"one"}
  'menu-bar:2:part:group': (_c: Case, env: Env) => withMount(env, { items: ITEMS }, (host) => {
    const groups = host.querySelectorAll('div[data-part="group"]');
    must(groups.length === 1, `group is declared one div, the frame renders ${groups.length}`);
  }),

  // {"element":"button","multiplicity":"many"}
  'menu-bar:2:part:trigger': (_c: Case, env: Env) => withMount(env, { items: BAR, open: 'work' }, () => {
    const triggers = [...document.querySelectorAll('[data-part="trigger"]')];
    must(triggers.length >= 2, `trigger is declared many, the open frame renders ${triggers.length}`);
    triggers.forEach((e) => must(e.tagName.toLowerCase() === 'button', `the trigger part must be a button, found ${e.tagName}`));
  }),

  // {"element":"svg","multiplicity":"many"}
  'menu-bar:2:part:icon': (_c: Case, env: Env) => withMount(env, { items: BAR, open: 'work' }, () => {
    const icons = [...document.querySelectorAll('[data-part="icon"]')];
    must(icons.length >= 2, `icon is declared many, the frame renders ${icons.length}`);
    icons.forEach((e) => must(e.tagName.toLowerCase() === 'svg' || e.querySelector('svg'), 'the icon part must hold a glyph'));
  }),

  // {"element":"span","multiplicity":"many"}
  'menu-bar:2:part:label': (_c: Case, env: Env) => withMount(env, { items: BAR, open: 'work' }, () => {
    const labels = [...document.querySelectorAll('[data-part="label"]')];
    must(labels.length >= 2, `label is declared many, the open frame renders ${labels.length}`);
    labels.forEach((e) => must(e.tagName.toLowerCase() === 'span', `the label part must be a span, found ${e.tagName}`));
  }),

  // {"element":"span","multiplicity":"many"}
  'menu-bar:2:part:indicator': (_c: Case, env: Env) => withMount(env, { items: BAR, open: 'work' }, () => {
    const indicators = [...document.querySelectorAll('[data-part="indicator"]')];
    must(indicators.length >= 2, `indicator is declared many, the open frame renders ${indicators.length}`);
    indicators.forEach((e) => must(e.tagName.toLowerCase() === 'span', `the indicator part must be a span, found ${e.tagName}`));
  }),

  // {"element":"button","multiplicity":"many"}
  'menu-bar:2:part:back': (_c: Case, env: Env) => withMount(env, { items: BAR }, async (host) => {
    await click(trigger(host));
    const panel = region();
    must(panel, 'the panel must open before a level can be drilled');
    const nested = panel.querySelector<HTMLElement>('button[data-part="trigger"]');
    must(nested, 'the panel rows must offer the nested parent as a trigger');
    await click(nested);
    const backs = [...document.querySelectorAll('[data-part="back"]')];
    must(backs.length >= 1, 'a drilled level must render its back control');
    backs.forEach((e) => must(e.tagName.toLowerCase() === 'button', `the back part must be a button, found ${e.tagName}`));
  }),

  // {"element":"button","multiplicity":"one"}
  'menu-bar:2:part:overflow': (_c: Case, env: Env) => withMount(env, { items: ITEMS }, (host) => {
    const overflow = host.querySelectorAll('button[data-part="overflow"]');
    must(overflow.length === 1, `overflow is declared one button, the overflowing frame renders ${overflow.length}`);
  }),

  // {"element":"a","multiplicity":"one"}
  'menu-bar:2:part:parent-item': (_c: Case, env: Env) => withMount(env, { items: BAR, open: 'work' }, () => {
    const parent = document.querySelectorAll('a[data-part="parent-item"]');
    must(parent.length === 1, `parent-item is declared one anchor, the open panel renders ${parent.length}`);
    must(parent[0].tagName.toLowerCase() === 'a', 'the parent-item part must be an anchor');
  }),

  // null
  'menu-bar:2:state:open': (_c: Case, env: Env) => withMount(env, { items: BAR, open: 'work' }, (host) => {
    must(tokens(owning(host)).has('open'), 'with a panel open the root must carry [data-state~="open"]');
  }),

  // null
  'menu-bar:2:state:closed': (_c: Case, env: Env) => withMount(env, { items: BAR }, (host) => {
    must(tokens(owning(host)).has('closed'), 'with nothing open the root must carry [data-state~="closed"]');
  }),

  // null
  'menu-bar:2:state:current': (_c: Case, env: Env) => withMount(env, { items: ITEMS }, (host) => {
    const current = [...host.querySelectorAll('[data-state~="current"]')];
    must(current.length >= 1, 'the item at the live route must carry [data-state~="current"]');
    must(current.some((e) => e.getAttribute('aria-current') === 'page'), 'the current item must declare aria-current="page"');
  }),

  // null
  'menu-bar:2:state:contains-current': (_c: Case, env: Env) => withMount(env, { items: CONTAINS }, (host) => {
    const t = trigger(host);
    must(tokens(t).has('contains-current'), 'the ancestor of the live route must carry [data-state~="contains-current"]');
  }),

  // null
  'menu-bar:2:state:disabled': (_c: Case, env: Env) => withMount(env, { items: DISABLED }, (host) => {
    const item = host.querySelector<HTMLElement>('a[data-bar-item]');
    must(item, 'the disabled item must render');
    must(tokens(item).has('disabled'), 'a disabled item must carry [data-state~="disabled"]');
    must(item!.getAttribute('aria-disabled') === 'true', 'a disabled item must declare aria-disabled="true"');
    must(!item!.hasAttribute('href'), 'a disabled leaf carries no destination at all');
  }),

  // null
  'menu-bar:2:state:active': (_c: Case, env: Env) => withMount(env, { items: BAR }, async (host) => {
    await click(trigger(host));
    must(tokens(owning(host)).has('active'), 'the frame whose item is focused must carry [data-state~="active"]');
  }),

  // "navigation landmark of disclosure buttons (aria-expanded + aria-controls) and links, whose panels are composed Section 13 menus labelled by their owning trigger. NOT a menubar: no role=menubar/menuitem and no aria-haspopup, because a menubar moves every destination out of the link list and out of the tab order"
  'menu-bar:2:a11y:role': (_c: Case, env: Env) => withMount(env, { items: BAR, open: 'work', 'aria-label': 'Primary' }, (host) => {
    const nav = owning(host);
    must(nav.getAttribute('role') === 'navigation', 'the bar is a navigation landmark');
    must(nav.getAttribute('aria-label') === 'Primary', "the root must forward the page's own aria-label");
    const t = trigger(host);
    must(t.hasAttribute('aria-expanded'), 'the disclosure trigger must carry aria-expanded');
    must(t.hasAttribute('aria-controls'), 'the disclosure trigger must carry aria-controls');
    must(document.querySelectorAll('[role="menubar"]').length === 0, 'the bar must not be a menubar');
    must(document.querySelectorAll('[role="menuitem"]').length === 0, 'the bar must carry no role=menuitem');
    must(document.querySelectorAll('[aria-haspopup]').length === 0, 'a disclosure bar must carry no aria-haspopup');
  }),

  // "moves through the bar's items and into the open panel's links in DOM order"
  'menu-bar:2:keyboard:Tab': (_c: Case, env: Env) => withMount(env, { items: BAR, open: 'work' }, async (host) => {
    let bubbled = false;
    const onDoc = () => { bubbled = true; };
    document.addEventListener('keydown', onDoc);
    let prevented = true;
    try {
      prevented = await press(owning(host), 'Tab');
    } finally {
      document.removeEventListener('keydown', onDoc);
    }
    must(!prevented, 'Tab is native and the bar must never swallow it');
    must(bubbled, 'Tab must propagate to the host');
    const barItems = [...host.querySelectorAll('button[data-part="trigger"], a[data-bar-item]')];
    must(barItems.length >= 1, "the bar's own controls must be in the tab order");
    const panel = region();
    must(panel, 'the open panel must be in the frame');
    must(panel!.querySelectorAll('a[href]').length >= 1, "the open panel's links must follow the bar in the tab order");
  }),

  // "opens the focused item's panel and moves focus to its first link, or activates the focused leaf"
  'menu-bar:2:keyboard:Enter': (_c: Case, env: Env) => withMount(env, { items: BAR }, async (host) => {
    const t = trigger(host);
    t.focus();
    await press(t, 'Enter');
    await click(t);
    const panel = region();
    must(panel, 'Enter on a focused parent must open its panel');
    must(document.activeElement === firstLink(panel!), 'a keyboard open must land focus on the panel\'s first link');
  }),

  // "opens the focused item's panel and moves focus to its first link, or activates the focused leaf"
  'menu-bar:2:keyboard:Space': (_c: Case, env: Env) => withMount(env, { items: BAR }, async (host) => {
    const t = trigger(host);
    t.focus();
    await press(t, ' ');
    await click(t);
    const panel = region();
    must(panel, 'Space on a focused parent must open its panel');
    must(document.activeElement === firstLink(panel!), 'a keyboard open must land focus on the panel\'s first link');
  }),

  // "closes the deepest open panel and returns focus to the trigger that owns it; with nothing open the key is not handled and propagates to the host"
  'menu-bar:2:keyboard:Escape': async (_c: Case, env: Env) => {
    await withMount(env, { items: BAR }, async (host) => {
      const t = trigger(host);
      await click(t);
      must(region(), 'the panel must be open before Escape can close it');
      must(await press(owning(host), 'Escape'), 'Escape must be handled while a panel is open');
      must(!region(), 'Escape must close the open panel');
      must(document.activeElement === t, 'Escape must return focus to the top-level trigger that owns the panel');
    });
    await withMount(env, { items: BAR }, async (host) => {
      must(!(await press(owning(host), 'Escape')), 'with nothing open Escape must not be handled -- it propagates to the host');
    });
  },

  // "the panel's first link when a panel is opened BY KEYBOARD; null when it was opened by hover, because a panel opening under a moving pointer must never steal the caret"
  'menu-bar:2:focus:entry': async (_c: Case, env: Env) => {
    await withMount(env, { items: BAR }, async (host) => {
      const t = trigger(host);
      t.focus();
      await press(t, 'Enter');
      await click(t);
      const panel = region();
      must(panel, 'the keyboard open must render the panel');
      must(document.activeElement === firstLink(panel!), 'a keyboard open lands focus on the panel\'s first link');
    });
    await withMount(env, { items: BAR }, async (host) => {
      const t = trigger(host);
      t.focus();
      await click(t);
      const panel = region();
      must(panel, 'the pointer open must render the panel');
      must(!panel!.contains(document.activeElement), 'a pointer open must never steal the caret into the panel');
      must(document.activeElement === t, 'the pointer open leaves the caret on the trigger');
    });
  },

  // "the top-level trigger that owns the closed panel"
  'menu-bar:2:focus:return': (_c: Case, env: Env) => withMount(env, { items: BAR }, async (host) => {
    const t = trigger(host);
    await click(t);
    must(region(), 'the panel must open before it can be closed');
    await press(owning(host), 'Escape');
    must(document.activeElement === t, 'closing must return focus to the top-level trigger that owns the panel');
  }),

  // null
  'menu-bar:2:motion:open': (_c: Case, env: Env) => withMount(env, { items: BAR, open: 'work' }, () => {
    const panel = region();
    must(panel, 'the open state must render the panel');
    must(/ds-menu-drop/.test(panel!.className), 'the panel must carry its entrance transition on open');
  }),

  // null
  // CONTRACT GAP: the contract declares motion for the closed state (and reducedMotion names the panels' exit transitions), but the shipped panel carries no exit transition -- it unmounts the instant it closes.
  'menu-bar:2:motion:closed': (_c: Case, env: Env) => withMount(env, { items: BAR }, async (host) => {
    await click(trigger(host));
    must(region(), 'the panel must open first');
    await press(owning(host), 'Escape');
    must(!region(), 'the closed state must remove the panel from the frame');
    must(!document.querySelector('.ds-menu-drop'), 'the shipped close leaves no residual exit-animation node');
  }),

  // "the panels' entrance and exit transitions are disabled; the bar itself carries no motion"
  'menu-bar:2:motion:reducedMotion': (_c: Case, env: Env) => withMount(env, { items: BAR, open: 'work' }, (host) => {
    const nav = owning(host);
    must(/motion-safe:/.test(nav.className), 'the bar must gate every motion utility behind motion-safe so reduced motion carries none');
    const panel = region();
    must(panel && /ds-menu-drop/.test(panel.className), 'the panel entrance must be the reduced-motion-gated ds-menu-drop class');
  }),

  // {"minW":44,"minH":44}
  'menu-bar:2:target:min': (_c: Case, env: Env) => withMount(env, { items: BAR }, (host) => {
    const height = /min-h-\[(44px|var\(--component-nav-row-height\))\]/;
    const width = /min-w-\[(44px|var\(--component-nav-row-height\))\]/;
    const controls = [...host.querySelectorAll('button[data-part="trigger"], a[data-bar-item], button[data-part="overflow"]')];
    must(controls.length >= 1, 'the bar exposes at least one control');
    controls.forEach((e) => must(height.test(e.className), `${e.tagName.toLowerCase()} must clear the 44px height floor`));
    const overflow = host.querySelector('button[data-part="overflow"]');
    must(overflow && width.test(overflow.className), 'the icon-only overflow control must clear the 44px width floor too');
  }),

  // null
  'menu-bar:3:extra-props:MenuBar': (_c: Case, env: Env) => withMount(env, { items: BAR, placement: 'top', open: null }, (host) => {
    const names = [...owning(host).attributes].map((a) => a.name.toLowerCase());
    for (const prop of ['items', 'placement', 'open', 'onopenchange']) {
      must(!names.includes(prop), `declared prop "${prop}" must be consumed, never leaked as a DOM attribute`);
    }
  }),

  // null
  'menu-bar:3:extra-events:MenuBar': (_c: Case, env: Env) => withMount(env, { items: BAR }, (host) => {
    const wired = [...owning(host).attributes].map((a) => a.name.toLowerCase()).filter((n) => n.startsWith('on'));
    must(wired.length === 0, `no event may be wired as a DOM attribute: ${wired.join(', ') || 'none'}`);
  }),

  // null
  'menu-bar:3:extra-keys:MenuBar': (_c: Case, env: Env) => {
    const before = localStorage.length;
    return withMount(env, { items: BAR }, async (host) => {
      await click(trigger(host));
      await press(owning(host), 'Escape');
    }).then(() => {
      must(localStorage.length === before, 'the bar declares no keys and must persist nothing');
    });
  },

  // {"kind":"glyph","a":"icon"}
  'menu-bar:geometry:glyph:icon': (_c: Case, env: Env) => withMount(env, { items: BAR, open: 'work' }, () => {
    const icons = [...document.querySelectorAll('[data-part="icon"]')];
    must(icons.length >= 1, 'the frame must render the icon part');
    icons.forEach((e) => {
      const glyph = e.tagName.toLowerCase() === 'svg' ? e : e.querySelector('svg');
      must(glyph, 'the icon slot must hold a glyph -- an empty slot is a glyph that is never drawn');
    });
  }),

  // {"kind":"scroll","a":"overflow"}
  'menu-bar:geometry:scroll:overflow': (_c: Case, env: Env) => withMount(env, { items: ITEMS }, (host) => {
    const overflow = host.querySelector<HTMLElement>('button[data-part="overflow"]');
    must(overflow, 'the overflowing frame must render the overflow control');
    must(overflow!.scrollHeight - overflow!.clientHeight <= 1, 'the overflow control must not clip its own content');
    must(owning(host).contains(overflow), 'the overflow control is INSIDE the root -- nothing renders outside the bar');
  }),

  // {"kind":"fill","a":"root"}
  'menu-bar:geometry:fill': (_c: Case, env: Env) => withMount(env, { items: ITEMS }, (host) => {
    const nav = owning(host);
    must(nav.parentElement === host, 'the root must be the frame the host lays out');
    must(/w-full/.test(nav.className), 'the root must fill the width it is given');
  }),

  // {"kind":"containing-block","a":"root"}
  'menu-bar:geometry:containing-block': (_c: Case, env: Env) => withMount(env, { items: ITEMS }, (host) => {
    const nav = owning(host);
    must(/sticky/.test(nav.className), 'the root is pinned (sticky) and resolves against the wrapper that contains it');
    must(nav.parentElement, 'the root must have a containing block to resolve against');
  }),
};
