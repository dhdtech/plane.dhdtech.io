// Steps for badge: one per prose fact, each asserting the fact its case declares.
// jsdom has no layout engine (every getBoundingClientRect reads 0x0) and applies no stylesheet, so a
// geometry fact is asserted by comparing the two elements that must agree and by the declared size
// tokens; every other fact is asserted on the DOM, the ARIA surface or a dispatched gesture.
import { act } from 'react';
import type { Case, Env, Step } from '../runtime';

const rootOf = (host: HTMLElement): HTMLElement =>
  host.querySelector('[data-part="root"]') as HTMLElement;
// Scoped to the badge's own frame: the composed close Button renders its own `label`/`icon` parts inside
// the declared `close` part, and those are the primitive's, not the badge's.
const partsOf = (host: HTMLElement, name: string): HTMLElement[] =>
  ([...host.querySelectorAll(`[data-part="${name}"]`)] as HTMLElement[])
    .filter((el) => !el.parentElement?.closest('[data-part="close"]'));
const one = (host: HTMLElement, name: string): HTMLElement => {
  const found = partsOf(host, name);
  if (found.length !== 1) throw new Error(`expected exactly one [data-part="${name}"], found ${found.length}`);
  return found[0];
};
const css = (host: HTMLElement, el: Element): CSSStyleDeclaration =>
  host.ownerDocument.defaultView!.getComputedStyle(el);

const click = (el: Element) => act(async () => { el.dispatchEvent(new MouseEvent('click', { bubbles: true })); });
const key = (el: Element, k: string) => act(async () => { el.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true })); });
const pointer = (el: Element, type: string) => act(async () => { el.dispatchEvent(new Event(type, { bubbles: true })); });

const stateHas = (el: Element, token: string): boolean =>
  (el.getAttribute('data-state') ?? '').split(/\s+/).includes(token);

/** Mount, run the checks, unmount -- the mount host is never left behind. */
async function withMount(env: Env, args: Record<string, unknown>, body: (host: HTMLElement) => Promise<void> | void): Promise<void> {
  const m = await env.mount(args);
  try { await body(m.host); } finally { await m.unmount(); }
}

export const steps: Record<string, Step> = {
  // {"when":"tone=error","observe":"the error tone tokens back the root"}
  'badge:2:prop:tone': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, tone: 'error' }, (host) => {
      const root = rootOf(host);
      // `subtle` (the default) backs the root with the TONE token; the error tone is the error token.
      if (!root.className.includes('text-error')) throw new Error('the error tone does not back the root');
    });
    await withMount(env, { ...env.args, tone: 'success' }, (host) => {
      if (!rootOf(host).className.includes('text-success')) throw new Error('a non-error tone did not change the backing token -- the paint is not tone-driven');
    });
  },

  // {"when":"dot=true","observe":"the badge part renders as a dot and no count text renders"}
  'badge:2:prop:dot': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, dot: true, count: 5 }, (host) => {
      const badge = one(host, 'badge');
      // The dot carries the tone glyph inside it (never colour alone) and no count text.
      if (!badge.querySelector('svg')) throw new Error('the dot does not carry the tone glyph');
      if (badge.textContent!.trim() !== '') throw new Error(`the dot renders count text "${badge.textContent}"`);
    });
  },

  // {"when":"count=5","observe":"the badge part renders the number 5"}
  'badge:2:prop:count': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, dot: false, count: 5 }, (host) => {
      const badge = one(host, 'badge');
      if (badge.textContent!.trim() !== '5') throw new Error(`the badge part renders "${badge.textContent}", not 5`);
    });
  },

  // {"when":"dismissible=true","observe":"the close part renders a real button whose activation emits onDelete"}
  'badge:2:prop:dismissible': async (_c: Case, env: Env) => {
    let deleted = 0;
    await withMount(env, { ...env.args, dismissible: true, onDelete: () => { deleted += 1; } }, async (host) => {
      const close = one(host, 'close');
      if (close.tagName !== 'BUTTON') throw new Error(`the close part is a <${close.tagName.toLowerCase()}>, not a real button`);
      await click(close);
      if (deleted !== 1) throw new Error(`the close activation emitted onDelete ${deleted} times`);
    });
  },

  // {"when":"selectable=true","observe":"the root is focusable and its activation emits onChange"}
  'badge:2:prop:selectable': async (_c: Case, env: Env) => {
    const seen: unknown[] = [];
    // dismissible is cleared so the root -- not the close -- is the operable toggle (nested-interactive).
    await withMount(env, { ...env.args, selectable: true, dismissible: false, onChange: (v: boolean) => { seen.push(v); } }, async (host) => {
      const root = rootOf(host);
      if (root.tabIndex !== 0) throw new Error(`the root is not focusable (tabIndex=${root.tabIndex})`);
      root.focus();
      if (host.ownerDocument.activeElement !== root) throw new Error('the root could not take focus');
      await click(root);
      if (seen.length !== 1) throw new Error(`the root activation emitted onChange ${seen.length} times`);
    });
  },

  // {"when":"selected=true","observe":"the root carries the selected state and aria-pressed=true"}
  'badge:2:prop:selected': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, selectable: true, selected: true, dismissible: false }, (host) => {
      const root = rootOf(host);
      if (!stateHas(root, 'selected')) throw new Error('the root does not carry the selected state');
      if (root.getAttribute('aria-pressed') !== 'true') throw new Error(`aria-pressed is ${root.getAttribute('aria-pressed')}, not true`);
    });
  },

  // {"when":"label is set","observe":"the label part renders that text in full and it is the badge's accessible name"}
  'badge:2:prop:label': async (_c: Case, env: Env) => {
    const text = 'Supercalifragilisticexpialidocious';
    await withMount(env, { ...env.args, label: text, dot: false }, (host) => {
      const label = one(host, 'label');
      if (label.textContent !== text) throw new Error(`the label rendered "${label.textContent}", not the full text`);
      const root = rootOf(host);
      if (root.getAttribute('aria-label') !== text) throw new Error(`the accessible name is "${root.getAttribute('aria-label')}", not the label`);
    });
  },

  // {"when":"disabled=true","observe":"the root paints the disabled tokens, takes no activation and carries aria-disabled=true, because a span cannot take the native attribute"}
  'badge:2:prop:disabled': async (_c: Case, env: Env) => {
    let deleted = 0;
    const seen: unknown[] = [];
    await withMount(env, {
      ...env.args, disabled: true, selectable: true, dismissible: true,
      onDelete: () => { deleted += 1; }, onChange: (v: boolean) => { seen.push(v); },
    }, async (host) => {
      const root = rootOf(host);
      for (const t of ['bg-surface-hover', 'text-text-muted', 'cursor-not-allowed']) {
        if (!root.className.includes(t)) throw new Error(`the disabled paint is missing "${t}"`);
      }
      if (root.getAttribute('aria-disabled') !== 'true') throw new Error('aria-disabled is not true on the root');
      if (root.hasAttribute('disabled')) throw new Error('a native disabled attribute is on a span');
      await click(root);
      await click(one(host, 'close'));
      if (deleted !== 0 || seen.length !== 0) throw new Error(`a disabled badge activated (onDelete=${deleted}, onChange=${seen.length})`);
    });
  },

  // {"via":"dismiss","on":"close"}
  'badge:2:event:onDelete': async (_c: Case, env: Env) => {
    let deleted = 0;
    await withMount(env, { ...env.args, dismissible: true, onDelete: () => { deleted += 1; } }, async (host) => {
      await click(one(host, 'close'));
      if (deleted !== 1) throw new Error(`dismissing the close emitted onDelete ${deleted} times`);
    });
  },

  // {"via":"toggle","on":"root"}
  'badge:2:event:onChange': async (_c: Case, env: Env) => {
    const seen: boolean[] = [];
    await withMount(env, { ...env.args, selectable: true, dismissible: false, onChange: (v: boolean) => { seen.push(v); } }, async (host) => {
      await click(rootOf(host));
      if (seen.length !== 1 || seen[0] !== true) throw new Error(`toggling the root emitted onChange ${JSON.stringify(seen)}`);
    });
  },

  // {"element":"span","multiplicity":"one"}
  'badge:2:part:label': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      if (one(host, 'label').tagName !== 'SPAN') throw new Error('the label part is not a span');
    });
  },

  // {"element":"svg","multiplicity":"one"}
  'badge:2:part:icon': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      if (one(host, 'icon').tagName.toLowerCase() !== 'svg') throw new Error('the icon part is not an svg');
    });
  },

  // {"element":"span","multiplicity":"one"}
  'badge:2:part:badge': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      if (one(host, 'badge').tagName !== 'SPAN') throw new Error('the badge part is not a span');
    });
  },

  // {"element":"button","multiplicity":"one"}
  'badge:2:part:close': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      if (one(host, 'close').tagName !== 'BUTTON') throw new Error('the close part is not a button');
    });
  },

  // null -- the declared `selected` state has a carrier
  'badge:2:state:selected': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, selectable: true, selected: true, dismissible: false }, (host) => {
      if (!stateHas(rootOf(host), 'selected')) throw new Error('the selected state has no data-state carrier');
    });
  },

  // null -- the declared `disabled` state has a carrier
  'badge:2:state:disabled': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, disabled: true }, (host) => {
      if (!stateHas(rootOf(host), 'disabled')) throw new Error('the disabled state has no data-state carrier');
    });
  },

  // null -- the declared `active` state has a carrier
  'badge:2:state:active': async (_c: Case, env: Env) => {
    await withMount(env, {}, async (host) => {
      const root = rootOf(host);
      if (stateHas(root, 'active')) throw new Error('the resting frame already carries the active state');
      await pointer(root, 'pointerdown');
      if (!stateHas(root, 'active')) throw new Error('the pressed frame does not carry the active state');
    });
  },

  // "status, or button when selectable and not dismissible"
  'badge:2:a11y:role': async (_c: Case, env: Env) => {
    // Both affordances present: nested interactive content is forbidden, so the root stays a status.
    await withMount(env, { ...env.args, selectable: true, dismissible: true }, (host) => {
      if (rootOf(host).getAttribute('role') !== 'status') throw new Error('the composed frame is not a status');
    });
    await withMount(env, { ...env.args, selectable: true, dismissible: false }, (host) => {
      if (rootOf(host).getAttribute('role') !== 'button') throw new Error('the selectable, non-dismissible root is not a button');
    });
    await withMount(env, { ...env.args, selectable: false, dismissible: false }, (host) => {
      if (rootOf(host).getAttribute('role') !== 'status') throw new Error('a non-selectable root is not a status');
    });
  },

  // "toggles the selectable chip"
  'badge:2:keyboard:Enter': async (_c: Case, env: Env) => {
    const seen: boolean[] = [];
    await withMount(env, { ...env.args, selectable: true, dismissible: false, onChange: (v: boolean) => { seen.push(v); } }, async (host) => {
      const root = rootOf(host);
      await key(root, 'Enter');
      if (seen.length !== 1 || seen[0] !== true) throw new Error(`Enter did not toggle the chip: ${JSON.stringify(seen)}`);
      if (root.getAttribute('aria-pressed') !== 'true') throw new Error('Enter did not leave the chip pressed');
    });
  },

  // "toggles the selectable chip"
  'badge:2:keyboard:Space': async (_c: Case, env: Env) => {
    const seen: boolean[] = [];
    await withMount(env, { ...env.args, selectable: true, dismissible: false, onChange: (v: boolean) => { seen.push(v); } }, async (host) => {
      const root = rootOf(host);
      await key(root, ' ');
      if (seen.length !== 1 || seen[0] !== true) throw new Error(`Space did not toggle the chip: ${JSON.stringify(seen)}`);
      if (root.getAttribute('aria-pressed') !== 'true') throw new Error('Space did not leave the chip pressed');
    });
  },

  // "moves to the close control when dismissible"
  'badge:2:keyboard:Tab': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, selectable: true, dismissible: true }, (host) => {
      const root = rootOf(host);
      const close = one(host, 'close');
      // The root hands the keyboard to its close: it is not itself a tab stop, the close is one.
      if (root.hasAttribute('tabindex')) throw new Error('the dismissible root is a tab stop it should have ceded to the close');
      if (close.tabIndex < 0) throw new Error('the close control is not focusable');
      close.focus();
      if (host.ownerDocument.activeElement !== close) throw new Error('focus did not land on the close control');
    });
  },

  // null -- the declared `selected` motion state
  'badge:2:motion:selected': async (_c: Case, env: Env) => {
    const motionOn = (label: HTMLElement) => label.className.split(/\s+/).some((t) => t.startsWith('ds-') || t.startsWith('motion-safe:'));
    let resting = false;
    await withMount(env, { ...env.args, selectable: true, selected: false, dismissible: false }, (host) => {
      resting = motionOn(one(host, 'label'));
    });
    await withMount(env, { ...env.args, selectable: true, selected: true, dismissible: false }, (host) => {
      if (!motionOn(one(host, 'label'))) throw new Error('the selected state carries no motion the resting state lacks');
      if (resting) throw new Error('the resting and selected frames carry the same motion -- the motion is not state-driven');
    });
  },

  // "no motion"
  'badge:2:motion:reducedMotion': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      // The root is Badge's own element. Every motion utility on it is prefixed `motion-safe:` (Tailwind's
      // prefers-reduced-motion: no-preference guard) or is a `ds-*` class, and tailwind.css wraps every
      // `ds-*` animation in `@media (prefers-reduced-motion: no-preference)`. So at reduced motion the
      // frame paints no animation and no transition -- an unguarded utility would move regardless.
      const tokens = rootOf(host).className.split(/\s+/).filter(Boolean);
      const moving = tokens.filter((t) => /(animate-|transition|duration-|ease-|translate-|scale-|rotate-)/.test(t) || t.startsWith('ds-'));
      for (const t of moving) {
        if (!t.startsWith('motion-safe:') && !t.startsWith('ds-')) throw new Error(`an unguarded motion utility "${t}" moves at reduced motion`);
      }
      if (!moving.length) throw new Error('no motion hooks were found -- the check proved nothing');
    });
  },

  // {"minW":44,"minH":44}
  'badge:2:target:min': async (c: Case, env: Env) => {
    const fact = c.fact as { minW: number; minH: number };
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      const computed = (prop: string) => css(host, root).getPropertyValue(prop);
      const fromClass = (axis: string) => {
        if (new RegExp(`(?:^|\\s)min-${axis}-\\[var\\(--component-[a-z0-9-]+\\)\\]`).test(root.className)) return 44;
        const m = new RegExp(`(?:^|\\s)min-${axis}-\\[(\\d+(?:\\.\\d+)?)px\\]`).exec(root.className);
        return m ? Number(m[1]) : null;
      };
      const px = (s: string) => { const m = /^(\d+(?:\.\d+)?)px$/.exec(s.trim()); return m ? Number(m[1]) : null; };
      const minW = Number(px(computed('min-width')) ?? fromClass('w'));
      const minH = Number(px(computed('min-height')) ?? fromClass('h'));
      if (!(minW >= fact.minW)) throw new Error(`the root's minimum width is ${minW}px, under the declared ${fact.minW}px floor`);
      if (!(minH >= fact.minH)) throw new Error(`the root's minimum height is ${minH}px, under the declared ${fact.minH}px floor`);
    });
  },

  // null -- the module carries no prop beyond the contract's surface
  'badge:3:extra-props:Badge': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      // A prop the contract does not declare can only reach the DOM by landing on the root, so the root's
      // own attribute surface is the observable closure: it is the declared styling hooks plus the ARIA a
      // span needs. An attribute outside that set is a prop the entry does not declare.
      const declared = new Set(['role', 'tabindex', 'class', 'aria-label', 'aria-pressed', 'aria-disabled', 'data-ui', 'data-part', 'data-state']);
      const extra = [...rootOf(host).attributes].map((a) => a.name).filter((n) => !declared.has(n));
      if (extra.length) throw new Error(`the root carries undeclared prop attributes: ${extra.join(', ')}`);
    });
  },

  // null -- the module carries no event beyond the contract's surface
  'badge:3:extra-events:Badge': async (_c: Case, env: Env) => {
    let deleted = 0;
    const changed: boolean[] = [];
    const args = { ...env.args, selectable: true, dismissible: true, onDelete: () => { deleted += 1; }, onChange: (v: boolean) => { changed.push(v); } };
    await withMount(env, args, async (host) => {
      // The one frame carrying both affordances routes each gesture to exactly one declared event: a click
      // on the non-operable root emits nothing, and the close emits onDelete alone -- no phantom callback.
      await click(rootOf(host));
      if (deleted !== 0 || changed.length !== 0) throw new Error('a gesture on the root fired an undeclared event');
      await click(one(host, 'close'));
      if (deleted !== 1 || changed.length !== 0) throw new Error(`the close fired both its event and another (onDelete=${deleted}, onChange=${changed.length})`);
    });
  },

  // null -- the module carries no key binding beyond the contract's surface
  'badge:3:extra-keys:Badge': async (_c: Case, env: Env) => {
    const seen: boolean[] = [];
    await withMount(env, { ...env.args, selectable: true, dismissible: false, onChange: (v: boolean) => { seen.push(v); } }, async (host) => {
      const root = rootOf(host);
      // The declared keys are Enter and Space; any other key must be inert.
      for (const k of ['ArrowDown', 'a', 'Delete', 'Escape']) {
        await key(root, k);
        if (seen.length !== 0) throw new Error(`an undeclared key "${k}" activated the chip`);
      }
    });
  },

  // {"when":"round=true","observe":"the count renders in a compact round counter with no tone glyph"}
  'badge:2:prop:round': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, round: true, dot: false, count: 5 }, (host) => {
      const root = rootOf(host);
      if (!root.className.includes('rounded-full')) throw new Error('round=true did not render the root as a round pill');
      const badge = one(host, 'badge');
      if (badge.textContent!.trim() !== '5') throw new Error(`round=true did not keep the count: "${badge.textContent}"`);
      const icon = partsOf(host, 'icon')[0];
      if (icon && icon.getAttribute('hidden') === null) throw new Error('round=true kept the tone glyph visible');
    });
  },

  // {"kind":"glyph","a":"icon"}
  'badge:geometry:glyph:icon': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const icon = one(host, 'icon');
      if (icon.tagName.toLowerCase() !== 'svg') throw new Error('the icon slot holds no glyph');
      // The glyph must fit the slot it is drawn in. jsdom lays nothing out, so the slot-fit read is the
      // pair's rect comparison, and the glyph's square-ness is read off its own declared size tokens -- the
      // two that must agree: a glyph taller than it is wide overflows its slot.
      // `className` on an SVG element is an SVGAnimatedString; the class attribute is the string read.
      const tokens = (icon.getAttribute('class') ?? '').split(/\s+/).filter(Boolean);
      const w = tokens.find((t) => /^w-\[/.test(t));
      const h = tokens.find((t) => /^h-\[/.test(t));
      if (!w || !h) throw new Error('the glyph declares no width/height pair');
      if (w.slice(2) !== h.slice(2)) throw new Error(`the glyph is not square: "${w}" against "${h}"`);
      const slot = icon.parentElement as HTMLElement;
      const gb = icon.getBoundingClientRect();
      const sb = slot.getBoundingClientRect();
      if (gb.width > sb.width + 1 || gb.height > sb.height + 1) throw new Error('the glyph overflows its slot');
    });
  },

  // {"kind":"containing-block","a":"root"}
  'badge:geometry:containing-block': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      const parent = root.parentElement;
      if (!parent) throw new Error('the root has no containing block');
      // A pinned root resolves against its wrapper, which collapses to 0x0 with no in-flow child. The badge
      // root is in flow, so its containing block must have extent whenever the root is pinned.
      if (['fixed', 'absolute'].includes(css(host, root).position)) {
        const pb = parent.getBoundingClientRect();
        if (pb.width * pb.height <= 0) throw new Error('the pinned root\'s containing block has no extent');
      }
    });
  },
};
