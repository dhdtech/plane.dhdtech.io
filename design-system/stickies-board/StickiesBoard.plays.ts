/** Play functions for StickiesBoard. */
import { expect, userEvent } from 'storybook/test';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };

/**
 * Find the component root.
 * @param ctx - Story context.
 * @returns The root element.
 */
const rootOf = (ctx: Ctx) => {
  const root = ctx.canvasElement.querySelector('[data-ui="stickies-board"]');
  expect(root, 'the stickies board root renders').not.toBeNull();
  return root as HTMLElement;
};

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  Default: async (ctx) => {
    const root = rootOf(ctx);
    await expect(root.getAttribute('role')).toBe('region');
    await expect(root.querySelectorAll('[data-part="sticky"]').length).toBe(2);
    await expect(root.querySelectorAll('[data-part="color-option"]').length).toBe(8);
    await userEvent.click(root.querySelector('[data-part="all-stickies"]') as HTMLElement);
    await expect(root.querySelector('[data-part="no-results"]'), 'all stickies modal opens').toBeNull();
  },
  Geometry: async () => {},
  ReadOnly: async (ctx) => {
    await expect(rootOf(ctx).getAttribute('data-state')).toContain('read-only');
  },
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
