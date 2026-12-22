/** Story data for AgentTrace: live, done and edge-case run frames for the generated stories. */
const NOW = Date.now();
/**
 * Format a timestamp in milliseconds as an ISO string.
 *
 * @param ms - Milliseconds since the epoch.
 * @returns The ISO-8601 timestamp.
 */
const iso = (ms: number): string => new Date(ms).toISOString();

type Step = {
  id: string; parentId: string | null; label: string; state: 'queued' | 'running' | 'succeeded' | 'failed' | 'disabled';
  startedAt: string | null; endedAt: string | null; lastOutputAt: string | null;
  toolCall: { name: string; args: Record<string, unknown>; result: string | null; durationMs: number | null } | null;
  output: string; children: Step[];
};

/**
 * Build one trace step with default timing and optional overrides.
 *
 * @param id - The step id.
 * @param label - The step label.
 * @param state - The step state.
 * @param extra - Optional partial overrides.
 * @returns The trace step.
 */
const step = (id: string, label: string, state: Step['state'], extra: Partial<Step> = {}): Step => ({
  id, parentId: null, label, state,
  startedAt: iso(NOW - 4000), endedAt: state === 'succeeded' ? iso(NOW - 3000) : null,
  lastOutputAt: iso(NOW - 1000), toolCall: null, output: '', children: [], ...extra,
});

/**
 * One live run: a tool call in flight, a finished call beside it, a queued step and a nested child.
 *
 * @param id - The step id.
 * @returns The live step.
 */
const live = (id: string): Step => step(id, 'Draft the sprint status update', 'running', {
  toolCall: { name: 'search_work_items', args: { q: 'open work items' }, result: null, durationMs: null },
  output: 'Reading 14 work items…\n', children: [step('plan-child', 'Read work item PLANE-4821', 'succeeded', { parentId: 'plan' })],
});

/**
 * Return the steps for a live run.
 *
 * @returns The live run steps.
 */
const liveSteps = (): Step[] => [
  live('plan'),
  step('fetch', 'Fetch the work item history', 'succeeded', {
    toolCall: { name: 'fetch_work_item', args: { id: 'PLANE-4821' }, result: 'ok', durationMs: 812 },
  }),
  step('summarise', 'Summarise the blockers', 'queued'),
];

/**
 * Return the steps for a completed run.
 *
 * @returns The completed run steps.
 */
const doneSteps = (): Step[] => [
  step('fetch', 'Fetch the work item history', 'succeeded'),
  step('summarise', 'Summarise the blockers', 'succeeded'),
];

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: { id: 'trace-default', steps: liveSteps(), runState: 'running', now: NOW },
  // The run state and the step states are data; a frame is one of them, never a colour.
  'queued': { id: 'trace-queued', runState: 'queued', now: NOW, steps: [step('a', 'Await the backlog sync', 'queued'), step('b', 'Await the cycle rollup', 'queued')] },
  'running': { id: 'trace-running', runState: 'running', now: NOW, steps: liveSteps() },
  'succeeded': { id: 'trace-succeeded', runState: 'succeeded', now: NOW, steps: doneSteps() },
  'failed': { id: 'trace-failed', runState: 'failed', now: NOW, steps: [step('fetch', 'Fetch the work item history', 'succeeded'), step('summarise', 'Summarise the blockers', 'failed', { output: 'upstream 502' })] },
  // `disabled` is the step state a skipped step carries; the run is still live.
  'disabled': { id: 'trace-disabled', runState: 'running', now: NOW, steps: [step('a', 'Skipped by the operator', 'disabled'), live('plan')] },
  // Past staleAfterMs with no output: the ring stops and the word becomes elapsed.
  'stale': { id: 'trace-stale', runState: 'running', now: NOW + 60_000, steps: [live('plan')] },
  'on-hold': { id: 'trace-onhold', runState: 'on-hold', now: NOW, steps: liveSteps() },
  // Three prop-declared frames: skeleton, failure region and empty, in .more.stories.
  'loading': { id: 'trace-loading', runState: 'queued', now: NOW, loading: true, steps: [] },
  'error': { id: 'trace-error', runState: 'failed', now: NOW, error: 'upstream 502', steps: [] },
  'empty': { id: 'trace-empty', runState: 'queued', now: NOW, steps: [] },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {
  // Cancel exists while the run can honour it, and is removed once it cannot.
  cancel: { with: { id: 'trace-cancel-with', runState: 'running' }, without: { id: 'trace-cancel-without', runState: 'on-hold' } },
};

export const countriesArgs: Record<string, Record<string, unknown>> = {};

export const stressArgs: Record<string, Record<string, unknown>> = {
  'long-text': { id: 'trace-long', runState: 'running', now: NOW, steps: [step('long', 'Reconcile every open incident against the incident register and the on-call rota for the quarter, then write the differences to the audit log', 'running')] },
  emoji: { id: 'trace-emoji', runState: 'running', now: NOW, steps: [step('emoji', '🚀 Launch the migration', 'running')] },
  diacritics: { id: 'trace-diacritics', runState: 'running', now: NOW, steps: [step('dia', 'Verificar a configuração — ação', 'running')] },
  rtl: { id: 'trace-rtl', runState: 'running', now: NOW, steps: [step('rtl', 'تحقق من الإعداد', 'running')] },
};
