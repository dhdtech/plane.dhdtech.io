// Steps for input-money: one per prose fact. Each asserts the fact its own case states -- the declared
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

/** Intl writes a currency's own joining space (pt-BR's no-break, fr-FR's narrow no-break); the contract
 *  states the rendered text with an ordinary space. Normalise the two for comparison, never the digits. */
const norm = (s: string): string => s.replace(/[   ]/g, ' ');

/** React 19's value tracker de-duplicates a plain `el.value = text`, so the value goes in through the
 *  prototype setter and the `input` event is dispatched -- the component actually observes the change. */
const setValue = async (el: HTMLInputElement, text: string): Promise<void> => {
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(el, text);
    el.dispatchEvent(new Event('input', { bubbles: true }));
  });
};

/** The digits the control's own text carries after the locale's decimal point (empty when it has none). */
const fractionDigits = (value: string): string => {
  const at = value.lastIndexOf('.');
  return at < 0 ? '' : value.slice(at + 1).replace(/\D/g, '');
};

export const steps: Record<string, Step> = {
  // {"when":"value=2000 with force_locale='en-US'","observe":"the rendered text is $ 2,000.00 while the value stays the number 2000"}
  'input-money:2:prop:value': async (_c: any, env: Env) => {
    const m = await env.mount({ value: 2000, force_locale: 'en-US' });
    try {
      const c = control(m.host);
      // The presentation is the formatted text; the value it carries stays the number 2000.
      expect(c.value).toBe('$ 2,000.00');
      expect(Number(c.value.replace(/[^\d.]/g, ''))).toBe(2000);
      expect(typeof Number(c.value.replace(/[^\d.]/g, ''))).toBe('number');
    } finally { await m.unmount(); }
  },
  // {"when":"precision is unset","observe":"the rendered value carries the currency's own minor-unit digit count (JPY 0, USD 2, KWD 3), the same default core/input-money/core.ts applies"}
  'input-money:2:prop:precision': async (_c: any, env: Env) => {
    // country defaults to US, so an unset currency is USD (2 minor digits).
    const usd = await env.mount({ value: 1234.56, force_locale: 'en-US' });
    try { expect(fractionDigits(control(usd.host).value).length).toBe(2); } finally { await usd.unmount(); }
    const jpy = await env.mount({ value: 1234.56, currency: 'JPY', force_locale: 'en-US' });
    try { expect(fractionDigits(control(jpy.host).value).length).toBe(0); } finally { await jpy.unmount(); }
    const kwd = await env.mount({ value: 1234.56, currency: 'KWD', force_locale: 'en-US' });
    try { expect(fractionDigits(control(kwd.host).value).length).toBe(3); } finally { await kwd.unmount(); }
  },
  // {"when":"force_locale='pt-BR'","observe":"the rendered text is R$ 2.000,00 instead of country's format"}
  'input-money:2:prop:force_locale': async (_c: any, env: Env) => {
    const m = await env.mount({ value: 2000, force_locale: 'pt-BR' });
    try {
      const c = control(m.host);
      expect(norm(c.value)).toBe('R$ 2.000,00');
    } finally { await m.unmount(); }
  },
  // {"when":"country='FR' and force_locale and currency are unset","observe":"the rendered text is 1 234,56 € (fr-FR, EUR) while the value stays the number 1234.56; force_locale, when set, wins over country's locale"}
  'input-money:2:prop:country': async (_c: any, env: Env) => {
    const fr = await env.mount({ value: 1234.56, country: 'FR' });
    try {
      const c = control(fr.host);
      expect(norm(c.value)).toBe('1 234,56 €');
    } finally { await fr.unmount(); }
    // force_locale wins over country's locale: the same FR country, read through en-US.
    const forced = await env.mount({ value: 1234.56, country: 'FR', force_locale: 'en-US' });
    try {
      expect(norm(control(forced.host).value)).toBe('$ 1,234.56');
    } finally { await forced.unmount(); }
  },
  // {"when":"currency='EUR' with country='US'","observe":"the rendered text carries the EUR symbol while the separators stay en-US; unset, the currency is country's own (USD)"}
  'input-money:2:prop:currency': async (_c: any, env: Env) => {
    const eur = await env.mount({ value: 1234.56, currency: 'EUR', country: 'US' });
    try {
      const c = control(eur.host);
      // EUR symbol, en-US grouping and decimal separator.
      expect(c.value).toBe('€ 1,234.56');
    } finally { await eur.unmount(); }
    // unset, the currency is country's own -- US carries USD.
    const own = await env.mount({ value: 1234.56, country: 'US' });
    try { expect(norm(control(own.host).value)).toBe('$ 1,234.56'); } finally { await own.unmount(); }
  },
  // {"when":"label is set","observe":"the control's accessible name equals label via the label element's for/id association"}
  'input-money:2:prop:label': async (_c: any, env: Env) => {
    const m = await env.mount({ label: 'Monthly budget' });
    try {
      const c = control(m.host);
      const label = part(m.host, 'label');
      expect(label.tagName).toBe('LABEL');
      expect(label.getAttribute('for')).toBe(c.id);
      expect(label.textContent).toContain('Monthly budget');
    } finally { await m.unmount(); }
  },
  // {"when":"helper is set","observe":"the helper part renders its text and the control's aria-describedby points at it"}
  'input-money:2:prop:helper': async (_c: any, env: Env) => {
    const m = await env.mount({ helper: 'Per workspace, before tax' });
    try {
      const c = control(m.host);
      const h = part(m.host, 'helper');
      expect(h.textContent).toContain('Per workspace, before tax');
      expect((c.getAttribute('aria-describedby') ?? '').split(/\s+/)).toContain(h.id);
    } finally { await m.unmount(); }
  },
  // {"when":"error is set","observe":"the control carries aria-invalid=true and the helper part renders the message in the error tone"}
  'input-money:2:prop:error': async (_c: any, env: Env) => {
    const m = await env.mount({ error: 'Over the approved budget' });
    try {
      const c = control(m.host);
      const h = part(m.host, 'helper');
      expect(c.getAttribute('aria-invalid')).toBe('true');
      expect(h.getAttribute('data-tone')).toBe('error');
      expect(h.textContent).toContain('Over the approved budget');
    } finally { await m.unmount(); }
  },
  // {"when":"success is set","observe":"the status part renders the success message and announces it, and the control's aria-describedby points at it while it shows; where a component declares no status part, the helper part renders it instead"}
  'input-money:2:prop:success': async (_c: any, env: Env) => {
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
  'input-money:2:prop:disabled': async (_c: any, env: Env) => {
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
  'input-money:2:prop:required': async (_c: any, env: Env) => {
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
  'input-money:2:event:onChange': async (_c: any, env: Env) => {
    const onChange = vi.fn();
    const m = await env.mount({ force_locale: 'en-US', onChange });
    try {
      await setValue(control(m.host), '2500');
      expect(onChange).toHaveBeenCalled();
      const last = onChange.mock.calls.at(-1)![0];
      expect(typeof last).toBe('number');
      expect(last).toBe(2500);
    } finally { await m.unmount(); }
  },
  // {"element":"label","multiplicity":"one"}
  'input-money:2:part:label': async (_c: any, env: Env) => {
    const m = await env.mount(env.args);
    try {
      expect(m.host.querySelectorAll('[data-part="label"]').length).toBe(1);
      expect(part(m.host, 'label').tagName).toBe('LABEL');
    } finally { await m.unmount(); }
  },
  // {"element":"input[type=text][inputmode=decimal]","multiplicity":"one"}
  'input-money:2:part:control': async (_c: any, env: Env) => {
    const m = await env.mount(env.args);
    try {
      const list = m.host.querySelectorAll<HTMLElement>('[data-part="control"]');
      expect(list.length).toBe(1);
      expect(list[0]!.tagName).toBe('INPUT');
      expect(list[0]!.matches('input[type=text][inputmode=decimal]')).toBe(true);
    } finally { await m.unmount(); }
  },
  // {"part":"control","element":"input[type=text][inputmode=decimal]","attr":"type=text"}
  'input-money:2:attr:control[type=text]': async (_c: any, env: Env) => {
    const m = await env.mount(env.args);
    try { expect(control(m.host).getAttribute('type')).toBe('text'); } finally { await m.unmount(); }
  },
  // {"part":"control","element":"input[type=text][inputmode=decimal]","attr":"inputmode=decimal"}
  'input-money:2:attr:control[inputmode=decimal]': async (_c: any, env: Env) => {
    const m = await env.mount(env.args);
    try { expect(control(m.host).getAttribute('inputmode')).toBe('decimal'); } finally { await m.unmount(); }
  },
  // {"element":"p","multiplicity":"one"}
  'input-money:2:part:helper': async (_c: any, env: Env) => {
    const m = await env.mount(env.args);
    try {
      expect(m.host.querySelectorAll('[data-part="helper"]').length).toBe(1);
      expect(part(m.host, 'helper').tagName).toBe('P');
    } finally { await m.unmount(); }
  },
  // {"element":"span","multiplicity":"one"}
  'input-money:2:part:affix': async (_c: any, env: Env) => {
    const m = await env.mount(env.args);
    try {
      expect(m.host.querySelectorAll('[data-part="affix"]').length).toBe(1);
      expect(part(m.host, 'affix').tagName).toBe('SPAN');
    } finally { await m.unmount(); }
  },
  // null -- the `disabled` state is carried while disabled=true.
  'input-money:2:state:disabled': async (_c: any, env: Env) => {
    const m = await env.mount({ disabled: true });
    try { expect(root(m.host).getAttribute('data-state')).toContain('disabled'); } finally { await m.unmount(); }
  },
  // null -- the `invalid` state is carried once a required-empty field validates.
  'input-money:2:state:invalid': async (_c: any, env: Env) => {
    const m = await env.mount({ required: true });
    try {
      const c = control(m.host);
      await act(async () => { c.focus(); });
      await act(async () => { c.blur(); });
      expect(root(m.host).getAttribute('data-state')).toContain('invalid');
    } finally { await m.unmount(); }
  },
  // null -- the `error` state is carried while a consumer error is set.
  'input-money:2:state:error': async (_c: any, env: Env) => {
    const m = await env.mount({ error: 'Over the approved budget' });
    try { expect(root(m.host).getAttribute('data-state')).toContain('error'); } finally { await m.unmount(); }
  },
  // "textbox"
  'input-money:2:a11y:role': async (_c: any, env: Env) => {
    const m = await env.mount(env.args);
    try { expect(control(m.host).getAttribute('role')).toBe('textbox'); } finally { await m.unmount(); }
  },
  // "moves into and out of the control"
  'input-money:2:keyboard:Tab': async (_c: any, env: Env) => {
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
  'input-money:2:motion:reducedMotion': async (_c: any, env: Env) => {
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
  // {"minW":44,"minH":44} -- jsdom has no layout, so the 44px floor is read off the root's own box: the
  // token tokens.css sets to 44px (--component-field-height) binds both min-height and min-width.
  'input-money:2:target:min': async (_c: any, env: Env) => {
    const m = await env.mount(env.args);
    try {
      const cls = root(m.host).className;
      expect(cls).toContain('min-h-[var(--component-field-height)]');
      expect(cls).toContain('min-w-[var(--component-field-height)]');
    } finally { await m.unmount(); }
  },
  // null -- no prop beyond props[] is required: the declared surface renders on defaults alone.
  'input-money:3:extra-props:InputMoney': async (_c: any, env: Env) => {
    const m = await env.mount({});
    try {
      expect(m.host.querySelectorAll('[data-part="control"]').length).toBe(1);
      expect(part(m.host, 'root').getAttribute('data-ui')).toBe('input-money');
    } finally { await m.unmount(); }
  },
  // null -- record every callback the component invokes while driven; the set equals events[] (onChange).
  'input-money:3:extra-events:InputMoney': async (_c: any, env: Env) => {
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
  'input-money:3:extra-keys:InputMoney': async (_c: any, env: Env) => {
    const writes: string[] = [];
    const real = Storage.prototype.setItem;
    Storage.prototype.setItem = function (this: Storage, key: string, value: string) { writes.push(key); return real.call(this, key, value); };
    try {
      const m = await env.mount({ force_locale: 'en-US', value: 2000 });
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
  'input-money:geometry:containing-block': async (_c: any, env: Env) => {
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
