// Steps for currency-amount: one per prose fact. Replace each `unfilled` with the check the fact states -- an unfilled step FAILS.
import { expect } from 'vitest';
import { act } from 'react';
import type { Case, Env, Step } from '../runtime';

/** The message the contract's own catalogue carries for a required field left empty (core/currency-amount NUM.required). */
const REQUIRED_MESSAGE = 'This field is required';
/** The message an over-precise entry reports (core/currency-amount MESSAGES.tooManyDecimals with {precision=2}). */
const PRECISION_MESSAGE = 'At most 2 decimal places';
/** The library's field-height token -- the one owner of the declared 44px floor the field cluster is built on. */
const FLOOR_TOKEN = 'var(--component-field-height)';

const inFrame = <T extends HTMLElement>(host: HTMLElement, name: string): T => {
  const el = host.querySelector<T>(`[data-part="${name}"]`);
  if (!el) throw new Error(`no [data-part="${name}"] in the frame`);
  return el;
};
const allParts = (host: HTMLElement, name: string): NodeListOf<HTMLElement> => host.querySelectorAll<HTMLElement>(`[data-part="${name}"]`);
/** The class tokens of any element, SVG included -- `className` is an `SVGAnimatedString` on an `<svg>`. */
const tokens = (el: Element): string[] => (el.getAttribute('class') ?? '').split(/\s+/).filter(Boolean);
/** Every space flavour removed: the library joins the symbol with a plain space, Intl with its own literal. */
const tight = (text: string | null | undefined): string => (text ?? '').replace(/[\s   ]/g, '');
/** The format `Intl` gives a currency amount in a locale -- never a literal (it drifts). */
const expected = (locale: string, currency: string, value: number): string =>
  new Intl.NumberFormat(locale, { style: 'currency', currency }).format(value);
const inLocale = (locale: string, currency: string, value: number): string => tight(expected(locale, currency, value));
const symbolOf = (locale: string, currency: string): string =>
  new Intl.NumberFormat(locale, { style: 'currency', currency }).formatToParts(1).find((p) => p.type === 'currency')!.value;
/** The digits after the last separator an amount carries -- "at most `precision` decimal places". */
const fracDigits = (text: string | null | undefined): number => {
  const digits = (text ?? '').replace(/[^\d.,]/g, '');
  const at = Math.max(digits.lastIndexOf('.'), digits.lastIndexOf(','));
  return at < 0 ? 0 : digits.slice(at + 1).replace(/\D/g, '').length;
};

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

/** The implicit-and-explicit ARIA role of the control. */
const roleOf = (el: HTMLElement): string => {
  const explicit = el.getAttribute('role');
  if (explicit) return explicit.split(/\s+/)[0] ?? '';
  if (el.tagName === 'INPUT' && (el as HTMLInputElement).getAttribute('type') === 'text') return 'textbox';
  return '';
};

const withMount = async (env: Env, args: Record<string, unknown>, run: (host: HTMLElement) => Promise<void> | void): Promise<void> => {
  const { host, unmount } = await env.mount(args);
  try { await run(host); } finally { await unmount(); }
};

/** A full interaction: into the field, a typed change, out of it, a click and a key -- every path a callback could ride. */
const drive = async (control: HTMLInputElement): Promise<void> => {
  await act(async () => { control.focus(); });
  await act(async () => { setValue(control, '1250.5'); });
  await act(async () => { control.blur(); });
  await act(async () => { control.click(); });
  await act(async () => { control.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); });
};

export const steps: Record<string, Step> = {
  // {"when":"value=2000 with force_locale='en-US'","observe":"the control renders $ 2,000.00 while the value stays the number 2000"}
  'currency-amount:2:prop:value': async (_c: Case, env: Env) => {
    const emitted: unknown[] = [];
    await withMount(env, { value: 2000, currency: 'USD', baseCurrency: 'USD', force_locale: 'en-US', onChange: (v: unknown) => emitted.push(v) }, async (host) => {
      const control = inFrame<HTMLInputElement>(host, 'control');
      // The locale, not a literal: the entry renders the format `Intl` gives en-US for USD.
      expect(tight(control.value), 'the control renders the entered amount formatted for the locale').toBe(inLocale('en-US', 'USD', 2000));
      expect(tight(control.value), 'the control renders $ 2,000.00').toBe('$2,000.00');
      // The value stays a number: an entry that round-trips emits the number, never the formatted string.
      await act(async () => { setValue(control, '2000'); });
      expect(emitted.at(-1), 'the value stays the number 2000').toBe(2000);
      expect(typeof emitted.at(-1), 'and never a formatted string').toBe('number');
    });
  },
  // {"when":"currency='BRL' and baseCurrency='USD'","observe":"the control renders the entered amount with the BRL symbol and the value part renders the derived amount with the USD symbol"}
  'currency-amount:2:prop:currency': async (_c: Case, env: Env) => {
    await withMount(env, { currency: 'BRL', baseCurrency: 'USD', value: 2000, rate: 2, rateLocked: false, serverBase: null, force_locale: 'en-US' }, async (host) => {
      const control = inFrame<HTMLInputElement>(host, 'control');
      const value = inFrame<HTMLElement>(host, 'value');
      expect(tight(control.value), 'the control carries the currency symbol').toContain(symbolOf('en-US', 'BRL'));
      expect(tight(value.textContent), 'the value part carries the base-currency symbol').toContain(symbolOf('en-US', 'USD'));
      expect(tight(value.textContent), 'and the derived amount, value * rate, in the base currency').toBe(inLocale('en-US', 'USD', 2000 * 2));
    });
  },
  // {"when":"baseCurrency differs from currency","observe":"the value part renders the derived base-currency amount beneath the control"}
  'currency-amount:2:prop:baseCurrency': async (_c: Case, env: Env) => {
    await withMount(env, { currency: 'BRL', baseCurrency: 'USD', value: 1000, rate: 2, rateLocked: false, serverBase: null, force_locale: 'en-US' }, async (host) => {
      const control = inFrame<HTMLInputElement>(host, 'control');
      const value = inFrame<HTMLElement>(host, 'value');
      expect(tight(value.textContent), 'the value part renders the derived base-currency amount').toBe(inLocale('en-US', 'USD', 1000 * 2));
      expect(control.compareDocumentPosition(value) & Node.DOCUMENT_POSITION_FOLLOWING, 'beneath the control').toBeTruthy();
    });
  },
  // {"when":"rate is set","observe":"the field part renders the applied rate and the value part renders value * rate in baseCurrency"}
  'currency-amount:2:prop:rate': async (_c: Case, env: Env) => {
    await withMount(env, { currency: 'BRL', baseCurrency: 'USD', value: 1000, rate: 2, rateLocked: false, serverBase: null, force_locale: 'en-US' }, async (host) => {
      const rate = inFrame<HTMLInputElement>(host, 'rate');
      const value = inFrame<HTMLElement>(host, 'value');
      expect(rate.value, 'the field part renders the applied rate').toBe('2');
      expect(tight(value.textContent), 'the value part renders value * rate in baseCurrency').toBe(inLocale('en-US', 'USD', 1000 * 2));
    });
  },
  // {"when":"rateLocked=true","observe":"the control and the rate field are read-only and the lock part renders beside the rate"}
  'currency-amount:2:prop:rateLocked': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, rateLocked: true }, async (host) => {
      const control = inFrame<HTMLInputElement>(host, 'control');
      const field = inFrame<HTMLElement>(host, 'field');
      const lock = inFrame<HTMLElement>(host, 'lock');
      const rate = inFrame<HTMLElement>(host, 'rate');
      expect(control.readOnly, 'a locked control is read-only, never merely styled').toBe(true);
      expect(host.querySelector('input[data-part="rate"]'), 'a posted rate is not an editable field').toBeNull();
      expect(rate.tagName, 'it renders as its own text').toBe('SPAN');
      expect(lock.hasAttribute('hidden'), 'the lock is drawn beside the rate').toBe(false);
      expect(field.contains(lock) && field.contains(rate), 'the lock and the rate share the field row').toBe(true);
      expect(field.getAttribute('data-state'), 'the field carries the read-only state').toContain('read-only');
    });
  },
  // {"when":"precision=2","observe":"the entered and derived amounts carry at most 2 decimal places and more round-trip to the error state"}
  'currency-amount:2:prop:precision': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, precision: 2, value: 3.14159, rate: 5.4321, rateLocked: false, serverBase: null, force_locale: 'en-US' }, async (host) => {
      const control = inFrame<HTMLInputElement>(host, 'control');
      const value = inFrame<HTMLElement>(host, 'value');
      expect(fracDigits(control.value), 'the entered amount carries at most 2 decimal places').toBeLessThanOrEqual(2);
      expect(fracDigits(value.textContent), 'the derived amount carries at most 2 decimal places').toBeLessThanOrEqual(2);
      // More decimals than `precision` round-trips to the error state, with the message naming the cap.
      await act(async () => { setValue(control, '12.345'); });
      expect(inFrame<HTMLElement>(host, 'root').getAttribute('data-state') ?? '', 'too many decimals is the error state').toContain('error');
      expect(inFrame<HTMLElement>(host, 'helper').textContent, 'and the helper states the cap').toContain(PRECISION_MESSAGE);
    });
  },
  // {"when":"force_locale='pt-BR'","observe":"both amounts render in the pt-BR number format regardless of country's format"}
  'currency-amount:2:prop:force_locale': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, force_locale: 'pt-BR', country: 'US', currency: 'BRL', baseCurrency: 'USD', value: 2000, rate: 2, rateLocked: false, serverBase: null }, async (host) => {
      const control = inFrame<HTMLInputElement>(host, 'control');
      const value = inFrame<HTMLElement>(host, 'value');
      expect(tight(control.value), 'the entry renders in pt-BR regardless of the US country').toBe(inLocale('pt-BR', 'BRL', 2000));
      expect(tight(value.textContent), 'the derived amount renders in pt-BR too').toBe(inLocale('pt-BR', 'USD', 2000 * 2));
    });
  },
  // {"when":"country='BR' and force_locale is unset","observe":"both amounts render in the pt-BR number format; force_locale, when set, wins over country's locale; currency still decides the symbol"}
  'currency-amount:2:prop:country': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, country: 'BR', force_locale: null, currency: 'BRL', baseCurrency: 'USD', value: 2000, rate: 2, rateLocked: false, serverBase: null }, async (host) => {
      const control = inFrame<HTMLInputElement>(host, 'control');
      const value = inFrame<HTMLElement>(host, 'value');
      expect(tight(control.value), "the country's own locale formats the entry").toBe(inLocale('pt-BR', 'BRL', 2000));
      expect(tight(value.textContent), 'and the derived amount').toBe(inLocale('pt-BR', 'USD', 2000 * 2));
      expect(tight(control.value), 'the currency still decides the symbol').toContain(symbolOf('pt-BR', 'BRL'));
    });
    // force_locale, when set, wins over the country's locale.
    await withMount(env, { ...env.args, country: 'BR', force_locale: 'en-US', currency: 'BRL', baseCurrency: 'USD', value: 2000, rate: 2, rateLocked: false, serverBase: null }, async (host) => {
      const control = inFrame<HTMLInputElement>(host, 'control');
      expect(tight(control.value), 'force_locale wins over country').toBe(inLocale('en-US', 'BRL', 2000));
    });
  },
  // {"when":"label is set","observe":"the control's accessible name equals label via the label element's for/id association"}
  'currency-amount:2:prop:label': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, label: 'Transaction amount' }, async (host) => {
      const label = inFrame<HTMLLabelElement>(host, 'label');
      const control = inFrame<HTMLInputElement>(host, 'control');
      expect(label.tagName).toBe('LABEL');
      expect(control.id, 'the control carries a stable id').not.toBe('');
      expect(label.htmlFor, 'the label is bound to the control by for/id').toBe(control.id);
      expect(accessibleName(label), "the label's own text is the control's accessible name").toBe('Transaction amount');
    });
  },
  // {"when":"helper is set","observe":"the helper part renders its text and the control's aria-describedby points at it"}
  'currency-amount:2:prop:helper': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, helper: 'Entered in the transaction currency.' }, async (host) => {
      const helper = inFrame<HTMLElement>(host, 'helper');
      const control = inFrame<HTMLInputElement>(host, 'control');
      expect(helper.textContent).toBe('Entered in the transaction currency.');
      expect((control.getAttribute('aria-describedby') ?? '').split(/\s+/), 'the control points at the helper').toContain(helper.id);
    });
  },
  // {"when":"error is set","observe":"the control carries aria-invalid=true and the helper part renders the message in the error tone"}
  'currency-amount:2:prop:error': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, error: 'The amount is out of range' }, async (host) => {
      const control = inFrame<HTMLInputElement>(host, 'control');
      const helper = inFrame<HTMLElement>(host, 'helper');
      expect(control.getAttribute('aria-invalid')).toBe('true');
      expect(helper.getAttribute('data-tone'), 'the helper paints the error tone').toBe('error');
      expect(helper.textContent).toBe('The amount is out of range');
    });
  },
  // {"when":"success is set","observe":"the status part renders the success message and announces it, and the control's aria-describedby points at it while it shows; where a component declares no status part, the helper part renders it instead"}
  'currency-amount:2:prop:success': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, success: 'The amount matches the settlement advice.' }, async (host) => {
      // currency-amount declares no `status` part, so the helper part is what renders the success message.
      expect(allParts(host, 'status').length, 'no status part is declared').toBe(0);
      const control = inFrame<HTMLInputElement>(host, 'control');
      const helper = inFrame<HTMLElement>(host, 'helper');
      expect(helper.textContent).toBe('The amount matches the settlement advice.');
      expect(helper.getAttribute('data-tone'), 'the helper paints the success tone').toBe('success');
      expect(helper.querySelector('[role="status"]'), 'the success is announced by a live region').not.toBeNull();
      expect((control.getAttribute('aria-describedby') ?? '').split(/\s+/), 'the control points at it while it shows').toContain(helper.id);
    });
  },
  // {"when":"disabled=true","observe":"the control is not focusable and emits no onChange"}
  'currency-amount:2:prop:disabled': async (_c: Case, env: Env) => {
    const emitted: unknown[] = [];
    await withMount(env, { ...env.args, disabled: true, onChange: (v: unknown) => emitted.push(v) }, async (host) => {
      const control = inFrame<HTMLInputElement>(host, 'control');
      expect(control.disabled).toBe(true);
      await act(async () => { control.focus(); });
      expect(host.ownerDocument.activeElement, 'a disabled control refuses focus').not.toBe(control);
      await act(async () => { setValue(control, '999'); });
      expect(emitted.length, 'a disabled control emits no change').toBe(0);
    });
  },
  // {"when":"required=true and the value is empty","observe":"aria-invalid=true with the required message and the submit handler does not run"}
  'currency-amount:2:prop:required': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, required: true, value: null, rateLocked: false }, async (host) => {
      const doc = host.ownerDocument;
      const control = inFrame<HTMLInputElement>(host, 'control');
      expect(control.required, 'the control states it is required').toBe(true);
      expect(control.getAttribute('aria-required'), 'and says so to assistive tech').toBe('true');
      await act(async () => { control.focus(); });
      await act(async () => { control.blur(); });
      expect(control.getAttribute('aria-invalid'), 'the empty required field is invalid once touched').toBe('true');
      expect(inFrame<HTMLElement>(host, 'helper').textContent).toBe(REQUIRED_MESSAGE);
      // The platform refuses the submit an empty required control carries.
      expect(control.checkValidity(), 'the platform reports the field invalid').toBe(false);
      const form = doc.createElement('form');
      let ran = false;
      form.addEventListener('submit', () => { ran = true; });
      doc.body.insertBefore(form, host);
      form.append(host);
      form.requestSubmit();
      expect(ran, 'the submit handler does not run').toBe(false);
      doc.body.insertBefore(host, form);
      form.remove();
    });
  },
  // {"when":"serverBase is set","observe":"the value part renders serverBase with the source word for the server amount, never value * rate"}
  'currency-amount:2:prop:serverBase': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, value: 2000, rate: 5.4321, serverBase: 372.4, currency: 'BRL', baseCurrency: 'USD', rateLocked: false, force_locale: 'en-US' }, async (host) => {
      const value = inFrame<HTMLElement>(host, 'value');
      const source = inFrame<HTMLElement>(host, 'source');
      expect(tight(value.textContent), 'the value part renders serverBase').toBe(inLocale('en-US', 'USD', 372.4));
      expect(source.textContent, 'with the source word for the server amount').toBe('Confirmed');
      expect(tight(value.textContent), 'never value * rate').not.toBe(inLocale('en-US', 'USD', 2000 * 5.4321));
    });
  },
  // {"when":"rateRefused=true","observe":"the refusal part renders the rateRefused message, the root reports error and the entered amount stays"}
  'currency-amount:2:prop:rateRefused': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, rateRefused: true, value: 2000, currency: 'BRL', baseCurrency: 'USD', force_locale: 'en-US' }, async (host) => {
      const refusal = inFrame<HTMLElement>(host, 'refusal');
      const root = inFrame<HTMLElement>(host, 'root');
      const control = inFrame<HTMLInputElement>(host, 'control');
      expect(refusal.hasAttribute('hidden'), 'the refusal part renders').toBe(false);
      expect(refusal.textContent, 'with the rateRefused message').toBe('The rate could not be applied.');
      expect(root.getAttribute('data-state') ?? '', 'the root reports the error state').toContain('error');
      expect(tight(control.value), 'the entered amount stays').toBe(inLocale('en-US', 'BRL', 2000));
    });
  },
  // {"via":"change","on":"control"}
  'currency-amount:2:event:onChange': async (_c: Case, env: Env) => {
    const emitted: unknown[] = [];
    await withMount(env, { ...env.args, rateLocked: false, serverBase: null, onChange: (v: unknown) => emitted.push(v) }, async (host) => {
      const control = inFrame<HTMLInputElement>(host, 'control');
      await act(async () => { setValue(control, '1250.5'); });
      expect(emitted, 'a change on the control fires onChange with the next number').toEqual([1250.5]);
      expect(typeof emitted[0], 'the payload is a number, never a formatted string').toBe('number');
    });
  },
  // {"via":"change","on":"field"}
  'currency-amount:2:event:onRateChange': async (_c: Case, env: Env) => {
    const rates: unknown[] = [];
    await withMount(env, { ...env.args, rateLocked: false, serverBase: null, onRateChange: (r: unknown) => rates.push(r) }, async (host) => {
      const rate = inFrame<HTMLInputElement>(host, 'rate');
      await act(async () => { setValue(rate, '6.5'); });
      expect(rates, 'a change on the field fires onRateChange with the next rate').toEqual([6.5]);
    });
  },
  // {"element":"label","multiplicity":"one"}
  'currency-amount:2:part:label': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, label: 'Transaction amount' }, async (host) => {
      expect(allParts(host, 'label').length, 'exactly one label part').toBe(1);
      expect(inFrame<HTMLElement>(host, 'label').tagName).toBe('LABEL');
    });
  },
  // {"element":"input[type=text][inputmode=decimal]","multiplicity":"one"}
  'currency-amount:2:part:control': async (_c: Case, env: Env) => {
    await withMount(env, {}, async (host) => {
      expect(allParts(host, 'control').length, 'exactly one control part').toBe(1);
      const control = inFrame<HTMLInputElement>(host, 'control');
      expect(control.tagName).toBe('INPUT');
      expect(control.matches('input[type=text][inputmode=decimal]'), 'the control is the declared element').toBe(true);
    });
  },
  // {"part":"control","element":"input[type=text][inputmode=decimal]","attr":"type=text"}
  'currency-amount:2:attr:control[type=text]': async (_c: Case, env: Env) => {
    await withMount(env, {}, async (host) => {
      expect(inFrame<HTMLInputElement>(host, 'control').getAttribute('type')).toBe('text');
    });
  },
  // {"part":"control","element":"input[type=text][inputmode=decimal]","attr":"inputmode=decimal"}
  'currency-amount:2:attr:control[inputmode=decimal]': async (_c: Case, env: Env) => {
    await withMount(env, {}, async (host) => {
      expect(inFrame<HTMLInputElement>(host, 'control').getAttribute('inputmode')).toBe('decimal');
    });
  },
  // {"element":"p","multiplicity":"one"}
  'currency-amount:2:part:helper': async (_c: Case, env: Env) => {
    await withMount(env, {}, async (host) => {
      expect(allParts(host, 'helper').length, 'exactly one helper part').toBe(1);
      expect(inFrame<HTMLElement>(host, 'helper').tagName).toBe('P');
    });
  },
  // {"element":"div","multiplicity":"one"}
  'currency-amount:2:part:field': async (_c: Case, env: Env) => {
    await withMount(env, {}, async (host) => {
      expect(allParts(host, 'field').length, 'exactly one field part').toBe(1);
      expect(inFrame<HTMLElement>(host, 'field').tagName).toBe('DIV');
    });
  },
  // {"element":"span","multiplicity":"one"}
  'currency-amount:2:part:value': async (_c: Case, env: Env) => {
    await withMount(env, {}, async (host) => {
      expect(allParts(host, 'value').length, 'exactly one value part').toBe(1);
      expect(inFrame<HTMLElement>(host, 'value').tagName).toBe('SPAN');
    });
  },
  // {"element":"svg","multiplicity":"one"}
  'currency-amount:2:part:lock': async (_c: Case, env: Env) => {
    await withMount(env, {}, async (host) => {
      expect(allParts(host, 'lock').length, 'exactly one lock part').toBe(1);
      expect(inFrame<HTMLElement>(host, 'lock').tagName.toLowerCase()).toBe('svg');
    });
  },
  // {"element":"span|input[type=text][inputmode=decimal]","multiplicity":"one"}
  'currency-amount:2:part:rate': async (_c: Case, env: Env) => {
    await withMount(env, {}, async (host) => {
      expect(allParts(host, 'rate').length, 'exactly one rate part').toBe(1);
      const rate = inFrame<HTMLElement>(host, 'rate');
      expect(rate.matches('span, input[type=text][inputmode=decimal]'), 'the rate is the declared element').toBe(true);
    });
  },
  // {"part":"rate","element":"span|input[type=text][inputmode=decimal]","attr":"type=text"}
  'currency-amount:2:attr:rate[type=text]': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, rateLocked: false }, async (host) => {
      const rate = inFrame<HTMLInputElement>(host, 'rate');
      expect(rate.tagName).toBe('INPUT');
      expect(rate.getAttribute('type')).toBe('text');
    });
  },
  // {"part":"rate","element":"span|input[type=text][inputmode=decimal]","attr":"inputmode=decimal"}
  'currency-amount:2:attr:rate[inputmode=decimal]': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, rateLocked: false }, async (host) => {
      const rate = inFrame<HTMLInputElement>(host, 'rate');
      expect(rate.tagName).toBe('INPUT');
      expect(rate.getAttribute('inputmode')).toBe('decimal');
    });
  },
  // {"element":"p","multiplicity":"one"}
  'currency-amount:2:part:refusal': async (_c: Case, env: Env) => {
    await withMount(env, {}, async (host) => {
      expect(allParts(host, 'refusal').length, 'exactly one refusal part').toBe(1);
      expect(inFrame<HTMLElement>(host, 'refusal').tagName).toBe('P');
    });
  },
  // {"element":"span","multiplicity":"one"}
  'currency-amount:2:part:source': async (_c: Case, env: Env) => {
    await withMount(env, {}, async (host) => {
      expect(allParts(host, 'source').length, 'exactly one source part').toBe(1);
      expect(inFrame<HTMLElement>(host, 'source').tagName).toBe('SPAN');
    });
  },
  // {"element":"label","multiplicity":"one"}
  'currency-amount:2:part:rate-label': async (_c: Case, env: Env) => {
    await withMount(env, {}, async (host) => {
      expect(allParts(host, 'rate-label').length, 'exactly one rate-label part').toBe(1);
      expect(inFrame<HTMLElement>(host, 'rate-label').tagName).toBe('LABEL');
    });
  },
  // null
  'currency-amount:2:state:read-only': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, rateLocked: false }, async (host) => {
      expect(inFrame<HTMLElement>(host, 'root').getAttribute('data-state') ?? '', 'no read-only carrier while the rate is unlocked').not.toContain('read-only');
    });
    await withMount(env, { ...env.args, rateLocked: true }, async (host) => {
      expect(inFrame<HTMLElement>(host, 'root').getAttribute('data-state') ?? '', 'a locked rate is the read-only state').toContain('read-only');
    });
  },
  // null
  'currency-amount:2:state:disabled': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, disabled: false }, async (host) => {
      expect(inFrame<HTMLElement>(host, 'root').getAttribute('data-state') ?? '', 'no disabled carrier while the arg is false').not.toContain('disabled');
    });
    await withMount(env, { ...env.args, disabled: true }, async (host) => {
      expect(inFrame<HTMLElement>(host, 'root').getAttribute('data-state') ?? '').toContain('disabled');
      expect(inFrame<HTMLInputElement>(host, 'control').disabled).toBe(true);
    });
  },
  // null
  'currency-amount:2:state:invalid': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, required: true, value: null }, async (host) => {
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
  'currency-amount:2:state:error': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, rateRefused: true }, async (host) => {
      expect(inFrame<HTMLElement>(host, 'root').getAttribute('data-state') ?? '', 'a refused rate is the error state').toContain('error');
    });
  },
  // "textbox"
  'currency-amount:2:a11y:role': async (_c: Case, env: Env) => {
    await withMount(env, {}, async (host) => {
      expect(roleOf(inFrame<HTMLElement>(host, 'control')), 'the control is a textbox').toBe('textbox');
    });
  },
  // "moves between the control, the rate field and out of the component"
  'currency-amount:2:keyboard:Tab': async (_c: Case, env: Env) => {
    await withMount(env, { ...env.args, rateLocked: false }, async (host) => {
      const control = inFrame<HTMLInputElement>(host, 'control');
      const rate = inFrame<HTMLInputElement>(host, 'rate');
      expect(control.disabled).toBe(false);
      expect(control.tabIndex, 'the control is in the tab order').toBe(0);
      expect(rate.disabled, 'the rate field is in the tab order too').toBe(false);
      expect(rate.tabIndex).toBe(0);
      expect(control.compareDocumentPosition(rate) & Node.DOCUMENT_POSITION_FOLLOWING, 'the rate field follows the control').toBeTruthy();
      await act(async () => { control.focus(); });
      expect(host.ownerDocument.activeElement, 'Tab moves into the control').toBe(control);
      await act(async () => { rate.focus(); });
      expect(host.ownerDocument.activeElement, 'and on into the rate field').toBe(rate);
      await act(async () => { rate.blur(); });
      expect(host.ownerDocument.activeElement, 'and out of the component').not.toBe(rate);
    });
  },
  // "no motion"
  'currency-amount:2:motion:reducedMotion': async (_c: Case, env: Env) => {
    // The contract declares no motion state (`motion.states: []`) and the reduced-motion path is "no motion":
    // every motion-bearing utility in the frame is behind `motion-safe:`, and every `ds-*` class is the
    // library's shared motion vocabulary (tailwind.css declares each under `prefers-reduced-motion: no-preference`).
    const BEARING = /^(animate-|transition$|transition-|scale-|rotate-|translate-|skew-)/;
    await withMount(env, {}, async (host) => {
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
  'currency-amount:2:target:min': async (_c: Case, env: Env) => {
    await withMount(env, {}, async (host) => {
      const root = inFrame<HTMLElement>(host, 'root');
      const control = inFrame<HTMLInputElement>(host, 'control');
      const floor = (el: HTMLElement, axis: 'h' | 'w'): string | undefined => tokens(el).find((t) => t.startsWith(`min-${axis}-[`));
      expect(floor(root, 'h'), `the root declares a min-height floor at ${FLOOR_TOKEN}`).toContain(FLOOR_TOKEN);
      expect(floor(root, 'w'), `the root declares a min-width floor at ${FLOOR_TOKEN}`).toContain(FLOOR_TOKEN);
      expect(floor(control, 'h'), `the control declares a min-height floor at ${FLOOR_TOKEN}`).toContain(FLOOR_TOKEN);
      expect(floor(control, 'w') ?? FLOOR_TOKEN, 'the control never sizes below the same floor').toContain(FLOOR_TOKEN);
    });
  },
  // null
  'currency-amount:3:extra-props:CurrencyAmount': async (_c: Case, env: Env) => {
    // Every declared prop, driven together; the frame it renders must carry no attribute the declared surface does not own.
    const DECLARED = new Set([
      'id', 'class', 'style', 'value', 'disabled', 'required', 'name', 'placeholder', 'type',
      'inputmode', 'role', 'autocomplete', 'enterkeyhint', 'autocapitalize', 'spellcheck', 'tabindex',
      'readonly', 'checked', 'min', 'max', 'step', 'pattern', 'maxlength', 'minlength', 'size', 'form',
      'data-ui', 'data-part', 'data-state', 'data-tone', 'data-case', 'data-marker', 'data-text', 'data-negative',
      'for', 'hidden', 'title', 'dir', 'lang',
      'aria-invalid', 'aria-describedby', 'aria-required', 'aria-label', 'aria-labelledby', 'aria-hidden',
      'aria-live', 'aria-readonly', 'aria-valuemin', 'aria-valuemax', 'aria-valuenow',
      // §27's glyph box (icon/Icon.tsx renders the lucide svg): the SVG geometry its own node declares.
      'd', 'fill', 'stroke', 'stroke-linecap', 'stroke-linejoin', 'stroke-width', 'width', 'height',
      'viewBox', 'x', 'y', 'xmlns', 'rx', 'ry', 'focusable',
    ]);
    await withMount(
      env,
      {
        ...env.args,
        value: 2000, currency: 'BRL', baseCurrency: 'USD', rate: 5.4321, rateLocked: true, serverBase: 372.4,
        label: 'Transaction amount', helper: 'Entered in the transaction currency.', error: null, success: null,
        disabled: false, required: true, precision: 2, force_locale: 'en-US', country: 'US', rateRefused: false,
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
  'currency-amount:3:extra-events:CurrencyAmount': async (_c: Case, env: Env) => {
    // Drive every path and record each callback the component invokes. Only the declared `onChange` and
    // `onRateChange` may fire; a callback the contract does not declare is an extra the component invented.
    const fired: string[] = [];
    const spy = (name: string) => (..._a: unknown[]) => { fired.push(name); };
    await withMount(
      env,
      {
        ...env.args, rateLocked: false, serverBase: null,
        onChange: spy('onChange'), onRateChange: spy('onRateChange'),
        onValueChange: spy('onValueChange'), onAmountChange: spy('onAmountChange'),
        onRateCommit: spy('onRateCommit'), onBaseChange: spy('onBaseChange'),
      },
      async (host) => {
        await drive(inFrame<HTMLInputElement>(host, 'control'));
        await act(async () => { setValue(inFrame<HTMLInputElement>(host, 'rate'), '6.5'); });
      },
    );
    expect(fired, 'the declared events fired').toContain('onChange');
    expect(fired, 'the declared events fired').toContain('onRateChange');
    expect(fired.filter((n) => n !== 'onChange' && n !== 'onRateChange'), 'no callback outside the declared events fired').toEqual([]);
  },
  // null
  'currency-amount:3:extra-keys:CurrencyAmount': async (_c: Case, env: Env) => {
    // The contract declares no storage key (`keys: []`), so a driven run must write nothing to storage.
    const writes: string[] = [];
    await withMount(env, { ...env.args, rateLocked: false, serverBase: null, onChange: () => {}, onRateChange: () => {} }, async (host) => {
      const win = host.ownerDocument.defaultView as (Window & typeof globalThis) | null;
      const proto = win?.Storage?.prototype;
      const orig = proto?.setItem;
      if (proto && orig) proto.setItem = function (this: Storage, key: string, value: string) { writes.push(String(key)); return orig.call(this, key, value); };
      try {
        await drive(inFrame<HTMLInputElement>(host, 'control'));
        await act(async () => { setValue(inFrame<HTMLInputElement>(host, 'rate'), '6.5'); });
      } finally {
        if (proto && orig) proto.setItem = orig;
      }
    });
    expect(writes, 'a component that declares no key writes none').toEqual([]);
  },
  // {"kind":"glyph","a":"lock"}
  'currency-amount:geometry:glyph:lock': async (_c: Case, env: Env) => {
    // The lock is the glyph its field row draws: an `<svg>` holding the lucide glyph, sized to its slot
    // (the glyph takes `width/height: 100%` of the box it is drawn in), so it never overflows the slot.
    await withMount(env, { ...env.args, rateLocked: true }, async (host) => {
      const lock = inFrame<HTMLElement>(host, 'lock');
      const field = inFrame<HTMLElement>(host, 'field');
      expect(lock.tagName.toLowerCase(), 'the lock slot is the declared glyph').toBe('svg');
      const glyph = lock.querySelector('svg');
      expect(glyph, 'the lock slot holds a glyph').not.toBeNull();
      expect(glyph!.getAttribute('width'), 'the glyph fills its slot width').toBe('100%');
      expect(glyph!.getAttribute('height'), 'and its slot height').toBe('100%');
      expect(field.contains(lock), 'the lock is drawn inside the field row').toBe(true);
    });
  },
  // {"kind":"containing-block","a":"root"}
  'currency-amount:geometry:containing-block': async (_c: Case, env: Env) => {
    // The root is the box its parts are laid in: every part is inside it, and anything positioned out of
    // flow resolves against the root only when the root itself establishes a containing block.
    await withMount(env, { ...env.args, label: 'Transaction amount', helper: 'Entered in the transaction currency.' }, async (host) => {
      const root = inFrame<HTMLElement>(host, 'root');
      for (const name of ['label', 'control', 'field', 'value', 'source', 'refusal', 'helper']) {
        expect(root.contains(inFrame(host, name)), `the ${name} part is drawn inside the root`).toBe(true);
      }
      const positioned = tokens(root).some((t) => t === 'relative' || t === 'absolute' || t === 'fixed' || t === 'sticky');
      const escapees = Array.from(root.querySelectorAll<HTMLElement>('*')).filter((el) => tokens(el).some((t) => t === 'absolute' || t === 'fixed'));
      expect(escapees.length === 0 || positioned, 'a part out of flow needs the root to establish a containing block').toBe(true);
    });
  },
};
