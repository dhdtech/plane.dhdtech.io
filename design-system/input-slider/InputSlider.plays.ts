/** Play functions for the InputSlider stories. */
// Geometry is a BAND around a declared reference, never a one-sided compare.
import { expect, fireEvent, userEvent, waitFor } from 'storybook/test';
import { anchored, revealed, motionSettled } from '../core/_kit/visual';
import { defaultMessage } from '../messages';
import { ERROR, LABEL } from './InputSlider.fixtures';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
/**
 * Find the slider root element in the canvas.
 *
 * @param c - story play context.
 * @returns the root element, or null when absent.
 */
const rootOf = (c: Ctx) => c.canvasElement.querySelector('[data-part="root"]') as HTMLElement | null;
/**
 * Find a named part in the story canvas.
 *
 * @param c - story play context.
 * @param name - part name to query.
 * @returns the matching element, or null when absent.
 */
const partOf = (c: Ctx, name: string) => c.canvasElement.querySelector(`[data-part="${name}"]`) as HTMLElement | null;
/**
 * Read the slider's root data-state attribute.
 *
 * @param c - story play context.
 * @returns the state string, or empty when absent.
 */
const stateOf = (c: Ctx) => rootOf(c)?.getAttribute('data-state') ?? '';
/**
 * Find the slider thumb element.
 *
 * @param c - story play context.
 * @returns the thumb element.
 */
const thumbOf = (c: Ctx) => c.canvasElement.querySelector('[data-part="thumb"]') as HTMLElement;

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  /** The resting frame: a real slider, on a track that fills its box, stepped by the arrow keys. */
  Default: async (ctx) => {
    const root = rootOf(ctx)!;
    const control = partOf(ctx, 'control')!;
    const track = partOf(ctx, 'track')!;
    const thumb = thumbOf(ctx);
    await expect(thumb.getAttribute('role'), 'the thumb is a slider').toBe('slider');
    await expect(thumb.getAttribute('aria-label'), 'the thumb is named by the label prop').toBe(LABEL);
    await expect(thumb.getAttribute('aria-labelledby'), 'the thumb takes its name from the label element').toBe(partOf(ctx, 'label')!.id);
    await expect(thumb.getAttribute('aria-valuemin'), 'the track starts at min').toBe('0');
    await expect(thumb.getAttribute('aria-valuemax'), 'the track ends at max').toBe('100');
    await expect(thumb.getAttribute('aria-valuenow'), 'the resting thumb sits at min').toBe('0');
    await expect(stateOf(ctx), 'the resting frame carries no state').toBe('');
    await motionSettled(ctx);
    await expect(revealed(root).revealed, revealed(root).why).toBe(true);
    // Read LAYOUT width (offsetWidth): ds-active-wash scaleX entrance is not layout.
    anchored(track.offsetWidth, control.offsetWidth, 2, { ...ctx, label: 'the track against its control' });
    await expect(partOf(ctx, 'tick'), 'a tick renders at a step position').not.toBeNull();
    await expect(partOf(ctx, 'bound')!.textContent, 'the lower bound renders at the track end').toBe('0');
    thumb.focus();
    await userEvent.keyboard('{ArrowRight}');
    await expect(thumb.getAttribute('aria-valuenow'), 'ArrowRight steps by step').toBe('10');
    await userEvent.keyboard('{ArrowRight}');
    await expect(thumb.getAttribute('aria-valuenow'), 'ArrowRight steps again').toBe('20');
    await userEvent.keyboard('{ArrowLeft}');
    await expect(thumb.getAttribute('aria-valuenow'), 'ArrowLeft steps back').toBe('10');
    await userEvent.keyboard('{Home}');
    await expect(thumb.getAttribute('aria-valuenow'), 'Home lands on min').toBe('0');
    await userEvent.keyboard('{End}');
    await expect(thumb.getAttribute('aria-valuenow'), 'End lands on max').toBe('100');
  },

  /** Disabled: the thumb is out of the tab order and the arrows move nothing. */
  Disabled: async (ctx) => {
    const control = partOf(ctx, 'control')!;
    const thumb = thumbOf(ctx);
    await expect(control.getAttribute('aria-disabled'), 'the disabled track says so').toBe('true');
    await expect(stateOf(ctx), 'the disabled state is on the root').toContain('disabled');
    await expect(thumb.tabIndex, 'a disabled thumb is out of the tab order').toBe(-1);
    thumb.focus();
    await expect(ctx.canvasElement.ownerDocument.activeElement, 'a disabled thumb refuses focus').not.toBe(thumb);
    const before = thumb.getAttribute('aria-valuenow');
    await userEvent.keyboard('{ArrowRight}');
    await expect(thumb.getAttribute('aria-valuenow'), 'a disabled slider emits nothing').toBe(before);
  },

  /** Invalid: a required slider with no value is invalid, shows the message, and blocks the submit. */
  Invalid: async (ctx) => {
    const root = rootOf(ctx)!;
    const control = partOf(ctx, 'control')!;
    const helper = partOf(ctx, 'helper')!;
    const value = partOf(ctx, 'value')!;
    await expect(control.getAttribute('aria-invalid'), 'the control is invalid').toBe('true');
    await expect(thumbOf(ctx).getAttribute('aria-invalid'), 'the focused thumb carries the invalid state').toBe('true');
    await expect(thumbOf(ctx).getAttribute('aria-required'), 'the focused thumb says it is required').toBe('true');
    await expect(thumbOf(ctx).getAttribute('aria-valuetext'), 'the announced value is the one the readout prints').toBe('—');
    await expect(stateOf(ctx), 'the invalid state is on the root').toContain('invalid');
    await expect(helper.textContent, 'the required message is the declared copy').toBe(defaultMessage('input-slider', 'required'));
    await expect(control.getAttribute('aria-describedby'), 'the message is associated with the control').toContain(helper.id);
    await expect(value.hidden, 'an absent value reads out while the field is invalid').toBe(false);
    await expect(value.textContent, 'an absent value is never printed as NaN').toBe('—');
    const parent = root.parentElement!;
    const anchor = root.nextSibling;
    const form = ctx.canvasElement.ownerDocument.createElement('form');
    let submitted = 0;
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      submitted += 1;
    });
    parent.insertBefore(form, root);
    form.append(root);
    form.requestSubmit();
    await expect(submitted, 'an invalid slider blocks the submit handler').toBe(0);
    // Unwrap the form before play ends: React cannot remove a node it did not create.
    parent.insertBefore(root, anchor);
    form.remove();
  },

  /** Error: the page's own message wins the helper line and turns the track red. */
  Error: async (ctx) => {
    const control = partOf(ctx, 'control')!;
    const helper = partOf(ctx, 'helper')!;
    await expect(control.getAttribute('aria-invalid'), 'an errored slider is invalid').toBe('true');
    await expect(thumbOf(ctx).getAttribute('aria-invalid'), 'the focused thumb carries the invalid state').toBe('true');
    await expect(stateOf(ctx), 'the error state is on the root').toContain('error');
    await expect(helper.textContent, 'the helper renders the error the page supplied').toBe(ERROR);
    await expect(helper.getAttribute('data-tone'), 'the helper carries the error tone').toBe('error');
  },

  /** Active: the pointer-held state, which no arg can express -- the story is the gesture. */
  Active: async (ctx) => {
    const value = partOf(ctx, 'value')!;
    const surface = value.parentElement as HTMLElement;
    await expect(value.hidden, 'the readout is away at rest').toBe(true);
    await userEvent.pointer([{ target: surface, keys: '[MouseLeft>]' }]);
    await expect(stateOf(ctx), 'a held pointer puts the slider in its active state').toContain('active');
    await expect(value.hidden, 'the readout shows while the thumb is held').toBe(false);
    await expect(value.textContent, 'the readout reads the current value').toBe(thumbOf(ctx).getAttribute('aria-valuenow'));
    // Dispatch pointerUp directly: synthetic pointer ids cannot complete the gesture.
    fireEvent.pointerUp(surface);
    await waitFor(() => expect(stateOf(ctx), 'releasing the pointer leaves the active state').not.toContain('active'));
    await expect(value.hidden, 'and the readout goes away with it').toBe(true);
  },

  /** Geometry: the track fills its control, the indicator fills the track, and the thumb is a target. */
  Geometry: async (ctx) => {
    const root = rootOf(ctx)!;
    const control = partOf(ctx, 'control')!;
    const track = partOf(ctx, 'track')!;
    // Composed label declares its own indicator; read the slider's inside the track.
    const indicator = track.querySelector('[data-part="indicator"]') as HTMLElement;
    const thumb = thumbOf(ctx);
    // Layout widths, not rects: ds-active-wash is a transform, not layout.
    await motionSettled(ctx);
    anchored(track.offsetWidth, control.offsetWidth, 2, { ...ctx, label: 'the track against its control' });
    // The filled indicator is the track's own height -- the pair that must agree.
    anchored(indicator.getBoundingClientRect().height, track.getBoundingClientRect().height, 1, { ...ctx, label: 'the indicator against its track' });
    // And the thumb rides the track's centre line, which is what keeps it on the rail.
    const trackRect = track.getBoundingClientRect();
    const thumbRect = thumb.getBoundingClientRect();
    anchored(thumbRect.top + thumbRect.height / 2, trackRect.top + trackRect.height / 2, 2, { ...ctx, label: 'the thumb centre against the track centre' });
    // The drawn thumb is its token; the 44px floor is the hit area around it.
    const knob = thumb.querySelector('span') as HTMLElement;
    anchored(knob.getBoundingClientRect().width, 'icon.size.md', 1, { ...ctx, label: 'the drawn thumb against its token' });
    anchored(thumbRect.height, 44, 1, { ...ctx, label: 'the thumb clears the 44px floor' });
    anchored(thumbRect.width, 44, 1, { ...ctx, label: 'the thumb clears the 44px floor' });
    await expect(revealed(root).revealed, revealed(root).why).toBe(true);
  },
};
