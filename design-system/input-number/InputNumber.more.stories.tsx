/**
 * The frames the generated stories cannot carry: `presentation` and `step` are props the resting frame
 * does not exercise, so nothing in the generated set shows an unformatted number, a money field, a
 * percentage, or a stepper that moves by anything but one. Same title as the generated file.
 */
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent } from 'storybook/test';
import { useState } from 'react';
import { InputNumber } from './InputNumber';

const meta = {
  title: 'Inputs/InputNumber',
  component: InputNumber,
  parameters: { layout: 'padded' },
} satisfies Meta<typeof InputNumber>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * No-op change handler for frames that only render the control.
 *
 * @returns Nothing.
 */
const noop = () => {};

/** `number` is the default: the value is grouped in the reader's locale. */
export const Number_: Story = {
  name: 'Number',
  args: { label: 'Quantity', value: 1999, precision: 2, onChange: noop },
};

/** `plain` groups nothing, which is what a range or an id needs: 1000 reads `1000`, never `1,000`. */
export const Plain: Story = {
  args: { label: 'Priority, 1 to 100', value: 1000, precision: 0, presentation: 'plain', min: 1, max: 100, onChange: noop },
};

/** `money` prints the currency's own sign, placed where the locale puts it. */
export const Money: Story = {
  args: { label: 'Invoice total', value: 1999.5, precision: 2, presentation: 'money', currency: 'USD', onChange: noop },
};

/** The same field in a locale that leads with the sign and separates with a comma. */
export const MoneyLocalized: Story = {
  name: 'Money (pt-BR)',
  args: { label: 'Total', value: 1234.56, precision: 2, presentation: 'money', currency: 'BRL', country: 'BR', onChange: noop },
};

/** `percentage` carries its own sign the way money carries its currency. */
export const Percentage: Story = {
  args: { label: 'Discount', value: 35.55, precision: 2, presentation: 'percentage', onChange: noop },
};

/** No decimals at all: `precision: 0` refuses a fraction as it is typed. */
export const Integer: Story = {
  args: { label: 'Seats', value: 12, precision: 0, onChange: noop },
};

/** The stepper's scale is any number the caller names. */
export const StepByTwentyEight: Story = {
  name: 'Step 28',
  args: { label: 'Packs of 28', value: 84, step: 28, precision: 0, onChange: noop },
};

export const StepByThousandth: Story = {
  name: 'Step 0.001',
  args: { label: 'Weight in kg', value: 1.5, step: 0.001, precision: 3, onChange: noop },
};

export const StepByThousand: Story = {
  name: 'Step 1000',
  args: { label: 'Revenue', value: 5000, step: 1000, precision: 0, presentation: 'plain', onChange: noop },
};

/** `steppers: false` drops both trigger parts, so the control steps only via the keyboard. */
export const SteppersOff: Story = {
  name: 'No steppers',
  args: { label: 'Quantity', value: 1999, precision: 2, steppers: false, onChange: noop },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector('[data-part="trigger"]'), 'the frame renders no trigger part').toBeNull();
    await expect(canvasElement.querySelector('[data-part="control"]'), 'the control still renders').not.toBeNull();
  },
};

/**
 * A controlled field: the parent owns the value, and a changed `value` prop must reach the rendered text.
 * @returns The controlled input frame element.
 */
function ControlledFrame() {
  const [value, setValue] = useState<number | null>(1999);
  return (
    <>
      <InputNumber label="Quantity" value={value} precision={2} onChange={setValue} />
      <button type="button" data-part="set" onClick={() => setValue(2999)}>Set 2999</button>
    </>
  );
}

export const Controlled: Story = {
  render: () => <ControlledFrame />,
  play: async ({ canvasElement }) => {
    const ctl = canvasElement.querySelector('[data-part="control"]') as HTMLInputElement;
    await expect(ctl.value, 'the field renders its initial value').toBe('1,999.00');
    await userEvent.click(canvasElement.querySelector('[data-part="set"]') as HTMLElement);
    await expect(ctl.value, 'a changed value prop reaches the rendered text').toBe('2,999.00');
  },
};
