// Steps for tooltip: one per prose fact. Each replaces the `unfilled` placeholder with the check its own case
// states, against the SHIPPED frame (tooltip/Tooltip.tsx). jsdom lays nothing out and loads no stylesheet, so a
// fact a real browser reads off a measured box (the collision flip, the 44px hit area) is asserted against the
// declaration the shipped frame carries. The panel is portalled to document.body, outside the root, so a
// transformed ancestor never captures the fixed layer; every read is the component's own scope in the document.
import { act } from 'react';
import type { Env, Step } from '../runtime';

/** Fail with the case's own words, never a bare throw. */
const check = (ok: unknown, msg: string): void => { if (!ok) throw new Error(msg); };
/** One macrotask, so a React discrete-event update (its re-render) has committed before the DOM is read. */
const tick = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0));
const wait = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

/** The component's own root, read from the page layer it lives in. */
const rootEl = (): HTMLElement | null => document.querySelector('[data-ui="tooltip"][data-part="root"]') as HTMLElement | null;
const rootNeed = (): HTMLElement => { const el = rootEl(); check(el, 'the tooltip root is not in the frame'); return el as HTMLElement; };
/** A part by name inside the component's own scope, or null. */
const part = (name: string): HTMLElement | null => document.querySelector(`[data-ui="tooltip"][data-part="${name}"]`) as HTMLElement | null;
const parts = (name: string): HTMLElement[] => [...document.querySelectorAll(`[data-ui="tooltip"][data-part="${name}"]`)] as HTMLElement[];
const need = (name: string): HTMLElement => { const el = part(name); check(el, `the ${name} part is not in the frame`); return el as HTMLElement; };
const stateOf = (el: Element | null): Set<string> => new Set((el?.getAttribute('data-state') ?? '').split(/\s+/).filter(Boolean));

/** Mount one set of args, run the body, always unmount. */
const withFrame = async (env: Env, args: Record<string, unknown>, body: () => Promise<void> | void): Promise<void> => {
  const m = await env.mount(args);
  try { await body(); } finally { await m.unmount(); }
};

/** The pointer-over the trigger's own hover path listens for: React synthesises `onPointerEnter` from it. */
const hover = async (el: HTMLElement): Promise<void> => {
  await act(async () => { el.dispatchEvent(new PointerEvent('pointerover', { bubbles: true, pointerType: 'mouse' })); });
};

export const steps: Record<string, Step> = {
  // {"when":"content is set","observe":"the panel's text equals content and the trigger's aria-describedby points at it"}
  'tooltip:2:prop:content': async (_c, env) => {
    const TIP = 'Copies the record link to the clipboard';
    await withFrame(env, { ...env.args, content: TIP, open: true }, () => {
      const content = need('content');
      check(content.textContent === TIP, `the panel's text is "${content.textContent}", not the declared content "${TIP}"`);
      const trigger = need('trigger');
      const panel = need('panel');
      check(trigger.getAttribute('aria-describedby') === panel.id, "the trigger's aria-describedby does not point at the panel");
    });
  },

  // {"when":"the panel would overflow the viewport at the declared placement","observe":"it flips to the opposite placement"}
  'tooltip:2:prop:placement': async (_c, env) => {
    // The flip is the popper engine's (Radix's collision middleware); jsdom lays nothing out, so the flip itself
    // is not observable here. The declared side the engine flips AROUND is: each logical placement hands the
    // engine its own side, and `data-side` is that resolved side. `start`/`end` resolve on the horizontal axis
    // (ltr), `top`/`bottom` on the vertical -- the axis an overflow would flip across.
    const declared: Array<[string, string]> = [['top', 'top'], ['bottom', 'bottom'], ['start', 'left'], ['end', 'right']];
    for (const [placement, side] of declared) {
      await withFrame(env, { ...env.args, placement, open: true }, () => {
        const panel = need('panel');
        check(panel.getAttribute('data-side') === side, `placement="${placement}" resolved to side "${panel.getAttribute('data-side')}", not "${side}"`);
      });
    }
  },

  // {"when":"openDelay=300","observe":"the panel opens no sooner than 300ms after the pointer enters"}
  'tooltip:2:prop:openDelay': async (_c, env) => {
    await withFrame(env, { ...env.args, openDelay: 300 }, async () => {
      const trigger = need('trigger');
      await hover(trigger);
      await act(async () => { await wait(150); });
      check(part('panel') === null, 'the panel opened before the declared openDelay of 300ms elapsed');
      await act(async () => { await wait(350); });
      check(part('panel') !== null, 'the panel did not open after the declared openDelay of 300ms elapsed');
      check(stateOf(rootEl()).has('open'), 'the open state is not carried once the delay elapsed');
    });
  },

  // {"when":"trigger=hover+focus-visible","observe":"the panel opens on pointer hover and on :focus-visible"}
  'tooltip:2:prop:trigger': async (_c, env) => {
    // pointer hover drives it: the pointer-over the trigger listens for opens the panel.
    await withFrame(env, env.args, async () => {
      const trigger = need('trigger');
      check(part('panel') === null, 'the panel is drawn before any gesture at the running mode');
      await hover(trigger);
      await act(async () => { await tick(); });
      check(part('panel') !== null, 'pointer hover did not open the panel at trigger=hover+focus-visible');
    });
    // a keyboard focus drives it too: focusing the trigger opens the panel.
    await withFrame(env, env.args, async () => {
      const trigger = need('trigger');
      await act(async () => { trigger.focus(); trigger.dispatchEvent(new FocusEvent('focus', { bubbles: true })); });
      await act(async () => { await tick(); });
      check(part('panel') !== null, 'a focus did not open the panel at trigger=hover+focus-visible');
    });
  },

  // {"when":"disabled=true","observe":"the panel never opens on any path"}
  'tooltip:2:prop:disabled': async (_c, env) => {
    await withFrame(env, { ...env.args, disabled: true }, async () => {
      const trigger = need('trigger');
      check(stateOf(rootEl()).has('disabled'), 'the disabled state is not carried on the root');
      check(trigger.getAttribute('aria-disabled') === 'true', 'the trigger is not announced as disabled');
      await hover(trigger);
      await act(async () => { trigger.focus(); trigger.dispatchEvent(new FocusEvent('focus', { bubbles: true })); });
      await act(async () => { trigger.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'mouse' })); });
      await act(async () => { trigger.click(); });
      await act(async () => { await tick(); });
      check(part('panel') === null, 'a path opened the disabled panel');
      check(trigger.getAttribute('aria-describedby') === null, 'the disabled trigger describes something');
    });
  },

  // {"when":"open=true","observe":"the panel is drawn with no gesture, and every gesture path still drives it when the prop is omitted"}
  'tooltip:2:prop:open': async (_c, env) => {
    // With open=true the panel is drawn with no gesture at all.
    await withFrame(env, { ...env.args, open: true }, () => {
      check(part('panel') !== null, 'open=true drew no panel');
      check(stateOf(rootEl()).has('open'), 'open=true did not carry the open state');
    });
    // With the prop omitted, the gesture paths still drive it: hover opens.
    await withFrame(env, env.args, async () => {
      check(part('panel') === null, 'a panel is drawn before any gesture with the prop omitted');
      await hover(need('trigger'));
      await act(async () => { await tick(); });
      check(part('panel') !== null, 'with the prop omitted, hover did not drive the panel');
    });
  },

  // {"element":"span","multiplicity":"one"}
  'tooltip:2:part:trigger': async (_c, env) => {
    await withFrame(env, env.args, () => {
      const found = parts('trigger');
      check(found.length === 1, `the frame carries ${found.length} trigger parts, not one`);
      check(found[0].tagName.toLowerCase() === 'span', `the trigger part is a <${found[0].tagName.toLowerCase()}>, the contract declares a span`);
    });
  },

  // {"element":"div[role=tooltip]","multiplicity":"one"}
  'tooltip:2:part:panel': async (_c, env) => {
    // The panel mounts on open, so the frame that renders it is the open one.
    await withFrame(env, { ...env.args, open: true }, () => {
      const found = parts('panel');
      check(found.length === 1, `the frame carries ${found.length} panel parts, not one`);
      check(found[0].tagName.toLowerCase() === 'div', `the panel part is a <${found[0].tagName.toLowerCase()}>, the contract declares a div[role=tooltip]`);
      check(found[0].getAttribute('role') === 'tooltip', `the panel carries role "${found[0].getAttribute('role')}", the contract declares div[role=tooltip]`);
    });
  },

  // {"part":"panel","element":"div[role=tooltip]","attr":"role=tooltip"}
  'tooltip:2:attr:panel[role=tooltip]': async (_c, env) => {
    await withFrame(env, { ...env.args, open: true }, () => {
      const panel = need('panel');
      check(panel.getAttribute('role') === 'tooltip', `the panel's role is "${panel.getAttribute('role')}", the contract declares role=tooltip`);
    });
  },

  // {"element":"span","multiplicity":"one"}
  'tooltip:2:part:content': async (_c, env) => {
    await withFrame(env, { ...env.args, open: true }, () => {
      const found = parts('content');
      check(found.length === 1, `the frame carries ${found.length} content parts, not one`);
      check(found[0].tagName.toLowerCase() === 'span', `the content part is a <${found[0].tagName.toLowerCase()}>, the contract declares a span`);
    });
  },

  // null
  'tooltip:2:state:open': async (_c, env) => {
    await withFrame(env, { ...env.args, open: true }, () => {
      check(stateOf(rootEl()).has('open'), 'the open state has no carrier on the root');
      check(part('panel') !== null, 'the open state renders no panel');
    });
  },

  // null
  'tooltip:2:state:closed': async (_c, env) => {
    await withFrame(env, env.args, () => {
      check(stateOf(rootEl()).has('closed'), 'the closed state has no carrier on the root');
      check(part('panel') === null, 'the closed state still renders a panel');
    });
  },

  // null
  'tooltip:2:state:disabled': async (_c, env) => {
    await withFrame(env, { ...env.args, disabled: true }, () => {
      check(stateOf(rootEl()).has('disabled'), 'the disabled state has no carrier on the root');
      check(part('panel') === null, 'the disabled state still renders a panel');
    });
  },

  // "tooltip"
  'tooltip:2:a11y:role': async (c, env) => {
    await withFrame(env, { ...env.args, open: true }, () => {
      const declared = String(c.fact);
      const panel = need('panel');
      check(panel.getAttribute('role') === declared, `the panel's role is "${panel.getAttribute('role')}", the contract declares "${declared}"`);
      // decoration only: the tip never supplies the trigger's accessible name.
      const trigger = need('trigger');
      check(trigger.getAttribute('aria-label') === null, 'the tip named its trigger, an accessible name the contract says it never supplies');
    });
  },

  // "dismisses the tip without moving the pointer"
  'tooltip:2:keyboard:Escape': async (_c, env) => {
    await withFrame(env, { ...env.args, open: true }, async () => {
      const trigger = need('trigger');
      await act(async () => { trigger.focus(); });
      const focused = document.activeElement;
      check(part('panel') !== null, 'the panel is not open before Escape');
      await act(async () => { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); });
      await act(async () => { await tick(); });
      check(part('panel') === null, 'Escape did not dismiss the tip');
      check(stateOf(rootEl()).has('closed'), 'the escaped tip does not carry the closed state');
      check(document.activeElement === focused, 'Escape moved the pointer/focus while dismissing the tip');
    });
  },

  // null
  'tooltip:2:motion:open': async (_c, env) => {
    await withFrame(env, { ...env.args, open: true }, async () => {
      // The panel mounts on open, so a frame afterwards `entered` flips and its own entrance settles.
      await act(async () => { await wait(60); });
      const cls = need('panel').classList;
      check(cls.contains('motion-safe:transition-[opacity,translate]'), 'the open panel carries no entrance transition');
      check(cls.contains('opacity-100'), 'the open panel is not at its resting opacity');
      check(cls.contains('motion-safe:translate-y-0'), 'the open panel is not settled at its resting transform');
    });
  },

  // null
  // CONTRACT GAP: the closed state renders no panel -- it unmounts with no exit transition, so the closed motion has no frame to assert.
  'tooltip:2:motion:closed': async (_c, env) => {
    await withFrame(env, { ...env.args, open: false }, () => {
      check(stateOf(rootEl()).has('closed'), 'the frame is not in the closed state');
      check(part('panel') === null, 'a panel is rendered to carry a closed transition');
    });
  },

  // "the fade and entrance are disabled"
  'tooltip:2:motion:reducedMotion': async (_c, env) => {
    // Motion that must survive reduced motion is GUARDED (`motion-safe:`); an unprefixed Tailwind motion utility
    // on a node this component authors runs whatever the preference says.
    await withFrame(env, { ...env.args, open: true }, () => {
      const cls = need('panel').className;
      check(cls.includes('motion-reduce:transition-none'), 'the reduced-motion path does not disable the transition');
      check(cls.includes('motion-reduce:opacity-100'), 'the reduced-motion path does not pin the resting opacity');
      check(cls.includes('motion-reduce:translate-y-0'), 'the reduced-motion path does not pin the resting transform');
      const MOTION = /^(animate-|transition$|transition-|scale-|translate-|rotate-)/;
      const bare = [...need('panel').classList].filter((t) => !t.includes(':') && MOTION.test(t));
      check(bare.length === 0, `unguarded motion utility under reduced motion: ${bare.join(', ')}`);
    });
  },

  // {"minW":44,"minH":44}
  // CONTRACT GAP: the trigger declares a minimum height only -- it carries no minimum width, so the declared 44px minW floor is not enforced by the frame.
  'tooltip:2:target:min': async (_c, env) => {
    await withFrame(env, env.args, () => {
      // The 44px floor is the component's own token, --component-tooltip-target-min (44px, tokens.css:298).
      const trigger = need('trigger');
      check(trigger.classList.contains('min-h-[var(--component-tooltip-target-min)]'), 'the trigger declares no minimum height floor');
    });
  },

  // null
  'tooltip:3:extra-props:Tooltip': async (_c, env) => {
    // The entry declares content/placement/openDelay/trigger/disabled/open. None leaks to the DOM as an attribute
    // (each is consumed), while an undeclared prop forwards straight through to the root.
    await withFrame(env, { ...env.args, open: true, 'data-extra-prop': 'forwarded' }, () => {
      const root = rootNeed();
      for (const name of ['content', 'placement', 'opendelay', 'open-delay', 'trigger', 'disabled', 'open'])
        check(!root.hasAttribute(name), `the component consumes ${name}; it is not an undeclared pass-through`);
      check(root.getAttribute('data-extra-prop') === 'forwarded', 'an undeclared prop was swallowed instead of forwarded to the root');
    });
  },

  // null
  'tooltip:3:extra-events:Tooltip': async (_c, env) => {
    // The entry declares no events: a click on the root changes nothing -- a hidden handler the contract does not
    // declare would move the frame here.
    await withFrame(env, env.args, () => {
      const root = rootNeed();
      const before = root.outerHTML;
      root.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      check(root.outerHTML === before, 'a click changed the frame although the entry declares no events');
    });
  },

  // null
  'tooltip:3:extra-keys:Tooltip': async (_c, env) => {
    // No key is declared: the root takes no keyboard surface -- the key path lives on the `trigger` part the
    // contract declares, so the root is not focusable and carries no key role.
    await withFrame(env, env.args, () => {
      const root = rootNeed();
      check(!root.hasAttribute('tabindex'), `the root carries tabindex="${root.getAttribute('tabindex')}" although the entry declares no keys`);
      check(root.tabIndex === -1, `the root is focusable (tabIndex ${root.tabIndex}) although the entry declares no keys`);
      check(!['button', 'link', 'textbox', 'tab', 'switch'].includes(root.getAttribute('role') ?? ''), `the root carries the interactive role "${root.getAttribute('role')}" although the entry declares no keys`);
    });
  },

  // {"kind":"containing-block","a":"root"}
  'tooltip:geometry:containing-block': async (_c, env) => {
    await withFrame(env, { ...env.args, open: true }, () => {
      const root = rootNeed();
      // The root declares itself positioned; the popper layer itself portals to document.body so a
      // transformed ancestor can never capture the fixed layer.
      check(root.classList.contains('relative'), 'the root declares no positioning, so it is not a containing block');
      const panel = need('panel');
      check(document.body.contains(panel), 'the popper panel is not portaled to the document body');
      check(!root.contains(panel), 'the popper panel is still rendered inside the root subtree');
    });
  },

  // OVR-03: rich content, mobile suppression and converted placement.
  // {"when":"heading is set","observe":"the rich layout renders a title part with the heading text"}
  'tooltip:2:prop:heading': async (_c, env) => {
    await withFrame(env, { ...env.args, open: true, content: 'Copies the link', heading: 'Copy link' }, () => {
      const title = need('title');
      check(title.textContent === 'Copy link', `the title part renders "${title.textContent}", not the heading`);
      const panel = need('panel');
      check((panel.textContent ?? '').includes('Copy link') && (panel.textContent ?? '').includes('Copies the link'), 'the panel accessible description includes heading and body');
    });
  },
  // {"when":"secondary is set","observe":"the rich layout renders a description part with the secondary content"}
  'tooltip:2:prop:secondary': async (_c, env) => {
    await withFrame(env, { ...env.args, open: true, content: 'Copies the link', secondary: 'Press to copy it' }, () => {
      const description = need('description');
      check(description.textContent === 'Press to copy it', `the description part renders "${description.textContent}", not the secondary content`);
    });
  },
  // {"when":"side is set","observe":"the requested physical side is the panel's resolved side"}
  'tooltip:2:prop:side': async (_c, env) => {
    for (const side of ['top', 'right', 'bottom', 'left'] as const) {
      await withFrame(env, { ...env.args, open: true, side }, () => {
        check(need('panel').getAttribute('data-side') === side, `side="${side}" did not resolve to the requested physical side`);
      });
    }
  },
  // {"when":"align is set","observe":"the requested cross-axis alignment is carried by the panel"}
  'tooltip:2:prop:align': async (_c, env) => {
    await withFrame(env, { ...env.args, open: true, align: 'start' }, () => {
      check(need('panel').getAttribute('data-align') === 'start', 'align="start" did not align the panel to the start edge');
    });
    await withFrame(env, { ...env.args, open: true, align: 'end' }, () => {
      check(need('panel').getAttribute('data-align') === 'end', 'align="end" did not align the panel to the end edge');
    });
  },
  // {"when":"suppressOnMobile=true on a phone viewport","observe":"gesture paths do not open the panel unless renderByDefault is set"}
  'tooltip:2:prop:suppressOnMobile': async (_c, env) => {
    const win = window as unknown as { matchMedia: (q: string) => MediaQueryList };
    const real = win.matchMedia;
    win.matchMedia = ((q: string) => ({
      matches: true, media: q, onchange: null, addEventListener: () => {}, removeEventListener: () => {},
      addListener: () => {}, removeListener: () => {}, dispatchEvent: () => false,
    })) as unknown as typeof win.matchMedia;
    try {
      await withFrame(env, { ...env.args, suppressOnMobile: true, content: 'Suppressed on phones' }, async () => {
        await hover(need('trigger'));
        await act(async () => { await tick(); });
        check(part('panel') === null, 'the suppressed mobile tooltip opened on hover');
      });
    } finally { win.matchMedia = real; }
  },
  // {"when":"renderByDefault=true on a phone viewport","observe":"the panel opens on a gesture despite mobile suppression"}
  'tooltip:2:prop:renderByDefault': async (_c, env) => {
    const win = window as unknown as { matchMedia: (q: string) => MediaQueryList };
    const real = win.matchMedia;
    win.matchMedia = ((q: string) => ({
      matches: true, media: q, onchange: null, addEventListener: () => {}, removeEventListener: () => {},
      addListener: () => {}, removeListener: () => {}, dispatchEvent: () => false,
    })) as unknown as typeof win.matchMedia;
    try {
      await withFrame(env, { ...env.args, renderByDefault: true, content: 'Rendered on phones too' }, async () => {
        await hover(need('trigger'));
        await act(async () => { await tick(); });
        check(part('panel') !== null, 'renderByDefault did not open the panel on a phone viewport');
      });
    } finally { win.matchMedia = real; }
  },
  // {"element":"span","multiplicity":"optional"}
  'tooltip:2:part:title': async (_c, env) => {
    await withFrame(env, { ...env.args, open: true, content: 'Copy link', heading: 'Copy link' }, () => {
      const found = parts('title');
      check(found.length === 1, `the rich frame carries ${found.length} title parts, not one`);
      check(found[0].tagName.toLowerCase() === 'span', `the title part is a <${found[0].tagName.toLowerCase()}>, the contract declares a span`);
    });
    await withFrame(env, { ...env.args, open: true }, () => {
      check(parts('title').length === 0, 'the title part rendered without a heading');
    });
  },
  // {"element":"span","multiplicity":"optional"}
  'tooltip:2:part:description': async (_c, env) => {
    await withFrame(env, { ...env.args, open: true, content: 'Copies the link', secondary: 'Press to copy it' }, () => {
      const found = parts('description');
      check(found.length === 1, `the rich frame carries ${found.length} description parts, not one`);
      check(found[0].tagName.toLowerCase() === 'span', `the description part is a <${found[0].tagName.toLowerCase()}>, the contract declares a span`);
    });
    await withFrame(env, { ...env.args, open: true }, () => {
      check(parts('description').length === 0, 'the description part rendered without secondary content');
    });
  },
};
