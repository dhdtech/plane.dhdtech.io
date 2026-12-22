/** Play functions for the InputUrl component stories. */
// Geometry is a band around a declared reference, never a one-sided compare.
import { expect, userEvent } from 'storybook/test';
import { anchored, anchorPx, revealed, motionSettled } from '../core/_kit/visual';
import { log } from './InputUrl.fixtures';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
/**
 * Return the document owning the story canvas.
 *
 * @param ctx - Story play context.
 * @returns The canvas document.
 */
const docOf = (ctx: Ctx) => ctx.canvasElement.ownerDocument;
/**
 * Return an element's bounding rect.
 *
 * @param el - Element to measure.
 * @returns The bounding rect.
 */
const box = (el: Element) => el.getBoundingClientRect();
/**
 * Find every matching data part in the canvas.
 *
 * @param ctx - Story play context.
 * @param name - Data part name.
 * @returns Matching elements as an array.
 */
const parts = <T extends HTMLElement>(ctx: Ctx, name: string): T[] =>
  Array.from(ctx.canvasElement.querySelectorAll<T>(`[data-part="${name}"]`));
/**
 * Find one named data part in the canvas.
 *
 * @param ctx - Story play context.
 * @param name - Data part name.
 * @returns The matching element.
 */
const part = <T extends HTMLElement>(ctx: Ctx, name: string): T => {
  const all = parts<T>(ctx, name);
  expect(all[0], `the ${name} part is in the frame`).not.toBeUndefined();
  return all[0] as T;
};

/**
 * Two elements that must agree: the band is between THEM, never between one of them and a literal.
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
  /** The resting frame: an absolute URL, a url keyboard, and a control that names itself. */
  Default: async (ctx) => {
    const root = part<HTMLElement>(ctx, 'root');
    const label = part<HTMLLabelElement>(ctx, 'label');
    const control = part<HTMLInputElement>(ctx, 'control');
    const helper = part<HTMLElement>(ctx, 'helper');
    const [, ...rest0] = parts<HTMLElement>(ctx, 'affix'); void rest0;
    expect(root.getAttribute('data-ui')).toBe('input-url');
    expect(label.getAttribute('data-ui')).toBe('label');
    expect(label.getAttribute('for')).toBe(control.id);
    expect(label.textContent).toContain('Workspace URL');

    expect(control.type).toBe('url');
    expect(control.getAttribute('inputmode')).toBe('url');
    expect(control.getAttribute('autocomplete')).toBe('url');
    expect(control.getAttribute('autocapitalize')).toBe('none');
    expect(control.spellcheck).toBe(false);
    await motionSettled(ctx);
    anchored(parseFloat(getComputedStyle(control).fontSize), 'font-size-base', 0.5, { ...ctx, label: 'the control font size' });

    expect(helper.getAttribute('id')).toBe(control.getAttribute('aria-describedby'));
    expect(helper.textContent).toContain('The public page for this workspace');

    // A bare domain is completed; the completion is a real element beside the control.
    log.emitted.length = 0;
    await userEvent.clear(control);
    await userEvent.type(control, 'example.com');
    // The completed scheme is a ghost inside the control; value holds the whole URL.
    expect(parts<HTMLElement>(ctx, 'affix')[0]?.textContent, 'the completion carries the scheme').toBe('https://');
    // The page is handed the absolute URL, never the bare domain typed.
    expect(log.emitted.at(-1), 'onChange carries the completed URL').toBe('https://example.com');
    await userEvent.tab();
    expect(control.getAttribute('aria-invalid'), 'a bare domain is a valid URL').toBeNull();
    expect(control.value, 'the control carries the completed URL').toBe('https://example.com');

    // Completion draws inside the control box at every width, never pushing the value.
    const ghost = parts<HTMLElement>(ctx, 'affix')[0] as HTMLElement;
    anchored(box(ghost).left + 1, box(control).left + 1, box(ghost).left - box(control).left, { ...ctx, label: 'the completion starts inside the control' });
    anchored(box(ghost).right, box(control).right + 1, box(control).right + 1 - box(ghost).right, { ...ctx, label: 'the completion never leaves the control' });

    // Started scheme shows its remainder greyed, inside the control box from the caret.
    await userEvent.clear(control);
    await userEvent.type(control, 'http');
    const completion = parts<HTMLElement>(ctx, 'affix')[0] as HTMLElement;
    expect(completion?.textContent, 'the completion carries the remainder of the scheme').toBe('s://');
    await expect(revealed(completion).revealed, revealed(completion).why).toBe(true);
    anchored((box(completion).left + box(completion).right) / 2, (box(control).left + box(control).right) / 2, (box(control).width - box(completion).width) / 2, { ...ctx, label: 'the completion sits inside the control, never beside it' });
    anchored((box(completion).top + box(completion).bottom) / 2, (box(control).top + box(control).bottom) / 2, (box(control).height - box(completion).height) / 2, { ...ctx, label: 'the completion never leaves the control' });

    // A reader-written scheme is never completed into a second one.
    log.emitted.length = 0;
    await userEvent.clear(control);
    await userEvent.type(control, 'http://example.com');
    expect(control.value, 'the reader scheme stands as typed').toBe('http://example.com');
    expect(log.emitted.at(-1), 'the value is not doubled with a second scheme').toBe('http://example.com');

    const controlWidth = box(control).width;
    await expect(controlWidth).toBeGreaterThanOrEqual(anchorPx(ctx, 'component-field-height'));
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
    await userEvent.type(control, 'x').catch(() => undefined);
    expect(log.emitted.length).toBe(0);
  },

  /** Invalid: a value that is not a URL at all -- the red state, and the submit that cannot run. */
  Invalid: async (ctx) => {
    const root = part<HTMLElement>(ctx, 'root');
    const control = part<HTMLInputElement>(ctx, 'control');
    const helper = part<HTMLElement>(ctx, 'helper');
    await userEvent.clear(control);
    await userEvent.type(control, 'not a url');
    expect(control.getAttribute('aria-invalid'), 'a pristine field is never shouted at').toBeNull();
    await userEvent.tab();
    expect(control.getAttribute('aria-invalid')).toBe('true');
    expect(root.getAttribute('data-state')).toContain('invalid');
    expect(helper.getAttribute('data-tone')).toBe('error');
    expect(helper.textContent, 'the message is the contract own').toContain('Enter a valid URL');
    expect(helper.querySelector('[role="alert"]')).not.toBeNull();
    expect(control.checkValidity(), 'an invalid URL blocks the submit').toBe(false);
    // Scheme is part of the value; typed text stands after it untouched.
    expect(control.value, 'what the reader typed stays visible, after the scheme').toBe('https://not a url');
    expect(control.value.endsWith('not a url'), 'the reader text is never rewritten').toBe(true);

    const doc = docOf(ctx);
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
    holder.insertBefore(root, form);
    form.remove();

    // Validator reads the completed value; every wrong shape raises the same error.
    for (const wrong of ['not a url', 'http://', 'example', 'ftp://x', 'javascript:alert(1)']) {
      await userEvent.clear(control);
      await userEvent.type(control, wrong);
      await userEvent.tab();
      expect(control.getAttribute('aria-invalid'), `"${wrong}" is not a URL`).toBe('true');
      expect(root.getAttribute('data-state'), `"${wrong}" marks the root invalid`).toContain('invalid');
      expect(helper.getAttribute('data-tone'), `"${wrong}" paints the helper as an error`).toBe('error');
      expect(helper.textContent, `"${wrong}" carries the contract message`).toContain('Enter a valid URL');
      expect(control.getAttribute('aria-describedby'), `"${wrong}" points at the message`).toBe(helper.getAttribute('id'));
      expect(control.checkValidity(), `"${wrong}" blocks the submit`).toBe(false);
    }
    for (const right of ['https://example.com', 'https://a.co/path?q=1']) {
      await userEvent.clear(control);
      await userEvent.type(control, right);
      await userEvent.tab();
      expect(control.getAttribute('aria-invalid'), `"${right}" is a URL`).toBeNull();
      expect(control.getAttribute('data-state') ?? '', `"${right}" is not marked invalid`).not.toContain('invalid');
      expect(helper.getAttribute('data-tone'), `"${right}" leaves the helper alone`).not.toBe('error');
      expect(helper.textContent, `"${right}" keeps the helper copy`).toContain('The public page for this workspace');
    }
  },

  /** Error: the consumer's message colours the frame, and the value is untouched by it. */
  Error: async (ctx) => {
    const root = part<HTMLElement>(ctx, 'root');
    const control = part<HTMLInputElement>(ctx, 'control');
    const helper = part<HTMLElement>(ctx, 'helper');
    expect(root.getAttribute('data-state')).toContain('error');
    expect(control.getAttribute('aria-invalid')).toBe('true');
    expect(helper.getAttribute('data-tone')).toBe('error');
    expect(helper.textContent).toContain('That domain could not be reached');
    expect(control.value).toBe('https://plane.so');
    expect(control.checkValidity(), 'a consumer error also blocks the submit').toBe(false);
  },

  /** Geometry: the completion never steals the field's width, and the row's parts share one centre. */
  Geometry: async (ctx) => {
    const root = part<HTMLElement>(ctx, 'root');
    const control = part<HTMLInputElement>(ctx, 'control');
    // The row the control and the completion share is the cluster's own width.
    const row = control.parentElement as HTMLElement;
    near(box(row).width, box(root).width, 1, 'the control row against the cluster');
    near(box(control).left, box(row).left, 1, 'the control against its own row');

    // With completion on screen, the boxes agree on their vertical centres.
    await userEvent.clear(control);
    await userEvent.type(control, 'http');
    const suffix = parts<HTMLElement>(ctx, 'affix')[0] as HTMLElement;
    await motionSettled(ctx);
    await expect(revealed(suffix).revealed, revealed(suffix).why).toBe(true);
    near(
      box(suffix).top + box(suffix).height / 2,
      box(control).top + box(control).height / 2,
      1,
      'the completion centre against the control centre',
    );
    // The completion is a ghost inside the control, never beside or past its edge.
    anchored((box(suffix).left + box(suffix).right) / 2, (box(control).left + box(control).right) / 2, (box(control).width - box(suffix).width) / 2, { ...ctx, label: 'the completion starts inside the control' });
    anchored((box(suffix).top + box(suffix).bottom) / 2, (box(control).top + box(control).bottom) / 2, (box(control).height - box(suffix).height) / 2, { ...ctx, label: 'the completion never leaves the control' });

    // Ghost shares the control's line-height via the leading-normal type token.
    const overlay = control.nextElementSibling as HTMLElement;
    expect(overlay, 'the overlay is the control sibling').not.toBeNull();
    expect(getComputedStyle(overlay).lineHeight, 'the ghost shares the control line-height').toBe(
      getComputedStyle(control).lineHeight,
    );

    expect(getComputedStyle(control).textOverflow, 'a single value ends in an ellipsis').toBe('ellipsis');
    anchored(control.scrollWidth, control.clientWidth, 1, { ...ctx, label: 'the field is never the scroll container' });
    const rootHeight = box(root).height;
    await expect(rootHeight).toBeGreaterThanOrEqual(anchorPx(ctx, 'component-field-height'));
    anchored(box(control).height, 'component-field-height', 1, { ...ctx, label: 'the control height' });

    // Long URL: visible layer scrolls with the control and owns the ellipsis.
    await userEvent.clear(control);
    await userEvent.type(control, 'https://example.com/a/considerably/longer/path/than/the/field/width');
    control.setSelectionRange(control.value.length, control.value.length);
    control.scrollLeft = control.scrollWidth;
    control.dispatchEvent(new Event('scroll'));
    const clipped = overlay.firstElementChild as HTMLElement;
    near(clipped.scrollLeft, control.scrollLeft, 1, 'the ghost scrolls where the control scrolls');
    expect(getComputedStyle(clipped).textOverflow, 'the visible layer ends in an ellipsis').toBe('ellipsis');
  },
};
