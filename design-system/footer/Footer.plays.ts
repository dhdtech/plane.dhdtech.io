/** Play registry for Footer covering layout, links, hidden regions and geometry. */
import { expect } from 'storybook/test';
import { anchored, revealed, motionSettled } from '../core/_kit/visual';
import { translatorFor } from '../messages';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };

/**
 * Find one named part in the play canvas.
 * @param ctx - Play context containing the canvas element.
 * @param name - Value of the data-part attribute to find.
 * @returns Matching element, or null when absent.
 */
const part = (ctx: Ctx, name: string): HTMLElement | null =>
  ctx.canvasElement.querySelector(`[data-part="${name}"]`) as HTMLElement | null;
/**
 * Find all elements with a named part in the play canvas.
 * @param ctx - Play context containing the canvas element.
 * @param name - Value of the data-part attribute to find.
 * @returns Matching element list.
 */
const parts = (ctx: Ctx, name: string): HTMLElement[] =>
  Array.from(ctx.canvasElement.querySelectorAll(`[data-part="${name}"]`)) as HTMLElement[];
/**
 * Return whether the element is displayed.
 * @param el - Element to inspect.
 * @returns True when the computed display is not none.
 */
const shown = (el: HTMLElement): boolean => el.ownerDocument.defaultView!.getComputedStyle(el).display !== 'none';
/**
 * Compute the vertical centre of the element.
 * @param el - Element to measure.
 * @returns Vertical centre coordinate.
 */
const centreY = (el: HTMLElement): number => {
  const b = el.getBoundingClientRect();
  return b.top + b.height / 2;
};

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  /** The resting frame on a phone: the bar is pinned, one row, three regions with two of them folded. */
  Default: async (ctx) => {
    const t = translatorFor('footer');
    const doc = ctx.canvasElement.ownerDocument;
    const view = doc.defaultView!;
    const siteName = String(ctx.args?.siteName ?? '');
    const root = part(ctx, 'root');
    const body = part(ctx, 'body');
    const bar = body!.parentElement as HTMLElement;
    const label = part(ctx, 'label');
    const location = part(ctx, 'location');
    const prefix = part(ctx, 'credit-prefix');
    const mark = part(ctx, 'mark');
    const credits = parts(ctx, 'credit');

    await expect(root, 'the root part is in the frame').not.toBeNull();
    await expect(root!.tagName.toLowerCase(), 'the root is the contentinfo landmark').toBe('footer');
    await expect(root!.getAttribute('role')).toBe('contentinfo');
    await expect(root!.getAttribute('aria-label'), 'the landmark is named by siteName').toBe(siteName);
    await motionSettled(ctx);
    await expect(revealed(bar).revealed, revealed(bar).why).toBe(true);

    // Pinned to the viewport bottom edge, tall as the token reserved for it.
    const barBox = bar.getBoundingClientRect();
    anchored(barBox.bottom, view.innerHeight, 1, { ...ctx, label: "the bar's bottom edge is the viewport's" });
    anchored(barBox.height, 'component.footer.height', 1, { ...ctx, label: 'the bar height against footer.height' });
    await expect(view.getComputedStyle(bar).position, 'the bar is the one fixed layer').toBe('fixed');

    // One row: neither the bar nor its body scrolls, and nothing spills sideways.
    anchored(body!.scrollHeight, body!.clientHeight, 1, { ...ctx, label: 'the body never scrolls inside its own box' });
    anchored(bar.scrollHeight, bar.clientHeight, 1, { ...ctx, label: 'the bar is one row at every width' });
    anchored(body!.scrollWidth, body!.clientWidth, 1, { ...ctx, label: 'the row never scrolls sideways' });

    // Label: current year, then siteName, then the copyright sentence from messages.
    const currentYear = new Date().getFullYear();
    await expect(label!.textContent).toBe(t('copyright', { currentYear, siteName }));
    const labelCss = view.getComputedStyle(label!);
    await expect(labelCss.textOverflow, 'single: the label gives way with an ellipsis').toBe('ellipsis');
    await expect(labelCss.whiteSpace).toBe('nowrap');

    // Exactly one credit anchor: two identical stops to one destination is a defect.
    await expect(credits.length, 'the bar carries exactly one credit link').toBe(1);
    const credit = credits[0];
    await expect(credit.tagName.toLowerCase()).toBe('a');
    await expect(credit.getAttribute('href')).toBe('https://dhdtech.io');
    await expect(credit.getAttribute('target')).toBe('_blank');
    await expect(credit.getAttribute('rel')).toBe('noopener noreferrer');
    await expect(credit.getAttribute('aria-label')).toBe('DHDTech.io');
    // Target slop is not a box: bar height stays while slop clears the 44px floor.
    const slop = view.getComputedStyle(credit, '::after');
    anchored(parseFloat(slop.width), 44, 1, { ...ctx, label: 'the credit keeps a 44px-wide hit area' });
    anchored(parseFloat(slop.height), 44, 1, { ...ctx, label: 'the hit area clears the 44px floor' });

    // Mark inlined at 16x16 in currentColor, decorative beside the link name.
    await expect(mark, 'the mark part is in the frame in every state').not.toBeNull();
    await expect(mark!.tagName.toLowerCase()).toBe('svg');
    await expect(mark!.getAttribute('aria-hidden'), 'the mark is decorative beside the link name').toBe('true');
    anchored(mark!.getBoundingClientRect().width, 16, 1, { ...ctx, label: 'the mark is 16x16' });
    anchored(mark!.getBoundingClientRect().height, mark!.getBoundingClientRect().width, 1, {
      ...ctx,
      label: 'the mark stays square',
    });

    // The two hidden regions render and hide -- never cut or reflowed.
    await expect(prefix!.textContent).toBe(t('poweredBy'));
    await expect(location!.textContent).toContain(' · Sheridan, Wyoming');
    if (view.innerWidth <= 640) {
      await expect(shown(location!), 'at the narrow frame the location is hidden, never cut').toBe(false);
      await expect(shown(prefix!), 'at the narrow frame Powered by is hidden, never cut').toBe(false);
    } else {
      await expect(shown(location!)).toBe(true);
      await expect(shown(prefix!)).toBe(true);
      anchored(location!.getBoundingClientRect().left - label!.getBoundingClientRect().right, 'space.3', 1, { ...ctx, label: 'the label leads the location' });
      anchored(prefix!.getBoundingClientRect().left - location!.getBoundingClientRect().right, 'space.3', 1, { ...ctx, label: 'the location leads the credit prefix' });
    }
    // Label leads, mark credit closes: reading order holds at every width.
    const marks = parts(ctx, 'credit').filter((a) => a.querySelector('[data-part="mark"]') != null);
    await expect(marks.length).toBe(1);
    anchored(marks[0].getBoundingClientRect().left - label!.getBoundingClientRect().left, bar.getBoundingClientRect().width / 2, bar.getBoundingClientRect().width / 2, { ...ctx, label: 'the label leads the closing credit' });
    // ...and both ends share one line, so the bar is one row and not a wrap.
    anchored(centreY(label!), centreY(marks[0]), 2, { ...ctx, label: 'the label centre against the credit centre' });

    // Surface is the declared translucent glass, not a flat fill.
    const rootCss = view.getComputedStyle(bar);
    const probe = doc.createElement('div');
    probe.style.backgroundColor = 'var(--color-surface-raised)';
    doc.body.append(probe);
    const opaque = view.getComputedStyle(probe).backgroundColor;
    probe.remove();
    await expect(rootCss.backgroundColor, 'the bar carries a surface of its own').not.toBe('rgba(0, 0, 0, 0)');
    await expect(rootCss.backgroundColor, 'the bar is translucent over the content it floats above').not.toBe(opaque);
    await expect(rootCss.backdropFilter, 'the surface carries the declared backdrop blur').toContain('blur');
    await expect(rootCss.borderTopWidth, 'the bar is closed by a top border').toBe('1px');
  },

  /** The reserve and the bar read the same token: no last row and no form button ends under the bar. */
  Geometry: async (ctx) => {
    const view = ctx.canvasElement.ownerDocument.defaultView!;
    const body = part(ctx, 'body')!;
    const label = part(ctx, 'label')!;
    const mark = part(ctx, 'mark')!;
    const markCredit = parts(ctx, 'credit').find((a) => a.querySelector('[data-part="mark"]') != null)!;
    await motionSettled(ctx);
    const bar = body.parentElement!.getBoundingClientRect();

    // two boxes that must agree: the bar and the space the page reserves for it
    anchored(bar.height, 'component.footer.height', 1, { ...ctx, label: 'the bar against footer.height' });
    await expect(
      Math.abs(bar.bottom - view.innerHeight),
      "the bar's bottom edge sits on the viewport's, so the reserve is the bar's height alone",
    ).toBeLessThanOrEqual(1);
    // the body fills the bar it lives in
    anchored(body.getBoundingClientRect().height, bar.height, 1, { ...ctx, label: 'the body against the bar' });
    anchored(body.parentElement!.getBoundingClientRect().bottom, view.innerHeight, 1, { ...ctx, label: 'the fixed bar sits on the viewport edge' });
    // the label is inside the bar and never under the closing credit
    anchored((label.getBoundingClientRect().left + label.getBoundingClientRect().right) / 2, bar.width / 2, (bar.width - label.getBoundingClientRect().width) / 2, { ...ctx, label: 'the label sits inside the bar' });
    anchored(markCredit.getBoundingClientRect().left - label.getBoundingClientRect().right, bar.width / 2, bar.width / 2, { ...ctx, label: 'the label ends before the closing credit' });
    // the mark is inside its own link, and the link inside the bar
    const markBox = mark.getBoundingClientRect();
    const linkBox = markCredit.getBoundingClientRect();
    anchored((markBox.left + markBox.right) / 2, (linkBox.left + linkBox.right) / 2, (linkBox.width - markBox.width) / 2 + 1, { ...ctx, label: 'the mark is inside its link, horizontally' });
    anchored((markBox.top + markBox.bottom) / 2, (linkBox.top + linkBox.bottom) / 2, (linkBox.height - markBox.height) / 2 + 1, { ...ctx, label: 'the mark is inside its link, vertically' });
    anchored((linkBox.left + linkBox.right) / 2, bar.width / 2, (bar.width - linkBox.width) / 2, { ...ctx, label: 'the link is inside the bar, horizontally' });
    anchored((linkBox.top + linkBox.bottom) / 2, view.innerHeight / 2, (view.innerHeight - linkBox.height) / 2, { ...ctx, label: 'the link is inside the viewport, vertically' });
  },
};
