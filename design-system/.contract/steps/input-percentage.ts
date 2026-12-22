// Steps for input-percentage: one per prose fact. Each asserts the fact its own case states -- the declared
// value is written into the test, and the case that owns the fact is the one that asserts it. Imports only
// the runner, React's `act` and the declared component module (never an undeclared export of it).
import { expect, vi } from 'vitest';
import { act } from 'react';
import userEvent from '@testing-library/user-event';
import type { Env, Step } from '../runtime';

/** A part by its declared name, or a throw naming what is missing. */
const part = (host: HTMLElement, name: string): HTMLElement => {
  const el = host.querySelector<HTMLElement>(`[data-part="${name}"]`);
  if (!el) throw new Error(`no [data-part="${name}"] in the frame`);
  return el;
};
const root = (host: HTMLElement): HTMLElement => part(host, 'root');
const control = (host: HTMLElement): HTMLInputElement => part(host, 'control') as HTMLInputElement;

/** React 19's value tracker de-duplicates a plain `el.value = text`, so the value goes in through the
 *  prototype setter and the `input` event is dispatched -- the component actually observes the change. */
const setValue = async (el: HTMLInputElement, text: string): Promise<void> => {
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(el, text);
    el.dispatchEvent(new Event('input', { bubbles: true }));
  });
};

/** The percent glyph the affix carries, decoration only -- the `sr-only` word beside it is not the sign. */
const sign = (host: HTMLElement): string => {
  const unit = part(host, 'affix').querySelector('[aria-hidden="true"]');
  return unit?.textContent?.trim() ?? '';
};

export const steps: Record<string, Step> = {
  // {"when":"value=35.55 with force_locale='en-US'","observe":"the rendered text is 35.55% while the value stays the number 35.55"}
  'input-percentage:2:prop:value': async (_c: any, env: Env) => {
    const m = await env.mount({ value: 35.55, force_locale: 'en-US' });
    try {
      const c = control(m.host);
      // The value stays the number 35.55; the control's own text is the number alone, the affix carries `%`.
      expect(c.value).toBe('35.55');
      expect(Number(c.value)).toBe(35.55);
      expect(`${c.value}${sign(m.host)}`).toBe('35.55%');
    } finally { await m.unmount(); }
  },
  // {"when":"precision=2","observe":"the rendered value carries at most 2 decimal places"}
  'input-percentage:2:prop:precision': async (_c: any, env: Env) => {
    const m = await env.mount({ value: 12.3456, precision: 2, force_locale: 'en-US' });
    try {
      const c = control(m.host);
      expect(c.value).toBe('12.35');
      expect((c.value.split('.')[1] ?? '').length).toBeLessThanOrEqual(2);
    } finally { await m.unmount(); }
  },
  // {"when":"value is below min","observe":"aria-invalid=true and the red error state renders"}
  'input-percentage:2:prop:min': async (_c: any, env: Env) => {
    const m = await env.mount({ value: -5, min: 0, force_locale: 'en-US' });
    try {
      const c = control(m.host);
      expect(c.value).toBe('-5.00');
      expect(c.getAttribute('aria-invalid')).toBe('true');
      expect(root(m.host).getAttribute('data-state')).toContain('invalid');
      expect(part(m.host, 'helper').getAttribute('data-tone')).toBe('error');
    } finally { await m.unmount(); }
  },
  // {"when":"value is above max","observe":"aria-invalid=true and the red error state renders"}
  'input-percentage:2:prop:max': async (_c: any, env: Env) => {
    const m = await env.mount({ value: 150, force_locale: 'en-US' });
    try {
      const c = control(m.host);
      expect(c.value).toBe('150.00');
      expect(c.getAttribute('aria-invalid')).toBe('true');
      expect(root(m.host).getAttribute('data-state')).toContain('invalid');
      const h = part(m.host, 'helper');
      expect(h.getAttribute('data-tone')).toBe('error');
      expect(h.textContent).toContain('Between 0.00 and 100.00');
    } finally { await m.unmount(); }
  },
  // {"when":"force_locale='pt-BR'","observe":"the rendered text is 35,55% instead of the browser/OS format"}
  'input-percentage:2:prop:force_locale': async (_c: any, env: Env) => {
    const m = await env.mount({ value: 35.55, force_locale: 'pt-BR' });
    try {
      const c = control(m.host);
      expect(`${c.value}${sign(m.host)}`).toBe('35,55%');
    } finally { await m.unmount(); }
  },
  // {"when":"label is set","observe":"the control's accessible name equals label via the label element's for/id association"}
  'input-percentage:2:prop:label': async (_c: any, env: Env) => {
    const m = await env.mount({ label: 'Tax rate' });
    try {
      const c = control(m.host);
      const label = part(m.host, 'label');
      expect(label.tagName).toBe('LABEL');
      expect(label.getAttribute('for')).toBe(c.id);
      expect(label.textContent).toContain('Tax rate');
    } finally { await m.unmount(); }
  },
  // {"when":"helper is set","observe":"the helper part renders its text and the control's aria-describedby points at it"}
  'input-percentage:2:prop:helper': async (_c: any, env: Env) => {
    const m = await env.mount({ helper: 'Applied to every line item' });
    try {
      const c = control(m.host);
      const h = part(m.host, 'helper');
      expect(h.textContent).toContain('Applied to every line item');
      expect((c.getAttribute('aria-describedby') ?? '').split(/\s+/)).toContain(h.id);
    } finally { await m.unmount(); }
  },
  // {"when":"error is set","observe":"the control carries aria-invalid=true and the helper part renders the message in the error tone"}
  'input-percentage:2:prop:error': async (_c: any, env: Env) => {
    const m = await env.mount({ error: 'Outside the filing period' });
    try {
      const c = control(m.host);
      const h = part(m.host, 'helper');
      expect(c.getAttribute('aria-invalid')).toBe('true');
      expect(h.getAttribute('data-tone')).toBe('error');
      expect(h.textContent).toContain('Outside the filing period');
    } finally { await m.unmount(); }
  },
  // {"when":"success is set","observe":"the status part renders the success message and announces it, and the control's aria-describedby points at it while it shows; where a component declares no status part, the helper part renders it instead"}
  'input-percentage:2:prop:success': async (_c: any, env: Env) => {
    // No `status` part is declared (parts: root,label,control,helper,affix), so the helper renders it.
    const m = await env.mount({ success: 'Saved!' });
    try {
      const c = control(m.host);
      const h = part(m.host, 'helper');
      expect(h.getAttribute('data-tone')).toBe('success');
      expect(h.textContent).toContain('Saved!');
      expect(h.querySelector('[role="status"]')).not.toBeNull();
      expect((c.getAttribute('aria-describedby') ?? '').split(/\s+/)).toContain(h.id);
    } finally { await m.unmount(); }
  },
  // {"when":"disabled=true","observe":"the control is not focusable and emits no onChange"}
  'input-percentage:2:prop:disabled': async (_c: any, env: Env) => {
    const onChange = vi.fn();
    const m = await env.mount({ disabled: true, onChange });
    try {
      const c = control(m.host);
      expect(c.disabled).toBe(true);
      c.focus();
      expect(document.activeElement).not.toBe(c);
      await setValue(c, '5');
      expect(onChange).not.toHaveBeenCalled();
    } finally { await m.unmount(); }
  },
  // {"when":"required=true and the value is empty","observe":"aria-invalid=true with the required message and the submit handler does not run"}
  'input-percentage:2:prop:required': async (_c: any, env: Env) => {
    const m = await env.mount({ required: true });
    try {
      const c = control(m.host);
      const h = part(m.host, 'helper');
      // Blur marks the field touched, which is when a required-empty value validates.
      await act(async () => { c.focus(); });
      await act(async () => { c.blur(); });
      expect(c.getAttribute('aria-invalid')).toBe('true');
      expect(h.getAttribute('data-tone')).toBe('error');
      expect(h.textContent).toContain('This field is required');
      // The submit guard refuses the form while the control is invalid, so a submit handler never runs.
      const doc = m.host.ownerDocument;
      const rootEl = root(m.host);
      const holder = rootEl.parentElement as HTMLElement;
      const form = doc.createElement('form');
      let ran = false;
      form.addEventListener('submit', () => { ran = true; });
      holder.insertBefore(form, rootEl);
      form.append(rootEl);
      const submit = new Event('submit', { bubbles: true, cancelable: true });
      await act(async () => { form.dispatchEvent(submit); });
      expect(submit.defaultPrevented).toBe(true);
      expect(ran).toBe(false);
      // Put the frame back where the mount owns it before the unmount tears it down.
      holder.insertBefore(rootEl, form);
      form.remove();
    } finally { await m.unmount(); }
  },
  // {"via":"change","on":"control"}
  'input-percentage:2:event:onChange': async (_c: any, env: Env) => {
    const onChange = vi.fn();
    const m = await env.mount({ force_locale: 'en-US', onChange });
    try {
      await setValue(control(m.host), '42');
      expect(onChange).toHaveBeenCalled();
      const last = onChange.mock.calls.at(-1)![0];
      expect(typeof last).toBe('number');
      expect(last).toBe(42);
    } finally { await m.unmount(); }
  },
  // {"element":"label","multiplicity":"one"}
  'input-percentage:2:part:label': async (_c: any, env: Env) => {
    const m = await env.mount(env.args);
    try {
      expect(m.host.querySelectorAll('[data-part="label"]').length).toBe(1);
      expect(part(m.host, 'label').tagName).toBe('LABEL');
    } finally { await m.unmount(); }
  },
  // {"element":"input[type=text][inputmode=decimal]","multiplicity":"one"}
  'input-percentage:2:part:control': async (_c: any, env: Env) => {
    const m = await env.mount(env.args);
    try {
      const list = m.host.querySelectorAll<HTMLElement>('[data-part="control"]');
      expect(list.length).toBe(1);
      expect(list[0]!.tagName).toBe('INPUT');
      expect(list[0]!.matches('input[type=text][inputmode=decimal]')).toBe(true);
    } finally { await m.unmount(); }
  },
  // {"part":"control","element":"input[type=text][inputmode=decimal]","attr":"type=text"}
  'input-percentage:2:attr:control[type=text]': async (_c: any, env: Env) => {
    const m = await env.mount(env.args);
    try { expect(control(m.host).getAttribute('type')).toBe('text'); } finally { await m.unmount(); }
  },
  // {"part":"control","element":"input[type=text][inputmode=decimal]","attr":"inputmode=decimal"}
  'input-percentage:2:attr:control[inputmode=decimal]': async (_c: any, env: Env) => {
    const m = await env.mount(env.args);
    try { expect(control(m.host).getAttribute('inputmode')).toBe('decimal'); } finally { await m.unmount(); }
  },
  // {"element":"p","multiplicity":"one"}
  'input-percentage:2:part:helper': async (_c: any, env: Env) => {
    const m = await env.mount(env.args);
    try {
      expect(m.host.querySelectorAll('[data-part="helper"]').length).toBe(1);
      expect(part(m.host, 'helper').tagName).toBe('P');
    } finally { await m.unmount(); }
  },
  // {"element":"span","multiplicity":"one"}
  'input-percentage:2:part:affix': async (_c: any, env: Env) => {
    const m = await env.mount(env.args);
    try {
      expect(m.host.querySelectorAll('[data-part="affix"]').length).toBe(1);
      expect(part(m.host, 'affix').tagName).toBe('SPAN');
    } finally { await m.unmount(); }
  },
  // null -- the `disabled` state is carried while disabled=true.
  'input-percentage:2:state:disabled': async (_c: any, env: Env) => {
    const m = await env.mount({ disabled: true });
    try { expect(root(m.host).getAttribute('data-state')).toContain('disabled'); } finally { await m.unmount(); }
  },
  // null -- the `invalid` state is carried by a value outside min/max.
  'input-percentage:2:state:invalid': async (_c: any, env: Env) => {
    const m = await env.mount({ value: 150 });
    try { expect(root(m.host).getAttribute('data-state')).toContain('invalid'); } finally { await m.unmount(); }
  },
  // null -- the `error` state is carried while a consumer error is set.
  'input-percentage:2:state:error': async (_c: any, env: Env) => {
    const m = await env.mount({ error: 'Outside the filing period' });
    try { expect(root(m.host).getAttribute('data-state')).toContain('error'); } finally { await m.unmount(); }
  },
  // "textbox"
  'input-percentage:2:a11y:role': async (_c: any, env: Env) => {
    const m = await env.mount(env.args);
    try { expect(control(m.host).getAttribute('role')).toBe('textbox'); } finally { await m.unmount(); }
  },
  // "moves into and out of the control"
  'input-percentage:2:keyboard:Tab': async (_c: any, env: Env) => {
    const m = await env.mount(env.args);
    try {
      const c = control(m.host);
      const before = document.createElement('button');
      m.host.parentElement!.insertBefore(before, m.host);
      before.focus();
      expect(document.activeElement).toBe(before);
      await act(async () => { await userEvent.tab(); });
      expect(document.activeElement).toBe(c);
      await act(async () => { await userEvent.tab(); });
      expect(document.activeElement).not.toBe(c);
      before.remove();
    } finally { await m.unmount(); }
  },
  // "no motion" -- with reduced motion preferred, nothing animates.
  'input-percentage:2:motion:reducedMotion': async (_c: any, env: Env) => {
    const real = window.matchMedia;
    window.matchMedia = ((query: string) => ({
      matches: /reduced-motion/.test(query), media: query, onchange: null,
      addEventListener: () => {}, removeEventListener: () => {},
      addListener: () => {}, removeListener: () => {}, dispatchEvent: () => false,
    })) as unknown as typeof window.matchMedia;
    try {
      const m = await env.mount(env.args);
      try {
        const running = (typeof document.getAnimations === 'function' ? document.getAnimations() : [])
          .filter((a) => a.playState === 'running');
        expect(running.length).toBe(0);
      } finally { await m.unmount(); }
    } finally { window.matchMedia = real; }
  },
  // {"minW":44,"minH":44} -- jsdom has no layout, so the 44px floor is read off the control's own box: the
  // token tokens.css sets to 44px (--component-field-height) binds both min-height and min-width.
  'input-percentage:2:target:min': async (_c: any, env: Env) => {
    const m = await env.mount(env.args);
    try {
      const cls = control(m.host).className;
      expect(cls).toContain('min-h-[var(--component-field-height)]');
      expect(cls).toContain('min-w-[var(--component-field-height)]');
    } finally { await m.unmount(); }
  },
  // null -- no prop beyond props[] is required: the declared surface renders on defaults alone.
  'input-percentage:3:extra-props:InputPercentage': async (_c: any, env: Env) => {
    const m = await env.mount({});
    try {
      expect(m.host.querySelectorAll('[data-part="control"]').length).toBe(1);
      expect(part(m.host, 'root').getAttribute('data-ui')).toBe('input-percentage');
    } finally { await m.unmount(); }
  },
  // null -- record every callback the component invokes while driven; the set equals events[] (onChange).
  'input-percentage:3:extra-events:InputPercentage': async (_c: any, env: Env) => {
    const fired: string[] = [];
    const onChange = (): void => { fired.push('onChange'); };
    const m = await env.mount({ force_locale: 'en-US', onChange });
    try {
      const c = control(m.host);
      await setValue(c, '42');
      await act(async () => { c.focus(); });
      await act(async () => { c.blur(); });
      expect([...new Set(fired)]).toEqual(['onChange']);
    } finally { await m.unmount(); }
  },
  // null -- keys[] is empty: a driven run writes no storage key.
  'input-percentage:3:extra-keys:InputPercentage': async (_c: any, env: Env) => {
    const writes: string[] = [];
    const real = Storage.prototype.setItem;
    Storage.prototype.setItem = function (this: Storage, key: string, value: string) { writes.push(key); return real.call(this, key, value); };
    try {
      const m = await env.mount({ force_locale: 'en-US', value: 35.55 });
      try {
        const c = control(m.host);
        await setValue(c, '42');
        await act(async () => { c.focus(); });
        await act(async () => { c.blur(); });
      } finally { await m.unmount(); }
      expect(writes).toEqual([]);
    } finally { Storage.prototype.setItem = real; }
  },
  // {"kind":"containing-block","a":"root"} -- the absolutely-positioned decorations resolve against a
  // positioned ancestor INSIDE the root, so nothing escapes to the page.
  'input-percentage:geometry:containing-block': async (_c: any, env: Env) => {
    const m = await env.mount(env.args);
    try {
      const r = root(m.host);
      expect(r.ownerDocument.body.contains(r)).toBe(true);
      const row = control(m.host).parentElement as HTMLElement;
      expect(r.contains(row)).toBe(true);
      expect(row.className).toContain('relative');
    } finally { await m.unmount(); }
  },
};
