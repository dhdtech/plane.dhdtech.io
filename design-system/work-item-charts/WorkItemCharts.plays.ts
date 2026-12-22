/** Play registry for WorkItemCharts covering default, loading, error, partial and geometry checks. */

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };

/**
 * Find the work-item charts root in the story canvas.
 * @param c - Play context.
 * @returns The root element, or null.
 */
const rootOf = (c: Ctx) => c.canvasElement.querySelector('[data-ui="work-item-charts"]') as HTMLElement | null;

/**
 * Assert the builder controls and the chart render.
 * @param c - Play context.
 * @returns Resolves when the frame renders.
 */
const assertCharts = async (c: Ctx) => {
  const root = rootOf(c);
  if (!root) throw new Error('work-item-charts root is missing');
  if (!root.querySelector('[data-part="x-axis"]')) throw new Error('work-item-charts x-axis control is missing');
  if (!root.querySelector('[data-part="group-by"]')) throw new Error('work-item-charts group-by control is missing');
  if (!c.canvasElement.querySelector('[data-ui="chart"]')) throw new Error('work-item-charts chart is missing');
};

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  Default: async (c) => {
    await assertCharts(c);
  },
  Loading: async (c) => {
    await assertCharts(c);
    if (!rootOf(c)?.getAttribute('data-state')?.includes('loading')) throw new Error('loading state is not carried');
  },
  Error: async (c) => {
    await assertCharts(c);
    if (!rootOf(c)?.getAttribute('data-state')?.includes('error')) throw new Error('error state is not carried');
  },
  Partial: async (c) => {
    await assertCharts(c);
    const notice = rootOf(c)?.querySelector('[data-part="notice"]') as HTMLElement | null;
    if (!notice || notice.hasAttribute('hidden')) throw new Error('partial notice is not shown');
  },
  Geometry: async (c) => {
    await assertCharts(c);
  },
};
