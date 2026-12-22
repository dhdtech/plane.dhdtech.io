/**
 * Play functions for the ColorTokens stories.
 */
// Geometry is a band around a declared reference, never a one-sided compare.
import { expect } from 'storybook/test';
import { anchored, revealed, motionSettled } from '../core/_kit/visual';
import { colorTokenNames, cssVar, groupHeadings, tokenDark, tokenValue } from './ColorTokens.fixtures';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
/** Resolve the component root element from the story canvas.
 * @param c - Storybook play context.
 * @returns The root element or null.
 */
const rootOf = (c: Ctx) => c.canvasElement.querySelector('[data-part="root"]') as HTMLElement | null;
/** Return every element matching a data part within a scope.
 * @param c - Storybook play context.
 * @param part - Data part name.
 * @param within - Element to search within.
 * @returns Matching elements as an array.
 */
const allOf = (c: Ctx, part: string, within: Element = c.canvasElement) =>
  Array.from(within.querySelectorAll(`[data-part="${part}"]`)) as HTMLElement[];

/** The token's own rendered colour, read through a FRESH probe — never off a class string (D9).
 * @param doc - Document owning the probe.
 * @param token - CSS custom property name.
 * @param theme - Optional theme attribute for the probe.
 * @returns Computed backgroundColor value.
 */
function tokenColor(doc: Document, token: string, theme?: 'dark' | 'light'): string {
  const probe = doc.createElement('span');
  probe.style.backgroundColor = cssVar(token);
  if (theme) probe.setAttribute('data-theme', theme);
  doc.body.append(probe);
  const value = doc.defaultView!.getComputedStyle(probe).backgroundColor;
  probe.remove();
  return value;
}

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  /** The resting frame: every declared part, every colour token, nothing cut and nothing invented. */
  Default: async (ctx) => {
    const root = rootOf(ctx);
    await expect(root, 'the root section is in the frame').not.toBeNull();
    await expect(root!.getAttribute('role'), 'the root declares its region role').toBe('region');
    await expect(root!.getAttribute('aria-label')?.trim(), 'the region carries an accessible name').toBeTruthy();
    await motionSettled(ctx);
    await expect(revealed(root!).revealed, revealed(root!).why).toBe(true);

    // Every colour token in the contract renders, and no other token does.
    const labels = allOf(ctx, 'label');
    const rendered = labels.map((el) => el.textContent ?? '');
    await expect(rendered.slice().sort(), 'the grid renders exactly the contract colour tokens').toEqual(
      colorTokenNames.slice().sort(),
    );

    // A group-heading is whole: one line, in full.
    const headings = allOf(ctx, 'group-heading');
    await expect(
      headings.map((heading) => heading.textContent?.trim()),
      'the grid is grouped by the token families the contract carries',
    ).toEqual(groupHeadings);
    for (const heading of headings) {
      await expect(heading.textContent?.trim(), 'a group-heading says what it groups').toBeTruthy();
      anchored(heading.scrollWidth, heading.clientWidth, 1, { ...ctx, label: 'a whole group-heading is never cut' });
    }

    const items = allOf(ctx, 'item');
    await expect(items.length, 'every swatch is a 44x44 target').toBe(colorTokenNames.length);
    for (const item of items) {
      const box = item.getBoundingClientRect();
      // The 44px floor is a floor, not a band: the target is taller, never shorter.
      anchored(box.height, 44, box.height - 44, { ...ctx, label: 'the swatch target clears the touch floor' });
      anchored(box.width, 44, box.width - 44, { ...ctx, label: 'the swatch target clears the touch floor' });
      // A static card is not a control: not focusable, named by its own text (M13).
      await expect(item.getAttribute('tabindex'), 'a static swatch is not a tab stop').toBeNull();
      await expect(item.textContent?.trim(), 'a swatch is named by its own text').toBeTruthy();
    }

    // label: whole -- the whole name wraps; caption/dark-value: never cut.
    for (const label of labels) {
      const name = label.textContent ?? '';
      await expect(name.trim(), 'the label renders the token name').toBeTruthy();
      anchored(label.scrollWidth, label.clientWidth, 1, { ...ctx, label: 'a whole label is never cut' });
      const caption = label.parentElement!.querySelector('[data-part="caption"]') as HTMLElement;
      await expect(caption.textContent, 'the caption renders the contract value').toBe(tokenValue(name));
      anchored(caption.scrollWidth, caption.clientWidth, 1, { ...ctx, label: 'a whole caption is never cut' });
      const dark = tokenDark(name);
      const darkValue = label.parentElement!.querySelector('[data-part="dark-value"]') as HTMLElement | null;
      await expect(darkValue === null, 'a token the theme does not change carries no dark value').toBe(dark === null);
      if (darkValue) {
        await expect(darkValue.textContent, 'the dark value is the contract dark value').toBe(dark);
        anchored(darkValue.scrollWidth, darkValue.clientWidth, 1, { ...ctx, label: 'a whole dark value is never cut' });
      }
    }
  },

  /** Geometry: the swatch is painted by its token, fills its item, and the row's items share one width. */
  Geometry: async (ctx) => {
    const doc = ctx.canvasElement.ownerDocument;
    const root = rootOf(ctx)!;
    const items = allOf(ctx, 'item');
    const first = items[0];
    const swatch = first.querySelector('span[aria-hidden="true"]') as HTMLElement;
    const label = first.querySelector('[data-part="label"]') as HTMLElement;
    const caption = first.querySelector('[data-part="caption"]') as HTMLElement;

    // The swatch matches a probe with its token under the swatch's light theme (D8).
    await motionSettled(ctx);
    await expect(getComputedStyle(swatch).backgroundColor, 'the swatch is painted by its own token').toBe(
      tokenColor(doc, label.textContent!, 'light'),
    );

    // The swatch fills the item's content box; stopping short would read as a gap.
    const cs = getComputedStyle(first);
    const inner = first.clientWidth - parseFloat(cs.paddingLeft || '0') - parseFloat(cs.paddingRight || '0');
    anchored(swatch.getBoundingClientRect().width, inner, 2, { ...ctx, label: 'the swatch against its item content box' });

    // Label and caption row share an inset, so the column reads as one stack.
    const captionRow = caption.parentElement as HTMLElement;
    anchored(label.getBoundingClientRect().left, captionRow.getBoundingClientRect().left, 1, {
      ...ctx,
      label: 'the label against the caption row inset',
    });

    // Siblings in one grid row agree on width, and the row fills the grid's room.
    const rowTop = Math.round(first.getBoundingClientRect().top);
    const row = items.filter((item) => Math.round(item.getBoundingClientRect().top) === rowTop);
    await expect(row.length, 'the swatch grid lays items out in a row').toBeGreaterThan(1);
    for (const item of row.slice(1)) {
      anchored(item.getBoundingClientRect().width, first.getBoundingClientRect().width, 1, {
        ...ctx,
        label: 'a sibling swatch against its row',
      });
    }
    // The column gap is the declared spacing token, not a number in a class.
    anchored(row[1].getBoundingClientRect().left - row[0].getBoundingClientRect().right, 'space.3', 1, {
      ...ctx,
      label: 'the column-to-column gap',
    });
    // The columns span the region: the last ends at the region's own inner edge.
    const rootBox = root.getBoundingClientRect();
    const rootCs = getComputedStyle(root);
    anchored(row[0].getBoundingClientRect().left + 1, rootBox.left + 1, 1, { ...ctx, label: 'no column hangs off the region' });
    anchored(row[row.length - 1].getBoundingClientRect().right, rootBox.right - parseFloat(rootCs.paddingRight || '0'), 1, {
      ...ctx,
      label: 'the last column against the region edge',
    });

    // The dark swatch is painted by the same token under the dark theme.
    for (const item of items) {
      const darkSwatch = item.querySelector('[data-theme="dark"]') as HTMLElement | null;
      if (!darkSwatch) continue;
      const name = (item.querySelector('[data-part="label"]') as HTMLElement).textContent!;
      await expect(getComputedStyle(darkSwatch).backgroundColor, 'the dark swatch is painted by its own token').toBe(
        tokenColor(doc, name, 'dark'),
      );
    }
  },
};
