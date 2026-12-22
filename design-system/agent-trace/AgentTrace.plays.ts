/** Storybook play functions for the AgentTrace states and geometry checks. */
import { expect, userEvent } from 'storybook/test';
import { anchored, revealed, motionSettled } from '../core/_kit/visual';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
/**
 * Query the root element in the story canvas.
 *
 * @param c - Storybook canvas context.
 * @returns The root element or null.
 */
const rootOf = (c: Ctx) => c.canvasElement.querySelector('[data-part="root"]') as HTMLElement | null;
/**
 * Read the root's state attribute.
 *
 * @param c - Storybook canvas context.
 * @returns The root data-state text.
 */
const stateOf = (c: Ctx) => rootOf(c)?.getAttribute('data-state') ?? '';
/**
 * Query every step element.
 *
 * @param c - Storybook canvas context.
 * @returns All step elements in the canvas.
 */
const stepsOf = (c: Ctx) => Array.from(c.canvasElement.querySelectorAll('[data-part="step"]')) as HTMLElement[];
/**
 * Query the first step in a given state.
 *
 * @param c - Storybook canvas context.
 * @param state - Declared step state.
 * @returns The matching step element or null.
 */
const stepIn = (c: Ctx, state: string) =>
  c.canvasElement.querySelector(`[data-part="step"][data-state="${state}"]`) as HTMLElement | null;
/**
 * Query the indicator glyph of a step.
 *
 * @param step - Step element.
 * @returns The indicator SVG element.
 */
const indicatorOf = (step: HTMLElement) => step.querySelector('[data-part="indicator"] svg') as SVGElement;
/**
 * Query the badge of a step.
 *
 * @param step - Step element.
 * @returns The badge element.
 */
const badgeOf = (step: HTMLElement) => step.querySelector('[data-part="badge"]') as HTMLElement;
/**
 * Query the body text of a step.
 *
 * @param step - Step element.
 * @returns The body text element.
 */
const bodyOf = (step: HTMLElement) => step.querySelector('[data-part="body-text"]') as HTMLElement;
/**
 * Read the running animation name of a step's indicator.
 *
 * @param step - Step element.
 * @returns The computed animation name.
 */
const busy = (step: HTMLElement) =>
  step.ownerDocument.defaultView!.getComputedStyle(indicatorOf(step)).animationName;

/**
 * A step's state is a glyph AND a word AND a token: with the colour gone the word still identifies it.
 *
 * @param step - Step element.
 * @param word - Expected state word.
 * @returns The assertion result.
 */
const says = (step: HTMLElement, word: string) =>
  expect(badgeOf(step).textContent ?? '', "the step's state word").toContain(word);

/**
 * The centre of an element's first LINE BOX: its own padding is the step that pushes the text down,
 * so the padded box's centre is not what the glyph beside it has to agree with.
 *
 * @param el - Element to measure.
 * @returns The vertical centre of the first line box in CSS px.
 */
const lineCentre = (el: HTMLElement): number => {
  const style = el.ownerDocument.defaultView!.getComputedStyle(el);
  const box = el.getBoundingClientRect();
  const pad = parseFloat(style.paddingTop || '0');
  const line = parseFloat(style.lineHeight);
  return box.top + pad + (Number.isFinite(line) ? line : box.height - pad) / 2;
};

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  /** The live frame: one running step, its body open and following, and the rest closed. */
  Default: async (ctx) => {
    const root = rootOf(ctx);
    await expect(root, 'the root section is in the frame').not.toBeNull();
    // The ARIA tree keymap: a treeitem states its depth and whether its body is open.
    const tree = ctx.canvasElement.querySelector('[data-part="group"][role="tree"]');
    await expect(tree, 'the steps render as a tree').not.toBeNull();
    const items = Array.from(tree!.querySelectorAll('[role="treeitem"]')) as HTMLElement[];
    await expect(items.length, 'every step is a treeitem').toBe(4);
    for (const item of items) {
      await expect(item.getAttribute('aria-expanded'), 'a treeitem states whether its body is open').toMatch(/^(true|false)$/);
      await expect(item.getAttribute('aria-level'), 'a treeitem states its depth').toMatch(/^[1-9]\d*$/);
    }
    await motionSettled(ctx);
    await expect(revealed(root!).revealed, revealed(root!).why).toBe(true);
    const running = stepIn(ctx, 'running');
    await expect(running, 'the run has a running step').not.toBeNull();
    await expect(busy(running!), 'a running step pulses while it runs').not.toBe('none');
    // body-text is per step: open for the running step, closed for every other.
    await expect(bodyOf(running!).hidden, 'the running step streams into an open body').toBe(false);
    for (const step of stepsOf(ctx)) {
      if (step !== running) await expect(bodyOf(step).hidden, 'every other body is collapsed').toBe(true);
    }
    // Focus enters at the running step; arrow keys move to the next sibling.
    await expect(running!.tabIndex, 'focus entry is the running step').toBe(0);
    running!.focus();
    await userEvent.keyboard('{ArrowDown}');
    // Order is plan, its child, fetch, summarise: plan's next sibling is fetch.
    const next = stepsOf(ctx)[2];
    await expect(next.tabIndex, 'ArrowDown moves to the next step at this depth').toBe(0);
    await expect(running!.tabIndex, 'and leaves the previous one').toBe(-1);
    // Pointer gesture: clicking a row toggles its body like Enter.
    const opened = stepIn(ctx, 'queued')!;
    await expect(opened.getAttribute('aria-expanded'), 'a collapsed step says so').toBe('false');
    await userEvent.click(opened.querySelector('div') as HTMLElement);
    await expect(opened.getAttribute('aria-expanded'), 'a click opens the body the row names').toBe('true');
    await expect(bodyOf(opened).hidden, 'and that body is the one that opened').toBe(false);
    // A collapsed row is exactly the row height the monitor's rows use.
    const collapsed = stepIn(ctx, 'queued')!.querySelector('div') as HTMLElement;
    anchored(collapsed.getBoundingClientRect().height, 'component.agent.trace.row.height', 1, { ...ctx, label: 'the collapsed step row' });
  },

  /** Queued: nothing is running, so nothing pulses and every step can still be skipped. */
  Queued: async (ctx) => {
    await expect(stateOf(ctx), 'the run state is on the root').toContain('queued');
    for (const step of stepsOf(ctx)) {
      await expect(step.getAttribute('data-state'), 'every step is queued').toBe('queued');
      await expect(busy(step), 'a queued step does not pulse').toBe('none');
      await expect(step.querySelector('[data-part="skip"]'), 'a queued step can be skipped').not.toBeNull();
    }
  },

  /** Running: the ring pulses and the cancel control is offered while the run can honour it. */
  Running: async (ctx) => {
    await expect(stateOf(ctx), 'the run state is on the root').toContain('running');
    const running = stepIn(ctx, 'running')!;
    await expect(busy(running), 'the running ring pulses').not.toBe('none');
    await expect(ctx.canvasElement.querySelector('[data-part="cancel"]'), 'a running run can be cancelled').not.toBeNull();
    await expect(running.querySelector('[data-part="skip"]'), 'a running step is past skipping').toBeNull();
  },

  /** Succeeded: the check glyph and the word, and no control promises a gesture the run cannot honour. */
  Succeeded: async (ctx) => {
    await expect(stateOf(ctx), 'the run state is on the root').toContain('succeeded');
    for (const step of stepsOf(ctx)) {
      await expect(step.getAttribute('data-state'), 'every step is succeeded').toBe('succeeded');
      await expect(busy(step), 'a finished step does not animate').toBe('none');
      await expect(step.querySelector('[data-part="skip"]'), 'Skip is absent from a finished step').toBeNull();
      await says(step, 'Done');
    }
  },

  /** Failed: the word, the cross, and no skip on a step whose state has left queued. */
  Failed: async (ctx) => {
    await expect(stateOf(ctx), 'the run state is on the root').toContain('failed');
    const failed = stepIn(ctx, 'failed');
    await expect(failed, 'the failed step is in the frame').not.toBeNull();
    await says(failed!, 'Failed');
    await expect(failed!.querySelector('[data-part="skip"]'), 'a failed step cannot be skipped away').toBeNull();
  },

  /** Disabled: a skipped step is struck through and says so -- it is not an error and not a success. */
  Disabled: async (ctx) => {
    const skipped = stepIn(ctx, 'disabled');
    await expect(skipped, 'the skipped step is in the frame').not.toBeNull();
    await says(skipped!, 'Skipped');
    await expect(skipped!.querySelector('[data-part="skip"]'), 'Skip is gone once the step has left queued').toBeNull();
  },

  /** Stale: the ring stops pulsing AND the word becomes the elapsed one; never a spinner over a dead step. */
  Stale: async (ctx) => {
    await expect(stateOf(ctx), 'the stale state is on the root').toContain('stale');
    const stale = stepIn(ctx, 'stale');
    await expect(stale, 'the stale step carries its own state, not running').not.toBeNull();
    await expect(busy(stale!), 'a stale ring stops pulsing').toBe('none');
    await expect(badgeOf(stale!).textContent ?? '', 'a stale step states when it last spoke').toContain('No output since');
  },

  /** On hold: cancelling is not deleting -- cancel is removed and every step and body stays readable. */
  OnHold: async (ctx) => {
    await expect(stateOf(ctx), 'the run state is on the root').toContain('on-hold');
    await expect(ctx.canvasElement.querySelector('[data-part="cancel"]'), 'a held run cannot be cancelled').toBeNull();
    await expect(stepsOf(ctx).length, 'every step stays rendered, to every depth').toBe(4);
  },

  /** Geometry: the nested group is indented by the declared step, and the body spans the step's width. */
  Geometry: async (ctx) => {
    // Settle entrance transforms first: a mid-entrance rect is the entering position.
    for (const a of ctx.canvasElement.ownerDocument.getAnimations()) {
      try { a.finish(); } catch { /* an infinite ambient animation cannot finish */ }
    }
    const parentRow = stepIn(ctx, 'running')!;
    const childRow = stepIn(ctx, 'succeeded')!;
    await motionSettled(ctx);
    anchored(
      childRow.getBoundingClientRect().top + childRow.getBoundingClientRect().height / 2,
      parentRow.getBoundingClientRect().top + parentRow.getBoundingClientRect().height / 2,
      (parentRow.getBoundingClientRect().height - childRow.getBoundingClientRect().height) / 2,
      { ...ctx, label: 'a child renders under its parent' },
    );
    anchored(
      childRow.getBoundingClientRect().left - parentRow.getBoundingClientRect().left,
      'component.tree.indent.step', 1, { ...ctx, label: 'the nested step indent' },
    );
    const running = stepIn(ctx, 'running')!;
    const ib = indicatorOf(running).getBoundingClientRect();
    anchored(ib.top + ib.height / 2, lineCentre(badgeOf(running)), 2, { ...ctx, label: 'the glyph centre against the badge centre' });
    // The streamed body ends where the step's row ends: the two edges that must agree.
    const body = bodyOf(running).getBoundingClientRect();
    const label = running.querySelector('span.line-clamp-2') as HTMLElement;
    await expect(
      Math.abs(body.right - label.getBoundingClientRect().right),
      'the body ends where the step row ends',
    ).toBeLessThanOrEqual(1);
  },

  /** The `cancel` part is optional: present while the run can be cancelled, absent when it cannot. */
  WithCancel: async (ctx) => {
    const cancel = ctx.canvasElement.querySelector('[data-part="cancel"]') as HTMLButtonElement | null;
    await expect(cancel, 'the cancel control is in the frame').not.toBeNull();
    await motionSettled(ctx);
    anchored(cancel!.getBoundingClientRect().width, 44, cancel!.getBoundingClientRect().width - 44, { ...ctx, label: 'cancel clears the touch floor' });
    anchored(cancel!.getBoundingClientRect().height, 44, cancel!.getBoundingClientRect().height - 44, { ...ctx, label: 'cancel clears the touch floor' });
    await expect(cancel!.textContent?.trim(), 'an icon-only control keeps its accessible name').toContain('Cancel');
  },

  WithoutCancel: async (ctx) => {
    await expect(ctx.canvasElement.querySelector('[data-part="cancel"]'), 'a held run offers no cancel').toBeNull();
    await expect(stepsOf(ctx).length, 'and its steps are still all rendered, to every depth').toBe(4);
  },
};
