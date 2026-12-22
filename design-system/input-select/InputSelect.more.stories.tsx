/**
 * The frames the generated stories cannot carry. Same title as the generated file, no autodocs tag.
 *
 * The generated set spreads `stateArgs.default` into every frame, which carries a helper line, so the
 * reader can never see the list sitting against the input. The first three frames here have nothing
 * under the field: the list hangs off the control's own row and the popover anchors there.
 *
 * The rest covers multiple pickers: chips, a panel that stays open, and a client filter that never
 * calls the API it was also handed.
 */
import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, waitFor } from 'storybook/test';
import { InputSelect } from './InputSelect';
import { changed, OPTIONS } from './InputSelect.fixtures';
import type { Option } from '../types';

const noop = fn();

/**
 * A remote search that can only ever fail: a frame that renders the list proves it was never called.
 *
 * @returns A rejected promise carrying the failure message.
 */
const never = (): Promise<Array<Option>> => Promise.reject(new Error('the client filter never calls the API'));

const meta = {
  title: 'Pickers/InputSelect',
  component: InputSelect,
  parameters: { layout: 'centered' },
} satisfies Meta<typeof InputSelect>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Nothing under the field: the list sits one gap under the input it belongs to. */
export const BareOpen: Story = {
  args: { options: OPTIONS, label: 'Country', open: true, onChange: noop },
};

/** The same frame with a chosen row, still with nothing under the field. */
export const BareSelected: Story = {
  args: { options: OPTIONS, label: 'Country', value: OPTIONS[2], onChange: noop },
};

/** A multiple picker with nothing under the field: chips, and the list against the field's own edge. */
export const BareMultiple: Story = {
  args: { options: OPTIONS, label: 'Countries', multiple: true, value: ['br', 'fr', 'pt'], open: true, onChange: noop },
};

/** A multiple picker that narrows remotely: the chips stay, the query goes to the API, the list waits. */
export const MultipleRemote: Story = {
  args: {
    label: 'Countries',
    multiple: true,
    filter: 'server',
    search: async (query: string) =>
      (query === '' ? OPTIONS : OPTIONS.filter((o) => o.label.toLowerCase().includes(query.toLowerCase()))),
    value: ['br', 'pt'],
    minSearchLength: 0,
    open: true,
    onChange: noop,
  },
};

/** More chips than one line holds: they wrap, and the typing area keeps its floor rather than being squeezed
 *  away -- the whole reason `--component-select-inline-min` exists. */
export const ManyChips: Story = {
  args: { options: OPTIONS, label: 'Countries', multiple: true, value: OPTIONS.map((o) => o.value), open: true, onChange: noop },
};

/** `filter="client"` beside a `search` that rejects: the list narrows on the typed query and the API is
 *  never reached, which is the only frame that can prove the two modes apart. */
export const ClientNeverCalls: Story = {
  args: { options: OPTIONS, label: 'Country', filter: 'client', search: never, open: true, onChange: noop },
  play: async ({ canvasElement }) => {
    const control = canvasElement.querySelector('[data-part="control"]') as HTMLInputElement;
    await userEvent.type(control, 'ca');
    await waitFor(async () => {
      const rows = [...canvasElement.ownerDocument.querySelectorAll('[data-part="panel"] [data-part="item"]')].map((i) => i.textContent!.trim());
      await expect(rows, 'the client filter narrowed the list').toEqual(['Canada']);
    });
    const root = canvasElement.querySelector('[data-part="root"]') as HTMLElement;
    await expect(root.getAttribute('data-state') ?? '', 'no request was made, so the field is never in error').not.toContain('error');
  },
};

/** The picker held by a caller: the same component under a controlled value, so a frame can show what the
 *  consumer receives when the reader adds and removes rows. */
export const Controlled: Story = {
  render: (args) => {
    const [value, setValue] = useState<readonly string[]>(['br']);
    return <InputSelect {...args} value={value} onChange={(v) => setValue(Array.isArray(v) ? (v as string[]) : [])} />;
  },
  args: { options: OPTIONS, label: 'Countries', multiple: true, onChange: changed },
};
