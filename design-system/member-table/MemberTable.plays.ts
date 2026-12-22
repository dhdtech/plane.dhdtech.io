/** Storybook plays for MemberTable: rows, role selectors, permissions, pending lifecycle and dialogs. */
import { expect, userEvent } from 'storybook/test';
import { motionSettled } from '../core/_kit/visual';
import { reset, retries } from './MemberTable.fixtures';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
const rootOf = (ctx: Ctx) => ctx.canvasElement.querySelector('[data-part="root"]') as HTMLElement | null;
const part = (ctx: Ctx, name: string) => ctx.canvasElement.querySelector(`[data-part="${name}"]`) as HTMLElement | null;
const parts = (ctx: Ctx, name: string) => Array.from(ctx.canvasElement.querySelectorAll(`[data-part="${name}"]`)) as HTMLElement[];

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  Default: async (ctx) => {
    reset();
    const root = rootOf(ctx)!;
    await expect(root.getAttribute('role')).toBe('region');
    await expect(part(ctx, 'caption')?.textContent).toContain('Workspace members');
    await expect(parts(ctx, 'row').length).toBeGreaterThan(0);
    const trigger = parts(ctx, 'trigger')[0]!;
    await userEvent.click(trigger);
    await expect(ctx.canvasElement.querySelector('[role="menu"]')).not.toBeNull();
    await userEvent.keyboard('{Escape}');
    await expect(ctx.canvasElement.querySelector('[role="menu"]')).toBeNull();
    await expect(document.activeElement).toBe(trigger);
    await motionSettled(ctx);
  },
  Loading: async (ctx) => {
    const root = rootOf(ctx)!;
    await expect(root.getAttribute('data-state')).toContain('loading');
    await expect(parts(ctx, 'skeleton').length).toBeGreaterThan(0);
  },
  Empty: async (ctx) => {
    const root = rootOf(ctx)!;
    await expect(root.getAttribute('data-state')).toContain('empty');
    await expect(part(ctx, 'empty')?.textContent).toContain('No members yet');
  },
  Error: async (ctx) => {
    reset();
    const root = rootOf(ctx)!;
    await expect(root.getAttribute('data-state')).toContain('error');
    await expect(part(ctx, 'error')?.textContent).toContain('Could not load members.');
    const retry = ctx.canvasElement.querySelector('[data-part="retry"]') as HTMLElement | null;
    await expect(retry).not.toBeNull();
  },
  Pending: async (ctx) => {
    const root = rootOf(ctx)!;
    await expect(root.getAttribute('data-state')).toContain('pending');
    const pendingRow = ctx.canvasElement.querySelector('[data-kind="invitation"] [data-status="pending"]');
    await expect(pendingRow?.textContent).toContain('Pending');
    await motionSettled(ctx);
  },
  ReadOnly: async (ctx) => {
    const root = rootOf(ctx)!;
    await expect(root.getAttribute('data-state')).toContain('read-only');
    const select = ctx.canvasElement.querySelector('[data-part="role-select"]') as HTMLButtonElement | null;
    await expect(select?.disabled).toBe(true);
  },
  Disabled: async (ctx) => {
    const root = rootOf(ctx)!;
    await expect(root.getAttribute('data-state')).toContain('disabled');
    const trigger = ctx.canvasElement.querySelector('[data-part="trigger"]') as HTMLButtonElement | null;
    await expect(trigger?.disabled).toBe(true);
  },
  Geometry: async (ctx) => {
    const header = part(ctx, 'header')!;
    const body = part(ctx, 'body')!;
    await expect(header).not.toBeNull();
    await expect(body).not.toBeNull();
    await expect(rootOf(ctx)!.className).toContain('w-full');
    await motionSettled(ctx);
  },
};
