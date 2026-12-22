/** FilterRow story plays: the frame renders, the loading skeleton and invalid fallback are present. */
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
    await hasPart(c, 'condition');
    await hasPart(c, 'save');
    await hasPart(c, 'update-view');
  },
  Loading: async (c: Ctx) => {
    await hasPart(c, 'root');
    await hasPart(c, 'skeleton');
    await expect(c.canvasElement.querySelector('[data-part="root"]')?.getAttribute('data-state')).toContain('loading');
  },
  Disabled: async (c: Ctx) => {
    await hasPart(c, 'root');
    await expect(c.canvasElement.querySelector('[data-part="root"]')?.getAttribute('data-state')).toContain('disabled');
  },
  Invalid: async (c: Ctx) => {
    await hasPart(c, 'root');
    await hasPart(c, 'fallback');
    await expect(c.canvasElement.querySelector('[data-part="root"]')?.getAttribute('data-state')).toContain('invalid');
  },
  Dirty: async (c: Ctx) => {
    await hasPart(c, 'root');
    await expect(c.canvasElement.querySelector('[data-part="root"]')?.getAttribute('data-state')).toContain('dirty');
  },
  Geometry: async (c: Ctx) => {
    await hasPart(c, 'root');
  },
};
