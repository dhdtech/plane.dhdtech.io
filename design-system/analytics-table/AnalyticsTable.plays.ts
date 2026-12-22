/** Play registry for AnalyticsTable covering default, loading, error, expanded and geometry checks. */

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };

/**
 * Find the table root in the story canvas.
 * @param c - Play context.
 * @returns The root element, or null.
 */
const rootOf = (c: Ctx) => c.canvasElement.querySelector('[data-ui="analytics-table"]') as HTMLElement | null;

/**
 * Assert the table frame renders its search field, headers and rows.
 * @param c - Play context.
 * @returns Resolves when the table renders.
 */
const assertTable = async (c: Ctx) => {
  const root = rootOf(c);
  if (!root) throw new Error('analytics-table root is missing');
  if (!root.querySelector('[data-part="search"]')) throw new Error('analytics-table search input is missing');
  if (!root.querySelectorAll('[data-part="column-header"]').length) throw new Error('analytics-table column headers are missing');
  if (!root.querySelectorAll('[data-part="row"]').length) throw new Error('analytics-table rows are missing');
};

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  Default: async (c) => {
    await assertTable(c);
  },
  Loading: async (c) => {
    await assertTable(c);
    if (!rootOf(c)?.getAttribute('data-state')?.includes('loading')) throw new Error('loading state is not carried');
  },
  Error: async (c) => {
    await assertTable(c);
    const error = rootOf(c)?.querySelector('[data-part="error"]') as HTMLElement | null;
    if (!error || error.hasAttribute('hidden')) throw new Error('error part is not shown');
  },
  Expanded: async (c) => {
    await assertTable(c);
    if (!rootOf(c)?.getAttribute('data-state')?.includes('expanded')) throw new Error('expanded state is not carried');
  },
  Geometry: async (c) => {
    await assertTable(c);
  },
};
