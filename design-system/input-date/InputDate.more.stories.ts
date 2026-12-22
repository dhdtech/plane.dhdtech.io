/**
 * Frames the generated stories cannot carry: the success tone (not in the contract's state
 * vocabulary) and the force_locale-over-country precedence. Same title, no autodocs tag.
 */
import type { Meta, StoryObj } from '@storybook/react-vite';
import { createElement } from 'react';
import { InputDate, type InputDateProps } from './InputDate';
import { stateArgs } from './InputDate.fixtures';
import { plays } from './InputDate.plays';

const meta = {
  title: 'Pickers/InputDate',
  component: InputDate,
  parameters: { layout: 'centered' },
} satisfies Meta<typeof InputDate>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * One frame's args: the resting args with the named frame on top.
 *
 * @param key - The frame's state key in the fixtures.
 * @returns The composed InputDate props.
 */
const combo = (key: string): InputDateProps => ({ ...stateArgs.default, ...stateArgs[key] }) as InputDateProps;

/** The success tone: consumer copy in the helper part, announced politely and described by the control. */
export const Success: Story = {
  args: combo('success'),
  play: async ({ canvasElement }) => { await plays.Success({ canvasElement }); },
};

/** force_locale wins over country: the SAME BR field renders BR order alone and US order once force_locale
 *  is set, while `country` stays BR. */
export const ForcedLocale: Story = {
  args: { ...stateArgs.default },
  render: (a) =>
    createElement(
      'div',
      { 'data-forced': '' },
      createElement(InputDate, { ...a, key: 'br', country: 'BR', label: 'BR' }),
      createElement(InputDate, { ...a, key: 'forced', country: 'BR', force_locale: 'us', label: 'Forced US over BR' }),
    ),
  play: async ({ canvasElement }) => { await plays.ForcedLocale({ canvasElement }); },
};
