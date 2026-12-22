/** InputPercentage plays: value, validation and geometry assertions for each frame. */
import { expect, userEvent } from 'storybook/test';
import { anchored, anchorPx, revealed, motionSettled } from '../core/_kit/visual';
import { log } from './InputPercentage.fixtures';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
/** Returns the document owning the story canvas.
 *
 * @param ctx - Story context.
 * @returns The owner document.
 */
const docOf = (ctx: Ctx) => ctx.canvasElement.ownerDocument;
/** Returns an element's bounding client rect.
 *
 * @param el - Element to measure.
 * @returns The element's rect.
 */
const box = (el: Element) => el.getBoundingClientRect();
/**
 * Find one named data part in the canvas.
 *
 * @param ctx - Story play context.
 * @param name - Data part name.
 * @returns The matching element.
 */
const part = <T extends HTMLElement>(ctx: Ctx, name: string): T => {
  const el = ctx.canvasElement.querySelector<T>(`[data-part="${name}"]`);
  expect(el, `the ${name} part is in the frame`).not.toBeNull();
  return el as T;
};

/** Two elements that must agree: the band is between THEM, never between one of them and a literal.
 *
 * @param a - First measured value.
 * @param b - Second measured value.
 * @param tolerance - Allowed absolute difference.
 * @param label - Assertion label.
 */
const near = (a: number, b: number, tolerance: number, label: string): void => {
  expect(Math.abs(a - b), label).toBeLessThanOrEqual(tolerance);
};

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  /** The resting frame: 35.55 renders as 35.55%, and the value stays the number 35.55. */
  Default: async (ctx) => {
    const root = part<HTMLElement>(ctx, 'root');
    const label = part<HTMLLabelElement>(ctx, 'label');
    const control = part<HTMLInputElement>(ctx, 'control');
    const helper = part<HTMLElement>(ctx, 'helper');
    const affix = part<HTMLElement>(ctx, 'affix');
    expect(root.getAttribute('data-ui')).toBe('input-percentage');
    expect(label.getAttribute('for')).toBe(control.id);
    expect(label.textContent).toContain('Cycle progress');

    // The contract: 35.55 in en-US renders as 35.55%, sign after number.
    expect(control.value).toBe('35.55');
    const unit = affix.querySelector('[aria-hidden="true"]');
    expect(unit?.textContent?.trim()).toBe('%');
    expect(`${control.value}${unit?.textContent?.trim()}`).toBe('35.55%');
    expect(control.getAttribute('inputmode')).toBe('decimal');
    await motionSettled(ctx);
    anchored(parseFloat(getComputedStyle(control).fontSize), 'font-size-base', 0.5, { ...ctx, label: 'the control font size' });

    const described = control.getAttribute('aria-describedby') ?? '';
    expect(described, 'the helper describes the control').toContain(helper.getAttribute('id') ?? '');
    expect(described, 'and the percent unit reaches the reader with it').toContain('-affix');
    expect(helper.textContent).toContain('Share of work items completed in this cycle');

    // Rule 3: an unambiguous comma decimal is parsed as the reader's number.
    log.emitted.length = 0;
    await userEvent.clear(control);
    await userEvent.type(control, '35,55');
    expect(log.emitted.at(-1), 'a comma is the decimal where nothing else says otherwise').toBe(35.55);
    expect(typeof log.emitted.at(-1)).toBe('number');
    expect(control.value, 'the field renders in its own locale separators').toBe('35.55');

    // Text canonicalises at precision on blur; the emitted value stays.
    await userEvent.clear(control);
    await userEvent.type(control, '12.5');
    expect(log.emitted.at(-1)).toBe(12.5);
    await userEvent.tab();
    expect(control.value, 'the text is canonicalised at precision on blur').toBe('12.50');
    expect(control.getAttribute('aria-invalid')).toBeNull();

    anchored(Math.min(box(control).width, box(control).height), 44, 1, { ...ctx, label: 'the control clears the touch floor' });
    anchored(box(control).height, 'component-field-height', 1, { ...ctx, label: 'the control height' });
    expect(revealed(control).revealed, revealed(control).why).toBe(true);

    const doc = docOf(ctx);
    anchored(doc.documentElement.scrollWidth, doc.documentElement.clientWidth, 1, { ...ctx, label: 'no input makes the page scroll sideways' });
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

  /** Invalid: a value outside min/max, and a text that is not a number at all. */
  Invalid: async (ctx) => {
    const root = part<HTMLElement>(ctx, 'root');
    const control = part<HTMLInputElement>(ctx, 'control');
    const helper = part<HTMLElement>(ctx, 'helper');
    const doc = docOf(ctx);

    // Out-of-range value sets aria-invalid and shows the required message (WCAG 3.3.1).
    expect(control.value).toBe('150.00');
    expect(control.getAttribute('aria-invalid'), 'a value above max is invalid').toBe('true');
    expect(root.getAttribute('data-state')).toContain('invalid');
    expect(helper.getAttribute('data-tone'), 'the invalid state names its value, it is not colour alone').toBe('error');
    expect(helper.textContent).toContain('Between 0.00 and 100.00');
    expect(helper.querySelector('[role="alert"]'), 'the error is announced').not.toBeNull();
    expect(control.validationMessage, 'and the platform carries it, so a submit is blocked').toBe('Between 0.00 and 100.00');

    // Typing a letter moves nothing and reports no error.
    await userEvent.clear(control);
    await userEvent.type(control, 'abc');
    expect(control.value, 'a numeric field never holds a letter').toBe('');
    expect(control.getAttribute('aria-invalid'), 'and refusing a letter is not an error').toBeNull();

    // A value over the cap makes the field invalid for the rest of the play.
    await userEvent.clear(control);
    await userEvent.type(control, '150');
    expect(control.getAttribute('aria-invalid'), 'a value above max is invalid').toBe('true');

    // The platform refuses submit; focus moves to the field while helper announces.
    expect(control.validationMessage).toBe('Between 0.00 and 100.00');
    const holder = root.parentElement as HTMLElement;
    const form = doc.createElement('form');
    let ran = false;
    form.addEventListener('submit', () => {
      ran = true;
    });
    holder.insertBefore(form, root);
    form.append(root);
    const submit = new Event('submit', { bubbles: true, cancelable: true });
    form.dispatchEvent(submit);
    expect(submit.defaultPrevented, 'an invalid field refuses the submit').toBe(true);
    expect(ran, 'the submit handler does not run').toBe(false);
    expect(doc.activeElement, 'focus moves to the first invalid field').toBe(control);
    holder.insertBefore(root, form);
    form.remove();

    // A value inside the range clears it...
    await userEvent.clear(control);
    await userEvent.type(control, '35.55');
    expect(control.getAttribute('aria-invalid'), 'the red state clears on the next valid value').toBeNull();
    expect(helper.getAttribute('data-tone'), 'and the message leaves with it').not.toBe('error');

    // The story rests on the invalid frame so the baseline paints its error.
    await userEvent.clear(control);
    await userEvent.type(control, '150');
    expect(control.getAttribute('aria-invalid'), 'the story rests invalid').toBe('true');
    expect(helper.getAttribute('data-tone')).toBe('error');
    expect(helper.textContent).toContain('Between 0.00 and 100.00');
  },

  /** Error: the consumer's message colours the frame, and the value is untouched by it. */
  Error: async (ctx) => {
    const root = part<HTMLElement>(ctx, 'root');
    const control = part<HTMLInputElement>(ctx, 'control');
    const helper = part<HTMLElement>(ctx, 'helper');
    expect(root.getAttribute('data-state')).toContain('error');
    expect(control.getAttribute('aria-invalid')).toBe('true');
    expect(helper.getAttribute('data-tone')).toBe('error');
    expect(helper.textContent).toContain('Outside the cycle window');
    expect(control.value).toBe('35.55');
    expect(control.checkValidity(), 'a consumer error also blocks the submit').toBe(false);
  },

  /** Geometry: the row hugs the number and its sign. The cluster is as wide as its label and its
   *  helper, so a row that filled it would float the `%` an inch from the number it belongs to. */
  Geometry: async (ctx) => {
    const root = part<HTMLElement>(ctx, 'root');
    const control = part<HTMLInputElement>(ctx, 'control');
    const affix = part<HTMLElement>(ctx, 'affix');
    const row = control.parentElement as HTMLElement;
    near(box(row).right, box(affix).right, 1, 'the control row ends at the percent sign');
    // The row never exceeds its cluster; near bands above assert the hug.
    await motionSettled(ctx);
    anchored((box(row).left + box(row).right) / 2, (box(root).left + box(root).right) / 2, (box(root).width - box(row).width) / 2 + 1, { ...ctx, label: 'the row never exceeds the cluster it sits in' });
    near(box(control).left, box(row).left, 1, 'the control against its own row');
    near(box(affix).right, box(row).right, 1, 'the percent sign against the trailing edge');
    near(
      box(affix).top + box(affix).height / 2,
      box(control).top + box(control).height / 2,
      1,
      'the percent sign against the control centre',
    );
    // text: whole -- the suffix is one line in full, never an ellipsis.
    expect(getComputedStyle(affix).textOverflow).not.toBe('ellipsis');
    anchored(affix.scrollWidth, affix.clientWidth, 1, { ...ctx, label: 'the affix never scrolls inside its own box' });
    // The control owns the field box, so the row beside it draws no second border.
    expect(parseFloat(getComputedStyle(row).borderTopWidth)).toBe(0);
    anchored(control.scrollWidth, control.clientWidth, 1, { ...ctx, label: 'the field is never the scroll container' });
    const clusterAtFieldHeight = box(root).height >= anchorPx(ctx, 'component-field-height');
    await expect(clusterAtFieldHeight, 'the cluster is at least the field height').toBe(true);
    anchored(box(control).height, 'component-field-height', 1, { ...ctx, label: 'the control height' });
  },
};
