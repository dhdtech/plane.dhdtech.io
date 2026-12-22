/** Storybook plays for WidgetStack: collapse state, visibility, action row, modal and states. */
import { expect, userEvent } from 'storybook/test';
import { motionSettled } from '../core/_kit/visual';
import { collapses, created, reset, resets, visibility } from './WidgetStack.fixtures';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
const rootOf = (ctx: Ctx) => ctx.canvasElement.querySelector('[data-part="root"]') as HTMLElement | null;
const part = (ctx: Ctx, name: string) => ctx.canvasElement.querySelector(`[data-part="${name}"]`) as HTMLElement | null;
const parts = (ctx: Ctx, name: string) => Array.from(ctx.canvasElement.querySelectorAll(`[data-part="${name}"]`)) as HTMLElement[];

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  Default: async (ctx) => {
    reset();
    const root = rootOf(ctx)!;
    await expect(root.getAttribute('role')).toBe('region');
    await expect(parts(ctx, 'widget').length).toBe(2);
    // Collapse a widget: state updates and the host is notified.
    const collapse = parts(ctx, 'collapse')[0]!;
    await userEvent.click(collapse);
    await expect(collapses.length).toBe(1);
    await expect(collapse.getAttribute('aria-expanded')).toBe('false');
    // Hidden widget configuration adds a hidden widget back.
    const hiddenToggle = part(ctx, 'hidden-toggle')!;
    await userEvent.click(hiddenToggle);
    await expect(visibility.length).toBe(1);
    await expect(parts(ctx, 'widget').length).toBe(3);
    // Action row and reset callbacks.
    await userEvent.click(part(ctx, 'create')!);
    await expect(created.length).toBe(1);
    await userEvent.click(part(ctx, 'reset')!);
    await expect(resets.length).toBe(1);
    await motionSettled(ctx);
  },
  Collapsed: async (ctx) => {
    const root = rootOf(ctx)!;
    await expect(root.getAttribute('data-state')).toContain('collapsed');
    const widget = parts(ctx, 'widget')[0]!;
    await expect(widget.getAttribute('data-state')).toBe('collapsed');
  },
  Loading: async (ctx) => {
    const root = rootOf(ctx)!;
    await expect(root.getAttribute('data-state')).toContain('loading');
    await expect(parts(ctx, 'skeleton').length).toBeGreaterThan(0);
  },
  Error: async (ctx) => {
    const root = rootOf(ctx)!;
    await expect(root.getAttribute('data-state')).toContain('error');
    await expect(part(ctx, 'error')?.textContent).toContain('Could not load widgets.');
  },
  Empty: async (ctx) => {
    const root = rootOf(ctx)!;
    await expect(root.getAttribute('data-state')).toContain('empty');
    await expect(part(ctx, 'empty')?.textContent).toContain('No widgets yet');
  },
  Geometry: async (ctx) => {
    const root = rootOf(ctx)!;
    await expect(root.className).toContain('w-full');
    await expect(part(ctx, 'modal')).not.toBeNull();
    await motionSettled(ctx);
  },
};
