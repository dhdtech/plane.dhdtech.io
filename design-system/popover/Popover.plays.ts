/**
 * Play assertions for Popover; geometry is a band around a declared reference.
 */
import { expect, userEvent, waitFor } from 'storybook/test';
import { anchored, motionSettled } from '../core/_kit/visual';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
/**
 * Returns the document owning the play canvas.
 *
 * @param c - Play context with the canvas element.
 * @returns The owner document.
 */
const doc = (c: Ctx) => c.canvasElement.ownerDocument;
/**
 * Finds a part element by its data-part name.
 *
 * @param c - Play context with the canvas element.
 * @param name - Data-part name to query.
 * @returns The matching element or null.
 */
const at = (c: Ctx, name: string) => doc(c).querySelector<HTMLElement>(`[data-part="${name}"]`);
/**
 * Returns the popover root element.
 *
 * @param c - Play context with the canvas element.
 * @returns The root element.
 */
const root = (c: Ctx) => at(c, 'root') as HTMLElement;
/**
 * Returns the popover panel element.
 *
 * @param c - Play context with the canvas element.
 * @returns The panel element or null.
 */
const panel = (c: Ctx) => at(c, 'panel');
/**
 * Reads the root data-state attribute.
 *
 * @param c - Play context with the canvas element.
 * @returns The state string, or an empty string when absent.
 */
const stateOf = (c: Ctx) => root(c).getAttribute('data-state') ?? '';
/**
 * Reports whether the page body is scroll locked.
 *
 * @param c - Play context with the canvas element.
 * @returns True when the body carries the scroll lock.
 */
const locked = (c: Ctx) => {
  const body = doc(c).body;
  return body.hasAttribute('data-scroll-locked') || getComputedStyle(body).overflow === 'hidden';
};
/**
 * Reports whether focus is inside the given element.
 *
 * @param c - Play context with the canvas element.
 * @param el - Element to test for active focus.
 * @returns True when the active element is inside el.
 */
const focusIn = (c: Ctx, el: Element | null) => !!el && el.contains(doc(c).activeElement);

/**
 * Waits for the entry transition to finish so the resting box is measured.
 *
 * @param el - Panel element to await, or null.
 * @returns Resolves when the action completes.
 */
const settled = async (el: HTMLElement | null) => {
  if (!el) return;
  await waitFor(() => expect(getComputedStyle(el).opacity).toBe('1'));
  await Promise.all(
    el
      .getAnimations({ subtree: true })
      .filter((a) => a.effect?.getTiming().iterations !== Infinity)
      .map((a) => a.finished.catch(() => undefined)),
  );
};
/**
 * Returns the buttons rendered inside the panel footer.
 *
 * @param c - Play context with the canvas element.
 * @returns Footer button elements.
 */
const footerButtons = (c: Ctx) => Array.from(doc(c).querySelectorAll<HTMLElement>('[data-part="footer"] button'));


/**
 * Measures a CSS custom property in pixels using a hidden probe.
 *
 * @param c - Play context with the canvas element.
 * @param token - Custom property name without leading dashes.
 * @returns Measured width in pixels.
 */
function tokenPx(c: Ctx, token: string): number {
  const probe = doc(c).createElement('div');
  probe.style.position = 'absolute';
  probe.style.visibility = 'hidden';
  probe.style.width = `var(--${token})`;
  doc(c).body.append(probe);
  const px = probe.getBoundingClientRect().width;
  probe.remove();
  return px;
}

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  /** The resting frame is the open one: the trigger closes it, and opens it again. */
  Default: async (c) => {
    const trigger = at(c, 'trigger') as HTMLButtonElement;
    await waitFor(() => expect(panel(c), 'the resting popover renders its panel').not.toBeNull());
    await settled(panel(c));
    await expect(trigger.getAttribute('aria-expanded'), 'the trigger reports the open state').toBe('true');
    await motionSettled(c);
    anchored(trigger.getBoundingClientRect().height, 44, 1, { ...c, label: 'the trigger clears the touch floor' });
    await expect(locked(c), 'the non-modal popover holds no scroll lock').toBe(false);
    // The trigger toggles it shut, and opens it again.
    await userEvent.click(trigger);
    await waitFor(() => expect(panel(c), 'the trigger closes the panel').toBeNull());
    await expect(trigger.getAttribute('aria-expanded'), 'the trigger reports its state').toBe('false');
    await userEvent.click(trigger);
    await waitFor(() => expect(panel(c), 'it opens it again').not.toBeNull());
    await expect(panel(c)!.getAttribute('role'), 'the panel is a dialog').toBe('dialog');
    await waitFor(() => expect(focusIn(c, panel(c)), 'focus enters at the first control').toBe(true));
    // Escape closes it and focus returns to the trigger.
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(panel(c), 'Escape closes it').toBeNull());
    await waitFor(() => expect(doc(c).activeElement, 'focus returns to the trigger').toBe(trigger));
    await expect(locked(c), 'the wide form never locks the page scroll').toBe(false);
    await userEvent.click(trigger);
    await waitFor(() => expect(panel(c), 'it reopens so the frame matches its args').not.toBeNull());
  },

  /** Open: the panel is anchored to the trigger, inside the declared width cap. */
  Open: async (c) => {
    const trigger = at(c, 'trigger') as HTMLButtonElement;
    await waitFor(() => expect(panel(c), 'the open frame renders its panel').not.toBeNull());
    await settled(panel(c));
    await motionSettled(c);
    const box = panel(c)!.getBoundingClientRect();
    const trg = trigger.getBoundingClientRect();
    await expect(
      box.width,
      'the panel is inside the declared width cap',
    ).toBeLessThanOrEqual(tokenPx(c, 'component-popover-width-max') + 1);
    // Anchored to the trigger it was opened from, never mid-screen.
    await expect(
      Math.min(Math.abs(box.top - trg.bottom), Math.abs(trg.top - box.bottom)),
      'the panel is anchored to its trigger',
    ).toBeLessThanOrEqual(24);
    await expect(panel(c)!.querySelector('[data-part="body"]')!.textContent, 'the body carries the later children').toContain(
      'Filter work items',
    );
  },

  /** Closed: the state is on the root, and an outside pointer press detaches the panel. */
  Closed: async (c) => {
    const trigger = at(c, 'trigger') as HTMLButtonElement;
    await expect(panel(c), 'the closed frame renders no panel').toBeNull();
    await expect(stateOf(c), 'the closed state is on the root').toContain('closed');
    await userEvent.click(trigger);
    await waitFor(() => expect(panel(c), 'the trigger opens it').not.toBeNull());
    // A real pointer press outside every box the layer owns detaches it.
    await userEvent.pointer({ target: doc(c).body, coords: { x: 4, y: 4 }, keys: '[MouseLeft]' });
    await waitFor(() => expect(panel(c), 'an outside pointer press detaches the panel').toBeNull());
    // A press on the trigger itself is the control that opened it: it never dismisses.
    await userEvent.click(trigger);
    await waitFor(() => expect(panel(c), 'it opens again').not.toBeNull());
    trigger.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }));
    await expect(panel(c), 'a pointerdown on the trigger does not detach it').not.toBeNull();
    // Escape is the last path out, and leaves the frame the state its args declare.
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(panel(c), 'Escape closes it').toBeNull());
  },

  /** Geometry: the body never clips what it holds, and the panel stays inside the viewport. */
  Geometry: async (c) => {
    const win = doc(c).defaultView as Window;
    await waitFor(() => expect(panel(c), 'the geometry frame renders its panel').not.toBeNull());
    await settled(panel(c));
    const body = at(c, 'body') as HTMLElement;
    await motionSettled(c);
    anchored(body.scrollHeight, body.clientHeight, 1, { ...c, label: 'the body does not overflow itself' });
    const box = panel(c)!.getBoundingClientRect();
    anchored((box.left + box.right) / 2, win.innerWidth / 2, (win.innerWidth - box.width) / 2, { ...c, label: 'the panel stays inside the viewport' });
    anchored((box.top + box.bottom) / 2, win.innerHeight / 2, (win.innerHeight - box.height) / 2, { ...c, label: 'the panel stays inside the viewport' });
    anchored((box.left + box.right) / 2, win.innerWidth / 2, (win.innerWidth - box.width) / 2, { ...c, label: 'the panel stays inside the viewport' });
    anchored((box.top + box.bottom) / 2, win.innerHeight / 2, (win.innerHeight - box.height) / 2, { ...c, label: 'the panel stays inside the viewport' });
    await expect(
      getComputedStyle(panel(c)!).backgroundColor,
      'the panel paints its own surface',
    ).not.toBe('rgba(0, 0, 0, 0)');
  },
};
