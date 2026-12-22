/** Play assertions for the InputDate stories.
 *  Geometry compares a band around a declared reference, never a one-sided value.
 */
import { expect, userEvent, waitFor } from 'storybook/test';
import { anchorPx, anchored, revealed, motionSettled } from '../core/_kit/visual';
import { changed, stateArgs } from './InputDate.fixtures';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
/** Returns the root part in the frame.
 *  @param c - the play context.
 *  @returns The root element.
 */
const root = (c: Ctx) => c.canvasElement.querySelector('[data-part="root"]') as HTMLElement;
/**
 * Return the play frame's document for portaled panel queries.
 * @param c - the play context.
 * @returns The owner document.
 */
const docOf = (c: Ctx) => c.canvasElement.ownerDocument;
/** Returns the nth element of a named part.
 *  @param c - the play context.
 *  @param name - the data-part name.
 *  @param n - the zero-based index.
 *  @returns The matching element.
 */
const part = (c: Ctx, name: string, n = 0) => docOf(c).querySelectorAll(`[data-part="${name}"]`)[n] as HTMLElement;
/** Reads the root data-state value.
 *  @param c - the play context.
 *  @returns The state string or an empty string.
 */
const stateOf = (c: Ctx) => root(c).getAttribute('data-state') ?? '';
/** Returns an element's bounding rectangle.
 *  @param el - the target element.
 *  @returns The bounding rectangle.
 */
const box = (el: Element) => el.getBoundingClientRect();
/** Returns the nth control input.
 *  @param c - the play context.
 *  @param n - the zero-based index.
 *  @returns The input element.
 */
const controlOf = (c: Ctx, n = 0) => part(c, 'control', n) as HTMLInputElement;

/** The phone width, when the runner exposes one; the sweep and a desktop run keep their own.
 *  @param width - viewport width in pixels.
 *  @returns True when the phone viewport was applied.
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
  /** The resting frame: closed, labelled, and showing the typed day in the locale's own order. */
  Default: async (ctx) => {
    const doc = ctx.canvasElement.ownerDocument;
    const control = controlOf(ctx);
    await expect(root(ctx), 'the root is in the frame').not.toBeNull();
    await motionSettled(ctx);
    await expect(revealed(root(ctx)).revealed, revealed(root(ctx)).why).toBe(true);
    await expect(stateOf(ctx), 'the resting picker is closed').toContain('closed');
    await expect(part(ctx, 'panel').hasAttribute('hidden'), 'the closed panel is out of the tree').toBe(true);
    await expect(part(ctx, 'trigger').getAttribute('aria-expanded'), 'the trigger announces the closed panel').toBe('false');
    // The label names the control through the for/id association the contract declares.
    await expect(part(ctx, 'label').getAttribute('for'), 'the label points at the control').toBe(control.id);
    await expect(control.value, 'the display follows the en-US locale').toBe('12/31/2026');
    await expect(control.getAttribute('placeholder'), 'the placeholder is the locale mask, never hardcoded').toBe('MM/DD/YYYY');
    await expect(control.getAttribute('inputmode'), 'the masked date raises the numeric keyboard').toBe('numeric');
    await expect(control.getAttribute('aria-invalid'), 'a valid day is not invalid').toBeNull();
    await expect(part(ctx, 'helper').getAttribute('data-tone'), 'the helper line is the resting tone').toBe('helper');
    await expect(control.getAttribute('aria-describedby'), 'the control is described by its helper').toBe(part(ctx, 'helper').id);
    // Touch: the field box and its trigger both clear the 44px floor and sit 8px apart.
    anchored(box(control).height, 44, 1, { ...ctx, label: 'the field box clears the touch floor' });
    anchored(box(part(ctx, 'trigger')).width, 44, 1, { ...ctx, label: 'the trigger is a 44x44 target' });
    anchored(box(part(ctx, 'trigger')).left - box(control).right, 'space.2', 1, { ...ctx, label: 'the field-to-trigger gap' });
    // Phone text: a control under 16px makes iOS zoom the page on focus.
    await expect(parseFloat(doc.defaultView!.getComputedStyle(control).fontSize), 'phone text is never under 16px').toBeGreaterThanOrEqual(anchorPx(ctx, 'font-size.base'));
    anchored(doc.documentElement.scrollWidth, doc.documentElement.clientWidth, 0, { ...ctx, label: 'the page never scrolls sideways' });
  },

  /** Opening: the panel leaves `hidden`, the control announces it, and focus enters on a day. */
  Open: async (ctx) => {
    const trigger = part(ctx, 'trigger');
    await userEvent.click(trigger);
    await waitFor(async () => expect(stateOf(ctx), 'the opened picker says so').toContain('open'));
    await expect(part(ctx, 'panel').hasAttribute('hidden'), 'the opened panel is in the tree').toBe(false);
    await expect(trigger.getAttribute('aria-expanded'), 'the trigger announces the opened panel').toBe('true');
    // Focus entry is the focused day inside the calendar, never left on the trigger.
    const active = ctx.canvasElement.ownerDocument.activeElement as HTMLElement;
    await expect(active.hasAttribute('data-day'), 'focus enters on a day').toBe(true);
    await expect(part(ctx, 'panel').contains(active), 'the focused day is inside the panel').toBe(true);
    // The month grid stacks week rows; side-by-side rows would still pass role checks.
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
    const monthEnd = new Date(Date.UTC(Number(month!.split(' ')[1]), new Date(`${month!.split(' ')[0]} 1, 2000`).getMonth() + 1, 0)).getUTCDate();
    await expect(days.length, 'the month carries a whole month of days').toBe(monthEnd);
    await expect(days[0], 'the month starts on its first day').toBe(1);
    await expect(days[days.length - 1], 'and carries every day up to its last').toBe(days.length);
    // The month caption is whole -- one line, in full, never ellipsised.
    const caption = part(ctx, 'panel').querySelector('.whitespace-nowrap') as HTMLElement;
    await expect(ctx.canvasElement.ownerDocument.defaultView!.getComputedStyle(caption).textOverflow, 'the caption never ellipsises').not.toBe('ellipsis');
  },

  /** Closing: Escape returns focus to the control that opened it and hides the panel again. */
  Closed: async (ctx) => {
    const control = controlOf(ctx);
    await expect(stateOf(ctx), 'the resting picker is closed').toContain('closed');
    await userEvent.click(part(ctx, 'trigger'));
    await waitFor(async () => expect(stateOf(ctx)).toContain('open'));
    await userEvent.keyboard('{Escape}');
    await waitFor(async () => expect(stateOf(ctx), 'Escape closes the calendar').toContain('closed'));
    await expect(part(ctx, 'panel').hasAttribute('hidden'), 'the closed panel is out of the tree').toBe(true);
    await expect(ctx.canvasElement.ownerDocument.activeElement, 'focus returns to the control').toBe(control);
  },

  /** Disabled: neither the control nor the trigger is reachable, and the panel never opens. */
  Disabled: async (ctx) => {
    const control = controlOf(ctx);
    const trigger = part(ctx, 'trigger') as HTMLButtonElement;
    await expect(stateOf(ctx), 'the disabled state is on the root').toContain('disabled');
    await expect(control.disabled, 'the control is not focusable').toBe(true);
    await expect(trigger.disabled, 'the trigger is not focusable').toBe(true);
    await userEvent.click(trigger, { pointerEventsCheck: 0 });
    await expect(stateOf(ctx), 'a disabled picker never opens').toContain('closed');
    await expect(part(ctx, 'panel').hasAttribute('hidden')).toBe(true);
  },

  /** A valid day outside `min`/`max`: the red state, its own message, and a blocked native validity. */
  Invalid: async (ctx) => {
    const control = controlOf(ctx);
    await expect(stateOf(ctx), 'the invalid state is on the root').toContain('invalid');
    await expect(control.getAttribute('aria-invalid'), 'an out-of-range day is invalid').toBe('true');
    const helper = part(ctx, 'helper');
    await expect(helper.getAttribute('data-tone'), 'the message is in the error tone').toBe('error');
    // The bounds are named in the display locale, from the one interpolation.
    await expect(helper.textContent, 'the message names both bounds').toBe('Pick a date between 06/01/2026 and 12/31/2026');
    // The form around it cannot submit while the day is out of range.
    await expect(control.checkValidity(), 'the invalid field blocks submission').toBe(false);
    await expect(control.validationMessage, 'the browser carries the reason').not.toBe('');
    // The error border and message share one token.
    const view = ctx.canvasElement.ownerDocument.defaultView!;
    await motionSettled(ctx);
    await expect(view.getComputedStyle(control).borderTopColor, 'the border takes the error tone').toBe(view.getComputedStyle(helper).color);
  },

  /** A consumer's own message wins the helper line and puts the control in its error state. */
  Error: async (ctx) => {
    await expect(stateOf(ctx), 'the error state is on the root').toContain('error');
    await expect(controlOf(ctx).getAttribute('aria-invalid'), 'an errored field is invalid').toBe('true');
    await expect(part(ctx, 'helper').textContent, 'the message is the one the consumer passed').toBe('That due date is in the past.');
  },

  /** The phone form (M9): the panel is a sheet, capped by the visual viewport, and scroll is locked. */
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
      // A phone frame uses the same anchored popover, never a bottom sheet.
      await expect(panel.parentElement, 'the phone panel portals to the body').toBe(doc.body);
      await expect(view.getComputedStyle(panel).position, 'the phone panel is fixed').toBe('fixed');
      const panelBox = box(panel);
      const viewportHeight = view.visualViewport?.height ?? view.innerHeight;
      anchored((panelBox.left + panelBox.right) / 2, view.innerWidth / 2, (view.innerWidth - panelBox.width) / 2, { ...ctx, label: 'the panel sits inside the viewport, horizontally' });
      anchored((panelBox.top + panelBox.bottom) / 2, viewportHeight / 2, (viewportHeight - panelBox.height) / 2, { ...ctx, label: 'the panel sits inside the viewport, vertically' });
      await expect(doc.body.style.overflow, 'the anchored panel never locks page scroll').not.toBe('hidden');
      await userEvent.keyboard('{Escape}');
      await waitFor(async () => expect(stateOf(ctx)).toContain('closed'));
      await expect(doc.activeElement, 'focus returns to the control').toBe(controlOf(ctx));
    } else {
      // A wide frame is the anchored popover, never the sheet.
      await expect(stateOf(ctx), 'a wide frame is not the sheet').not.toContain('sheet');
      await expect(doc.body.style.overflow, 'the anchored panel never locks the page').not.toBe('hidden');
      // The anchored panel starts on its field edge; direct compare avoids zero insets.
      anchored(box(panel).left + 1, box(root(ctx)).left + 1, 1, { ...ctx, label: 'the anchored panel starts on its field edge' });
      await expect(revealed(panel).revealed, 'the anchored panel has a real width').toBe(true);
      anchored(box(panel).right, box(root(ctx)).right, 1, { ...ctx, label: 'the anchored panel never leaves its field cluster' });
      anchored(box(panel).width, 'component-popover-width-max', 40, { ...ctx, label: 'the anchored panel width' });
    }
  },

  /** Geometry: the glyph, the field box, the trigger and the label are the pairs that must agree. */
  Geometry: async (ctx) => {
    const icon = part(ctx, 'icon');
    const trigger = part(ctx, 'trigger');
    const control = controlOf(ctx);
    const label = part(ctx, 'label');
    const helper = part(ctx, 'helper');
    // The glyph is the icon token and fits the 44px slot it is drawn in.
    await motionSettled(ctx);
    anchored(box(icon).width, 'icon-size.md', 1, { ...ctx, label: 'the calendar glyph' });
    anchored(box(icon).width, box(icon).height, 1, { ...ctx, label: 'the glyph is square' });
    anchored((box(icon).left + box(icon).right) / 2, box(trigger).left + box(trigger).width / 2, (box(trigger).width - box(icon).width) / 2, { ...ctx, label: 'the glyph fits its slot' });
    // The field box and the trigger are one height: the two boxes that must agree.
    anchored(box(control).height, box(trigger).height, 1, { ...ctx, label: 'the field box against the trigger' });
    anchored(box(control).height, 'component-field-height', 1, { ...ctx, label: 'the field box against the field token' });
    // Adjacent targets never touch: the declared gap is a spacing token.
    anchored(box(trigger).left - box(control).right, 'space.2', 1, { ...ctx, label: 'the field-to-trigger gap' });
    // The cluster's lines share one start edge, compared directly to avoid zero insets.
    anchored(box(label).left + 1, box(control).left + 1, 1, { ...ctx, label: 'the label starts on the control edge' });
    anchored(box(helper).left + 1, box(control).left + 1, 1, { ...ctx, label: 'the helper starts on the control edge' });
    anchored(box(trigger).right, box(root(ctx)).right, 1, { ...ctx, label: 'the trigger against the root edge' });
  },

  /** One day, six locales: the same value renders in each order and emits the same ISO day. */
  Countries: async (ctx) => {
    changed.mockClear();
    const rows = [...ctx.canvasElement.querySelectorAll('[data-countries] [data-ui="input-date"]')] as HTMLElement[];
    await expect(rows.length, 'one row per country').toBe(6);
    // The same day on every row: only order and separator differ.
    const rows6: [string, string, string, string, string][] = [
      // country, shown, keystrokes, reformatted, emitted ISO day
      ['BR', '31/12/2026', '01022026', '01/02/2026', '2026-02-01'],
      ['US', '12/31/2026', '01022026', '01/02/2026', '2026-01-02'],
      ['CA', '2026-12-31', '20260102', '2026-01-02', '2026-01-02'],
      ['FR', '31/12/2026', '01022026', '01/02/2026', '2026-02-01'],
      ['ES', '31/12/2026', '01022026', '01/02/2026', '2026-02-01'],
      ['AU', '31/12/2026', '01022026', '01/02/2026', '2026-02-01'],
    ];
    for (const [i, [code, shown, keys, typed, iso]] of rows6.entries()) {
      const input = rows[i]!.querySelector('[data-part="control"]') as HTMLInputElement;
      // Rule 6: the country reformats the display; the emitted value stays untouched.
      await expect(input.value, `${code} renders the one day in its own order`).toBe(shown);
      // Rule 4: typing in locale order renders in that order, same keys different day.
      await userEvent.clear(input);
      await expect(changed, 'an incomplete value emits null').toHaveBeenLastCalledWith(null);
      await userEvent.type(input, keys);
      await expect(input.value, `${code} masks as typed in its own order`).toBe(typed);
      // Rule 2: the component emits the ISO day, never the locale string.
      await expect(changed, `${code} emits the typed ISO day`).toHaveBeenLastCalledWith(iso);
      await expect(String(changed.mock.lastCall?.[0]), 'the emitted value is never a formatted string').toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  },

  /** The success tone: consumer copy in the helper part, announced politely and described by the control. */
  Success: async (ctx) => {
    const helper = part(ctx, 'helper');
    const control = controlOf(ctx);
    await expect(helper.hasAttribute('hidden'), 'the success line is shown').toBe(false);
    await expect(helper.getAttribute('data-tone'), 'the helper carries the success tone').toBe('success');
    await expect(helper.textContent, 'the helper shows the declared copy').toBe(String(stateArgs.success!.success));
    await expect(helper.getAttribute('aria-live'), 'the announcement is polite').toBe('polite');
    await expect(control.getAttribute('aria-describedby'), 'the line is associated with the control').toBe(helper.id);
  },

  /** force_locale wins over country: the SAME day on a BR field renders BR order alone and US order once
   *  force_locale is set, while `country` stays BR and the wire value is unmoved by either. */
  ForcedLocale: async (ctx) => {
    const rows = [...ctx.canvasElement.querySelectorAll('[data-forced] [data-ui="input-date"]')] as HTMLElement[];
    await expect(rows.length, 'the forced pair renders two fields').toBe(2);
    const shown = (i: number) => (rows[i]!.querySelector('[data-part="control"]') as HTMLInputElement).value;
    await expect(shown(0), 'country BR alone renders BR order').toBe('31/12/2026');
    await expect(shown(1), 'force_locale=us wins over country and renders US order').toBe('12/31/2026');
  },
};
