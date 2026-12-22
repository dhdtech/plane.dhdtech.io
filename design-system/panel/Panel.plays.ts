/** Geometry plays for Panel, banding around declared references. */
import { expect, userEvent } from 'storybook/test';
import { anchored, revealed, motionSettled } from '../core/_kit/visual';
import { HEADER_ACTIONS, TITLE } from './Panel.fixtures';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
/** Find a panel part element by data-part name.
 *
 * @param c - Story context.
 * @param part - Data-part name.
 * @returns The panel part element by data-part name.
 */
const at = (c: Ctx, part: string) => c.canvasElement.querySelector(`[data-part="${part}"]`) as HTMLElement | null;
/** Find the panel root element.
 *
 * @param c - Story context.
 * @returns The panel root element.
 */
const rootOf = (c: Ctx) => at(c, 'root');
/** Read the root data-state attribute.
 *
 * @param c - Story context.
 * @returns The root data-state attribute.
 */
const stateOf = (c: Ctx) => rootOf(c)?.getAttribute('data-state') ?? '';
/** Read the bounding box of an element.
 *
 * @param el - Element to measure.
 * @returns The bounding box of an element.
 */
const box = (el: Element) => el.getBoundingClientRect();
/** Read the left padding of an element in pixels.
 *
 * @param el - Element to read.
 * @returns The left padding of an element in pixels.
 */
const padX = (el: Element) => parseFloat(getComputedStyle(el).paddingLeft);

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  /** The resting frame: a named region, a single-line title, and an overflow trigger that opens. */
  Default: async (ctx) => {
    const root = rootOf(ctx)!;
    const doc = ctx.canvasElement.ownerDocument;
    await expect(root.getAttribute('role'), 'a titled panel is a region').toBe('region');
    // The accessible name is the title prop, read from the element the root points at.
    const titleId = root.getAttribute('aria-labelledby') ?? '';
    await expect(doc.getElementById(titleId)?.textContent, 'the region is named by its title').toBe(TITLE);
    await expect(stateOf(ctx), 'the resting panel carries no state').toBe('');
    await motionSettled(ctx);
    await expect(revealed(root).revealed, revealed(root).why).toBe(true);

    // The overflow trigger: 44x44, a real menu button named from messages.
    const overflow = at(ctx, 'overflow')!;
    await expect(overflow.tagName.toLowerCase(), 'the overflow part is a button').toBe('button');
    await expect(overflow.getAttribute('aria-haspopup'), 'the trigger declares the menu it opens').toBe('menu');
    await expect(overflow.getAttribute('aria-expanded'), 'the menu starts closed').toBe('false');
    await expect(overflow.getAttribute('aria-label'), 'the trigger is named from messages').toBe('More');
    anchored(box(overflow).height, 44, 1, { ...ctx, label: 'the overflow height' });
    anchored(Math.min(box(overflow).width, 44), 44, 1, { ...ctx, label: 'the overflow clears the touch floor' });

    // Trigger opens header actions as a menu; Escape closes it.
    await userEvent.click(overflow);
    const menu = doc.querySelector('[role="menu"]');
    await expect(menu, 'the overflow opens a menu').not.toBeNull();
    await expect(menu!.querySelectorAll('[role="menuitem"]').length, 'every action is a menuitem of the one overflow').toBe(HEADER_ACTIONS.length);
    await userEvent.keyboard('{Escape}');
    await expect(doc.querySelector('[role="menu"]'), 'Escape closes the menu').toBeNull();
    await expect(doc.activeElement, 'Escape returns focus to the trigger').toBe(overflow);

    // Shared menu core: ArrowDown on closed trigger opens menu, focus on first item.
    overflow.focus();
    await userEvent.keyboard('{ArrowDown}');
    const first = doc.querySelector<HTMLElement>('[role="menu"] [role="menuitem"]');
    await expect(doc.querySelector('[role="menu"]'), 'ArrowDown opens the menu from the trigger').not.toBeNull();
    await expect(doc.activeElement, 'ArrowDown lands the focus on the first item').toBe(first);

    // Pointerdown outside the trigger closes the menu via the core.
    const outside = doc.createElement('button');
    doc.body.append(outside);
    await userEvent.click(outside);
    await expect(doc.querySelector('[role="menu"]'), 'a pointerdown outside closes the menu').toBeNull();
    outside.remove();
  },

  /** Loading: the frame announces itself busy, shows no content, and reserves the line it stands in for. */
  Loading: async (ctx) => {
    const root = rootOf(ctx)!;
    await expect(stateOf(ctx), 'the loading state is on the root').toContain('loading');
    await expect(root.getAttribute('aria-busy'), 'a loading panel is busy').toBe('true');
    await expect(at(ctx, 'body')!.textContent?.trim(), 'a loading body holds no content').toBe('');
    // §18: the placeholder is the shared Skeleton, not a bar written here.
    await expect(
      ctx.canvasElement.querySelector('[data-part="body"] [data-ui="skeleton"]'),
      'the loading body composes the shared Skeleton',
    ).not.toBeNull();
    // The frame reserves a text line, so loading and resolved agree.
    const body = at(ctx, 'body')!;
    await motionSettled(ctx);
    const cs = getComputedStyle(body);
    const reserved =
      box(body).height - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
    anchored(reserved, 'size-6', 1, { ...ctx, label: 'the loading body reserves a text line' });
  },

  /** Error: the state is on the root, and the body is the shared ErrorState's live region. */
  Error: async (ctx) => {
    await expect(stateOf(ctx), 'the error state is on the root').toContain('error');
    await expect(
      ctx.canvasElement.querySelector('[data-part="body"] [role="alert"]'),
      'the error body is the shared ErrorState alert',
    ).not.toBeNull();
    await expect(at(ctx, 'body')!.textContent, 'the error body states what happened').toContain('could not be loaded');
  },

  /** Empty: the state is on the root, and the body is the shared EmptyState's status region. */
  Empty: async (ctx) => {
    await expect(stateOf(ctx), 'the empty state is on the root').toContain('empty');
    await expect(
      ctx.canvasElement.querySelector('[data-part="body"] [role="status"]'),
      'the empty body is the shared EmptyState status',
    ).not.toBeNull();
    await expect(at(ctx, 'body')!.textContent, 'the empty body says what is missing').toContain('No issues match these filters');
  },

  /** Geometry: one padding map, one inset, and a title that gives way without the name giving way. */
  Geometry: async (ctx) => {
    const header = at(ctx, 'header')!;
    const body = at(ctx, 'body')!;
    const footer = at(ctx, 'footer')!;
    // Header, body, footer read the same step; banded against the region beside.
    await motionSettled(ctx);
    anchored(padX(header), padX(body), 0.5, { ...ctx, label: 'the header inset against the body inset' });
    anchored(padX(footer), padX(body), 0.5, { ...ctx, label: 'the footer inset against the body inset' });
    anchored(box(header).left, box(body).left, 1, { ...ctx, label: 'the header inset against the body inset' });

    // text: single -- one ellipsis line; full title keeps the accessible name.
    const title = ctx.canvasElement.ownerDocument.getElementById(rootOf(ctx)!.getAttribute('aria-labelledby') ?? '');
    await expect(title, 'the title element is in the frame').not.toBeNull();
    await expect(getComputedStyle(title!).textOverflow, 'a single-line title ellipsises').toBe('ellipsis');
    await expect(getComputedStyle(title!).whiteSpace, 'a single-line title never wraps').toBe('nowrap');
    await expect(title!.textContent, 'the whole title is still the accessible name').toBe(TITLE);
  },
};
