/** Play functions for AdminMailSettings: mutually exclusive TLS/SSL, test email and save. */
import { expect, userEvent } from 'storybook/test';
import { submissions, tlsChanges } from './AdminMailSettings.fixtures';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
const rootOf = (ctx: Ctx) => ctx.canvasElement.querySelector('[data-ui="admin-mail-settings"]') as HTMLFormElement | null;
const partOf = (ctx: Ctx, name: string) => ctx.canvasElement.querySelector(`[data-ui="admin-mail-settings"] [data-part="${name}"]`) as HTMLElement | null;

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  Default: async (ctx) => {
    const root = rootOf(ctx) as HTMLFormElement;
    const tls = partOf(ctx, 'tls') as HTMLButtonElement;
    const ssl = partOf(ctx, 'ssl') as HTMLButtonElement;
    await expect(root).not.toBeNull();
    await expect(ssl.getAttribute('aria-checked')).toBe('true');
    tlsChanges.length = 0;
    await userEvent.click(tls);
    await expect(tls.getAttribute('aria-checked')).toBe('true');
    await expect(ssl.getAttribute('aria-checked')).toBe('false');
    await expect(tlsChanges).toContain(true);
    submissions.length = 0;
    await userEvent.click(partOf(ctx, 'submit') as HTMLButtonElement);
    await expect(submissions.length).toBe(1);
  },
  Geometry: async (ctx) => {
    await expect(rootOf(ctx)).not.toBeNull();
  },
  Saving: async (ctx) => {
    await expect(rootOf(ctx)?.getAttribute('data-state')).toBe('saving');
    await expect(partOf(ctx, 'progress')?.getAttribute('role')).toBe('progressbar');
  },
  WithDialog: async (ctx) => {
    await expect(partOf(ctx, 'dialog')).not.toBeNull();
  },
  WithoutDialog: async (ctx) => {
    await expect(partOf(ctx, 'dialog')).toBeNull();
  },
};
