/** Plays for SpaceShell: shell regions, adaptive states and avatar hiding. */
import { expect } from 'storybook/test';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };

/** Find the shell root. */
const rootOf = (ctx: Ctx): HTMLElement | null =>
  ctx.canvasElement.querySelector('[data-part="root"]') as HTMLElement | null;

/** Assert the frame renders its root. */
const expectRoot = async (ctx: Ctx): Promise<HTMLElement> => {
  const root = rootOf(ctx);
  await expect(root, 'the space shell root renders').not.toBeNull();
  return root as HTMLElement;
};

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  Default: async (ctx) => {
    const root = await expectRoot(ctx);
    await expect(root.getAttribute('role'), 'the shell is a region').toBe('region');
    await expect(ctx.canvasElement.querySelector('[data-part="header"]'), 'the header renders').not.toBeNull();
    await expect(ctx.canvasElement.querySelector('[data-part="title"]')?.textContent, 'the project name renders').toBe('Website Redesign');
    await expect(ctx.canvasElement.querySelector('[data-part="controls"]'), 'the controls slot renders').not.toBeNull();
    await expect(ctx.canvasElement.querySelector('[data-part="footer"]'), 'the footer renders').not.toBeNull();
    await expect(ctx.canvasElement.querySelector('[data-part="avatar"]'), 'the owner avatar renders while not embedded').not.toBeNull();
    await expect(ctx.canvasElement.querySelector('[data-part="skip-link"]?.getAttribute("href")'), 'the skip link targets the content').toBe('#space-shell-content');
  },

  Loading: async (ctx) => {
    const root = await expectRoot(ctx);
    await expect(root.getAttribute('data-state')?.split(/\s+/), 'the loading state is carried').toContain('loading');
    await expect((ctx.canvasElement.querySelector('[data-part="loading-logo"]') as HTMLElement).hidden, 'the loading logo is shown').toBe(false);
    await expect(ctx.canvasElement.querySelector('[data-part="status"]')?.textContent, 'the loading status is announced').not.toBe('');
  },

  Error: async (ctx) => {
    const root = await expectRoot(ctx);
    await expect(root.getAttribute('data-state')?.split(/\s+/), 'the error state is carried').toContain('error');
    await expect((ctx.canvasElement.querySelector('[data-part="error"]') as HTMLElement).hidden, 'the error panel is shown').toBe(false);
    await expect(ctx.canvasElement.querySelector('[data-part="retry"]'), 'the recovery control renders').not.toBeNull();
  },

  Geometry: async (ctx) => {
    await expectRoot(ctx);
    await expect(ctx.canvasElement.querySelector('[data-part="icon"]')?.tagName.toLowerCase(), 'the logo mark is an svg').toBe('svg');
  },

  WithAvatar: async (ctx) => {
    await expectRoot(ctx);
    await expect(ctx.canvasElement.querySelector('[data-part="avatar"]'), 'the avatar renders when supplied').not.toBeNull();
  },

  WithoutAvatar: async (ctx) => {
    await expectRoot(ctx);
    await expect(ctx.canvasElement.querySelector('[data-part="avatar"]'), 'the avatar is absent when not supplied').toBeNull();
  },
};
