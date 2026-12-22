/**
 * Extra Tooltip stories for `placement`, `openDelay` and `trigger`, which no generated frame carries.
 * Same title as the generated file, no autodocs tag; each story's play owns its own assertions.
 */
import { expect, userEvent, waitFor } from 'storybook/test';
import { Tooltip } from './Tooltip';
import { stateArgs, optionalArgs } from './Tooltip.fixtures';

const meta = {
  title: 'Overlays/Tooltip',
  component: Tooltip,
  tags: ['!autodocs'],
  parameters: { layout: 'centered' },
};
export default meta;

type Ctx = { canvasElement: HTMLElement };
/**
 * Query one data-part element inside the story canvas.
 *
 * @param c - Story play context.
 * @param name - Part name to query.
 * @returns The matching element or null.
 */
const part = (c: Ctx, name: string) =>
  c.canvasElement.querySelector<HTMLElement>(`[data-part="${name}"]`) ??
  c.canvasElement.ownerDocument.querySelector<HTMLElement>(`[data-part="${name}"]`);

/**
 * The style/box half of the visibility gate the story layer also reads off the pixels.
 *
 * @param el - Element to test, or null.
 * @returns True when the element is drawn and visible.
 */
const painted = (el: HTMLElement | null) => {
  if (!el) return false;
  const box = el.getBoundingClientRect();
  const cs = getComputedStyle(el);
  return box.width > 0 && box.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none' && cs.opacity !== '0';
};

/** placement: the declared logical side drives the axis the panel opens on. */
export const Placement = {
  args: { ...stateArgs.default, ...optionalArgs.placement.with },
  play: async (c: Ctx) => {
    const trigger = part(c, 'trigger') as HTMLElement;
    await userEvent.hover(trigger);
    await waitFor(() => expect(painted(part(c, 'panel')), 'the tip is drawn').toBe(true));
    const side = part(c, 'panel')!.getAttribute('data-side');
    // `start` resolves horizontal; the engine flips left/right, never top/bottom.
    await expect(['left', 'right'], 'placement=start places the panel on a horizontal side').toContain(side);
  },
};

/** openDelay: the panel opens no sooner than the declared delay after the pointer enters. */
export const OpenDelay = {
  args: { ...stateArgs.default, ...optionalArgs.openDelay.with },
  play: async (c: Ctx) => {
    const trigger = part(c, 'trigger') as HTMLElement;
    await userEvent.hover(trigger);
    // 100ms is well inside openDelay=300: the tip must still be closed.
    await new Promise((resolve) => setTimeout(resolve, 100));
    await expect(painted(part(c, 'panel')), 'the tip waits out openDelay').toBe(false);
    await waitFor(() => expect(painted(part(c, 'panel')), 'and opens once it elapses').toBe(true), { timeout: 1000 });
  },
};

/** trigger=focus-visible: pointer hover never opens it, keyboard focus always does. */
export const Trigger = {
  args: { ...stateArgs.default, ...optionalArgs.trigger.with },
  play: async (c: Ctx) => {
    const trigger = part(c, 'trigger') as HTMLElement;
    await userEvent.hover(trigger);
    await new Promise((resolve) => setTimeout(resolve, 50));
    await expect(painted(part(c, 'panel')), 'hover never opens a focus-visible tip').toBe(false);
    await userEvent.unhover(trigger);
    await userEvent.tab();
    await waitFor(() => expect(painted(part(c, 'panel')), 'keyboard focus opens the tip').toBe(true));
  },
};
