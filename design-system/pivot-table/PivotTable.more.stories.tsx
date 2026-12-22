/**
 * Additional PivotTable stories for measures-only and narrow frames.
 */
// Additional frames: showSubtotals=false and the narrow cross-tab.
import type { Meta, StoryObj } from '@storybook/react-vite';
import { PivotTable } from './PivotTable';
import { moreArgs } from './PivotTable.fixtures';
import { plays } from './PivotTable.plays';

const meta = {
  title: 'Data Grids/PivotTable',
  component: PivotTable,
  parameters: { layout: 'padded' },
} satisfies Meta<typeof PivotTable>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The measures-only cross-tab: no subtotal row, no subtotal column, no corner total. */
export const NoSubtotals: Story = {
  args: moreArgs.noSubtotals,
  play: plays.NoSubtotals,
};

/** The narrow frame: the table pages one column value at a time instead of drawing the crossing. */
export const Narrow: Story = {
  args: moreArgs.narrow,
  play: plays.Narrow,
};
