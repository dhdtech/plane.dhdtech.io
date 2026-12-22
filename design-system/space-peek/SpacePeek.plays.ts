/** Plays for SpacePeek: modes, signed-out prompt, loading, error and saving frames. */
import { expect } from 'storybook/test';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };

/** Find the peek root. */
const rootOf = (ctx: Ctx): HTMLElement | null =>
  ctx.canvasElement.querySelector('[data-part="root"]') as HTMLElement | null;

/** Assert the frame renders its root. */
const expectRoot = async (ctx: Ctx): Promise<HTMLElement> => {
  const root = rootOf(ctx);
  await expect(root, 'the peek root renders').not.toBeNull();
  return root as HTMLElement;
};

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  Default: async (ctx) => {
    const root = await expectRoot(ctx);
    await expect(root.getAttribute('role'), 'the peek is a dialog').toBe('dialog');
    await expect(root.getAttribute('data-state')?.split(/\s+/), 'the peek is open').toContain('open');
    await expect(ctx.canvasElement.querySelector('[data-part="description"]')?.textContent, 'the description renders').not.toBeNull();
    await expect(ctx.canvasElement.querySelector('[data-part="reaction"]'), 'reaction chips render').not.toBeNull();
    await expect(ctx.canvasElement.querySelector('[data-part="vote"]'), 'the vote chip renders').not.toBeNull();
    await expect((ctx.canvasElement.querySelector('[data-part="sign-in-prompt"]') as HTMLElement).hidden, 'the signed-out prompt is shown').toBe(false);
    await expect((ctx.canvasElement.querySelector('[data-part="composer"]') as HTMLElement).hidden, 'the composer is hidden while signed out').toBe(true);
  },

  Open: async (ctx) => {
    const root = await expectRoot(ctx);
    await expect(root.getAttribute('data-mode'), 'the modal mode is restored from the frame').toBe('modal');
    await expect(root.getAttribute('data-state')?.split(/\s+/), 'the peek is open').toContain('open');
  },

  Closed: async (ctx) => {
    const root = await expectRoot(ctx);
    await expect(root.hidden, 'the closed peek is hidden').toBe(true);
    await expect(root.getAttribute('data-state')?.split(/\s+/), 'the closed state is carried').toContain('closed');
  },

  Loading: async (ctx) => {
    const root = await expectRoot(ctx);
    await expect(root.getAttribute('data-state')?.split(/\s+/), 'the loading state is carried').toContain('loading');
    await expect((ctx.canvasElement.querySelector('[data-part="loading"]') as HTMLElement).hidden, 'the loading panel is shown').toBe(false);
  },

  Error: async (ctx) => {
    const root = await expectRoot(ctx);
    await expect(root.getAttribute('data-state')?.split(/\s+/), 'the error state is carried').toContain('error');
    await expect((ctx.canvasElement.querySelector('[data-part="error"]') as HTMLElement).hidden, 'the error panel is shown').toBe(false);
    await expect(ctx.canvasElement.querySelector('[data-part="retry"]'), 'the retry action renders').not.toBeNull();
  },

  Saving: async (ctx) => {
    const root = await expectRoot(ctx);
    await expect(root.getAttribute('data-state')?.split(/\s+/), 'the saving state is carried').toContain('saving');
    await expect((ctx.canvasElement.querySelector('[data-part="composer"]') as HTMLElement).hidden, 'the signed-in composer is shown').toBe(false);
    await expect((ctx.canvasElement.querySelector('[data-part="submit"]') as HTMLButtonElement).disabled, 'repeat submission is disabled while saving').toBe(true);
  },

  Geometry: async (ctx) => {
    await expectRoot(ctx);
    await expect(ctx.canvasElement.querySelector('[data-part="properties"]')?.tagName.toLowerCase(), 'properties render as a definition list').toBe('dl');
    await expect(ctx.canvasElement.querySelector('[data-part="timestamp"]')?.tagName.toLowerCase(), 'timestamps use a time element').toBe('time');
  },
};
