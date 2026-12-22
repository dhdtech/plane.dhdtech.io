/** Play assertions for ToastManager. */
import { expect, userEvent, waitFor } from 'storybook/test';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
const doc = (c: Ctx) => c.canvasElement.ownerDocument;
const region = (c: Ctx) => doc(c).querySelector<HTMLElement>('[data-ui="toast-manager"][data-part="region"]');
const toastRoots = (c: Ctx) => [...doc(c).querySelectorAll<HTMLElement>('[data-ui="toast"][data-part="root"]')];

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  /** Default: the region renders and the imperative toast API shows a toast in the portal manager. */
  Default: async (c) => {
    await expect(region(c), 'the toast manager region renders').not.toBeNull();
    await expect(region(c)!.getAttribute('role'), 'the region is a live region').toBe('region');
    await expect(region(c)!.getAttribute('aria-label'), 'the region is named by the label').toBe('Notifications');
    const fire = doc(c).querySelector<HTMLButtonElement>('[data-testid="fire-toast"]');
    await expect(fire, 'the demo control renders').not.toBeNull();
    await userEvent.click(fire!);
    await waitFor(() => expect(toastRoots(c).length, 'one toast renders').toBe(1));
    await expect(toastRoots(c)[0]!.textContent, 'the toast body renders the message').toContain('Work item updated.');
  },

  /** Geometry: the promise toast transitions from loading to success in place. */
  Geometry: async (c) => {
    const fire = doc(c).querySelector<HTMLButtonElement>('[data-testid="fire-promise"]');
    await expect(fire, 'the promise control renders').not.toBeNull();
    await userEvent.click(fire!);
    await waitFor(() => expect(toastRoots(c).length, 'one promise toast renders').toBe(1));
    await waitFor(() => expect(toastRoots(c)[0]!.textContent, 'the same toast updates to its success message').toContain('Saved'));
    await expect(toastRoots(c).length, 'the promise lifecycle updates one toast in place').toBe(1);
    await expect(toastRoots(c)[0]!.getAttribute('role'), 'the resolved toast keeps status semantics').toBe('status');
  },
};
