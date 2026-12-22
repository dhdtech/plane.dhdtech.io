/**
 * Mobile story frames for the TimesheetGrid component.
 */
import { expect, waitFor } from 'storybook/test';
import { TimesheetGrid } from './TimesheetGrid';
import { columns, reset, rows, stateArgs } from './TimesheetGrid.fixtures';

const meta = {
  title: 'Data Grids/TimesheetGrid',
  component: TimesheetGrid,
  tags: ['!autodocs'],
  parameters: { layout: 'padded' },
};
export default meta;

/**
 * Assert the phone card layout, touch targets, subtotals and no horizontal scroll.
 *
 * @param props - Story canvas context.
 * @returns Promise that resolves when assertions finish.
 */
const play = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  reset();
  const doc = canvasElement.ownerDocument;
  const view = doc.defaultView!;
  const root = canvasElement.querySelector('[data-ui="timesheet-grid"]') as HTMLElement;
  await waitFor(() => expect(root.querySelectorAll('[data-part="row"]').length, 'one card per person').toBe(rows.length));
  expect(root.querySelector('table'), 'the phone frame is cards, not a table').toBeNull();
  expect(root.querySelector('[data-scroll-container]'), 'no horizontal scroll container on phone').toBeNull();

  const cells = Array.from(root.querySelectorAll<HTMLElement>('[data-part="cell"]'));
  expect(cells.length, 'one cell per person-day').toBe(rows.length * columns.length);
  for (const cell of cells) {
    expect(cell.getBoundingClientRect().height, 'the cell row clears 44px').toBeGreaterThanOrEqual(44 - 1);
    const input = cell.querySelector('input') as HTMLInputElement;
    const box = input.getBoundingClientRect();
    expect(box.width, 'the edit target clears 44px wide').toBeGreaterThanOrEqual(44 - 1);
    expect(box.height, 'the edit target clears 44px tall').toBeGreaterThanOrEqual(44 - 1);
  }
  const subtotals = Array.from(root.querySelectorAll('[data-part="subtotal"]')).map((el) => (el.textContent ?? '').trim());
  expect(subtotals, 'each person card carries its subtotal').toHaveLength(rows.length);
  expect(subtotals[0], 'the first person subtotal is preserved').toBe('31.5');
  const totals = Array.from(root.querySelectorAll('[data-part="total"]')).map((el) => (el.textContent ?? '').trim());
  expect(totals[0], 'the footer card carries the first day total').toContain('18');
  expect(root.scrollWidth, 'the grid does not scroll sideways').toBeLessThanOrEqual(root.clientWidth + 1);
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
