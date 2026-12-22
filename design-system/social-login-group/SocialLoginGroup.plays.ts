/** Geometry plays for SocialLoginGroup, banding around declared references. */
import { expect, waitFor } from 'storybook/test';
import { anchored, revealed, motionSettled } from '../core/_kit/visual';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
/** Find the social login group root.
 *
 * @param c - Story context.
 * @returns The social login group root.
 */
const rootOf = (c: Ctx) => c.canvasElement.querySelector('[data-part="root"]') as HTMLElement | null;
/** List the group item elements.
 *
 * @param c - Story context.
 * @returns The group item elements.
 */
const itemsOf = (c: Ctx) => Array.from(c.canvasElement.querySelectorAll<HTMLElement>('[data-part="item"]'));
/** List the social login buttons.
 *
 * @param c - Story context.
 * @returns The social login buttons.
 */
const buttonsOf = (c: Ctx) => Array.from(c.canvasElement.querySelectorAll<HTMLElement>('[data-ui="social-login-button"]'));
const HEIGHT = 'component.social.height';

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  /** One item per supplied provider, in that order, each holding one button. */
  Default: async (ctx) => {
    const root = rootOf(ctx);
    const args = (ctx.args?.providers ?? []) as Array<{ id: string }>;
    await expect(root, 'the group root is in the frame').not.toBeNull();
    await expect(root!.getAttribute('role'), 'the group carries its declared role').toBe('group');
    await expect(root!.getAttribute('aria-label') ?? '', 'the group is named by the groupLabel message').not.toBe('');
    await motionSettled(ctx);
    await expect(revealed(root!).revealed, revealed(root!).why).toBe(true);
    const items = itemsOf(ctx);
    await expect(items.length, 'one item per supplied provider').toBe(args.length);
    await expect(buttonsOf(ctx).length, 'each item holds exactly one button').toBe(args.length);
    const order = buttonsOf(ctx).map((b) => b.getAttribute('data-provider'));
    await expect(order, 'the buttons keep the providers order the page supplied').toEqual(args.map((p) => p.id));
    // Equal prominence: no button is wider or taller than another, mark or no mark.
    const heights = items.map((i) => i.getBoundingClientRect().height);
    const widths = items.map((i) => i.getBoundingClientRect().width);
    anchored(Math.min(...heights), Math.max(...heights), 1, { ...ctx, label: 'the item heights against each other' });
    anchored(Math.min(...widths), Math.max(...widths), 1, { ...ctx, label: 'the item widths against each other' });
  },

  /** Geometry: one declared row height, equal columns, and the marks sharing one inline offset. */
  Geometry: async (ctx) => {
    const root = rootOf(ctx)!;
    const items = itemsOf(ctx);
    await expect(items.length, 'the group has items to measure').toBeGreaterThan(1);
    // The row height is the declared token, read through a fresh probe.
    await motionSettled(ctx);
    for (const item of items) anchored(item.getBoundingClientRect().height, HEIGHT, 1, { ...ctx, label: 'the item height' });
    // Every item's height against another item's: the pair that must agree.
    anchored(
      items[0].getBoundingClientRect().height,
      items[items.length - 1].getBoundingClientRect().height,
      1,
      { ...ctx, label: 'the first item height against the last' },
    );
    // Item widths are equal and the columns tile the root content box.
    const widths = items.map((i) => i.getBoundingClientRect().width);
    anchored(widths[0], widths[widths.length - 1], 1, { ...ctx, label: 'the first item width against the last' });
    const rootBox = root.getBoundingClientRect();
    const gap = parseFloat(getComputedStyle(root).columnGap || '0') || 0;
    const columns = Math.max(1, Math.round((rootBox.width + gap) / (widths[0] + gap)));
    anchored(
      columns * widths[0] + (columns - 1) * gap,
      rootBox.width,
      2,
      { ...ctx, label: `the ${columns} columns against the root` },
    );
    // Every mark is placed; stacked marks share one inline offset.
    const marks = items.map((item) => item.querySelector<HTMLImageElement>('[data-part="mark"]'));
    await expect(marks.filter(Boolean).length, 'every button paints its provider mark').toBe(items.length);
    for (const [i, mark] of marks.entries()) {
      const provider = items[i].getAttribute('data-provider') ?? 'unknown';
      await expect(mark, `${provider} paints its mark`).not.toBeNull();
      await waitFor(() => expect(mark!.naturalWidth, `${provider}'s mark file decoded`).not.toBe(0));
      const mb = mark!.getBoundingClientRect();
      const markArea = mb.width * mb.height;
      await expect(markArea, `${provider}'s mark has a non-zero box`).not.toBe(0);
      await expect(revealed(mark!).revealed, revealed(mark!).why).toBe(true);
    }
    const leftOf = (el: HTMLElement) => el.getBoundingClientRect().left;
    const markIn = (item: HTMLElement) => item.querySelector<HTMLElement>('[data-part="mark"]');
    let paired = 0;
    for (const item of items) {
      const twin = items.find((other) => other !== item && Math.abs(leftOf(other) - leftOf(item)) <= 1 && markIn(other));
      const own = markIn(item);
      if (!twin || !own) continue;
      paired += 1;
      anchored(leftOf(own), leftOf(markIn(twin)!), 1, { ...ctx, label: 'two marks in one column' });
    }
    await expect(paired, 'at least one column carries two marks to line up').toBeGreaterThan(1);
    for (const item of items) {
      const label = item.querySelector<HTMLElement>('[data-part="label"]');
      await expect(label, 'every button keeps its label beside its mark').not.toBeNull();
      await expect(revealed(label!).revealed, revealed(label!).why).toBe(true);
    }
    // The root fills the room it is given, and the item row never overflows it.
    const host = root.ownerDocument.querySelector('#storybook-root') ?? root.ownerDocument.body;
    const hostStyle = getComputedStyle(host);
    const given = host.clientWidth - parseFloat(hostStyle.paddingLeft || '0') - parseFloat(hostStyle.paddingRight || '0');
    anchored(root.getBoundingClientRect().width, given, 2, { ...ctx, label: 'the group against its host' });
    anchored(root.scrollWidth, root.clientWidth, 1, { ...ctx, label: 'the group never overflows its own box' });
  },
};
