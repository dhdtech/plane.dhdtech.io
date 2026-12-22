/** Play assertions for AccessSpecifier. */
import { expect, userEvent } from 'storybook/test';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
/**
 * Find the root element.
 *
 * @param c - Play context.
 * @returns Root element or null.
 */
const rootOf = (c: Ctx) => c.canvasElement.querySelector('[data-ui="access-specifier"]') as HTMLElement | null;

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  Default: async (ctx) => {
    const root = rootOf(ctx);
    await expect(root, 'access-specifier root renders').not.toBeNull();
    await expect(root?.getAttribute('role'), 'root is a radiogroup').toBe('radiogroup');
    const choices = ctx.canvasElement.querySelectorAll<HTMLButtonElement>('[data-part="choice"]');
    await expect(choices.length, 'both private and public options render').toBe(2);
    await expect(choices[0]?.getAttribute('aria-checked'), 'initial option is checked').toBe('true');
    await userEvent.click(choices[1]!);
    await expect(choices[1]?.getAttribute('aria-checked'), 'clicking changes the selected option').toBe('true');
  },
  Disabled: async (ctx) => {
    const root = rootOf(ctx);
    await expect(root?.getAttribute('data-state') ?? '', 'disabled state is exposed').toContain('disabled');
    const choices = ctx.canvasElement.querySelectorAll<HTMLButtonElement>('[data-part="choice"]');
    await expect(Array.from(choices).every((choice) => choice.disabled), 'all choices are disabled').toBe(true);
  },
  Geometry: async (ctx) => {
    await expect(rootOf(ctx), 'root renders in the geometry frame').not.toBeNull();
  },
};
