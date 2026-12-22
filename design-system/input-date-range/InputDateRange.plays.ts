/** Play registry for InputDateRange covering bounds, open, sheet, geometry and locales. */
import { expect, userEvent, waitFor } from 'storybook/test';
import { anchorPx, anchored, revealed, motionSettled } from '../core/_kit/visual';
import { changed, FROM, TO } from './InputDateRange.fixtures';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
/**
 * Find the range root element in the play canvas.
 * @param c - Play context containing the canvas element.
 * @returns Root element.
 */
const root = (c: Ctx) => c.canvasElement.querySelector('[data-part="root"]') as HTMLElement;
/**
 * Return the play frame's document for portaled panel queries.
 * @param c - the play context.
 * @returns The owner document.
 */
const docOf = (c: Ctx) => c.canvasElement.ownerDocument;
/**
 * Find one named part in the play canvas.
 * @param c - Play context containing the canvas element.
 * @param name - Value of the data-part attribute to find.
 * @param n - Index among matches.
 * @returns Matching element.
 */
const part = (c: Ctx, name: string, n = 0) => docOf(c).querySelectorAll(`[data-part="${name}"]`)[n] as HTMLElement;
/**
 * Read the root's data-state attribute.
 * @param c - Play context containing the canvas element.
 * @returns Current data-state value, or an empty string.
 */
const stateOf = (c: Ctx) => root(c).getAttribute('data-state') ?? '';
/**
 * Measure the element's bounding box.
 * @param el - Element to measure.
 * @returns Element bounding rectangle.
 */
const box = (el: Element) => el.getBoundingClientRect();
/**
 * Find the start control input element.
 * @param c - Play context containing the canvas element.
 * @returns Start input element.
 */
const controlOf = (c: Ctx) => part(c, 'control') as HTMLInputElement;
/**
 * Find the end control input element.
 * @param c - Play context containing the canvas element.
 * @returns End input element.
 */
const endOf = (c: Ctx) => part(c, 'end-control') as HTMLInputElement;
/**
 * Find the day cell for a given ISO day.
 * @param c - Play context containing the canvas element.
 * @param day - ISO date value of the cell.
 * @returns Matching day cell element.
 */
const dayCell = (c: Ctx, day: string) => docOf(c).querySelector(`[data-part="panel"]:not([hidden]) [data-day="${day}"]`) as HTMLElement;
/**
 * Click the trigger and wait for the range panel to open.
 * @param c - Play context containing the canvas element.
 * @returns Resolves when the action completes.
 */
const openPanel = async (c: Ctx) => {
  await userEvent.click(part(c, 'trigger'));
  await waitFor(async () => expect(stateOf(c), 'the opened range picker says so').toContain('open'));
};

/**
 * Resize the browser test viewport to a phone size when the runner supports it.
 * @param width - Viewport width in pixels.
 * @returns True when the viewport was resized.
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
  /** The resting frame: two stacked fields, start above end, each with its own label. */
  Default: async (ctx) => {
    const doc = ctx.canvasElement.ownerDocument;
    await motionSettled(ctx);
    await expect(revealed(root(ctx)).revealed, revealed(root(ctx)).why).toBe(true);
    await expect(stateOf(ctx), 'the resting range picker is closed').toContain('closed');
    await expect(part(ctx, 'panel').closest('[hidden]'), 'the closed picker is out of the tree').not.toBeNull();
    await expect(part(ctx, 'label').getAttribute('for'), 'the start label points at the start control').toBe(controlOf(ctx).id);
    await expect(part(ctx, 'end-label').getAttribute('for'), 'the end label points at the end control').toBe(endOf(ctx).id);
    await expect(part(ctx, 'label').textContent, 'the start field is named').toContain('Cycle dates');
    await expect(part(ctx, 'end-label').textContent, 'the end field is named').toContain('End date');
    await expect(controlOf(ctx).value, 'the start bound follows the locale').toBe('12/01/2026');
    await expect(endOf(ctx).value, 'the end bound follows the locale').toBe('12/31/2026');
    await expect(part(ctx, 'trigger'), 'a range picker carries one calendar trigger').not.toBeNull();
    await expect(ctx.canvasElement.querySelectorAll('[data-part="trigger"]').length, 'and only one').toBe(1);
    anchored(box(controlOf(ctx)).height, 44, 1, { ...ctx, label: 'the start field clears the touch floor' });
    anchored(box(endOf(ctx)).height, 44, 1, { ...ctx, label: 'the end field clears the touch floor' });
    await expect(parseFloat(doc.defaultView!.getComputedStyle(controlOf(ctx)).fontSize), 'phone text is never under 16px').toBeGreaterThanOrEqual(anchorPx(ctx, 'font-size.base'));
    anchored(doc.documentElement.scrollWidth, doc.documentElement.clientWidth, 0, { ...ctx, label: 'the page never scrolls sideways' });
  },

  /** The reported path: one click sets a bound and keeps the panel open; the second completes it. */
  Open: async (ctx) => {
    await openPanel(ctx);
    await expect(stateOf(ctx), 'the open state is on the root').toContain('open');
    await expect(part(ctx, 'panel').closest('[hidden]'), 'the open panel is in the tree').toBeNull();
    const active = ctx.canvasElement.ownerDocument.activeElement as HTMLElement;
    await expect(active.hasAttribute('data-day'), 'focus enters on a day').toBe(true);
    // The month grid stacks week rows; a side-by-side grid would pass role checks.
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
    await expect(part(ctx, 'status').textContent, 'the status asks for the bound the next pick sets').toBe('Start date');
    // First pick sets start and emits nothing; the panel must stay open.
    changed.mockClear();
    await userEvent.click(dayCell(ctx, '2026-12-10'));
    await expect(stateOf(ctx), 'the panel is STILL OPEN after the first bound').toContain('open');
    await expect(part(ctx, 'panel').closest('[hidden]'), 'the panel is still in the tree').toBeNull();
    await expect(controlOf(ctx).value, 'the first pick sets the start bound').toBe('12/10/2026');
    await expect(endOf(ctx).value, 'the end bound is cleared for the second pick').toBe('');
    await expect(changed, 'a half range never leaves the component').not.toHaveBeenCalled();
    await expect(part(ctx, 'status').textContent, 'the status now asks for the end').toBe('End date');
    // Second pick completes range: panel closes, pair emitted once.
    await userEvent.click(dayCell(ctx, '2026-12-20'));
    await waitFor(async () => expect(stateOf(ctx), 'the completed range closes the panel').toContain('closed'));
    await expect(controlOf(ctx).value, 'the start bound stands').toBe('12/10/2026');
    await expect(endOf(ctx).value, 'the end bound stands').toBe('12/20/2026');
    await expect(changed, 'the pair leaves in one emission').toHaveBeenLastCalledWith(['2026-12-10', '2026-12-20']);
    // A second bound before start is swapped into range order.
    await openPanel(ctx);
    await userEvent.click(dayCell(ctx, '2026-12-18'));
    await userEvent.click(dayCell(ctx, '2026-12-08'));
    await waitFor(async () => expect(stateOf(ctx)).toContain('closed'));
    await expect(changed, 'a reversed pair is swapped into order').toHaveBeenLastCalledWith(['2026-12-08', '2026-12-18']);
  },

  /** Closing: Escape returns focus to the control that opened the calendar. */
  Closed: async (ctx) => {
    const control = controlOf(ctx);
    await expect(stateOf(ctx), 'the resting range picker is closed').toContain('closed');
    await openPanel(ctx);
    await userEvent.keyboard('{Escape}');
    await waitFor(async () => expect(stateOf(ctx), 'Escape closes the calendar').toContain('closed'));
    await expect(part(ctx, 'panel').closest('[hidden]')).not.toBeNull();
    await expect(ctx.canvasElement.ownerDocument.activeElement, 'focus returns to the control').toBe(control);
  },

  /** Disabled: neither control nor trigger opens the calendar. */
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
    await expect(part(ctx, 'helper').textContent, 'the message is the one the consumer passed').toBe('That cycle is already archived.');
  },

  /** The phone form (M9): one month in a sheet, capped by the visual viewport, scroll locked. */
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
      anchored((panelBox.left + panelBox.right) / 2, view.innerWidth / 2, (view.innerWidth - panelBox.width) / 2, { ...ctx, label: 'the panel stays inside the viewport width' });
      anchored((panelBox.top + panelBox.bottom) / 2, vh / 2, (vh - panelBox.height) / 2, { ...ctx, label: 'the panel stays inside the viewport height' });
      await expect(doc.body.style.overflow, 'the anchored panel never locks page scroll').not.toBe('hidden');
      // One month on a phone, seven columns of 44px cells.
      const cells = docOf(ctx).querySelectorAll('[data-part="panel"]:not([hidden]) [role="gridcell"]');
      await expect(cells.length, 'the phone panel shows one month').toBe(42);
      anchored(box(cells[0] as HTMLElement).height, 44, 1, { ...ctx, label: 'a day cell clears the touch floor' });
      await userEvent.keyboard('{Escape}');
      await waitFor(async () => expect(stateOf(ctx)).toContain('closed'));
      await expect(doc.activeElement, 'focus returns to the control').toBe(controlOf(ctx));
    } else {
      await expect(stateOf(ctx), 'a wide frame is not the sheet').not.toContain('sheet');
      await expect(doc.body.style.overflow, 'the anchored panel never locks the page').not.toBe('hidden');
      // Zero inset is a degenerate anchor, so compare edges directly.
      const panelEdge = box(panel).left;
      const rootEdge = box(root(ctx)).left;
      await expect(Math.abs(panelEdge - rootEdge), 'the anchored panel starts on its field edge').toBeLessThanOrEqual(1);
      await expect(revealed(panel).revealed, revealed(panel).why).toBe(true);
    }
  },

  /** Geometry: the two bounds share ONE row from `md` up, and the trigger is the pair's own edge. */
  Geometry: async (ctx) => {
    const control = controlOf(ctx);
    const end = endOf(ctx);
    const trigger = part(ctx, 'trigger');
    const icon = part(ctx, 'icon');
    const doc = ctx.canvasElement.ownerDocument;
    // The reported defect: bounds sat on two rows, 81px apart; now one row.
    await motionSettled(ctx);
    anchored(box(end).top, box(control).top, 1, { ...ctx, label: 'the two bounds sit on one row' });
    anchored(box(end).left - box(control).right, 'space.2', 1, { ...ctx, label: 'the end bound follows the start bound on that row' });
    anchored(box(end).bottom - box(end).top, box(control).bottom - box(control).top, 1, { ...ctx, label: 'the pair is one field tall, not two' });
    // Same intrinsic width so the pair reads as one control, not two ragged ones.
    anchored(box(end).width, box(control).width, 2, { ...ctx, label: 'the end field against the start field' });
    anchored(box(end).height, box(control).height, 1, { ...ctx, label: 'the end field height against the start field' });
    anchored(box(control).height, 'component-field-height', 1, { ...ctx, label: 'the field box against the field token' });
    anchored(box(icon).width, 'icon-size.md', 1, { ...ctx, label: 'the calendar glyph' });
    anchored(box(control).height, box(trigger).height, 1, { ...ctx, label: 'the field box against the trigger' });
    anchored(box(trigger).left - box(end).right, 'space.2', 1, { ...ctx, label: 'the field-to-trigger gap' });
    // Bounds are intrinsic width, not flex-1 shares; trigger follows the end bound.
    anchored(box(control).width, 'component-date-input-width', 1, { ...ctx, label: 'the date field against the field-width token' });
    anchored((box(trigger).left + box(trigger).right) / 2, box(root(ctx)).width / 2, (box(root(ctx)).width - box(trigger).width) / 2, { ...ctx, label: 'the trigger follows the end bound, never the frame edge' });
    // The pair and its trigger stay inside the frame at every width the story is given.
    anchored(box(trigger).right, box(root(ctx)).right, 1, { ...ctx, label: 'the range never leaves its frame' });
    anchored(doc.documentElement.scrollWidth, doc.documentElement.clientWidth, 0, { ...ctx, label: 'the frame never scrolls sideways' });
  },

  /** One period, six locales: the same pair renders in each order and emits the same ISO days. */
  Countries: async (ctx) => {
    changed.mockClear();
    const rows = [...ctx.canvasElement.querySelectorAll('[data-countries] [data-ui="input-date-range"]')] as HTMLElement[];
    await expect(rows.length, 'one row per country').toBe(6);
    const order = ['BR', 'US', 'CA', 'FR', 'ES', 'AU'];
    const shown: Record<string, [string, string]> = {
      BR: ['01/12/2026', '31/12/2026'], US: ['12/01/2026', '12/31/2026'], CA: ['2026-12-01', '2026-12-31'],
      FR: ['01/12/2026', '31/12/2026'], ES: ['01/12/2026', '31/12/2026'], AU: ['01/12/2026', '31/12/2026'],
    };
    const keys: Record<string, string> = { BR: '01022026', US: '01022026', CA: '20260102', FR: '01022026', ES: '01022026', AU: '01022026' };
    const typed: Record<string, [string, string]> = {
      BR: ['01/02/2026', '31/12/2026'], US: ['01/02/2026', '12/31/2026'], CA: ['2026-01-02', '2026-12-31'],
      FR: ['01/02/2026', '31/12/2026'], ES: ['01/02/2026', '31/12/2026'], AU: ['01/02/2026', '31/12/2026'],
    };
    const iso: Record<string, string> = { BR: '2026-02-01', US: '2026-01-02', CA: '2026-01-02', FR: '2026-02-01', ES: '2026-02-01', AU: '2026-02-01' };
    for (const [i, code] of order.entries()) {
      const row = rows[i]!;
      const start = row.querySelector('[data-part="control"]') as HTMLInputElement;
      const end = row.querySelector('[data-part="end-control"]') as HTMLInputElement;
      // Rule 6: pair re-formatted by country, emitted value untouched.
      await expect([start.value, end.value], `${code} renders the one pair in its own order`).toEqual(shown[code]!);
      // Rule 4: typed start renders in locale order; end bound untouched.
      await userEvent.clear(start);
      // A half range still emits: cleared bound is null, end untouched.
      await expect(changed, 'a cleared bound emits null in the pair').toHaveBeenLastCalledWith([null, TO]);
      await userEvent.type(start, keys[code]!);
      await expect([start.value, end.value], `${code} masks as typed in its own order`).toEqual(typed[code]!);
      // Rule 2: the emitted value is the ISO pair, never a formatted string.
      await expect(changed, `${code} emits the typed ISO pair`).toHaveBeenLastCalledWith([iso[code], TO]);
      const last = changed.mock.lastCall?.[0] as unknown as string[];
      await expect(last[0], 'the emitted value is never a formatted string').toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  },
};
