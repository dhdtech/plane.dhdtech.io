/**
 * Play functions for the Tooltip stories.
 */
// Geometry is a BAND around a declared reference, never a one-sided compare.
import { expect, userEvent, waitFor } from 'storybook/test';
import { anchored, revealed, motionSettled } from '../core/_kit/visual';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
/** Return the owner document for a story canvas.
 * @param c - Storybook play context.
 * @returns The owner document.
 */
const doc = (c: Ctx) => c.canvasElement.ownerDocument;
/** Query a data part element in the story canvas.
 * @param c - Storybook play context.
 * @param name - Data part name.
 * @returns The element or null.
 */
const at = (c: Ctx, name: string) => doc(c).querySelector<HTMLElement>(`[data-part="${name}"]`);
/** Return the tooltip root element.
 * @param c - Storybook play context.
 * @returns The root element.
 */
const root = (c: Ctx) => at(c, 'root') as HTMLElement;
/** Return the tooltip panel element.
 * @param c - Storybook play context.
 * @returns The panel element or null.
 */
const panel = (c: Ctx) => at(c, 'panel');
/** Return the root data-state attribute.
 * @param c - Storybook play context.
 * @returns The root state string.
 */
const stateOf = (c: Ctx) => root(c).getAttribute('data-state') ?? '';

/** The kit's visibility gate: the style chain and the box, or `false` when no panel is mounted.
 * @param el - Panel element to check.
 * @returns Visibility result with reason.
 */
const gate = (el: HTMLElement | null) => (el ? revealed(el) : { revealed: false, why: 'no panel in the frame' });

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  /** The resting frame: closed, and the trigger carries no description until it opens. */
  Default: async (c) => {
    const trigger = at(c, 'trigger') as HTMLElement;
    await expect(stateOf(c), 'the resting tooltip is closed').toBe('closed');
    await expect(gate(panel(c)).revealed, 'nothing is drawn while it is closed').toBe(false);
    await expect(trigger.getAttribute('aria-describedby'), 'a decoration never describes an unopened trigger').toBeNull();
    // The tip is decoration: it never supplies the trigger's accessible name.
    await expect(trigger.getAttribute('aria-label'), 'the tooltip never names its trigger').toBeNull();
    // Where hover exists, the pointer opens it and it stays open.
    await userEvent.hover(trigger);
    await waitFor(() => expect(gate(panel(c)).revealed, gate(panel(c)).why).toBe(true));
    await expect(trigger.getAttribute('aria-describedby'), 'the trigger points at the panel').toBe(panel(c)!.id);
    await userEvent.unhover(trigger);
    await waitFor(() => expect(gate(panel(c)).revealed, 'leaving closes it').toBe(false));
  },

  /** Open: the panel's text is `content`, and the trigger is described by it. */
  Open: async (c) => {
    const trigger = at(c, 'trigger') as HTMLElement;
    await waitFor(() => expect(panel(c), 'the open state renders the panel').not.toBeNull());
    await expect(panel(c)!.getAttribute('role'), 'the panel is a tooltip').toBe('tooltip');
    await expect(at(c, 'content')!.textContent, 'the panel carries the declared content').toBe(
      String((c.args ?? {}).content),
    );
    await expect(trigger.getAttribute('aria-describedby'), 'the trigger is described by the panel').toBe(panel(c)!.id);
    // Focus never moves into the panel: it is decoration, and the trigger keeps it.
    await expect(panel(c)!.contains(doc(c).activeElement), 'focus stays on the trigger').toBe(false);
    await expect(stateOf(c), 'the open state is on the root').toBe('open');
  },

  /** WithTitle: the rich layout renders the heading beside the body content. */
  WithTitle: async (c) => {
    await waitFor(() => expect(panel(c), 'the rich tooltip renders its panel').not.toBeNull());
    await expect(at(c, 'title')?.textContent, 'the heading renders').toBe('Copy link');
    await expect(at(c, 'content')?.textContent, 'the content renders').toBe('Copy link');
  },

  /** WithoutTitle: no heading prop, so no title part is drawn. */
  WithoutTitle: async (c) => {
    await waitFor(() => expect(panel(c), 'the plain tooltip renders its panel').not.toBeNull());
    await expect(at(c, 'title'), 'no heading part without the prop').toBeNull();
  },

  /** WithDescription: secondary content renders under the body. */
  WithDescription: async (c) => {
    await waitFor(() => expect(panel(c), 'the rich tooltip renders its panel').not.toBeNull());
    await expect(at(c, 'description')?.textContent, 'the secondary content renders').toBe('Press to copy it to the clipboard');
  },

  /** WithoutDescription: no secondary prop, so no description part is drawn. */
  WithoutDescription: async (c) => {
    await waitFor(() => expect(panel(c), 'the plain tooltip renders its panel').not.toBeNull());
    await expect(at(c, 'description'), 'no secondary part without the prop').toBeNull();
  },

  /** Disabled: no path opens it, so no layer is drawn at all. */
  Disabled: async (c) => {
    const trigger = at(c, 'trigger') as HTMLElement;
    await expect(stateOf(c), 'the disabled state is on the root').toBe('disabled');
    await expect(trigger.getAttribute('aria-disabled'), 'the trigger is announced as disabled').toBe('true');
    await userEvent.hover(trigger);
    trigger.focus();
    await userEvent.click(trigger);
    await expect(panel(c), 'no path opens a disabled tooltip').toBeNull();
    await expect(trigger.getAttribute('aria-describedby'), 'and it describes nothing').toBeNull();
  },

  /** Geometry: the declared width cap, the viewport it stays inside, and the ink pair it paints. */
  Geometry: async (c) => {
    const win = doc(c).defaultView as Window;
    const trigger = at(c, 'trigger') as HTMLElement;
    await userEvent.hover(trigger);
    await waitFor(() => expect(gate(panel(c)).revealed, gate(panel(c)).why).toBe(true));
    await motionSettled(c);
    const box = panel(c)!.getBoundingClientRect();
    const trg = trigger.getBoundingClientRect();
    anchored(box.width, 'component.tooltip.width.max', 1, { ...c, label: 'the panel inside component.tooltip.width.max' });
    // Placed on the declared axis, never over the control it describes.
    const side = panel(c)!.getAttribute('data-side');
    await expect(['top', 'bottom'], 'the engine places it on a declared side').toContain(side);
    if (side === 'top') anchored(trg.top - box.bottom, 'component.tooltip.offset', 1, { ...c, label: 'it sits above the trigger' });
    else anchored(box.top - trg.bottom, 'component.tooltip.offset', 1, { ...c, label: 'it sits below the trigger' });
    // Panel centre sits inside the viewport range after its size is set aside.
    anchored((box.left + box.right) / 2, win.innerWidth / 2, (win.innerWidth - box.width) / 2, {
      ...c,
      label: 'the panel inside the viewport, horizontally',
    });
    anchored((box.top + box.bottom) / 2, win.innerHeight / 2, (win.innerHeight - box.height) / 2, {
      ...c,
      label: 'the panel inside the viewport, vertically',
    });
    // Ink pair paints on the element that renders it, not inherited.
    const cs = getComputedStyle(panel(c)!);
    await expect(cs.backgroundColor, 'the panel paints its own surface').not.toBe('rgba(0, 0, 0, 0)');
    await expect(cs.color, 'the panel paints its own ink').not.toBe('rgba(0, 0, 0, 0)');
    // The hint is not the trigger's name: an icon-only control keeps its own label.
    await expect(trigger.getAttribute('aria-label'), 'the tip never names the control').toBeNull();
  },
};
