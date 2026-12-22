/** FilterDropdown story plays: the legacy trigger, icon pair, grouped options and applied indicator render. */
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
    await hasPart(c, 'trigger');
    await hasPart(c, 'icon');
    await hasPart(c, 'mini');
    await hasPart(c, 'panel');
    await hasPart(c, 'group-heading');
    await hasPart(c, 'item');
  },
  Open: async (c: Ctx) => {
    await hasPart(c, 'panel');
    await expect(c.canvasElement.querySelector('[data-part="root"]')?.getAttribute('data-state')).toContain('open');
  },
  Disabled: async (c: Ctx) => {
    await expect(c.canvasElement.querySelector('[data-part="root"]')?.getAttribute('data-state')).toContain('disabled');
    await expect(c.canvasElement.querySelector('[data-part="trigger"]')?.hasAttribute('disabled')).toBe(true);
  },
  Applied: async (c: Ctx) => {
    await hasPart(c, 'indicator');
    await expect(c.canvasElement.querySelector('[data-part="root"]')?.getAttribute('data-state')).toContain('applied');
  },
  Geometry: async (c: Ctx) => {
    await hasPart(c, 'root');
  },
};
