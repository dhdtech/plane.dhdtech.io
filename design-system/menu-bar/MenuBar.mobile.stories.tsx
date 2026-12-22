/** Phone-viewport stories verifying MenuBar overflow behavior and touch targets. */
import { expect, userEvent, waitFor } from 'storybook/test';
import { MenuBar } from './MenuBar';
import { MANY_ITEMS } from './MenuBar.fixtures';

const meta = {
  title: 'Navigation/MenuBar',
  component: MenuBar,
  tags: ['!autodocs'],
  parameters: { layout: 'padded' },
};
export default meta;

const args = { items: MANY_ITEMS, 'aria-label': 'Primary' };

/**
 * Open the overflow sheet and verify layout at phone width.
 *
 * @param props - Play context with the canvas element.
 * @returns Resolves when the assertions pass.
 */
const play = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const doc = canvasElement.ownerDocument;
  const view = doc.defaultView!;
  const root = canvasElement.querySelector('[data-ui="menu-bar"]') as HTMLElement;
  await waitFor(() => expect(root, 'the bar renders').not.toBeNull());
  const overflow = root.querySelector('[data-part="overflow"]') as HTMLElement;
  expect(overflow, 'the phone bar collapses to one overflow trigger').not.toBeNull();
  const triggerBox = overflow.getBoundingClientRect();
  expect(triggerBox.width, 'the overflow trigger clears 44px wide').toBeGreaterThanOrEqual(44 - 1);
  expect(triggerBox.height, 'the overflow trigger clears 44px tall').toBeGreaterThanOrEqual(44 - 1);
  expect(root.scrollWidth, 'the bar does not scroll sideways').toBeLessThanOrEqual(root.clientWidth + 1);
  expect(doc.documentElement.scrollWidth, 'the document does not scroll sideways').toBeLessThanOrEqual(view.innerWidth + 1);

  await userEvent.click(overflow);
  await waitFor(() => expect(doc.querySelector('[role="dialog"]'), 'tapping the trigger opens the phone sheet').not.toBeNull());
  const sheet = doc.querySelector('[role="dialog"]') as HTMLElement;
  const sheetBox = sheet.getBoundingClientRect();
  expect(sheetBox.left, 'the sheet starts inside the viewport').toBeGreaterThanOrEqual(-1);
  expect(sheetBox.right, 'the sheet ends inside the viewport').toBeLessThanOrEqual(view.innerWidth + 1);
  expect(doc.documentElement.scrollWidth, 'the open sheet does not widen the document').toBeLessThanOrEqual(view.innerWidth + 1);
};

export const Phone320 = {
  globals: { viewport: { value: 'phone320', isRotated: false } },
  args,
  play,
};

export const Phone390 = {
  globals: { viewport: { value: 'phone390', isRotated: false } },
  args,
  play,
};
