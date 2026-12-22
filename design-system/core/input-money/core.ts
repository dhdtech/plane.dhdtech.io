/**
 * Money input core (§10): a number shown in the locale's currency format,
 * reformatted on every keystroke.
 */
import { CONTRACT_VERSION, type Core } from '../_kit/core';
import { countryOfLocale, currencyDigits, currencyOf } from '../_shared/locale/core';
import { localeFor, moneyAffix, numeric, numericAttrs, numericReduce, numericStates, numInit, type NumAction, type Numeric, type NumericProps, type NumState } from '../input-number/core';
import { translatorFor } from '../../messages';

export const MESSAGES = { required: 'This field is required', saved: 'Saved!', malformed: 'Enter a valid number', outOfRange: 'Between {min} and {max}', tooManyDecimals: 'At most {precision} decimal places' } as const;
// Reader-facing strings render through the translator; MESSAGES stays the default.
const t = translatorFor('input-money');
/**
 * Build the translated validation messages for the component.
 *
 * @returns Map of message keys to translated strings.
 */
const MESSAGES_OF = () => ({ required: t('required'), malformed: t('malformed'), outOfRange: t('outOfRange'), tooManyDecimals: t('tooManyDecimals') });

export interface IMProps extends NumericProps { currency?: string | null }
/**
 * `currency` wins; unset, it is the currency of the locale that won.
 *
 * @param p - Input-money props.
 * @param locale - Resolved locale for the control.
 * @returns Currency code for the control.
 */
export const moneyCurrency = (p: IMProps, locale: string): string => p.currency ?? currencyOf(countryOfLocale(locale) ?? 'US');
/**
 * Money's sign is always separated from the digits by one space. Intl writes
 * its own joining literal where it has one (pt-BR's no-break space, fr-FR's
 * narrow space); en-US, en-CA and en-AU write none (`$2,000.00`) and the
 * contract renders those `$ 2,000.00`. This only fills the junction Intl
 * leaves empty, so already-separated locales are returned untouched.
 *
 * @param text - Formatted currency text.
 * @param symbol - Currency symbol to space.
 * @param leads - Whether the symbol leads the number.
 * @returns Text with the symbol separated from the digits.
 */
function spaced(text: string, symbol: string, leads: boolean): string {
  if (!symbol || !text.includes(symbol)) return text;
  return text.replace(symbol, leads ? `${symbol} ` : ` ${symbol}`);
}

/**
 * With precision unset the currency's own minor digits apply.
 *
 * @param p - Input-money props.
 * @returns Numeric codec bundled with the resolved currency code.
 */
export function money(p: IMProps): Numeric & { currency: string } {
  const locale = localeFor(p);
  const currency = moneyCurrency(p, locale);
  const base = numeric(locale, p.precision ?? currencyDigits(currency, locale), 'money', currency);
  const affix = moneyAffix(locale, currency);
  if (affix.glue !== '') return { ...base, currency };
  return {
    ...base,
    currency,
    codec: { ...base.codec, format: (v) => spaced(base.codec.format(v), affix.symbol, affix.leads) },
    live: base.live ? (text) => spaced(base.live!(text), affix.symbol, affix.leads) : null,
  };
}

export const core: Core<IMProps, NumState, NumAction> = {
  id: 'input-money', contractVersion: CONTRACT_VERSION, messages: MESSAGES,
  init: (p) => numInit(p.value ?? null, money(p).codec),
  reduce: (s, a, p) => numericReduce(s, a, p, money(p), MESSAGES_OF()),
  states: (s, p) => numericStates(s, p),
  keyboard: {},
  attrs: (s, p, env) => {
    const f = numericAttrs(s, p, env, 'input-money', money(p).precision, numericStates(s, p));
    // The ISO code tells USD from CAD from AUD; expose it in the description.
    const affixId = `${env.baseId}-affix`;
    const describedBy = [f.control['aria-describedby'], affixId].filter(Boolean).join(' ');
    return { ...f, control: { ...f.control, 'aria-describedby': describedBy }, affix: { id: affixId } };
  },
  persistKeys: () => [],
};
