// Steps for list-item: one per prose fact. Each step asserts the fact its own case states, against the
// SHIPPED frame (list-item/ListItem.tsx). Geometry facts are read off the frame's declared carriers -- jsdom
// lays nothing out, so a pixel band has nothing to sit in and the carrier is the reading.
import { act } from 'react';
import { userEvent } from '@testing-library/user-event';
import { type Step, type Mounted, type Env } from '../runtime';

/** Fail with the case's own words, never a bare throw. */
const check = (ok: unknown, msg: string): void => { if (!ok) throw new Error(msg); };

/** A part by name, or a throw naming the part that is not in the frame. */
const need = (host: HTMLElement, part: string): HTMLElement => {
  const el = host.querySelector(`[data-part="${part}"]`);
  check(el, `the ${part} part is not in the frame`);
  return el as HTMLElement;
};

const rootOf = (host: HTMLElement): HTMLElement => need(host, 'root');
const hasState = (el: Element, s: string): boolean =>
  (el.getAttribute('data-state') ?? '').split(/\s+/).filter(Boolean).includes(s);

/** Mount one set of args, run the body, always unmount. */
const withFrame = async (env: Env, args: Record<string, unknown>, body: (m: Mounted) => Promise<void> | void): Promise<void> => {
  const m = await env.mount(args);
  try { await body(m); } finally { await m.unmount(); }
};

export const steps: Record<string, Step> = {
  // {"when":"avatar is set","observe":"the icon part renders that avatar image"}
  'list-item:2:prop:avatar': async (_c, env) => {
    const avatar = 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg"></svg>';
    await withFrame(env, { ...env.args, avatar }, (m) => {
      const icon = need(m.host, 'icon') as HTMLImageElement;
      check(icon.tagName.toLowerCase() === 'img', 'the icon part is not an img');
      check(icon.getAttribute('src') === avatar, 'the icon part does not render that avatar image');
      check(!icon.hidden, 'the avatar is set, so the icon part shows');
    });
  },

  // {"when":"title is set","observe":"the label element's text equals title"}
  'list-item:2:prop:title': async (_c, env) => {
    const title = 'Ada Lovelace';
    await withFrame(env, { ...env.args, title }, (m) => {
      check(need(m.host, 'label').textContent === title, "the label element's text does not equal title");
    });
  },

  // {"when":"subtitle is set","observe":"the caption element's text equals subtitle"}
  'list-item:2:prop:subtitle': async (_c, env) => {
    const subtitle = 'Engineering · London';
    await withFrame(env, { ...env.args, subtitle }, (m) => {
      check(need(m.host, 'caption').textContent === subtitle, "the caption element's text does not equal subtitle");
    });
  },

  // {"when":"action is set","observe":"the trigger part renders and its activation calls action"}
  'list-item:2:prop:action': async (_c, env) => {
    let calls = 0;
    await withFrame(env, { ...env.args, action: () => { calls += 1; } }, (m) => {
      const trigger = need(m.host, 'trigger') as HTMLButtonElement;
      check(trigger.tagName.toLowerCase() === 'button', 'the trigger part is not a button');
      check(!trigger.hidden, 'the trigger is hidden while action is set');
      trigger.click();
      check(calls === 1, `activating the trigger called action ${calls} times`);
    });
  },

  // {"when":"selected=true","observe":"the root carries data-state=selected and paints the selected surface"}
  'list-item:2:prop:selected': async (_c, env) => {
    await withFrame(env, { ...env.args, selected: true }, (m) => {
      const root = rootOf(m.host);
      check(hasState(root, 'selected'), 'the root does not carry data-state=selected');
      check(root.className.includes('data-[state=selected]:bg-surface-selected'), 'the root does not paint the selected surface');
    });
  },

  // {"when":"active=true","observe":"the root carries data-state=active and paints the pressed surface; a real press drives it too"}
  'list-item:2:prop:active': async (_c, env) => {
    await withFrame(env, { ...env.args, active: true }, (m) => {
      const root = rootOf(m.host);
      check(hasState(root, 'active'), 'the root does not carry data-state=active');
      check(root.className.includes('data-[state=active]:bg-surface-hover'), 'the root does not paint the pressed surface');
    });
    // A real press drives the state too: pointerdown on the row sets it while the caller's `active` is unset.
    await withFrame(env, { ...env.args }, async (m) => {
      const root = rootOf(m.host);
      await act(async () => { root.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); });
      check(hasState(root, 'active'), 'a real press did not drive the active state');
    });
  },

  // {"when":"disabled=true","observe":"the row is not focusable, its control takes no activation, the disabled tokens paint and aria-disabled mirrors it"}
  'list-item:2:prop:disabled': async (_c, env) => {
    let rowCalls = 0;
    let actionCalls = 0;
    await withFrame(env, { ...env.args, disabled: true, onActivate: () => { rowCalls += 1; }, action: () => { actionCalls += 1; } }, (m) => {
      const root = rootOf(m.host);
      const trigger = need(m.host, 'trigger') as HTMLButtonElement;
      check(root.tabIndex === -1, 'a disabled row is still focusable');
      check(root.getAttribute('aria-disabled') === 'true', 'aria-disabled does not mirror the disabled state');
      check(root.className.includes('aria-disabled:opacity-[var(--opacity-disabled)]'), 'the disabled tokens do not paint');
      root.click();
      trigger.click();
      check(rowCalls === 0 && actionCalls === 0, 'a disabled row routed an activation');
    });
  },

  // {"via":"activate","on":"root"}
  'list-item:2:event:onActivate': async (_c, env) => {
    let calls = 0;
    await withFrame(env, { ...env.args, onActivate: () => { calls += 1; } }, (m) => {
      need(m.host, 'label').click();
      check(calls === 1, `activating the root called onActivate ${calls} times`);
    });
  },

  // {"element":"img","multiplicity":"one"}
  'list-item:2:part:icon': async (_c, env) => {
    await withFrame(env, env.args, (m) => {
      const found = m.host.querySelectorAll('[data-part="icon"]');
      check(found.length === 1, `the frame carries ${found.length} icon parts, not one`);
      check(found[0].tagName.toLowerCase() === 'img', 'the icon part is not an img');
    });
  },

  // {"element":"span","multiplicity":"one"}
  'list-item:2:part:label': async (_c, env) => {
    await withFrame(env, env.args, (m) => {
      const found = m.host.querySelectorAll('[data-part="label"]');
      check(found.length === 1, `the frame carries ${found.length} label parts, not one`);
      check(found[0].tagName.toLowerCase() === 'span', 'the label part is not a span');
    });
  },

  // {"element":"span","multiplicity":"one"}
  'list-item:2:part:caption': async (_c, env) => {
    await withFrame(env, env.args, (m) => {
      const found = m.host.querySelectorAll('[data-part="caption"]');
      check(found.length === 1, `the frame carries ${found.length} caption parts, not one`);
      check(found[0].tagName.toLowerCase() === 'span', 'the caption part is not a span');
    });
  },

  // {"element":"span","multiplicity":"one"}
  'list-item:2:part:check': async (_c, env) => {
    await withFrame(env, env.args, (m) => {
      const found = m.host.querySelectorAll('[data-part="check"]');
      check(found.length === 1, `the frame carries ${found.length} check parts, not one`);
      check(found[0].tagName.toLowerCase() === 'span', 'the check part is not a span');
    });
  },

  // {"element":"button","multiplicity":"one"}
  'list-item:2:part:trigger': async (_c, env) => {
    await withFrame(env, env.args, (m) => {
      const found = m.host.querySelectorAll('[data-part="trigger"]');
      check(found.length === 1, `the frame carries ${found.length} trigger parts, not one`);
      check(found[0].tagName.toLowerCase() === 'button', 'the trigger part is not a button');
    });
  },

  // null
  'list-item:2:state:selected': async (_c, env) => {
    await withFrame(env, { ...env.args, selected: true }, (m) => {
      const root = rootOf(m.host);
      check(hasState(root, 'selected'), 'the selected state is not reachable on the root');
      check(root.getAttribute('aria-current') === 'true', 'the selected state is not exposed to assistive tech');
      check(!need(m.host, 'check').hidden, 'the selected state shows no perceivable form');
      check(root.className.includes('bg-surface-selected'), 'the selected state paints no selected surface');
    });
  },

  // null
  'list-item:2:state:active': async (_c, env) => {
    await withFrame(env, { ...env.args, active: true }, (m) => {
      const root = rootOf(m.host);
      check(hasState(root, 'active'), 'the active state is not reachable on the root');
      check(root.className.includes('bg-surface-hover'), 'the active state paints no pressed surface');
    });
  },

  // null
  'list-item:2:state:disabled': async (_c, env) => {
    await withFrame(env, { ...env.args, disabled: true }, (m) => {
      const root = rootOf(m.host);
      check(hasState(root, 'disabled'), 'the disabled state is not reachable on the root');
      check(root.getAttribute('aria-disabled') === 'true', 'the disabled state is not announced');
      check(root.className.includes('opacity-disabled'), 'the disabled state paints no disabled form');
    });
  },

  // "listitem"
  'list-item:2:a11y:role': async (_c, env) => {
    // The declared role is `listitem`, and the shipped frame reaches it through the NATIVE <li>: the row is
    // a real list item, so its implicit role is listitem -- no explicit role attribute, which would demand a
    // `list` parent and fail axe `aria-required-parent` for a composed row (ListItem.tsx:98).
    await withFrame(env, env.args, (m) => {
      check(rootOf(m.host).tagName.toLowerCase() === 'li', 'the root is not a native list item (implicit role listitem)');
    });
  },

  // "activates the row while the row itself is focused (the trailing button activates its own action)"
  'list-item:2:keyboard:Enter': async (_c, env) => {
    let rowCalls = 0;
    let actionCalls = 0;
    const user = userEvent.setup();
    await withFrame(env, { ...env.args, onActivate: () => { rowCalls += 1; }, action: () => { actionCalls += 1; } }, async (m) => {
      const root = rootOf(m.host);
      const trigger = need(m.host, 'trigger') as HTMLButtonElement;
      root.focus();
      await user.keyboard('{Enter}');
      check(rowCalls === 1, `Enter on the focused row activated it ${rowCalls} times`);
      check(actionCalls === 0, 'Enter on the row also reached the trailing action');
      trigger.focus();
      await user.keyboard('{Enter}');
      check(actionCalls === 1, `Enter on the trailing button activated its own action ${actionCalls} times`);
      check(rowCalls === 1, 'Enter on the trailing button also activated the row');
    });
  },

  // "activates the row while the row itself is focused (the trailing button activates its own action)"
  'list-item:2:keyboard:Space': async (_c, env) => {
    let rowCalls = 0;
    let actionCalls = 0;
    const user = userEvent.setup();
    await withFrame(env, { ...env.args, onActivate: () => { rowCalls += 1; }, action: () => { actionCalls += 1; } }, async (m) => {
      const root = rootOf(m.host);
      const trigger = need(m.host, 'trigger') as HTMLButtonElement;
      root.focus();
      await user.keyboard(' ');
      check(rowCalls === 1, `Space on the focused row activated it ${rowCalls} times`);
      check(actionCalls === 0, 'Space on the row also reached the trailing action');
      trigger.focus();
      await user.keyboard(' ');
      check(actionCalls === 1, `Space on the trailing button activated its own action ${actionCalls} times`);
      check(rowCalls === 1, 'Space on the trailing button also activated the row');
    });
  },

  // "no motion"
  'list-item:2:motion:reducedMotion': async (_c, env) => {
    // Motion the frame keeps under reduced motion must be GUARDED (`motion-safe:`) or the pack's own ambient
    // `ds-*` layer; an unprefixed Tailwind motion utility on a node this component authors is motion that
    // runs whatever the preference says.
    const MOTION = /^(animate-|transition$|transition-|scale-|translate-|rotate-)/;
    await withFrame(env, env.args, (m) => {
      const own = ['root', 'icon', 'label', 'caption', 'check', 'trigger'].map((p) => need(m.host, p));
      const bare = own.flatMap((el) => [...el.classList]).filter((t) => !t.includes(':') && MOTION.test(t));
      check(bare.length === 0, `unguarded motion utility under reduced motion: ${bare.join(', ')}`);
    });
  },

  // {"minW":44,"minH":44}
  'list-item:2:target:min': async (_c, env) => {
    // 44px is the pack's --component-field-height token (tokens.css:173), and both axes bind it: the row's
    // min-height and the trailing action's box. Stated here, never re-read from a stylesheet.
    await withFrame(env, env.args, (m) => {
      const root = rootOf(m.host);
      const trigger = need(m.host, 'trigger');
      check(root.className.includes('min-h-[var(--component-field-height)]'), 'the row does not bind the 44px field-height floor');
      check(trigger.className.includes('size-[var(--component-field-height)]'), 'the trailing action does not bind the 44px floor on both axes');
    });
  },

  // null
  'list-item:3:extra-props:ListItem': async (_c, env) => {
    // The contract's props are avatar/title/subtitle/action/selected/active/disabled/onActivate. None may
    // reach the DOM as an attribute, and no `data-*` hook beyond the declared three may appear on the root.
    const HOOKS = ['data-ui', 'data-part', 'data-state'];
    const PROPS = ['avatar', 'title', 'subtitle', 'action', 'selected', 'active', 'disabled', 'onactivate'];
    await withFrame(env, env.args, (m) => {
      const names = [...rootOf(m.host).attributes].map((a) => a.name);
      const extraHooks = names.filter((n) => n.startsWith('data-') && !HOOKS.includes(n));
      const leaked = names.filter((n) => PROPS.includes(n.toLowerCase()));
      check(extraHooks.length === 0 && leaked.length === 0, `undeclared prop surface on the root: ${[...extraHooks, ...leaked].join(', ')}`);
    });
  },

  // null
  'list-item:3:extra-events:ListItem': async (_c, env) => {
    // The only declared event is `onActivate` on the root: activating the row fires it and nothing else.
    let rowCalls = 0;
    let actionCalls = 0;
    await withFrame(env, { ...env.args, onActivate: () => { rowCalls += 1; }, action: () => { actionCalls += 1; } }, (m) => {
      rootOf(m.host).click();
      check(rowCalls === 1, `activating the row fired onActivate ${rowCalls} times`);
      check(actionCalls === 0, 'activating the row also fired a callback the contract does not declare on it');
    });
  },

  // null
  'list-item:3:extra-keys:ListItem': async (_c, env) => {
    // The entry declares no persistence keys: a driven frame writes nothing to storage.
    const written: string[] = [];
    const proto = Storage.prototype as unknown as { setItem: (k: string, v: string) => void };
    const orig = proto.setItem;
    proto.setItem = function (this: Storage, key: string, value: string) { written.push(key); return orig.call(this, key, value); };
    try {
      const user = userEvent.setup();
      await withFrame(env, env.args, async (m) => {
        const root = rootOf(m.host);
        root.click();
        root.focus();
        await user.keyboard('{Enter}');
      });
    } finally { proto.setItem = orig; }
    check(written.length === 0, `the frame wrote storage keys the contract does not declare: ${written.join(', ')}`);
  },

  // {"kind":"containing-block","a":"root"}
  'list-item:geometry:containing-block': async (_c, env) => {
    // An in-flow root needs no containing block; only a pinned one resolves against a parent that must have
    // extent. This row is in normal flow, so the pair holds by not being pinned.
    await withFrame(env, env.args, (m) => {
      const root = rootOf(m.host);
      const position = getComputedStyle(root).position || 'static';
      if (position !== 'fixed' && position !== 'absolute') return;
      const box = root.parentElement?.getBoundingClientRect();
      check((box?.width ?? 0) * (box?.height ?? 0) > 0, 'the pinned root resolves against a containing block with no extent');
    });
  },
};
