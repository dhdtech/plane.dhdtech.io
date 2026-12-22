/** Play functions for AdminWorkspaceList: create, empty state and list focus. */
import { expect, userEvent } from 'storybook/test';
import { created } from './AdminWorkspaceList.fixtures';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
const rootOf = (ctx: Ctx) => ctx.canvasElement.querySelector('[data-ui="admin-workspace-list"]') as HTMLElement | null;
const partOf = (ctx: Ctx, name: string) => ctx.canvasElement.querySelector(`[data-ui="admin-workspace-list"] [data-part="${name}"]`) as HTMLElement | null;

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  Default: async (ctx) => {
    const root = rootOf(ctx) as HTMLElement;
    await expect(root.getAttribute('role')).toBe('region');
    const before = root.querySelectorAll('[data-part="item"]').length;
    created.length = 0;
    await userEvent.click(partOf(ctx, 'submit') as HTMLButtonElement);
    await expect(created).toContain('Mobile app');
    await expect(root.querySelectorAll('[data-part="item"]').length).toBe(before + 1);
    await expect(root.querySelector('[data-part="list"]')).toBe(root.ownerDocument.activeElement);
  },
  Geometry: async (ctx) => {
    await expect(rootOf(ctx)).not.toBeNull();
  },
  Empty: async (ctx) => {
    await expect(rootOf(ctx)?.getAttribute('data-state')).toBe('empty');
    await expect(partOf(ctx, 'empty')).not.toBeNull();
  },
  WithEmpty: async (ctx) => {
    await expect(partOf(ctx, 'empty')).not.toBeNull();
  },
  WithoutEmpty: async (ctx) => {
    await expect(partOf(ctx, 'empty')).toBeNull();
  },
};
