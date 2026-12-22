/**
 * Mobile viewport stories for InputText.
 */
import { expect } from 'storybook/test';
import { InputText } from './InputText';
import { stateArgs } from './InputText.fixtures';

const meta = {
  title: 'Inputs/InputText',
  component: InputText,
  tags: ['!autodocs'],
  parameters: { layout: 'padded' },
};
export default meta;

/**
 * Asserts the field meets touch height and has no horizontal overflow.
 *
 * @param props - Storybook play context with the canvas element.
 * @returns Resolves when the assertions pass.
 */
const play = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const doc = canvasElement.ownerDocument;
  const view = doc.defaultView!;
  const root = canvasElement.querySelector('[data-ui="input-text"]') as HTMLElement;
  const control = root.querySelector('[data-part="control"]') as HTMLInputElement;
  expect(control.getBoundingClientRect().height, 'the field control clears 44px tall').toBeGreaterThanOrEqual(44 - 1);
  expect(root.scrollWidth, 'the field does not scroll sideways').toBeLessThanOrEqual(root.clientWidth + 1);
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
