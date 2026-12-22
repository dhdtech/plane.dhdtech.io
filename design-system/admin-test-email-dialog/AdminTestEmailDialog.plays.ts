/** Play functions for AdminTestEmailDialog: validation, send, success and focus return. */
import { expect, userEvent } from 'storybook/test';
import { sent } from './AdminTestEmailDialog.fixtures';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
const rootOf = (ctx: Ctx) => ctx.canvasElement.querySelector('[data-ui="admin-test-email-dialog"]') as HTMLElement | null;
const partOf = (ctx: Ctx, name: string) => ctx.canvasElement.querySelector(`[data-ui="admin-test-email-dialog"] [data-part="${name}"]`) as HTMLElement | null;

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  Default: async (ctx) => {
    const root = rootOf(ctx) as HTMLElement;
    await expect(root).not.toBeNull();
    await expect(partOf(ctx, 'panel')?.getAttribute('role')).toBe('dialog');
    const control = partOf(ctx, 'control') as HTMLInputElement;
    await userEvent.clear(control);
    await userEvent.click(partOf(ctx, 'send') as HTMLButtonElement);
    await expect(partOf(ctx, 'error')?.getAttribute('role')).toBe('alert');
    await expect(root.contains(partOf(ctx, 'panel'))).toBe(true);
    sent.length = 0;
    await userEvent.type(control, 'ops@example.com');
    await userEvent.click(partOf(ctx, 'send') as HTMLButtonElement);
    await expect(sent).toContain('ops@example.com');
    await expect(partOf(ctx, 'status')?.textContent).toBe('Test email sent');
    await expect(root.ownerDocument.activeElement).toBe(partOf(ctx, 'trigger'));
  },
  Geometry: async (ctx) => {
    await expect(rootOf(ctx)).not.toBeNull();
  },
  Open: async (ctx) => {
    await expect(rootOf(ctx)?.getAttribute('data-state')).toContain('open');
    await expect(partOf(ctx, 'title')?.textContent).toBe('Send a test message');
  },
  Loading: async (ctx) => {
    await expect(rootOf(ctx)?.getAttribute('data-state')).toContain('loading');
    await expect(partOf(ctx, 'progress')?.getAttribute('role')).toBe('progressbar');
    await expect((partOf(ctx, 'send') as HTMLButtonElement).disabled).toBe(true);
  },
};
