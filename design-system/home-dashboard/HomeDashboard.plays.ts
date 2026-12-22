/** Play functions for HomeDashboard. */
import { expect } from 'storybook/test';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };

/**
 * Find the component root.
 * @param ctx - Story context.
 * @returns The root element.
 */
const rootOf = (ctx: Ctx) => {
  const root = ctx.canvasElement.querySelector('[data-ui="home-dashboard"]');
  expect(root, 'the home dashboard root renders').not.toBeNull();
  return root as HTMLElement;
};

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  Default: async (ctx) => {
    const root = rootOf(ctx);
    await expect(root.getAttribute('role')).toBe('region');
    await expect(root.querySelectorAll('[data-part="widget"]').length).toBe(3);
    await expect(root.querySelectorAll('[data-part="activity-filter"]').length).toBe(4);
  },
  Geometry: async () => {},
  Empty: async (ctx) => {
    const root = rootOf(ctx);
    await expect(root.getAttribute('data-state')).toContain('empty');
    await expect(root.querySelector('[data-part="empty-state"]')?.hasAttribute('hidden')).toBe(false);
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
