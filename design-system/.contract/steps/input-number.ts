// Steps for input-number: one per prose fact. Each asserts the fact its own case states -- the declared
// value is written into the test, and the case that owns the fact is the one that asserts it. Imports only
// the runner, React's `act` and the declared component module (never an undeclared export of it).
import { expect } from 'vitest';
import { act } from 'react';
import type { Case, Env, Step } from '../runtime';

/** The message the field family's own catalogue carries for a required field left empty (core/input-number/core.ts MESSAGES.required). */
const REQUIRED_MESSAGE = 'This field is required';
/** The 44px floor the contract declares (target.minW/minH), carried by the library's own field-height token. */
const FLOOR_TOKEN = 'var(--component-field-height)';

/** A part by its declared name, or a throw naming what is missing. */
const part = (host: HTMLElement, name: string): HTMLElement => {
  const el = host.querySelector<HTMLElement>(`[data-part="${name}"]`);
  if (!el) throw new Error(`no [data-part="${name}"] in the frame`);
  return el;
};
const root = (host: HTMLElement): HTMLElement => part(host, 'root');
const control = (host: HTMLElement): HTMLInputElement => part(host, 'control') as HTMLInputElement;
const allParts = (host: HTMLElement, name: string): NodeListOf<HTMLElement> => host.querySelectorAll<HTMLElement>(`[data-part="${name}"]`);
const tokens = (el: Element): string[] => String(el.className ?? '').split(/\s+/).filter(Boolean);

/** React 19's value tracker de-duplicates a plain `el.value = text`, so a control's value is set through the prototype setter. */
const setValue = async (el: HTMLInputElement, text: string): Promise<void> => {
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(el, text);
    el.dispatchEvent(new Event('input', { bubbles: true }));
  });
};

/** The stepper triggers, each carrying its direction. */
const triggers = (host: HTMLElement): HTMLButtonElement[] => [...allParts(host, 'trigger')] as HTMLButtonElement[];
const stepper = (host: HTMLElement, dir: 'up' | 'down'): HTMLButtonElement => {
  const el = host.querySelector<HTMLButtonElement>(`button[data-part="trigger"][data-dir="${dir}"]`);
  if (!el) throw new Error(`no ${dir} stepper trigger in the frame`);
  return el;
};

const key = async (el: HTMLElement, k: string): Promise<void> => {
  await act(async () => { el.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true })); });
};

const withMount = async (env: Env, args: Record<string, unknown>, run: (host: HTMLElement) => Promise<void> | void): Promise<void> => {
  const { host, unmount } = await env.mount(args);
  try { await run(host); } finally { await unmount(); }
};

/** A full interaction: into the field, a typed change, out of it, a stepper click and a stepper key -- every path a callback could ride. */
const drive = async (host: HTMLElement): Promise<void> => {
  const c = control(host);
  await act(async () => { c.focus(); });
  await setValue(c, '42');
  await act(async () => { c.blur(); });
  await act(async () => { stepper(host, 'up').click(); });
  await key(c, 'ArrowUp');
};

export const steps: Record<string, Step> = {
  // {"when":"the increment trigger is activated","observe":"onChange fires with the previous value plus step"}
  'input-number:2:prop:value': async (_c: Case, env: Env) => {
    const emitted: Array<number | null> = [];
    await withMount(env, { label: 'Quantity', value: 1234.5, precision: 2, step: 1, min: 0, max: 10000, onChange: (v: number | null) => emitted.push(v) }, async (host) => {
      const c = control(host);
      expect(c.value, 'the control renders the value it was handed').toBe('1,234.50');
      await act(async () => { stepper(host, 'up').click(); });
      expect(emitted.at(-1), 'the increment trigger emits the previous value plus step').toBe(1235.5);
      expect(c.value, 'the control follows the value it emitted').toBe('1,235.50');
    });
  },
  // {"when":"value is below min","observe":"aria-invalid=true and the red error state renders"}
  'input-number:2:prop:min': async (_c: Case, env: Env) => {
    await withMount(env, { value: -5, min: 0, max: 10000, precision: 2, onChange: () => {} }, async (host) => {
      const c = control(host);
      expect(c.getAttribute('aria-invalid'), 'a value below min reads invalid').toBe('true');
      expect(root(host).getAttribute('data-state') ?? '', 'the frame is in the invalid state').toContain('invalid');
      expect(tokens(c).some((t) => t.includes('component-field-border-invalid')), 'the control draws the red (invalid) frame').toBe(true);
    });
  },
  // {"when":"value is above max","observe":"aria-invalid=true and the red error state renders"}
  'input-number:2:prop:max': async (_c: Case, env: Env) => {
    await withMount(env, { value: 25000, min: 0, max: 10000, precision: 2, onChange: () => {} }, async (host) => {
      const c = control(host);
      expect(c.getAttribute('aria-invalid'), 'a value above max reads invalid').toBe('true');
      expect(root(host).getAttribute('data-state') ?? '', 'the frame is in the invalid state').toContain('invalid');
      expect(tokens(c).some((t) => t.includes('component-field-border-invalid')), 'the control draws the red (invalid) frame').toBe(true);
    });
  },
  // {"when":"step=5 and the increment trigger is activated","observe":"the value increases by 5"}
  'input-number:2:prop:step': async (_c: Case, env: Env) => {
    const emitted: Array<number | null> = [];
    await withMount(env, { label: 'Quantity', value: 10, step: 5, min: 0, max: 100, onChange: (v: number | null) => emitted.push(v) }, async (host) => {
      await act(async () => { stepper(host, 'up').click(); });
      expect(emitted.at(-1), 'the increment trigger advances by the declared step').toBe(15);
      expect(control(host).value, 'and the control renders the new value').toBe('15');
    });
  },
  // {"when":"precision=2","observe":"the rendered value carries at most 2 decimal places"}
  'input-number:2:prop:precision': async (_c: Case, env: Env) => {
    await withMount(env, { value: 1234.567, precision: 2, onChange: () => {} }, async (host) => {
      const text = control(host).value;
      expect(text).toBe('1,234.57');
      expect((text.split('.')[1] ?? '').length, 'at most 2 decimal places').toBeLessThanOrEqual(2);
    });
  },
  // {"when":"force_locale is unset","observe":"the number renders in country's locale"}
  'input-number:2:prop:force_locale': async (_c: Case, env: Env) => {
    await withMount(env, { value: 1234.56, precision: 2, country: 'BR', onChange: () => {} }, async (host) => {
      // force_locale unset => the country's own locale (pt-BR): group '.', decimal ','.
      expect(control(host).value, "with force_locale unset the number renders in country's locale").toBe('1.234,56');
    });
  },
  // {"when":"country='BR' and force_locale is unset","observe":"the number renders and parses in pt-BR (1.234,56); force_locale, when set, wins over country's locale"}
  'input-number:2:prop:country': async (_c: Case, env: Env) => {
    await withMount(env, { value: 1234.56, precision: 2, country: 'BR', onChange: () => {} }, async (host) => {
      expect(control(host).value, 'country BR renders pt-BR separators').toBe('1.234,56');
    });
    const emitted: Array<number | null> = [];
    await withMount(env, { value: 0, precision: 2, country: 'BR', onChange: (v: number | null) => emitted.push(v) }, async (host) => {
      await setValue(control(host), '1.234,56');
      expect(emitted.at(-1), 'country BR parses pt-BR text (1.234,56)').toBe(1234.56);
    });
    await withMount(env, { value: 1234.56, precision: 2, country: 'BR', force_locale: 'en-US', onChange: () => {} }, async (host) => {
      expect(control(host).value, "force_locale wins over country's locale").toBe('1,234.56');
    });
  },
  // {"when":"steppers=false","observe":"the control renders with no trigger parts and steps only via ArrowUp/ArrowDown"}
  'input-number:2:prop:steppers': async (_c: Case, env: Env) => {
    const emitted: Array<number | null> = [];
    await withMount(env, { value: 10, step: 1, min: 0, max: 100, steppers: false, onChange: (v: number | null) => emitted.push(v) }, async (host) => {
      expect(allParts(host, 'trigger').length, 'steppers=false renders no trigger parts').toBe(0);
      const c = control(host);
      await key(c, 'ArrowUp');
      expect(emitted.at(-1), 'the control still steps via ArrowUp').toBe(11);
      expect(c.value).toBe('11');
      await key(c, 'ArrowDown');
      expect(emitted.at(-1), 'and via ArrowDown').toBe(10);
    });
  },
  // {"when":"label is set","observe":"the control's accessible name equals label via the label element's for/id association"}
  'input-number:2:prop:label': async (_c: Case, env: Env) => {
    await withMount(env, { label: 'Quantity', onChange: () => {} }, async (host) => {
      const label = host.querySelector<HTMLLabelElement>('label[data-part="label"]');
      if (!label) throw new Error('no label[data-part="label"] in the frame');
      const c = control(host);
      expect(c.id, 'the control carries a stable id').not.toBe('');
      expect(label.htmlFor, 'the label is bound to the control by for/id').toBe(c.id);
      expect(label.textContent).toContain('Quantity');
    });
  },
  // {"when":"helper is set","observe":"the helper part renders its text and the control's aria-describedby points at it"}
  'input-number:2:prop:helper': async (_c: Case, env: Env) => {
    await withMount(env, { helper: 'Units in stock', onChange: () => {} }, async (host) => {
      const h = part(host, 'helper');
      const c = control(host);
      expect(h.textContent, 'the helper part renders its text').toBe('Units in stock');
      expect(h.getAttribute('data-tone')).toBe('helper');
      expect((c.getAttribute('aria-describedby') ?? '').split(/\s+/), "the control's aria-describedby points at the helper").toContain(h.id);
    });
  },
  // {"when":"error is set","observe":"the control carries aria-invalid=true and the helper part renders the message in the error tone"}
  'input-number:2:prop:error': async (_c: Case, env: Env) => {
    await withMount(env, { error: 'This quantity is not available', onChange: () => {} }, async (host) => {
      const c = control(host);
      const h = part(host, 'helper');
      expect(c.getAttribute('aria-invalid')).toBe('true');
      expect(h.getAttribute('data-tone'), 'the helper paints the error tone').toBe('error');
      expect(h.textContent).toBe('This quantity is not available');
    });
  },
  // {"when":"success is set","observe":"the status part renders the success message and announces it, and the control's aria-describedby points at it while it shows; where a component declares no status part, the helper part renders it instead"}
  'input-number:2:prop:success': async (_c: Case, env: Env) => {
    await withMount(env, { success: 'Saved!', onChange: () => {} }, async (host) => {
      // input-number declares no `status` part, so the helper part renders the success message.
      expect(allParts(host, 'status').length, 'no status part is declared').toBe(0);
      const h = part(host, 'helper');
      const c = control(host);
      expect(h.getAttribute('data-tone'), 'the helper paints the success tone').toBe('success');
      expect(h.textContent).toBe('Saved!');
      expect(h.getAttribute('aria-live'), 'the helper is the live region that announces it').toBe('polite');
      expect((c.getAttribute('aria-describedby') ?? '').split(/\s+/), 'the control points at it while it shows').toContain(h.id);
    });
  },
  // {"when":"disabled=true","observe":"the control is not focusable, the stepper triggers are inert and no onChange fires"}
  'input-number:2:prop:disabled': async (_c: Case, env: Env) => {
    const emitted: Array<number | null> = [];
    await withMount(env, { label: 'Quantity', value: 5, disabled: true, onChange: (v: number | null) => emitted.push(v) }, async (host) => {
      const c = control(host);
      expect(c.disabled, 'the control is natively disabled').toBe(true);
      await act(async () => { c.focus(); });
      expect(host.ownerDocument.activeElement, 'a disabled control refuses focus').not.toBe(c);
      const steppers = triggers(host);
      expect(steppers.length).toBeGreaterThan(0);
      expect(steppers.every((b) => b.disabled), 'the stepper triggers are inert').toBe(true);
      await act(async () => { steppers.forEach((b) => b.click()); });
      await key(c, 'ArrowUp');
      expect(emitted.length, 'a disabled field emits no change').toBe(0);
    });
  },
  // {"when":"required=true and the value is empty","observe":"aria-invalid=true with the required message and the submit handler does not run"}
  'input-number:2:prop:required': async (_c: Case, env: Env) => {
    await withMount(env, { required: true, value: null, onChange: () => {} }, async (host) => {
      const c = control(host);
      // Blur marks the field touched, which is when a required-empty value validates.
      await act(async () => { c.focus(); });
      await act(async () => { c.blur(); });
      expect(c.getAttribute('aria-invalid'), 'the empty required field is invalid once touched').toBe('true');
      expect(part(host, 'helper').getAttribute('data-tone')).toBe('error');
      expect(part(host, 'helper').textContent).toBe(REQUIRED_MESSAGE);
      // The control is natively `required`, so the platform's own constraint validation refuses the submit:
      // requestSubmit on an invalid form never fires a submit event, so a submit handler never runs.
      const doc = host.ownerDocument;
      const rootEl = root(host);
      const holder = rootEl.parentElement as HTMLElement;
      const form = doc.createElement('form');
      let ran = false;
      form.addEventListener('submit', (e) => { ran = true; e.preventDefault(); });
      holder.insertBefore(form, rootEl);
      form.append(rootEl);
      expect(form.checkValidity(), 'the platform reports the empty required field invalid').toBe(false);
      await act(async () => { form.requestSubmit(); });
      expect(ran, 'the submit handler does not run').toBe(false);
      // Put the frame back where the mount owns it before the unmount tears it down.
      holder.insertBefore(rootEl, form);
      form.remove();
    });
  },
  // {"via":"change","on":"control"}
  'input-number:2:event:onChange': async (_c: Case, env: Env) => {
    const emitted: Array<number | null> = [];
    await withMount(env, { onChange: (v: number | null) => emitted.push(v) }, async (host) => {
      await setValue(control(host), '42');
      expect(emitted, 'a change on the control fires onChange with the emitted number').toEqual([42]);
    });
  },
  // {"element":"label","multiplicity":"one"}
  'input-number:2:part:label': async (_c: Case, env: Env) => {
    // The declared `label` part is the label ELEMENT; the composed stepper buttons carry their own
    // primitive's `label` span, so the read is scoped to the declared element, exactly one.
    await withMount(env, env.args, async (host) => {
      const labels = host.querySelectorAll<HTMLElement>('label[data-part="label"]');
      expect(labels.length, 'exactly one label element carries data-part="label"').toBe(1);
      expect(labels[0]!.tagName).toBe('LABEL');
    });
  },
  // {"element":"input[type=text][inputmode=decimal][role=spinbutton]","multiplicity":"one"}
  'input-number:2:part:control': async (_c: Case, env: Env) => {
    await withMount(env, env.args, async (host) => {
      const list = host.querySelectorAll<HTMLElement>('[data-part="control"]');
      expect(list.length, 'exactly one control part').toBe(1);
      expect(list[0]!.tagName).toBe('INPUT');
      expect(list[0]!.matches('input[type=text][inputmode=decimal][role=spinbutton]'), 'the control is the declared element').toBe(true);
    });
  },
  // {"part":"control","element":"input[type=text][inputmode=decimal][role=spinbutton]","attr":"type=text"}
  'input-number:2:attr:control[type=text]': async (_c: Case, env: Env) => {
    await withMount(env, env.args, async (host) => { expect(control(host).getAttribute('type')).toBe('text'); });
  },
  // {"part":"control","element":"input[type=text][inputmode=decimal][role=spinbutton]","attr":"inputmode=decimal"}
  'input-number:2:attr:control[inputmode=decimal]': async (_c: Case, env: Env) => {
    await withMount(env, env.args, async (host) => { expect(control(host).getAttribute('inputmode')).toBe('decimal'); });
  },
  // {"part":"control","element":"input[type=text][inputmode=decimal][role=spinbutton]","attr":"role=spinbutton"}
  'input-number:2:attr:control[role=spinbutton]': async (_c: Case, env: Env) => {
    await withMount(env, env.args, async (host) => { expect(control(host).getAttribute('role')).toBe('spinbutton'); });
  },
  // {"element":"button","multiplicity":"many"}
  'input-number:2:part:trigger': async (_c: Case, env: Env) => {
    await withMount(env, env.args, async (host) => {
      const list = triggers(host);
      expect(list.length, 'one trigger per stepper direction (many)').toBe(2);
      expect(list.every((b) => b.tagName === 'BUTTON'), 'every trigger is a button').toBe(true);
    });
  },
  // {"element":"p","multiplicity":"one"}
  'input-number:2:part:helper': async (_c: Case, env: Env) => {
    await withMount(env, env.args, async (host) => {
      expect(allParts(host, 'helper').length, 'exactly one helper part').toBe(1);
      expect(part(host, 'helper').tagName).toBe('P');
    });
  },
  // null -- the `disabled` state is carried while disabled=true.
  'input-number:2:state:disabled': async (_c: Case, env: Env) => {
    await withMount(env, { disabled: false, onChange: () => {} }, async (host) => {
      expect(root(host).getAttribute('data-state') ?? '', 'no disabled carrier while the arg is false').not.toContain('disabled');
    });
    await withMount(env, { disabled: true, onChange: () => {} }, async (host) => {
      expect(root(host).getAttribute('data-state') ?? '').toContain('disabled');
    });
  },
  // null -- the `invalid` state is carried by a value outside min/max.
  'input-number:2:state:invalid': async (_c: Case, env: Env) => {
    await withMount(env, { value: 150, min: 0, max: 100, onChange: () => {} }, async (host) => {
      expect(root(host).getAttribute('data-state') ?? '').toContain('invalid');
      expect(control(host).getAttribute('aria-invalid')).toBe('true');
    });
  },
  // null -- the `error` state is carried while a consumer error is set.
  'input-number:2:state:error': async (_c: Case, env: Env) => {
    await withMount(env, { error: 'This quantity is not available', onChange: () => {} }, async (host) => {
      expect(root(host).getAttribute('data-state') ?? '').toContain('error');
      expect(control(host).getAttribute('aria-invalid')).toBe('true');
    });
  },
  // "spinbutton"
  'input-number:2:a11y:role': async (_c: Case, env: Env) => {
    await withMount(env, env.args, async (host) => { expect(control(host).getAttribute('role')).toBe('spinbutton'); });
  },
  // "increments by step"
  'input-number:2:keyboard:ArrowUp': async (_c: Case, env: Env) => {
    const emitted: Array<number | null> = [];
    await withMount(env, { value: 50, step: 5, min: 0, max: 100, onChange: (v: number | null) => emitted.push(v) }, async (host) => {
      const c = control(host);
      await key(c, 'ArrowUp');
      expect(emitted.at(-1), 'ArrowUp increments by step').toBe(55);
      expect(c.value).toBe('55');
    });
  },
  // "decrements by step"
  'input-number:2:keyboard:ArrowDown': async (_c: Case, env: Env) => {
    const emitted: Array<number | null> = [];
    await withMount(env, { value: 50, step: 5, min: 0, max: 100, onChange: (v: number | null) => emitted.push(v) }, async (host) => {
      const c = control(host);
      await key(c, 'ArrowDown');
      expect(emitted.at(-1), 'ArrowDown decrements by step').toBe(45);
      expect(c.value).toBe('45');
    });
  },
  // "sets the value to min"
  'input-number:2:keyboard:Home': async (_c: Case, env: Env) => {
    const emitted: Array<number | null> = [];
    await withMount(env, { value: 50, step: 5, min: 0, max: 100, onChange: (v: number | null) => emitted.push(v) }, async (host) => {
      const c = control(host);
      await key(c, 'Home');
      expect(emitted.at(-1), 'Home sets the value to min').toBe(0);
      expect(c.value).toBe('0');
    });
  },
  // "sets the value to max"
  'input-number:2:keyboard:End': async (_c: Case, env: Env) => {
    const emitted: Array<number | null> = [];
    await withMount(env, { value: 50, step: 5, min: 0, max: 100, onChange: (v: number | null) => emitted.push(v) }, async (host) => {
      const c = control(host);
      await key(c, 'End');
      expect(emitted.at(-1), 'End sets the value to max').toBe(100);
      expect(c.value).toBe('100');
    });
  },
  // "no motion" -- with reduced motion preferred, nothing animates.
  'input-number:2:motion:reducedMotion': async (_c: Case, env: Env) => {
    const real = window.matchMedia;
    window.matchMedia = ((query: string) => ({
      matches: /reduced-motion/.test(query), media: query, onchange: null,
      addEventListener: () => {}, removeEventListener: () => {},
      addListener: () => {}, removeListener: () => {}, dispatchEvent: () => false,
    })) as unknown as typeof window.matchMedia;
    try {
      await withMount(env, { label: 'Quantity', helper: 'Units in stock', onChange: () => {} }, async (host) => {
        const running = (typeof document.getAnimations === 'function' ? document.getAnimations() : [])
          .filter((a) => a.playState === 'running');
        expect(running.length, 'no animation is running under reduced motion').toBe(0);
        for (const el of [root(host), ...Array.from(root(host).querySelectorAll<HTMLElement>('*'))]) {
          expect(el.style.animation, 'no inline animation').toBe('');
          expect(el.style.transition, 'no inline transition').toBe('');
        }
      });
    } finally { window.matchMedia = real; }
  },
  // {"minW":44,"minH":44} -- jsdom has no layout, so the 44px floor is read off the control's own box: the
  // token tokens.css sets to 44px binds both min-height and min-width.
  'input-number:2:target:min': async (_c: Case, env: Env) => {
    await withMount(env, env.args, async (host) => {
      const cls = tokens(control(host));
      expect(cls, 'the control declares the 44px min-height floor').toContain(`min-h-[${FLOOR_TOKEN}]`);
      expect(cls, 'the control declares the 44px min-width floor').toContain(`min-w-[${FLOOR_TOKEN}]`);
    });
  },
  // null -- no prop beyond props[] is required: the declared surface renders on defaults alone, and the
  // declared props are consumed by the component, never spread onto the frame as attributes.
  'input-number:3:extra-props:InputNumber': async (_c: Case, env: Env) => {
    // `value` is the control's own rendered attribute, so it is excluded; every other declared prop must be
    // consumed by the component rather than spread onto the frame as a raw attribute.
    const declaredProps = ['min', 'max', 'step', 'precision', 'presentation', 'currency', 'force_locale', 'country', 'steppers', 'helper', 'error', 'success', 'label'];
    await withMount(env, {
      label: 'Quantity', value: 5, min: 0, max: 100, step: 1, precision: 2, presentation: 'number', currency: null,
      force_locale: null, country: 'US', steppers: true, helper: 'Units', error: null, success: null, onChange: () => {},
    }, async (host) => {
      const rootEl = root(host);
      expect(rootEl.getAttribute('data-ui'), 'the declared surface renders on defaults alone').toBe('input-number');
      expect(allParts(host, 'control').length).toBe(1);
      for (const el of [rootEl, control(host)]) {
        const names = el.getAttributeNames();
        for (const p of declaredProps) {
          expect(names, `the declared prop "${p}" is consumed, not left on the frame as an attribute`).not.toContain(p);
        }
      }
    });
  },
  // null -- record every callback the component invokes while driven; the set equals events[] (onChange).
  'input-number:3:extra-events:InputNumber': async (_c: Case, env: Env) => {
    const fired: string[] = [];
    const spy = (name: string) => (..._a: unknown[]) => { fired.push(name); };
    await withMount(env, {
      label: 'Quantity', value: 5, step: 1, min: 0, max: 100,
      onChange: spy('onChange'),
      onValueChange: spy('onValueChange'),
      onCommit: spy('onCommit'),
      onChangeText: spy('onChangeText'),
      onStep: spy('onStep'),
    }, async (host) => { await drive(host); });
    expect(fired, 'the declared event fired').toContain('onChange');
    expect(fired.filter((n) => n !== 'onChange'), 'no callback outside the declared events fired').toEqual([]);
  },
  // null -- keys[] is empty: a driven run writes no storage key.
  'input-number:3:extra-keys:InputNumber': async (_c: Case, env: Env) => {
    const writes: string[] = [];
    const proto = Storage.prototype;
    const orig = proto.setItem;
    proto.setItem = function (this: Storage, key: string, value: string) { writes.push(String(key)); return orig.call(this, key, value); };
    try {
      await withMount(env, { label: 'Quantity', value: 5, step: 1, min: 0, max: 100, onChange: () => {} }, async (host) => {
        await drive(host);
      });
      expect(writes, 'a component that declares no key writes none').toEqual([]);
    } finally { proto.setItem = orig; }
  },
  // {"kind":"containing-block","a":"root"} -- the root is the box its parts are laid in, and the
  // absolutely-positioned decorations resolve against it, so nothing escapes to the page.
  'input-number:geometry:containing-block': async (_c: Case, env: Env) => {
    await withMount(env, { label: 'Quantity', helper: 'Units in stock', onChange: () => {} }, async (host) => {
      const rootEl = root(host);
      expect(host.ownerDocument.body.contains(rootEl)).toBe(true);
      for (const name of ['label', 'control', 'helper']) {
        expect(rootEl.contains(part(host, name)), `the ${name} part is drawn inside the root`).toBe(true);
      }
      const positioned = tokens(rootEl).some((t) => t === 'relative' || t === 'absolute' || t === 'fixed' || t === 'sticky');
      const escapees = Array.from(rootEl.querySelectorAll<HTMLElement>('*')).filter((el) => tokens(el).some((t) => t === 'absolute' || t === 'fixed'));
      expect(escapees.length === 0 || positioned, 'a part out of flow needs the root to establish a containing block').toBe(true);
    });
  },
};
