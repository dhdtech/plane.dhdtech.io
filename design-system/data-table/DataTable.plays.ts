/** Storybook plays for DataTable: semantic table, sorting, selection, visibility, empty/error states. */
import { expect, userEvent } from 'storybook/test';
import { motionSettled } from '../core/_kit/visual';
import { reset, rowActions, selections, sorts } from './DataTable.fixtures';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
const rootOf = (ctx: Ctx) => ctx.canvasElement.querySelector('[data-part="root"]') as HTMLElement | null;
const part = (ctx: Ctx, name: string) => ctx.canvasElement.querySelector(`[data-part="${name}"]`) as HTMLElement | null;
const parts = (ctx: Ctx, name: string) => Array.from(ctx.canvasElement.querySelectorAll(`[data-part="${name}"]`)) as HTMLElement[];

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  Default: async (ctx) => {
    reset();
    const root = rootOf(ctx)!;
    await expect(root.getAttribute('data-ui')).toBe('data-table');
    const table = part(ctx, 'table')!;
    await expect(table.getAttribute('role')).toBe('table');
    await expect(part(ctx, 'caption')?.textContent).toContain('Projects');
    await expect(parts(ctx, 'row').length).toBeGreaterThan(0);
    // Sortable header exposes state and emits the new sort.
    const header = parts(ctx, 'column-header').find((el) => el.textContent?.includes('Project'))!;
    await userEvent.click(header);
    await expect(header.getAttribute('aria-sort')).toBe('ascending');
    await expect(sorts.length).toBe(1);
    // Selection emits the chosen ids.
    const select = part(ctx, 'select') as HTMLInputElement;
    await userEvent.click(select);
    await expect(selections.length).toBeGreaterThan(0);
    // Row action emits action id and row id.
    const action = part(ctx, 'action')!;
    await userEvent.click(action);
    await expect(rowActions[0]).toEqual({ action: 'archive', rowId: 'prj-1' });
    // Column visibility panel opens and closes with Escape.
    const trigger = part(ctx, 'trigger')!;
    await userEvent.click(trigger);
    await expect(part(ctx, 'panel')).not.toBeNull();
    await userEvent.keyboard('{Escape}');
    await expect(part(ctx, 'panel')).toBeNull();
    await motionSettled(ctx);
  },
  Loading: async (ctx) => {
    const root = rootOf(ctx)!;
    await expect(root.getAttribute('data-state')).toContain('loading');
    await expect(root.getAttribute('aria-busy')).toBe('true');
    await expect(parts(ctx, 'skeleton').length).toBeGreaterThan(0);
  },
  Empty: async (ctx) => {
    const root = rootOf(ctx)!;
    await expect(root.getAttribute('data-state')).toContain('empty');
    const empty = part(ctx, 'empty')!;
    await expect(empty.textContent).toContain('No rows yet');
  },
  Error: async (ctx) => {
    const root = rootOf(ctx)!;
    await expect(root.getAttribute('data-state')).toContain('error');
    const error = part(ctx, 'error')!;
    await expect(error.textContent).toContain('Could not load the rows.');
    const retry = ctx.canvasElement.querySelector('[data-part="retry"]') as HTMLElement | null;
    await expect(retry).not.toBeNull();
  },
  Geometry: async (ctx) => {
    const header = part(ctx, 'header')!;
    const body = part(ctx, 'body')!;
    const footer = part(ctx, 'footer')!;
    await expect(header).not.toBeNull();
    await expect(body).not.toBeNull();
    await expect(footer).not.toBeNull();
    const headCells = header.querySelectorAll('th, td').length;
    const footCells = footer.querySelectorAll('th, td').length;
    await expect(footCells).toBe(headCells);
    await expect(rootOf(ctx)!.className).toContain('w-full');
    await motionSettled(ctx);
  },
};
