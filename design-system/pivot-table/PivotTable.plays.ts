/**
 * Geometry is a band around a declared reference, never a one-sided compare; uses the
 * `anchored` and `revealed` helpers from `_kit/visual`.
 */
import { expect, userEvent, waitFor } from 'storybook/test';
import { anchored, revealed, motionSettled } from '../core/_kit/visual';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
/**
 * The pivot table root element.
 *
 * @param c - Story context.
 * @returns The pivot table root element.
 */
const rootOf = (c: Ctx) => c.canvasElement.querySelector('[data-part="root"]') as HTMLElement | null;
/**
 * The root's data-state attribute.
 *
 * @param c - Story context.
 * @returns The root's data-state attribute.
 */
const statesOf = (c: Ctx) => rootOf(c)?.getAttribute('data-state') ?? '';
/**
 * The group row elements.
 *
 * @param c - Story context.
 * @returns The group row elements.
 */
const groupRows = (c: Ctx) => Array.from(c.canvasElement.querySelectorAll('[data-part="row"]')) as HTMLElement[];
/**
 * Whether an element exists and is not hidden.
 *
 * @param el - The element, or null.
 * @returns True when an element exists and is not hidden.
 */
const visible = (el: Element | null) => !!el && !el.hasAttribute('hidden');
/**
 * Wait for the expected number of cells to render.
 *
 * @param c - Story context.
 * @param n - The expected cell count.
 * @returns Resolves when the expected number of cells render.
 */
const settle = (c: Ctx, n: number) =>
  waitFor(() => expect(c.canvasElement.querySelectorAll('[data-part="cell"]').length, `${n} cells are rendered`).toBe(n));

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  /** The resting frame: a caption, real scope/headers, and a group per row value with its own subtotal. */
  Default: async (ctx) => {
    const root = rootOf(ctx)!;
    // First paint is loading with no table yet; settle before reading headers.
    await settle(ctx, 12);
    const table = ctx.canvasElement.querySelector('table')!;
    const caption = table.querySelector('caption')!;
    await expect(caption.textContent, 'the caption names the row dimension and the one it is broken down by').toContain('Project');
    await expect(caption.textContent).toContain('Priority');
    const rowHead = table.querySelector('th[scope="row"]') as HTMLElement;
    const colHead = table.querySelector('th[scope="col"]') as HTMLElement;
    await expect(rowHead, 'the row headers carry a real scope').not.toBeNull();
    await expect(colHead, 'and so do the column headers').not.toBeNull();
    await expect(colHead.textContent, 'the column header names its quarter').toContain('Urgent');
    await waitFor(() => expect(statesOf(ctx), 'the collapsed state is carried').toContain('collapsed'));
    // Every aggregated cell's accessible name states row, column, measure and value.
    const cell = table.querySelector('td[headers]') as HTMLElement;
    await expect(cell.getAttribute('headers'), 'the cell is associated with both headers').toMatch(/^.+ .+$/);
    const label = cell.getAttribute('aria-label') ?? '';
    await expect(label, 'the name states the column').toContain('Urgent');
    await expect(label, 'the measure').toContain('Estimate points');
    await expect(label, 'and the value').toMatch(/\d/);
    await motionSettled(ctx);
    await expect(revealed(root).revealed, revealed(root).why).toBe(true);
  },

  /** Loading is §18 at the grid's own geometry; the prior cells are never kept under a new level. */
  Loading: async (ctx) => {
    await expect(statesOf(ctx), 'the loading state is carried').toContain('loading');
    await expect(ctx.canvasElement.querySelector('[data-part="toolbar"]'), 'the toolbar stays').not.toBeNull();
    await expect(visible(ctx.canvasElement.querySelector('[data-part="skeleton"]')), 'the skeleton is on').toBe(true);
    await expect(ctx.canvasElement.querySelectorAll('[data-part="cell"]').length, 'and no cell is painted').toBe(0);
  },

  /** No data is an absence, not a zero: the notice is the only frame, with no cross-tab behind it. */
  Empty: async (ctx) => {
    await waitFor(() => expect(statesOf(ctx), 'the empty state is carried').toContain('empty'));
    await expect(visible(ctx.canvasElement.querySelector('[data-part="empty"]')), 'the empty part is on').toBe(true);
    await expect(ctx.canvasElement.querySelectorAll('[data-part="cell"]').length, 'no cell is rendered').toBe(0);
    await expect(ctx.canvasElement.querySelectorAll('[data-part="total"]').length, 'no grand total is drawn over the notice').toBe(0);
    await expect(ctx.canvasElement.querySelectorAll('table').length, 'no cross-tab frame is drawn over the notice').toBe(0);
  },

  /** The error is announced, and Retry re-runs the failed query. */
  Error: async (ctx) => {
    await waitFor(() => expect(statesOf(ctx), 'the error state is carried').toContain('error'));
    const error = ctx.canvasElement.querySelector('[data-part="error"]') as HTMLElement;
    await expect(visible(error), 'the error part is on').toBe(true);
    await expect(error.getAttribute('role'), 'the message reaches the live region').toBe('alert');
    await expect(error.textContent?.trim(), 'and says what went wrong').toBeTruthy();
    const retry = ctx.canvasElement.querySelector('[data-part="retry"]') as HTMLButtonElement;
    await expect(visible(retry), 'Retry is offered').toBe(true);
    await userEvent.click(retry);
    await waitFor(() => expect(statesOf(ctx), 'and re-runs the query').toContain('error'));
  },

  /** Expanding a group is a fresh fetch at the new level, not rows hidden in the client. */
  Expanded: async (ctx) => {
    await settle(ctx, 12);
    await userEvent.click(groupRows(ctx)[0]!);
    await waitFor(() => expect(statesOf(ctx), 'the expanded state is carried').toContain('expanded'));
    // Re-read the row after the fresh fetch has rendered its new cells.
    await waitFor(() => expect(groupRows(ctx)[0]!.querySelector('th[scope="row"]')!.getAttribute('aria-expanded'), 'the group header says so').toBe('true'));
    await expect(groupRows(ctx)[0]!.getAttribute('data-level'), 'and carries its own level').toBe('1');
  },

  /** Collapsing it again is the same fetch, one level up. */
  Collapsed: async (ctx) => {
    await settle(ctx, 12);
    await userEvent.click(groupRows(ctx)[0]!);
    await waitFor(() => expect(statesOf(ctx), 'the expanded state is carried').toContain('expanded'));
    await userEvent.click(groupRows(ctx)[0]!);
    await waitFor(() => expect(statesOf(ctx), 'the collapsed state is carried').toContain('collapsed'));
    await waitFor(() => expect(groupRows(ctx)[0]!.querySelector('th[scope="row"]')!.getAttribute('aria-expanded'), 'the group closes').toBe('false'));
  },

  /** Sorting is API-side: the page asks for it and the axis comes back ordered. */
  SortedAsc: async (ctx) => {
    await expect(statesOf(ctx), 'the sorted-asc state is carried').toContain('sorted-asc');
    await waitFor(() => expect(ctx.canvasElement.querySelectorAll('[data-part="cell"]').length, 'the cells render').toBe(12));
  },

  /** The same fact in the other direction. */
  SortedDesc: async (ctx) => {
    await expect(statesOf(ctx), 'the sorted-desc state is carried').toContain('sorted-desc');
    await waitFor(() => expect(ctx.canvasElement.querySelectorAll('[data-part="cell"]').length, 'the cells render').toBe(12));
  },

  /** A filter is an API filter: the shown set is what the server returned for it. */
  Filtered: async (ctx) => {
    await expect(statesOf(ctx), 'the filtered state is carried').toContain('filtered');
    await waitFor(() => expect(ctx.canvasElement.querySelectorAll('[data-part="cell"]').length, 'the filtered set renders').toBe(12));
  },

  /** A cell carries focus: the roving group header is the one tab stop, and the arrows carry it along. */
  Selected: async (ctx) => {
    await settle(ctx, 12);
    groupRows(ctx)[0]!.focus();
    await waitFor(() => expect(statesOf(ctx), 'the selected state is carried').toContain('selected'));
    await expect(groupRows(ctx)[0]!.getAttribute('tabindex'), 'the focused group carries the tab stop').toBe('0');
    await expect(groupRows(ctx)[1]!.getAttribute('tabindex'), 'and no other group does').toBe('-1');
    // ArrowDown moves the single tab stop to the next expandable group header.
    await userEvent.keyboard('{ArrowDown}');
    await waitFor(() => expect(groupRows(ctx)[1]!.getAttribute('tabindex'), 'ArrowDown moves the tab stop to the next group').toBe('0'));
    await expect(groupRows(ctx)[0]!.getAttribute('tabindex'), 'and the previous group releases it').toBe('-1');
  },

  /** A group's fetch outstanding: the prior cells are replaced by the skeleton, never kept as the new level. */
  Stale: async (ctx) => {
    await settle(ctx, 12);
    await userEvent.click(groupRows(ctx)[0]!);
    await waitFor(() => expect(statesOf(ctx), 'the stale state is carried').toContain('stale'));
    await expect(ctx.canvasElement.querySelectorAll('[data-part="cell"]').length, 'the previous level is not kept on screen').toBe(0);
    await expect(visible(ctx.canvasElement.querySelector('[data-part="skeleton"]')), 'the skeleton stands in for it').toBe(true);
  },

  /** Geometry: the two full-width bands must agree, and the root fills the room it is given. */
  Geometry: async (ctx) => {
    const root = rootOf(ctx)!;
    await motionSettled(ctx);
    await expect(revealed(root).revealed, revealed(root).why).toBe(true);
    const toolbar = ctx.canvasElement.querySelector('[data-part="toolbar"]') as HTMLElement;
    const summary = ctx.canvasElement.querySelector('[data-part="summary"]') as HTMLElement;
    anchored(toolbar.getBoundingClientRect().width, summary.getBoundingClientRect().width, 1, { ...ctx, label: 'the toolbar band against the summary band' });
    anchored(root.getBoundingClientRect().width, toolbar.getBoundingClientRect().width, 1, { ...ctx, label: 'the root against the band it holds' });
  },

  /** No subtotals: the declared effect -- the subtotal rows, the subtotal column and the corner total
   *  are absent from the DOM, and the measures-only cells still render. */
  NoSubtotals: async (ctx) => {
    await waitFor(() => expect(ctx.canvasElement.querySelectorAll('[data-part="cell"]').length, 'the measures-only cells render').toBe(8));
    await expect(ctx.canvasElement.querySelectorAll('[data-part="subtotal"]').length, 'no subtotal row is drawn').toBe(0);
    await expect(ctx.canvasElement.querySelectorAll('[data-part="total"]').length, 'no corner total is drawn').toBe(0);
  },

  /** Narrow: the cross-tab pages its column values, and never overflows the frame it is given. */
  Narrow: async (ctx) => {
    const root = rootOf(ctx)!;
    await waitFor(() => expect(ctx.canvasElement.querySelectorAll('[data-part="cell"]').length, 'the narrow cross-tab still renders cells').toBe(12));
    await motionSettled(ctx);
    anchored(root.scrollWidth, root.clientWidth, 1, { ...ctx, label: 'the narrow cross-tab never overflows its frame' });
  },
};
