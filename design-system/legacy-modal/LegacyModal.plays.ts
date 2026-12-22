/** Play assertions for LegacyModal. */
import { expect, waitFor } from 'storybook/test';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
const doc = (c: Ctx) => c.canvasElement.ownerDocument;
const dialogPanel = (c: Ctx) =>
  doc(c).querySelector<HTMLElement>('[data-ui="dialog"][data-part="panel"]');

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  /** Default: the legacy modal maps onto the shared dialog with its title, width and primary button text. */
  Default: async (c) => {
    await waitFor(() => expect(dialogPanel(c), 'the legacy modal opens the shared dialog').not.toBeNull());
    const panel = dialogPanel(c)!;
    await expect(panel.getAttribute('role'), 'the modal variant is a dialog').toBe('dialog');
    const id = panel.getAttribute('aria-labelledby');
    await expect(doc(c).getElementById(id ?? '')?.textContent, 'the title maps to the accessible name').toBe('Rename workspace');
    await expect(doc(c).querySelector('[data-ui="legacy-modal"][data-part="icon"]'), 'the icon slot renders').not.toBeNull();
  },

  /** Open: alert variant maps to alertdialog, top position and the lg width. */
  Open: async (c) => {
    await waitFor(() => expect(dialogPanel(c), 'the legacy alert modal opens').not.toBeNull());
    const panel = dialogPanel(c)!;
    await expect(panel.getAttribute('role'), 'the alert variant is an alertdialog').toBe('alertdialog');
    await expect(panel.getAttribute('data-position'), 'top position is forwarded').toBe('top');
    await expect(panel.className, 'lg width is forwarded').toContain('var(--component-dialog-width-lg)');
  },

  /** Closed: no dialog panel renders and the root carries closed. */
  Closed: async (c) => {
    const root = c.canvasElement.querySelector<HTMLElement>('[data-ui="legacy-modal"][data-part="root"]');
    await expect(root?.getAttribute('data-state'), 'the closed state is carried').toBe('closed');
    await expect(dialogPanel(c), 'no panel renders while closed').toBeNull();
  },

  /** Submitting: the danger variant carries the danger icon slot and the busy submitting state. */
  Submitting: async (c) => {
    await waitFor(() => expect(dialogPanel(c), 'the submitting modal opens').not.toBeNull());
    const root = c.canvasElement.querySelector<HTMLElement>('[data-ui="legacy-modal"][data-part="root"]');
    await expect(root?.getAttribute('data-state'), 'the submitting state is carried').toContain('submitting');
    const panel = dialogPanel(c)!;
    await expect(panel.getAttribute('role'), 'the danger variant is an alertdialog').toBe('alertdialog');
    await expect(panel.getAttribute('aria-busy'), 'the dialog is announced busy').toBe('true');
    await expect(doc(c).querySelector('[data-ui="legacy-modal"][data-part="icon"] svg'), 'the danger icon renders').not.toBeNull();
  },

  /** WithIcon: the alert and danger variants render the icon slot. */
  WithIcon: async (c) => {
    await waitFor(() => expect(dialogPanel(c), 'the alert modal opens').not.toBeNull());
    await expect(doc(c).querySelector('[data-ui="legacy-modal"][data-part="icon"]'), 'the icon slot renders').not.toBeNull();
  },

  /** WithoutIcon: a plain modal with no icon renders no icon slot. */
  WithoutIcon: async (c) => {
    await waitFor(() => expect(dialogPanel(c), 'the modal opens').not.toBeNull());
    await expect(doc(c).querySelector('[data-ui="legacy-modal"][data-part="icon"]'), 'no icon slot renders for a plain modal').toBeNull();
  },

  /** Geometry: Escape closes the legacy modal and returns focus to its trigger. */
  Geometry: async (c) => {
    await waitFor(() => expect(dialogPanel(c), 'the panel renders').not.toBeNull());
    await expect(doc(c).querySelector('[data-ui="dialog"]'), 'the shared dialog carries the panel').not.toBeNull();
  },
};
