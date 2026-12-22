/** Plays for SpaceWorkItemLayouts: read-only layouts, display properties and load-more states. */
import { expect } from 'storybook/test';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };

/** Find the layouts root. */
const rootOf = (ctx: Ctx): HTMLElement | null =>
  ctx.canvasElement.querySelector('[data-part="root"]') as HTMLElement | null;

/** Assert the frame renders its root. */
const expectRoot = async (ctx: Ctx): Promise<HTMLElement> => {
  const root = rootOf(ctx);
  await expect(root, 'the layouts root renders').not.toBeNull();
  return root as HTMLElement;
};

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  Default: async (ctx) => {
    const root = await expectRoot(ctx);
    await expect(root.getAttribute('role'), 'the layout is a region').toBe('region');
    await expect(root.getAttribute('aria-readonly'), 'the layout is read-only').toBe('true');
    await expect(ctx.canvasElement.querySelectorAll('[data-part="card"]').length, 'cards render in the board').toBeGreaterThan(0);
    await expect(ctx.canvasElement.querySelector('[data-part="trigger"]'), 'the peek trigger renders').not.toBeNull();
    await expect(ctx.canvasElement.querySelector('[data-part="identifier"]')?.textContent, 'the identifier renders').not.toBeNull();
    await expect(ctx.canvasElement.querySelector('[data-part="reaction"]'), 'reaction chips render').not.toBeNull();
    await expect(ctx.canvasElement.querySelector('[data-part="vote"]'), 'the vote chip renders').not.toBeNull();
    await expect((ctx.canvasElement.querySelector('[data-part="load-more"]') as HTMLElement).hidden, 'load-more renders when more items exist').toBe(false);
    await expect(root.querySelector('[draggable="true"]'), 'no draggable card exists').toBeNull();
  },

  Loading: async (ctx) => {
    const root = await expectRoot(ctx);
    await expect(root.getAttribute('data-state')?.split(/\s+/), 'the loading state is carried').toContain('loading');
    await expect(root.getAttribute('aria-busy'), 'the layout is busy').toBe('true');
    await expect((ctx.canvasElement.querySelector('[data-part="loading"]') as HTMLElement).hidden, 'the loading panel is shown').toBe(false);
  },

  Error: async (ctx) => {
    const root = await expectRoot(ctx);
    await expect(root.getAttribute('data-state')?.split(/\s+/), 'the error state is carried').toContain('error');
    await expect((ctx.canvasElement.querySelector('[data-part="error"]') as HTMLElement).hidden, 'the error panel is shown').toBe(false);
    await expect((ctx.canvasElement.querySelector('[data-part="retry"]') as HTMLElement).hidden, 'the retry action is shown').toBe(false);
  },

  Empty: async (ctx) => {
    const root = await expectRoot(ctx);
    await expect(root.getAttribute('data-state')?.split(/\s+/), 'the empty state is carried').toContain('empty');
    await expect((ctx.canvasElement.querySelector('[data-part="empty"]') as HTMLElement).hidden, 'the empty panel is shown').toBe(false);
    await expect((ctx.canvasElement.querySelector('[data-part="board"]') as HTMLElement).hidden, 'the board hides when empty').toBe(true);
  },

  Geometry: async (ctx) => {
    await expectRoot(ctx);
    await expect(ctx.canvasElement.querySelector('[data-part="board-column"]'), 'the board column renders').not.toBeNull();
    await expect(ctx.canvasElement.querySelector('[data-part="due-date"]')?.tagName.toLowerCase(), 'due dates use a time element').toBe('time');
  },
};
