/**
 * Geometry is a BAND around a declared reference, never a one-sided compare.
 */
import { expect, userEvent, waitFor } from 'storybook/test';
import { issued, exports, reset, selections } from './PaginatedTable.fixtures';
import { anchored, ownPart, motionSettled } from '../core/_kit/visual';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
/**
 * Returns the story's root element.
 *
 * @param c - The play context.
 * @returns The root element, or null when absent.
 */
const rootOf = (c: Ctx) => c.canvasElement.querySelector('[data-part="root"]') as HTMLElement | null;
/**
 * Return the play frame's document for portaled panel queries.
 *
 * @param c - The play context.
 * @returns Owner document.
 */
const docOf = (c: Ctx) => c.canvasElement.ownerDocument;
/**
 * Returns one part element by name.
 *
 * @param c - The play context.
 * @param name - The part name.
 * @returns The matching element, or null when absent.
 */
const partOf = (c: Ctx, name: string) =>
  (c.canvasElement.querySelector(`[data-part="${name}"]`) ??
    c.canvasElement.ownerDocument.querySelector(`[data-part="${name}"]`)) as HTMLElement | null;
/**
 * The table's OWN part of that name, not a composed checkbox's inner part.
 *
 * @param c - The play context.
 * @param name - The part name.
 * @returns The matching element, or null when absent.
 */
const ownOf = (c: Ctx, name: string) => ownPart(rootOf(c) ?? c.canvasElement, name, 'paginated-table');
/**
 * Returns the root's data-state attribute.
 *
 * @param c - The play context.
 * @returns The state attribute value, or an empty string.
 */
const stateOf = (c: Ctx) => rootOf(c)?.getAttribute('data-state') ?? '';
/**
 * Returns the body row elements.
 *
 * @param c - The play context.
 * @returns The body rows in document order.
 */
const bodyRows = (c: Ctx) => Array.from(c.canvasElement.querySelectorAll('tbody [data-part="row"]'));
/**
 * The row's first DATA cell, skipping the leading selection box when present.
 *
 * @param row - The row element.
 * @returns The trimmed cell text.
 */
const cellText = (row: Element) =>
  ([...row.querySelectorAll('[data-part="cell"]')].find((cell) => !cell.querySelector('[data-part="select"]'))?.textContent ?? '').trim();
/**
 * Whether an element is missing or hidden.
 *
 * @param el - The element to inspect.
 * @returns True when the element is absent or has the hidden attribute.
 */
const isHidden = (el: HTMLElement | null) => el === null || el.hasAttribute('hidden');
/**
 * Finds a button by its visible label within a scope.
 *
 * @param c - The play context.
 * @param label - The visible label text.
 * @param scope - The CSS selector scope.
 * @returns The matching button, or null when absent.
 */
const buttonByLabel = (c: Ctx, label: string, scope = '[data-part="trigger"]') =>
  Array.from(docOf(c).querySelectorAll<HTMLElement>(scope)).find((el) => (el.textContent ?? '').trim() === label) ?? null;

/**
 * The header CELL itself, keyed by column: the `th` is the sort control.
 *
 * @param c - The play context.
 * @param column - The column key.
 * @returns The header cell element, or null when absent.
 */
const headerCell = (c: Ctx, column: string) =>
  c.canvasElement.querySelector<HTMLElement>(`th[data-part="column-header"][data-column="${column}"]`);

/**
 * That column's own filter control, the only dialog trigger in the header cell.
 *
 * @param c - The play context.
 * @param column - The column key.
 * @returns The filter trigger, or null when absent.
 */
const headerFilter = (c: Ctx, column: string) =>
  headerCell(c, column)?.querySelector<HTMLElement>('button[aria-haspopup="dialog"]') ?? null;

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  /** The resting frame: the first page of the filtered set, its totals band, and a pager that counts them. */
  Default: async (ctx) => {
    // No reset here: the mount fetch IS the query under test.
    await waitFor(() => expect(bodyRows(ctx).length, 'the first page renders ten rows').toBe(10));
    // The fixture's own MSW handler answered: the frame is the rows, never the failure.
    await expect(isHidden(partOf(ctx, 'error')), 'the error frame is not the one showing').toBe(true);
    await expect(rootOf(ctx)!.getAttribute('aria-busy'), 'a settled table is not busy').toBeNull();
    await expect(stateOf(ctx), 'the settled frame carries no loading state').not.toContain('loading');
    // The width of a page is the page size the args declare, and the range says so.
    await expect((partOf(ctx, 'range')?.textContent ?? '').trim(), 'the range names the filtered total').toContain('24');
    await expect((partOf(ctx, 'page-indicator')?.textContent ?? '').trim(), 'the pager counts the pages of ten').toBe('1 / 3');
    // The totals band is the footer, and it carries one cell per column of the header.
    const table = ctx.canvasElement.querySelector('table[data-part="table"]')!;
    const head = table.querySelectorAll('thead tr > *').length;
    const foot = table.querySelectorAll('tfoot tr > *').length;
    await expect(foot, 'the totals band renders one cell per header cell').toBe(head);
    await expect(issued.at(-1)?.page, 'the first fetch asked for page one').toBe(1);
  },

  /** Loading replaces the body with the skeleton and announces itself; the rows of the last result are gone. */
  Loading: async (ctx) => {
    await waitFor(() => expect(stateOf(ctx), 'the in-flight frame is loading').toContain('loading'));
    await expect(rootOf(ctx)!.getAttribute('aria-busy'), 'a loading table is busy').toBe('true');
    await expect(partOf(ctx, 'skeleton'), 'the body is a skeleton, never the stale rows').not.toBeNull();
    const body = bodyRows(ctx);
    await expect(body.length, 'the body reserves rows while it loads').toBe(4);
    await expect(
      body.every((row) => row.querySelector('[data-part="skeleton"]') !== null),
      'every reserved row is the skeleton: no stale record is drawn as though it were the new result',
    ).toBe(true);
    await expect(partOf(ctx, 'table'), 'the header stays in the frame while loading').not.toBeNull();
  },

  /** Empty: the body is replaced by the empty state, and the header stays for the screen reader. */
  Empty: async (ctx) => {
    await waitFor(() => expect(stateOf(ctx), 'a zero-row result is the empty state').toContain('empty'));
    await expect(isHidden(partOf(ctx, 'empty')), 'the empty part is the one showing').toBe(false);
    await expect(partOf(ctx, 'table'), 'the header stays in the frame when empty').not.toBeNull();
    await expect(bodyRows(ctx).length, 'an empty result renders no row').toBe(0);
  },

  /** Error: the failure replaces the body and offers the retry, which re-runs the last request. */
  Error: async (ctx) => {
    await waitFor(() => expect(stateOf(ctx), 'a rejected fetch is the error state').toContain('error'));
    await expect(isHidden(partOf(ctx, 'error')), 'the error part is the one showing').toBe(false);
    await expect(bodyRows(ctx).length, 'a failed fetch leaves no rows behind').toBe(0);
    const before = issued.length;
    const retry = buttonByLabel(ctx, 'Retry');
    await expect(retry, 'the error state carries its retry').not.toBeNull();
    await userEvent.click(retry!);
    await waitFor(() => expect(issued.length, 'retry re-runs the request').toBeGreaterThan(before));
  },

  /** SortedAsc: a click on the header CELL sorts server-side and resets to page one. */
  SortedAsc: async (ctx) => {
    reset();
    await waitFor(() => expect(bodyRows(ctx).length).toBe(10));
    const reference = headerCell(ctx, 'reference');
    await expect(reference, 'the Reference header is a header cell').not.toBeNull();
    // Click the th itself at its centre: no button sits under it to swallow activation.
    await userEvent.click(reference!);
    await waitFor(() => expect(stateOf(ctx), 'the sort direction is on the root').toContain('sorted-asc'));
    await expect(issued.at(-1)?.sort, 'the query carries the sort, not a sorted array').toEqual({ field: 'reference', dir: 'asc' });
    await expect(issued.at(-1)?.page, 'a sort starts again at page one').toBe(1);
    await waitFor(() => expect(cellText(bodyRows(ctx)[0]), 'the first row is the ascending first').toBe('ORD-0001'));
  },

  /** SortedDesc: a second activation of the same header toggles the direction. */
  SortedDesc: async (ctx) => {
    reset();
    await waitFor(() => expect(bodyRows(ctx).length).toBe(10));
    await userEvent.click(headerCell(ctx, 'reference')!);
    await waitFor(() => expect(stateOf(ctx)).toContain('sorted-asc'));
    await userEvent.click(headerCell(ctx, 'reference')!);
    await waitFor(() => expect(stateOf(ctx), 'the same header toggles to descending').toContain('sorted-desc'));
    await expect(issued.at(-1)?.sort, 'the toggled direction is what the server receives').toEqual({ field: 'reference', dir: 'desc' });
    await waitFor(() => expect(cellText(bodyRows(ctx)[0]), 'the first row is the descending first').toBe('ORD-0024'));
  },

  /** Filtered: the panel commits a filter, the chip names it, and the fetch carries it. */
  Filtered: async (ctx) => {
    reset();
    await waitFor(() => expect(bodyRows(ctx).length).toBe(10));
    // No shared Filter button survives; each column header opens its own.
    await expect(buttonByLabel(ctx, 'Filter'), 'the toolbar carries no shared filters trigger').toBeNull();
    const open = headerFilter(ctx, 'customer');
    await expect(open, 'the Customer header carries its own filter control').not.toBeNull();
    await userEvent.click(open!);
    const panel = ctx.canvasElement.ownerDocument.querySelector<HTMLElement>('[data-part="panel"][role="dialog"]:not([id])');
    await expect(panel?.getAttribute('data-column'), 'the panel is keyed to the column whose funnel opened it').toBe('customer');
    await expect(
      panel!.querySelectorAll('input[type="text"]').length,
      'the panel holds that columns filters alone, not every filterable column',
    ).toBe(1);
    // The field is the library's InputText: its control carries the -control suffix.
    const field = ctx.canvasElement.ownerDocument.getElementById('orders-filtered-filter-customer-control') as HTMLInputElement | null;
    await expect(field, 'the filter panel holds the column it belongs to').not.toBeNull();
    await userEvent.type(field!, 'alex');
    await userEvent.click(buttonByLabel(ctx, 'Apply', '[data-part="action"]')!);
    await waitFor(() => expect(stateOf(ctx), 'an active filter is on the root').toContain('filtered'));
    await expect(issued.at(-1)?.filters, 'filters run API-side').toEqual([{ field: 'customer', op: 'contains', value: 'alex' }]);
    await expect(issued.at(-1)?.page, 'a filter starts again at page one').toBe(1);
    await expect(partOf(ctx, 'filter-chip'), 'the active filter shows as a chip').not.toBeNull();
    // Customer alex appears on four records; the body draws exactly those.
    await waitFor(() => expect(bodyRows(ctx).length, 'the filtered set is the four matching records').toBe(4));
    await expect((partOf(ctx, 'range')?.textContent ?? '').trim(), 'the range counts the filtered set, not the page').toContain('4');
  },

  /** LoadingMore: the sentinel requests the next page with the same query, and the frame says so. */
  LoadingMore: async (ctx) => {
    reset();
    await waitFor(() => expect(bodyRows(ctx).length, 'the first page arrives before any more is asked for').toBe(10));
    await waitFor(() => expect(stateOf(ctx), 'the second page is in flight').toContain('loading-more'), { timeout: 5000 });
    await expect(rootOf(ctx)!.getAttribute('aria-busy'), 'a loading-more frame is busy').toBe('true');
    const more = issued.at(-1);
    await expect(more?.page, 'the sentinel asks for the next page').toBe(2);
    await expect(more?.sort ?? null, 'the next page reuses the same query').toBeNull();
  },

  /** End: the last page loaded, the sentinel stops and the status says how many rows that was. */
  End: async (ctx) => {
    reset();
    await waitFor(() => expect(stateOf(ctx), 'a fully loaded run is the end state').toContain('end'));
    await expect(isHidden(partOf(ctx, 'pager')), 'infinite mode renders no pager').toBe(true);
    await expect((ownOf(ctx, 'status')?.textContent ?? '').trim(), 'the status names the loaded total').toContain('All 24 rows loaded');
    await expect(bodyRows(ctx).length, 'every record of the single page is drawn').toBe(24);
  },

  /** Selected: the row checkbox puts the row in the selected state and emits the selection. */
  Selected: async (ctx) => {
    reset();
    await waitFor(() => expect(bodyRows(ctx).length).toBe(10));
    const box = bodyRows(ctx)[0].querySelector('[data-part="select"]') as HTMLInputElement;
    await expect(box, 'a selectable row carries its checkbox').not.toBeNull();
    // Hit-test the centre so no overlay swallows the click, then click the hit target.
    const rect = box.getBoundingClientRect();
    const hit = ctx.canvasElement.ownerDocument.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2);
    await expect(hit, 'the checkbox is the element a real click at its centre lands on').toBe(box);
    await userEvent.click(hit as Element);
    await waitFor(() => expect(stateOf(ctx), 'a chosen row puts the table in the selected state').toContain('selected'));
    await expect(selections.at(-1), 'the selection is the chosen row identity').toEqual({ ids: ['ORD-0001'], all: false, query: null });
    await expect(bodyRows(ctx)[0].getAttribute('data-state'), 'the chosen row carries the state itself').toContain('selected');
    // Once per click: a second centre click clears the row without double-toggle.
    await userEvent.click(hit as Element);
    await waitFor(() => expect(bodyRows(ctx)[0].getAttribute('data-state'), 'a second click clears the chosen row').toBeNull());
    await expect(selections.at(-1), 'the second click emits the empty selection').toEqual({ ids: [], all: false, query: null });
    await expect(stateOf(ctx), 'nothing chosen leaves the table out of its selected state').not.toContain('selected');
  },

  /** Geometry: the wide frame draws the grid, and the totals band sits on the header's own columns. */
  Geometry: async (ctx) => {
    await waitFor(() => expect(bodyRows(ctx).length).toBe(10));
    const table = ctx.canvasElement.querySelector('table[data-part="table"]')!;
    const headers = Array.from(table.querySelectorAll<HTMLElement>('thead tr > th'));
    const footers = Array.from(table.querySelectorAll<HTMLElement>('tfoot tr > *'));
    await expect(partOf(ctx, 'card'), 'above the breakpoint the grid is the frame, never the cards').toBeNull();
    await expect(footers.length, 'the totals band carries one cell per column').toBe(headers.length);
    // Both bands agree cell by cell; a tfoot omitting the leading column shifts by one.
    await motionSettled(ctx);
    for (let i = 0; i < headers.length; i += 1) {
      const header = headers[i].getBoundingClientRect();
      const total = footers[i].getBoundingClientRect();
      const sameStart = Math.abs(total.left - header.left) <= 1;
      await expect(sameStart, `the totals cell ${i} starts where header cell ${i} starts`).toBe(true);
      anchored(total.right, header.right, 1, { ...ctx, label: `the totals cell ${i} ends where header cell ${i} ends` });
    }
  },

  /** Infinite: no pager, and the sentinel appends the next page to the rows already drawn. */
  Infinite: async (ctx) => {
    reset();
    await waitFor(() => expect(bodyRows(ctx).length, 'the first page renders').toBe(10));
    await waitFor(() => expect(bodyRows(ctx).length, 'the sentinel appends the next page').toBeGreaterThan(10), { timeout: 5000 });
    await expect(isHidden(partOf(ctx, 'pager')), 'infinite mode renders no pager').toBe(true);
    await expect(cellText(bodyRows(ctx)[0]), 'the appended page continues the same list').toBe('ORD-0001');
  },

  /** Selectable: a checkbox per row, the two scopes above them, and one payload per change. */
  Selectable: async (ctx) => {
    reset();
    await waitFor(() => expect(bodyRows(ctx).length).toBe(10));
    await expect(ctx.canvasElement.querySelectorAll('tbody [data-part="select"]').length, 'a selectable table carries a checkbox per row').toBe(10);
    const all = ctx.canvasElement.querySelector('thead [data-part="select"]') as HTMLInputElement | null;
    await expect(all, 'the page box sits in the header cell of the selection column').not.toBeNull();

    // The offer sits above the grid, so no column header is widened by it.
    await expect(
      all!.closest('th')?.querySelector('[data-part="trigger"]'),
      'no offer sits in a header cell -- inside one it sizes the column it is drawn in',
    ).toBeNull();

    // Page box vs whole-result offer: names state the scope before selection.
    await expect(all!.getAttribute('aria-label'), 'the page box counts the page it answers for').toBe('Select all 10 rows on this page');
    const offer = buttonByLabel(ctx, 'Select all 24 rows', '[data-part="toolbar"] [data-part="trigger"]');
    await expect(offer, 'the matching offer is drawn in the toolbar, above the grid').not.toBeNull();
    await expect(offer!.getAttribute('aria-pressed'), 'the offer is not pressed before it is taken').toBe('false');
    await expect((partOf(ctx, 'page-indicator')?.textContent ?? '').trim(), 'the set the offer names spans three pages of ten').toBe('1 / 3');

    const allRect = all!.getBoundingClientRect();
    const allHit = ctx.canvasElement.ownerDocument.elementFromPoint(allRect.left + allRect.width / 2, allRect.top + allRect.height / 2);
    await expect(allHit, 'the page box is the element a real click at its centre lands on').toBe(all);
    await userEvent.click(allHit as Element);
    await waitFor(() => expect(stateOf(ctx)).toContain('selected'));
    await expect((selections.at(-1) as { ids: string[] }).ids.length, 'the page box selects the page').toBe(10);

    // The second scope names the whole query, never ten ids, so the caller resolves it.
    await userEvent.click(offer!);
    await waitFor(() => expect(offer!.getAttribute('aria-pressed'), 'the offer reads as pressed once it is taken').toBe('true'));
    const scope = selections.at(-1) as { ids: unknown; all: boolean; query: { pageSize: number } | null };
    await expect(scope.all, 'the selection is the whole matching set, not a page of ids').toBe(true);
    await expect(scope.ids, 'a scope the table cannot enumerate names no ids').toBeNull();
    await expect(scope.query?.pageSize, 'the scope carries the query that defines the set').toBe(10);

    // Page two is included without a second click, proving the query scope.
    await userEvent.click(buttonByLabel(ctx, 'Next', '[data-part="page-button"]')!);
    // Page two is slow in the fixture; that in-flight window shows loading-more.
    await waitFor(() => expect(cellText(bodyRows(ctx)[0]), 'page two is drawn').toBe('ORD-0011'), { timeout: 5000 });
    await expect(
      (bodyRows(ctx)[0].querySelector('[data-part="select"]') as HTMLInputElement).checked,
      'a row of page two is in the set the offer took',
    ).toBe(true);
    await expect(stateOf(ctx), 'the frame is still in its selected state after the page move').toContain('selected');

    // Export receives the same scope; a truncated id list would be the defect.
    await userEvent.click(ctx.canvasElement.querySelector('[aria-label="Export CSV"]') as HTMLElement);
    const sent = exports.at(-1);
    await expect(sent?.format, 'the export control handed the sink its own format').toBe('csv');
    await expect(sent?.selection.all, 'the export was handed the whole matching set').toBe(true);
    await expect(sent?.selection.ids, 'the export was not handed an empty id list').toBeNull();
    await expect(sent?.selection.query?.pageSize, 'the export carries the query that defines what to export').toBe(10);
  },
};
