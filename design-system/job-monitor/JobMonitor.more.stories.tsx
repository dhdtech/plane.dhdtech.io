/**
 * Frames the generated JobMonitor stories cannot carry; same title, no autodocs tag.
 * Covers the label-less monitor, every run state, queue positions, unknown progress,
 * out-of-order steps and re-skinned tokens.
 */
import type { CSSProperties } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { JobMonitor } from './JobMonitor';
import { writeKey } from '../core/_kit/use-store';
import type { JobRun, JobStep } from '../types';

const NOW = Date.now();
/**
 * Format a millisecond instant as an ISO string.
 *
 * @param ms - Milliseconds since the epoch.
 * @returns The ISO-8601 timestamp.
 */
const iso = (ms: number): string => new Date(ms).toISOString();

/**
 * Build one job step.
 *
 * @param id - The step id.
 * @param index - The step's order index.
 * @param name - The step name.
 * @param status - The step status.
 * @param extra - Optional overrides merged onto the step.
 * @returns The job step.
 */
const step = (id: string, index: number, name: string, status: JobStep['status'], extra: Partial<JobStep> = {}): JobStep =>
  ({ id, index, name, status, error: null, retryable: status === 'failed', ...extra });

/**
 * Build one job run.
 *
 * @param id - The run id.
 * @param label - The run label.
 * @param status - The run status.
 * @param steps - The run's steps.
 * @param extra - Optional overrides merged onto the run.
 * @returns The job run.
 */
const run = (id: string, label: string, status: JobRun['status'], steps: JobStep[], extra: Partial<JobRun> = {}): JobRun => ({
  id, label, status, startedAt: iso(NOW - 120_000), finishedAt: null, progress: null, steps,
  cancelable: true, retryable: true, queuePosition: null, ...extra,
});

/** The whole run vocabulary in one frame, in the order a reader meets it. `on-hold` is `paused`'s frame, so
 *  it is not here: a paused monitor holds every non-terminal run at once, and the generated OnHold story is
 *  where that frame lives. */
const ALL_STATES: JobRun[] = [
  run('a-q', 'Aggregate the ledger', 'queued', [step('a1', 0, 'Aggregate the ledger', 'queued')], { retryable: false, queuePosition: 1 }),
  run('a-r', 'Nightly reconciliation', 'running', [step('a2', 0, 'Extract the source rows', 'succeeded'), step('a3', 1, 'Transform and validate', 'running')], { progress: 0.62 }),
  run('a-s', 'Invoice export', 'succeeded', [step('a4', 0, 'Load into the warehouse', 'succeeded')], { progress: 1, finishedAt: iso(NOW - 90_000), cancelable: false, retryable: false }),
  run('a-f', 'Ledger close', 'failed', [step('a5', 0, 'Post the journal', 'failed')], { cancelable: false }),
  run('a-p', 'Quarterly roll-up', 'partial', [step('a6', 0, 'Extract the source rows', 'succeeded'), step('a7', 1, 'Transform and validate', 'failed'), step('a8', 2, 'Load into the warehouse', 'failed')], { finishedAt: iso(NOW - 30_000), cancelable: false }),
];

/** The page seeds `ui:job:seen:<monitor id>` before the first paint; the monitor marks that run on mount.
 *  It writes through the library's own store, because the store JSON-encodes and a raw `setItem` would be
 *  read back as nothing at all. */
writeKey('ui:job:seen:job-resumed', 'r2');

/** No-op handler for stories that do not observe callbacks. */
const noop = (): void => {};

const meta = {
  title: 'Records & Process/JobMonitor',
  component: JobMonitor,
  parameters: { layout: 'padded' },
} satisfies Meta<typeof JobMonitor>;

export default meta;
type Story = StoryObj<typeof meta>;

/** No `label`: the `monitor` message names the region and the header, and both stay put while runs move. */
export const NoLabel: Story = {
  args: { id: 'job-nolabel', runs: ALL_STATES, updatedAt: NOW - 4_000, onCancel: noop, onRetry: noop },
};

/** Every run state in one list: the words, the tones, the composed summary, and the withheld progress cell. */
export const AllStates: Story = {
  args: { id: 'job-allstates', label: 'Pipeline monitor', runs: ALL_STATES, updatedAt: NOW - 4_000, onCancel: noop, onRetry: noop },
};

/** Queue position is data the page hands over, not the run's index: three positioned, one not queued at all. */
export const QueuePositions: Story = {
  args: {
    id: 'job-queuepos',
    label: 'Dispatch queue',
    updatedAt: NOW - 4_000,
    onCancel: noop,
    onRetry: noop,
    runs: [
      run('q1', 'Dispatch A', 'queued', [step('q1s', 0, 'Reserve a slot', 'queued')], { cancelable: false, queuePosition: 1 }),
      run('q2', 'Dispatch B', 'queued', [step('q2s', 0, 'Reserve a slot', 'queued')], { cancelable: false, queuePosition: 2 }),
      run('q3', 'Dispatch C', 'queued', [step('q3s', 0, 'Reserve a slot', 'queued')], { cancelable: false, queuePosition: 3 }),
      run('q4', 'Dispatch D', 'running', [step('q4s', 0, 'Move the parcel', 'running')], { queuePosition: null, progress: 0.25 }),
    ],
  },
};

/** A run with no measurable progress: an indeterminate bar, no percentage, and no invented number. */
export const Indeterminate: Story = {
  args: {
    id: 'job-indeterminate',
    label: 'Long-running import',
    updatedAt: NOW - 4_000,
    onCancel: noop,
    onRetry: noop,
    runs: [run('i1', 'Import the archive', 'running', [step('i1s', 0, 'Reading the source', 'running')], { progress: null })],
  },
};

/** The steps arrive out of their own order, and the list follows each step's own `index`. */
export const StepOrder: Story = {
  args: {
    id: 'job-steporder',
    label: 'Out-of-order steps',
    updatedAt: NOW - 4_000,
    onCancel: noop,
    onRetry: noop,
    runs: [
      run('o1', 'Invoice export', 'partial', [
        step('third', 2, 'Load into the warehouse', 'failed', { error: 'upstream 502 from the ledger' }),
        step('first', 0, 'Extract the source rows', 'succeeded'),
        step('second', 1, 'Transform and validate', 'succeeded'),
      ], { cancelable: false }),
    ],
  },
};

/** The same list under overridden tokens: two state tones replaced and nothing else touched. The tones come
 *  from the token layer, so a project restyles a state without a line of component code. A replacement is
 *  another declared tone's variable, never a literal: `var()` resolves per theme, so both themes keep their
 *  contrast pair. Measured against a literal first -- `#b5179e` read 2.95:1 and `#0b7285` 3.1:1 on the raised
 *  dark surface (#1a1732), under the 4.5:1 axe floor. */
export const ReSkinned: Story = {
  render: (args) => (
    <div style={{ '--color-state-running': 'var(--color-state-escalated)', '--color-state-partial': 'var(--color-state-approved)' } as CSSProperties}>
      <JobMonitor {...args} />
    </div>
  ),
  args: { id: 'job-reskinned', label: 'Re-skinned pipeline', runs: ALL_STATES, updatedAt: NOW - 4_000, onCancel: noop, onRetry: noop },
};

/** The stored pointer names a run, and the monitor marks that run rather than the list's tail. */
export const Resumed: Story = {
  args: {
    id: 'job-resumed',
    label: 'Pipeline monitor',
    updatedAt: NOW - 4_000,
    onCancel: noop,
    onRetry: noop,
    runs: [
      run('r1', 'Aggregate the ledger', 'queued', [step('r1s', 0, 'Aggregate the ledger', 'queued')], { cancelable: false }),
      run('r2', 'Nightly reconciliation', 'running', [step('r2s', 0, 'Transform and validate', 'running')], { progress: 0.4 }),
    ],
  },
};
