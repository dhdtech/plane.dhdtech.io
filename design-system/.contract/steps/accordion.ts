// Steps for accordion: one per prose fact. Replace each `unfilled` with the check the fact states -- an unfilled step FAILS.
import { userEvent } from 'storybook/test';
import type { Case, Env, Step } from '../runtime';

/** The sections the fixture declares -- read off the args the case mounts, never re-imported. */
type Section = { id: string; title: string; disabled?: boolean };
const sectionsOf = (env: Env): Section[] => (env.args.children as Section[] | undefined) ?? [];
const indexOfId = (env: Env, id: string | undefined): number => sectionsOf(env).findIndex((s) => s.id === id);
const partsOf = (host: HTMLElement, name: string): HTMLElement[] =>
  Array.from(host.querySelectorAll(`[data-part="${name}"]`)) as HTMLElement[];
const partOf = (host: HTMLElement, name: string): HTMLElement => partsOf(host, name)[0];
const carries = (el: Element | null, token: string): boolean =>
  (el?.getAttribute('data-state') ?? '').split(/\s+/).includes(token);

export const steps: Record<string, Step> = {
  // {"when":"openNodes names an id","observe":"the trigger of every id in openNodes has aria-expanded=true"}
  'accordion:2:prop:openNodes': async (_c, env) => {
    const ids = sectionsOf(env).slice(0, 2).map((s) => s.id);
    const m = await env.mount({ ...env.args, openNodes: ids });
    try {
      const triggers = partsOf(m.host, 'trigger');
      for (const id of ids) {
        const i = indexOfId(env, id);
        if (i < 0) throw new Error(`openNodes names "${id}" but no declared section carries that id`);
        if (triggers[i].getAttribute('aria-expanded') !== 'true') {
          throw new Error(`the trigger of "${id}" does not have aria-expanded=true while openNodes names it`);
        }
      }
    } finally { await m.unmount(); }
  },

  // {"when":"multi=true","observe":"opening one item leaves every other open item expanded"}
  'accordion:2:prop:multi': async (_c, env) => {
    const [a, b] = sectionsOf(env).map((s) => s.id);
    const m = await env.mount({ ...env.args, multi: true, openNodes: [a] });
    try {
      const ue = userEvent.setup();
      const triggers = partsOf(m.host, 'trigger');
      await ue.click(triggers[indexOfId(env, b)]);
      if (triggers[indexOfId(env, a)].getAttribute('aria-expanded') !== 'true') {
        throw new Error('multi: opening one item collapsed the other item that was already open');
      }
      if (triggers[indexOfId(env, b)].getAttribute('aria-expanded') !== 'true') {
        throw new Error('multi: the activated item did not open');
      }
    } finally { await m.unmount(); }
  },

  // {"when":"disabled=true","observe":"the header has aria-disabled=true and activating it does not toggle"}
  'accordion:2:prop:disabled': async (_c, env) => {
    const m = await env.mount({ ...env.args, disabled: true });
    try {
      const ue = userEvent.setup();
      for (const header of partsOf(m.host, 'header')) {
        if (header.getAttribute('aria-disabled') !== 'true') throw new Error('a header of a disabled accordion does not carry aria-disabled=true');
      }
      const trigger = partOf(m.host, 'trigger');
      await ue.click(trigger);
      if (trigger.getAttribute('aria-expanded') !== 'false') throw new Error('activating a disabled header toggled it');
    } finally { await m.unmount(); }
  },

  // {"when":"headingLevel=n","observe":"every header has role=heading and aria-level=n"}
  'accordion:2:prop:headingLevel': async (_c, env) => {
    const n = 4;
    const m = await env.mount({ ...env.args, headingLevel: n });
    try {
      const headers = partsOf(m.host, 'header');
      if (!headers.length) throw new Error('no header rendered');
      for (const header of headers) {
        if (header.getAttribute('role') !== 'heading') throw new Error('a header is not role=heading');
        if (header.getAttribute('aria-level') !== String(n)) throw new Error(`a header does not carry aria-level=${n} while headingLevel=${n}`);
      }
    } finally { await m.unmount(); }
  },

  // {"via":"toggle","on":"trigger"}
  'accordion:2:event:onOpenChange': async (_c, env) => {
    const calls: unknown[] = [];
    const m = await env.mount({ ...env.args, onOpenChange: (v: string[]) => calls.push(v) });
    try {
      const ue = userEvent.setup();
      await ue.click(partOf(m.host, 'trigger'));
      if (calls.length !== 1) throw new Error(`toggling a trigger reported onOpenChange ${calls.length} times, not once`);
      const payload = calls[0] as string[];
      if (!Array.isArray(payload) || !payload.includes(sectionsOf(env)[0]?.id)) throw new Error('onOpenChange did not report the toggled id');
    } finally { await m.unmount(); }
  },

  // {"element":"div[role=heading]","multiplicity":"many"}
  'accordion:2:part:header': async (_c, env) => {
    const m = await env.mount(env.args);
    try {
      const found = partsOf(m.host, 'header');
      const want = sectionsOf(env).length;
      if (found.length !== want) throw new Error(`expected ${want} header parts, found ${found.length}`);
      for (const header of found) if (!header.matches('div[role=heading]')) throw new Error('a header is not a div[role=heading]');
    } finally { await m.unmount(); }
  },

  // {"part":"header","element":"div[role=heading]","attr":"role=heading"}
  'accordion:2:attr:header[role=heading]': async (_c, env) => {
    const m = await env.mount(env.args);
    try {
      const found = partsOf(m.host, 'header');
      if (!found.length) throw new Error('no header rendered');
      for (const header of found) if (header.getAttribute('role') !== 'heading') throw new Error('a header does not carry role=heading');
    } finally { await m.unmount(); }
  },

  // {"element":"button","multiplicity":"many"}
  'accordion:2:part:trigger': async (_c, env) => {
    const m = await env.mount(env.args);
    try {
      const found = partsOf(m.host, 'trigger');
      const want = sectionsOf(env).length;
      if (found.length !== want) throw new Error(`expected ${want} trigger parts, found ${found.length}`);
      for (const trigger of found) if (trigger.tagName.toLowerCase() !== 'button') throw new Error('a trigger is not a button');
    } finally { await m.unmount(); }
  },

  // {"element":"svg","multiplicity":"many"}
  'accordion:2:part:icon': async (_c, env) => {
    const m = await env.mount(env.args);
    try {
      const found = partsOf(m.host, 'icon');
      const want = sectionsOf(env).length;
      if (found.length !== want) throw new Error(`expected ${want} icon parts, found ${found.length}`);
      for (const icon of found) if (icon.tagName.toLowerCase() !== 'svg') throw new Error('an icon part is not an svg');
    } finally { await m.unmount(); }
  },

  // {"element":"div[role=region]","multiplicity":"many"}
  'accordion:2:part:panel': async (_c, env) => {
    const m = await env.mount(env.args);
    try {
      const found = partsOf(m.host, 'panel');
      const want = sectionsOf(env).length;
      if (found.length !== want) throw new Error(`expected ${want} panel parts, found ${found.length}`);
      for (const panel of found) if (!panel.matches('div[role=region]')) throw new Error('a panel is not a div[role=region]');
    } finally { await m.unmount(); }
  },

  // {"part":"panel","element":"div[role=region]","attr":"role=region"}
  'accordion:2:attr:panel[role=region]': async (_c, env) => {
    const m = await env.mount(env.args);
    try {
      const found = partsOf(m.host, 'panel');
      if (!found.length) throw new Error('no panel rendered');
      for (const panel of found) if (panel.getAttribute('role') !== 'region') throw new Error('a panel does not carry role=region');
    } finally { await m.unmount(); }
  },

  // {"element":"div","multiplicity":"many"}
  'accordion:2:part:body': async (_c, env) => {
    const m = await env.mount(env.args);
    try {
      const found = partsOf(m.host, 'body');
      const want = sectionsOf(env).length;
      if (found.length !== want) throw new Error(`expected ${want} body parts, found ${found.length}`);
      for (const body of found) if (body.tagName.toLowerCase() !== 'div') throw new Error('a body part is not a div');
    } finally { await m.unmount(); }
  },

  // null
  'accordion:2:state:open': async (_c, env) => {
    const m = await env.mount({ ...env.args, openNodes: [sectionsOf(env)[0]?.id] });
    try {
      const carriers = Array.from(m.host.querySelectorAll('[data-state~="open"]'));
      if (!carriers.length) throw new Error('the open state has no carrier while openNodes names a section');
      if (!carriers.some((e) => e.getAttribute('data-part') === 'panel')) throw new Error('the opened section panel does not carry the open state');
    } finally { await m.unmount(); }
  },

  // null
  'accordion:2:state:closed': async (_c, env) => {
    const m = await env.mount(env.args);
    try {
      const headers = partsOf(m.host, 'header');
      if (!headers.length) throw new Error('no header rendered');
      for (const header of headers) if (!carries(header, 'closed')) throw new Error('a resting header does not carry the closed state');
      for (const panel of partsOf(m.host, 'panel')) if (!carries(panel, 'closed')) throw new Error('a resting panel does not carry the closed state');
    } finally { await m.unmount(); }
  },

  // null
  'accordion:2:state:disabled': async (_c, env) => {
    const m = await env.mount({ ...env.args, disabled: true });
    try {
      if (!carries(partOf(m.host, 'root'), 'disabled')) throw new Error('the disabled state is not carried on the root');
      for (const header of partsOf(m.host, 'header')) if (!carries(header, 'disabled')) throw new Error('a header of a disabled accordion does not carry the disabled state');
    } finally { await m.unmount(); }
  },

  // "heading wrapping a button (aria-expanded) with a labelled region panel"
  'accordion:2:a11y:role': async (_c, env) => {
    const m = await env.mount(env.args);
    try {
      const headers = partsOf(m.host, 'header');
      const panels = partsOf(m.host, 'panel');
      if (!headers.length || headers.length !== panels.length) throw new Error('headers and panels do not pair one to one');
      for (const header of headers) {
        if (header.getAttribute('role') !== 'heading') throw new Error('the header is not a heading');
        const button = header.querySelector('button');
        if (!button) throw new Error('the header does not wrap a button');
        if (button.getAttribute('aria-expanded') === null) throw new Error('the header button does not carry aria-expanded');
      }
      for (const panel of panels) {
        if (panel.getAttribute('role') !== 'region') throw new Error('the panel is not a region');
        const labelledby = panel.getAttribute('aria-labelledby');
        if (!labelledby || !m.host.ownerDocument.getElementById(labelledby)) throw new Error('the region is not labelled by an element in the frame');
      }
    } finally { await m.unmount(); }
  },

  // "toggles the focused header"
  'accordion:2:keyboard:Enter': async (_c, env) => {
    const m = await env.mount(env.args);
    try {
      const ue = userEvent.setup();
      const trigger = partOf(m.host, 'trigger');
      if (trigger.tagName.toLowerCase() !== 'button') throw new Error('the header is not a native button, so the browser cannot perform Enter activation on it');
      trigger.focus();
      await ue.keyboard('{Enter}');
      if (trigger.getAttribute('aria-expanded') !== 'true') throw new Error('Enter did not toggle the focused header');
    } finally { await m.unmount(); }
  },

  // "toggles the focused header"
  'accordion:2:keyboard:Space': async (_c, env) => {
    const m = await env.mount(env.args);
    try {
      const ue = userEvent.setup();
      const trigger = partOf(m.host, 'trigger');
      if (trigger.tagName.toLowerCase() !== 'button') throw new Error('the header is not a native button, so the browser cannot perform Space activation on it');
      trigger.focus();
      await ue.keyboard(' ');
      if (trigger.getAttribute('aria-expanded') !== 'true') throw new Error('Space did not toggle the focused header');
    } finally { await m.unmount(); }
  },

  // "moves to the next header"
  'accordion:2:keyboard:Tab': async (_c, env) => {
    const m = await env.mount(env.args);
    try {
      const ue = userEvent.setup();
      const triggers = partsOf(m.host, 'trigger');
      triggers[0].focus();
      await ue.tab();
      if (m.host.ownerDocument.activeElement !== triggers[1]) throw new Error('Tab did not move focus from the first header to the next');
    } finally { await m.unmount(); }
  },

  // null
  'accordion:2:motion:open': async (_c, env) => {
    const m = await env.mount({ ...env.args, openNodes: [sectionsOf(env)[0]?.id] });
    try {
      const panel = partOf(m.host, 'panel');
      if (panel.style.gridTemplateRows !== '1fr') throw new Error('the open panel is not at the open end of its height transition (grid-template-rows 1fr)');
      if (!panel.className.includes('transition-[grid-template-rows]')) throw new Error('the panel does not declare the height transition the open state runs');
    } finally { await m.unmount(); }
  },

  // null
  'accordion:2:motion:closed': async (_c, env) => {
    const m = await env.mount(env.args);
    try {
      const panel = partOf(m.host, 'panel');
      if (panel.style.gridTemplateRows !== '0fr') throw new Error('the closed panel is not at the closed end of its height transition (grid-template-rows 0fr)');
      if (!panel.className.includes('transition-[grid-template-rows]')) throw new Error('the panel does not declare the height transition the closed state runs');
    } finally { await m.unmount(); }
  },

  // "the height transition collapses instantly"
  'accordion:2:motion:reducedMotion': async (_c, env) => {
    const m = await env.mount(env.args);
    try {
      const panel = partOf(m.host, 'panel');
      // The height transition is guarded by Tailwind's motion-safe variant, so under prefers-reduced-motion
      // it is dropped and the panel collapses instantly. Assert every transition utility is guarded.
      const transitions = panel.className.split(/\s+/).filter((cls) => cls.includes('transition'));
      if (!transitions.length) throw new Error('the panel declares no height transition');
      const unguarded = transitions.filter((cls) => !cls.startsWith('motion-safe:'));
      if (unguarded.length) throw new Error(`the panel's height transition is not reduced-motion guarded: ${unguarded.join(' ')}`);
    } finally { await m.unmount(); }
  },

  // {"minW":44,"minH":44}
  'accordion:2:target:min': async (c, env) => {
    const m = await env.mount(env.args);
    try {
      const { minW, minH } = c.fact as { minW: number; minH: number };
      if (minW !== 44 || minH !== 44) throw new Error('the case does not state the declared 44x44 touch floor');
      const trigger = partOf(m.host, 'trigger');
      if (!trigger.className.includes('min-h-[var(--component-field-height)]')) throw new Error('the trigger does not declare the 44px height floor');
      if (!trigger.className.includes('w-full')) throw new Error('the trigger is not a full-width row, so the 44px width floor is not carried');
    } finally { await m.unmount(); }
  },

  // null
  'accordion:3:extra-props:Accordion': async (_c, env) => {
    // The surface declares openNodes, multi, disabled, headingLevel, children and onOpenChange. Mounting
    // with ONLY the declared default args must render the declared frame -- no undeclared prop is required.
    const m = await env.mount(env.args);
    try {
      if (!m.host.querySelector('[data-part="root"]')) throw new Error('the declared props alone do not render the accordion frame');
      const want = sectionsOf(env).length;
      if (partsOf(m.host, 'trigger').length !== want) throw new Error('the declared props alone do not render one trigger per declared section');
    } finally { await m.unmount(); }
  },

  // null
  'accordion:3:extra-events:Accordion': async (_c, env) => {
    // onOpenChange is the entry's only declared event and it is optional (required: false): the frame
    // toggles with no event bound, and reports through it when bound -- no other event is in the surface.
    const ue = userEvent.setup();
    const m1 = await env.mount(env.args);
    const first = partOf(m1.host, 'trigger');
    await ue.click(first);
    if (first.getAttribute('aria-expanded') !== 'true') throw new Error('the frame does not toggle with no declared event bound');
    await m1.unmount();

    const calls: unknown[] = [];
    const m2 = await env.mount({ ...env.args, onOpenChange: (v: string[]) => calls.push(v) });
    try {
      await ue.click(partOf(m2.host, 'trigger'));
      if (calls.length !== 1) throw new Error('the declared onOpenChange was not the event the toggle reported');
    } finally { await m2.unmount(); }
  },

  // null
  'accordion:3:extra-keys:Accordion': async (_c, env) => {
    // The entry declares no custom key (keys: []); only the keyboard map (Enter/Space/Tab) may act. A key
    // the contract does not declare must not change the open state.
    const m = await env.mount(env.args);
    try {
      const ue = userEvent.setup();
      const trigger = partOf(m.host, 'trigger');
      trigger.focus();
      await ue.keyboard('{ArrowDown}');
      await ue.keyboard('{Escape}');
      if (trigger.getAttribute('aria-expanded') !== 'false') throw new Error('an undeclared key toggled the header');
    } finally { await m.unmount(); }
  },

  // {"kind":"inset","a":"header","b":"body"}
  'accordion:geometry:inset:header': async (c, env) => {
    const g = c.fact as { a: string; b: string };
    const m = await env.mount(env.args);
    try {
      const a = partOf(m.host, g.a).getBoundingClientRect();
      const b = partOf(m.host, g.b).getBoundingClientRect();
      if (Math.abs(a.left - b.left) > 1) throw new Error(`the ${g.a} inset against its ${g.b} differs by ${Math.abs(a.left - b.left)}px`);
    } finally { await m.unmount(); }
  },

  // {"kind":"glyph","a":"icon"}
  'accordion:geometry:glyph:icon': async (_c, env) => {
    const m = await env.mount(env.args);
    try {
      const icon = partOf(m.host, 'icon');
      if (icon.tagName.toLowerCase() !== 'svg') throw new Error('the declared icon part is not the svg glyph itself');
      const slot = icon.parentElement as HTMLElement;
      const gb = icon.getBoundingClientRect();
      const sb = slot.getBoundingClientRect();
      if (gb.width > sb.width + 1 || gb.height > sb.height + 1) throw new Error('the glyph overflows its slot');
    } finally { await m.unmount(); }
  },

  // {"kind":"scroll","a":"body"}
  'accordion:geometry:scroll:body': async (_c, env) => {
    const m = await env.mount(env.args);
    try {
      const body = partOf(m.host, 'body');
      if (body.scrollHeight - body.clientHeight > 1) throw new Error('the body scrolls vertically inside its own box');
      if (body.scrollWidth - body.clientWidth > 1) throw new Error('the body scrolls horizontally inside its own box');
    } finally { await m.unmount(); }
  },

  // {"kind":"fill","a":"root"}
  'accordion:geometry:fill': async (_c, env) => {
    const m = await env.mount(env.args);
    try {
      const root = partOf(m.host, 'root');
      const cs = getComputedStyle(m.host);
      const given = m.host.clientWidth - parseFloat(cs.paddingLeft || '0') - parseFloat(cs.paddingRight || '0');
      if (given - root.getBoundingClientRect().width > 2) throw new Error('the root does not fill the room it is given');
      if (!root.className.includes('w-full')) throw new Error('the root does not declare the full-width fill');
    } finally { await m.unmount(); }
  },

  // {"kind":"containing-block","a":"root"}
  'accordion:geometry:containing-block': async (_c, env) => {
    const m = await env.mount(env.args);
    try {
      const root = partOf(m.host, 'root');
      const parent = root.parentElement;
      if (!parent) throw new Error('the root has no containing block');
      const position = getComputedStyle(root).position;
      if (position === 'fixed' || position === 'absolute') {
        const pb = parent.getBoundingClientRect();
        if (!(pb.width > 0 && pb.height > 0)) throw new Error('the pinned root resolves against a containing block with no extent');
      }
    } finally { await m.unmount(); }
  },
};
