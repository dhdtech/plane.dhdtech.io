/** Currency amount core: input-money entry, rate, and derived base-currency amount only. */
import { CONTRACT_VERSION, step, type Core, type Env } from '../_kit/core';
import { formatNumber, parseLocalizedNumber } from '../_shared/locale/core';
import { MESSAGES as MONEY_MESSAGES, money, type IMProps } from '../input-money/core';
import { numericAttrs, numericReduce, numericStates, numInit, type NumAction, type NumState } from '../input-number/core';

const MESSAGES = { rate: 'Rate', noRate: 'no rate on file', rateRefused: 'The rate could not be applied.', preview: 'Preview', server: 'Confirmed', malformed: 'Enter a valid number', outOfRange: 'Between {min} and {max}', tooManyDecimals: 'At most {precision} decimal places' } as const;
// Variant of input-money: reuse its required message.
const NUM = { ...MESSAGES, required: MONEY_MESSAGES.required };

export interface CAProps extends IMProps {
  baseCurrency?: string | null; rate?: number | null; rateLocked?: boolean;
  /** The API's base amount, when the page has one; `value * rate` is only the local preview. */
  serverBase?: number | null;
  /** The server refused the rate: the `error` state, with the refusal shown while the entry stays. */
  rateRefused?: boolean;
}
export interface CAState extends NumState { rateText: string }
export type CAAction = NumAction | { type: 'rate'; text: string };

/**
 * Count the displayed decimal digits of a rate, capped at six.
 *
 * @param r - Rate value.
 * @returns Digit count for formatting.
 */
const rateDigits = (r: number) => Math.min(6, (String(r).split('.')[1] ?? '').length);
/**
 * Determine whether the props declare a distinct base currency.
 *
 * @param p - Component props.
 * @param currency - Current currency code.
 * @returns True when a distinct base currency exists.
 */
const hasBase = (p: CAProps, currency: string) => Boolean(p.baseCurrency && p.baseCurrency !== currency);

/**
 * The text of every part the core fills: the rate line, the base amount, its source word, the refusal.
 *
 * @param s - Current component state.
 * @param p - Component props.
 * @param env - Core environment helpers.
 * @returns Text for rate, base, source, and refusal parts.
 */
export function view(s: CAState, p: CAProps, env: Env): { rate: string; base: string | null; source: string | null; refusal: string | null } {
  const m = money(p);
  const rate = p.rate === null || p.rate === undefined ? env.t('noRate') : formatNumber(p.rate, m.locale, rateDigits(p.rate));
  if (!hasBase(p, m.currency)) return { rate, base: null, source: null, refusal: p.rateRefused ? env.t('rateRefused') : null };
  const server = p.serverBase !== null && p.serverBase !== undefined;
  const f = 10 ** m.precision;
  const amount = server ? p.serverBase ?? null : s.value !== null && p.rate !== null && p.rate !== undefined ? Math.round(s.value * p.rate * f) / f : null;
  const base = amount === null ? null : money({ ...p, currency: p.baseCurrency ?? null, precision: m.precision }).codec.format(amount);
  return { rate, base, source: base === null ? null : env.t(server ? 'server' : 'preview'), refusal: p.rateRefused ? env.t('rateRefused') : null };
}

/**
 * Compute the active visual states for a currency amount control.
 *
 * @param s - Current component state.
 * @param p - Component props.
 * @returns List of active state names.
 */
const states = (s: CAState, p: CAProps): string[] => {
  const out = numericStates(s, p, 'error');
  if (p.rateRefused && !out.includes('error')) out.push('error');
  if (p.rateLocked) out.push('read-only');
  return out;
};

export const core: Core<CAProps, CAState, CAAction> = {
  id: 'currency-amount', contractVersion: CONTRACT_VERSION, messages: MESSAGES,
  init: (p) => {
    const m = money(p);
    return { ...numInit(p.value ?? null, m.codec), rateText: p.rate === null || p.rate === undefined ? '' : formatNumber(p.rate, m.locale, rateDigits(p.rate)) };
  },
  reduce(s, a, p) {
    if (a.type === 'rate') {
      if (p.rateLocked || p.disabled) return step(s);
      const rate = parseLocalizedNumber(a.text, money(p).locale, 6);
      const next = { ...s, rateText: a.text };
      return rate === null ? step(next) : step(next, { name: 'onRateChange', payload: rate });
    }
    // A posted amount is viewable, never editable.
    if (p.rateLocked && a.type === 'input') return step(s);
    return numericReduce(s, a, p, money(p), NUM);
  },
  states,
  keyboard: {},
  attrs: (s, p, env) => {
    const m = money(p);
    const f = numericAttrs(s, p, env, 'currency-amount', m.precision, states(s, p));
    const base = hasBase(p, m.currency) ? undefined : true;
    const locked = p.rateLocked ? 'read-only' : undefined;
    // Derived amount joins the description so screen readers read it with the entry.
    const described = [f.control['aria-describedby'], base === undefined ? `${env.baseId}-value` : undefined]
      .filter((id): id is string => typeof id === 'string' && id !== '')
      .join(' ') || undefined;
    return {
      ...f,
      control: { ...f.control, readonly: p.rateLocked ? '' : undefined, 'aria-describedby': described },
      field: { 'data-state': locked, 'aria-readonly': p.rateLocked ? 'true' : undefined },
      rate: { id: `${env.baseId}-rate` },
      lock: { 'aria-hidden': 'true', hidden: p.rateLocked ? undefined : true },
      value: { id: `${env.baseId}-value`, hidden: base },
      source: { hidden: base },
      refusal: { id: `${env.baseId}-refusal`, role: 'alert', hidden: p.rateRefused ? undefined : true },
    };
  },
  persistKeys: () => [],
};
