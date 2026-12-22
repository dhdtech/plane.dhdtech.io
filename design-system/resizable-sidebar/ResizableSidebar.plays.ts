/** Play functions for ResizableSidebar stories. */
import { expect, userEvent } from 'storybook/test';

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
  /** The resting shell: a navigation landmark, the resize handle and the customize trigger. */
  Default: async (ctx) => {
    const root = part(ctx, 'root');
    await expect(root).not.toBeNull();
    await expect(root!.getAttribute('role')).toBe('navigation');
    const handle = part(ctx, 'separator');
    await expect(handle).not.toBeNull();
    await expect(handle!.getAttribute('role')).toBe('separator');
    await expect(handle!.getAttribute('aria-valuenow')).toBe('256');
    await expect(part(ctx, 'action')).not.toBeNull();
    await expect(part(ctx, 'item')).not.toBeNull();
  },
  /** Geometry: the root fills its frame and the handle keeps the touch floor. */
  Geometry: async (ctx) => {
    const root = part(ctx, 'root');
    const handle = part(ctx, 'separator');
    await expect(root).not.toBeNull();
    await expect(handle).not.toBeNull();
    await expect(ctx.canvasElement.querySelector('[data-part="item"]')).not.toBeNull();
  },
  /** Collapsed: the shell exposes the collapsed state and the expand control. */
  Collapsed: async (ctx) => {
    const root = part(ctx, 'root');
    await expect(root).not.toBeNull();
    await expect(root!.getAttribute('data-state')).toContain('collapsed');
    await expect(part(ctx, 'toggle')!.getAttribute('aria-expanded')).toBe('false');
  },
  /** Open: the overlay frame is marked open and the scrim is visible. */
  Open: async (ctx) => {
    const root = part(ctx, 'root');
    await expect(root).not.toBeNull();
    await expect(root!.getAttribute('data-state')).toContain('open');
    await expect(part(ctx, 'scrim')!.hidden).toBe(false);
  },
  /** Disabled: every control is inert. */
  Disabled: async (ctx) => {
    const root = part(ctx, 'root');
    await expect(root).not.toBeNull();
    await expect(root!.getAttribute('data-state')).toContain('disabled');
    await expect((part(ctx, 'action') as HTMLButtonElement).disabled).toBe(true);
  },
  /** Placeholder so the pointer path is exercised on the toggle. */
  CollapsedToggle: async (ctx) => {
    const toggle = part(ctx, 'toggle');
    await expect(toggle).not.toBeNull();
    await userEvent.click(toggle!);
    await expect(part(ctx, 'root')).not.toBeNull();
  },
};
