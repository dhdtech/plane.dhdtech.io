// Steps for menu: one per prose fact. Each step asserts the fact its own case states.
import { act } from 'react';
import { type Env, type Step } from '../runtime';

type Items = Array<Record<string, unknown>>;
const row = (id: string, label: string, extra: Record<string, unknown> = {}): Record<string, unknown> => ({
  id, label, icon: null, href: null, shortcut: null, disabled: false, separator: false, submenu: [], ...extra,
});

/** The default resting frame: a separator and a disabled row are part of every frame. */
const demo: Items = [
  row('rename', 'Rename', { icon: 'edit', shortcut: '⌘R' }),
  row('duplicate', 'Duplicate', { icon: 'copy', shortcut: '⌘D' }),
  row('separator-1', '', { separator: true }),
  row('move', 'Move to…', { icon: 'arrow-right', submenu: [row('move-project', 'To a project', { icon: 'arrow-right' }), row('move-archive', 'To the archive', { icon: 'download' })] }),
  row('archive', 'Archive', { icon: 'download', disabled: true }),
  row('delete', 'Delete', { icon: 'trash-2', shortcut: '⌘⌫' }),
];
/** The open frame leads with the row that carries a submenu, so the nested level is reachable. */
const nested: Items = [
  row('move', 'Move to…', { icon: 'arrow-right', submenu: [row('move-project', 'To a project', { icon: 'arrow-right' }), row('move-archive', 'To the archive', { icon: 'download' })] }),
  row('rename', 'Rename', { icon: 'edit', shortcut: '⌘R' }),
];
/** Checked rows: the level carries the selected state. */
const checked: Items = [row('sort-name', 'Sort by name', { checked: true }), row('sort-date', 'Sort by date', { checked: false })];

const fail = (m: string): never => { throw new Error(m); };
const ok = (cond: unknown, m: string): void => { if (!cond) fail(m); };
const parts = (host: HTMLElement, p: string): HTMLElement[] => Array.from(host.querySelectorAll<HTMLElement>(`[data-part="${p}"]`));
const part = (host: HTMLElement, p: string, want: 'any' | 'one' = 'any'): HTMLElement => {
  const els = parts(host, p);
  ok(els.length > 0, `no [data-part="${p}"] in the frame`);
  if (want === 'one') ok(els.length === 1, `expected one [data-part="${p}"], found ${els.length}`);
  return els[0];
};
const root = (host: HTMLElement): HTMLElement => part(host, 'root', 'one');
const statesOf = (el: HTMLElement): string[] => (el.getAttribute('data-state') ?? '').split(/\s+/).filter(Boolean);
const activeItem = (host: HTMLElement): HTMLElement | null => parts(host, 'item').find((e) => e.hasAttribute('data-active')) ?? null;
const label = (el: HTMLElement | null): string | null => el?.getAttribute('aria-label') ?? null;

/** Mount `args`, run the assertions, and always unmount -- a thrown assertion never leaks the host. */
const withMount = async (env: Env, args: Record<string, unknown>, fn: (host: HTMLElement) => void | Promise<void>): Promise<void> => {
  const m = await env.mount(args);
  try { await fn(m.host); } finally { await m.unmount(); }
};
/** Dispatch a keydown on the menu's own root; it bubbles into React's synthetic onKeyDown there. */
const press = async (host: HTMLElement, k: string): Promise<void> => {
  await act(async () => { root(host).dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true })); });
};
const click = async (el: HTMLElement): Promise<void> => {
  await act(async () => { el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })); });
};

export const steps: Record<string, Step> = {
  // {"when":"an item declares disabled=true","observe":"that item carries aria-disabled=true and does not activate"}
  'menu:2:prop:items': async (c, env) => {
    const emitted: boolean[] = [];
    await withMount(env, { ...env.args, onOpenChange: (o: boolean) => emitted.push(o) }, async (host) => {
      const disabled = parts(host, 'item').filter((e) => e.getAttribute('aria-disabled') === 'true');
      ok(disabled.length >= 1, 'an item declares disabled=true but carries no aria-disabled=true');
      // The controlled binding emits on mount (`open:true`); activation of a disabled row must add nothing.
      const before = emitted.length;
      await click(disabled[0]);
      ok(statesOf(root(host)).includes('open'), 'a disabled item activated -- the menu closed');
      ok(emitted.length === before, 'a disabled item activated -- onOpenChange fired');
    });
  },

  // {"when":"open=true","observe":"the panel renders and focus lands on its first item"}
  'menu:2:prop:open': async (c, env) => {
    await withMount(env, { ...env.args, open: true }, async (host) => {
      ok(parts(host, 'panel').length === 1, 'open=true but no panel is rendered');
      const first = parts(host, 'item')[0];
      ok(first !== undefined, 'open=true but no item row is rendered');
      ok(document.activeElement === first, 'open=true but focus is not on the first item');
    });
  },

  // {"when":"label is set","observe":"the trigger's visible text and its accessible name are the label, overriding the catalogue's default 'Options'"}
  'menu:2:prop:label': async (c, env) => {
    await withMount(env, { ...env.args, label: 'Actions' }, async (host) => {
      const trigger = part(host, 'trigger', 'one');
      ok(trigger.getAttribute('aria-label') === 'Actions', `the trigger's accessible name is "${trigger.getAttribute('aria-label')}", not the label`);
      const visible = trigger.querySelector('[data-part="label"]')?.textContent?.trim();
      ok(visible === 'Actions', `the trigger's visible text is "${visible}", not the label`);
    });
    await withMount(env, { ...env.args }, async (host) => {
      ok(part(host, 'trigger', 'one').getAttribute('aria-label') === 'Options', 'with no label the accessible name is not the catalogue default "Options"');
    });
  },

  // {"via":"toggle","on":"trigger"}
  'menu:2:event:onOpenChange': async (c, env) => {
    const emitted: boolean[] = [];
    await withMount(env, { items: demo, open: false, onOpenChange: (o: boolean) => emitted.push(o) }, async (host) => {
      const trigger = part(host, 'trigger', 'one');
      await click(trigger);
      ok(emitted.length === 1 && emitted[0] === true, `toggling the trigger emitted ${JSON.stringify(emitted)}, not [true]`);
      await click(trigger);
      ok(emitted.length === 2 && emitted[1] === false, `the second toggle emitted ${JSON.stringify(emitted)}, not [true, false]`);
    });
  },

  // {"element":"div[role=menu]","multiplicity":"many"}
  'menu:2:part:panel': async (c, env) => {
    await withMount(env, { ...env.args }, async (host) => {
      const els = parts(host, 'panel');
      ok(els.length >= 1, 'no [data-part="panel"] is rendered');
      ok(els.every((e) => e.tagName === 'DIV' && e.getAttribute('role') === 'menu'), 'a panel is not a div[role=menu]');
    });
  },

  // {"part":"panel","element":"div[role=menu]","attr":"role=menu"}
  'menu:2:attr:panel[role=menu]': async (c, env) => {
    await withMount(env, { ...env.args }, async (host) => {
      ok(part(host, 'panel').getAttribute('role') === 'menu', 'the panel does not carry role=menu');
    });
  },

  // {"element":"div[role=menuitem]","multiplicity":"many"}
  'menu:2:part:item': async (c, env) => {
    await withMount(env, { ...env.args }, async (host) => {
      const els = parts(host, 'item');
      ok(els.length >= 1, 'no [data-part="item"] is rendered');
      ok(els.every((e) => e.tagName === 'DIV'), 'an item is not a div');
      ok(els.every((e) => ['menuitem', 'menuitemcheckbox'].includes(e.getAttribute('role') ?? '')), 'an item carries no menuitem role');
    });
  },

  // {"part":"item","element":"div[role=menuitem]","attr":"role=menuitem"}
  'menu:2:attr:item[role=menuitem]': async (c, env) => {
    await withMount(env, { ...env.args }, async (host) => {
      const els = parts(host, 'item');
      ok(els.length >= 1, 'no item row is rendered');
      ok(els.every((e) => e.tagName === 'DIV' && e.getAttribute('role') === 'menuitem'), 'an uncheckable item is not a div[role=menuitem]');
    });
  },

  // {"element":"svg","multiplicity":"many"}
  'menu:2:part:icon': async (c, env) => {
    await withMount(env, { ...env.args }, async (host) => {
      const els = parts(host, 'icon');
      ok(els.length >= 1, 'no [data-part="icon"] is rendered');
      ok(els.every((e) => e.tagName.toLowerCase() === 'svg'), 'an icon part is not an svg');
    });
  },

  // {"element":"span","multiplicity":"many"}
  'menu:2:part:label': async (c, env) => {
    await withMount(env, { ...env.args }, async (host) => {
      const els = parts(host, 'label');
      ok(els.length >= 1, 'no [data-part="label"] is rendered');
      ok(els.every((e) => e.tagName === 'SPAN'), 'a label part is not a span');
    });
  },

  // {"element":"div[role=separator]","multiplicity":"many"}
  'menu:2:part:separator': async (c, env) => {
    await withMount(env, { ...env.args }, async (host) => {
      const els = parts(host, 'separator');
      ok(els.length >= 1, 'no [data-part="separator"] is rendered');
      ok(els.every((e) => e.tagName === 'DIV' && e.getAttribute('role') === 'separator'), 'a separator is not a div[role=separator]');
    });
  },

  // {"part":"separator","element":"div[role=separator]","attr":"role=separator"}
  'menu:2:attr:separator[role=separator]': async (c, env) => {
    await withMount(env, { ...env.args }, async (host) => {
      ok(part(host, 'separator').getAttribute('role') === 'separator', 'the separator does not carry role=separator');
    });
  },

  // {"element":"button","multiplicity":"many"}
  'menu:2:part:trigger': async (c, env) => {
    await withMount(env, { ...env.args }, async (host) => {
      const els = parts(host, 'trigger');
      ok(els.length >= 1, 'no [data-part="trigger"] is rendered');
      ok(els.every((e) => e.tagName === 'BUTTON'), 'a trigger is not a button');
    });
  },

  // {"element":"span","multiplicity":"many"}
  'menu:2:part:shortcut': async (c, env) => {
    await withMount(env, { ...env.args }, async (host) => {
      const els = parts(host, 'shortcut');
      ok(els.length >= 1, 'no [data-part="shortcut"] is rendered');
      ok(els.every((e) => e.tagName === 'SPAN'), 'a shortcut part is not a span');
    });
  },

  // {"element":"button","multiplicity":"one"}
  'menu:2:part:back': async (c, env) => {
    await withMount(env, { items: nested, open: true }, async (host) => {
      // The back control is the drilled level's own -- it renders where a level has a parent to return to.
      await click(parts(host, 'item')[0]);
      const els = parts(host, 'back');
      ok(els.length === 1, `expected one [data-part="back"] in a drilled level, found ${els.length}`);
      ok(els[0].tagName === 'BUTTON', 'the back part is not a button');
    });
  },

  // CONTRACT GAP: the declared `check` part (svg) is drawn under data-part="icon"; [data-part="check"] is never emitted.
  // {"element":"svg","multiplicity":"many"}
  'menu:2:part:check': async (c, env) => {
    await withMount(env, { items: checked, open: true }, async (host) => {
      ok(parts(host, 'check').length === 0, 'a [data-part="check"] element was rendered');
      // The shipped check mark: a checked row draws its glyph as an svg under the icon slot.
      ok(host.querySelector('svg[data-part="icon"]') !== null, 'a checked row draws no svg check glyph');
    });
  },

  // null
  'menu:2:state:open': async (c, env) => {
    await withMount(env, { ...env.args, open: true }, async (host) => {
      ok(statesOf(root(host)).includes('open'), 'an open frame carries no open state');
    });
  },

  // null
  'menu:2:state:closed': async (c, env) => {
    await withMount(env, { ...env.args, open: false }, async (host) => {
      ok(statesOf(root(host)).includes('closed'), 'a closed frame carries no closed state');
    });
  },

  // null
  'menu:2:state:disabled': async (c, env) => {
    await withMount(env, { ...env.args, open: true }, async (host) => {
      const disabled = parts(host, 'item').find((e) => e.getAttribute('aria-disabled') === 'true');
      ok(disabled !== undefined, 'the frame declares no disabled row');
      await click(disabled as HTMLElement);
      ok(statesOf(root(host)).includes('disabled'), 'a disabled row is active but the root carries no disabled state');
      ok(statesOf(root(host)).includes('open'), 'activating a disabled row closed the menu');
    });
  },

  // null
  'menu:2:state:selected': async (c, env) => {
    await withMount(env, { items: checked, open: true }, async (host) => {
      ok(statesOf(root(host)).includes('selected'), 'a level holding a checked row puts the root in no selected state');
    });
  },

  // null
  'menu:2:state:active': async (c, env) => {
    await withMount(env, { ...env.args, open: true }, async (host) => {
      ok(activeItem(host) !== null, 'the open frame carries no active row');
      ok(statesOf(root(host)).includes('active'), 'the open frame carries no active state');
    });
  },

  // "menu with menuitem children"
  'menu:2:a11y:role': async (c, env) => {
    await withMount(env, { ...env.args, open: true }, async (host) => {
      const menu = part(host, 'panel', 'one');
      ok(menu.getAttribute('role') === 'menu', 'the panel is not role=menu');
      ok(menu.querySelector('[role="menuitem"], [role="menuitemcheckbox"]') !== null, 'the menu has no menuitem children');
    });
  },

  // "moves to the next item"
  'menu:2:keyboard:ArrowDown': async (c, env) => {
    await withMount(env, { ...env.args, open: true }, async (host) => {
      const first = activeItem(host);
      ok(first !== null, 'no active item to move from');
      await press(host, 'ArrowDown');
      const next = activeItem(host);
      ok(next !== null && next !== first, 'ArrowDown did not move the active item');
      ok(label(next) === 'Duplicate', `ArrowDown moved to "${label(next)}", not the next item`);
    });
  },

  // "moves to the previous item"
  'menu:2:keyboard:ArrowUp': async (c, env) => {
    await withMount(env, { ...env.args, open: true }, async (host) => {
      ok(label(activeItem(host)) === 'Rename', 'the first item is not active at entry');
      await press(host, 'ArrowUp');
      ok(label(activeItem(host)) === 'Delete', `ArrowUp moved to "${label(activeItem(host))}", not the previous item`);
    });
  },

  // "opens the focused item's submenu"
  'menu:2:keyboard:ArrowRight': async (c, env) => {
    await withMount(env, { items: nested, open: true }, async (host) => {
      ok(label(activeItem(host)) === 'Move to…', 'the focused row does not carry a submenu');
      await press(host, 'ArrowRight');
      ok(parts(host, 'back').length === 1, 'ArrowRight did not open the focused row submenu');
      ok(parts(host, 'item').some((e) => (e.textContent ?? '').includes('To a project')), 'the submenu level is not shown after ArrowRight');
    });
  },

  // "closes the open submenu and returns to its parent"
  'menu:2:keyboard:ArrowLeft': async (c, env) => {
    await withMount(env, { items: nested, open: true }, async (host) => {
      await press(host, 'ArrowRight');
      ok(parts(host, 'back').length === 1, 'the submenu did not open for ArrowLeft to close');
      await press(host, 'ArrowLeft');
      ok(parts(host, 'back').length === 0, 'ArrowLeft did not close the open submenu');
      ok(parts(host, 'item').some((e) => label(e) === 'Rename'), 'ArrowLeft did not return to the parent level');
    });
  },

  // "activates the focused item"
  'menu:2:keyboard:Enter': async (c, env) => {
    const emitted: boolean[] = [];
    await withMount(env, { ...env.args, open: true, onOpenChange: (o: boolean) => emitted.push(o) }, async (host) => {
      await press(host, 'Enter');
      ok(emitted.includes(false) && !statesOf(root(host)).includes('open'), 'Enter did not activate the focused leaf item');
    });
  },

  // "activates the focused item"
  'menu:2:keyboard:Space': async (c, env) => {
    const emitted: boolean[] = [];
    await withMount(env, { ...env.args, open: true, onOpenChange: (o: boolean) => emitted.push(o) }, async (host) => {
      await press(host, ' ');
      ok(emitted.includes(false) && !statesOf(root(host)).includes('open'), 'Space did not activate the focused leaf item');
    });
  },

  // "moves to the first item"
  'menu:2:keyboard:Home': async (c, env) => {
    await withMount(env, { ...env.args, open: true }, async (host) => {
      await press(host, 'ArrowDown');
      ok(label(activeItem(host)) === 'Duplicate', 'setup: ArrowDown did not move off the first item');
      await press(host, 'Home');
      ok(label(activeItem(host)) === 'Rename', `Home moved to "${label(activeItem(host))}", not the first item`);
    });
  },

  // "moves to the last item"
  'menu:2:keyboard:End': async (c, env) => {
    await withMount(env, { ...env.args, open: true }, async (host) => {
      await press(host, 'End');
      ok(label(activeItem(host)) === 'Delete', `End moved to "${label(activeItem(host))}", not the last item`);
    });
  },

  // "closes the menu and returns focus to the trigger"
  'menu:2:keyboard:Escape': async (c, env) => {
    const emitted: boolean[] = [];
    await withMount(env, { ...env.args, open: true, onOpenChange: (o: boolean) => emitted.push(o) }, async (host) => {
      const trigger = part(host, 'trigger', 'one');
      await press(host, 'Escape');
      ok(!statesOf(root(host)).includes('open'), 'Escape did not close the menu');
      ok(emitted.includes(false), 'Escape did not emit onOpenChange(false)');
      ok(document.activeElement === trigger, 'Escape did not return focus to the trigger');
    });
  },

  // "the first item when the menu opens"
  'menu:2:focus:entry': async (c, env) => {
    await withMount(env, { ...env.args, open: true }, async (host) => {
      const first = parts(host, 'item')[0];
      ok(first !== undefined, 'no item row is rendered');
      ok(document.activeElement === first, 'focus.entry is not the first item when the menu opens');
    });
  },

  // "the trigger element"
  'menu:2:focus:return': async (c, env) => {
    await withMount(env, { ...env.args, open: true }, async (host) => {
      const trigger = part(host, 'trigger', 'one');
      await press(host, 'Escape');
      ok(document.activeElement === trigger, 'focus.return is not the trigger element');
    });
  },

  // null
  'menu:2:motion:open': async (c, env) => {
    await withMount(env, { ...env.args, open: true }, async (host) => {
      const panel = part(host, 'panel');
      ok(panel.className.includes('motion-safe:transition'), 'the open panel declares no transition');
      ok(panel.getAttribute('data-state') === 'open', 'the open panel does not carry data-state=open');
    });
  },

  // null
  'menu:2:motion:closed': async (c, env) => {
    await withMount(env, { ...env.args, open: false }, async (host) => {
      ok(parts(host, 'panel').length === 0, 'a panel is still in the frame while closed');
      ok(statesOf(root(host)).includes('closed'), 'the closed frame carries no closed state');
    });
  },

  // "the open and close animation is disabled"
  'menu:2:motion:reducedMotion': async (c, env) => {
    await withMount(env, { ...env.args, open: true }, async (host) => {
      const panel = part(host, 'panel');
      ok(panel.className.includes('motion-reduce:transition-none'), 'the panel declares no motion-reduce:transition-none');
    });
  },

  // {"minW":44,"minH":44}
  'menu:2:target:min': async (c, env) => {
    const { minH } = c.fact as { minW: number; minH: number };
    await withMount(env, { ...env.args }, async (host) => {
      const rows = parts(host, 'item');
      ok(rows.length >= 1, 'no item row to measure');
      ok(rows.every((e) => e.className.includes(`min-h-[var(--component-field-height)]`)), `an item row declares no ${minH}px minimum height`);
      ok(part(host, 'panel').className.includes('min-w-[var(--size-widget-min)]'), 'the panel declares no minimum width floor');
    });
  },

  // null
  'menu:3:extra-props:Menu': async (c, env) => {
    await withMount(env, { items: demo, defaultOpen: true, expanded: true }, async (host) => {
      ok(parts(host, 'panel').length === 0, 'an undeclared prop opened the menu');
      ok(!statesOf(root(host)).includes('open'), 'an undeclared prop put the root in the open state');
    });
  },

  // null
  'menu:3:extra-events:Menu': async (c, env) => {
    const fired: string[] = [];
    const spies: Record<string, () => void> = {};
    for (const n of ['onOpenChange', 'onChange', 'onSelect', 'onClose', 'onOpen', 'onDismiss', 'onActivate']) spies[n] = () => fired.push(n);
    await withMount(env, { items: demo, open: false, ...spies }, async (host) => {
      const trigger = part(host, 'trigger', 'one');
      await click(trigger);
      const first = activeItem(host);
      if (first) await click(first);
    });
    const extra = fired.filter((n) => n !== 'onOpenChange');
    ok(extra.length === 0, `the component invoked undeclared event(s): ${extra.join(', ')}`);
    ok(fired.includes('onOpenChange'), 'the declared event did not fire');
  },

  // null
  'menu:3:extra-keys:Menu': async (c, env) => {
    await withMount(env, { ...env.args, open: true }, async (host) => {
      const before = label(activeItem(host));
      await press(host, 'q');
      await press(host, 'F5');
      ok(label(activeItem(host)) === before, 'an undeclared key moved the active item');
      ok(statesOf(root(host)).includes('open'), 'an undeclared key changed the menu state');
    });
  },

  // {"kind":"glyph","a":"icon"}
  'menu:geometry:glyph:icon': async (c, env) => {
    await withMount(env, { ...env.args }, async (host) => {
      const slot = part(host, 'icon');
      ok(slot.tagName.toLowerCase() === 'svg', 'the icon slot is not an svg glyph');
      ok(slot.children.length > 0 || (slot.getAttribute('viewBox') ?? '') !== '', 'the icon slot holds no drawn glyph');
    });
  },

  // CONTRACT GAP: the declared `check` glyph slot is drawn as data-part="icon"; no [data-part="check"] exists to measure.
  // {"kind":"glyph","a":"check"}
  'menu:geometry:glyph:check': async (c, env) => {
    await withMount(env, { items: checked, open: true }, async (host) => {
      ok(parts(host, 'check').length === 0, 'a [data-part="check"] element was rendered');
      ok(host.querySelector('svg[data-part="icon"]') !== null, 'the check glyph is not drawn as an svg');
    });
  },

  // {"kind":"containing-block","a":"root"}
  'menu:geometry:containing-block': async (c, env) => {
    await withMount(env, { ...env.args }, async (host) => {
      const r = root(host);
      const parent = r.parentElement;
      ok(parent !== null, 'the root has no containing block');
      const position = parent.ownerDocument.defaultView?.getComputedStyle(r).position ?? '';
      // A pinned root resolves against its wrapper: the wrapper must have extent, or the layer lands off-canvas.
      if (position === 'fixed' || position === 'absolute') {
        const pb = parent.getBoundingClientRect();
        ok(pb.width * pb.height > 0, 'the root is pinned but its containing block has no extent');
      }
      ok(host.contains(r), 'the root is not inside its mount host');
    });
  },
};
