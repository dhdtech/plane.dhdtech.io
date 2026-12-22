/**
 * LineItemEditor Storybook plays: state, editing, and geometry assertions.
 */
import { expect, userEvent, waitFor } from 'storybook/test';
import { anchored, revealed, motionSettled } from '../core/_kit/visual';
import { defaultMessage } from '../messages';
import { changed, items, money, reset, submitted } from './LineItemEditor.fixtures';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
/**
 * Find the line-item editor root element.
 *
 * @param c - Play context.
 * @returns The root element, or null.
 */
const rootOf = (c: Ctx) => c.canvasElement.querySelector('[data-ui="line-item-editor"]') as HTMLElement | null;
/**
 * Find a named part in the canvas.
 *
 * @param c - Play context.
 * @param name - Part name.
 * @returns The part element, or null.
 */
const partOf = (c: Ctx, name: string) => c.canvasElement.querySelector(`[data-part="${name}"]`) as HTMLElement | null;
/**
 * Read the root data-state attribute.
 *
 * @param c - Play context.
 * @returns The state token string.
 */
const stateOf = (c: Ctx) => rootOf(c)?.getAttribute('data-state') ?? '';
/**
 * Return whether an element is present and not hidden.
 *
 * @param el - Element or null.
 * @returns True when visible.
 */
const shown = (el: HTMLElement | null) => el !== null && !el.hasAttribute('hidden');
/**
 * Trim an element's text content.
 *
 * @param el - Element or null.
 * @returns Trimmed text.
 */
const text = (el: HTMLElement | null) => (el?.textContent ?? '').trim();
/**
 * Resolve a line-item-editor message from the default catalogue.
 *
 * @param key - Message key.
 * @param params - Interpolation values.
 * @returns The resolved message.
 */
const say = (key: string, params?: Record<string, string | number>) => defaultMessage('line-item-editor', key, params);
/**
 * List the line rows in the body.
 *
 * @param c - Play context.
 * @returns Row elements.
 */
const rowsOf = (c: Ctx) => Array.from(c.canvasElement.querySelectorAll<HTMLElement>('[data-part="body"] [data-part="row"]'));
/**
 * List the editable input fields of a line.
 *
 * @param row - Row element.
 * @returns Input elements in contract order.
 */
const fieldsOf = (row: HTMLElement) => Array.from(row.querySelectorAll<HTMLInputElement>('input'));
/**
 * Find a row's amount part.
 *
 * @param row - Row element.
 * @returns The amount element, or null.
 */
const amountOf = (row: HTMLElement) => row.querySelector('[data-part="value"]') as HTMLElement | null;
/**
 * Find a toolbar button by its label.
 *
 * @param c - Play context.
 * @param label - Button label.
 * @returns The button element, or null.
 */
const toolbarControl = (c: Ctx, label: string) =>
  Array.from(c.canvasElement.querySelectorAll<HTMLElement>('[data-part="toolbar"] button')).find((el) => text(el) === label) ?? null;
/**
 * Format a USD amount for en-US.
 *
 * @param value - Numeric amount.
 * @returns Formatted currency string.
 */
const usd = (value: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(value);

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  /** The resting frame: the lines, the arithmetic the editor owns, and the three footer numbers. */
  Default: async (ctx) => {
    await expect(rowsOf(ctx).length, 'every line the page supplied is in the frame').toBe(items.length);
    await expect(stateOf(ctx), 'a document that was never saved is a draft').toContain('draft');
    await expect(text(partOf(ctx, 'subtotal')), 'the footer states the subtotal').toContain(money.subtotal);
    await expect(text(partOf(ctx, 'tax')), 'the footer states the tax').toContain(money.tax);
    await expect(text(partOf(ctx, 'total')), 'the footer states the total').toContain(money.total);
    await expect(shown(partOf(ctx, 'empty')), 'a document with lines is not empty').toBe(false);
    await expect(shown(partOf(ctx, 'error')), 'a document that has not failed carries no error').toBe(false);
    // focus.entry: the first line's description field.
    await waitFor(() =>
      expect(ctx.canvasElement.ownerDocument.activeElement, 'focus enters at the first line description field').toBe(fieldsOf(rowsOf(ctx)[0])[0]),
    );
    // One row height from the row token at the wide frame width the contract declares.
    await motionSettled(ctx);
    anchored(rowsOf(ctx)[0].getBoundingClientRect().height, 'component.line-item-row-height', 1, {
      ...ctx,
      label: 'the line row height',
    });
    // The amount is the editor's own arithmetic, never the page's number left standing.
    await expect(text(amountOf(rowsOf(ctx)[0])), 'a line amount is its quantity times its unit price').toBe(usd(3 * 450));
    await expect(fieldsOf(rowsOf(ctx)[0]).length, 'a line carries its three fields').toBe(3);
    await expect(toolbarControl(ctx, say('addLine'))?.hasAttribute('disabled'), 'a draft document can add a line').toBe(false);
  },

  /** Draft: the frame the document is editable in, with the add and save controls present. */
  Draft: async (ctx) => {
    await expect(stateOf(ctx), 'draft is on the editor').toContain('draft');
    await expect(stateOf(ctx), 'a draft document is not read-only').not.toContain('read-only');
    await expect(shown(toolbarControl(ctx, say('addLine'))), 'a draft document offers Add line').toBe(true);
    await expect(shown(toolbarControl(ctx, say('save'))), 'a draft document offers Save').toBe(true);
    // A freshly added line is not invalid until touched and does not block Save.
    const before = rowsOf(ctx).length;
    await userEvent.click(toolbarControl(ctx, say('addLine'))!);
    await waitFor(() => expect(rowsOf(ctx).length, 'Add line adds one line').toBe(before + 1));
    await expect(rowsOf(ctx).at(-1)!.getAttribute('data-state'), 'a freshly added line is not painted invalid').toBeNull();
    await expect(toolbarControl(ctx, say('save'))!.hasAttribute('disabled'), 'a freshly added line does not block Save').toBe(false);
  },

  /** Dirty: a line changed since the last save, and the running total recomputed in the same frame. */
  Dirty: async (ctx) => {
    reset();
    const quantity = fieldsOf(rowsOf(ctx)[0])[1];
    await userEvent.clear(quantity);
    await userEvent.type(quantity, '5');
    await expect(quantity.value, 'the pending value is what the reader typed').toBe('5');
    await expect(stateOf(ctx), 'a changed line makes the document dirty').toContain('dirty');
    await expect(text(amountOf(rowsOf(ctx)[0])), 'the line re-rendered its own amount').toBe(usd(5 * 450));
    await expect(text(partOf(ctx, 'subtotal')), 'the subtotal recomputed with it').toContain(usd(2495));
    await expect(text(partOf(ctx, 'total')), 'and so did the total').toContain(usd(2994));
    await expect(text(rowsOf(ctx)[0].querySelector('[data-part="delta"]')), 'the delta against the supplied line is stated').toBe(`+${usd(900)}`);
    const published = changed.at(-1);
    await expect(published?.length, 'the page received the whole line set, never one row').toBe(items.length);
    await expect(published?.[0].quantity, 'the changed line travels with the set').toBe(5);
    // The running total is announced through the summary live region.
    await expect(text(partOf(ctx, 'summary')), 'the recomputed total is announced').toContain(usd(2994));
  },

  /** Saving: the save is in flight, every row is read-only, and a second save is blocked. */
  Saving: async (ctx) => {
    reset();
    const quantity = fieldsOf(rowsOf(ctx)[0])[1];
    await userEvent.clear(quantity);
    await userEvent.type(quantity, '5');
    await userEvent.click(toolbarControl(ctx, say('save'))!);
    await waitFor(() => expect(stateOf(ctx), 'the editor is saving').toContain('saving'));
    await expect(stateOf(ctx), 'a save with a typed line keeps its values').not.toContain('loading');
    await expect(toolbarControl(ctx, say('save'))!.hasAttribute('disabled'), 'a second save is blocked').toBe(true);
    await expect(rowsOf(ctx).length, 'the lines stay on the screen while the save is in flight').toBe(items.length);
    await expect(submitted.length, 'the total was handed to the page once').toBe(1);
  },

  /** Committed: the save succeeded, and the document says so. */
  Committed: async (ctx) => {
    reset();
    await userEvent.click(toolbarControl(ctx, say('save'))!);
    await waitFor(() => expect(stateOf(ctx), 'a completed save is the committed state').toContain('committed'));
    await expect(stateOf(ctx), 'a saved document is not also a draft').not.toContain('draft');
    await expect(text(partOf(ctx, 'header')), 'the header states the document was saved').toContain(say('saved'));
    await expect(submitted.at(-1)?.amount, 'the page received the document total').toBeCloseTo(1595 + 1595 * 0.2, 2);
    await expect(submitted.at(-1)?.currency, 'money is a CurrencyAmount, never a formatted string').toBe('USD');
  },

  /** Invalid: the offending field takes the error treatment and submission is blocked. */
  Invalid: async (ctx) => {
    reset();
    const description = fieldsOf(rowsOf(ctx)[0])[0];
    await userEvent.clear(description);
    await waitFor(() => expect(stateOf(ctx), 'an empty description marks the document invalid').toContain('invalid'));
    await expect(description.getAttribute('aria-invalid'), 'the offending field declares itself invalid').toBe('true');
    await expect(rowsOf(ctx)[0].getAttribute('data-state'), 'the offending line is marked too').toBe('invalid');
    await expect(toolbarControl(ctx, say('save'))!.hasAttribute('disabled'), 'an invalid document cannot be saved').toBe(true);
    // Other lines are untouched: a blank field is not a reason to lose them.
    await expect(fieldsOf(rowsOf(ctx)[1])[0].value, 'the other lines keep their values').toBe('Design review');
  },

  /** Empty: no lines yet, an add-line affordance in place of the totals. */
  Empty: async (ctx) => {
    await expect(stateOf(ctx), 'a document with no lines is empty').toContain('empty');
    await expect(shown(partOf(ctx, 'empty')), 'the empty body is in the frame').toBe(true);
    await expect(text(partOf(ctx, 'empty')), 'the empty message comes from the catalogue').toBe(say('empty'));
    await expect(rowsOf(ctx).length, 'an empty document draws no lines').toBe(0);
    await expect(text(partOf(ctx, 'total')), 'the total of no lines is zero, never blank').toContain(usd(0));
    await expect(toolbarControl(ctx, say('save'))!.hasAttribute('disabled'), 'an empty document cannot be saved').toBe(true);
    await expect(shown(toolbarControl(ctx, say('addLine'))), 'the add-line affordance is where the lines would be').toBe(true);
  },

  /** Error: the failure is stated above the lines, and every typed value is kept behind it. */
  Error: async (ctx) => {
    await expect(stateOf(ctx), 'a failed document is in its error state').toContain('error');
    await expect(shown(partOf(ctx, 'error')), 'the error part is in the frame').toBe(true);
    await expect(partOf(ctx, 'error')!.getAttribute('role'), 'the error is announced').toBe('alert');
    await expect(text(partOf(ctx, 'error')), 'the error states the failure the page reported').toContain('The document could not be saved.');
    await expect(rowsOf(ctx).length, 'the lines survive the failure').toBe(items.length);
    await expect(fieldsOf(rowsOf(ctx)[0])[1].value, 'every typed value is kept').toBe('3');
  },

  /** Loading: a save with nothing typed has no line to keep, so the editor is still loading the document. */
  Loading: async (ctx) => {
    await userEvent.click(toolbarControl(ctx, say('save'))!);
    await waitFor(() => expect(stateOf(ctx), 'the editor is loading').toContain('loading'));
    await expect(rootOf(ctx)!.getAttribute('aria-busy'), 'a loading editor announces itself').toBe('true');
    await expect(rowsOf(ctx).length, 'the lines it will draw are not in the frame yet').toBe(0);
    await expect(
      ctx.canvasElement.querySelectorAll('[data-part="body"] [data-part="skeleton"]').length,
      'the skeleton reserves the rows it will replace',
    ).toBe(3);
  },

  /** Read-only: each row renders its value alone, and the edit controls are absent, not disabled. */
  ReadOnly: async (ctx) => {
    await expect(stateOf(ctx), 'the document is read-only').toContain('read-only');
    await expect(stateOf(ctx), 'a read-only document is not a draft').not.toContain('dirty');
    await expect(ctx.canvasElement.querySelectorAll('[data-part="row"] [data-part="control"]').length, 'no row carries a remove control').toBe(0);
    await expect(shown(toolbarControl(ctx, say('addLine'))), 'Add line is absent rather than disabled').toBe(false);
    await expect(shown(toolbarControl(ctx, say('save'))), 'Save is absent rather than disabled').toBe(false);
    await expect(text(partOf(ctx, 'total')), 'the totals are still stated').toContain(money.total);
    await expect(rowsOf(ctx).length, 'the lines are still rendered as values').toBe(items.length);
  },

  /** Disabled: every control is disabled and no edit is reported. */
  Disabled: async (ctx) => {
    reset();
    await expect(stateOf(ctx), 'the document is disabled').toContain('disabled');
    await expect(fieldsOf(rowsOf(ctx)[0]).every((field) => field.disabled), 'every line control is disabled').toBe(true);
    await expect(toolbarControl(ctx, say('addLine'))!.hasAttribute('disabled'), 'the add control is disabled').toBe(true);
    await expect(toolbarControl(ctx, say('save'))!.hasAttribute('disabled'), 'the save control is disabled').toBe(true);
    await expect(changed.length, 'a disabled editor reports no edit').toBe(0);
  },

  /** Geometry: the row height, and the footer's arithmetic against the lines it is the sum of. */
  Geometry: async (ctx) => {
    await expect(rowsOf(ctx).length, 'the whole document is in the frame').toBe(items.length);
    // One row height, and every row agrees with it -- the same token.
    await motionSettled(ctx);
    const heights = rowsOf(ctx).map((row) => row.getBoundingClientRect().height);
    anchored(Math.max(...heights), Math.min(...heights), 1, { ...ctx, label: 'the tallest row against the shortest' });
    anchored(Math.min(...heights), 'component.line-item-row-height', 1, { ...ctx, label: 'the line row height' });
    // The amount is read from the field's rendered currency text, like the amount line.
    const fields = fieldsOf(rowsOf(ctx)[0]);
    const digits = (value: string) => Number(value.replace(/[^0-9.]/g, ''));
    anchored(
      digits(text(amountOf(rowsOf(ctx)[0]))),
      digits(fields[1].value) * digits(fields[2].value),
      0.01,
      { ...ctx, label: 'the amount against its quantity and unit price' },
    );
    // The footer total against the sum of the lines the reader can see.
    const amounts = rowsOf(ctx).map((row) => Number(text(amountOf(row)).replace(/[^0-9.]/g, '')));
    const sum = amounts.reduce((a, b) => a + b, 0);
    anchored(
      Number(text(partOf(ctx, 'subtotal')).replace(/[^0-9.]/g, '')),
      sum,
      0.01,
      { ...ctx, label: 'the subtotal against the sum of the visible lines' },
    );
    // Totals share the amount column's trailing edge; diagonal layout is the defect.
    const amountValue = amountOf(rowsOf(ctx)[0]) as HTMLElement;
    const totalBlock = partOf(ctx, 'total') as HTMLElement;
    anchored(
      totalBlock.getBoundingClientRect().right,
      amountValue.getBoundingClientRect().right,
      1,
      { ...ctx, label: 'the totals block against the amount column' },
    );
    // Lines and totals are separated by space.3, not a rule at zero distance.
    const lastRow = rowsOf(ctx)[rowsOf(ctx).length - 1];
    anchored(
      (partOf(ctx, 'footer') as HTMLElement).getBoundingClientRect().top - lastRow.getBoundingClientRect().bottom,
      'space.3',
      1,
      { ...ctx, label: 'the breathing room between the last line and the totals' },
    );

    // Header and body share one inline inset; the totals box is not clipped.
    const header = partOf(ctx, 'header') as HTMLElement;
    await expect(
      Math.abs(header.getBoundingClientRect().left - (partOf(ctx, 'body') as HTMLElement).getBoundingClientRect().left),
      'the header inset against its body',
    ).toBeLessThanOrEqual(1);
    await expect(revealed(partOf(ctx, 'total')!).revealed, revealed(partOf(ctx, 'total')!).why).toBe(true);
  },
};
