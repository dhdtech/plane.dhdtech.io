/**
 * Headless core for the workflow control: transitions, rationale drafts and state.
 */
import { CONTRACT_VERSION, hostStates, step, storageKey, type Attrs, type Core, type Host } from '../_kit/core';
import { isEmpty } from '../_shared/required/core';
import { reachableTransitions, transitionKey, type Actor, type RecordRef, type Transition } from '../record-header/core';

const MESSAGES = {"confirm": "Confirm", "retry": "Retry", "more": "More", "rationale": "Rationale", "remaining": "{count} more characters", "saving": "Saving", "succeeded": "Succeeded", "failed": "Failed"} as const;

/** A Transition as this control receives it: `allowed` defaults true; a requiring move opens the rationale panel. */
export interface WTransition extends Transition { allowed?: boolean; blockedReason?: string | null; requiresRationale?: boolean }
/** A past move: the Transition plus who made it, when, and the reason it carried (§43: "and the rationale"). */
export interface HistoryEntry extends Transition { actor?: Actor | null; at?: string | null; rationale?: string | null }
export interface WCProps extends Host {
  record: RecordRef; state: string; transitions: readonly WTransition[]; rationaleMinLength?: number;
  history?: readonly HistoryEntry[] | null; saving?: boolean; error?: string | null;
}
export type WCAction =
  | { type: 'choose'; transition: WTransition } | { type: 'type'; text: string } | { type: 'submit' } | { type: 'cancel' }
  | { type: 'focus'; target: 'commit' | WTransition } | { type: 'blur' };
export interface WCState {
  /** The record the open panel belongs to; a panel for another record is dismissed. */
  for: string | null; chosen: WTransition | null; rationale: string; tried: boolean;
  /** The last transition activated, for the running indicator and the retry control. */
  active: string | null; focus: 'commit' | WTransition | null;
}

const DECLARED = ['loading', 'saving', 'succeeded', 'failed', 'error', 'disabled'] as const;
const DRAFT = 'ui:workflow-control:draft:<record id>';

/**
 * Exactly the transitions whose from equals the current state; every other one is absent.
 *
 * @param p - Current props.
 * @returns The reachable transitions.
 */
export const controls = (p: WCProps): WTransition[] => reachableTransitions(p.state, p.transitions);
/**
 * Whether a transition can be activated now.
 *
 * @param p - Current props.
 * @param t - The transition to check.
 * @returns True when the transition is allowed and reachable.
 */
const operable = (p: WCProps, t: WTransition): boolean =>
  !p.saving && t.allowed !== false && controls(p).some((x) => transitionKey(x) === transitionKey(t));
/**
 * The open panel, or null when it belongs to another record or none is open.
 *
 * @param s - Current state.
 * @param p - Current props.
 * @returns The chosen transition for this record, or null.
 */
export const openPanel = (s: WCState, p: WCProps): WTransition | null => (s.for === p.record.id ? s.chosen : null);
/**
 * Return the minimum rationale length.
 *
 * @param p - Current props.
 * @returns The configured minimum length, defaulting to one.
 */
const min = (p: WCProps) => p.rationaleMinLength ?? 1;
/**
 * Characters still missing before the commit control enables; 0 when it may commit.
 *
 * @param s - Current state.
 * @param p - Current props.
 * @returns The remaining character count.
 */
export const remaining = (s: WCState, p: WCProps): number => Math.max(0, min(p) - s.rationale.trim().length);
/**
 * Whether the open panel can commit its rationale.
 *
 * @param s - Current state.
 * @param p - Current props.
 * @returns True when commit is allowed.
 */
export const canCommit = (s: WCState, p: WCProps): boolean => {
  const t = openPanel(s, p);
  return t !== null && !p.saving && (!t.requiresRationale || (!isEmpty(s.rationale) && remaining(s, p) === 0));
};
/**
 * History rows, newest last.
 *
 * @param p - Current props.
 * @returns The sorted history entries.
 */
export const historyRows = (p: WCProps): HistoryEntry[] =>
  [...(p.history ?? [])].sort((a, b) => (a.at ? Date.parse(a.at) : 0) - (b.at ? Date.parse(b.at) : 0));

/**
 * Validate a stored draft against the reachable transitions.
 *
 * @param raw - The stored draft value.
 * @param p - Current props.
 * @returns The validated transition and rationale, or null.
 */
export function validateDraft(raw: unknown, p: WCProps): { chosen: WTransition; rationale: string } | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const r = raw as Record<string, unknown>;
  if (typeof r.transition !== 'string' || typeof r.rationale !== 'string') return null;
  const t = controls(p).find((x) => transitionKey(x) === r.transition && x.allowed !== false);
  return t ? { chosen: t, rationale: r.rationale } : null;
}

/**
 * Close the open panel and clear its draft.
 *
 * @param s - Current state.
 * @returns The state with no panel open.
 */
const closed = (s: WCState): WCState => ({ ...s, for: null, chosen: null, rationale: '', tried: false });

export const core: Core<WCProps, WCState, WCAction> = {
  id: 'workflow-control', contractVersion: CONTRACT_VERSION,
  messages: MESSAGES,
  init: () => ({ for: null, chosen: null, rationale: '', tried: false, active: null, focus: null }),
  reduce(s0, a, p) {
    const s = openPanel(s0, p) === null && s0.chosen !== null ? closed(s0) : s0;
    switch (a.type) {
      case 'focus': return step({ ...s, focus: a.target });
      case 'blur': return step({ ...s, focus: null });
      case 'choose': {
        const t = a.transition;
        if (!operable(p, t)) return step(s);
        if (t.requiresRationale) return step({ ...s, for: p.record.id, chosen: t, rationale: '', tried: false, focus: null });
        return step({ ...s, active: transitionKey(t) }, { name: 'onTransition', payload: t });
      }
      // Typing clears invalidity and restores the remaining-character helper.
      case 'type': return openPanel(s, p) ? step({ ...s, rationale: a.text, tried: false }) : step(s);
      case 'submit': {
        const t = openPanel(s, p);
        if (t === null) return step(s);
        if (!canCommit(s, p)) return step({ ...s, tried: true });
        return step({ ...closed(s), active: transitionKey(t) }, { name: 'onSubmit', payload: { transition: t, rationale: s.rationale } });
      }
      case 'cancel': return openPanel(s, p) ? step(closed(s), { name: 'onCancel' }) : step(s);
    }
  },
  states(_s, p) {
    const out = new Set<string>(hostStates(p, DECLARED));
    if (p.saving) out.add('saving');
    if (p.error) out.add('error');
    if (!controls(p).some((t) => t.allowed !== false)) out.add('disabled');
    return [...out];
  },
  keyboard: {
    Enter: (s) => (s.focus === 'commit' ? { type: 'submit' } : s.focus ? { type: 'choose', transition: s.focus } : null),
    Space: (s) => (s.focus && s.focus !== 'commit' ? { type: 'choose', transition: s.focus } : null),
    // Rationale field shortcut; without it Mod+Enter resolves to nothing.
    'Mod+Enter': (s, p) => (openPanel(s, p) ? { type: 'submit' } : null),
    Escape: (s, p) => (openPanel(s, p) ? { type: 'cancel' } : null),
  },
  attrs(s, p, env) {
    const st = core.states(s, p);
    const t = openPanel(s, p);
    const panelId = `${env.baseId}-panel`;
    const left = remaining(s, p);
    return {
      root: { role: 'group', 'aria-label': p.record.label, 'data-state': st.join(' ') },
      toolbar: { role: 'toolbar', 'aria-busy': p.saving ? 'true' : undefined },
      panel: t ? { role: 'dialog', id: panelId, 'aria-labelledby': `${env.baseId}-label` } : { hidden: true },
      // Real <label> bound by for/id; no aria-label duplicating the field's name.
      'field-label': t ? { id: `${env.baseId}-label` } : { hidden: true },
      // aria-required/invalid reach the textarea via required/error props, not attrs.
      field: t ? {} : { hidden: true },
      // Helper text and aria-live carry the message; hide it when a commit is refused.
      helper: t && left > 0 && !s.tried ? { id: `${env.baseId}-helper`, 'aria-live': 'polite' } : { hidden: true },
      // Commit stays a disabled control; the popover renders the trigger part.
      commit: t ? { 'aria-label': env.t('confirm'), 'aria-disabled': canCommit(s, p) ? undefined : 'true' } : { hidden: true },
      error: p.error ? { role: 'alert' } : { hidden: true },
      // No aria-label (the indicator word names it); data-for says which move runs.
      indicator: p.saving ? { 'data-for': s.active ?? undefined } : { hidden: true },
      skeleton: st.includes('loading') ? { 'aria-hidden': 'true' } : { hidden: true },
    };
  },
  persistKeys: (p) => [storageKey(DRAFT, p.record.id)],
  persist: {
    save: (s, p) => {
      const t = openPanel(s, p);
      return { [storageKey(DRAFT, p.record.id)]: t ? { transition: transitionKey(t), rationale: s.rationale } : null };
    },
    restore: (s, p, stored) => {
      const d = validateDraft(stored[storageKey(DRAFT, p.record.id)], p);
      return d ? { ...s, for: p.record.id, chosen: d.chosen, rationale: d.rationale, tried: false } : s;
    },
  },
};

/**
 * One transition control: disabled while saving or when not allowed (blockedReason in its description);
 * after an error the failed control is operable again. Its accessible name stays its own visible label --
 * never overwritten with a word the reader cannot see (§22, WCAG 2.5.3).
 *
 * @param s - Current state.
 * @param p - Current props.
 * @param t - The transition the control represents.
 * @returns The control attribute map.
 */
export function controlAttrs(s: WCState, p: WCProps, t: WTransition): Attrs {
  const key = transitionKey(t);
  if (!controls(p).some((x) => transitionKey(x) === key)) return { hidden: true };
  const blocked = t.allowed === false;
  return {
    'aria-disabled': blocked || p.saving ? 'true' : undefined,
    // Reason uses one channel only: aria-describedby, never aria-description too.
    'aria-busy': p.saving && s.active === key ? 'true' : undefined,
    'aria-haspopup': t.requiresRationale ? 'dialog' : undefined,
  };
}
