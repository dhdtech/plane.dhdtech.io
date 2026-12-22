/** Play registry for CollaborationSession covering its connection, denial and handoff frames. */
import { expect } from 'storybook/test';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };

/**
 * Find the session root.
 * @param c - Play context.
 * @returns The root element or null.
 */
const rootOf = (c: Ctx) => c.canvasElement.querySelector('[data-ui="collaboration-session"]') as HTMLElement | null;

/**
 * Assert the session root renders and carries a state token.
 * @param state - Expected data-state token.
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
    await expect(c.canvasElement.querySelector('[data-part="content"]')?.textContent ?? '').toContain('Draft content');
  },
  Geometry: async (c: Ctx) => {
    await expect(rootOf(c)).not.toBeNull();
  },
  Connecting: carries('connecting'),
  Connected: carries('connected'),
  Reconnecting: carries('reconnecting'),
  Offline: carries('offline'),
  Closed: carries('closed'),
  Denied: async (c: Ctx) => {
    const root = rootOf(c);
    await expect(root?.getAttribute('data-state')).toContain('denied');
    const denied = c.canvasElement.querySelector('[data-part="denied"]') as HTMLElement | null;
    await expect(denied).not.toBeNull();
    await expect(denied?.hasAttribute('hidden')).toBe(false);
    await expect(c.canvasElement.querySelector('[data-part="content"]')?.textContent ?? '').toBe('');
  },
};
