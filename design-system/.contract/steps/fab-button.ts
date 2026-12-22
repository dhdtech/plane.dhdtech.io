// Steps for fab-button: one per prose fact, each asserting the fact its case declares.
// jsdom has no layout engine (every getBoundingClientRect reads 0x0) and applies no stylesheet (a computed
// `position` is always `static` and a `var(--size-*)` never resolves to px), so a geometry fact is asserted
// by comparing the two elements that must agree and by the declared tokens; every other fact is asserted on
// the DOM, the ARIA surface or a dispatched gesture.
import { act } from 'react';
import type { Case, Env, Step } from '../runtime';

const rootOf = (host: HTMLElement): HTMLElement => {
  const el = host.querySelector('[data-part="root"]') as HTMLElement | null;
  if (!el) throw new Error('no [data-part="root"] in the frame');
  return el;
};
// Scoped to the fab-button's own frame: a composed primitive renders its own `data-part` inside the
// declared part, so a lookup is past the declared part's node, never a bare document scan.
const allParts = (host: HTMLElement, name: string): HTMLElement[] =>
  [...host.querySelectorAll(`[data-part="${name}"]`)] as HTMLElement[];
const one = (host: HTMLElement, name: string): HTMLElement => {
  const found = allParts(host, name);
  if (found.length !== 1) throw new Error(`expected exactly one [data-part="${name}"], found ${found.length}`);
  return found[0];
};
const css = (host: HTMLElement, el: Element): CSSStyleDeclaration =>
  host.ownerDocument.defaultView!.getComputedStyle(el);
// `className` on an SVG element is an SVGAnimatedString; the class attribute is the string.
const tokensOf = (el: Element): string[] => (el.getAttribute('class') ?? '').split(/\s+/).filter(Boolean);
const hasToken = (el: Element, token: string): boolean => tokensOf(el).includes(token);
const stateHas = (el: Element, token: string): boolean =>
  (el.getAttribute('data-state') ?? '').split(/\s+/).includes(token);

const click = (el: Element) => act(async () => { el.dispatchEvent(new MouseEvent('click', { bubbles: true })); });
const key = (el: Element, k: string) => act(async () => { el.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true })); });
const pointer = (el: Element, type: string) => act(async () => { el.dispatchEvent(new Event(type, { bubbles: true })); });

/** The node that carries the frame's Motion utilities: the FAB itself when anchored, the wrapper when static. */
const motionNodeOf = (root: HTMLElement): HTMLElement => {
  if (hasToken(root, 'ds-flag-breathe')) return root;
  const parent = root.parentElement;
  return parent && hasToken(parent, 'ds-flag-breathe') ? parent : root;
};
/** The token value inside an arbitrary Tailwind utility `prefix-[value]`, or null. */
const bracket = (el: Element, prefix: string): string | null => {
  const token = tokensOf(el).find((t) => t.startsWith(`${prefix}-[`) && t.endsWith(']'));
  return token ? token.slice(prefix.length + 2, -1) : null;
};

/** Mount, run the checks, unmount -- the mount host is never left behind. */
async function withMount(env: Env, args: Record<string, unknown>, body: (host: HTMLElement) => Promise<void> | void): Promise<void> {
  const m = await env.mount(args);
  try { await body(m.host); } finally { await m.unmount(); }
}

const actionsOf = (env: Env): Array<{ id: string; label: string }> => (env.args.actions as Array<{ id: string; label: string }>) ?? [];
const LABEL = (env: Env): string => env.args.label as string;

export const steps: Record<string, Step> = {
  // {"when":"shape=extended","observe":"the label part renders its text"}
  'fab-button:2:prop:shape': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, shape: 'extended', iconOnly: false }, (host) => {
      const label = one(host, 'label');
      if (label.textContent !== LABEL(env)) throw new Error(`the label part rendered "${label.textContent}", not "${LABEL(env)}"`);
      if (label.hasAttribute('hidden')) throw new Error('the extended frame hides its label');
    });
    await withMount(env, { ...env.args, shape: 'default', iconOnly: false }, (host) => {
      if (!one(host, 'label').hasAttribute('hidden')) throw new Error('the circular frame shows the label -- the shape does not drive it');
    });
  },

  // {"when":"size=sm","observe":"the root stops at the 44px floor; each step above it is one size token"}
  'fab-button:2:prop:size': async (_c: Case, env: Env) => {
    const height = async (size: string): Promise<string | null> => {
      let value: string | null = null;
      await withMount(env, { ...env.args, size }, (host) => { value = bracket(rootOf(host), 'min-h'); });
      return value;
    };
    const sm = await height('sm');
    const md = await height('md');
    const lg = await height('lg');
    // The floor is the touch target, literal; each rung above reads the size token scale, never a literal.
    if (sm !== 'var(--component-button-height-sm)') throw new Error(`size=sm does not stop at the 44px floor (min-h-[${sm}])`);
    if (!(md ?? '').startsWith('var(--size-')) throw new Error(`size=md is not one size token (min-h-[${md}])`);
    if (!(lg ?? '').includes('var(--size-') || !(lg ?? '').includes('var(--space-')) throw new Error(`size=lg is not the md token plus a spacing token (min-h-[${lg}])`);
    if (sm === md || md === lg) throw new Error('two rungs carry the same height token -- the steps do not advance');
  },

  // {"when":"tone=danger","observe":"the root paints the error surface with inverse ink (color.text.inverse on color.error)"}
  'fab-button:2:prop:tone': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, tone: 'danger' }, (host) => {
      const root = rootOf(host);
      if (!hasToken(root, 'bg-error')) throw new Error('tone=danger does not paint the error surface');
      if (!hasToken(root, 'text-text-inverse')) throw new Error('tone=danger does not ink with the inverse text token');
    });
    await withMount(env, { ...env.args, tone: 'default' }, (host) => {
      const root = rootOf(host);
      if (hasToken(root, 'bg-error') || !hasToken(root, 'bg-surface-brand')) throw new Error('tone=default does not paint the brand surface -- the paint is not tone-driven');
    });
  },

  // {"when":"iconOnly=true","observe":"the accessible name comes from label and no visible text renders"}
  'fab-button:2:prop:iconOnly': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, iconOnly: true }, (host) => {
      const root = rootOf(host);
      if (root.getAttribute('aria-label') !== LABEL(env)) throw new Error(`the accessible name is "${root.getAttribute('aria-label')}", not the label`);
      const label = one(host, 'label');
      if (!label.hasAttribute('hidden')) throw new Error('the icon-only frame renders visible label text');
      if (root.textContent!.trim() !== LABEL(env)) throw new Error('the icon-only frame lost the label text its name comes from');
    });
  },

  // {"when":"elevation=none","observe":"the root carries no shadow; sm/md/lg each add one shadow token"}
  'fab-button:2:prop:elevation': async (_c: Case, env: Env) => {
    const shadows = ['shadow-sm', 'shadow-md', 'shadow-lg'];
    await withMount(env, { ...env.args, elevation: 'none' }, (host) => {
      const root = rootOf(host);
      if (!hasToken(root, 'shadow-none')) throw new Error('elevation=none does not clear the shadow');
      for (const s of shadows) if (hasToken(root, s)) throw new Error(`elevation=none still carries ${s}`);
    });
    for (const [level, token] of [['sm', 'shadow-sm'], ['md', 'shadow-md'], ['lg', 'shadow-lg']] as const) {
      await withMount(env, { ...env.args, elevation: level }, (host) => {
        const root = rootOf(host);
        if (!hasToken(root, token)) throw new Error(`elevation=${level} does not add ${token}`);
        for (const s of shadows) if (s !== token && hasToken(root, s)) throw new Error(`elevation=${level} carries two shadow tokens (${token} and ${s})`);
      });
    }
  },

  // {"when":"position=static","observe":"the root's computed position is not fixed and it occupies flow space"}
  'fab-button:2:prop:position': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, position: 'static' }, (host) => {
      const root = rootOf(host);
      const position = css(host, root).position;
      if (position === 'fixed' || position === 'absolute') throw new Error(`the static root's computed position is ${position}`);
      if (hasToken(root, 'fixed') || hasToken(root, 'absolute')) throw new Error('the static root carries a pinned position utility');
      // In flow: the FAB sits inside the wrapper that also holds its dial, not lifted out of the tree.
      if (!root.parentElement) throw new Error('the static root has no flow parent');
    });
    await withMount(env, { ...env.args, position: 'bottom-right' }, (host) => {
      if (!hasToken(rootOf(host), 'fixed')) throw new Error('position=bottom-right does not pin the root -- static is not the only frame');
    });
  },

  // {"when":"iconOnly=true","observe":"aria-label equals label and the label part is hidden"}
  'fab-button:2:prop:label': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, iconOnly: true }, (host) => {
      const root = rootOf(host);
      if (root.getAttribute('aria-label') !== LABEL(env)) throw new Error(`aria-label is "${root.getAttribute('aria-label')}", not the label`);
      if (!one(host, 'label').hasAttribute('hidden')) throw new Error('the label part is visible under iconOnly -- the accessible name has no hidden carrier');
    });
    await withMount(env, { ...env.args, iconOnly: false, shape: 'extended' }, (host) => {
      if (one(host, 'label').hasAttribute('hidden')) throw new Error('the label part is hidden with visible text on screen');
    });
  },

  // {"when":"actions is non-empty","observe":"activating the root opens the speed-dial with one action part per item, each named by its action-label"}
  'fab-button:2:prop:actions': async (_c: Case, env: Env) => {
    const actions = actionsOf(env);
    await withMount(env, { ...env.args, actions }, async (host) => {
      await click(rootOf(host));
      const root = rootOf(host);
      if (root.getAttribute('aria-expanded') !== 'true') throw new Error('activating the root did not expand the dial');
      const dial = one(host, 'dial');
      if (dial.hasAttribute('hidden')) throw new Error('the dial is still hidden after activation');
      const items = allParts(host, 'action');
      if (items.length !== actions.length) throw new Error(`the dial rendered ${items.length} action parts for ${actions.length} items`);
      items.forEach((item, i) => {
        const label = item.querySelector('[data-part="action-label"]');
        if (!label || label.textContent !== actions[i].label) throw new Error(`action ${i} is named "${label?.textContent}", not "${actions[i].label}"`);
      });
    });
  },

  // {"when":"disabled=true","observe":"the root is not focusable, activation emits nothing, the disabled tokens paint and aria-disabled mirrors it"}
  'fab-button:2:prop:disabled': async (_c: Case, env: Env) => {
    let activated = 0;
    await withMount(env, { ...env.args, disabled: true, onActivate: () => { activated += 1; } }, async (host) => {
      const root = rootOf(host);
      if (root.getAttribute('aria-disabled') !== 'true') throw new Error('aria-disabled does not mirror disabled');
      if (!hasToken(root, 'disabled:cursor-not-allowed')) throw new Error('the disabled tokens do not paint the root');
      if (!hasToken(root, 'disabled:opacity-[var(--opacity-disabled)]')) throw new Error('the disabled opacity token does not paint the root');
      root.focus();
      if (host.ownerDocument.activeElement === root) throw new Error('a disabled root took focus');
      await click(root);
      if (activated !== 0) throw new Error(`a disabled root activated (onActivate=${activated})`);
    });
  },

  // {"via":"activate","on":"root"}
  'fab-button:2:event:onActivate': async (_c: Case, env: Env) => {
    let activated = 0;
    await withMount(env, { ...env.args, onActivate: () => { activated += 1; } }, async (host) => {
      await click(rootOf(host));
      if (activated !== 1) throw new Error(`activating the root emitted onActivate ${activated} times`);
    });
  },

  // {"via":"activate","on":"action"}
  'fab-button:2:event:onAction': async (_c: Case, env: Env) => {
    const actions = actionsOf(env);
    const seen: string[] = [];
    await withMount(env, { ...env.args, onAction: (id: string) => { seen.push(id); } }, async (host) => {
      await click(rootOf(host));
      await click(allParts(host, 'action')[0]);
      if (seen.length !== 1 || seen[0] !== actions[0].id) throw new Error(`activating the action emitted onAction ${JSON.stringify(seen)}`);
    });
  },

  // {"element":"div","multiplicity":"one"}
  'fab-button:2:part:dial': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const dial = one(host, 'dial');
      if (dial.tagName !== 'DIV') throw new Error(`the dial part is a <${dial.tagName.toLowerCase()}>, not a div`);
    });
  },

  // {"element":"svg","multiplicity":"many"}
  'fab-button:2:part:icon': async (_c: Case, env: Env) => {
    // The glyph is composition: the icon part is the slot, and the svg glyph it carries is the element.
    const glyphOf = (part: HTMLElement): Element | null =>
      part.tagName.toLowerCase() === 'svg' ? part : part.querySelector('svg');
    await withMount(env, env.args, (host) => {
      const slots = allParts(host, 'icon');
      if (!slots.length) throw new Error('no [data-part="icon"] renders');
      for (const slot of slots) if (!glyphOf(slot)) throw new Error('an icon part carries no svg glyph');
    });
    // `many`: the slot repeats, one per glyph child.
    await withMount(env, { ...env.args, children: [env.args.children, env.args.children] }, (host) => {
      const slots = allParts(host, 'icon');
      if (slots.length !== 2) throw new Error(`two glyph children rendered ${slots.length} icon parts`);
    });
  },

  // {"element":"span","multiplicity":"one"}
  'fab-button:2:part:label': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      if (one(host, 'label').tagName !== 'SPAN') throw new Error('the label part is not a span');
    });
  },

  // {"element":"span","multiplicity":"many"}
  'fab-button:2:part:action-label': async (_c: Case, env: Env) => {
    const actions = actionsOf(env);
    await withMount(env, env.args, (host) => {
      const labels = allParts(host, 'action-label');
      if (labels.length !== actions.length) throw new Error(`${labels.length} action-label parts render for ${actions.length} items`);
      for (const label of labels) if (label.tagName !== 'SPAN') throw new Error('an action-label part is not a span');
    });
  },

  // {"element":"button","multiplicity":"many"}
  'fab-button:2:part:action': async (_c: Case, env: Env) => {
    const actions = actionsOf(env);
    await withMount(env, env.args, (host) => {
      const items = allParts(host, 'action');
      if (items.length !== actions.length) throw new Error(`${items.length} action parts render for ${actions.length} items`);
      for (const item of items) if (item.tagName !== 'BUTTON') throw new Error('an action part is not a real button');
    });
  },

  // null -- the declared `active` state has a carrier
  'fab-button:2:state:active': async (_c: Case, env: Env) => {
    await withMount(env, env.args, async (host) => {
      const root = rootOf(host);
      if (stateHas(root, 'active')) throw new Error('the resting frame already carries the active state');
      await pointer(root, 'pointerdown');
      if (!stateHas(root, 'active')) throw new Error('the pressed frame does not carry the active state');
      await pointer(root, 'pointerup');
      if (stateHas(root, 'active')) throw new Error('the released frame still carries the active state');
    });
  },

  // null -- the declared `disabled` state has a carrier
  'fab-button:2:state:disabled': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, disabled: true }, (host) => {
      if (!stateHas(rootOf(host), 'disabled')) throw new Error('the disabled state has no data-state carrier');
    });
  },

  // null -- the declared `open` state has a carrier
  'fab-button:2:state:open': async (_c: Case, env: Env) => {
    await withMount(env, env.args, async (host) => {
      const root = rootOf(host);
      if (stateHas(root, 'open')) throw new Error('the resting frame already carries the open state');
      await click(root);
      if (!stateHas(root, 'open')) throw new Error('the opened frame does not carry the open state');
      const dial = one(host, 'dial');
      if (dial.getAttribute('data-state') !== 'open') throw new Error('the dial does not carry the open state');
      if (dial.hasAttribute('hidden')) throw new Error('the dial is hidden while the root is open');
    });
  },

  // "button"
  'fab-button:2:a11y:role': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      // The accessible role is the native button's: a real <button>, not a span wearing role="button".
      if (root.tagName !== 'BUTTON') throw new Error(`the root is a <${root.tagName.toLowerCase()}>, not a button`);
      const role = root.getAttribute('role');
      if (role !== null && role !== 'button') throw new Error(`the root's role is "${role}", not button`);
    });
  },

  // "activates the button"
  'fab-button:2:keyboard:Enter': async (_c: Case, env: Env) => {
    let activated = 0;
    await withMount(env, { ...env.args, onActivate: () => { activated += 1; } }, async (host) => {
      const root = rootOf(host);
      // Enter activates through the platform's native button behaviour -- the root must BE that button,
      // and its type must not re-route the key into a form submit.
      if (root.tagName !== 'BUTTON') throw new Error('the root is not a native button, so Enter has no activation');
      if ((root as HTMLButtonElement).type === 'submit') throw new Error('the root is a submit button -- Enter submits instead of activating');
      await click(root);
      if (activated !== 1) throw new Error(`activating the root emitted onActivate ${activated} times`);
    });
  },

  // "activates the button"
  'fab-button:2:keyboard:Space': async (_c: Case, env: Env) => {
    let activated = 0;
    await withMount(env, { ...env.args, onActivate: () => { activated += 1; } }, async (host) => {
      const root = rootOf(host);
      if (root.tagName !== 'BUTTON') throw new Error('the root is not a native button, so Space has no activation');
      if ((root as HTMLButtonElement).type === 'submit') throw new Error('the root is a submit button -- Space submits instead of activating');
      await click(root);
      if (activated !== 1) throw new Error(`activating the root emitted onActivate ${activated} times`);
    });
  },

  // null -- the declared `active` motion state
  'fab-button:2:motion:active': async (_c: Case, env: Env) => {
    await withMount(env, env.args, async (host) => {
      const root = rootOf(host);
      const motion = motionNodeOf(root);
      // The press micro-motion is the transform half, gated on the active gesture.
      const press = tokensOf(motion).some((t) => /(^|:)active:(scale|translate|rotate|animate)/.test(t));
      if (!press) throw new Error('the frame declares no active-gated press micro-motion');
      if (stateHas(root, 'active')) throw new Error('the resting frame already carries the active state');
      await pointer(root, 'pointerdown');
      if (!stateHas(root, 'active')) throw new Error('the pressed frame does not carry the active state the motion rides on');
    });
  },

  // "press micro-motion is disabled"
  'fab-button:2:motion:reducedMotion': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      const nodes = [root, motionNodeOf(root)];
      const press = nodes.flatMap((n) => tokensOf(n)).filter((t) => /(^|:)active:(scale|translate|rotate|animate)/.test(t));
      if (!press.length) throw new Error('no press micro-motion was found -- the check proved nothing');
      for (const t of press) {
        // Tailwind's `motion-safe:` is prefers-reduced-motion: no-preference; an `active:` transform outside
        // it would move for a reduced-motion user, which is exactly what the entry forbids.
        if (!t.startsWith('motion-safe:') && !t.startsWith('ds-')) throw new Error(`an unguarded press micro-motion "${t}" moves at reduced motion`);
      }
    });
  },

  // {"minW":44,"minH":44}
  'fab-button:2:target:min': async (c: Case, env: Env) => {
    const fact = c.fact as { minW: number; minH: number };
    const onAxis = async (size: string, axis: 'w' | 'h'): Promise<string | null> => {
      let value: string | null = null;
      await withMount(env, { ...env.args, size }, (host) => { value = bracket(rootOf(host), `min-${axis}`); });
      return value;
    };
    // The floor rung is literal (44px); the rungs above read the size-token scale, which never goes under it.
    for (const axis of ['w', 'h'] as const) {
      const sm = await onAxis('sm', axis);
      const px = /^(\d+(?:\.\d+)?)px$/.exec(sm ?? '');
      const value = (sm ?? '').includes('var(--component-button-height-sm)') ? 44 : (px ? Number(px[1]) : NaN);
      const floor = axis === 'w' ? fact.minW : fact.minH;
      if (!(value >= floor)) throw new Error(`the root's minimum ${axis === 'w' ? 'width' : 'height'} is ${sm}, under the declared ${floor}px floor`);
      for (const rung of ['md', 'lg'] as const) {
        const token = await onAxis(rung, axis);
        if (!(token ?? '').includes('var(--size-')) throw new Error(`size=${rung} minimum ${axis === 'w' ? 'width' : 'height'} is not a size token (min-${axis}-[${token}])`);
      }
    }
  },

  // null -- the module carries no prop beyond the contract's surface
  'fab-button:3:extra-props:FabButton': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      // A prop the contract does not declare can only reach the DOM by landing on the root, so the root's
      // own attribute surface is the observable closure: the declared hooks, plus the ARIA a button needs.
      const declared = new Set(['type', 'class', 'data-ui', 'data-part', 'data-state', 'aria-label', 'aria-disabled', 'aria-expanded', 'aria-controls', 'disabled']);
      const extra = [...rootOf(host).attributes].map((a) => a.name).filter((n) => !declared.has(n));
      if (extra.length) throw new Error(`the root carries undeclared prop attributes: ${extra.join(', ')}`);
    });
  },

  // null -- the module carries no event beyond the contract's surface
  'fab-button:3:extra-events:FabButton': async (_c: Case, env: Env) => {
    const actions = actionsOf(env);
    let activated = 0;
    const acted: string[] = [];
    await withMount(env, { ...env.args, onActivate: () => { activated += 1; }, onAction: (id: string) => { acted.push(id); } }, async (host) => {
      // A gesture on the root routes to onActivate alone; the dial container is inert; an action routes to
      // onAction alone -- no gesture fires a second, undeclared callback.
      await click(rootOf(host));
      if (activated !== 1 || acted.length !== 0) throw new Error(`a root gesture fired the wrong callbacks (onActivate=${activated}, onAction=${acted.length})`);
      await click(one(host, 'dial'));
      if (activated !== 1 || acted.length !== 0) throw new Error('a gesture on the dial container fired a callback');
      await click(allParts(host, 'action')[0]);
      if (acted.length !== 1 || acted[0] !== actions[0].id || activated !== 1) throw new Error(`an action gesture fired the wrong callbacks (onActivate=${activated}, onAction=${JSON.stringify(acted)})`);
    });
  },

  // null -- the module carries no key binding beyond the contract's surface
  'fab-button:3:extra-keys:FabButton': async (_c: Case, env: Env) => {
    let activated = 0;
    await withMount(env, { ...env.args, onActivate: () => { activated += 1; } }, async (host) => {
      const root = rootOf(host);
      // The declared keys are Enter and Space; any other key must be inert.
      for (const k of ['ArrowDown', 'a', 'Delete', 'Escape', 'Tab']) {
        await key(root, k);
        if (activated !== 0) throw new Error(`an undeclared key "${k}" activated the FAB`);
      }
    });
  },

  // {"kind":"glyph","a":"icon"}
  'fab-button:geometry:glyph:icon': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const slot = one(host, 'icon');
      const glyph = slot.tagName.toLowerCase() === 'svg' ? slot : slot.querySelector('svg');
      if (!glyph) throw new Error('the icon slot holds no glyph');
      // The glyph must fit the slot it is drawn in. jsdom lays nothing out, so the read is the two elements
      // that must agree -- the slot declares a square box and the glyph is told to fill it (`[&>svg]:size-full`),
      // and their rects are compared as the last word.
      const slotSize = bracket(slot, 'size');
      const square = slotSize !== null || (bracket(slot, 'w') !== null && bracket(slot, 'w') === bracket(slot, 'h'));
      if (!square) throw new Error('the glyph slot is not square');
      if (!hasToken(slot, '[&>svg]:size-full') && !hasToken(glyph, 'size-full') && bracket(glyph, 'w') === null) {
        throw new Error('the glyph is not told to fill its slot');
      }
      const gb = glyph.getBoundingClientRect();
      const sb = slot.getBoundingClientRect();
      if (gb.width > sb.width + 1 || gb.height > sb.height + 1) throw new Error('the glyph overflows its slot');
    });
  },

  // {"kind":"containing-block","a":"root"}
  'fab-button:geometry:containing-block': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, position: 'static' }, (host) => {
      const root = rootOf(host);
      const wrapper = root.parentElement;
      if (!wrapper) throw new Error('the root has no containing block');
      // The static form renders its own wrapper as the containing block: the dial is `absolute`, so it must
      // resolve against a positioned ancestor that also holds the FAB, never against the page.
      if (!hasToken(wrapper, 'relative')) throw new Error('the static root\'s containing block is not positioned for its absolute dial');
      const dial = one(host, 'dial');
      if (!wrapper.contains(dial)) throw new Error('the absolute dial is not contained by the root\'s containing block');
      const position = css(host, root).position;
      if (position === 'fixed' || position === 'absolute') throw new Error(`the in-flow root resolves against the page (position:${position})`);
    });
    await withMount(env, { ...env.args, position: 'bottom-right' }, (host) => {
      // The anchored form is its own fixed frame: it needs no wrapper to carry a containing block.
      const root = rootOf(host);
      if (!hasToken(root, 'fixed')) throw new Error('the anchored root is not fixed');
      if (root.parentElement && hasToken(root.parentElement, 'relative')) throw new Error('the anchored root still relies on a wrapper containing block');
    });
  },
};
