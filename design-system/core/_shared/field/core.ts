/**
 * Field core: one state machine for every labelled text-entry input. It owns the value/text split,
 * validation timing, the helper line, the control's built-in keyboard and accessible attributes.
 * The `control` part owns the field box (border, height, radius, focus ring) and its state.
 */
import { step, type Attrs, type Env, type Step } from '../../_kit/core';
import { helperLine, isInvalid, requiredError } from '../required/core';

export interface FieldProps { label?: string | null; helper?: string | null; error?: string | null; success?: string | null; disabled?: boolean | null; required?: boolean }
export interface FieldState<V> { value: V; text: string; touched: boolean; submitted: boolean; focused: boolean; validation: string | null }
export type FieldAction<V> = { type: 'input'; text: string } | { type: 'focus' } | { type: 'blur' } | { type: 'submit' } | { type: 'value'; value: V };
export interface FieldCodec<V> { parse(text: string): V; format(value: V): string; validate?(value: V): string | null; empty?(value: V): boolean }

// Built-in keyboard per input; autocomplete and similar attrs come from the binding.
export interface ControlKind { element: 'input' | 'textarea'; type?: string; inputmode: string; role?: string }
export type FieldControlId = 'input-text' | 'input-email' | 'input-url' | 'input-money' | 'input-percentage' | 'input-textarea' | 'input-number' | 'input-search' | 'currency-amount';
export const FIELD_CONTROLS: Readonly<Record<FieldControlId, ControlKind>> = {
  'input-text': { element: 'input', type: 'text', inputmode: 'text' },
  'input-email': { element: 'input', type: 'email', inputmode: 'email' },
  'input-url': { element: 'input', type: 'url', inputmode: 'url' },
  'input-money': { element: 'input', type: 'text', inputmode: 'decimal' },
  'input-percentage': { element: 'input', type: 'text', inputmode: 'decimal' },
  'input-textarea': { element: 'textarea', inputmode: 'text' },
  'input-number': { element: 'input', type: 'text', inputmode: 'decimal', role: 'spinbutton' },
  'input-search': { element: 'input', type: 'search', inputmode: 'search' },
  'currency-amount': { element: 'input', type: 'text', inputmode: 'decimal' },
};
/**
 * The built-in keyboard for a control id; decimal narrows to numeric at precision 0.
 *
 * @param id - The control kind identifier.
 * @param precision - Decimal places; zero selects the numeric keyboard.
 * @returns The control's built-in attributes.
 */
export function controlAttrs(id: FieldControlId, precision?: number | null): Attrs {
  const k = FIELD_CONTROLS[id];
  return { type: k.type, inputmode: k.inputmode === 'decimal' && precision === 0 ? 'numeric' : k.inputmode, role: k.role };
}

/**
 * Create the initial field state from a value and codec.
 *
 * @param value - The initial value.
 * @param codec - The value codec for formatting.
 * @returns The initial field state.
 */
export const fieldInit = <V>(value: V, codec: FieldCodec<V>): FieldState<V> =>
  ({ value, text: codec.format(value), touched: false, submitted: false, focused: false, validation: null });

/**
 * Validate the current state against a codec once touched or submitted.
 *
 * @param s - The field state.
 * @param p - The field props.
 * @param codec - The value codec for parsing and validation.
 * @param requiredMessage - The message shown when a required field is empty.
 * @returns The validation message, or null when valid.
 */
function validate<V>(s: FieldState<V>, p: FieldProps, codec: FieldCodec<V>, requiredMessage: string): string | null {
  const emptyValue = codec.empty ? (codec.empty(s.value) ? '' : 'x') : s.text;
  return requiredError(Boolean(p.required), emptyValue, s, requiredMessage)
    ?? (s.touched || s.submitted ? codec.validate?.(s.value) ?? null : null);
}
/**
 * Reduce one field action into the next field state.
 *
 * @param s - The field state.
 * @param a - The field action.
 * @param p - The field props.
 * @param codec - The value codec for parsing and formatting.
 * @param requiredMessage - The message shown when a required field is empty.
 * @returns The next state and emitted events.
 */
export function fieldReduce<V>(s: FieldState<V>, a: FieldAction<V>, p: FieldProps, codec: FieldCodec<V>, requiredMessage: string): Step<FieldState<V>> {
  if (p.disabled && a.type !== 'value') return step(s);
  switch (a.type) {
    case 'input': {
      const value = codec.parse(a.text);
      const next = { ...s, text: a.text, value };
      return step({ ...next, validation: validate(next, p, codec, requiredMessage) }, { name: 'onChange', payload: value });
    }
    case 'value': return step({ ...s, value: a.value, text: s.focused ? s.text : codec.format(a.value) });
    case 'focus': return step({ ...s, focused: true });
    case 'blur': {
      const next = { ...s, focused: false, touched: true, text: codec.format(s.value) };
      return step({ ...next, validation: validate(next, p, codec, requiredMessage) }, { name: '$blur' });
    }
    case 'submit': {
      const next = { ...s, submitted: true };
      const validation = validate(next, p, codec, requiredMessage);
      return step({ ...next, validation }, { name: isInvalid({ error: p.error, validation }) ? '$submitBlocked' : '$submit' });
    }
  }
}
/**
 * Return the field's state tokens from disabled, invalid and error.
 *
 * @param s - The field state.
 * @param p - The field props.
 * @returns The list of state tokens.
 */
export function fieldStates<V>(s: FieldState<V>, p: FieldProps): string[] {
  const out: string[] = [];
  if (p.disabled) out.push('disabled');
  if (s.validation) out.push('invalid');
  if (p.error) out.push('error');
  return out;
}
/**
 * Build the field's part attributes from state and props.
 *
 * @param s - The field state.
 * @param p - The field props.
 * @param env - The environment providing the base id.
 * @param builtIn - Built-in control attributes to merge in.
 * @returns Attributes keyed by part name.
 */
export function fieldAttrs<V>(s: FieldState<V>, p: FieldProps, env: Env, builtIn: Attrs = {}): Record<'root' | 'label' | 'control' | 'helper', Attrs> {
  const line = helperLine({ error: p.error, validation: s.validation, success: p.success, helper: p.helper });
  const invalid = isInvalid({ error: p.error, validation: s.validation });
  const state = fieldStates(s, p).join(' ') || undefined;
  return {
    root: { 'data-state': state },
    label: { for: `${env.baseId}-control`, id: `${env.baseId}-label` },
    control: {
      ...builtIn,
      id: `${env.baseId}-control`, 'data-state': state, 'aria-invalid': invalid ? 'true' : undefined,
      'aria-describedby': line ? `${env.baseId}-helper` : undefined,
      'aria-required': p.required ? 'true' : undefined, disabled: p.disabled ? true : undefined,
    },
    helper: { id: `${env.baseId}-helper`, 'data-tone': line?.tone, 'aria-live': line?.tone === 'success' || line?.tone === 'error' ? 'polite' : undefined },
  };
}
/**
 * Return the helper line text for the current state.
 *
 * @param s - The field state.
 * @param p - The field props.
 * @returns The helper text, or null when no line should show.
 */
export const helperText = <V>(s: FieldState<V>, p: FieldProps): string | null =>
  helperLine({ error: p.error, validation: s.validation, success: p.success, helper: p.helper })?.text ?? null;

/**
 * Whether a single character is an ASCII digit.
 *
 * @param c - The character to test.
 * @returns True when a single character is an ASCII digit.
 */
const isDigit = (c: string) => c >= '0' && c <= '9';
/**
 * Count the digits before a caret offset.
 *
 * @param text - The text to inspect.
 * @param caret - The caret offset.
 * @returns The number of digits before the caret.
 */
export const digitsBefore = (text: string, caret: number): number => [...text.slice(0, caret)].filter(isDigit).length;
/**
 * Find the caret offset after a given count of digits.
 *
 * @param text - The text to inspect.
 * @param count - The number of digits to keep before the caret.
 * @returns The caret offset after the counted digits.
 */
export function caretAfterDigits(text: string, count: number): number {
  if (count <= 0) return 0;
  let seen = 0;
  for (let i = 0; i < text.length; i++) if (isDigit(text[i]!) && ++seen === count) return i + 1;
  return text.length;
}
