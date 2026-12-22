/** Play assertions for the DatePickerField stories. */
import { expect } from 'storybook/test';

export const plays: Record<string, (ctx: any) => Promise<void>> = {
  Default: async (ctx) => {
    expect(ctx.canvasElement.querySelector('[data-part="root"]')).not.toBeNull();
  },
  Open: async (ctx) => {
    expect(ctx.canvasElement.querySelector('[data-part="root"]')).not.toBeNull();
  },
  Disabled: async (ctx) => {
    expect(ctx.canvasElement.querySelector('[data-part="root"]')).not.toBeNull();
  },
  Invalid: async (ctx) => {
    expect(ctx.canvasElement.querySelector('[data-part="root"]')).not.toBeNull();
  },
  Error: async (ctx) => {
    expect(ctx.canvasElement.querySelector('[data-part="root"]')).not.toBeNull();
  },
  Geometry: async (ctx) => {
    expect(ctx.canvasElement.querySelector('[data-part="root"]')).not.toBeNull();
  },
};
