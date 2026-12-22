/**
 * Local-mode paging and pager visibility for PaginatedTable: the pager is drawn
 * only when rows exceed the active page size, and a filter leaving one page resets
 * to page one. Stories omit `selectable` and `onExport`, so neither renders.
 */
import { expect, userEvent, waitFor } from 'storybook/test';
import { PaginatedTable } from '../index';
import { columns, handlers } from './PaginatedTable.fixtures';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
/**
 * Find one named part element.
 * @param c - Story context.
 * @param name - Part name.
 * @returns The named part element.
 */
const part = (c: Ctx, name: string) => c.canvasElement.querySelector(`[data-part="${name}"]`) as HTMLElement | null;
/**
 * Find every body row in the table.
 * @param c - Story context.
 * @returns Every body row in the table.
 */
const bodyRows = (c: Ctx) => Array.from(c.canvasElement.querySelectorAll('tbody [data-part="row"]'));
/**
 * Report whether an element exists and is visible.
 * @param el - Element to inspect.
 * @returns True when an element exists and is visible.
 */
const drawn = (el: HTMLElement | null) => el !== null && el.checkVisibility();
/**
 * Find a button by its aria-label.
 * @param c - Story context.
 * @param label - Accessible label.
 * @returns The button by its aria-label.
 */
const button = (c: Ctx, label: string) =>
  c.canvasElement.querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`);

/**
 * Build synthetic order rows for local paging tests.
 * @param count - Number of rows.
 * @param firstCustomer - Customer for the first three rows.
 * @param restCustomer - Customer for the remaining rows.
 * @returns The generated rows.
 */
const makeRows = (count: number, firstCustomer: string, restCustomer: string): Array<Record<string, unknown>> =>
  Array.from({ length: count }, (_, i) => {
    const n = i + 1;
    return {
      reference: `ORD-${String(n).padStart(4, '0')}`,
      customer: i < 3 ? firstCustomer : restCustomer,
      status: 'Paid',
      channel: 'Web',
      amount: 1200 + n * 137.45,
      hours: 4 + (n % 17),
      due: '2026-03-02',
      created: '2026-01-03',
    };
  });

/**
 * Build a local data source returning the given rows.
 * @param data - Rows to return.
 * @returns The local data source.
 */
const localSource = (data: Array<Record<string, unknown>>) => async () => ({
  count: data.length,
  next: null,
  previous: null,
  results: data,
});

/**
 * Build the shared table props for a local-mode story.
 * @param id - Table id.
 * @param data - Rows to serve.
 * @returns The shared table props.
 */
const localArgs = (id: string, data: Array<Record<string, unknown>>) => ({
  id,
  columns: columns.slice(0, 4),
  dataSource: localSource(data),
  rowKey: 'reference',
  tableAction: 'local' as const,
  pageSizeOptions: [10],
});

/**
 * Open the customer filter, type a value and apply it.
 * @param ctx - Story context.
 * @param id - Table id.
 * @param value - Filter text to type.
 * @returns Resolves when the action completes.
 */
const applyCustomerFilter = async (ctx: Ctx, id: string, value: string) => {
  const open = ctx.canvasElement.querySelector<HTMLElement>('th[data-column="customer"] button[aria-haspopup="dialog"]');
  await expect(open, 'the Customer header carries its own filter control').not.toBeNull();
  await userEvent.click(open!);
  const field = ctx.canvasElement.ownerDocument.querySelector(`#${id}-filter-customer-control`) as HTMLInputElement | null;
  await expect(field, 'the filter panel holds the column whose funnel opened it').not.toBeNull();
  await userEvent.type(field!, value);
  const apply = Array.from(ctx.canvasElement.ownerDocument.querySelectorAll<HTMLElement>('[data-part="action"]')).find(
    (el) => (el.textContent ?? '').trim() === 'Apply',
  );
  await userEvent.click(apply!);
};

const meta = {
  title: 'Data Display/PaginatedTable',
  component: PaginatedTable,
  parameters: { layout: 'padded', ds: { id: 'paginated-table' } },
};
export default meta;

/** A three-row local set with a page size of ten fits one page: no pager, no selection, no export. */
export const LocalSmallNoPager = {
  args: localArgs('orders-local-small', makeRows(3, 'Alex Moreau', 'Bianca Reis')),
  parameters: { layout: 'padded', ds: { id: 'paginated-table' }, msw: { handlers: handlers.data as unknown[] } },
  play: async (ctx: Ctx) => {
    await waitFor(() => expect(bodyRows(ctx).length, 'all three rows render').toBe(3));
    await expect(part(ctx, 'pager'), 'the pager part stays in the frame').not.toBeNull();
    await expect(drawn(part(ctx, 'pager')), 'three rows fit the page size and draw no pager').toBe(false);
    await expect(
      ctx.canvasElement.querySelectorAll('[data-part="select"]').length,
      'omitted selectable draws no selection controls',
    ).toBe(0);
    await expect(button(ctx, 'Export PDF'), 'omitted onExport draws no PDF export').toBeNull();
    await expect(button(ctx, 'Export CSV'), 'omitted onExport draws no CSV export').toBeNull();
  },
};

/** Fourteen local rows over a page size of ten: pager visible, Next advances to the four-row tail. */
export const LocalPagedRows = {
  args: localArgs('orders-local-paged', makeRows(14, 'Bianca Reis', 'Bianca Reis')),
  parameters: { layout: 'padded', ds: { id: 'paginated-table' }, msw: { handlers: handlers.data as unknown[] } },
  play: async (ctx: Ctx) => {
    await waitFor(() => expect(bodyRows(ctx).length, 'the first page draws ten rows').toBe(10));
    await expect(drawn(part(ctx, 'pager')), 'fourteen rows over ten draw the pager').toBe(true);
    await expect((part(ctx, 'range')?.textContent ?? '').trim(), 'the range states the first page').toContain('1–10');
    await expect((part(ctx, 'page-indicator')?.textContent ?? '').trim(), 'the pager counts two pages').toBe('1 / 2');
    const next = button(ctx, 'Next');
    await expect(next, 'the pager carries a Next control').not.toBeNull();
    await expect(next!.disabled, 'Next is enabled on the first page').toBe(false);

    await userEvent.click(next!);
    await waitFor(() => expect(bodyRows(ctx).length, 'the second page draws the remaining four rows').toBe(4));
    await expect((part(ctx, 'range')?.textContent ?? '').trim(), 'the range states the second page').toContain('11–14');
    await expect((part(ctx, 'page-indicator')?.textContent ?? '').trim(), 'the pager is on page two').toBe('2 / 2');
    await expect(button(ctx, 'Previous')!.disabled, 'Previous is enabled on the second page').toBe(false);
    await expect(button(ctx, 'Next')!.disabled, 'Next is disabled on the last page').toBe(true);
    await expect(
      ctx.canvasElement.querySelectorAll('[data-part="select"]').length,
      'omitted selectable draws no selection controls',
    ).toBe(0);
    await expect(button(ctx, 'Export PDF'), 'omitted onExport draws no PDF export').toBeNull();
    await expect(button(ctx, 'Export CSV'), 'omitted onExport draws no CSV export').toBeNull();
  },
};

/** Filtering a paged local set down to three rows resets to page one and hides the pager. */
export const LocalFilterReset = {
  args: localArgs('orders-local-filter-reset', makeRows(14, 'Alex Moreau', 'Bianca Reis')),
  parameters: { layout: 'padded', ds: { id: 'paginated-table' }, msw: { handlers: handlers.data as unknown[] } },
  play: async (ctx: Ctx) => {
    await waitFor(() => expect(bodyRows(ctx).length, 'the first page draws ten rows').toBe(10));
    await userEvent.click(button(ctx, 'Next')!);
    await waitFor(() => expect(bodyRows(ctx).length, 'the second page draws the remaining four rows').toBe(4));

    await applyCustomerFilter(ctx, 'orders-local-filter-reset', 'alex');
    await waitFor(() => expect(bodyRows(ctx).length, 'the filter leaves the three matching rows').toBe(3));
    await expect(drawn(part(ctx, 'pager')), 'three filtered rows fit one page and hide the pager').toBe(false);
    await expect((part(ctx, 'page-indicator')?.textContent ?? '').trim(), 'the page clamps back to page one').toBe('1 / 1');
    await expect((part(ctx, 'range')?.textContent ?? '').trim(), 'the range states the filtered set').toContain('1–3');
  },
};

/** The clickable row: the row itself opens, keyboard Enter/Space activates it, and a control inside it
 *  keeps its own press instead of opening the row underneath. */
const clickedRows: Array<Record<string, unknown>> = [];

export const RowClick = {
  args: {
    ...localArgs('orders-row-click', makeRows(3, 'Alex Moreau', 'Bianca Reis')),
    rowActions: [{ id: 'open', label: 'Open' }],
    onRowClick: (row: Record<string, unknown>) => {
      clickedRows.push(row);
    },
  },
  parameters: { layout: 'padded', ds: { id: 'paginated-table' }, msw: { handlers: handlers.data as unknown[] } },
  play: async (ctx: Ctx) => {
    clickedRows.length = 0;
    await waitFor(() => expect(bodyRows(ctx).length, 'all three rows render').toBe(3));
    const first = bodyRows(ctx)[0];
    await expect(first.getAttribute('data-clickable'), 'the row declares itself clickable').toBe('true');
    await expect(first.className, 'the clickable row carries the pointer cursor').toContain('cursor-pointer');
    await expect(first.getAttribute('tabindex'), 'the clickable row is focusable').toBe('0');

    await userEvent.click(first);
    await expect(clickedRows.length, 'clicking the row opens it').toBe(1);
    await expect(String(clickedRows[0].reference), 'the row handed back is the clicked one').toBe('ORD-0001');

    const actionButton = first.querySelector('button[data-part="row-actions"]') as HTMLElement | null;
    await expect(actionButton, 'the row-actions control is in the row').not.toBeNull();
    await userEvent.click(actionButton!);
    await expect(clickedRows.length, 'a control inside the row keeps its own press').toBe(1);
    await userEvent.keyboard('{Escape}');

    first.focus();
    await userEvent.keyboard('{Enter}');
    await expect(clickedRows.length, 'Enter activates the focused row').toBe(2);
    await userEvent.keyboard(' ');
    await expect(clickedRows.length, 'Space activates the focused row').toBe(3);
  },
};

/** A caller-configured empty state: its own icon, title and description replace the stock message. */
export const CustomEmptyState = {
  args: {
    ...localArgs('orders-empty-custom', []),
    emptyIcon: 'folder',
    emptyTitle: 'No orders yet',
    emptyDescription: 'Create an order to see it listed here.',
  },
  parameters: { layout: 'padded', ds: { id: 'paginated-table' }, msw: { handlers: handlers.data as unknown[] } },
  play: async (ctx: Ctx) => {
    await waitFor(() => expect(drawn(part(ctx, 'empty')), 'an empty result draws the empty state').toBe(true));
    const empty = part(ctx, 'empty')!;
    await expect(empty.querySelector('h2')?.textContent, 'the caller title renders').toBe('No orders yet');
    await expect(empty.querySelector('p')?.textContent, 'the caller description renders').toBe('Create an order to see it listed here.');
    await expect(empty.querySelector('[data-part="icon"]'), 'the caller icon renders').not.toBeNull();
  },
};
