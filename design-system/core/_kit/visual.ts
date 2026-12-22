/**
 * Visual assertion kit for plays files: a measured box is a band around a declared reference.
 * Also carries the style and box half of the visibility gate.
 */

/** A declared reference: a token name (`space.4`), the literal `viewport`/`canvas`, or a number. */
export type Anchor = string | number;
export type AnchorCtx = { canvasElement?: HTMLElement | null; viewport?: number; canvas?: number; label?: string };

/**
 * The reference's own rendered size, read through a FRESH probe, never off a class string.
 * @param ctx - the anchor context with canvas, viewport, or label.
 * @param ref - the declared reference anchor.
 * @returns the reference size in pixels.
 */
export function anchorPx(ctx: AnchorCtx, ref: Anchor): number {
  if (typeof ref === 'number') return ref;
  if (ref === 'viewport') return ctx.viewport ?? ctx.canvasElement?.ownerDocument.defaultView?.innerWidth ?? 0;
  if (ref === 'canvas') return ctx.canvas ?? ctx.canvasElement?.getBoundingClientRect().width ?? 0;
  const doc = ctx.canvasElement?.ownerDocument ?? (typeof document === 'undefined' ? null : document);
  if (!doc) return 0;
  const probe = doc.createElement('div');
  probe.style.position = 'absolute';
  probe.style.width = `var(--${ref.replace(/\./g, '-')})`;
  probe.style.height = `var(--${ref.replace(/\./g, '-')})`;
  doc.body.append(probe);
  const b = probe.getBoundingClientRect();
  probe.remove();
  return b.width;
}

/**
 * The band: `measured` sits within `tolerance` of the reference's own rendered value. Two edges are refused
 * rather than passed — a reference that resolves to ZERO bands nothing, and a measured zero means nothing
 * rendered — so the interior is what passes and the degenerate point is excluded on both sides.
 * @param measured - the measured value in pixels.
 * @param ref - the declared reference anchor.
 * @param tolerance - the allowed difference in pixels.
 * @param ctx - the anchor context with canvas, viewport, or label.
 * @returns nothing.
 */
export function anchored(measured: number, ref: Anchor, tolerance: number, ctx: AnchorCtx = {}): void {
  const want = anchorPx(ctx, ref);
  const what = ctx.label ?? `${measured} against ${String(ref)}`;
  if (!(want > 0)) throw new Error(`${what}: the reference ${String(ref)} resolves to ${want}px — a degenerate anchor bands nothing`);
  if (!(measured > 0)) throw new Error(`${what}: nothing rendered, so there is no band to sit in`);
  if (Math.abs(measured - want) > tolerance) throw new Error(`${what}: ${measured}px is outside ${want}px ± ${tolerance}`);
}

/**
 * The same band as a boolean, for a play that reports rather than throws on the spot.
 * @param measured - the measured value in pixels.
 * @param ref - the declared reference anchor.
 * @param tolerance - the allowed difference in pixels.
 * @param ctx - the anchor context with canvas, viewport, or label.
 * @returns true when outside the band.
 */
export function withinAnchor(measured: number, ref: Anchor, tolerance: number, ctx: AnchorCtx = {}): boolean {
  const want = anchorPx(ctx, ref);
  return want > 0 && measured > 0 && Math.abs(measured - want) <= tolerance;
}

/**
 * The frame at REST, for a play that measures a box or reads `revealed`. The ambient `ds-*` layer animates
 * opacity and transform on mount: an entrance (`ds-field-enter`, `ds-card-enter`, `ds-row-enter`) translates
 * its box while it runs, so a measurement taken first reads the transformed box, not the layout (input-text's
 * two gaps read 32 apart instead of 0); and a loop (`ds-nudge`, `ds-pct-breathe`) never ends, so `revealed`
 * catches an ancestor mid-fade and calls a visible element faded. Awaiting finite animations only fixes the
 * first half — the loops never finish — so the animations are disarmed on the elements that carry them, which
 * is the same resting frame the a11y pass is evaluated against. Call it before measuring, in a play that does
 * NOT later assert a running animation.
 */
const stamped: Array<{ el: HTMLElement; animation: string; transition: string }> = [];

/**
 * Stamps mount animations onto a resting frame so box measurements read layout boxes.
 * @param ctx - the play context with an optional canvas element.
 * @returns nothing.
 */
export async function motionSettled(ctx: { canvasElement?: HTMLElement | null }): Promise<void> {
  const root = ctx.canvasElement;
  if (!root) return;
  // One frame so layout creates the mount animations getAnimations reports.
  await new Promise((resolve) => requestAnimationFrame(resolve));
  for (const animation of document.getAnimations()) {
    const target = animation.effect instanceof KeyframeEffect ? animation.effect.target : null;
    if (target instanceof HTMLElement && !stamped.some((s) => s.el === target)) {
      stamped.push({
        el: target,
        animation: target.style.getPropertyValue('animation'),
        transition: target.style.getPropertyValue('transition'),
      });
      target.style.setProperty('animation', 'none', 'important');
      target.style.setProperty('transition', 'none', 'important');
    }
  }
}

/**
 * Puts back the inline `animation`/`transition` that `motionSettled` stamped, so an element whose animation is
 * the thing a reader is looking at -- a loading spinner -- is live again as soon as the play has finished. The
 * settle is a measurement, not a verdict: leaving it stamped made every story whose play calls it show a frozen
 * spinner in the live preview, which reads as "the loader is broken".
 *
 * `preview.ts`'s `afterEach` calls this first; the test runner then re-stamps for the a11y pass alone.
 * @returns nothing.
 */
export function restoreMotion(): void {
  for (const { el, animation, transition } of stamped.splice(0)) {
    if (!el.isConnected) continue;
    if (animation) el.style.setProperty('animation', animation);
    else el.style.removeProperty('animation');
    if (transition) el.style.setProperty('transition', transition);
    else el.style.removeProperty('transition');
  }
}

/**
 * What the style chain and the box say about an element being on the screen.
 * @param el - the element to inspect.
 * @returns whether it is revealed and the reason.
 */
export function revealed(el: HTMLElement): { revealed: boolean; why: string } {
  const faded: string[] = [];
  for (let a: Element | null = el; a; a = a.parentElement) {
    const o = parseFloat(getComputedStyle(a).opacity);
    if (o < 0.99) faded.push(`${a === el ? 'self' : a.tagName.toLowerCase()} opacity ${o}`);
  }
  if (faded.length) return { revealed: false, why: `faded: ${faded.join(', ')}` };
  const r = el.getBoundingClientRect();
  if (!(r.width > 0) || !(r.height > 0)) return { revealed: false, why: `no box: ${r.width}x${r.height}` };
  const s = getComputedStyle(el);
  if (s.visibility === 'hidden') return { revealed: false, why: 'visibility: hidden' };
  if (s.display === 'none') return { revealed: false, why: 'display: none' };
  return { revealed: true, why: `${r.width}x${r.height}` };
}

/**
 * The `name` part that belongs to THIS component, never one a primitive composed into it renders.
 *
 * A composed primitive renders its own parts under its own `data-ui`, so an unscoped
 * `[data-part="indicator"]` returns whichever comes first in document order — a `Button`'s hidden one,
 * or `InputCheckbox`'s required mark — and the component's own part is never read. The nearest
 * `[data-ui]` ancestor is what tells the two apart, and every component root declares its own.
 *
 * `null` when nothing matches: a missing part is the caller's finding to report, not this helper's.
 *
 * It resolves parts INSIDE the element that carries the `data-ui` hook. Two consequences, both met:
 * a part a component renders as a SIBLING of its `data-ui` root (its `empty`, `error`, `skeleton`)
 * is outside the scope this helper searches and needs the plain lookup instead; and a component whose
 * own parts sit INSIDE a composed primitive is classified as that primitive's, so it stamps its own
 * `data-ui` on its own part elements — the idiom `menu/`, `drawer/` and `dialog/` already ship.
 * @param scope - the element defining the search scope.
 * @param name - the data-part name to find.
 * @param owner - the data-ui owner name.
 * @returns the matching element or null.
 */
export function ownPart(scope: HTMLElement, name: string, owner: string): HTMLElement | null {
  const found = [...scope.querySelectorAll<HTMLElement>(`[data-part="${name}"]`)]
    .find((el) => el.closest('[data-ui]')?.getAttribute('data-ui') === owner);
  return found ?? null;
}
