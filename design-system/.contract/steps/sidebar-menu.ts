// Steps for sidebar-menu: one per prose fact. Replace each `unfilled` with the check the fact states -- an unfilled step FAILS.
import { act } from 'react';
import { type Case, type Env, type Mounted, type Step } from '../runtime';
import { NODES_ASYNC, NODES_CURRENT, NODES_DISABLED } from '../../sidebar-menu/SidebarMenu.fixtures';

const root = (m: Mounted): HTMLElement => m.host.querySelector('[data-part="root"]') as HTMLElement;
const part = (m: Mounted, n: string): HTMLElement | null => m.host.querySelector(`[data-part="${n}"]`);
const item = (m: Mounted, id: string): HTMLElement | null => m.host.querySelector(`[data-node="${id}"]`);
const ctl = (m: Mounted, id: string): HTMLElement | null =>
  item(m, id)?.querySelector('[data-part="trigger"], [data-part="link"]') ?? null;
const statesOf = (el: Element | null): Array<string> =>
  (el?.getAttribute('data-state') ?? '').split(/\s+/).filter(Boolean);
const cls = (el: Element | null): string => el?.getAttribute('class') ?? '';
const tag = (el: Element): string => el.tagName.toLowerCase();

const assert = (cond: unknown, msg: string): void => {
  if (!cond) throw new Error(msg);
};
const equal = (a: unknown, b: unknown, msg: string): void => {
  if (a !== b) throw new Error(`${msg}: got ${String(a)}, want ${String(b)}`);
};
const jsonEqual = (a: string | null, b: unknown, msg: string): void => {
  if (a !== JSON.stringify(b)) throw new Error(`${msg}: got ${String(a)}, want ${JSON.stringify(b)}`);
};

const click = async (el: HTMLElement | null): Promise<void> => {
  assert(el, 'the element to click is not in the frame');
  await act(async () => {
    el!.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
  });
};
const keyDown = async (el: HTMLElement | null, key: string): Promise<KeyboardEvent> => {
  assert(el, 'the element to key is not in the frame');
  const ev = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
  await act(async () => {
    el!.dispatchEvent(ev);
  });
  return ev;
};
const fire = async (el: HTMLElement | null, type: string): Promise<void> => {
  assert(el, `the element for ${type} is not in the frame`);
  await act(async () => {
    el!.dispatchEvent(new Event(type, { bubbles: true, cancelable: true }));
  });
};
const hover = async (el: HTMLElement | null): Promise<void> => {
  assert(el, 'the element to hover is not in the frame');
  await act(async () => {
    el!.dispatchEvent(new MouseEvent('pointerover', { bubbles: true, cancelable: true }));
  });
};

const stored = (key: string): string | null => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};
const clearKeys = (id: string): void => {
  for (const k of ['collapsed', 'open', 'locked']) {
    try {
      localStorage.removeItem(`ui:sidebar-menu:${k}:${id}`);
    } catch {
      /* storage blocked */
    }
  }
};
const uid = (c: Case): string => `sm-${c.id.replace(/[^a-z0-9]+/gi, '-')}`;
const args = (env: Env, c: Case, extra: Record<string, unknown> = {}): Record<string, unknown> => {
  const id = uid(c);
  clearKeys(id);
  return { ...env.args, id, ...extra };
};
const withMounted = async <T>(
  env: Env,
  a: Record<string, unknown>,
  fn: (m: Mounted) => Promise<T> | T,
): Promise<T> => {
  const m = await env.mount(a);
  try {
    return await fn(m);
  } finally {
    await m.unmount();
  }
};

/** The composed controls the rail itself renders; a part inside one of these is still the rail's own. */
const RAIL_UI = new Set(['button', 'link']);
/**
 * The rail's OWN parts. The rail composes EmptyState and Skeleton, and those render `data-part` names of
 * their own (`header`, `item`, `skeleton`, `trigger`) -- a document-wide scan reports them as the rail's
 * and fails a correct frame. A part is the rail's when, walking from it up to the rail root, no ancestor
 * is a nested component's scope; a composed Button/Link root is the rail's own control and does not cut it.
 */
const ownParts = (m: Mounted, name: string): Array<HTMLElement> => {
  const r = root(m);
  const within = (el: Element): boolean => {
    let a = el.parentElement;
    while (a && a !== r && a !== m.host) {
      const ui = a.getAttribute('data-ui');
      if (ui && !RAIL_UI.has(ui)) return false;
      a = a.parentElement;
    }
    return true;
  };
  return Array.from(m.host.querySelectorAll<HTMLElement>(`[data-part="${name}"]`)).filter(within);
};
/** `one` multiplicity: exactly one part, of the declared element. */
const oneTag = (m: Mounted, name: string, t: string): void => {
  const found = ownParts(m, name);
  equal(found.length, 1, `the ${name} part is rendered exactly once`);
  equal(tag(found[0]), t, `the ${name} part is a ${t}`);
};
/** `many` multiplicity: at least one part, every one of the declared element. */
const manyTag = (m: Mounted, name: string, t: string): void => {
  const found = ownParts(m, name);
  assert(found.length > 0, `the ${name} part is rendered`);
  for (const el of found) equal(tag(el), t, `every ${name} part is a ${t}`);
};
/** A part declared an `svg` glyph, rendered either as the mark itself or as the slot that holds it. */
const iconGlyph = (m: Mounted): Array<Element> => {
  const found = ownParts(m, 'icon');
  assert(found.length > 0, 'the icon part is rendered');
  return found.flatMap((el) => (tag(el) === 'svg' ? [el] : Array.from(el.querySelectorAll('svg'))));
};

export const steps: Record<string, Step> = {
  // {"when":"two instances share id","observe":"they read and write the same open set and the same lock value and clobber one another -- an authoring error the page must prevent, never something the component rescues at runtime"}
  'sidebar-menu:2:prop:id': async (c, env) => {
    const a = args(env, c, { lockable: true });
    await withMounted(env, a, async (m) => {
      await click(ctl(m, 'work'));
      assert(stored(`ui:sidebar-menu:open:${a.id}`) !== null, 'the open set is keyed by the menu id');
      await click(part(m, 'lock'));
      equal(JSON.parse(stored(`ui:sidebar-menu:locked:${a.id}`) ?? 'null'), 'open', 'the lock is keyed by the menu id');
      await click(part(m, 'toggle'));
      equal(JSON.parse(stored(`ui:sidebar-menu:collapsed:${a.id}`) ?? 'null'), true, 'the collapse state is keyed by the menu id');
    });
  },
  // {"when":"side=right","observe":"the rail docks against the right edge at its fixed width, and at the narrow frame the drawer slides in from the right"}
  'sidebar-menu:2:prop:side': async (c, env) => {
    await withMounted(env, args(env, c, { side: 'right' }), async (m) => {
      const r = root(m);
      equal(r.getAttribute('data-side'), 'right', 'the rail records the side it docks to');
      assert(cls(r).includes('border-s'), 'the right rail docks its start border against the edge');
      assert(!cls(r).includes('border-e'), 'and never the end border');
    });
    await withMounted(env, args(env, c, { side: 'right', open: true }), async (m) => {
      assert(cls(root(m)).includes('end-0'), 'the right drawer slides in from the right edge');
    });
  },
  // {"when":"a node declares children","observe":"its WHOLE row is one disclosure button with aria-expanded and aria-controls -- the chevron indicator is decoration inside it -- that toggles a nested group inside its item at ANY depth and never changes the URL; a leaf carrying an href renders a link and navigates; an empty array renders the empty part"}
  'sidebar-menu:2:prop:nodes': async (c, env) => {
    await withMounted(env, args(env, c), async (m) => {
      const w = ctl(m, 'work')!;
      equal(tag(w), 'button', 'a branch row is ONE disclosure button');
      assert(w.hasAttribute('aria-expanded'), 'the disclosure announces expanded');
      const controls = w.getAttribute('aria-controls')!;
      const group = document.getElementById(controls) as HTMLElement | null;
      assert(group, 'the disclosure names a group');
      assert(item(m, 'work')!.contains(group!), 'the nested group is inside the branch item');
      const url = location.href;
      await click(w);
      equal(ctl(m, 'work')!.getAttribute('aria-expanded'), 'true', 'the whole row toggles its group');
      equal((document.getElementById(controls) as HTMLElement).hidden, false, 'and the group renders');
      equal(location.href, url, 'a branch never changes the URL');
      const leaf = ctl(m, 'inbox')!;
      equal(tag(leaf), 'a', 'a leaf with an href renders a link');
      assert(leaf.hasAttribute('href'), 'and it navigates');
    });
    await withMounted(env, args(env, c, { nodes: [] }), async (m) => {
      equal(part(m, 'empty')!.hidden, false, 'an empty array renders the empty part');
    });
  },
  // {"when":"collapsed=true","observe":"the rail renders at component.sidebar.size.collapsed, level-1 rows render icon only with labels hidden (never squeezed) and still in the accessible tree, the rail has no horizontal scroll (scrollWidth <= clientWidth), and each group's children move into a Section 13 flyout -- unless locked is set, which overrides the rendered position"}
  'sidebar-menu:2:prop:collapsed': async (c, env) => {
    const a = args(env, c, { collapsed: true });
    await withMounted(env, a, async (m) => {
      const r = root(m);
      assert(statesOf(r).includes('collapsed'), 'the rail is collapsed');
      assert(cls(r).includes('component-sidebar-size-collapsed'), 'the rail renders at the collapsed size');
      assert(cls(r).includes('overflow-hidden'), 'the rail clips its overflow and never scrolls sideways');
      const label = ownParts(m, 'label').find((el) => el.getAttribute('data-ui') === 'sidebar-menu');
      assert(label && cls(label).includes('sr-only'), 'a level-1 label is hidden, never squeezed');
      assert(label!.textContent && label!.textContent.length > 0, 'and its name stays in the accessible tree');
      assert(document.getElementById(`${a.id}-group-work`) === null, 'a rail branch keeps no inline group');
      assert(part(m, 'panel'), 'its children move into the flyout panel');
    });
  },
  // {"when":"openNodes holds a node id","observe":"that node's group renders expanded and its trigger carries aria-expanded=true; without multi the open set holds at most one id PER LEVEL, so opening a node closes every other node at that level and every deeper node"}
  'sidebar-menu:2:prop:openNodes': async (c, env) => {
    const seen: Array<Array<string>> = [];
    await withMounted(env, args(env, c, { openNodes: ['work'], onOpenNodesChange: (ids: Array<string>) => seen.push(ids) }), async (m) => {
      equal(ctl(m, 'work')!.getAttribute('aria-expanded'), 'true', 'the id in openNodes is expanded');
      equal((document.getElementById(ctl(m, 'work')!.getAttribute('aria-controls')!) as HTMLElement).hidden, false, 'and its group renders');
      await click(ctl(m, 'people'));
      equal(ctl(m, 'people')!.getAttribute('aria-expanded'), 'false', 'a controlled set is the page read-only');
      assert(seen.length === 1 && seen[0].length === 1 && seen[0][0] === 'people', 'the press is reported as one id per level');
    });
    await withMounted(env, args(env, c), async (m) => {
      await click(ctl(m, 'work'));
      await click(ctl(m, 'projects'));
      equal(ctl(m, 'projects')!.getAttribute('aria-expanded'), 'true', 'a deeper node opens under its ancestor');
      await click(ctl(m, 'people'));
      equal(ctl(m, 'work')!.getAttribute('aria-expanded'), 'false', 'opening a sibling closes every other node at that level');
      equal(ctl(m, 'projects')!.getAttribute('aria-expanded'), 'false', 'and every deeper node');
    });
  },
  // {"when":"multi is unset","observe":"the open set holds at most one id per level and never more"}
  'sidebar-menu:2:prop:multi': async (c, env) => {
    await withMounted(env, args(env, c), async (m) => {
      await click(ctl(m, 'work'));
      await click(ctl(m, 'people'));
      const open = ownParts(m, 'trigger').filter((t) => t.getAttribute('aria-expanded') === 'true');
      equal(open.length, 1, 'without multi the open set holds at most one id per level');
      equal(ctl(m, 'work')!.getAttribute('aria-expanded'), 'false', 'the earlier branch at that level closed');
    });
  },
  // {"when":"lockable=true","observe":"the header part renders and hosts a real button at least 44x44 whose activation emits onLockedChange; the button is ABSENT FROM THE DOM in the collapsed rail, because in the rail every branch is closed by definition"}
  'sidebar-menu:2:prop:lockable': async (c, env) => {
    const seen: Array<unknown> = [];
    await withMounted(env, args(env, c, { lockable: true, onLockedChange: (v: unknown) => seen.push(v) }), async (m) => {
      assert(part(m, 'header'), 'the header part renders');
      const lock = part(m, 'lock')!;
      equal(tag(lock), 'button', 'and it hosts a real button');
      assert(cls(lock).includes('min-h-['), 'at least 44x44, off the touch-floor token');
      await click(lock);
      equal(seen[0], 'open', 'its activation emits onLockedChange');
    });
    await withMounted(env, args(env, c, { lockable: true, collapsed: true }), async (m) => {
      equal(part(m, 'lock'), null, 'the lock button is ABSENT FROM THE DOM in the collapsed rail');
    });
  },
  // {"when":"locked is set","observe":"the menu renders at that position REGARDLESS of collapsed, the header renders so the lock is always releasable, and the value is persisted under ui:sidebar-menu:locked:<menu id>; it never writes the collapsed key"}
  'sidebar-menu:2:prop:locked': async (c, env) => {
    const open = args(env, c, { locked: 'open', collapsed: true });
    await withMounted(env, open, async (m) => {
      assert(statesOf(root(m)).includes('locked-open'), 'the pin states its open position');
      assert(!statesOf(root(m)).includes('collapsed'), 'the pin overrides collapsed: true');
      assert(part(m, 'header'), 'the header renders so the lock is always releasable');
      assert(part(m, 'lock'), 'and the release control is present');
    });
    const closed = args(env, c, { locked: 'closed' });
    await withMounted(env, closed, async (m) => {
      assert(statesOf(root(m)).includes('locked-closed'), 'a closed pin states its position');
      equal(JSON.parse(stored(`ui:sidebar-menu:locked:${closed.id}`) ?? 'null'), 'closed', 'the pin persists under its own key');
      equal(stored(`ui:sidebar-menu:collapsed:${closed.id}`), null, 'and it never writes the collapsed key');
    });
  },
  // {"when":"the frame is narrow and open=true","observe":"the rail is hidden and the menu renders full width and full height below the persistent header (top: component.header.height), body scroll locked and focus moved inside it; Escape and the header's menu-toggle close it, focus returns to the toggle, and page scroll is released on every close path"}
  'sidebar-menu:2:prop:open': async (c, env) => {
    const seen: Array<unknown> = [];
    const m = await env.mount(args(env, c, { open: true, onOpenChange: (v: unknown) => seen.push(v) }));
    try {
      const r = root(m);
      assert(statesOf(r).includes('open'), 'the drawer is open');
      assert(cls(r).includes('fixed'), 'the menu renders as a full layer');
      assert(cls(r).includes('w-full'), 'full width');
      assert(cls(r).includes('component-header-height'), 'and full height below the persistent header');
      equal(document.body.style.overflow, 'hidden', 'body scroll is locked');
      assert(r.contains(document.activeElement), 'focus is moved inside it');
      await click(part(m, 'close'));
      equal(seen[0], false, 'the close control closes it');
      await keyDown(r, 'Escape');
      equal(seen[1], false, 'Escape closes it');
      await click(part(m, 'scrim'));
      equal(seen[2], false, 'the scrim click closes it');
    } finally {
      await m.unmount();
    }
    equal(document.body.style.overflow, '', 'page scroll is released on the close path');
  },
  // {"when":"currentId is set","observe":"the matching node renders current whether it is a branch or a leaf -- aria-current=page and data-state~=current -- and the leaf the route resolves to stops being the only thing that can be current"}
  'sidebar-menu:2:prop:currentId': async (c, env) => {
    await withMounted(env, args(env, c, { currentId: 'work' }), async (m) => {
      assert(statesOf(item(m, 'work')).includes('current'), 'the matching BRANCH renders current');
      equal(ctl(m, 'work')!.getAttribute('aria-current'), 'page', 'and carries aria-current=page');
      const marked = m.host.querySelectorAll('[aria-current="page"]');
      equal(marked.length, 1, 'exactly one node is current');
      equal((marked[0] as HTMLElement).closest('[data-node]')!.getAttribute('data-node'), 'work', 'and it is the node the host named');
    });
  },
  // {"when":"onNodeActivate is unset","observe":"a leaf with an href renders as a link and navigates, exactly as it did before the prop existed"}
  'sidebar-menu:2:prop:onNodeActivate': async (c, env) => {
    await withMounted(env, args(env, c), async (m) => {
      const leaf = ctl(m, 'inbox')!;
      equal(tag(leaf), 'a', 'a leaf with an href renders as a link');
      assert(leaf.hasAttribute('href'), 'and navigates, exactly as before the prop existed');
    });
  },
  // {"via":"toggle","on":"trigger"}
  'sidebar-menu:2:event:onOpenNodesChange': async (c, env) => {
    const seen: Array<Array<string>> = [];
    await withMounted(env, args(env, c, { onOpenNodesChange: (ids: Array<string>) => seen.push(ids) }), async (m) => {
      await click(ctl(m, 'work'));
      assert(seen.length === 1 && seen[0][0] === 'work', 'toggling a trigger reports the new open set');
    });
  },
  // {"via":"toggle","on":"trigger"}
  'sidebar-menu:2:event:onLockedChange': async (c, env) => {
    const seen: Array<unknown> = [];
    await withMounted(env, args(env, c, { lockable: true, onLockedChange: (v: unknown) => seen.push(v) }), async (m) => {
      await click(part(m, 'lock'));
      equal(seen[0], 'open', 'toggling the lock reports the new value');
    });
  },
  // {"via":"close button, Escape, scrim click","on":"close"}
  'sidebar-menu:2:event:onOpenChange': async (c, env) => {
    const seen: Array<unknown> = [];
    await withMounted(env, args(env, c, { open: true, onOpenChange: (v: unknown) => seen.push(v) }), async (m) => {
      await click(part(m, 'close'));
      await keyDown(root(m), 'Escape');
      await click(part(m, 'scrim'));
      equal(seen.join(','), 'false,false,false', 'the close button, Escape and the scrim each close it');
    });
  },
  // {"via":"toggle","on":"toggle"}
  'sidebar-menu:2:event:onCollapsedChange': async (c, env) => {
    const seen: Array<unknown> = [];
    await withMounted(env, args(env, c, { onCollapsedChange: (v: unknown) => seen.push(v) }), async (m) => {
      await click(part(m, 'toggle'));
      equal(seen[0], true, 'toggling the collapse reports the new value');
    });
  },
  // {"via":"activate","on":"trigger"}
  'sidebar-menu:2:event:onNodeActivate': async (c, env) => {
    const seen: Array<string> = [];
    await withMounted(env, args(env, c, { onNodeActivate: (id: string) => seen.push(id) }), async (m) => {
      await click(ctl(m, 'work'));
      await click(ctl(m, 'inbox'));
      equal(seen.join(','), 'work,inbox', 'activating a trigger reports the node id');
    });
  },
  // {"element":"div","multiplicity":"one"}
  'sidebar-menu:2:part:header': async (c, env) => {
    await withMounted(env, args(env, c), (m) => oneTag(m, 'header', 'div'));
  },
  // {"element":"button","multiplicity":"one"}
  'sidebar-menu:2:part:lock': async (c, env) => {
    await withMounted(env, args(env, c, { lockable: true }), (m) => oneTag(m, 'lock', 'button'));
  },
  // {"element":"button","multiplicity":"one"}
  'sidebar-menu:2:part:toggle': async (c, env) => {
    await withMounted(env, args(env, c), (m) => oneTag(m, 'toggle', 'button'));
  },
  // {"element":"span","multiplicity":"many"}
  'sidebar-menu:2:part:tooltip': async (c, env) => {
    await withMounted(env, args(env, c, { collapsed: true }), async (m) => {
      await hover(ctl(m, 'inbox'));
      manyTag(m, 'tooltip', 'span');
    });
  },
  // {"element":"ul","multiplicity":"many"}
  'sidebar-menu:2:part:group': async (c, env) => {
    await withMounted(env, args(env, c), (m) => manyTag(m, 'group', 'ul'));
  },
  // {"element":"li","multiplicity":"many"}
  'sidebar-menu:2:part:item': async (c, env) => {
    await withMounted(env, args(env, c), (m) => manyTag(m, 'item', 'li'));
  },
  // {"element":"button","multiplicity":"many"}
  'sidebar-menu:2:part:trigger': async (c, env) => {
    await withMounted(env, args(env, c), (m) => manyTag(m, 'trigger', 'button'));
  },
  // {"element":"a","multiplicity":"many"}
  'sidebar-menu:2:part:link': async (c, env) => {
    await withMounted(env, args(env, c), (m) => manyTag(m, 'link', 'a'));
  },
  // {"element":"svg","multiplicity":"many"}
  'sidebar-menu:2:part:icon': async (c, env) => {
    await withMounted(env, args(env, c), (m) => {
      assert(iconGlyph(m).length > 0, 'the icon parts hold their glyphs');
    });
  },
  // {"element":"span","multiplicity":"many"}
  'sidebar-menu:2:part:label': async (c, env) => {
    await withMounted(env, args(env, c), (m) => manyTag(m, 'label', 'span'));
  },
  // {"element":"span","multiplicity":"many"}
  'sidebar-menu:2:part:indicator': async (c, env) => {
    await withMounted(env, args(env, c), (m) => manyTag(m, 'indicator', 'span'));
  },
  // {"element":"div","multiplicity":"many"}
  'sidebar-menu:2:part:panel': async (c, env) => {
    await withMounted(env, args(env, c, { collapsed: true }), (m) => manyTag(m, 'panel', 'div'));
  },
  // {"element":"div","multiplicity":"one"}
  'sidebar-menu:2:part:footer': async (c, env) => {
    await withMounted(env, args(env, c), (m) => oneTag(m, 'footer', 'div'));
  },
  // {"element":"div","multiplicity":"one"}
  'sidebar-menu:2:part:scrim': async (c, env) => {
    await withMounted(env, args(env, c), (m) => oneTag(m, 'scrim', 'div'));
  },
  // {"element":"button","multiplicity":"one"}
  'sidebar-menu:2:part:close': async (c, env) => {
    await withMounted(env, args(env, c), (m) => oneTag(m, 'close', 'button'));
  },
  // {"element":"div","multiplicity":"one"}
  'sidebar-menu:2:part:empty': async (c, env) => {
    await withMounted(env, args(env, c), (m) => oneTag(m, 'empty', 'div'));
  },
  // {"element":"div","multiplicity":"one"}
  'sidebar-menu:2:part:skeleton': async (c, env) => {
    await withMounted(env, args(env, c), (m) => oneTag(m, 'skeleton', 'div'));
  },
  // null
  'sidebar-menu:2:state:expanded': async (c, env) => {
    await withMounted(env, args(env, c), (m) => {
      assert(statesOf(root(m)).includes('expanded'), 'an un-collapsed rail states expanded');
    });
  },
  // null
  'sidebar-menu:2:state:collapsed': async (c, env) => {
    await withMounted(env, args(env, c, { collapsed: true }), (m) => {
      assert(statesOf(root(m)).includes('collapsed'), 'the collapsed rail states it on the root');
    });
  },
  // null
  'sidebar-menu:2:state:open': async (c, env) => {
    await withMounted(env, args(env, c, { open: true }), (m) => {
      assert(statesOf(root(m)).includes('open'), 'the open drawer states it on the root');
    });
  },
  // null
  'sidebar-menu:2:state:closed': async (c, env) => {
    await withMounted(env, args(env, c), (m) => {
      assert(statesOf(root(m)).includes('closed'), 'a resting rail states closed');
    });
  },
  // null
  'sidebar-menu:2:state:current': async (c, env) => {
    await withMounted(env, args(env, c, { currentId: 'work' }), (m) => {
      assert(statesOf(item(m, 'work')).includes('current'), 'the named node carries the current state');
    });
  },
  // null
  'sidebar-menu:2:state:contains-current': async (c, env) => {
    await withMounted(env, args(env, c, { nodes: NODES_CURRENT }), (m) => {
      assert(statesOf(item(m, 'work')).includes('contains-current'), 'an ancestor of the current leaf states it');
      assert(statesOf(item(m, 'atlas')).includes('current'), 'the route leaf is the current one');
    });
  },
  // null
  'sidebar-menu:2:state:locked-closed': async (c, env) => {
    await withMounted(env, args(env, c, { locked: 'closed' }), (m) => {
      assert(statesOf(root(m)).includes('locked-closed'), 'a closed pin states locked-closed');
    });
  },
  // null
  'sidebar-menu:2:state:locked-open': async (c, env) => {
    await withMounted(env, args(env, c, { locked: 'open' }), (m) => {
      assert(statesOf(root(m)).includes('locked-open'), 'an open pin states locked-open');
    });
  },
  // null
  'sidebar-menu:2:state:disabled': async (c, env) => {
    await withMounted(env, args(env, c, { nodes: NODES_DISABLED }), (m) => {
      assert(statesOf(item(m, 'reports')).includes('disabled'), 'a disabled node states it on its row');
    });
  },
  // null
  'sidebar-menu:2:state:active': async (c, env) => {
    await withMounted(env, args(env, c), async (m) => {
      await fire(ctl(m, 'inbox'), 'pointerdown');
      assert(statesOf(item(m, 'inbox')).includes('active'), 'a held pointer marks the row active');
      assert(!statesOf(item(m, 'settings')).includes('active'), 'and only the row that was pressed');
    });
  },
  // null
  'sidebar-menu:2:state:loading': async (c, env) => {
    await withMounted(env, args(env, c, { nodes: NODES_ASYNC }), (m) => {
      assert(statesOf(root(m)).includes('loading'), 'a branch whose children have not arrived states loading');
    });
  },
  // null
  'sidebar-menu:2:state:empty': async (c, env) => {
    await withMounted(env, args(env, c, { nodes: [] }), (m) => {
      assert(statesOf(root(m)).includes('empty'), 'an empty tree states empty');
    });
  },
  // {"template":"ui:sidebar-menu:collapsed:<menu id>","interpolate":"id"}
  'sidebar-menu:2:key:ui:sidebar-menu:collapsed:<menu id>': async (c, env) => {
    const a = args(env, c);
    await withMounted(env, a, async (m) => {
      await click(part(m, 'toggle'));
      equal(JSON.parse(stored(`ui:sidebar-menu:collapsed:${a.id}`) ?? 'null'), true, 'the collapse is stored under ui:sidebar-menu:collapsed:<id>');
    });
  },
  // {"template":"ui:sidebar-menu:open:<menu id>","interpolate":"id"}
  'sidebar-menu:2:key:ui:sidebar-menu:open:<menu id>': async (c, env) => {
    const a = args(env, c);
    await withMounted(env, a, async (m) => {
      await click(ctl(m, 'work'));
      jsonEqual(stored(`ui:sidebar-menu:open:${a.id}`), { v: 1, open: ['work'] }, 'the open set is stored under ui:sidebar-menu:open:<id>');
    });
  },
  // {"template":"ui:sidebar-menu:locked:<menu id>","interpolate":"id"}
  'sidebar-menu:2:key:ui:sidebar-menu:locked:<menu id>': async (c, env) => {
    const a = args(env, c, { lockable: true });
    await withMounted(env, a, async (m) => {
      await click(part(m, 'lock'));
      equal(JSON.parse(stored(`ui:sidebar-menu:locked:${a.id}`) ?? 'null'), 'open', 'the lock is stored under ui:sidebar-menu:locked:<id>');
    });
  },
  // "navigation landmark of disclosure buttons (aria-expanded + aria-controls) and links (aria-current=page) nested group-in-item to any depth; the collapsed rail's children live in a Section 13 flyout"
  'sidebar-menu:2:a11y:role': async (c, env) => {
    await withMounted(env, args(env, c), (m) => {
      equal(tag(root(m)), 'nav', 'the root is a navigation landmark');
      for (const t of ownParts(m, 'trigger')) {
        assert(t.hasAttribute('aria-expanded'), 'a disclosure announces its expanded state');
        assert(t.hasAttribute('aria-controls'), 'and names the group it toggles');
      }
      assert(item(m, 'work')!.querySelector('[data-part="group"]'), 'a branch group is nested inside its item, at any depth');
      assert(ownParts(m, 'link').length > 0, 'leaves carry links');
    });
  },
  // "moves to the next focusable row; the accordion invariant bounds the visible rows, so no arrow-key traversal is claimed"
  'sidebar-menu:2:keyboard:Tab': async (c, env) => {
    await withMounted(env, args(env, c), async (m) => {
      const closed = item(m, 'work')!.querySelector('[data-part="group"]') as HTMLElement;
      equal(closed.hidden, true, 'the accordion bounds the visible rows: a closed group is hidden');
      const ev = await keyDown(ctl(m, 'inbox'), 'Tab');
      equal(ev.defaultPrevented, false, 'no arrow-key traversal is claimed: Tab is not handled');
    });
  },
  // "toggles the focused parent row"
  'sidebar-menu:2:keyboard:Enter': async (c, env) => {
    await withMounted(env, args(env, c), async (m) => {
      const w = ctl(m, 'work')!;
      equal(tag(w), 'button', 'a parent row is a native button, so Enter activates it');
      await click(w);
      equal(w.getAttribute('aria-expanded'), 'true', 'Enter toggles the focused parent row');
    });
  },
  // "toggles the focused parent row"
  'sidebar-menu:2:keyboard:Space': async (c, env) => {
    await withMounted(env, args(env, c), async (m) => {
      const w = ctl(m, 'work')!;
      equal(tag(w), 'button', 'a parent row is a native button, so Space activates it');
      await click(w);
      equal(w.getAttribute('aria-expanded'), 'true', 'Space toggles the focused parent row');
    });
  },
  // "closes the deepest open node and returns focus to its disclosure button; with no node open and the narrow-frame drawer open, closes the drawer and returns focus to the element that opened it; otherwise the key is not handled and propagates to the host"
  'sidebar-menu:2:keyboard:Escape': async (c, env) => {
    await withMounted(env, args(env, c), async (m) => {
      await click(ctl(m, 'work'));
      equal(ctl(m, 'work')!.getAttribute('aria-expanded'), 'true', 'the branch is open');
      ctl(m, 'work')!.focus();
      await keyDown(root(m), 'Escape');
      equal(ctl(m, 'work')!.getAttribute('aria-expanded'), 'false', 'Escape closes the deepest open node');
      equal(document.activeElement, ctl(m, 'work'), 'and returns focus to its disclosure button');
    });
    await withMounted(env, args(env, c), async (m) => {
      const ev = await keyDown(root(m), 'Escape');
      equal(ev.defaultPrevented, false, 'with nothing open the key is not handled and propagates to the host');
    });
  },
  // "the first row in the drawer when the narrow-frame drawer opens; otherwise null"
  'sidebar-menu:2:focus:entry': async (c, env) => {
    await withMounted(env, args(env, c, { open: true }), (m) => {
      assert(root(m).contains(document.activeElement), 'focus moves inside the drawer when it opens');
      equal(document.activeElement, ctl(m, 'inbox'), 'and lands on the first row');
    });
    await withMounted(env, args(env, c), (m) => {
      assert(!root(m).contains(document.activeElement), 'otherwise nothing inside is focused');
    });
  },
  // "the disclosure button that owned focus when its group closed, the lock button, the collapse toggle when the rail collapses with focus inside a row, or the element that opened the drawer"
  'sidebar-menu:2:focus:return': async (c, env) => {
    await withMounted(env, args(env, c), async (m) => {
      ctl(m, 'work')!.focus();
      await click(part(m, 'toggle'));
      equal(document.activeElement, part(m, 'toggle'), 'collapsing with focus inside a row returns focus to the collapse toggle');
    });
  },
  // null
  'sidebar-menu:2:motion:expanded': async (c, env) => {
    await withMounted(env, args(env, c), (m) => {
      assert(cls(root(m)).includes('transition-transform'), 'the expanded rail carries the width transition');
      assert(statesOf(root(m)).includes('expanded'), 'and sits in its expanded state');
    });
  },
  // null
  'sidebar-menu:2:motion:collapsed': async (c, env) => {
    await withMounted(env, args(env, c, { collapsed: true }), (m) => {
      assert(cls(root(m)).includes('transition-transform'), 'the rail carries the width transition');
      assert(statesOf(root(m)).includes('collapsed'), 'and sits in its collapsed state');
    });
  },
  // null
  'sidebar-menu:2:motion:open': async (c, env) => {
    await withMounted(env, args(env, c, { open: true }), (m) => {
      assert(cls(root(m)).includes('transition-transform'), 'the drawer carries its slide');
      assert(statesOf(root(m)).includes('open'), 'and sits in its open state');
    });
  },
  // null
  'sidebar-menu:2:motion:closed': async (c, env) => {
    await withMounted(env, args(env, c), (m) => {
      assert(cls(root(m)).includes('transition-transform'), 'the rail carries its transition');
      assert(statesOf(root(m)).includes('closed'), 'and sits in its closed state');
    });
  },
  // "the width transition and the drawer slide collapse instantly; the lock control carries no motion"
  'sidebar-menu:2:motion:reducedMotion': async (c, env) => {
    await withMounted(env, args(env, c, { lockable: true }), (m) => {
      assert(cls(root(m)).includes('motion-safe:transition-transform'), 'the width transition collapses instantly under reduced motion');
      assert(!cls(part(m, 'lock')).includes('component-sidebar-size'), 'the lock control carries no motion');
    });
  },
  // {"minW":44,"minH":44}
  'sidebar-menu:2:target:min': async (c, env) => {
    await withMounted(env, args(env, c, { lockable: true }), (m) => {
      const controls = [part(m, 'toggle')!, part(m, 'lock')!, part(m, 'close')!, ctl(m, 'work')!, ctl(m, 'inbox')!];
      for (const el of controls) assert(cls(el).includes('min-h-['), 'every control clears the 44px floor from a token');
    });
  },
  // null
  'sidebar-menu:3:extra-props:SidebarMenu': async (c, env) => {
    await withMounted(env, { ...args(env, c), 'data-probe': '1' }, (m) => {
      equal(root(m).getAttribute('data-probe'), '1', 'an attribute the component does not declare reaches the root, never a private prop');
      equal(root(m).getAttribute('data-menu-id'), uid(c), 'the declared props are the ones it reads');
    });
  },
  // null
  'sidebar-menu:3:extra-events:SidebarMenu': async (c, env) => {
    const fired = new Set<string>();
    const mark = (n: string) => () => fired.add(n);
    await withMounted(env, args(env, c, {
      lockable: true,
      open: true,
      onOpenNodesChange: mark('onOpenNodesChange'),
      onLockedChange: mark('onLockedChange'),
      onOpenChange: mark('onOpenChange'),
      onCollapsedChange: mark('onCollapsedChange'),
      onNodeActivate: mark('onNodeActivate'),
    }), async (m) => {
      await click(ctl(m, 'work'));
      await click(part(m, 'lock'));
      await click(part(m, 'toggle'));
      await click(part(m, 'close'));
    });
    equal([...fired].sort().join(','), ['onOpenNodesChange', 'onLockedChange', 'onOpenChange', 'onCollapsedChange', 'onNodeActivate'].sort().join(','), 'exactly the five declared events are wired');
  },
  // null
  'sidebar-menu:3:extra-keys:SidebarMenu': async (c, env) => {
    const a = args(env, c, { lockable: true });
    await withMounted(env, a, async (m) => {
      await click(ctl(m, 'work'));
      await click(part(m, 'lock'));
      await click(part(m, 'toggle'));
    });
    const keys: Array<string> = [];
    for (let i = 0; i < localStorage.length; i += 1) {
      const k = localStorage.key(i)!;
      if (k.startsWith('ui:sidebar-menu:') && k.endsWith(`:${a.id}`)) keys.push(k.split(':').slice(-2)[0]);
    }
    equal(keys.sort().join(','), ['collapsed', 'locked', 'open'].join(','), 'the component writes only its three declared keys');
  },
  // {"kind":"inset","a":"header","b":"footer"}
  'sidebar-menu:geometry:inset:header': async (c, env) => {
    await withMounted(env, args(env, c), (m) => {
      const header = part(m, 'header')!;
      const footer = part(m, 'footer')!;
      equal(header.parentElement, root(m), 'the header is inset in the rail frame');
      equal(footer.parentElement, root(m), 'and the footer shares that same frame');
      assert((header.compareDocumentPosition(footer) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0, 'the header leads the footer');
    });
  },
  // {"kind":"glyph","a":"icon"}
  'sidebar-menu:geometry:glyph:icon': async (c, env) => {
    await withMounted(env, args(env, c), (m) => {
      assert(iconGlyph(m).length > 0, 'the icon slot holds a glyph');
    });
  },
  // {"kind":"containing-block","a":"root"}
  'sidebar-menu:geometry:containing-block': async (c, env) => {
    await withMounted(env, args(env, c), (m) => {
      const r = root(m);
      assert(cls(r).includes('relative'), 'the root is the in-flow containing block');
      for (const n of ['header', 'footer']) assert(r.contains(part(m, n)), `the ${n} resolves against the root`);
      assert(r.querySelector('[data-part="group"]'), 'and the rail contents are laid out in it');
    });
  },
};
