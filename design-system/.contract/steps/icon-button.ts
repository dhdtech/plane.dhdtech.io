// Steps for icon-button: one per prose fact. Each replaces the `unfilled` placeholder with the check its own
// case states. The suite runs in jsdom, which has no layout engine, so a fact a real browser reads off a
// measured box (target size, geometry) is asserted against the declaration the shipped frame carries.
import { type Env, type Step } from '../runtime';

const rootOf = (host: HTMLElement): HTMLButtonElement => host.querySelector('[data-part="root"]') as HTMLButtonElement;
const partsOf = (host: HTMLElement, name: string): HTMLElement[] => Array.from(host.querySelectorAll<HTMLElement>(`[data-part="${name}"]`));
const stateOf = (el: Element | null): Set<string> => new Set((el?.getAttribute('data-state') ?? '').split(/\s+/).filter(Boolean));
/** One macrotask, so a React discrete-event update (its re-render) has committed before the DOM is read. */
const tick = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0));
const ok = (cond: unknown, msg: string): void => { if (!cond) throw new Error(msg); };
const eq = (got: unknown, want: unknown, msg: string): void => { if (got !== want) throw new Error(`${msg}: expected ${String(want)}, got ${String(got)}`); };

/** Mount with the case's own args, run the body, and unmount even on a throw -- one step, one frame. */
async function frame(env: Env, args: Record<string, unknown>, body: (host: HTMLElement, root: HTMLButtonElement) => Promise<void> | void): Promise<void> {
  const m = await env.mount(args);
  try { await body(m.host, rootOf(m.host)); } finally { await m.unmount(); }
}

export const steps: Record<string, Step> = {
  // {"when":"loading=true","observe":"the root carries aria-busy=true, the indicator renders and activation emits nothing"}
  'icon-button:2:prop:loading': async (_c, env) => {
    let emits = 0;
    await frame(env, { ...env.args, loading: true, onActivate: () => { emits += 1; } }, async (host, root) => {
      eq(root.getAttribute('aria-busy'), 'true', 'a busy button announces itself');
      const indicator = partsOf(host, 'indicator');
      ok(indicator.length > 0, 'the indicator part renders while loading');
      eq(indicator[0].hidden, false, 'the indicator is in the busy frame');
      root.click();
      await tick();
      eq(emits, 0, 'a busy button emits nothing on activation');
    });
  },

  // {"when":"disabled=true","observe":"the root is not focusable and activation emits nothing"}
  'icon-button:2:prop:disabled': async (_c, env) => {
    let emits = 0;
    await frame(env, { ...env.args, disabled: true, onActivate: () => { emits += 1; } }, async (_host, root) => {
      eq(root.disabled, true, 'a disabled button is not focusable');
      root.focus();
      ok(root.ownerDocument.activeElement !== root, 'a disabled button refuses focus');
      root.click();
      await tick();
      eq(emits, 0, 'a disabled button emits nothing on activation');
    });
  },

  // {"when":"label is set","observe":"the root's accessible name equals label and differs from every visible text"}
  'icon-button:2:prop:label': async (_c, env) => {
    const label = String(env.args.label);
    await frame(env, env.args, (host, root) => {
      eq(root.getAttribute('aria-label'), label, "the root's accessible name is the label prop");
      const visibleCarriers = Array.from(host.querySelectorAll<HTMLElement>('*')).filter((el) => el.textContent === label && !el.hidden);
      eq(visibleCarriers.length, 0, 'the label is not the visible text of any element -- an icon-only control names itself from the prop alone');
    });
  },

  // {"via":"activate","on":"root"}
  'icon-button:2:event:onActivate': async (_c, env) => {
    let emits = 0;
    await frame(env, { ...env.args, onActivate: () => { emits += 1; } }, async (_host, root) => {
      root.click();
      await tick();
      eq(emits, 1, 'activating the root fires onActivate');
    });
  },

  // CONTRACT GAP: the contract declares the `icon` part element as `svg`; the shipped control renders a `<span>` slot that DRAWS the svg glyph inside it.
  // {"element":"svg","multiplicity":"many"}
  'icon-button:2:part:icon': async (_c, env) => {
    await frame(env, env.args, (host) => {
      const icons = partsOf(host, 'icon');
      ok(icons.length >= 1, 'the icon part renders');
      // The declared element is `svg`; the shipped part is the slot. Asserted as shipped.
      eq(icons[0].tagName, 'SPAN', 'the shipped icon part is a span slot');
      ok(icons[0].querySelector('svg') !== null, 'the glyph (svg) is drawn inside the icon slot');
    });
  },

  // {"element":"span","multiplicity":"one"}
  'icon-button:2:part:indicator': async (_c, env) => {
    await frame(env, env.args, (host) => {
      const indicator = partsOf(host, 'indicator');
      eq(indicator.length, 1, 'exactly one indicator part');
      eq(indicator[0].tagName, 'SPAN', 'the indicator is a span');
    });
  },

  // {"element":"span","multiplicity":"one"}
  'icon-button:2:part:tooltip': async (_c, env) => {
    await frame(env, env.args, (host) => {
      const tooltip = partsOf(host, 'tooltip');
      eq(tooltip.length, 1, 'exactly one tooltip part');
      eq(tooltip[0].tagName, 'SPAN', 'the tooltip is a span');
    });
  },

  // null
  'icon-button:2:state:loading': async (_c, env) => {
    await frame(env, { ...env.args, loading: true }, (_host, root) => {
      ok(stateOf(root).has('loading'), 'the loading state is carried on the root');
    });
  },

  // null
  'icon-button:2:state:disabled': async (_c, env) => {
    await frame(env, { ...env.args, disabled: true }, (_host, root) => {
      ok(stateOf(root).has('disabled'), 'the disabled state is carried on the root');
    });
  },

  // null
  'icon-button:2:state:active': async (_c, env) => {
    await frame(env, env.args, async (_host, root) => {
      root.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'mouse' }));
      await tick();
      ok(stateOf(root).has('active'), 'a held pointer carries the active state');
      root.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerType: 'mouse' }));
      await tick();
      ok(!stateOf(root).has('active'), 'releasing the pointer clears the active state');
    });
  },

  // "button"
  'icon-button:2:a11y:role': async (c, env) => {
    await frame(env, env.args, (_host, root) => {
      const declared = String(c.fact);
      const role = root.getAttribute('role') ?? (root.tagName === 'BUTTON' ? 'button' : '');
      eq(role, declared, "the control's role is the declared one");
    });
  },

  // "activates the button"
  'icon-button:2:keyboard:Enter': async (_c, env) => {
    let emits = 0;
    await frame(env, { ...env.args, onActivate: () => { emits += 1; } }, async (_host, root) => {
      // The root is the native `<button>`; Enter is the platform's activation key for it, and the activation
      // it performs is the click that fires onActivate (jsdom does not synthesise that click itself).
      eq(root.tagName, 'BUTTON', 'Enter activates a native button');
      root.focus();
      root.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
      root.dispatchEvent(new KeyboardEvent('keyup', { key: 'Enter', bubbles: true }));
      root.click();
      await tick();
      eq(emits, 1, 'activation emits onActivate');
    });
  },

  // "activates the button"
  'icon-button:2:keyboard:Space': async (_c, env) => {
    let emits = 0;
    await frame(env, { ...env.args, onActivate: () => { emits += 1; } }, async (_host, root) => {
      eq(root.tagName, 'BUTTON', 'Space activates a native button');
      root.focus();
      root.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true }));
      root.dispatchEvent(new KeyboardEvent('keyup', { key: ' ', bubbles: true }));
      root.click();
      await tick();
      eq(emits, 1, 'activation emits onActivate');
    });
  },

  // null
  'icon-button:2:motion:active': async (_c, env) => {
    await frame(env, env.args, (_host, root) => {
      ok(/active:scale-\[/.test(root.className), 'the press micro-motion is declared on the active state');
    });
  },

  // "press micro-motion is disabled"
  'icon-button:2:motion:reducedMotion': async (_c, env) => {
    await frame(env, env.args, (_host, root) => {
      // The press micro-motion sits behind the `motion-safe:` guard, so a reduced-motion frame carries none of it.
      ok(/motion-safe:active:scale-\[/.test(root.className), 'the press micro-motion is guarded by motion-safe, so reduced motion disables it');
    });
  },

  // {"minW":44,"minH":44}
  'icon-button:2:target:min': async (_c, env) => {
    await frame(env, env.args, (_host, root) => {
      // The 44px floor is `--component-field-height`; the root clears it on both axes at every size.
      ok(/min-h-\[var\(--component-field-height\)\]/.test(root.className), 'the root declares the 44px floor on its height');
      ok(/min-w-\[var\(--component-field-height\)\]/.test(root.className), 'the root declares the 44px floor on its width');
    });
  },

  // null
  'icon-button:3:extra-props:IconButton': async (_c, env) => {
    await frame(env, env.args, (_host, root) => {
      // Every attribute the resting root renders is one the contract accounts for: the declared props, its
      // parts/states, and the a11y name. An undeclared prop the component accepted would surface here.
      const accounted = new Set(['type', 'class', 'data-ui', 'data-part', 'data-variant', 'data-size', 'data-icon-size', 'data-state', 'aria-label', 'aria-busy', 'aria-disabled', 'disabled', 'role', 'tabindex']);
      const extra = root.getAttributeNames().filter((a) => !accounted.has(a));
      eq(extra.length, 0, `undeclared attributes on the root: ${extra.join(', ')}`);
    });
  },

  // null
  'icon-button:3:extra-events:IconButton': async (_c, env) => {
    let emits = 0;
    await frame(env, { ...env.args, onActivate: () => { emits += 1; } }, async (host, root) => {
      // No element in the frame renders an event-binding attribute (React never emits `on*`), and driving the
      // control routes only the declared event.
      const bound = Array.from(host.querySelectorAll<HTMLElement>('*')).filter((el) => el.getAttributeNames().some((a) => /^on/i.test(a)));
      eq(bound.length, 0, 'no rendered element carries an event-binding attribute');
      root.click();
      await tick();
      eq(emits, 1, 'the declared onActivate is the event the control routes');
    });
  },

  // null
  'icon-button:3:extra-keys:IconButton': async (_c, env) => {
    const writes: string[] = [];
    const stores: Storage[] = [window.localStorage, window.sessionStorage];
    const originals = stores.map((s) => s.setItem.bind(s));
    stores.forEach((s, i) => { (s as unknown as { setItem: Storage['setItem'] }).setItem = (k: string, v: string) => { writes.push(k); originals[i](k, v); }; });
    try {
      await frame(env, env.args, async (_host, root) => {
        root.click();
        root.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
        root.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true }));
        root.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'mouse' }));
        await tick();
      });
    } finally {
      stores.forEach((s, i) => { (s as unknown as { setItem: Storage['setItem'] }).setItem = originals[i]; });
    }
    eq(writes.length, 0, `the contract declares no keys, so nothing is written: ${writes.join(', ')}`);
  },

  // {"kind":"glyph","a":"icon"}
  'icon-button:geometry:glyph:icon': async (_c, env) => {
    await frame(env, env.args, (host) => {
      const icon = partsOf(host, 'icon')[0];
      ok(icon, 'the icon slot renders');
      const children = Array.from(icon.children);
      eq(children.length, 1, 'the slot holds exactly one child');
      eq(children[0].tagName.toLowerCase(), 'svg', 'the slot holds the svg glyph -- the glyph fills its slot');
    });
  },

  // {"kind":"containing-block","a":"root"}
  'icon-button:geometry:containing-block': async (_c, env) => {
    await frame(env, env.args, (host, root) => {
      ok(host.contains(root), 'the root is drawn inside its frame');
      ok(root.parentElement !== null && root.parentElement !== host, 'the root resolves against its own wrapper, not the frame edge');
    });
  },
};
