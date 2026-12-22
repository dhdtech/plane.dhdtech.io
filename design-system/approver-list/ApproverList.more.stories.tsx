/**
 * Additional ApproverList stories covering forced empty frames.
 */
// Additional frames: the forced empty state with approvers still in props.
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { ApproverList } from './ApproverList';
import { EMPTY_FORCED } from './ApproverList.fixtures';

const meta = {
  title: 'Records & Process/ApproverList',
  component: ApproverList,
  tags: ['!autodocs'],
  parameters: { layout: 'padded' },
} satisfies Meta<typeof ApproverList>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * `status: ['empty']` with the approvers still in props: the host has forced the whole-list state, so the
 * empty frame is what the reader sees -- and the summary must stand down with the rows rather than count a
 * list nobody can see above it. The rows themselves are out of the DOM, not merely hidden behind it.
 */
export const EmptyForced: Story = {
  args: EMPTY_FORCED,
  play: async ({ canvasElement }) => {
    const root = canvasElement.querySelector('[data-part="root"]') as HTMLElement;
    await expect(root.dataset.state, 'the forced empty state rides on the root').toContain('empty');
    const visible = (sel: string): number => (canvasElement.querySelector(sel) as HTMLElement | null)?.getClientRects().length ?? 0;
    await expect(visible('[data-part="empty"]'), 'the empty frame is the one on the screen').toBeGreaterThan(0);
    await expect(visible('[data-part="summary"]'), 'the summary stands down with the list').toBe(0);
    await expect(canvasElement.querySelectorAll('[data-part="row"]').length, 'no row stands behind the empty frame').toBe(0);
    await expect(visible('[data-part="header"]'), 'the header keeps its place').toBeGreaterThan(0);
  },
};
