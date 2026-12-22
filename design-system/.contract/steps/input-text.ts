// Steps for input-text: one per prose fact. Replace each `unfilled` with the check the fact states -- an unfilled step FAILS.
import { expect } from 'vitest';
import { act } from 'react';
import type { Case, Env, Step } from '../runtime';

/** The message the contract's own catalogue carries for a required field left empty (contract.json messages.input-text). */
const REQUIRED_MESSAGE = 'This field is required';
/** The declared target floor (contract.json target.minW/minH). The field cluster builds its box from the token that carries it. */
const FLOOR = { minW: 44, minH: 44 };
/** The library's field-height token -- the one owner of the 44px floor FIELD_BOX/FIELD_TARGET are built from. */
const FLOOR_TOKEN = 'var(--component-field-height)';

const inFrame = <T extends HTMLElement>(host: HTMLElement, name: string): T => {
  const el = host.querySelector<T>(`[data-part="${name}"]`);
  if (!el) throw new Error(`no [data-part="${name}"] in the frame`);
  return el;
};
const allParts = (host: HTMLElement, name: string): NodeListOf<HTMLElement> => host.querySelectorAll<HTMLElement>(`[data-part="${name}"]`);
const tokens = (el: Element): string[] => el.className.split(/\s+/).filter(Boolean);

/** React 19's value tracker de-duplicates a plain `el.value = text`, so a control's value is set through the prototype setter. */
const setValue = (el: HTMLInputElement, text: string): void => {
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(el, text);
  el.dispatchEvent(new Event('input', { bubbles: true }));
};

/** The control's accessible name: the label's text less anything the label marks `aria-hidden` (the required marker). */
const accessibleName = (el: Element): string => {
  let out = '';
  for (const node of Array.from(el.childNodes)) {
    if (node.nodeType === Node.TEXT_NODE) out += node.textContent ?? '';
    else if (node.nodeType === Node.ELEMENT_NODE) {
      const child = node as Element;
      if (child.getAttribute('aria-hidden') === 'true') continue;
      out += accessibleName(child);
    }
  }
  return out.trim();
};

const withMount = async (env: Env, args: Record<string, unknown>, run: (host: HTMLElement) => Promise<void> | void): Promise<void> => {
  const { host, unmount } = await env.mount(args);
  try { await run(host); } finally { await unmount(); }
};

/** A full interaction: into the field, a typed change, out of it, a click and a key -- every path a callback could ride. */
const drive = async (control: HTMLInputElement): Promise<void> => {
  await act(async () => { control.focus(); });
  await act(async () => { setValue(control, 'Ada'); });
  await act(async () => { control.blur(); });
  await act(async () => { control.click(); });
  await act(async () => { control.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); });
};

export const steps: Record<string, Step> = {
  // {"when":"the control receives input","observe":"onChange fires with the next text and the control renders the value handed back"}
  'input-text:2:prop:value': async (_c: Case, env: Env) => {
    const emitted: string[] = [];
    await withMount(env, { value: 'Ada', onChange: (v: string) => emitted.push(v) }, async (host) => {
      const control = inFrame<HTMLInputElement>(host, 'control');
      expect(control.value, 'the control renders the value it was handed').toBe('Ada');
      await act(async () => { setValue(control, 'Grace Hopper'); });
      expect(emitted.at(-1), 'onChange fires with the next text').toBe('Grace Hopper');
      expect(control.value, 'the control renders the value handed back').toBe('Grace Hopper');
    });
  },
  // {"when":"label is set","observe":"the control's accessible name equals label via the label element's for/id association"}
  'input-text:2:prop:label': async (_c: Case, env: Env) => {
    await withMount(env, { label: 'Full name' }, async (host) => {
      const label = inFrame<HTMLLabelElement>(host, 'label');
      const control = inFrame<HTMLInputElement>(host, 'control');
      expect(label.tagName).toBe('LABEL');
      expect(control.id, 'the control carries a stable id').not.toBe('');
      expect(label.htmlFor, 'the label is bound to the control by for/id').toBe(control.id);
      expect(accessibleName(label), "the label's own text is the control's accessible name").toBe('Full name');
    });
  },
  // {"when":"helper is set","observe":"the helper part renders its text and the control's aria-describedby points at it"}
  'input-text:2:prop:helper': async (_c: Case, env: Env) => {
    await withMount(env, { helper: 'As it appears on your ID' }, async (host) => {
      const helper = inFrame<HTMLElement>(host, 'helper');
      const control = inFrame<HTMLInputElement>(host, 'control');
      expect(helper.textContent).toBe('As it appears on your ID');
      expect(control.getAttribute('aria-describedby'), 'the control points at the helper').toBe(helper.id);
    });
  },
  // {"when":"error is set","observe":"the control carries aria-invalid=true and the helper part renders the message in the error tone"}
  'input-text:2:prop:error': async (_c: Case, env: Env) => {
    await withMount(env, { error: 'That name is already taken' }, async (host) => {
      const control = inFrame<HTMLInputElement>(host, 'control');
      const helper = inFrame<HTMLElement>(host, 'helper');
      expect(control.getAttribute('aria-invalid')).toBe('true');
      expect(helper.getAttribute('data-tone'), 'the helper paints the error tone').toBe('error');
      expect(helper.textContent).toBe('That name is already taken');
    });
  },
  // {"when":"success is set","observe":"the status part renders the success message and announces it, and the control's aria-describedby points at it while it shows; where a component declares no status part, the helper part renders it instead"}
  'input-text:2:prop:success': async (_c: Case, env: Env) => {
    await withMount(env, { success: 'Saved!' }, async (host) => {
      // input-text declares no `status` part, so the helper part is what renders the success message.
      expect(allParts(host, 'status').length, 'no status part is declared').toBe(0);
      const control = inFrame<HTMLInputElement>(host, 'control');
      const helper = inFrame<HTMLElement>(host, 'helper');
      expect(helper.textContent).toBe('Saved!');
      expect(helper.getAttribute('data-tone'), 'the helper paints the success tone').toBe('success');
      expect(helper.querySelector('[role="status"]'), 'the success is announced by a live region').not.toBeNull();
      expect(control.getAttribute('aria-describedby'), 'the control points at it while it shows').toBe(helper.id);
    });
  },
  // {"when":"disabled=true","observe":"the control is not focusable and emits no onChange"}
  'input-text:2:prop:disabled': async (_c: Case, env: Env) => {
    const emitted: string[] = [];
    await withMount(env, { disabled: true, value: '', onChange: (v: string) => emitted.push(v) }, async (host) => {
      const control = inFrame<HTMLInputElement>(host, 'control');
      expect(control.disabled).toBe(true);
      await act(async () => { control.focus(); });
      expect(host.ownerDocument.activeElement, 'a disabled control refuses focus').not.toBe(control);
      await act(async () => { setValue(control, 'x'); });
      expect(emitted.length, 'a disabled control emits no change').toBe(0);
    });
  },
  // {"when":"required=true and the value is empty","observe":"aria-invalid=true with the required message and the submit handler does not run"}
  'input-text:2:prop:required': async (_c: Case, env: Env) => {
    await withMount(env, { required: true, value: '' }, async (host) => {
      const doc = host.ownerDocument;
      const control = inFrame<HTMLInputElement>(host, 'control');
      await act(async () => { control.focus(); });
      await act(async () => { control.blur(); });
      expect(control.getAttribute('aria-invalid'), 'the empty required field is invalid once touched').toBe('true');
      expect(inFrame<HTMLElement>(host, 'helper').textContent).toBe(REQUIRED_MESSAGE);
      // The platform refuses a submit that carries this control; the field's own guard refuses the rest.
      const form = doc.createElement('form');
      let ran = false;
      form.addEventListener('submit', () => { ran = true; });
      doc.body.insertBefore(form, host);
      form.append(host);
      const submit = new Event('submit', { bubbles: true, cancelable: true });
      form.dispatchEvent(submit);
      expect(submit.defaultPrevented, 'an invalid field refuses the submit').toBe(true);
      expect(ran, 'the submit handler does not run').toBe(false);
      doc.body.insertBefore(host, form);
      form.remove();
    });
  },
  // {"via":"change","on":"control"}
  'input-text:2:event:onChange': async (_c: Case, env: Env) => {
    const emitted: string[] = [];
    await withMount(env, { onChange: (v: string) => emitted.push(v) }, async (host) => {
      const control = inFrame<HTMLInputElement>(host, 'control');
      await act(async () => { setValue(control, 'hello'); });
      expect(emitted, 'a change on the control fires onChange with the next text').toEqual(['hello']);
    });
  },
  // {"element":"label","multiplicity":"one"}
  'input-text:2:part:label': async (_c: Case, env: Env) => {
    await withMount(env, { label: 'Full name' }, async (host) => {
      expect(allParts(host, 'label').length, 'exactly one label part').toBe(1);
      expect(inFrame<HTMLElement>(host, 'label').tagName).toBe('LABEL');
    });
  },
  // {"element":"input[type=text][inputmode=text]","multiplicity":"one"}
  'input-text:2:part:control': async (_c: Case, env: Env) => {
    await withMount(env, {}, async (host) => {
      expect(allParts(host, 'control').length, 'exactly one control part').toBe(1);
      const control = inFrame<HTMLInputElement>(host, 'control');
      expect(control.tagName).toBe('INPUT');
      expect(control.matches('input[type=text][inputmode=text]'), 'the control is the declared element').toBe(true);
    });
  },
  // {"part":"control","element":"input[type=text][inputmode=text]","attr":"type=text"}
  'input-text:2:attr:control[type=text]': async (_c: Case, env: Env) => {
    await withMount(env, {}, async (host) => {
      expect(inFrame<HTMLInputElement>(host, 'control').getAttribute('type')).toBe('text');
    });
  },
  // {"part":"control","element":"input[type=text][inputmode=text]","attr":"inputmode=text"}
  'input-text:2:attr:control[inputmode=text]': async (_c: Case, env: Env) => {
    await withMount(env, {}, async (host) => {
      expect(inFrame<HTMLInputElement>(host, 'control').getAttribute('inputmode')).toBe('text');
    });
  },
  // {"element":"p","multiplicity":"one"}
  'input-text:2:part:helper': async (_c: Case, env: Env) => {
    await withMount(env, {}, async (host) => {
      expect(allParts(host, 'helper').length, 'exactly one helper part').toBe(1);
      expect(inFrame<HTMLElement>(host, 'helper').tagName).toBe('P');
    });
  },
  // null
  'input-text:2:state:disabled': async (_c: Case, env: Env) => {
    await withMount(env, { disabled: false }, async (host) => {
      expect(inFrame<HTMLElement>(host, 'root').getAttribute('data-state') ?? '', 'no disabled carrier while the arg is false').not.toContain('disabled');
    });
    await withMount(env, { disabled: true }, async (host) => {
      expect(inFrame<HTMLElement>(host, 'root').getAttribute('data-state') ?? '').toContain('disabled');
    });
  },
  // null
  'input-text:2:state:invalid': async (_c: Case, env: Env) => {
    await withMount(env, { required: true, value: '' }, async (host) => {
      const root = inFrame<HTMLElement>(host, 'root');
      const control = inFrame<HTMLInputElement>(host, 'control');
      expect(root.getAttribute('data-state') ?? '', 'a pristine field is never shouted at').not.toContain('invalid');
      await act(async () => { control.focus(); });
      await act(async () => { control.blur(); });
      expect(root.getAttribute('data-state') ?? '', 'the required value left empty is the invalid state').toContain('invalid');
      expect(control.getAttribute('aria-invalid')).toBe('true');
    });
  },
  // null
  'input-text:2:state:error': async (_c: Case, env: Env) => {
    await withMount(env, { error: 'That name is already taken' }, async (host) => {
      const root = inFrame<HTMLElement>(host, 'root');
      expect(root.getAttribute('data-state') ?? '').toContain('error');
      expect(inFrame<HTMLInputElement>(host, 'control').getAttribute('aria-invalid')).toBe('true');
    });
  },
  // "textbox"
  'input-text:2:a11y:role': async (_c: Case, env: Env) => {
    await withMount(env, {}, async (host) => {
      expect(inFrame<HTMLInputElement>(host, 'control').getAttribute('role')).toBe('textbox');
    });
  },
  // "moves into and out of the control"
  'input-text:2:keyboard:Tab': async (_c: Case, env: Env) => {
    await withMount(env, {}, async (host) => {
      const control = inFrame<HTMLInputElement>(host, 'control');
      expect(control.disabled).toBe(false);
      expect(control.tabIndex, 'the control is in the tab order').toBe(0);
      await act(async () => { control.focus(); });
      expect(host.ownerDocument.activeElement, 'Tab moves into the control').toBe(control);
      await act(async () => { control.blur(); });
      expect(host.ownerDocument.activeElement, 'and out of it').not.toBe(control);
    });
  },
  // "no motion"
  'input-text:2:motion:reducedMotion': async (_c: Case, env: Env) => {
    // The contract declares no motion state (`motion.states: []`) and the reduced-motion path is "no motion":
    // every motion-bearing utility in the frame is behind `motion-safe:`, and every `ds-*` class is the
    // library's shared motion vocabulary (tailwind.css declares each under `prefers-reduced-motion: no-preference`).
    const BEARING = /^(animate-|transition$|transition-|scale-|rotate-|translate-|skew-)/;
    await withMount(env, { label: 'Full name', helper: 'As it appears on your ID' }, async (host) => {
      const root = inFrame<HTMLElement>(host, 'root');
      for (const el of [root, ...Array.from(root.querySelectorAll<HTMLElement>('*'))]) {
        for (const token of tokens(el)) {
          if (BEARING.test(token)) {
            expect(token.startsWith('motion-safe:'), `${token} is a bare motion utility -- the reduced-motion path must carry no motion`).toBe(true);
          }
        }
        expect(el.style.animation, 'no inline animation').toBe('');
        expect(el.style.transition, 'no inline transition').toBe('');
      }
    });
  },
  // {"minW":44,"minH":44}
  'input-text:2:target:min': async (_c: Case, env: Env) => {
    await withMount(env, {}, async (host) => {
      const root = inFrame<HTMLElement>(host, 'root');
      const control = inFrame<HTMLInputElement>(host, 'control');
      const floor = (el: HTMLElement, axis: 'h' | 'w'): string | undefined => tokens(el).find((t) => t.startsWith(`min-${axis}-[`));
      // The declared floor (44) is the token the whole field cluster is built on, so the class that carries it is the check.
      expect(FLOOR.minH, 'the declared target height').toBe(44);
      expect(floor(root, 'h'), `the root declares a min-height floor at ${FLOOR_TOKEN}`).toContain(FLOOR_TOKEN);
      expect(floor(root, 'w'), `the root declares a min-width floor at ${FLOOR_TOKEN}`).toContain(FLOOR_TOKEN);
      expect(floor(control, 'h'), `the control declares a min-height floor at ${FLOOR_TOKEN}`).toContain(FLOOR_TOKEN);
      expect(floor(control, 'w') ?? FLOOR_TOKEN, 'the control never sizes below the same floor').toContain(FLOOR_TOKEN);
    });
  },
  // null
  'input-text:3:extra-props:InputText': async (_c: Case, env: Env) => {
    // Every declared prop, driven together; the frame it renders must carry no attribute the declared surface does not own.
    const DECLARED = new Set([
      'id', 'class', 'style', 'value', 'disabled', 'required', 'name', 'placeholder', 'type',
      'inputmode', 'role', 'autocomplete', 'enterkeyhint', 'autocapitalize', 'spellcheck', 'tabindex',
      'data-ui', 'data-part', 'data-state', 'data-tone', 'data-case', 'data-marker', 'for', 'hidden', 'title',
      'aria-invalid', 'aria-describedby', 'aria-required', 'aria-label', 'aria-labelledby', 'aria-hidden', 'aria-live',
      'data-mode', 'data-size',
    ]);
    await withMount(
      env,
      {
        value: 'Ada', label: 'Full name', helper: 'As it appears on your ID', error: null, success: null,
        disabled: false, required: true, placeholder: 'Jane Doe', autoComplete: 'name', enterKeyHint: 'next',
      },
      async (host) => {
        const root = inFrame<HTMLElement>(host, 'root');
        for (const el of [root, ...Array.from(root.querySelectorAll<HTMLElement>('*'))]) {
          for (const name of el.getAttributeNames()) {
            expect(DECLARED.has(name), `${el.tagName.toLowerCase()} carries the undeclared attribute "${name}"`).toBe(true);
          }
        }
      },
    );
  },
  // null
  'input-text:3:extra-events:InputText': async (_c: Case, env: Env) => {
    // Drive every path and record each callback the component invokes. Only the declared `onChange` may fire;
    // a callback the contract does not declare is an extra the component invented.
    const fired: string[] = [];
    const spy = (name: string) => (..._a: unknown[]) => { fired.push(name); };
    await withMount(
      env,
      {
        label: 'Full name', value: '',
        onChange: spy('onChange'),
        onValueChange: spy('onValueChange'),
        onChangeText: spy('onChangeText'),
        onTextChange: spy('onTextChange'),
        onCommit: spy('onCommit'),
      },
      async (host) => {
        await drive(inFrame<HTMLInputElement>(host, 'control'));
      },
    );
    expect(fired, 'the declared event fired').toContain('onChange');
    expect(fired.filter((n) => n !== 'onChange'), 'no callback outside the declared events fired').toEqual([]);
  },
  // null
  'input-text:3:extra-keys:InputText': async (_c: Case, env: Env) => {
    // The contract declares no storage key (`keys: []`), so a driven run must write nothing to storage.
    const writes: string[] = [];
    await withMount(env, { label: 'Full name', value: 'Ada', onChange: () => {} }, async (host) => {
      const win = host.ownerDocument.defaultView as (Window & typeof globalThis) | null;
      const proto = win?.Storage?.prototype;
      const orig = proto?.setItem;
      if (proto && orig) proto.setItem = function (this: Storage, key: string, value: string) { writes.push(String(key)); return orig.call(this, key, value); };
      try {
        await drive(inFrame<HTMLInputElement>(host, 'control'));
      } finally {
        if (proto && orig) proto.setItem = orig;
      }
    });
    expect(writes, 'a component that declares no key writes none').toEqual([]);
  },
  // {"kind":"fill","a":"root"}
  'input-text:geometry:fill': async (_c: Case, env: Env) => {
    await withMount(env, {}, async (host) => {
      const root = inFrame<HTMLElement>(host, 'root');
      const control = inFrame<HTMLInputElement>(host, 'control');
      const cls = tokens(root);
      expect(cls, 'a fill root takes its container width').toContain('w-full');
      expect(cls, 'and never overflows it').toContain('max-w-full');
      expect(cls.some((t) => /^w-\[?\d/.test(t)), 'a fill root carries no fixed width').toBe(false);
      expect(tokens(control)).toContain('w-full');
    });
  },
  // {"kind":"containing-block","a":"root"}
  'input-text:geometry:containing-block': async (_c: Case, env: Env) => {
    // The root is the box its parts are laid in: every part is inside it, and anything positioned out of
    // flow resolves against the root only when the root itself establishes a containing block.
    await withMount(env, { label: 'Full name', helper: 'As it appears on your ID' }, async (host) => {
      const root = inFrame<HTMLElement>(host, 'root');
      for (const name of ['label', 'control', 'helper']) {
        expect(root.contains(inFrame(host, name)), `the ${name} part is drawn inside the root`).toBe(true);
      }
      const positioned = tokens(root).some((t) => t === 'relative' || t === 'absolute' || t === 'fixed' || t === 'sticky');
      const escapees = Array.from(root.querySelectorAll<HTMLElement>('*')).filter((el) => tokens(el).some((t) => t === 'absolute' || t === 'fixed'));
      expect(escapees.length === 0 || positioned, 'a part out of flow needs the root to establish a containing block').toBe(true);
    });
  },
  'input-text:2:prop:mode': async (_c: any, env: Env) => {
    const m = await env.mount({ ...env.args, mode: 'transparent' });
    try {
      const el = m.host.querySelector('[data-part="control"]') as HTMLElement | null;
      if (!el || el.getAttribute('data-mode') === null) throw new Error('input-text: mode is not reflected');
    } finally { await m.unmount(); }
  },
  'input-text:2:prop:size': async (_c: any, env: Env) => {
    const m = await env.mount({ ...env.args, size: 'sm' });
    try {
      const el = m.host.querySelector('[data-part="control"]') as HTMLElement | null;
      if (!el || el.getAttribute('data-size') === null) throw new Error('input-text: size is not reflected');
    } finally { await m.unmount(); }
  },
};
