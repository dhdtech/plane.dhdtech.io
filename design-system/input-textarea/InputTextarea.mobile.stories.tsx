/** Mobile viewport stories for the textarea input. */
import { expect } from 'storybook/test';
import { Button } from '../button/Button';
import { InputTextarea } from './InputTextarea';
import { stateArgs } from './InputTextarea.fixtures';

const meta = {
  title: 'Inputs/InputTextarea',
  component: InputTextarea,
  tags: ['!autodocs'],
  parameters: { layout: 'padded' },
};
export default meta;

/**
 * Assert the textarea fits the phone frame without sideways scrolling.
 *
 * @param props - Storybook play props with the canvas element.
 * @returns Resolves when the assertions pass.
 */
const play = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const doc = canvasElement.ownerDocument;
  const view = doc.defaultView!;
  const root = canvasElement.querySelector('[data-ui="input-textarea"]') as HTMLElement;
  const control = root.querySelector('[data-part="control"]') as HTMLTextAreaElement;
  expect(control.getBoundingClientRect().height, 'the textarea control clears 44px tall').toBeGreaterThanOrEqual(44 - 1);
  expect(root.scrollWidth, 'the field does not scroll sideways').toBeLessThanOrEqual(root.clientWidth + 1);
  expect(doc.documentElement.scrollWidth, 'the document does not scroll sideways').toBeLessThanOrEqual(view.innerWidth + 1);
};

const labelAction = (
  <div className="flex min-w-0 max-w-full flex-wrap items-center gap-2" data-testid="mobile-label-action">
    <span className="min-w-0 whitespace-normal break-words text-caption text-text-muted">Copied from the instruction source at 09:00.</span>
    <Button size="sm" variant="outline">Copy from instruction source</Button>
  </div>
);

/**
 * Assert the label action row stays within the phone viewport.
 *
 * @param props - Storybook play props with the canvas element.
 * @returns Resolves when the assertions pass.
 */
const playLabelAction = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const doc = canvasElement.ownerDocument;
  const view = doc.defaultView!;
  const root = canvasElement.querySelector('[data-ui="input-textarea"]') as HTMLElement;
  const label = root.querySelector('[data-part="label"]') as HTMLElement;
  expect(label.getBoundingClientRect().width, 'the field label stays visible').toBeGreaterThan(0);
  const action = root.querySelector('[data-testid="mobile-label-action"]') as HTMLElement;
  expect(action.getBoundingClientRect().right, 'the label action stays inside the phone viewport').toBeLessThanOrEqual(view.innerWidth + 1);
  expect(root.scrollWidth, 'the label action row does not scroll sideways').toBeLessThanOrEqual(root.clientWidth + 1);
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

export const PhoneLabelAction320 = {
  globals: { viewport: { value: 'phone320', isRotated: false } },
  args: {
    label: 'Agent instructions',
    value: 'Follow the runbook for the current tenant.',
    rows: 4,
    labelAction,
  },
  play: playLabelAction,
};
