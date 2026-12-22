/** Core logic for the agent-trace component: steps, selection, state and keyboard. */
import { CONTRACT_VERSION, step, storageKey, type Core, type Env, type PartAttrs } from '../_kit/core';

const MESSAGES = {"queued": "Queued", "running": "Running", "succeeded": "Succeeded", "done": "Done", "failed": "Failed", "onHold": "On hold", "skipped": "Skipped", "noOutputSince": "No output since {time}", "cancel": "Cancel", "skip": "Skip", "empty": "No steps yet", "error": "The stream stopped.", "retry": "Retry"} as const;

export type StepState = 'queued' | 'running' | 'succeeded' | 'failed' | 'disabled';
export type RunState = 'queued' | 'running' | 'succeeded' | 'failed' | 'on-hold';
/** types.AgentStep (toolCall stays opaque to the core). */
export interface AgentStep {
  id: string; parentId?: string | null; label: string; state: StepState;
  startedAt?: string | null; endedAt?: string | null; lastOutputAt?: string | null; toolCall?: unknown; output?: string;
  children?: readonly AgentStep[];
}
export interface ATProps {
  id: string; steps: readonly AgentStep[]; runState?: RunState; autoScroll?: boolean; staleAfterMs?: number; selectedStepId?: string | null;
  /** The binding's clock (ms), for the stale check. */
  now: number;
  loading?: boolean; error?: string | null;
  /** HH:MM in the reader's locale and time zone, from the binding; UTC HH:MM when absent. */
  formatTime?: (ms: number) => string;
  /** The binding reports `prefers-reduced-motion: reduce`; tail-following is disabled while it is set. */
  reducedMotion?: boolean;
}
export interface ATState {
  /** Steps whose body-text is expanded. */
  expanded: readonly string[];
  focus: string | null;
  /** Running steps the reader scrolled away from the tail of: tail-following is pinned for them. */
  pinned: readonly string[];
}
export type ATAction =
  | { type: 'focus'; id: string } | { type: 'move'; by: 1 | -1 } | { type: 'toggle'; id: string }
  | { type: 'expand'; id: string } | { type: 'collapse'; id: string } | { type: 'into' } | { type: 'out' }
  | { type: 'scrolled'; id: string; atTail: boolean } | { type: 'cancel' } | { type: 'skip'; id: string }
  | { type: 'retry' };

const LABEL: Readonly<Record<StepState, string>> = { queued: 'queued', running: 'running', succeeded: 'done', failed: 'failed', disabled: 'skipped' };

/** Depth-first rows of the whole tree (every child renders, to any depth), with each row's parent.
 *
 * @param steps - Step tree to flatten.
 * @param depth - Depth of the current level.
 * @param parent - Parent id of the current level.
 * @returns Flattened rows with id, depth and parent.
 */
export function flatten(steps: readonly AgentStep[], depth = 0, parent: string | null = null): { id: string; depth: number; parent: string | null }[] {
  return steps.flatMap((s) => [{ id: s.id, depth, parent }, ...(s.children ? flatten(s.children, depth + 1, s.id) : [])]);
}
/** Reports whether a running run has exceeded its stale threshold.
 *
 * @param runState - Current run state.
 * @param lastUpdateMs - Timestamp of the last update.
 * @param now - Current timestamp.
 * @param staleAfterMs - Stale threshold in milliseconds.
 * @returns True when the run is stale.
 */
export const isStale = (runState: string, lastUpdateMs: number, now: number, staleAfterMs: number) => runState === 'running' && now - lastUpdateMs > staleAfterMs;

/** Flattens a step tree to all of its steps.
 *
 * @param steps - Step tree to walk.
 * @returns Every step in the tree.
 */
const all = (steps: readonly AgentStep[]): AgentStep[] => steps.flatMap((s) => [s, ...all(s.children ?? [])]);
/** Finds a step by id in the flattened tree.
 *
 * @param p - Component props holding the step tree.
 * @param id - Step id to find.
 * @returns The matching step, or undefined.
 */
const find = (p: ATProps, id: string) => all(p.steps).find((s) => s.id === id);
/** Returns the step's last update timestamp.
 *
 * @param s - Step to inspect.
 * @returns Timestamp in milliseconds.
 */
const lastUpdate = (s: AgentStep) => Date.parse(s.lastOutputAt ?? s.startedAt ?? '');
/** A running step with no output for staleAfterMs.
 *
 * @param p - Component props.
 * @param s - Step to check.
 * @returns True when the step is stale.
 */
export const stepStale = (p: ATProps, s: AgentStep) => {
  const t = lastUpdate(s);
  return Number.isFinite(t) && isStale(s.state, t, p.now, p.staleAfterMs ?? 15000);
};
/** Keep only ids present in `steps`; anything else in storage means nothing is expanded.
 *
 * @param raw - Stored expanded value.
 * @param steps - Current step tree.
 * @returns Valid expanded step ids.
 */
export function validateExpanded(raw: unknown, steps: readonly AgentStep[]): string[] {
  if (!Array.isArray(raw) || !raw.every((x) => typeof x === 'string')) return [];
  const ids = new Set(all(steps).map((s) => s.id));
  return (raw as string[]).filter((x) => ids.has(x));
}
/** A body is open for the selected step alone when one is selected, else for the expanded set.
 *
 * @param s - Current state.
 * @param p - Component props.
 * @param id - Step id to check.
 * @returns True when the step body is open.
 */
export const bodyOpen = (s: ATState, p: ATProps, id: string) => (p.selectedStepId ? id === p.selectedStepId : s.expanded.includes(id));
/** Tail-following for a running step: on under autoScroll unless the reader scrolled up from the tail.
 *
 * @param s - Current state.
 * @param p - Component props.
 * @param id - Step id to check.
 * @returns True when tail-following applies.
 */
export const following = (s: ATState, p: ATProps, id: string) => (p.autoScroll ?? true) && !(p.reducedMotion ?? false) && find(p, id)?.state === 'running' && !s.pinned.includes(id);
/** Reports whether the run can still be cancelled.
 *
 * @param p - Component props.
 * @returns True while the run is queued or running.
 */
const cancellable = (p: ATProps) => (p.runState ?? 'queued') === 'running' || (p.runState ?? 'queued') === 'queued';

/** Adds or removes a step id from the expanded set.
 *
 * @param s - Current state.
 * @param id - Step id to toggle.
 * @param open - Target open state.
 * @returns Updated state, or the same state when unchanged.
 */
function toggle(s: ATState, id: string, open: boolean): ATState {
  const has = s.expanded.includes(id);
  if (has === open) return s;
  return { ...s, expanded: open ? [...s.expanded, id] : s.expanded.filter((x) => x !== id) };
}
/** Opens or closes a step body, emitting a toggle event when it changes.
 *
 * @param s - Current state.
 * @param p - Component props.
 * @param id - Step id to update.
 * @param open - Target open state.
 * @returns Updated state.
 */
function setOpen(s: ATState, p: ATProps, id: string, open: boolean) {
  if (!find(p, id) || bodyOpen(s, p, id) === open) return step(s);
  return step({ ...toggle(s, id, open), focus: id }, { name: 'onStepToggle', payload: id });
}
/** Moves focus to the previous or next sibling row.
 *
 * @param s - Current state.
 * @param p - Component props.
 * @param by - Direction step.
 * @returns Updated state.
 */
function moveSibling(s: ATState, p: ATProps, by: 1 | -1): ATState {
  const rows = flatten(p.steps);
  const me = rows.find((r) => r.id === s.focus);
  if (!me) return rows[0] ? { ...s, focus: rows[0].id } : s;
  const sibs = rows.filter((r) => r.parent === me.parent);
  const next = sibs[sibs.findIndex((r) => r.id === me.id) + by];
  return next ? { ...s, focus: next.id } : s;
}

/** Parts of one step. `skip` exists only while the step is queued and the run can still honour it.
 *
 * @param s - Current state.
 * @param p - Component props.
 * @param env - Message environment.
 * @param id - Step id.
 * @returns Part attributes for the step.
 */
export function stepAttrs(s: ATState, p: ATProps, env: Env, id: string): PartAttrs {
  const st = find(p, id);
  if (!st) return {};
  const stale = stepStale(p, st);
  const t = lastUpdate(st);
  const time = !stale ? '' : p.formatTime ? p.formatTime(t) : new Date(t).toISOString().slice(11, 16);
  const open = bodyOpen(s, p, id);
  return {
    step: { 'data-state': stale ? 'stale' : st.state, tabIndex: s.focus === id ? '0' : '-1', 'aria-expanded': open ? 'true' : 'false', 'aria-label': st.label },
    indicator: { 'aria-hidden': 'true', 'data-state': stale ? 'stale' : st.state },
    badge: { 'aria-label': stale ? env.t('noOutputSince', { time }) : env.t(LABEL[st.state]) },
    'body-text': { hidden: open ? undefined : true, 'data-follow': following(s, p, id) ? 'true' : 'false' },
    ...(st.state === 'queued' && cancellable(p) ? { skip: { 'aria-label': env.t('skip') } } : {}),
  };
}

export const core: Core<ATProps, ATState, ATAction> = {
  id: 'agent-trace', contractVersion: CONTRACT_VERSION,
  messages: MESSAGES,
  init: (p) => ({ expanded: all(p.steps).filter((x) => x.state === 'running').map((x) => x.id), focus: all(p.steps).find((x) => x.state === 'running')?.id ?? all(p.steps)[0]?.id ?? null, pinned: [] }),
  reduce(s, a, p) {
    switch (a.type) {
      case 'focus': return step({ ...s, focus: a.id });
      case 'move': return step(moveSibling(s, p, a.by));
      case 'toggle': return setOpen(s, p, a.id, !bodyOpen(s, p, a.id));
      case 'expand': return setOpen(s, p, a.id, true);
      case 'collapse': return setOpen(s, p, a.id, false);
      case 'into': {
        const st = s.focus ? find(p, s.focus) : undefined;
        if (!st) return step(s);
        if (!bodyOpen(s, p, st.id)) return setOpen(s, p, st.id, true);
        return st.children?.[0] ? step({ ...s, focus: st.children[0].id }) : step(s);
      }
      case 'out': {
        const row = flatten(p.steps).find((r) => r.id === s.focus);
        if (!row) return step(s);
        if (bodyOpen(s, p, row.id)) return setOpen(s, p, row.id, false);
        return row.parent ? step({ ...s, focus: row.parent }) : step(s);
      }
      case 'scrolled': {
        if (!(p.autoScroll ?? true)) return step(s);
        const pinned = a.atTail ? s.pinned.filter((x) => x !== a.id) : s.pinned.includes(a.id) ? s.pinned : [...s.pinned, a.id];
        return step({ ...s, pinned });
      }
      case 'cancel': return cancellable(p) ? step(s, { name: 'onCancel', payload: null }) : step(s);
      case 'skip': return find(p, a.id)?.state === 'queued' && cancellable(p) ? step(s, { name: 'onSkip', payload: a.id }) : step(s);
      case 'retry': return step(s, { name: 'onRetry' });
    }
  },
  states(s, p) {
    const out = new Set<string>([p.runState ?? 'queued']);
    for (const st of all(p.steps)) out.add(stepStale(p, st) ? 'stale' : st.state);
    return [...out];
  },
  keyboard: {
    ArrowDown: () => ({ type: 'move', by: 1 }),
    ArrowUp: () => ({ type: 'move', by: -1 }),
    ArrowRight: (s) => (s.focus ? { type: 'into' } : null),
    ArrowLeft: (s) => (s.focus ? { type: 'out' } : null),
    Enter: (s) => (s.focus ? { type: 'toggle', id: s.focus } : null),
    Space: (s) => (s.focus ? { type: 'toggle', id: s.focus } : null),
  },
  attrs(s, p, env) {
    const st = core.states(s, p);
    const none = p.steps.length === 0;
    return {
      root: { 'data-state': st.join(' '), 'aria-busy': p.loading ? 'true' : undefined },
      toolbar: {},
      // Cancel is removed once the run is no longer cancellable; steps stay.
      ...(cancellable(p) ? { cancel: { 'aria-label': env.t('cancel') } } : {}),
      ...(p.loading ? { skeleton: { 'aria-hidden': 'true' } } : {}),
      ...(none && !p.loading && !p.error ? { empty: { 'aria-label': env.t('empty') } } : {}),
      ...(p.error ? { error: { role: 'alert', 'aria-label': env.t('error') }, retry: { 'aria-label': env.t('retry') } } : {}),
    };
  },
  persistKeys: (p) => [storageKey('ui:agent-trace:expanded:<trace id>', p.id)],
  persist: {
    save: (s, p) => ({ [core.persistKeys(p)[0]!]: s.expanded }),
    restore: (s, p, stored) => ({ ...s, expanded: validateExpanded(stored[core.persistKeys(p)[0]!], p.steps) }),
  },
};
