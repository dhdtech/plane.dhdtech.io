// Steps for inline-alert: one per prose fact. Each step asserts the fact its own case states, against the
// SHIPPED frame (inline-alert/InlineAlert.tsx). jsdom lays nothing out and loads no stylesheet, so a declared
// paint -- a tone, a target, a fill -- is read off the carrier the frame declares for it (the class the DOM
// node names), and a frame fact is read off the node itself. The two controls are composed primitives (the
// worded action is Button, the icon-only close is IconButton), so a part the frame AUTHORS itself is read by
// its own `data-ui` scope, never the primitive's inner slots of the same name.
import { act } from 'react';
import { userEvent } from '@testing-library/user-event';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { Mounted, Env, Step } from '../runtime';
import { defaultMessage } from '../../messages';

/** Fail with the case's own words, never a bare throw. */
const check = (ok: unknown, msg: string): void => { if (!ok) throw new Error(msg); };

const parts = (scope: ParentNode, name: string): HTMLElement[] =>
  [...scope.querySelectorAll(`[data-part="${name}"]`)] as HTMLElement[];

/** A part by name, or a throw naming the part that is not in the frame. */
const need = (host: HTMLElement, name: string): HTMLElement => {
  const el = parts(host, name)[0];
  check(el, `the ${name} part is not in the frame`);
  return el as HTMLElement;
};
const rootOf = (host: HTMLElement): HTMLElement => need(host, 'root');

/** The parts the frame AUTHORS itself: the nearest `data-ui` is inline-alert. A composed Button/IconButton
 *  stamps its own `data-ui` and its own `data-part="icon"`, so the primitive's inner icon is not ours. */
const ownByUi = (host: HTMLElement, name: string): HTMLElement[] =>
  parts(host, name).filter((el) => el.closest('[data-ui]')?.getAttribute('data-ui') === 'inline-alert');
const ownIcon = (host: HTMLElement): HTMLElement => {
  const els = ownByUi(host, 'icon');
  check(els.length === 1, `the frame authors ${els.length} icon parts, not one`);
  return els[0];
};

const classOf = (el: Element | null): string => el?.getAttribute('class') ?? '';
const tokens = (el: Element): string[] => classOf(el).split(/\s+/).filter(Boolean);
const statesOf = (el: Element): Set<string> => new Set((el.getAttribute('data-state') ?? '').split(/\s+/).filter(Boolean));

const click = (el: Element): Promise<void> =>
  act(async () => { el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })); });

/** Mount one set of args, run the body, always unmount -- the mount host is never left behind. */
const withFrame = async (env: Env, args: Record<string, unknown>, body: (m: Mounted) => Promise<void> | void): Promise<void> => {
  const m = await env.mount(args);
  try { await body(m); } finally { await m.unmount(); }
};

/** The design token sheet the frame's size utilities resolve against, read where the theme declares it
 *  (the vitest root is the library). jsdom loads no stylesheet, so this is the one honest read of a token. */
const TOKENS: Record<string, string> = (() => {
  try {
    const css = readFileSync(resolve(process.cwd(), 'tokens.css'), 'utf8');
    const out: Record<string, string> = {};
    for (const m of css.matchAll(/(--[a-z0-9-]+)\s*:\s*([^;]+);/gi)) out[m[1]] = m[2].trim();
    return out;
  } catch { return {}; }
})();
const pxValue = (v: string | undefined): number | null => {
  const s = (v ?? '').trim();
  const px = /^(-?\d+(?:\.\d+)?)px$/.exec(s);
  if (px) return Number(px[1]);
  const rem = /^(-?\d+(?:\.\d+)?)rem$/.exec(s);
  return rem ? Number(rem[1]) * 16 : null;
};
/** The minimum floor an element declares on one axis: a literal px, a Tailwind spacing step, or a token. */
const floorOn = (cls: string[], axis: 'w' | 'h'): number | null => {
  const joined = cls.join(' ');
  const literal = new RegExp(`min-${axis}-\\[(\\d+(?:\\.\\d+)?)px\\]`).exec(joined);
  if (literal) return Number(literal[1]);
  const spacing = new RegExp(`(?:^|\\s)min-${axis}-(\\d+)(?:\\s|$)`).exec(joined);
  if (spacing) return Number(spacing[1]) * 4; // 1 spacing unit = 0.25rem = 4px at the 16px root
  const variable = new RegExp(`min-${axis}-\\[var\\((--[a-z0-9-]+)\\)\\]`).exec(joined);
  if (variable) return pxValue(TOKENS[variable[1]]);
  return null;
};

export const steps: Record<string, Step> = {
  // {"when":"tone=warning","observe":"the warning tone tokens back the root and the icon part renders the warning glyph"}
  'inline-alert:2:prop:tone': async (_c, env) => {
    // The declared tone carrier is the root's leading edge -- TONE_EDGE names border-s-warning -- and the glyph
    // tracks it (GLYPH.warning is TriangleAlert). jsdom resolves no token, so the carrier class is the proof.
    await withFrame(env, { ...env.args, tone: 'warning' }, (m) => {
      const root = rootOf(m.host);
      check(tokens(root).includes('border-s-warning'), `the warning tone is not carried by the root leading edge (class: ${classOf(root)})`);
      const icon = ownIcon(m.host);
      check(icon.tagName.toLowerCase() === 'svg', 'the icon part is not a glyph');
      check(classOf(icon).includes('lucide-triangle-alert'), `the warning glyph is not drawn (icon class: ${classOf(icon)})`);
      check(classOf(icon).includes('text-warning'), 'the warning ink token is not on the icon part');
    });
    // The glyph tracks the tone rather than being a fixed mark: another tone draws another glyph.
    await withFrame(env, { ...env.args, tone: 'info' }, (m) => {
      check(!classOf(ownIcon(m.host)).includes('lucide-triangle-alert'), 'the info tone draws the warning glyph');
    });
  },

  // {"when":"title is set","observe":"the header element's text equals title"}
  'inline-alert:2:prop:title': async (_c, env) => {
    const title = 'Payment method declined';
    await withFrame(env, { ...env.args, title }, (m) => {
      const header = need(m.host, 'header');
      check(header.textContent === title, `the header renders "${header.textContent}", not the title "${title}"`);
    });
  },

  // {"when":"description is set","observe":"the body element's text equals description"}
  'inline-alert:2:prop:description': async (_c, env) => {
    const description = 'The card on file was declined by the issuer.';
    await withFrame(env, { ...env.args, description }, (m) => {
      const body = need(m.host, 'body');
      check(body.textContent === description, `the body renders "${body.textContent}", not the description`);
    });
  },

  // {"when":"dismissible=true","observe":"the close part renders and its activation emits onDismiss"}
  'inline-alert:2:prop:dismissible': async (_c, env) => {
    let dismissals = 0;
    await withFrame(env, { ...env.args, dismissible: true, onDismiss: () => { dismissals += 1; } }, async (m) => {
      const close = need(m.host, 'close') as HTMLButtonElement;
      check(!close.hidden, 'the close part is hidden while dismissible is true');
      await click(close);
      check(dismissals === 1, `activating the close emitted onDismiss ${dismissals} times, not once`);
    });
  },

  // {"when":"action is set","observe":"the trigger part renders and its activation calls action"}
  'inline-alert:2:prop:action': async (_c, env) => {
    let fired = 0;
    await withFrame(env, { ...env.args, action: () => { fired += 1; } }, async (m) => {
      const trigger = need(m.host, 'trigger') as HTMLButtonElement;
      check(!trigger.hidden, 'the trigger part is hidden while action is set');
      await click(trigger);
      check(fired === 1, `activating the trigger called action ${fired} times, not once`);
    });
  },

  // {"when":"actionLabel is set with action","observe":"the trigger part's text equals actionLabel; unset, it is the messages catalogue's inline-alert action default"}
  'inline-alert:2:prop:actionLabel': async (_c, env) => {
    const builtin = defaultMessage('inline-alert', 'action');
    await withFrame(env, { ...env.args, action: () => {}, actionLabel: 'Retry' }, (m) => {
      const trigger = need(m.host, 'trigger');
      check(trigger.textContent === 'Retry', `the trigger renders "${trigger.textContent}", not the caller's label "Retry"`);
      check(trigger.textContent !== builtin, `the trigger still renders the built-in word "${builtin}"`);
    });
    // Unset, the control falls back to the catalogue's own word.
    await withFrame(env, { ...env.args, action: () => {} }, (m) => {
      const trigger = need(m.host, 'trigger');
      check(trigger.textContent === builtin, `an unset actionLabel renders "${trigger.textContent}", not the catalogue default "${builtin}"`);
    });
  },

  // {"via":"dismiss","on":"close"}
  'inline-alert:2:event:onDismiss': async (_c, env) => {
    let calls = 0;
    await withFrame(env, { ...env.args, dismissible: true, onDismiss: () => { calls += 1; } }, async (m) => {
      await click(need(m.host, 'close'));
      check(calls === 1, `dismissing the alert fired onDismiss ${calls} times, not once`);
    });
  },

  // {"element":"svg","multiplicity":"one"}
  'inline-alert:2:part:icon': async (_c, env) => {
    await withFrame(env, env.args, (m) => {
      const els = ownByUi(m.host, 'icon');
      check(els.length === 1, `the frame authors ${els.length} icon parts, not one`);
      check(els[0].tagName.toLowerCase() === 'svg', `the icon part is a <${els[0].tagName.toLowerCase()}>, the contract declares an svg`);
    });
  },

  // {"element":"h3","multiplicity":"one"}
  'inline-alert:2:part:header': async (_c, env) => {
    await withFrame(env, env.args, (m) => {
      const els = parts(m.host, 'header');
      check(els.length === 1, `the frame carries ${els.length} header parts, not one`);
      check(els[0].tagName.toLowerCase() === 'h3', `the header part is a <${els[0].tagName.toLowerCase()}>, the contract declares an h3`);
    });
  },

  // {"element":"p","multiplicity":"one"}
  'inline-alert:2:part:body': async (_c, env) => {
    await withFrame(env, env.args, (m) => {
      const els = parts(m.host, 'body');
      check(els.length === 1, `the frame carries ${els.length} body parts, not one`);
      check(els[0].tagName.toLowerCase() === 'p', `the body part is a <${els[0].tagName.toLowerCase()}>, the contract declares a p`);
    });
  },

  // {"element":"button","multiplicity":"one"}
  'inline-alert:2:part:close': async (_c, env) => {
    await withFrame(env, { ...env.args, dismissible: true }, (m) => {
      const els = parts(m.host, 'close');
      check(els.length === 1, `the frame carries ${els.length} close parts, not one`);
      check(els[0].tagName.toLowerCase() === 'button', `the close part is a <${els[0].tagName.toLowerCase()}>, the contract declares a button`);
    });
  },

  // {"element":"button","multiplicity":"one"}
  'inline-alert:2:part:trigger': async (_c, env) => {
    await withFrame(env, { ...env.args, action: () => {} }, (m) => {
      const els = parts(m.host, 'trigger');
      check(els.length === 1, `the frame carries ${els.length} trigger parts, not one`);
      check(els[0].tagName.toLowerCase() === 'button', `the trigger part is a <${els[0].tagName.toLowerCase()}>, the contract declares a button`);
    });
  },

  // null -- the resting frame is the open state, carried on the root
  'inline-alert:2:state:open': async (_c, env) => {
    await withFrame(env, env.args, (m) => {
      const root = rootOf(m.host);
      check(statesOf(root).has('open'), 'the open state has no carrier on the root');
      check(!tokens(root).includes('hidden'), 'the open alert is hidden');
    });
  },

  // null -- dismissal carries the closed state, and the root hides rather than leaving
  'inline-alert:2:state:closed': async (_c, env) => {
    await withFrame(env, { ...env.args, dismissible: true }, async (m) => {
      await click(need(m.host, 'close'));
      const root = rootOf(m.host);
      check(statesOf(root).has('closed'), 'the closed state has no carrier on the root');
      check(tokens(root).includes('hidden'), 'the closed alert is not hidden');
      check(root.isConnected, 'the root a `one` part declares left the frame');
    });
  },

  // "alert for the urgent tones, status otherwise"
  'inline-alert:2:a11y:role': async (_c, env) => {
    const URGENT = new Set(['error', 'warning']);
    for (const tone of ['success', 'warning', 'error', 'info']) {
      await withFrame(env, { ...env.args, tone }, (m) => {
        const role = rootOf(m.host).getAttribute('role');
        const want = URGENT.has(tone) ? 'alert' : 'status';
        check(role === want, `the ${tone} tone announces role "${role}", the contract declares "${want}"`);
      });
    }
  },

  // "moves to the action and close controls"
  'inline-alert:2:keyboard:Tab': async (_c, env) => {
    // The two controls the part list declares are the two Tab reaches, and both take focus. jsdom runs no
    // default Tab, so the read is that both are in the tab order and focusable -- the facts Tab depends on.
    await withFrame(env, { ...env.args, dismissible: true, action: () => {} }, (m) => {
      const controls = [...m.host.querySelectorAll('button')];
      const names = controls.map((b) => b.getAttribute('data-part'));
      check(names.length === 2 && names.includes('close') && names.includes('trigger'),
        `Tab reaches [${names.join(', ')}], the contract declares the action and close controls`);
      for (const b of controls) {
        const name = b.getAttribute('data-part');
        check(b.tabIndex >= 0, `the ${name} control is not in the tab order`);
        check(!(b as HTMLButtonElement).disabled, `the ${name} control is disabled`);
        b.focus();
        check(m.host.ownerDocument.activeElement === b, `the ${name} control does not take focus`);
      }
    });
  },

  // "activates the focused control"
  'inline-alert:2:keyboard:Enter': async (_c, env) => {
    let actions = 0;
    let dismissals = 0;
    const user = userEvent.setup();
    await withFrame(env, { ...env.args, dismissible: true, action: () => { actions += 1; }, onDismiss: () => { dismissals += 1; } }, async (m) => {
      const trigger = need(m.host, 'trigger') as HTMLButtonElement;
      trigger.focus();
      await user.keyboard('{Enter}');
      check(actions === 1, `Enter on the focused action activated it ${actions} times, not once`);
      const close = need(m.host, 'close') as HTMLButtonElement;
      close.focus();
      await user.keyboard('{Enter}');
      check(dismissals === 1, `Enter on the focused close emitted onDismiss ${dismissals} times, not once`);
    });
  },

  // "activates the focused control"
  'inline-alert:2:keyboard:Space': async (_c, env) => {
    let actions = 0;
    let dismissals = 0;
    const user = userEvent.setup();
    await withFrame(env, { ...env.args, dismissible: true, action: () => { actions += 1; }, onDismiss: () => { dismissals += 1; } }, async (m) => {
      const trigger = need(m.host, 'trigger') as HTMLButtonElement;
      trigger.focus();
      await user.keyboard(' ');
      check(actions === 1, `Space on the focused action activated it ${actions} times, not once`);
      const close = need(m.host, 'close') as HTMLButtonElement;
      close.focus();
      await user.keyboard(' ');
      check(dismissals === 1, `Space on the focused close emitted onDismiss ${dismissals} times, not once`);
    });
  },

  // null -- the open motion is the entrance fade, carried on the root and settled at rest
  'inline-alert:2:motion:open': async (_c, env) => {
    await withFrame(env, env.args, (m) => {
      const cls = tokens(rootOf(m.host));
      check(cls.includes('opacity-100'), 'the open alert has not settled at its resting opacity');
      check(!cls.includes('opacity-0'), 'the open alert is still at its entrance opacity');
      check(cls.includes('motion-safe:transition-opacity'), 'the open alert carries no gated entrance transition');
    });
  },

  // null -- the closed form: the frame hides rather than leaving the flow
  'inline-alert:2:motion:closed': async (_c, env) => {
    await withFrame(env, { ...env.args, dismissible: true }, async (m) => {
      await click(need(m.host, 'close'));
      const root = rootOf(m.host);
      check(tokens(root).includes('hidden'), 'the closed alert carries no hidden form');
      check(statesOf(root).has('closed'), 'the closed frame does not carry the closed state');
      check(root.isConnected, 'the root a `one` part declares left the frame');
    });
  },

  // "the entrance transition is disabled"
  'inline-alert:2:motion:reducedMotion': async (_c, env) => {
    // The entrance lives behind the `motion-safe:` variant, which Tailwind drops under prefers-reduced-motion:
    // an unguarded transition/transform on a node the frame authors is motion that runs whatever the
    // preference says.
    const MOVES = /^(?:animate-|transition$|transition-|scale-|translate-|rotate-)/;
    await withFrame(env, env.args, (m) => {
      const own = [rootOf(m.host), need(m.host, 'header'), need(m.host, 'body'), ownIcon(m.host)];
      const loose: string[] = [];
      let gated = 0;
      for (const el of own) {
        for (const t of tokens(el)) {
          if (t.includes(':')) { if (MOVES.test(t.replace(/^[^:]+:/, ''))) gated += 1; continue; }
          if (MOVES.test(t)) loose.push(t);
        }
      }
      check(loose.length === 0, `unguarded motion utility under reduced motion: ${loose.join(', ')}`);
      check(gated > 0, 'the frame declares no gated motion to disable -- the check proved nothing');
    });
  },

  // {"minW":44,"minH":44}
  'inline-alert:2:target:min': async (c, env) => {
    const fact = c.fact as { minW: number; minH: number };
    await withFrame(env, { ...env.args, dismissible: true, action: () => {} }, (m) => {
      const close = tokens(need(m.host, 'close'));
      const closeW = floorOn(close, 'w');
      const closeH = floorOn(close, 'h');
      check(closeW !== null && closeW >= fact.minW, `the close width floor is ${closeW ?? 'absent'}, below ${fact.minW}`);
      check(closeH !== null && closeH >= fact.minH, `the close height floor is ${closeH ?? 'absent'}, below ${fact.minH}`);
      const trigger = tokens(need(m.host, 'trigger'));
      const triggerH = floorOn(trigger, 'h');
      check(triggerH !== null && triggerH >= fact.minH, `the action height floor is ${triggerH ?? 'absent'}, below ${fact.minH}`);
      check(trigger.includes('w-full'), 'the action control does not fill its column, so it clears no 44px width');
    });
  },

  // null -- the module carries no prop beyond the contract's surface
  'inline-alert:3:extra-props:InlineAlert': async (_c, env) => {
    // The entry declares tone/title/description/dismissible/action/actionLabel. None may reach the DOM as an
    // attribute, and no `data-*` hook beyond the three the frame declares may appear on the root.
    const HOOKS = ['data-ui', 'data-part', 'data-state'];
    const PROPS = ['tone', 'title', 'description', 'dismissible', 'action', 'actionlabel'];
    await withFrame(env, { ...env.args, dismissible: true, action: () => {} }, (m) => {
      const root = rootOf(m.host);
      const names = [...root.attributes].map((a) => a.name);
      const extraHooks = names.filter((n) => n.startsWith('data-') && !HOOKS.includes(n));
      const leaked = names.filter((n) => PROPS.includes(n.toLowerCase()));
      check(extraHooks.length === 0, `undeclared data hooks on the root: ${extraHooks.join(', ')}`);
      check(leaked.length === 0, `a declared prop leaked onto the DOM as an attribute: ${leaked.join(', ')}`);
    });
  },

  // null -- the only declared event is onDismiss; driving the frame reaches no other
  'inline-alert:3:extra-events:InlineAlert': async (_c, env) => {
    const extra: string[] = [];
    let dismissals = 0;
    const spy = (name: string) => () => { extra.push(name); };
    await withFrame(env, {
      ...env.args, dismissible: true,
      action: () => {},
      onDismiss: () => { dismissals += 1; },
      onChange: spy('onChange'), onOpenChange: spy('onOpenChange'), onToggle: spy('onToggle'),
      onSelect: spy('onSelect'), onClose: spy('onClose'), onAction: spy('onAction'),
      onRetry: spy('onRetry'), onValueChange: spy('onValueChange'),
    }, async (m) => {
      await click(rootOf(m.host));
      check(extra.length === 0, `a click on the root reached an event the contract does not declare (fired: ${extra.join(', ')})`);
      await click(need(m.host, 'trigger'));
      check(extra.length === 0, `activating the action invoked an undeclared event (fired: ${extra.join(', ')})`);
      await click(need(m.host, 'close'));
      check(dismissals === 1, 'the declared event onDismiss did not fire from the close control');
      check(extra.length === 0, `driving the frame invoked an undeclared event (fired: ${extra.join(', ')})`);
    });
  },

  // null -- keys[] declares none: the root takes no keyboard surface of its own
  'inline-alert:3:extra-keys:InlineAlert': async (_c, env) => {
    await withFrame(env, env.args, (m) => {
      const root = rootOf(m.host);
      check(!root.hasAttribute('tabindex'), `the root carries tabindex="${root.getAttribute('tabindex')}" although the entry declares no keys`);
      check(root.tabIndex === -1, `the root is focusable (tabIndex ${root.tabIndex}) although the entry declares no keys`);
      check(!['button', 'link', 'textbox', 'tab', 'switch'].includes(root.getAttribute('role') ?? ''),
        `the root carries the interactive role "${root.getAttribute('role')}" although the entry declares no keys`);
    });
  },

  // {"kind":"inset","a":"header","b":"body"}
  'inline-alert:geometry:inset:header': async (_c, env) => {
    // The header and the body share ONE column: both are direct children of the same flex column, so the
    // glyph cannot sit between them and shove one aside. jsdom places both at x 0, so the shared start is the
    // structural read -- same parent, same inset.
    await withFrame(env, env.args, (m) => {
      const header = need(m.host, 'header');
      const body = need(m.host, 'body');
      check(header.parentElement !== null && header.parentElement === body.parentElement,
        'the header and the body do not share one column -- the glyph sits between them');
      const hb = header.getBoundingClientRect();
      const bb = body.getBoundingClientRect();
      check(Math.abs(hb.left - bb.left) <= 1, `the header starts at ${hb.left}, the body at ${bb.left}`);
    });
  },

  // {"kind":"glyph","a":"icon"}
  'inline-alert:geometry:glyph:icon': async (_c, env) => {
    // The icon slot IS the glyph box: the glyph fills the slot it is drawn in, on the icon.size.md token.
    await withFrame(env, env.args, (m) => {
      const glyph = ownIcon(m.host);
      check(glyph.tagName.toLowerCase() === 'svg', 'the icon slot does not hold a glyph');
      check((glyph.getAttribute('viewBox') ?? '').length > 0, 'the glyph is not drawn on its own grid (no viewBox)');
      check(tokens(glyph).includes('size-full'), 'the glyph does not fill the slot it is drawn in');
      const slot = glyph.parentElement;
      check(slot !== null && classOf(slot).includes('size-[var(--icon-size-md)]'), 'the glyph is not drawn inside the icon.size.md slot');
    });
  },

  // {"kind":"scroll","a":"body"}
  'inline-alert:geometry:scroll:body': async (_c, env) => {
    // The body wraps rather than clipping: a long token moves to its own line, and nothing is truncated out
    // of the box it was given.
    const CLIP = ['truncate', 'overflow-hidden', 'overflow-clip', 'whitespace-nowrap'];
    await withFrame(env, env.args, (m) => {
      const body = need(m.host, 'body');
      const clipping = tokens(body).filter((t) => CLIP.includes(t));
      check(clipping.length === 0, `the body clips its content: ${clipping.join(', ')}`);
      check(tokens(body).includes('break-words'), 'the body does not wrap -- its text is cut rather than wrapped');
      check(body.scrollHeight - body.clientHeight <= 1, 'the body scrolls inside its own box');
    });
  },

  // {"kind":"fill","a":"root"}
  'inline-alert:geometry:fill': async (_c, env) => {
    // sizing.mode is fill: the root declares the full width it hands its own stack.
    await withFrame(env, env.args, (m) => {
      check(tokens(rootOf(m.host)).includes('w-full'), 'the root declares no fill width');
    });
  },

  // {"kind":"containing-block","a":"root"}
  'inline-alert:geometry:containing-block': async (_c, env) => {
    // The root is the containing block of the frame: it is in normal flow (never pinned out of it), and the
    // frame it anchors resolves inside it, never off-canvas.
    const PINNED = ['absolute', 'fixed'];
    await withFrame(env, env.args, (m) => {
      const root = rootOf(m.host);
      const pinned = tokens(root).filter((t) => PINNED.includes(t));
      check(pinned.length === 0, `the root is taken out of flow: ${pinned.join(', ')}`);
      const container = root.parentElement;
      check(container, 'the root has no containing block');
      const rb = root.getBoundingClientRect();
      const cb = container!.getBoundingClientRect();
      check(rb.left >= cb.left - 1 && rb.top >= cb.top - 1, 'the root does not resolve inside its containing block');
      check(rb.right <= cb.right + 1 && rb.bottom <= cb.bottom + 1, 'the root overflows its containing block');
    });
  },
};
