/**
 * Geometry is a BAND around a declared reference, never a one-sided compare.
 */
import { expect, userEvent, waitFor } from 'storybook/test';
import { anchored, revealed, motionSettled } from '../core/_kit/visual';
import { changed } from './InputDatetimeRange.fixtures';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
/**
 * Returns the story's root element.
 *
 * @param c - The play context.
 * @returns The root element.
 */
const root = (c: Ctx) => c.canvasElement.querySelector('[data-part="root"]') as HTMLElement;
/**
 * Return the play frame's document for portaled panel queries.
 *
 * @param c - The play context.
 * @returns The owner document.
 */
const docOf = (c: Ctx) => c.canvasElement.ownerDocument;
/**
 * Returns the nth element of a part name.
 *
 * @param c - The play context.
 * @param name - The part name.
 * @param n - The index among matching elements.
 * @returns The matching element.
 */
const part = (c: Ctx, name: string, n = 0) => docOf(c).querySelectorAll(`[data-part="${name}"]`)[n] as HTMLElement;
/**
 * Returns the root's data-state attribute.
 *
 * @param c - The play context.
 * @returns The state attribute value, or an empty string.
 */
const stateOf = (c: Ctx) => root(c).getAttribute('data-state') ?? '';
/**
 * Returns an element's bounding box.
 *
 * @param el - The element to measure.
 * @returns The element's bounding client rect.
 */
const box = (el: Element) => el.getBoundingClientRect();
/**
 * Returns the start control input.
 *
 * @param c - The play context.
 * @returns The start control input element.
 */
const controlOf = (c: Ctx) => part(c, 'control') as HTMLInputElement;
/**
 * Returns the end control input.
 *
 * @param c - The play context.
 * @returns The end control input element.
 */
const endOf = (c: Ctx) => part(c, 'end-control') as HTMLInputElement;
/**
 * Returns the calendar cell for an ISO day.
 *
 * @param c - The play context.
 * @param day - The ISO day string.
 * @returns The day cell element.
 */
const dayCell = (c: Ctx, day: string) => docOf(c).querySelector(`[data-part="panel"]:not([hidden]) [data-day="${day}"]`) as HTMLElement;
/**
 * Returns the time fields inside the open panel.
 *
 * @param c - The play context.
 * @returns The time inputs in document order.
 */
const timeFields = (c: Ctx) => [...part(c, 'panel').querySelectorAll('input[aria-label]')] as HTMLInputElement[];
/**
 * Opens the picker panel and waits until the root reports open.
 *
 * @param c - The play context.
 * @returns A promise that resolves once the panel is open.
 */
const openPanel = async (c: Ctx) => {
  await userEvent.click(part(c, 'trigger'));
  await waitFor(async () => expect(stateOf(c), 'the opened picker says so').toContain('open'));
};

/**
 * Switches the browser runner to a phone viewport when supported.
 *
 * @param width - The viewport width in px.
 * @returns True when the viewport change succeeded.
 */
async function toPhone(width = 320): Promise<boolean> {
  if (!(globalThis as { __vitest_browser__?: unknown }).__vitest_browser__) return false;
  for (const spec of ['vitest/browser', '@vitest/browser/context']) {
    try {
      const mod = (await import(/* @vite-ignore */ spec)) as unknown as { page?: { viewport(w: number, h: number): Promise<void> } };
      if (!mod.page?.viewport) continue;
      await mod.page.viewport(width, 568);
      if (window.innerWidth <= 640) return true;
      break;
    } catch { /* the runner carries no viewport API */ }
  }
  try {
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: width });
    Object.defineProperty(window, 'innerHeight', { configurable: true, value: 568 });
    window.dispatchEvent(new Event('resize'));
    window.visualViewport?.dispatchEvent(new Event('resize'));
    return true;
  } catch {
    return false;
  }
}

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  /** The resting frame: two stacked datetime fields, a trigger each, and Done/Cancel in the panel. */
  Default: async (ctx) => {
    const doc = ctx.canvasElement.ownerDocument;
    await motionSettled(ctx);
    await expect(revealed(root(ctx)).revealed, revealed(root(ctx)).why).toBe(true);
    await expect(stateOf(ctx), 'the resting picker is closed').toContain('closed');
    await expect(part(ctx, 'panel').closest('[hidden]'), 'the closed picker is out of the tree').not.toBeNull();
    await expect(part(ctx, 'label').getAttribute('for'), 'the start label points at the start control').toBe(controlOf(ctx).id);
    await expect(part(ctx, 'end-label').getAttribute('for'), 'the end label points at the end control').toBe(endOf(ctx).id);
    // The whole value, date and time, one line per field.
    await expect(controlOf(ctx).value, 'the start field holds date and time').toBe('12/01/2026 09:00');
    await expect(endOf(ctx).value, 'the end field holds date and time').toBe('12/31/2026 17:00');
    // A datetime range carries a trigger per bound, and both actions in every frame.
    await expect(ctx.canvasElement.querySelectorAll('[data-part="trigger"]').length, 'one trigger per bound').toBe(2);
    await expect(part(ctx, 'apply', 0), 'the apply action is in every frame').not.toBeNull();
    await expect(part(ctx, 'cancel', 0), 'the cancel action is in every frame').not.toBeNull();
    anchored(box(controlOf(ctx)).height, 44, 1, { ...ctx, label: 'the start field clears the touch floor' });
    anchored(box(part(ctx, 'trigger', 1)).width, 44, 1, { ...ctx, label: 'the second trigger is a 44x44 target' });
    anchored(doc.documentElement.scrollWidth, doc.documentElement.clientWidth, 1, { ...ctx, label: 'the page never scrolls sideways' });
  },

  /** The reported path: both picks keep the panel open, and only `apply` commits the pair. */
  Open: async (ctx) => {
    await openPanel(ctx);
    await expect(stateOf(ctx), 'the open state is on the root').toContain('open');
    await expect(part(ctx, 'panel').closest('[hidden]'), 'the open panel is in the tree').toBeNull();
    const active = ctx.canvasElement.ownerDocument.activeElement as HTMLElement;
    await expect(active.hasAttribute('data-day'), 'focus enters on a day').toBe(true);
    // The month grid stacks week rows; side-by-side rows would squeeze days to slivers.
    const grid = part(ctx, 'panel').querySelector('[role="grid"]') as HTMLElement;
    const week = part(ctx, 'panel').querySelectorAll('[role="row"]')[1] as HTMLElement;
    const cells = [...part(ctx, 'panel').querySelectorAll('[role="gridcell"]')] as HTMLElement[];
    await expect(cells.length, 'the calendar is 6 weeks of 7 days').toBe(42);
    await expect(new Set(cells.map((c) => c.getAttribute('data-day'))).size, 'every cell is a day of its own').toBe(42);
    await motionSettled(ctx);
    anchored(box(week).width / box(grid).width, 1, 1 - 0.9, { ...ctx, label: 'a week row spans the whole month grid' });
    anchored(box(cells[0]).width, box(week).width / 7, 1, { ...ctx, label: 'a day cell takes a seventh of its row' });
    anchored(box(cells[0]).height, 44, 1, { ...ctx, label: 'a day cell clears the touch floor' });
    // The month the caption names is real: its days run 1..n with no gap and no repeat.
    const month = grid.getAttribute('aria-label');
    const days = cells
      .filter((c) => new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${c.getAttribute('data-day')}T00:00:00Z`)) === month)
      .map((c) => Number((c.getAttribute('data-day') as string).slice(8, 10)))
      .sort((a, b) => a - b);
    await expect([28, 29, 30, 31], 'the month carries a whole month of days').toContain(days.length);
    await expect(days[0], 'the month starts on its first day').toBe(1);
    await expect(days[days.length - 1], 'and carries every day up to its last').toBe(days.length);
    await expect(part(ctx, 'status').textContent, 'the status asks for the start').toBe('Start date');
    changed.mockClear();
    // First pick sets the start and the panel stays open, the intermediate state.
    await userEvent.click(dayCell(ctx, '2026-12-10'));
    await expect(stateOf(ctx), 'the panel is STILL OPEN after the first bound').toContain('open');
    await expect(controlOf(ctx).value, 'the first pick sets the start bound').toBe('12/10/2026 09:00');
    await expect(part(ctx, 'status').textContent, 'the status now asks for the end').toBe('End date');
    await expect(changed, 'half a window never leaves the component').not.toHaveBeenCalled();
    // Second pick sets the end; the panel still stays open for the times.
    await userEvent.click(dayCell(ctx, '2026-12-20'));
    await expect(stateOf(ctx), 'the panel is STILL OPEN after the second bound').toContain('open');
    await expect(endOf(ctx).value, 'the second pick sets the end bound').toBe('12/20/2026 17:00');
    await expect(changed, 'nothing leaves until Done is activated').not.toHaveBeenCalled();
    // The window's own times are set on the same picker, one 44px field per bound.
    const times = timeFields(ctx);
    await expect(times.length, 'a time field per bound').toBe(2);
    await expect(times[0]!.getAttribute('aria-label'), 'the start time field is named for its bound').toBe('Time for Start date');
    anchored(box(times[0]!).height, 44, 1, { ...ctx, label: 'the time field is a 44px target' });
    await userEvent.clear(times[0]!);
    await userEvent.type(times[0]!, '0800');
    await expect(times[0]!.value, 'the typed time masks as HH:MM').toBe('08:00');
    // Only now does the pair leave, and the panel closes with it.
    await userEvent.click(part(ctx, 'apply'));
    await waitFor(async () => expect(stateOf(ctx), 'apply closes the panel').toContain('closed'));
    await expect(controlOf(ctx).value, 'the start bound carries the typed time').toBe('12/10/2026 08:00');
    await expect(endOf(ctx).value, 'the end bound stands').toBe('12/20/2026 17:00');
    await expect(changed, 'the pair leaves in one emission, ISO 8601 with an offset').toHaveBeenLastCalledWith([
      expect.stringMatching(/^2026-12-10T08:00/),
      expect.stringMatching(/^2026-12-20T17:00/),
    ]);
  },

  /** Closing: Cancel restores the value held when the panel opened, and closes it. */
  Closed: async (ctx) => {
    const control = controlOf(ctx);
    await expect(stateOf(ctx), 'the resting picker is closed').toContain('closed');
    await openPanel(ctx);
    changed.mockClear();
    await userEvent.click(dayCell(ctx, '2026-12-10'));
    await expect(controlOf(ctx).value, 'the draft takes the pick').toBe('12/10/2026 09:00');
    await userEvent.click(part(ctx, 'cancel'));
    await waitFor(async () => expect(stateOf(ctx), 'Cancel closes the panel').toContain('closed'));
    await expect(changed, 'a cancelled draft never leaves the component').not.toHaveBeenCalled();
    await expect(controlOf(ctx).value, 'Cancel restores the value the panel opened with').toBe('12/01/2026 09:00');
    await expect(endOf(ctx).value, 'both bounds are restored').toBe('12/31/2026 17:00');
    await expect(ctx.canvasElement.ownerDocument.activeElement, 'focus returns to the control').toBe(control);
  },

  /** Disabled: neither field nor trigger opens the picker. */
  Disabled: async (ctx) => {
    await expect(stateOf(ctx), 'the disabled state is on the root').toContain('disabled');
    await expect(controlOf(ctx).disabled, 'the start control is not focusable').toBe(true);
    await expect(endOf(ctx).disabled, 'the end control is not focusable').toBe(true);
    const trigger = part(ctx, 'trigger') as HTMLButtonElement;
    await expect(trigger.disabled, 'the trigger is not focusable').toBe(true);
    await userEvent.click(trigger, { pointerEventsCheck: 0 });
    await expect(stateOf(ctx), 'a disabled picker never opens').toContain('closed');
  },

  /** A bound outside `min`/`max`: the red state, the message with both bounds, a blocked validity. */
  Invalid: async (ctx) => {
    const view = ctx.canvasElement.ownerDocument.defaultView!;
    await expect(stateOf(ctx), 'the invalid state is on the root').toContain('invalid');
    await expect(controlOf(ctx).getAttribute('aria-invalid'), 'an out-of-range bound is invalid').toBe('true');
    const helper = part(ctx, 'helper');
    await expect(helper.getAttribute('data-tone'), 'the message is in the error tone').toBe('error');
    await expect(helper.textContent, 'the message names both bounds in the display locale').toBe('Pick a date between 06/01/2026 and 12/31/2026');
    await expect(controlOf(ctx).checkValidity(), 'the invalid bound blocks submission').toBe(false);
    await motionSettled(ctx);
    await expect(view.getComputedStyle(controlOf(ctx)).borderTopColor, 'the border takes the error tone').toBe(view.getComputedStyle(helper).color);
  },

  /** A consumer's own message owns the helper line and the error state. */
  Error: async (ctx) => {
    await expect(stateOf(ctx), 'the error state is on the root').toContain('error');
    await expect(controlOf(ctx).getAttribute('aria-invalid'), 'an errored field is invalid').toBe('true');
    await expect(part(ctx, 'helper').textContent, 'the message is the one the consumer passed').toBe('That window overlaps another cycle.');
  },

  /** The phone form (M9): a full-height sheet with Done and Cancel pinned to its bottom edge. */
  Sheet: async (ctx) => {
    const doc = ctx.canvasElement.ownerDocument;
    const view = doc.defaultView!;
    const narrowed = await toPhone(320);
    const phone = narrowed && view.innerWidth <= 640;
    await openPanel(ctx);
    const panel = part(ctx, 'panel');
    await motionSettled(ctx);
    if (phone) {
      await expect(panel.parentElement, 'the phone panel portals to the body').toBe(doc.body);
      await expect(view.getComputedStyle(panel).position, 'the phone panel is fixed').toBe('fixed');
      const vh = view.visualViewport?.height ?? view.innerHeight;
      const panelBox = box(panel);
      anchored((panelBox.left + panelBox.right) / 2, view.innerWidth / 2, (view.innerWidth - panelBox.width) / 2, { ...ctx, label: 'the sheet stays inside the viewport width' });
      anchored((panelBox.top + panelBox.bottom) / 2, vh / 2, (vh - panelBox.height) / 2, { ...ctx, label: 'the sheet stays inside the viewport height' });
      await expect(doc.body.style.overflow, 'the anchored panel never locks page scroll').not.toBe('hidden');
      // Done and Cancel stay the last row and clear the touch floor.
      await expect(panel.lastElementChild?.textContent, 'the action row is the last thing in the panel').toContain('Done');
      for (const name of ['apply', 'cancel']) {
        const action = part(ctx, name);
        anchored(box(action).height, 44, 1, { ...ctx, label: `${name} is a 44px target` });
      }
      await userEvent.keyboard('{Escape}');
      await waitFor(async () => expect(stateOf(ctx)).toContain('closed'));
      await expect(doc.activeElement, 'focus returns to the control').toBe(controlOf(ctx));
    } else {
      await expect(stateOf(ctx), 'a wide frame is not the sheet').not.toContain('sheet');
      await expect(doc.body.style.overflow, 'the anchored panel never locks the page').not.toBe('hidden');
      // An inset of zero is refused by anchored, so compare the two edges directly.
      anchored(box(panel).left + 1, box(root(ctx)).left + 1, 1, { ...ctx, label: 'the anchored panel starts on its field edge' });
      await expect(revealed(panel).revealed, revealed(panel).why).toBe(true);
    }
  },

  /** Geometry: the two stacked fields are one column, each trigger on its own field's trailing edge. */
  Geometry: async (ctx) => {
    const control = controlOf(ctx);
    const end = endOf(ctx);
    const first = part(ctx, 'trigger', 0);
    const second = part(ctx, 'trigger', 1);
    const icon = part(ctx, 'icon', 0);
    await motionSettled(ctx);
    anchored(box(end).right, box(control).right, 1, { ...ctx, label: 'the end field against the start field' });
    anchored(box(end).left + 1, box(control).left + 1, 1, { ...ctx, label: 'the two fields share their start edge' });
    anchored(box(control).height, 'component-field-height', 1, { ...ctx, label: 'the field box against the field token' });
    anchored(box(end).height, box(control).height, 1, { ...ctx, label: 'the end field height against the start field' });
    anchored(box(second).width, box(first).width, 1, { ...ctx, label: 'the second trigger against the first' });
    anchored(box(second).height, box(first).height, 1, { ...ctx, label: 'the second trigger height against the first' });
    anchored(box(icon).width, 'icon-size.md', 1, { ...ctx, label: 'the calendar glyph' });
    anchored(box(first).left - box(control).right, 'space.2', 1, { ...ctx, label: 'the field-to-trigger gap' });
    anchored(box(second).left - box(end).right, 'space.2', 1, { ...ctx, label: 'the second field-to-trigger gap' });
    // Intrinsic-width bound: w-full made each datetime field 1356px and clipped.
    anchored(box(second).right - box(control).left, 'component-datetime-input-width', 1, { ...ctx, label: 'the bound — field, gap and trigger — against the field-width token' });
  },

  /** One window, six locales: the same pair renders in each order and emits the same ISO instants. */
  Countries: async (ctx) => {
    changed.mockClear();
    const rows = [...ctx.canvasElement.querySelectorAll('[data-countries] [data-ui="input-datetime-range"]')] as HTMLElement[];
    await expect(rows.length, 'one row per country').toBe(6);
    const order = ['BR', 'US', 'CA', 'FR', 'ES', 'AU'];
    const shown: Record<string, [string, string]> = {
      BR: ['01/12/2026 09:00', '31/12/2026 17:00'], US: ['12/01/2026 09:00', '12/31/2026 17:00'], CA: ['2026-12-01 09:00', '2026-12-31 17:00'],
      FR: ['01/12/2026 09:00', '31/12/2026 17:00'], ES: ['01/12/2026 09:00', '31/12/2026 17:00'], AU: ['01/12/2026 09:00', '31/12/2026 17:00'],
    };
    const keys: Record<string, string> = { BR: '01022026', US: '01022026', CA: '20260102', FR: '01022026', ES: '01022026', AU: '01022026' };
    const typed: Record<string, [string, string]> = {
      BR: ['01/02/2026 09:00', '31/12/2026 17:00'], US: ['01/02/2026 09:00', '12/31/2026 17:00'], CA: ['2026-01-02 09:00', '2026-12-31 17:00'],
      FR: ['01/02/2026 09:00', '31/12/2026 17:00'], ES: ['01/02/2026 09:00', '31/12/2026 17:00'], AU: ['01/02/2026 09:00', '31/12/2026 17:00'],
    };
    const iso: Record<string, string> = { BR: '2026-02-01T09:00', US: '2026-01-02T09:00', CA: '2026-01-02T09:00', FR: '2026-02-01T09:00', ES: '2026-02-01T09:00', AU: '2026-02-01T09:00' };
    for (const [i, code] of order.entries()) {
      const row = rows[i]!;
      const start = row.querySelector('[data-part="control"]') as HTMLInputElement;
      const end = row.querySelector('[data-part="end-control"]') as HTMLInputElement;
      // Rule 6: same window, reformatted by country, emitted value untouched.
      await expect([start.value, end.value], `${code} renders the one window in its own order`).toEqual(shown[code]!);
      // Rule 4: typing the start in this locale's order keeps the time.
      await userEvent.clear(start);
      // A half window still emits: cleared bound is null, end untouched.
      await expect(changed, 'a cleared bound emits null in the pair').toHaveBeenLastCalledWith([null, expect.stringMatching(/^2026-12-31T17:00/)]);
      await userEvent.type(start, keys[code]!);
      await expect([start.value, end.value], `${code} masks as typed and keeps the time`).toEqual(typed[code]!);
      // Rule 2: the emitted pair is ISO 8601 with an offset, never locale text.
      await expect(changed, `${code} emits the typed ISO pair`).toHaveBeenLastCalledWith([
        expect.stringMatching(new RegExp(`^${iso[code]}`)),
        expect.stringMatching(/^2026-12-31T17:00/),
      ]);
      const last = changed.mock.lastCall?.[0] as unknown as string[];
      await expect(last[0], 'the emitted value is never a formatted string').toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}[+-]\d{2}:\d{2}$/);
    }
  },
};
