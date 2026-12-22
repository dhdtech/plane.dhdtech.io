/**
 * Percentage input core (§10): a number whose suffix is the percent sign, kept in the locale's own
 * separators and reformatted on every keystroke with the caret left where the reader put it.
 */
import { CONTRACT_VERSION, type Core } from '../_kit/core';
import { formatNumber, parseLocalizedNumber, resolveLocale, separators } from '../_shared/locale/core';
import { malformedOf, numericAttrs, numericReduce, numericStates, numInit, type NumAction, type Numeric, type NumericProps, type NumState } from '../input-number/core';
import { translatorFor } from '../../messages';

/** `core.messages` equals contract.json `messages['input-percentage']` key for key. */
export const MESSAGES = {
  required: 'This field is required',
  saved: 'Saved!',
  malformed: 'Enter a valid number',
  outOfRange: 'Between {min} and {max}',
  tooManyDecimals: 'At most {precision} decimal places',
} as const;
const t = translatorFor('input-percentage');
const SUFFIX = '%';

export interface IPProps extends NumericProps { min?: number | null; max?: number | null }
export type IPState = NumState;
export type IPAction = NumAction;

/**
 * Removes the percent suffix from the control text.
 *
 * @param text - The control's visible text.
 * @returns The text without percent signs.
 */
const strip = (text: string): string => text.split(SUFFIX).join('');

/**
 * Both separators are the locale's: the whole part is grouped, the reader's own fraction is left as typed.
 *
 * @param locale - The resolved locale.
 * @param precision - Maximum fraction digits.
 * @returns The live formatter for the control text.
 */
function live(locale: string, precision: number): (text: string) => string {
  const { decimal } = separators(locale);
  return (text: string) => {
    const body = strip(text);
    const at = body.lastIndexOf(decimal);
    const whole = (at < 0 ? body : body.slice(0, at)).replace(/\D/g, '');
    const fraction = at < 0 || precision === 0 ? null : body.slice(at + 1).replace(/\D/g, '');
    if (!whole && fraction === null) return '';
    const sign = /[-−]/.test(body) ? '-' : '';
    return `${sign}${formatNumber(Number(whole || '0'), locale, 0)}${fraction === null ? '' : decimal + fraction}`;
  };
}

/**
 * force_locale wins, then the stored locale, then the browser's -- there is no country axis here.
 *
 * @param p - The percentage input props.
 * @returns The resolved locale identifier.
 */
export const localeFor = (p: IPProps): string =>
  p.force_locale ? resolveLocale({ prop: p.force_locale }) : resolveLocale({ stored: p.stored, browser: p.browser });

/**
 * A percentage outside its range is the value's own error.
 *
 * @param value - The percentage value.
 * @param p - The percentage input props carrying the bounds.
 * @returns True when the value lies outside the props bounds.
 */
export const outOfRange = (value: number | null, p: IPProps): boolean =>
  value !== null &&
  ((p.min !== null && p.min !== undefined && value < p.min) || (p.max !== null && p.max !== undefined && value > p.max));

/**
 * The bounds as the reader sees them, in the locale's own format -- the same numbers the value itself uses.
 *
 * @param v - The bound value.
 * @param locale - The resolved locale.
 * @param precision - Maximum fraction digits.
 * @returns The formatted bound or an empty string when absent.
 */
const boundText = (v: number | null | undefined, locale: string, precision: number): string =>
  v === null || v === undefined ? '' : formatNumber(v, locale, precision);
/**
 * The message the invalid state shows. An out-of-range value is named, never a bare red frame
 * (components-reference.md "Validation & invalid state": red border + helper message + aria-invalid).
 *
 * @param p - The percentage input props carrying the bounds.
 * @param locale - The resolved locale.
 * @param precision - Maximum fraction digits.
 * @returns The localized out-of-range message.
 */
export const outOfRangeMessage = (p: IPProps, locale: string, precision: number): string =>
  t('outOfRange', { min: boundText(p.min, locale, precision), max: boundText(p.max, locale, precision) });
/**
 * The validation a value carries at REST, before any keystroke: out of range is invalid the moment it renders.
 *
 * @param value - The percentage value.
 * @param p - The percentage input props carrying the bounds.
 * @param locale - The resolved locale.
 * @param precision - Maximum fraction digits.
 * @returns The out-of-range message or null.
 */
const restValidation = (value: number | null, p: IPProps, locale: string, precision: number): string | null =>
  outOfRange(value, p) ? outOfRangeMessage(p, locale, precision) : null;

/**
 * The control's text is the number alone: the percent sign is the affix, never a second one.
 *
 * @param p - The percentage input props.
 * @returns The numeric behavior for the percentage control.
 */
export function rate(p: IPProps): Numeric {
  const locale = localeFor(p);
  const precision = p.precision ?? 2;
  return {
    locale,
    precision,
    symbol: SUFFIX,
    live: live(locale, precision),
    codec: {
      parse: (text) => (malformedOf(text, locale, precision, SUFFIX) ? null : parseLocalizedNumber(strip(text), locale, precision)),
      format: (value) => (value === null || value === undefined ? '' : formatNumber(value, locale, precision)),
      empty: (value) => value === null || value === undefined,
      validate: (value) => restValidation(value, p, locale, precision),
    },
  };
}

/**
 * Lists the control states, adding invalid when the value is out of range.
 *
 * @param s - The current input state.
 * @param p - The percentage input props.
 * @returns The state tokens.
 */
const states = (s: IPState, p: IPProps): string[] => {
  const out = numericStates(s, p);
  if (outOfRange(s.value, p) && !out.includes('invalid')) out.push('invalid');
  return out;
};

export const core: Core<IPProps, IPState, IPAction> = {
  id: 'input-percentage', contractVersion: CONTRACT_VERSION, messages: MESSAGES,
  init: (p) => {
    const n = rate(p);
    const s = numInit(p.value ?? null, n.codec);
    return { ...s, validation: restValidation(s.value, p, n.locale, n.precision) };
  },
  // Validation reaches the helper line; out-of-range wording also stands at rest.
  reduce: (s, a, p) => {
    const n = rate(p);
    const r = numericReduce(s, a, p, n, {
      required: t('required'),
      malformed: t('malformed'),
      tooManyDecimals: t('tooManyDecimals'),
    });
    const rest = restValidation(r.state.value, p, n.locale, n.precision);
    return rest === null || r.state.validation === rest ? r : { ...r, state: { ...r.state, validation: rest } };
  },
  states,
  keyboard: {},
  attrs: (s, p, env) => {
    const f = numericAttrs(s, p, env, 'input-percentage', rate(p).precision, states(s, p));
    const helperId = f.control['aria-describedby'];
    // The affix id joins the control's description so the unit is announced too.
    const described = typeof helperId === 'string' ? `${helperId} ${env.baseId}-affix` : `${env.baseId}-affix`;
    return { ...f, control: { ...f.control, 'aria-describedby': described }, affix: { id: `${env.baseId}-affix` } };
  },
  persistKeys: () => [],
};
