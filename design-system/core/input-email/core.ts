/** Email input core (§10): free text whose value is validated as an email on blur or submit. */
import { CONTRACT_VERSION, type Core, type Host } from '../_kit/core';
import { controlAttrs, fieldAttrs, fieldInit, fieldReduce, fieldStates, type FieldAction, type FieldCodec, type FieldProps, type FieldState } from '../_shared/field/core';
import { translatorFor } from '../../messages';

const MESSAGES = { required: 'This field is required', saved: 'Saved!', invalid: 'Enter a valid email' } as const;
// Validation copy renders through the component translator; MESSAGES stays the default.
const t = translatorFor('input-email');

export interface IEProps extends FieldProps, Host { value?: string | null }
/**
 * One `@`, a host, and a dotted domain: an address a mail server could route.
 * @param text - Candidate email address.
 * @returns Whether the text is a valid email address.
 */
export function validateEmail(text: string): boolean {
  return /^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/.test(text);
}
const email: FieldCodec<string> = {
  parse: (text) => text,
  format: (value) => value ?? '',
  validate: (value) => (value === '' || validateEmail(value) ? null : t('invalid')),
};
export const core: Core<IEProps, FieldState<string>, FieldAction<string>> = {
  id: 'input-email', contractVersion: CONTRACT_VERSION, messages: MESSAGES,
  init: (p) => fieldInit(p.value ?? '', email),
  reduce: (s, a, p) => fieldReduce(s, a, p, email, t('required')),
  states: fieldStates,
  keyboard: {},
  attrs: (s, p, env) => fieldAttrs(s, p, env, controlAttrs('input-email')),
  persistKeys: () => [],
};
