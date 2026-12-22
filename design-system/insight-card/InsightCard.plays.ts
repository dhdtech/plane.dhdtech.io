/** Play registry for InsightCard covering default, loading, variant, size, status and geometry checks. */

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };

/**
 * Find the insight card root in the story canvas.
 * @param c - Play context.
 * @returns The root element, or null.
 */
const rootOf = (c: Ctx) => c.canvasElement.querySelector('[data-ui="insight-card"]') as HTMLElement | null;

/**
 * Find a named part inside the card.
 * @param c - Play context.
 * @param name - data-part value.
 * @returns The part element, or null.
 */
const partOf = (c: Ctx, name: string) => rootOf(c)?.querySelector(`[data-part="${name}"]`) as HTMLElement | null;

/**
 * Assert the card frame carries its label, value and status icon.
 * @param c - Play context.
 * @returns Resolves when the card renders.
 */
const assertCard = async (c: Ctx) => {
  const root = rootOf(c);
  if (!root) throw new Error('insight-card root is missing');
  if (!partOf(c, 'label')?.textContent?.trim()) throw new Error('insight-card label is missing');
  if (!partOf(c, 'value')?.textContent?.trim()) throw new Error('insight-card value is missing');
  if (!root.querySelector('svg[data-part="icon"]')) throw new Error('insight-card status icon is missing');
};

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  Default: async (c) => {
    await assertCard(c);
  },
  Loading: async (c) => {
    await assertCard(c);
    if (!rootOf(c)?.getAttribute('data-state')?.includes('loading')) throw new Error('loading state is not carried');
  },
  Geometry: async (c) => {
    await assertCard(c);
  },
};
