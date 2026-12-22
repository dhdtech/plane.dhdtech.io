/** FilterChips story plays: chip anatomy, nested groups, +N overflow and clear-all control render. */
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
    await hasPart(c, 'chip');
    await hasPart(c, 'chip-remove');
    await hasPart(c, 'overflow');
    await hasPart(c, 'clear-filters');
    await hasPart(c, 'list');
    await hasPart(c, 'group');
    await expect(c.canvasElement.querySelector('[data-part="overflow"]')?.textContent).toContain('+2');
  },
  Disabled: async (c: Ctx) => {
    await hasPart(c, 'root');
    await expect(c.canvasElement.querySelector('[data-part="root"]')?.getAttribute('data-state')).toContain('disabled');
    await expect(c.canvasElement.querySelector('[data-part="clear-filters"]')?.hasAttribute('disabled')).toBe(true);
  },
  Geometry: async (c: Ctx) => {
    await hasPart(c, 'root');
  },
};
