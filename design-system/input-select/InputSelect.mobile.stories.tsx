/**
 * Mobile stories for InputSelect verifying control height and horizontal overflow.
 */
import { expect } from 'storybook/test';
import { InputSelect } from './InputSelect';
import { stateArgs } from './InputSelect.fixtures';

const meta = {
  title: 'Pickers/InputSelect',
  component: InputSelect,
  tags: ['!autodocs'],
  parameters: { layout: 'padded' },
};
export default meta;

/**
 * Checks the select control height and that nothing scrolls sideways at mobile widths.
 *
 * @param props - Storybook play context with the canvas element.
 * @returns Promise that resolves when the assertions pass.
 */
const play = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const doc = canvasElement.ownerDocument;
  const view = doc.defaultView!;
  const root = canvasElement.querySelector('[data-ui="input-select"]') as HTMLElement;
  const control = root.querySelector('[data-part="control"]') as HTMLElement;
  expect(control.getBoundingClientRect().height, 'the select control clears 44px tall').toBeGreaterThanOrEqual(44 - 1);
  expect(root.scrollWidth, 'the field does not scroll sideways').toBeLessThanOrEqual(root.clientWidth + 1);
  const panel = doc.querySelector('[data-part="panel"]') as HTMLElement;
  expect(panel, 'the open list is portaled to the document').not.toBeNull();
  const wrapper = panel.parentElement as HTMLElement;
  expect(wrapper.className, 'the anchored list is fixed to the viewport').toContain('fixed');
  const panelBox = wrapper.getBoundingClientRect();
  expect(panelBox.left, 'the list stays inside the leading edge').toBeGreaterThanOrEqual(0);
  expect(panelBox.right, 'the list stays inside the trailing edge').toBeLessThanOrEqual(view.innerWidth + 1);
  expect(doc.documentElement.scrollWidth, 'the document does not scroll sideways').toBeLessThanOrEqual(view.innerWidth + 1);
};

export const Phone320 = {
  globals: { viewport: { value: 'phone320', isRotated: false } },
  args: { ...stateArgs.default, open: true },
  play,
};

export const Phone390 = {
  globals: { viewport: { value: 'phone390', isRotated: false } },
  args: { ...stateArgs.default, open: true },
  play,
};
