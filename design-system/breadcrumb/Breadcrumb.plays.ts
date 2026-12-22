/**
 * Geometry is a band around a declared reference, never a one-sided compare. Plays for the
 * Breadcrumb story frames.
 */
import { expect, userEvent } from 'storybook/test';
import { anchored, revealed, motionSettled } from '../core/_kit/visual';
import { PATH } from './Breadcrumb.fixtures';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
/**
 * Find every element with the given data-part inside the story canvas.
 *
 * @param ctx - Story context containing the canvas.
 * @param name - The data-part name.
 * @returns Matching elements.
 */
const parts = (ctx: Ctx, name: string): HTMLElement[] =>
  Array.from(ctx.canvasElement.querySelectorAll(`[data-part="${name}"]`)) as HTMLElement[];
/**
 * Find the first element with the given data-part inside the story canvas.
 *
 * @param ctx - Story context containing the canvas.
 * @param name - The data-part name.
 * @returns The first matching element, or null.
 */
const part = (ctx: Ctx, name: string): HTMLElement | null => parts(ctx, name)[0] ?? null;
/**
 * Find the crumb marked as the current page.
 *
 * @param ctx - Story context containing the canvas.
 * @returns The current-page crumb elements.
 */
const currentCookie = (ctx: Ctx) => ctx.canvasElement.querySelectorAll('[aria-current="page"]');

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  /**
   * The reading path: a nav landmark, one current crumb, and — only when the frame cannot hold the full
   * path — the overflow control that keeps the dropped levels reachable. At a wide frame the whole path
   * renders in full with the control hidden.
   */
  Default: async (ctx) => {
    const root = part(ctx, 'root');
    await expect(root, 'the root is in the frame').not.toBeNull();
    await expect(root!.tagName.toLowerCase(), 'the declared root element is the landmark').toBe('nav');
    await expect(root!.getAttribute('role'), 'the landmark carries its declared role').toBe('navigation');
    await expect(root!.getAttribute('aria-label'), 'the landmark carries the name its contract requires').toBeTruthy();
    await expect(currentCookie(ctx).length, 'exactly one crumb is the current page').toBe(1);
    await expect(currentCookie(ctx)[0].getAttribute('data-state'), 'the current state is on the crumb').toBe('current');
    await expect(currentCookie(ctx)[0].getAttribute('href'), 'the page the reader is on is not a link back to itself').toBeNull();
    // A separator is decoration, never a target or a stop for assistive tech.
    const separators = parts(ctx, 'separator');
    await expect(separators.length, 'the path is separated at every gap').toBe(PATH.length);
    for (const separator of separators) {
      await expect(separator.textContent?.trim(), 'the separator renders its declared glyph').toBe('/');
      await expect(separator.getAttribute('aria-hidden'), 'the separator is hidden from assistive tech').toBe('true');
    }
    // The control that keeps the collapsed levels: named, and opening the run it hid.
    const overflow = part(ctx, 'overflow');
    await expect(overflow, 'the overflow control is in the frame').not.toBeNull();
    await expect(overflow!.textContent, 'the control is named from the catalogue').toContain('Show full path');
    await expect(overflow!.getAttribute('aria-expanded'), 'the control starts closed').toBe('false');
    // Crumb labels only: the control's own label slot is not a crumb.
    const crumbLabels = () =>
      Array.from(ctx.canvasElement.querySelectorAll<HTMLElement>('ol [data-part="item"] [data-part="label"]'));
    const fullPath = ['Home', 'Website Redesign', 'Issues', 'PLANE-142', 'Fix login redirect'];
    if (overflow!.closest('[hidden]') === null) {
      // The frame cannot hold the full path: it collapses to first + overflow + tail.
      const collapsed = crumbLabels();
      await expect(collapsed.length, 'the collapsed frame drops the levels between the first and the tail').toBeLessThan(5);
      await userEvent.click(overflow!);
      await expect(overflow!.getAttribute('aria-expanded'), 'activating the control opens the hidden levels').toBe('true');
      // The opened frame is the path itself, in order, never appended after the tail.
      await expect(crumbLabels().map((n) => n.textContent), 'the opened path lists every level in its real order').toEqual(fullPath);
      await expect(
        crumbLabels().length,
        'the levels it opens keep their real order and no second current crumb',
      ).toBeGreaterThan(collapsed.length);
      await expect(currentCookie(ctx).length, 'exactly one crumb is still the current page after opening').toBe(1);
    } else {
      // The frame holds the full path: every crumb renders, with no collapse.
      const shown = crumbLabels();
      await expect(shown.map((n) => n.textContent), 'a frame wide enough shows the whole path in order').toEqual(fullPath);
      for (const label of shown) {
        anchored(label.scrollWidth, label.clientWidth, 1, {
          ...ctx,
          label: `"${label.textContent}" is not truncated by free width`,
        });
      }
      anchored(root!.scrollWidth, root!.clientWidth, 1, {
        ...ctx,
        label: 'the full path never scrolls horizontally',
      });
    }
  },

  /** Loading: the stable skeleton shows and the nav is marked busy. */
  Loading: async (ctx) => {
    const root = part(ctx, 'root');
    const skeleton = part(ctx, 'skeleton');
    await expect(root).not.toBeNull();
    await expect(root!.getAttribute('data-state')).toContain('loading');
    await expect(root!.getAttribute('aria-busy')).toBe('true');
    await expect(skeleton).not.toBeNull();
    await expect(skeleton!.hidden).toBe(false);
  },

  /** A path of one: the current page alone, still marked and still not a link. */
  Current: async (ctx) => {
    await expect(parts(ctx, 'item').length, 'the path carries exactly the crumbs it was given').toBe(1);
    await expect(currentCookie(ctx).length, 'the only crumb is the current one').toBe(1);
    await expect(currentCookie(ctx)[0].getAttribute('aria-current'), 'the current crumb says so in the tree').toBe('page');
    await expect(currentCookie(ctx)[0].getAttribute('href'), 'a current crumb is not a link').toBeNull();
    await expect(part(ctx, 'overflow'), 'the control is in every frame').not.toBeNull();
    await expect(
      part(ctx, 'overflow')!.closest('[hidden]'),
      'a path that fits hides the control that would hide nothing',
    ).not.toBeNull();
  },

  /** Geometry: the glyph against the slot that sizes it, and the separator against the label it stands beside. */
  Geometry: async (ctx) => {
    const root = part(ctx, 'root');
    await motionSettled(ctx);
    await expect(revealed(root!).revealed, revealed(root!).why).toBe(true);
    const icon = part(ctx, 'icon');
    await expect(icon, 'a leading icon is in the frame').not.toBeNull();
    await expect(icon!.tagName.toLowerCase(), 'the declared icon part is the svg itself').toBe('svg');
    // Link's hidden external glyph is also [data-part="icon"]; match breadcrumb's hook.
    await expect(
      icon!.closest('[data-ui]')?.getAttribute('data-ui'),
      'the crumb glyph answers its own data-ui, not the Link it is composed through',
    ).toBe('breadcrumb');
    anchored(icon!.getBoundingClientRect().width, 'icon.size.sm', 1, { ...ctx, label: 'the glyph width' });
    // Measure the visible separator: its centre must equal the adjacent label's.
    const label = part(ctx, 'label');
    const separator = parts(ctx, 'separator').find((el) => el.closest('[hidden]') === null) ?? part(ctx, 'separator')!;
    const sb = separator.getBoundingClientRect();
    const lb = label!.getBoundingClientRect();
    anchored(sb.top + sb.height / 2, lb.top + lb.height / 2, 2, { ...ctx, label: 'the separator centre against the label centre' });
    // A crumb label is single: one line, ending in an ellipsis rather than wrapping.
    const labelStyle = ctx.canvasElement.ownerDocument.defaultView!.getComputedStyle(label!);
    await expect(labelStyle.whiteSpace, 'a crumb label never wraps into the next line').toBe('nowrap');
    await expect(labelStyle.textOverflow, 'a crumb label that does not fit ends in an ellipsis').toBe('ellipsis');
    for (const item of ctx.canvasElement.querySelectorAll('ol [data-part="item"]')) {
      const box = item.getBoundingClientRect();
      anchored(box.height, 44, 1, { ...ctx, label: 'every crumb clears the touch floor' });
    }
  },
  WithSkeleton: async () => {},
  WithoutSkeleton: async () => {},
};
