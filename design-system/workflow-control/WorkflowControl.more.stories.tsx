/**
 * Extra WorkflowControl stories for open-panel states and refused moves.
 * Each open-panel frame uses its own record id so drafts never collide.
 */
import type { Meta, StoryObj } from '@storybook/react-vite';
import { WorkflowControl } from './WorkflowControl';
import { plays } from './WorkflowControl.plays';
import { HISTORY, RECORD, TRANSITIONS } from './WorkflowControl.fixtures';

const meta = {
  title: 'Records & Process/WorkflowControl',
  component: WorkflowControl,
  parameters: { layout: 'padded' },
} satisfies Meta<typeof WorkflowControl>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * Build the resting frame the extra stories vary.
 *
 * @param id - Record id carried by the frame.
 * @returns Props for a pending record with a rationale floor.
 */
const frame = (id: string) => ({
  record: { ...RECORD, id, label: RECORD.label },
  state: 'pending',
  transitions: TRANSITIONS,
  rationaleMinLength: 4,
  history: [],
  error: null,
});

/** Under the floor: the panel is open, the commit stays disabled and the helper counts what is missing. */
export const RationaleGate: Story = {
  args: { ...frame('WF-2202') },
  play: plays.RationaleGate,
};

/** Over the floor: the entry is accepted and the commit answers. */
export const RationaleMet: Story = {
  args: { ...frame('WF-2203') },
  play: plays.RationaleMet,
};

/** A refused commit under the floor: the field says so and is marked invalid, and nothing leaves. */
export const RationaleRefused: Story = {
  args: { ...frame('WF-2204') },
  play: plays.RationaleRefused,
};

/** The open panel in the opposite writing direction: the same frame, mirrored, never re-laid out. */
export const RationaleGateRtl: Story = {
  args: { ...frame('WF-2205') },
  globals: { direction: 'rtl' },
  play: plays.RationaleGate,
};

/** The open panel on the dark theme: the declared pairs are re-read against the dark surfaces. */
export const RationaleGateDark: Story = {
  args: { ...frame('WF-2206') },
  globals: { theme: 'Dark' },
  play: plays.RationaleGate,
};

/** The audit with its reason: every row carries the actor, the instant, the move, the mark and the why. */
export const HistoryWithRationale: Story = {
  args: { ...frame('WF-2207'), status: ['succeeded'], history: HISTORY },
  play: plays.HistoryWithRationale,
};

/** A refused server move below the toolbar, with the move operable again so nothing is re-typed. */
export const RetryAfterFailure: Story = {
  args: { ...frame('WF-2201'), error: 'The workflow engine refused the move: the record was reassigned mid-flight.' },
  play: plays.RetryAfterFailure,
};

/** §43's phone tree -- one inline control and the rest behind the 44x44 overflow trigger. The component's
 *  `ds.touch` parameters declare 320/375/390 as test widths, and no generated frame renders the folded
 *  tree; this frame holds it. The play reads the frame it is handed and asserts it only below md. */
export const PhoneFold: Story = {
  args: { ...frame('WF-2208') },
  play: plays.PhoneFold,
};
