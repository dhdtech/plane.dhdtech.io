/** Core contract for the input-text field. */
import { CONTRACT_VERSION, type Core, type Host } from '../_kit/core';
import { controlAttrs, fieldAttrs, fieldInit, fieldReduce, fieldStates, type FieldAction, type FieldCodec, type FieldProps, type FieldState } from '../_shared/field/core';
import { translatorFor } from '../../messages';

const MESSAGES = { required: 'This field is required', saved: 'Saved!' } as const;
// Validation text uses the component translator so supplied catalogues reach readers.
const t = translatorFor('input-text');

export interface ITProps extends FieldProps, Host { value?: string | null }
const text: FieldCodec<string> = { parse: (t) => t, format: (v) => v ?? '' };
export const core: Core<ITProps, FieldState<string>, FieldAction<string>> = {
  id: 'input-text', contractVersion: CONTRACT_VERSION, messages: MESSAGES,
  init: (p) => fieldInit(p.value ?? '', text),
  reduce: (s, a, p) => fieldReduce(s, a, p, text, t('required')),
  states: fieldStates,
  keyboard: {},
  attrs: (s, p, env) => fieldAttrs(s, p, env, controlAttrs('input-text')),
  persistKeys: () => [],
};
