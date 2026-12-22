/** Play registry for AnalyticsShell covering default, loading, error and geometry checks. */

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };

/**
 * Find the analytics shell root in the story canvas.
 * @param c - Play context.
 * @returns The root element, or null.
 */
const rootOf = (c: Ctx) => c.canvasElement.querySelector('[data-ui="analytics-shell"]') as HTMLElement | null;

/**
 * Find one named part inside the shell.
 * @param c - Play context.
 * @param name - data-part value.
 * @returns The part element, or null.
 */
const partOf = (c: Ctx, name: string) => rootOf(c)?.querySelector(`[data-part="${name}"]`) as HTMLElement | null;

/**
 * Assert the root and its title render.
 * @param c - Play context.
 * @returns Resolves when the shell renders.
 */
const assertShell = async (c: Ctx) => {
  const root = rootOf(c);
  if (!root) throw new Error('analytics-shell root is missing');
  if (!partOf(c, 'title')?.textContent?.trim()) throw new Error('analytics-shell title is missing');
};

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  Default: async (c) => {
    await assertShell(c);
    if (!partOf(c, 'header') || !partOf(c, 'content')) throw new Error('analytics-shell frame parts are missing');
  },
  Loading: async (c) => {
    await assertShell(c);
    if (!rootOf(c)?.getAttribute('data-state')?.includes('loading')) throw new Error('loading state is not carried');
  },
  Error: async (c) => {
    await assertShell(c);
    const error = partOf(c, 'error');
    if (!error || error.hasAttribute('hidden')) throw new Error('error part is not shown');
  },
  Geometry: async (c) => {
    await assertShell(c);
    if (!partOf(c, 'header') || !partOf(c, 'content')) throw new Error('analytics-shell geometry parts are missing');
  },
};
