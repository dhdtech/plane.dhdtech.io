/** Play assertions for CollabDocumentEditor. */
import { expect } from 'storybook/test';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
/**
 * Find the editor root.
 *
 * @param c - Play context.
 * @returns Root element or null.
 */
const rootOf = (c: Ctx) => c.canvasElement.querySelector('[data-ui="collab-document-editor"]') as HTMLElement | null;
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
    await expect(rootOf(ctx), 'collab-document-editor root renders').not.toBeNull();
    await expect(rootOf(ctx)?.getAttribute('data-state') ?? '', 'root carries synced state').toContain('synced');
    await expect(ctx.canvasElement.querySelectorAll('[data-part="badge"]').length, 'sync status badge renders').toBe(1);
    await expect(ctx.canvasElement.querySelectorAll('[data-part="avatar"]').length, 'collaborator presence renders').toBe(2);
    await expect(partOf(ctx, 'cursor'), 'collaborator cursor marker renders').not.toBeNull();
    await expect(partOf(ctx, 'editor')?.getAttribute('contenteditable'), 'document body is editable').toBe('true');
    await expect(partOf(ctx, 'action')?.getAttribute('aria-label'), 'sync-now action renders').not.toBeNull();
  },
  Connecting: async (ctx) => {
    await expect(rootOf(ctx)?.getAttribute('data-state') ?? '', 'root carries connecting state').toContain('connecting');
    await expect(rootOf(ctx)?.getAttribute('aria-busy'), 'connecting exposes busy state').toBe('true');
  },
  AwaitingSync: async (ctx) => {
    await expect(rootOf(ctx)?.getAttribute('data-state') ?? '', 'root carries awaiting-sync state').toContain('awaiting-sync');
    await expect(partOf(ctx, 'notice')?.textContent ?? '', 'awaiting sync notice renders').not.toBe('');
  },
  Synced: async (ctx) => {
    await expect(rootOf(ctx)?.getAttribute('data-state') ?? '', 'root carries synced state').toContain('synced');
  },
  Reconnecting: async (ctx) => {
    await expect(rootOf(ctx)?.getAttribute('data-state') ?? '', 'root carries reconnecting state').toContain('reconnecting');
    await expect(partOf(ctx, 'notice')?.textContent ?? '', 'reconnecting notice renders').not.toBe('');
  },
  Disconnected: async (ctx) => {
    await expect(rootOf(ctx)?.getAttribute('data-state') ?? '', 'root carries disconnected state').toContain('disconnected');
    await expect(ctx.canvasElement.querySelectorAll('[data-part="badge"]').length, 'offline badge renders beside sync badge').toBe(2);
    await expect(partOf(ctx, 'editor')?.textContent ?? '', 'local content is retained while offline').not.toBe('');
  },
  Conflicted: async (ctx) => {
    await expect(rootOf(ctx)?.getAttribute('data-state') ?? '', 'root carries conflicted state').toContain('conflicted');
    const alert = ctx.canvasElement.querySelector('[data-part="notice"][role="alert"]');
    await expect(alert, 'conflict notice is announced').not.toBeNull();
    await expect(alert?.querySelectorAll('[data-part="action"]').length, 'conflict offers keep local, accept remote and retry save').toBe(3);
  },
  ReadOnly: async (ctx) => {
    await expect(rootOf(ctx)?.getAttribute('data-state') ?? '', 'root carries read-only state').toContain('read-only');
    await expect(partOf(ctx, 'editor'), 'no editable surface in read-only mode').toBeNull();
  },
  Geometry: async (ctx) => {
    await expect(partOf(ctx, 'editor'), 'editor renders in geometry frame').not.toBeNull();
  },
};
