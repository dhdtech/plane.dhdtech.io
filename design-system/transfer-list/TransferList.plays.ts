/** Play functions for the TransferList stories. */
// Geometry is a BAND around a declared reference, never a one-sided compare.
import { expect, userEvent, waitFor } from 'storybook/test';
import { anchored, revealed, motionSettled } from '../core/_kit/visual';
import { moves } from './TransferList.fixtures';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
/**
 * Find the transfer list root element in the canvas.
 *
 * @param c - story play context.
 * @returns the root element, or null when absent.
 */
const rootOf = (c: Ctx) => c.canvasElement.querySelector('[data-part="root"]') as HTMLElement | null;
/**
 * Find one side's list element.
 *
 * @param c - story play context.
 * @param side - side name to query.
 * @returns the list element, or null when absent.
 */
const listOf = (c: Ctx, side: string) => c.canvasElement.querySelector(`[data-part="list"][data-side="${side}"]`) as HTMLElement | null;
/**
 * Find the item elements on one side.
 *
 * @param c - story play context.
 * @param side - side name to query.
 * @returns the matching item elements.
 */
const itemsOn = (c: Ctx, side: string) =>
  Array.from(c.canvasElement.querySelectorAll<HTMLElement>(`[data-part="item"][data-side="${side}"]`));
/**
 * Read the visible count text for one side.
 *
 * @param c - story play context.
 * @param side - side name to query.
 * @returns the trimmed count text, or empty when absent.
 */
const countOf = (c: Ctx, side: string) =>
  (c.canvasElement.querySelector(`[data-side="${side}"] [data-part="count"]`) as HTMLElement | null)?.textContent?.trim() ?? '';

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  /** The declared frame: two labelled listboxes, one partition, and move controls that are never hover-only. */
  Default: async (ctx) => {
    const root = rootOf(ctx);
    await expect(root, 'the root is in the frame').not.toBeNull();
    await motionSettled(ctx);
    await expect(revealed(root!).revealed, revealed(root!).why).toBe(true);
    const available = listOf(ctx, 'available')!;
    const assigned = listOf(ctx, 'assigned')!;
    await expect(available.getAttribute('role'), 'the available list is a listbox').toBe('listbox');
    await expect(assigned.getAttribute('role'), 'the assigned list is a listbox').toBe('listbox');
    await expect(available.getAttribute('aria-label') ?? '', 'each list is named from messages').not.toBe('');
    await expect(available.getAttribute('aria-label'), 'the two lists carry different names').not.toBe(assigned.getAttribute('aria-label'));
    await expect(itemsOn(ctx, 'available').length, 'the available count reads its item count').toBe(Number(countOf(ctx, 'available')));
    await expect(itemsOn(ctx, 'assigned').length, 'the assigned count reads its item count').toBe(Number(countOf(ctx, 'assigned')));
    await expect(itemsOn(ctx, 'available').length, 'the fixture puts five on the available side').toBe(5);
    await expect(itemsOn(ctx, 'assigned').length, 'the fixture puts two on the assigned side').toBe(2);
    // One partition: no id is on both sides at once.
    const ids = [...itemsOn(ctx, 'available'), ...itemsOn(ctx, 'assigned')].map((i) => i.getAttribute('title'));
    await expect(new Set(ids).size, 'an item is in exactly one list').toBe(ids.length);
    for (const item of [...itemsOn(ctx, 'available'), ...itemsOn(ctx, 'assigned')]) {
      anchored(item.getBoundingClientRect().height, 44, 1, { ...ctx, label: 'an item clears the touch floor' });
      await expect(revealed(item).revealed, revealed(item).why).toBe(true);
    }
    for (const move of Array.from(ctx.canvasElement.querySelectorAll<HTMLElement>('[data-part="move"]'))) {
      // No hover-only controls: drawn, sized and named without pointer movement.
      const style = getComputedStyle(move);
      await expect(style.display === 'none' || style.visibility === 'hidden', `a move control is hidden until a hover: ${style.display}/${style.visibility}`).toBe(false);
      const box = move.getBoundingClientRect();
      anchored(box.width, 44, 1, { ...ctx, label: 'a move control clears the touch floor' });
      anchored(box.height, 44, 1, { ...ctx, label: 'a move control clears the touch floor' });
      await expect((move.getAttribute('aria-label') ?? '').trim(), 'a move control carries an accessible name').not.toBe('');
    }
  },

  /** Selected: the frame a click produces, and the move that follows it. */
  Selected: async (ctx) => {
    const first = itemsOn(ctx, 'available')[0];
    await userEvent.click(first);
    await expect(first.getAttribute('aria-selected'), 'a clicked row is the selected row').toBe('true');
    await expect(first.getAttribute('data-state') ?? '', 'the selected state is on the row').toContain('selected');
    // Selected move is operable and named by action plus item label, not move-all.
    const wanted = `Move ${first.getAttribute('title')} → Assigned`;
    const moveOne = Array.from(ctx.canvasElement.querySelectorAll<HTMLButtonElement>('[data-part="move"]')).find(
      (button) => button.getAttribute('aria-label') === wanted,
    );
    await expect(moveOne, `a move control named "${wanted}"`).not.toBeUndefined();
    await expect(moveOne!.disabled, 'a selection makes the move operable').toBe(false);
    moves.length = 0;
    await userEvent.click(moveOne!);
    await waitFor(() => expect(moves.length, 'firing a move publishes the whole assigned id list').toBe(1));
    await expect(moves[0].length, 'the payload carries every assigned id, not a delta').toBe(3);
    await expect(itemsOn(ctx, 'available').length, 'the moved row left the available side').toBe(4);
  },

  /** Checked: the assigned side's rows are the checked ones. */
  Checked: async (ctx) => {
    const assigned = itemsOn(ctx, 'assigned');
    await expect(assigned.length, 'the assigned side carries rows').toBe(2);
    for (const item of assigned) {
      await expect(item.getAttribute('data-state') ?? '', 'an assigned row carries the checked state').toContain('checked');
      await expect(item.getAttribute('aria-selected'), 'a checked row is not a selected row').toBe('false');
    }
    for (const item of itemsOn(ctx, 'available')) {
      await expect(item.getAttribute('data-state') ?? '', 'an available row is not checked').not.toContain('checked');
    }
  },

  /** Disabled: no move is operable, no onChange fires, and the lists stay readable. */
  Disabled: async (ctx) => {
    const root = rootOf(ctx)!;
    await expect(root.getAttribute('data-state') ?? '', 'the disabled state is on the root').toContain('disabled');
    const controls = Array.from(ctx.canvasElement.querySelectorAll<HTMLButtonElement>('[data-part="move"]'));
    await expect(controls.length, 'the move controls are still rendered').toBe(4);
    for (const control of controls) await expect(control.disabled, 'a disabled list offers no operable move').toBe(true);
    moves.length = 0;
    await userEvent.click(itemsOn(ctx, 'available')[0]);
    await userEvent.click(controls[0]);
    await expect(moves.length, 'nothing is published while disabled').toBe(0);
    await expect(itemsOn(ctx, 'available').length, 'the lists stay readable while disabled').toBe(5);
    const readable = listOf(ctx, 'available')!;
    await motionSettled(ctx);
    await expect(revealed(readable).revealed, `a disabled list stays readable: ${revealed(readable).why}`).toBe(true);
    anchored(readable.scrollHeight, readable.clientHeight, 1, { ...ctx, label: 'a disabled list does not clip its rows' });
  },

  /** Empty: a real frame per side, never a blank box. */
  Empty: async (ctx) => {
    const frames = Array.from(ctx.canvasElement.querySelectorAll<HTMLElement>('[data-part="empty"]'));
    await expect(frames.length, 'each side has its own empty frame').toBe(2);
    for (const frame of frames) {
      await expect(frame.hasAttribute('hidden'), 'an empty side shows its frame').toBe(false);
      await expect((frame.textContent ?? '').trim(), 'the empty frame carries its message').not.toBe('');
    }
    await expect(ctx.canvasElement.querySelectorAll('[data-part="item"]').length, 'no item renders with no data').toBe(0);
    await expect(countOf(ctx, 'available'), 'an empty side counts zero').toBe('0');
  },

  /** Phone: one list, the per-row toggle on the option itself, and the Available/Assigned filter. */
  Phone: async (ctx) => {
    const root = rootOf(ctx)!;
    await expect(root.getAttribute('data-phone'), 'the single list is the declared phone prop').toBe('true');
    const lists = ctx.canvasElement.querySelectorAll('[data-part="list"]');
    await expect(lists.length, 'the phone renders exactly one list').toBe(1);
    await expect(lists[0].getAttribute('role'), 'the single list is a listbox').toBe('listbox');
    // No pane-to-pane move button: the option is the per-row toggle, per the core.
    await expect(ctx.canvasElement.querySelectorAll('[data-part="move"]').length, 'phone nests no move button in an option').toBe(0);
    const available = itemsOn(ctx, 'available');
    await expect(available.length, 'the available side leads').toBe(5);
    await motionSettled(ctx);
    for (const item of available) {
      await expect(item.getAttribute('role'), 'a phone row is an option').toBe('option');
      await expect(item.getAttribute('aria-selected'), 'an available row is not on the assigned side').toBe('false');
      anchored(item.getBoundingClientRect().height, 44, 1, { ...ctx, label: 'a phone row clears the touch floor' });
    }
    // A tap assigns the row; the payload carries the whole assigned id list.
    moves.length = 0;
    await userEvent.click(available[0]);
    await waitFor(() => expect(moves.length, 'a tap publishes the whole assigned id list').toBe(1));
    await expect(itemsOn(ctx, 'available').length, 'the tapped row left the available side').toBe(4);
    // The Available/Assigned filter switches the single list between the two sides.
    const filter = ctx.canvasElement.querySelector('[data-ui="segmented-control"]') as HTMLElement;
    await expect(filter, 'the Available/Assigned filter is in the frame').not.toBeNull();
    await expect(filter.getAttribute('role'), 'the filter is a radiogroup').toBe('radiogroup');
    const toAssigned = Array.from(filter.querySelectorAll<HTMLElement>('[role="radio"]')).find((r) => (r.textContent ?? '').includes('Assigned'));
    if (toAssigned) {
      await userEvent.click(toAssigned);
      await waitFor(() => expect(itemsOn(ctx, 'assigned').length, 'the assigned side carries the moved rows').toBe(3));
      for (const item of itemsOn(ctx, 'assigned')) {
        await expect(item.getAttribute('aria-selected'), 'an assigned row is the selected option').toBe('true');
      }
    }
  },

  /** Geometry: one partition means two panes of one size and rows of one declared height. */
  Geometry: async (ctx) => {
    const root = rootOf(ctx)!;
    const available = listOf(ctx, 'available')!;
    const assigned = listOf(ctx, 'assigned')!;
    // The two panes are the pair that must agree -- never an element against itself.
    const ap = available.parentElement as HTMLElement;
    const bp = assigned.parentElement as HTMLElement;
    await motionSettled(ctx);
    anchored(ap.getBoundingClientRect().width, bp.getBoundingClientRect().width, 1, { ...ctx, label: 'the two panes against each other' });
    anchored(ap.getBoundingClientRect().height, bp.getBoundingClientRect().height, 1, { ...ctx, label: 'the two pane heights against each other' });
    // The row height is the declared token, read through a fresh probe.
    for (const item of itemsOn(ctx, 'available')) anchored(item.getBoundingClientRect().height, 'component.social.height', 1, { ...ctx, label: 'the row height' });
    // text: whole -- a count is one line, in full, never clipped.
    for (const count of Array.from(ctx.canvasElement.querySelectorAll<HTMLElement>('[data-part="count"]'))) {
      await expect(getComputedStyle(count).textOverflow, 'a count never ellipsises').not.toBe('ellipsis');
      anchored(count.scrollWidth, count.clientWidth, 1, { ...ctx, label: 'a whole count is never clipped' });
    }
    // The root fills the room it is given.
    const host = root.ownerDocument.querySelector('#storybook-root') ?? root.ownerDocument.body;
    const hostStyle = getComputedStyle(host);
    const given = host.clientWidth - parseFloat(hostStyle.paddingLeft || '0') - parseFloat(hostStyle.paddingRight || '0');
    anchored(root.getBoundingClientRect().width, given, 2, { ...ctx, label: 'the root against its host' });
  },
};
