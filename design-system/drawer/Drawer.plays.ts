/** Drawer play assertions: open/close, focus, scroll lock, responsive sizes and geometry. */
import { expect, userEvent, waitFor } from 'storybook/test';
import { anchored, motionSettled } from '../core/_kit/visual';
import contract from '../contract.json' with { type: 'json' };

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
const MESSAGES = (contract.messages as Record<string, Record<string, string>>)['drawer'];
/**
 * The document owning the story canvas.
 *
 * @param c - Story context.
 * @returns The document owning the story canvas.
 */
const doc = (c: Ctx) => c.canvasElement.ownerDocument;
/**
 * The first element with a given data-part name.
 *
 * @param c - Story context.
 * @param name - The part name.
 * @returns The first element with a given data-part name.
 */
const at = (c: Ctx, name: string) => doc(c).querySelector<HTMLElement>(`[data-part="${name}"]`);
/**
 * Every element with a given data-part name.
 *
 * @param c - Story context.
 * @param name - The part name.
 * @returns Every element with a given data-part name.
 */
const every = (c: Ctx, name: string) => Array.from(doc(c).querySelectorAll<HTMLElement>(`[data-part="${name}"]`));
/**
 * The drawer root element.
 *
 * @param c - Story context.
 * @returns The drawer root element.
 */
const root = (c: Ctx) => at(c, 'root') as HTMLElement;
/**
 * The drawer panel element.
 *
 * @param c - Story context.
 * @returns The drawer panel element.
 */
const panel = (c: Ctx) => at(c, 'panel');
/**
 * The drawer root's data-state attribute.
 *
 * @param c - Story context.
 * @returns The drawer root's data-state attribute.
 */
const stateOf = (c: Ctx) => root(c).getAttribute('data-state') ?? '';
/**
 * The lock is a body attribute plus the overflow the engine computes from it.
 *
 * @param c - Story context.
 * @returns The lock is a body attribute plus the overflow the engine computes from it.
 */
const locked = (c: Ctx) => {
  const body = doc(c).body;
  return body.hasAttribute('data-scroll-locked') || getComputedStyle(body).overflow === 'hidden';
};
/**
 * Whether focus is inside the given element.
 *
 * @param c - Story context.
 * @param el - The element to check, or null.
 * @returns True when focus is inside the given element.
 */
const focusIn = (c: Ctx, el: Element | null) => !!el && el.contains(doc(c).activeElement);

/**
 * Wait until the entry transition has settled at full opacity.
 *
 * @param el - The element to wait on, or null.
 * @returns Resolves when the action completes.
 */
const settled = async (el: HTMLElement | null) => {
  await waitFor(() => expect(el && getComputedStyle(el).opacity).toBe('1'));
};
/**
 * The footer's buttons.
 *
 * @param c - Story context.
 * @returns The footer's buttons.
 */
const footerButtons = (c: Ctx) => Array.from(doc(c).querySelectorAll<HTMLElement>('[data-part="footer"] button'));


/**
 * Measure a design token's pixel width.
 *
 * @param c - Story context.
 * @param token - The token name without its leading dashes.
 * @returns The token's width in pixels.
 */
function tokenPx(c: Ctx, token: string): number {
  const probe = doc(c).createElement('div');
  probe.style.position = 'absolute';
  probe.style.visibility = 'hidden';
  probe.style.width = `var(--${token})`;
  doc(c).body.append(probe);
  const px = probe.getBoundingClientRect().width;
  probe.remove();
  return px;
}

/**
 * Whether the viewport is at or below the phone breakpoint token.
 *
 * @param c - Story context.
 * @returns True when the viewport is at or below the phone breakpoint token.
 */
const isPhone = (c: Ctx) => {
  const win = doc(c).defaultView as Window;
  const bp = tokenPx(c, 'breakpoint-sm');
  return Number.isFinite(bp) && bp > 0 && win.innerWidth <= bp;
};

/**
 * The runner's viewport, when there is one; a desktop or Storybook run keeps its own.
 *
 * Reached through the runner's own channel, never by importing the vitest browser context module:
 * importing that specifier -- at module scope or lazily -- throws "Failed to resolve module specifier"
 * inside this browser bundle, measured under `--project=storybook`. The runner global is the same object
 * that module reads its `sessionId` and `iframeId` from, and it is absent outside the runner, so a
 * Storybook run never reaches this function.
 *
 * @param width - The target viewport width.
 * @param height - The target viewport height.
 * @returns Whether the runner channel applied the change.
 */
async function setViewport(width: number, height: number): Promise<boolean> {
  const runner = (globalThis as { __vitest_browser_runner__?: { sessionId?: unknown; iframeId?: unknown } }).__vitest_browser_runner__;
  if (!runner?.sessionId) return false;
  const win = window;
  // Await the browser resize after a size change; unchanged resolves on the ack.
  const changing = Math.abs(win.innerWidth - width) > 1;
  return await new Promise<boolean>((resolve) => {
    const channel = new BroadcastChannel(`vitest:${String(runner.sessionId)}`);
    let settled = false;
    const finish = (ok: boolean) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      win.removeEventListener('resize', applied);
      channel.close();
      resolve(ok);
    };
    const applied = () => {
      if (Math.abs(win.innerWidth - width) <= 1) finish(true);
    };
    const timer = setTimeout(() => finish(false), 2000);
    win.addEventListener('resize', applied);
    channel.addEventListener('message', (event: MessageEvent) => {
      const data = event.data as { event?: string };
      if (data?.event === 'viewport:done' && !changing) finish(true);
      if (data?.event === 'viewport:fail') finish(false);
    });
    channel.postMessage({ event: 'viewport', width, height, iframeId: runner.iframeId });
  });
}

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  /** Overlay, placement right: the panel sits on the end edge at the drawer-size token. */
  Default: async (c) => {
    const win = doc(c).defaultView as Window;
    const trigger = at(c, 'trigger') as HTMLButtonElement;
    await waitFor(() => expect(panel(c), 'the panel is in the frame').not.toBeNull());
    await settled(panel(c));
    await expect(stateOf(c), 'the open state is on the root').toContain('open');
    await expect(locked(c), 'the page scroll is locked while it is open').toBe(true);
    await waitFor(() => expect(focusIn(c, panel(c)), 'focus is trapped inside the panel').toBe(true));
    for (const name of ['scrim', 'header', 'body', 'footer', 'close'])
      await expect(at(c, name), `the ${name} part renders`).not.toBeNull();
    await motionSettled(c);
    if (!isPhone(c)) {
      await expect(
        Math.abs(panel(c)!.getBoundingClientRect().width - tokenPx(c, 'component-drawer-size')),
        'the panel is the drawer-size token wide',
      ).toBeLessThanOrEqual(1);
      await expect(
        Math.abs(panel(c)!.getBoundingClientRect().right - win.innerWidth),
        'placement=right puts it on the end edge',
      ).toBeLessThanOrEqual(1);
    }
    // Escape closes it and hands focus back to the trigger.
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(panel(c), 'Escape closes the drawer').toBeNull());
    await expect(locked(c), 'the body scroll lock is released on close').toBe(false);
    await waitFor(() => expect(doc(c).activeElement, 'focus returns to the trigger').toBe(trigger));
    // It opens again, so the frame matches the state its args declare.
    await userEvent.click(trigger);
    await waitFor(() => expect(panel(c), 'the trigger opens it again').not.toBeNull());
  },

  /** placement=bottom is the bottom sheet above the breakpoint. */
  Open: async (c) => {
    const win = doc(c).defaultView as Window;
    await waitFor(() => expect(panel(c)).not.toBeNull());
    await settled(panel(c));
    if (isPhone(c)) {
      await expect(stateOf(c), 'the phone form is fullscreen').toContain('fullscreen');
      return;
    }
    await motionSettled(c);
    const box = panel(c)!.getBoundingClientRect();
    anchored(box.width, 'viewport', 1, { ...c, label: 'the bottom sheet spans the viewport width' });
    anchored(box.bottom, win.innerHeight, 1, { ...c, label: 'the bottom sheet sits on the bottom edge' });
  },

  /** Closed: no panel until the trigger is used. */
  Closed: async (c) => {
    const trigger = at(c, 'trigger') as HTMLButtonElement;
    await expect(panel(c), 'a closed drawer renders no panel').toBeNull();
    await expect(stateOf(c), 'the closed state is on the root').toContain('closed');
    await userEvent.click(trigger);
    await waitFor(() => expect(panel(c), 'the trigger opens it').not.toBeNull());
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(panel(c), 'Escape closes it').toBeNull());
    await waitFor(() => expect(doc(c).activeElement, 'focus is back on the trigger').toBe(trigger));
  },

  /** persistent: the panel reserves its inset beside the content as a `region`, not a modal. */
  Expanded: async (c) => {
    await expect(stateOf(c), 'a reserving panel is expanded').toContain('expanded');
    await expect(at(c, 'scrim'), 'the persistent variant renders no scrim -- it is a region, not a modal').toBeNull();
    await expect(panel(c)!.getAttribute('role'), 'the reserving panel is a region').toBe('region');
    await expect(locked(c), 'the reserving panel does not lock the page').toBe(false);
    await expect(panel(c)!.querySelector('[data-part="body"]')!.textContent, 'the body carries its content').toContain(
      'Pinned beside the issue list',
    );
  },

  /** persistent at the narrow step: the panel takes the collapsed width token and stays a region. */
  Collapsed: async (c) => {
    await expect(stateOf(c), 'a panel at the narrow step is collapsed').toContain('collapsed');
    await expect(panel(c)!.getAttribute('role'), 'the reserving panel is a region').toBe('region');
    await expect(at(c, 'scrim'), 'the collapsed reserving panel renders no scrim').toBeNull();
    await motionSettled(c);
    if (!isPhone(c)) {
      const collapsedPx = tokenPx(c, 'component-drawer-size-collapsed');
      const expected = collapsedPx > 0 ? collapsedPx : tokenPx(c, 'component-drawer-size');
      await expect(
        Math.abs(panel(c)!.getBoundingClientRect().width - expected),
        'the collapsed panel is the collapsed size token wide',
      ).toBeLessThanOrEqual(1);
    }
  },

  /** The phone form: full width, top at the persistent header, bottom at the visual viewport's edge. */
  Fullscreen: async (c) => {
    const win = doc(c).defaultView as Window;
    const restore = { width: win.innerWidth, height: win.innerHeight };
    await motionSettled(c);
    try {
      if (!isPhone(c)) await setViewport(375, 568);
      await waitFor(() => expect(stateOf(c), 'the fullscreen state is on the root').toContain('fullscreen'));
      await settled(panel(c));
      const box = panel(c)!.getBoundingClientRect();
      anchored(box.width, 'viewport', 1, { ...c, label: 'the fullscreen panel is full width' });
      await expect(
        Math.abs(box.top - tokenPx(c, 'component-header-height')),
        'its top is the persistent header height',
      ).toBeLessThanOrEqual(1);
      anchored(box.bottom, win.innerHeight, 1, { ...c, label: 'its bottom is the viewport bottom edge' });
      // The close control is inside the panel and the footer clears the safe area.
      await waitFor(() =>
        expect(
          focusIn(c, panel(c)),
          `focus is inside the panel: active=${doc(c).activeElement?.tagName}.${doc(c).activeElement?.getAttribute('data-part') ?? ''} parts=${every(c, 'panel').length}`,
        ).toBe(true),
      );
      await expect(panel(c)!.querySelector('[data-part="close"]'), 'the close control is inside the panel').not.toBeNull();
      await expect(
        getComputedStyle(at(c, 'footer')!).paddingBottom,
        'the footer pads the safe-area inset',
      ).not.toBe('0px');
      await expect(locked(c), 'the page scroll is locked').toBe(true);
    } finally {
      await setViewport(restore.width, restore.height);
    }
    // ...and released once it closes, at either width.
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(panel(c)).toBeNull());
    await expect(locked(c), 'the body scroll lock is released').toBe(false);
    // The trigger opens it again, so the frame matches the state its args declare.
    await userEvent.click(at(c, 'trigger') as HTMLButtonElement);
    await waitFor(() => expect(panel(c), 'the trigger opens it again').not.toBeNull());
  },

  /** Geometry: the header's inset is the body's, and the body never clips what it holds. */
  Geometry: async (c) => {
    await waitFor(() => expect(panel(c)).not.toBeNull());
    await settled(panel(c));
    const header = at(c, 'header') as HTMLElement;
    const body = at(c, 'body') as HTMLElement;
    await motionSettled(c);
    anchored(header.getBoundingClientRect().left, body.getBoundingClientRect().left, 1, { ...c, label: 'the header inset agrees with the body' });
    anchored(body.scrollHeight, body.clientHeight, 1, { ...c, label: 'the body does not overflow itself' });
    for (const control of [at(c, 'close')!, ...footerButtons(c)]) {
      const box = control.getBoundingClientRect();
      anchored(Math.min(box.width, box.height), 44, 1, { ...c, label: 'every control clears the touch floor' });
    }
  },

  /** The trigger path: it opens the drawer, and the close control returns focus to it. */
  WithTrigger: async (c) => {
    const trigger = at(c, 'trigger') as HTMLButtonElement;
    await expect(panel(c), 'the with-trigger frame starts closed').toBeNull();
    await userEvent.click(trigger);
    await waitFor(() => expect(panel(c), 'the trigger opens the drawer').not.toBeNull());
    await waitFor(() => expect(focusIn(c, panel(c)), 'focus enters the panel').toBe(true));
    await userEvent.click(at(c, 'close')!);
    await waitFor(() => expect(panel(c), 'the close control closes it').toBeNull());
    await waitFor(() => expect(doc(c).activeElement, 'focus returns to the trigger').toBe(trigger));
    // A scrim click is the third path, and returns focus the same way.
    await userEvent.click(trigger);
    await waitFor(() => expect(panel(c), 'it opens again').not.toBeNull());
    const scrim = at(c, 'scrim')!;
    await motionSettled(c);
    const box = scrim.getBoundingClientRect();
    await userEvent.pointer({ target: scrim, coords: { x: 4, y: 4 }, keys: '[MouseLeft]' });
    anchored(box.width, 'viewport', 1, { ...c, label: 'the scrim is the layer the click left' });
    await waitFor(() => expect(panel(c), 'the scrim click closes it').toBeNull());
    await waitFor(() => expect(doc(c).activeElement, 'focus is back on the trigger').toBe(trigger));
  },

  /** No trigger supplied: none is rendered, and the page opens it through `open`. */
  WithoutTrigger: async (c) => {
    await expect(every(c, 'trigger').length, 'no trigger is rendered, and none is invented').toBe(0);
    await expect(panel(c), 'the page opened it through `open`').not.toBeNull();
    await expect(stateOf(c), 'the open state is on the root').toContain('open');
    await expect(locked(c), 'the page scroll is locked').toBe(true);
    await expect(at(c, 'close')!.getAttribute('aria-label'), 'the close control is named from messages').toBe(MESSAGES.close);
    await motionSettled(c);
    anchored(at(c, 'close')!.getBoundingClientRect().height, 44, 1, { ...c, label: 'the close control clears the touch floor' });
  },
};
