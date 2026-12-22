/** FilterBar story plays: the wrapper renders chips, the save-view dialog and recovery affordances. */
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
    await hasPart(c, 'save-view');
    await hasPart(c, 'panel');
  },
  Loading: async (c: Ctx) => {
    await hasPart(c, 'root');
    await hasPart(c, 'skeleton');
    await expect(c.canvasElement.querySelector('[data-part="root"]')?.getAttribute('data-state')).toContain('loading');
  },
  Disabled: async (c: Ctx) => {
    await expect(c.canvasElement.querySelector('[data-part="root"]')?.getAttribute('data-state')).toContain('disabled');
  },
  Invalid: async (c: Ctx) => {
    await expect(c.canvasElement.querySelector('[data-part="root"]')?.getAttribute('data-state')).toContain('invalid');
  },
  Dirty: async (c: Ctx) => {
    await expect(c.canvasElement.querySelector('[data-part="root"]')?.getAttribute('data-state')).toContain('dirty');
  },
  Saving: async (c: Ctx) => {
    await expect(c.canvasElement.querySelector('[data-part="root"]')?.getAttribute('data-state')).toContain('saving');
  },
  Failed: async (c: Ctx) => {
    await hasPart(c, 'notice');
    await expect(c.canvasElement.querySelector('[data-part="root"]')?.getAttribute('data-state')).toContain('failed');
  },
  Success: async (c: Ctx) => {
    await expect(c.canvasElement.querySelector('[data-part="root"]')?.getAttribute('data-state')).toContain('success');
  },
  Conflicted: async (c: Ctx) => {
    await expect(c.canvasElement.querySelector('[data-part="root"]')?.getAttribute('data-state')).toContain('conflicted');
  },
  Offline: async (c: Ctx) => {
    await expect(c.canvasElement.querySelector('[data-part="root"]')?.getAttribute('data-state')).toContain('offline');
  },
  Geometry: async (c: Ctx) => {
    await hasPart(c, 'root');
  },
};
