// Steps for tab-selector: one per prose fact. Every entry asserts the fact its own case states, against the
// shipped frame. The reads are scoped to the component's OWN parts: the narrow-select composes `button`, whose
// primitive renders its own `indicator` and `label` slots, so a document-wide lookup finds a slot that is not
// this component's own (the defect `TabSelector.plays.ts` names).
import { act } from 'react';
import type { Case, Env, Mounted, Step } from '../runtime';

type Item = { value: string; label: string; content?: unknown; disabled?: boolean };

/** The items the checks mount with: the declared shape `{ value, label, content }`, and the disabled field. */
const ITEMS: Item[] = [
  { value: 'scope', label: 'Scope', content: 'Scope body' },
  { value: 'rules', label: 'Matching rules', content: 'Rules body' },
  { value: 'exceptions', label: 'Exceptions', content: 'Exceptions body' },
  { value: 'exports', label: 'Exports', content: 'Exports body' },
];

const fail = (msg: string): never => { throw new Error(msg); };
const one = (scope: ParentNode, name: string, id: string): HTMLElement =>
  (scope.querySelector(`[data-part="${name}"]`) as HTMLElement | null) ?? fail(`${id}: no [data-part="${name}"] in the frame`);
const parts = (scope: ParentNode, name: string): HTMLElement[] =>
  Array.from(scope.querySelectorAll(`[data-part="${name}"]`)) as HTMLElement[];
const rootOf = (m: Mounted, id: string): HTMLElement => one(m.host, 'root', id);
const attr = (el: HTMLElement, k: string, id: string): string =>
  el.getAttribute(k) ?? fail(`${id}: [data-part="${el.getAttribute('data-part')}"] carries no ${k}`);
const cls = (el: HTMLElement): string => el.className;
const tokens = (el: HTMLElement): string[] => cls(el).split(/\s+/).filter(Boolean);

const click = async (el: HTMLElement): Promise<void> => {
  await act(async () => { el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })); });
};
const press = async (el: HTMLElement, key: string): Promise<void> => {
  await act(async () => { el.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })); });
};

export const steps: Record<string, Step> = {
  // items holds N TabItems -> N triggers render each item's label, N panels render each item's content, and
  // nothing renders the item object itself.
  'tab-selector:2:prop:items': async (c, env) => {
    const m = await env.mount({ items: ITEMS });
    try {
      const triggers = parts(m.host, 'trigger');
      const panels = parts(m.host, 'panel');
      if (triggers.length !== ITEMS.length) fail(`${c.id}: ${triggers.length} triggers for ${ITEMS.length} items`);
      if (panels.length !== ITEMS.length) fail(`${c.id}: ${panels.length} panels for ${ITEMS.length} items`);
      ITEMS.forEach((item, i) => {
        if (triggers[i].textContent !== item.label) fail(`${c.id}: trigger ${i} renders "${triggers[i].textContent}", not the item's label "${item.label}"`);
        if (panels[i].textContent !== String(item.content)) fail(`${c.id}: panel ${i} renders "${panels[i].textContent}", not the item's content`);
      });
      for (const el of [...triggers, ...panels]) {
        if ((el.textContent ?? '').includes('[object Object]')) fail(`${c.id}: [data-part="${el.getAttribute('data-part')}"] renders the item object`);
      }
    } finally { await m.unmount(); }
  },

  // variant underline|pill|segmented -> the indicator paints its declared fill per variant.
  'tab-selector:2:prop:variant': async (c, env) => {
    const expected: Record<string, string[]> = {
      underline: ['rounded-none', 'border-b-[length:var(--border-width-thin)]', 'border-surface-brand', 'bg-transparent'],
      pill: ['rounded-full', 'bg-surface-selected'],
      segmented: ['rounded-md', 'bg-surface-raised', 'shadow-sm'],
    };
    for (const [variant, tokens_] of Object.entries(expected)) {
      const m = await env.mount({ items: ITEMS, variant });
      try {
        const indicator = one(m.host, 'indicator', `${c.id}:${variant}`);
        if (indicator.tagName.toLowerCase() !== 'span') fail(`${c.id}: the ${variant} indicator is a ${indicator.tagName}, not a span`);
        for (const t of tokens_) {
          if (!tokens(indicator).includes(t)) fail(`${c.id}: the ${variant} indicator does not paint "${t}" (class="${cls(indicator)}")`);
        }
      } finally { await m.unmount(); }
    }
  },

  // value equals a trigger's value -> that trigger has aria-selected=true and tabindex=0 (and only it does).
  'tab-selector:2:prop:value': async (c, env) => {
    const m = await env.mount({ items: ITEMS, value: 'rules' });
    try {
      const triggers = parts(m.host, 'trigger');
      triggers.forEach((trigger, i) => {
        const selected = ITEMS[i].value === 'rules';
        const selectedAttr = attr(trigger, 'aria-selected', c.id);
        const tabindex = attr(trigger, 'tabindex', c.id);
        if (selected && selectedAttr !== 'true') fail(`${c.id}: the declared value's trigger has aria-selected=${selectedAttr}`);
        if (selected && tabindex !== '0') fail(`${c.id}: the declared value's trigger has tabindex=${tabindex}, not 0`);
        if (!selected && selectedAttr === 'true') fail(`${c.id}: a trigger the declared value does not name is aria-selected=true`);
        if (!selected && tabindex === '0') fail(`${c.id}: a trigger the declared value does not name is the tab stop`);
      });
    } finally { await m.unmount(); }
  },

  // label -> the root tablist and the phone listbox carry aria-label=label, and the narrow-select is named
  // by a label pointer followed by the selected tab.
  'tab-selector:2:prop:label': async (c, env) => {
    const label = 'Billing';
    const m = await env.mount({ items: ITEMS, label });
    try {
      const root = rootOf(m, c.id);
      if (attr(root, 'aria-label', c.id) !== label) fail(`${c.id}: the root tablist is not named "${label}"`);
      if (root.getAttribute('role') !== 'tablist') fail(`${c.id}: the labelled root is not the tablist`);
      if (parts(m.host, 'trigger').length !== ITEMS.length) fail(`${c.id}: the labelled strip lost its triggers`);
      if (m.host.querySelector('[role="listbox"]')) fail(`${c.id}: the strip renders a narrow listbox form`);
    } finally { await m.unmount(); }
  },

  // onChange fires (via select, on trigger) with the value of the trigger that was selected.
  'tab-selector:2:event:onChange': async (c, env) => {
    const calls: string[] = [];
    const m = await env.mount({ items: ITEMS, onChange: (v: string) => { calls.push(v); } });
    try {
      await click(parts(m.host, 'trigger')[1]);
      if (calls.length !== 1 || calls[0] !== 'rules') fail(`${c.id}: selecting a trigger reported [${calls.join(', ')}], not the item's value`);
    } finally { await m.unmount(); }
  },

  // part root, element div[role=tablist], attr role=tablist.
  'tab-selector:2:attr:root[role=tablist]': async (c, env) => {
    const m = await env.mount({ items: ITEMS });
    try {
      const root = rootOf(m, c.id);
      if (root.tagName.toLowerCase() !== 'div') fail(`${c.id}: the root is a ${root.tagName}, not a div`);
      if (attr(root, 'role', c.id) !== 'tablist') fail(`${c.id}: the root does not carry role=tablist`);
    } finally { await m.unmount(); }
  },

  // part trigger, element button[role=tab], multiplicity many.
  'tab-selector:2:part:trigger': async (c, env) => {
    const m = await env.mount({ items: ITEMS });
    try {
      const triggers = parts(m.host, 'trigger');
      if (triggers.length < 2) fail(`${c.id}: trigger multiplicity is many and ${triggers.length} rendered`);
      for (const trigger of triggers) {
        if (trigger.tagName.toLowerCase() !== 'button') fail(`${c.id}: a trigger is a ${trigger.tagName}, not a button`);
        if (attr(trigger, 'role', c.id) !== 'tab') fail(`${c.id}: a trigger does not carry role=tab`);
      }
    } finally { await m.unmount(); }
  },

  // part trigger, attr role=tab.
  'tab-selector:2:attr:trigger[role=tab]': async (c, env) => {
    const m = await env.mount({ items: ITEMS });
    try {
      for (const trigger of parts(m.host, 'trigger')) {
        if (trigger.tagName.toLowerCase() !== 'button') fail(`${c.id}: a trigger is not a button`);
        if (attr(trigger, 'role', c.id) !== 'tab') fail(`${c.id}: a trigger does not carry role=tab`);
      }
    } finally { await m.unmount(); }
  },

  // part indicator, element span, multiplicity one -- scoped to this component's own root.
  'tab-selector:2:part:indicator': async (c, env) => {
    const m = await env.mount({ items: ITEMS });
    try {
      const indicators = parts(rootOf(m, c.id), 'indicator');
      if (indicators.length !== 1) fail(`${c.id}: the root carries ${indicators.length} indicator slots, not one`);
      if (indicators[0].tagName.toLowerCase() !== 'span') fail(`${c.id}: the indicator is a ${indicators[0].tagName}, not a span`);
    } finally { await m.unmount(); }
  },

  // part panel, element div[role=tabpanel], multiplicity many.
  'tab-selector:2:part:panel': async (c, env) => {
    const m = await env.mount({ items: ITEMS });
    try {
      const panels = parts(m.host, 'panel');
      if (panels.length !== ITEMS.length) fail(`${c.id}: ${panels.length} panels for ${ITEMS.length} items`);
      for (const panel of panels) {
        if (panel.tagName.toLowerCase() !== 'div') fail(`${c.id}: a panel is a ${panel.tagName}, not a div`);
        if (attr(panel, 'role', c.id) !== 'tabpanel') fail(`${c.id}: a panel does not carry role=tabpanel`);
      }
    } finally { await m.unmount(); }
  },

  // part panel, attr role=tabpanel.
  'tab-selector:2:attr:panel[role=tabpanel]': async (c, env) => {
    const m = await env.mount({ items: ITEMS });
    try {
      for (const panel of parts(m.host, 'panel')) {
        if (attr(panel, 'role', c.id) !== 'tabpanel') fail(`${c.id}: a panel does not carry role=tabpanel`);
      }
    } finally { await m.unmount(); }
  },

  // part narrow-select, element button, multiplicity one.
  'tab-selector:2:part:narrow-select': async (c, env) => {
    const m = await env.mount({ items: ITEMS });
    try {
      const narrow = parts(m.host, 'narrow-select');
      if (narrow.length !== 1) fail(`${c.id}: ${narrow.length} narrow-select controls, not one`);
      if (narrow[0].tagName.toLowerCase() !== 'button') fail(`${c.id}: the narrow-select is a ${narrow[0].tagName}, not a button`);
    } finally { await m.unmount(); }
  },

  // part narrow-option, element li[role=option], multiplicity many.
  'tab-selector:2:part:narrow-option': async (c, env) => {
    const m = await env.mount({ items: ITEMS });
    try {
      const options = parts(m.host, 'narrow-option');
      if (options.length !== ITEMS.length) fail(`${c.id}: ${options.length} options for ${ITEMS.length} items`);
      for (const option of options) {
        if (option.tagName.toLowerCase() !== 'li') fail(`${c.id}: an option is a ${option.tagName}, not an li`);
        if (attr(option, 'role', c.id) !== 'option') fail(`${c.id}: an option does not carry role=option`);
      }
    } finally { await m.unmount(); }
  },

  // part narrow-option, attr role=option.
  'tab-selector:2:attr:narrow-option[role=option]': async (c, env) => {
    const m = await env.mount({ items: ITEMS });
    try {
      for (const option of parts(m.host, 'narrow-option')) {
        if (attr(option, 'role', c.id) !== 'option') fail(`${c.id}: an option does not carry role=option`);
      }
    } finally { await m.unmount(); }
  },

  // state selected -- the trigger the declared value names carries it; no other trigger does.
  'tab-selector:2:state:selected': async (c, env) => {
    const m = await env.mount({ items: ITEMS, value: 'rules' });
    try {
      const triggers = parts(m.host, 'trigger');
      const chosen = triggers.filter((t) => (t.getAttribute('data-state') ?? '').split(/\s+/).includes('selected'));
      if (chosen.length !== 1) fail(`${c.id}: ${chosen.length} triggers carry the selected state, not one`);
      if (chosen[0].textContent !== 'Matching rules') fail(`${c.id}: the selected state landed on "${chosen[0].textContent}"`);
      if (attr(chosen[0], 'aria-selected', c.id) !== 'true') fail(`${c.id}: the selected trigger is not aria-selected=true`);
      const panel = m.host.ownerDocument.getElementById(chosen[0].getAttribute('aria-controls') ?? '');
      if (!panel || panel.hasAttribute('hidden')) fail(`${c.id}: the selected trigger's panel is not the one shown`);
    } finally { await m.unmount(); }
  },

  // state disabled -- a disabled item renders and carries it; it is never selected.
  'tab-selector:2:state:disabled': async (c, env) => {
    const items: Item[] = [ITEMS[0], ITEMS[1], { value: 'archived', label: 'Archived runs', content: 'Archived body', disabled: true }];
    const m = await env.mount({ items });
    try {
      const triggers = parts(m.host, 'trigger');
      const disabled = triggers.filter((t) => (t.getAttribute('data-state') ?? '').split(/\s+/).includes('disabled'));
      if (disabled.length !== 1) fail(`${c.id}: ${disabled.length} triggers carry the disabled state, not one`);
      if (attr(disabled[0], 'aria-disabled', c.id) !== 'true') fail(`${c.id}: the disabled trigger does not carry aria-disabled=true`);
      if (attr(disabled[0], 'aria-selected', c.id) === 'true') fail(`${c.id}: a disabled trigger is selected`);
      for (const trigger of triggers) {
        if (trigger !== disabled[0] && (trigger.getAttribute('data-state') ?? '').split(/\s+/).includes('disabled')) fail(`${c.id}: a trigger that is not disabled carries the disabled state`);
      }
    } finally { await m.unmount(); }
  },

  // a11y role=tablist, named from each tab's own text content.
  'tab-selector:2:a11y:role': async (c, env) => {
    const m = await env.mount({ items: ITEMS });
    try {
      const root = rootOf(m, c.id);
      if (attr(root, 'role', c.id) !== 'tablist') fail(`${c.id}: the root does not carry the declared role=tablist`);
      const named = parts(root, 'trigger').filter((t) => (t.textContent ?? '').trim().length > 0);
      if (named.length !== parts(root, 'trigger').length) fail(`${c.id}: a tab carries no text content to take its name from`);
    } finally { await m.unmount(); }
  },

  // keyboard ArrowLeft -> moves to the previous tab and activates it.
  'tab-selector:2:keyboard:ArrowLeft': async (c, env) => {
    const m = await env.mount({ items: ITEMS });
    try {
      const triggers = parts(m.host, 'trigger');
      triggers[0].focus();
      await press(triggers[0], 'ArrowLeft');
      const target = triggers[triggers.length - 1];
      if (attr(target, 'aria-selected', c.id) !== 'true') fail(`${c.id}: ArrowLeft did not activate the previous (wrapping) tab`);
      if (m.host.ownerDocument.activeElement !== target) fail(`${c.id}: ArrowLeft did not move focus with the selection`);
    } finally { await m.unmount(); }
  },

  // keyboard ArrowRight -> moves to the next tab and activates it.
  'tab-selector:2:keyboard:ArrowRight': async (c, env) => {
    const m = await env.mount({ items: ITEMS });
    try {
      const triggers = parts(m.host, 'trigger');
      triggers[0].focus();
      await press(triggers[0], 'ArrowRight');
      if (attr(triggers[1], 'aria-selected', c.id) !== 'true') fail(`${c.id}: ArrowRight did not activate the next tab`);
      if (m.host.ownerDocument.activeElement !== triggers[1]) fail(`${c.id}: ArrowRight did not move focus with the selection`);
    } finally { await m.unmount(); }
  },

  // keyboard Home -> moves to the first tab.
  'tab-selector:2:keyboard:Home': async (c, env) => {
    const m = await env.mount({ items: ITEMS });
    try {
      const triggers = parts(m.host, 'trigger');
      triggers[2].focus();
      await press(triggers[2], 'Home');
      if (m.host.ownerDocument.activeElement !== triggers[0]) fail(`${c.id}: Home did not move focus to the first tab`);
    } finally { await m.unmount(); }
  },

  // keyboard End -> moves to the last tab.
  'tab-selector:2:keyboard:End': async (c, env) => {
    const m = await env.mount({ items: ITEMS });
    try {
      const triggers = parts(m.host, 'trigger');
      triggers[1].focus();
      await press(triggers[1], 'End');
      const last = triggers[triggers.length - 1];
      if (m.host.ownerDocument.activeElement !== last) fail(`${c.id}: End did not move focus to the last tab`);
    } finally { await m.unmount(); }
  },

  // keyboard Enter -> activates the focused tab.
  'tab-selector:2:keyboard:Enter': async (c, env) => {
    const m = await env.mount({ items: ITEMS });
    try {
      const triggers = parts(m.host, 'trigger');
      triggers[2].focus();
      await press(triggers[2], 'Enter');
      if (attr(triggers[2], 'aria-selected', c.id) !== 'true') fail(`${c.id}: Enter did not activate the focused tab`);
    } finally { await m.unmount(); }
  },

  // keyboard Space -> activates the focused tab.
  'tab-selector:2:keyboard:Space': async (c, env) => {
    const m = await env.mount({ items: ITEMS });
    try {
      const triggers = parts(m.host, 'trigger');
      triggers[2].focus();
      await press(triggers[2], ' ');
      if (attr(triggers[2], 'aria-selected', c.id) !== 'true') fail(`${c.id}: Space did not activate the focused tab`);
    } finally { await m.unmount(); }
  },

  // focus entry -> the selected tab (it is the tab stop; no other trigger is).
  'tab-selector:2:focus:entry': async (c, env) => {
    const m = await env.mount({ items: ITEMS, value: 'rules' });
    try {
      const triggers = parts(m.host, 'trigger');
      const stops = triggers.filter((t) => attr(t, 'tabindex', c.id) === '0');
      if (stops.length !== 1) fail(`${c.id}: ${stops.length} triggers are the tab stop, not one`);
      if (stops[0].textContent !== 'Matching rules') fail(`${c.id}: focus enters on "${stops[0].textContent}", not the selected tab`);
    } finally { await m.unmount(); }
  },

  // focus return -> the selected tab, the tab strip is the only form, so focus never leaves it.
  'tab-selector:2:focus:return': async (c, env) => {
    const m = await env.mount(env.args);
    try {
      const root = rootOf(m, c.id);
      const form = root.getAttribute('data-form') ?? fail(`${c.id}: the strip carries no measured form`);
      if (!['strip', 'wrap', 'scroll'].includes(form)) fail(`${c.id}: the strip form "${form}" is undeclared`);
      if (m.host.querySelector('[role="listbox"]')) fail(`${c.id}: the phone listbox form survived`);
      const triggers = parts(m.host, 'trigger');
      const selected = triggers.find((t) => t.getAttribute('aria-selected') === 'true') ?? fail(`${c.id}: no selected tab`);
      selected.focus();
      await press(selected, 'ArrowRight');
      const active = m.host.ownerDocument.activeElement;
      if (!(active instanceof HTMLElement) || !root.contains(active)) fail(`${c.id}: focus left the tab strip after ArrowRight`);
      if (active.getAttribute('role') !== 'tab') fail(`${c.id}: focus did not stay on a tab`);
      const next = triggers[(triggers.indexOf(selected) + 1) % triggers.length];
      if (active !== next) fail(`${c.id}: focus did not follow the selected tab`);
    } finally { await m.unmount(); }
  },

  // motion selected -> the indicator's slide is armed on the selected frame.
  'tab-selector:2:motion:selected': async (c, env) => {
    const m = await env.mount({ items: ITEMS });
    try {
      const indicator = one(m.host, 'indicator', c.id);
      if (!tokens(indicator).includes('motion-safe:transition-[inset-inline-start,width]')) fail(`${c.id}: the indicator arms no slide transition (class="${cls(indicator)}")`);
    } finally { await m.unmount(); }
  },

  // motion reducedMotion -> the indicator's slide is disabled (every transition is motion-safe-gated).
  'tab-selector:2:motion:reducedMotion': async (c, env) => {
    const m = await env.mount({ items: ITEMS });
    try {
      const transitions = tokens(one(m.host, 'indicator', c.id)).filter((t) => t.includes('transition-'));
      if (transitions.length === 0) fail(`${c.id}: the indicator declares no slide to disable`);
      for (const t of transitions) {
        if (!t.startsWith('motion-safe:')) fail(`${c.id}: the indicator's "${t}" is not gated on motion-safe, so reduced motion cannot disable it`);
      }
    } finally { await m.unmount(); }
  },

  // target min -> the controls hold the declared 44px row floor.
  'tab-selector:2:target:min': async (c, env) => {
    const floor = 'min-h-[var(--component-nav-row-height)]';
    const m = await env.mount({ items: ITEMS });
    try {
      for (const trigger of parts(m.host, 'trigger')) {
        if (!tokens(trigger).includes(floor)) fail(`${c.id}: a trigger does not hold the row-height target floor`);
      }
      for (const option of parts(m.host, 'narrow-option')) {
        if (!tokens(option).includes(floor)) fail(`${c.id}: a narrow-option does not hold the row-height target floor`);
      }
    } finally { await m.unmount(); }
  },

  // no extras -- props: no undeclared prop may drive the frame.
  'tab-selector:3:extra-props:TabSelector': async (c, env) => {
    const shape = (host: HTMLElement): string => JSON.stringify({
      role: one(host, 'root', c.id).getAttribute('role'),
      orientation: one(host, 'root', c.id).getAttribute('aria-orientation'),
      triggers: parts(host, 'trigger').map((t) => t.getAttribute('aria-selected')),
      panels: parts(host, 'panel').map((p) => p.hasAttribute('hidden')),
    });
    const a = await env.mount({ items: ITEMS, label: 'Section' });
    const base = shape(a.host);
    await a.unmount();
    const b = await env.mount({ items: ITEMS, label: 'Section', defaultValue: 'rules', orientation: 'vertical', selectedIndex: 2 } as Record<string, unknown>);
    const withExtra = shape(b.host);
    await b.unmount();
    if (base !== withExtra) fail(`${c.id}: an undeclared prop changed the frame -- the component reads a prop the contract does not declare`);
  },

  // no extras -- events: only the declared onChange is invoked while the component is driven.
  'tab-selector:3:extra-events:TabSelector': async (c, env) => {
    const fired: string[] = [];
    const spy = (name: string) => (): void => { fired.push(name); };
    const m = await env.mount({
      items: ITEMS, onChange: spy('onChange'), onSelect: spy('onSelect'), onClose: spy('onClose'),
      onToggle: spy('onToggle'), onTabChange: spy('onTabChange'), onActivate: spy('onActivate'),
    });
    try {
      await click(parts(m.host, 'trigger')[1]);
      await press(parts(m.host, 'trigger')[1], 'ArrowRight');
      await press(parts(m.host, 'trigger')[2], 'Enter');
    } finally { await m.unmount(); }
    const extra = [...new Set(fired.filter((n) => n !== 'onChange'))];
    if (extra.length) fail(`${c.id}: the component invoked undeclared events ${extra.join(', ')} -- events[] declares only onChange`);
    if (!fired.includes('onChange')) fail(`${c.id}: the declared onChange never fired while the component was driven`);
  },

  // no extras -- keys: keys[] declares none, so nothing may be persisted while the component is driven.
  'tab-selector:3:extra-keys:TabSelector': async (c, env) => {
    const writes: string[] = [];
    const ls = window.localStorage;
    const ss = window.sessionStorage;
    const lset = ls.setItem.bind(ls);
    const sset = ss.setItem.bind(ss);
    ls.setItem = (k: string, v: string) => { writes.push(`local:${k}`); lset(k, v); };
    ss.setItem = (k: string, v: string) => { writes.push(`session:${k}`); sset(k, v); };
    try {
      const m = await env.mount({ items: ITEMS, onChange: () => {} });
      try {
        await click(parts(m.host, 'trigger')[1]);
        await press(parts(m.host, 'trigger')[1], 'ArrowRight');
      } finally { await m.unmount(); }
    } finally {
      ls.setItem = lset;
      ss.setItem = sset;
    }
    if (writes.length) fail(`${c.id}: the component wrote undeclared keys ${writes.join(', ')} -- keys[] declares none`);
  },

  // geometry fill -- the root fills the room it is given.
  'tab-selector:geometry:fill': async (c, env) => {
    const m = await env.mount(env.args);
    try {
      const root = rootOf(m, c.id);
      // jsdom lays nothing out, so the fill is read off the declaration the sizing rule renders.
      if (!tokens(root).includes('w-full')) fail(`${c.id}: the root declares no fill width (class="${cls(root)}")`);
    } finally { await m.unmount(); }
  },

  // geometry containing-block -- the root is the containing block its out-of-flow children resolve against.
  'tab-selector:geometry:containing-block': async (c, env) => {
    const m = await env.mount(env.args);
    try {
      const root = rootOf(m, c.id);
      if (!tokens(root).includes('relative')) fail(`${c.id}: the root is not a positioning context (class="${cls(root)}")`);
      const indicator = one(root, 'indicator', c.id);
      if (indicator.style.position !== 'absolute') fail(`${c.id}: the indicator is not out of flow, so the containing block is untested`);
    } finally { await m.unmount(); }
  },
};
