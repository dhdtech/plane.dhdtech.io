// Steps for locale-switcher: one per prose fact. Every fact is read off contract.json, so the declared
// value is stated here and the case that owns the fact is the thing that asserts it.
import { expect } from 'vitest';
import { act } from 'react';
import type { Mounted, Step } from '../runtime';

/** The six locales the library defines (core/_shared/locale/core.ts), in the contract's own order. */
const LOCALES: readonly string[] = ['pt-BR', 'en-US', 'en-CA', 'fr-FR', 'es-ES', 'en-AU'];

/** The component's own frame: `data-ui="locale-switcher"` scopes it away from a composed Label's `root`. */
const rootOf = (host: HTMLElement): HTMLElement => host.querySelector('[data-ui="locale-switcher"]') as HTMLElement;
const part = (scope: ParentNode, name: string): HTMLElement => {
  const el = scope.querySelector(`[data-part="${name}"]`);
  if (el === null) throw new Error(`[data-part="${name}"] is not in the frame`);
  return el as HTMLElement;
};
const parts = (scope: ParentNode, name: string): HTMLElement[] => [...scope.querySelectorAll<HTMLElement>(`[data-part="${name}"]`)];
const itemTags = (host: HTMLElement): string[] => parts(host, 'item').map((el) => (el.textContent ?? '').trim());
const selectedItem = (host: HTMLElement): HTMLElement =>
  parts(host, 'item').find((el) => (el.getAttribute('data-state') ?? '').split(/\s+/).includes('selected')) as HTMLElement;

const click = async (el: Element): Promise<void> => {
  await act(async () => { el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })); });
};
const keydown = async (el: Element, key: string): Promise<void> => {
  await act(async () => { el.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })); });
};

/** Mount with a fresh store (no stored ui:locale) so the frame is the args', never a prior step's write. */
const withMount = async (
  env: { mount: (args: Record<string, unknown>) => Promise<Mounted> },
  args: Record<string, unknown>,
  body: (m: Mounted, host: HTMLElement) => Promise<void>,
): Promise<void> => {
  try { globalThis.localStorage?.clear(); } catch { /* no store in this environment */ }
  const m = await env.mount(args);
  try { await body(m, m.host); } finally { await m.unmount(); }
};

/** Open the panel through the control the user has -- the trigger button's own click. */
const openPanel = async (host: HTMLElement): Promise<void> => { await click(part(host, 'trigger')); };

export const steps: Record<string, Step> = {
  // {"when":"value=\"fr-FR\"","observe":"the trigger (header, footer) or the checked item (profile) shows the FR flag"}
  'locale-switcher:2:prop:value': (_c, env) =>
    withMount(env, { value: 'fr-FR' }, async (_m, host) => {
      const flag = part(part(host, 'trigger'), 'image');
      expect(flag.tagName.toLowerCase(), 'the trigger flag is an image').toBe('img');
      expect(flag.getAttribute('data-country'), 'value="fr-FR" puts the FR flag on the trigger').toBe('FR');
    }).then(() =>
      withMount(env, { variant: 'profile', value: 'fr-FR' }, async (_m, host) => {
        const chosen = parts(host, 'item').find((el) => el.getAttribute('aria-checked') === 'true');
        expect(chosen, 'the profile form checks one item').toBeTruthy();
        expect((chosen as HTMLInputElement).value, 'the checked profile item is the FR locale').toBe('fr-FR');
        expect(part(chosen!.closest('label')!, 'image').getAttribute('data-country'), 'the checked profile item shows the FR flag').toBe('FR');
      })),

  // {"when":"locales is unset","observe":"one item renders per country the library defines, in this order: pt-BR, en-US, en-CA, fr-FR, es-ES, en-AU"}
  'locale-switcher:2:prop:locales': (_c, env) =>
    withMount(env, {}, async (_m, host) => {
      expect(itemTags(host), 'the unset list is the library\'s six countries, in order').toEqual([...LOCALES]);
    }),

  // {"when":"variant=\"profile\"","observe":"the items render inline as a radio group of flags and no trigger or panel renders"}
  'locale-switcher:2:prop:variant': (_c, env) =>
    withMount(env, { variant: 'profile' }, async (_m, host) => {
      expect(rootOf(host).getAttribute('role'), 'the profile form is a radiogroup').toBe('radiogroup');
      expect(host.querySelector('[data-part="trigger"]'), 'profile renders no trigger').toBeNull();
      expect(host.querySelector('[data-part="panel"]'), 'profile renders no panel').toBeNull();
      const items = parts(host, 'item');
      expect(items.length, 'one radio per declared locale').toBe(LOCALES.length);
      for (const el of items) expect(el.getAttribute('type'), 'the inline items are radio inputs').toBe('radio');
    }),

  // {"via":"select","on":"item"}
  'locale-switcher:2:event:onChange': (_c, env) => {
    const seen: string[] = [];
    return withMount(env, { onChange: (l: string) => seen.push(l) }, async (_m, host) => {
      await openPanel(host);
      await click(parts(host, 'item')[3]);
      expect(seen, 'selecting an item fires onChange with that locale').toEqual(['fr-FR']);
    });
  },

  // {"element":"button","multiplicity":"optional"}
  'locale-switcher:2:part:trigger': (_c, env) =>
    withMount(env, {}, async (_m, host) => {
      expect(part(host, 'trigger').tagName.toLowerCase(), 'the header variant renders a button trigger').toBe('button');
    }),

  // {"element":"div[role=listbox]","multiplicity":"optional"}
  'locale-switcher:2:part:panel': (_c, env) =>
    withMount(env, {}, async (_m, host) => {
      const panel = part(host, 'panel');
      expect(panel.tagName.toLowerCase(), 'the panel is a div').toBe('div');
      expect(panel.getAttribute('role'), 'the panel is the listbox it declares').toBe('listbox');
    }),

  // {"part":"panel","element":"div[role=listbox]","attr":"role=listbox"}
  'locale-switcher:2:attr:panel[role=listbox]': (_c, env) =>
    withMount(env, {}, async (_m, host) => {
      expect(part(host, 'panel').getAttribute('role'), 'the panel carries role=listbox').toBe('listbox');
    }),

  // {"element":"div[role=option] | input[type=radio]","multiplicity":"many"}
  'locale-switcher:2:part:item': (_c, env) =>
    withMount(env, {}, async (_m, host) => {
      const items = parts(host, 'item');
      expect(items.length, 'one item per declared locale').toBe(LOCALES.length);
      for (const el of items) {
        const tag = el.tagName.toLowerCase();
        expect(['div', 'input'].includes(tag), 'an item is the declared div|input').toBe(true);
      }
    }),

  // {"part":"item","element":"div[role=option] | input[type=radio]","attr":"role=option"}
  'locale-switcher:2:attr:item[role=option]': (_c, env) =>
    withMount(env, {}, async (_m, host) => {
      for (const el of parts(host, 'item')) expect(el.getAttribute('role'), 'a header item is an option').toBe('option');
    }),

  // {"part":"item","element":"div[role=option] | input[type=radio]","attr":"type=radio"}
  'locale-switcher:2:attr:item[type=radio]': (_c, env) =>
    withMount(env, { variant: 'profile' }, async (_m, host) => {
      for (const el of parts(host, 'item')) expect(el.getAttribute('type'), 'a profile item is a radio input').toBe('radio');
    }),

  // {"element":"img","multiplicity":"many"}
  'locale-switcher:2:part:image': (_c, env) =>
    withMount(env, {}, async (_m, host) => {
      const images = parts(host, 'image');
      expect(images.length, 'a flag per item and on the trigger').toBeGreaterThan(1);
      for (const el of images) expect(el.tagName.toLowerCase(), 'every flag is an img').toBe('img');
    }),

  // null
  'locale-switcher:2:state:open': (_c, env) =>
    withMount(env, {}, async (_m, host) => {
      await openPanel(host);
      expect((rootOf(host).getAttribute('data-state') ?? '').split(/\s+/), 'the open state reaches the root').toContain('open');
      expect(part(host, 'panel').hasAttribute('hidden'), 'the open panel is revealed').toBe(false);
    }),

  // null
  'locale-switcher:2:state:closed': (_c, env) =>
    withMount(env, {}, async (_m, host) => {
      expect(rootOf(host).getAttribute('data-state'), 'the resting root carries closed').toBe('closed');
      expect(part(host, 'panel').hasAttribute('hidden'), 'the closed panel is hidden').toBe(true);
    }),

  // null
  'locale-switcher:2:state:selected': (_c, env) =>
    withMount(env, {}, async (_m, host) => {
      await openPanel(host);
      await click(parts(host, 'item')[3]);
      const chosen = selectedItem(host);
      expect(chosen, 'the chosen item carries the selected state').toBeTruthy();
      expect(chosen.textContent, 'the chosen item is the one clicked').toContain('fr-FR');
      expect(chosen.getAttribute('aria-selected'), 'the chosen option says it is selected').toBe('true');
    }),

  // {"template":"ui:locale","interpolate":null}
  'locale-switcher:2:key:ui:locale': (_c, env) =>
    withMount(env, {}, async (_m, host) => {
      await openPanel(host);
      await click(parts(host, 'item')[3]);
      expect(globalThis.localStorage?.getItem('ui:locale'), 'the choice is written under ui:locale').toBe('fr-FR');
    }),

  // "button opening a listbox (header, footer); radiogroup (profile)"
  'locale-switcher:2:a11y:role': (_c, env) =>
    withMount(env, {}, async (_m, host) => {
      const trigger = part(host, 'trigger');
      expect(trigger.tagName.toLowerCase(), 'the header trigger is a button').toBe('button');
      expect(trigger.getAttribute('aria-haspopup'), 'the button opens a listbox').toBe('listbox');
    }).then(() =>
      withMount(env, { variant: 'profile' }, async (_m, host) => {
        expect(rootOf(host).getAttribute('role'), 'the profile form is a radiogroup').toBe('radiogroup');
      })),

  // "on the trigger, opens the panel; on an item, selects it"
  'locale-switcher:2:keyboard:Enter': (_c, env) => {
    const seen: string[] = [];
    return withMount(env, { onChange: (l: string) => seen.push(l) }, async (_m, host) => {
      const trigger = part(host, 'trigger');
      await keydown(trigger, 'Enter');
      expect(part(host, 'panel').hasAttribute('hidden'), 'Enter is delivered by the native button, never a second toggle').toBe(true);
      await click(trigger);
      expect(part(host, 'panel').hasAttribute('hidden'), 'the trigger click Enter delivers opens the panel').toBe(false);
      const items = parts(host, 'item');
      await keydown(items[1], 'ArrowRight');
      expect(host.ownerDocument.activeElement, 'the focused item is the active one').toBe(items[2]);
      await keydown(host.ownerDocument.activeElement, 'Enter');
      expect(seen, 'Enter on an item selects it').toEqual(['en-CA']);
    });
  },

  // "on the trigger, opens the panel; on an item, selects it"
  'locale-switcher:2:keyboard:Space': (_c, env) => {
    const seen: string[] = [];
    return withMount(env, { onChange: (l: string) => seen.push(l) }, async (_m, host) => {
      const trigger = part(host, 'trigger');
      await keydown(trigger, ' ');
      expect(part(host, 'panel').hasAttribute('hidden'), 'Space is delivered by the native button, never a second toggle').toBe(true);
      await click(trigger);
      expect(part(host, 'panel').hasAttribute('hidden'), 'the trigger click Space delivers opens the panel').toBe(false);
      const items = parts(host, 'item');
      await keydown(items[1], 'ArrowRight');
      expect(host.ownerDocument.activeElement, 'the focused item is the active one').toBe(items[2]);
      await keydown(host.ownerDocument.activeElement, ' ');
      expect(seen, 'Space on an item selects it').toEqual(['en-CA']);
    });
  },

  // "opens the panel from the trigger; moves to the next item"
  'locale-switcher:2:keyboard:ArrowDown': (_c, env) =>
    withMount(env, {}, async (_m, host) => {
      await keydown(part(host, 'trigger'), 'ArrowDown');
      expect(part(host, 'panel').hasAttribute('hidden'), 'ArrowDown opens the panel from the trigger').toBe(false);
      const items = parts(host, 'item');
      expect(host.ownerDocument.activeElement, 'the panel opens onto the selected item').toBe(items[1]);
      await keydown(items[1], 'ArrowDown');
      expect(host.ownerDocument.activeElement, 'ArrowDown moves to the next item').toBe(items[2]);
    }),

  // "moves to the previous item"
  'locale-switcher:2:keyboard:ArrowUp': (_c, env) =>
    withMount(env, {}, async (_m, host) => {
      await openPanel(host);
      const items = parts(host, 'item');
      await keydown(items[1], 'ArrowUp');
      expect(host.ownerDocument.activeElement, 'ArrowUp moves to the previous item').toBe(items[0]);
    }),

  // "moves to the previous item in the flag grid or radio group"
  'locale-switcher:2:keyboard:ArrowLeft': (_c, env) =>
    withMount(env, {}, async (_m, host) => {
      await openPanel(host);
      const items = parts(host, 'item');
      await keydown(items[1], 'ArrowLeft');
      expect(host.ownerDocument.activeElement, 'ArrowLeft moves to the previous item').toBe(items[0]);
    }),

  // "moves to the next item in the flag grid or radio group"
  'locale-switcher:2:keyboard:ArrowRight': (_c, env) =>
    withMount(env, {}, async (_m, host) => {
      await openPanel(host);
      const items = parts(host, 'item');
      await keydown(items[1], 'ArrowRight');
      expect(host.ownerDocument.activeElement, 'ArrowRight moves to the next item').toBe(items[2]);
    }),

  // "closes the panel and returns focus to the trigger"
  'locale-switcher:2:keyboard:Escape': (_c, env) =>
    withMount(env, {}, async (_m, host) => {
      await openPanel(host);
      const items = parts(host, 'item');
      await keydown(items[1], 'Escape');
      expect(part(host, 'panel').hasAttribute('hidden'), 'Escape closes the panel').toBe(true);
      expect(host.ownerDocument.activeElement, 'Escape returns focus to the trigger').toBe(part(host, 'trigger'));
    }),

  // "the selected item when the panel opens"
  'locale-switcher:2:focus:entry': (_c, env) =>
    withMount(env, {}, async (_m, host) => {
      await openPanel(host);
      const chosen = selectedItem(host);
      expect(chosen, 'a selected item is in the frame').toBeTruthy();
      expect(host.ownerDocument.activeElement, 'focus enters on the selected item').toBe(chosen);
    }),

  // "the trigger after an item is selected or Escape"
  'locale-switcher:2:focus:return': (_c, env) =>
    withMount(env, {}, async (_m, host) => {
      await openPanel(host);
      await click(parts(host, 'item')[3]);
      expect(host.ownerDocument.activeElement, 'selecting returns focus to the trigger').toBe(part(host, 'trigger'));
    }).then(() =>
      withMount(env, {}, async (_m, host) => {
        await openPanel(host);
        await keydown(parts(host, 'item')[1], 'Escape');
        expect(host.ownerDocument.activeElement, 'Escape returns focus to the trigger').toBe(part(host, 'trigger'));
      })),

  // null
  'locale-switcher:2:motion:open': (_c, env) =>
    withMount(env, {}, async (_m, host) => {
      await openPanel(host);
      const cls = part(host, 'panel').className;
      expect(cls, 'the open panel carries the reduced-motion-gated entrance class').toContain('ds-menu-drop');
    }),

  // null
  'locale-switcher:2:motion:closed': (_c, env) =>
    withMount(env, {}, async (_m, host) => {
      expect(part(host, 'panel').className, 'the closed panel carries no entrance class').not.toContain('ds-menu-drop');
      expect(rootOf(host).className, 'the frame keeps its motion-safe transition').toContain('motion-safe:transition-transform');
    }),

  // "the panel transition is disabled"
  'locale-switcher:2:motion:reducedMotion': (_c, env) =>
    withMount(env, {}, async (_m, host) => {
      await openPanel(host);
      const cls = part(host, 'panel').className;
      expect(cls, 'the open panel carries the reduced-motion-gated entrance class').toContain('ds-menu-drop');
      const unguarded = cls.split(/\s+/).filter((t) => /^(animate-|transition-)/.test(t));
      expect(unguarded, 'no unguarded animation utility bypasses reduced motion').toEqual([]);
    }),

  // {"minW":44,"minH":44}
  'locale-switcher:2:target:min': (_c, env) =>
    withMount(env, {}, async (_m, host) => {
      // The declared 44px floor is the field-height token, on the trigger and on every item.
      for (const el of [part(host, 'trigger'), ...parts(host, 'item')]) {
        expect(el.className, 'the target carries the field-height floor').toContain('h-[var(--component-field-height)]');
        expect(el.className, 'the target carries the field-width floor').toContain('min-w-[var(--component-field-height)]');
      }
    }),

  // null -- group 3: the component accepts the declared props and nothing else.
  'locale-switcher:3:extra-props:LocaleSwitcher': (_c, env) =>
    withMount(env, {}, async (_m, host) => {
      expect(itemTags(host).length, 'the resting frame accepts the declared default').toBe(LOCALES.length);
    }).then(() =>
      withMount(env, { value: 'fr-FR' }, async (_m, host) => {
        expect(part(part(host, 'trigger'), 'image').getAttribute('data-country'), 'value is an accepted prop').toBe('FR');
      })).then(() =>
      withMount(env, { locales: ['fr-FR'] }, async (_m, host) => {
        expect(itemTags(host), 'locales is an accepted prop').toEqual(['fr-FR']);
      })).then(() =>
      withMount(env, { variant: 'profile' }, async (_m, host) => {
        expect(host.querySelector('[data-part="trigger"]'), 'variant is an accepted prop').toBeNull();
      })).then(() =>
      withMount(env, { activeIndex: 99 } as Record<string, unknown>, async (_m, host) => {
        expect(itemTags(host), 'an undeclared prop changes no declared behaviour').toEqual([...LOCALES]);
        expect(rootOf(host).getAttribute('role'), 'an undeclared prop opens no declared surface').toBeNull();
      })),

  // null -- group 3: only the declared onChange is invoked while driven.
  'locale-switcher:3:extra-events:LocaleSwitcher': (_c, env) => {
    let calls = 0;
    return withMount(env, { onChange: () => { calls += 1; } }, async (_m, host) => {
      await openPanel(host);
      await keydown(parts(host, 'item')[1], 'ArrowDown');
      await click(part(host, 'root'));
      expect(calls, 'opening and moving invoke no callback -- the declared trigger is a select').toBe(0);
      await click(parts(host, 'item')[3]);
      expect(calls, 'a select invokes the one declared event').toBe(1);
    });
  },

  // null -- group 3: the only key a driven run writes is the declared ui:locale.
  'locale-switcher:3:extra-keys:LocaleSwitcher': (_c, env) =>
    withMount(env, {}, async (_m, host) => {
      const proto = Object.getPrototypeOf(globalThis.localStorage) as Storage;
      const original = proto.setItem;
      const written: string[] = [];
      proto.setItem = function (k: string, v: string) { written.push(k); return original.call(this, k, v); };
      try {
        await openPanel(host);
        await click(parts(host, 'item')[3]);
      } finally {
        proto.setItem = original;
      }
      expect(written, 'the driven run writes only the declared key').toEqual(['ui:locale']);
    }),

  // {"kind":"containing-block","a":"root"}
  'locale-switcher:geometry:containing-block': (_c, env) =>
    withMount(env, {}, async (_m, host) => {
      const root = rootOf(host);
      const panel = part(host, 'panel');
      expect(root.className, 'the root is a positioning context').toContain('relative');
      expect(panel.className, 'the panel is a fixed layer out of flow').toContain('fixed');
      expect(root.contains(panel), 'the panel is portaled out of the root').toBe(false);
      expect(document.body.contains(panel), 'the panel is portaled to the document body').toBe(true);
    }),
};
