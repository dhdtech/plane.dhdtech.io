/**
 * Play functions for HeatmapChart: frames, state, selection and geometry proofs.
 * Geometry is a band around a declared reference, never a one-sided compare.
 */
import { expect, userEvent, waitFor } from 'storybook/test';
import { anchored, motionSettled, revealed } from '../core/_kit/visual';
import { picked } from './HeatmapChart.fixtures';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
/**
 * Find the chart root element.
 * @param c - Story context.
 * @returns The chart root element.
 */
const rootOf = (c: Ctx) => c.canvasElement.querySelector('[data-part="root"]') as HTMLElement | null;
/**
 * Find one named part element.
 * @param c - Story context.
 * @param name - Part name.
 * @returns The named part element.
 */
const partOf = (c: Ctx, name: string) => c.canvasElement.querySelector(`[data-part="${name}"]`) as HTMLElement | null;
/**
 * Find every element for one part name.
 * @param c - Story context.
 * @param name - Part name.
 * @returns Every element for one part name.
 */
const allOf = (c: Ctx, name: string) => Array.from(c.canvasElement.querySelectorAll<HTMLElement>(`[data-part="${name}"]`));
/**
 * Read the root's data-state attribute.
 * @param c - Story context.
 * @returns The root's data-state attribute.
 */
const stateOf = (c: Ctx) => rootOf(c)?.getAttribute('data-state') ?? '';
/**
 * Report whether an element is missing or hidden.
 * @param el - Element to inspect.
 * @returns True when an element is missing or hidden.
 */
const isHidden = (el: HTMLElement | null) => el === null || el.hasAttribute('hidden');

const CELLS = 20;

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  /** The resting frame: one heat-cell per pair, each with a non-colour reading, and a quantified legend. */
  Default: async (ctx) => {
    await waitFor(() => expect(allOf(ctx, 'heat-cell').length, 'a cell renders per x/y pair').toBe(CELLS));
    // Hue alone is unreadable: every cell names its row, column and value.
    const first = allOf(ctx, 'heat-cell')[0];
    const label = first.getAttribute('aria-label') ?? '';
    await expect(label, 'a cell is never just a square').toContain('W1');
    await expect(label, 'the accessible name carries the column label').toContain('Mon');
    await expect(label, 'the accessible name carries the value').toContain('12');
    // The number is in the cell too, so the value survives grayscale and print.
    const inCell = allOf(ctx, 'label').map((el) => (el.textContent ?? '').trim());
    await expect(inCell, 'the value is drawn inside its cell').toContain('12h');
    await expect(partOf(ctx, 'summary'), 'the chart ships a summary').not.toBeNull();
    await expect((partOf(ctx, 'summary')?.textContent ?? ''), 'the summary states the peak cells in words').toContain('Peak cells');
    // §71 composes §23's legend, and its stops are labelled with their values.
    const stops = ctx.canvasElement.querySelectorAll('[data-ui="legend"] [data-part="item"]');
    await expect(stops.length, 'the legend carries the ramp stops').toBe(3);
    await expect((ctx.canvasElement.querySelector('[data-ui="legend"]')?.textContent ?? ''), 'the ramp is quantified').toContain('42');
    await expect(partOf(ctx, 'body')!.getAttribute('role'), 'the matrix is a named group').toBe('group');
    await expect(partOf(ctx, 'body')!.getAttribute('aria-labelledby'), 'the group is named by the summary').toBe(partOf(ctx, 'summary')!.id);
  },

  /** Loading replaces the matrix; the previous result is never left on screen wearing a spinner. */
  Loading: async (ctx) => {
    await waitFor(() => expect(stateOf(ctx), 'the in-flight frame is loading').toContain('loading'));
    await expect(rootOf(ctx)!.getAttribute('aria-busy'), 'a loading matrix is busy').toBe('true');
    await expect(allOf(ctx, 'heat-cell').length, 'no cell survives in the loading frame').toBe(0);
    await expect(partOf(ctx, 'grid'), 'the grid stays in the frame').not.toBeNull();
  },

  /** Empty is a drawn treatment: the empty state replaces the matrix, never a grid of blank cells. */
  Empty: async (ctx) => {
    await waitFor(() => expect(stateOf(ctx), 'a matrix with no cells is the empty state').toContain('empty'));
    const frame = ctx.canvasElement.querySelector('[data-ui="empty-state"]') as HTMLElement | null;
    await expect(frame, 'the composed §19 frame carries the state').not.toBeNull();
    await motionSettled(ctx);
    await expect(revealed(frame!).revealed, 'the empty frame is the one showing').toBe(true);
    await expect(allOf(ctx, 'heat-cell').length, 'an empty matrix draws no cell').toBe(0);
    await expect((frame!.textContent ?? '').trim(), 'the empty state carries catalogue copy, not its own key').toContain('No data');
    await expect((frame!.textContent ?? '').trim(), 'the empty copy is real, not a rendered key name').not.toBe('empty');
  },

  /** Error replaces the matrix and says what went wrong. */
  Error: async (ctx) => {
    await waitFor(() => expect(stateOf(ctx), 'a failed matrix is the error state').toContain('error'));
    const frame = ctx.canvasElement.querySelector('[data-ui="error-state"]') as HTMLElement | null;
    await expect(frame, 'the composed §20 frame carries the state').not.toBeNull();
    await motionSettled(ctx);
    await expect(revealed(frame!).revealed, 'the error frame is the one showing').toBe(true);
    await expect(allOf(ctx, 'heat-cell').length, 'a failed matrix draws no cell').toBe(0);
    await expect((frame!.textContent ?? '').trim(), 'the error frame carries the message').toContain('Could not load');
  },

  /** Selected: the keyboard traces one cell, and the payload is the HeatCell itself. */
  Selected: async (ctx) => {
    picked.length = 0;
    await waitFor(() => expect(allOf(ctx, 'heat-cell').length).toBe(CELLS));
    const first = allOf(ctx, 'heat-cell')[0];
    await expect(ctx.canvasElement.ownerDocument.activeElement, 'the first cell is the focus entry').toBe(first);
    await userEvent.keyboard('{ArrowRight}');
    await expect(ctx.canvasElement.ownerDocument.activeElement, 'the right arrow moves along the row').toBe(allOf(ctx, 'heat-cell')[1]);
    await userEvent.keyboard('{ArrowDown}');
    await expect(ctx.canvasElement.ownerDocument.activeElement, 'the down arrow moves to the row below').toBe(allOf(ctx, 'heat-cell')[6]);
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(stateOf(ctx), 'the activation selects the cell').toContain('selected'));
    await expect(allOf(ctx, 'heat-cell')[6].getAttribute('data-state'), 'the chosen cell traces itself').toBe('selected');
    await expect(picked.at(-1), 'the payload is the cell, not its index').toMatchObject({ x: 'Tue', y: 'W2', value: 31 });
  },

  /** Geometry: the column labels and the cells they head must share one centre line across the matrix. */
  Geometry: async (ctx) => {
    await waitFor(() => expect(allOf(ctx, 'heat-cell').length).toBe(CELLS));
    const cells = allOf(ctx, 'heat-cell');
    const labels = allOf(ctx, 'label').map((el) => (el.textContent ?? '').trim());
    await expect(labels, 'every column is labelled').toContain('Mon');
    const plot = partOf(ctx, 'body')!;
    const legend = ctx.canvasElement.querySelector('[data-ui="legend"]') as HTMLElement;
    const summary = partOf(ctx, 'summary')!;
    anchored(legend.getBoundingClientRect().top - plot.getBoundingClientRect().bottom, 'space.2', 1, { ...ctx, label: 'the legend is below the matrix' });
    anchored(summary.getBoundingClientRect().top - legend.getBoundingClientRect().bottom, 'space.2', 1, { ...ctx, label: 'the summary and the indicator share one band below the legend' });
    // The pair that must agree: first column label and first cell of that column.
    const labelEl = allOf(ctx, 'label').find((el) => (el.textContent ?? '').trim() === 'Mon')!;
    const lb = labelEl.getBoundingClientRect();
    const cb = cells[0].getBoundingClientRect();
    anchored(lb.left + lb.width / 2, cb.left + cb.width / 2, 4, { ...ctx, label: 'the column label is centred over its own column' });
    // Every cell of a column shares a centre line; drift escapes role checks.
    const second = cells[5].getBoundingClientRect();
    anchored(cb.left, second.left, 1, { ...ctx, label: 'two cells of one column start on the same line' });
  },
};
