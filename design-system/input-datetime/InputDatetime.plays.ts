/**
 * Play handlers for InputDatetime; geometry is a band around a declared reference, never a
 * one-sided compare.
 */
import { expect, userEvent, waitFor } from 'storybook/test';
import { anchorPx, anchored, revealed, motionSettled } from '../core/_kit/visual';
import { changed } from './InputDatetime.fixtures';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
/**
 * Query the root element inside the canvas.
 *
 * @param c - Story play context.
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
 * Query one named data-part element inside the canvas.
 *
 * @param c - Story play context.
 * @param name - Part name to query.
 * @param n - Index of the matching element.
 * @returns The matching element.
 */
const part = (c: Ctx, name: string, n = 0) => docOf(c).querySelectorAll(`[data-part="${name}"]`)[n] as HTMLElement;
/**
 * Read the root's data-state attribute.
 *
 * @param c - Story play context.
 * @returns The state string or an empty string.
 */
const stateOf = (c: Ctx) => root(c).getAttribute('data-state') ?? '';
/**
 * Return the bounding box of an element.
 *
 * @param el - Element to measure.
 * @returns The element's bounding rectangle.
 */
const box = (el: Element) => el.getBoundingClientRect();
/**
 * Query the control input element inside the canvas.
 *
 * @param c - Story play context.
 * @returns The control input element.
 */
const controlOf = (c: Ctx) => part(c, 'control') as HTMLInputElement;

/**
 * Narrow the browser viewport to a phone width when the runner allows it.
 *
 * @param width - Viewport width in pixels.
 * @returns True when a viewport was applied.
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
  /** The resting frame: one line holding the whole value, date AND time, beside its 44px trigger. */
  Default: async (ctx) => {
    const doc = ctx.canvasElement.ownerDocument;
    const control = controlOf(ctx);
    await motionSettled(ctx);
    await expect(revealed(root(ctx)).revealed, revealed(root(ctx)).why).toBe(true);
    await expect(stateOf(ctx), 'the resting picker is closed').toContain('closed');
    await expect(part(ctx, 'panel').closest('[hidden]'), 'the closed picker is out of the tree').not.toBeNull();
    await expect(part(ctx, 'label').getAttribute('for'), 'the label points at the control').toBe(control.id);
    // The whole value, date and time, on the one line the field owns.
    await expect(control.value, 'the field holds the date and the time').toBe('12/31/2026 14:30');
    await expect(control.getAttribute('placeholder'), 'the placeholder is the locale mask').toBe('MM/DD/YYYY');
    await expect(part(ctx, 'confirm'), 'the Done action is in every frame').not.toBeNull();
    anchored(box(control).height, 44, 1, { ...ctx, label: 'the control clears the touch floor' });
    anchored(box(part(ctx, 'trigger')).width, 44, 1, { ...ctx, label: 'the trigger is a 44x44 target' });
    await expect(parseFloat(doc.defaultView!.getComputedStyle(control).fontSize), 'phone text is never under 16px').toBeGreaterThanOrEqual(anchorPx(ctx, 'font-size.base'));
    anchored(doc.documentElement.scrollWidth, doc.documentElement.clientWidth, 0, { ...ctx, label: 'the page never scrolls sideways' });
  },

  /** Open: the calendar is entered on a day, the time field holds the value, and Done is armed. */
  Open: async (ctx) => {
    await userEvent.click(part(ctx, 'trigger'));
    await waitFor(async () => expect(stateOf(ctx), 'the opened picker says so').toContain('open'));
    await expect(part(ctx, 'panel').closest('[hidden]'), 'the opened panel is in the tree').toBeNull();
    const active = ctx.canvasElement.ownerDocument.activeElement as HTMLElement;
    await expect(active.hasAttribute('data-day'), 'focus enters on a day').toBe(true);
    // The month grid stacks week rows; a side-by-side grid passes role checks.
    const grid = part(ctx, 'panel').querySelector('[role="grid"]') as HTMLElement;
    const week = part(ctx, 'panel').querySelectorAll('[role="row"]')[1] as HTMLElement;
    const cells = [...part(ctx, 'panel').querySelectorAll('[role="gridcell"]')] as HTMLElement[];
    await expect(cells.length, 'the calendar is 6 weeks of 7 days').toBe(42);
    await expect(new Set(cells.map((c) => c.getAttribute('data-day'))).size, 'every cell is a day of its own').toBe(42);
    await motionSettled(ctx);
    anchored(box(week).width / box(grid).width, 1, 0.1, { ...ctx, label: 'a week row spans the whole month grid' });
    anchored(box(cells[0]).width, box(week).width / 7, 1, { ...ctx, label: 'a day cell takes a seventh of its row' });
    anchored(box(cells[0]).height, 44, 1, { ...ctx, label: 'a day cell clears the touch floor' });
    // The month the caption names is real: its days run 1..n with no gap and no repeat.
    const month = grid.getAttribute('aria-label');
    const days = cells
      .filter((c) => new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${c.getAttribute('data-day')}T00:00:00Z`)) === month)
      .map((c) => Number((c.getAttribute('data-day') as string).slice(8, 10)))
      .sort((a, b) => a - b);
    await expect(days.length, 'the month carries a whole month of days').toBe(31);
    await expect(days[0], 'the month starts on its first day').toBe(1);
    await expect(days[days.length - 1], 'and carries every day up to its last').toBe(days.length);
    // The time is on the same picker, starting from the field's value.
    const time = part(ctx, 'panel').querySelector('[data-part="time"]') as HTMLInputElement;
    await expect(time, 'the panel stacks a time field under the calendar').not.toBeNull();
    await expect(time.value, 'the time field holds the value being edited').toBe('14:30');
    anchored(box(time).height, 44, 1, { ...ctx, label: 'the time field is a 44px target' });
    // One ArrowRight advances the focused day by one; the cell stops the event.
    const doc0 = ctx.canvasElement.ownerDocument;
    const start = (doc0.activeElement as HTMLElement).getAttribute('data-day') as string;
    await userEvent.keyboard('{ArrowRight}');
    const next = (doc0.activeElement as HTMLElement).getAttribute('data-day') as string;
    const gap = Math.round((Date.parse(`${next}T00:00:00Z`) - Date.parse(`${start}T00:00:00Z`)) / 86_400_000);
    await expect(gap, 'one ArrowRight moves the focused day by exactly one').toBe(1);
  },

  /** Closing: Escape returns focus to the control and hides the calendar again. */
  Closed: async (ctx) => {
    const control = controlOf(ctx);
    await expect(stateOf(ctx), 'the resting picker is closed').toContain('closed');
    await userEvent.click(part(ctx, 'trigger'));
    await waitFor(async () => expect(stateOf(ctx)).toContain('open'));
    await userEvent.keyboard('{Escape}');
    await waitFor(async () => expect(stateOf(ctx), 'Escape closes the picker').toContain('closed'));
    await expect(ctx.canvasElement.ownerDocument.activeElement, 'focus returns to the control').toBe(control);
  },

  /** Disabled: neither the control nor the trigger opens the picker. */
  Disabled: async (ctx) => {
    await expect(stateOf(ctx), 'the disabled state is on the root').toContain('disabled');
    await expect(controlOf(ctx).disabled, 'the control is not focusable').toBe(true);
    const trigger = part(ctx, 'trigger') as HTMLButtonElement;
    await expect(trigger.disabled, 'the trigger is not focusable').toBe(true);
    await userEvent.click(trigger, { pointerEventsCheck: 0 });
    await expect(stateOf(ctx), 'a disabled picker never opens').toContain('closed');
    await expect(part(ctx, 'panel').closest('[hidden]')).not.toBeNull();
  },

  /** A value before `min`: the red state, the message with both bounds, and a blocked native validity. */
  Invalid: async (ctx) => {
    const view = ctx.canvasElement.ownerDocument.defaultView!;
    const control = controlOf(ctx);
    await expect(stateOf(ctx), 'the invalid state is on the root').toContain('invalid');
    await expect(control.getAttribute('aria-invalid'), 'an out-of-range instant is invalid').toBe('true');
    const helper = part(ctx, 'helper');
    await expect(helper.getAttribute('data-tone'), 'the message is in the error tone').toBe('error');
    await expect(helper.textContent, 'the message names both bounds in the display locale').toBe('Pick a date between 06/01/2026 and 12/31/2026');
    await expect(control.checkValidity(), 'the invalid field blocks submission').toBe(false);
    // The error border and the error message read the one token.
    await motionSettled(ctx);
    await expect(view.getComputedStyle(control).borderTopColor, 'the border takes the error tone').toBe(view.getComputedStyle(helper).color);
  },

  /** A consumer's own message owns the helper line and the error state. */
  Error: async (ctx) => {
    await expect(stateOf(ctx), 'the error state is on the root').toContain('error');
    await expect(controlOf(ctx).getAttribute('aria-invalid'), 'an errored field is invalid').toBe('true');
    await expect(part(ctx, 'helper').textContent, 'the message is the one the consumer passed').toBe('That time slot is already booked.');
  },

  /** The phone form (M9): one sheet, capped by the visual viewport, with Done pinned above the safe area. */
  Sheet: async (ctx) => {
    const doc = ctx.canvasElement.ownerDocument;
    const view = doc.defaultView!;
    const narrowed = await toPhone(320);
    const phone = narrowed && view.innerWidth <= 640;
    await userEvent.click(part(ctx, 'trigger'));
    await waitFor(async () => expect(stateOf(ctx), 'the opened picker says so').toContain('open'));
    const panel = part(ctx, 'panel');
    await motionSettled(ctx);
    if (phone) {
      await expect(panel.parentElement, 'the phone panel portals to the body').toBe(doc.body);
      await expect(view.getComputedStyle(panel).position, 'the phone panel is fixed').toBe('fixed');
      const panelBox = box(panel);
      const viewportHeight = view.visualViewport?.height ?? view.innerHeight;
      anchored((panelBox.left + panelBox.right) / 2, view.innerWidth / 2, (view.innerWidth - panelBox.width) / 2, { ...ctx, label: 'the panel sits inside the viewport, horizontally' });
      anchored((panelBox.top + panelBox.bottom) / 2, viewportHeight / 2, (viewportHeight - panelBox.height) / 2, { ...ctx, label: 'the panel sits inside the viewport, vertically' });
      await expect(doc.body.style.overflow, 'the anchored panel never locks page scroll').not.toBe('hidden');
      // Done stays the last thing in the panel and clears the touch floor.
      const confirm = part(ctx, 'confirm');
      await expect(panel.lastElementChild?.contains(confirm), 'Done is the last thing in the panel').toBe(true);
      anchored(box(confirm).height, 44, 1, { ...ctx, label: 'Done is a 44px target' });
      await userEvent.keyboard('{Escape}');
      await waitFor(async () => expect(stateOf(ctx)).toContain('closed'));
      await expect(doc.activeElement, 'focus returns to the control').toBe(controlOf(ctx));
    } else {
      await expect(stateOf(ctx), 'a wide frame is not the sheet').not.toContain('sheet');
      await expect(doc.body.style.overflow, 'the anchored panel never locks the page').not.toBe('hidden');
      // Zero inset is a degenerate anchored reference, so compare both edges directly.
      anchored(box(panel).left + 1, box(root(ctx)).left + 1, 1, { ...ctx, label: 'the anchored panel starts on its field edge' });
      anchored(box(panel).width, box(root(ctx)).width, 1, { ...ctx, label: 'the anchored panel has a real width' });
    }
  },

  /** Geometry: the glyph, the field box, the trigger and the label are the pairs that must agree. */
  Geometry: async (ctx) => {
    const icon = part(ctx, 'icon');
    const trigger = part(ctx, 'trigger');
    const control = controlOf(ctx);
    const label = part(ctx, 'label');
    await motionSettled(ctx);
    anchored(box(icon).width, 'icon-size.md', 1, { ...ctx, label: 'the calendar glyph' });
    anchored(box(icon).width, (box(trigger).width + 1) / 2, (box(trigger).width + 1) / 2, { ...ctx, label: 'the glyph fits its slot' });
    anchored(box(control).height, box(trigger).height, 1, { ...ctx, label: 'the field box against the trigger' });
    anchored(box(control).height, 'component-field-height', 1, { ...ctx, label: 'the field box against the field token' });
    anchored(box(trigger).left - box(control).right, 'space.2', 1, { ...ctx, label: 'the field-to-trigger gap' });
    anchored(box(label).left + 1, box(control).left + 1, 1, { ...ctx, label: 'the label starts on the control edge' });
    anchored(box(trigger).right, box(root(ctx)).right, 1, { ...ctx, label: 'the trigger against the root edge' });
  },

  /** One instant, six locales: the same value renders in each order and emits the same ISO 8601 value. */
  Countries: async (ctx) => {
    changed.mockClear();
    const rows = [...ctx.canvasElement.querySelectorAll('[data-countries] [data-ui="input-datetime"]')] as HTMLElement[];
    await expect(rows.length, 'one row per country').toBe(6);
    const order = ['BR', 'US', 'CA', 'FR', 'ES', 'AU'];
    const shown: Record<string, string> = { BR: '31/12/2026 14:30', US: '12/31/2026 14:30', CA: '2026-12-31 14:30', FR: '31/12/2026 14:30', ES: '31/12/2026 14:30', AU: '31/12/2026 14:30' };
    const keys: Record<string, string> = { BR: '01022026', US: '01022026', CA: '20260102', FR: '01022026', ES: '01022026', AU: '01022026' };
    const typed: Record<string, string> = { BR: '01/02/2026 14:30', US: '01/02/2026 14:30', CA: '2026-01-02 14:30', FR: '01/02/2026 14:30', ES: '01/02/2026 14:30', AU: '01/02/2026 14:30' };
    const iso: Record<string, RegExp> = { BR: /^2026-02-01T14:30/, US: /^2026-01-02T14:30/, CA: /^2026-01-02T14:30/, FR: /^2026-02-01T14:30/, ES: /^2026-02-01T14:30/, AU: /^2026-02-01T14:30/ };
    for (const [i, code] of order.entries()) {
      const input = rows[i]!.querySelector('[data-part="control"]') as HTMLInputElement;
      // Rule 6: the same instant, re-formatted by country, emitted value untouched.
      await expect(input.value, `${code} renders the one instant in its own order`).toBe(shown[code]);
      // Rule 4: typing the date in this locale's order renders in that order.
      await userEvent.clear(input);
      await expect(changed, 'an incomplete value emits null').toHaveBeenLastCalledWith(null);
      await userEvent.type(input, keys[code]!);
      await expect(input.value, `${code} masks as typed and keeps the time`).toBe(typed[code]);
      // Rule 2: the value leaves as ISO 8601 with offset, never localized.
      await expect(changed, `${code} emits the typed ISO instant`).toHaveBeenLastCalledWith(expect.stringMatching(iso[code]!));
      await expect(String(changed.mock.lastCall?.[0]), 'the emitted value is never a formatted string').toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}[+-]\d{2}:\d{2}$/);
    }
  },
};
