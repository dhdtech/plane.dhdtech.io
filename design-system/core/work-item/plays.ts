/** Builds the minimal typed play record every generated work-item story expects. */
import { expect } from 'storybook/test';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };

/** Convert a kebab state token to the generated story name. */
function pascal(state: string): string {
  return state.split('-').map((w) => (w ? w.charAt(0).toUpperCase() + w.slice(1) : w)).join('');
}

/**
 * Build the play record: Default, Geometry and one play per declared state.
 *
 * @param id - Component catalog id.
 * @param states - Declared state tokens.
 * @returns Play functions keyed by generated story name.
 */
export function makeWorkItemPlays(
  id: string,
  states: readonly string[],
): Record<string, (ctx: Ctx) => Promise<void>> {
  const root = (ctx: Ctx): HTMLElement | null =>
    ctx.canvasElement.querySelector<HTMLElement>(`[data-ui="${id}"][data-part="root"]`) ??
    ctx.canvasElement.querySelector<HTMLElement>(`[data-ui="${id}"]`);
  const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
    Default: async (ctx) => {
      await expect(root(ctx), `${id}: the root renders`).not.toBeNull();
    },
    Geometry: async (ctx) => {
      await expect(root(ctx), `${id}: the geometry frame renders`).not.toBeNull();
    },
  };
  for (const state of states) {
    plays[pascal(state)] = async (ctx) => {
      await expect(root(ctx), `${id}: the ${state} frame renders`).not.toBeNull();
      const carrier = ctx.canvasElement.ownerDocument.querySelector(`[data-state~="${state}"]`);
      await expect(carrier, `${id}: state ${state} has a carrier`).not.toBeNull();
    };
  }
  return plays;
}
