/** Play functions for ExporterUi. */
import { expect, userEvent } from 'storybook/test';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };

/**
 * Find the component root.
 * @param ctx - Story context.
 * @returns The root element.
 */
const rootOf = (ctx: Ctx) => {
  const root = ctx.canvasElement.querySelector('[data-ui="exporter-ui"]');
  expect(root, 'the exporter root renders').not.toBeNull();
  return root as HTMLElement;
};

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  Default: async (ctx) => {
    const root = rootOf(ctx);
    await expect(root.getAttribute('role')).toBe('region');
    await expect(root.querySelectorAll('[data-part="panel-tab"]').length).toBe(4);
    await userEvent.click(root.querySelectorAll('[data-part="panel-tab"]')[3] as HTMLElement);
    const copy = root.querySelector('[data-part="copy-token"]') as HTMLElement;
    await userEvent.click(copy);
    await expect(root.querySelector('[data-part="copy-status"]')?.textContent).toContain('copied');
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
