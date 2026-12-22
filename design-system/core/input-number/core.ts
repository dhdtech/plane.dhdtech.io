/**
 * Numeric input core (§10), and the numeric machinery input-money and currency-amount
 * reuse: the codec, the malformed-text check, the live money text and the caret it keeps.
 */
import { CONTRACT_VERSION, step, type Attrs, type Core, type Emit, type Env, type Host, type Step } from '../_kit/core';
import { caretAfterDigits, controlAttrs, digitsBefore, fieldAttrs, fieldInit, fieldReduce, fieldStates, type FieldAction, type FieldCodec, type FieldControlId, type FieldProps, type FieldState } from '../_shared/field/core';
import { formatNumber, localeOf, parseLocalizedNumber, resolveLocale, separators, type Country } from '../_shared/locale/core';
import { interpolate } from '../messages-provider/core';

const MESSAGES = { required: 'This field is required', saved: 'Saved!', increment: 'Increase', decrement: 'Decrease', malformed: 'Enter a valid number', outOfRange: 'Between {min} and {max}', tooManyDecimals: 'At most {precision} decimal places' } as const;

/** The built-in strings the numeric machine shows in the helper line. */
export interface NumMessages { required: string; malformed: string; tooManyDecimals: string }

export interface NumericProps extends FieldProps, Host { value?: number | null; precision?: number; force_locale?: string | null; country?: Country | null; stored?: string | null; browser?: string | null }
/** Why a typed text is not a value: not a number, or more decimals than `precision`. */
export type Malformed = 'nan' | 'precision' | null;
export interface NumState extends FieldState<number | null> { malformed: Malformed; caret: number | null }
/** `caret` is the control's selectionStart; the reduced state carries where the binding puts it back. */
export type NumAction = Exclude<FieldAction<number | null>, { type: 'input' }> | { type: 'input'; text: string; caret?: number };

/**
 * force_locale wins, then the country's locale, then the messages-provider chain.
 *
 * @param p - The numeric props supplying locale inputs.
 * @returns The resolved locale.
 */
export const localeFor = (p: NumericProps): string =>
  p.force_locale ? resolveLocale({ prop: p.force_locale }) : p.country ? localeOf(p.country) : resolveLocale({ stored: p.stored, browser: p.browser });

/** A sign, the side Intl puts it on, and the literal Intl writes between it and the digits -- `glue` is
 *  empty for en-US (`$1,999.50`, `35.55%`), a space for pt-BR (`R$ 1.234,56`) and a narrow space for fr-FR. */
export interface Affix { symbol: string; leads: boolean; glue: string }
/**
 * Read the sign, its side and the joining literal out of one formatted part list.
 *
 * @param parts - The formatted parts to scan.
 * @param kind - The part type carrying the sign.
 * @param fallback - The symbol to use when the part is absent.
 * @returns The resolved affix.
 */
function affixFrom(parts: Intl.NumberFormatPart[], kind: 'currency' | 'percentSign', fallback: string): Affix {
  const at = parts.findIndex((x) => x.type === kind);
  if (at < 0) return { symbol: fallback, leads: false, glue: '' };
  const leads = parts.slice(0, at).every((x) => x.type === 'literal' || x.type === 'minusSign' || x.type === 'plusSign');
  const join = leads ? parts[at + 1] : parts[at - 1];
  const part = parts[at]!;
  return { symbol: part.value, leads, glue: join?.type === 'literal' ? join.value : '' };
}
/**
 * The currency symbol, the side Intl puts it on, and the literal beside it, for this locale.
 *
 * @param locale - The resolved locale.
 * @param currency - The currency code.
 * @returns The money affix.
 */
export function moneyAffix(locale: string, currency: string): Affix {
  return affixFrom(new Intl.NumberFormat(locale, { style: 'currency', currency }).formatToParts(1), 'currency', currency);
}
/**
 * Join a number with its affix on the side Intl places it.
 *
 * @param num - The formatted number text.
 * @param a - The affix to place.
 * @returns The number and affix joined in locale order.
 */
const withAffix = (num: string, a: Affix) => (a.leads ? `${a.symbol}${a.glue}${num}` : `${num}${a.glue}${a.symbol}`);
/**
 * Remove every occurrence of a symbol from the text.
 *
 * @param text - The text to clean.
 * @param symbol - The currency symbol to strip.
 * @returns The text without the symbol.
 */
const strip = (text: string, symbol: string) => (symbol ? text.split(symbol).join('') : text);

/**
 * The text a numeric control will hold: currency symbol, locale digits, separators and one
 * leading minus. Everything else a reader types is refused rather than reported.
 *
 * @param text - The raw typed text.
 * @param locale - The resolved locale.
 * @param symbol - The currency or percent symbol.
 * @returns The accepted numeric characters.
 */
function numericCharacters(text: string, locale: string, symbol: string): string {
  const { decimal, group } = separators(locale);
  // Keep only what a numeric text may hold; a rejected entry keeps its exact shape.
  const kept = [...text]
    .filter((ch) => /[0-9\s]/.test(ch) || ch === decimal || ch === group || ch === '-' || symbol.includes(ch))
    .join('');
  return kept;
}

/**
 * Classify a typed numeric text as not a number or beyond its decimal precision.
 *
 * @param text - The raw text.
 * @param locale - The resolved locale.
 * @param precision - The field's precision.
 * @param symbol - The currency or percent symbol.
 * @param maxDecimals - The maximum fraction digits allowed.
 * @returns The malformed reason, or null when valid.
 */
export function malformedOf(text: string, locale: string, precision: number, symbol = '', maxDecimals = precision): Malformed {
  const t = strip(text, symbol).replace(/[\s  ]/g, '');
  if (t === '') return null;
  if (!/^[-−]?[\d.,]*\d[\d.,]*$/.test(t) || parseLocalizedNumber(t, locale, precision) === null) return 'nan';
  const at = t.lastIndexOf(separators(locale).decimal);
  return at >= 0 && t.slice(at + 1).replace(/\D/g, '').length > maxDecimals ? 'precision' : null;
}

/** How a numeric field presents its value. `plain` is the one that groups nothing: a value from 1 to
 *  100 reads `1000`, not `1,000`, which is what a range or an id needs. */
export type NumericKind = 'number' | 'plain' | 'money' | 'percentage';

/**
 * The sign a kind prints beside the value, or null. Money and percentage take their sign and
 * the literal beside it from Intl, so `%` sits where the locale writes it.
 *
 * @param locale - The resolved locale.
 * @param kind - The numeric presentation kind.
 * @param currency - The optional currency code.
 * @returns The affix, or null when the kind has no sign.
 */
export function signFor(locale: string, kind: NumericKind, currency?: string): Affix | null {
  if (kind === 'money') return currency ? moneyAffix(locale, currency) : null;
  if (kind === 'percentage') return affixFrom(new Intl.NumberFormat(locale, { style: 'percent' }).formatToParts(0), 'percentSign', '%');
  return null;
}

/** Whether a kind's sign belongs to the control's own text or to a separate affix part. `embedded` writes
 *  it into the text on Intl's side (`$1,999.50`); `separate` keeps the text a bare number and leaves the
 *  sign for the affix element to carry (percentage's `%`), so a fix to the shared numeric machinery
 *  reaches every sign-bearing kind. */
export type SignMode = 'embedded' | 'separate';

/**
 * Build the codec that parses and formats a numeric field value.
 *
 * @param locale - The resolved locale.
 * @param precision - The field's precision.
 * @param kind - The numeric presentation kind.
 * @param currency - The optional currency code.
 * @param sign - Where the sign belongs, embedded or separate.
 * @returns The number codec.
 */
export function numericCodec(locale: string, precision: number, kind: NumericKind, currency?: string, sign: SignMode = 'embedded'): FieldCodec<number | null> {
  const affix = signFor(locale, kind, currency);
  const symbol = affix?.symbol ?? '';
  return {
    parse: (t) => (malformedOf(t, locale, precision, symbol, affix ? precision : Infinity) ? null : parseLocalizedNumber(strip(t, symbol), locale, precision)),
    format: (v) => {
      if (v === null || v === undefined) return '';
      if (kind === 'plain') return String(v).replace('.', separators(locale).decimal);
      const base = formatNumber(v, locale, precision);
      return affix && sign === 'embedded' ? withAffix(base, affix) : base;
    },
    empty: (v) => v === null || v === undefined,
  };
}

export interface Numeric { locale: string; precision: number; codec: FieldCodec<number | null>; symbol: string; live: ((text: string) => string) | null }
/**
 * Build the numeric descriptor: locale, precision, codec, symbol and live formatter.
 * Money formats on every keystroke; `sign: 'separate'` keeps the symbol out of the text.
 *
 * @param locale - The resolved locale.
 * @param precision - The field's precision.
 * @param kind - The numeric presentation kind.
 * @param currency - The optional currency code.
 * @param sign - Where the sign belongs, embedded or separate.
 * @returns The numeric descriptor.
 */
export function numeric(locale: string, precision: number, kind: NumericKind, currency?: string, sign: SignMode = 'embedded'): Numeric {
  const affix = signFor(locale, kind, currency);
  const { decimal } = separators(locale);
  const live = affix ? (text: string) => {
    const t = strip(text, affix.symbol);
    const at = t.lastIndexOf(decimal);
    const whole = (at < 0 ? t : t.slice(0, at)).replace(/\D/g, '');
    const frac = at < 0 || precision === 0 ? null : t.slice(at + 1).replace(/\D/g, '');
    if (!whole && frac === null) return '';
    const num = `${/[-−]/.test(t) ? '-' : ''}${formatNumber(Number(whole || '0'), locale, 0)}${frac === null ? '' : decimal + frac}`;
    return sign === 'embedded' ? withAffix(num, affix) : num;
  } : null;
  return { locale, precision, codec: numericCodec(locale, precision, kind, currency, sign), symbol: affix?.symbol ?? '', live };
}

/**
 * Create the initial numeric state from a value and codec.
 *
 * @param value - The initial numeric value.
 * @param codec - The value codec.
 * @returns The initial numeric state.
 */
export const numInit = (value: number | null, codec: FieldCodec<number | null>): NumState => ({ ...fieldInit(value, codec), malformed: null, caret: null });

/**
 * Digits before the caret survive the reformat; a caret just past the decimal stays past it.
 *
 * @param raw - The raw input text.
 * @param caret - The caret offset in the raw text.
 * @param text - The reformatted text.
 * @param decimal - The locale decimal separator.
 * @returns The caret offset in the reformatted text.
 */
function caretFor(raw: string, caret: number, text: string, decimal: string): number {
  const cut = raw.lastIndexOf(decimal);
  if (cut >= 0 && caret > cut && !/\d/.test(raw.slice(cut + 1, caret)) && text.includes(decimal)) return text.lastIndexOf(decimal) + 1;
  return caretAfterDigits(text, digitsBefore(raw, caret));
}

/**
 * A malformed text's helper message: `malformed`, or `tooManyDecimals` with {precision}.
 *
 * @param m - The malformed reason.
 * @param n - The numeric descriptor.
 * @param msg - The built-in messages.
 * @returns The message, or null when not malformed.
 */
const malformedText = (m: Malformed, n: Numeric, msg: NumMessages): string | null =>
  m === 'nan' ? msg.malformed : m === 'precision' ? interpolate(msg.tooManyDecimals, { precision: n.precision }) : null;

/**
 * Reduce a numeric action, overlaying the malformed helper message on the field state.
 *
 * @param s - The current numeric state.
 * @param a - The numeric action.
 * @param p - The numeric props.
 * @param n - The numeric descriptor.
 * @param msg - The built-in messages.
 * @returns The next state and emitted events.
 */
export function numericReduce<S extends NumState>(s: S, a: NumAction, p: NumericProps, n: Numeric, msg: NumMessages): Step<S> {
  const r = fieldReduce(s, a, p, n.codec, msg.required);
  if (r.state === s) return step(s);
  const out = numericStep(s, a, n, r.state as S, r.emit);
  // The malformed message wins while the text is malformed; it leaves with that text.
  const own = malformedText(s.malformed, n, msg);
  const validation = malformedText(out.state.malformed, n, msg) ?? (out.state.validation === own ? null : out.state.validation);
  return step({ ...out.state, validation }, ...out.emit);
}
/**
 * Apply the numeric-specific input, blur, value and submit transitions.
 *
 * @param s - The current numeric state.
 * @param a - The numeric action.
 * @param n - The numeric descriptor.
 * @param next - The field state already reduced by the shared reducer.
 * @param emit - Events emitted by the shared reducer.
 * @returns The next state and emitted events.
 */
function numericStep<S extends NumState>(s: S, a: NumAction, n: Numeric, next: S, emit: readonly Emit[]): Step<S> {
  switch (a.type) {
    case 'input': {
      // Accept only numeric characters; malformed text stays visible.
      const entered = numericCharacters(a.text, n.locale, n.symbol);
      const malformed = malformedOf(entered, n.locale, n.precision, n.symbol, n.live ? n.precision : Infinity);
      const text = !malformed && n.live ? n.live(entered) : entered;
      const caret = a.caret === undefined ? null : text === a.text ? a.caret : caretFor(entered, a.caret, text, separators(n.locale).decimal);
      return step({ ...next, text, malformed, caret }, ...emit);
    }
    // What the reader typed stays visible.
    case 'blur': return step(s.malformed ? { ...next, text: s.text } : next, ...emit);
    case 'value': return step(s.focused ? next : { ...next, malformed: null, caret: null }, ...emit);
    case 'submit': return s.malformed ? step(next, { name: '$submitBlocked' }) : step(next, ...emit);
    default: return step(next, ...emit);
  }
}

/**
 * A malformed text is `invalid`; too many decimals takes `precisionState`.
 *
 * @param s - The numeric state.
 * @param p - The numeric props.
 * @param precisionState - The state token for a precision error.
 * @returns The field state tokens.
 */
export function numericStates(s: NumState, p: NumericProps, precisionState: 'invalid' | 'error' = 'invalid'): string[] {
  // A malformed text's message is not a second state.
  const out = fieldStates(s.malformed ? { ...s, validation: null } : s, p);
  const extra = s.malformed === 'precision' ? precisionState : s.malformed ? 'invalid' : null;
  if (extra && !out.includes(extra)) out.push(extra);
  return out;
}
/**
 * Build the numeric part attributes from state, props and computed states.
 *
 * @param s - The numeric state.
 * @param p - The numeric props.
 * @param env - The environment.
 * @param id - The control kind identifier.
 * @param precision - Decimal places.
 * @param states - The computed state tokens.
 * @returns Attributes keyed by part name.
 */
export function numericAttrs(s: NumState, p: NumericProps, env: Env, id: FieldControlId, precision: number, states: readonly string[]): Record<'root' | 'label' | 'control' | 'helper', Attrs> {
  const f = fieldAttrs(s, p, env, controlAttrs(id, precision));
  const state = states.join(' ') || undefined;
  const invalid = states.includes('invalid') || states.includes('error');
  return { ...f, root: { ...f.root, 'data-state': state }, control: { ...f.control, 'data-state': state, 'aria-invalid': invalid ? 'true' : undefined } };
}

export interface INProps extends NumericProps {
  min?: number | null; max?: number | null;
  /** The stepper's scale. Any number: 1, 0.001, 28, 1000. */
  step?: number;
  /** How the value reads. `plain` groups nothing, so 1..100 shows `1000`, and money and
   *  percentage carry their sign. */
  presentation?: NumericKind;
  /** The currency `presentation: 'money'` prints. */
  currency?: string | null;
}
export type INAction = NumAction | { type: 'step'; by: number } | { type: 'bound'; to: 'min' | 'max' };
/**
 * Clamp a number to the props' min and max bounds.
 *
 * @param v - The value to clamp.
 * @param p - The input-number props.
 * @returns The clamped value.
 */
const clampTo = (v: number, p: INProps) => Math.min(p.max ?? Infinity, Math.max(p.min ?? -Infinity, v));
/**
 * Whether a value is outside the props' min and max bounds.
 *
 * @param v - The value to check.
 * @param p - The input-number props.
 * @returns True when the value is out of bounds.
 */
export const outOfBounds = (v: number | null, p: INProps): boolean =>
  v !== null && ((p.min !== null && p.min !== undefined && v < p.min) || (p.max !== null && p.max !== undefined && v > p.max));
/**
 * Out of min/max reads outOfRange with the bounds in the locale's format.
 *
 * @param p - The input-number props.
 * @returns The numeric descriptor with bounds validation.
 */
const num = (p: INProps): Numeric => {
  const n = numeric(localeFor(p), p.precision ?? 0, p.presentation ?? 'number', p.currency ?? undefined);
  const bound = (v: number | null | undefined) => (v === null || v === undefined ? '' : formatNumber(v, n.locale, p.precision ?? 0));
  return { ...n, codec: { ...n.codec, validate: (v) => (outOfBounds(v, p) ? interpolate(MESSAGES.outOfRange, { min: bound(p.min), max: bound(p.max) }) : null) } };
};
/**
 * Compute the input-number states, adding invalid when out of bounds.
 *
 * @param s - The numeric state.
 * @param p - The input-number props.
 * @returns The state tokens.
 */
const states = (s: NumState, p: INProps): string[] => {
  const out = numericStates(s, p);
  if (outOfBounds(s.value, p) && !out.includes('invalid')) out.push('invalid');
  return out;
};
/**
 * Each stepper trigger: "Increase <label>" / "Decrease <label>", inert while disabled.
 *
 * @param dir - The stepper direction.
 * @param p - The input-number props.
 * @param env - The environment.
 * @returns The trigger attributes.
 */
export const triggerAttrs = (dir: 'up' | 'down', p: INProps, env: Env): Attrs => ({
  'aria-label': `${env.t(dir === 'up' ? 'increment' : 'decrement')}${p.label ? ` ${p.label}` : ''}`,
  'aria-controls': `${env.baseId}-control`, tabindex: '-1', disabled: p.disabled ? true : undefined,
});

export const core: Core<INProps, NumState, INAction> = {
  id: 'input-number', contractVersion: CONTRACT_VERSION, messages: MESSAGES,
  init: (p) => numInit(p.value ?? null, num(p).codec),
  reduce(s, a, p) {
    const n = num(p);
    if (a.type === 'step' || a.type === 'bound') {
      if (p.disabled) return step(s);
      const next = a.type === 'bound' ? (a.to === 'min' ? p.min : p.max) ?? s.value
        : clampTo(Math.round(((s.value ?? 0) + a.by * (p.step ?? 1)) * 1e10) / 1e10, p);
      if (next === null || next === undefined || next === s.value) return step(s);
      return step({ ...s, value: next, text: n.codec.format(next), malformed: null, caret: null }, { name: 'onChange', payload: next });
    }
    return numericReduce(s, a, p, n, MESSAGES);
  },
  states,
  keyboard: {
    ArrowUp: () => ({ type: 'step', by: 1 }), ArrowDown: () => ({ type: 'step', by: -1 }),
    Home: (_s, p) => (p.min === null || p.min === undefined ? null : { type: 'bound', to: 'min' }),
    End: (_s, p) => (p.max === null || p.max === undefined ? null : { type: 'bound', to: 'max' }),
  },
  attrs: (s, p, env) => {
    const f = numericAttrs(s, p, env, 'input-number', p.precision ?? 0, states(s, p));
    return { ...f, control: { ...f.control, 'aria-valuemin': p.min?.toString(), 'aria-valuemax': p.max?.toString(), 'aria-valuenow': s.value?.toString() },
      trigger: { 'aria-controls': `${env.baseId}-control`, tabindex: '-1', disabled: p.disabled ? true : undefined } };
  },
  persistKeys: () => [],
};
