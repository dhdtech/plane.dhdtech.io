/** Play functions for AuthScreens. */
import { expect, userEvent } from 'storybook/test';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };

/**
 * Find the component root.
 * @param ctx - Story context.
 * @returns The root element.
 */
const rootOf = (ctx: Ctx) => {
  const root = ctx.canvasElement.querySelector('[data-ui="auth-screens"]');
  expect(root, 'the auth screen root renders').not.toBeNull();
  return root as HTMLElement;
};

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  Default: async (ctx) => {
    const root = rootOf(ctx);
    await expect(root.getAttribute('role')).toBe('region');
    const password = root.querySelector('input[type="password"]') as HTMLInputElement | null;
    await expect(password, 'the password field renders with a persistent label').not.toBeNull();
    await userEvent.click(root.querySelector('[data-part="password-toggle"]') as HTMLElement);
    await expect(root.querySelector('input[type="text"]'), 'show/hide switches the input type').not.toBeNull();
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
  Restricted: async (ctx) => {
    await expect(rootOf(ctx).getAttribute('data-state')).toContain('restricted');
  },
};
