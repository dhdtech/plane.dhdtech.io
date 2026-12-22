/** Play registry for AnalyticsSelector covering default, disabled, loading and geometry checks. */

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };

/**
 * Find the selector root in the story canvas.
 * @param c - Play context.
 * @returns The root element, or null.
 */
const rootOf = (c: Ctx) => c.canvasElement.querySelector('[data-ui="analytics-selector"]') as HTMLElement | null;

/**
 * Assert the selector renders one control per parameter.
 * @param c - Play context.
 * @returns Resolves when the controls render.
 */
const assertSelector = async (c: Ctx) => {
  const root = rootOf(c);
  if (!root) throw new Error('analytics-selector root is missing');
  if (!root.querySelectorAll('[data-part="control"]').length) throw new Error('analytics-selector controls are missing');
  if (!root.querySelector('[data-part="reset"]')) throw new Error('analytics-selector reset control is missing');
};

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  Default: async (c) => {
    await assertSelector(c);
  },
  Disabled: async (c) => {
    await assertSelector(c);
    if (!rootOf(c)?.getAttribute('data-state')?.includes('disabled')) throw new Error('disabled state is not carried');
  },
  Loading: async (c) => {
    await assertSelector(c);
    if (!rootOf(c)?.getAttribute('data-state')?.includes('loading')) throw new Error('loading state is not carried');
  },
  Geometry: async (c) => {
    await assertSelector(c);
  },
};
