/**
 * Core state machine for a tel input with a country selector.
 *
 * The phone engine (libphonenumber-js) is injected by the binding as a PhoneEngine,
 * so this core has no bare import and hardcodes no calling code or length.
 */
import { CONTRACT_VERSION, step, type Attrs, type Core, type Emit, type Env, type Host, type Step } from '../_kit/core';
import { fieldAttrs, type FieldProps } from '../_shared/field/core';
import { COUNTRIES, countryOfLocale, isCountry, resolveLocale, type Country } from '../_shared/locale/core';
import { helperLine, isInvalid, requiredError } from '../_shared/required/core';

const MESSAGES = { required: 'This field is required', saved: 'Saved!', country: 'Country' } as const;

/** The slice of libphonenumber-js the core needs; the binding passes an object built from its exports. */
export interface PhoneEngine {
  /** `text` is national digits, or '+' and international digits. `possible` = isPossible(), `valid` = isValid(). */
  parse(text: string, country: Country): { e164: string | null; country: Country | null; valid: boolean; possible: boolean; national: string };
  /** AsYouType(country) over national digits, clamped to the country's maximum national length. */
  asYouType(text: string, country: Country): string;
  callingCode(country: Country): string;
  /** The national example number, formatted, without the calling code. */
  example(country: Country): string | null;
}
export interface PHProps extends FieldProps, Host {
  value?: string | null; defaultCountry?: Country | null; countries?: readonly Country[] | null; placeholder?: string | null;
  /** The stored ui:locale and navigator.language, read by the binding. */
  stored?: string | null; browser?: string | null; engine: PhoneEngine;
}
export interface PHState {
  country: Country; text: string; open: boolean; active: number; touched: boolean; submitted: boolean; focused: boolean;
  validation: string | null; foreign: boolean; emitted: string;
}
export type PHAction =
  | { type: 'type'; text: string } | { type: 'openCountries'; by?: 1 } | { type: 'closeCountries'; refocus?: boolean } | { type: 'moveCountry'; by: 1 | -1 }
  | { type: 'chooseCountry'; index?: number } | { type: 'focus' } | { type: 'blur' } | { type: 'submit' } | { type: 'value'; value: string | null };

/**
 * Return the allowed country catalogue; an explicit empty array stays empty.
 *
 * @param p - Phone field props.
 * @returns The allowed countries.
 */
export const countryList = (p: PHProps): readonly Country[] => (Array.isArray(p.countries) ? p.countries : COUNTRIES);
/**
 * Resolve the selected country from value, default, locale and catalogue.
 *
 * @param p - Phone field props.
 * @returns The resolved country.
 */
export function resolvePhoneCountry(p: PHProps): Country {
  const allowed = countryList(p);
  const us: Country = 'US';
  const first = allowed[0] ?? us;
  const ok = (c: Country | null | undefined): c is Country => isCountry(c) && allowed.includes(c);
  const fromValue = p.value ? p.engine.parse(p.value, first).country : null;
  return [fromValue, p.defaultCountry, countryOfLocale(p.stored), countryOfLocale(p.browser)].find(ok) ?? (allowed.includes(us) ? us : first);
}

/**
 * Strip all non-digit characters from text.
 *
 * @param t - Input text.
 * @returns Only the digits.
 */
const digits = (t: string) => t.replace(/\D/g, '');
/**
 * Normalise international prefixes and strip non-digits.
 *
 * @param text - Raw phone input text.
 * @returns Whether it is international and the cleaned digits.
 */
function normalise(text: string): { intl: boolean; clean: string } {
  const t = text.trim();
  if (t.startsWith('+')) return { intl: true, clean: '+' + digits(t) };
  if (t.startsWith('00')) return { intl: true, clean: '+' + digits(t.slice(2)) };
  return { intl: false, clean: digits(t) };
}
export type PhoneStatus = 'empty' | 'incomplete' | 'invalid' | 'valid';
/**
 * Classify the current number as empty, incomplete, invalid or valid.
 *
 * @param s - Phone field state.
 * @param p - Phone field props.
 * @returns The phone status.
 */
export function phoneStatus(s: PHState, p: PHProps): PhoneStatus {
  if (digits(s.text) === '') return 'empty';
  if (s.foreign) return 'invalid';
  const r = p.engine.parse(digits(s.text), s.country);
  return r.valid ? 'valid' : r.possible ? 'invalid' : 'incomplete';
}
/**
 * Return the E.164 value when the current number is valid.
 *
 * @param s - Phone field state.
 * @param p - Phone field props.
 * @returns The E.164 value or an empty string.
 */
const e164Of = (s: PHState, p: PHProps): string => (phoneStatus(s, p) === 'valid' ? p.engine.parse(digits(s.text), s.country).e164 ?? '' : '');
/**
 * Validate the required field state.
 *
 * @param s - Phone field state.
 * @param p - Phone field props.
 * @returns The validation error or null.
 */
const validate = (s: PHState, p: PHProps) => requiredError(Boolean(p.required), digits(s.text), s, MESSAGES.required);
/**
 * Return whether the field should display an invalid state.
 *
 * @param s - Phone field state.
 * @param p - Phone field props.
 * @returns True when invalid should be shown.
 */
const shownInvalid = (s: PHState, p: PHProps): boolean => {
  const st = phoneStatus(s, p);
  return Boolean(s.validation) || st === 'invalid' || ((s.touched || s.submitted) && st === 'incomplete');
};
/**
 * Emit onChange for the current value and merge extra emits.
 *
 * @param s - Phone field state.
 * @param p - Phone field props.
 * @param extra - Additional emits to append.
 * @returns The next state step.
 */
function change(s: PHState, p: PHProps, ...extra: Emit[]): Step<PHState> {
  const next = { ...s, validation: validate(s, p) };
  const value = e164Of(next, p);
  return step({ ...next, emitted: value }, { name: 'onChange', payload: value }, ...extra);
}

export const core: Core<PHProps, PHState, PHAction> = {
  id: 'input-phone', contractVersion: CONTRACT_VERSION, messages: MESSAGES,
  init(p) {
    const country = resolvePhoneCountry(p);
    const national = p.value ? p.engine.parse(p.value, country).national : '';
    return { country, text: national ? p.engine.asYouType(national, country) : '', open: false, active: Math.max(0, countryList(p).indexOf(country)),
      touched: false, submitted: false, focused: false, validation: null, foreign: false, emitted: p.value ?? '' };
  },
  reduce(s, a, p) {
    if (p.disabled && a.type !== 'value') return step(s);
    const list = countryList(p);
    switch (a.type) {
      case 'type': {
        const { intl, clean } = normalise(a.text);
        if (intl) {
          const r = p.engine.parse(clean, s.country);
          // +1 is shared by US and CA: an ambiguous +1 keeps the selected country
          const c = r.country && list.includes(r.country) ? r.country : null;
          if (!c) return change({ ...s, text: clean, foreign: clean.length > 1 }, p);
          const switched = c !== s.country;
          const next = { ...s, country: c, active: list.indexOf(c), text: p.engine.asYouType(r.national, c), foreign: false };
          return switched ? change(next, p, { name: 'onCountryChange', payload: c }) : change(next, p);
        }
        return change({ ...s, text: p.engine.asYouType(clean, s.country), foreign: false }, p);
      }
      case 'openCountries': {
        if (s.open) return step(s);
        const at = Math.max(0, list.indexOf(s.country));
        // An empty catalogue has no active row; `% 0` is NaN, so it stays at 0.
        const active = list.length ? (at + (a.by ?? 0)) % list.length : 0;
        return step({ ...s, open: true, active }, { name: '$focus', payload: 'item' });
      }
      case 'closeCountries':
        // Closing without focus steal: Tab out must not pull focus back.
        return a.refocus === false ? step({ ...s, open: false }) : step({ ...s, open: false }, { name: '$focus', payload: 'trigger' });
      case 'moveCountry': return step({ ...s, active: list.length ? (s.active + a.by + list.length) % list.length : 0 });
      case 'chooseCountry': {
        const c = list[a.index ?? s.active];
        if (!c) return step(s);
        const national = s.foreign ? '' : digits(s.text);
        const next = { ...s, country: c, active: list.indexOf(c), open: false, foreign: false, text: national ? p.engine.asYouType(national, c) : '' };
        return change(next, p, ...(c === s.country ? [] : [{ name: 'onCountryChange', payload: c }]), { name: '$focus', payload: 'control' });
      }
      case 'focus': return step({ ...s, focused: true });
      case 'blur': {
        const t = { ...s, focused: false, touched: true };
        const next = { ...t, validation: validate(t, p) };
        const st = phoneStatus(next, p);
        // onBlur is silent while the value is incomplete or invalid
        return st === 'incomplete' || st === 'invalid' ? step(next) : step(next, { name: 'onBlur', payload: e164Of(next, p) });
      }
      case 'submit': {
        const next = { ...s, submitted: true };
        const n = { ...next, validation: validate(next, p) };
        return step(n, { name: isInvalid({ error: p.error, validation: n.validation }) || shownInvalid(n, p) ? '$submitBlocked' : '$submit' });
      }
      case 'value': {
        const v = a.value ?? '';
        // External value resyncs only when it differs from the last emitted one.
        if (v === s.emitted) return step(s);
        if (v === '') return step({ ...s, text: '', emitted: '', foreign: false });
        const r = p.engine.parse(v, s.country);
        const c = r.country && list.includes(r.country) ? r.country : s.country;
        return step({ ...s, country: c, active: list.indexOf(c), text: p.engine.asYouType(r.national, c), emitted: v, foreign: false });
      }
    }
  },
  states(s, p) {
    const out: string[] = [s.open && !p.disabled ? 'open' : 'closed'];
    if (s.focused) out.push('focused');
    if (phoneStatus(s, p) === 'incomplete') out.push('incomplete');
    if (shownInvalid(s, p)) out.push('invalid');
    if (p.error) out.push('error');
    if (p.disabled) out.push('disabled');
    return out;
  },
  keyboard: {
    Enter: (s) => (s.open ? { type: 'chooseCountry' } : { type: 'openCountries' }),
    Space: (s) => (s.open ? { type: 'chooseCountry' } : { type: 'openCountries' }),
    ArrowDown: (s) => (s.open ? { type: 'moveCountry', by: 1 } : { type: 'openCountries', by: 1 }),
    ArrowUp: (s) => (s.open ? { type: 'moveCountry', by: -1 } : null),
    Escape: (s) => (s.open ? { type: 'closeCountries' } : null),
  },
  attrs(s, p, env) {
    const invalid = shownInvalid(s, p) || Boolean(p.error);
    const state = core.states(s, p).join(' ');
    const f = fieldAttrs({ value: s.emitted, text: s.text, touched: s.touched, submitted: s.submitted, focused: s.focused, validation: s.validation }, p, env, {
      type: 'tel', inputmode: 'tel', autocomplete: 'tel-national', placeholder: phonePlaceholder(s, p) ?? undefined,
      tabindex: p.disabled ? '-1' : undefined,
    });
    // Helper shows error > validation > helper; a success line has its own node.
    const line = helperLine({ error: p.error, validation: s.validation, success: p.success, helper: p.helper });
    const helperTone = helperLine({ error: p.error, validation: s.validation, helper: p.helper })?.tone;
    const describedBy = line ? (line.tone === 'success' ? `${env.baseId}-status` : `${env.baseId}-helper`) : undefined;
    return {
      ...f,
      root: { 'data-state': state },
      control: { ...f.control, 'data-state': state, 'aria-invalid': invalid ? 'true' : undefined, 'aria-describedby': describedBy },
      helper: { ...f.helper, 'data-tone': helperTone, 'aria-live': helperTone === 'error' ? 'polite' : undefined },
      trigger: {
        id: `${env.baseId}-trigger`, 'aria-haspopup': 'listbox', 'aria-expanded': String(s.open && !p.disabled), 'aria-controls': `${env.baseId}-panel`,
        'aria-label': `${env.t('country')}: ${countryName(s.country, displayLocale(p))}`, 'data-country': s.country,
        disabled: p.disabled ? true : undefined, tabindex: p.disabled ? '-1' : undefined,
      },
      image: { 'data-country': s.country, alt: countryName(s.country, displayLocale(p)) },
      prefix: { 'data-calling-code': `+${p.engine.callingCode(s.country)}`, 'aria-hidden': 'true' },
      panel: { id: `${env.baseId}-panel`, role: 'listbox', 'aria-label': env.t('country'), hidden: s.open && !p.disabled ? undefined : true },
      // The success line is whole and announced politely; it describes the control.
      status: { id: `${env.baseId}-status`, role: 'status', 'aria-live': 'polite' },
    };
  },
  persistKeys: () => [],
};

/**
 * Resolve the display locale from stored and browser preferences.
 *
 * @param p - Phone field props.
 * @returns The display locale.
 */
const displayLocale = (p: PHProps) => resolveLocale({ stored: p.stored, browser: p.browser });
/**
 * Return the region name in the given locale.
 *
 * @param c - Country code.
 * @param locale - Display locale.
 * @returns The localized region name.
 */
export function countryName(c: Country, locale: string): string {
  return new Intl.DisplayNames([locale], { type: 'region' }).of(c) ?? c;
}
/**
 * Return the placeholder or the country example number.
 *
 * @param s - Phone field state.
 * @param p - Phone field props.
 * @returns The placeholder text or null.
 */
export const phonePlaceholder = (s: PHState, p: PHProps): string | null => p.placeholder ?? p.engine.example(s.country);
/**
 * Build option item and flag image attributes for a country index.
 *
 * @param s - Phone field state.
 * @param p - Phone field props.
 * @param env - Core environment with base id.
 * @param index - Country index.
 * @returns Item and image attributes.
 */
export function countryItemAttrs(s: PHState, p: PHProps, env: Env, index: number): { item: Attrs; image: Attrs } {
  const c = countryList(p)[index];
  if (!c) return { item: {}, image: {} };
  return {
    item: { id: `${env.baseId}-country-${index}`, role: 'option', 'aria-selected': String(c === s.country), 'data-active': index === s.active ? 'true' : undefined, 'data-selected': c === s.country ? 'true' : undefined, 'data-country': c },
    // The item renders the country name as its text, so the flag image is decorative.
    image: { 'data-country': c, alt: '' },
  };
}

/**
 * Return the helper message shown for the current state.
 *
 * @param s - Phone field state.
 * @param p - Phone field props.
 * @returns The helper text or null.
 */
export const helperOf = (s: PHState, p: PHProps): string | null =>
  helperLine({ error: p.error, validation: s.validation, success: p.success, helper: p.helper })?.text ?? null;
