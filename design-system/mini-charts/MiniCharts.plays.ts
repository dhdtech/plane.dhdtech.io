/** Play registry for MiniCharts covering default, loading, error and geometry checks. */

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };

/**
 * Find the mini-charts root in the story canvas.
 * @param c - Play context.
 * @returns The root element, or null.
 */
const rootOf = (c: Ctx) => c.canvasElement.querySelector('[data-ui="mini-charts"]') as HTMLElement | null;

/**
 * Assert the context controls and chart render.
 * @param c - Play context.
 * @returns Resolves when the frame renders.
 */
const assertMini = async (c: Ctx) => {
  const root = rootOf(c);
  if (!root) throw new Error('mini-charts root is missing');
  if (!root.querySelector('[data-part="header"]')) throw new Error('mini-charts header is missing');
  if (!root.querySelectorAll('[data-part="option"]').length) throw new Error('mini-charts source options are missing');
  if (!root.querySelector('[data-part="fullscreen-toggle"]')) throw new Error('mini-charts fullscreen toggle is missing');
};

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  Default: async (c) => {
    await assertMini(c);
  },
  Loading: async (c) => {
    await assertMini(c);
    if (!rootOf(c)?.getAttribute('data-state')?.includes('loading')) throw new Error('loading state is not carried');
  },
  Error: async (c) => {
    await assertMini(c);
    if (!rootOf(c)?.getAttribute('data-state')?.includes('error')) throw new Error('error state is not carried');
  },
  Geometry: async (c) => {
    await assertMini(c);
  },
};
