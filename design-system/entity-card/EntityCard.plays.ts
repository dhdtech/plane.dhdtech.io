/** Storybook plays for EntityCard: variants, activation, quick actions and state carriers. */
import { expect, userEvent } from 'storybook/test';
import { motionSettled } from '../core/_kit/visual';
import { activations, quickActions, reset } from './EntityCard.fixtures';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
const rootOf = (ctx: Ctx) => ctx.canvasElement.querySelector('[data-part="root"]') as HTMLElement | null;
const part = (ctx: Ctx, name: string) => ctx.canvasElement.querySelector(`[data-part="${name}"]`) as HTMLElement | null;
const parts = (ctx: Ctx, name: string) => Array.from(ctx.canvasElement.querySelectorAll(`[data-part="${name}"]`)) as HTMLElement[];

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  Default: async (ctx) => {
    reset();
    const root = rootOf(ctx)!;
    await expect(root.getAttribute('role')).toBe('article');
    await expect(root.tagName.toLowerCase()).toBe('article');
    await expect(part(ctx, 'title')?.textContent).toBe('Website Redesign');
    await expect(parts(ctx, 'metadata').length).toBeGreaterThan(0);
    await expect(part(ctx, 'progress')).not.toBeNull();
    await userEvent.click(part(ctx, 'trigger')!);
    await expect(activations.length).toBe(1);
    await userEvent.click(parts(ctx, 'quick-action')[0]!);
    await expect(quickActions.length).toBe(1);
    await motionSettled(ctx);
  },
  Selected: async (ctx) => {
    await expect(rootOf(ctx)!.getAttribute('data-state')).toContain('selected');
  },
  Disabled: async (ctx) => {
    const root = rootOf(ctx)!;
    await expect(root.getAttribute('data-state')).toContain('disabled');
    await expect((part(ctx, 'trigger') as HTMLButtonElement).disabled).toBe(true);
  },
  Loading: async (ctx) => {
    const root = rootOf(ctx)!;
    await expect(root.getAttribute('data-state')).toContain('loading');
    await expect(parts(ctx, 'skeleton').length).toBeGreaterThan(0);
  },
  Geometry: async (ctx) => {
    const root = rootOf(ctx)!;
    await expect(root.className).toContain('w-full');
    await motionSettled(ctx);
  },
};
