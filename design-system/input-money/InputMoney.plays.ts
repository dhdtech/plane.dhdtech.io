/** Play functions for the InputMoney stories. */
// Geometry is a BAND around a declared reference, never a one-sided compare.
import { expect, userEvent } from 'storybook/test';
import { anchored, anchorPx, revealed, motionSettled } from '../core/_kit/visual';
import { log } from './InputMoney.fixtures';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
/**
 * Return the document owning the story canvas.
 *
 * @param ctx - story play context.
 * @returns the canvas owner document.
 */
const docOf = (ctx: Ctx) => ctx.canvasElement.ownerDocument;
/**
 * Return the element's bounding box.
 *
 * @param el - element to measure.
 * @returns the element's bounding rectangle.
 */
const box = (el: Element) => el.getBoundingClientRect();
/**
 * Find a named part in the story canvas.
 *
 * @param ctx - story play context.
 * @param name - part name to query.
 * @returns the matching element.
 */
const part = <T extends HTMLElement>(ctx: Ctx, name: string): T => {
  const el = ctx.canvasElement.querySelector<T>(`[data-part="${name}"]`);
  expect(el, `the ${name} part is in the frame`).not.toBeNull();
  return el as T;
};
/**
 * Normalise the non-breaking spaces that Intl emits.
 *
 * @param text - text to normalise.
 * @returns the text with spaces replaced by a plain space.
 */
const plain = (text: string): string => text.replace(/[  ]/g, ' ');

/**
 * Assert two measured values agree within tolerance.
 *
 * @param a - first measured value.
 * @param b - second measured value.
 * @param tolerance - allowed difference.
 * @param label - assertion label.
 */
const near = (a: number, b: number, tolerance: number, label: string): void => {
  expect(Math.abs(a - b), label).toBeLessThanOrEqual(tolerance);
};

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  /** The resting frame: the number 2000 rendered as the locale's money, and the value stays a number. */
  Default: async (ctx) => {
    const root = part<HTMLElement>(ctx, 'root');
    const label = part<HTMLLabelElement>(ctx, 'label');
    const control = part<HTMLInputElement>(ctx, 'control');
    const helper = part<HTMLElement>(ctx, 'helper');
    const affix = part<HTMLElement>(ctx, 'affix');
    expect(root.getAttribute('data-ui')).toBe('input-money');
    expect(label.getAttribute('for')).toBe(control.id);
    expect(label.textContent).toContain('Project budget');

    // Contract effect: 2000 renders as $ 2,000.00 and the emitted value stays 2000.
    expect(plain(control.value), 'the value renders in the country currency format').toBe('$ 2,000.00');
    expect(control.getAttribute('inputmode')).toBe('decimal');
    // Affix is the ISO code, never a second symbol beside the one Intl added.
    expect(affix.textContent?.trim()).toBe('USD');
    // ISO code tells USD/CAD/AUD apart; it is not hidden and joins aria-describedby.
    expect(affix.getAttribute('aria-hidden'), 'the currency code is not hidden from assistive tech').toBeNull();
    expect(control.getAttribute('aria-describedby')?.split(' '), "the currency code is the control's description").toContain(affix.getAttribute('id'));
    await motionSettled(ctx);
    anchored(parseFloat(getComputedStyle(control).fontSize), 'font-size-base', 0.5, { ...ctx, label: 'the control font size' });

    expect(control.getAttribute('aria-describedby')?.split(' '), "the helper is the control's description").toContain(helper.getAttribute('id'));
    expect(helper.textContent).toContain('Per workspace, before tax');

    // Formats on every keystroke; emits a number, never the formatted text.
    log.emitted.length = 0;
    await userEvent.clear(control);
    await userEvent.type(control, '1234.56');
    expect(plain(control.value), 'the whole part groups as the reader types').toBe('$ 1,234.56');
    expect(log.emitted.at(-1), 'onChange emits a number').toBe(1234.56);
    expect(typeof log.emitted.at(-1), 'never a formatted string').toBe('number');
    await userEvent.tab();
    expect(control.getAttribute('aria-invalid'), 'a number that round-trips is valid').toBeNull();

    anchored(Math.min(box(control).width, 44), 44, 1, { ...ctx, label: 'the control clears the touch floor in width' });
    anchored(box(control).height, 'component-field-height', 1, { ...ctx, label: 'the control height' });
    expect(revealed(control).revealed, revealed(control).why).toBe(true);

    const doc = docOf(ctx);
    anchored(doc.documentElement.scrollWidth, doc.documentElement.clientWidth, 1, {
      ...ctx,
      label: 'no input makes the page scroll sideways',
    });
  },

  /** Disabled: out of the tab order, emitting nothing, carrying the success state. */
  Disabled: async (ctx) => {
    const root = part<HTMLElement>(ctx, 'root');
    const control = part<HTMLInputElement>(ctx, 'control');
    const helper = part<HTMLElement>(ctx, 'helper');
    expect(control.disabled).toBe(true);
    expect(root.getAttribute('data-state')).toContain('disabled');
    control.focus();
    expect(docOf(ctx).activeElement).not.toBe(control);
    expect(helper.getAttribute('data-tone')).toBe('success');
    expect(helper.textContent).toContain('Saved!');
    expect(helper.querySelector('[role="status"]')).not.toBeNull();
    log.emitted.length = 0;
    await userEvent.type(control, '1').catch(() => undefined);
    expect(log.emitted.length).toBe(0);
  },

  /** Invalid: a text that does not round-trip at `precision` decimals -- reported on every keystroke. The
   *  play ENDS on the rejected text, so the frame the story is baselined on carries data-state="invalid". */
  Invalid: async (ctx) => {
    const root = part<HTMLElement>(ctx, 'root');
    const control = part<HTMLInputElement>(ctx, 'control');
    const helper = part<HTMLElement>(ctx, 'helper');
    log.emitted.length = 0;

    // Letters are ignored: a numeric field never accepts them, so no error text exists.
    await userEvent.clear(control);
    await userEvent.type(control, 'abc');
    expect(control.value, 'a numeric field never holds a letter').toBe('');
    expect(control.getAttribute('aria-invalid'), 'and refusing it is not an error state').toBeNull();
    expect(helper.textContent).toContain('Per workspace, before tax');

    // Too many decimals: tooManyDecimals; LAST entry leaves the resting frame invalid.
    await userEvent.clear(control);
    await userEvent.type(control, '12.345');
    expect(control.getAttribute('aria-invalid'), 'money reports a text that does not round-trip as it is typed').toBe('true');
    expect(root.getAttribute('data-state')).toContain('invalid');
    expect(helper.getAttribute('data-tone')).toBe('error');
    expect(helper.textContent).toContain('At most 2 decimal places');
    expect(plain(control.value), 'the rejected text is preserved, not silently repaired').toBe('$ 12.345');
    expect(log.emitted.at(-1), 'an invalid text emits no number').toBeNull();
  },

  /** Error: the consumer's message colours the frame; the value keeps its own text. */
  Error: async (ctx) => {
    const root = part<HTMLElement>(ctx, 'root');
    const control = part<HTMLInputElement>(ctx, 'control');
    const helper = part<HTMLElement>(ctx, 'helper');
    expect(root.getAttribute('data-state')).toContain('error');
    expect(control.getAttribute('aria-invalid')).toBe('true');
    expect(helper.getAttribute('data-tone')).toBe('error');
    expect(helper.textContent).toContain('Over the approved budget');
    expect(plain(control.value)).toBe('$ 2,000.00');
    expect(control.checkValidity(), 'a consumer error also blocks the submit').toBe(false);
  },

  /** Geometry: the affix shares the control's row, and the row hugs the number: the cluster is as wide as
   *  its label or helper, so a row that filled it would strand the currency code from its own amount. */
  Geometry: async (ctx) => {
    const root = part<HTMLElement>(ctx, 'root');
    const control = part<HTMLInputElement>(ctx, 'control');
    const affix = part<HTMLElement>(ctx, 'affix');
    const row = control.parentElement as HTMLElement;
    await motionSettled(ctx);
    anchored((box(row).left + box(row).right) / 2, box(root).width / 2, (box(root).width - box(row).width) / 2, { ...ctx, label: 'the row hugs the number, never the cluster' });
    near(box(control).left, box(row).left, 1, 'the control against its own row');
    near(box(affix).right, box(row).right, 1, 'the affix against the trailing edge');
    near(
      box(affix).top + box(affix).height / 2,
      box(control).top + box(control).height / 2,
      1,
      'the affix centre against the control centre',
    );
    // text: whole -- the ISO code never gives way to an ellipsis.
    expect(getComputedStyle(affix).textOverflow).not.toBe('ellipsis');
    anchored(affix.scrollWidth, affix.clientWidth, 1, { ...ctx, label: 'the whole ISO code against its own box' });
    // The control owns the field box, so the row beside it draws no second border.
    expect(parseFloat(getComputedStyle(row).borderTopWidth)).toBe(0);
    anchored(control.scrollWidth, control.clientWidth, 1, { ...ctx, label: 'the field is never the scroll container' });
    anchored(Math.min(box(root).height, anchorPx(ctx, 'component-field-height')), anchorPx(ctx, 'component-field-height'), 1, { ...ctx, label: 'the root clears the field height it declares' });
    anchored(box(control).height, 'component-field-height', 1, { ...ctx, label: 'the control height' });
  },

  /** Countries: one valid formatted value per country, and the value under it stays the same number. */
  Countries: async (ctx) => {
    const doc = docOf(ctx);
    const controls = Array.from(doc.querySelectorAll<HTMLInputElement>('[data-part="control"]'));
    const codes = ['BR', 'US', 'CA', 'FR', 'ES', 'AU'];
    expect(controls.length, 'one field per country').toBe(codes.length);

    // Same number in six locales; Intl spacing normalised across group separators.
    const rendered = ['R$ 1.234,56', '$ 1,234.56', '$ 1,234.56', '1 234,56 \u20ac', '1234,56 \u20ac', '$ 1,234.56'];
    codes.forEach((code, i) => {
      expect(plain(controls[i]!.value), `the ${code} format`).toBe(rendered[i]);
    });
    const affixes = Array.from(doc.querySelectorAll<HTMLElement>('[data-part="affix"]'));
    expect(affixes.map((a) => a.textContent?.trim())).toEqual(['BRL', 'USD', 'CAD', 'EUR', 'EUR', 'AUD']);

    // Rule 3: each locale's separators parse and the text renders in its locale format.
    log.emitted.length = 0;
    const us = controls[1]!;
    await userEvent.clear(us);
    await userEvent.type(us, '1234.56');
    expect(log.emitted.at(-1), "the locale's own text emits the number it means").toBe(1234.56);
    expect(typeof log.emitted.at(-1)).toBe('number');
    expect(plain(us.value), 'and renders back in the same format').toBe('$ 1,234.56');

    // Rule 3 ambiguity: a lone separator is the decimal when nothing else decides.
    await userEvent.clear(us);
    await userEvent.type(us, '12,5');
    expect(log.emitted.at(-1), 'a lone comma is read as the decimal').toBe(12.5);
    expect(plain(us.value), 'and is rendered as the locale decimal').toBe('$ 12.5');
  },
};
