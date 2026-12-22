/** Play assertions for ModalPortal. */
import { expect, userEvent, waitFor } from 'storybook/test';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
const doc = (c: Ctx) => c.canvasElement.ownerDocument;
const inDoc = (c: Ctx, name: string) =>
  doc(c).querySelector<HTMLElement>(`[data-ui="modal-portal"][data-part="${name}"]`);

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  /** Default: the portal node hosts the modal with dialog semantics and focus inside. */
  Default: async (c) => {
    await waitFor(() => expect(inDoc(c, 'panel'), 'the open modal portal renders its panel').not.toBeNull());
    const panel = inDoc(c, 'panel')!;
    await expect(panel.getAttribute('role'), 'the panel is a dialog').toBe('dialog');
    await expect(panel.getAttribute('aria-modal'), 'the panel is modal').toBe('true');
    await expect(panel.contains(doc(c).activeElement), 'focus enters the panel').toBe(true);
    await expect(doc(c).body.style.overflow, 'body scroll is locked').toBe('hidden');
  },

  /** Open: the second frame resolves its own portal id and renders the requested width step. */
  Open: async (c) => {
    await waitFor(() => expect(inDoc(c, 'panel'), 'the open frame renders its panel').not.toBeNull());
    const panel = inDoc(c, 'panel')!;
    await expect(panel.getAttribute('data-width'), 'the requested width step is recorded').toBe('lg');
    await expect(panel.className, 'the lg width token class is applied').toContain('var(--component-dialog-width-lg)');
  },

  /** Closed: no panel renders and the root carries the closed state. */
  Closed: async (c) => {
    const root = c.canvasElement.querySelector<HTMLElement>('[data-ui="modal-portal"][data-part="root"]');
    await expect(root?.getAttribute('data-state'), 'the closed state is carried on the root').toBe('closed');
    await expect(inDoc(c, 'panel'), 'no panel renders while closed').toBeNull();
  },

  /** Fullscreen: the panel fills the viewport and carries the fullscreen state. */
  Fullscreen: async (c) => {
    await waitFor(() => expect(inDoc(c, 'panel'), 'the fullscreen panel renders').not.toBeNull());
    const panel = inDoc(c, 'panel')!;
    await expect(panel.getAttribute('data-state'), 'the fullscreen state is carried').toContain('fullscreen');
    await expect(panel.className, 'the fullscreen panel fills the viewport').toContain('inset-0');
  },

  /** Geometry: Escape closes the topmost portal and restores body scroll. */
  Geometry: async (c) => {
    await waitFor(() => expect(inDoc(c, 'panel'), 'the panel is open before Escape').not.toBeNull());
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(inDoc(c, 'panel'), 'Escape closes the portal').toBeNull());
    await expect(doc(c).body.style.overflow, 'body scroll is restored on close').toBe('');
  },
};
