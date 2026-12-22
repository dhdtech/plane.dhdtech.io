/** Play functions for PagesShell. */
import { expect } from 'storybook/test';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };

/**
 * Find the component root.
 * @param ctx - Story context.
 * @returns The root element.
 */
const rootOf = (ctx: Ctx) => {
  const root = ctx.canvasElement.querySelector('[data-ui="pages-shell"]');
  expect(root, 'the pages shell root renders').not.toBeNull();
  return root as HTMLElement;
};

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  Default: async (ctx) => {
    const root = rootOf(ctx);
    await expect(root.getAttribute('role')).toBe('region');
    await expect(root.querySelectorAll('[data-part="page-item"]').length).toBe(2);
    await expect(root.querySelectorAll('[data-part="version"]').length).toBe(2);
    await expect(root.querySelectorAll('[data-part="filter-tab"]').length).toBe(3);
    await expect(root.querySelectorAll('[data-part="outline-item"]').length).toBe(2);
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
  Offline: async (ctx) => {
    const root = rootOf(ctx);
    await expect(root.getAttribute('data-state')).toContain('offline');
    await expect(root.querySelector('[data-part="offline"]')?.hasAttribute('hidden')).toBe(false);
  },
  Syncing: async (ctx) => {
    await expect(rootOf(ctx).getAttribute('data-state')).toContain('syncing');
  },
};
