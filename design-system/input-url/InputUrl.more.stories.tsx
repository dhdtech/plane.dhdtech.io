/**
 * Extra InputUrl story: a placeholder that is not the scheme, keeping empty state distinct.
 */
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { InputUrl } from './InputUrl';

const meta = {
  title: 'Inputs/InputUrl',
  component: InputUrl,
  parameters: { layout: 'padded' },
} satisfies Meta<typeof InputUrl>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * No-op change handler for read-only field demonstrations.
 */
const noop = (): void => {};

/** An empty field whose placeholder is not the scheme: the placeholder is the field's only empty
 *  affordance, so no `https://` ghost is painted on top of it. */
export const EmptyPlaceholder: Story = {
  args: { label: 'Website', value: '', placeholder: 'Your website address', onChange: noop },
  play: async ({ canvasElement }) => {
    const control = canvasElement.querySelector<HTMLInputElement>('[data-part="control"]');
    await expect(control, 'the control renders').not.toBeNull();
    await expect(control!.getAttribute('placeholder'), 'the placeholder is a real one, not the scheme').toBe(
      'Your website address',
    );
    await expect(canvasElement.querySelector('[data-part="affix"]'), 'no scheme ghost is drawn over the placeholder').toBeNull();
    await expect(control!.value, 'the field is empty').toBe('');
  },
};
