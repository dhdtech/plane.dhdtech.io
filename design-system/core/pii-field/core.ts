/**
 * PII-field core: masked value display, justified reveal gate and copy feedback.
 */
import { CONTRACT_VERSION, hostStates, step, type Core, type Env, type Host, type Step } from '../_kit/core';
import type { FieldProps } from '../_shared/field/core';
import { helperLine, isEmpty } from '../_shared/required/core';

const MESSAGES = {
  reveal: 'Reveal', hide: 'Hide', justification: 'Reason for access', confirmReveal: 'Confirm reveal', copy: 'Copy',
  copied: 'Copied', copyFailed: 'Could not copy',
  error: 'Could not load the value.', required: 'This field is required',
  actorMissing: 'No signed-in user; the value cannot be revealed.', justificationMin: 'At least {min} characters',
} as const;

export interface Actor { id: string; name: string; avatar?: string | null }
export interface MaskedValue { value: string | null; mask: string; length: number; revealed: boolean; justification: string | null; actor: Actor | null; at: string | null }
export interface PFProps extends FieldProps, Host {
  value?: string | null; revealed?: boolean; requiresJustification?: boolean; minJustificationLength?: number;
  actor: Actor | null;
  /** Epoch ms; the binding reads it (live) as the reveal reduces, stamping the reveal's `at`. */
  now: number;
}
export interface PFState { revealed: boolean; asking: boolean; justification: string; recorded: string | null; at: string | null; submitted: boolean; copy: 'copied' | 'failed' | null }
export type PFAction = { type: 'ask' } | { type: 'type'; text: string } | { type: 'confirm' } | { type: 'cancel' } | { type: 'copy' } | { type: 'copied' } | { type: 'copyFailed' } | { type: 'submit' };

// The mask is a length band, never the exact length, and carries no raw character.
/**
 * Return the mask length band for a value.
 *
 * @param value - Raw value.
 * @returns Band length: 0, 4 or 12.
 */
export const bandOf = (value: string | null | undefined): number => (!value ? 0 : value.length <= 4 ? 4 : 12);
/**
 * Render the masked placeholder string for a value.
 *
 * @param value - Raw value.
 * @param band - Mask length band.
 * @returns Masked placeholder text.
 */
export function maskOf(value: string | null | undefined, band = bandOf(value)): string {
  return Array.from({ length: band / 4 }, () => '••••').join(' ');
}
/**
 * Return the text to display: the value when revealed, otherwise its mask.
 *
 * @param s - Field state.
 * @param p - Field props.
 * @returns Display text.
 */
export const shownText = (s: PFState, p: PFProps): string => (s.revealed ? p.value ?? '' : maskOf(p.value));

const DECLARED = ['collapsed', 'expanded', 'read-only', 'disabled', 'error', 'invalid'] as const;
/**
 * Return the minimum justification length.
 *
 * @param p - Field props.
 * @returns Minimum length.
 */
const minOf = (p: PFProps) => p.minJustificationLength ?? 10;
/**
 * Return whether a justification reason is required.
 *
 * @param p - Field props.
 * @returns True when a reason is required.
 */
const needsReason = (p: PFProps) => p.requiresJustification ?? true;
/**
 * Return whether no actor can be attributed.
 *
 * @param p - Field props.
 * @returns True when the actor is missing.
 */
const actorMissing = (p: PFProps) => !p.actor || p.actor.id === '';
/**
 * The confirm gate: an empty reason blocks it exactly as a short one does.
 *
 * @param p - Field props.
 * @param s - Field state.
 * @returns True when the reason is below the minimum.
 */
const reasonBelowMin = (p: PFProps, s: PFState) => s.justification.trim().length < minOf(p);
/**
 * A fault, and only once the reason is non-empty: a pristine justification is not an error.
 *
 * @param p - Field props.
 * @param s - Field state.
 * @returns True when a non-empty reason is still too short.
 */
const tooShort = (p: PFProps, s: PFState) => s.justification.trim() !== '' && reasonBelowMin(p, s);
/**
 * Return whether the required value is missing.
 *
 * @param p - Field props.
 * @returns True when required and empty.
 */
const requiredFault = (p: PFProps) => Boolean(p.required) && isEmpty(p.value);
/**
 * Return whether the field is invalid.
 *
 * @param p - Field props.
 * @param s - Field state.
 * @returns True when invalid.
 */
const invalid = (p: PFProps, s: PFState) => actorMissing(p) || requiredFault(p) || (s.asking && tooShort(p, s));
/**
 * Return whether the host reported an error state.
 *
 * @param p - Field props.
 * @returns True on host error.
 */
const hostError = (p: PFProps) => (p.status ?? []).includes('error');
// Only value faults mark the control, not justification faults.
/**
 * Return whether the value control itself should be marked invalid.
 *
 * @param p - Field props.
 * @returns True when the value is at fault.
 */
const valueFault = (p: PFProps) => requiredFault(p) || Boolean(p.error) || hostError(p);

/**
 * Record a reveal and emit the reveal payload and focus move.
 *
 * @param s - Field state.
 * @param p - Field props.
 * @param reason - Justification reason or null.
 * @returns State step.
 */
function reveal(s: PFState, p: PFProps, reason: string | null): Step<PFState> {
  const at = new Date(p.now).toISOString();
  const payload: MaskedValue = { value: p.value ?? null, mask: maskOf(p.value), length: bandOf(p.value), revealed: true, justification: reason, actor: p.actor, at };
  return step({ ...s, asking: false, justification: '', revealed: true, recorded: reason, at }, { name: 'onReveal', payload }, { name: '$focus', payload: 'reveal' });
}

/**
 * Resolve the helper line tone and text for the field.
 *
 * @param s - Field state.
 * @param p - Field props.
 * @param env - Translation environment.
 * @returns Helper descriptor, or null when none.
 */
export function pfHelper(s: PFState, p: PFProps, env: Env): { tone: 'helper' | 'success' | 'error'; text: string } | null {
  const fault = actorMissing(p) ? env.t('actorMissing') : requiredFault(p) ? env.t('required') : null;
  const min = env.t('justificationMin', { min: minOf(p) });
  // An empty form hints the minimum; a short reason turns it into an error.
  const empty = s.asking && s.justification.trim() === '';
  return helperLine({
    error: p.error ?? (hostError(p) ? env.t('error') : null),
    validation: fault ?? (s.asking && tooShort(p, s) ? min : null),
    success: p.success,
    helper: empty ? min : p.helper,
  });
}

export const core: Core<PFProps, PFState, PFAction> = {
  id: 'pii-field', contractVersion: CONTRACT_VERSION, messages: MESSAGES,
  init: (p) => ({ revealed: Boolean(p.revealed), asking: false, justification: '', recorded: null, at: null, submitted: false, copy: null }),
  reduce(s, a, p) {
    if (p.disabled) return step(s);
    switch (a.type) {
      case 'ask':
        if (s.revealed) return step({ ...s, revealed: false });
        if (actorMissing(p)) return step(s);
        return needsReason(p) ? step({ ...s, asking: true }, { name: '$focus', payload: 'justification' }) : reveal(s, p, null);
      case 'type': return s.asking ? step({ ...s, justification: a.text }) : step(s);
      case 'confirm': return !s.asking || actorMissing(p) || reasonBelowMin(p, s) ? step(s) : reveal(s, p, s.justification.trim());
      case 'cancel': return s.asking ? step({ ...s, asking: false, justification: '' }, { name: '$focus', payload: 'reveal' }) : step(s);
      case 'copy': {
        if (!s.revealed) return step(s);
        const payload: MaskedValue = { value: p.value ?? null, mask: maskOf(p.value), length: bandOf(p.value), revealed: true, justification: s.recorded, actor: p.actor, at: s.at ?? new Date(p.now).toISOString() };
        return step(s, { name: 'onCopy', payload });
      }
      // The binding reports the async clipboard outcome for the live region.
      case 'copied': return step({ ...s, copy: 'copied' });
      case 'copyFailed': return step({ ...s, copy: 'failed' });
      case 'submit': return step({ ...s, submitted: true }, { name: invalid(p, s) || p.error ? '$submitBlocked' : '$submit' });
    }
  },
  states: (s, p) => [...new Set([s.revealed ? 'expanded' : 'collapsed', 'read-only', ...(p.disabled ? ['disabled'] : []),
    ...(p.error ? ['error'] : []), ...(invalid(p, s) ? ['invalid'] : []), ...hostStates(p, DECLARED)])],
  keyboard: {
    Enter: (s) => (s.asking ? { type: 'confirm' } : { type: 'ask' }),
    Space: (s) => (s.asking ? { type: 'confirm' } : { type: 'ask' }),
    Escape: (s) => (s.asking ? { type: 'cancel' } : null),
  },
  attrs(s, p, env) {
    const id = env.baseId;
    const line = pfHelper(s, p, env);
    const bad = valueFault(p);
    const blocked = p.disabled || actorMissing(p);
    const state = core.states(s, p).join(' ');
    return {
      root: { 'data-state': state },
      label: { for: `${id}-control`, id: `${id}-label` },
      control: {
        id: `${id}-control`, role: 'textbox', 'aria-readonly': 'true', 'data-state': state,
        'aria-invalid': bad ? 'true' : undefined, 'aria-required': p.required ? 'true' : undefined,
        'aria-describedby': line ? `${id}-helper` : undefined,
      },
      mask: { 'aria-hidden': s.revealed ? 'true' : undefined },
      reveal: { type: 'button', 'aria-expanded': s.revealed ? 'true' : 'false', 'aria-controls': `${id}-control`, disabled: blocked ? true : undefined },
      copy: { type: 'button', disabled: blocked || !s.revealed ? true : undefined },
      helper: {
        id: `${id}-helper`, 'data-tone': line?.tone,
        'aria-live': line?.tone === 'success' || line?.tone === 'error' || s.copy ? 'polite' : undefined,
        'data-min': s.asking ? String(minOf(p)) : undefined,
      },
      ...(s.asking ? {
        justification: { id: `${id}-justification`, 'aria-label': env.t('justification'), minlength: String(minOf(p)), 'aria-describedby': `${id}-helper`, 'aria-invalid': tooShort(p, s) ? 'true' : undefined },
        confirm: { type: 'button', disabled: reasonBelowMin(p, s) || actorMissing(p) ? true : undefined },
      } : {}),
    };
  },
  persistKeys: () => [],
};
