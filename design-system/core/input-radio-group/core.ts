/** Core logic for the accessible radio group component. */
// APG radio group: roving tabindex, arrows move and select, Space selects.
import { CONTRACT_VERSION, step, type Attrs, type Core, type Env, type Host } from '../_kit/core';
import { fieldStates, type FieldProps } from '../_shared/field/core';
import { helperLine, isInvalid, requiredError } from '../_shared/required/core';

const MESSAGES = { required: 'This field is required', saved: 'Saved!' } as const;

export interface Option { value: string; label: string; disabled?: boolean }
export interface RGProps extends FieldProps, Host { name: string; options: readonly Option[]; value?: string | null }
export interface RGState { focus: number; value: string | null; touched: boolean; submitted: boolean; validation: string | null }
export type RGAction = { type: 'move'; by: 1 | -1 } | { type: 'select'; index?: number } | { type: 'blur' } | { type: 'submit' } | { type: 'value'; value: string | null };

/**
 * Next enabled index in the direction, wrapping (APG radio group).
 *
 * @param options - Available options.
 * @param from - Current focused index.
 * @param by - Direction step (1 or -1).
 * @returns The next enabled index.
 */
export function roving(options: readonly Option[], from: number, by: 1 | -1): number {
  const n = options.length;
  for (let i = 1; i <= n; i++) { const k = (from + by * i + n * n) % n; if (!options[k]!.disabled) return k; }
  return from;
}
/**
 * Resolve the initial focus index for the state.
 *
 * @param options - Available options.
 * @param value - Current selected value.
 * @returns The focus index.
 */
const focusOf = (options: readonly Option[], value: string | null): number => {
  const i = options.findIndex((o) => o.value === value && !o.disabled);
  return i >= 0 ? i : Math.max(0, options.findIndex((o) => !o.disabled));
};
/**
 * Compute the validation message for the radio group.
 *
 * @param s - Current state.
 * @param p - Component props.
 * @returns The validation message or null.
 */
const validate = (s: RGState, p: RGProps) => requiredError(Boolean(p.required), s.value, s, MESSAGES.required);
/**
 * Adapt the radio group state to the shared field shape.
 *
 * @param s - Current state.
 * @returns The field-compatible state object.
 */
const asField = (s: RGState) => ({ value: s.value, text: s.value ?? '', touched: s.touched, submitted: s.submitted, focused: false, validation: s.validation });

/**
 * Select an option and return the next step.
 *
 * @param s - Current state.
 * @param p - Component props.
 * @param index - Option index to select.
 * @returns The next state step.
 */
function select(s: RGState, p: RGProps, index: number) {
  const o = p.options[index];
  if (!o || o.disabled) return step(s);
  const next = { ...s, focus: index, value: o.value };
  const done = { ...next, validation: validate(next, p) };
  return o.value === s.value ? step(done) : step(done, { name: 'onChange', payload: o.value });
}

export const core: Core<RGProps, RGState, RGAction> = {
  id: 'input-radio-group', contractVersion: CONTRACT_VERSION, messages: MESSAGES,
  init: (p) => ({ focus: focusOf(p.options, p.value ?? null), value: p.value ?? null, touched: false, submitted: false, validation: null }),
  reduce(s, a, p) {
    if (p.disabled && a.type !== 'value') return step(s);
    switch (a.type) {
      case 'move': return p.options.length ? select(s, p, roving(p.options, s.focus, a.by)) : step(s);
      case 'select': return select(s, p, a.index ?? s.focus);
      case 'blur': { const t = { ...s, touched: true }; return step({ ...t, validation: validate(t, p) }); }
      case 'submit': {
        const next = { ...s, submitted: true };
        const validation = validate(next, p);
        return step({ ...next, validation }, { name: isInvalid({ error: p.error, validation }) ? '$submitBlocked' : '$submit' });
      }
      case 'value': return step({ ...s, value: a.value, focus: focusOf(p.options, a.value) });
    }
  },
  states: (s, p) => [...fieldStates(asField(s), p), ...(s.value !== null ? ['selected'] : [])],
  keyboard: {
    ArrowDown: () => ({ type: 'move', by: 1 }), ArrowRight: () => ({ type: 'move', by: 1 }),
    ArrowUp: () => ({ type: 'move', by: -1 }), ArrowLeft: () => ({ type: 'move', by: -1 }),
    Space: () => ({ type: 'select' }),
  },
  attrs(s, p, env) {
    const line = helperLine({ error: p.error, validation: s.validation, success: p.success, helper: p.helper });
    const state = core.states(s, p).join(' ') || undefined;
    return {
      root: {
        role: 'radiogroup', 'aria-labelledby': p.label ? `${env.baseId}-label` : undefined,
        'aria-describedby': line ? `${env.baseId}-helper` : undefined,
        'aria-invalid': isInvalid({ error: p.error, validation: s.validation }) ? 'true' : undefined,
        'aria-required': p.required ? 'true' : undefined, 'aria-disabled': p.disabled ? 'true' : undefined, 'data-state': state,
      },
      label: { id: `${env.baseId}-label` },
      helper: { id: `${env.baseId}-helper`, 'data-tone': line?.tone, 'aria-live': line?.tone === 'success' || line?.tone === 'error' ? 'polite' : undefined },
      status: { 'aria-live': 'polite' },
    };
  },
  persistKeys: () => [],
};

/**
 * The item (label) and control (input[type=radio]) attributes for option `index`.
 *
 * @param s - Current state.
 * @param p - Component props.
 * @param env - Environment helpers.
 * @param index - Option index.
 * @returns The item and control attributes.
 */
export function radioAttrs(s: RGState, p: RGProps, env: Env, index: number): { item: Attrs; control: Attrs } {
  const o = p.options[index];
  if (!o) return { item: {}, control: {} };
  const id = `${env.baseId}-opt-${index}`;
  const checked = o.value === s.value;
  const off = Boolean(p.disabled || o.disabled);
  return {
    item: { for: id, 'data-state': checked ? 'selected' : undefined },
    control: {
      id, type: 'radio', name: p.name, value: o.value, checked: checked ? true : undefined, 'aria-checked': String(checked),
      tabindex: p.disabled ? '-1' : index === s.focus ? '0' : '-1', disabled: off ? true : undefined,
    },
  };
}

/**
 * The one message the helper part shows (error > validation > success > helper).
 *
 * @param s - Current state.
 * @param p - Component props.
 * @returns The helper message or null.
 */
export const helperOf = (s: RGState, p: RGProps): string | null =>
  helperLine({ error: p.error, validation: s.validation, success: p.success, helper: p.helper })?.text ?? null;
