/** Play functions for BillingPlans. */
import { expect, userEvent } from 'storybook/test';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };

/**
 * Find the component root.
 * @param ctx - Story context.
 * @returns The root element.
 */
const rootOf = (ctx: Ctx) => {
  const root = ctx.canvasElement.querySelector('[data-ui="billing-plans"]');
  expect(root, 'the billing plans root renders').not.toBeNull();
  return root as HTMLElement;
};

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  Default: async (ctx) => {
    const root = rootOf(ctx);
    await expect(root.getAttribute('role')).toBe('region');
    await expect(root.querySelectorAll('[data-part="plan-card"]').length).toBe(3);
    const annual = root.querySelectorAll('[data-part="frequency-option"]')[1] as HTMLElement;
    await userEvent.click(annual);
    await expect(root.getAttribute('data-frequency')).toBe('annual');
    await expect(root.querySelectorAll('[data-part="plan-price"]')[1]?.textContent).toContain('$120');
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
  Locked: async (ctx) => {
    await expect(rootOf(ctx).getAttribute('data-state')).toContain('locked');
  },
  Paywall: async (ctx) => {
    const root = rootOf(ctx);
    await expect(root.getAttribute('data-state')).toContain('paywall');
    await expect(root.querySelector('[data-part="paywall"]')?.hasAttribute('hidden')).toBe(false);
  },
};
