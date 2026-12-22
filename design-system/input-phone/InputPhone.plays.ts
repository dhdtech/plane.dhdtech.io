/** Plays for InputPhone covering rest, panel, focus, validation and geometry. */
import { expect, fireEvent, userEvent, waitFor } from 'storybook/test';
import { anchorPx, anchored, revealed, motionSettled } from '../core/_kit/visual';
import { parsePhoneNumberFromString } from 'libphonenumber-js';
import { blurs, countryChanges, emitted } from './InputPhone.fixtures';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
/**
 * Return the play frame's document for portaled part queries.
 *
 * @param c - The play context.
 * @returns The owner document.
 */
const docOf = (c: Ctx) => c.canvasElement.ownerDocument;
/**
 * Find a named part in the play frame.
 *
 * @param c - The play context.
 * @param name - The data-part name.
 * @returns The part element or null.
 */
const part = (c: Ctx, name: string) => docOf(c).querySelector(`[data-part="${name}"]`) as HTMLElement | null;
/**
 * Find the phone input control.
 *
 * @param c - The play context.
 * @returns The control input.
 */
const control = (c: Ctx) => part(c, 'control') as HTMLInputElement;
/**
 * Find the country selector trigger.
 *
 * @param c - The play context.
 * @returns The trigger button.
 */
const trigger = (c: Ctx) => part(c, 'trigger') as HTMLButtonElement;
/**
 * Find the country panel.
 *
 * @param c - The play context.
 * @returns The panel element.
 */
const panel = (c: Ctx) => part(c, 'panel') as HTMLElement;
/**
 * Find the country option items.
 *
 * @param c - The play context.
 * @returns The option elements.
 */
const items = (c: Ctx) => Array.from(docOf(c).querySelectorAll('[data-part="panel"] [data-part="item"]')) as HTMLElement[];
/**
 * Read the root data-state attribute.
 *
 * @param c - The play context.
 * @returns The root state string.
 */
const stateOf = (c: Ctx) => part(c, 'root')?.getAttribute('data-state') ?? '';
/**
 * Measure an element's bounding box.
 *
 * @param el - The element to measure.
 * @returns The bounding rectangle.
 */
const box = (el: Element) => el.getBoundingClientRect();
/**
 * Compute an element's vertical centre.
 *
 * @param el - The element to measure.
 * @returns The vertical centre in pixels.
 */
const centre = (el: Element) => box(el).top + box(el).height / 2;
/**
 * Two elements that must agree: compared directly, never banded against a literal that drifts.
 *
 * @param a - The first value.
 * @param b - The second value.
 * @param tolerance - The allowed difference.
 * @param what - The assertion label.
 * @returns Nothing.
 */
const agrees = (a: number, b: number, tolerance: number, what: string) =>
  expect(Math.abs(a - b), what).toBeLessThanOrEqual(tolerance);
/**
 * Open the country panel from its trigger and assert it opened.
 *
 * @param ctx - The play context.
 * @returns Nothing.
 */
const openPanel = async (ctx: Ctx) => {
  await userEvent.click(trigger(ctx));
  await expect(panel(ctx).hidden, 'the panel is open').toBe(false);
};

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  /** The resting frame: the selector, the tel control, and the only value it is allowed to emit. */
  Default: async (ctx) => {
    const root = part(ctx, 'root')!;
    const ctl = control(ctx);
    const btn = trigger(ctx);
    await expect(root.getAttribute('data-ui'), 'the root carries the component hook').toBe('input-phone');
    // Trigger shows flag and calling code, whole; it opens the listbox.
    await expect(btn.getAttribute('aria-haspopup'), 'the trigger opens a listbox').toBe('listbox');
    await expect(btn.getAttribute('aria-expanded'), 'the resting panel is closed').toBe('false');
    await expect(btn.getAttribute('aria-label'), 'the trigger is named by its country and calling code').toBe('Country: United States +1');
    await expect(part(ctx, 'prefix')!.textContent, 'the calling code renders whole').toBe('+1');
    const flag = part(ctx, 'image') as HTMLImageElement;
    await expect(flag.getAttribute('alt'), 'the flag is named by its country, never an emoji').toBe('United States');
    await expect(flag.src.startsWith('data:image/svg+xml'), 'the flag is a bundled svg').toBe(true);
    // The declared control element and the keyboard its value needs.
    await expect(ctl.type, 'the control is a tel input').toBe('tel');
    await expect(ctl.getAttribute('inputmode'), 'the control raises the telephone keypad').toBe('tel');
    await expect(ctl.getAttribute('autocomplete'), 'the control asks for the national number').toBe('tel-national');
    await expect(ctl.getAttribute('enterkeyhint'), 'the keyboard key says what Enter does').toBe('done');
    await expect(part(ctx, 'label')!.getAttribute('for'), 'the label is bound to its control').toBe(ctl.id);
    await expect(ctl.placeholder, "the placeholder is the country's own example number").toBe('(201) 555-0123');
    await expect(panel(ctx).hidden, 'the panel is in every frame, closed').toBe(true);
    // Targets: the trigger and the control are 44x44 and 8 px apart.
    await motionSettled(ctx);
    anchored(box(btn).height, 'component.field.height', 1, { ...ctx, label: 'the trigger height' });
    anchored(box(ctl).height, 'component.field.height', 1, { ...ctx, label: 'the control height' });
    anchored(box(ctl).left - box(btn).right, 'space.2', 1, { ...ctx, label: 'the trigger-to-control gap' });
    // Rule 2: an incomplete number emits ""; only a valid one emits the E.164.
    emitted.length = 0;
    await userEvent.click(ctl);
    await userEvent.type(ctl, '4155551234');
    await expect(ctl.value, "the number formats as it is typed, in the country's own format").toBe('(415) 555-1234');
    await expect(emitted.at(-1), 'a complete number emits its E.164').toBe('+14155551234');
    await expect(emitted.filter((v) => v !== '').length, 'no partial or malformed string ever reaches the page').toBe(1);
    // Rule 5: an empty (or valid) control announces its blur.
    blurs.length = 0;
    await userEvent.tab();
    await expect(blurs.length, 'blurring a complete number announces the blur').toBe(1);
    await expect(revealed(root).revealed, revealed(root).why).toBe(true);
  },

  /** Open: the panel is the country list, opened by its own trigger. */
  Open: async (ctx) => {
    await openPanel(ctx);
    const list = items(ctx);
    await expect(trigger(ctx).getAttribute('aria-expanded'), 'the open panel is announced').toBe('true');
    await expect(panel(ctx).getAttribute('role'), 'the panel is a listbox').toBe('listbox');
    await expect(panel(ctx).getAttribute('aria-label'), 'the panel is named from the catalogue').toBe('Country');
    // Visible country text names each option; the flag carries no alt text.
    await expect(list.map((li) => li.getAttribute('data-country')), 'the items follow the declared order').toEqual(['BR', 'US', 'CA', 'FR', 'ES', 'AU']);
    await expect(list.map((li) => li.textContent?.trim()), 'an item renders its country name').toEqual(['Brazil', 'United States', 'Canada', 'France', 'Spain', 'Australia']);
    for (const li of list) {
      await expect(li.querySelector('[data-part="image"]')!.getAttribute('alt'), 'the flag is decoration: the visible name is the option name').toBe('');
    }
    await expect(list.filter((li) => li.getAttribute('aria-selected') === 'true').length, 'exactly one item is selected').toBe(1);
    await expect(list[1]!.getAttribute('aria-selected'), 'the selected item is the current country').toBe('true');
    // Current value row: data hook, brand ring and check glyph, not colour alone.
    await expect(list[1]!.getAttribute('data-selected'), 'the selected row carries its own hook').toBe('true');
    await expect(list.filter((li) => li.getAttribute('data-selected') === 'true').length, 'only one row is marked selected').toBe(1);
    await expect(list[1]!.querySelector('svg'), 'the selected row draws a check glyph').not.toBeNull();
    await expect(list[0]!.querySelector('svg'), 'an unselected row draws no check').toBeNull();
    await motionSettled(ctx);
    for (const li of list) {
      anchored(box(li).height, 'component.field.height', 1, { ...ctx, label: 'the item height' });
      anchored(box(li.querySelector('img')!).width, 'icon.size.lg', 1, { ...ctx, label: 'the flag keeps its token size' });
    }
    // focus entry: the selected item holds focus when the panel opens.
    await expect(ctx.canvasElement.ownerDocument.activeElement, 'focus enters on the selected item').toBe(list[1]!);
    // Arrows move the active item; Enter picks it and returns focus (rule 9).
    await userEvent.keyboard('{ArrowDown}');
    await userEvent.keyboard('{ArrowDown}');
    await expect(list[3]!.getAttribute('data-active'), 'the arrow keys move the active item').toBe('true');
    await expect(ctx.canvasElement.ownerDocument.activeElement, 'focus follows the active item').toBe(list[3]!);
    countryChanges.length = 0;
    await userEvent.keyboard('{Enter}');
    await expect(countryChanges, 'picking a country announces the choice').toEqual(['FR']);
    await expect(panel(ctx).hidden, 'picking an item closes the panel').toBe(true);
    await expect(ctx.canvasElement.ownerDocument.activeElement, 'focus returns to the control').toBe(control(ctx));
    await expect(part(ctx, 'prefix')!.textContent, 'the trigger shows the new calling code').toBe('+33');
    await expect(trigger(ctx).getAttribute('aria-label'), 'the trigger is re-named by the new country').toBe('Country: France +33');
    // Escape closes and returns focus to the trigger.
    await openPanel(ctx);
    await userEvent.keyboard('{Escape}');
    await expect(panel(ctx).hidden, 'Escape closes the panel').toBe(true);
    await expect(ctx.canvasElement.ownerDocument.activeElement, 'Escape returns focus to the trigger').toBe(trigger(ctx));
    // An outside pointerdown detaches the panel; a press on the trigger does not.
    await openPanel(ctx);
    fireEvent.pointerDown(trigger(ctx));
    await expect(panel(ctx).hidden, 'a press on the trigger does not detach the layer').toBe(false);
    fireEvent.pointerDown(ctx.canvasElement.ownerDocument.body);
    await expect(panel(ctx).hidden, 'a tap outside detaches the layer').toBe(true);
    // Focus leaving the component dismisses the panel, so Tab never strands it.
    await openPanel(ctx);
    fireEvent.focusOut(part(ctx, 'root')!, { relatedTarget: ctx.canvasElement.ownerDocument.body });
    await expect(panel(ctx).hidden, 'focus leaving the component dismisses the panel').toBe(true);
    await expect(stateOf(ctx), 'the dismissed root reports closed').toContain('closed');
  },

  /** Closed: the resting panel, and the trigger that opens it. */
  Closed: async (ctx) => {
    await expect(panel(ctx).hidden, 'the resting panel is hidden').toBe(true);
    await expect(trigger(ctx).getAttribute('aria-expanded'), 'the resting trigger says it is closed').toBe('false');
    await expect(stateOf(ctx), 'the closed state is on the root').toContain('closed');
    await motionSettled(ctx);
    await expect(revealed(panel(ctx)).revealed, 'a closed panel paints nothing').toBe(false);
    await openPanel(ctx);
    await expect(stateOf(ctx), 'the same root reports the open state').toContain('open');
  },

  /** Focused: the control holds focus; the panel is the trigger's to open, not the field's. */
  Focused: async (ctx) => {
    const ctl = control(ctx);
    await userEvent.click(ctl);
    await expect(stateOf(ctx), 'the focused state is on the root').toContain('focused');
    await expect(ctx.canvasElement.ownerDocument.activeElement, 'the control holds focus').toBe(ctl);
    await expect(panel(ctx).hidden, 'focusing the control does not open the panel').toBe(true);
    // Typing formats as you type; only a complete number is emitted.
    emitted.length = 0;
    await userEvent.type(ctl, '4155551234');
    await expect(ctl.value, 'the typed number is formatted in the country format').toBe('(415) 555-1234');
    await expect(emitted.at(-1), 'the complete number emits its E.164').toBe('+14155551234');
  },

  /** Incomplete: possible, not yet valid. No error before the first blur, and no blur announced. */
  Incomplete: async (ctx) => {
    const ctl = control(ctx);
    const helper = part(ctx, 'helper')!;
    await expect(stateOf(ctx), 'the incomplete state is on the root').toContain('incomplete');
    await expect(ctl.value, 'the partial number renders in its own format').toBe('(11) 912');
    await expect(ctl.getAttribute('aria-invalid'), 'an incomplete number shows no error before the blur').toBeNull();
    await expect(helper.hidden, 'nothing is said before the first blur').toBe(true);
    // Rule 5: blur does not fire while the control holds a non-empty incomplete number.
    blurs.length = 0;
    await userEvent.click(ctl);
    await userEvent.tab();
    await expect(blurs.length, 'an incomplete number does not announce its blur').toBe(0);
    await expect(stateOf(ctx), 'after the blur the incomplete number is invalid').toContain('invalid');
    await expect(ctl.getAttribute('aria-invalid'), 'the incomplete number is now announced invalid').toBe('true');
    // An EMPTY control does announce its blur.
    emitted.length = 0;
    await userEvent.clear(ctl);
    await expect(ctl.value, 'clearing leaves the control empty').toBe('');
    await expect(emitted.at(-1), 'an empty control emits the empty string').toBe('');
    await userEvent.tab();
    await expect(blurs.length, 'an empty control announces its blur').toBe(1);
  },

  /** Invalid: complete-length and refuted -- and rule 2 holds whatever the reader types next. */
  Invalid: async (ctx) => {
    const ctl = control(ctx);
    await expect(stateOf(ctx), 'a refuted number puts the frame in its invalid state').toContain('invalid');
    await expect(ctl.getAttribute('aria-invalid'), 'the refuted number is announced invalid').toBe('true');
    await expect(ctl.value.replace(/\D/g, ''), 'the national digits are all there, with the NANP 1 consumed').toBe('1617244802');
    emitted.length = 0;
    // Rule 2: emit a full valid E.164 or ""; never partial or malformed strings.
    await userEvent.click(ctl);
    await userEvent.keyboard('{Backspace}');
    await userEvent.type(ctl, '2');
    await userEvent.keyboard('{Backspace}{Backspace}');
    await expect(emitted.length, 'the edits emitted something').toBeGreaterThan(1);
    for (const value of emitted) {
      await expect(value === '' || (parsePhoneNumberFromString(value)?.isValid() ?? false),
        `${JSON.stringify(value)} is the empty string or a number isValid() accepts`).toBe(true);
    }
  },

  /** Error: the page's own message wins the helper, and the success message has its own part. */
  Error: async (ctx) => {
    const helper = part(ctx, 'helper')!;
    await expect(stateOf(ctx), 'the error state is on the root').toContain('error');
    await expect(control(ctx).getAttribute('aria-invalid'), 'a page error is announced invalid').toBe('true');
    await expect(helper.hidden, 'the page message is shown').toBe(false);
    await expect(helper.textContent, "the page's message is the one shown").toBe('This number is not reachable');
    await expect(helper.getAttribute('data-tone'), 'the message is in the error tone').toBe('error');
    await expect(part(ctx, 'status')!.hidden, 'the status part says nothing here').toBe(true);
  },

  /** Disabled: the control and the trigger are inert, and the panel never opens. */
  Disabled: async (ctx) => {
    const ctl = control(ctx);
    await expect(stateOf(ctx), 'the disabled state is on the root').toContain('disabled');
    await expect(ctl.disabled, 'a disabled control is not focusable').toBe(true);
    await expect(trigger(ctx).disabled, 'a disabled trigger is inert').toBe(true);
    ctl.focus();
    await expect(ctl.ownerDocument.activeElement, 'a disabled control refuses focus').not.toBe(ctl);
    emitted.length = 0;
    countryChanges.length = 0;
    await userEvent.click(trigger(ctx));
    await expect(panel(ctx).hidden, 'the panel never opens while disabled').toBe(true);
    await expect(emitted, 'a disabled field emits nothing').toEqual([]);
    await expect(countryChanges, 'a disabled selector changes nothing').toEqual([]);
  },

  /** Geometry: the field row, the dropdown under its trigger, and the sheet's own variables. */
  Geometry: async (ctx) => {
    const ctl = control(ctx);
    const btn = trigger(ctx);
    const flag = part(ctx, 'image') as HTMLImageElement;
    // The field box is the control's; the row around it draws none.
    await motionSettled(ctx);
    await expect(getComputedStyle(ctl).borderTopWidth, 'the control draws its own border').toBe('1px');
    await expect(getComputedStyle(part(ctx, 'root')!).borderTopWidth, 'the root draws no second border').toBe('0px');
    // Flag keeps the icon token at aspect ratio, centred on the trigger's first line.
    anchored(box(flag).width, 'icon.size.lg', 1, { ...ctx, label: 'the flag width' });
    agrees(centre(flag), centre(btn), 1, 'the flag centre against the trigger centre');
    // The panel anchors under the field row, capped by the sheet-height token.
    await openPanel(ctx);
    const list = panel(ctx);
    await expect(list.parentElement, 'the panel portals to the document body').toBe(docOf(ctx).body);
    await expect(getComputedStyle(list).position, 'the panel is a fixed anchored popover').toBe('fixed');
    anchored(parseFloat(getComputedStyle(list).maxHeight), 'component.sheet.height.max', 1, { ...ctx, label: 'the panel is bounded' });
    const edge = anchorPx(ctx, 'space.2');
    const viewportWidth = docOf(ctx).defaultView?.innerWidth ?? 0;
    const clamped = Math.max(edge, Math.min(box(btn).left, viewportWidth - box(list).width - edge));
    agrees(box(list).left, clamped, 1, 'the panel against its field row');
    anchored(box(list).top - box(btn).bottom, 'space.1', 1, { ...ctx, label: 'the panel hangs under its field row' });
    await expect(getComputedStyle(list).overscrollBehaviorY, 'a scroll inside the panel never chains into the page').toBe('contain');
    // The open transition settles: the panel is fully painted, not part-way in.
    await waitFor(async () => { await expect(Number(getComputedStyle(list).opacity), 'the panel settles opaque').toBe(1); });
  },

  /** Countries: one row per country, each with its own calling code and a valid national number. */
  Countries: async (ctx) => {
    const rows = Array.from(ctx.canvasElement.querySelectorAll('[data-countries] [data-ui="input-phone"]')) as HTMLElement[];
    await expect(rows.length, 'one row per country').toBe(6);
    const codes = ['BR', 'US', 'CA', 'FR', 'ES', 'AU'];
    const calling: Record<string, string> = { BR: '+55', US: '+1', CA: '+1', FR: '+33', ES: '+34', AU: '+61' };
    for (let i = 0; i < codes.length; i++) {
      const prefix = rows[i]!.querySelector('[data-part="prefix"]') as HTMLElement;
      const ctl = rows[i]!.querySelector('[data-part="control"]') as HTMLInputElement;
      const root = rows[i]!;
      await expect(prefix.textContent, `the ${codes[i]} row shows its calling code`).toBe(calling[codes[i]!]);
      await expect(root.getAttribute('data-state') ?? '', `the ${codes[i]} row holds a valid number`).not.toContain('invalid');
      await expect((ctl.value.match(/\d/g) ?? []).length, `the ${codes[i]} row renders every digit`).toBe([11, 10, 10, 9, 9, 9][i]!);
    }
    const valueOf = (i: number) => (rows[i]!.querySelector('[data-part="control"]') as HTMLInputElement).value;
    const controlOf = (i: number) => rows[i]!.querySelector('[data-part="control"]') as HTMLInputElement;
    const prefixOf = (i: number) => rows[i]!.querySelector('[data-part="prefix"]') as HTMLElement;
    // API E.164 carries no trunk prefix: show national digits and local grouping.
    await expect(valueOf(1), 'the US row renders in the NANP format').toBe('(415) 555-1234');
    await expect(valueOf(4), 'the Spanish row groups its nine digits').toBe('612 34 56 78');
    await expect(valueOf(3), 'the French row shows the national digits a stored E.164 carries').toBe('612345678');
    // Rule 13: the trunk prefix is accepted when typed and DROPPED from the E.164.
    const typeInto = async (i: number, text: string) => {
      emitted.length = 0;
      await userEvent.clear(controlOf(i));
      await userEvent.type(controlOf(i), text);
      await waitFor(async () => { await expect(emitted.filter((v) => v !== '').length, `typing ${text}`).toBe(1); });
      return emitted.at(-1);
    };
    await expect(await typeInto(3, '0612345678'), 'France: the typed trunk 0 is dropped from the E.164').toBe('+33612345678');
    await expect(await typeInto(5, '0412345678'), 'Australia: the typed trunk 0 is dropped from the E.164').toBe('+61412345678');
    await expect(await typeInto(4, '612345678'), 'Spain has no trunk prefix: its nine digits are the number').toBe('+34612345678');
    // Rule 11: a typed international number switches the selector when listed.
    countryChanges.length = 0;
    await expect(await typeInto(1, '0033612345678'), 'the international number emits its own E.164').toBe('+33612345678');
    await expect(prefixOf(1).textContent, 'the selector switched to France').toBe('+33');
    await expect(countryChanges, 'the switch is announced').toEqual(['FR']);
  },
};
