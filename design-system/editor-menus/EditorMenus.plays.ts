/** Play assertions for EditorMenus. */
import { expect, userEvent } from 'storybook/test';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
/**
 * Find the menus root.
 *
 * @param c - Play context.
 * @returns Root element or null.
 */
const rootOf = (c: Ctx) => c.canvasElement.querySelector('[data-ui="editor-menus"]') as HTMLElement | null;
/**
 * Find a named part.
 *
 * @param c - Play context.
 * @param name - Part name.
 * @returns Part element or null.
 */
const partOf = (c: Ctx, name: string) => c.canvasElement.querySelector(`[data-part="${name}"]`) as HTMLElement | null;

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  Default: async (ctx) => {
    await expect(rootOf(ctx), 'editor-menus root renders').not.toBeNull();
    await expect(partOf(ctx, 'trigger')?.getAttribute('aria-expanded'), 'trigger reports expanded state').toBe('true');
    await expect(partOf(ctx, 'panel')?.getAttribute('role'), 'panel is a dialog').toBe('dialog');
    await expect(ctx.canvasElement.querySelectorAll('[data-part="group"]').length, 'commands are grouped into sections').toBeGreaterThan(1);
    const items = ctx.canvasElement.querySelectorAll<HTMLButtonElement>('[data-part="item"]');
    await expect(items.length, 'every command renders an item').toBe(7);
    await expect(items[0]?.getAttribute('aria-selected'), 'active command is selected').toBe('true');
    await userEvent.type(partOf(ctx, 'field') as HTMLInputElement, 'heading');
    await expect(ctx.canvasElement.querySelectorAll('[data-part="item"]').length, 'filtering narrows the items').toBe(2);
  },
  Open: async (ctx) => {
    await expect(rootOf(ctx)?.getAttribute('data-state') ?? '', 'root carries open state').toContain('open');
  },
  Loading: async (ctx) => {
    await expect(rootOf(ctx)?.getAttribute('data-state') ?? '', 'root carries loading state').toContain('loading');
    await expect(partOf(ctx, 'status')?.textContent ?? '', 'loading is announced').not.toBe('');
  },
  Error: async (ctx) => {
    await expect(rootOf(ctx)?.getAttribute('data-state') ?? '', 'root carries error state').toContain('error');
    await expect(partOf(ctx, 'error')?.getAttribute('role'), 'error is announced').toBe('alert');
    await expect(partOf(ctx, 'retry'), 'error offers retry').not.toBeNull();
  },
  Empty: async (ctx) => {
    await expect(rootOf(ctx)?.getAttribute('data-state') ?? '', 'root carries empty state').toContain('empty');
    await expect(partOf(ctx, 'empty')?.textContent ?? '', 'no-results message renders').not.toBe('');
  },
  Geometry: async (ctx) => {
    await expect(partOf(ctx, 'trigger'), 'trigger renders in geometry frame').not.toBeNull();
    await expect(partOf(ctx, 'panel'), 'panel renders in geometry frame').not.toBeNull();
  },
};
