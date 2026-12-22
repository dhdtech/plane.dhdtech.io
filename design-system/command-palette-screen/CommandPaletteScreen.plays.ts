/** Play functions for CommandPaletteScreen. */
import { expect, userEvent } from 'storybook/test';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };

/**
 * Find the component root.
 * @param ctx - Story context.
 * @returns The root element.
 */
const rootOf = (ctx: Ctx) => {
  const root = ctx.canvasElement.querySelector('[data-ui="command-palette-screen"]');
  expect(root, 'the command palette root renders').not.toBeNull();
  return root as HTMLElement;
};

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  Default: async (ctx) => {
    const root = rootOf(ctx);
    await expect(root.getAttribute('role')).toBe('region');
    await expect(root.querySelectorAll('[data-part="item"]').length).toBe(3);
    await userEvent.click(root.querySelector('[data-part="scope-toggle"]') as HTMLElement);
    await expect(root.querySelector('[data-part="scope-toggle"]')?.textContent).toContain('Current page');
  },
  Geometry: async () => {},
  Open: async (ctx) => {
    await expect(rootOf(ctx).getAttribute('data-state')).toContain('open');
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
