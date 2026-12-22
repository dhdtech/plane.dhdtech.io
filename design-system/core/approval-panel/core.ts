/**
 * Headless core for the approval panel: drafts, verdict validation and decision state.
 */
import { CONTRACT_VERSION, step, storageKey, type Core } from '../_kit/core';
import { isEmpty } from '../_shared/required/core';
import type { OptionTone } from '../../types';
import type { Actor, RecordRef } from '../record-header/core';

const MESSAGES = {"approve": "Approve", "reject": "Reject", "escalate": "Escalate", "submit": "Submit approval", "rationale": "Rationale", "rationaleHelper": "Required — say why this decision is right.", "verdictLabel": "Your decision", "reasonCode": "Reason code", "valueHelper": "Optional — records the reason in the audit trail.", "delegatee": "Delegatee", "delegateHelper": "Optional — routes this decision to someone else.", "selectPlaceholder": "Select…", "approved": "Approved", "rejected": "Rejected", "pending": "Pending", "saving": "Saving", "escalated": "Escalated", "returned": "Returned", "verdictsEmpty": "No verdicts are available for this subject, so nothing can be decided here."} as const;

export interface Option { value: string; label: string; disabled?: boolean; icon?: string | null }
/** One selectable verdict. The rationale is mandatory for every verdict (a requiring one says so explicitly). */
export interface VerdictChoice { id: string; outcome: 'approved' | 'rejected' | 'escalated'; label: string; requiresRationale?: boolean }
/** The committed decision: who and when is the auditable record; a delegatee marks it delegated (escalated). */
export interface Decision { outcome: 'approved' | 'rejected' | 'returned' | 'escalated'; reasonCode: string | null; rationale: string; actor?: Actor | null; at?: string | null; delegateeId?: string | null }
export interface APProps {
  subject: RecordRef; verdicts: readonly VerdictChoice[]; rationale?: string; reasonCodes?: readonly Option[] | null;
  delegatees?: readonly Actor[] | null; decision?: Decision | null; saving?: boolean; error?: string | null;
}
export type APAction =
  | { type: 'verdict'; id: string } | { type: 'type'; text: string } | { type: 'reason'; value: string | null }
  | { type: 'delegate'; id: string | null } | { type: 'submit' } | { type: 'cancel' }
  | { type: 'focus'; verdictId: string | null } | { type: 'blur' };
export interface APState {
  /** The subject this draft belongs to; a draft for another subject is cleared. */
  for: string; verdictId: string | null; rationale: string; reasonCode: string | null; delegateeId: string | null;
  tried: boolean; focus: string | null;
}

const DRAFT = 'ui:approval:draft:<record id>';
/**
 * Build a fresh draft state for a subject.
 *
 * @param p - Current props.
 * @returns A fresh state for the current subject.
 */
const fresh = (p: APProps): APState =>
  ({ for: p.subject.id, verdictId: null, rationale: p.rationale ?? '', reasonCode: null, delegateeId: null, tried: false, focus: null });
/**
 * The draft for the current subject; another subject's uncommitted draft never carries over.
 *
 * @param s - Current state.
 * @param p - Current props.
 * @returns The state scoped to the current subject.
 */
export const draftOf = (s: APState, p: APProps): APState => (s.for === p.subject.id ? s : fresh(p));
/**
 * Whether a committed decision makes the panel read-only.
 *
 * @param p - Current props.
 * @returns True when a decision is present.
 */
export const readOnly = (p: APProps): boolean => !!p.decision;
/**
 * Whether the chosen verdict demands a written rationale.
 *
 * @param s0 - Current state.
 * @param p - Current props.
 * @returns True when the selected verdict requires a rationale.
 */
export const requiresRationale = (s0: APState, p: APProps): boolean => {
  const s = draftOf(s0, p);
  return p.verdicts.find((v) => v.id === s.verdictId)?.requiresRationale === true;
};
/**
 * Whether the current draft can be submitted.
 *
 * @param s0 - Current state.
 * @param p - Current props.
 * @returns True when the draft is valid and submittable.
 */
export const canSubmit = (s0: APState, p: APProps): boolean => {
  const s = draftOf(s0, p);
  return !readOnly(p) && !p.saving && s.verdictId !== null && (!requiresRationale(s, p) || !isEmpty(s.rationale));
};
/**
 * The decision state: approved/rejected as committed; delegated reads escalated; returned reads returned.
 *
 * @param d - The committed decision.
 * @returns The normalized decision state, or null.
 */
export function decisionState(d: Decision): 'approved' | 'rejected' | 'escalated' | 'returned' | null {
  if (d.delegateeId || d.outcome === 'escalated') return 'escalated';
  if (d.outcome === 'returned') return 'returned';
  return d.outcome === 'approved' || d.outcome === 'rejected' ? d.outcome : null;
}

/** The tone each verdict carries, keyed on what the verdict MEANS rather than on its label:
 *  `approved` -> success (the request proceeds); `rejected` -> critical (a hard stop, one step past
 *  `--color-error`, which is reserved for the panel's own refusal state and never paints a verdict);
 *  `escalated` -> warning (nothing is decided, the case is deferred upward); `returned` -> info (the
 *  case goes back for more information). An outcome outside the table carries no tone -- the verdict
 *  is still a labelled choice, so nothing is lost (WCAG 1.4.1). */
export const VERDICT_TONE: Record<string, OptionTone> = {
  approved: 'success',
  rejected: 'critical',
  escalated: 'warning',
  returned: 'info',
};

/**
 * Validate a stored draft against the current props.
 *
 * @param raw - The stored draft value.
 * @param p - Current props.
 * @returns The validated draft fields, or null.
 */
export function validateDraft(raw: unknown, p: APProps): Partial<APState> | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const r = raw as Record<string, unknown>;
  if (typeof r.rationale !== 'string') return null;
  const verdictId = typeof r.verdictId === 'string' && p.verdicts.some((v) => v.id === r.verdictId) ? r.verdictId : null;
  const reasonCode = typeof r.reasonCode === 'string' && (p.reasonCodes ?? []).some((o) => o.value === r.reasonCode) ? r.reasonCode : null;
  const delegateeId = typeof r.delegateeId === 'string' && (p.delegatees ?? []).some((a) => a.id === r.delegateeId) ? r.delegateeId : null;
  return { verdictId, rationale: r.rationale, reasonCode, delegateeId };
}

/**
 * Apply a draft edit unless the panel is read-only or saving.
 *
 * @param s - Current state.
 * @param p - Current props.
 * @param next - Fields to merge into the state.
 * @returns The next state and emit step.
 */
const edit = (s: APState, p: APProps, next: Partial<APState>) => (readOnly(p) || p.saving ? step(s) : step({ ...s, ...next }));

export const core: Core<APProps, APState, APAction> = {
  id: 'approval-panel', contractVersion: CONTRACT_VERSION,
  messages: MESSAGES,
  init: fresh,
  reduce(s0, a, p) {
    const s = draftOf(s0, p);
    switch (a.type) {
      case 'focus': return step({ ...s, focus: a.verdictId });
      case 'blur': return step({ ...s, focus: null });
      case 'verdict': return p.verdicts.some((v) => v.id === a.id) ? edit(s, p, { verdictId: a.id }) : step(s);
      case 'type': return edit(s, p, { rationale: a.text });
      case 'reason': return edit(s, p, { reasonCode: a.value });
      case 'delegate': return edit(s, p, { delegateeId: a.id });
      case 'submit': {
        if (readOnly(p) || p.saving) return step(s);
        if (!canSubmit(s, p)) return step({ ...s, tried: true });
        return step({ ...s, tried: false },
          { name: 'onDecision', payload: { verdictId: s.verdictId, rationale: s.rationale, reasonCode: s.reasonCode, delegateeId: s.delegateeId } });
      }
      case 'cancel': return step(s, { name: 'onCancel' });
    }
  },
  states(s0, p) {
    const s = draftOf(s0, p);
    const out: string[] = [];
    if (p.decision) {
      out.push('read-only');
      const d = decisionState(p.decision);
      if (d) out.push(d);
    } else {
      out.push(s.verdictId !== null || !isEmpty(s.rationale) || s.reasonCode !== null || s.delegateeId !== null ? 'draft' : 'pending');
    }
    if (p.saving) out.push('saving');
    if (p.error) out.push('error');
    return out;
  },
  keyboard: {
    Enter: (s) => (s.focus !== null ? { type: 'verdict', id: s.focus } : null),
    Space: (s) => (s.focus !== null ? { type: 'verdict', id: s.focus } : null),
    'Mod+Enter': () => ({ type: 'submit' }),
    Escape: () => ({ type: 'cancel' }),
  },
  attrs(s0, p, env) {
    const s = draftOf(s0, p);
    const st = core.states(s, p);
    const ro = readOnly(p);
    const off = ro || p.saving ? 'true' : undefined;
    const d = p.decision;
    const requiring = requiresRationale(s, p);
    const ds = d ? decisionState(d) : null;
    return {
      root: { role: 'region', 'aria-label': p.subject.label, 'data-state': st.join(' ') },
      panel: ro ? { hidden: true } : { 'aria-busy': p.saving ? 'true' : undefined },
      // The textarea renders its own label via for/id; no second aria-labelledby.
      field: ro ? { hidden: true } : { 'aria-required': requiring ? 'true' : undefined, 'aria-invalid': requiring && s.tried && isEmpty(s.rationale) ? 'true' : 'false', 'aria-disabled': off },
      verdictGroup: ro ? { hidden: true } : { role: 'group', 'aria-labelledby': `${env.baseId}-verdict-label` },
      verdictLabel: ro ? { hidden: true } : { id: `${env.baseId}-verdict-label` },
      value: ro || !p.reasonCodes ? { hidden: true } : { 'aria-disabled': off, 'data-value': s.reasonCode ?? undefined },
      delegate: ro || !p.delegatees ? { hidden: true } : { 'aria-disabled': off, 'data-value': s.delegateeId ?? undefined },
      control: ro ? { hidden: true } : { 'aria-label': env.t('submit'), 'aria-disabled': canSubmit(s, p) ? undefined : 'true', 'aria-busy': p.saving ? 'true' : undefined },
      indicator: p.saving ? { role: 'status', 'aria-label': env.t('saving') } : { hidden: true },
      error: p.error ? { role: 'alert' } : { hidden: true },
      decision: d ? { 'data-state': ds ?? undefined, 'aria-label': env.t(ds ?? 'pending') } : { hidden: true },
      actor: d?.actor ? { 'aria-label': d.actor.name } : { hidden: true },
      timestamp: d?.at ? { dateTime: d.at } : { hidden: true },
      badge: { 'aria-label': env.t(d ? (ds ?? 'pending') : 'pending') },
    };
  },
  persistKeys: (p) => [storageKey(DRAFT, p.subject.id)],
  persist: {
    save: (s0, p) => {
      const s = draftOf(s0, p);
      return { [storageKey(DRAFT, p.subject.id)]: readOnly(p) ? null : { verdictId: s.verdictId, rationale: s.rationale, reasonCode: s.reasonCode, delegateeId: s.delegateeId } };
    },
    restore: (s0, p, stored) => {
      const d = readOnly(p) ? null : validateDraft(stored[storageKey(DRAFT, p.subject.id)], p);
      return d ? { ...draftOf(s0, p), ...d } : s0;
    },
  },
};
