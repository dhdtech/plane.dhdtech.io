/**
 * SlaIndicator frames the generated stories cannot carry: the record a
 * commitment belongs to, a policy naming no threshold, and a multi-day
 * commitment. Same title as the generated file, no autodocs tag, one shared
 * play each.
 */
import type { Meta, StoryObj } from '@storybook/react-vite';
import { SlaIndicator } from './SlaIndicator';
import { plays } from './SlaIndicator.plays';
import { LONG, LONG_NOW, NO_THRESHOLD, NOW, RECORD, SPEC, UNREADABLE } from './SlaIndicator.fixtures';

const meta = {
  title: 'Records & Process/SlaIndicator',
  component: SlaIndicator,
  parameters: { layout: 'centered' },
} satisfies Meta<typeof SlaIndicator>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The record a commitment belongs to. What makes §51's ≥ 44 px record link and the contract's Enter real. */
export const Record: Story = {
  args: { spec: SPEC, now: NOW.current, record: RECORD },
  play: plays.Record,
};

/** A policy that names no threshold: at-risk and overdue are unreachable, and the frame does not invent one. */
export const NoThresholds: Story = {
  args: { spec: NO_THRESHOLD, now: NOW.atRisk },
  play: plays.NoThresholds,
};

/** A multi-day commitment: the reading carries a day unit, never a pile of hours. */
export const LongWindow: Story = {
  args: { spec: LONG, now: LONG_NOW },
  play: plays.LongWindow,
};

/** A spec nobody can parse: the frame states the commitment and claims no reading, no state and no axis. */
export const Unreadable: Story = {
  args: { spec: UNREADABLE, now: NOW.current },
  play: plays.Unreadable,
};

/** Elapsed: `mode="elapsed"` reads time since `startedAt`, not time to `dueAt` -- the one axis that changes what the reading MEANS (§51). */
export const Elapsed: Story = {
  args: { spec: SPEC, now: NOW.breached, mode: 'elapsed' },
  play: plays.Elapsed,
};
