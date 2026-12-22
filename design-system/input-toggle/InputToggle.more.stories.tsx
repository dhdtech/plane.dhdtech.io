/**
 * InputToggle extra stories for the inline layout axis.
 */
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { motionSettled } from '../core/_kit/visual';
import { InputToggle } from './InputToggle';
import { HELPER, LABEL } from './InputToggle.fixtures';

const meta = {
  title: 'Selection/InputToggle',
  component: InputToggle,
  parameters: { layout: 'padded' },
} satisfies Meta<typeof InputToggle>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Inline: the label and control are adjacent (gap-2 = 8px), the root is content-sized, and the helper still renders under them. */
export const Inline: Story = {
  args: { label: LABEL, helper: HELPER, layout: 'inline' },
  play: async ({ canvasElement }) => {
    await motionSettled({ canvasElement });
    const root = canvasElement.querySelector('[data-ui="input-toggle"]') as HTMLElement;
    const label = root.querySelector('[data-part="label"]') as HTMLElement;
    const control = root.querySelector('[data-part="control"]') as HTMLElement;
    const helper = root.querySelector('[data-part="helper"]') as HTMLElement;
    expect(root.getAttribute('class')).not.toContain('w-full!');
    const row = label.parentElement as HTMLElement;
    expect(row.getAttribute('class')).not.toContain('justify-between');
    const lr = label.getBoundingClientRect();
    const cr = control.getBoundingClientRect();
    expect(Math.round(cr.left - lr.right)).toBe(8);
    expect(cr.top).toBeGreaterThanOrEqual(lr.top - 1);
    expect(helper.textContent).toBe(HELPER);
    expect(helper.getBoundingClientRect().top).toBeGreaterThanOrEqual(lr.bottom - 1);
  },
};

/** Inline inside a wide host: the row stays content-sized rather than stretching to the host. */
export const InlineWide: Story = {
  args: { label: 'Active', layout: 'inline' },
  render: (args) => (
    <div style={{ width: 600 }}>
      <InputToggle {...args} />
    </div>
  ),
  play: async ({ canvasElement }) => {
    await motionSettled({ canvasElement });
    const root = canvasElement.querySelector('[data-ui="input-toggle"]') as HTMLElement;
    const label = root.querySelector('[data-part="label"]') as HTMLElement;
    const control = root.querySelector('[data-part="control"]') as HTMLElement;
    expect(root.getBoundingClientRect().width).toBeLessThan(300);
    expect(Math.round(control.getBoundingClientRect().left - label.getBoundingClientRect().right)).toBe(8);
  },
};
