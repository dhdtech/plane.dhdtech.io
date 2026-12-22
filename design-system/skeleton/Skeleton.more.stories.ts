/**
 * Extra Skeleton stories covering every variant shape the generated set does not render.
 * Same title as the generated file, no autodocs tag.
 */
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Skeleton } from './Skeleton';
import { plays } from './Skeleton.plays';

const meta = {
  title: 'Feedback & States/Skeleton',
  component: Skeleton,
  parameters: { layout: 'padded' },
} satisfies Meta<typeof Skeleton>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The resting variant: an icon slot and its label rows. */
export const Menu: Story = {
  args: { variant: 'menu' },
};

/** Cells at the column widths the table reserves. */
export const Table: Story = {
  args: { variant: 'table' },
  play: plays.Table,
};

/** A KPI row: the value's block and its delta, one card per measure. */
export const Kpi: Story = {
  args: { variant: 'kpi' },
  play: plays.Kpi,
};

/** A field: its label line and the control's own height. */
export const Input: Story = {
  args: { variant: 'input' },
  play: plays.Input,
};

/** A graph: one column per depth, every card at the node width, the cards and the columns at the gaps a
 *  graph's own layout computes. */
export const Graph: Story = {
  args: { variant: 'graph' },
  play: plays.Graph,
};

/** A key: a square swatch and the word it decodes per series, centred as a row on md. */
export const Legend: Story = {
  args: { variant: 'legend' },
  play: plays.Legend,
};

/** One line, with no shape of its own: the box the caller hands it IS the reservation, which is what a
 *  bar's title slot and a bar's pill slot both need. */
export const Line: Story = {
  args: { variant: 'line' },
  play: plays.Line,
};

/** A heat matrix: one row per band, one square per x/y pair at the heat-cell token -- the shape a
 *  heatmap's loading frame reserves, which `variant="table"` cannot stand in for. */
export const Heatmap: Story = {
  args: { variant: 'heatmap' },
  play: plays.Heatmap,
};
