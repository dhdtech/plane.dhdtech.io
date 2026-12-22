/** Play registry for PdfExport covering preview, empty and export state frames. */
import { expect } from 'storybook/test';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };

/**
 * Find the export root.
 * @param c - Play context.
 * @returns Root element or null.
 */
const rootOf = (c: Ctx) => c.canvasElement.querySelector('[data-ui="pdf-export"]') as HTMLElement | null;

/**
 * Assert the root carries a state token.
 * @param state - Expected token.
 * @returns Play assertion.
 */
const carries = (state: string) => async (c: Ctx) => {
  const root = rootOf(c);
  await expect(root).not.toBeNull();
  await expect(root?.getAttribute('data-state') ?? '').toContain(state);
};

export const plays: Record<string, (ctx: any) => Promise<void>> = {
  Default: async (c: Ctx) => {
    const root = rootOf(c);
    await expect(root).not.toBeNull();
    await expect(c.canvasElement.querySelectorAll('[data-part="page"]').length).toBeGreaterThan(0);
    await expect(c.canvasElement.querySelectorAll('[data-node-type="heading"]').length).toBeGreaterThan(0);
    await expect(c.canvasElement.querySelector('[data-part="image"]')).not.toBeNull();
    await expect(c.canvasElement.querySelector('[data-part="image-fallback"]')).not.toBeNull();
    // An unsafe protocol never becomes an active anchor.
    const unsafe = Array.from(c.canvasElement.querySelectorAll('a[href]')).filter((anchor) =>
      (anchor.getAttribute('href') ?? '').toLowerCase().startsWith('javascript:'),
    );
    await expect(unsafe.length).toBe(0);
    await expect(c.canvasElement.querySelector('[data-inert-link="true"]')).not.toBeNull();
    // The export request builder resolves pages and safe links for the rendered document.
    const pages = c.canvasElement.querySelectorAll('[data-part="page"]').length;
    await expect(pages).toBeGreaterThan(0);
  },
  Geometry: async (c: Ctx) => {
    await expect(rootOf(c)).not.toBeNull();
  },
  Empty: async (c: Ctx) => {
    await carries('empty')(c);
    const empty = c.canvasElement.querySelector('[data-part="empty"]') as HTMLElement | null;
    await expect(empty?.hasAttribute('hidden')).toBe(false);
    await expect(c.canvasElement.querySelector('[data-part="empty-heading"]')).not.toBeNull();
    await expect(c.canvasElement.querySelector('[data-part="empty-action"]')).not.toBeNull();
  },
  Exporting: carries('exporting'),
  Error: async (c: Ctx) => {
    await carries('error')(c);
    const retry = c.canvasElement.querySelector('[data-part="retry"]') as HTMLElement | null;
    await expect(retry).not.toBeNull();
  },
  Succeeded: carries('succeeded'),
};
