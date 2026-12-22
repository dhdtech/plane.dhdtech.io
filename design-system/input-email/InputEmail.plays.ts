/** Plays for the InputEmail stories: contact details, states, validation and geometry. */
import { expect, userEvent } from 'storybook/test';
import { anchored, anchorPx, revealed, motionSettled } from '../core/_kit/visual';
import { log } from './InputEmail.fixtures';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
/**
 * Return the document that owns the story canvas.
 *
 * @param ctx - The story play context.
 * @returns The owning document.
 */
const docOf = (ctx: Ctx) => ctx.canvasElement.ownerDocument;
/**
 * Return an element's bounding rectangle.
 *
 * @param el - The element to measure.
 * @returns The bounding rectangle.
 */
const box = (el: Element) => el.getBoundingClientRect();
/**
 * Find a required part element in the story canvas.
 *
 * @param ctx - The story play context.
 * @param name - The part's data-part value.
 * @returns The part element.
 */
const part = <T extends HTMLElement>(ctx: Ctx, name: string): T => {
  const el = ctx.canvasElement.querySelector<T>(`[data-part="${name}"]`);
  expect(el, `the ${name} part is in the frame`).not.toBeNull();
  return el as T;
};
/**
 * Resolve a CSS custom property's computed colour token.
 *
 * @param ctx - The story play context.
 * @param name - The token name without its leading dashes.
 * @returns The resolved colour value.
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

/** Two elements that must agree: the band is between THEM, never between one of them and a literal.
 *
 * @param a - The first measured value.
 * @param b - The reference value.
 * @param tolerance - The allowed absolute difference.
 * @param label - The assertion message.
 */
const near = (a: number, b: number, tolerance: number, label: string): void => {
  expect(Math.abs(a - b), label).toBeLessThanOrEqual(tolerance);
};

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  /** The resting frame: an email keyboard, an email autofill hint, and a label that names the control. */
  Default: async (ctx) => {
    const root = part<HTMLElement>(ctx, 'root');
    const label = part<HTMLLabelElement>(ctx, 'label');
    const control = part<HTMLInputElement>(ctx, 'control');
    const helper = part<HTMLElement>(ctx, 'helper');
    expect(root.getAttribute('data-ui')).toBe('input-email');
    expect(label.getAttribute('data-ui')).toBe('label');
    expect(label.getAttribute('for')).toBe(control.id);
    expect(label.textContent).toContain('Work email');

    // The keyboard an address needs, and no autocorrect over it.
    expect(control.type).toBe('email');
    expect(control.getAttribute('inputmode')).toBe('email');
    expect(control.getAttribute('autocomplete')).toBe('email');
    expect(control.getAttribute('autocapitalize')).toBe('none');
    expect(control.spellcheck).toBe(false);
    await motionSettled(ctx);
    anchored(parseFloat(getComputedStyle(control).fontSize), 'font-size-base', 0.5, { ...ctx, label: 'the control font size' });

    expect(helper.getAttribute('id')).toBe(control.getAttribute('aria-describedby'));
    expect(helper.textContent).toContain('We only use it to sign you in to your workspace');

    // The value renders, and typing reports the next text.
    expect(control.value).toBe('ada@plane.so');
    log.emitted.length = 0;
    await userEvent.clear(control);
    await userEvent.type(control, 'grace@example.org');
    expect(log.emitted.at(-1), 'onChange carries the next text').toBe('grace@example.org');
    expect(control.value).toBe('grace@example.org');
    await userEvent.tab();
    expect(control.getAttribute('aria-invalid'), 'a valid address stays quiet').toBeNull();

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
    expect(docOf(ctx).activeElement, 'a disabled control refuses focus').not.toBe(control);
    expect(helper.getAttribute('data-tone')).toBe('success');
    expect(helper.textContent).toContain('Saved!');
    expect(helper.querySelector('[role="status"]')).not.toBeNull();
    log.emitted.length = 0;
    await userEvent.type(control, 'x').catch(() => undefined);
    expect(log.emitted.length).toBe(0);
  },

  /** Invalid: an address the validator rejects, on blur -- never on a pristine field. */
  Invalid: async (ctx) => {
    const root = part<HTMLElement>(ctx, 'root');
    const control = part<HTMLInputElement>(ctx, 'control');
    const helper = part<HTMLElement>(ctx, 'helper');
    await userEvent.clear(control);
    await userEvent.type(control, 'ada@');
    expect(control.getAttribute('aria-invalid'), 'a pristine field is never shouted at').toBeNull();
    await userEvent.tab();
    expect(control.getAttribute('aria-invalid')).toBe('true');
    expect(root.getAttribute('data-state')).toContain('invalid');
    expect(helper.getAttribute('data-tone')).toBe('error');
    expect(helper.textContent, 'the message is the contract own').toContain('Enter a valid email');
    await motionSettled(ctx);
    expect(getComputedStyle(helper).color).toBe(token(ctx, 'color-error'));
    expect(helper.querySelector('[role="alert"]')).not.toBeNull();
    expect(control.checkValidity(), 'an invalid address blocks the submit').toBe(false);
    expect(control.validationMessage).toBe('Enter a valid email');
    expect(control.value, 'what the reader typed stays visible').toBe('ada@');
  },

  /** Error: the consumer's message colours the frame, and the value is untouched by it. */
  Error: async (ctx) => {
    const root = part<HTMLElement>(ctx, 'root');
    const control = part<HTMLInputElement>(ctx, 'control');
    const helper = part<HTMLElement>(ctx, 'helper');
    expect(root.getAttribute('data-state')).toContain('error');
    expect(control.getAttribute('aria-invalid')).toBe('true');
    expect(helper.getAttribute('data-tone')).toBe('error');
    expect(helper.textContent).toContain('That address is already registered');
    expect(control.value, 'a message about the value does not change it').toBe('ada@plane.so');
    expect(control.checkValidity(), 'a consumer error also blocks the submit').toBe(false);
  },

  /** Geometry: the parts that must agree, and the declared references they agree with. */
  Geometry: async (ctx) => {
    const root = part<HTMLElement>(ctx, 'root');
    const label = part<HTMLLabelElement>(ctx, 'label');
    const control = part<HTMLInputElement>(ctx, 'control');
    const helper = part<HTMLElement>(ctx, 'helper');
    near(box(label).width, box(root).width, 1, 'the label row against the cluster');
    near(box(control).width, box(root).width, 1, 'the control against the cluster');
    near(box(control).left, box(label).left, 1, 'the control against the label row');
    near(box(helper).left, box(control).left, 1, 'the helper inset against the control');
    near(
      box(control).top - box(label).bottom,
      box(helper).top - box(control).bottom,
      1,
      'the label-to-control gap against the control-to-helper gap',
    );
    await motionSettled(ctx);
    anchored(label.scrollWidth, label.clientWidth, 1, { ...ctx, label: 'the label never scrolls inside its own box' });
    expect(getComputedStyle(control).textOverflow, 'a single value ends in an ellipsis').toBe('ellipsis');
    anchored(control.scrollWidth, control.clientWidth, 1, { ...ctx, label: 'the field is never the scroll container' });
    const clusterAtFieldHeight = box(root).height >= anchorPx(ctx, 'component-field-height');
    await expect(clusterAtFieldHeight, 'the cluster is at least the field height').toBe(true);
    anchored(box(control).height, 'component-field-height', 1, { ...ctx, label: 'the control height' });
  },
};
