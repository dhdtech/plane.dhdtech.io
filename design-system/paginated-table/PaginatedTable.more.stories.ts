/**
 * The local frame (`tableAction: 'local'`), which the generated file cannot emit.
 *
 * Local mode holds every row in memory: dataSource answers once with every row, and sort, filter
 * and paging happen in memory. Both halves are asserted here: one request, the first page of a
 * paged set, and a filter narrowing it to one page without a second request.
 *
 * The other story here is the `toolbarActions` slot, which the generator emits no frame for.
 */
import { expect, userEvent, waitFor } from 'storybook/test';
import { PaginatedTable } from '../index';
import { dataSourceLocal, handlers, issued, stateArgs, toolbarActions } from './PaginatedTable.fixtures';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
/**
 * Find the first element with the given data-part inside the story canvas.
 *
 * @param c - Story context containing the canvas.
 * @param name - The data-part name.
 * @returns The matching element, or null.
 */
const part = (c: Ctx, name: string) => c.canvasElement.querySelector(`[data-part="${name}"]`) as HTMLElement | null;
/**
 * List the body rows drawn by the table.
 *
 * @param c - Story context containing the canvas.
 * @returns The row elements.
 */
const bodyRows = (c: Ctx) => Array.from(c.canvasElement.querySelectorAll('tbody [data-part="row"]'));
/** Drawn, not merely attributed: `page-size` and its siblings sit inside the pager's own `hidden` wrapper, so
 *  the question that matters is whether the browser paints them, which `checkVisibility` answers and
 *  `hasAttribute` does not.
 *
 *  @param el - Element to test.
 *  @returns Whether the element is painted.
 */
const drawn = (el: HTMLElement | null) => el !== null && el.checkVisibility();

const meta = {
  title: 'Data Display/PaginatedTable',
  component: PaginatedTable,
  parameters: { layout: 'padded', ds: { id: 'paginated-table' } },
};
export default meta;

/** Local: every row of the one result is held in memory and paged by the table; filtering narrows in memory. */
export const Local = {
  args: { ...stateArgs.default, id: 'orders-local', dataSource: dataSourceLocal, tableAction: 'local' },
  parameters: { layout: 'padded', ds: { id: 'paginated-table' }, msw: { handlers: handlers.data as unknown[] } },
  play: async (ctx: Ctx) => {
    // One request whose answer is the whole set: 24 rows paged 10 at a time.
    await waitFor(() => expect(bodyRows(ctx).length, 'local mode draws the first page of the held set').toBe(10));
    const calls = issued.length;
    await expect(calls, 'the whole set arrives in one request').toBe(1);
    await expect(issued.at(-1)?.page, 'that one request is page one').toBe(1);
    // 24 rows over a page size of 10 spans pages, so the pager parts are drawn.
    for (const name of ['pager', 'page-size', 'page-indicator', 'go-to']) {
      await expect(part(ctx, name), `the ${name} part stays in the frame`).not.toBeNull();
      await expect(drawn(part(ctx, name)), `local mode draws the ${name} when rows span pages`).toBe(true);
    }
    await expect(
      (part(ctx, 'range')?.textContent ?? '').trim(),
      'the range states the held rows, not the page',
    ).toContain('24');

    // Customer `alex` holds 4 rows; filtering narrows in memory without a new request.
    const open = ctx.canvasElement.querySelector<HTMLElement>('th[data-column="customer"] button[aria-haspopup="dialog"]');
    await expect(open, 'the Customer header carries its own filter control').not.toBeNull();
    await userEvent.click(open!);
    const field = ctx.canvasElement.ownerDocument.querySelector('#orders-local-filter-customer-control') as HTMLInputElement | null;
    await expect(field, 'the filter panel holds the column whose funnel opened it').not.toBeNull();
    await userEvent.type(field!, 'alex');
    const apply = Array.from(ctx.canvasElement.ownerDocument.querySelectorAll<HTMLElement>('[data-part="action"]')).find(
      (el) => (el.textContent ?? '').trim() === 'Apply',
    );
    await userEvent.click(apply!);

    await waitFor(() => expect(bodyRows(ctx).length, 'the filter narrows the rows already in memory').toBe(4));
    await expect(issued.length, 'a local filter issues no second request').toBe(calls);
    await expect(drawn(part(ctx, 'pager')), 'four filtered rows fit one page and hide the pager').toBe(false);
  },
};

/** The `toolbarActions` slot: the page's own controls join the table's in the one trailing group, ahead
 *  of the Columns trigger and beside the export triggers -- placed by the table, owned by the page. */
export const ToolbarActions = {
  args: { ...stateArgs.default, id: 'orders-toolbar', toolbarActions },
  parameters: { layout: 'padded', ds: { id: 'paginated-table' }, msw: { handlers: handlers.data as unknown[] } },
  play: async (ctx: Ctx) => {
    await waitFor(() => expect(bodyRows(ctx).length, 'the resting frame draws its rows').toBe(10));

    // Find injected controls by their Button label text; nothing else stamps them.
    const labelled = (name: string) =>
      Array.from(ctx.canvasElement.querySelectorAll<HTMLElement>('button')).find(
        (el) => (el.querySelector('[data-part="label"]')?.textContent ?? '').trim() === name,
      ) ?? null;

    const pageActions = labelled('Page actions');
    const pageNote = labelled('Page note');
    const columnsTrigger = labelled('Columns');
    await expect(pageActions, "the page's first action is in the frame").not.toBeNull();
    await expect(pageNote, "the page's second action is in the frame").not.toBeNull();
    await expect(columnsTrigger, "the table's own Columns trigger is in the frame").not.toBeNull();

    // Placed, not just accepted: both are drawn inside the toolbar.
    const toolbar = part(ctx, 'toolbar');
    await expect(drawn(pageActions), "the page's first action is drawn").toBe(true);
    await expect(drawn(pageNote), "the page's second action is drawn").toBe(true);
    await expect(toolbar!.contains(pageActions), "the page's first action is drawn inside the toolbar").toBe(true);
    await expect(toolbar!.contains(pageNote), "the page's second action is drawn inside the toolbar").toBe(true);

    // The declared order, read off the document not the passed array.
    await expect(
      pageActions!.compareDocumentPosition(pageNote!) & Node.DOCUMENT_POSITION_FOLLOWING,
      "the page's controls keep the order the page declared",
    ).toBe(Node.DOCUMENT_POSITION_FOLLOWING);

    // Page controls lead the group; the table's own controls keep its end.
    await expect(
      pageActions!.compareDocumentPosition(columnsTrigger!) & Node.DOCUMENT_POSITION_FOLLOWING,
      "the page's first action precedes the Columns trigger",
    ).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    await expect(
      pageNote!.compareDocumentPosition(columnsTrigger!) & Node.DOCUMENT_POSITION_FOLLOWING,
      "the page's second action precedes the Columns trigger too",
    ).toBe(Node.DOCUMENT_POSITION_FOLLOWING);

    // All controls share one group; exports sit behind IconButton's tooltip wrapper.
    const exportPdf = ctx.canvasElement.querySelector<HTMLElement>('button[aria-label="Export PDF"]');
    const exportCsv = ctx.canvasElement.querySelector<HTMLElement>('button[aria-label="Export CSV"]');
    await expect(exportPdf, 'the export controls are in the frame').not.toBeNull();
    await expect(exportCsv, 'both export controls are in the frame').not.toBeNull();
    const group = pageActions!.parentElement;
    await expect(pageNote!.parentElement, "the page's two actions share one group").toBe(group);
    await expect(group!.contains(exportPdf), 'Export PDF is drawn in that same group').toBe(true);
    await expect(group!.contains(exportCsv), 'Export CSV is drawn in that same group too').toBe(true);
    await expect(
      group!.contains(columnsTrigger!),
      "that group is the table's trailing one: it holds the Columns trigger as well",
    ).toBe(true);
  },
};
