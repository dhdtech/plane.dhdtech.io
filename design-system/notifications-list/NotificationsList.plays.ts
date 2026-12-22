/**
 * Play functions for the NotificationsList story.
 *
 * Geometry is a band around a declared reference, never a one-sided compare.
 */
import { expect, userEvent } from 'storybook/test';
import { anchorPx, anchored, ownPart, revealed, motionSettled } from '../core/_kit/visual';
import { defaultMessage } from '../messages';
import { clicks, closes, markAll, retries } from './NotificationsList.fixtures';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
// The panel is portalled, so its parts are read from the document, not the canvas.
/**
 * Return the story canvas owner document.
 *
 * @param c - Story context.
 * @returns The owner document.
 */
const docOf = (c: Ctx) => c.canvasElement.ownerDocument;
/**
 * Return the component's own root, not a composed Button root.
 *
 * @param c - Story context.
 * @returns The root element or null.
 */
const rootOf = (c: Ctx) => ownPart(docOf(c).body, 'root', 'notifications-list');
/**
 * Find one named part in the story document.
 *
 * @param c - Story context.
 * @param n - Part name.
 * @returns The part element or null.
 */
const partOf = (c: Ctx, n: string) => docOf(c).querySelector(`[data-part="${n}"]`) as HTMLElement | null;
/**
 * Find every named part in the story document.
 *
 * @param c - Story context.
 * @param n - Part name.
 * @returns The part elements as an array.
 */
const allOf = (c: Ctx, n: string) => Array.from(docOf(c).querySelectorAll(`[data-part="${n}"]`)) as HTMLElement[];
/**
 * Return the component root data-state attribute.
 *
 * @param c - Story context.
 * @returns The state string or an empty string.
 */
const stateOf = (c: Ctx) => rootOf(c)?.getAttribute('data-state') ?? '';
/**
 * Return the story window.
 *
 * @param c - Story context.
 * @returns The window object.
 */
const view = (c: Ctx) => docOf(c).defaultView!;

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  /** The resting frame: an open dialog holding a labelled list of the rows the page supplied. */
  Default: async (ctx) => {
    const root = rootOf(ctx);
    await expect(root, 'the root is in the frame').not.toBeNull();
    await expect(root!.getAttribute('data-ui'), 'the root carries the component hook').toBe('notifications-list');
    await expect(stateOf(ctx), 'an open panel carries the open state').toContain('open');
    await expect(revealed(root!).revealed, revealed(root!).why).toBe(true);

    const panel = partOf(ctx, 'panel')!;
    await expect(panel.getAttribute('role'), 'the panel is a dialog').toBe('dialog');
    await expect(panel.getAttribute('aria-label'), 'the panel is named by the catalogue').toBe(
      defaultMessage('notifications-list', 'title'),
    );
    const body = partOf(ctx, 'body')!;
    await expect(body.getAttribute('role'), 'the rows sit in a list').toBe('list');
    await expect(body.hidden, 'a populated list is shown').toBe(false);

    const items = allOf(ctx, 'item');
    await expect(items.length, 'every row the page supplied renders').toBe(4);
    await expect(items[0].tagName.toLowerCase(), 'a row is a list item').toBe('li');

    // Rows carry all four declared cells and a rendered timestamp.
    const first = items[0];
    await expect(
      first.querySelector('[data-part="title"]')!.textContent,
      'the row title renders',
    ).toBe('Import finished');
    await expect(
      first.querySelector('[data-part="description"]')!.textContent,
      'the row description renders',
    ).toContain('1,204 of 1,204');
    await expect(
      first.querySelector('[data-part="category"]')!.textContent,
      'the category renders as a word, never as the icon colour alone',
    ).toBe(defaultMessage('notifications-list', 'success'));
    await expect(
      first.querySelector('[data-part="timestamp"]')!.textContent,
      'the timestamp is rendered, never the raw value',
    ).not.toBe('2026-09-28T09:12:00.000Z');
    // text: single -- an ellipsis, and the whole value on the title attribute.
    const title = first.querySelector('[data-part="title"]') as HTMLElement;
    await expect(view(ctx).getComputedStyle(title).textOverflow, 'a single line carries an ellipsis').toBe('ellipsis');
    await expect(title.getAttribute('title'), 'the whole title is carried for the reader').toBe('Import finished');

    // text: wrap -- the description breaks at words and stays inside its panel.
    const desc = first.querySelector('[data-part="description"]') as HTMLElement;
    await expect(
      view(ctx).getComputedStyle(desc).whiteSpace,
      'the description wraps rather than inheriting nowrap from the row control',
    ).toBe('normal');
    anchored(desc.scrollWidth, desc.clientWidth, 1, { ...ctx, label: 'the description never overflows its own box' });
    const rowButton = first.querySelector('button') as HTMLElement;
    await expect(
      rowButton.scrollWidth - rowButton.clientWidth,
      'a row never overflows the panel it sits in',
    ).toBeLessThanOrEqual(1);
    // The glyph and title share one line instead of stacking.
    const glyphTop = (first.querySelector('[data-part="icon"]') as HTMLElement).getBoundingClientRect().top;
    anchored(glyphTop, title.getBoundingClientRect().top, 4, { ...ctx, label: 'the row glyph against its title' });

    // Unread is never colour alone: badge word and row state carry it.
    const unread = items.filter((item) => item.getAttribute('data-state')?.includes('unread'));
    await expect(unread.length, 'exactly the unread rows are marked').toBe(2);
    await expect(
      unread[0].querySelector('[data-part="badge"]')!.textContent,
      'the unread row carries its badge',
    ).toBe(defaultMessage('notifications-list', 'unread'));
    await expect(
      items[2].querySelector<HTMLElement>('[data-part="badge"]')!.hidden,
      'a read row carries no badge',
    ).toBe(true);

    // The trigger shows the unread count; its badge carries the count.
    const trigger = partOf(ctx, 'mark-all')!;
    await expect(trigger.hidden, 'something is unread, so the mark-all control renders').toBe(false);
    await expect(trigger.textContent, 'the mark-all control is named from the catalogue').toContain(
      defaultMessage('notifications-list', 'markAllRead'),
    );
    await expect(
      trigger.querySelector('[data-part="badge"]')!.textContent,
      'the trigger badge carries the unread count',
    ).toBe('2');
    anchored(trigger.getBoundingClientRect().height, 44, 1, { ...ctx, label: 'the mark-all height' });

    // Every row is its control, and the control declares the 44px floor.
    anchored(
      items[0].getBoundingClientRect().height,
      (items[0].querySelector('button') as HTMLElement).getBoundingClientRect().height,
      1,
      { ...ctx, label: 'the row against the control it holds' },
    );
    anchored(
      parseFloat(view(ctx).getComputedStyle(items[0].querySelector('button') as HTMLElement).minHeight),
      44,
      0.5,
      { ...ctx, label: 'the row control against the touch floor' },
    );
    const close = partOf(ctx, 'close')!;
    await expect(close.getAttribute('aria-label'), 'the close control is named from the catalogue').toBe(
      defaultMessage('notifications-list', 'close'),
    );
    anchored(close.getBoundingClientRect().width, 44, 1, { ...ctx, label: 'the close width' });
    anchored(close.getBoundingClientRect().height, 44, 1, { ...ctx, label: 'the close height' });
    // The header fits the narrowest frame; close is never pushed off-canvas.
    await expect(
      close.getBoundingClientRect().right,
      'the close control stays inside the frame at every width',
    ).toBeLessThanOrEqual(view(ctx).innerWidth + 1);
    const header = partOf(ctx, 'header')!;
    anchored(header.scrollWidth, header.clientWidth, 1, { ...ctx, label: 'the header never overflows its own box' });

    // focus.entry: the panel takes focus in, on the mark-all control or the first row.
    const active = docOf(ctx).activeElement!;
    await expect(
      active === trigger || active === items[0].querySelector('button'),
      'focus moves into the panel when it opens',
    ).toBe(true);

    await expect(root!.isConnected, 'the root a `one` part declares stays in the frame').toBe(true);
  },

  /** Selecting a row emits it, and Mark all as read emits separately -- the two declared events, apart. */
  Open: async (ctx) => {
    const trigger = partOf(ctx, 'mark-all')!;
    await expect(
      trigger.querySelector('[data-part="badge"]')!.textContent,
      'the trigger badge carries the unread count the page supplied',
    ).toBe('3');

    const beforeMark = markAll.length;
    // The fixture records onNotificationClick; mark-all is a second path.
    await userEvent.click(trigger);
    await expect(markAll.length, 'Mark all as read emits').toBe(beforeMark + 1);
    await expect(stateOf(ctx), 'marking all read leaves the panel open').toContain('open');

    const beforeClick = clicks.length;
    await userEvent.click(partOf(ctx, 'item')!.querySelector('button') as HTMLElement);
    await expect(clicks.length, 'selecting a row emits it').toBe(beforeClick + 1);
    await expect(clicks[clicks.length - 1], 'the emitted payload is the row').toBe('n-1');
    // Dismissal emits once; the page owns open state; Tab cycles focus inside panel.
    const panel = partOf(ctx, 'panel')!;
    for (let press = 1; press <= 6; press += 1) {
      await userEvent.keyboard('{Tab}');
      await expect(
        panel.contains(docOf(ctx).activeElement),
        `Tab press ${press} keeps focus inside the panel`,
      ).toBe(true);
    }

    const beforeClose = closes.length;
    await userEvent.click(partOf(ctx, 'close')!);
    await expect(closes.length, 'the close control emits onClose').toBe(beforeClose + 1);
    await expect(stateOf(ctx), 'the panel is the page\'s to close, not its own').toContain('open');
  },

  /** Closed: the resting frame of a panel that is not open -- out of the way, and still in the frame. */
  Closed: async (ctx) => {
    const root = rootOf(ctx);
    await expect(root, 'the root is in the frame').not.toBeNull();
    await expect(stateOf(ctx), 'a closed panel carries the closed state').toContain('closed');
    await expect(stateOf(ctx), 'and never the open state').not.toContain('open');
    await motionSettled(ctx);
    await expect(revealed(root!).revealed, 'a closed panel is out of the way').toBe(false);
    await expect(revealed(root!).why, 'and it is hidden rather than gone').toContain('no box');
    await expect(root!.isConnected, 'the root a `one` part declares stays in the frame').toBe(true);
    // Panel, list and controls stay in frame; only root state hides them.
    for (const part of ['panel', 'header', 'body', 'empty', 'error', 'retry', 'close']) {
      await expect(partOf(ctx, part), `the ${part} part is in the frame while closed`).not.toBeNull();
    }
  },

  /** Loading: skeleton rows stand in the list they replace, and the list says it is busy. */
  Loading: async (ctx) => {
    await expect(stateOf(ctx), 'the loading state is on the root').toContain('loading');
    const body = partOf(ctx, 'body')!;
    await expect(body.getAttribute('aria-busy'), 'a busy list announces itself').toBe('true');
    await expect(body.hidden, 'the loading list is shown').toBe(false);
    const skeletons = allOf(ctx, 'skeleton');
    await expect(skeletons.length, 'skeleton rows stand in for the rows that are coming').toBeGreaterThan(2);
    await expect(
      docOf(ctx).querySelectorAll('li[data-part="item"]').length,
      'no real rows render while loading',
    ).toBe(0);
    await motionSettled(ctx);
    await expect(revealed(skeletons[0]).revealed, revealed(skeletons[0]).why).toBe(true);
  },

  /** Empty: one line, in full, and no list left holding a role with nothing in it. */
  Empty: async (ctx) => {
    const empty = partOf(ctx, 'empty')!;
    await expect(empty.hidden, 'the empty note renders').toBe(false);
    await expect(empty.textContent, 'the empty note is the built-in word').toContain(
      defaultMessage('notifications-list', 'empty'),
    );
    await expect(partOf(ctx, 'body')!.hidden, 'an empty frame hides the list rather than emptying it').toBe(true);
    await expect(partOf(ctx, 'error')!.hidden, 'an empty frame is not an error frame').toBe(true);
    await expect(partOf(ctx, 'mark-all')!.hidden, 'nothing is unread, so no mark-all control').toBe(true);
    await expect(
      partOf(ctx, 'panel')!.contains(docOf(ctx).activeElement),
      'focus enters the panel even when nothing is unread',
    ).toBe(true);
  },

  /** Error: the failed load says so and offers retry, which emits. */
  Error: async (ctx) => {
    await expect(stateOf(ctx), 'the error state is on the root').toContain('error');
    const error = partOf(ctx, 'error')!;
    await expect(error.hidden, 'the error frame renders').toBe(false);
    await expect(error.textContent, 'the error message render').toContain(
      defaultMessage('notifications-list', 'error'),
    );
    const retry = partOf(ctx, 'retry')!;
    await expect(retry.hidden, 'the retry control is offered').toBe(false);
    await expect(retry.textContent, 'retry is named from the catalogue').toBe(
      defaultMessage('notifications-list', 'retry'),
    );
    await motionSettled(ctx);
    anchored(retry.getBoundingClientRect().height, 44, 1, { ...ctx, label: 'the retry height' });
    const before = retries.length;
    await userEvent.click(retry);
    await expect(retries.length, 'retry emits').toBe(before + 1);
    await expect(partOf(ctx, 'empty')!.hidden, 'the error frame is not the empty frame').toBe(true);
    await expect(partOf(ctx, 'body')!.hidden, 'a failed load shows no list').toBe(true);
    await expect(
      partOf(ctx, 'panel')!.contains(docOf(ctx).activeElement),
      'focus enters the panel on the failed frame',
    ).toBe(true);
  },

  /** Geometry: the header and the list share one column, the glyph fills its slot, the panel is capped. */
  Geometry: async (ctx) => {
    const header = partOf(ctx, 'header')!;
    const body = partOf(ctx, 'body')!;
    // Header and list start at the same x, or the padding has drifted.
    await motionSettled(ctx);
    anchored(header.getBoundingClientRect().left, body.getBoundingClientRect().left, 1, {
      ...ctx,
      label: 'the header inset against the list',
    });
    // The row's own glyph slot, not the panel close's composed IconButton icon.
    const glyph = allOf(ctx, 'item')[0].querySelector('[data-part="icon"]') as HTMLElement;
    const slot = glyph.parentElement as HTMLElement;
    anchored(slot.getBoundingClientRect().width, 'icon.size.md', 1, {
      ...ctx,
      label: 'the icon slot against the icon size token',
    });
    anchored(glyph.getBoundingClientRect().width, slot.getBoundingClientRect().width, 1, {
      ...ctx,
      label: 'the glyph width against its slot',
    });
    anchored(glyph.getBoundingClientRect().height, slot.getBoundingClientRect().height, 1, {
      ...ctx,
      label: 'the glyph height against its slot',
    });
    // The list never scrolls; overflow changes the panel's shape instead.
    anchored(body.scrollHeight, body.clientHeight, 1, { ...ctx, label: 'the list against its own box' });
    // The pair that must agree: the panel's width against the declared popover cap.
    anchored(
      partOf(ctx, 'panel')!.getBoundingClientRect().width,
      anchorPx(ctx, 'component.popover.width.max'),
      1,
      { ...ctx, label: 'the panel width against the popover cap' },
    );
    // Layer rung is the contract's --layer-notifications, read off its element.
    anchored(
      parseFloat(view(ctx).getComputedStyle(rootOf(ctx)!).zIndex),
      parseFloat(view(ctx).getComputedStyle(docOf(ctx).documentElement).getPropertyValue('--layer-notifications')),
      0.5,
      { ...ctx, label: 'the panel layer against the notifications rung' },
    );
    const root = rootOf(ctx)!;
    await expect(revealed(root).revealed, revealed(root).why).toBe(true);
    anchored(root.parentElement!.getBoundingClientRect().width, view(ctx).innerWidth, 1, {
      ...ctx,
      label: 'the containing block against the viewport',
    });
  },
};
