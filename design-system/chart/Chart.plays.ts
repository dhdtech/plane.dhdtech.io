/** Play checks for Chart stories covering states, interaction, and geometry. */
import { expect, userEvent, waitFor } from 'storybook/test';
import { anchored, motionSettled } from '../core/_kit/visual';
import { drawnSeries } from './Chart.fixtures';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };

/**
 * The plot is recharts, so the library owns the marks and this component carries no hook on them
 * (`Chart.tsx`: "recharts ... own the scales, the axes, the grid, the marks and the tooltip"). A play reads
 * them by the library's own class names, scoped to the plot frame. The KEY is this library's own Legend now
 * (§23), rendered below the frame -- so its rows carry a `data-part` of the legend's, not of the chart.
 */
const MARK = {
  /** One layer per drawn series: the line drawing's mark group. */
  series: 'g.recharts-layer.recharts-line',
  /** The curve itself, and the element recharts hangs the mark's own click on. */
  curve: 'path.recharts-curve.recharts-line-curve',
  dot: 'circle.recharts-dot',
  grid: 'g.recharts-cartesian-grid',
  tick: 'text.recharts-cartesian-axis-tick-value',
  /** The key's one row per entry: the library Legend's own part. */
  legendItem: 'ul[data-ui="legend"] [data-part="item"]',
} as const;

/**
 * Returns the chart root element in the frame.
 * @param c - the play context.
 * @returns the root element or null.
 */
const rootOf = (c: Ctx) => c.canvasElement.querySelector('[data-part="root"]') as HTMLElement | null;
/**
 * Returns a named data-part element from the frame.
 * @param c - the play context.
 * @param name - the data-part name.
 * @returns the matching element or null.
 */
const partOf = (c: Ctx, name: string) => c.canvasElement.querySelector(`[data-part="${name}"]`) as HTMLElement | null;
/**
 * Returns all elements matching a selector in the frame.
 * @param c - the play context.
 * @param selector - the CSS selector.
 * @returns the matching elements.
 */
const allOf = (c: Ctx, selector: string) => Array.from(c.canvasElement.querySelectorAll(selector));
/**
 * Returns the chart root's current data-state value.
 * @param c - the play context.
 * @returns the data-state string or an empty string.
 */
const stateOf = (c: Ctx) => rootOf(c)?.getAttribute('data-state') ?? '';
/**
 * Checks whether an element is absent or hidden.
 * @param el - the element to inspect.
 * @returns true when absent or hidden.
 */
const isHidden = (el: HTMLElement | null) => el === null || el.hasAttribute('hidden');
/**
 * The PLOT -- the drawing carrying the role; `body` holds it and the readout/states.
 * @param c - the play context.
 * @returns the plot element or null.
 */
const plotOf = (c: Ctx) => partOf(c, 'body')?.querySelector('[role="img"], [role="progressbar"]') as HTMLElement | null;
/**
 * The key this library draws, below the plot frame.
 * @param c - the play context.
 * @returns the legend element or null.
 */
const keyOf = (c: Ctx) => c.canvasElement.querySelector('ul[data-ui="legend"]') as HTMLElement | null;

/** The series the dataset carries: the legend's item count must be this number, not the number drawn. */
const SERIES_COUNT = 3;

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  /** The resting frame: the plot, its axes, and a legend keying every series in the dataset. */
  Default: async (ctx) => {
    await waitFor(() =>
      expect(allOf(ctx, MARK.series).length, 'every series the frame draws is drawn').toBe(drawnSeries(ctx.canvasElement.ownerDocument, SERIES_COUNT)),
    );
    await expect(allOf(ctx, MARK.grid).length, 'the grid is in the frame').toBe(1);
    await expect(allOf(ctx, MARK.tick).length, 'the axes carry their tick labels').toBeGreaterThan(2);
    await expect(plotOf(ctx)!.getAttribute('role'), 'the plot is an image for assistive tech').toBe('img');
    // Section 24: the key is this library's Legend, one item per dataset series.
    await waitFor(() => expect(allOf(ctx, MARK.legendItem).length, 'the legend keys exactly the dataset series').toBe(SERIES_COUNT));
    await expect((partOf(ctx, 'summary')?.textContent ?? '').trim(), 'the chart ships a textual summary').not.toBe('');
    await expect(plotOf(ctx)!.getAttribute('aria-labelledby'), 'the plot is named by its summary').toBe(partOf(ctx, 'summary')!.id);
  },

  /** Loading replaces the plot: the previous result is never left on screen wearing a spinner. */
  Loading: async (ctx) => {
    await waitFor(() => expect(stateOf(ctx), 'the in-flight frame is loading').toContain('loading'));
    await expect(rootOf(ctx)!.getAttribute('aria-busy'), 'a loading chart is busy').toBe('true');
    await expect(allOf(ctx, MARK.series).length, 'no series survives in the loading frame').toBe(0);
    await expect(isHidden(partOf(ctx, 'indicator')), 'the loading indicator is the one showing').toBe(false);
    // The loading frame is the spinner alone; no plot, grid, or axes render behind it.
    await expect(allOf(ctx, MARK.grid).length, 'the loading frame draws no grid').toBe(0);
    await expect(keyOf(ctx), 'the loading frame draws no key').toBeNull();
  },

  /** Empty is a drawn treatment, not an attribute: the plot is replaced by the empty state. */
  Empty: async (ctx) => {
    await waitFor(() => expect(stateOf(ctx), 'a dataset with no series is the empty state').toContain('empty'));
    await expect(isHidden(partOf(ctx, 'empty')), 'the empty part is the one showing').toBe(false);
    await expect(allOf(ctx, MARK.series).length, 'an empty chart draws no series').toBe(0);
    await expect((partOf(ctx, 'empty')?.textContent ?? '').trim(), 'the empty state carries its copy').not.toBe('');
  },

  /** Error replaces the plot too, and says what went wrong. */
  Error: async (ctx) => {
    await waitFor(() => expect(stateOf(ctx), 'a failed chart is the error state').toContain('error'));
    await expect(isHidden(partOf(ctx, 'error')), 'the error part is the one showing').toBe(false);
    await expect(allOf(ctx, MARK.series).length, 'a failed chart draws no series').toBe(0);
    await expect((partOf(ctx, 'error')?.textContent ?? '').trim(), 'the error part carries the message').toContain('Could not load');
    await expect(keyOf(ctx), 'a failed frame draws no key over series that never loaded').toBeNull();
  },

  /** Pinned: a tap on a series pins its value in the readout, and the frame carries the state. */
  Pinned: async (ctx) => {
    const drawn = drawnSeries(ctx.canvasElement.ownerDocument, SERIES_COUNT);
    await waitFor(() => expect(allOf(ctx, MARK.series).length).toBe(drawn));
    await expect(isHidden(partOf(ctx, 'readout')), 'nothing is pinned before the tap').toBe(true);
    // Tap the first series curve; the frame and readout carry the mark state.
    await userEvent.click(allOf(ctx, MARK.curve)[0]);
    await waitFor(() => expect(stateOf(ctx), 'the tapped series pins the frame').toContain('pinned'));
    await expect(isHidden(partOf(ctx, 'readout')), 'the readout is the one showing').toBe(false);
    await expect((partOf(ctx, 'readout')?.textContent ?? '').trim(), 'the readout names the series and its value').toContain('created');
    // A second tap on the same series releases the pin.
    await userEvent.click(allOf(ctx, MARK.curve)[0]);
    await waitFor(() => expect(stateOf(ctx), 'a second tap dismisses the pin').not.toContain('pinned'));
  },

  /** Keyboard: the plot's own tabstop reaches the pin, and the readout live region announces it. */
  Keyboard: async (ctx) => {
    const drawn = drawnSeries(ctx.canvasElement.ownerDocument, SERIES_COUNT);
    await waitFor(() => expect(allOf(ctx, MARK.series).length).toBe(drawn));
    const plot = plotOf(ctx)!;
    await expect(plot.getAttribute('tabindex'), 'the plot is a keyboard tabstop').toBe('0');
    plot.focus();
    await userEvent.keyboard('{ArrowRight}');
    await waitFor(() => expect(stateOf(ctx), 'the keyboard pins a series').toContain('pinned'));
    await expect(partOf(ctx, 'readout')!.getAttribute('aria-live'), 'the readout is a live region').toBe('polite');
    await expect(partOf(ctx, 'readout')!.getAttribute('data-series'), 'the readout names the pinned series').not.toBeNull();
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(stateOf(ctx), 'Escape releases the pin').not.toContain('pinned'));
  },

  /** Geometry: the x label of a category and the series point above it must share one centre line. */
  Geometry: async (ctx) => {
    const doc = ctx.canvasElement.ownerDocument;
    await waitFor(() => expect(allOf(ctx, MARK.series).length).toBe(drawnSeries(doc, SERIES_COUNT)));
    const plot = partOf(ctx, 'body')!;
    const key = keyOf(ctx);
    const summary = partOf(ctx, 'summary')!;
    // The key is this library's Legend below the plot; the summary sits below the key.
    await expect(plot.contains(key), 'the key sits below the plot frame, not inside it').toBe(false);
    await motionSettled(ctx);
    anchored(key!.getBoundingClientRect().top - plot.parentElement!.getBoundingClientRect().bottom, 'space.2', 1, { ...ctx, label: 'the key is below the plot frame' });
    anchored(summary.getBoundingClientRect().top - key!.getBoundingClientRect().bottom, 'space.2', 1, { ...ctx, label: 'the summary is below the plot frame' });
    // The pair that must agree: the first x tick's centre and the first point.
    const label = allOf(ctx, MARK.tick).find((el) => (el.textContent ?? '').trim() === 'Jan');
    await expect(label, 'the first category carries a tick label').toBeDefined();
    // Dots live in a sibling layer, so the first point is the frame's first dot.
    const point = allOf(ctx, MARK.dot)[0] as SVGCircleElement;
    const lb = label!.getBoundingClientRect();
    const pb = point.getBoundingClientRect();
    await expect(
      Math.abs(lb.left + lb.width / 2 - (pb.left + pb.width / 2)),
      'the tick label is centred under its own point',
    ).toBeLessThanOrEqual(3);
    // The plot frame is per geometry: a disc is not drawn in an axis chart frame.
    anchored(plot.getBoundingClientRect().width, rootOf(ctx)!.getBoundingClientRect().width / 2, rootOf(ctx)!.getBoundingClientRect().width / 2, { ...ctx, label: 'the plot keeps a readable width' });
    anchored(plot.getBoundingClientRect().height, 'component.chart.height', 1, { ...ctx, label: 'the plot keeps a readable height' });
  },
};
