/**
 * Additional Button stories the generated file cannot assert, with the same title and no autodocs.
 */
import { expect } from 'storybook/test';
import { Button } from './Button';

const meta = {
  title: 'Buttons & Actions/Button',
  component: Button,
  parameters: { layout: 'padded', ds: { id: 'button' } },
};
export default meta;

/** Primary is flat: a shadow under the brand fill reads as a glow on the dark theme. */
export const PrimaryFlat = {
  args: { children: 'Enroll node' },
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    const root = canvasElement.querySelector('[data-part="root"]')!;
    await expect(getComputedStyle(root).boxShadow).toBe('none');
  },
};
