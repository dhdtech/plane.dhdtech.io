/** Mobile viewport stories for the Dialog overlay. */
import { expect, waitFor } from 'storybook/test';
import { Dialog } from './Dialog';
import { stateArgs } from './Dialog.fixtures';

const meta = {
  title: 'Overlays/Dialog',
  component: Dialog,
  tags: ['!autodocs'],
  parameters: { layout: 'padded' },
};
export default meta;

/**
 * Assert the dialog clears the phone viewport and its close target.
 *
 * @param props - Story play context holding the canvas element.
 * @returns A promise resolving when all assertions pass.
 */
const play = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const doc = canvasElement.ownerDocument;
  const view = doc.defaultView!;
  const panel = doc.querySelector('[data-part="panel"]') as HTMLElement;
  await waitFor(() => expect(panel, 'the dialog panel renders').not.toBeNull());
  await waitFor(() => expect(getComputedStyle(panel).opacity, 'the panel settles at rest').toBe('1'));
  const rect = panel.getBoundingClientRect();
  expect(rect.left, 'the panel starts inside the phone viewport').toBeGreaterThanOrEqual(-1);
  expect(rect.right, 'the panel ends inside the phone viewport').toBeLessThanOrEqual(view.innerWidth + 1);
  const close = doc.querySelector('[data-part="close"]') as HTMLElement;
  const closeBox = close.getBoundingClientRect();
  expect(closeBox.width, 'the close control clears 44px wide').toBeGreaterThanOrEqual(44 - 1);
  expect(closeBox.height, 'the close control clears 44px tall').toBeGreaterThanOrEqual(44 - 1);
  expect(doc.documentElement.scrollWidth, 'the document does not scroll sideways').toBeLessThanOrEqual(view.innerWidth + 1);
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
