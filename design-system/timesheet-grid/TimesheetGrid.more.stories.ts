/** Additional Storybook stories for TimesheetGrid locale formatting. */
// pt-BR rendering for force_locale: day headers and hours read in the locale format.
import { expect, userEvent } from 'storybook/test';
import { TimesheetGrid } from './TimesheetGrid';
import { columns, reset, rows } from './TimesheetGrid.fixtures';

const meta = {
  title: 'Data Grids/TimesheetGrid',
  component: TimesheetGrid,
  tags: ['!autodocs'],
  parameters: { layout: 'padded' },
};
export default meta;

const args = {
  id: 'ts-ptbr',
  rows,
  columns,
  status: 'draft' as const,
  editable: true,
  force_locale: 'pt-BR',
  onChange: () => undefined,
  onSubmit: () => Promise.resolve(),
};

export const ForceLocale = {
  args,
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    reset();
    // The first day column is written in pt-BR, where Monday is `seg.`, never `Mon`.
    const headers = Array.from(canvasElement.querySelectorAll<HTMLElement>('thead [data-part="column-header"]'));
    await expect(headers[1]?.textContent ?? '', 'the first day header renders in the pt-BR locale').toContain('seg.');
    // The week's hours read in the comma-decimal locale: Ana's 31.5 is written `31,5`.
    const subtotals = Array.from(canvasElement.querySelectorAll<HTMLElement>('[data-part="subtotal"]')).map((el) =>
      (el.textContent ?? '').trim(),
    );
    await expect(subtotals[0], 'the person subtotal is written in the pt-BR locale').toBe('31,5');
    // A comma-decimal entry is a value, not a typo: `7,5` in an empty cell is accepted.
    const empty = Array.from(canvasElement.querySelectorAll<HTMLInputElement>('tbody [data-part="cell"] input'))[15];
    await expect(empty, 'the blank person row carries a cell to type into').toBeDefined();
    await userEvent.type(empty, '7,5');
    await expect(empty.value, 'the comma-decimal entry is kept as typed').toBe('7,5');
    await expect(
      canvasElement.querySelector('[data-ui="timesheet-grid"]')?.getAttribute('data-state') ?? '',
      'a comma-decimal entry is not marked invalid',
    ).not.toContain('invalid');
  },
};
