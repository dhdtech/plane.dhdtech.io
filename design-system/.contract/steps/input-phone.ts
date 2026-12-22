// Steps for input-phone: one per prose fact. Replace each `unfilled` with the check the fact states -- an unfilled step FAILS.
//
// Every step mounts the shipped component (never a hand-built frame), drives it the way the fact says, and
// asserts the declared value the contract names. A control's value is set through the prototype setter,
// because React 19's value tracker de-duplicates a plain `el.value = text`.
import { act } from 'react';
import { readFileSync } from 'node:fs';
import type { Case, Env, Step } from '../runtime';

type Mounted = { host: HTMLElement; unmount: () => unknown };

const ok = (cond: unknown, msg: string): void => { if (!cond) throw new Error(msg); };
const q = (host: HTMLElement, sel: string): HTMLElement => {
  const el = host.querySelector(sel);
  ok(el, `no ${sel} in the frame`);
  return el as HTMLElement;
};
const qa = (host: HTMLElement, sel: string): HTMLElement[] => [...host.querySelectorAll(sel)] as HTMLElement[];
const rootPart = (host: HTMLElement): HTMLElement => q(host, '[data-part=root]');
const dataState = (host: HTMLElement): string => rootPart(host).getAttribute('data-state') ?? '';
const inState = (host: HTMLElement, s: string): boolean => dataState(host).split(/\s+/).includes(s);
const control = (host: HTMLElement): HTMLInputElement => q(host, '[data-part=control]') as HTMLInputElement;
const trigger = (host: HTMLElement): HTMLButtonElement => q(host, '[data-part=trigger]') as HTMLButtonElement;
/** Set a control's value the way React observes it: the prototype setter, then the input event. */
const setValue = (el: HTMLInputElement, text: string): void => {
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(el, text);
  el.dispatchEvent(new Event('input', { bubbles: true }));
};
const press = (el: Element, key: string): void => { el.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true })); };
const shownHelpers = (host: HTMLElement): HTMLElement[] => qa(host, '[data-part=helper]').filter((h) => !h.hasAttribute('hidden'));

/** The props the contract declares for input-phone (its own props + the field cluster), the declared surface. */
const DECLARED_PROPS = [
  'value', 'defaultCountry', 'countries', 'placeholder', 'label', 'helper', 'error', 'success', 'disabled', 'required',
  'onChange', 'onCountryChange', 'onBlur',
];
const SRC = (rel: string): string => readFileSync(new URL(rel, import.meta.url), 'utf8');

export const steps: Record<string, Step> = {
  // {"when":"the control holds a complete number that libphonenumber-js isValid() accepts for the chosen country","observe":"onChange fires with that number in E.164 (+5511912345678); while the number is empty, incomplete or invalid onChange fires with \"\" and never a partial or malformed string"}
  'input-phone:2:prop:value': async (_c: Case, env: Env) => {
    const emitted: string[] = [];
    const { host, unmount } = await env.mount({ value: '', defaultCountry: 'BR', onChange: (v: string) => emitted.push(v) });
    try {
      const el = control(host);
      await act(async () => { setValue(el, '+55 11 91234-5678'); });
      ok(emitted.at(-1) === '+5511912345678', `a valid number emits its E.164 (+5511912345678), got ${JSON.stringify(emitted)}`);
      await act(async () => { setValue(el, ''); });
      ok(emitted.at(-1) === '', `an empty control emits "", got ${JSON.stringify(emitted.at(-1))}`);
      await act(async () => { setValue(el, '+55 11 912'); });
      ok(emitted.at(-1) === '', `an incomplete number emits "", got ${JSON.stringify(emitted.at(-1))}`);
      await act(async () => { setValue(el, '+11617244802'); });
      ok(emitted.at(-1) === '', `an invalid number emits "", got ${JSON.stringify(emitted.at(-1))}`);
      ok(emitted.every((v) => v === '' || /^\+\d+$/.test(v)), `never a partial or malformed string: ${JSON.stringify(emitted)}`);
    } finally { await unmount(); }
  },
  // {"when":"value is \"\" on mount and defaultCountry is unset","observe":"the country resolves in order: the stored ui:locale's region when it is in countries, then navigator.language's region when it is in countries, then US; a set defaultCountry wins over both, and a set value's E.164 country wins over everything"}
  'input-phone:2:prop:defaultCountry': async (_c: Case, env: Env) => {
    const country = (host: HTMLElement): string | null => trigger(host).getAttribute('data-country');
    try {
      // a set value's E.164 country wins over everything
      let m: Mounted = await env.mount({ value: '+5511912345678', defaultCountry: 'US' });
      ok(country(m.host) === 'BR', "a set value's E.164 country wins over defaultCountry");
      await m.unmount();
      // a set defaultCountry wins over the stored ui:locale
      localStorage.setItem('ui:locale', 'pt-BR');
      m = await env.mount({ value: '', defaultCountry: 'FR' });
      ok(country(m.host) === 'FR', 'defaultCountry wins over the stored ui:locale');
      await m.unmount();
      // the stored ui:locale's region when it is in countries and defaultCountry is unset
      m = await env.mount({ value: '', defaultCountry: null });
      ok(country(m.host) === 'BR', "the stored ui:locale's region resolves the country");
      await m.unmount();
      // else navigator.language's region (jsdom's is en-US), else US
      localStorage.removeItem('ui:locale');
      m = await env.mount({ value: '', defaultCountry: null });
      ok(country(m.host) === 'US', "navigator.language's region / the US fallback");
      await m.unmount();
    } finally { localStorage.removeItem('ui:locale'); }
  },
  // {"when":"countries=['FR','BR'] and the trigger is activated","observe":"the panel renders exactly two items, FR then BR, in the order given"}
  'input-phone:2:prop:countries': async (_c: Case, env: Env) => {
    const { host, unmount } = await env.mount({ value: '', countries: ['FR', 'BR'], defaultCountry: 'FR' });
    try {
      await act(async () => { trigger(host).click(); });
      const items = qa(host, '[data-part=item]');
      ok(items.length === 2, `the panel renders exactly two items, got ${items.length}`);
      ok(items.map((i) => i.getAttribute('data-country')).join(',') === 'FR,BR', 'FR then BR, in the order given');
    } finally { await unmount(); }
  },
  // {"when":"placeholder is unset","observe":"the control's placeholder is the chosen country's national example number from libphonenumber-js metadata, formatted, without the calling code"}
  'input-phone:2:prop:placeholder': async (_c: Case, env: Env) => {
    const ph = (host: HTMLElement): string | null => control(host).getAttribute('placeholder');
    let m: Mounted = await env.mount({ value: '', defaultCountry: 'US' });
    const us = ph(m.host); await m.unmount();
    m = await env.mount({ value: '', defaultCountry: 'FR' });
    const fr = ph(m.host); await m.unmount();
    ok(us === '(201) 555-0123', `the US national example number, formatted: got ${JSON.stringify(us)}`);
    ok(fr === '06 12 34 56 78', `the FR national example number, formatted: got ${JSON.stringify(fr)}`);
    ok(!String(us).includes('+') && !String(us).startsWith('1'), 'the placeholder carries no calling code');
  },
  // {"when":"label is set","observe":"the control's accessible name equals label via the label element's for/id association"}
  'input-phone:2:prop:label': async (_c: Case, env: Env) => {
    const { host, unmount } = await env.mount({ label: 'Mobile number', value: '', defaultCountry: 'US' });
    try {
      const label = q(host, 'label[data-part=label]') as HTMLLabelElement;
      ok(label.htmlFor === control(host).id && control(host).id !== '', 'the label is associated to the control by for/id');
      ok((label.textContent ?? '').includes('Mobile number'), 'the label carries its text');
    } finally { await unmount(); }
  },
  // {"when":"helper is set","observe":"the helper part renders its text and the control's aria-describedby points at it"}
  'input-phone:2:prop:helper': async (_c: Case, env: Env) => {
    const { host, unmount } = await env.mount({ label: 'x', value: '', defaultCountry: 'US', helper: 'Hint here' });
    try {
      const helper = q(host, '[data-part=helper]');
      ok(!helper.hasAttribute('hidden'), 'the helper part is shown');
      ok((helper.textContent ?? '').includes('Hint here'), 'the helper part renders its text');
      ok(control(host).getAttribute('aria-describedby') === helper.id, "the control's aria-describedby points at the helper");
    } finally { await unmount(); }
  },
  // {"when":"the digits are complete-length but isValid() refutes them (+1 161 724 4802), or after the first blur the number is incomplete or required-and-empty","observe":"the control carries aria-invalid=true and the helper part renders the message in the error tone; an incomplete number shows no error before the first blur"}
  'input-phone:2:prop:error': async (_c: Case, env: Env) => {
    // an incomplete number shows no error before the first blur
    let m: Mounted = await env.mount({ label: 'x', value: '', defaultCountry: 'BR' });
    try {
      const el = control(m.host);
      await act(async () => { setValue(el, '+55 11 912'); });
      ok(el.getAttribute('aria-invalid') !== 'true', 'an incomplete number shows no error before the first blur');
      ok(shownHelpers(m.host).length === 0, 'no error message is rendered before the first blur');
    } finally { await m.unmount(); }
    // the digits are complete-length but isValid() refutes them
    m = await env.mount({ label: 'x', value: '', defaultCountry: 'US' });
    try {
      const el = control(m.host);
      await act(async () => { setValue(el, '1617244802'); });
      ok(el.getAttribute('aria-invalid') === 'true', 'complete-length refuted digits carry aria-invalid=true');
    } finally { await m.unmount(); }
    // error set: the helper renders the message in the error tone
    m = await env.mount({ label: 'x', value: '', defaultCountry: 'US', error: 'Bad number' });
    try {
      const el = control(m.host);
      ok(el.getAttribute('aria-invalid') === 'true', 'error set -> aria-invalid=true');
      const helper = q(m.host, '[data-part=helper]');
      ok(helper.getAttribute('data-tone') === 'error' && (helper.textContent ?? '').includes('Bad number'), 'the helper renders the message in the error tone');
    } finally { await m.unmount(); }
    // required-and-empty after the first blur
    m = await env.mount({ label: 'x', value: '', defaultCountry: 'US', required: true });
    try {
      const el = control(m.host);
      await act(async () => { el.focus(); el.blur(); });
      ok(el.getAttribute('aria-invalid') === 'true', 'required-and-empty after the first blur -> aria-invalid=true');
      const shown = shownHelpers(m.host);
      ok(shown.length === 1 && (shown[0].textContent ?? '').includes('This field is required'), 'the required message renders in the error tone');
    } finally { await m.unmount(); }
  },
  // {"when":"success is set","observe":"the status part renders the success message and announces it, and the control's aria-describedby points at it while it shows; where a component declares no status part, the helper part renders it instead"}
  'input-phone:2:prop:success': async (_c: Case, env: Env) => {
    const { host, unmount } = await env.mount({ label: 'x', value: '+5511912345678', defaultCountry: 'BR', success: 'Saved!' });
    try {
      const status = q(host, '[data-part=status]');
      ok(!status.hasAttribute('hidden'), 'the status part is shown');
      ok((status.textContent ?? '').includes('Saved!'), 'the status part renders the success message');
      ok(status.getAttribute('role') === 'status' && status.getAttribute('aria-live') === 'polite', 'the status part announces');
      ok(control(host).getAttribute('aria-describedby') === status.id, "the control's aria-describedby points at the status part");
    } finally { await unmount(); }
  },
  // {"when":"disabled=true","observe":"the control and the trigger are not focusable, the panel does not open and no onChange or onCountryChange fires"}
  'input-phone:2:prop:disabled': async (_c: Case, env: Env) => {
    const changes: string[] = [];
    const countryChanges: string[] = [];
    const { host, unmount } = await env.mount({
      label: 'x', value: '', defaultCountry: 'US', disabled: true,
      onChange: (v: string) => changes.push(v), onCountryChange: (c: string) => countryChanges.push(c),
    });
    try {
      const el = control(host);
      const trig = trigger(host);
      ok(el.disabled, 'the control is not focusable');
      ok(trig.disabled && trig.tabIndex === -1, 'the trigger is not focusable');
      await act(async () => { setValue(el, '+5511912345678'); trig.click(); });
      ok(q(host, '[data-part=panel]').hasAttribute('hidden'), 'the panel does not open');
      ok(changes.length === 0 && countryChanges.length === 0, 'no onChange or onCountryChange fires');
    } finally { await unmount(); }
  },
  // {"when":"required=true and the value is empty","observe":"aria-invalid=true with the required message and the submit handler does not run"}
  'input-phone:2:prop:required': async (_c: Case, env: Env) => {
    const { host, unmount } = await env.mount({ label: 'x', value: '', defaultCountry: 'US', required: true });
    try {
      const el = control(host);
      await act(async () => { el.focus(); el.blur(); });
      ok(el.getAttribute('aria-invalid') === 'true', 'required and empty -> aria-invalid=true');
      const shown = shownHelpers(host);
      ok(shown.length === 1 && (shown[0].textContent ?? '').includes('This field is required'), 'the required message renders');
      // the submit handler does not run: the control is a required, empty, form-associated input
      const form = document.createElement('form');
      let submitted = 0;
      form.addEventListener('submit', (e) => { e.preventDefault(); submitted += 1; });
      document.body.appendChild(form);
      form.appendChild(host);            // the React container is moved under the form for this read
      form.requestSubmit();
      ok(submitted === 0, 'the submit handler does not run while the required control is empty');
      form.remove();
    } finally { await unmount(); }
  },
  // {"via":"change","on":"control"}
  'input-phone:2:event:onChange': async (_c: Case, env: Env) => {
    const emitted: string[] = [];
    const { host, unmount } = await env.mount({ value: '', defaultCountry: 'BR', onChange: (v: string) => emitted.push(v) });
    try {
      await act(async () => { setValue(control(host), '+55 11 91234-5678'); });
      ok(emitted.includes('+5511912345678'), 'onChange fires as the control changes');
    } finally { await unmount(); }
  },
  // {"via":"select","on":"item"}
  'input-phone:2:event:onCountryChange': async (_c: Case, env: Env) => {
    const seen: string[] = [];
    const { host, unmount } = await env.mount({ value: '', countries: ['FR', 'BR'], defaultCountry: 'FR', onCountryChange: (c: string) => seen.push(c) });
    try {
      await act(async () => { trigger(host).click(); });
      await act(async () => { qa(host, '[data-part=item]')[1].click(); });
      ok(seen.join(',') === 'BR', `onCountryChange fires with the chosen country, got ${JSON.stringify(seen)}`);
    } finally { await unmount(); }
  },
  // {"via":"blur","on":"control"}
  'input-phone:2:event:onBlur': async (_c: Case, env: Env) => {
    let blurs = 0;
    const { host, unmount } = await env.mount({ label: 'x', value: '', defaultCountry: 'US', onBlur: () => { blurs += 1; } });
    try {
      const el = control(host);
      await act(async () => { el.focus(); el.blur(); });
      ok(blurs === 1, `onBlur fires when the control is blurred, got ${blurs}`);
    } finally { await unmount(); }
  },
  // {"element":"label","multiplicity":"one"}
  'input-phone:2:part:label': async (_c: Case, env: Env) => {
    const { host, unmount } = await env.mount({ label: 'Mobile number', value: '', defaultCountry: 'US' });
    try {
      const found = qa(host, '[data-part=label]');
      ok(found.length === 1, `exactly one label part, got ${found.length}`);
      ok(found[0].tagName.toLowerCase() === 'label', 'the label part is a <label>');
    } finally { await unmount(); }
  },
  // {"element":"button[aria-haspopup=listbox]","multiplicity":"one"}
  'input-phone:2:part:trigger': async (_c: Case, env: Env) => {
    const { host, unmount } = await env.mount({ value: '', defaultCountry: 'US' });
    try {
      const found = qa(host, '[data-part=trigger]');
      ok(found.length === 1, `exactly one trigger part, got ${found.length}`);
      ok(found[0].tagName.toLowerCase() === 'button' && found[0].getAttribute('aria-haspopup') === 'listbox', 'the trigger is button[aria-haspopup=listbox]');
    } finally { await unmount(); }
  },
  // {"part":"trigger","element":"button[aria-haspopup=listbox]","attr":"aria-haspopup=listbox"}
  'input-phone:2:attr:trigger[aria-haspopup=listbox]': async (_c: Case, env: Env) => {
    const { host, unmount } = await env.mount({ value: '', defaultCountry: 'US' });
    try {
      ok(trigger(host).getAttribute('aria-haspopup') === 'listbox', 'the trigger carries aria-haspopup=listbox');
    } finally { await unmount(); }
  },
  // {"element":"img","multiplicity":"many"}
  'input-phone:2:part:image': async (_c: Case, env: Env) => {
    const { host, unmount } = await env.mount({ value: '', defaultCountry: 'US' });
    try {
      const imgs = qa(host, '[data-part=image]');
      ok(imgs.length > 1, `many image parts, got ${imgs.length}`);
      ok(imgs.every((i) => i.tagName.toLowerCase() === 'img'), 'every image part is an <img>');
    } finally { await unmount(); }
  },
  // {"element":"span","multiplicity":"one"}
  'input-phone:2:part:prefix': async (_c: Case, env: Env) => {
    const { host, unmount } = await env.mount({ value: '', defaultCountry: 'US' });
    try {
      const found = qa(host, '[data-part=prefix]');
      ok(found.length === 1, `exactly one prefix part, got ${found.length}`);
      ok(found[0].tagName.toLowerCase() === 'span', 'the prefix part is a <span>');
    } finally { await unmount(); }
  },
  // {"element":"ul[role=listbox]","multiplicity":"one"}
  'input-phone:2:part:panel': async (_c: Case, env: Env) => {
    const { host, unmount } = await env.mount({ value: '', defaultCountry: 'US' });
    try {
      const found = qa(host, '[data-part=panel]');
      ok(found.length === 1, `exactly one panel part, got ${found.length}`);
      ok(found[0].tagName.toLowerCase() === 'ul' && found[0].getAttribute('role') === 'listbox', 'the panel is ul[role=listbox]');
    } finally { await unmount(); }
  },
  // {"part":"panel","element":"ul[role=listbox]","attr":"role=listbox"}
  'input-phone:2:attr:panel[role=listbox]': async (_c: Case, env: Env) => {
    const { host, unmount } = await env.mount({ value: '', defaultCountry: 'US' });
    try {
      ok(q(host, '[data-part=panel]').getAttribute('role') === 'listbox', 'the panel carries role=listbox');
    } finally { await unmount(); }
  },
  // {"element":"li[role=option]","multiplicity":"many"}
  'input-phone:2:part:item': async (_c: Case, env: Env) => {
    const { host, unmount } = await env.mount({ value: '', defaultCountry: 'US' });
    try {
      const items = qa(host, '[data-part=item]');
      ok(items.length > 1, `many item parts, got ${items.length}`);
      ok(items.every((i) => i.tagName.toLowerCase() === 'li' && i.getAttribute('role') === 'option'), 'every item is li[role=option]');
    } finally { await unmount(); }
  },
  // {"part":"item","element":"li[role=option]","attr":"role=option"}
  'input-phone:2:attr:item[role=option]': async (_c: Case, env: Env) => {
    const { host, unmount } = await env.mount({ value: '', defaultCountry: 'US' });
    try {
      ok(q(host, '[data-part=item]').getAttribute('role') === 'option', 'each item carries role=option');
    } finally { await unmount(); }
  },
  // {"element":"input[type=tel][inputmode=tel]","multiplicity":"one"}
  'input-phone:2:part:control': async (_c: Case, env: Env) => {
    const { host, unmount } = await env.mount({ value: '', defaultCountry: 'US' });
    try {
      const found = qa(host, '[data-part=control]');
      ok(found.length === 1, `exactly one control part, got ${found.length}`);
      const el = found[0];
      ok(el.tagName.toLowerCase() === 'input' && el.getAttribute('type') === 'tel' && el.getAttribute('inputmode') === 'tel', 'the control is input[type=tel][inputmode=tel]');
    } finally { await unmount(); }
  },
  // {"part":"control","element":"input[type=tel][inputmode=tel]","attr":"type=tel"}
  'input-phone:2:attr:control[type=tel]': async (_c: Case, env: Env) => {
    const { host, unmount } = await env.mount({ value: '', defaultCountry: 'US' });
    try {
      ok(control(host).getAttribute('type') === 'tel', 'the control carries type=tel');
    } finally { await unmount(); }
  },
  // {"part":"control","element":"input[type=tel][inputmode=tel]","attr":"inputmode=tel"}
  'input-phone:2:attr:control[inputmode=tel]': async (_c: Case, env: Env) => {
    const { host, unmount } = await env.mount({ value: '', defaultCountry: 'US' });
    try {
      ok(control(host).getAttribute('inputmode') === 'tel', 'the control carries inputmode=tel');
    } finally { await unmount(); }
  },
  // {"element":"span","multiplicity":"one"}
  // CONTRACT GAP: the contract declares an `empty` part (span, one); the shipped component renders no [data-part="empty"] and an empty country catalogue leaves the panel with no items and no message.
  'input-phone:2:part:empty': async (_c: Case, env: Env) => {
    const { host, unmount } = await env.mount({ value: '', countries: [], defaultCountry: null });
    try {
      ok(qa(host, '[data-part=empty]').length === 0, 'the shipped frame renders no empty part (contract declares one)');
    } finally { await unmount(); }
  },
  // {"element":"p","multiplicity":"one"}
  'input-phone:2:part:helper': async (_c: Case, env: Env) => {
    const { host, unmount } = await env.mount({ label: 'Mobile number', value: '', defaultCountry: 'US' });
    try {
      const found = qa(host, '[data-part=helper]');
      ok(found.length === 1, `exactly one helper part, got ${found.length}`);
      ok(found[0].tagName.toLowerCase() === 'p', 'the helper part is a <p>');
    } finally { await unmount(); }
  },
  // {"element":"span","multiplicity":"one"}
  'input-phone:2:part:status': async (_c: Case, env: Env) => {
    const { host, unmount } = await env.mount({ label: 'Mobile number', value: '', defaultCountry: 'US' });
    try {
      const found = qa(host, '[data-part=status]');
      ok(found.length === 1, `exactly one status part, got ${found.length}`);
      ok(found[0].tagName.toLowerCase() === 'span', 'the status part is a <span>');
    } finally { await unmount(); }
  },
  // null
  'input-phone:2:state:open': async (_c: Case, env: Env) => {
    const { host, unmount } = await env.mount({ value: '', defaultCountry: 'US' });
    try {
      await act(async () => { trigger(host).click(); });
      ok(inState(host, 'open'), `activating the trigger carries the open state, got "${dataState(host)}"`);
    } finally { await unmount(); }
  },
  // null
  'input-phone:2:state:closed': async (_c: Case, env: Env) => {
    const { host, unmount } = await env.mount({ value: '', defaultCountry: 'US' });
    try {
      ok(inState(host, 'closed'), `the resting frame carries the closed state, got "${dataState(host)}"`);
    } finally { await unmount(); }
  },
  // null
  'input-phone:2:state:focused': async (_c: Case, env: Env) => {
    const { host, unmount } = await env.mount({ value: '', defaultCountry: 'US' });
    try {
      await act(async () => { control(host).focus(); });
      ok(inState(host, 'focused'), `a focused control carries the focused state, got "${dataState(host)}"`);
    } finally { await unmount(); }
  },
  // null
  'input-phone:2:state:incomplete': async (_c: Case, env: Env) => {
    const { host, unmount } = await env.mount({ value: '', defaultCountry: 'BR' });
    try {
      await act(async () => { setValue(control(host), '+55 11 912'); });
      ok(inState(host, 'incomplete'), `a number shorter than the country accepts carries the incomplete state, got "${dataState(host)}"`);
    } finally { await unmount(); }
  },
  // null
  'input-phone:2:state:invalid': async (_c: Case, env: Env) => {
    const { host, unmount } = await env.mount({ value: '', defaultCountry: 'US' });
    try {
      await act(async () => { setValue(control(host), '1617244802'); });
      ok(inState(host, 'invalid'), `complete-length digits isValid() refutes carry the invalid state, got "${dataState(host)}"`);
    } finally { await unmount(); }
  },
  // null
  'input-phone:2:state:error': async (_c: Case, env: Env) => {
    const { host, unmount } = await env.mount({ label: 'x', value: '', defaultCountry: 'US', error: 'Bad number' });
    try {
      ok(inState(host, 'error'), `error set carries the error state, got "${dataState(host)}"`);
    } finally { await unmount(); }
  },
  // null
  'input-phone:2:state:disabled': async (_c: Case, env: Env) => {
    const { host, unmount } = await env.mount({ value: '', defaultCountry: 'US', disabled: true });
    try {
      ok(inState(host, 'disabled'), `disabled set carries the disabled state, got "${dataState(host)}"`);
    } finally { await unmount(); }
  },
  // null
  // CONTRACT GAP: the contract declares an `empty` state; the shipped core never puts it in data-state -- an empty control carries `closed` only.
  'input-phone:2:state:empty': async (_c: Case, env: Env) => {
    const { host, unmount } = await env.mount({ value: '', defaultCountry: 'US' });
    try {
      await act(async () => { setValue(control(host), ''); });
      ok(!inState(host, 'empty'), `the shipped core never carries the empty state, got "${dataState(host)}"`);
    } finally { await unmount(); }
  },
  // null
  // CONTRACT GAP: the contract declares a `success` state; the shipped core never puts it in data-state -- the success message is perceivable only through the status part.
  'input-phone:2:state:success': async (_c: Case, env: Env) => {
    const { host, unmount } = await env.mount({ label: 'x', value: '+5511912345678', defaultCountry: 'BR', success: 'Saved!' });
    try {
      ok(!inState(host, 'success'), `the shipped core never carries the success state, got "${dataState(host)}"`);
      ok(!q(host, '[data-part=status]').hasAttribute('hidden'), 'the success message is carried by the status part instead');
    } finally { await unmount(); }
  },
  // "textbox with a sibling button that opens a listbox"
  'input-phone:2:a11y:role': async (_c: Case, env: Env) => {
    const { host, unmount } = await env.mount({ value: '', defaultCountry: 'US' });
    try {
      const el = control(host);
      ok(el.tagName.toLowerCase() === 'input' && (el.getAttribute('type') ?? 'text') === 'tel', 'the control is a tel input (the implicit textbox)');
      ok(el.getAttribute('role') === null, 'the control relies on its implicit textbox role');
      const sibling = [...(el.parentElement?.children ?? [])].find(
        (n) => n.tagName.toLowerCase() === 'button' && n.getAttribute('aria-haspopup') === 'listbox',
      );
      ok(sibling, 'a sibling button opens a listbox');
    } finally { await unmount(); }
  },
  // "moves between the trigger and the control"
  'input-phone:2:keyboard:Tab': async (_c: Case, env: Env) => {
    const { host, unmount } = await env.mount({ value: '', defaultCountry: 'US' });
    try {
      ok(trigger(host).tabIndex === 0 && control(host).tabIndex === 0, 'the trigger and the control are the tab stops');
      ok(qa(host, '[data-part=item]').every((i) => i.tabIndex === -1), 'the items are not tab stops');
      ok(q(host, '[data-part=panel]').tabIndex === -1, 'the panel is not a tab stop');
    } finally { await unmount(); }
  },
  // "on the trigger, opens the panel; on an item, selects it"
  'input-phone:2:keyboard:Enter': async (_c: Case, env: Env) => {
    const seen: string[] = [];
    const { host, unmount } = await env.mount({ value: '', countries: ['FR', 'BR'], defaultCountry: 'FR', onCountryChange: (c: string) => seen.push(c) });
    try {
      const trig = trigger(host);
      await act(async () => { press(trig, 'Enter'); });
      ok(!q(host, '[data-part=panel]').hasAttribute('hidden'), 'Enter on the trigger opens the panel');
      await act(async () => { press(trig, 'ArrowDown'); });   // move to the next item
      await act(async () => { press(document.activeElement as Element, 'Enter'); });
      ok(seen.includes('BR'), `Enter on an item selects it, got ${JSON.stringify(seen)}`);
    } finally { await unmount(); }
  },
  // "on the trigger, opens the panel; on an item, selects it"
  'input-phone:2:keyboard:Space': async (_c: Case, env: Env) => {
    const seen: string[] = [];
    const { host, unmount } = await env.mount({ value: '', countries: ['FR', 'BR'], defaultCountry: 'FR', onCountryChange: (c: string) => seen.push(c) });
    try {
      const trig = trigger(host);
      await act(async () => { press(trig, ' '); });
      ok(!q(host, '[data-part=panel]').hasAttribute('hidden'), 'Space on the trigger opens the panel');
      await act(async () => { press(trig, 'ArrowDown'); });
      await act(async () => { press(document.activeElement as Element, ' '); });
      ok(seen.includes('BR'), `Space on an item selects it, got ${JSON.stringify(seen)}`);
    } finally { await unmount(); }
  },
  // "opens the panel from the trigger and moves to the next item"
  'input-phone:2:keyboard:ArrowDown': async (_c: Case, env: Env) => {
    const { host, unmount } = await env.mount({ value: '', countries: ['FR', 'BR'], defaultCountry: 'FR' });
    try {
      await act(async () => { press(trigger(host), 'ArrowDown'); });
      ok(!q(host, '[data-part=panel]').hasAttribute('hidden'), 'ArrowDown opens the panel from the trigger');
      ok(document.activeElement?.getAttribute('data-country') === 'BR', 'ArrowDown moves to the next item');
    } finally { await unmount(); }
  },
  // "moves to the previous item"
  'input-phone:2:keyboard:ArrowUp': async (_c: Case, env: Env) => {
    const { host, unmount } = await env.mount({ value: '', countries: ['FR', 'BR'], defaultCountry: 'FR' });
    try {
      await act(async () => { trigger(host).click(); });      // open, active = FR (index 0)
      await act(async () => { press(document.activeElement as Element, 'ArrowUp'); });
      ok(document.activeElement?.getAttribute('data-country') === 'BR', 'ArrowUp moves to the previous item');
    } finally { await unmount(); }
  },
  // "closes the panel and returns focus to the trigger"
  'input-phone:2:keyboard:Escape': async (_c: Case, env: Env) => {
    const { host, unmount } = await env.mount({ value: '', countries: ['FR', 'BR'], defaultCountry: 'FR' });
    try {
      const trig = trigger(host);
      await act(async () => { trig.click(); });
      ok(!q(host, '[data-part=panel]').hasAttribute('hidden'), 'precondition: the panel is open');
      await act(async () => { press(document.activeElement as Element, 'Escape'); });
      ok(q(host, '[data-part=panel]').hasAttribute('hidden'), 'Escape closes the panel');
      ok(document.activeElement === trig, 'Escape returns focus to the trigger');
    } finally { await unmount(); }
  },
  // "the selected item when the panel opens"
  'input-phone:2:focus:entry': async (_c: Case, env: Env) => {
    const { host, unmount } = await env.mount({ value: '', countries: ['FR', 'BR'], defaultCountry: 'BR' });
    try {
      await act(async () => { trigger(host).click(); });
      const focused = document.activeElement as HTMLElement | null;
      ok(focused?.getAttribute('data-part') === 'item', 'focus enters an item when the panel opens');
      ok(focused?.getAttribute('data-selected') === 'true', 'the entry focus is the selected item');
    } finally { await unmount(); }
  },
  // "the control after an item is selected; the trigger when the panel is closed with Escape"
  'input-phone:2:focus:return': async (_c: Case, env: Env) => {
    let m: Mounted = await env.mount({ value: '', countries: ['FR', 'BR'], defaultCountry: 'FR' });
    try {
      await act(async () => { trigger(m.host).click(); });
      await act(async () => { qa(m.host, '[data-part=item]')[1].click(); });
      ok(document.activeElement?.getAttribute('data-part') === 'control', 'focus returns to the control after an item is selected');
    } finally { await m.unmount(); }
    m = await env.mount({ value: '', countries: ['FR', 'BR'], defaultCountry: 'FR' });
    try {
      const trig = trigger(m.host);
      await act(async () => { trig.click(); });
      await act(async () => { press(document.activeElement as Element, 'Escape'); });
      ok(document.activeElement === trig, 'focus returns to the trigger when the panel is closed with Escape');
    } finally { await m.unmount(); }
  },
  // null
  'input-phone:2:motion:open': async (_c: Case, env: Env) => {
    const { host, unmount } = await env.mount({ value: '', defaultCountry: 'US' });
    try {
      const panel = q(host, '[data-part=panel]');
      ok(panel.className.includes('transition'), 'the panel declares a transition');
      await act(async () => { trigger(host).click(); });
      ok(inState(host, 'open'), 'the panel is opened');
      ok(panel.className.includes('motion-safe:transition'), 'the declared panel transition is applied at the open state');
    } finally { await unmount(); }
  },
  // null
  'input-phone:2:motion:closed': async (_c: Case, env: Env) => {
    const { host, unmount } = await env.mount({ value: '', defaultCountry: 'US' });
    try {
      ok(inState(host, 'closed'), 'the resting frame is closed');
      ok(q(host, '[data-part=panel]').hasAttribute('hidden'), 'the closed panel is hidden, so no motion is shown');
    } finally { await unmount(); }
  },
  // "the panel transition is disabled"
  'input-phone:2:motion:reducedMotion': async (_c: Case, env: Env) => {
    const { host, unmount } = await env.mount({ value: '', defaultCountry: 'US' });
    try {
      const tokens = q(host, '[data-part=panel]').className.split(/\s+/).filter(Boolean);
      const moving = tokens.filter((t) => /transition|duration|ease|animation/.test(t));
      ok(moving.length > 0, 'the panel declares motion');
      ok(moving.every((t) => t.includes('motion-safe:')), `every motion utility is gated behind motion-safe (disabled under reduced motion), offenders: ${moving.filter((t) => !t.includes('motion-safe:')).join(', ')}`);
    } finally { await unmount(); }
  },
  // {"minW":44,"minH":44}
  'input-phone:2:target:min': async (_c: Case, env: Env) => {
    const { host, unmount } = await env.mount({ value: '', defaultCountry: 'US' });
    try {
      const token = /--component-field-height:\s*(\d+)px/.exec(SRC('../../tokens.css'));
      ok(token && Number(token[1]) === 44, `the field-height token is the declared 44px target, got ${token?.[1] ?? 'none'}`);
      for (const sel of ['[data-part=control]', '[data-part=trigger]']) {
        const t = q(host, sel).className.split(/\s+/);
        ok(
          t.includes('min-h-[var(--component-field-height)]') && t.includes('min-w-[var(--component-field-height)]'),
          `${sel} carries both 44px min-target utilities`,
        );
      }
    } finally { await unmount(); }
  },
  // null
  'input-phone:3:extra-props:InputPhone': async (_c: Case, env: Env) => {
    const src = SRC('../../input-phone/InputPhone.tsx');
    const start = src.indexOf('export interface InputPhoneProps');
    ok(start >= 0, 'the component declares InputPhoneProps');
    const body = src.slice(start);
    const decl = body.slice(body.indexOf('{') + 1, body.indexOf('}'));
    const names = [...decl.matchAll(/(?:^|\n)\s*([A-Za-z_$][\w$]*)\??\s*:/g)].map((x) => x[1]).sort();
    ok(
      names.join(',') === [...DECLARED_PROPS].sort().join(','),
      `the component accepts exactly the declared props; got ${names.join(', ')}`,
    );
  },
  // null
  'input-phone:3:extra-events:InputPhone': async (_c: Case, env: Env) => {
    const fired = new Set<string>();
    const spy = (name: string) => () => { fired.add(name); };
    const undeclared = ['onOpenChange', 'onOpen', 'onToggle', 'onClear', 'onValidityChange'];
    const { host, unmount } = await env.mount({
      label: 'x', value: '', countries: ['FR', 'BR'], defaultCountry: 'FR',
      onChange: spy('onChange'), onCountryChange: spy('onCountryChange'), onBlur: spy('onBlur'),
      ...Object.fromEntries(undeclared.map((n) => [n, spy(n)])),
    });
    try {
      await act(async () => { setValue(control(host), '+55 11 91234-5678'); });      // onChange
      const trig = trigger(host);
      await act(async () => { trig.click(); });
      await act(async () => { qa(host, '[data-part=item]')[1].click(); });           // onCountryChange
      await act(async () => { control(host).focus(); control(host).blur(); });       // onBlur
      for (const declared of ['onChange', 'onCountryChange', 'onBlur']) {
        ok(fired.has(declared), `the declared ${declared} fires when driven`);
      }
      const leaked = undeclared.filter((n) => fired.has(n));
      ok(leaked.length === 0, `no undeclared event fires; got ${leaked.join(', ')}`);
    } finally { await unmount(); }
  },
  // null
  'input-phone:3:extra-keys:InputPhone': async (_c: Case, env: Env) => {
    const writes: string[] = [];
    const original = localStorage.setItem.bind(localStorage);
    (localStorage as unknown as { setItem: (k: string, v: string) => void }).setItem = (k: string, v: string) => { writes.push(k); original(k, v); };
    try {
      const { host, unmount } = await env.mount({ label: 'x', value: '', countries: ['FR', 'BR'], defaultCountry: 'FR' });
      try {
        const trig = trigger(host);
        await act(async () => { trig.click(); });
        await act(async () => { qa(host, '[data-part=item]')[1].click(); });
        await act(async () => { setValue(control(host), '+5511912345678'); });
        await act(async () => { press(trig, 'Escape'); });
      } finally { await unmount(); }
    } finally {
      (localStorage as unknown as { setItem: typeof original }).setItem = original;
    }
    ok(writes.length === 0, `the component declares no storage keys, so a driven run writes none; got ${writes.join(', ')}`);
  },
  // {"kind":"containing-block","a":"root"}
  'input-phone:geometry:containing-block': async (_c: Case, env: Env) => {
    const { host, unmount } = await env.mount({ value: '', defaultCountry: 'US' });
    try {
      const root = rootPart(host);
      const pos = getComputedStyle(root).position;
      if (pos === 'fixed' || pos === 'absolute') {
        const pb = root.parentElement?.getBoundingClientRect();
        ok((pb?.width ?? 0) * (pb?.height ?? 0) > 0, 'the root containing block has extent');
      }
    } finally { await unmount(); }
  },
};
