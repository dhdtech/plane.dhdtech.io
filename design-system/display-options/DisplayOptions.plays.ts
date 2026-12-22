/** DisplayOptions story plays: layout selectors, visible properties, grouping, ordering and switches render. */
import { expect } from 'storybook/test';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };

/**
 * Assert the root and a named part are present.
 *
 * @param c - The story context.
 * @param part - The part name to find.
 * @returns A promise resolving when the part exists.
 */
const hasPart = async (c: Ctx, part: string): Promise<void> => {
  await expect(c.canvasElement.querySelector(`[data-part="${part}"]`), part).not.toBeNull();
};

export const plays: Record<string, (ctx: any) => Promise<void>> = {
  Default: async (c: Ctx) => {
    await hasPart(c, 'root');
    await hasPart(c, 'layout-selector');
    await hasPart(c, 'layout');
    await hasPart(c, 'property');
    await hasPart(c, 'group-by');
    await hasPart(c, 'sub-group');
    await hasPart(c, 'order-option');
    await hasPart(c, 'empty-groups');
    await hasPart(c, 'sub-issues');
  },
  Disabled: async (c: Ctx) => {
    await hasPart(c, 'root');
    await expect(c.canvasElement.querySelector('[data-part="root"]')?.getAttribute('data-state')).toContain('disabled');
  },
  Geometry: async (c: Ctx) => {
    await hasPart(c, 'root');
  },
};
