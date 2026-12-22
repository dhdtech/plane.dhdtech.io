/** Play helpers for the BulkEditPanel stories. */
import { expect, userEvent, waitFor } from 'storybook/test';
import { anchored, revealed, motionSettled } from '../core/_kit/visual';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
/** Returns the panel root element. @param c - the play context. @returns the root or null. */
const rootOf = (c: Ctx) => c.canvasElement.querySelector('[data-part="root"]') as HTMLElement | null;
/** Returns the root data-state string. @param c - the play context. @returns the state text. */
const statesOf = (c: Ctx) => rootOf(c)?.getAttribute('data-state') ?? '';
/** Returns the field element for a key. @param c - context. @param key - field key. @returns element or null. */
const fieldOf = (c: Ctx, key: string) => c.canvasElement.querySelector(`[data-field="${key}"]`) as HTMLElement | null;
/**
 * The field's own control, whatever primitive draws it.
 *
 * @param c - the play context.
 * @param key - the field key.
 * @returns the control element or null.
 */
const controlOf = (c: Ctx, key: string) => (fieldOf(c, key)?.querySelector('[data-part="control"]') ?? null) as HTMLElement | null;
/** Returns the footer Apply button when visible and enabled. @param c - the play context. @returns the button. */
const applyOf = (c: Ctx) => Array.from(c.canvasElement.querySelectorAll('[data-part="footer"] [data-part="control"]'))
  .find((b) => !b.hasAttribute('hidden') && !b.hasAttribute('disabled') && (b.textContent ?? '').trim() === 'Apply') as HTMLButtonElement | undefined;
/** Returns whether an element exists and is not hidden. @param el - element to check. @returns true when visible. */
const visible = (el: Element | null) => !!el && !el.hasAttribute('hidden');
/**
 * Opens the select and chooses one of its options.
 *
 * @param ctx - the play context.
 * @param key - the field key.
 * @param label - the option label to pick.
 * @returns Resolves when the action completes.
 */
const choose = async (ctx: Ctx, key: string, label: string) => {
  await userEvent.click(controlOf(ctx, key)!);
  const item = await waitFor(() => {
    const found = Array.from(ctx.canvasElement.ownerDocument.querySelectorAll('[data-part="panel"][role="listbox"] [data-part="item"]'))
      .find((b) => (b.textContent ?? '').trim() === label) as HTMLElement | undefined;
    expect(found, `the ${key} listbox offers "${label}"`).toBeTruthy();
    return found!;
  });
  await userEvent.click(item);
};

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  /** The resting frame: the panel states what it will touch and writes nothing. */
  Default: async (ctx) => {
    const root = rootOf(ctx)!;
    await expect(root.getAttribute('role'), 'the panel is a region').toBe('region');
    await expect(ctx.canvasElement.querySelector('[data-part="header"]')?.textContent, 'the header names the affected count').toContain('Edit 3 records');
    await expect(ctx.canvasElement.querySelector('[data-part="count"]')?.textContent, 'and the toolbar repeats it').toContain('3 records');
    await expect(fieldOf(ctx, 'owner'), 'one field per visible attribute').not.toBeNull();
    await expect(applyOf(ctx), 'nothing is written until a value is set').toBeUndefined();
    await expect(ctx.canvasElement.ownerDocument.activeElement, 'focus.entry lands on the first editable field').toBe(controlOf(ctx, 'owner'));
    await motionSettled(ctx);
    await expect(revealed(root).revealed, revealed(root).why).toBe(true);
  },

  /** Loading is §18 at the panel's own geometry; the header stays. */
  Loading: async (ctx) => {
    await expect(statesOf(ctx), 'the loading state is carried').toContain('loading');
    await expect(ctx.canvasElement.querySelector('[data-part="header"]'), 'the header stays').not.toBeNull();
    await expect(rootOf(ctx)!.querySelectorAll('[data-part="skeleton"]').length, 'the skeleton renders').toBe(4);
    await expect(fieldOf(ctx, 'owner'), 'and no field is rendered from nothing').toBeNull();
  },

  /** Nothing selected: the empty part, and no apply control in the footer. */
  Empty: async (ctx) => {
    await expect(statesOf(ctx), 'the empty state is carried').toContain('empty');
    const empty = ctx.canvasElement.querySelector('[data-part="empty"]') as HTMLElement;
    await expect(visible(empty), 'the empty part is on').toBe(true);
    await expect(empty.textContent?.trim(), 'it says why').toContain('No records selected');
    await expect(applyOf(ctx), 'and no control can apply nothing').toBeUndefined();
  },

  /** A rejected call is the error state, with a Retry that re-runs the same apply. */
  Error: async (ctx) => {
    await controlOf(ctx, 'owner')!.focus();
    await userEvent.type(controlOf(ctx, 'owner')!, 'Ada');
    await userEvent.click(applyOf(ctx)!);
    await waitFor(() => expect(statesOf(ctx), 'the error state is carried').toContain('error'));
    const error = ctx.canvasElement.querySelector('[data-part="error"]') as HTMLElement;
    await expect(visible(error), 'the error part is on').toBe(true);
    await expect(error.querySelector('[role="alert"]')?.textContent, 'the message reaches the live region').toBeTruthy();
    await expect(error.querySelector('[data-part="control"]')?.textContent, 'Retry is offered').toContain('Retry');
  },

  /** A set value is dirty, and the review strip names it with the affected count. */
  Dirty: async (ctx) => {
    const input = controlOf(ctx, 'owner')!;
    await userEvent.clear(input);
    await userEvent.type(input, 'Grace Hopper');
    await expect(statesOf(ctx), 'the dirty state is carried').toContain('dirty');
    const diff = ctx.canvasElement.querySelector('[data-part="diff-field"]') as HTMLElement;
    await expect(diff, 'the review strip shows the change before anything moves').not.toBeNull();
    await expect(diff.textContent, 'with the old value beside the new').toContain('Grace Hopper');
    await expect(diff.textContent, 'and the value it replaces').toContain('Ada Lovelace');
    await expect(ctx.canvasElement.querySelector('[data-part="summary"]')?.textContent, 'the affected count is stated').toContain('3 records');
    await expect(applyOf(ctx), 'Apply is enabled').toBeDefined();
  },

  /** Saving: the apply control is busy and every field is read-only. */
  Saving: async (ctx) => {
    const input = controlOf(ctx, 'owner')!;
    await userEvent.clear(input);
    await userEvent.type(input, 'Grace Hopper');
    await userEvent.click(applyOf(ctx)!);
    await waitFor(() => expect(statesOf(ctx), 'the saving state is carried').toContain('saving'));
    await expect(rootOf(ctx)!.getAttribute('aria-busy'), 'the region is busy').toBe('true');
    await expect((controlOf(ctx, 'owner') as HTMLInputElement).disabled, 'every field is read-only while the write is in flight').toBe(true);
  },

  /** Partial: one row per exception with its message, and the failed records stay selected. */
  Partial: async (ctx) => {
    await choose(ctx, 'status', 'Void');
    await userEvent.click(applyOf(ctx)!);
    await waitFor(() => expect(statesOf(ctx), 'the partial state is carried').toContain('partial'));
    const rows = ctx.canvasElement.querySelectorAll('[data-part="row"]');
    await expect(rows.length, 'one row per exception').toBe(2);
    await expect(ctx.canvasElement.querySelector('[data-part="message"]')?.textContent, 'each carries its message').toBeTruthy();
    await expect(ctx.canvasElement.querySelector('[data-part="summary"]')?.textContent, 'the summary counts both sides').toContain('1 of 3 succeeded');
    await expect(ctx.canvasElement.querySelector('[data-part="count"]')?.textContent, 'the selection is the page\'s, so it still holds three').toContain('3 records');
    // Whole-selection Apply is withheld; the only write offered is the retry.
    await expect(applyOf(ctx), 'no whole-selection Apply while the frame is partial').toBeUndefined();
    await expect(ctx.canvasElement.querySelector('[data-part="message"]')?.closest('[role="alert"]'), 'the exceptions are announced').not.toBeNull();
    await expect(Array.from(ctx.canvasElement.querySelectorAll('[data-part="body"] [data-part="control"]')).map((b) => (b.textContent ?? '').trim()), 'a retry over the failures is offered').toContain('Retry');
  },

  /** Committed: the footer reports how many records changed. */
  Committed: async (ctx) => {
    const input = controlOf(ctx, 'owner')!;
    await userEvent.clear(input);
    await userEvent.type(input, 'Grace Hopper');
    await userEvent.click(applyOf(ctx)!);
    await waitFor(() => expect(statesOf(ctx), 'the committed state is carried').toContain('committed'));
    await expect(ctx.canvasElement.querySelector('[data-part="summary"]')?.textContent, 'the footer reports the write').toContain('3 records changed');
    await expect(statesOf(ctx), 'and the panel is no longer dirty').not.toContain('dirty');
  },

  /** Mixed is resolved by the reader, never hidden and never one record's value. */
  Mixed: async (ctx) => {
    await expect(statesOf(ctx), 'the mixed state is carried').toContain('mixed');
    const field = fieldOf(ctx, 'status')!;
    await expect(field.querySelector('[data-part="indicator"]')?.textContent, 'the field marks itself indeterminate').toContain('—');
    await expect(controlOf(ctx, 'status')!.textContent, 'and carries no record\'s value').toContain('—');
    await choose(ctx, 'status', 'Open');
    await waitFor(() => expect(statesOf(ctx), 'setting a value resolves the mixed state').not.toContain('mixed'));
    await expect(controlOf(ctx, 'status')!.textContent, 'and the control now reads the value the reader set').toContain('Open');
  },

  /** Disabled: nothing is operable. */
  Disabled: async (ctx) => {
    await expect(statesOf(ctx), 'the disabled state is carried').toContain('disabled');
    for (const key of ['owner', 'amount', 'archived']) {
      await expect((controlOf(ctx, key) as HTMLInputElement).disabled, `${key} is not operable`).toBe(true);
    }
    await expect(applyOf(ctx), 'and no control can apply').toBeUndefined();
  },

  /** Read-only: the values render, the panel promises no write it will not make. */
  ReadOnly: async (ctx) => {
    await expect(statesOf(ctx), 'the read-only state is carried').toContain('read-only');
    await expect((controlOf(ctx, 'owner') as HTMLInputElement).value, 'the value still renders').toBeTruthy();
    await expect((controlOf(ctx, 'owner') as HTMLInputElement).disabled, 'the field cannot be typed into').toBe(true);
  },

  /** Geometry: two elements that must agree, banded against the token and against each other. */
  Geometry: async (ctx) => {
    const root = rootOf(ctx)!;
    await motionSettled(ctx);
    await expect(revealed(root).revealed, revealed(root).why).toBe(true);
    const control = controlOf(ctx, 'owner')!;
    const label = fieldOf(ctx, 'owner')!.querySelector('label') as HTMLElement;
    // Label and control share a column; the control clears the field height token.
    anchored(control.getBoundingClientRect().width, label.getBoundingClientRect().width, 1, { ...ctx, label: 'the label against its control' });
    anchored(control.getBoundingClientRect().height, 'component.field.height', 1, { ...ctx, label: 'the field control height' });
  },
};
