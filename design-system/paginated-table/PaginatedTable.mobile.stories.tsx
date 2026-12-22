/** Mobile viewport stories for PaginatedTable card layout. */
import { expect, userEvent, waitFor } from 'storybook/test';
import { PaginatedTable } from './PaginatedTable';
import { columns } from './PaginatedTable.fixtures';
import type { Column, PageResult, Query } from '../types';

const meta = {
  title: 'Data Display/PaginatedTable',
  component: PaginatedTable,
  tags: ['!autodocs'],
  parameters: { layout: 'padded' },
};
export default meta;

const mobileColumns: Array<Column> = [
  { key: 'reference', header: 'Reference', narrow: 'title' },
  { key: 'customer', header: 'Customer', narrow: 'inline', truncate: { mobile: 12 } },
  { key: 'repository', header: 'Repository', narrow: 'value' },
];

const longRows = [
  {
    reference: 'ORD-2026-0001-very-long-reference-number-that-needs-the-complete-value-on-touch',
    customer: 'Platform Engineering Customer Success Team',
    repository: 'https://git.example.test/organisations/platform-engineering/repositories/very-long-repository-name',
  },
];

/** Return the single long row fixture page.
 *
 * @param _query - Table query (unused).
 * @returns Page result with long values.
 */
const dataSource = async (_query: Query): Promise<PageResult> => ({
  count: longRows.length,
  next: null,
  previous: null,
  results: longRows,
});

const args = {
  id: 'orders-phone',
  columns: mobileColumns,
  dataSource,
  rowKey: 'reference',
  tableAction: 'local' as const,
  pageSizeOptions: [10],
  narrow: { layout: 'card' as const, breakpoint: 'breakpoint.sm', labels: true },
};

/** Play that reveals truncated values by tap on mobile cards.
 *
 * @param props - Story play properties.
 * @returns Resolves when the assertions pass.
 */
const play = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const doc = canvasElement.ownerDocument;
  const view = doc.defaultView!;
  const root = canvasElement.querySelector('[data-ui="paginated-table"]') as HTMLElement;
  await waitFor(() => expect(root.querySelectorAll('[data-part="card"]').length, 'each row renders as a card').toBe(longRows.length));
  const title = root.querySelector('[data-part="card-title"]') as HTMLElement;
  expect(title.getAttribute('role'), 'a truncated title is a tap target').toBe('button');
  await userEvent.click(title);
  expect(title.textContent, 'tapping the title reveals the complete value').toBe(longRows[0]!.reference);

  const inline = root.querySelector('span[data-part="field-value"]') as HTMLElement;
  expect(inline.getAttribute('title'), 'the clamped value still carries its title').toBe(longRows[0]!.customer);
  await userEvent.click(inline);
  expect(inline.textContent, 'tapping the inline value reveals the complete value').toBe(longRows[0]!.customer);

  const value = root.querySelector('dd[data-part="field-value"]') as HTMLElement;
  await userEvent.click(value.querySelector('button') as HTMLButtonElement);
  expect(value.textContent, 'tapping the long value reveals the complete URL').toBe(longRows[0]!.repository);
  expect(root.scrollWidth, 'the cards do not scroll sideways').toBeLessThanOrEqual(root.clientWidth + 1);
  expect(doc.documentElement.scrollWidth, 'the document does not scroll sideways').toBeLessThanOrEqual(view.innerWidth + 1);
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
