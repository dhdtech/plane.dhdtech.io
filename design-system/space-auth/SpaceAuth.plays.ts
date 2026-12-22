/** Plays for SpaceAuth: landing regions, loading preservation and error recovery. */
import { expect } from 'storybook/test';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };

/** Find the auth root. */
const rootOf = (ctx: Ctx): HTMLElement | null =>
  ctx.canvasElement.querySelector('[data-part="root"]') as HTMLElement | null;

/** Assert the frame renders its root. */
const expectRoot = async (ctx: Ctx): Promise<HTMLElement> => {
  const root = rootOf(ctx);
  await expect(root, 'the space auth root renders').not.toBeNull();
  return root as HTMLElement;
};

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  Default: async (ctx) => {
    const root = await expectRoot(ctx);
    await expect(root.getAttribute('role'), 'the auth screen is a region').toBe('region');
    await expect(ctx.canvasElement.querySelector('[data-part="title"]')?.textContent, 'the title renders').toBe('Sign in to Website Redesign');
    await expect(ctx.canvasElement.querySelector('[data-part="banner"]')?.textContent, 'the banner renders').toBe('Sign in to view this public board.');
    await expect((ctx.canvasElement.querySelector('[data-part="landing"]') as HTMLElement).hidden, 'the landing step is visible').toBe(false);
    await expect((ctx.canvasElement.querySelector('[data-part="email-step"]') as HTMLElement).hidden, 'the email step is hidden at landing').toBe(true);
    await expect(ctx.canvasElement.querySelector('[data-part="terms"]')?.textContent, 'terms are shown').toContain('Terms of Service');
    await expect(ctx.canvasElement.querySelector('[data-part="submit"]'), 'the submit control renders').not.toBeNull();
  },

  Loading: async (ctx) => {
    const root = await expectRoot(ctx);
    await expect(root.getAttribute('data-state')?.split(/\s+/), 'the loading state is carried').toContain('loading');
    await expect((ctx.canvasElement.querySelector('[data-part="submit"]') as HTMLButtonElement).disabled, 'repeat submission is disabled').toBe(true);
    await expect(ctx.canvasElement.querySelector('[data-part="status"]')?.textContent, 'the busy status is announced').not.toBe('');
  },

  Error: async (ctx) => {
    const root = await expectRoot(ctx);
    await expect(root.getAttribute('data-state')?.split(/\s+/), 'the error state is carried').toContain('error');
    await expect((ctx.canvasElement.querySelector('[data-part="error"]') as HTMLElement).hidden, 'the error message is shown').toBe(false);
    await expect((ctx.canvasElement.querySelector('[data-part="retry"]') as HTMLElement).hidden, 'the retry control is shown').toBe(false);
  },

  Geometry: async (ctx) => {
    await expectRoot(ctx);
    await expect(ctx.canvasElement.querySelector('[data-part="field"]'), 'the field part renders').not.toBeNull();
    await expect(ctx.canvasElement.querySelector('[data-part="control"]')?.tagName.toLowerCase(), 'the control is an input').toBe('input');
  },
};
