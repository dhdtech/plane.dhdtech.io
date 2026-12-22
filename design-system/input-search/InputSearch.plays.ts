/**
 * Plays for InputSearch. Geometry is a BAND around a declared reference:
 * see import { anchored, revealed } from '../core/_kit/visual'.
 */
import { expect, userEvent, waitFor } from 'storybook/test';
import { anchored, revealed, motionSettled } from '../core/_kit/visual';
import { searched } from './InputSearch.fixtures';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
/**
 * Find the first element carrying a part name.
 *
 * @param c - Storybook play context.
 * @param name - Value of the data-part attribute.
 * @returns Matching element or null.
 */
const part = (c: Ctx, name: string) => c.canvasElement.querySelector(`[data-part="${name}"]`) as HTMLElement | null;
/**
 * Find the search control element.
 *
 * @param c - Storybook play context.
 * @returns Search input element.
 */
const control = (c: Ctx) => part(c, 'control') as HTMLInputElement;
/**
 * Read the root's data-state attribute.
 *
 * @param c - Storybook play context.
 * @returns State attribute text or empty string.
 */
const stateOf = (c: Ctx) => part(c, 'root')?.getAttribute('data-state') ?? '';
/**
 * Return the bounding rectangle for an element.
 *
 * @param el - Element to measure.
 * @returns Bounding rectangle.
 */
const box = (el: Element) => el.getBoundingClientRect();
/**
 * Return the vertical centre of an element.
 *
 * @param el - Element to measure.
 * @returns Centre y coordinate.
 */
const centre = (el: Element) => box(el).top + box(el).height / 2;
/**
 * Two elements that must agree: compared directly, never banded against a drifting literal.
 *
 * @param a - First measured value.
 * @param b - Second measured value.
 * @param tolerance - Allowed absolute difference.
 * @param what - Assertion message.
 * @returns Assertion comparing the values.
 */
const agrees = (a: number, b: number, tolerance: number, what: string) =>
  expect(Math.abs(a - b), what).toBeLessThanOrEqual(tolerance);

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  /** The resting frame: the magnifier, the field, the clear trigger and the page's suggestions. */
  Default: async (ctx) => {
    const root = part(ctx, 'root')!;
    const ctl = control(ctx);
    const icon = part(ctx, 'icon')!;
    const trigger = part(ctx, 'trigger')!;
    await expect(root.getAttribute('data-ui'), 'the root carries the component hook').toBe('input-search');
    // The declared control element: a search input named by its label.
    await expect(ctl.type, 'the control is a search input, which is the searchbox role').toBe('search');
    await expect(ctl.getAttribute('inputmode'), 'the control raises the search keyboard').toBe('search');
    await expect(ctl.getAttribute('enterkeyhint'), 'the keyboard key says what Enter does').toBe('search');
    await expect(ctl.getAttribute('autocapitalize'), 'a query is never auto-capitalised').toBe('none');
    await expect(ctl.getAttribute('autocomplete'), 'a query is never autofilled').toBe('off');
    await expect(part(ctx, 'label')!.getAttribute('for'), 'the label is bound to its control').toBe(ctl.id);
    await expect(ctl.getAttribute('placeholder'), "the page's placeholder is the one shown").toBe('Find a work item');
    // The magnifier leads the field, same row, inside the field box.
    await expect(icon.tagName.toLowerCase(), 'the icon part is an svg').toBe('svg');
    await motionSettled(ctx);
    anchored(box(icon).left + 1, box(ctl).left + 1, box(icon).left - box(ctl).left, { ...ctx, label: 'the magnifier leads the value' });
    anchored(box(icon).right, box(ctl).right, box(ctl).right - box(icon).right, { ...ctx, label: 'the magnifier sits inside the field box' });
    agrees(centre(icon), centre(ctl), 1, 'the magnifier centre against the control centre');
    // The clear trigger exists while a value exists, named from the catalogue.
    await expect(trigger.getAttribute('aria-label'), 'the trigger is named from the catalogue').toBe('Clear');
    anchored(box(trigger).right, box(ctl).right, box(ctl).right - box(trigger).right, { ...ctx, label: 'the trigger sits inside the field box, at its trailing edge' });
    anchored(box(trigger).height, 'component.field.height', 1, { ...ctx, label: 'the trigger height' });
    anchored(box(trigger).width, 44, 1, { ...ctx, label: 'the trigger clears the touch floor' });
    // Enter submits immediately; typed queries are debounced.
    searched.length = 0;
    await userEvent.click(ctl);
    await userEvent.keyboard('{End}');
    await userEvent.keyboard('{Enter}');
    await expect(searched, 'Enter submits the query').toEqual(['login']);
    // Clear empties the field, refocuses the control, removes the trigger.
    await userEvent.click(trigger);
    await expect(ctl.value, 'the clear trigger empties the control').toBe('');
    await expect(searched.at(-1), 'clearing submits the empty query').toBe('');
    await expect(ctx.canvasElement.querySelector('[data-part="trigger"]'), 'no value, no clear trigger').toBeNull();
    await expect(ctl.ownerDocument.activeElement, 'focus returns to the control').toBe(ctl);
    // Typing restores the trigger; the query reaches the page after debounce.
    searched.length = 0;
    await userEvent.type(ctl, 'ledger');
    await expect(searched, 'a keystroke submits nothing on its own').toEqual([]);
    await waitFor(async () => { await expect(searched, 'the debounced query reaches the page').toEqual(['ledger']); });
    // A submit inside the debounce window emits once; the timer never fires again.
    searched.length = 0;
    await userEvent.type(ctl, 'x');
    await userEvent.keyboard('{Enter}');
    await waitFor(async () => { await expect(searched, 'the immediate query reaches the page').toEqual(['ledgerx']); });
    await new Promise((resolve) => { setTimeout(resolve, 400); });
    await expect(searched, 'a fast submit emits once, never again from the stale timer').toEqual(['ledgerx']);
    await expect(ctx.canvasElement.querySelector('[data-part="trigger"]'), 'the trigger is back').not.toBeNull();
    await expect(revealed(root).revealed, revealed(root).why).toBe(true);
    // List layer: open while focused, gone on blur, frame left unfocused.
    await expect(ctx.canvasElement.querySelectorAll('[data-part="result"]').length, 'focus holds the list open').toBe(3);
    ctl.blur();
    await waitFor(async () => {
      await expect(ctx.canvasElement.querySelectorAll('[data-part="result"]').length, 'focus leaving closes the list').toBe(0);
    });
  },

  /** Disabled: not focusable, and Enter submits nothing. */
  Disabled: async (ctx) => {
    const ctl = control(ctx);
    await expect(stateOf(ctx), 'the disabled state is on the root').toContain('disabled');
    await expect(ctl.disabled, 'a disabled control is not focusable').toBe(true);
    // With no placeholder prop, the catalogue's string is the fallback.
    await expect(ctl.getAttribute('placeholder'), 'the placeholder falls back to the catalogue').toBe('Search…');
    ctl.focus();
    await expect(ctl.ownerDocument.activeElement, 'a disabled control refuses focus').not.toBe(ctl);
    searched.length = 0;
    await userEvent.click(ctl);
    await expect(searched, 'a disabled search submits nothing').toEqual([]);
  },

  /** Invalid: a required, empty query is refused on blur and blocks the submit. */
  Invalid: async (ctx) => {
    const ctl = control(ctx);
    // The required mark is the field family's symbol, never the catalogue word.
    const mark = ctx.canvasElement.querySelector('[data-marker]') as HTMLElement | null;
    await expect(mark?.getAttribute('data-marker'), "the required mark is the field family's symbol, not the catalogue word").toBe('symbol');
    await expect(mark?.textContent, 'the mark is the bare *').toBe('*');
    await expect(ctl.getAttribute('aria-required'), 'the control announces it is required').toBe('true');
    await expect(stateOf(ctx), 'a pristine required field is not yet invalid').not.toContain('invalid');
    searched.length = 0;
    await userEvent.click(ctl);
    await userEvent.keyboard('{Enter}');
    await expect(searched, 'an empty required query is never submitted').toEqual([]);
    await userEvent.tab();
    await expect(stateOf(ctx), 'the empty required query is invalid once it is touched').toContain('invalid');
    await expect(ctl.getAttribute('aria-invalid'), 'the invalid control is announced').toBe('true');
    // A changed message key remounts the helper; read the current node.
    const helper = part(ctx, 'helper')!;
    await expect(helper.textContent, "the required message comes from the component's own catalogue").toBe('This field is required');
    await expect(helper.getAttribute('data-tone'), 'the message is in the error tone').toBe('error');
    await expect(helper.getAttribute('aria-live'), 'the message is a live region').toBe('polite');
  },

  /** Error: the page's own message wins the helper line and the control is announced invalid. */
  Error: async (ctx) => {
    const helper = part(ctx, 'helper')!;
    await expect(stateOf(ctx), 'the error state is on the root').toContain('error');
    await expect(control(ctx).getAttribute('aria-invalid'), 'a page error is announced invalid').toBe('true');
    await expect(helper.textContent, "the page's message is the one shown").toBe('Search is unavailable right now');
    await expect(helper.getAttribute('data-tone'), 'the message is in the error tone').toBe('error');
  },

  /** Geometry: the magnifier shares the control's row and line, and the field box is the control's. */
  Geometry: async (ctx) => {
    const ctl = control(ctx);
    const icon = part(ctx, 'icon')!;
    const slot = icon.parentElement as HTMLElement;
    // At 320 the magnifier, value and trigger share one row; value yields.
    await motionSettled(ctx);
    await expect(getComputedStyle(part(ctx, 'root')!).flexDirection, 'the root stacks the label, field and helper').toContain('column');
    anchored(box(slot).left - box(ctl).left, 'space.3', 1, { ...ctx, label: 'the magnifier starts inside the field box' });
    anchored(box(slot).left - box(ctl).left, 'space.3', 1, { ...ctx, label: 'the field inset to the magnifier' });
    anchored(box(icon).width, 'icon.size.md', 1, { ...ctx, label: 'the magnifier size' });
    // The glyph centre matches the control's first-line centre.
    agrees(centre(icon), centre(ctl), 1, 'the magnifier centre against the control centre');
    // text: single -- one ellipsised line, full value in title.
    await expect(getComputedStyle(ctl).textOverflow, 'a single-line query ellipsises').toBe('ellipsis');
    await expect(getComputedStyle(ctl).whiteSpace, 'a query never wraps').toContain('nowrap');
    // The field box is the control's own: declared height, no row border.
    anchored(box(ctl).height, 'component.field.height', 1, { ...ctx, label: 'the control height' });
    await expect(getComputedStyle(ctl).borderTopWidth, 'the control draws its own border').toBe('1px');
    // Suggestions anchor under the field at its width and open on focus.
    ctl.focus();
    await waitFor(async () => {
      await expect(ctx.canvasElement.querySelectorAll('[data-part="result"]').length, 'one result part per option').toBe(3);
    });
    const results = Array.from(ctx.canvasElement.querySelectorAll('[data-part="result"]')) as HTMLElement[];
    const list = results[0]!.parentElement as HTMLElement;
    agrees(box(list).left, box(ctl).left, 1, 'the suggestion list against the field');
    agrees(box(list).width, box(ctl).width, 1, 'the suggestion list width against the field width');
    // The list is a positioned layer on the field bottom, above the helper.
    await expect(list.offsetParent, 'the suggestion list is a positioned layer, not an in-flow child').not.toBeNull();
    // ds-list-enter translates 8px on entry; wait for settle before edges.
    await waitFor(async () => {
      agrees(box(list).top, box(ctl).bottom, 2, 'the suggestion list settles on the field bottom, never below the helper line');
    });
    // The searchbox owns its listbox for assistive tech.
    await expect(ctl.getAttribute('role'), 'the searchbox is a combobox').toBe('combobox');
    await expect(ctl.getAttribute('aria-expanded'), 'the open list is announced as expanded').toBe('true');
    await expect(ctl.getAttribute('aria-controls'), 'the control names the list it owns').toBe(list.id);
    // ArrowDown moves to the first row and points the control at it.
    await userEvent.keyboard('{ArrowDown}');
    await expect(ctl.getAttribute('aria-activedescendant'), 'the arrow key points the control at the first row').toBe(results[0]!.id);
    await expect(results[0]!.getAttribute('aria-selected'), 'only the active row is selected').toBe('true');
    await expect(results[0]!.getAttribute('tabindex'), 'a row is never in the tab order on its own').toBe('-1');
    // Leave nothing focused or open; geometry reruns on the settled frame.
    ctl.blur();
    await waitFor(async () => {
      await expect(ctx.canvasElement.querySelectorAll('[data-part="result"]').length, 'blur closes the list').toBe(0);
    });
  },
};
