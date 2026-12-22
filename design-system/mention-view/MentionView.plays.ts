/** Play assertions for MentionView. */
import { expect } from 'storybook/test';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
/**
 * Find the mention root.
 *
 * @param c - Play context.
 * @returns Root element or null.
 */
const rootOf = (c: Ctx) => c.canvasElement.querySelector('[data-ui="mention-view"]') as HTMLElement | null;
/**
 * Find a named part.
 *
 * @param c - Play context.
 * @param name - Part name.
 * @returns Part element or null.
 */
const partOf = (c: Ctx, name: string) => c.canvasElement.querySelector(`[data-part="${name}"]`) as HTMLElement | null;

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  Default: async (ctx) => {
    await expect(rootOf(ctx), 'mention-view root renders').not.toBeNull();
    await expect(partOf(ctx, 'avatar'), 'avatar slot renders').not.toBeNull();
    await expect(partOf(ctx, 'label')?.textContent ?? '', 'label renders the mention name').toContain('Ana Ribeiro');
    await expect(partOf(ctx, 'description')?.textContent ?? '', 'subtitle renders').toContain('ana.ribeiro@example.com');
    await expect(partOf(ctx, 'close'), 'removable mention exposes remove control').not.toBeNull();
  },
  Selected: async (ctx) => {
    await expect(rootOf(ctx)?.getAttribute('data-state') ?? '', 'root carries selected state').toContain('selected');
  },
  Geometry: async (ctx) => {
    await expect(rootOf(ctx)?.getAttribute('role'), 'mention group renders in geometry frame').toBe('group');
  },
};
