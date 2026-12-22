/**
 * Play assertions for the InputText stories.
 * Geometry is a band around a declared reference, never a one-sided compare.
 */
import { expect, userEvent } from 'storybook/test';
import { anchored, anchorPx, motionSettled, revealed } from '../core/_kit/visual';
import { log } from './InputText.fixtures';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
/**
 * Return the document owning the story canvas.
 *
 * @param ctx - Story play context.
 * @returns Owner document of the canvas element.
 */
const docOf = (ctx: Ctx) => ctx.canvasElement.ownerDocument;
/**
 * Return the bounding box of an element.
 *
 * @param el - Element to measure.
 * @returns Its DOMRect.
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
/**
 * A token's own computed value, read off a fresh element rather than a literal that drifts.
 *
 * @param ctx - Story play context.
 * @param name - Token name without the leading `--`.
 * @returns Computed colour value of the token.
 */
const token = (ctx: Ctx, name: string): string => {
  const doc = docOf(ctx);
  const probe = doc.createElement('div');
  probe.style.color = `var(--${name})`;
  doc.body.append(probe);
  const value = getComputedStyle(probe).color;
  probe.remove();
  return value;
};

/**
 * Two elements that must agree: the band is between THEM, never between one and a literal.
 *
 * @param a - First measured value.
 * @param b - Second measured value.
 * @param tolerance - Maximum allowed absolute difference.
 * @param label - Assertion label.
 */
const near = (a: number, b: number, tolerance: number, label: string): void => {
  expect(Math.abs(a - b), label).toBeLessThanOrEqual(tolerance);
};

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  /** The resting frame: labelled, described, on the 16px floor and inside its own box. */
  Default: async (ctx) => {
    const root = part<HTMLElement>(ctx, 'root');
    const label = part<HTMLLabelElement>(ctx, 'label');
    const control = part<HTMLInputElement>(ctx, 'control');
    const helper = part<HTMLElement>(ctx, 'helper');
    expect(root.getAttribute('data-ui')).toBe('input-text');

    // The label element IS the label part, and it is what names the control.
    expect(label.getAttribute('data-ui')).toBe('label');
    expect(label.getAttribute('for')).toBe(control.id);
    expect(control.id).not.toBe('');
    expect(label.textContent).toContain('Work item title');
    expect(getComputedStyle(label).whiteSpace, 'the label is one line').toBe('nowrap');
    anchored(label.scrollWidth, label.clientWidth, 1, { ...ctx, label: 'the label is whole where it fits' });

    // The control's built-in keyboard, the forwarded ones, and the phone's 16px floor.
    expect(control.type).toBe('text');
    expect(control.getAttribute('inputmode')).toBe('text');
    expect(control.getAttribute('autocomplete')).toBe('off');
    expect(control.getAttribute('enterkeyhint')).toBe('next');
    expect(control.getAttribute('aria-required')).toBe('true');
    anchored(parseFloat(getComputedStyle(control).fontSize), 'font-size-base', 0.5, { ...ctx, label: 'the control font size' });
    expect(parseFloat(getComputedStyle(control).fontSize), 'a phone never zooms the page on focus').toBeGreaterThanOrEqual(anchorPx(ctx, 'font-size.base'));

    // The helper part, and the control's own description of it.
    expect(helper.getAttribute('id')).toBe(control.getAttribute('aria-describedby'));
    expect(helper.textContent).toContain('Shown on the work item and in search results');

    // The value renders, and typing reports the next text and renders it back.
    expect(control.value).toBe('Fix login redirect');
    log.emitted.length = 0;
    await userEvent.clear(control);
    await userEvent.type(control, 'Grace Hopper');
    expect(log.emitted.at(-1), 'onChange carries the next text').toBe('Grace Hopper');
    expect(control.value, 'the control renders the text handed back').toBe('Grace Hopper');

    // The target, and the field box's own height token.
    anchored(Math.min(box(control).width, 44), 44, 1, { ...ctx, label: 'the control clears the touch floor' });
    anchored(box(control).height, 'component-field-height', 1, { ...ctx, label: 'the control height' });
    expect(revealed(control).revealed, revealed(control).why).toBe(true);

    const doc = docOf(ctx);
    anchored(doc.documentElement.scrollWidth, doc.documentElement.clientWidth, 1, { ...ctx, label: 'no input makes the page scroll sideways' });
  },

  /** Disabled: out of the tab order, emitting nothing, and carrying the success state in the helper part. */
  Disabled: async (ctx) => {
    const root = part<HTMLElement>(ctx, 'root');
    const control = part<HTMLInputElement>(ctx, 'control');
    const helper = part<HTMLElement>(ctx, 'helper');
    expect(control.disabled, 'a disabled control is not focusable').toBe(true);
    expect(root.getAttribute('data-state')).toContain('disabled');
    expect(control.getAttribute('data-state')).toContain('disabled');
    control.focus();
    expect(docOf(ctx).activeElement, 'a disabled control refuses focus').not.toBe(control);

    // §10's placeholder success, in the helper part, announced by a status region.
    expect(helper.getAttribute('data-tone')).toBe('success');
    expect(helper.textContent).toContain('Saved!');
    expect(helper.querySelector('[role="status"]'), 'the success is announced').not.toBeNull();

    log.emitted.length = 0;
    await userEvent.type(control, 'x').catch(() => undefined);
    expect(log.emitted.length, 'a disabled control emits no change').toBe(0);
  },

  /** Invalid: the required value left empty. The play drives it -- no prop can reach a pristine field. */
  Invalid: async (ctx) => {
    const root = part<HTMLElement>(ctx, 'root');
    const control = part<HTMLInputElement>(ctx, 'control');
    const helper = part<HTMLElement>(ctx, 'helper');
    const doc = docOf(ctx);

    await userEvent.clear(control);
    expect(control.getAttribute('aria-invalid'), 'a pristine field is never shouted at').toBeNull();
    await userEvent.tab();
    expect(control.getAttribute('aria-invalid')).toBe('true');
    expect(root.getAttribute('data-state')).toContain('invalid');
    expect(helper.getAttribute('data-tone')).toBe('error');
    expect(helper.textContent, 'the required message is the contract own').toContain('This field is required');
    expect(helper.querySelector('[role="alert"]'), 'the error is announced by a live region').not.toBeNull();
    expect(control.getAttribute('aria-describedby'), 'the error is what describes the control').toBe(helper.getAttribute('id'));

    // The platform refuses a submit that carries this control.
    expect(control.checkValidity()).toBe(false);
    expect(control.validationMessage).toBe('This field is required');

    // And the field's own guard refuses one the platform never sees.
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
  },

  /** Error: the consumer's message colours the frame and the helper, and the value is untouched by it. */
  Error: async (ctx) => {
    const root = part<HTMLElement>(ctx, 'root');
    const control = part<HTMLInputElement>(ctx, 'control');
    const helper = part<HTMLElement>(ctx, 'helper');
    expect(root.getAttribute('data-state')).toContain('error');
    expect(control.getAttribute('aria-invalid')).toBe('true');
    expect(helper.getAttribute('data-tone')).toBe('error');
    expect(helper.textContent).toContain('A work item with this title already exists');
    expect(control.value, 'a message about the value does not change it').toBe('Fix login redirect');
    expect(getComputedStyle(helper).color, 'the error tone is the error token').toBe(token(ctx, 'color-error'));
    expect(control.checkValidity(), 'a consumer error also blocks the submit').toBe(false);
  },

  /** Geometry: the parts that must agree, and the declared references they agree with. */
  Geometry: async (ctx) => {
    const root = part<HTMLElement>(ctx, 'root');
    const label = part<HTMLLabelElement>(ctx, 'label');
    const control = part<HTMLInputElement>(ctx, 'control');
    const helper = part<HTMLElement>(ctx, 'helper');

    // ds-field-enter translates the control 16px, so measure after motion settles.
    await motionSettled(ctx);

    // One column: label row, control and helper all start at the cluster edge.
    near(box(label).width, box(root).width, 1, 'the label row against the cluster');
    near(box(control).width, box(root).width, 1, 'the control against the cluster');
    near(box(control).left, box(label).left, 1, 'the control against the label row');
    near(box(helper).left, box(control).left, 1, 'the helper inset against the control');

    // The label-to-control gap equals the control-to-helper gap: one rule.
    near(
      box(control).top - box(label).bottom,
      box(helper).top - box(control).bottom,
      1,
      'the label-to-control gap against the control-to-helper gap',
    );

    // text: single -- label is one line in full where it fits; control never wraps.
    anchored(label.scrollWidth, label.clientWidth, 1, { ...ctx, label: 'the label against its own box' });
    expect(getComputedStyle(control).textOverflow, 'a single value ends in an ellipsis').toBe('ellipsis');
    anchored(control.scrollWidth, control.clientWidth, 1, { ...ctx, label: 'the field is never the scroll container' });

    // The floor the contract declares, and the box token the field is built on.
    anchored(
      box(root).height,
      box(label).height + box(control).height + box(helper).height +
        (box(control).top - box(label).bottom) + (box(helper).top - box(control).bottom),
      1,
      { ...ctx, label: 'the field is the stack of its own parts' },
    );
    anchored(box(control).height, 'component-field-height', 1, { ...ctx, label: 'the control height' });
  },
};
