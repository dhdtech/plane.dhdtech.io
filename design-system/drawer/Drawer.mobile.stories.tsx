/** Mobile stories for Drawer verifying its panel fits and controls clear touch targets. */
import { expect, waitFor } from 'storybook/test';
import { Drawer } from './Drawer';
import { stateArgs } from './Drawer.fixtures';

const meta = {
  title: 'Overlays/Drawer',
  component: Drawer,
  tags: ['!autodocs'],
  parameters: { layout: 'padded' },
};
export default meta;

/**
 * Verify the drawer panel fits the phone viewport and its close control clears the touch floor.
 * @param options - Storybook play context with the canvas element.
 * @returns Resolves when the assertions pass.
 */
const play = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const doc = canvasElement.ownerDocument;
  const view = doc.defaultView!;
  const panel = doc.querySelector('[data-part="panel"]') as HTMLElement;
  await waitFor(() => expect(panel, 'the drawer panel renders').not.toBeNull());
  await waitFor(() => expect(getComputedStyle(panel).opacity, 'the panel settles at rest').toBe('1'));
  const rect = panel.getBoundingClientRect();
  expect(rect.left, 'the panel starts inside the phone viewport').toBeGreaterThanOrEqual(-1);
  expect(rect.right, 'the panel ends inside the phone viewport').toBeLessThanOrEqual(view.innerWidth + 1);
  const close = doc.querySelector('[data-part="close"]') as HTMLElement;
  const closeBox = close.getBoundingClientRect();
  expect(closeBox.width, 'the close control clears 44px wide').toBeGreaterThanOrEqual(44 - 1);
  expect(closeBox.height, 'the close control clears 44px tall').toBeGreaterThanOrEqual(44 - 1);
};

export const Phone320 = {
  globals: { viewport: { value: 'phone320', isRotated: false } },
  args: { ...stateArgs.default },
  play,
};

export const Phone390 = {
  globals: { viewport: { value: 'phone390', isRotated: false } },
  args: { ...stateArgs.default },
  play,
};
