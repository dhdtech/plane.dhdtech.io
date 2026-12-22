/** TimesheetGrid plays: editing, state and geometry assertions for each frame. */
import { expect, userEvent, waitFor } from 'storybook/test';
import { anchored, motionSettled } from '../core/_kit/visual';
import { defaultMessage } from '../messages';
import { cells, reopens, reset, rows, submits } from './TimesheetGrid.fixtures';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
/** Finds the timesheet grid root element.
 *
 * @param c - Story context.
 * @returns The root element, or null.
 */
const rootOf = (c: Ctx) => c.canvasElement.querySelector('[data-ui="timesheet-grid"]') as HTMLElement | null;
/** Finds a data-part element in the story canvas.
 *
 * @param c - Story context.
 * @param part - Data-part name.
 * @returns The element, or null.
 */
const partOf = (c: Ctx, part: string) => c.canvasElement.querySelector(`[data-part="${part}"]`) as HTMLElement | null;
/** Reads the root element's data-state attribute.
 *
 * @param c - Story context.
 * @returns The state string, or empty.
 */
const stateOf = (c: Ctx) => rootOf(c)?.getAttribute('data-state') ?? '';
/** Returns whether an element exists and is not hidden.
 *
 * @param el - Element to check.
 * @returns True when visible by presence and hidden attribute.
 */
const shown = (el: HTMLElement | null) => el !== null && !el.hasAttribute('hidden');
/** Returns trimmed text content of an element.
 *
 * @param el - Element to read.
 * @returns Trimmed text, or empty.
 */
const text = (el: Element | null) => (el?.textContent ?? '').trim();
/** Resolves a timesheet-grid message from the default catalogue.
 *
 * @param key - Message key.
 * @param params - Optional interpolation parameters.
 * @returns The resolved message text.
 */
const say = (key: string, params?: Record<string, string | number>) => defaultMessage('timesheet-grid', key, params);

/** Every cell is a real input, and every input is a real target: the grid's own read of its own frame.
 *
 * @param c - Story context.
 * @returns The cell input elements in display order.
 */
const cellInputs = (c: Ctx) => Array.from(c.canvasElement.querySelectorAll<HTMLInputElement>('tbody [data-part="cell"] input'));
/** Finds the cell input for a person and day.
 *
 * @param c - Story context.
 * @param person - Person label prefix.
 * @param day - Day label suffix.
 * @returns The matching input, or undefined.
 */
const cellFor = (c: Ctx, person: string, day: string) =>
  Array.from(c.canvasElement.querySelectorAll<HTMLElement>('tbody [data-part="cell"]')).find(
    (td) => (td.querySelector('input')?.getAttribute('aria-label') ?? '').startsWith(`${person} —`),
  )?.querySelector(`input`) as HTMLInputElement | undefined;
/** Returns a day input by index.
 *
 * @param c - Story context.
 * @param index - Day index.
 * @returns The day input.
 */
const dayInput = (c: Ctx, index: number) => cellInputs(c)[index];
/** Returns the rendered subtotal texts.
 *
 * @param c - Story context.
 * @returns Subtotal text values.
 */
const subtotals = (c: Ctx) => Array.from(c.canvasElement.querySelectorAll('[data-part="subtotal"]')).map((el) => text(el));
/** Returns the rendered total texts.
 *
 * @param c - Story context.
 * @returns Total text values.
 */
const totals = (c: Ctx) => Array.from(c.canvasElement.querySelectorAll('[data-part="total"]')).map((el) => text(el));
// includes, not equality: busy state changes the Submit label text.
/** Finds a toolbar button whose label includes the given text.
 *
 * @param c - Story context.
 * @param label - Label substring to match.
 * @returns The matching button, or null.
 */
const toolbarControl = (c: Ctx, label: string) =>
  Array.from(c.canvasElement.querySelectorAll<HTMLElement>('[data-part="toolbar"] button')).find((el) => text(el).includes(label)) ?? null;

/** Four people over five days: Monday is 8 + 6 + 4, and Ana's week is the one the plays edit. */
const MONDAY = 18;
const ANA_WEEK = 31.5;

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  /** The resting frame: an editable week, a subtotal per person and a total per day -- and the save that landed. */
  Default: async (ctx) => {
    reset();
    await expect(cellInputs(ctx).length, 'four people over five days is twenty cells').toBe(rows.length * 5);
    await expect(stateOf(ctx), 'the resting week is a draft').toContain('draft');
    await expect(stateOf(ctx), 'the resting week is not frozen').not.toContain('read-only');
    await expect(shown(partOf(ctx, 'empty')), 'a week with rows is not empty').toBe(false);
    await expect(shown(partOf(ctx, 'save-error')), 'a week that has not failed has no save error').toBe(false);
    // Totals: a subtotal closes each person, a total closes each day.
    await expect(subtotals(ctx).length, 'every person closes with a subtotal').toBe(rows.length);
    await expect(subtotals(ctx)[0], 'Ana week is the sum of her five days').toBe(String(ANA_WEEK));
    await expect(totals(ctx)[0], 'Monday is the sum of the three days recorded for it').toBe(String(MONDAY));
    // Focus.entry: the first editable cell of the grid, on mount.
    const firstCell = ctx.canvasElement.querySelector('tbody td[data-part="cell"]');
    await waitFor(() => expect(ctx.canvasElement.ownerDocument.activeElement, 'focus enters at the first editable cell').toBe(firstCell));
    await expect((firstCell as HTMLElement).getAttribute('tabindex'), 'the entered cell holds the roving tab stop').toBe('0');
    // Every cell is a real input at the cell target for every measured width.
    await expect(cellInputs(ctx)[0].tagName, 'a cell is a real input').toBe('INPUT');
    await motionSettled(ctx);
    anchored(cellInputs(ctx)[0].getBoundingClientRect().height, 'component.timesheet-cell-size', 1, {
      ...ctx,
      label: 'the cell height',
    });
    anchored(cellInputs(ctx)[0].getBoundingClientRect().width, 'component.timesheet-cell-size', 1, {
      ...ctx,
      label: 'the cell width',
    });
    await expect(cellInputs(ctx)[0].readOnly, 'a draft week is writable').toBe(false);
    await expect(toolbarControl(ctx, say('submit'))?.hasAttribute('disabled'), 'a valid draft week can be submitted').toBe(false);
    // The write that landed is stated for a moment, and the next edit clears it.
    reset();
    await userEvent.click(toolbarControl(ctx, say('submit'))!);
    await waitFor(() => expect(text(partOf(ctx, 'summary')), 'a successful submit states the save').toContain(say('saved')));
    await userEvent.clear(dayInput(ctx, 0) as HTMLInputElement);
    await waitFor(() => expect(text(partOf(ctx, 'summary')), 'the next edit clears the confirmation').not.toContain(say('saved')));
    // Discard the last edit so the resting frame is the clean draft.
    await userEvent.keyboard('{Escape}');
    await expect(dayInput(ctx, 0).value, 'the resting frame is left at rest').toBe('8');
  },

  /** Draft is the frame the week is editable in: no status word, and every input accepts a value. */
  Draft: async (ctx) => {
    reset();
    await expect(stateOf(ctx), 'draft is on the grid').toContain('draft');
    await expect(cellInputs(ctx).some((input) => input.readOnly), 'no cell of a draft week is read-only').toBe(false);
    await expect(shown(toolbarControl(ctx, say('reopen'))), 'a draft week is not reopened').toBe(false);
  },

  /** Frozen: pending states its word, every cell is read-only, and no submit control remains. */
  Pending: async (ctx) => {
    reset();
    await expect(stateOf(ctx), 'the pending grid is read-only').toContain('read-only');
    await expect(stateOf(ctx), 'the pending grid states its own status').toContain('pending');
    await expect(text(partOf(ctx, 'toolbar')), 'the toolbar carries the status word').toContain(say('pending'));
    await expect(cellInputs(ctx).every((input) => input.readOnly), 'every cell of a frozen grid is read-only').toBe(true);
    await expect(shown(toolbarControl(ctx, say('submit'))), 'the submit control is replaced by the status').toBe(false);
    await expect(shown(toolbarControl(ctx, say('reopen'))), 'pending is not reopened directly').toBe(false);
    // A frozen cell is a value: a read-only cell drops the field box.
    await motionSettled(ctx);
    await expect(
      getComputedStyle(cellInputs(ctx)[0]).borderTopColor,
      'a read-only cell draws no field border',
    ).toBe('rgba(0, 0, 0, 0)');
    // The frozen grid keeps its tab stop and arrow navigation.
    const frozenCells = Array.from(ctx.canvasElement.querySelectorAll<HTMLElement>('tbody td[data-part="cell"]'));
    await waitFor(() => expect(ctx.canvasElement.ownerDocument.activeElement, 'focus enters the frozen grid').toBe(frozenCells[0]));
    await userEvent.keyboard('{ArrowRight}');
    await waitFor(() => expect(ctx.canvasElement.ownerDocument.activeElement, 'the arrows move the frozen roving stop').toBe(frozenCells[1]));
    // A cell edit arriving in a frozen grid is refused, not silently applied.
    const before = cells.length;
    await userEvent.type(cellInputs(ctx)[0], '9');
    await expect(cells.length, 'no edit is committed from a frozen grid').toBe(before);
  },

  /** Approved is the same freeze with its own word -- a status, never a tint alone. */
  Approved: async (ctx) => {
    reset();
    await expect(stateOf(ctx), 'the approved grid is read-only').toContain('read-only');
    await expect(stateOf(ctx), 'the approved grid states its own status').toContain('approved');
    await expect(text(partOf(ctx, 'toolbar')), 'the toolbar carries the approved word').toContain(say('approved'));
    await expect(cellInputs(ctx).every((input) => input.readOnly), 'every cell of an approved grid is read-only').toBe(true);
  },

  /** Rejected always pairs with a return-to-draft action, and the week it freezes is still there to reopen. */
  Rejected: async (ctx) => {
    reset();
    await expect(stateOf(ctx), 'the rejected grid states its own status').toContain('rejected');
    await expect(text(partOf(ctx, 'toolbar')), 'the toolbar carries the rejected word').toContain(say('rejected'));
    const reopen = toolbarControl(ctx, say('reopen'));
    await expect(shown(reopen), 'a rejected grid offers the return to draft').toBe(true);
    await expect(reopen!.hasAttribute('disabled'), 'the return to draft is available').toBe(false);
    // The rejected week stays on the sheet and is recoverable.
    await expect(subtotals(ctx)[0], 'the week the rejection froze is intact').toBe(String(ANA_WEEK));
    const beforeReopen = reopens.length;
    const beforeSubmit = submits.length;
    await userEvent.click(reopen!);
    await expect(reopens.length, 'the return to draft is reported as a reopen').toBeGreaterThan(beforeReopen);
    await expect(submits.length, 'a reopen is never reported as a submit').toBe(beforeSubmit);
  },

  /** Read-only: the page forbids the edit while the record is a draft, and the cells say so. */
  ReadOnly: async (ctx) => {
    reset();
    await expect(stateOf(ctx), 'the grid is read-only').toContain('read-only');
    await expect(stateOf(ctx), 'the page also disabled the edit').toContain('disabled');
    await expect(stateOf(ctx), 'the record itself is still a draft').toContain('draft');
    await expect(cellInputs(ctx).every((input) => input.disabled), 'every cell of a disabled grid is disabled').toBe(true);
    await expect(shown(toolbarControl(ctx, say('submit'))), 'the submit is in the frame').toBe(true);
    await expect(toolbarControl(ctx, say('submit'))!.hasAttribute('disabled'), 'a grid the page forbids cannot be submitted').toBe(true);
  },

  /** Dirty: a typed value is visible before it is committed, and the totals recompute in the same frame. */
  Dirty: async (ctx) => {
    reset();
    const input = dayInput(ctx, 0) as HTMLInputElement;
    await expect(subtotals(ctx)[0], 'Ana starts the week at the value the page supplied').toBe(String(ANA_WEEK));
    await userEvent.clear(input);
    await userEvent.type(input, '6');
    await expect(input.value, 'the pending value is what the reader typed').toBe('6');
    const cell = input.closest('[data-part="cell"]') as HTMLElement;
    await expect(cell.getAttribute('data-state'), 'the cell is dirty before it is committed').toContain('dirty');
    await expect(stateOf(ctx), 'the grid is dirty too').toContain('dirty');
    await expect(subtotals(ctx)[0], 'the person subtotal recomputed in the same frame').toBe('29.5');
    await expect(totals(ctx)[0], 'the day total recomputed in the same frame').toBe('16');
    await expect(cells.length, 'nothing is committed until the field is left').toBe(0);
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(cells.length, 'Enter commits the focused field').toBe(1));
    await expect(cells.at(-1)?.hours, 'the commit carries the typed value').toBe(6);
    await expect(cells.at(-1)?.date, 'the commit carries the day as a typed value').toBe('2026-03-02');
    await expect(cells.at(-1)?.personId, 'the commit carries the person').toBe('p1');
    // Leaving the cell by Tab commits it, the path for mouse and touch readers.
    await userEvent.clear(input);
    await userEvent.type(input, '7');
    await userEvent.tab();
    await waitFor(() => expect(cells.length, 'leaving the cell by Tab commits it').toBe(2));
    await expect(cells.at(-1)?.hours, 'the commit Tab carried is the typed value').toBe(7);
    await expect(cells.at(-1)?.personId, 'the Tab commit carries the person').toBe('p1');
  },

  /** Saving: the grid shows it is saving and blocks a second submit. */
  Saving: async (ctx) => {
    reset();
    const input = dayInput(ctx, 0) as HTMLInputElement;
    await userEvent.clear(input);
    await userEvent.type(input, '6');
    // Enter commits the cell, so the save has something on the sheet to keep.
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(cells.length, 'the edit is committed before the save').toBe(1));
    await userEvent.click(toolbarControl(ctx, say('submit'))!);
    await waitFor(() => expect(stateOf(ctx), 'the grid is saving').toContain('saving'));
    await expect(stateOf(ctx), 'a save with something pending keeps its values').not.toContain('loading');
    await expect(toolbarControl(ctx, say('submit'))!.hasAttribute('disabled'), 'a second submit is blocked').toBe(true);
    await expect(subtotals(ctx)[0], 'the edit is still on the sheet while the save is in flight').toBe('29.5');
    await expect(cells.length, 'the commit already happened; the save is what is pending').toBe(1);
    await expect(stateOf(ctx), 'the frozen grid is not reachable while the save is in flight').toContain('saving');
  },

  /** Error: a failed save keeps every edit and offers Retry beside its message. */
  Error: async (ctx) => {
    reset();
    const input = dayInput(ctx, 0) as HTMLInputElement;
    await userEvent.clear(input);
    await userEvent.type(input, '6');
    await userEvent.click(toolbarControl(ctx, say('submit'))!);
    await waitFor(() => expect(stateOf(ctx), 'a failed save is the error state').toContain('error'));
    await expect(text(partOf(ctx, 'save-error')), 'the save error carries the failure').toContain('The server refused the timesheet.');
    await expect(shown(partOf(ctx, 'save-error')), 'the save error is in the frame').toBe(true);
    await expect(subtotals(ctx)[0], 'the edit survives the failure').toBe('29.5');
    await expect(shown(toolbarControl(ctx, say('retry'))), 'a failed save offers Retry').toBe(true);
    // focus.return: the submit control takes focus back after the save.
    await waitFor(() => expect(document.activeElement, 'focus returns to the submit control').toBe(toolbarControl(ctx, say('submit'))));
  },

  /** Invalid marks the one cell and blocks the submit -- and what was typed is still recoverable. */
  Invalid: async (ctx) => {
    reset();
    const input = dayInput(ctx, 0) as HTMLInputElement;
    await userEvent.clear(input);
    await userEvent.type(input, '30');
    await waitFor(() => expect(stateOf(ctx), 'an out-of-range hour marks the grid invalid').toContain('invalid'));
    // The cell error states the range it accepts beside its day.
    await expect(text(partOf(ctx, 'error')), 'the cell states the range it accepts').toContain(say('invalid'));
    await expect(input.getAttribute('aria-invalid'), 'the field declares itself invalid').toBe('true');
    await expect(toolbarControl(ctx, say('submit'))!.hasAttribute('disabled'), 'an invalid week cannot be submitted').toBe(true);
    // Nothing was destroyed: Escape puts back the value that was there.
    await userEvent.keyboard('{Escape}');
    await expect(input.value, 'the rejected edit is recoverable').toBe('8');
    await expect(stateOf(ctx), 'the grid is no longer invalid').not.toContain('invalid');
    await expect(shown(partOf(ctx, 'error')), 'the cell error is gone with the value').toBe(false);
  },

  /** Loading is the page still fetching the rows: the skeleton reserves the grid it will replace. */
  Loading: async (ctx) => {
    reset();
    await expect(stateOf(ctx), 'the grid is loading').toContain('loading');
    await expect(rootOf(ctx)!.getAttribute('aria-busy'), 'a loading grid announces itself').toBe('true');
    await expect(cellInputs(ctx).length, 'the grid it will draw is not in the frame yet').toBe(0);
    // Skeleton reserves a row per person so the footer does not shift on load.
    const placeholderRows = Array.from(ctx.canvasElement.querySelectorAll<HTMLElement>('tbody tr[aria-hidden="true"]'));
    await expect(placeholderRows.length, 'the skeleton reserves a row per person the sheet will hold').toBe(rows.length);
    await expect(placeholderRows[0].querySelector('span')!.className, 'the placeholder fill is on the row').toContain('bg-border-control');
  },

  /** Empty is §19: a period with no rows states it rather than drawing an empty grid. */
  Empty: async (ctx) => {
    reset();
    await expect(stateOf(ctx), 'a period with no rows is empty').toContain('empty');
    await expect(shown(partOf(ctx, 'empty')), 'the empty body is in the frame').toBe(true);
    await expect(text(partOf(ctx, 'empty')), 'the empty message comes from the catalogue').toBe(say('empty'));
    await expect(cellInputs(ctx).length, 'an empty period draws no cells').toBe(0);
    await expect(ctx.canvasElement.querySelectorAll('tbody tr').length, 'an empty period renders no body rows').toBe(0);
    await expect(partOf(ctx, 'footer'), 'the header and zero-total footer stay in the frame').not.toBeNull();
    await expect(toolbarControl(ctx, say('submit'))!.hasAttribute('disabled'), 'an empty period cannot be submitted').toBe(true);
  },

  /** Disabled is the page's own forbidding, on a record the approval gate has already frozen. */
  Disabled: async (ctx) => {
    reset();
    await expect(stateOf(ctx), 'the grid is disabled').toContain('disabled');
    await expect(stateOf(ctx), 'the record is frozen with it').toContain('pending');
    await expect(cellInputs(ctx).every((input) => input.disabled), 'every cell is disabled, not merely read-only').toBe(true);
    await expect(totals(ctx)[0], 'the values are still readable while the grid is disabled').toBe(String(MONDAY));
  },

  /** Geometry: the person column against the days, and the day totals against the header band. */
  Geometry: async (ctx) => {
    reset();
    await expect(cellInputs(ctx).length, 'the whole week is in the frame').toBe(rows.length * 5);
    const head = ctx.canvasElement.querySelector('thead') as HTMLElement;
    const foot = ctx.canvasElement.querySelector('tfoot') as HTMLElement;
    await motionSettled(ctx);
    const edge = (scope: HTMLElement) =>
      Math.max(...Array.from(scope.querySelectorAll('th, td')).map((el) => el.getBoundingClientRect().right));
    anchored(edge(foot), edge(head), 1, { ...ctx, label: 'the totals band edge against the header band edge' });
    await expect(
      Math.abs((foot.querySelector('th, td') as HTMLElement).getBoundingClientRect().left - (head.querySelector('th, td') as HTMLElement).getBoundingClientRect().left),
      'the totals band starts where the header band starts',
    ).toBeLessThanOrEqual(1);
    // The header band carries one column per day, plus the two ends of the grid.
    await expect(head.querySelectorAll('[data-part="column-header"]').length, 'one column header per day column, plus the two ends').toBe(7);
    // Every cell matches the token target; the phone frame does not shrink it.
    const boxes = cellInputs(ctx).map((input) => input.getBoundingClientRect());
    anchored(Math.min(...boxes.map((b) => b.width)), 'component.timesheet-cell-size', 1, { ...ctx, label: 'the narrowest cell width' });
    anchored(Math.min(...boxes.map((b) => b.height)), 'component.timesheet-cell-size', 1, { ...ctx, label: 'the shortest cell height' });
    // The subtotal is the sum of that row's cells, never a literal.
    const firstRow = ctx.canvasElement.querySelector('tbody tr') as HTMLElement;
    const rowCells = Array.from(firstRow.querySelectorAll('input')).map((input) => Number(input.value) || 0);
    await expect(
      Number(text(firstRow.querySelector('[data-part="subtotal"]'))),
      'the person subtotal is the sum of that person\'s cells',
    ).toBe(rowCells.reduce((a, b) => a + b, 0));
  },
};
