/** Play functions for AppRail stories. */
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
  /** The rail: a navigation landmark with items, the pin control and the status region. */
  Default: async (ctx) => {
    const root = part(ctx, 'root');
    await expect(root).not.toBeNull();
    await expect(root!.getAttribute('role')).toBe('navigation');
    await expect(part(ctx, 'item')).not.toBeNull();
    await expect(part(ctx, 'lock')).not.toBeNull();
    await expect(part(ctx, 'status')).not.toBeNull();
  },
  /** Geometry: the rail renders its icons and labels at their accessible slots. */
  Geometry: async (ctx) => {
    await expect(part(ctx, 'root')).not.toBeNull();
    await expect(part(ctx, 'icon')).not.toBeNull();
    await expect(part(ctx, 'label')).not.toBeNull();
  },
  /** Active: the current destination is exposed with aria-current. */
  Active: async (ctx) => {
    const items = Array.from(ctx.canvasElement.querySelectorAll('[data-part="item"]'));
    await expect(items.some((item) => item.getAttribute('aria-current') === 'page')).toBe(true);
  },
  /** Pinned: the rail root carries the pinned state and the pin control is pressed. */
  Pinned: async (ctx) => {
    const root = part(ctx, 'root');
    await expect(root).not.toBeNull();
    await expect(root!.getAttribute('data-state')).toContain('pinned');
    await expect(part(ctx, 'lock')!.getAttribute('aria-pressed')).toBe('true');
  },
  /** Disabled: every item is inert. */
  Disabled: async (ctx) => {
    const root = part(ctx, 'root');
    await expect(root).not.toBeNull();
    await expect(root!.getAttribute('data-state')).toContain('disabled');
    await expect((part(ctx, 'item') as HTMLElement).getAttribute('aria-disabled')).toBe('true');
  },
};
