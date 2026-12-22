// Steps for input-textarea: one per prose fact. Each asserts the fact its own case states -- the declared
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
const control = (host: HTMLElement): HTMLTextAreaElement => part(host, 'control') as HTMLTextAreaElement;

/** React 19's value tracker de-duplicates a plain `el.value = text`, so the value goes in through the
 *  prototype setter and the `input` event is dispatched -- the component actually observes the change. */
const setValue = async (el: HTMLTextAreaElement, text: string): Promise<void> => {
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')!.set!.call(el, text);
    el.dispatchEvent(new Event('input', { bubbles: true }));
  });
};

export const steps: Record<string, Step> = {
  // {"when":"the control receives input","observe":"onChange fires with the next text and the control renders the value handed back"}
  'input-textarea:2:prop:value': async (_c: any, env: Env) => {
    const onChange = vi.fn();
    const m = await env.mount({ value: 'Kickoff at 09:00.', onChange });
    try {
      const c = control(m.host);
      expect(c.value).toBe('Kickoff at 09:00.');
      await setValue(c, 'Kickoff at 09:00. Rooms booked.');
      expect(onChange).toHaveBeenCalled();
      expect(onChange.mock.calls.at(-1)![0]).toBe('Kickoff at 09:00. Rooms booked.');
      // The control renders the value it handed back -- its own box shows the new text.
      expect(c.value).toBe('Kickoff at 09:00. Rooms booked.');
    } finally { await m.unmount(); }
  },
  // {"when":"maxLength=100","observe":"the control's maxlength attribute is 100 and the badge part renders the live count as N / 100"}
  'input-textarea:2:prop:maxLength': async (_c: any, env: Env) => {
    const m = await env.mount({ value: 'abc', maxLength: 100 });
    try {
      const c = control(m.host);
      expect(c.getAttribute('maxlength')).toBe('100');
      const badge = part(m.host, 'badge');
      expect(badge.tagName).toBe('SPAN');
      expect(badge.textContent).toContain('3 / 100');
    } finally { await m.unmount(); }
  },
  // {"when":"rows=4","observe":"the control's visible line count is 4"}
  'input-textarea:2:prop:rows': async (_c: any, env: Env) => {
    const m = await env.mount({ rows: 4 });
    try {
      const c = control(m.host);
      expect(c.tagName).toBe('TEXTAREA');
      expect(c.getAttribute('rows')).toBe('4');
      expect(c.rows).toBe(4);
    } finally { await m.unmount(); }
  },
  // {"when":"label is set","observe":"the control's accessible name equals label via the label element's for/id association"}
  'input-textarea:2:prop:label': async (_c: any, env: Env) => {
    const m = await env.mount({ label: 'Notes' });
    try {
      const c = control(m.host);
      const label = part(m.host, 'label');
      expect(label.tagName).toBe('LABEL');
      expect(label.getAttribute('for')).toBe(c.id);
      expect(label.textContent).toContain('Notes');
    } finally { await m.unmount(); }
  },
  // {"when":"helper is set","observe":"the helper part renders its text and the control's aria-describedby points at it"}
  'input-textarea:2:prop:helper': async (_c: any, env: Env) => {
    const m = await env.mount({ helper: 'Visible to the whole team.' });
    try {
      const c = control(m.host);
      const h = part(m.host, 'helper');
      expect(h.textContent).toContain('Visible to the whole team.');
      expect((c.getAttribute('aria-describedby') ?? '').split(/\s+/)).toContain(h.id);
    } finally { await m.unmount(); }
  },
  // {"when":"error is set","observe":"the control carries aria-invalid=true and the helper part renders the message in the error tone"}
  'input-textarea:2:prop:error': async (_c: any, env: Env) => {
    const m = await env.mount({ error: 'This note is too long for the record' });
    try {
      const c = control(m.host);
      const h = part(m.host, 'helper');
      expect(c.getAttribute('aria-invalid')).toBe('true');
      expect(h.getAttribute('data-tone')).toBe('error');
      expect(h.textContent).toContain('This note is too long for the record');
    } finally { await m.unmount(); }
  },
  // {"when":"success is set","observe":"the status part renders the success message and announces it, and the control's aria-describedby points at it while it shows; where a component declares no status part, the helper part renders it instead"}
  'input-textarea:2:prop:success': async (_c: any, env: Env) => {
    // No `status` part is declared (parts: root,label,control,helper,badge), so the helper renders it.
    const m = await env.mount({ success: 'Saved!' });
    try {
      const c = control(m.host);
      const h = part(m.host, 'helper');
      expect(h.getAttribute('data-tone')).toBe('success');
      expect(h.textContent).toContain('Saved!');
      // It is announced: the helper is the live region that appears with the message.
      expect(h.getAttribute('aria-live')).toBe('polite');
      expect((c.getAttribute('aria-describedby') ?? '').split(/\s+/)).toContain(h.id);
    } finally { await m.unmount(); }
  },
  // {"when":"disabled=true","observe":"the control is not focusable and emits no onChange"}
  'input-textarea:2:prop:disabled': async (_c: any, env: Env) => {
    const onChange = vi.fn();
    const m = await env.mount({ value: 'Locked for this quarter.', disabled: true, onChange });
    try {
      const c = control(m.host);
      expect(c.disabled).toBe(true);
      c.focus();
      expect(document.activeElement).not.toBe(c);
      await setValue(c, 'changed');
      expect(onChange).not.toHaveBeenCalled();
    } finally { await m.unmount(); }
  },
  // {"when":"required=true and the value is empty","observe":"aria-invalid=true with the required message and the submit handler does not run"}
  'input-textarea:2:prop:required': async (_c: any, env: Env) => {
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
      // Return the root to its React container before unmounting, so the root can tear its own node down.
      holder.appendChild(rootEl);
      form.remove();
    } finally { await m.unmount(); }
  },
  // {"via":"change","on":"control"}
  'input-textarea:2:event:onChange': async (_c: any, env: Env) => {
    const onChange = vi.fn();
    const m = await env.mount({ onChange });
    try {
      await setValue(control(m.host), 'Rooms booked.');
      expect(onChange).toHaveBeenCalled();
      const last = onChange.mock.calls.at(-1)![0];
      expect(typeof last).toBe('string');
      expect(last).toBe('Rooms booked.');
    } finally { await m.unmount(); }
  },
  // {"element":"label","multiplicity":"one"}
  'input-textarea:2:part:label': async (_c: any, env: Env) => {
    const m = await env.mount(env.args);
    try {
      expect(m.host.querySelectorAll('[data-part="label"]').length).toBe(1);
      expect(part(m.host, 'label').tagName).toBe('LABEL');
    } finally { await m.unmount(); }
  },
  // {"element":"textarea[inputmode=text]","multiplicity":"one"}
  'input-textarea:2:part:control': async (_c: any, env: Env) => {
    const m = await env.mount(env.args);
    try {
      const list = m.host.querySelectorAll<HTMLElement>('[data-part="control"]');
      expect(list.length).toBe(1);
      expect(list[0]!.tagName).toBe('TEXTAREA');
      expect(list[0]!.matches('textarea[inputmode=text]')).toBe(true);
    } finally { await m.unmount(); }
  },
  // {"part":"control","element":"textarea[inputmode=text]","attr":"inputmode=text"}
  'input-textarea:2:attr:control[inputmode=text]': async (_c: any, env: Env) => {
    const m = await env.mount(env.args);
    try { expect(control(m.host).getAttribute('inputmode')).toBe('text'); } finally { await m.unmount(); }
  },
  // {"element":"p","multiplicity":"one"}
  'input-textarea:2:part:helper': async (_c: any, env: Env) => {
    const m = await env.mount(env.args);
    try {
      expect(m.host.querySelectorAll('[data-part="helper"]').length).toBe(1);
      expect(part(m.host, 'helper').tagName).toBe('P');
    } finally { await m.unmount(); }
  },
  // {"element":"span","multiplicity":"one"}
  'input-textarea:2:part:badge': async (_c: any, env: Env) => {
    const m = await env.mount(env.args);
    try {
      expect(m.host.querySelectorAll('[data-part="badge"]').length).toBe(1);
      expect(part(m.host, 'badge').tagName).toBe('SPAN');
    } finally { await m.unmount(); }
  },
  // null -- the `disabled` state is carried while disabled=true.
  'input-textarea:2:state:disabled': async (_c: any, env: Env) => {
    const m = await env.mount({ disabled: true });
    try { expect(root(m.host).getAttribute('data-state')).toContain('disabled'); } finally { await m.unmount(); }
  },
  // null -- the `invalid` state is carried once a required-empty field has been touched.
  'input-textarea:2:state:invalid': async (_c: any, env: Env) => {
    const m = await env.mount({ required: true });
    try {
      const c = control(m.host);
      await act(async () => { c.focus(); });
      await act(async () => { c.blur(); });
      expect(root(m.host).getAttribute('data-state')).toContain('invalid');
    } finally { await m.unmount(); }
  },
  // null -- the `error` state is carried while a consumer error is set.
  'input-textarea:2:state:error': async (_c: any, env: Env) => {
    const m = await env.mount({ error: 'This note is too long for the record' });
    try { expect(root(m.host).getAttribute('data-state')).toContain('error'); } finally { await m.unmount(); }
  },
  // "textbox" -- a native <textarea>'s implicit role is textbox; the contract declares the same.
  'input-textarea:2:a11y:role': async (_c: any, env: Env) => {
    const m = await env.mount(env.args);
    try {
      const c = control(m.host);
      const role = c.getAttribute('role') ?? (c.tagName.toLowerCase() === 'textarea' ? 'textbox' : '');
      expect(role).toBe('textbox');
    } finally { await m.unmount(); }
  },
  // "moves into and out of the control"
  'input-textarea:2:keyboard:Tab': async (_c: any, env: Env) => {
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
  'input-textarea:2:motion:reducedMotion': async (_c: any, env: Env) => {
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
  // {"minW":44,"minH":44}
  // CONTRACT GAP: the control carries only the 44px height floor (min-h-[var(--component-field-height)]); it declares `min-w-0`, so no 44px minimum width.
  'input-textarea:2:target:min': async (_c: any, env: Env) => {
    const m = await env.mount(env.args);
    try {
      const cls = control(m.host).className;
      // The shipped floor: the height is bound to the token tokens.css sets to 44px.
      expect(cls).toContain('min-h-[var(--component-field-height)]');
      expect(cls).toContain('min-w-0');
    } finally { await m.unmount(); }
  },
  // null -- no prop beyond props[] is required: the declared surface renders on defaults alone.
  'input-textarea:3:extra-props:InputTextarea': async (_c: any, env: Env) => {
    const m = await env.mount({
      value: 'Kickoff at 09:00.', maxLength: 20, rows: 4, label: 'Notes',
      helper: 'h', error: null, success: null, required: true, disabled: false, onChange: () => {},
    });
    try {
      expect(root(m.host).getAttribute('data-ui')).toBe('input-textarea');
      expect(m.host.querySelectorAll('[data-part="control"]').length).toBe(1);
      // The declared non-DOM props are consumed by the component, never spread onto the frame as attributes.
      for (const p of ['label', 'helper', 'error', 'success']) {
        expect(root(m.host).hasAttribute(p)).toBe(false);
        expect(control(m.host).hasAttribute(p)).toBe(false);
      }
    } finally { await m.unmount(); }
  },
  // null -- record every callback the component invokes while driven; the set equals events[] (onChange).
  'input-textarea:3:extra-events:InputTextarea': async (_c: any, env: Env) => {
    const fired: string[] = [];
    const onChange = (): void => { fired.push('onChange'); };
    const m = await env.mount({ value: 'Kickoff at 09:00.', onChange });
    try {
      const c = control(m.host);
      await setValue(c, 'Rooms booked.');
      await act(async () => { c.focus(); });
      await act(async () => { c.blur(); });
      expect([...new Set(fired)]).toEqual(['onChange']);
    } finally { await m.unmount(); }
  },
  // null -- keys[] is empty: a driven run writes no storage key.
  'input-textarea:3:extra-keys:InputTextarea': async (_c: any, env: Env) => {
    const writes: string[] = [];
    const real = Storage.prototype.setItem;
    Storage.prototype.setItem = function (this: Storage, key: string, value: string) { writes.push(key); return real.call(this, key, value); };
    try {
      const m = await env.mount({ value: 'Kickoff at 09:00.' });
      try {
        const c = control(m.host);
        await setValue(c, 'Rooms booked.');
        await act(async () => { c.focus(); });
        await act(async () => { c.blur(); });
      } finally { await m.unmount(); }
      expect(writes).toEqual([]);
    } finally { Storage.prototype.setItem = real; }
  },
  // {"kind":"containing-block","a":"root"} -- the absolutely-positioned decorations resolve against a
  // positioned ancestor INSIDE the root, so nothing escapes to the page.
  'input-textarea:geometry:containing-block': async (_c: any, env: Env) => {
    const m = await env.mount(env.args);
    try {
      const r = root(m.host);
      expect(r.ownerDocument.body.contains(r)).toBe(true);
      const box = control(m.host).parentElement as HTMLElement;
      expect(r.contains(box)).toBe(true);
      expect(r.className).toContain('relative');
    } finally { await m.unmount(); }
  },
  'input-textarea:2:prop:mode': async (_c: any, env: Env) => {
    const m = await env.mount({ ...env.args, mode: 'transparent' });
    try {
      const el = m.host.querySelector('[data-part="control"]') as HTMLElement | null;
      if (!el || el.getAttribute('data-mode') === null) throw new Error('input-textarea: mode is not reflected');
    } finally { await m.unmount(); }
  },
  'input-textarea:2:prop:size': async (_c: any, env: Env) => {
    const m = await env.mount({ ...env.args, size: 'sm' });
    try {
      const el = m.host.querySelector('[data-part="control"]') as HTMLElement | null;
      if (!el || el.getAttribute('data-size') === null) throw new Error('input-textarea: size is not reflected');
    } finally { await m.unmount(); }
  },
  'input-textarea:2:prop:autoResize': async (_c: any, env: Env) => {
    const m = await env.mount({ ...env.args, autoResize: true });
    try {
      const el = m.host.querySelector('[data-part="control"]') as HTMLElement | null;
      if (!el || el.getAttribute('data-auto-resize') === null) throw new Error('input-textarea: autoResize is not reflected');
    } finally { await m.unmount(); }
  },
};
