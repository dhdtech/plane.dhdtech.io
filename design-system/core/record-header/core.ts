/**
 * Record header core: transitions, SLA state, toolbar controls and part attributes.
 *
 * The model is `types.ts`'s, and only `types.ts`'s. This file used to declare its own `Actor`, `SlaSpec`,
 * `RecordRef`, `Transition` and `RecordAttribute` -- structurally close to the shared ones and assignable
 * from neither, so the binding that read a prop from one and handed it to a function typed by the other
 * reported five type errors that no amount of casting would actually fix. §7's other cores already take
 * the shared model (`core/approval-panel/core.ts`); this one now does too.
 */
import { CONTRACT_VERSION, step, type Attrs, type Core } from '../_kit/core';
import type { Actor, RecordAttribute, RecordRef, SlaSpec, Transition } from '../../types';

export type { Actor, RecordAttribute, RecordRef, SlaSpec, Transition };

const MESSAGES = { "unassigned": "Unassigned", "state": "State", "owner": "Owner", "deadline": "Deadline", "more": "More", "actions": "Actions", "unsaved": "Unsaved changes", "assign": "Assign to", "updated": "Updated" } as const;

/**
 * The transitions the current state can reach: exactly those whose `from` equals it.
 *
 * @param state - Current record state.
 * @param ts - Candidate transition list.
 * @returns Transitions starting from the current state.
 */
export const reachableTransitions = <T extends Transition>(state: string, ts: readonly T[]): T[] => ts.filter((t) => t.from === state);
/**
 * Build the stable key for a transition.
 *
 * @param t - Transition to key.
 * @returns Key in `from->to` form.
 */
export const transitionKey = (t: Transition): string => `${t.from}->${t.to}`;

/**
 * SlaSpec against the clock: overdue from breachedAt (dueAt when the policy names none), at-risk from atRiskAt.
 *
 * @param deadline - SLA policy for the record.
 * @param now - Current timestamp in milliseconds.
 * @returns The SLA state, or null when not breached or at risk.
 */
export function slaState(deadline: SlaSpec | null | undefined, now: number): 'overdue' | 'at-risk' | null {
  if (!deadline) return null;
  if (now >= Date.parse(deadline.breachedAt ?? deadline.dueAt)) return 'overdue';
  // `!= null`: the shared model declares these optional, so null means no threshold.
  return deadline.atRiskAt != null && now >= Date.parse(deadline.atRiskAt) ? 'at-risk' : null;
}

export interface RHProps {
  record: RecordRef; state: string; transitions?: readonly Transition[]; owner?: Actor | null; deadline?: SlaSpec | null;
  attributes?: readonly RecordAttribute[] | null; dirty?: boolean; loading?: boolean;
  /** Who the record may be assigned TO. Unset, the owner control offers only the actor already on the
   *  record -- which is a read, never an assignment, and the control says so by disabling itself. */
  assignees?: readonly Actor[] | null;
  /** When the record last changed (ISO 8601). Unset, the `timestamp` part is hidden, never invented. */
  updatedAt?: string | null;
  now: number;
}
export type ToolbarAction = { type: 'transition'; transition: Transition; confirmed?: boolean };
export type RHAction = ToolbarAction
  | { type: 'focus'; target: ToolbarAction } | { type: 'blur' }
  | { type: 'assign'; actor: Actor };
/**
 * The only state the core keeps is which move is focused. The two composed popovers own their own open
 * state, their own focus entry and return, and their own Escape -- a second copy here was a second
 * answer to the same question, and the two disagreed the moment either layer moved.
 */
export interface RHState { focus: ToolbarAction | null }

const DECLARED = ['draft', 'pending', 'approved', 'rejected', 'escalated', 'on-hold', 'resolved', 'at-risk', 'overdue', 'loading'] as const;

/**
 * Summary attributes: one with visible=false is never handed to the binding.
 *
 * @param p - Record header props.
 * @returns Visible summary attributes.
 */
export const visibleAttributes = (p: RHProps): RecordAttribute[] => (p.attributes ?? []).filter((a) => a.visible !== false);
/**
 * The toolbar's move controls; none while loading.
 *
 * @param p - Record header props.
 * @returns Reachable toolbar transitions.
 */
export const toolbarControls = (p: RHProps): Transition[] => (p.loading ? [] : reachableTransitions(p.state, p.transitions ?? []));

/**
 * The rows the owner control offers. The actor already on the record leads (it is the one a reader is
 * looking for), then every candidate, de-duplicated by id. An actor the page listed twice is offered
 * once -- the same person twice in one menu is a defect the data cannot be trusted not to carry.
 *
 * @param p - Record header props.
 * @returns De-duplicated assignment candidates.
 */
export function assignmentCandidates(p: RHProps): Actor[] {
  const out: Actor[] = [];
  for (const actor of [p.owner ?? null, ...(p.assignees ?? [])]) {
    if (actor && !out.some((a) => a.id === actor.id)) out.push(actor);
  }
  return out;
}

export const core: Core<RHProps, RHState, RHAction> = {
  id: 'record-header', contractVersion: CONTRACT_VERSION,
  messages: MESSAGES,
  init: () => ({ focus: null }),
  reduce(s, a, p) {
    switch (a.type) {
      case 'focus': return step({ ...s, focus: a.target });
      case 'blur': return step({ ...s, focus: null });
      case 'assign': return step(s, { name: 'onAssign', payload: a.actor });
      case 'transition': {
        const t = a.transition;
        const ok = toolbarControls(p).some((x) => transitionKey(x) === transitionKey(t));
        // An unsaved edit is never moved silently; the binding confirms first.
        if (!ok || (p.dirty && !a.confirmed)) return step(s);
        return step(s, { name: 'onTransition', payload: t });
      }
    }
  },
  states(_s, p) {
    const out: string[] = [];
    if ((DECLARED as readonly string[]).includes(p.state)) out.push(p.state);
    const sla = slaState(p.deadline, p.now);
    if (sla) out.push(sla);
    if (p.loading) out.push('loading');
    return out;
  },
  keyboard: {
    Enter: (s) => s.focus,
    Space: (s) => s.focus,
  },
  attrs(s, p, env) {
    const st = core.states(s, p);
    const sla = slaState(p.deadline, p.now);
    const summaryId = `${env.baseId}-summary`;
    // Loading hides every non-summary part from assistive tech.
    const quiet = p.loading ? { 'aria-hidden': 'true' } : {};
    const busy = p.loading ? { 'aria-busy': 'true' } : {};
    return {
      root: { role: 'region', 'aria-labelledby': summaryId, 'data-state': st.join(' '), 'data-record': p.record.id, ...busy },
      summary: { id: summaryId, ...busy },
      // `role="status"` only when there is a reading; no label on a role-less span.
      state: p.loading ? { ...quiet } : { role: 'status', 'aria-label': env.t('state'), 'data-state': p.state },
      // Actor wraps the popover trigger, so it carries no role, name or aria attrs.
      actor: { ...quiet },
      unassigned: p.loading ? { ...quiet } : (p.owner ? { hidden: true } : {}),
      // `role="timer"` makes the part's name legal on `<time>` even while loading.
      timestamp: p.loading ? { ...quiet }
        : p.updatedAt ? { dateTime: p.updatedAt } : { hidden: true },
      deadline: p.loading ? { ...quiet }
        : p.deadline
          ? { role: 'timer', 'aria-label': env.t('deadline'), dateTime: p.deadline.breachedAt ?? p.deadline.dueAt, 'data-state': sla ?? undefined }
          : { hidden: true },
      indicator: p.dirty && !p.loading ? { 'data-state': 'dirty' } : { hidden: true },
      // `group`, not `toolbar`: keyboard is Tab-based, not arrow-key navigation.
      toolbar: p.loading || toolbarControls(p).length === 0 ? { hidden: true } : { role: 'group', 'aria-label': env.t('actions') },
      skeleton: p.loading ? { 'aria-hidden': 'true' } : { hidden: true },
    };
  },
  persistKeys: () => [],
};

/**
 * One move control: enabled exactly when its transition is reachable from the current state.
 *
 * @param p - Record header props.
 * @param t - Transition the control represents.
 * @returns Attribute map for the control.
 */
export const controlAttrs = (p: RHProps, t: Transition): Attrs =>
  toolbarControls(p).some((x) => transitionKey(x) === transitionKey(t)) ? { 'data-to': t.to } : { hidden: true };
