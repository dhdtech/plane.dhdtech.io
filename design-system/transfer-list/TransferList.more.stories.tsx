/** Extra TransferList story for the phone single-list presentation. */
import { TransferList } from './TransferList';
import { stateArgs } from './TransferList.fixtures';
import { plays } from './TransferList.plays';

const meta = {
  title: 'Selection/TransferList',
  component: TransferList,
  tags: ['!autodocs'],
  parameters: { layout: 'padded' },
};
export default meta;

/** `phone`: one stacked list, a per-row toggle on the option, and the Available/Assigned filter. */
export const Phone = {
  args: { ...stateArgs.phone },
  play: plays.Phone,
};
