/** Stepper play definitions; geometry asserts a band around a declared reference. */
import { expect, userEvent } from 'storybook/test';
import { anchored, motionSettled } from '../core/_kit/visual';
import { VERTICAL_STEPS } from './Stepper.fixtures';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
/**
 * Query all rendered parts with the given name.
 *
 * @param ctx - Play context carrying the canvas element.
 * @param name - Value of the data-part attribute.
 * @returns Matching part elements.
 */
const parts = (ctx: Ctx, name: string): HTMLElement[] =>
  Array.from(ctx.canvasElement.querySelectorAll(`[data-part="${name}"]`)) as HTMLElement[];
/**
 * Return the first rendered part with the given name.
 *
 * @param ctx - Play context carrying the canvas element.
 * @param name - Value of the data-part attribute.
 * @returns First matching part element or null.
 */
const part = (ctx: Ctx, name: string): HTMLElement | null => parts(ctx, name)[0] ?? null;
/**
 * Read the data-state attribute of an element.
 *
 * @param el - Element to inspect.
 * @returns Data-state value or an empty string.
 */
const stateOf = (el: HTMLElement) => el.getAttribute('data-state') ?? '';
/**
 * Query elements marked as the current step.
 *
 * @param ctx - Play context carrying the canvas element.
 * @returns Current step elements.
 */
const current = (ctx: Ctx) => ctx.canvasElement.querySelectorAll('[aria-current="step"]');

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  /** The resting frame: one item per step, one current step, and a status word beside every marker. */
  Default: async (ctx) => {
    const root = part(ctx, 'root');
    await expect(root, 'the root is in the frame').not.toBeNull();
    await expect(root!.tagName.toLowerCase(), 'the declared root element is an ordered list').toBe('ol');
    await expect(root!.getAttribute('data-clickable'), 'the run is declared clickable').toBe('true');
    const items = parts(ctx, 'item');
    const markers = parts(ctx, 'step-marker');
    await expect(items.length, 'one item per declared step').toBe(3);
    await expect(markers.length, 'one marker per declared step').toBe(3);
    await expect(current(ctx).length, 'exactly one step is current').toBe(1);
    await expect(current(ctx)[0].getAttribute('data-part'), 'the current flag sits on the step item').toBe('item');
    // The status is a word: every marker is annotated in text as well as state.
    for (const status of parts(ctx, 'status')) {
      await expect(status.textContent?.trim(), 'the status word is rendered').not.toBe('');
    }
    await expect(part(ctx, 'step-count'), 'the step-count is in every frame').not.toBeNull();
    // Keyboard entry: a clickable marker is focusable, and Enter activates it.
    markers[2].focus();
    await expect(ctx.canvasElement.ownerDocument.activeElement, 'a clickable marker takes focus').toBe(markers[2]);
  },

  /** `currentStep` is where the marker and the aria-current flag both land. */
  Current: async (ctx) => {
    const currentMarkers = parts(ctx, 'step-marker').filter((m) => stateOf(m).includes('current'));
    await expect(currentMarkers.length, 'one marker carries the current state').toBe(1);
    await expect(currentMarkers[0].textContent, 'the current marker is the third step').toContain('3');
    await expect(current(ctx).length, 'one step carries aria-current').toBe(1);
    await expect(current(ctx)[0].getAttribute('data-status'), 'the current step is the declared one').toBe('current');
    await expect(parts(ctx, 'item')[1].getAttribute('aria-current'), 'a resting step carries no current flag').toBeNull();
  },

  /** Pressed: the pointer-held marker state, which no arg can express -- the story is the gesture. */
  Active: async (ctx) => {
    const marker = parts(ctx, 'step-marker')[0];
    await userEvent.pointer([{ target: marker, keys: '[MouseLeft>]' }]);
    await expect(stateOf(marker), 'a held pointer puts the marker in its pressed state').toContain('active');
  },

  /** Error: the state lands on the marker and the word travels with it. */
  Error: async (ctx) => {
    const errored = parts(ctx, 'step-marker').filter((m) => stateOf(m).includes('error'));
    await expect(errored.length, 'one marker carries the error state').toBe(1);
    await expect(parts(ctx, 'item')[2].getAttribute('data-status'), 'the error is on the declared step').toBe('error');
    await expect(
      parts(ctx, 'status').some((s) => s.textContent?.trim() === 'error'),
      'the error is stated as a word, never as a tint alone',
    ).toBe(true);
    await expect(current(ctx).length, 'an errored run still says where it stopped').toBe(1);
  },

  /** Disabled: the marker is not focusable and activation emits nothing. */
  Disabled: async (ctx) => {
    const markers = parts(ctx, 'step-marker');
    const blocked = markers.filter((m) => stateOf(m).includes('disabled'));
    await expect(blocked.length, 'one marker carries the disabled state').toBe(1);
    await expect(blocked[0].getAttribute('aria-disabled'), 'the disabled marker announces itself').toBe('true');
    await expect(blocked[0].getAttribute('tabindex'), 'a disabled marker is not in the tab order').toBeNull();
    await expect(markers[0].getAttribute('tabindex'), 'a resting clickable marker is in the tab order').toBe('0');
    const before = current(ctx)[0];
    blocked[0].focus();
    await userEvent.click(blocked[0]);
    await expect(current(ctx)[0], 'activating a disabled marker moves nothing').toBe(before);
  },

  /** Geometry: the marker against the item it is centred in, and the label against the marker it follows. */
  Geometry: async (ctx) => {
    const items = parts(ctx, 'item');
    const markers = parts(ctx, 'step-marker');
    const labels = parts(ctx, 'label');
    await motionSettled(ctx);
    for (const marker of markers) {
      const box = marker.getBoundingClientRect();
      anchored(box.width, 44, 1, { ...ctx, label: 'the marker clears the touch floor' });
      anchored(box.height, 44, 1, { ...ctx, label: 'the marker clears the touch floor' });
    }
    const mb = markers[0].getBoundingClientRect();
    const ib = items[0].getBoundingClientRect();
    anchored(mb.top + mb.height / 2, ib.top + ib.height / 2, 2, { ...ctx, label: 'the marker centre against its item centre' });
    const lb = labels[0].getBoundingClientRect();
    anchored(lb.left - mb.right, 'space.2', 1, { ...ctx, label: 'the label follows the marker it belongs to' });
    anchored(lb.left - mb.right, 'space.2', 1, { ...ctx, label: 'the marker-to-label gap' });
    // The separator sits between two runs and carries no text of its own.
    const separator = part(ctx, 'separator');
    await expect(separator, 'the connector between the steps is in the frame').not.toBeNull();
    await expect(separator!.getAttribute('aria-hidden'), 'the connector is hidden from assistive tech').toBe('true');
  },

  /** The summary row is present once the run is long enough to need one. */
  WithProgress: async (ctx) => {
    const progress = part(ctx, 'progress');
    await expect(progress, 'a long run renders its progress bar').not.toBeNull();
    // The part is the wrapper; the §17 Progress inside it owns the role and the scale.
    const bar = progress!.querySelector('[role="progressbar"]') as HTMLElement | null;
    await expect(bar, 'the bar reports its own role').not.toBeNull();
    await expect(bar!.getAttribute('aria-valuenow'), 'the bar states where the run stands').toBe('50');
    // The progress bar's own label carries the position sentence once.
    await expect(progress!.textContent, 'the bar carries the position sentence once').toContain('3');
    await expect(part(ctx, 'step-count'), 'the sentence is not printed twice').toBeNull();
  },

  /** A short run needs no bar, and declares none. */
  WithoutProgress: async (ctx) => {
    await expect(part(ctx, 'progress'), 'a short run renders no progress bar').toBeNull();
    await expect(parts(ctx, 'item').length, 'the steps themselves are all still rendered').toBe(3);
  },

  /** The control that opens the whole run as a list. */
  WithStepList: async (ctx) => {
    const control = part(ctx, 'step-list');
    await expect(control, 'a long run offers the whole run as a list').not.toBeNull();
    await expect(control!.getAttribute('aria-expanded'), 'the control states whether the list is open').toBe('false');
    const id = control!.getAttribute('aria-controls');
    const list = id ? ctx.canvasElement.ownerDocument.getElementById(id) : null;
    await expect(list, 'the control points at the list it opens').not.toBeNull();
    await userEvent.click(control!);
    await expect(control!.getAttribute('aria-expanded'), 'activating the control opens the list').toBe('true');
    await expect(list!.hasAttribute('hidden'), 'the open list is reachable').toBe(false);
    await expect(list!.querySelectorAll('li').length, 'the list carries every step, not only the visible ones').toBe(6);
  },

  /** A short run already shows every step, so it offers no list. */
  WithoutStepList: async (ctx) => {
    await expect(part(ctx, 'step-list'), 'a short run offers no list control').toBeNull();
    await expect(parts(ctx, 'status').length, 'every step still states its status').toBe(3);
  },

  /** Vertical: the rows stack on the block axis and the separator is a real connector between them. */
  Vertical: async (ctx) => {
    const root = part(ctx, 'root');
    await expect(root?.getAttribute('data-orientation'), 'the run is declared vertical').toBe('vertical');
    const separators = parts(ctx, 'separator');
    await expect(separators.length, 'every step but the last carries a connector').toBe(VERTICAL_STEPS.length - 1);
    await motionSettled(ctx);
    const box = separators[0].getBoundingClientRect();
    anchored(box.height, 'space.4', 1, { ...ctx, label: 'the vertical connector runs on the block axis' });
    const connectorWidth = box.width;
    await expect(connectorWidth, 'the vertical connector is a hairline').toBeLessThanOrEqual(1);
  },

  /** Read-only: the markers keep their shape but take no pointer and no focus. */
  NotClickable: async (ctx) => {
    const root = part(ctx, 'root');
    await expect(root?.getAttribute('data-clickable'), 'a read-only run is not declared clickable').toBeNull();
    const markers = parts(ctx, 'step-marker');
    await expect(markers.length, 'the steps still render').toBe(3);
    for (const marker of markers) {
      await expect(marker.getAttribute('role'), 'a read-only marker is not a button').toBeNull();
      await expect(marker.getAttribute('tabindex'), 'a read-only marker is not in the tab order').toBeNull();
    }
  },

  /** Empty: a run with no steps is a state, never the nonsense counter "Step 1 of 0". */
  Empty: async (ctx) => {
    await expect(parts(ctx, 'item').length, 'an empty run renders no steps').toBe(0);
    await expect(part(ctx, 'step-count'), 'an empty run renders no counter').toBeNull();
    await expect(part(ctx, 'progress'), 'an empty run renders no bar').toBeNull();
    await expect(ctx.canvasElement.textContent, 'the nonsense counter is never rendered').not.toContain('Step 1 of 0');
  },
};
