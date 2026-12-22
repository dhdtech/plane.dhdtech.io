/**
 * Geometry is a BAND around a declared reference, never a one-sided compare.
 */
import { expect, userEvent } from 'storybook/test';
import { anchored, motionSettled, revealed } from '../core/_kit/visual';
import { emitted } from './InputNumber.fixtures';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
/**
 * Returns one part element by name.
 *
 * @param c - The play context.
 * @param name - The part name.
 * @returns The matching element, or null when absent.
 */
const part = (c: Ctx, name: string) => c.canvasElement.querySelector(`[data-part="${name}"]`) as HTMLElement | null;
/**
 * Returns the numeric control input.
 *
 * @param c - The play context.
 * @returns The control input element.
 */
const control = (c: Ctx) => part(c, 'control') as HTMLInputElement;
/**
 * Returns both stepper triggers.
 *
 * @param c - The play context.
 * @returns The trigger buttons in document order.
 */
const triggers = (c: Ctx) => Array.from(c.canvasElement.querySelectorAll('[data-part="trigger"]')) as HTMLButtonElement[];
/**
 * Returns the root's data-state attribute.
 *
 * @param c - The play context.
 * @returns The state attribute value, or an empty string.
 */
const stateOf = (c: Ctx) => part(c, 'root')?.getAttribute('data-state') ?? '';
/**
 * Returns an element's bounding box.
 *
 * @param el - The element to measure.
 * @returns The element's bounding client rect.
 */
const box = (el: Element) => el.getBoundingClientRect();
/**
 * Returns an element's vertical centre.
 *
 * @param el - The element to measure.
 * @returns The vertical centre in px.
 */
const centre = (el: Element) => box(el).top + box(el).height / 2;
/**
 * Two elements that must agree: compared directly, never banded against a literal that drifts.
 *
 * @param a - The first value.
 * @param b - The second value.
 * @param tolerance - The allowed difference.
 * @param what - The assertion label.
 * @returns The expectation result.
 */
const agrees = (a: number, b: number, tolerance: number, what: string) =>
  expect(Math.abs(a - b), what).toBeLessThanOrEqual(tolerance);
/**
 * The two triggers flank the control: the one that decreases leads, the one that increases trails.
 *
 * @param c - The play context.
 * @returns The decrease trigger button.
 */
const down = (c: Ctx) => triggers(c).find((t) => t.getAttribute('data-dir') === 'down')!;
/**
 * Returns the increase trigger button.
 *
 * @param c - The play context.
 * @returns The increase trigger button.
 */
const up = (c: Ctx) => triggers(c).find((t) => t.getAttribute('data-dir') === 'up')!;

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  /** The resting frame: the numeric control, its two steppers and the value contract. */
  Default: async (ctx) => {
    const root = part(ctx, 'root')!;
    const ctl = control(ctx);
    await expect(root.getAttribute('data-ui'), 'the root carries the component hook').toBe('input-number');
    // The label names the control through for/id; the row above is the shared Label.
    const label = part(ctx, 'label')!;
    await expect(label.tagName.toLowerCase(), "the input's label part is a label element").toBe('label');
    await expect(label.getAttribute('for'), 'the label is bound to its control').toBe(ctl.id);
    await expect(ctx.canvasElement.querySelector('[data-ui="label"]'), 'the label hook is one node').toBe(label);
    await expect(label.getAttribute('data-part'), 'the label element carries the label hook too').toBe('label');
    // The declared control element: a text input that presents itself as a spinbutton.
    await expect(ctl.getAttribute('role'), 'the control is a spinbutton').toBe('spinbutton');
    await expect(ctl.getAttribute('inputmode'), 'precision 2 raises the decimal keypad').toBe('decimal');
    await expect(ctl.getAttribute('type'), 'the control is a text input').toBe('text');
    await expect(ctl.getAttribute('aria-valuenow'), 'the value is on the control').toBe('1234.5');
    await expect(ctl.getAttribute('aria-valuemin'), 'the lower bound is on the control').toBe('0');
    await expect(ctl.getAttribute('aria-valuemax'), 'the upper bound is on the control').toBe('10000');
    await expect(ctl.value, "the value renders in the locale's own format").toBe('1,234.50');
    // The steppers: two catalogue-named triggers, each a 44x44 target.
    await expect(triggers(ctx).length, 'the control is flanked by one trigger on each side').toBe(2);
    await expect(down(ctx).getAttribute('aria-label'), 'the decrease trigger is named from the catalogue').toBe('Decrease Story points');
    await expect(up(ctx).getAttribute('aria-label'), 'the increase trigger is named from the catalogue').toBe('Increase Story points');
    for (const t of triggers(ctx)) {
      anchored(box(t).height, 'component.field.height', 1, { ...ctx, label: 'the trigger height' });
      anchored(Math.min(box(t).width, 44), 44, 1, { ...ctx, label: 'the trigger clears the touch floor' });
    }
    anchored(ctl.getBoundingClientRect().left - box(down(ctx)).right, 'space.2', 1, { ...ctx, label: 'the decrease-to-control gap' });
    anchored(box(up(ctx)).left - ctl.getBoundingClientRect().right, 'space.2', 1, { ...ctx, label: 'the control-to-increase gap' });
    // A stepper emits the previous value plus step; the frame renders the result.
    emitted.length = 0;
    await userEvent.click(up(ctx));
    await expect(emitted, 'the trigger emits one change').toEqual([1235.5]);
    await expect(ctl.value, 'the frame renders the next value').toBe('1,235.50');
    await expect(typeof emitted[0], 'the payload is a number, never a formatted string').toBe('number');
    await userEvent.click(down(ctx));
    await expect(emitted, 'the decrease trigger steps back').toEqual([1235.5, 1234.5]);
    await expect(revealed(root).revealed, revealed(root).why).toBe(true);
  },

  /** Disabled: the control takes no focus, the steppers are inert and nothing is emitted. */
  Disabled: async (ctx) => {
    const ctl = control(ctx);
    await expect(stateOf(ctx), 'the disabled state is on the root').toContain('disabled');
    await expect(ctl.disabled, 'a disabled control is not focusable').toBe(true);
    ctl.focus();
    await expect(ctl.ownerDocument.activeElement, 'a disabled control refuses focus').not.toBe(ctl);
    for (const t of triggers(ctx)) await expect(t.disabled, 'a disabled stepper is inert').toBe(true);
    emitted.length = 0;
    await userEvent.click(up(ctx));
    await expect(emitted, 'an inert stepper emits nothing').toEqual([]);
    await expect(ctl.value, 'an inert stepper moves nothing').toBe('1,234.50');
  },

  /** Invalid: a value outside min/max is refused on the frame, and the message waits for the blur. */
  Invalid: async (ctx) => {
    const ctl = control(ctx);
    const helper = part(ctx, 'helper')!;
    await expect(stateOf(ctx), 'an out-of-range value puts the frame in its invalid state').toContain('invalid');
    await expect(ctl.getAttribute('aria-invalid'), 'an out-of-range value is announced invalid').toBe('true');
    // §10: a pristine field is never nagged; the range message waits for blur.
    await expect(helper.textContent, 'no range message on a pristine field').toBe('Points estimated for this work item.');
    // A real pointer and Tab: the blur a keyboard user gets, never a synthetic event.
    await userEvent.click(ctl);
    await userEvent.tab();
    await expect(helper.textContent, 'the range message carries the bounds').toBe('Between 0.00 and 10,000.00');
    await expect(helper.getAttribute('data-tone'), 'the message is in the error tone').toBe('error');
    await expect(helper.getAttribute('aria-live'), 'the message is a live region').toBe('polite');
    await expect(ctl.getAttribute('aria-describedby'), 'the control points at the message').toBe(helper.id);
    // Wait for rest: field-enter animation still moves the control box while measuring.
    await motionSettled({ canvasElement: ctx.canvasElement });
    anchored(box(helper).top - box(ctl).bottom, 'space.2', 1, { ...ctx, label: 'the helper sits below the control' });
  },

  /** Error: the page's own message wins the helper line and the control is announced invalid. */
  Error: async (ctx) => {
    await expect(stateOf(ctx), 'the error state is on the root').toContain('error');
    await expect(control(ctx).getAttribute('aria-invalid'), 'a page error is announced invalid').toBe('true');
    const helper = part(ctx, 'helper')!;
    await expect(helper.textContent, "the page's message is the one shown").toBe('This estimate is not available');
    await expect(helper.getAttribute('data-tone'), 'the message is in the error tone').toBe('error');
    await expect(control(ctx).getAttribute('aria-describedby'), 'the control points at the message').toBe(helper.id);
  },

  /** Geometry: the field box, the triggers' alignment and the value's line. */
  Geometry: async (ctx) => {
    const ctl = control(ctx);
    const helper = part(ctx, 'helper')!;
    // The field box is the control's own: the height token, and no second border.
    anchored(box(ctl).height, 'component.field.height', 1, { ...ctx, label: 'the control height' });
    await expect(getComputedStyle(ctl).borderTopWidth, 'the control draws its own border').toBe('1px');
    await expect(getComputedStyle(part(ctx, 'root')!).borderTopWidth, 'the row draws no second border').toBe('0px');
    // The value is `whole`: one line, never wrapped and never scrolled sideways.
    await expect(getComputedStyle(ctl).textOverflow, 'a whole number is never ellipsised').not.toBe('ellipsis');
    await expect(getComputedStyle(ctl).whiteSpace, 'a whole number never wraps').toContain('nowrap');
    anchored(ctl.scrollWidth, ctl.clientWidth, 1, { ...ctx, label: 'the input never scrolls inside itself' });
    // The three row boxes agree: steppers centre on the control they flank.
    agrees(centre(down(ctx)), centre(ctl), 1, 'the decrease trigger centre against the control centre');
    agrees(centre(up(ctx)), centre(ctl), 1, 'the increase trigger centre against the control centre');
    // The helper takes its own row under the row of boxes.
    anchored(box(helper).top - box(ctl).bottom, 'space.2', 1, { ...ctx, label: 'the helper sits below the control row' });
  },

  /** Countries: one row per country, each rendering the same magnitude in its own locale. */
  Countries: async (ctx) => {
    const rows = Array.from(ctx.canvasElement.querySelectorAll('[data-countries] [data-ui="input-number"]')) as HTMLElement[];
    await expect(rows.length, 'one row per country').toBe(6);
    const codes = ['BR', 'US', 'CA', 'FR', 'ES', 'AU'];
    const locales = ['pt-BR', 'en-US', 'en-CA', 'fr-FR', 'es-ES', 'en-AU'];
    for (let i = 0; i < codes.length; i++) {
      const input = rows[i]!.querySelector('[data-part="control"]') as HTMLInputElement;
      const want = new Intl.NumberFormat(locales[i]!, { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(1234.56);
      await expect(input.value, `the row for ${codes[i]} renders in its own locale`).toBe(want);
    }
    // Two rows with different separators: a swapped locale cannot pass both.
    const valueOf = (i: number) => (rows[i]!.querySelector('[data-part="control"]') as HTMLInputElement).value;
    await expect(valueOf(0), 'the Brazilian row groups with a dot and divides with a comma').toBe('1.234,56');
    await expect(valueOf(1), 'the US row groups with a comma and divides with a dot').toBe('1,234.56');
  },
};
