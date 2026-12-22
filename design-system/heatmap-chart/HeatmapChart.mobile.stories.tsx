/** Mobile viewport stories and geometry checks for HeatmapChart. */
import { expect, userEvent, waitFor } from 'storybook/test';
import { HeatmapChart } from './HeatmapChart';
import { data, xLabels, yLabels } from './HeatmapChart.fixtures';

const meta = {
  title: 'Charts/HeatmapChart',
  component: HeatmapChart,
  tags: ['!autodocs'],
  parameters: { layout: 'padded' },
};
export default meta;

const args = {
  data,
  xLabels,
  yLabels,
  summary: 'Hours logged per weekday, four weeks.',
};

/**
 * Assert the phone frame: cell targets, type size and no sideways scroll.
 * @param props - Story canvas context.
 * @returns Resolves when the assertions pass.
 */
const play = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const doc = canvasElement.ownerDocument;
  const view = doc.defaultView!;
  await waitFor(() => expect(canvasElement.querySelectorAll('[data-part="heat-cell"]').length, 'a cell per x/y pair').toBe(data.length));
  const cells = Array.from(canvasElement.querySelectorAll<HTMLElement>('[data-part="heat-cell"]'));
  for (const cell of cells) {
    const box = cell.getBoundingClientRect();
    expect(box.width, 'mobile heat-cell width clears 44px').toBeGreaterThanOrEqual(44 - 1);
    expect(box.height, 'mobile heat-cell height clears 44px').toBeGreaterThanOrEqual(44 - 1);
    expect(parseFloat(getComputedStyle(cell).fontSize), 'mobile heat-cell text is at least 12px').toBeGreaterThanOrEqual(12);
  }
  expect(canvasElement.querySelector('svg[preserveAspectRatio]'), 'no scaled SVG matrix on phone').toBeNull();
  expect(canvasElement.querySelector('[data-ui="heatmap-chart"]')!.scrollWidth, 'the chart does not scroll sideways').toBeLessThanOrEqual(canvasElement.clientWidth + 1);
  expect(doc.documentElement.scrollWidth, 'the document does not scroll sideways').toBeLessThanOrEqual(view.innerWidth + 1);

  const toggle = canvasElement.querySelector('[data-part="indicator"] button') as HTMLButtonElement;
  await userEvent.click(toggle);
  await waitFor(() => expect(canvasElement.querySelector('table[data-part="series"]'), 'the optional table view renders').not.toBeNull());
  expect(canvasElement.querySelector('table[data-part="series"]')!.scrollWidth, 'the table view does not scroll sideways').toBeLessThanOrEqual(canvasElement.querySelector('table[data-part="series"]')!.clientWidth + 1);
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
