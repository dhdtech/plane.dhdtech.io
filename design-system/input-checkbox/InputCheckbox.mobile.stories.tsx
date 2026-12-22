/** Mobile viewport stories for the InputCheckbox component. */
import { expect } from 'storybook/test';
import { InputCheckbox } from './InputCheckbox';
import { stateArgs } from './InputCheckbox.fixtures';

const meta = {
  title: 'Selection/InputCheckbox',
  component: InputCheckbox,
  tags: ['!autodocs'],
  parameters: { layout: 'padded' },
};
export default meta;

/**
 * Assert the checkbox row meets touch-target and overflow rules.
 *
 * @param props - Story play context.
 * @returns Completion promise.
 */
const play = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const doc = canvasElement.ownerDocument;
  const view = doc.defaultView!;
  const root = canvasElement.querySelector('[data-ui="input-checkbox"]') as HTMLElement;
  const row = root.querySelector(':scope > div') as HTMLElement;
  const box = row.getBoundingClientRect();
  expect(box.width, 'the checkbox row clears 44px wide').toBeGreaterThanOrEqual(44 - 1);
  expect(box.height, 'the checkbox row clears 44px tall').toBeGreaterThanOrEqual(44 - 1);
  expect(root.scrollWidth, 'the row does not scroll sideways').toBeLessThanOrEqual(root.clientWidth + 1);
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
