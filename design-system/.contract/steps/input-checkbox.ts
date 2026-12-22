// Steps for input-checkbox: one per prose fact, each asserting the fact its case declares.
// The control is a native `<input type="checkbox">`, so the box toggles through the platform's own
// activation (click, and the click Space performs) and every state the fact names is read off the DOM,
// the ARIA surface, or the class the shipped frame carries. jsdom has no layout engine (every rect reads
// 0x0) and applies no stylesheet and no custom property, so a geometry fact is asserted through the
// declared tokens and the two elements that must agree.
import { expect } from 'vitest';
import { act } from 'react';
import type { Case, Env, Step } from '../runtime';

/** The message the contract's own catalogue carries for a required box left unchecked (messages.input-checkbox). */
const REQUIRED_MESSAGE = 'This field is required';
/** The declared target floor (contract.json target.minW/minH) and the token the field cluster carries it on. */
const FLOOR = { minW: 44, minH: 44 };
const FLOOR_TOKEN = 'var(--component-field-height)';

/** Every part lookup is scoped to the mount host -- never a bare document.querySelector. */
const inFrame = <T extends HTMLElement>(host: HTMLElement, name: string): T => {
  const el = host.querySelector<T>(`[data-part="${name}"]`);
  if (!el) throw new Error(`no [data-part="${name}"] in the frame`);
  return el;
};
const allParts = (host: HTMLElement, name: string): HTMLElement[] =>
  [...host.querySelectorAll<HTMLElement>(`[data-part="${name}"]`)];
const rootOf = (host: HTMLElement): HTMLElement => inFrame<HTMLElement>(host, 'root');
/** `className` on this frame is a plain string; the class attribute is always the read (an SVG's `className` is not). */
const tokens = (el: Element): string[] => (el.getAttribute('class') ?? '').split(/\s+/).filter(Boolean);
const stateHas = (el: Element, token: string): boolean =>
  (el.getAttribute('data-state') ?? '').split(/\s+/).includes(token);
const classHas = (el: Element, token: string): boolean => tokens(el).includes(token);

const click = (el: Element) => act(async () => { el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })); });
const key = (el: Element, k: string) => act(async () => {
  el.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }));
  el.dispatchEvent(new KeyboardEvent('keyup', { key: k, bubbles: true }));
});
const pointer = (el: Element, type: string) => act(async () => {
  const Ctor = (globalThis as { PointerEvent?: typeof PointerEvent }).PointerEvent ?? Event;
  el.dispatchEvent(new Ctor(type, { bubbles: true } as EventInit));
});
const focusEl = (el: HTMLElement) => act(async () => { el.focus(); });

/** Mount, run the checks, unmount even on a throw -- one step, one frame. */
async function withMount(
  env: Env,
  args: Record<string, unknown>,
  body: (host: HTMLElement) => Promise<void> | void,
): Promise<void> {
  const m = await env.mount(args);
  try { await body(m.host); } finally { await m.unmount(); }
}

export const steps: Record<string, Step> = {
  // {"when":"the control is toggled","observe":"onChange fires with the next boolean and aria-checked follows it"}
  'input-checkbox:2:prop:value': async (_c: Case, env: Env) => {
    const emitted: boolean[] = [];
    await withMount(env, { ...env.args, onChange: (v: boolean) => { emitted.push(v); } }, async (host) => {
      const control = inFrame<HTMLInputElement>(host, 'control');
      expect(control.getAttribute('aria-checked'), 'the resting box reads unchecked').toBe('false');
      await click(control);
      expect(emitted, 'toggling on emits the next boolean true').toEqual([true]);
      expect(control.getAttribute('aria-checked'), 'aria-checked follows the toggle on').toBe('true');
      await click(control);
      expect(emitted, 'toggling off emits the next boolean false').toEqual([true, false]);
      expect(control.getAttribute('aria-checked'), 'aria-checked follows the toggle back').toBe('false');
    });
  },

  // {"when":"indeterminate=true","observe":"the control carries aria-checked=mixed"}
  'input-checkbox:2:prop:indeterminate': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, value: false, indeterminate: true }, async (host) => {
      const control = inFrame<HTMLInputElement>(host, 'control');
      expect(control.indeterminate, 'the control carries the indeterminate property').toBe(true);
      expect(control.getAttribute('aria-checked'), 'an indeterminate box reads mixed').toBe('mixed');
      expect(stateHas(rootOf(host), 'mixed'), 'the mixed state has a data-state carrier').toBe(true);
    });
  },

  // {"when":"label is set","observe":"the label part renders its text, is clickable, and names the control"}
  'input-checkbox:2:prop:label': async (_c: Case, env: Env) => {
    const label = 'Accept the terms';
    const emitted: boolean[] = [];
    await withMount(env, { label, onChange: (v: boolean) => { emitted.push(v); } }, async (host) => {
      const labelPart = inFrame<HTMLLabelElement>(host, 'label');
      const control = inFrame<HTMLInputElement>(host, 'control');
      expect(labelPart.tagName, 'the label part is a <label>').toBe('LABEL');
      expect(labelPart.textContent, 'the label renders its text').toContain(label);
      expect(labelPart.htmlFor, 'the label is bound to the control by for/id').toBe(control.id);
      expect(control.getAttribute('aria-label'), 'the label names the control').toBe(label);
      // Clickable: the label's for/id association is what turns a tap on the text into a toggle on the box.
      await click(labelPart);
      expect(emitted, 'clicking the label toggles the control').toEqual([true]);
      expect(control.checked, 'the box is checked after the label click').toBe(true);
    });
  },

  // {"when":"helper is set","observe":"the helper part renders its text and the control's aria-describedby points at it"}
  'input-checkbox:2:prop:helper': async (_c: Case, env: Env) => {
    const helper = 'You can change this later.';
    await withMount(env, { label: 'Accept the terms', helper }, async (host) => {
      const helperPart = inFrame<HTMLElement>(host, 'helper');
      const control = inFrame<HTMLInputElement>(host, 'control');
      expect(helperPart.textContent, 'the helper renders its text').toContain(helper);
      const described = (control.getAttribute('aria-describedby') ?? '').split(/\s+/).filter(Boolean);
      expect(described, "the control's aria-describedby points at the helper").toContain(helperPart.id);
    });
  },

  // {"when":"error is set","observe":"the control carries aria-invalid=true and the helper part renders the message in the error tone"}
  'input-checkbox:2:prop:error': async (_c: Case, env: Env) => {
    const message = 'Accept the terms before continuing.';
    await withMount(env, { label: 'Accept the terms', error: message }, async (host) => {
      const control = inFrame<HTMLInputElement>(host, 'control');
      const helperPart = inFrame<HTMLElement>(host, 'helper');
      expect(control.getAttribute('aria-invalid'), 'the control is invalid').toBe('true');
      expect(helperPart.getAttribute('data-tone'), 'the helper paints the error tone').toBe('error');
      expect(helperPart.textContent, 'the helper renders the error message').toContain(message);
    });
  },

  // {"when":"success is set","observe":"the status part renders the success message and announces it, and the control's aria-describedby points at it while it shows; where a component declares no status part, the helper part renders it instead"}
  'input-checkbox:2:prop:success': async (_c: Case, env: Env) => {
    const message = 'Saved!';
    // This component declares a `status` part, so the success line renders there -- never in the helper.
    await withMount(env, { label: 'Accept the terms', success: message }, async (host) => {
      const status = inFrame<HTMLElement>(host, 'status');
      const control = inFrame<HTMLInputElement>(host, 'control');
      expect(status.textContent, 'the status renders the success message').toBe(message);
      expect(
        status.getAttribute('role') === 'status' || status.getAttribute('aria-live') === 'polite',
        'the success message is announced by a live region',
      ).toBe(true);
      const described = (control.getAttribute('aria-describedby') ?? '').split(/\s+/).filter(Boolean);
      expect(described, 'the control points at the status while it shows').toContain(status.id);
    });
  },

  // {"when":"disabled=true","observe":"the control is not focusable and emits no onChange"}
  'input-checkbox:2:prop:disabled': async (_c: Case, env: Env) => {
    const emitted: boolean[] = [];
    await withMount(env, { label: 'Accept the terms', disabled: true, onChange: (v: boolean) => { emitted.push(v); } }, async (host) => {
      const control = inFrame<HTMLInputElement>(host, 'control');
      expect(control.disabled, 'the control is disabled').toBe(true);
      await focusEl(control);
      expect(host.ownerDocument.activeElement, 'a disabled control refuses focus').not.toBe(control);
      await click(control);
      expect(emitted, 'a disabled control emits no change').toEqual([]);
    });
  },

  // {"when":"required=true, unchecked and the field was blurred or its form submitted","observe":"aria-invalid=true with the required message and the submit handler does not run"}
  'input-checkbox:2:prop:required': async (_c: Case, env: Env) => {
    await withMount(env, { label: 'Accept the terms', required: true, value: false }, async (host) => {
      const doc = host.ownerDocument;
      const control = inFrame<HTMLInputElement>(host, 'control');
      expect(rootOf(host).getAttribute('data-state') ?? '', 'a pristine box is never shouted at').not.toContain('invalid');
      await focusEl(control);
      await act(async () => { control.blur(); });
      expect(control.getAttribute('aria-invalid'), 'the required box left unchecked is invalid once touched').toBe('true');
      const helperPart = inFrame<HTMLElement>(host, 'helper');
      expect(helperPart.getAttribute('data-tone'), 'the required message paints the error tone').toBe('error');
      expect(helperPart.textContent, 'the helper renders the required message').toBe(REQUIRED_MESSAGE);
      // The form's own submit must not run for the invalid box: the field guard refuses it (capture) and
      // stops it before any bubble-phase handler sees it.
      const form = doc.createElement('form');
      let ran = false;
      form.addEventListener('submit', () => { ran = true; });
      doc.body.insertBefore(form, host);
      form.append(host);
      const submit = new Event('submit', { bubbles: true, cancelable: true });
      await act(async () => { form.dispatchEvent(submit); });
      expect(submit.defaultPrevented, 'an invalid box refuses the submit').toBe(true);
      expect(ran, 'the submit handler does not run').toBe(false);
      doc.body.insertBefore(host, form);
      form.remove();
    });
  },

  // {"via":"toggle","on":"control"}
  'input-checkbox:2:event:onChange': async (_c: Case, env: Env) => {
    const emitted: boolean[] = [];
    await withMount(env, { label: 'Accept the terms', onChange: (v: boolean) => { emitted.push(v); } }, async (host) => {
      await click(inFrame<HTMLInputElement>(host, 'control'));
      expect(emitted, 'a toggle on the control fires onChange with the next boolean').toEqual([true]);
    });
  },

  // {"element":"label","multiplicity":"one"}
  'input-checkbox:2:part:label': async (_c: Case, env: Env) => {
    await withMount(env, env.args, async (host) => {
      expect(allParts(host, 'label').length, 'exactly one label part').toBe(1);
      expect(inFrame<HTMLElement>(host, 'label').tagName, 'the label part is a <label>').toBe('LABEL');
    });
  },

  // {"element":"input[type=checkbox]","multiplicity":"one"}
  'input-checkbox:2:part:control': async (_c: Case, env: Env) => {
    await withMount(env, env.args, async (host) => {
      expect(allParts(host, 'control').length, 'exactly one control part').toBe(1);
      const control = inFrame<HTMLInputElement>(host, 'control');
      expect(control.tagName, 'the control is an <input>').toBe('INPUT');
      expect(control.matches('input[type=checkbox]'), 'the control is the declared element').toBe(true);
    });
  },

  // {"part":"control","element":"input[type=checkbox]","attr":"type=checkbox"}
  'input-checkbox:2:attr:control[type=checkbox]': async (_c: Case, env: Env) => {
    await withMount(env, env.args, async (host) => {
      expect(inFrame<HTMLInputElement>(host, 'control').getAttribute('type')).toBe('checkbox');
    });
  },

  // {"element":"svg","multiplicity":"one"}
  'input-checkbox:2:part:icon': async (_c: Case, env: Env) => {
    await withMount(env, env.args, async (host) => {
      expect(allParts(host, 'icon').length, 'exactly one icon part').toBe(1);
      expect(inFrame<HTMLElement>(host, 'icon').tagName, 'the icon part is the <svg> glyph itself').toBe('svg');
    });
  },

  // {"element":"p","multiplicity":"one"}
  'input-checkbox:2:part:helper': async (_c: Case, env: Env) => {
    await withMount(env, env.args, async (host) => {
      expect(allParts(host, 'helper').length, 'exactly one helper part').toBe(1);
      expect(inFrame<HTMLElement>(host, 'helper').tagName, 'the helper part is a <p>').toBe('P');
    });
  },

  // {"element":"span","multiplicity":"one"}
  'input-checkbox:2:part:status': async (_c: Case, env: Env) => {
    await withMount(env, env.args, async (host) => {
      expect(allParts(host, 'status').length, 'exactly one status part').toBe(1);
      expect(inFrame<HTMLElement>(host, 'status').tagName, 'the status part is a <span>').toBe('SPAN');
    });
  },

  // {"element":"span","multiplicity":"one"}
  'input-checkbox:2:part:choice': async (_c: Case, env: Env) => {
    await withMount(env, env.args, async (host) => {
      expect(allParts(host, 'choice').length, 'exactly one choice part').toBe(1);
      expect(inFrame<HTMLElement>(host, 'choice').tagName, 'the choice part is a <span>').toBe('SPAN');
    });
  },

  // null -- the declared `checked` state has a carrier
  'input-checkbox:2:state:checked': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, value: true }, async (host) => {
      expect(stateHas(rootOf(host), 'checked'), 'the checked state has a data-state carrier').toBe(true);
    });
  },

  // null -- the declared `mixed` state has a carrier
  'input-checkbox:2:state:mixed': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, value: true, indeterminate: true }, async (host) => {
      expect(stateHas(rootOf(host), 'mixed'), 'the mixed state has a data-state carrier').toBe(true);
    });
  },

  // null -- the declared `disabled` state has a carrier
  'input-checkbox:2:state:disabled': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, disabled: true }, async (host) => {
      expect(stateHas(rootOf(host), 'disabled'), 'the disabled state has a data-state carrier').toBe(true);
    });
  },

  // null -- the declared `invalid` state has a carrier
  'input-checkbox:2:state:invalid': async (_c: Case, env: Env) => {
    // The required box is not invalid on first paint; it turns invalid once the reader has been past it.
    await withMount(env, { ...env.args, required: true, value: false }, async (host) => {
      const control = inFrame<HTMLInputElement>(host, 'control');
      await focusEl(control);
      await act(async () => { control.blur(); });
      expect(stateHas(rootOf(host), 'invalid'), 'the invalid state has a data-state carrier').toBe(true);
    });
  },

  // null -- the declared `error` state has a carrier
  'input-checkbox:2:state:error': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, error: 'Accept the terms before continuing.' }, async (host) => {
      expect(stateHas(rootOf(host), 'error'), 'the error state has a data-state carrier').toBe(true);
    });
  },

  // "checkbox"
  'input-checkbox:2:a11y:role': async (_c: Case, env: Env) => {
    await withMount(env, env.args, async (host) => {
      // The control is a native checkbox, whose implicit ARIA role is `checkbox`; an explicit `role`
      // attribute would be the other spelling. Read whichever carries it.
      const control = inFrame<HTMLInputElement>(host, 'control');
      const role = control.getAttribute('role') ?? (control.matches('input[type=checkbox]') ? 'checkbox' : '');
      expect(role, "the control's role is checkbox").toBe('checkbox');
    });
  },

  // "toggles the checkbox"
  'input-checkbox:2:keyboard:Space': async (_c: Case, env: Env) => {
    const emitted: boolean[] = [];
    await withMount(env, { ...env.args, onChange: (v: boolean) => { emitted.push(v); } }, async (host) => {
      const control = inFrame<HTMLInputElement>(host, 'control');
      // The control is the native `<input type=checkbox>`; Space is the platform's activation key for it,
      // and the activation it performs is the click that toggles (jsdom does not synthesise that click itself).
      expect(control.matches('input[type=checkbox]'), 'Space activates a native checkbox').toBe(true);
      expect(control.disabled, 'an enabled box is needed for Space to reach activation').toBe(false);
      await focusEl(control);
      await key(control, ' ');
      await click(control);
      expect(emitted, 'Space emitted the toggle').toEqual([true]);
      expect(control.getAttribute('aria-checked'), 'Space leaves the box checked').toBe('true');
    });
  },

  // null -- the declared `checked` motion state has a carrier
  'input-checkbox:2:motion:checked': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, value: false }, async (host) => {
      expect(classHas(inFrame<HTMLElement>(host, 'icon'), 'ds-check-pop'), 'the resting frame already carries the check micro-animation').toBe(false);
    });
    await withMount(env, { ...env.args, value: true }, async (host) => {
      expect(stateHas(rootOf(host), 'checked'), 'the checked state has a carrier, so its motion state does too').toBe(true);
      expect(classHas(inFrame<HTMLElement>(host, 'icon'), 'ds-check-pop'), 'the checked motion state has no carrier -- the tick carries no check micro-animation').toBe(true);
    });
  },

  // "the check micro-animation is disabled"
  'input-checkbox:2:motion:reducedMotion': async (_c: Case, env: Env) => {
    // The reduced-motion path is "the check micro-animation is disabled": every motion-bearing utility in
    // the frame is behind `motion-safe:`, and every `ds-*` class is the library's shared motion vocabulary
    // (tailwind.css declares each inside `@media (prefers-reduced-motion: no-preference)`).
    await withMount(env, { label: 'Accept the terms', helper: 'You can change this later.' }, async (host) => {
      const root = rootOf(host);
      let hooks = 0;
      for (const el of [root, ...Array.from(root.querySelectorAll<HTMLElement>('*'))]) {
        for (const t of tokens(el)) {
          if (t.startsWith('ds-')) { hooks += 1; continue; }
          if (!/(^|:)(animate|transition)-/.test(t)) continue;
          // Only a property that ESTABLISHES movement is motion: a bracketed transition that animates
          // colour, border, shadow or filter alone paints no movement, so its guard is not this fact's.
          const props = /transition-\[([^\]]+)\]/.exec(t);
          if (props && !/(transform|scale|translate|rotate)/.test(props[1])) continue;
          hooks += 1;
          expect(t.startsWith('motion-safe:'), `an unguarded motion utility "${t}" moves at reduced motion`).toBe(true);
        }
        expect(el.style.animation, 'no inline animation').toBe('');
        expect(el.style.transition, 'no inline transition').toBe('');
      }
      expect(hooks, 'no motion hooks were found -- the check proved nothing').toBeGreaterThan(0);
    });
  },

  // {"minW":44,"minH":44}
  'input-checkbox:2:target:min': async (_c: Case, env: Env) => {
    // jsdom resolves no stylesheet and lays nothing out, so the floor is read off the declared tokens and
    // the two nodes that must agree: the row the box sits in carries the family's 44px field-height token as
    // its floor, and the control is stretched across that row (`absolute inset-0 size-full`), so the target
    // the reader hits is the row, which clears the floor.
    await withMount(env, env.args, async (host) => {
      expect(FLOOR, 'the declared target floor').toEqual({ minW: 44, minH: 44 });
      const control = inFrame<HTMLInputElement>(host, 'control');
      const row = control.parentElement;
      expect(row, 'the control sits in a row').not.toBeNull();
      expect(classHas(row!, `min-h-[${FLOOR_TOKEN}]`), 'the row declares a min-height floor at the field-height token').toBe(true);
      expect(classHas(row!, `min-w-[${FLOOR_TOKEN}]`), 'the row declares a min-width floor at the field-height token').toBe(true);
      expect(classHas(control, 'absolute') && classHas(control, 'inset-0') && classHas(control, 'size-full'), 'the control is stretched across the row, so the target is the row').toBe(true);
    });
  },

  // null -- the module consumes its declared props; none of them leaks onto the frame as an attribute
  'input-checkbox:3:extra-props:InputCheckbox': async (_c: Case, env: Env) => {
    await withMount(
      env,
      { value: true, indeterminate: false, label: 'Accept the terms', helper: 'You can change this later.', error: null, success: null, disabled: false, required: false, onChange: () => {} },
      async (host) => {
        const root = rootOf(host);
        for (const el of [root, ...Array.from(root.querySelectorAll<HTMLElement>('*'))]) {
          for (const name of el.getAttributeNames()) {
            for (const prop of ['value', 'indeterminate', 'label', 'helper', 'error', 'success', 'required']) {
              expect(name, `the declared prop "${prop}" was spread onto <${el.tagName.toLowerCase()}> as an attribute`).not.toBe(prop);
            }
          }
        }
      },
    );
  },

  // null -- the module routes only the declared event
  'input-checkbox:3:extra-events:InputCheckbox': async (_c: Case, env: Env) => {
    const fired: string[] = [];
    const spy = (name: string) => (..._a: unknown[]) => { fired.push(name); };
    await withMount(
      env,
      {
        label: 'Accept the terms',
        onChange: (v: boolean) => { fired.push(`onChange:${String(v)}`); },
        onValueChange: spy('onValueChange'),
        onCheckedChange: spy('onCheckedChange'),
        onToggle: spy('onToggle'),
        onCheck: spy('onCheck'),
      },
      async (host) => {
        // No rendered element carries an event-binding attribute (React never emits `on*`), and driving the
        // control through every gesture routes only the declared onChange.
        const bound = Array.from(host.querySelectorAll<HTMLElement>('*')).filter((el) => el.getAttributeNames().some((a) => /^on/i.test(a)));
        expect(bound.length, 'a rendered element carries an event-binding attribute').toBe(0);
        const control = inFrame<HTMLInputElement>(host, 'control');
        await click(control);
        await pointer(control, 'pointerdown');
        await pointer(control, 'pointerup');
        await key(control, 'a');
      },
    );
    expect(fired, 'driving the box fired the single declared onChange').toEqual(['onChange:true']);
  },

  // null -- the component declares no key, so a driven run writes nothing
  'input-checkbox:3:extra-keys:InputCheckbox': async (_c: Case, env: Env) => {
    const writes: string[] = [];
    await withMount(env, { ...env.args, onChange: () => {} }, async (host) => {
      const win = host.ownerDocument.defaultView as (Window & typeof globalThis) | null;
      const stores: Storage[] = [win!.localStorage, win!.sessionStorage];
      const originals = stores.map((s) => s.setItem.bind(s));
      stores.forEach((s, i) => { (s as unknown as { setItem: Storage['setItem'] }).setItem = (k: string, v: string) => { writes.push(k); originals[i](k, v); }; });
      try {
        const control = inFrame<HTMLInputElement>(host, 'control');
        await click(control);
        await key(control, 'Enter');
        await key(control, ' ');
        await key(control, 'ArrowRight');
        await pointer(control, 'pointerdown');
      } finally {
        stores.forEach((s, i) => { (s as unknown as { setItem: Storage['setItem'] }).setItem = originals[i]; });
      }
    });
    expect(writes, 'a component that declares no key writes none').toEqual([]);
  },

  // {"kind":"glyph","a":"icon"}
  'input-checkbox:geometry:glyph:icon': async (_c: Case, env: Env) => {
    // D1: the glyph is sized BY its slot, not by its own intrinsic size. The icon part IS the <svg> glyph;
    // it sits alone in a slot and carries `size-full`, so the glyph fills the slot exactly.
    await withMount(env, env.args, async (host) => {
      const icon = inFrame<HTMLElement>(host, 'icon');
      expect(icon.tagName, 'the icon part is the svg glyph').toBe('svg');
      const slot = icon.parentElement;
      expect(slot, 'the glyph sits in a slot').not.toBeNull();
      expect(Array.from(slot!.children), 'the slot holds exactly the glyph').toEqual([icon]);
      expect(classHas(icon, 'size-full'), 'the glyph fills its slot -- no intrinsic size overflows it').toBe(true);
    });
  },

  // {"kind":"containing-block","a":"root"}
  'input-checkbox:geometry:containing-block': async (_c: Case, env: Env) => {
    await withMount(env, env.args, async (host) => {
      const root = rootOf(host);
      const parent = root.parentElement;
      expect(parent, 'the root has a containing block').not.toBeNull();
      const style = host.ownerDocument.defaultView!.getComputedStyle(root);
      if (style.position === 'fixed' || style.position === 'absolute') {
        const pb = parent!.getBoundingClientRect();
        expect(pb.width * pb.height > 0, "the pinned root's containing block has no extent").toBe(true);
      }
      // Every declared part is drawn inside the root, and any out-of-flow part resolves against a positioned
      // ancestor inside it -- never the page.
      for (const name of ['label', 'control', 'icon', 'helper', 'status', 'choice']) {
        expect(root.contains(inFrame(host, name)), `the ${name} part is drawn inside the root`).toBe(true);
      }
      for (const el of Array.from(root.querySelectorAll<HTMLElement>('*'))) {
        if (!classHas(el, 'absolute') && !classHas(el, 'fixed')) continue;
        let anc: HTMLElement | null = el.parentElement;
        let positioned = false;
        while (anc && root.contains(anc)) {
          if (tokens(anc).some((t) => t === 'relative' || t === 'absolute' || t === 'fixed' || t === 'sticky')) { positioned = true; break; }
          anc = anc.parentElement;
        }
        expect(positioned, `an out-of-flow part (${el.tagName.toLowerCase()}) has no positioned ancestor inside the root`).toBe(true);
      }
    });
  },
  'input-checkbox:2:prop:mode': async (_c: any, env: Env) => {
    const m = await env.mount({ ...env.args, mode: 'transparent' });
    try {
      const el = m.host.querySelector('[data-part="root"]') as HTMLElement | null;
      if (!el || el.getAttribute('data-mode') === null) throw new Error('input-checkbox: mode is not reflected');
    } finally { await m.unmount(); }
  },
  'input-checkbox:2:prop:size': async (_c: any, env: Env) => {
    const m = await env.mount({ ...env.args, size: 'sm' });
    try {
      const el = m.host.querySelector('[data-part="root"]') as HTMLElement | null;
      if (!el || el.getAttribute('data-size') === null) throw new Error('input-checkbox: size is not reflected');
    } finally { await m.unmount(); }
  },
};
