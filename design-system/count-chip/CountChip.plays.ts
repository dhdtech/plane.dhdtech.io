/** Storybook plays for CountChip: compact formatting and exact accessible name. */
import { expect } from 'storybook/test';
import { motionSettled } from '../core/_kit/visual';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
const rootOf = (ctx: Ctx) => ctx.canvasElement.querySelector('[data-part="root"]') as HTMLElement | null;
const part = (ctx: Ctx, name: string) => ctx.canvasElement.querySelector(`[data-part="${name}"]`) as HTMLElement | null;

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  Default: async (ctx) => {
    const root = rootOf(ctx)!;
    await expect(root.getAttribute('role')).toBe('status');
    await expect(part(ctx, 'label')?.textContent).toBe('1.2K');
    await expect(root.getAttribute('aria-label')).toBe('1,234 in total');
    await motionSettled(ctx);
  },
  Geometry: async (ctx) => {
    await expect(rootOf(ctx)).not.toBeNull();
    await motionSettled(ctx);
  },
};
