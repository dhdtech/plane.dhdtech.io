/** Play functions for ControlLink stories. */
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
  /** Default: a link-shaped control with its label and a safe destination. */
  Default: async (ctx) => {
    const root = part(ctx, 'root');
    await expect(root).not.toBeNull();
    await expect(root!.getAttribute('role')).toBe('link');
    await expect(root!.getAttribute('href')).toBe('/items/1');
    await expect(part(ctx, 'label')!.textContent).toBe('Open item');
  },
  /** Geometry: the control keeps its label and indicator slots. */
  Geometry: async (ctx) => {
    await expect(part(ctx, 'root')).not.toBeNull();
    await expect(part(ctx, 'label')).not.toBeNull();
    await expect(part(ctx, 'indicator')).not.toBeNull();
  },
  /** Active: the active state and the current marker are exposed. */
  Active: async (ctx) => {
    const root = part(ctx, 'root');
    await expect(root).not.toBeNull();
    await expect(root!.getAttribute('data-state')).toContain('active');
    await expect(root!.getAttribute('aria-current')).toBe('page');
  },
  /** Disabled: the control is inert and has no destination. */
  Disabled: async (ctx) => {
    const root = part(ctx, 'root');
    await expect(root).not.toBeNull();
    await expect(root!.getAttribute('data-state')).toContain('disabled');
    await expect(root!.getAttribute('aria-disabled')).toBe('true');
    await expect(root!.getAttribute('href')).toBeNull();
  },
};
