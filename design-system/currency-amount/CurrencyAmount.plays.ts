/**
 * CurrencyAmount Storybook plays: state, locale formatting, and geometry assertions.
 */
import { expect, userEvent } from 'storybook/test';
import { anchorPx, anchored, revealed, motionSettled } from '../core/_kit/visual';
import { localeOf } from '../core/_shared/locale/core';
import { countriesArgs, reset, values } from './CurrencyAmount.fixtures';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
/**
 * Find a named part in the canvas.
 *
 * @param c - Play context.
 * @param part - Part name.
 * @returns The part element, or null.
 */
const q = (c: Ctx, part: string) => c.canvasElement.querySelector(`[data-part="${part}"]`) as HTMLElement | null;
/**
 * Return the currency amount root element.
 *
 * @param c - Play context.
 * @returns The root element.
 */
const rootOf = (c: Ctx) => q(c, 'root')!;
/**
 * Read the root data-state attribute.
 *
 * @param c - Play context.
 * @returns The state token string.
 */
const stateOf = (c: Ctx) => rootOf(c).getAttribute('data-state') ?? '';
/**
 * Return the amount input element.
 *
 * @param c - Play context.
 * @returns The control input element.
 */
const controlOf = (c: Ctx) => q(c, 'control') as HTMLInputElement;
/**
 * Return the field element.
 *
 * @param c - Play context.
 * @returns The field element.
 */
const fieldOf = (c: Ctx) => q(c, 'field')!;
/**
 * Return the lock element when present.
 *
 * @param c - Play context.
 * @returns The lock element, or null.
 */
const lockOf = (c: Ctx) => q(c, 'lock') as HTMLElement | null;
/**
 * Return the rate input element when present.
 *
 * @param c - Play context.
 * @returns The rate input, or null.
 */
const rateInputOf = (c: Ctx) => c.canvasElement.querySelector('input[data-part="rate"]') as HTMLInputElement | null;
/**
 * Keep digits and separators, ignoring symbol spacing.
 *
 * @param text - Rendered value text.
 * @returns Digits and separators only.
 */
const figures = (text: string | null | undefined) => (text ?? '').replace(/[^\d.,]/g, '');
/**
 * Remove all whitespace flavours from a rendered string.
 *
 * @param text - Rendered value text.
 * @returns String with spaces removed.
 */
const tight = (text: string | null | undefined) => (text ?? '').replace(/[\s   ]/g, '');
/**
 * Format an amount with Intl currency formatting for the locale.
 *
 * @param locale - Locale code.
 * @param currency - Currency code.
 * @param value - Numeric amount.
 * @returns Formatted currency string.
 */
const expected = (locale: string, currency: string, value: number) =>
  new Intl.NumberFormat(locale, { style: 'currency', currency }).format(value);
/**
 * Compare an amount against Intl output for the winning locale.
 *
 * @param locale - Locale code.
 * @param currency - Currency code.
 * @param value - Numeric amount.
 * @returns Whitespace-free Intl formatted amount.
 */
const inLocale = (locale: string, currency: string, value: number) => tight(expected(locale, currency, value));
/**
 * Return the currency symbol Intl places for the locale.
 *
 * @param locale - Locale code.
 * @param currency - Currency code.
 * @returns The currency symbol.
 */
const symbolOf = (locale: string, currency: string) =>
  new Intl.NumberFormat(locale, { style: 'currency', currency }).formatToParts(1).find((p) => p.type === 'currency')!.value;

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  /** The resting frame: a posted record -- the rate is locked, the lock is drawn and the base is the API's. */
  Default: async (ctx) => {
    const root = rootOf(ctx);
    await expect(root, 'the root is in the frame').not.toBeNull();
    await motionSettled(ctx);
    await expect(revealed(root).revealed, revealed(root).why).toBe(true);
    await expect(stateOf(ctx), 'a locked rate is read-only').toContain('read-only');
    const control = controlOf(ctx);
    await expect(control.tagName, 'the control is the amount entry').toBe('INPUT');
    await expect(control.readOnly, 'an entered amount is read-only while the value is in the frame').toBe(true);
    // The entry renders in the locale format Intl gives en-US for BRL.
    await expect(tight(control.value), 'the entered amount is formatted for the locale').toBe(inLocale('en-US', 'BRL', 2000));
    await expect(tight(control.value), 'with the currency symbol Intl places').toContain(symbolOf('en-US', 'BRL'));
    // M8: a decimal keyboard, and a font that never makes the phone zoom on focus.
    await expect(control.getAttribute('inputmode')).toBe('decimal');
    await expect(control.getAttribute('autocomplete')).toBe('off');
    await expect(control.getAttribute('enterkeyhint')).toBe('done');
    await expect(parseFloat(getComputedStyle(control).fontSize), 'the control renders at 16px or more').toBeGreaterThanOrEqual(anchorPx(ctx, 'font-size.base'));
    // The three quantities are all present and the rate row carries its lock.
    await expect(q(ctx, 'rate')!.textContent, 'the applied rate is rendered').toBe('5.4321');
    await expect(lockOf(ctx)!.hasAttribute('hidden'), 'a locked rate draws its lock').toBe(false);
    await expect(tight(q(ctx, 'value')!.textContent), 'the derived amount is the API base, not value * rate').toBe(
      inLocale('en-US', 'USD', 372.4),
    );
    await expect(q(ctx, 'source')!.textContent, 'and it is labelled as the server amount').toBe('Confirmed');
    anchored(fieldOf(ctx).getBoundingClientRect().height, 44, 0.5, { ...ctx, label: 'the rate row height' });
    anchored(control.getBoundingClientRect().height, 44, 0.5, { ...ctx, label: 'the control height' });
  },

  /** Read-only: the rate is text beside its lock, and the derived amount is frozen with it. */
  ReadOnly: async (ctx) => {
    await expect(stateOf(ctx), 'the read-only state is on the root').toContain('read-only');
    await expect(controlOf(ctx).readOnly, 'a locked control is read-only, never merely styled').toBe(true);
    await expect(rateInputOf(ctx), 'a posted rate is not an editable field').toBeNull();
    await expect(q(ctx, 'rate')!.textContent, 'it renders as its own text').toBe('5.4321');
    await expect(lockOf(ctx)!.hasAttribute('hidden'), 'the lock is drawn beside the rate').toBe(false);
    await expect(q(ctx, 'source')!.textContent).toBe('Confirmed');
  },

  /** Disabled: nothing in the frame takes an edit, and the derived amount stays on screen. */
  Disabled: async (ctx) => {
    await expect(stateOf(ctx), 'the disabled state is on the root').toContain('disabled');
    await expect(controlOf(ctx).disabled, 'a disabled control refuses the entry').toBe(true);
    await expect(rateInputOf(ctx), 'and offers no rate field either').toBeNull();
    controlOf(ctx).focus();
    await expect(ctx.canvasElement.ownerDocument.activeElement, 'a disabled control refuses focus').not.toBe(controlOf(ctx));
    await expect(q(ctx, 'value')!.textContent, 'the amount already derived stays readable').not.toBe('');
  },

  /** Invalid: a malformed entry and an over-precise one are different faults with different messages. */
  Invalid: async (ctx) => {
    reset();
    await expect(rateInputOf(ctx), 'an unposted record offers its rate as a field').not.toBeNull();
    await expect(q(ctx, 'source')!.textContent, 'and with no server amount the derived one is the preview').toBe('Preview');
    await expect(tight(q(ctx, 'value')!.textContent), 'value * rate, in the base currency').toBe(inLocale('en-US', 'USD', 2000 * 5.4321));
    const control = controlOf(ctx);
    // Extra decimals trip the error state and name the precision cap.
    await userEvent.clear(control);
    await userEvent.type(control, '12.345');
    await expect(stateOf(ctx), 'too many decimals is the error state').toContain('error');
    await expect(q(ctx, 'helper')!.textContent, 'and the helper states the cap').toContain('At most 2 decimal places');
    // A numeric field keeps only numeric input; typing abc leaves it empty.
    await userEvent.clear(control);
    await userEvent.type(control, 'abc');
    await expect(control.value, 'a numeric field never holds a letter').toBe('');
    await expect(stateOf(ctx), 'refusing a letter is not the invalid state').not.toContain('invalid');
    await expect(stateOf(ctx)).not.toContain('error');
    await expect(q(ctx, 'value')!.textContent, 'nothing typed derives nothing').toBe('');
    // A value that round-trips emits the number, never the formatted string.
    await userEvent.clear(control);
    await userEvent.type(control, '1250.5');
    await expect(stateOf(ctx), 'a good entry carries no fault').not.toContain('invalid');
    await expect(values[values.length - 1], 'onChange emits a number').toBe(1250.5);
    await expect(typeof values[values.length - 1], 'and never a formatted string').toBe('number');
    // A negative amount is signalled by its sign, never tint alone.
    await userEvent.clear(control);
    await userEvent.type(control, '-1250.5');
    await expect(control.value, 'the sign is a character in the amount').toMatch(/[-\u2212]/);
    await expect(control.getAttribute('data-negative'), 'and the entered amount states it').toBe('true');
    await expect(q(ctx, 'value')!.getAttribute('data-negative'), 'the derived amount carries it too').toBe('true');
    await expect(values[values.length - 1], 'the emitted value is negative').toBe(-1250.5);
  },

  /** Error: the server refused the rate; the refusal is shown and the entry stays where it was. */
  Error: async (ctx) => {
    await expect(stateOf(ctx), 'a refused rate is the error state').toContain('error');
    const refusal = q(ctx, 'refusal')!;
    await expect(refusal.hidden, 'the refusal part renders').toBe(false);
    await expect(refusal.textContent, 'with the message the contract names').toBe('The rate could not be applied.');
    await expect(refusal.getAttribute('role'), 'and it is announced').toBe('alert');
    // One announcement: the refusal owns the sentence; the helper does not repeat it.
    const helper = q(ctx, 'helper')!;
    await expect(helper.textContent, 'the helper does not repeat the refusal sentence').not.toBe('The rate could not be applied.');
    await expect(helper.querySelector('[role="alert"]'), 'and is not a second live region of it').toBeNull();
    await expect(helper.getAttribute('data-tone'), 'the helper is not painted as the error tone').toBe('helper');
    // The entry stays: a refused rate does not clear the amount.
    await expect(tight(controlOf(ctx).value), 'the entered amount is untouched').toBe(inLocale('en-US', 'BRL', 2000));
    await expect(q(ctx, 'source')!.textContent, 'and the derived amount is still the API base').toBe('Confirmed');
  },

  /** Required: the label row carries the field cluster's own `*`, and the control states it for real. */
  Required: async (ctx) => {
    const control = controlOf(ctx);
    await expect(control.required, 'the control states it is required').toBe(true);
    await expect(control.getAttribute('aria-required'), 'and says so to assistive tech').toBe('true');
    // The mark is the field cluster glyph, outside the truncating text and aria-hidden.
    const mark = rootOf(ctx).querySelector('[data-marker="symbol"]') as HTMLElement | null;
    await expect(mark, 'the required mark is in the frame').not.toBeNull();
    await expect(mark!.hidden, 'and is shown').toBe(false);
    await expect(mark!.textContent, 'drawn as the field cluster\'s bare asterisk').toBe('*');
    await expect(mark!.getAttribute('aria-hidden'), 'decoration, never part of the accessible name').toBe('true');
  },

  /** Geometry: the rows share one inline start, and the lock fills the slot it is drawn in. */
  Geometry: async (ctx) => {
    await motionSettled(ctx);
    const control = controlOf(ctx).getBoundingClientRect();
    const field = fieldOf(ctx).getBoundingClientRect();
    const lock = lockOf(ctx)!.getBoundingClientRect();
    const rate = q(ctx, 'rate')!.getBoundingClientRect();
    // The two full-width rows are one column: their widths must agree.
    anchored(field.width, control.width, 1, { ...ctx, label: 'the rate row width against the control width' });
    anchored(control.width, field.width, 1, { ...ctx, label: 'the column has extent to measure' });
    anchored(lock.width * lock.height, anchorPx(ctx, 'icon.size.sm') * anchorPx(ctx, 'icon.size.sm'), 1, { ...ctx, label: 'the lock is drawn' });
    // On the rate line, the lock centre must agree with the rate centre.
    anchored(lock.top + lock.height / 2, rate.top + rate.height / 2, 2, { ...ctx, label: 'the lock centre against the rate centre' });
    anchored(lock.left - field.left, 'space.2', 1, { ...ctx, label: 'the lock leads its row' });
    anchored((lock.left + lock.right) / 2, (field.left + field.right) / 2, (field.width - lock.width) / 2 + 1, { ...ctx, label: 'and stays inside it' });
    // Rate value and derived amount are one line each, never squeezed or scrolled.
    for (const part of ['rate', 'value', 'source']) {
      const el = q(ctx, part)!;
      await expect(getComputedStyle(el).textOverflow, `${part} never ellipsises`).not.toBe('ellipsis');
      anchored(el.scrollWidth, el.clientWidth, 1, { ...ctx, label: `${part} is never clipped by its own box` });
    }
    anchored(field.width, control.width, 1, { ...ctx, label: 'the rate row fills the column' });
  },

  /** Countries: the same numbers read in each country's own format, symbol side and separators. */
  Countries: async (ctx) => {
    const host = ctx.canvasElement.querySelector('[data-countries]') as HTMLElement | null;
    await expect(host, 'the countries frame is in the story').not.toBeNull();
    const roots = Array.from(host!.querySelectorAll('[data-part="root"]')) as HTMLElement[];
    // One entry per supported country, with the same value in each.
    const wanted = ['BR', 'US', 'CA', 'FR', 'ES', 'AU'] as const;
    await expect(roots.length, 'one entry per country').toBe(wanted.length);
    const seen: string[] = [];
    for (const [index, code] of wanted.entries()) {
      const scope = roots[index];
      const control = scope.querySelector('[data-part="control"]') as HTMLInputElement;
      const value = scope.querySelector('[data-part="value"]') as HTMLElement;
      const { country, currency, baseCurrency } = countriesArgs[code] as { country: string; currency: string; baseCurrency: string };
      const locale = localeOf(country as never);
      seen.push(figures(control.value));
      await expect(figures(control.value), `${code} formats its entry through Intl for ${locale}`).toBe(
        figures(expected(locale, currency, 2000)),
      );
      await expect(figures(value.textContent), `${code} derives its base amount in the same locale`).toBe(
        figures(expected(locale, baseCurrency, 372.4)),
      );
      await expect(tight(control.value), `${code} carries the symbol Intl places`).toContain(symbolOf(locale, currency));
      await expect(scope.getAttribute('data-state'), `${code} renders a resting frame`).not.toContain('error');
    }
    // The separators are the country's: pt-BR groups with '.' and decimals with ','.
    await expect(seen[0], 'pt-BR groups with a dot').toBe('2.000,00');
    await expect(seen[1], 'en-US groups with a comma').toBe('2,000.00');
    await expect(new Set(seen).size, 'the formats differ from one another').toBeGreaterThan(1);
  },
};
