/** Story data for JobMonitor read by the generated stories. */
import type { JobRun, JobStep } from '../types';

const NOW = Date.now();
/** Converts milliseconds to an ISO timestamp. @param ms - epoch milliseconds. @returns ISO string. */
const iso = (ms: number): string => new Date(ms).toISOString();

/**
 * Builds a job step.
 *
 * @param id - step id.
 * @param index - step index.
 * @param name - step label.
 * @param status - step status.
 * @param extra - optional overrides.
 * @returns the job step.
 */
const step = (id: string, index: number, name: string, status: JobStep['status'], extra: Partial<JobStep> = {}): JobStep =>
  ({ id, index, name, status, error: null, retryable: status === 'failed', ...extra });

/**
 * Builds a job run.
 *
 * @param id - run id.
 * @param label - run label.
 * @param status - run status.
 * @param steps - ordered steps.
 * @param extra - optional overrides.
 * @returns the job run.
 */
const run = (id: string, label: string, status: JobRun['status'], steps: JobStep[], extra: Partial<JobRun> = {}): JobRun => ({
  id, label, status, startedAt: iso(NOW - 120_000), finishedAt: null, progress: null, steps,
  cancelable: true, retryable: true, queuePosition: null, ...extra,
});

/** Returns three sample steps. @returns three steps in mixed states. */
const threeSteps = (): JobStep[] => [
  step('extract', 0, 'Fetch issues from source', 'succeeded'),
  step('transform', 1, 'Map states and priorities', 'running'),
  step('load', 2, 'Create work items in Plane', 'queued'),
];

/**
 * One live run, one queued behind it and holding a stated queue position, and one that failed without leaving a message.
 *
 * @returns the mixed run list.
 */
const mixed = (): JobRun[] => [
  run('run-live', 'Import Jira backlog', 'running', threeSteps(), { progress: 0.42 }),
  run('run-queued', 'Cycle 12 roll-up', 'queued', [step('aggregate', 0, 'Aggregate cycle progress', 'queued')], { cancelable: true, retryable: false, queuePosition: 1 }),
  run('run-failed', 'Work item export', 'failed', [step('extract', 0, 'Fetch issues from source', 'succeeded'), step('load', 1, 'Create work items in Plane', 'failed')]),
];

/** The two events the monitor owns, recorded so a play can assert what the controls actually emit. */
export const calls: { cancel: string[]; retry: Array<Array<string>> } = { cancel: [], retry: [] };
/** Clears the recorded call lists. @returns void. */
export const resetCalls = (): void => { calls.cancel = []; calls.retry = []; };
/** Records a cancel call. @param runId - the cancelled run id. */
export const onCancel = (runId: string): void => { calls.cancel.push(runId); };
/** Records a retry call. @param stepIds - the retried step ids. */
export const onRetry = (stepIds: Array<string>): void => { calls.retry.push(stepIds); };

export const stateArgs: Record<string, Record<string, unknown>> = {
  // `label` and `updatedAt` are shared monitor facts; run labels stay out.
  default: { id: 'job-default', label: 'Backlog import monitor', updatedAt: NOW - 5_000, runs: mixed(), onCancel, onRetry },

  'queued': { id: 'job-queued', onCancel, onRetry, runs: [run('q1', 'Cycle 12 roll-up', 'queued', [step('a', 0, 'Aggregate cycle progress', 'queued')], { retryable: false, queuePosition: 3 })] },
  'running': { id: 'job-running', onCancel, onRetry, runs: [run('r1', 'Import Jira backlog', 'running', threeSteps(), { progress: 0.42 })] },
  // A failure the source did not explain: the row names the failed step.
  'failed': { id: 'job-failed', onCancel, onRetry, runs: [run('f1', 'Work item export', 'failed', [step('e', 0, 'Fetch issues from source', 'succeeded'), step('l', 1, 'Create work items in Plane', 'failed')])] },
  'succeeded': { id: 'job-succeeded', onCancel, onRetry, runs: [run('s1', 'Import Jira backlog', 'succeeded', [step('e', 0, 'Fetch issues from source', 'succeeded'), step('l', 1, 'Create work items in Plane', 'succeeded')], { progress: 1, finishedAt: iso(NOW - 60_000), cancelable: false, retryable: false })] },
  'partial': { id: 'job-partial', onCancel, onRetry, runs: [run('p1', 'Work item export', 'partial', [step('e', 0, 'Fetch issues from source', 'succeeded'), step('t', 1, 'Map states and priorities', 'failed'), step('l', 2, 'Create work items in Plane', 'failed')], { finishedAt: iso(NOW - 30_000) })] },
  // Polling is paused: every non-terminal run freezes and reads On hold.
  'on-hold': { id: 'job-onhold', paused: true, onCancel, onRetry, runs: [run('h1', 'Import Jira backlog', 'running', threeSteps(), { progress: 0.42 })] },
  // `paused` produces on-hold, a state of the monitor, not of a run.
  'paused': { id: 'job-paused', paused: true, onCancel, onRetry, runs: [run('z1', 'Import Jira backlog', 'running', threeSteps(), { progress: 0.42 })] },
  // `collapsed` and `expanded` are gestures: the play presses the disclosure.
  'collapsed': { id: 'job-collapsed', runs: mixed(), onCancel, onRetry },
  'expanded': { id: 'job-expanded', runs: mixed(), onCancel, onRetry },
  // A poll is armed with no reply yet; the skeleton stands at item height.
  'loading': { id: 'job-loading', runs: [], pollInterval: 2000 },
  // The run failed and said why: the message is on the step.
  'error': { id: 'job-error', onCancel, onRetry, runs: [run('x1', 'Work item export', 'failed', [step('l', 0, 'Create work items in Plane', 'failed', { error: 'upstream 502 from the import service' })], { progress: 0.5 })] },
  'empty': { id: 'job-empty', runs: [] },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};

export const countriesArgs: Record<string, Record<string, unknown>> = {};

export const stressArgs: Record<string, Record<string, unknown>> = {};
