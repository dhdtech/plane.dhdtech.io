/** Play registry for DocumentSync covering load, sync, permission, presence and broadcast frames. */
import { expect } from 'storybook/test';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };

/**
 * Find the sync root.
 * @param c - Play context.
 * @returns Root element or null.
 */
const rootOf = (c: Ctx) => c.canvasElement.querySelector('[data-ui="document-sync"]') as HTMLElement | null;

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
    await expect(root?.getAttribute('data-page-type')).toBe('project');
    await expect(c.canvasElement.querySelectorAll('[data-part="member"]').length).toBe(2);
    const listed = Array.from(c.canvasElement.querySelectorAll('[data-part="event"]')).map((el) => el.textContent ?? '');
    await expect(listed.join(' ')).not.toContain('another document');
  },
  Geometry: async (c: Ctx) => {
    await expect(rootOf(c)).not.toBeNull();
  },
  Connecting: carries('connecting'),
  AwaitingSync: carries('awaiting-sync'),
  Synced: carries('synced'),
  Reconnecting: carries('reconnecting'),
  Disconnected: carries('disconnected'),
  Offline: async (c: Ctx) => {
    await carries('offline')(c);
    await expect(c.canvasElement.querySelector('[data-part="content"]')?.textContent ?? '').toContain('Last saved content');
  },
  Loading: carries('loading'),
  Empty: async (c: Ctx) => {
    await carries('empty')(c);
    const empty = c.canvasElement.querySelector('[data-part="empty"]') as HTMLElement | null;
    await expect(empty?.hasAttribute('hidden')).toBe(false);
  },
  Error: carries('error'),
  ReadOnly: carries('read-only'),
  Closed: async (c: Ctx) => {
    await carries('closed')(c);
    const reload = c.canvasElement.querySelector('[data-part="reload"]') as HTMLElement | null;
    await expect(reload).not.toBeNull();
  },
};
