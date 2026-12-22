/**
 * Additional RecordHeader frames: unowned, unsaved, no-candidate, read-only and no-attribute states.
 */
import type { Meta, StoryObj } from '@storybook/react-vite';
import { RecordHeader } from './RecordHeader';
import { plays } from './RecordHeader.plays';
import { ASSIGNEES, ATTRIBUTES, DEADLINE, OWNER, RECORD, TRANSITIONS, UPDATED } from './RecordHeader.fixtures';

const meta = {
  title: 'Records & Process/RecordHeader',
  component: RecordHeader,
  parameters: { layout: 'padded' },
} satisfies Meta<typeof RecordHeader>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The resting frame these four vary: one attribute per declared type, one commitment, three moves. */
const BASE = {
  record: RECORD,
  state: 'pending',
  transitions: TRANSITIONS,
  owner: OWNER,
  assignees: ASSIGNEES,
  updatedAt: UPDATED,
  deadline: DEADLINE,
  attributes: ATTRIBUTES,
};

export const Assignment: Story = {
  args: { ...BASE },
  play: plays.Assignment,
};

/** Nobody holds the record: the word is the control's own label, never a caption beside a bare glyph. */
export const Unassigned: Story = {
  args: { ...BASE, owner: null },
  play: plays.Unassigned,
};

/** Unsaved changes: the word is on the screen and comes from the catalogue, not from the raw key. */
export const Unsaved: Story = {
  args: { ...BASE, dirty: true },
  play: plays.Unsaved,
};

/** Nothing to assign: no owner AND no candidate list, so the owner part reads and never opens. */
export const NoCandidates: Story = {
  args: { ...BASE, owner: null, assignees: null },
  play: plays.NoCandidates,
};

/** No transition reaches this state, so the record is read-only and the toolbar is absent. */
export const ReadOnly: Story = {
  args: { ...BASE, transitions: [] },
  play: plays.ReadOnly,
};

/** No summary attributes: the band is not drawn, and nothing else moves. */
export const NoAttributes: Story = {
  args: { ...BASE, attributes: [] },
  play: plays.NoAttributes,
};
