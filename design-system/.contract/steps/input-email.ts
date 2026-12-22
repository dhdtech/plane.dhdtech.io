// Steps for input-email: one per prose fact. Replace each `unfilled` with the check the fact states -- an unfilled step FAILS.
import { act } from 'react';
import { readFileSync } from 'node:fs';
import { type Env, type Mounted, type Step } from '../runtime';

const ok = (cond: unknown, msg: string): void => {
  if (!cond) throw new Error(msg);
};
const eq = (got: unknown, want: unknown, msg: string): void => {
  if (got !== want) throw new Error(`${msg} -- expected ${JSON.stringify(want)}, got ${JSON.stringify(got)}`);
};
const includes = (haystack: string, needle: string, msg: string): void => {
  if (!haystack.includes(needle)) throw new Error(`${msg} -- ${JSON.stringify(needle)} missing from ${JSON.stringify(haystack)}`);
};

/** The declared part whose name the step is about, read the way every generated story reads it. */
const part = <T extends HTMLElement>(m: Mounted, name: string, tag?: string): T => {
  const found = m.host.querySelector<T>(`[data-part="${name}"]`);
  if (!found) throw new Error(`the ${name} part is not in the frame`);
  if (tag) eq(found.tagName, tag, `the ${name} part is <${tag.toLowerCase()}>`);
  return found;
};
const control = (m: Mounted): HTMLInputElement => part<HTMLInputElement>(m, 'control', 'INPUT');
const root = (m: Mounted): HTMLElement => part<HTMLElement>(m, 'root');

/** A control's value is set through the prototype setter: React 19's value tracker de-duplicates a plain
 *  `el.value = ...`, so only the setter + a dispatched `input` reaches the component's own onChange. */
const type = async (input: HTMLInputElement, text: string): Promise<void> => {
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, text);
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });
};
/** Leaving the control, which is when the field validates: React reads `onBlur` off `focusout`. */
const leave = async (input: HTMLInputElement): Promise<void> => {
  await act(async () => {
    input.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
  });
};
const stateTokens = (m: Mounted): string[] => (root(m).getAttribute('data-state') ?? '').split(/\s+/).filter(Boolean);

export const steps: Record<string, Step> = {
  // {"when":"the control receives input","observe":"onChange fires with the next text and the control renders the value handed back"}
  'input-email:2:prop:value': async (c, env) => {
    const emitted: string[] = [];
    const m = await env.mount({ ...env.args, value: 'ada@example.com', onChange: (v: string) => emitted.push(v) });
    try {
      const input = control(m);
      eq(input.value, 'ada@example.com', `${c.id}: the value prop renders`);
      await type(input, 'grace@example.org');
      eq(emitted.at(-1), 'grace@example.org', `${c.id}: onChange fires with the next text`);
      eq(input.value, 'grace@example.org', `${c.id}: the control renders the value handed back`);
    } finally { await m.unmount(); }
  },
  // {"when":"label is set","observe":"the control's accessible name equals label via the label element's for/id association"}
  'input-email:2:prop:label': async (c, env) => {
    const LABEL = 'Work email';
    const m = await env.mount({ ...env.args, label: LABEL });
    try {
      const label = part<HTMLLabelElement>(m, 'label', 'LABEL');
      const input = control(m);
      eq(label.getAttribute('for'), input.id, `${c.id}: the label's for points at the control's id`);
      eq(label.control, input, `${c.id}: the label element is associated with the control`);
      includes(label.textContent ?? '', LABEL, `${c.id}: the label carries its text`);
    } finally { await m.unmount(); }
  },
  // {"when":"helper is set","observe":"the helper part renders its text and the control's aria-describedby points at it"}
  'input-email:2:prop:helper': async (c, env) => {
    const HELPER = 'We only use it to sign you in';
    const m = await env.mount({ ...env.args, helper: HELPER });
    try {
      const helper = part(m, 'helper', 'P');
      includes(helper.textContent ?? '', HELPER, `${c.id}: the helper part renders its text`);
      eq(control(m).getAttribute('aria-describedby'), helper.id, `${c.id}: aria-describedby points at the helper`);
    } finally { await m.unmount(); }
  },
  // {"when":"error is set","observe":"the control carries aria-invalid=true and the helper part renders the message in the error tone"}
  'input-email:2:prop:error': async (c, env) => {
    const MESSAGE = 'That address is already registered';
    const m = await env.mount({ ...env.args, error: MESSAGE });
    try {
      eq(control(m).getAttribute('aria-invalid'), 'true', `${c.id}: the control is marked invalid`);
      const helper = part(m, 'helper', 'P');
      includes(helper.textContent ?? '', MESSAGE, `${c.id}: the helper renders the error message`);
      eq(helper.getAttribute('data-tone'), 'error', `${c.id}: the helper renders it in the error tone`);
    } finally { await m.unmount(); }
  },
  // {"when":"success is set","observe":"the status part renders the success message and announces it, and the control's aria-describedby points at it while it shows; where a component declares no status part, the helper part renders it instead"}
  'input-email:2:prop:success': async (c, env) => {
    const MESSAGE = 'Saved!';
    // This component declares no `status` part, so -- the fact's own fallback -- the helper part carries it.
    const m = await env.mount({ ...env.args, success: MESSAGE });
    try {
      const helper = part(m, 'helper', 'P');
      includes(helper.textContent ?? '', MESSAGE, `${c.id}: the helper part renders the success message`);
      eq(helper.getAttribute('data-tone'), 'success', `${c.id}: the helper renders it in the success tone`);
      ok(helper.querySelector('[role="status"]') !== null, `${c.id}: the message is announced by a role=status node`);
      eq(control(m).getAttribute('aria-describedby'), helper.id, `${c.id}: aria-describedby points at it while it shows`);
    } finally { await m.unmount(); }
  },
  // {"when":"disabled=true","observe":"the control is not focusable and emits no onChange"}
  'input-email:2:prop:disabled': async (c, env) => {
    const emitted: string[] = [];
    const m = await env.mount({ ...env.args, disabled: true, onChange: (v: string) => emitted.push(v) });
    try {
      const input = control(m);
      eq(input.disabled, true, `${c.id}: the control is disabled`);
      input.focus();
      ok(m.host.ownerDocument.activeElement !== input, `${c.id}: a disabled control refuses focus`);
      await type(input, 'ada@example.com');
      eq(emitted.length, 0, `${c.id}: a disabled control emits no onChange`);
    } finally { await m.unmount(); }
  },
  // {"when":"required=true and the value is empty","observe":"aria-invalid=true with the required message and the submit handler does not run"}
  'input-email:2:prop:required': async (c, env) => {
    const REQUIRED = 'This field is required';
    const m = await env.mount({ ...env.args, value: '', required: true });
    const form = m.host.ownerDocument.createElement('form');
    m.host.ownerDocument.body.appendChild(form);
    form.appendChild(m.host);
    try {
      const input = control(m);
      // The empty required control validates when the reader leaves it -- that is what marks it invalid.
      await leave(input);
      eq(input.getAttribute('aria-invalid'), 'true', `${c.id}: the empty required control is marked invalid`);
      eq((part(m, 'helper', 'P').textContent ?? '').trim(), REQUIRED, `${c.id}: the helper shows the required message`);
      let ran = false;
      form.addEventListener('submit', () => { ran = true; });
      const submit = new Event('submit', { bubbles: true, cancelable: true });
      await act(async () => { form.dispatchEvent(submit); });
      eq(submit.defaultPrevented, true, `${c.id}: the invalid submit is refused`);
      eq(ran, false, `${c.id}: the submit handler does not run`);
    } finally { await m.unmount(); form.remove(); }
  },
  // {"via":"change","on":"control"}
  'input-email:2:event:onChange': async (c, env) => {
    const emitted: string[] = [];
    const m = await env.mount({ ...env.args, onChange: (v: string) => emitted.push(v) });
    try {
      await type(control(m), 'change@example.com');
      eq(emitted.length, 1, `${c.id}: a change on the control fires onChange once`);
      eq(emitted[0], 'change@example.com', `${c.id}: onChange carries the next text`);
    } finally { await m.unmount(); }
  },
  // {"element":"label","multiplicity":"one"}
  'input-email:2:part:label': async (c, env) => {
    const m = await env.mount({ ...env.args });
    try {
      const labels = m.host.querySelectorAll('[data-part="label"]');
      eq(labels.length, 1, `${c.id}: exactly one label part`);
      eq(labels[0]!.tagName, 'LABEL', `${c.id}: the label part is a <label>`);
    } finally { await m.unmount(); }
  },
  // {"element":"input[type=email][inputmode=email]","multiplicity":"one"}
  'input-email:2:part:control': async (c, env) => {
    const m = await env.mount({ ...env.args });
    try {
      const found = m.host.querySelectorAll('input[type="email"][inputmode="email"]');
      eq(found.length, 1, `${c.id}: exactly one input[type=email][inputmode=email]`);
      eq(found[0]!.getAttribute('data-part'), 'control', `${c.id}: it is the control part`);
    } finally { await m.unmount(); }
  },
  // {"part":"control","element":"input[type=email][inputmode=email]","attr":"type=email"}
  'input-email:2:attr:control[type=email]': async (c, env) => {
    const m = await env.mount({ ...env.args });
    try { eq(control(m).getAttribute('type'), 'email', `${c.id}: the control is type=email`); } finally { await m.unmount(); }
  },
  // {"part":"control","element":"input[type=email][inputmode=email]","attr":"inputmode=email"}
  'input-email:2:attr:control[inputmode=email]': async (c, env) => {
    const m = await env.mount({ ...env.args });
    try { eq(control(m).getAttribute('inputmode'), 'email', `${c.id}: the control is inputmode=email`); } finally { await m.unmount(); }
  },
  // {"element":"p","multiplicity":"one"}
  'input-email:2:part:helper': async (c, env) => {
    const m = await env.mount({ ...env.args });
    try {
      const helpers = m.host.querySelectorAll('[data-part="helper"]');
      eq(helpers.length, 1, `${c.id}: exactly one helper part`);
      eq(helpers[0]!.tagName, 'P', `${c.id}: the helper part is a <p>`);
    } finally { await m.unmount(); }
  },
  // null
  'input-email:2:state:disabled': async (c, env) => {
    const m = await env.mount({ ...env.args, disabled: true });
    try {
      ok(stateTokens(m).includes('disabled'), `${c.id}: the root carries data-state~="disabled"`);
      eq(control(m).disabled, true, `${c.id}: the control is disabled`);
    } finally { await m.unmount(); }
  },
  // null
  'input-email:2:state:invalid': async (c, env) => {
    // The invalid state is reached by typing an address the validator rejects and leaving -- never by a prop.
    const m = await env.mount({ ...env.args, value: 'ada@' });
    try {
      eq(control(m).getAttribute('aria-invalid'), null, `${c.id}: a pristine field is not invalid`);
      await leave(control(m));
      eq(control(m).getAttribute('aria-invalid'), 'true', `${c.id}: the rejected address marks it invalid`);
      ok(stateTokens(m).includes('invalid'), `${c.id}: the root carries data-state~="invalid"`);
    } finally { await m.unmount(); }
  },
  // null
  'input-email:2:state:error': async (c, env) => {
    const m = await env.mount({ ...env.args, error: 'That address is already registered' });
    try {
      ok(stateTokens(m).includes('error'), `${c.id}: the root carries data-state~="error"`);
      eq(control(m).getAttribute('aria-invalid'), 'true', `${c.id}: a consumer error marks the control invalid`);
    } finally { await m.unmount(); }
  },
  // "textbox"
  'input-email:2:a11y:role': async (c, env) => {
    const m = await env.mount({ ...env.args });
    try { eq(control(m).getAttribute('role'), 'textbox', `${c.id}: the control's role is textbox`); } finally { await m.unmount(); }
  },
  // "moves into and out of the control"
  'input-email:2:keyboard:Tab': async (c, env) => {
    const m = await env.mount({ ...env.args });
    try {
      const input = control(m);
      ok(input.tabIndex >= 0, `${c.id}: the control is in the tab order`);
      input.focus();
      eq(m.host.ownerDocument.activeElement, input, `${c.id}: Tab moves into the control`);
      input.blur();
      ok(m.host.ownerDocument.activeElement !== input, `${c.id}: Tab moves out of the control`);
    } finally { await m.unmount(); }
  },
  // "no motion"
  'input-email:2:motion:reducedMotion': async (c, env) => {
    const m = await env.mount({ ...env.args });
    try {
      const frame = root(m);
      const input = control(m);
      // No motion: the resting frame carries no always-on animation, and nothing animates or transitions inline.
      ok(!/\banimate-/.test(frame.className), `${c.id}: the root carries no always-on animation class`);
      eq(getComputedStyle(frame).animationName, 'none', `${c.id}: the root declares no running animation`);
      for (const element of [frame, input]) {
        eq(element.style.animation, '', `${c.id}: no inline animation`);
        eq(element.style.transition, '', `${c.id}: no inline transition`);
      }
    } finally { await m.unmount(); }
  },
  // {"minW":44,"minH":44}
  'input-email:2:target:min': async (c, env) => {
    const MIN = 44;
    const css = readFileSync('tokens.css', 'utf8');
    const declared = /--component-field-height:\s*([^;]+);/.exec(css)?.[1]?.trim();
    ok(declared !== undefined, `${c.id}: tokens.css declares --component-field-height`);
    const floor = parseFloat(declared!);
    ok(floor >= MIN, `${c.id}: the field-height token is ${floor}px, below the declared ${MIN}px target`);
    const m = await env.mount({ ...env.args });
    try {
      const FLOOR = 'min-h-[var(--component-field-height)]';
      // The declared floor is the shared component token, on the cluster's both axes and the control's height.
      includes(root(m).className, FLOOR, `${c.id}: the root clears the field-height floor vertically`);
      includes(root(m).className, 'min-w-[var(--component-field-height)]', `${c.id}: the root clears it horizontally`);
      includes(control(m).className, FLOOR, `${c.id}: the control clears the field-height floor`);
    } finally { await m.unmount(); }
  },
  // null
  'input-email:3:extra-props:InputEmail': async (c, env) => {
    const m = await env.mount({ ...env.args });
    try {
      // A prop this entry does not declare has no carrier: the only data-* attributes on the frame name the
      // declared parts, the declared states and the component's own internal dirty flag.
      const allowed = ['data-part', 'data-state', 'data-ui', 'data-dirty'];
      for (const element of [root(m), control(m)]) {
        for (const attr of [...element.attributes].map((a) => a.name)) {
          if (attr.startsWith('data-')) ok(allowed.includes(attr), `${c.id}: the frame carries an undeclared ${attr} prop carrier`);
        }
      }
    } finally { await m.unmount(); }
  },
  // null
  'input-email:3:extra-events:InputEmail': async (c, env) => {
    const emitted: string[] = [];
    const m = await env.mount({ ...env.args, onChange: (v: string) => emitted.push(v) });
    try {
      const input = control(m);
      // The one declared event is `change` on the control. Focus and blur route to nothing observable.
      await type(input, 'a@b.co');
      eq(emitted.length, 1, `${c.id}: the declared change fires onChange`);
      await act(async () => {
        input.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
        input.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
      });
      eq(emitted.length, 1, `${c.id}: no event beyond the declared onChange fires it again`);
    } finally { await m.unmount(); }
  },
  // null
  'input-email:3:extra-keys:InputEmail': async (c, env) => {
    const emitted: string[] = [];
    const m = await env.mount({ ...env.args, onChange: (v: string) => emitted.push(v) });
    try {
      // The entry declares no key bindings, so no key moves the control or emits a change.
      const input = control(m);
      input.focus();
      const before = input.value;
      for (const key of ['Enter', 'Escape', 'ArrowDown', 'ArrowUp', 'Home', 'End']) {
        await act(async () => { input.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true })); });
      }
      eq(input.value, before, `${c.id}: no key rewrites the value`);
      eq(emitted.length, 0, `${c.id}: no key emits onChange`);
    } finally { await m.unmount(); }
  },
  // {"kind":"containing-block","a":"root"}
  'input-email:geometry:containing-block': async (c, env) => {
    const m = await env.mount({ ...env.args });
    try {
      const frame = root(m);
      const block = frame.parentElement;
      ok(block !== null, `${c.id}: the root has a containing block`);
      ok(block!.contains(frame), `${c.id}: the containing block holds the root`);
      // A pinned root resolves against its containing block: it must have extent, or the layer lands off-canvas.
      const position = getComputedStyle(frame).position;
      if (position === 'fixed' || position === 'absolute') {
        ok(block!.clientWidth > 0 && block!.clientHeight > 0, `${c.id}: the containing block has extent`);
      }
    } finally { await m.unmount(); }
  },
};
