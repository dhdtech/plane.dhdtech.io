/** Play assertions for MentionPicker. */
import { expect, userEvent } from 'storybook/test';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
/**
 * Find the picker root.
 *
 * @param c - Play context.
 * @returns Root element or null.
 */
const rootOf = (c: Ctx) => c.canvasElement.querySelector('[data-ui="mention-picker"]') as HTMLElement | null;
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
    await expect(rootOf(ctx), 'mention-picker root renders').not.toBeNull();
    await expect(ctx.canvasElement.querySelectorAll('[data-part="group"]').length, 'mentions group into sections').toBe(3);
    await expect(ctx.canvasElement.querySelectorAll('[data-part="item"]').length, 'all mention rows render').toBe(4);
    await expect(partOf(ctx, 'title')?.textContent ?? '', 'rows carry title text').not.toBe('');
    await expect(partOf(ctx, 'description')?.textContent ?? '', 'rows carry subtitle text').not.toBe('');
    await expect(partOf(ctx, 'icon') ?? partOf(ctx, 'avatar'), 'rows carry an avatar or icon slot').not.toBeNull();
    const field = partOf(ctx, 'field') as HTMLInputElement;
    await userEvent.type(field, 'Ana');
    await expect(ctx.canvasElement.querySelectorAll('[data-part="item"]').length, 'query filters the rows').toBe(1);
  },
  Open: async (ctx) => {
    await expect(rootOf(ctx)?.getAttribute('data-state') ?? '', 'root carries open state').toContain('open');
  },
  Loading: async (ctx) => {
    await expect(rootOf(ctx)?.getAttribute('data-state') ?? '', 'root carries loading state').toContain('loading');
    await expect(partOf(ctx, 'status')?.textContent ?? '', 'loading is announced in text').not.toBe('');
  },
  Empty: async (ctx) => {
    await expect(rootOf(ctx)?.getAttribute('data-state') ?? '', 'root carries empty state').toContain('empty');
    await expect(partOf(ctx, 'empty')?.textContent ?? '', 'no-results copy is rendered').not.toBe('');
  },
  Error: async (ctx) => {
    await expect(rootOf(ctx)?.getAttribute('data-state') ?? '', 'root carries error state').toContain('error');
    await expect(partOf(ctx, 'error')?.getAttribute('role'), 'error is announced as an alert').toBe('alert');
  },
  Geometry: async (ctx) => {
    await expect(partOf(ctx, 'list'), 'listbox renders inside the frame').not.toBeNull();
    await expect(partOf(ctx, 'field'), 'search field renders inside the frame').not.toBeNull();
  },
};
