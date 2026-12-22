/**
 * §24 / D30: every `chart.type` value gets its own frame so no drawing goes
 * unbuilt and duplicate-frame hashing cannot miss it. One geometry per story,
 * each asserting its own marks and the marks its siblings do not make.
 * Marks are recharts' own class names inside the plot frame; the `series`
 * hook survives only on the `data` table. The `flow` drawing is an area chart,
 * so stage/connector assertions have no counterpart in it.
 */
import { expect, userEvent, waitFor } from 'storybook/test';
import { Chart } from '../index';
import { typeArgs, drawnSeries, localeArgs, wideArgs, wideData } from './Chart.fixtures';
import { plays } from './Chart.plays';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
/**
 * Find a chart part element inside the story canvas.
 *
 * @param c - Storybook play context.
 * @param name - Value of the data-part attribute.
 * @returns Matching element or null.
 */
const part = (c: Ctx, name: string) => c.canvasElement.querySelector(`[data-part="${name}"]`) as HTMLElement | null;
/**
 * The ink the library drew for ONE drawing: scoped to the plot frame, by the library's own class.
 *
 * @param c - Storybook play context.
 * @param selector - CSS selector for the marks.
 * @returns Matching mark elements.
 */
const marks = (c: Ctx, selector: string) => Array.from(part(c, 'body')?.querySelectorAll(selector) ?? []);
/**
 * Check whether an element is missing or hidden.
 *
 * @param el - Element to inspect.
 * @returns True when the element is null or hidden.
 */
const isHidden = (el: HTMLElement | null) => el === null || el.hasAttribute('hidden');
/**
 * The contract's own part list for the chart. L1 fails an invented surface,
 * and the chart's data table is the one drawing that can grow an undeclared part.
 */
const DECLARED = ['root', 'body', 'series', 'indicator', 'center-value', 'readout', 'summary', 'column-header', 'cell', 'empty', 'error'];
/**
 * List data parts rendered in the story that the contract does not declare.
 *
 * @param c - Storybook play context.
 * @returns Undeclared part names.
 */
const invented = (c: Ctx) =>
  [...c.canvasElement.querySelectorAll('[data-part]')]
    // Skip keys from this library's Legend, which owns its own part vocabulary.
    .filter((el) => el.closest('[data-ui="legend"]') === null)
    .map((el) => el.getAttribute('data-part') ?? '')
    .filter((name) => name !== '' && !DECLARED.includes(name));
/**
 * Count the numeric series in a set of rows.
 *
 * @param rows - Data rows to inspect.
 * @returns Number of keys holding numeric values.
 */
const numericSeries = (rows: Array<Record<string, unknown>>) =>
  new Set(rows.flatMap((row) => Object.keys(row).filter((k) => typeof row[k] === 'number'))).size;
const NARROW = { maxSeries: 2, legend: 'toggle', ticks: 3, touch: true };

const meta = {
  title: 'Charts/Chart',
  component: Chart,
  parameters: { layout: 'padded', ds: { id: 'chart' } },
};
export default meta;

/** Bar: one rectangle per category per drawn series, and no line path anywhere. */
export const Bar = {
  args: { type: 'bar', ...typeArgs.bar, narrow: NARROW },
  play: async (ctx: Ctx) => {
    const rows = typeArgs.bar.data;
    const expected = rows.length * drawnSeries(ctx.canvasElement.ownerDocument, numericSeries(rows));
    await waitFor(() => expect(marks(ctx, 'path.recharts-rectangle').length, 'one bar per category per drawn series').toBe(expected));
    await expect(marks(ctx, 'g.recharts-layer.recharts-bar-rectangle').length, 'a bar chart draws a mark per datum, not a node set').toBe(expected);
    await expect(marks(ctx, 'path.recharts-line-curve').length, 'a bar chart draws no line path').toBe(0);
    await expect(marks(ctx, 'circle.recharts-dot').length, 'a bar chart draws no node').toBe(0);
    await expect(invented(ctx), 'the frame invents no part the contract does not declare').toEqual([]);
  },
};

/** Flow: a stream through ordered stages — one area per series, and no bar and no line. */
export const Flow = {
  args: { type: 'flow', ...typeArgs.flow, narrow: NARROW },
  play: async (ctx: Ctx) => {
    const rows = typeArgs.flow.data;
    const expected = drawnSeries(ctx.canvasElement.ownerDocument, numericSeries(rows));
    await waitFor(() => expect(marks(ctx, 'g.recharts-layer.recharts-area').length, 'one area layer per drawn series').toBe(expected));
    await expect(marks(ctx, 'path.recharts-area-curve').length, 'and a curve drawn for each of them').toBe(expected);
    await expect(marks(ctx, 'path.recharts-rectangle').length, 'a flow chart draws no bar').toBe(0);
    await expect(marks(ctx, 'path.recharts-line-curve').length, 'a flow chart draws no line path').toBe(0);
    await expect(invented(ctx), 'the frame invents no part the contract does not declare').toEqual([]);
  },
};

/** Pie: one arc per category, drawn in the disc's own frame — and no centre value, which is the gauge's. */
export const Pie = {
  args: { type: 'pie', ...typeArgs.pie, narrow: NARROW },
  play: async (ctx: Ctx) => {
    const rows = typeArgs.pie.data;
    await waitFor(() => expect(marks(ctx, 'g.recharts-layer.recharts-pie-sector').length, 'one slice per category').toBe(rows.length));
    await expect(marks(ctx, 'path.recharts-sector').length, 'each slice is a drawn sector').toBe(rows.length);
    await expect(marks(ctx, 'path.recharts-rectangle').length, 'a pie draws no bar').toBe(0);
    await expect(marks(ctx, 'circle.recharts-dot').length, 'a pie draws no node').toBe(0);
    await expect(isHidden(part(ctx, 'center-value')), 'a pie is not the gauge frame').toBe(true);
    await expect(invented(ctx), 'the frame invents no part the contract does not declare').toEqual([]);
  },
};

/** Radial: a value on a circular scale — a track and a value arc, the value in the centre, and progress
 *  semantics on the plot rather than a decorative image. */
export const Radial = {
  args: { type: 'radial', ...typeArgs.radial, narrow: NARROW },
  play: async (ctx: Ctx) => {
    const value = Number(typeArgs.radial.data[0].utilisation);
    const body = await waitFor(() => {
      const el = part(ctx, 'body')?.querySelector('[role="progressbar"]');
      expect(el, 'the gauge plot is in the frame').not.toBeNull();
      return el as HTMLElement;
    });
    await expect(body.getAttribute('role'), 'the gauge exposes progress semantics').toBe('progressbar');
    await expect(body.getAttribute('aria-valuenow'), 'the gauge names the value it points at').toBe(String(value));
    await expect(isHidden(part(ctx, 'center-value')), 'the gauge draws its value in the centre').toBe(false);
    await expect((part(ctx, 'center-value')?.textContent ?? '').trim(), 'the centre holds the value').toBe(String(value));
    await waitFor(() => expect(marks(ctx, 'path.recharts-radial-bar-sector').length, 'a track and a value arc, and nothing else').toBe(1));
    await expect(marks(ctx, 'path.recharts-radial-bar-background-sector').length, 'the track is the background arc').toBe(1);
    await expect(marks(ctx, 'path.recharts-rectangle').length, 'a gauge draws no bar').toBe(0);
    await expect(invented(ctx), 'the frame invents no part the contract does not declare').toEqual([]);
  },
};

/** Data: the domain table — the plot is replaced, so there is no geometry to mistake for a chart. */
export const Data = {
  args: { type: 'data', ...typeArgs.data, narrow: NARROW },
  play: async (ctx: Ctx) => {
    const rows = typeArgs.data.data;
    const columns = rows.length ? Object.keys(rows[0]).length : 0;
    await expect(ctx.canvasElement.querySelector('svg'), 'the data drawing replaces the plot').toBeNull();
    await expect(part(ctx, 'body')?.querySelector('table')?.tagName.toLowerCase(), 'the data drawing is a table').toBe('table');
    await expect(ctx.canvasElement.querySelectorAll('[data-part="column-header"]').length, 'a header per field').toBe(columns);
    await expect(ctx.canvasElement.querySelectorAll('[data-part="cell"]').length, 'a cell per field per row').toBe(rows.length * columns);
    await expect(invented(ctx), 'the frame invents no part the contract does not declare').toEqual([]);
  },
};

/** The tooltip surface is this library's token, not recharts' own `#fff`/`#ccc`/`#000` box -- the frame that
 *  proves it is a token and re-skins with the theme (contract §23 "no recharts literal"). */
export const TooltipSurface = {
  args: { type: 'line', ...typeArgs.bar },
  play: async (ctx: Ctx) => {
    const doc = ctx.canvasElement.ownerDocument;
    await waitFor(() => expect(marks(ctx, 'path.recharts-line-curve').length, 'the plot is drawn').toBeGreaterThan(0));
    await userEvent.hover(marks(ctx, 'path.recharts-line-curve')[0] as Element);
    const tooltip = await waitFor(() => {
      const el = doc.querySelector('.recharts-default-tooltip') as HTMLElement | null;
      expect(el, 'the tooltip is open').not.toBeNull();
      return el as HTMLElement;
    });
    const probe = doc.createElement('div');
    probe.style.backgroundColor = 'var(--component-tooltip-bg)';
    doc.body.appendChild(probe);
    const expected = getComputedStyle(probe).backgroundColor;
    probe.remove();
    await expect(getComputedStyle(tooltip).backgroundColor, 'the tooltip reads --component-tooltip-bg').toBe(expected);
    await expect(getComputedStyle(tooltip).backgroundColor, 'never the recharts default white').not.toBe('rgb(255, 255, 255)');
  },
};

/** Keyboard: the plot's own tabstop reaches the pin -- the keyboard twin of the mark's tap, and the readout
 *  live region announces the pinned value (§22 "keyboard"). */
export const Keyboard = {
  args: { type: 'line', ...typeArgs.bar, narrow: NARROW },
  play: plays.Keyboard,
};

/** force_locale='pt-BR': the axis ticks, the tooltip and the readout read the pt-BR number format -- the only
 *  frame that can prove the locale reached every formatter. */
export const Locale = {
  args: { ...localeArgs },
  play: async (ctx: Ctx) => {
    await waitFor(() => expect(marks(ctx, 'path.recharts-line-curve').length, 'the plot is drawn').toBeGreaterThan(0));
    const ticks = marks(ctx, 'text.recharts-cartesian-axis-tick-value').map((el) => el.textContent ?? '');
    await expect(ticks.some((tick) => /mil|,/.test(tick)), 'the axis ticks use the pt-BR compact format').toBe(true);
    const plot = part(ctx, 'body')?.querySelector('[role="img"]') as HTMLElement | null;
    expect(plot, 'the plot is in the frame').not.toBeNull();
    plot!.focus();
    await userEvent.keyboard('{ArrowRight}');
    await waitFor(() => expect((part(ctx, 'readout')?.textContent ?? '').trim(), 'the readout is showing').not.toBe(''));
    await expect(part(ctx, 'readout')?.textContent ?? '', 'the readout uses the pt-BR number format').toContain('4.200');
  },
};

/** §11: a dataset wider than a phone's card -- the table scrolls inside its own body, it never clips. */
export const WideData = {
  args: { ...wideArgs, narrow: NARROW },
  play: async (ctx: Ctx) => {
    const columns = wideData.length ? Object.keys(wideData[0]).length : 0;
    await expect(columns, 'the fixture carries more columns than fit a phone').toBeGreaterThanOrEqual(8);
    await expect(ctx.canvasElement.querySelectorAll('[data-part="column-header"]').length, 'a header per field').toBe(columns);
    const scroller = part(ctx, 'body')?.firstElementChild as HTMLElement | null;
    expect(scroller, 'the table is wrapped in its own scroll box').not.toBeNull();
    await expect(
      ctx.canvasElement.ownerDocument.defaultView!.getComputedStyle(scroller!).overflowX,
      'the data table scrolls rather than clips',
    ).toBe('auto');
    await expect(invented(ctx), 'the frame invents no part the contract does not declare').toEqual([]);
  },
};
