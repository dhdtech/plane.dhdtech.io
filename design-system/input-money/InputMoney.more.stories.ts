/**
 * Extra InputMoney frames the generated file cannot emit: the invalid state is reached only by typing,
 * so the red-state-clears case lives here. Same title, no autodocs tag.
 */
import { expect, userEvent } from 'storybook/test';
import { InputMoney } from '../index';
import { stateArgs } from './InputMoney.fixtures';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
/**
 * Find one named data part in the canvas.
 *
 * @param c - Story play context.
 * @param name - Data part name.
 * @returns The matching element.
 */
const part = <T extends HTMLElement>(c: Ctx, name: string): T => {
  const el = c.canvasElement.querySelector<T>(`[data-part="${name}"]`);
  expect(el, `the ${name} part is in the frame`).not.toBeNull();
  return el as T;
};

const meta = {
  title: 'Inputs/InputMoney',
  component: InputMoney,
  parameters: { layout: 'centered', ds: { id: 'input-money' } },
};
export default meta;

/** The red state clears on the next value that round-trips at `precision`, and the helper returns to its
 *  resting line -- the assertion the Invalid story's play gave up when its resting frame became invalid. */
export const ClearsOnValid = {
  args: { ...stateArgs.default },
  play: async (ctx: Ctx) => {
    const control = part<HTMLInputElement>(ctx, 'control');
    const helper = part<HTMLElement>(ctx, 'helper');

    await userEvent.clear(control);
    await userEvent.type(control, '12.345');
    expect(control.getAttribute('aria-invalid'), 'a text past the precision is invalid').toBe('true');
    expect(helper.textContent).toContain('At most 2 decimal places');

    await userEvent.clear(control);
    await userEvent.type(control, '42');
    expect(control.getAttribute('aria-invalid'), 'the red state clears on the next valid value').toBeNull();
    expect(helper.textContent).toContain('Per workspace, before tax');
  },
};
