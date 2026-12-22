/** Storybook plays for EditionBadge: edition label and upgrade action. */
import { expect, userEvent } from 'storybook/test';
import { motionSettled } from '../core/_kit/visual';
import { reset, upgrades } from './EditionBadge.fixtures';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
const rootOf = (ctx: Ctx) => ctx.canvasElement.querySelector('[data-part="root"]') as HTMLElement | null;
const part = (ctx: Ctx, name: string) => ctx.canvasElement.querySelector(`[data-part="${name}"]`) as HTMLElement | null;

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  Default: async (ctx) => {
    reset();
    const root = rootOf(ctx)!;
    await expect(root.getAttribute('role')).toBe('group');
    await expect(part(ctx, 'label')?.textContent).toBe('Pro');
    await userEvent.click(part(ctx, 'action')!);
    await expect(upgrades.length).toBe(1);
    await motionSettled(ctx);
  },
  Geometry: async (ctx) => {
    await expect(rootOf(ctx)).not.toBeNull();
    await motionSettled(ctx);
  },
};
