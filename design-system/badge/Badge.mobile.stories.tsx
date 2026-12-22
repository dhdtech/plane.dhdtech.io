/** Mobile viewport stories for the Badge component. */
import { expect } from 'storybook/test';
import { anchored } from '../core/_kit/visual';
import { Badge } from './Badge';

const meta = {
  title: 'Data Display/Badge',
  component: Badge,
  tags: ['!autodocs'],
  parameters: { layout: 'padded' },
};
export default meta;

/**
 * Render the three Badge variants side by side.
 *
 * @returns Row of selectable, dismissible, and action Badge elements.
 */
const render = () => (
  <div className="flex flex-wrap items-center gap-3">
    <Badge selectable label="Filter" />
    <Badge dismissible label="Tagged" />
    <Badge label="Failed" actionLabel="Retry" onAction={() => undefined} />
  </div>
);

/**
 * Assert touch targets and layout for the mobile Badge story.
 *
 * @param props - Storybook play context.
 * @returns Promise that resolves when assertions pass.
 */
const play = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const doc = canvasElement.ownerDocument;
  const view = doc.defaultView!;
  const roots = Array.from(canvasElement.querySelectorAll<HTMLElement>('[data-ui="badge"]'));
  const selectable = roots.find((root) => root.getAttribute('role') === 'button') as HTMLElement;
  const close = canvasElement.querySelector<HTMLElement>('[data-part="close"]') as HTMLElement;
  expect(selectable, 'the selectable chip renders').not.toBeNull();
  expect(close, 'the close control renders').not.toBeNull();

  const selectableAfter = getComputedStyle(selectable, '::after');
  expect(parseFloat(selectableAfter.width), 'the selectable hit area clears 44px wide').toBeGreaterThanOrEqual(44 - 1);
  expect(parseFloat(selectableAfter.height), 'the selectable hit area clears 44px tall').toBeGreaterThanOrEqual(44 - 1);
  const closeAfter = getComputedStyle(close, '::after');
  expect(parseFloat(closeAfter.width), 'the close hit area clears 44px wide').toBeGreaterThanOrEqual(44 - 1);
  expect(parseFloat(closeAfter.height), 'the close hit area clears 44px tall').toBeGreaterThanOrEqual(44 - 1);

  anchored(selectable.getBoundingClientRect().height, 'component.badge.size', 1, { canvasElement, label: 'the compact chip height' });
  anchored(close.getBoundingClientRect().width, 'icon.size.sm', 1, { canvasElement, label: 'the compact close width' });
  expect(doc.documentElement.scrollWidth, 'the document does not scroll sideways').toBeLessThanOrEqual(view.innerWidth + 1);
};

export const PhoneTouch320 = {
  globals: { viewport: { value: 'phone320', isRotated: false } },
  render,
  play,
};

export const PhoneTouch390 = {
  globals: { viewport: { value: 'phone390', isRotated: false } },
  render,
  play,
};
