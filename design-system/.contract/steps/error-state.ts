// Steps for error-state: one per prose fact. Each step asserts the fact its own case states, against the
// SHIPPED frame (error-state/ErrorState.tsx). Geometry facts are read off the frame's declared carriers --
// jsdom lays nothing out, so a pixel band has nothing to sit in and the carrier is the reading.
import type { Step, Mounted, Env } from '../runtime';
import { userEvent } from '@testing-library/user-event';

/** Fail with the case's own words, never a bare throw. */
const check = (ok: unknown, msg: string): void => { if (!ok) throw new Error(msg); };

/** A part by name, or a throw naming the part that is not in the frame. */
const need = (host: HTMLElement, part: string): HTMLElement => {
  const el = host.querySelector(`[data-part="${part}"]`);
  check(el, `the ${part} part is not in the frame`);
  return el as HTMLElement;
};

const rootOf = (host: HTMLElement): HTMLElement => need(host, 'root');
const statesOf = (el: HTMLElement): Set<string> =>
  new Set((el.getAttribute('data-state') ?? '').split(/\s+/).filter(Boolean));
const hasToken = (el: HTMLElement, test: (t: string) => boolean): boolean => el.className.split(/\s+/).some(test);

const click = (el: HTMLElement): void => { el.click(); };

/** Mount one set of args, run the body, always unmount. */
const withFrame = async (env: Env, args: Record<string, unknown>, body: (m: Mounted) => Promise<void> | void): Promise<void> => {
  const m = await env.mount(args);
  try { await body(m); } finally { await m.unmount(); }
};

export const steps: Record<string, Step> = {
  // {"when":"icon is set","observe":"the icon part renders that named glyph"}
  'error-state:2:prop:icon': async (_c, env) => {
    // A name the registry carries draws that glyph; a name it does not carries the empty box the part owes,
    // and never a stand-in -- so the two frames differ exactly by whether the named glyph was drawn.
    let drawn = -1;
    let emptyName = -1;
    await withFrame(env, { icon: 'triangle-alert' }, (m) => {
      const icon = need(m.host, 'icon');
      drawn = icon.childElementCount;
      const glyph = icon.querySelector('svg');
      check(glyph?.getAttribute('class')?.includes('triangle-alert') === true, 'the icon part did not render the named glyph `triangle-alert`');
    });
    await withFrame(env, { icon: 'not-a-pack-glyph' }, (m) => { emptyName = need(m.host, 'icon').childElementCount; });
    check(drawn > 0, 'icon="triangle-alert" drew no glyph');
    check(emptyName === 0, 'an unknown icon name drew a glyph the registry does not carry');
  },

  // {"when":"message is set","observe":"the body element's text equals message and is announced by the live region"}
  'error-state:2:prop:message': async (_c, env) => {
    const message = 'The report could not be loaded. The request timed out.';
    await withFrame(env, { message }, (m) => {
      const body = need(m.host, 'body');
      check(body.textContent === message, `the body text is "${body.textContent}", not the message`);
      // The declared live region is the alert, and it is named BY the body -- so the message is what it announces.
      const root = rootOf(m.host);
      check(root.getAttribute('role') === 'alert', 'the message is not announced by a live region: the root is not an alert');
      const labelledby = root.getAttribute('aria-labelledby');
      check(labelledby, 'the alert is not named by its message');
      check(m.host.ownerDocument.getElementById(labelledby as string) === body, 'the alert name is not the body that carries the message');
    });
  },

  // {"when":"retryPart is set","observe":"the retry control carries that data-part instead of `trigger`, so a composite whose own contract names its region's retry -- lineage-graph calls it `retry` -- composes this frame and keeps ONE control, under the name it declares"}
  'error-state:2:prop:retryPart': async (_c, env) => {
    await withFrame(env, { ...env.args, retryPart: 'retry' }, (m) => {
      const retry = m.host.querySelectorAll('[data-part="retry"]');
      check(retry.length === 1, `retryPart="retry" left ${retry.length} retry controls, not one`);
      check((retry[0] as Element).tagName.toLowerCase() === 'button', 'the renamed retry control is not a button');
      check(m.host.querySelector('[data-part="trigger"]') === null, 'the renamed retry control still carries `trigger` as well as `retry`');
      // ONE control, under the name it declares: the frame still holds a single retry button.
      const controls = m.host.querySelectorAll('button');
      check(controls.length === 1, `the frame holds ${controls.length} controls, not the ONE the composite declares`);
    });
  },

  // {"when":"onRetry is set","observe":"the trigger part is shown and its activation calls onRetry; with no handler the trigger stays hidden, so no dead retry control is operable"}
  'error-state:2:prop:onRetry': async (_c, env) => {
    let calls = 0;
    await withFrame(env, { icon: 'triangle-alert', message: 'x', onRetry: () => { calls += 1; } }, (m) => {
      const trigger = need(m.host, 'trigger') as HTMLButtonElement;
      check(!trigger.hidden, 'the trigger is hidden while onRetry is set');
      click(trigger);
      check(calls === 1, `activating the trigger called onRetry ${calls} times`);
    });
    // With no handler the trigger stays hidden: a trigger with nothing to run is not operable.
    await withFrame(env, { icon: 'triangle-alert', message: 'x' }, (m) => {
      const trigger = need(m.host, 'trigger') as HTMLButtonElement;
      check(trigger.hidden, 'the trigger is shown while no handler exists -- a dead retry control is operable');
      check(trigger.hasAttribute('hidden'), 'the unhandled trigger does not carry the hidden attribute');
    });
  },

  // {"via":"retry","on":"trigger"}
  'error-state:2:event:onRetry': async (_c, env) => {
    let calls = 0;
    let payload: unknown[] | null = null;
    await withFrame(env, { icon: 'triangle-alert', message: 'x', onRetry: (...args: unknown[]) => { calls += 1; payload = args; } }, (m) => {
      click(need(m.host, 'trigger'));
      check(calls === 1, `activating the trigger fired onRetry ${calls} times`);
      check(Array.isArray(payload) && payload.length === 0, 'onRetry was not called with the declared `void` payload');
    });
  },

  // {"element":"svg","multiplicity":"one"}
  'error-state:2:part:icon': async (_c, env) => {
    await withFrame(env, env.args, (m) => {
      const icons = m.host.querySelectorAll('[data-part="icon"]');
      check(icons.length === 1, `the frame carries ${icons.length} icon parts, not one`);
      check((icons[0] as Element).tagName.toLowerCase() === 'svg', 'the icon part is not an svg');
    });
  },

  // {"element":"p","multiplicity":"one"}
  'error-state:2:part:body': async (_c, env) => {
    await withFrame(env, env.args, (m) => {
      const bodies = m.host.querySelectorAll('[data-part="body"]');
      check(bodies.length === 1, `the frame carries ${bodies.length} body parts, not one`);
      check((bodies[0] as Element).tagName.toLowerCase() === 'p', 'the body part is not a p');
    });
  },

  // {"element":"button","multiplicity":"one"}
  'error-state:2:part:trigger': async (_c, env) => {
    await withFrame(env, env.args, (m) => {
      const triggers = m.host.querySelectorAll('[data-part="trigger"]');
      check(triggers.length === 1, `the frame carries ${triggers.length} trigger parts, not one`);
      check((triggers[0] as Element).tagName.toLowerCase() === 'button', 'the trigger part is not a button');
    });
  },

  // null
  'error-state:2:state:error': async (_c, env) => {
    await withFrame(env, env.args, (m) => {
      check(statesOf(rootOf(m.host)).has('error'), 'the root does not carry the error state');
    });
  },

  // "alert"
  'error-state:2:a11y:role': async (_c, env) => {
    await withFrame(env, env.args, (m) => {
      check(rootOf(m.host).getAttribute('role') === 'alert', 'the root is not an alert region');
    });
  },

  // "re-runs the failed request"
  'error-state:2:keyboard:Enter': async (_c, env) => {
    let calls = 0;
    const user = userEvent.setup();
    await withFrame(env, { icon: 'triangle-alert', message: 'x', onRetry: () => { calls += 1; } }, async (m) => {
      const trigger = need(m.host, 'trigger') as HTMLButtonElement;
      trigger.focus();
      await user.keyboard('{Enter}');
      check(calls === 1, `Enter re-ran the request ${calls} times`);
    });
  },

  // "re-runs the failed request"
  'error-state:2:keyboard:Space': async (_c, env) => {
    let calls = 0;
    const user = userEvent.setup();
    await withFrame(env, { icon: 'triangle-alert', message: 'x', onRetry: () => { calls += 1; } }, async (m) => {
      const trigger = need(m.host, 'trigger') as HTMLButtonElement;
      trigger.focus();
      await user.keyboard(' ');
      check(calls === 1, `Space re-ran the request ${calls} times`);
    });
  },

  // "no motion"
  'error-state:2:motion:reducedMotion': async (_c, env) => {
    // Motion the frame keeps under reduced motion must be GUARDED (`motion-safe:`) or the pack's own
    // ambient `ds-*` layer; an unprefixed Tailwind motion utility on a node this component authors is
    // motion that runs whatever the preference says.
    const MOTION = /^(animate-|transition$|transition-|scale-|translate-|rotate-)/;
    await withFrame(env, env.args, (m) => {
      const own = [rootOf(m.host), need(m.host, 'body')];
      const bare = own.flatMap((el) => [...el.classList]).filter((t) => !t.includes(':') && MOTION.test(t));
      check(bare.length === 0, `unguarded motion utility under reduced motion: ${bare.join(', ')}`);
    });
  },

  // {"minW":44,"minH":44}
  'error-state:2:target:min': async (_c, env) => {
    await withFrame(env, env.args, (m) => {
      const trigger = need(m.host, 'trigger');
      // The retry target is the library's own primary button: its height is the token-backed 44px floor
      // and it fills the column on the phone.
      check(hasToken(trigger, (t) => /^min-h-\[/.test(t)), 'the retry control does not declare the min-height floor the 44px target reads');
      check(hasToken(trigger, (t) => t === 'w-full'), 'the retry control does not fill its column at the narrow frame');
      const box = trigger.getBoundingClientRect();
      if (box.width > 0 || box.height > 0) {
        check(box.height >= 44 - 1, `the retry height ${box.height} is under the declared 44px floor`);
        check(box.width >= 44 - 1, `the retry width ${box.width} is under the declared 44px floor`);
      }
    });
  },

  // null
  'error-state:3:extra-props:ErrorState': async (_c, env) => {
    // The contract's props are icon/message/retryPart/onRetry. None may reach the DOM as an attribute, and
    // no `data-*` hook beyond the three the frame declares may appear on the root.
    const HOOKS = ['data-ui', 'data-part', 'data-state'];
    const PROPS = ['icon', 'message', 'onretry', 'retrypart'];
    await withFrame(env, { ...env.args, retryPart: 'retry' }, (m) => {
      const root = rootOf(m.host);
      const names = [...root.attributes].map((a) => a.name);
      const extraHooks = names.filter((n) => n.startsWith('data-') && !HOOKS.includes(n));
      check(extraHooks.length === 0, `undeclared data hooks on the root: ${extraHooks.join(', ')}`);
      for (const el of [root, need(m.host, 'body'), need(m.host, 'retry'), need(m.host, 'icon')]) {
        const leaked = [...el.attributes].map((a) => a.name.toLowerCase()).filter((n) => PROPS.includes(n));
        check(leaked.length === 0, `a declared prop leaked onto the DOM as an attribute: ${leaked.join(', ')}`);
      }
    });
  },

  // null
  'error-state:3:extra-events:ErrorState': async (_c, env) => {
    // The contract declares ONE event, onRetry, bound at the trigger alone. Driving the frame may invoke
    // no other event.
    const fired: string[] = [];
    const spy = (name: string) => () => { fired.push(name); };
    await withFrame(env, {
      icon: 'triangle-alert', message: 'x',
      onRetry: spy('onRetry'),
      onChange: spy('onChange'), onOpenChange: spy('onOpenChange'),
      onToggle: spy('onToggle'), onSelect: spy('onSelect'), onValueChange: spy('onValueChange'),
    }, (m) => {
      rootOf(m.host).click();
      check(fired.length === 0, `a click on the root reached an event the contract does not declare (fired: ${fired.join(', ')})`);
      click(need(m.host, 'trigger'));
      check(fired.includes('onRetry'), 'the declared event onRetry did not fire from the trigger');
      check(fired.every((f) => f === 'onRetry'), `driving the frame invoked an undeclared event (fired: ${fired.join(', ')})`);
    });
  },

  // null
  'error-state:3:extra-keys:ErrorState': async (_c, env) => {
    // The contract declares no keys; activation is carried by the trigger's native button, never by a
    // keydown the root handles.
    let calls = 0;
    const user = userEvent.setup();
    await withFrame(env, { icon: 'triangle-alert', message: 'x', onRetry: () => { calls += 1; } }, async (m) => {
      rootOf(m.host).dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
      check(calls === 0, 'a keydown on the root reached onRetry -- a key the contract does not declare');
      const trigger = need(m.host, 'trigger') as HTMLButtonElement;
      trigger.focus();
      await user.keyboard('{Enter}');
      check(calls === 1, 'the trigger did not carry the one declared activation');
    });
  },

  // {"kind":"glyph","a":"icon"}
  'error-state:geometry:glyph:icon': async (_c, env) => {
    // The icon slot IS the glyph box: it holds one svg mark sized to the slot, so the mark cannot overflow.
    await withFrame(env, env.args, (m) => {
      const slot = need(m.host, 'icon');
      check(slot.tagName.toLowerCase() === 'svg', 'the icon slot is not an svg glyph root');
      const mark = slot.querySelector('svg');
      check(mark, 'the icon slot drew no glyph');
      check(mark!.getAttribute('width') === '100%' && mark!.getAttribute('height') === '100%', 'the glyph is not sized to its slot');
      const sb = slot.getBoundingClientRect();
      const gb = mark!.getBoundingClientRect();
      check(Math.abs(gb.width - sb.width) <= 1, `the glyph width ${gb.width} must equal its slot width ${sb.width}`);
      check(Math.abs(gb.height - sb.height) <= 1, `the glyph height ${gb.height} must equal its slot height ${sb.height}`);
    });
  },

  // {"kind":"scroll","a":"body"}
  'error-state:geometry:scroll:body': async (_c, env) => {
    // The body is the frame's scroll carrier: its text wraps rather than clipping, so a long token moves
    // to its own line and nothing is truncated out of the box it was given.
    const CLIP = ['truncate', 'overflow-hidden', 'overflow-clip', 'whitespace-nowrap'];
    await withFrame(env, env.args, (m) => {
      const body = need(m.host, 'body');
      const clipping = [...body.classList].filter((t) => CLIP.includes(t));
      check(clipping.length === 0, `the body clips its content: ${clipping.join(', ')}`);
      check(body.getAttribute('data-text') === 'wrap', 'the body does not declare that its text wraps');
      check(body.scrollHeight - body.clientHeight <= 1, 'the body scrolls inside its own box');
    });
  },

  // {"kind":"containing-block","a":"root"}
  'error-state:geometry:containing-block': async (_c, env) => {
    // The root is the containing block of the frame: it is in normal flow (never pinned out of it) and the
    // frame it anchors resolves inside it, never off-canvas.
    const PINNED = ['absolute', 'fixed'];
    await withFrame(env, env.args, (m) => {
      const root = rootOf(m.host);
      const pinned = [...root.classList].filter((t) => PINNED.includes(t));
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
