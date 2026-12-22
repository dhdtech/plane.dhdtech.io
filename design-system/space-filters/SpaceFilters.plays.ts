/** Plays for SpaceFilters: view header, applied chips and the restricted layout selector. */
import { expect } from 'storybook/test';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };

/** Find the filters root. */
const rootOf = (ctx: Ctx): HTMLElement | null =>
  ctx.canvasElement.querySelector('[data-part="root"]') as HTMLElement | null;

/** Assert the frame renders its root. */
const expectRoot = async (ctx: Ctx): Promise<HTMLElement> => {
  const root = rootOf(ctx);
  await expect(root, 'the filters root renders').not.toBeNull();
  return root as HTMLElement;
};

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  Default: async (ctx) => {
    const root = await expectRoot(ctx);
    await expect(root.getAttribute('role'), 'filters are a region').toBe('region');
    await expect(ctx.canvasElement.querySelector('[data-part="view-title"]')?.textContent, 'the view title renders').toBe('Public board');
    await expect(ctx.canvasElement.querySelectorAll('[data-part="layout-option"]').length, 'the layout selector offers only board and list').toBe(2);
    await expect(ctx.canvasElement.querySelectorAll('[data-part="filter-chip"]').length, 'applied filters render as chips').toBe(3);
    await expect(ctx.canvasElement.querySelector('[data-part="chip-remove"]'), 'each chip exposes a remove control').not.toBeNull();
    await expect((ctx.canvasElement.querySelector('[data-part="clear-filters"]') as HTMLElement).hidden, 'clear-all renders while filters are applied').toBe(false);
    await expect(ctx.canvasElement.querySelectorAll('input[type="search"]').length, 'no cross-filter search input exists').toBe(0);
  },

  Geometry: async (ctx) => {
    await expectRoot(ctx);
    await expect(ctx.canvasElement.querySelector('[data-part="state-options"]'), 'the state filter group renders').not.toBeNull();
    await expect(ctx.canvasElement.querySelector('[data-part="applied"]'), 'the applied chip region renders').not.toBeNull();
  },
};
