/**
 * Additional Progress frames: sm/md/lg sizes, inverse tone, wide form and aria-labelledby naming.
 */
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Progress } from './Progress';
import { plays } from './Progress.plays';

const meta = {
  title: 'Feedback & States/Progress',
  component: Progress,
  parameters: { layout: 'centered' },
} satisfies Meta<typeof Progress>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The thinnest declared track. */
export const Small: Story = {
  args: { value: 40, size: 'sm', 'aria-label': 'Uploading evidence' },
  play: plays.Small,
};

/** The resting thickness. */
export const Medium: Story = {
  args: { value: 40, size: 'md', 'aria-label': 'Uploading evidence' },
  play: plays.Medium,
};

/** The thickest declared track. */
export const Large: Story = {
  args: { value: 40, size: 'lg', 'aria-label': 'Uploading evidence' },
  play: plays.Large,
};

/** The inverse tone on the brand ground it is declared against: the label ink must clear 4.5:1 there. */
export const Inverse: Story = {
  args: { value: 40, tone: 'inverse', 'aria-label': 'Uploading evidence' },
  render: (args) => (
    <div data-host="brand" style={{ background: 'var(--color-surface-brand)', padding: 'var(--space-4)' }}>
      <Progress {...args} />
    </div>
  ),
  play: plays.Inverse,
};

/** §17's wide form: at `md` the naming row moves beside the bar instead of above it. */
export const Wide: Story = {
  args: { value: 40, 'aria-label': 'Uploading evidence' },
  play: plays.Wide,
};

/** §17's other naming channel: the caller names the bar from its own region, with no `aria-label`. */
export const LabelledBy: Story = {
  args: { value: 40 },
  render: (args) => (
    <>
      <span id="progress-export-name">Report export</span>
      <Progress {...args} aria-labelledby="progress-export-name" />
    </>
  ),
  play: plays.LabelledBy,
};
