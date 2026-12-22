/**
 * Extra Stepper stories for frames the generated stories cannot carry: the vertical axis (the phone
 * shape §34 prefers where labels are long), a read-only run, and an empty run. Same title as the
 * generated file, no autodocs tag, one play each from the generated file's plays source.
 */
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Stepper } from './Stepper';
import { plays } from './Stepper.plays';
import { moreArgs } from './Stepper.fixtures';

const meta = {
  title: 'Navigation/Stepper',
  component: Stepper,
  parameters: { layout: 'padded' },
} satisfies Meta<typeof Stepper>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The vertical axis: the rows stack on the block axis and the separators run vertically between them. */
export const Vertical: Story = { args: { ...moreArgs.vertical }, play: plays.Vertical };

/** A read-only run: the markers keep their shape but take no pointer cursor and no focus. */
export const NotClickable: Story = { args: { ...moreArgs.notClickable }, play: plays.NotClickable };

/** An empty run: a state, never the nonsense counter "Step 1 of 0". */
export const Empty: Story = { args: { ...moreArgs.empty }, play: plays.Empty };
