/** Play assertions for AttachmentUploader. */
import { expect } from 'storybook/test';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
/**
 * Find the uploader root.
 *
 * @param c - Play context.
 * @returns Root element or null.
 */
const rootOf = (c: Ctx) => c.canvasElement.querySelector('[data-ui="attachment-uploader"]') as HTMLElement | null;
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
    await expect(rootOf(ctx), 'attachment-uploader root renders').not.toBeNull();
    await expect(partOf(ctx, 'dropzone'), 'dropzone renders').not.toBeNull();
    await expect(partOf(ctx, 'control'), 'file picker control renders').not.toBeNull();
    await expect(ctx.canvasElement.querySelectorAll('[data-part="file"]').length, 'files render as rows').toBe(3);
    await expect(partOf(ctx, 'retry'), 'failed upload exposes retry').not.toBeNull();
    await expect(partOf(ctx, 'progress')?.getAttribute('role'), 'uploading file exposes progressbar').toBe('progressbar');
    await expect(partOf(ctx, 'thumb'), 'uploaded image renders a thumbnail').not.toBeNull();
    const actions = ctx.canvasElement.querySelectorAll('[data-part="action"]');
    await expect(actions.length, 'image toolbar renders alignment and fullscreen controls').toBe(4);
    await expect(actions[0]?.getAttribute('aria-pressed'), 'current alignment is pressed').toBe('true');
  },
  Loading: async (ctx) => {
    await expect(rootOf(ctx)?.getAttribute('data-state') ?? '', 'root carries loading state').toContain('loading');
    await expect(rootOf(ctx)?.getAttribute('aria-busy'), 'busy state is exposed').toBe('true');
  },
  Error: async (ctx) => {
    await expect(rootOf(ctx)?.getAttribute('data-state') ?? '', 'root carries error state').toContain('error');
    await expect(partOf(ctx, 'error')?.getAttribute('role'), 'error is announced').toBe('alert');
  },
  DropTarget: async (ctx) => {
    await expect(rootOf(ctx)?.getAttribute('data-state') ?? '', 'root carries drop-target state').toContain('drop-target');
  },
  Disabled: async (ctx) => {
    await expect(rootOf(ctx)?.getAttribute('data-state') ?? '', 'root carries disabled state').toContain('disabled');
    await expect(partOf(ctx, 'control')?.hasAttribute('disabled'), 'picker is disabled').toBe(true);
  },
  ReadOnly: async (ctx) => {
    await expect(rootOf(ctx)?.getAttribute('data-state') ?? '', 'root carries read-only state').toContain('read-only');
    await expect(partOf(ctx, 'close'), 'no remove affordance in read-only mode').toBeNull();
  },
  Fullscreen: async (ctx) => {
    await expect(rootOf(ctx)?.getAttribute('data-state') ?? '', 'root carries fullscreen state').toContain('fullscreen');
  },
  Geometry: async (ctx) => {
    await expect(partOf(ctx, 'dropzone'), 'dropzone renders in geometry frame').not.toBeNull();
  },
};
