/** Storybook plays for CardGrid: layouts, item action, quick actions, load more and states. */
import { expect, userEvent } from 'storybook/test';
import { motionSettled } from '../core/_kit/visual';
import { activations, loadMores, quickActions, reset } from './CardGrid.fixtures';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
const rootOf = (ctx: Ctx) => ctx.canvasElement.querySelector('[data-part="root"]') as HTMLElement | null;
const part = (ctx: Ctx, name: string) => ctx.canvasElement.querySelector(`[data-part="${name}"]`) as HTMLElement | null;
const parts = (ctx: Ctx, name: string) => Array.from(ctx.canvasElement.querySelectorAll(`[data-part="${name}"]`)) as HTMLElement[];

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  Default: async (ctx) => {
    reset();
    const root = rootOf(ctx)!;
    await expect(root.getAttribute('role')).toBe('region');
    await expect(parts(ctx, 'item').length).toBe(3);
    await userEvent.click(parts(ctx, 'item')[0]!.querySelector('[data-part="trigger"]') as HTMLElement);
    await expect(activations[0]).toBe('prj-1');
    await userEvent.click(parts(ctx, 'quick-action')[0]!);
    await expect(quickActions[0]).toEqual({ id: 'prj-1', action: 'open' });
    await userEvent.click(part(ctx, 'load-more')!);
    await expect(loadMores.length).toBe(1);
    await motionSettled(ctx);
  },
  Loading: async (ctx) => {
    const root = rootOf(ctx)!;
    await expect(root.getAttribute('data-state')).toContain('loading');
    await expect(parts(ctx, 'skeleton').length).toBeGreaterThan(0);
  },
  Empty: async (ctx) => {
    const root = rootOf(ctx)!;
    await expect(root.getAttribute('data-state')).toContain('empty');
    await expect(part(ctx, 'empty')?.textContent).toContain('No cards yet');
  },
  Geometry: async (ctx) => {
    const root = rootOf(ctx)!;
    await expect(root.className).toContain('w-full');
    await expect(part(ctx, 'grid')).not.toBeNull();
    await motionSettled(ctx);
  },
};
