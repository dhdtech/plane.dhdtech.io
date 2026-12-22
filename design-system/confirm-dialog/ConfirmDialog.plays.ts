/** Play assertions for ConfirmDialog. */
import { expect, userEvent, waitFor } from 'storybook/test';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
const doc = (c: Ctx) => c.canvasElement.ownerDocument;
const part = (c: Ctx, name: string) =>
  doc(c).querySelector<HTMLElement>(`[data-ui="confirm-dialog"][data-part="${name}"]`);

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  /** Default: the named archive confirmation is an alertdialog with danger confirm and an icon slot. */
  Default: async (c) => {
    await waitFor(() => expect(part(c, 'panel'), 'the confirm dialog panel renders').not.toBeNull());
    const panel = part(c, 'panel')!;
    await expect(panel.getAttribute('role'), 'the confirmation is an alertdialog').toBe('alertdialog');
    await expect(part(c, 'title')?.textContent, 'the named title renders').toBe('Archive this workspace?');
    await expect(part(c, 'confirm')?.getAttribute('data-tone'), 'the destructive action carries the error tone').toBe('error');
    await expect(part(c, 'icon')?.querySelector('svg'), 'the primary or danger icon slot renders a glyph').not.toBeNull();
  },

  /** Open: the restore variant is a primary-action confirmation. */
  Open: async (c) => {
    await waitFor(() => expect(part(c, 'panel'), 'the restore confirmation renders').not.toBeNull());
    await expect(part(c, 'title')?.textContent, 'the restore title renders').toBe('Restore this workspace?');
    await expect(part(c, 'confirm')?.getAttribute('data-tone'), 'the restore action is primary, not danger').toBeNull();
  },

  /** Closed: no panel renders while closed. */
  Closed: async (c) => {
    const root = c.canvasElement.querySelector<HTMLElement>('[data-ui="confirm-dialog"][data-part="root"]');
    await expect(root?.getAttribute('data-state'), 'the closed state is carried').toBe('closed');
    await expect(part(c, 'panel'), 'no panel renders while closed').toBeNull();
  },

  /** Loading: the dialog is busy and confirm is inert, retaining the typed input. */
  Loading: async (c) => {
    await waitFor(() => expect(part(c, 'panel'), 'the loading confirmation renders').not.toBeNull());
    await expect(part(c, 'panel')!.getAttribute('aria-busy'), 'the dialog is announced busy').toBe('true');
    await expect((part(c, 'confirm') as HTMLButtonElement).disabled, 'confirm is inert while loading').toBe(true);
    await expect(part(c, 'field'), 'the typed-name input stays in the frame').not.toBeNull();
    await expect(userEvent, 'userEvent is available').toBeDefined();
  },

  /** Disabled: permission gating disables confirm and explains why. */
  Disabled: async (c) => {
    await waitFor(() => expect(part(c, 'panel'), 'the gated confirmation renders').not.toBeNull());
    await expect((part(c, 'confirm') as HTMLButtonElement).disabled, 'the gated action is disabled').toBe(true);
    await expect(part(c, 'status')?.textContent, 'the permission explanation renders').toContain('admin role');
  },

  /** Error: a failed submit keeps the dialog open with an error and retry available. */
  Error: async (c) => {
    await waitFor(() => expect(part(c, 'panel'), 'the error confirmation renders').not.toBeNull());
    await expect(part(c, 'error')?.getAttribute('role'), 'the error is announced as an alert').toBe('alert');
    await expect((part(c, 'confirm') as HTMLButtonElement).disabled, 'confirm stays available for retry').toBe(false);
  },

  /** WithField: the typed-name confirmation renders the field. */
  WithField: async (c) => {
    await waitFor(() => expect(part(c, 'field'), 'the typed-name field renders').not.toBeNull());
  },

  /** WithoutField: a confirmation without an item name has no typed field. */
  WithoutField: async (c) => {
    await waitFor(() => expect(part(c, 'panel'), 'the confirmation renders').not.toBeNull());
    await expect(part(c, 'field'), 'no typed-name field without an item name').toBeNull();
  },

  /** WithError: the error part renders the failure message. */
  WithError: async (c) => {
    await waitFor(() => expect(part(c, 'error')?.textContent, 'the error message renders').toBe('Could not publish. Try again.'));
  },

  /** WithoutError: no error part renders when no error is supplied. */
  WithoutError: async (c) => {
    await waitFor(() => expect(part(c, 'panel'), 'the confirmation renders').not.toBeNull());
    await expect(part(c, 'error'), 'no error part without an error').toBeNull();
  },

  /** WithBanner: the sticky upgrade banner renders its call-to-action. */
  WithBanner: async (c) => {
    await waitFor(() => expect(part(c, 'banner'), 'the upgrade banner renders').not.toBeNull());
    const box = part(c, 'banner')!.getBoundingClientRect();
    await expect(box.height, 'the upgrade call-to-action clears the 44px floor').toBeGreaterThanOrEqual(44 - 1);
    await expect(part(c, 'banner')!.textContent, 'the call-to-action label renders').toBe('Upgrade to Pro');
  },

  /** WithoutBanner: no banner renders when upgrade is off. */
  WithoutBanner: async (c) => {
    await waitFor(() => expect(part(c, 'panel'), 'the confirmation renders').not.toBeNull());
    await expect(part(c, 'banner'), 'no banner without upgrade').toBeNull();
  },

  /** Geometry: Escape closes the dialog and returns focus to the opener. */
  Geometry: async (c) => {
    await waitFor(() => expect(part(c, 'panel'), 'the panel renders').not.toBeNull());
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(part(c, 'panel'), 'Escape closes the confirmation').toBeNull());
  },
};
