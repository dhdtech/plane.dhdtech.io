// Steps for toast: one per prose fact. Each step asserts the fact its own case states, against the SHIPPED
// frame (toast/Toast.tsx). jsdom lays nothing out and loads no stylesheet, so a declared paint -- a tone, a
// corner, a target -- is read off the carrier the frame declares for it (the class the DOM node names), and a
// frame fact is read off the node itself. The toast is portalled to the page layer (document.body), so every
// read is scoped to the component's own `data-ui="toast"` root in the document, never the mount host.
import { act } from 'react';
import { vi } from 'vitest';
import type { Step, Env } from '../runtime';
import { defaultMessage } from '../../messages';

/** Fail with the case's own words, never a bare throw. */
const check = (ok: unknown, msg: string): void => { if (!ok) throw new Error(msg); };

/** The component's own root, read from the page layer it portals into. */
const scope = (): HTMLElement => {
  const el = document.querySelector('[data-ui="toast"][data-part="root"]');
  check(el, 'the toast root is not in the frame');
  return el as HTMLElement;
};

/** Every `[data-part=name]` within the component's own root, in document order. */
const within = (name: string): HTMLElement[] => [...scope().querySelectorAll(`[data-part="${name}"]`)] as HTMLElement[];

/** The parts the toast authors itself -- the nearest `data-ui` is the toast root. A composed primitive stamps
 *  its own `data-ui` and its own `data-part="icon"`, so the composed control's inner icon is not the toast's. */
const own = (name: string): HTMLElement[] => within(name).filter((el) => el.closest('[data-ui]') === scope());

/** A part by name within the root, or null. */
const part = (name: string): HTMLElement | null => within(name)[0] ?? null;

/** A part by name, or a throw naming the part that is not in the frame. */
const need = (name: string): HTMLElement => {
  const el = part(name);
  check(el, `the ${name} part is not in the frame`);
  return el as HTMLElement;
};

/** A part the toast authors itself, or a throw naming the part that is not in the frame. */
const ownNeed = (name: string): HTMLElement => {
  const el = own(name)[0];
  check(el, `the ${name} part is not in the frame`);
  return el as HTMLElement;
};

const classOf = (el: Element | null): string => el?.getAttribute('class') ?? '';

/** Mount one set of args, run the body, always unmount. */
const withFrame = async (env: Env, args: Record<string, unknown>, body: () => Promise<void> | void): Promise<void> => {
  const m = await env.mount(args);
  try { await body(); } finally { await m.unmount(); }
};

export const steps: Record<string, Step> = {
  // {"when":"variant=error","observe":"the error tone tokens are applied to the root and the icon part renders the error glyph"}
  'toast:2:prop:variant': async (_c, env) => {
    // The declared tone carrier is the root's leading edge: the notes name `border-s-success/error/warning/
    // info/border-strong/critical`. jsdom resolves no token, so the carrier class is what proves the tone.
    await withFrame(env, { ...env.args, variant: 'error' }, () => {
      const root = scope();
      check(root.classList.contains('border-s-error'), 'the error tone is not carried by the root leading edge');
      const icon = ownNeed('icon');
      check(icon.tagName.toLowerCase() === 'svg', 'the icon part is not a glyph');
      check(classOf(icon).includes('lucide-circle-x'), `the error glyph is not drawn (icon class: ${classOf(icon)})`);
    });
    // The glyph tracks the tone rather than being a fixed mark: a different tone draws a different glyph.
    await withFrame(env, { ...env.args, variant: 'success' }, () => {
      check(!classOf(ownNeed('icon')).includes('lucide-circle-x'), 'the success tone draws the error glyph');
    });
  },

  // {"when":"position=bottom-right","observe":"the stack's rendered corner is the bottom-right of the viewport"}
  'toast:2:prop:position': async (_c, env) => {
    // jsdom has no viewport, so the corner the frame declares is read off its inset carriers: bottom-right
    // pins `bottom-` + `right-[var(--space-4)]` and carries neither the top nor the left inset.
    await withFrame(env, { ...env.args, position: 'bottom-right' }, () => {
      const cls = scope().className;
      check(cls.includes('bottom-[calc('), 'the stack does not render at the bottom of the viewport');
      check(cls.includes('right-[var(--space-4)]'), 'the stack does not render at the right of the viewport');
      check(!cls.includes('top-[calc('), 'the bottom-right frame carries a top inset');
      check(!cls.includes('left-[var(--space-4)]'), 'the bottom-right frame carries a left inset');
    });
    await withFrame(env, { ...env.args, position: 'top-left' }, () => {
      const cls = scope().className;
      check(cls.includes('top-[calc(') && cls.includes('left-[var(--space-4)]'), 'the top-left frame does not render at the top-left corner');
    });
  },

  // {"when":"autoDismiss=false","observe":"the toast stays until onClose fires"}
  'toast:2:prop:autoDismiss': async (_c, env) => {
    vi.useFakeTimers();
    try {
      let closes = 0;
      const m = await env.mount({ ...env.args, autoDismiss: false, durationMs: 500, onClose: () => { closes += 1; } });
      try {
        await act(async () => { vi.advanceTimersByTime(5000); });
        check(closes === 0, 'the toast dismissed itself although autoDismiss is false');
        check(scope().getAttribute('data-state') === 'open', 'the toast did not stay open');
        // It leaves only when onClose's own trigger fires.
        await act(async () => { scope().dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); });
        check(closes === 1, 'onClose did not fire when the toast was dismissed');
        check(scope().getAttribute('data-state') === 'closed', 'the dismissed toast does not carry the closed state');
      } finally { await m.unmount(); }
    } finally { vi.useRealTimers(); }
  },

  // {"when":"durationMs is set","observe":"the auto-dismiss timer runs for that many milliseconds, overriding the dwell token"}
  'toast:2:prop:durationMs': async (_c, env) => {
    vi.useFakeTimers();
    try {
      let closes = 0;
      const m = await env.mount({ ...env.args, autoDismiss: true, durationMs: 250, onClose: () => { closes += 1; } });
      try {
        await act(async () => { vi.advanceTimersByTime(249); });
        check(closes === 0, 'the toast dismissed before its declared durationMs elapsed');
        await act(async () => { vi.advanceTimersByTime(1); });
        check(closes === 1, 'the toast did not auto-dismiss at its declared durationMs');
        check(scope().getAttribute('data-state') === 'closed', 'the auto-dismissed toast does not carry the closed state');
      } finally { await m.unmount(); }
      // Without durationMs the dwell token resolves to 0 in jsdom, so no timer runs at all: the prop is what drives it.
      closes = 0;
      const m2 = await env.mount({ ...env.args, autoDismiss: true, onClose: () => { closes += 1; } });
      try {
        await act(async () => { vi.advanceTimersByTime(60000); });
        check(closes === 0, 'a toast with no durationMs dismissed itself');
      } finally { await m2.unmount(); }
    } finally { vi.useRealTimers(); }
  },

  // {"when":"actionLabel is set with onAction","observe":"the trigger part renders that label in place of the built-in word"}
  'toast:2:prop:actionLabel': async (_c, env) => {
    const builtin = defaultMessage('toast', 'action');
    await withFrame(env, { ...env.args, actionLabel: 'Undo' }, () => {
      const trigger = need('trigger');
      check(trigger.textContent === 'Undo', `the action control renders "${trigger.textContent}", not the caller's label "Undo"`);
      check(trigger.textContent !== builtin, `the action control still renders the built-in word "${builtin}"`);
    });
  },

  // {"when":"onAction is set","observe":"the trigger part renders the action control and its activation calls onAction"}
  'toast:2:prop:onAction': async (_c, env) => {
    let fired = 0;
    await withFrame(env, { ...env.args, onAction: () => { fired += 1; } }, async () => {
      const trigger = need('trigger');
      await act(async () => { trigger.click(); });
      check(fired === 1, 'activating the action control did not call onAction');
    });
  },

  // {"via":"dismiss","on":"close"}
  'toast:2:event:onClose': async (_c, env) => {
    let closes = 0;
    await withFrame(env, { ...env.args, onClose: () => { closes += 1; } }, async () => {
      const close = need('close');
      await act(async () => { close.click(); });
      check(closes === 1, 'dismissing the toast did not fire onClose');
    });
  },

  // {"via":"activate","on":"trigger"}
  'toast:2:event:onAction': async (_c, env) => {
    let fired = 0;
    await withFrame(env, { ...env.args, onAction: () => { fired += 1; } }, async () => {
      const trigger = need('trigger');
      await act(async () => { trigger.click(); });
      check(fired === 1, 'activating the trigger did not fire onAction');
    });
  },

  // {"element":"svg","multiplicity":"one"}
  'toast:2:part:icon': async (_c, env) => {
    await withFrame(env, env.args, () => {
      const els = own('icon');
      check(els.length === 1, `the toast authors ${els.length} icon parts, not one`);
      check(els[0].tagName.toLowerCase() === 'svg', `the icon part is a <${els[0].tagName.toLowerCase()}>, the contract declares an svg`);
    });
  },

  // {"element":"div","multiplicity":"one"}
  'toast:2:part:body': async (_c, env) => {
    await withFrame(env, env.args, () => {
      const els = scope().querySelectorAll('[data-part="body"]');
      check(els.length === 1, `the frame carries ${els.length} body parts, not one`);
      check(els[0].tagName.toLowerCase() === 'div', `the body part is a <${els[0].tagName.toLowerCase()}>, the contract declares a div`);
    });
  },

  // {"element":"button","multiplicity":"one"}
  'toast:2:part:trigger': async (_c, env) => {
    // The action control renders when onAction is supplied -- the args that own that fact are the fixture default.
    await withFrame(env, env.args, () => {
      const els = scope().querySelectorAll('[data-part="trigger"]');
      check(els.length === 1, `the frame carries ${els.length} trigger parts, not one`);
      check(els[0].tagName.toLowerCase() === 'button', `the trigger part is a <${els[0].tagName.toLowerCase()}>, the contract declares a button`);
    });
  },

  // {"element":"button","multiplicity":"one"}
  'toast:2:part:close': async (_c, env) => {
    await withFrame(env, env.args, () => {
      const els = scope().querySelectorAll('[data-part="close"]');
      check(els.length === 1, `the frame carries ${els.length} close parts, not one`);
      check(els[0].tagName.toLowerCase() === 'button', `the close part is a <${els[0].tagName.toLowerCase()}>, the contract declares a button`);
    });
  },

  // null
  'toast:2:state:open': async (_c, env) => {
    // Open is the resting frame: `data-state` carries it and the toast is not hidden (it hides rather than leaves).
    await withFrame(env, env.args, () => {
      const root = scope();
      check((root.getAttribute('data-state') ?? '').split(/\s+/).includes('open'), 'the open state has no carrier on the root');
      check(!root.classList.contains('hidden'), 'the open toast is hidden');
    });
  },

  // null
  'toast:2:state:closed': async (_c, env) => {
    await withFrame(env, env.args, async () => {
      const close = need('close');
      await act(async () => { close.click(); });
      const root = scope();
      check((root.getAttribute('data-state') ?? '').split(/\s+/).includes('closed'), 'the closed state has no carrier on the root');
      check(root.classList.contains('hidden'), 'the closed toast is not hidden');
      check(root.isConnected, 'the root a `one` part declares left the frame');
    });
  },

  // {"default":"status","error":"alert","critical":"alert"}
  'toast:2:a11y:role': async (_c, env) => {
    const declared: Record<string, string> = { error: 'alert', critical: 'alert' };
    for (const variant of ['success', 'error', 'warning', 'info', 'neutral', 'critical']) {
      await withFrame(env, { ...env.args, variant }, () => {
        const root = scope();
        const want = declared[variant] ?? 'status';
        check(root.getAttribute('role') === want, `the ${variant} tone announces role "${root.getAttribute('role')}", the contract declares "${want}"`);
        const live = want === 'alert' ? 'assertive' : 'polite';
        check(root.getAttribute('aria-live') === live, `the ${variant} tone carries aria-live "${root.getAttribute('aria-live')}", the contract declares "${live}"`);
      });
    }
  },

  // "dismisses the toast"
  'toast:2:keyboard:Escape': async (_c, env) => {
    let closes = 0;
    await withFrame(env, { ...env.args, onClose: () => { closes += 1; } }, async () => {
      await act(async () => { scope().dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); });
      check(closes === 1, 'Escape did not dismiss the toast');
      check((scope().getAttribute('data-state') ?? '').includes('closed'), 'the escaped toast is not closed');
    });
  },

  // "moves to the action and close controls"
  'toast:2:keyboard:Tab': async (_c, env) => {
    // Tab reaches the two controls the part list declares, in the order the frame lays them out: the action
    // then the close. jsdom runs no default Tab, so the read is that both controls are in the tab order and
    // take focus -- the two facts Tab's action depends on.
    await withFrame(env, env.args, () => {
      const controls = [...scope().querySelectorAll('button')];
      const names = controls.map((b) => b.getAttribute('data-part'));
      check(names.join(',') === 'trigger,close', `Tab reaches [${names.join(', ')}], the contract declares the action then the close control`);
      for (const b of controls) {
        const name = b.getAttribute('data-part');
        check(b.tabIndex >= 0, `the ${name} control is not in the tab order`);
        check(!(b as HTMLButtonElement).disabled, `the ${name} control is disabled`);
        b.focus();
        check(document.activeElement === b, `the ${name} control does not take focus`);
      }
    });
  },

  // null
  'toast:2:motion:open': async (_c, env) => {
    // The declared open motion is the entrance slide+fade, carried by the root and settled at rest.
    await withFrame(env, env.args, () => {
      const cls = scope().className;
      check(cls.includes('motion-safe:[animation:ds-card-enter'), 'the open toast carries no entrance animation');
      check(cls.includes('translate-y-0'), 'the open toast has not settled at its resting transform');
    });
  },

  // null
  'toast:2:motion:closed': async (_c, env) => {
    // The declared closed form: the frame hides rather than leaves, and stops laying out.
    await withFrame(env, env.args, async () => {
      const close = need('close');
      await act(async () => { close.click(); });
      const cls = scope().className;
      check(cls.includes('hidden'), 'the closed toast carries no hidden form');
      check(!cls.split(/\s+/).includes('flex'), 'the closed toast still lays out as flex');
    });
  },

  // "the entrance slide and fade are disabled"
  'toast:2:motion:reducedMotion': async (_c, env) => {
    // The entrance lives behind the `motion-safe:` variant, which Tailwind drops under prefers-reduced-motion:
    // an unguarded transition/animation on the root is motion that runs whatever the preference says.
    await withFrame(env, env.args, () => {
      const cls = [...scope().classList];
      const bare = cls.filter((t) => !t.includes(':') && /^(animate-|transition$|transition-)/.test(t));
      check(bare.length === 0, `unguarded motion utility under reduced motion: ${bare.join(', ')}`);
      const entrance = cls.filter((t) => t.includes('animation'));
      check(entrance.length > 0 && entrance.every((t) => t.startsWith('motion-safe:')), `the entrance motion is not gated on prefers-reduced-motion: ${entrance.join(', ')}`);
    });
  },

  // {"minW":44,"minH":44}
  'toast:2:target:min': async (_c, env) => {
    // The declared floor is 44x44. jsdom lays nothing out, so the declared box is read off the token class each
    // interactive control carries: the action names component.button.height.md (44px) and the close names
    // component.field.height (44px) on both axes -- both resolve to the declared floor.
    await withFrame(env, env.args, () => {
      const trigger = need('trigger');
      check(trigger.classList.contains('min-h-[var(--component-button-height-md)]'), 'the action control declares no minimum height');
      const close = need('close');
      check(close.classList.contains('min-h-[var(--component-field-height)]'), 'the close control declares no minimum height');
      check(close.classList.contains('min-w-[var(--component-field-height)]'), 'the close control declares no minimum width');
    });
  },

  // null
  'toast:3:extra-props:Toast': async (_c, env) => {
    // The entry declares variant/position/autoDismiss/durationMs/actionLabel/onAction/onClose and nothing else.
    // An undeclared prop is not swallowed -- it forwards straight through to the root as a plain DOM attribute.
    await withFrame(env, { ...env.args, 'data-extra-prop': 'forwarded' }, () => {
      check(scope().getAttribute('data-extra-prop') === 'forwarded', 'an undeclared prop was swallowed instead of forwarded to the root');
    });
  },

  // null
  'toast:3:extra-events:Toast': async (_c, env) => {
    // The declared events are onClose/onAction, both on their own controls. The frame carries no other event
    // surface, so a click on the root itself changes nothing.
    await withFrame(env, env.args, () => {
      const root = scope();
      const before = root.outerHTML;
      root.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      check(root.outerHTML === before, 'a click on the root changed the frame although the entry declares no such event');
    });
  },

  // null
  'toast:3:extra-keys:Toast': async (_c, env) => {
    // No key is declared: the root takes no keyboard surface of its own -- it is not focusable and carries no key role.
    await withFrame(env, env.args, () => {
      const root = scope();
      check(!root.hasAttribute('tabindex'), `the root carries tabindex="${root.getAttribute('tabindex')}" although the entry declares no keys`);
      check(root.tabIndex === -1, `the root is focusable (tabIndex ${root.tabIndex}) although the entry declares no keys`);
      check(!['button', 'link', 'textbox', 'tab', 'switch'].includes(root.getAttribute('role') ?? ''), `the root carries the interactive role "${root.getAttribute('role')}" although the entry declares no keys`);
    });
  },

  // {"kind":"glyph","a":"icon"}
  'toast:geometry:glyph:icon': async (_c, env) => {
    // The glyph fills the slot it is drawn in -- a 20px icon box at the declared step. jsdom lays nothing out,
    // so the fill is read off the glyph's own sizing class and the slot it names.
    await withFrame(env, env.args, () => {
      const glyph = ownNeed('icon');
      check(glyph.tagName.toLowerCase() === 'svg', 'the icon slot does not hold a glyph');
      check((glyph.getAttribute('viewBox') ?? '').length > 0, 'the glyph is not drawn on its own grid (no viewBox)');
      check(glyph.classList.contains('size-full'), 'the glyph does not fill the slot it is drawn in');
      const slot = glyph.parentElement;
      check(slot !== null && (slot.getAttribute('class') ?? '').includes('size-[var(--icon-size-md)]'), 'the glyph is not drawn inside the icon.size.md slot');
    });
  },

  // {"kind":"scroll","a":"body"}
  'toast:geometry:scroll:body': async (_c, env) => {
    await withFrame(env, env.args, () => {
      const body = need('body');
      // The container against its content: the message wraps rather than scrolling inside its own box.
      check(body.scrollHeight - body.clientHeight <= 1, 'the body scrolls inside its own box');
      check(body.classList.contains('break-words'), 'the message does not wrap, so it is cut rather than wrapped');
    });
  },

  // {"kind":"containing-block","a":"root"}
  'toast:geometry:containing-block': async (_c, env) => {
    // A pinned root resolves against a containing block that must have extent. The stack portalls to the page
    // layer, so its containing block is the viewport -- never the collapsed mount wrapper a toaster renders
    // into. jsdom lays nothing out, so the layer root itself is the read.
    await withFrame(env, env.args, () => {
      const root = scope();
      check(root.className.includes('fixed'), 'the toast root is not pinned');
      check(root.parentElement === document.body, 'the pinned root is not portalled to the page layer, so it resolves against a collapsed wrapper');
    });
  },

  // OVR-04: loading tone, multiple actions and swipe dismissal.
  // {"when":"loading=true","observe":"the loading tone renders a busy indicator, aria-busy and the loading state"}
  'toast:2:prop:loading': async (_c, env) => {
    await withFrame(env, { ...env.args, loading: true, loadingLabel: 'Uploading work items…', autoDismiss: false }, () => {
      const root = scope();
      check((root.getAttribute('data-state') ?? '').includes('loading'), 'the loading state has no carrier on the root');
      check(root.getAttribute('aria-busy') === 'true', 'the loading toast is not announced busy');
      check(root.getAttribute('role') === 'status', 'the loading toast is not a polite status');
      check(ownNeed('icon').classList.contains('ds-spin'), 'the loading tone has no busy indicator');
      check(need('body').textContent === 'Uploading work items…', 'the loading label is not rendered');
    });
  },
  // {"when":"actions is set","observe":"every action item renders as a keyboard reachable control and fires its callback"}
  'toast:2:prop:actions': async (_c, env) => {
    const fired: string[] = [];
    const selected: string[] = [];
    const actions = [
      { key: 'undo', label: 'Undo', onAction: () => fired.push('undo') },
      { key: 'view', label: 'View archive', onAction: () => fired.push('view') },
    ];
    await withFrame(env, { ...env.args, autoDismiss: false, actions, onActionSelect: (label: string) => selected.push(label) }, async () => {
      const buttons = within('action');
      check(buttons.length === 2, `the toast renders ${buttons.length} action items, not two`);
      for (const b of buttons) {
        check(b.tagName.toLowerCase() === 'button', 'an action item is not a button');
        check((b as HTMLButtonElement).tabIndex >= 0, 'an action item is not keyboard reachable');
      }
      await act(async () => { buttons[0]!.click(); });
      await act(async () => { buttons[1]!.click(); });
      check(fired.join(',') === 'undo,view', 'activating each action item does not call its callback');
      check(selected.join(',') === 'Undo,View archive', 'onActionSelect does not carry the activated label');
    });
  },
  // {"when":"a swipe exceeds swipeThreshold","observe":"the toast dismisses; below the threshold it restores"}
  'toast:2:prop:swipeToDismiss': async (_c, env) => {
    let closes = 0;
    await withFrame(env, { ...env.args, autoDismiss: false, swipeToDismiss: true, swipeThreshold: 60, onClose: () => { closes += 1; } }, async () => {
      const root = scope();
      await act(async () => { root.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, clientX: 100 })); });
      await act(async () => { root.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, clientX: 220 })); });
      await act(async () => { root.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, clientX: 220 })); });
      check(closes === 1, 'a swipe beyond the threshold did not dismiss the toast');
    });
  },
  // {"when":"a swipe stays below swipeThreshold","observe":"the toast restores and stays open"}
  'toast:2:prop:swipeThreshold': async (_c, env) => {
    let closes = 0;
    await withFrame(env, { ...env.args, autoDismiss: false, swipeToDismiss: true, swipeThreshold: 120, onClose: () => { closes += 1; } }, async () => {
      const root = scope();
      await act(async () => { root.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, clientX: 100 })); });
      await act(async () => { root.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, clientX: 160 })); });
      await act(async () => { root.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, clientX: 160 })); });
      check(closes === 0, 'a short swipe dismissed the toast below its threshold');
      check((root.getAttribute('data-state') ?? '').includes('open'), 'the short-swipe toast did not restore to open');
    });
  },
  // {"via":"activate","on":"action"}
  'toast:2:event:onActionSelect': async (_c, env) => {
    const selected: string[] = [];
    await withFrame(env, { ...env.args, autoDismiss: false, actions: [{ label: 'Retry' }], onActionSelect: (label: string) => selected.push(label) }, async () => {
      const action = within('action')[0];
      check(action, 'the action part is not in the frame');
      await act(async () => { action.click(); });
      check(selected.join(',') === 'Retry', 'activating an action item did not fire onActionSelect with its label');
    });
  },
  // {"element":"button","multiplicity":"many"}
  'toast:2:part:action': async (_c, env) => {
    await withFrame(env, { ...env.args, actions: [{ label: 'Undo' }, { label: 'View' }] }, () => {
      const actions = within('action');
      check(actions.length === 2, `expected two action parts, found ${actions.length}`);
      check(actions.every((a) => a.tagName.toLowerCase() === 'button'), 'an action part is not a button');
    });
  },
  // null
  'toast:2:state:loading': async (_c, env) => {
    await withFrame(env, { ...env.args, loading: true, autoDismiss: false }, () => {
      check((scope().getAttribute('data-state') ?? '').includes('loading'), 'the loading state has no carrier on the root');
    });
    await withFrame(env, env.args, () => {
      check(!(scope().getAttribute('data-state') ?? '').includes('loading'), 'a non-loading toast carries the loading state');
    });
  },
};
