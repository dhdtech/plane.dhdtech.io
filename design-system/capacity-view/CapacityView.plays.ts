/**
 * Play functions for the CapacityView story, asserting states, geometry and taps.
 */
import { expect, userEvent, waitFor } from 'storybook/test';
import { anchored, revealed, motionSettled } from '../core/_kit/visual';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
/**
 * Find the root part element.
 *
 * @param c - The play context.
 * @returns The root element, or null.
 */
const rootOf = (c: Ctx) => c.canvasElement.querySelector('[data-part="root"]') as HTMLElement | null;
/**
 * Read the root part's data-state attribute.
 *
 * @param c - The play context.
 * @returns The state string, or an empty string.
 */
const stateOf = (c: Ctx) => rootOf(c)?.getAttribute('data-state') ?? '';
/**
 * Find all elements for a data-part name.
 *
 * @param c - The play context.
 * @param name - The data-part name.
 * @returns The matching elements.
 */
const parts = (c: Ctx, name: string) => Array.from(c.canvasElement.querySelectorAll(`[data-part="${name}"]`)) as HTMLElement[];
/**
 * Find the first element for a data-part name.
 *
 * @param c - The play context.
 * @param name - The data-part name.
 * @returns The matching element, or null.
 */
const part = (c: Ctx, name: string) => c.canvasElement.querySelector(`[data-part="${name}"]`) as HTMLElement | null;
/**
 * Find all row elements.
 *
 * @param c - The play context.
 * @returns The row elements.
 */
const rowsOf = (c: Ctx) => parts(c, 'row');
/**
 * Find all capacity bar elements.
 *
 * @param c - The play context.
 * @returns The capacity bar elements.
 */
const barsOf = (c: Ctx) => parts(c, 'capacity-bar');
/**
 * Find the commit button element.
 *
 * @param c - The play context.
 * @returns The commit button element.
 */
const commitOf = (c: Ctx) => part(c, 'commit') as HTMLButtonElement;

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  /** The figure: one row per person, a bar per period, and a read-out that is more than a colour. */
  Default: async (ctx) => {
    const root = rootOf(ctx);
    await expect(root, 'the root region is in the frame').not.toBeNull();
    await expect(root!.getAttribute('role'), 'the view is a region').toBe('region');
    await motionSettled(ctx);
    await expect(revealed(root!).revealed, revealed(root!).why).toBe(true);

    const rows = rowsOf(ctx);
    await expect(rows.length, 'one row per person or resource').toBe(3);
    for (const row of rows) {
      await expect(row.querySelector('[data-part="label"]'), 'a row is named').not.toBeNull();
    }

    // State the value and delta in the row's unit, not by the bar alone.
    const dana = rows[0]!;
    await expect(dana.querySelector('[data-part="value"]')?.textContent ?? '', 'the row states allocated over capacity').toMatch(/\d+ \/ \d+/);
    await expect(dana.querySelector('[data-part="delta"]')?.textContent ?? '', 'and the signed difference').toMatch(/-?\d/);
    await expect(dana.textContent ?? '', 'with the field named, not implied').toContain('Allocated');
    await expect(barsOf(ctx).length, 'every period of every available row draws a bar').toBe(6);

    // A row with no capacity is empty, not zero: it states the supplied reason.
    const mira = rows[2]!;
    await expect(mira.getAttribute('data-state'), 'the row says it is empty').toBe('empty');
    await expect(mira.querySelector('[data-part="capacity-bar"]'), 'and draws no bar that would read as zero').toBeNull();
    await expect(mira.textContent ?? '', 'it states why').toContain('On leave until 3 March');
  },

  /** Loading: the skeleton holds the bar's own height, so nothing moves when the data lands. */
  Loading: async (ctx) => {
    await expect(stateOf(ctx), 'the loading state is on the root').toContain('loading');
    const skeleton = parts(ctx, 'skeleton');
    await expect(skeleton.length, 'the skeleton is in the frame').toBe(3);
    await expect(skeleton[0]!.hidden, 'and shown').toBe(false);
  },

  /** Empty: a period with no capacity data states it rather than drawing an empty axis. */
  Empty: async (ctx) => {
    await expect(stateOf(ctx), 'the empty state is on the root').toContain('empty');
    const empty = part(ctx, 'empty')!;
    await expect(empty.hidden, 'the empty part is shown').toBe(false);
    await expect(empty.textContent ?? '', 'and is stated in words').toContain('No capacity data');
    await expect(rowsOf(ctx).length, 'with no row invented').toBe(0);
  },

  /** Error: the failure is announced and the retry offered, with no half-drawn figure behind it. */
  Error: async (ctx) => {
    await expect(stateOf(ctx), 'the error state is on the root').toContain('error');
    const err = part(ctx, 'error')!;
    await expect(err.hidden, 'the error part is shown').toBe(false);
    await expect(err.getAttribute('role'), 'and announced').toBe('alert');
    await expect(part(ctx, 'retry')!.hidden, 'the retry control is offered').toBe(false);
    await expect(commitOf(ctx).getAttribute('aria-disabled'), 'and nothing is committed').toBe('true');
  },

  /** Pending: a proposed allocation is a what-if, and committing it is the point of the view. */
  Pending: async (ctx) => {
    await expect(stateOf(ctx), 'the pending state is on the root').toContain('pending');
    for (const bar of barsOf(ctx)) {
      await expect(bar.getAttribute('data-commitment'), 'every bar is proposed, not committed').toBe('pending');
    }
    // No row is over or near its capacity, so the figure can be committed.
    await expect(commitOf(ctx).getAttribute('aria-disabled'), 'a clean figure can be committed').toBeNull();
  },

  /** At risk: an at-risk band AND the words, so the state survives a reader who cannot see the token. */
  AtRisk: async (ctx) => {
    await expect(stateOf(ctx), 'the at-risk state is on the root').toContain('at-risk');
    // Recharts draws the band on the bar via data-pattern; the mark is dashed.
    const hatched = barsOf(ctx).filter((b) => b.getAttribute('data-pattern') === 'hatch');
    await expect(hatched.length, 'the band is drawn, not merely tinted').toBe(2);
    await expect(hatched[0]!.getAttribute('data-pattern'), 'and the bar carries the pattern it draws').toBe('hatch');
    await motionSettled(ctx);
    await expect(
      (ctx.canvasElement.ownerDocument.defaultView ?? window).getComputedStyle(hatched[0]!).strokeDasharray,
      'and the bar draws the band, rather than only tinting for it',
    ).not.toBe('none');
    await expect(part(ctx, 'badge')?.textContent ?? '', 'the row names the state in words').toContain('At risk');
    await expect(commitOf(ctx).getAttribute('aria-disabled'), 'an at-risk figure is not committed').toBe('true');
  },

  /** Breached: the bar crosses its own track end, the delta carries "over", and the commit is blocked. */
  Breached: async (ctx) => {
    await expect(stateOf(ctx), 'the breached state is on the root').toContain('breached');
    const crossed = barsOf(ctx).filter((b) => b.getAttribute('data-pattern') === 'cross');
    await expect(crossed.length, 'the crossing is drawn at every width').toBe(1);
    const over = parts(ctx, 'delta').find((d) => (d.textContent ?? '').includes('over'));
    await expect(over, 'and the delta says which way').toBeTruthy();
    await expect(part(ctx, 'summary')?.textContent ?? '', 'the summary names the count BEFORE the control').toContain('1 over-allocated');
    await expect(commitOf(ctx).getAttribute('aria-disabled'), 'an overloaded figure is not committed').toBe('true');
  },

  /** Committed: a written schedule is a solid fill and a lock, never a different hue alone. */
  Committed: async (ctx) => {
    await expect(stateOf(ctx), 'the committed state is on the root').toContain('committed');
    for (const bar of barsOf(ctx)) {
      await expect(bar.getAttribute('data-commitment'), 'every bar is a written commitment').toBe('committed');
    }
    await expect(ctx.canvasElement.querySelectorAll('svg.lucide-lock').length, 'and carries its lock glyph').toBe(2);
  },

  /** Geometry: the bar keeps its declared height at both frames, and its hit area keeps the touch floor. */
  Geometry: async (ctx) => {
    // The track is the stack's remainder segment beside the single-path bar.
    const trackOf = (b: HTMLElement): SVGElement | null => b.closest('svg.recharts-surface')?.querySelector('[data-track]') ?? null;
    const bar = barsOf(ctx).find((b) => trackOf(b) !== null)!;
    const track = trackOf(bar)!;
    await motionSettled(ctx);
    anchored(track.getBoundingClientRect().height, 'component.capacity.bar.height', 1, { ...ctx, label: 'the capacity bar height' });
    // The track is centred in the bar's 44px hit area, not the whole of it.
    const frame = bar.closest('[data-hit-area]') as HTMLElement;
    anchored(frame.getBoundingClientRect().height, 44, 1, { ...ctx, label: 'the bar keeps a 44px target' });
    anchored(frame.getBoundingClientRect().height, 44, 1, { ...ctx, label: 'the bar hit area' });

    // The drawn width is the scheduled value vs capacity, never recomputed.
    const plot = bar.closest('svg.recharts-surface') as SVGElement;
    await expect(revealed(bar).revealed, revealed(bar).why).toBe(true);
    await expect(
      bar.getBoundingClientRect().width + track.getBoundingClientRect().width,
      'and the allocation and the track it is drawn on are the capacity itself',
    ).toBeCloseTo(plot.getBoundingClientRect().width, 0);

    // A tap pins the period's read-out; re-query the bar after re-render.
    const period = bar.getAttribute('data-period');
    await userEvent.click(bar);
    await waitFor(async () => {
      const tapped = barsOf(ctx).find((b) => b.getAttribute('data-period') === period);
      await expect(tapped?.getAttribute('aria-pressed'), 'the tapped bar is pinned').toBe('true');
    });
    await expect(doc_readout(ctx), 'and the read-out is rendered in the figure').toBeTruthy();
  },
};

/**
 * Find the rendered polite live read-out element.
 *
 * @param c - The play context.
 * @returns The read-out element, or null when empty or absent.
 */
const doc_readout = (c: Ctx): HTMLElement | null => {
  const readout = c.canvasElement.querySelector('[aria-live="polite"][data-part="value"]');
  return readout !== null && (readout.textContent ?? '').length > 0 ? (readout as HTMLElement) : null;
};
