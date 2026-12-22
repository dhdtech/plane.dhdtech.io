/** SegmentedControl play definitions; geometry asserts a band around a declared reference. */
import { expect, userEvent, waitFor } from 'storybook/test';
import { anchored, revealed, motionSettled } from '../core/_kit/visual';
import { calls } from './SegmentedControl.fixtures';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
/**
 * Query the segmented control root element.
 *
 * @param c - Play context carrying the canvas element.
 * @returns Root element or null.
 */
const rootOf = (c: Ctx) => c.canvasElement.querySelector('[data-part="root"]') as HTMLElement | null;
/**
 * Query all item buttons.
 *
 * @param c - Play context carrying the canvas element.
 * @returns Item button elements.
 */
const itemsOf = (c: Ctx) => Array.from(c.canvasElement.querySelectorAll('[data-part="item"]')) as HTMLButtonElement[];
/**
 * Query the thumb element.
 *
 * @param c - Play context carrying the canvas element.
 * @returns Thumb element or null.
 */
const thumbOf = (c: Ctx) => c.canvasElement.querySelector('[data-part="thumb"]') as HTMLElement | null;
/**
 * Find the currently checked item, if any.
 *
 * @param c - Play context carrying the canvas element.
 * @returns Checked item element or null.
 */
const checkedOf = (c: Ctx) => itemsOf(c).find((el) => el.getAttribute('aria-checked') === 'true') ?? null;

/**
 * The thumb travels to its item, so the pair agrees only once the slide has settled: the band is
 * re-read on every frame rather than measured once mid-flight.
 *
 * @param ctx - Play context.
 * @param a - First element getter.
 * @param b - Second element getter.
 * @param tolerance - Allowed pixel difference.
 * @param label - Assertion label.
 * @returns Promise resolved once the elements agree.
 */
const agree = (ctx: Ctx, a: () => Element, b: () => Element, tolerance: number, label: string) =>
  waitFor(() =>
    anchored(a().getBoundingClientRect().left, b().getBoundingClientRect().left, tolerance, { ...ctx, label }),
  );

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  /** The resting frame: one radio per option, one selected, and all of them tappable. */
  Default: async (ctx) => {
    const root = rootOf(ctx);
    await expect(root, 'the root is in the frame').not.toBeNull();
    await expect(root!.getAttribute('role'), 'the root is the radiogroup').toBe('radiogroup');
    await motionSettled(ctx);
    await expect(revealed(root!).revealed, revealed(root!).why).toBe(true);
    const options = (ctx.args?.options ?? []) as Array<{ value: string; label: string }>;
    const items = itemsOf(ctx);
    await expect(items.length, 'one item part renders per option').toBe(options.length);
    for (const [i, el] of items.entries()) {
      await expect(el.getAttribute('role'), `item ${i} is a radio`).toBe('radio');
      await expect(el.textContent, `item ${i} renders its whole label`).toBe(options[i].label);
      anchored(el.getBoundingClientRect().height, 44, 1, { ...ctx, label: `item ${i} height` });
    }
    await expect(items.filter((el) => el.getAttribute('aria-checked') === 'true').length, 'single-select: exactly one item is checked').toBe(1);
    await expect(checkedOf(ctx)!.textContent, 'the checked item is the one the value names').toBe(
      options.find((o) => o.value === ctx.args?.value)!.label,
    );
    await expect(thumbOf(ctx)!.hidden, 'the thumb is in the row frame').toBe(false);
    // Keyboard path: an arrow moves to AND selects, and emits the option value.
    calls.length = 0;
    items[1].focus();
    await userEvent.keyboard('{ArrowRight}');
    await expect(ctx.canvasElement.ownerDocument.activeElement, 'ArrowRight moves to the next item').toBe(items[2]);
    await expect(calls, 'ArrowRight selects the item it moved to').toEqual([options[2].value]);
    await userEvent.keyboard('{Home}');
    await expect(ctx.canvasElement.ownerDocument.activeElement, 'Home moves to the first item').toBe(items[0]);
    await expect(calls, 'Home selects the item it moved to').toEqual([options[2].value, options[0].value]);
    await userEvent.keyboard('{End}');
    await expect(ctx.canvasElement.ownerDocument.activeElement, 'End moves to the last item').toBe(items[items.length - 1]);

    // Tap updates checked state and thumb; a report-only control leaves both stale.
    await expect(items.filter((el) => el.getAttribute('aria-checked') === 'true').length, 'the keyboard path left one checked item').toBe(1);
    const tapped = items.filter((el) => el.getAttribute('aria-checked') !== 'true')[0];
    const wasChecked = checkedOf(ctx)!;
    const valueOfTapped = options[items.indexOf(tapped)].value;
    calls.length = 0;
    await userEvent.click(tapped);
    await expect(calls, 'the tap emits the tapped option value').toEqual([valueOfTapped]);
    await expect(tapped.getAttribute('aria-checked'), 'the tapped item is the checked one').toBe('true');
    await expect(wasChecked.getAttribute('aria-checked'), 'the item that was checked gives it up').toBe('false');
    await expect(items.filter((el) => el.getAttribute('aria-checked') === 'true').length, 'single-select: exactly one item stays checked').toBe(1);
    await waitFor(() => anchored(thumbOf(ctx)!.getBoundingClientRect().left, tapped.getBoundingClientRect().left, 1, { ...ctx, label: 'the thumb against the tapped item' }));
  },

  /** Selected: the item the value names carries aria-checked and the selected state. */
  Selected: async (ctx) => {
    const options = (ctx.args?.options ?? []) as Array<{ value: string; label: string }>;
    const wanted = options.find((o) => o.value === ctx.args?.value)!;
    const checked = checkedOf(ctx);
    await expect(checked, 'the value names an option').not.toBeNull();
    await expect(checked!.textContent, 'the checked item is the value').toBe(wanted.label);
    await expect(checked!.getAttribute('data-state'), 'the selected state is on the item').toContain('selected');
    await expect(itemsOf(ctx).filter((el) => el.getAttribute('data-state')?.includes('selected')).length, 'only one item is selected').toBe(1);
    // The thumb tracks it: thumb and selected item boxes must agree.
    await agree(ctx, () => thumbOf(ctx)!, () => checked!, 1, 'the thumb start against the selected item');
    await motionSettled(ctx);
    await waitFor(() =>
      anchored(thumbOf(ctx)!.getBoundingClientRect().width, checked!.getBoundingClientRect().width, 1, {
        ...ctx,
        label: 'the thumb width against the selected item',
      }),
    );
  },

  /** Disabled: no item is focusable and no change fires. */
  Disabled: async (ctx) => {
    await expect(rootOf(ctx)!.getAttribute('data-state'), 'the disabled state is on the root').toContain('disabled');
    const items = itemsOf(ctx);
    await expect(items.every((el) => el.disabled), 'no item is focusable while the control is disabled').toBe(true);
    calls.length = 0;
    items[1].click();
    await expect(calls, 'a disabled control emits no change').toEqual([]);
  },

  /** Pressed: the pointer-held state on the item, which no arg can express. */
  Active: async (ctx) => {
    await userEvent.pointer([{ target: checkedOf(ctx)!, keys: '[MouseLeft>]' }]);
    await expect(checkedOf(ctx)!.getAttribute('data-state'), 'a held pointer puts the item in its pressed state').toContain('active');
  },

  /** Geometry: the thumb sits exactly on the item it tracks, and every label is whole. */
  Geometry: async (ctx) => {
    const thumb = () => thumbOf(ctx)!;
    const item = () => checkedOf(ctx)!;
    await agree(ctx, thumb, item, 1, 'the thumb start against the selected item');
    await motionSettled(ctx);
    await waitFor(() =>
      anchored(thumb().getBoundingClientRect().width, item().getBoundingClientRect().width, 1, {
        ...ctx,
        label: 'the thumb width against the selected item',
      }),
    );
    await waitFor(() =>
      anchored(thumb().getBoundingClientRect().height, item().getBoundingClientRect().height, 1, {
        ...ctx,
        label: 'the thumb height against the selected item',
      }),
    );
    const view = ctx.canvasElement.ownerDocument.defaultView!;
    for (const [i, el] of itemsOf(ctx).entries()) {
      const label = el.querySelector('span') as HTMLElement;
      await expect(view.getComputedStyle(label).textOverflow, `item ${i} never ellipsises`).not.toBe('ellipsis');
      const whole = label.scrollWidth - label.clientWidth <= 1;
      await expect(whole, `item ${i} is whole: never clipped by its own box`).toBe(true);
    }
  },
};
