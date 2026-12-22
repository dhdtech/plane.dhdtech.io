/** Plays for CalendarLayout: one minimal play per generated story. */
import { expect } from 'storybook/test';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };

/**
 * Find the component root.
 *
 * @param c - Story context.
 * @returns Root element or null.
 */
const rootOf = (c: Ctx) => c.canvasElement.querySelector('[data-part="root"]') as HTMLElement | null;
/**
 * Assert the frame mounted.
 *
 * @param c - Story context.
 * @returns Resolves when the root exists.
 */
const mounted = async (c: Ctx): Promise<void> => { await expect(rootOf(c)).not.toBeNull(); };

export const plays: Record<string, (ctx: any) => Promise<void>> = {
  Default: mounted,
  Geometry: mounted,
  Month: mounted,
  Week: mounted,
  Today: mounted,
  Selected: mounted,
  CurrentMonth: mounted,
  OutsideMonth: mounted,
  ReadOnly: mounted,
  Loading: mounted,
  Empty: mounted,
  Error: mounted,
  DropTarget: mounted,
};
