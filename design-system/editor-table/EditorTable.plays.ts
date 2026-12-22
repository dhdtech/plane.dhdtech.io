/** Play assertions for EditorTable. */
import { expect, userEvent } from 'storybook/test';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
/**
 * Find the table root.
 *
 * @param c - Play context.
 * @returns Root element or null.
 */
const rootOf = (c: Ctx) => c.canvasElement.querySelector('[data-ui="editor-table"]') as HTMLElement | null;
/**
 * Find a named part.
 *
 * @param c - Play context.
 * @param name - Part name.
 * @returns Part element or null.
 */
const partOf = (c: Ctx, name: string) => c.canvasElement.querySelector(`[data-part="${name}"]`) as HTMLElement | null;
/**
 * Find all named parts.
 *
 * @param c - Play context.
 * @param name - Part name.
 * @returns Matching elements.
 */
const partsOf = (c: Ctx, name: string) => Array.from(c.canvasElement.querySelectorAll(`[data-part="${name}"]`)) as HTMLElement[];

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  Default: async (ctx) => {
    await expect(rootOf(ctx), 'editor-table root renders').not.toBeNull();
    await expect(partOf(ctx, 'table')?.tagName, 'semantic table renders').toBe('TABLE');
    await expect(partsOf(ctx, 'column-header').length, 'column headers render').toBe(3);
    await expect(partsOf(ctx, 'row').length, 'header plus data rows render').toBe(4);
    await expect(partsOf(ctx, 'cell').length, 'data cells render').toBe(9);
    await expect(partsOf(ctx, 'grip').length, 'row and column drag handles render').toBe(6);
    await expect(partsOf(ctx, 'row-action').length, 'row and column dropdowns render').toBe(6);
    await expect(partOf(ctx, 'copy'), 'export control exists').not.toBeNull();
    await expect(partsOf(ctx, 'action').length, 'insertion handles render').toBe(2);
    const before = partsOf(ctx, 'cell').length;
    await userEvent.click(partsOf(ctx, 'action')[0]!);
    await expect(partsOf(ctx, 'cell').length, 'add row inserts a row of cells').toBe(before + 3);
  },
  Selected: async (ctx) => {
    await expect(rootOf(ctx)?.getAttribute('data-state') ?? '', 'root carries selected state').toContain('selected');
    await expect(ctx.canvasElement.querySelector('[data-part="cell"][data-state="selected"]'), 'selected cell is outlined').not.toBeNull();
  },
  Dragging: async (ctx) => {
    await expect(rootOf(ctx)?.getAttribute('data-state') ?? '', 'root carries dragging state').toContain('dragging');
  },
  ReadOnly: async (ctx) => {
    await expect(rootOf(ctx)?.getAttribute('data-state') ?? '', 'root carries read-only state').toContain('read-only');
    const cell = partOf(ctx, 'cell');
    await expect(cell?.getAttribute('contenteditable'), 'cells are not editable in read-only mode').not.toBe('true');
  },
  Geometry: async (ctx) => {
    await expect(partOf(ctx, 'toolbar'), 'toolbar renders in geometry frame').not.toBeNull();
  },
};
