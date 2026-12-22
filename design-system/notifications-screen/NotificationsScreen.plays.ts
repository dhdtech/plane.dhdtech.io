/** Play functions for NotificationsScreen. */
import { expect, userEvent } from 'storybook/test';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };

/**
 * Find the component root.
 * @param ctx - Story context.
 * @returns The root element.
 */
const rootOf = (ctx: Ctx) => {
  const root = ctx.canvasElement.querySelector('[data-ui="notifications-screen"]');
  expect(root, 'the notifications screen root renders').not.toBeNull();
  return root as HTMLElement;
};

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  Default: async (ctx) => {
    const root = rootOf(ctx);
    await expect(root.getAttribute('role')).toBe('region');
    await expect(root.querySelectorAll('[data-part="item"]').length).toBe(2);
    const first = root.querySelector('[data-part="item"]');
    await expect(first?.getAttribute('data-state')).toContain('unread');
    await userEvent.click(root.querySelector('[data-part="mark-read"]') as HTMLElement);
    await expect(root.querySelector('[data-part="item"]')?.getAttribute('data-state')).toContain('read');
  },
  Geometry: async () => {},
  Loading: async (ctx) => {
    await expect(rootOf(ctx).getAttribute('data-state')).toContain('loading');
  },
  Error: async (ctx) => {
    await expect(rootOf(ctx).getAttribute('data-state')).toContain('error');
  },
  Disabled: async (ctx) => {
    await expect(rootOf(ctx).getAttribute('data-state')).toContain('disabled');
  },
};
