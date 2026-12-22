/**
 * Play functions for the Dialog story.
 *
 * Geometry is a band around a declared reference, never a one-sided compare.
 */
import { expect, fireEvent, userEvent, waitFor } from 'storybook/test';
import { anchored, motionSettled, revealed } from '../core/_kit/visual';
import contract from '../contract.json' with { type: 'json' };

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
const MESSAGES = (contract.messages as Record<string, Record<string, string>>)['dialog'];
/**
 * Return the story canvas owner document.
 *
 * @param c - Story context.
 * @returns The owner document.
 */
const doc = (c: Ctx) => c.canvasElement.ownerDocument;
/**
 * Find one named part in the story document.
 *
 * @param c - Story context.
 * @param name - Part name.
 * @returns The part element or null.
 */
const at = (c: Ctx, name: string) => doc(c).querySelector<HTMLElement>(`[data-part="${name}"]`);
/**
 * Find every named part in the story document.
 *
 * @param c - Story context.
 * @param name - Part name.
 * @returns All matching part elements.
 */
const every = (c: Ctx, name: string) => Array.from(doc(c).querySelectorAll<HTMLElement>(`[data-part="${name}"]`));
/**
 * Return the root part element.
 *
 * @param c - Story context.
 * @returns The root element.
 */
const root = (c: Ctx) => at(c, 'root') as HTMLElement;
/**
 * Return the root data-state attribute.
 *
 * @param c - Story context.
 * @returns The state string or an empty string.
 */
const stateOf = (c: Ctx) => root(c).getAttribute('data-state') ?? '';
/**
 * Return the panel part element.
 *
 * @param c - Story context.
 * @returns The panel element or null.
 */
const panel = (c: Ctx) => at(c, 'panel');
/**
 * The portaled close tooltip, present only while it is open.
 *
 * @param c - Story context.
 * @returns The tooltip element or null.
 */
const closeTooltip = (c: Ctx) => doc(c).querySelector('body > [data-part="tooltip"]') as HTMLElement | null;

/**
 * Measure the close control box, glyph and inset from the panel corner.
 *
 * @param c - Story context.
 * @returns The close metrics.
 */
function closeMetrics(c: Ctx) {
  const header = at(c, 'header') as HTMLElement;
  const close = at(c, 'close') as HTMLElement;
  const glyph = close.querySelector('svg') as SVGElement;
  const panelBox = panel(c)!.getBoundingClientRect();
  const box = close.getBoundingClientRect();
  const glyphBox = glyph.getBoundingClientRect();
  const rtl = getComputedStyle(header).direction === 'rtl';
  return {
    header,
    close,
    glyph,
    panelBox,
    box,
    glyphBox,
    insetTop: box.top - panelBox.top,
    insetSide: rtl ? box.left - panelBox.left : panelBox.right - box.right,
    insideTop: box.top >= panelBox.top,
    insideSide: rtl ? box.left >= panelBox.left : box.right <= panelBox.right,
    glyphFits: glyphBox.width <= box.width && glyphBox.height <= box.height,
  };
}

/**
 * Assert the close control geometry and label prefix.
 *
 * @param c - Story context.
 * @param label - Label prefix for assertions.
 * @returns The measured close metrics.
 */
function expectCloseGeometry(c: Ctx, label: string) {
  const m = closeMetrics(c);
  // The touch floor, in both dimensions, and a square control.
  anchored(m.box.width, 44, 1, { ...c, label: `${label}: the close control width` });
  anchored(m.box.height, 44, 1, { ...c, label: `${label}: the close control height` });
  anchored(m.box.width, m.box.height, 1, { ...c, label: `${label}: the close control is square` });
  // Small and equal insets from the panel's top and side corner, inside the panel.
  expect(m.insideTop, `${label}: the close sits inside the panel top`).toBe(true);
  expect(m.insideSide, `${label}: the close sits inside the panel side`).toBe(true);
  expect(m.insetTop, `${label}: the close sits near the panel top corner`).toBeLessThanOrEqual(16);
  expect(m.insetSide, `${label}: the close sits near the panel side corner`).toBeLessThanOrEqual(16);
  expect(Math.abs(m.insetTop - m.insetSide), `${label}: the close inset is equal on top and side`).toBeLessThanOrEqual(1);
  // The 16px glyph is centered in the button and fits it.
  anchored(m.glyphBox.width, 'icon-size-sm', 1, { ...c, label: `${label}: the close glyph width` });
  anchored(m.glyphBox.height, 'icon-size-sm', 1, { ...c, label: `${label}: the close glyph height` });
  const buttonCx = m.box.left + m.box.width / 2;
  const buttonCy = m.box.top + m.box.height / 2;
  const glyphCx = m.glyphBox.left + m.glyphBox.width / 2;
  const glyphCy = m.glyphBox.top + m.glyphBox.height / 2;
  expect(Math.abs(glyphCx - buttonCx), `${label}: the glyph is centered horizontally`).toBeLessThanOrEqual(1);
  expect(Math.abs(glyphCy - buttonCy), `${label}: the glyph is centered vertically`).toBeLessThanOrEqual(1);
  expect(m.glyphFits, `${label}: the glyph fits its control`).toBe(true);
  return m;
}

/**
 * Read a token's rendered pixel value through a probe.
 *
 * @param c - Story context.
 * @param token - Token name.
 * @returns The rendered pixel value.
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
 * Return whether the viewport is at or below the resolved phone breakpoint.
 *
 * @param c - Story context.
 * @returns True in the phone frame.
 */
const isPhone = (c: Ctx) => {
  const win = doc(c).defaultView as Window;
  const bp = tokenPx(c, 'breakpoint-sm');
  return Number.isFinite(bp) && bp > 0 && win.innerWidth <= bp;
};

/**
 * Return whether the dialog scroll lock is active.
 *
 * @param c - Story context.
 * @returns True while locked.
 */
const locked = (c: Ctx) => {
  const body = doc(c).body;
  return body.hasAttribute('data-scroll-locked') || getComputedStyle(body).overflow === 'hidden';
};
/**
 * Return whether focus is inside the given element.
 *
 * @param c - Story context.
 * @param el - Element to check, or null.
 * @returns True when focus is inside el.
 */
const focusIn = (c: Ctx, el: Element | null) => !!el && doc(c).activeElement !== null && el.contains(doc(c).activeElement);

/**
 * Assert the close tooltip position beside the control inside the panel.
 *
 * @param c - Story context.
 * @param label - Label prefix for assertions.
 * @returns Nothing.
 */
function expectCloseTooltipGeometry(c: Ctx, label: string) {
  const header = at(c, 'header') as HTMLElement;
  const close = at(c, 'close') as HTMLElement;
  const tooltip = closeTooltip(c) as HTMLElement;
  const closeBox = close.getBoundingClientRect();
  const tipBox = tooltip.getBoundingClientRect();
  const panelBox = panel(c)!.getBoundingClientRect();
  const rtl = getComputedStyle(header).direction === 'rtl';
  const offset = tokenPx(c, 'component-tooltip-offset');
  const vis = revealed(tooltip);
  expect(vis.revealed, `${label}: the close tooltip has a visible box — ${vis.why}`).toBe(true);
  if (rtl) {
    anchored(tipBox.left, closeBox.right + offset, 1, { ...c, label: `${label}: the close tooltip sits one offset to the right of the close control` });
  } else {
    anchored(tipBox.right, closeBox.left - offset, 1, { ...c, label: `${label}: the close tooltip sits one offset to the left of the close control` });
  }
  anchored(
    (tipBox.top + tipBox.bottom) / 2,
    (closeBox.top + closeBox.bottom) / 2,
    1,
    { ...c, label: `${label}: the close tooltip is vertically centered with the close control` },
  );
  expect(
    tipBox.left >= panelBox.left - 1 &&
      tipBox.right <= panelBox.right + 1 &&
      tipBox.top >= panelBox.top - 1 &&
      tipBox.bottom <= panelBox.bottom + 1,
    `${label}: the close tooltip stays inside the panel`,
  ).toBe(true);
}

/**
 * Wait until the element's entry transition settles at opacity 1.
 *
 * @param el - Element to watch.
 * @returns A promise resolving once settled.
 */
const settled = async (el: HTMLElement | null) => {
  await waitFor(() => expect(el && getComputedStyle(el).opacity).toBe('1'));
};
/**
 * Return the footer button elements.
 *
 * @param c - Story context.
 * @returns The footer buttons.
 */
const footerButtons = (c: Ctx) => Array.from(doc(c).querySelectorAll<HTMLElement>('[data-part="footer"] button'));

/**
 * Set the runner viewport through its broadcast channel when running in vitest.
 *
 * @param width - Viewport width.
 * @param height - Viewport height.
 * @returns True when the viewport change was acknowledged.
 */
async function setViewport(width: number, height: number): Promise<boolean> {
  const runner = (globalThis as { __vitest_browser_runner__?: { sessionId?: unknown; iframeId?: unknown } }).__vitest_browser_runner__;
  if (!runner?.sessionId) return false;
  return await new Promise<boolean>((resolve) => {
    const channel = new BroadcastChannel(`vitest:${String(runner.sessionId)}`);
    let settled = false;
    const finish = (ok: boolean) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      channel.close();
      resolve(ok);
    };
    const timer = setTimeout(() => finish(false), 2000);
    channel.addEventListener('message', (event: MessageEvent) => {
      const data = event.data as { event?: string };
      if (data?.event === 'viewport:done') finish(true);
      if (data?.event === 'viewport:fail') finish(false);
    });
    channel.postMessage({ event: 'viewport', width, height, iframeId: runner.iframeId });
  });
}


export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  /** The resting frame is the open one: role, name, focus entry, and the size map's default step. */
  Default: async (c) => {
    await waitFor(() => expect(panel(c), 'the panel is in the frame').not.toBeNull());
    await settled(panel(c));
    await expect(panel(c)!.getAttribute('role'), 'the panel is the dialog').toBe('dialog');
    await expect(panel(c)!.getAttribute('aria-modal'), 'a modal dialog announces itself').toBe('true');
    // The role lives on exactly one element: the wrapper must not carry a second one.
    await expect(
      doc(c).querySelectorAll('[role="dialog"],[role="alertdialog"]').length,
      'exactly one element carries the dialog role',
    ).toBe(1);
    await expect(stateOf(c), 'the open state is on the root').toContain('open');
    const trigger = at(c, 'trigger') as HTMLButtonElement;
    await expect(focusIn(c, panel(c)), 'focus enters the dialog').toBe(true);
    await expect(panel(c)!.getAttribute('aria-labelledby'), 'the title names the dialog').toBe(
      at(c, 'header')!.querySelector('h2')!.id,
    );
    await expect(locked(c), 'the page scroll is locked while it is open').toBe(true);
    // Every declared part is in the frame (contract.json dialog.parts).
    for (const name of ['scrim', 'header', 'body', 'footer', 'close'])
      await expect(at(c, name), `the ${name} part renders`).not.toBeNull();
    await motionSettled(c);
    // Close tooltip anchors beside the control, hidden until hover or focus.
    const close = at(c, 'close') as HTMLElement;
    await expect(close.getAttribute('title'), 'the close control carries no native title tooltip').toBeNull();
    panel(c)!.focus();
    await waitFor(() => expect(closeTooltip(c), 'the close tooltip hides while the panel itself holds focus').toBeNull());
    await userEvent.hover(close);
    await waitFor(() => expect(closeTooltip(c), 'hovering the close control shows its tooltip').not.toBeNull());
    await motionSettled(c);
    expectCloseTooltipGeometry(c, 'hover');
    await fireEvent.pointerOut(close, { relatedTarget: panel(c), pointerType: 'mouse' });
    await fireEvent.pointerLeave(close, { pointerType: 'mouse' });
    await waitFor(() => expect(closeTooltip(c), 'leaving the close control hides its tooltip').toBeNull());
    await userEvent.tab();
    await waitFor(() => expect(doc(c).activeElement, 'Tab reaches the close control').toBe(close));
    await waitFor(() => expect(closeTooltip(c), 'keyboard focus shows the close tooltip').not.toBeNull());
    await motionSettled(c);
    expectCloseTooltipGeometry(c, 'keyboard focus');
    if (!isPhone(c)) {
      const rendered = panel(c)!.getBoundingClientRect().width;
      const token = tokenPx(c, 'component-dialog-width-md');
      await expect(Math.abs(rendered - token), `the md width token: rendered ${rendered} against ${token}`).toBeLessThanOrEqual(1);
    }
    // Escape closes it, releases the lock, and returns focus to the trigger.
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(panel(c), 'Escape closes the dialog').toBeNull());
    await expect(locked(c), 'the body scroll lock is released on close').toBe(false);
    await waitFor(() => expect(doc(c).activeElement, 'focus returns to the trigger').toBe(trigger));
    // ...and the trigger opens it again.
    await userEvent.click(trigger);
    await waitFor(() => expect(panel(c), 'the trigger opens it again').not.toBeNull());
  },

  /** The lg step: the panel's rendered width equals the lg token of the size map. */
  Open: async (c) => {
    await waitFor(() => expect(panel(c)).not.toBeNull());
    await settled(panel(c));
    await expect(
      doc(c).querySelectorAll('[role="dialog"],[role="alertdialog"]').length,
      'exactly one element carries the dialog role',
    ).toBe(1);
    if (isPhone(c)) {
      await expect(stateOf(c), 'the phone form is the sheet').toContain('sheet');
      return;
    }
    await motionSettled(c);
    const rendered = panel(c)!.getBoundingClientRect().width;
    const token = tokenPx(c, 'component-dialog-width-lg');
    await expect(Math.abs(rendered - token), `the lg width token: rendered ${rendered} against ${token}`).toBeLessThanOrEqual(1);
    await expect(panel(c)!.querySelector('[data-part="body"]')!.textContent, 'the body carries its content').toContain(
      'Website Redesign',
    );
  },

  /** Closed: no panel, no scrim, and the trigger the page opens it from. */
  Closed: async (c) => {
    const trigger = at(c, 'trigger') as HTMLButtonElement;
    await expect(panel(c), 'a closed dialog renders no panel').toBeNull();
    await expect(stateOf(c), 'the closed state is on the root').toContain('closed');
    await motionSettled(c);
    anchored(trigger.getBoundingClientRect().height, 44, 1, { ...c, label: 'the trigger clears the touch floor' });
    await userEvent.click(trigger);
    await waitFor(() => expect(panel(c), 'the trigger opens it').not.toBeNull());
    await expect(locked(c), 'opening locks the page scroll').toBe(true);
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(panel(c), 'Escape closes it').toBeNull());
    await expect(locked(c), 'closing releases the page scroll').toBe(false);
    await waitFor(() => expect(doc(c).activeElement, 'focus is back on the trigger').toBe(trigger));
  },

  /** Busy: the indicator replaces the content, and the confirm control is inert. */
  Loading: async (c) => {
    const body = at(c, 'body') as HTMLElement;
    await expect(body.getAttribute('aria-busy'), 'a busy body announces itself').toBe('true');
    await expect(body.textContent, 'the loading message renders').toContain(MESSAGES.loading);
    await expect(body.querySelector('ul'), 'the previous content is not rendered as content').toBeNull();
    const confirm = footerButtons(c).at(-1) as HTMLButtonElement;
    await expect(confirm.disabled, 'a busy dialog cannot be confirmed').toBe(true);
    await expect(confirm.getAttribute('aria-disabled'), 'the inert control is named as disabled').toBe('true');
    // A busy dialog is not dismissable by Escape or a scrim press.
    await userEvent.keyboard('{Escape}');
    await expect(panel(c), 'a busy dialog is not closed by Escape').not.toBeNull();
    const scrim = at(c, 'scrim')!;
    await userEvent.pointer({ target: scrim, coords: { x: 4, y: 4 }, keys: '[MouseLeft]' });
    await expect(panel(c), 'a busy dialog is not closed by a scrim click').not.toBeNull();
    await expect(stateOf(c), 'it stays open').toContain('open');
  },

  /** The phone form: at or below `breakpoint.sm` the dialog is a sheet on the bottom edge, full width. */
  Sheet: async (c) => {
    const win = doc(c).defaultView as Window;
    const restore = { width: win.innerWidth, height: win.innerHeight };
    await motionSettled(c);
    try {
      if (!isPhone(c)) await setViewport(375, 568);
      await waitFor(() => expect(stateOf(c), 'the sheet state is on the root').toContain('sheet'));
      const box = panel(c)!.getBoundingClientRect();
      anchored(box.width, 'viewport', 1, { ...c, label: 'the sheet is full width' });
      anchored(box.bottom, win.innerHeight, 1, { ...c, label: 'the sheet sits on the bottom edge' });
      anchored((box.top + box.bottom) / 2, win.innerHeight / 2, (win.innerHeight - box.height) / 2, { ...c, label: 'the sheet is capped at the visual viewport, not the layout height' });
      expectCloseGeometry(c, 'phone sheet');
      const close = at(c, 'close') as HTMLElement;
      panel(c)!.focus();
      await waitFor(() => expect(closeTooltip(c), 'the phone sheet close tooltip hides while the panel holds focus').toBeNull());
      await userEvent.hover(close);
      await waitFor(() => expect(closeTooltip(c), 'the phone sheet close tooltip shows on hover').not.toBeNull());
      await motionSettled(c);
      expectCloseTooltipGeometry(c, 'phone sheet');
      await fireEvent.pointerOut(close, { relatedTarget: panel(c), pointerType: 'mouse' });
      await fireEvent.pointerLeave(close, { pointerType: 'mouse' });
      const footer = at(c, 'footer') as HTMLElement;
      await expect(
        getComputedStyle(footer).paddingBottom,
        'the footer pads the safe-area inset',
      ).not.toBe('0px');
    } finally {
      await setViewport(restore.width, restore.height);
    }
  },

  /** Geometry: the two regions that must agree, and the touch floor on the controls the floor measures. */
  Geometry: async (c) => {
    await waitFor(() => expect(panel(c)).not.toBeNull());
    await settled(panel(c));
    const header = at(c, 'header') as HTMLElement;
    const body = at(c, 'body') as HTMLElement;
    const title = header.querySelector('h2') as HTMLElement;
    const close = at(c, 'close') as HTMLElement;
    // The header inset equals the body inset; a role check cannot see padding drift.
    await motionSettled(c);
    anchored(header.getBoundingClientRect().left, body.getBoundingClientRect().left, 1, { ...c, label: 'the header inset agrees with the body' });
    // A container against its content: the body never clips what it holds.
    anchored(body.scrollHeight, body.clientHeight, 1, { ...c, label: 'the body does not overflow itself' });
    // The close control is a square 44px target in the panel corner, glyph centered.
    expectCloseGeometry(c, 'desktop');
    // The title takes the room the close control leaves.
    const titleRight = title.getBoundingClientRect().right;
    const closeLeft = close.getBoundingClientRect().left;
    await expect(titleRight, 'the title ends before the close control').toBeLessThanOrEqual(closeLeft + 1);
    for (const control of [close, ...footerButtons(c)]) {
      const box = control.getBoundingClientRect();
      anchored(
        Math.min(box.width, box.height),
        44,
        1,
        { ...c, label: `every control clears the touch floor: ${control.outerHTML.slice(0, 60)} is ${box.width}x${box.height}` },
      );
    }
  },

  /** The trigger path: it opens the dialog, the trap cycles inside it, and every close path returns focus. */
  WithTrigger: async (c) => {
    const trigger = (at(c, 'trigger') as HTMLButtonElement) ?? null;
    await expect(trigger, 'the with-trigger frame renders a trigger').not.toBeNull();
    await expect(panel(c), 'the with-trigger frame starts closed').toBeNull();
    await userEvent.click(trigger!);
    await waitFor(() => expect(panel(c), 'the trigger opens the dialog').not.toBeNull());
    await waitFor(() => expect(focusIn(c, panel(c)), 'focus enters the dialog').toBe(true));
    // The trap cycles: Tab from the last control wraps back to the first.
    const controls = Array.from(panel(c)!.querySelectorAll<HTMLElement>('button:not([disabled])'));
    controls.at(-1)!.focus();
    await userEvent.keyboard('{Tab}');
    await expect(controls[0].contains(doc(c).activeElement) || doc(c).activeElement === controls[0], 'Tab cycles inside the panel').toBe(true);
    // Close by the close control: focus returns to the trigger.
    await userEvent.click(at(c, 'close')!);
    await waitFor(() => expect(panel(c), 'the close control closes it').toBeNull());
    await waitFor(() => expect(doc(c).activeElement, 'focus returns to the trigger').toBe(trigger));
    // Close by a scrim click: focus returns to the trigger too.
    await userEvent.click(trigger!);
    await waitFor(() => expect(panel(c), 'it opens again').not.toBeNull());
    const scrim = at(c, 'scrim')!;
    await userEvent.pointer({ target: scrim, coords: { x: 4, y: 4 }, keys: '[MouseLeft]' });
    await waitFor(() => expect(panel(c), 'the scrim click closes it').toBeNull());
    await waitFor(() => expect(doc(c).activeElement, 'focus is back on the trigger').toBe(trigger));
    await expect(locked(c), 'the page scroll is released').toBe(false);
  },

  /** No trigger supplied: none is rendered, and the page opens it through `open`. */
  WithoutTrigger: async (c) => {
    await expect(every(c, 'trigger').length, 'no trigger is rendered, and none is invented').toBe(0);
    await waitFor(() => expect(panel(c), 'the page opened it through `open`').not.toBeNull());
    await expect(stateOf(c), 'the open state is on the root').toContain('open');
    await expect(focusIn(c, panel(c)), 'focus still enters the dialog').toBe(true);
    await expect(locked(c), 'the page scroll is locked').toBe(true);
    // The close control is the path out that needs no trigger.
    await expect(at(c, 'close')!.getAttribute('aria-label'), 'the close control is named from messages').toBe(MESSAGES.close);
  },
};
