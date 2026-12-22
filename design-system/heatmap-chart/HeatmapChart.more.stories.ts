/**
 * §71: the contract declares `scale: 'diverging'` and `force_locale`, each with an observable
 * effect, so each gets its own frame. Same title as the generated file, no autodocs tag.
 */
import { expect, waitFor } from 'storybook/test';
import { HeatmapChart } from '../index';
import { divergingArgs, localeArgs } from './HeatmapChart.fixtures';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
/**
 * Return the chart's heat cells.
 *
 * @param c - Story context carrying the canvas element.
 * @returns The chart's heat cells.
 */
const cells = (c: Ctx) => Array.from(c.canvasElement.querySelectorAll('[data-part="heat-cell"]'));
/**
 * Return the chart legend's text.
 *
 * @param c - Story context carrying the canvas element.
 * @returns The chart legend's text.
 */
const legendText = (c: Ctx) => c.canvasElement.querySelector('[data-ui="legend"]')?.textContent ?? '';

const meta = {
  title: 'Charts/HeatmapChart',
  component: HeatmapChart,
  parameters: { layout: 'padded', ds: { id: 'heatmap-chart' } },
};
export default meta;

/** Diverging: cells ramp away from a stated midpoint in TWO directions, so both ramp ends are drawn. */
export const Diverging = {
  args: { ...divergingArgs },
  play: async (ctx: Ctx) => {
    await waitFor(() => expect(cells(ctx).length, 'a cell per x/y pair').toBe(20));
    const legend = legendText(ctx);
    await expect(legend, 'the diverging ramp draws its low end below the midpoint').toContain('-15');
    await expect(legend, 'and its high end above it').toContain('21');
  },
};

/** Locale: `force_locale='pt-BR'` reformats every cell value and legend stop through the pt-BR format. */
export const Locale = {
  args: { ...localeArgs },
  play: async (ctx: Ctx) => {
    await waitFor(() => expect(cells(ctx).length, 'a cell per x/y pair').toBe(20));
    await expect(legendText(ctx), 'thousands are grouped the pt-BR way').toContain('6.000');
  },
};
