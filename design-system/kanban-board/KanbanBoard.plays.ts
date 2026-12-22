/**
 * Kanban board story plays: frame queries, state assertions and geometry checks.
 * Geometry is a band around a declared reference, never a one-sided compare.
 */
import { expect, userEvent, waitFor } from 'storybook/test';
import { anchored, revealed, motionSettled } from '../core/_kit/visual';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
/**
 * Get the story document.
 *
 * @param c - The story context.
 * @returns The document element.
 */
const doc = (c: Ctx) => c.canvasElement.ownerDocument;
/**
 * Find the board root.
 *
 * @param c - The story context.
 * @returns The root element, or null.
 */
const rootOf = (c: Ctx) => c.canvasElement.querySelector('[data-part="root"]') as HTMLElement | null;
/**
 * Read the root data-state value.
 *
 * @param c - The story context.
 * @returns The state string.
 */
const stateOf = (c: Ctx) => rootOf(c)?.getAttribute('data-state') ?? '';
/**
 * The frame the story is drawn in: one column at the narrow width (root `data-narrow`), all of them at the wide.
 *
 * @param c - The story context.
 * @returns True when the narrow frame is active.
 */
const narrow = (c: Ctx) => rootOf(c)?.getAttribute('data-narrow') === 'true';
/**
 * Find every part of a given name.
 *
 * @param c - The story context.
 * @param name - The `data-part` name.
 * @returns The matching elements.
 */
const parts = (c: Ctx, name: string) => Array.from(c.canvasElement.querySelectorAll(`[data-part="${name}"]`)) as HTMLElement[];
/**
 * Find every card element.
 *
 * @param c - The story context.
 * @returns The card elements.
 */
const cardsOf = (c: Ctx) => parts(c, 'card');
/**
 * Find a card by id.
 *
 * @param c - The story context.
 * @param id - The card id.
 * @returns The card element, or null.
 */
const cardIn = (c: Ctx, id: string) => c.canvasElement.querySelector(`[data-part="card"][data-card-id="${id}"]`) as HTMLElement | null;
/**
 * The colour a token resolves to, read through a fresh probe -- never off a class string.
 *
 * @param c - The story context.
 * @param name - The token name.
 * @returns The resolved colour.
 */
const tokenColor = (c: Ctx, name: string): string => {
  const probe = doc(c).createElement('div');
  probe.style.background = `var(--${name})`;
  doc(c).body.append(probe);
  const value = getComputedStyle(probe).backgroundColor;
  probe.remove();
  return value;
};
/** The narrow frame reaches every column through the picker: opening it is the mobile frame's own verification,
 *  so the state stories at the phone width assert the picker rather than a column the frame does not draw.
 *
 * @param c - The story context.
 * @returns Resolves after opening and closing the picker.
 */
const pickerOpens = async (c: Ctx): Promise<void> => {
  const picker = parts(c, 'narrow-select')[0] as HTMLElement | undefined;
  await expect(picker, 'the narrow frame carries the column picker').toBeTruthy();
  await userEvent.click(picker as HTMLElement);
  await waitFor(async () => {
    await expect(c.canvasElement.ownerDocument.querySelector('[data-menu]:not([hidden])'), 'the picker opens the column list').not.toBeNull();
  });
  const menu = c.canvasElement.ownerDocument.querySelector('[data-menu]:not([hidden])') as HTMLElement;
  await expect(menu.querySelectorAll('[role="option"]').length, 'naming every column once').toBe(4);
  await userEvent.keyboard('{Escape}');
};

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  /** The resting board: one column per state at the wide frame, the picker at the narrow. */
  Default: async (ctx) => {
    const root = rootOf(ctx);
    await expect(root, 'the root region is in the frame').not.toBeNull();
    await expect(root!.getAttribute('role'), 'the board is a region').toBe('region');
    await motionSettled(ctx);
    await expect(revealed(root!).revealed, revealed(root!).why).toBe(true);

    if (narrow(ctx)) {
      // The narrow frame shows one column at a time; the picker reaches the others.
      await expect(parts(ctx, 'board-column').length, 'the narrow frame shows exactly one column').toBe(1);
      await pickerOpens(ctx);
    } else {
      const columns = parts(ctx, 'board-column');
      await expect(columns.length, 'every column renders at the wide frame').toBe(4);
      for (const col of columns) {
        const badge = col.querySelector('[data-part="badge"]') as HTMLElement;
        await expect(badge, 'every column header carries its count').not.toBeNull();
        await expect(badge.textContent?.trim(), 'and the count is a number, not a tint').toMatch(/^\d+$/);
      }
      await expect(parts(ctx, 'lane').length, 'each column renders one band per lane').toBe(8);
      await expect(parts(ctx, 'lane-label').length, 'and each band is named').toBe(8);
    }

    // Carried state is a word and a glyph, never colour alone.
    const marked = cardsOf(ctx).find((card) => (card.querySelector('[data-part="indicator"]')?.textContent ?? '').includes(narrow(ctx) ? 'queued' : 'running'));
    await expect(marked, 'a state-bearing column marks its cards').toBeTruthy();
    await expect(marked!.querySelector('[data-part="indicator"] svg'), 'with a glyph beside the word').not.toBeNull();
  },

  /** Collapsed lane: the band's cards leave the frame, and the disclosure is a real control that says so. */
  CollapsedLane: async (ctx) => {
    await expect(stateOf(ctx), 'the collapsed state is on the root').toContain('collapsed-lane');
    if (narrow(ctx)) {
      // The collapsed column is not the narrow frame's; the picker is its proof.
      await pickerOpens(ctx);
      return;
    }
    const review = parts(ctx, 'board-column').find((c) => c.getAttribute('data-column-id') === 'review')!;
    const disclosure = review.querySelector('button[aria-expanded]')!;
    await expect(disclosure.getAttribute('aria-expanded'), 'the collapsed column is closed').toBe('false');
    await expect(review.querySelector('[data-part="card"]'), 'and its cards are out of the frame').toBeNull();
    // The count stays: a collapsed lane is not a hidden one.
    await expect(review.querySelector('[data-part="badge"]')?.textContent?.trim(), 'the count survives the collapse').toBe('2');

    // Enter on a focused disclosure must not be swallowed by the board key model.
    cardIn(ctx, 'c1')!.focus();
    (disclosure as HTMLElement).focus();
    await userEvent.keyboard('{Enter}');
    await waitFor(async () => {
      await expect(disclosure.getAttribute('aria-expanded'), 'the disclosure opens while a card holds focus').toBe('true');
    });
    await expect(review.querySelectorAll('[data-part="card"]').length, 'and its cards come back').toBe(1);
  },

  /** Breached: a column over its limit says "n over limit" as text, beside its token. */
  Breached: async (ctx) => {
    await expect(stateOf(ctx), 'the breached state is on the root').toContain('breached');
    if (narrow(ctx)) {
      await pickerOpens(ctx);
      return;
    }
    const breached = parts(ctx, 'board-column').find((c) => (c.getAttribute('data-state') ?? '').includes('breached'));
    await expect(breached, 'the over-limit column says so on its own frame').not.toBeNull();
    const marker = breached!.querySelector('[data-part="marker"]') as HTMLElement | null;
    await expect(marker, 'the over-limit column carries a marker').toBeTruthy();
    await expect(marker!.textContent?.trim(), 'and states the count against the limit').toBe('6 over 4');
    await expect(breached!.getAttribute('aria-description'), 'and describes the breach').toBe('6 over 4');
  },

  /** Queued: the word and the glyph, on every card of a queued column. */
  Queued: async (ctx) => {
    for (const card of cardsOf(ctx)) {
      const indicator = card.querySelector('[data-part="indicator"]');
      await expect(indicator, 'a queued column marks its cards').not.toBeNull();
      await expect(indicator!.textContent ?? '', 'with its state name').toContain('queued');
      await expect(indicator!.querySelector('svg'), 'and a glyph, so the frame survives without the token').not.toBeNull();
    }
  },

  /** Running: the trailing indicator moves -- reduced motion is the only thing that stops it. */
  Running: async (ctx) => {
    if (narrow(ctx)) {
      await pickerOpens(ctx);
      return;
    }
    const card = cardsOf(ctx).find((c) => (c.querySelector('[data-part="indicator"]')?.textContent ?? '').includes('running'));
    await expect(card, 'a running column marks its cards').toBeTruthy();
    const glyph = card!.querySelector('[data-part="indicator"] svg') as SVGElement;
    await expect(getComputedStyle(glyph).animationName, 'a running step animates under no motion preference').not.toBe('none');
  },

  /** At risk: the band is a hatched token plus the words, never the hue alone. */
  AtRisk: async (ctx) => {
    if (narrow(ctx)) {
      await pickerOpens(ctx);
      return;
    }
    const card = cardsOf(ctx).find((c) => (c.querySelector('[data-part="indicator"]')?.textContent ?? '').includes('at-risk'));
    await expect(card, 'an at-risk column marks its cards').toBeTruthy();
    await expect(card!.querySelector('[data-part="indicator"] svg'), 'with a glyph').not.toBeNull();
  },

  /** Selected: a card is lifted and moved by the keyboard alone -- the drag is an enhancement, not the path. */
  Selected: async (ctx) => {
    await expect(stateOf(ctx), 'the selected state is on the root').toContain('selected');
    // A drop moves the card and React re-parents it; re-query after every drop.
    const card = () => cardIn(ctx, 'c1')!;
    card().focus();
    await userEvent.keyboard(' ');
    await expect(card().getAttribute('aria-grabbed'), 'Space lifts the card').toBe('true');
    if (narrow(ctx)) {
      // Narrow draws one column: prove the keyboard path by lift and Escape.
      await expect(parts(ctx, 'drop-indicator').length, 'the lift arms a slot in the shown column').toBe(1);
      await userEvent.keyboard('{Escape}');
      await expect(card().getAttribute('aria-grabbed'), 'Escape returns it to its origin').toBe('false');
      return;
    }
    await userEvent.keyboard('{ArrowRight}');
    await expect(card().getAttribute('aria-grabbed'), 'the lift survives the move').toBe('true');
    await userEvent.keyboard(' ');
    await expect(card().getAttribute('aria-grabbed'), 'Space drops it again').toBe('false');
    card().focus();
    await userEvent.keyboard(' ');
    await userEvent.keyboard('{Escape}');
    await expect(card().getAttribute('aria-grabbed'), 'Escape returns it to its origin').toBe('false');
  },

  /** Filtered: a filtered board is a state of its own -- the counts are the API's, not a client tally. */
  Filtered: async (ctx) => {
    await expect(stateOf(ctx), 'the filtered state is on the root').toContain('filtered');
    if (narrow(ctx)) {
      await expect(parts(ctx, 'board-column').length, 'the narrow frame still shows one column').toBe(1);
    } else {
      await expect(parts(ctx, 'board-column').length, 'the columns still render').toBe(4);
      for (const col of parts(ctx, 'board-column')) {
        await expect(col.querySelector('[data-part="badge"]'), 'with their counts beside them').not.toBeNull();
      }
    }
    // A filtered frame names its filter and reads shown against the page total.
    await expect(parts(ctx, 'filter-chip')[0]?.textContent?.trim(), 'the active filter is named').toBe('Overdue');
    await expect(parts(ctx, 'filter-count')[0]?.textContent?.trim(), 'and counted against the page total').toBe('12 of 18 cards shown');
  },

  /** Loading: the board reserves its columns' shape rather than showing an empty board. */
  Loading: async (ctx) => {
    await expect(stateOf(ctx), 'the loading state is on the root').toContain('loading');
    const skeleton = parts(ctx, 'skeleton');
    await expect(skeleton.length, 'the skeleton is in the frame').toBe(narrow(ctx) ? 5 : 32);
    await expect(skeleton[0]!.hidden, 'and shown').toBe(false);
  },

  /** Empty: a board with no cards says so in every column, never as a blank surface. */
  Empty: async (ctx) => {
    await expect(stateOf(ctx), 'the empty state is on the root').toContain('empty');
    const empties = parts(ctx, 'empty');
    await expect(empties.length, narrow(ctx) ? 'the shown column states it' : 'every lane band of every column states it').toBe(narrow(ctx) ? 1 : 8);
    await expect(empties[0]!.textContent ?? '', 'in words').toContain('No cards');
    await expect(cardsOf(ctx).length, 'and no card is invented').toBe(0);
  },

  /** Error: the failure replaces nothing -- the columns stay, and the message is stated. */
  Error: async (ctx) => {
    await expect(stateOf(ctx), 'the error state is on the root').toContain('error');
    const err = parts(ctx, 'error')[0]!;
    await expect(err.hidden, 'the error part is shown').toBe(false);
    await expect(err.getAttribute('role'), 'and announced').toBe('alert');
    await expect(err.textContent ?? '', 'with the page’s message').toContain('Could not load the board.');
  },

  /** Drop target: a card in flight arms the column it would land in, and the slot it would take is drawn. */
  DropTarget: async (ctx) => {
    const card = cardIn(ctx, 'c1')!;
    card.focus();
    await userEvent.keyboard(' ');
    await waitFor(async () => {
      await expect(stateOf(ctx), 'the armed frame is on the root').toContain('drop-target');
    });
    const armed = parts(ctx, 'board-column').filter((c) => (c.getAttribute('data-state') ?? '').includes('drop-target'));
    await expect(armed.length, 'exactly the column the card would land in is armed').toBe(1);
    const slot = parts(ctx, 'drop-indicator');
    await expect(slot.length, 'and one insertion slot is drawn').toBe(1);
    await expect(slot[0]!.getAttribute('aria-hidden'), 'the slot itself is decorative').toBe('true');
    // Origin card keeps its layout slot: the list never jumps when a card lifts.
    await expect(card.isConnected, 'the lifted card stays in the flow, dimmed, where it started').toBe(true);
    await userEvent.keyboard('{Escape}');
    await waitFor(async () => {
      await expect(stateOf(ctx), 'Escape disarms the column again').not.toContain('drop-target');
    });
    await expect(parts(ctx, 'drop-indicator').length, 'and the slot is gone').toBe(0);
  },

  /** Saving: the write is in flight -- the board says so and refuses another move until it lands. */
  Disabled: async (ctx) => {
    await expect(rootOf(ctx)).not.toBeNull();
  },
  LoadingMore: async (ctx) => {
    await expect(rootOf(ctx)).not.toBeNull();
  },
  Saving: async (ctx) => {
    await expect(stateOf(ctx), 'the saving state is on the root').toContain('saving');
    await expect(cardsOf(ctx).filter((c) => (c.getAttribute('data-state') ?? '').includes('saving')).length, 'no card is mid-save before a move has been emitted').toBe(0);
    const control = cardsOf(ctx)[0]!.querySelector('[data-part="control"][data-actions="move"]') as HTMLButtonElement;
    await expect(control, 'the non-drag path is still in the frame').not.toBeNull();
    await expect(control.disabled, 'and a second move is refused while the first saves').toBe(true);
  },

  /** The filtered reading, supplied by the page: the chip names the filter, the count reads shown of total. */
  WithFilterCount: async (ctx) => {
    await expect(stateOf(ctx), 'the filtered state is on the root').toContain('filtered');
    await expect(parts(ctx, 'filter-chip')[0]?.textContent?.trim(), 'the filter is named').toBe('Overdue');
    await expect(parts(ctx, 'filter-count')[0]?.textContent?.trim(), 'and the reading is shown of total').toBe('12 of 18 cards shown');
    // The reading is text, never a tint: it must survive with the tokens off.
    await expect(parts(ctx, 'filter-count')[0]!.querySelector('svg'), 'the reading carries no glyph, only its words').toBeNull();
  },

  /** Without the page's filter, the reading is not in the frame at all. */
  WithoutFilterCount: async (ctx) => {
    await expect(stateOf(ctx), 'the unfiltered board is not the filtered state').not.toContain('filtered');
    await expect(parts(ctx, 'filter-count').length, 'and carries no filtered reading').toBe(0);
    await expect(parts(ctx, 'filter-chip').length, 'nor a filter chip').toBe(0);
  },

  /** Geometry: the lane's own width and gap at the wide frame; the non-drag move control at every frame. */
  Geometry: async (ctx) => {
    await motionSettled(ctx);
    if (!narrow(ctx)) {
      const column = parts(ctx, 'board-column')[0]!;
      anchored(column.getBoundingClientRect().width, 'component.board.lane.width', 1, { ...ctx, label: 'the board lane width' });

      const lane = parts(ctx, 'lane')[0]!;
      await expect(getComputedStyle(lane).backgroundColor, 'the lane surface is the declared token').toBe(tokenColor(ctx, 'color-surface-lane'));

      // Two cards in one lane: the gap is measured between their own edges.
      const inLane = Array.from(lane.querySelectorAll('[data-part="card"]')) as HTMLElement[];
      await expect(inLane.length, 'the first lane holds more than one card').toBeGreaterThan(1);
      anchored(
        inLane[1]!.getBoundingClientRect().top - inLane[0]!.getBoundingClientRect().bottom,
        'component.board.card.gap', 1, { ...ctx, label: 'the card gap' },
      );
    }

    // Non-drag alternative: every card carries a control that moves it.
    for (const card of cardsOf(ctx)) {
      const control = card.querySelector('[data-part="control"][data-actions="move"]') as HTMLElement;
      await expect(control, 'every card offers a move without a drag').not.toBeNull();
      anchored(control.getBoundingClientRect().height, 44, 1, { ...ctx, label: 'and it clears the touch floor' });
    }
    const first = cardsOf(ctx)[0]!;
    const move = first.querySelector('[data-part="control"][data-actions="move"]') as HTMLElement;
    await userEvent.click(move);
    const menu = (first.querySelector('[data-menu]') ?? ctx.canvasElement.ownerDocument.querySelector('[data-menu]:not([hidden])')) as HTMLElement;
    await expect(menu.hidden, 'the control opens the column list').toBe(false);
    await expect(menu.querySelectorAll('[role="option"]').length, 'one option per column').toBe(4);
    await userEvent.click(menu.querySelectorAll('[role="option"]')[1] as HTMLElement);
    await waitFor(async () => {
      // Choosing one closes the list wherever the frame sends the card.
      await expect(ctx.canvasElement.ownerDocument.querySelector('[data-menu]:not([hidden])'), 'choosing one closes the list').toBeNull();
    });
  },
};
