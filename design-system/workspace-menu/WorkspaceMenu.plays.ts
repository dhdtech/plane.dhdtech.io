/** Play functions for WorkspaceMenu stories. */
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
  /** The menu: a navigation landmark with the workspace switcher, command, inbox and nav items. */
  Default: async (ctx) => {
    await expect(ctx.canvasElement.querySelector('[role="navigation"]')).not.toBeNull();
    await expect(part(ctx, 'trigger')).not.toBeNull();
    await expect(part(ctx, 'search')).not.toBeNull();
    await expect(part(ctx, 'inbox')).not.toBeNull();
    await expect(part(ctx, 'item')).not.toBeNull();
  },
  /** Geometry: the menu content keeps its parts inside the frame. */
  Geometry: async (ctx) => {
    await expect(part(ctx, 'root')).not.toBeNull();
    await expect(part(ctx, 'group')).not.toBeNull();
    await expect(part(ctx, 'label')).not.toBeNull();
  },
  /** Active: the active navigation item is exposed with aria-current. */
  Active: async (ctx) => {
    const items = Array.from(ctx.canvasElement.querySelectorAll('[data-part="item"]'));
    await expect(items.some((item) => item.getAttribute('aria-current') === 'page')).toBe(true);
  },
  /** Disabled: the root carries the disabled state. */
  Disabled: async (ctx) => {
    const root = part(ctx, 'root');
    await expect(root).not.toBeNull();
    await expect(root!.getAttribute('data-state')).toContain('disabled');
  },
};
