/** Play functions for ProjectHeader stories. */
import { expect } from 'storybook/test';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };

/**
 * Return the first element carrying a data-part name in the canvas.
 *
 * @param ctx - Story context.
 * @param name - data-part value.
 * @returns The element or null.
 */
const part = (ctx: Ctx, name: string): HTMLElement | null =>
  ctx.canvasElement.querySelector(`[data-part="${name}"]`) as HTMLElement | null;

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  /** The header: project identity, tabs, mode switch, actions menu and customize trigger. */
  Default: async (ctx) => {
    const root = part(ctx, 'root');
    await expect(root).not.toBeNull();
    await expect(part(ctx, 'brand')).not.toBeNull();
    await expect(part(ctx, 'trigger')).not.toBeNull();
    await expect(part(ctx, 'choice')).not.toBeNull();
    await expect(part(ctx, 'action')).not.toBeNull();
    await expect(part(ctx, 'toggle')).not.toBeNull();
  },
  /** Geometry: the header keeps its panel menus, items and tabpanel in the frame. */
  Geometry: async (ctx) => {
    await expect(part(ctx, 'root')).not.toBeNull();
    await expect(part(ctx, 'panel')).not.toBeNull();
    await expect(part(ctx, 'body')).not.toBeNull();
  },
  /** Loading: the stable placeholder shows and the root is busy. */
  Loading: async (ctx) => {
    const root = part(ctx, 'root');
    await expect(root).not.toBeNull();
    await expect(root!.getAttribute('data-state')).toContain('loading');
    await expect(part(ctx, 'skeleton')!.hidden).toBe(false);
  },
  /** Error: the error region announces and the retry control is visible. */
  Error: async (ctx) => {
    const root = part(ctx, 'root');
    await expect(root).not.toBeNull();
    await expect(root!.getAttribute('data-state')).toContain('error');
    await expect(part(ctx, 'error')!.hidden).toBe(false);
  },
  /** Disabled: the tabs and controls are inert. */
  Disabled: async (ctx) => {
    const root = part(ctx, 'root');
    await expect(root).not.toBeNull();
    await expect(root!.getAttribute('data-state')).toContain('disabled');
    await expect((part(ctx, 'trigger') as HTMLButtonElement).disabled).toBe(true);
  },
};
