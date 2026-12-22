/** Extra ListItem stories wiring the trailing action to visible page state. */
import { useState } from 'react';
import { expect } from 'storybook/test';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { ListItem } from './ListItem';

const meta = {
  title: 'Data Display/ListItem',
  component: ListItem,
  parameters: { layout: 'padded' },
} satisfies Meta<typeof ListItem>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The row body activates the row; the trailing arrow activates the PAGE's action. Neither is silent. */
export const TrailingAction: Story = {
  render: () => {
    const Page = () => {
      const [said, setSaid] = useState('nothing yet');
      return (
        <div className="flex w-fit flex-col gap-2">
          {/* The row is an li: it belongs in a list for screen readers. */}
          <ul className="m-0 list-none p-0">
            <ListItem
              title="Ana Kraus"
              subtitle="Renewal notice"
              action={() => setSaid('the trailing arrow')}
              onActivate={() => setSaid('the row body')}
            />
          </ul>
          <p className="m-0 text-caption text-text-muted">Last activated: {said}</p>
        </div>
      );
    };
    return <Page />;
  },
};

/** The trigger-hidden frame: `action` omitted, so the trailing slot renders hidden, never an invented
 *  affordance. Every generated story sets `action`, so this side of the fork is only rendered here. */
export const WithoutAction: Story = {
  render: () => (
    <ul className="m-0 list-none p-0">
      <ListItem title="Ana Kraus" subtitle="Renewal notice" onActivate={() => {}} />
    </ul>
  ),
  play: async ({ canvasElement }) => {
    const triggers = canvasElement.querySelectorAll('[data-part="trigger"]');
    await expect(triggers.length, 'the trigger part is in the frame, once').toBe(1);
    await expect((triggers.item(0) as HTMLElement).hidden, 'an absent action renders the trigger hidden').toBe(true);
  },
};
