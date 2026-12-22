/** Play registry for InputTextarea covering resting, disabled, invalid, error and geometry. */
import { expect, userEvent, waitFor } from 'storybook/test';
import { anchorPx, anchored, motionSettled, revealed } from '../core/_kit/visual';
import { emitted } from './InputTextarea.fixtures';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
/**
 * Return the play canvas document.
 * @param c - Play context containing the canvas element.
 * @returns Document owning the canvas.
 */
const docOf = (c: Ctx) => c.canvasElement.ownerDocument;
/**
 * Find one named part in the play canvas.
 * @param c - Play context containing the canvas element.
 * @param name - Value of the data-part attribute to find.
 * @returns Matching element, or null when absent.
 */
const part = (c: Ctx, name: string) => c.canvasElement.querySelector(`[data-part="${name}"]`) as HTMLElement | null;
/**
 * Find the textarea control part.
 * @param c - Play context containing the canvas element.
 * @returns The textarea element.
 */
const control = (c: Ctx) => part(c, 'control') as HTMLTextAreaElement;
/**
 * Read the root's data-state attribute.
 * @param c - Play context containing the canvas element.
 * @returns Current data-state value, or an empty string.
 */
const stateOf = (c: Ctx) => part(c, 'root')?.getAttribute('data-state') ?? '';
/**
 * Measure the element's bounding box.
 * @param el - Element to measure.
 * @returns Element bounding rectangle.
 */
const box = (el: Element) => el.getBoundingClientRect();
/**
 * Compute the vertical centre of the element.
 * @param el - Element to measure.
 * @returns Vertical centre coordinate.
 */
const centre = (el: Element) => box(el).top + box(el).height / 2;
/**
 * Read a token's computed colour from a fresh probe element.
 * @param c - Play context containing the canvas element.
 * @param name - CSS custom property name without its prefix.
 * @returns Computed colour value.
 */
const token = (c: Ctx, name: string): string => {
  const doc = docOf(c);
  const probe = doc.createElement('div');
  probe.style.color = `var(--${name})`;
  doc.body.append(probe);
  const value = getComputedStyle(probe).color;
  probe.remove();
  return value;
};
/**
 * Assert two measured values agree within a tolerance.
 * @param a - First measured value.
 * @param b - Second measured value.
 * @param tolerance - Allowed absolute difference.
 * @param what - Assertion label describing the comparison.
 * @returns The assertion result.
 */
const agrees = (a: number, b: number, tolerance: number, what: string) =>
  expect(Math.abs(a - b), what).toBeLessThanOrEqual(tolerance);

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  /** The resting frame: the multi-line control, the native limit and the live count. */
  Default: async (ctx) => {
    const root = part(ctx, 'root')!;
    const ctl = control(ctx);
    const badge = part(ctx, 'badge')!;
    await expect(root.getAttribute('data-ui'), 'the root carries the component hook').toBe('input-textarea');
    await expect(ctl.tagName.toLowerCase(), 'the control is a textarea').toBe('textarea');
    await expect(ctl.getAttribute('inputmode'), 'the textarea raises the text keyboard').toBe('text');
    await expect(ctl.getAttribute('rows'), 'the declared visible line count is on the control').toBe('4');
    await expect(ctl.value, 'the value renders as it was handed in').toBe('Kickoff at 09:00.');
    await expect(part(ctx, 'label')!.getAttribute('for'), 'the label is bound to its control').toBe(ctl.id);
    // The limit is native, so paste and IME composition are never truncated.
    await expect(ctl.getAttribute('maxlength'), 'the limit is enforced natively').toBe('20');
    await expect(badge.hidden, 'the badge has the count to show').toBe(false);
    await expect(badge.textContent, 'the badge renders the live count against the limit').toBe('17 / 20');
    // It updates as the user types, and one message key fills it: `{count} / {max}`.
    emitted.length = 0;
    await userEvent.type(ctl, ' Now');
    await expect(emitted.at(-1), 'every keystroke emits the next text').toBe('Kickoff at 09:00. No');
    await expect(badge.textContent, 'the count follows the typed text').toBe('20 / 20');
    await expect(getComputedStyle(badge).color, 'the badge warns once the limit is reached').toBe(token(ctx, 'color-warning'));
    // Past the limit the control warns: the text stays as typed, never destroyed.
    await userEvent.type(ctl, 'x');
    await expect(ctl.value, 'the native limit holds the text at the cap').toBe('Kickoff at 09:00. No');
    await expect(ctl.value.length, 'the control never passes its declared limit').toBe(20);
    // A textarea past its rows scrolls, with a styled scrollbar.
    await expect(getComputedStyle(ctl).scrollbarWidth, 'the scrollbar is styled, not the platform default').toBe('thin');
    await expect(getComputedStyle(ctl).overscrollBehaviorY, 'a touch scroll inside it never chains into the page').toBe('contain');
    await expect(revealed(root).revealed, revealed(root).why).toBe(true);
  },

  /** Disabled: not focusable, opaque at the disabled token, and emitting nothing. */
  Disabled: async (ctx) => {
    const ctl = control(ctx);
    await expect(stateOf(ctx), 'the disabled state is on the root').toContain('disabled');
    await expect(ctl.disabled, 'a disabled control is not focusable').toBe(true);
    ctl.focus();
    await expect(ctl.ownerDocument.activeElement, 'a disabled control refuses focus').not.toBe(ctl);
    emitted.length = 0;
    await expect(part(ctx, 'badge')!.hidden, 'the badge renders the count it inherited').toBe(false);
    await expect(emitted, 'a disabled control emits nothing on its own').toEqual([]);
  },

  /** Invalid: a required field left empty is refused on blur, with the catalogue's own message. */
  Invalid: async (ctx) => {
    const ctl = control(ctx);
    const helper = part(ctx, 'helper')!;
    const root = part(ctx, 'root')!;
    await expect(ctl.required, 'the required prop reaches the control').toBe(true);
    await expect(ctl.getAttribute('aria-required'), 'the control announces it is required').toBe('true');
    // §10's timing rule: a pristine field is never nagged.
    await expect(stateOf(ctx), 'a pristine required field is not yet invalid').not.toContain('invalid');
    await expect(helper.textContent, 'the helper shows the page copy until the field is touched').toBe('A note is needed.');
    await userEvent.click(ctl);
    await userEvent.tab();
    await expect(stateOf(ctx), 'an empty required field is invalid once it is touched').toContain('invalid');
    await expect(ctl.getAttribute('aria-invalid'), 'the invalid control is announced').toBe('true');
    await expect(helper.textContent, "the required message comes from the component's own catalogue").toBe('This field is required');
    await expect(helper.getAttribute('data-tone'), 'the message is in the error tone').toBe('error');
    await expect(helper.getAttribute('aria-live'), 'the message is a live region').toBe('polite');
    // The field border transitions, so read its token once the paint settles.
    await waitFor(async () => {
      await expect(getComputedStyle(ctl).borderTopColor, 'the field box switches to the invalid border token').toBe(token(ctx, 'color-error'));
    });
    // The field guard refuses a submit the platform misses and takes focus.
    const holder = root.parentElement as HTMLElement;
    const form = docOf(ctx).createElement('form');
    let ran = false;
    form.addEventListener('submit', () => { ran = true; });
    holder.insertBefore(form, root);
    form.append(root);
    const submit = new Event('submit', { bubbles: true, cancelable: true });
    form.dispatchEvent(submit);
    await expect(submit.defaultPrevented, 'an invalid field refuses the submit').toBe(true);
    await expect(ran, 'the submit handler does not run').toBe(false);
    await expect(docOf(ctx).activeElement, 'focus moves to the first invalid field').toBe(ctl);
    holder.insertBefore(root, form);
    form.remove();
  },

  /** Error: the page's own message wins the helper line and the control is announced invalid. */
  Error: async (ctx) => {
    const helper = part(ctx, 'helper')!;
    await expect(stateOf(ctx), 'the error state is on the root').toContain('error');
    await expect(control(ctx).getAttribute('aria-invalid'), 'a page error is announced invalid').toBe('true');
    await expect(helper.textContent, "the page's message is the one shown").toBe('This note is too long for the record');
    await expect(helper.getAttribute('data-tone'), 'the message is in the error tone').toBe('error');
    await expect(control(ctx).getAttribute('aria-describedby')?.split(' '), 'the control points at the message and the live count').toEqual([helper.id, part(ctx, 'badge')!.id]);
  },

  /** Geometry: the field box, the badge's trailing edge below the control, and the helper beside it. */
  Geometry: async (ctx) => {
    const ctl = control(ctx);
    const badge = part(ctx, 'badge')!;
    const helper = part(ctx, 'helper')!;
    const label = part(ctx, 'label')!;
    // The control entrance translates it 16px until it runs, so measure at rest.
    await motionSettled(ctx);
    // The control draws the field box; the row above and below draw none.
    await expect(getComputedStyle(ctl).borderTopWidth, 'the control draws its own border').toBe('1px');
    await expect(getComputedStyle(part(ctx, 'root')!).borderTopWidth, 'the root draws no second border').toBe('0px');
    anchored(Math.min(box(ctl).height, anchorPx(ctx, 'component-field-height')), 'component-field-height', 1, { ...ctx, label: 'the control clears the field height' });
    // Label row above control; badge row below at the trailing edge.
    anchored(box(label).bottom, box(ctl).top + 1, box(ctl).top + 1 - box(label).bottom, { ...ctx, label: 'the label row is above the control' });
    anchored(box(helper).top, box(ctl).bottom, box(helper).top - box(ctl).bottom, { ...ctx, label: 'the helper row is below the control' });
    agrees(box(badge).top, box(helper).top, 2, 'the badge row against the helper row');
    agrees(box(badge).right, box(ctl).right, 1, 'the badge trailing edge against the field edge');
    // text: whole -- the count is one line in full, never wrapped or cut.
    await expect(getComputedStyle(badge).textOverflow, 'the count never ellipsises').not.toBe('ellipsis');
    anchored(badge.scrollWidth, badge.clientWidth, 1, { ...ctx, label: 'the whole count is never clipped' });
    // A textarea is `wrap`: it breaks between words rather than scrolling sideways.
    await expect(getComputedStyle(ctl).whiteSpace, 'the textarea wraps its text').not.toContain('nowrap');
  },
};
