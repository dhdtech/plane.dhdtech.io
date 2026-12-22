/** Play registry for ProjectInsights covering default, loading, error and geometry checks. */

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };

/**
 * Find the project insights root in the story canvas.
 * @param c - Play context.
 * @returns The root element, or null.
 */
const rootOf = (c: Ctx) => c.canvasElement.querySelector('[data-ui="project-insights"]') as HTMLElement | null;

/**
 * Assert the radar, project rows and summary render.
 * @param c - Play context.
 * @returns Resolves when the frame renders.
 */
const assertInsights = async (c: Ctx) => {
  const root = rootOf(c);
  if (!root) throw new Error('project-insights root is missing');
  if (!root.querySelector('[data-part="radar"]')) throw new Error('project-insights radar is missing');
  if (!root.querySelectorAll('[data-part="row"]').length) throw new Error('project-insights project rows are missing');
  if (!root.querySelector('[data-part="summary"]')?.textContent?.trim()) throw new Error('project-insights summary is missing');
};

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  Default: async (c) => {
    await assertInsights(c);
  },
  Loading: async (c) => {
    await assertInsights(c);
    if (!rootOf(c)?.getAttribute('data-state')?.includes('loading')) throw new Error('loading state is not carried');
  },
  Error: async (c) => {
    await assertInsights(c);
    const error = rootOf(c)?.querySelector('[data-part="error"]') as HTMLElement | null;
    if (!error || error.hasAttribute('hidden')) throw new Error('error part is not shown');
  },
  Geometry: async (c) => {
    await assertInsights(c);
  },
};
