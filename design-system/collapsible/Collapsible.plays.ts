import type { ReactNode } from 'react';
type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
const rootOf = (ctx: Ctx, id: string): HTMLElement | null => ctx.canvasElement.querySelector(`[data-ui="${id}"]`) as HTMLElement | null;
export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  Default: async (ctx) => {
    const root = rootOf(ctx, 'collapsible');
    if (!root) throw new Error('collapsible: root did not render for Default');
  },
  Geometry: async (ctx) => {
    const root = rootOf(ctx, 'collapsible');
    if (!root) throw new Error('collapsible: root did not render for Geometry');
  },
  Open: async (ctx) => {
    const root = rootOf(ctx, 'collapsible');
    if (!root) throw new Error('collapsible: root did not render for Open');
  },
  Closed: async (ctx) => {
    const root = rootOf(ctx, 'collapsible');
    if (!root) throw new Error('collapsible: root did not render for Closed');
  },
  Disabled: async (ctx) => {
    const root = rootOf(ctx, 'collapsible');
    if (!root) throw new Error('collapsible: root did not render for Disabled');
  },
};
