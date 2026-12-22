/** Story data for PiiField, consumed by the generated stories. */
import type { Actor, MaskedValue } from '../types';

/** The trace the component emits: the consumer appends it to the audit trail, and the plays read it. */
export const reveals: MaskedValue[] = [];
export const copies: MaskedValue[] = [];
/**
 * Clears the recorded reveal and copy traces.
 * @returns Nothing.
 */
export const reset = () => {
  reveals.length = 0;
  copies.length = 0;
};

/** The signed-in reader whose reveal is recorded on every `onReveal` / `onCopy` payload. */
export const ACTOR: Actor = { id: 'u-514', name: 'Ana Ribeiro', avatar: null };

/** A national identifier: eleven characters, so the mask band is the `full` one. */
export const VALUE = '412-88-3301';

/** A cleared reader: the reveal is blocked and reports `invalid`, never an anonymous trace. */
export const NO_ACTOR = null;

const base = {
  value: VALUE,
  actor: ACTOR,
  label: 'Workspace billing tax identifier',
  helper: 'Masked until a justification is recorded.',
  disabled: false,
  error: null,
  onReveal: (trace: MaskedValue) => {
    reveals.push(trace);
  },
  onCopy: (trace: MaskedValue) => {
    copies.push(trace);
  },
};

/** A required field whose value never loaded: the required gate the contract declares, and the fault frame
 *  no generated story reaches (asserted in PiiField.more.stories). */
export const REQUIRED_EMPTY: Record<string, unknown> = { ...base, value: null, required: true };

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: base,
  // `collapsed` and `expanded` are the mask's two states; `revealed` drives them.
  collapsed: { ...base, revealed: false },
  expanded: { ...base, revealed: true },
  // Resting state: the component only gates reading, so it is always read-only.
  'read-only': base,
  disabled: { ...base, disabled: true },
  error: { ...base, error: 'Could not load the value.' },
  // No prop driver: the play types into the justification form and leaves it too short.
  invalid: base,
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {
  // Justification form opens on reveal; confirm waits for a valid reason.
  justification: { with: { ...base, requiresJustification: true }, without: { ...base, requiresJustification: false } },
  confirm: { with: { ...base, requiresJustification: true }, without: { ...base, requiresJustification: false } },
};

export const countriesArgs: Record<string, Record<string, unknown>> = {};

export const stressArgs: Record<string, Record<string, unknown>> = {
  value: { ...base, value: 'BR97 0036 0301 2000 0000 1234 567' },
  actor: { ...base, actor: { id: 'u-515', name: 'Ana Ribeiro de Albuquerque Nascimento', avatar: null } },
  label: { ...base, label: 'National identifier — the one on the record you are reading' },
  helper: { ...base, helper: 'Masked until a justification is recorded; the reveal is appended to the audit trail.' },
  error: { ...base, error: 'Could not load the value; the mask stays in place until it can be read.' },
  success: { ...base, success: 'The reveal was recorded.' },
};
