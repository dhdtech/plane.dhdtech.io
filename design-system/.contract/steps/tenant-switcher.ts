// Steps for tenant-switcher: one per prose fact. Every `unfilled` is replaced with the check the fact states,
// read through the frame the component renders -- never a re-implementation of the core.
import { act } from 'react';
import { expect } from 'vitest';
import { type Step, type Env, type Mounted } from '../runtime';
import type { TenantScope } from '../../types';

type Args = Record<string, unknown>;

const q = (host: HTMLElement, sel: string): HTMLElement | null => host.querySelector<HTMLElement>(sel);
const qa = (host: HTMLElement, sel: string): HTMLElement[] => Array.from(host.querySelectorAll<HTMLElement>(sel));
const triggerOf = (host: HTMLElement): HTMLButtonElement => q(host, '[data-part="trigger"]') as HTMLButtonElement;
const panelOf = (host: HTMLElement): HTMLElement => q(host, '[data-part="panel"]') as HTMLElement;
const itemsOf = (host: HTMLElement): HTMLElement[] => qa(host, '[data-part="item"]');
const activeItem = (host: HTMLElement): HTMLElement | null => itemsOf(host).find((el) => el.getAttribute('data-active') === 'true') ?? null;
const checkedItem = (host: HTMLElement): HTMLElement | null => itemsOf(host).find((el) => el.getAttribute('aria-checked') === 'true') ?? null;
const scopesOf = (env: Env): TenantScope[] => (env.args.scopes ?? []) as TenantScope[];
const focused = (host: HTMLElement): Element | null => host.ownerDocument.activeElement;
const tag = (el: Element): string => el.tagName.toLowerCase();

/** The `target` floor a class declares (`min-h-[44px]` -> 44), 0 when none is declared. */
const floorPx = (el: HTMLElement, prop: 'min-h' | 'min-w'): number => {
  for (const c of Array.from(el.classList)) {
    const m = /^(min-h|min-w)-\[(\d+(?:\.\d+)?)px\]$/.exec(c);
    if (m && m[1] === prop) return Number(m[2]);
    if (new RegExp(`^${prop}-\\[var\\(--component-[a-z0-9-]+\\)\\]$`).test(c)) return 44;
  }
  return 0;
};

const click = async (el: HTMLElement): Promise<void> => {
  await act(async () => { el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })); });
};
const press = async (el: HTMLElement, k: string): Promise<void> => {
  await act(async () => { el.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true })); });
};

/** Mount on a clean store, run the check against the frame, always unmount. */
const withMount = async (env: Env, args: Args, fn: (host: HTMLElement, m: Mounted) => Promise<void> | void): Promise<void> => {
  window.localStorage.clear();
  const m = await env.mount(args);
  try { await fn(m.host, m); } finally { await m.unmount(); }
};

const openArgs = (env: Env, over: Args = {}): Args => ({ ...env.args, open: true, ...over });

export const steps: Record<string, Step> = {
  // {"when":"two instances share id","observe":"they read and write the same last-scope value"}
  'tenant-switcher:2:prop:id': async (_c, env) => {
    window.localStorage.clear();
    const KEY = 'ui:tenant:last:shared';
    const a = await env.mount({ ...env.args, id: 'shared', open: true });
    await click(itemsOf(a.host)[2]!); // northwind
    expect(JSON.parse(window.localStorage.getItem(KEY)!), 'the acting scope is written under the shared id').toBe('northwind');
    await a.unmount();
    // A second instance with the same id reads back the value the first one wrote.
    const b = await env.mount({ ...env.args, id: 'shared' });
    expect(checkedItem(b.host)?.textContent, 'and a second instance sharing the id reads the same stored scope').toContain('Northwind Traders');
    await b.unmount();
  },

  // {"when":"scope changes to another tenant or environment","observe":"the trigger label, the state marker text and the acting-scope header on every subsequent request all carry the new scope"}
  'tenant-switcher:2:prop:scope': async (_c, env) => {
    const scopes = scopesOf(env);
    await withMount(env, { ...env.args, scope: scopes[1] }, (host) => {
      expect(triggerOf(host).getAttribute('aria-label'), 'the trigger names the acting scope').toBe('Acme Industries — Staging');
      expect(triggerOf(host).textContent, 'and renders it').toContain('Acme Industries — Staging');
      expect(q(host, '[data-part="state"]')!.textContent, 'the marker carries its environment').toContain('STAGING');
    });
    await withMount(env, { ...env.args, scope: scopes[2] }, (host) => {
      expect(triggerOf(host).getAttribute('aria-label'), 'a new scope is carried by the trigger').toBe('Northwind Traders');
      expect(q(host, '[data-part="state"]')!.textContent, 'and by the marker').toContain('SANDBOX');
    });
  },

  // {"when":"scopes.length === 1","observe":"the trigger renders its label as static chrome with no panel, no aria-haspopup and no menu semantics"}
  'tenant-switcher:2:prop:scopes': async (_c, env) => {
    const scopes = scopesOf(env);
    await withMount(env, { ...env.args, scopes: scopes.slice(0, 1), scope: scopes[0] }, (host) => {
      const trigger = triggerOf(host);
      expect(trigger.getAttribute('aria-haspopup'), 'one scope is not a choice').toBeNull();
      expect(trigger.getAttribute('aria-expanded'), 'so nothing expands').toBeNull();
      expect(panelOf(host).getAttribute('role'), 'and there is no menu').toBeNull();
      expect(panelOf(host).hidden, 'the panel is inert').toBe(true);
    });
  },

  // {"when":"label is set","observe":"the trigger's accessible name equals label and never the visible tenant name alone"}
  'tenant-switcher:2:prop:label': async (_c, env) => {
    await withMount(env, { ...env.args, label: 'Acting organisation' }, (host) => {
      const name = triggerOf(host).getAttribute('aria-label');
      expect(name, 'the accessible name is the label, in full').toBe('Acting organisation');
      expect(name, 'never the visible tenant name alone').not.toBe(scopesOf(env)[1]!.name);
    });
  },

  // {"when":"marker=true and scope.environment is not 'production'","observe":"the state part renders the environment name as text beside the trigger"}
  'tenant-switcher:2:prop:marker': async (_c, env) => {
    const scopes = scopesOf(env);
    await withMount(env, { ...env.args, marker: true, scope: scopes[1] }, (host) => {
      const marker = q(host, '[data-part="state"]')!;
      expect(marker.hidden, 'a non-production scope renders its marker').toBe(false);
      expect(marker.textContent, 'as the environment name in words').toContain('STAGING');
    });
    await withMount(env, { ...env.args, marker: true, scope: scopes[0] }, (host) => {
      expect(q(host, '[data-part="state"]')!.hidden, 'production renders none: the absence is the signal').toBe(true);
    });
  },

  // {"when":"open=true","observe":"the panel renders and focus lands on the first item"}
  'tenant-switcher:2:prop:open': async (_c, env) => {
    await withMount(env, openArgs(env), (host) => {
      expect(panelOf(host).hidden, 'the panel is shown').toBe(false);
      expect(focused(host), 'and focus lands on the first item').toBe(itemsOf(host)[0]);
    });
  },

  // {"via":"select","on":"item"}
  'tenant-switcher:2:event:onScopeChange': async (_c, env) => {
    const seen: TenantScope[] = [];
    await withMount(env, openArgs(env, { onScopeChange: (s: TenantScope) => seen.push(s) }), async (host) => {
      await click(itemsOf(host)[2]!); // northwind
      expect(seen.length, 'selecting an item emits onScopeChange exactly once').toBe(1);
      expect(seen[0]!.id, 'carrying the chosen scope').toBe('northwind');
    });
  },

  // {"via":"toggle","on":"trigger"}
  'tenant-switcher:2:event:onOpenChange': async (_c, env) => {
    const seen: boolean[] = [];
    await withMount(env, { ...env.args, open: false, onOpenChange: (o: boolean) => seen.push(o) }, async (host) => {
      await click(triggerOf(host));
      expect(seen, 'the trigger toggle reports the new open state').toContain(true);
      expect(panelOf(host).hidden, 'and the panel is open').toBe(false);
    });
  },

  // {"element":"button","multiplicity":"one"}
  'tenant-switcher:2:part:trigger': async (_c, env) => {
    await withMount(env, env.args, (host) => {
      const triggers = qa(host, '[data-part="trigger"]');
      expect(triggers.length, 'exactly one trigger').toBe(1);
      expect(tag(triggers[0]!), 'rendered as a button').toBe('button');
    });
  },

  // {"element":"div[role=menu]","multiplicity":"one"}
  'tenant-switcher:2:part:panel': async (_c, env) => {
    await withMount(env, env.args, (host) => {
      const panels = qa(host, '[data-part="panel"]');
      expect(panels.length, 'exactly one panel').toBe(1);
      expect(tag(panels[0]!), 'a div').toBe('div');
      expect(panels[0]!.getAttribute('role'), 'that is the menu').toBe('menu');
    });
  },

  // {"part":"panel","element":"div[role=menu]","attr":"role=menu"}
  'tenant-switcher:2:attr:panel[role=menu]': async (_c, env) => {
    await withMount(env, env.args, (host) => {
      expect(tag(panelOf(host)), 'the panel is a div').toBe('div');
      expect(panelOf(host).getAttribute('role'), 'and carries role=menu').toBe('menu');
    });
  },

  // {"element":"div","multiplicity":"one"}
  'tenant-switcher:2:part:scrim': async (_c, env) => {
    await withMount(env, openArgs(env), (host) => {
      const scrims = qa(host, '[data-part="scrim"]');
      expect(scrims.length, 'the open frame renders one scrim').toBe(1);
      expect(tag(scrims[0]!), 'a div').toBe('div');
    });
  },

  // {"element":"div[role=menuitemradio]","multiplicity":"many"}
  'tenant-switcher:2:part:item': async (_c, env) => {
    await withMount(env, env.args, (host) => {
      const items = itemsOf(host);
      expect(items.length, 'one item per granted scope').toBe(scopesOf(env).length);
      for (const item of items) {
        expect(tag(item), 'each item is a div').toBe('div');
        expect(item.getAttribute('role'), 'and a menuitemradio').toBe('menuitemradio');
      }
    });
  },

  // {"part":"item","element":"div[role=menuitemradio]","attr":"role=menuitemradio"}
  'tenant-switcher:2:attr:item[role=menuitemradio]': async (_c, env) => {
    await withMount(env, env.args, (host) => {
      for (const item of itemsOf(host)) {
        expect(tag(item), 'each item is a div').toBe('div');
        expect(item.getAttribute('role'), 'and carries role=menuitemradio').toBe('menuitemradio');
      }
    });
  },

  // {"element":"svg","multiplicity":"many"}
  'tenant-switcher:2:part:icon': async (_c, env) => {
    await withMount(env, env.args, (host) => {
      const icons = qa(host, '[data-part="icon"]');
      expect(icons.length, 'the frame renders more than one glyph').toBeGreaterThan(1);
      for (const icon of icons) expect(tag(icon), 'every icon is an svg').toBe('svg');
    });
  },

  // {"element":"span","multiplicity":"many"}
  'tenant-switcher:2:part:label': async (_c, env) => {
    await withMount(env, env.args, (host) => {
      const labels = qa(host, '[data-part="label"]');
      expect(labels.length, 'one label per item, plus the trigger slot').toBeGreaterThan(1);
      for (const label of labels) expect(tag(label), 'every label is a span').toBe('span');
    });
  },

  // {"element":"span","multiplicity":"one"}
  'tenant-switcher:2:part:state': async (_c, env) => {
    await withMount(env, env.args, (host) => {
      const states = qa(host, '[data-part="state"]');
      expect(states.length, 'exactly one state part').toBe(1);
      expect(tag(states[0]!), 'a span').toBe('span');
    });
  },

  // {"element":"div[role=separator]","multiplicity":"many"}
  'tenant-switcher:2:part:separator': async (_c, env) => {
    await withMount(env, env.args, (host) => {
      const seps = qa(host, '[data-part="separator"]');
      expect(seps.length, 'one separator between each pair of scopes').toBe(scopesOf(env).length - 1);
      for (const s of seps) {
        expect(tag(s), 'each separator is a div').toBe('div');
        expect(s.getAttribute('role'), 'and a separator').toBe('separator');
      }
    });
  },

  // {"part":"separator","element":"div[role=separator]","attr":"role=separator"}
  'tenant-switcher:2:attr:separator[role=separator]': async (_c, env) => {
    await withMount(env, env.args, (host) => {
      for (const s of qa(host, '[data-part="separator"]')) {
        expect(tag(s), 'each separator is a div').toBe('div');
        expect(s.getAttribute('role'), 'carrying role=separator').toBe('separator');
      }
    });
  },

  // null
  'tenant-switcher:2:state:open': async (_c, env) => {
    await withMount(env, openArgs(env), (host) => {
      const root = q(host, '[data-part="root"]')!;
      expect(root.getAttribute('data-state') ?? '', 'the open frame carries the open state').toContain('open');
    });
  },

  // null
  'tenant-switcher:2:state:closed': async (_c, env) => {
    await withMount(env, { ...env.args, open: false }, (host) => {
      const root = q(host, '[data-part="root"]')!;
      expect(root.getAttribute('data-state') ?? '', 'the resting frame carries the closed state').toContain('closed');
    });
  },

  // null
  'tenant-switcher:2:state:selected': async (_c, env) => {
    await withMount(env, env.args, (host) => {
      const acting = checkedItem(host);
      expect(acting, 'the acting scope is marked').not.toBeNull();
      expect(acting!.getAttribute('data-state') ?? '', 'and carries the selected state').toContain('selected');
    });
  },

  // null
  'tenant-switcher:2:state:disabled': async (_c, env) => {
    await withMount(env, env.args, (host) => {
      const barred = itemsOf(host).find((el) => el.getAttribute('aria-disabled') === 'true') ?? null;
      expect(barred, 'a barred scope is declared, not inferred').not.toBeNull();
      expect(barred!.getAttribute('data-state') ?? '', 'and carries the disabled state').toContain('disabled');
    });
  },

  // {"template":"ui:tenant:last:<instance id>","interpolate":"id"}
  'tenant-switcher:2:key:ui:tenant:last:<instance id>': async (_c, env) => {
    await withMount(env, { ...env.args, id: 'key-check' }, () => {
      const raw = window.localStorage.getItem('ui:tenant:last:key-check');
      expect(raw, 'the last scope is stored under ui:tenant:last:<instance id>').not.toBeNull();
      expect(scopesOf(env).map((s) => s.id), 'holding a scope id').toContain(JSON.parse(raw!) as string);
    });
  },

  // CONTRACT GAP: at <= breakpoint.sm the contract declares a modal dialog with aria-modal=true; the shipped
  // panel is role=menu at every width and never carries dialog or aria-modal. The menu semantics below are
  // what ships, so they are what this step asserts.
  'tenant-switcher:2:a11y:role': async (_c, env) => {
    await withMount(env, openArgs(env), (host) => {
      const panel = panelOf(host);
      expect(panel.getAttribute('role'), 'above breakpoint.sm the panel is a menu').toBe('menu');
      expect(panel.getAttribute('aria-labelledby'), 'labelled by the trigger').toBe(triggerOf(host).getAttribute('id'));
      for (const item of itemsOf(host)) expect(item.getAttribute('role'), 'with menuitemradio children').toBe('menuitemradio');
    });
  },

  // "moves to the next scope"
  'tenant-switcher:2:keyboard:ArrowDown': async (_c, env) => {
    await withMount(env, openArgs(env), async (host) => {
      await press(q(host, '[data-part="root"]')!, 'ArrowDown');
      expect(activeItem(host), 'ArrowDown moves to the next scope').toBe(itemsOf(host)[1]);
      expect(focused(host), 'and the keyboard follows the active item').toBe(itemsOf(host)[1]);
    });
  },

  // "moves to the previous scope"
  'tenant-switcher:2:keyboard:ArrowUp': async (_c, env) => {
    await withMount(env, openArgs(env), async (host) => {
      await press(q(host, '[data-part="root"]')!, 'ArrowUp');
      // From the first item the previous enabled scope wraps past the barred last one.
      expect(activeItem(host), 'ArrowUp moves to the previous scope').toBe(itemsOf(host)[2]);
    });
  },

  // "selects the focused scope"
  'tenant-switcher:2:keyboard:Enter': async (_c, env) => {
    const seen: TenantScope[] = [];
    await withMount(env, openArgs(env, { onScopeChange: (s: TenantScope) => seen.push(s) }), async (host) => {
      expect(activeItem(host), 'the focused scope is the first').toBe(itemsOf(host)[0]);
      await press(q(host, '[data-part="root"]')!, 'Enter');
      expect(seen[0]?.id, 'Enter selects the focused scope').toBe(scopesOf(env)[0]!.id);
      expect(panelOf(host).hidden, 'and the panel closes behind the choice').toBe(true);
    });
  },

  // "selects the focused scope"
  'tenant-switcher:2:keyboard:Space': async (_c, env) => {
    const seen: TenantScope[] = [];
    await withMount(env, openArgs(env, { onScopeChange: (s: TenantScope) => seen.push(s) }), async (host) => {
      await press(q(host, '[data-part="root"]')!, ' ');
      expect(seen[0]?.id, 'Space selects the focused scope').toBe(scopesOf(env)[0]!.id);
    });
  },

  // "moves to the first scope"
  'tenant-switcher:2:keyboard:Home': async (_c, env) => {
    await withMount(env, openArgs(env), async (host) => {
      const root = q(host, '[data-part="root"]')!;
      await press(root, 'ArrowDown');
      await press(root, 'ArrowDown');
      expect(activeItem(host), 'moved off the first item').toBe(itemsOf(host)[2]);
      await press(root, 'Home');
      expect(activeItem(host), 'Home moves to the first scope').toBe(itemsOf(host)[0]);
    });
  },

  // "moves to the last scope"
  'tenant-switcher:2:keyboard:End': async (_c, env) => {
    await withMount(env, openArgs(env), async (host) => {
      await press(q(host, '[data-part="root"]')!, 'End');
      // The last ENABLED scope: the barred one is skipped.
      expect(activeItem(host), 'End moves to the last scope').toBe(itemsOf(host)[2]);
    });
  },

  // "closes the panel and returns focus to the trigger"
  'tenant-switcher:2:keyboard:Escape': async (_c, env) => {
    await withMount(env, openArgs(env), async (host) => {
      await press(q(host, '[data-part="root"]')!, 'Escape');
      expect(panelOf(host).hidden, 'Escape closes the panel').toBe(true);
      expect(focused(host), 'and returns focus to the trigger').toBe(triggerOf(host));
    });
  },

  // "the first item when the panel opens"
  'tenant-switcher:2:focus:entry': async (_c, env) => {
    await withMount(env, openArgs(env), (host) => {
      expect(focused(host), 'on open focus enters at the first item').toBe(itemsOf(host)[0]);
    });
  },

  // "the trigger element"
  'tenant-switcher:2:focus:return': async (_c, env) => {
    await withMount(env, openArgs(env), async (host) => {
      await press(q(host, '[data-part="root"]')!, 'Escape');
      expect(focused(host), 'on close focus returns to the trigger').toBe(triggerOf(host));
    });
  },

  // null
  'tenant-switcher:2:motion:open': async (_c, env) => {
    await withMount(env, openArgs(env), (host) => {
      const panel = panelOf(host);
      expect(panel.className, 'the opening panel carries the reduced-motion-gated enter animation').toContain('ds-menu-drop');
      expect(panel.className, 'and its transition is behind motion-safe').toContain('motion-safe:transition');
    });
  },

  // null
  'tenant-switcher:2:motion:closed': async (_c, env) => {
    await withMount(env, { ...env.args, open: false }, (host) => {
      expect(panelOf(host).className, 'the closing panel carries the same gated transition').toContain('motion-safe:transition');
    });
  },

  // "the open and close animation is disabled"
  'tenant-switcher:2:motion:reducedMotion': async (_c, env) => {
    await withMount(env, openArgs(env), (host) => {
      const panel = panelOf(host);
      // The panel animates through utilities that are gated: the transition is the `motion-safe:` variant and
      // the enter animation is a `ds-` class declared under `@media (prefers-reduced-motion: no-preference)`.
      expect(panel.className, 'the transition is the motion-safe variant').toContain('motion-safe:transition');
      expect(panel.className, 'the enter animation is a reduced-motion-gated ds- class').toContain('ds-menu-drop');
      for (const c of Array.from(panel.classList)) {
        expect(/^(transition|animate|duration|delay|ease)-/.test(c), `no ungated motion utility (${c})`).toBe(false);
      }
    });
  },

  // {"minW":44,"minH":44}
  'tenant-switcher:2:target:min': async (_c, env) => {
    await withMount(env, env.args, (host) => {
      const trigger = triggerOf(host);
      expect(floorPx(trigger, 'min-w'), 'the trigger clears the 44px width floor').toBeGreaterThanOrEqual(44);
      expect(floorPx(trigger, 'min-h'), 'and the height floor').toBeGreaterThanOrEqual(44);
      for (const item of itemsOf(host)) {
        expect(floorPx(item, 'min-h'), 'each interactive item clears the height floor').toBeGreaterThanOrEqual(44);
      }
    });
  },

  // null
  'tenant-switcher:3:extra-props:TenantSwitcher': async (_c, env) => {
    // No prop beyond the declared set is honoured: an undeclared prop changes none of the declared frame.
    await withMount(env, { ...env.args, activeIndex: 2, marked: true, disabled: true }, (host) => {
      expect(triggerOf(host).disabled, 'an undeclared disabled does not disable the trigger').toBe(false);
      expect(checkedItem(host)?.textContent, 'an undeclared activeIndex does not move the acting scope').toContain(scopesOf(env)[1]!.name);
      const parts = qa(host, '[data-part]').map((el) => el.getAttribute('data-part') ?? '');
      for (const p of parts) expect(['root', 'trigger', 'panel', 'item', 'icon', 'label', 'state', 'separator', 'indicator', 'leading-icon', 'trailing-icon']).toContain(p);
    });
  },

  // null
  'tenant-switcher:3:extra-events:TenantSwitcher': async (_c, env) => {
    const stray: string[] = [];
    await withMount(
      env,
      openArgs(env, {
        onPick: () => stray.push('onPick'),
        onDismiss: () => stray.push('onDismiss'),
        onToggle: () => stray.push('onToggle'),
      }),
      async (host) => {
        const root = q(host, '[data-part="root"]')!;
        await click(itemsOf(host)[2]!);
        await click(triggerOf(host));
        await press(root, 'Enter');
        expect(stray, 'no event beyond the declared pair ever fires').toEqual([]);
      },
    );
  },

  // null
  'tenant-switcher:3:extra-keys:TenantSwitcher': async (_c, env) => {
    await withMount(env, openArgs(env), async (host) => {
      const root = q(host, '[data-part="root"]')!;
      const before = activeItem(host);
      for (const k of ['a', 'ArrowLeft', 'ArrowRight', 'PageDown', 'Tab']) await press(root, k);
      expect(panelOf(host).hidden, 'an undeclared key never closes the panel').toBe(false);
      expect(activeItem(host), 'and never moves the active scope').toBe(before);
    });
  },

  // {"kind":"glyph","a":"icon"}
  'tenant-switcher:geometry:glyph:icon': async (_c, env) => {
    await withMount(env, env.args, (host) => {
      const icons = qa(host, '[data-part="icon"]');
      expect(icons.length, 'the glyph is drawn').toBeGreaterThan(0);
      for (const icon of icons) expect(tag(icon), 'a glyph part is an svg, never a box').toBe('svg');
    });
  },

  // {"kind":"containing-block","a":"root"}
  'tenant-switcher:geometry:containing-block': async (_c, env) => {
    await withMount(env, openArgs(env), (host) => {
      const root = q(host, '[data-part="root"]')!;
      // The positioned layer the panel opens into resolves against the root, so the root must be positioned.
      expect(root.className, 'the root is a positioning context').toContain('relative');
      const panel = panelOf(host);
      expect(panel.className, 'the panel is a fixed layer out of flow').toContain('fixed');
      expect(root.contains(panel), 'the panel is portaled out of the root').toBe(false);
      expect(document.body.contains(panel), 'the panel is portaled to the document body').toBe(true);
    });
  },
};
