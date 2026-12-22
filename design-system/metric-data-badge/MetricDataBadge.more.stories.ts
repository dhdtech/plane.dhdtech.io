/**
 * Extra MetricDataBadge stories: down tone, inverted tone, formats, cut label and country currency.
 */
import type { Meta, StoryObj } from '@storybook/react-vite';
import { MetricDataBadge } from './MetricDataBadge';
import { plays } from './MetricDataBadge.plays';
import { DELTA, VALUE } from './MetricDataBadge.fixtures';

const meta = {
  title: 'Data Display/MetricDataBadge',
  component: MetricDataBadge,
  parameters: { layout: 'centered' },
} satisfies Meta<typeof MetricDataBadge>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A falling KPI: the error token is what the trend direction inks. */
export const Down: Story = {
  args: { label: 'Revenue', value: VALUE, formatting: 'money', trend: 'down', delta: -DELTA, icon: 'trending-up' },
  play: plays.Down,
};

/** A falling metric that is good news: `tone` overrides the trend's own valence. */
export const GoodDecrease: Story = {
  args: { label: 'Churn', value: 3.2, formatting: 'percentage', trend: 'down', delta: -3.2, tone: 'success' },
  play: plays.GoodDecrease,
};

/** No icon, no trend, no delta: the empty parts hide and the value stands at its full size. */
export const Plain: Story = {
  args: { label: 'Revenue', value: VALUE, formatting: 'money' },
  play: plays.Plain,
};

/** `formatting: percentage` carries the percent suffix on both the value and its delta. */
export const PercentageDown: Story = {
  args: { label: 'Growth', value: 42.5, formatting: 'percentage', trend: 'down', delta: -3.2 },
  play: plays.PercentageDown,
};

/** `formatting: number` is the plain locale number, no symbol and no suffix. */
export const PlainNumber: Story = {
  args: { label: 'Sessions', value: 9876543.21, formatting: 'number' },
  play: plays.PlainNumber,
};

/** The declared huge-number stress: a billion-scale number and a nine-digit delta, nothing sliced. */
export const HugeNumber: Story = {
  args: { label: 'Revenue', value: 1234567890.12, formatting: 'money', trend: 'down', delta: -987654321, icon: 'trending-up' },
  play: plays.HugeNumber,
};

/** A label wider than the row: it cuts, and the badge becomes focusable. */
export const LongLabel: Story = {
  args: {
    label: 'Receita recorrente mensal da região sudeste — comparada com o mesmo período do ano anterior',
    value: VALUE,
    formatting: 'money',
    trend: 'up',
    delta: DELTA,
    icon: 'trending-up',
  },
  play: plays.LongLabel,
};

/** A named country pins the money form to its own currency and locale. */
export const Brl: Story = {
  args: { label: 'Receita', value: VALUE, formatting: 'money', country: 'BR', trend: 'up', delta: DELTA },
  play: plays.Brl,
};
