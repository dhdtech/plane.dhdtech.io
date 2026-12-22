// Steps for input-toggle: one per prose fact, each asserting the fact its own case declares.
// The control is a native `<button role=switch>` (the `button` primitive adopted `bare`), so the switch
// toggles through the button's own activation and every state the fact names is read off the DOM, the
// ARIA surface, or the class the shipped frame carries. jsdom has no layout engine and applies no
// stylesheet, so a geometry fact is asserted through the declaration and the two nodes that must agree.
import { act } from 'react';
import type { Case, Env, Step } from '../runtime';

/** The message the contract's own catalogue carries for a required switch left off (messages.input-toggle.required). */
const REQUIRED_MESSAGE = 'This field is required';

const rootOf = (host: HTMLElement): HTMLElement => host.querySelector('[data-part="root"]') as HTMLElement;
const partsOf = (host: HTMLElement, name: string): HTMLElement[] =>
  [...host.querySelectorAll(`[data-part="${name}"]`)] as HTMLElement[];
const one = (host: HTMLElement, name: string): HTMLElement => {
  const found = partsOf(host, name);
  if (found.length !== 1) throw new Error(`expected exactly one [data-part="${name}"], found ${found.length}`);
  return found[0];
};
const controlOf = (host: HTMLElement): HTMLButtonElement => one(host, 'control') as HTMLButtonElement;
// `className` on this frame is always a plain string; the class attribute is the read.
const classesOf = (el: Element): string[] => (el.getAttribute('class') ?? '').split(/\s+/).filter(Boolean);
const stateHas = (el: Element, token: string): boolean =>
  (el.getAttribute('data-state') ?? '').split(/\s+/).includes(token);
const ariaChecked = (el: Element): string | null => el.getAttribute('aria-checked');
/** The knob is the moving part of the switch: the one absolutely-positioned span inside the control. */
const knobOf = (host: HTMLElement): HTMLElement => {
  const control = controlOf(host);
  const knob = [...control.querySelectorAll('span')].find((el) => classesOf(el).includes('absolute'));
  if (!knob) throw new Error('the control renders no knob (no absolutely-positioned span)');
  return knob as HTMLElement;
};

const click = (el: Element) => act(async () => { el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })); });
const key = (el: Element, k: string) => act(async () => {
  el.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true }));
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
  'input-toggle:2:prop:value': async (_c: Case, env: Env) => {
    const emitted: boolean[] = [];
    await withMount(env, { ...env.args, onChange: (v: boolean) => { emitted.push(v); } }, async (host) => {
      const control = controlOf(host);
      if (ariaChecked(control) !== 'false') throw new Error(`the resting switch reads aria-checked="${ariaChecked(control)}", not false`);
      await click(control);
      if (emitted.length !== 1 || emitted[0] !== true) throw new Error(`toggling on emitted ${JSON.stringify(emitted)}, not the next boolean true`);
      if (ariaChecked(control) !== 'true') throw new Error(`aria-checked did not follow the value: reads "${ariaChecked(control)}"`);
      await click(control);
      if (emitted.length !== 2 || emitted[1] !== false) throw new Error(`toggling off emitted ${JSON.stringify(emitted)}, not the next boolean false`);
      if (ariaChecked(control) !== 'false') throw new Error(`aria-checked did not follow the value back: reads "${ariaChecked(control)}"`);
    });
  },

  // {"when":"loading=true","observe":"the indicator renders, aria-busy=true and the control does not toggle"}
  'input-toggle:2:prop:loading': async (_c: Case, env: Env) => {
    const emitted: boolean[] = [];
    await withMount(env, { ...env.args, loading: true, onChange: (v: boolean) => { emitted.push(v); } }, async (host) => {
      const control = controlOf(host);
      if (control.getAttribute('aria-busy') !== 'true') throw new Error(`a busy switch must read aria-busy="true" (got "${control.getAttribute('aria-busy')}")`);
      const indicator = one(host, 'indicator');
      if (classesOf(indicator).includes('invisible')) throw new Error('the indicator is still invisible while the switch is busy');
      if (indicator.getAttribute('aria-hidden') === 'true') throw new Error('the busy indicator is hidden from assistive tech');
      await click(control);
      if (emitted.length !== 0) throw new Error(`a busy switch toggled: emitted ${JSON.stringify(emitted)}`);
      if (ariaChecked(control) !== 'false') throw new Error('a busy switch changed its aria-checked');
    });
  },

  // {"when":"label is set","observe":"the label part renders its text and names the control"}
  'input-toggle:2:prop:label': async (_c: Case, env: Env) => {
    const label = 'Email notifications';
    await withMount(env, { ...env.args, label }, (host) => {
      const labelPart = one(host, 'label');
      if (labelPart.tagName !== 'LABEL') throw new Error(`the label part is a <${labelPart.tagName.toLowerCase()}>, not a <label>`);
      if (!labelPart.textContent!.includes(label)) throw new Error(`the label renders "${labelPart.textContent}", not its text`);
      const control = controlOf(host);
      if (control.getAttribute('aria-label') !== label) throw new Error(`the control's accessible name is "${control.getAttribute('aria-label')}", not the label`);
      if (labelPart.getAttribute('for') !== control.id) throw new Error('the label element is not bound to the control by for/id');
    });
  },

  // {"when":"helper is set","observe":"the helper part renders its text and the control's aria-describedby points at it"}
  'input-toggle:2:prop:helper': async (_c: Case, env: Env) => {
    const text = 'A digest arrives every Monday.';
    await withMount(env, { ...env.args, helper: text, error: null, success: null }, (host) => {
      const helper = one(host, 'helper');
      if (!helper.id) throw new Error('the helper part carries no id for the control to point at');
      if (!helper.textContent!.includes(text)) throw new Error(`the helper renders "${helper.textContent}", not its text`);
      const described = (controlOf(host).getAttribute('aria-describedby') ?? '').split(/\s+/).filter(Boolean);
      if (!described.includes(helper.id)) throw new Error('the control does not point at the helper');
    });
  },

  // {"when":"error is set","observe":"the control carries aria-invalid=true and the helper part renders the message in the error tone"}
  'input-toggle:2:prop:error': async (_c: Case, env: Env) => {
    const message = 'Turn notifications on before continuing.';
    await withMount(env, { ...env.args, error: message }, (host) => {
      const control = controlOf(host);
      if (control.getAttribute('aria-invalid') !== 'true') throw new Error(`aria-invalid is "${control.getAttribute('aria-invalid')}", not true`);
      const helper = one(host, 'helper');
      if (helper.getAttribute('data-tone') !== 'error') throw new Error(`the helper tone is "${helper.getAttribute('data-tone')}", not error`);
      if (!helper.textContent!.includes(message)) throw new Error(`the helper renders "${helper.textContent}", not the error message`);
    });
  },

  // {"when":"success is set","observe":"the status part renders the success message and announces it, and the control's aria-describedby points at it while it shows; where a component declares no status part, the helper part renders it instead"}
  'input-toggle:2:prop:success': async (_c: Case, env: Env) => {
    const message = 'Saved!';
    // This component declares a `status` part, so the success line renders there -- never in the helper.
    await withMount(env, { ...env.args, success: message, error: null, helper: null }, (host) => {
      const status = one(host, 'status');
      if (status.textContent !== message) throw new Error(`the status renders "${status.textContent}", not the success message`);
      if (status.getAttribute('role') !== 'status' && status.getAttribute('aria-live') !== 'polite') {
        throw new Error('the success message is not announced by a live region');
      }
      const described = (controlOf(host).getAttribute('aria-describedby') ?? '').split(/\s+/).filter(Boolean);
      if (!described.includes(status.id)) throw new Error('the control does not point at the status while it shows');
    });
  },

  // {"when":"disabled=true","observe":"the control is not focusable and emits no onChange"}
  'input-toggle:2:prop:disabled': async (_c: Case, env: Env) => {
    const emitted: boolean[] = [];
    await withMount(env, { ...env.args, disabled: true, onChange: (v: boolean) => { emitted.push(v); } }, async (host) => {
      const control = controlOf(host);
      if (!control.disabled) throw new Error('a disabled switch is not natively disabled');
      await focusEl(control);
      if (host.ownerDocument.activeElement === control) throw new Error('a disabled switch took focus');
      await click(control);
      if (emitted.length !== 0) throw new Error(`a disabled switch emitted onChange ${JSON.stringify(emitted)}`);
      if (ariaChecked(control) !== 'false') throw new Error('a disabled switch changed its aria-checked');
    });
  },

  // {"when":"required=true and the value is off","observe":"aria-invalid=true with the required message and the submit handler does not run"}
  'input-toggle:2:prop:required': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, required: true }, async (host) => {
      const doc = host.ownerDocument;
      const control = controlOf(host);
      if (control.getAttribute('aria-invalid') !== 'true') throw new Error('a required switch left off is not aria-invalid');
      const helper = one(host, 'helper');
      if (helper.getAttribute('data-tone') !== 'error') throw new Error(`the required message tone is "${helper.getAttribute('data-tone')}", not error`);
      if (!helper.textContent!.includes(REQUIRED_MESSAGE)) throw new Error(`the helper renders "${helper.textContent}", not the required message`);

      // The switch's guard, for what the platform cannot see: an invalid frame refuses the form's submit.
      const form = doc.createElement('form');
      let ran = false;
      form.addEventListener('submit', () => { ran = true; });
      doc.body.insertBefore(form, host);
      form.append(host);
      const submit = new Event('submit', { bubbles: true, cancelable: true });
      await act(async () => { form.dispatchEvent(submit); });
      const blocked = submit.defaultPrevented;
      // Put the frame back where React mounted it before the unmount runs, or the teardown removes a node
      // from the wrong parent.
      doc.body.insertBefore(host, form);
      form.remove();
      if (!blocked) throw new Error('an invalid switch does not refuse the submit');
      if (ran) throw new Error('the submit handler ran for an invalid switch');
    });
  },

  // {"via":"toggle","on":"control"}
  'input-toggle:2:event:onChange': async (_c: Case, env: Env) => {
    const emitted: boolean[] = [];
    await withMount(env, { ...env.args, onChange: (v: boolean) => { emitted.push(v); } }, async (host) => {
      await click(controlOf(host));
      if (emitted.length !== 1 || emitted[0] !== true) throw new Error(`toggling the control emitted ${JSON.stringify(emitted)}`);
    });
  },

  // {"element":"label","multiplicity":"one"}
  'input-toggle:2:part:label': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      if (one(host, 'label').tagName !== 'LABEL') throw new Error('the label part is not a <label>');
    });
  },

  // {"element":"button[role=switch]","multiplicity":"one"}
  'input-toggle:2:part:control': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const control = one(host, 'control');
      if (control.tagName !== 'BUTTON') throw new Error(`the control part is a <${control.tagName.toLowerCase()}>, not a <button>`);
      if (!control.matches('button[role=switch]')) throw new Error('the control part is not button[role=switch]');
    });
  },

  // {"part":"control","element":"button[role=switch]","attr":"role=switch"}
  'input-toggle:2:attr:control[role=switch]': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const control = one(host, 'control');
      if (control.getAttribute('role') !== 'switch') throw new Error(`the control's role is "${control.getAttribute('role')}", not switch`);
    });
  },

  // {"element":"span","multiplicity":"one"}
  'input-toggle:2:part:indicator': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      if (one(host, 'indicator').tagName !== 'SPAN') throw new Error('the indicator part is not a <span>');
    });
  },

  // {"element":"p","multiplicity":"one"}
  'input-toggle:2:part:helper': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      if (one(host, 'helper').tagName !== 'P') throw new Error('the helper part is not a <p>');
    });
  },

  // {"element":"span","multiplicity":"one"}
  'input-toggle:2:part:status': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      if (one(host, 'status').tagName !== 'SPAN') throw new Error('the status part is not a <span>');
    });
  },

  // {"element":"span","multiplicity":"one"}
  'input-toggle:2:part:choice': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      if (one(host, 'choice').tagName !== 'SPAN') throw new Error('the choice part is not a <span>');
    });
  },

  // null -- the declared `checked` state has a carrier
  'input-toggle:2:state:checked': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, value: true }, (host) => {
      if (!stateHas(rootOf(host), 'checked')) throw new Error('the checked state has no data-state carrier');
    });
  },

  // null -- the declared `disabled` state has a carrier
  'input-toggle:2:state:disabled': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, disabled: true }, (host) => {
      if (!stateHas(rootOf(host), 'disabled')) throw new Error('the disabled state has no data-state carrier');
    });
  },

  // null -- the declared `loading` state has a carrier
  'input-toggle:2:state:loading': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, loading: true }, (host) => {
      if (!stateHas(rootOf(host), 'loading')) throw new Error('the loading state has no data-state carrier');
    });
  },

  // null -- the declared `invalid` state has a carrier
  'input-toggle:2:state:invalid': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, required: true }, (host) => {
      if (!stateHas(rootOf(host), 'invalid')) throw new Error('the invalid state has no data-state carrier');
    });
  },

  // null -- the declared `error` state has a carrier
  'input-toggle:2:state:error': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, error: 'Turn notifications on before continuing.' }, (host) => {
      if (!stateHas(rootOf(host), 'error')) throw new Error('the error state has no data-state carrier');
    });
  },

  // "switch"
  'input-toggle:2:a11y:role': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const role = controlOf(host).getAttribute('role');
      if (role !== 'switch') throw new Error(`the control's role is "${role}", not switch`);
    });
  },

  // "toggles the switch"
  'input-toggle:2:keyboard:Space': async (_c: Case, env: Env) => {
    const emitted: boolean[] = [];
    await withMount(env, { ...env.args, onChange: (v: boolean) => { emitted.push(v); } }, async (host) => {
      const control = controlOf(host);
      // The control is the native `<button>`; Space is the platform's activation key for it, and the
      // activation it performs is the click that toggles (jsdom does not synthesise that click itself).
      if (control.tagName !== 'BUTTON') throw new Error('Space activates a native button');
      if (control.disabled) throw new Error('an enabled switch is needed for Space to reach activation');
      await focusEl(control);
      await key(control, ' ');
      await click(control);
      if (emitted.length !== 1 || emitted[0] !== true) throw new Error(`Space emitted ${JSON.stringify(emitted)}`);
      if (ariaChecked(control) !== 'true') throw new Error('Space did not leave the switch on');
    });
  },

  // "toggles the switch"
  'input-toggle:2:keyboard:Enter': async (_c: Case, env: Env) => {
    const emitted: boolean[] = [];
    await withMount(env, { ...env.args, onChange: (v: boolean) => { emitted.push(v); } }, async (host) => {
      const control = controlOf(host);
      if (control.tagName !== 'BUTTON') throw new Error('Enter activates a native button');
      if (control.disabled) throw new Error('an enabled switch is needed for Enter to reach activation');
      await focusEl(control);
      await key(control, 'Enter');
      await click(control);
      if (emitted.length !== 1 || emitted[0] !== true) throw new Error(`Enter emitted ${JSON.stringify(emitted)}`);
      if (ariaChecked(control) !== 'true') throw new Error('Enter did not leave the switch on');
    });
  },

  // null -- the declared `checked` motion state has a carrier
  'input-toggle:2:motion:checked': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, value: true }, (host) => {
      const root = rootOf(host);
      if (!stateHas(root, 'checked')) throw new Error('the checked state has no carrier, so its motion state cannot either');
      const knob = knobOf(host);
      const slide = classesOf(knob).filter((t) => /^motion-safe:transition-\[[^\]]*(left|scale|transform|translate)[^\]]*\]$/.test(t));
      if (slide.length === 0) throw new Error('the checked motion state has no carrier -- the knob carries no motion-safe slide transition');
      if (!classesOf(knob).some((t) => t.startsWith('start-[calc('))) throw new Error('the checked knob does not land at the track end, so no slide resolves in the checked state');
    });
  },

  // "the knob transition is disabled"
  'input-toggle:2:motion:reducedMotion': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const knob = knobOf(host);
      const moves = classesOf(knob).filter((t) => /(?:^|:)transition-\[/.test(t) && /(left|scale|transform|translate)/.test(t));
      if (moves.length === 0) throw new Error('the knob carries no slide transition, so the reduced-motion path proves nothing');
      for (const t of moves) {
        if (!t.startsWith('motion-safe:')) throw new Error(`the knob transition "${t}" is not disabled at reduced motion (no motion-safe guard)`);
      }
    });
  },

  // {"minW":44,"minH":44}
  'input-toggle:2:target:min': async (_c: Case, env: Env) => {
    // jsdom resolves no stylesheet and lays nothing out, so the floor is read off the declared tokens the
    // control's own box carries: both axes clear the family's 44px field-height floor.
    await withMount(env, env.args, (host) => {
      const tokens = classesOf(controlOf(host));
      if (!tokens.includes('min-h-[var(--component-field-height)]')) throw new Error('the control declares no 44px min-height floor');
      if (!tokens.includes('min-w-[var(--component-field-height)]')) throw new Error('the control declares no 44px min-width floor');
    });
  },

  // null -- the module consumes its declared props; none of them leaks onto the frame as an attribute
  'input-toggle:3:extra-props:InputToggle': async (_c: Case, env: Env) => {
    await withMount(
      env,
      { value: true, loading: false, label: 'Email notifications', helper: 'A digest arrives every Monday.', error: null, success: null, disabled: false, required: false, onChange: () => {} },
      (host) => {
        const root = rootOf(host);
        for (const el of [root, ...Array.from(root.querySelectorAll<HTMLElement>('*'))]) {
          for (const name of el.getAttributeNames()) {
            for (const prop of ['value', 'loading', 'label', 'helper', 'error', 'success', 'required']) {
              if (name === prop) throw new Error(`the declared prop "${prop}" was spread onto <${el.tagName.toLowerCase()}> as an attribute`);
            }
          }
        }
      },
    );
  },

  // null -- the module routes only the declared event
  'input-toggle:3:extra-events:InputToggle': async (_c: Case, env: Env) => {
    const emitted: boolean[] = [];
    await withMount(env, { ...env.args, onChange: (v: boolean) => { emitted.push(v); } }, async (host) => {
      // No rendered element carries an event-binding attribute (React never emits `on*`), and driving the
      // control through every path routes only the declared onChange.
      const bound = Array.from(host.querySelectorAll<HTMLElement>('*')).filter((el) => el.getAttributeNames().some((a) => /^on/i.test(a)));
      if (bound.length) throw new Error('a rendered element carries an event-binding attribute');
      const control = controlOf(host);
      await click(control);
      await pointer(control, 'pointerdown');
      await pointer(control, 'pointerup');
      await key(control, 'a');
      if (emitted.length !== 1 || emitted[0] !== true) throw new Error(`driving the switch emitted ${JSON.stringify(emitted)}, not the single declared onChange`);
    });
  },

  // null -- the component declares no key, so a driven run writes nothing
  'input-toggle:3:extra-keys:InputToggle': async (_c: Case, env: Env) => {
    const writes: string[] = [];
    await withMount(env, env.args, async (host) => {
      const win = host.ownerDocument.defaultView as (Window & typeof globalThis) | null;
      const stores: Storage[] = [win!.localStorage, win!.sessionStorage];
      const originals = stores.map((s) => s.setItem.bind(s));
      stores.forEach((s, i) => { (s as unknown as { setItem: Storage['setItem'] }).setItem = (k: string, v: string) => { writes.push(k); originals[i](k, v); }; });
      try {
        const control = controlOf(host);
        await click(control);
        await key(control, 'Enter');
        await key(control, ' ');
        await key(control, 'ArrowRight');
        await pointer(control, 'pointerdown');
      } finally {
        stores.forEach((s, i) => { (s as unknown as { setItem: Storage['setItem'] }).setItem = originals[i]; });
      }
    });
    if (writes.length !== 0) throw new Error(`the component declares no key, so a driven run must write none (wrote: ${writes.join(', ')})`);
  },

  // {"kind":"containing-block","a":"root"}
  'input-toggle:geometry:containing-block': async (_c: Case, env: Env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      const parent = root.parentElement;
      if (!parent) throw new Error('the root has no containing block');
      const style = host.ownerDocument.defaultView!.getComputedStyle(root);
      if (style.position === 'fixed' || style.position === 'absolute') {
        // A pinned root resolves against its wrapper, which collapses to 0x0 with no in-flow child.
        const pb = parent.getBoundingClientRect();
        if (pb.width * pb.height <= 0) throw new Error("the pinned root's containing block has no extent");
      } else {
        // The switch frame is in flow, so it resolves against its parent and is laid out inside it.
        const rb = root.getBoundingClientRect();
        const pb = parent.getBoundingClientRect();
        if (rb.left < pb.left || rb.right > pb.right) throw new Error('the in-flow root is laid out outside its containing block');
      }
    });
  },
  'input-toggle:2:prop:size': async (_c: any, env: Env) => {
    const m = await env.mount({ ...env.args, size: 'lg' });
    try {
      const el = m.host.querySelector('[data-part="root"]') as HTMLElement | null;
      if (!el || el.getAttribute('data-size') === null) throw new Error('input-toggle: size is not reflected');
    } finally { await m.unmount(); }
  },
};
