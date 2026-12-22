/**
 * Phone sheet geometry: every floating layer at <= breakpoint.sm becomes a sheet sized to the visual
 * viewport, lifted above the on-screen keyboard, padded by the safe area on its exposed edge (M9).
 * Two forms: a sheet on one edge ('bottom' | 'top'), capped by component.sheet.height.max; and the
 * full-screen form below the persistent header ('below-header': drawer, sidebar-menu, notifications-list),
 * whose top is component.header.height and whose bottom is the visual viewport's bottom edge.
 * Every length is in CSS px; the binding resolves the tokens (dom.ts readTokenPx) and passes them in.
 */
export interface ViewportSample { width: number; layoutHeight: number; vvHeight: number; vvOffsetTop: number }
export type SheetForm = 'bottom' | 'top' | 'below-header';
export interface SheetSize {
  /** component.header.height in px; used by 'below-header'. Unset (NaN) = 0. */
  headerPx?: number;
  /** component.sheet.height.max in px; caps 'bottom' | 'top'. Unset (NaN) = the visual viewport. */
  maxPx?: number;
}
export interface SheetGeometry {
  sheet: boolean;
  /** Fixed top offset for 'below-header'; null when the sheet sits on its edge. */
  top: number | null;
  maxHeight: number;
  keyboardInset: number;
  safeArea: string;
  edge: 'bottom' | 'top';
}

/** Returns a finite non-negative px value or null.
 *
 * @param n - Raw numeric token value.
 * @returns Clamped number, or null when unusable.
 */
const px = (n: number | undefined): number | null => (n !== undefined && Number.isFinite(n) ? Math.max(0, n) : null);

/** Returns whether a width is at or below the phone breakpoint.
 *
 * @param width - Measured viewport width in px.
 * @param breakpointSmPx - Resolved small breakpoint in px.
 * @returns True when the width falls within the phone range.
 */
export const isPhone = (width: number, breakpointSmPx: number): boolean =>
  Number.isFinite(breakpointSmPx) && width <= breakpointSmPx;

/** Computes sheet geometry for a viewport sample and sheet form.
 *
 * @param v - Visual viewport sample.
 * @param breakpointSmPx - Resolved small breakpoint in px.
 * @param form - Sheet form to compute geometry for.
 * @param size - Resolved header and max-height token values.
 * @returns The computed sheet geometry.
 */
export function sheetGeometry(v: ViewportSample, breakpointSmPx: number, form: SheetForm = 'bottom', size: SheetSize = {}): SheetGeometry {
  const edge = form === 'top' ? 'top' : 'bottom';
  const keyboardInset = Math.max(0, Math.round(v.layoutHeight - v.vvHeight - v.vvOffsetTop));
  let top: number | null = null;
  let maxHeight: number;
  if (form === 'below-header') {
    top = Math.round(px(size.headerPx) ?? 0);
    maxHeight = Math.max(0, Math.round(v.vvOffsetTop + v.vvHeight) - top);
  } else {
    const cap = px(size.maxPx);
    maxHeight = Math.max(0, Math.round(cap === null ? v.vvHeight : Math.min(v.vvHeight, cap)));
  }
  return { sheet: isPhone(v.width, breakpointSmPx), top, maxHeight, keyboardInset, safeArea: `env(safe-area-inset-${edge})`, edge };
}

/** CSS custom properties only; the styling layer places the sheet with them.
 *
 * @param g - Sheet geometry to expose as custom properties.
 * @returns Map of CSS custom property names to values.
 */
export function sheetStyle(g: SheetGeometry): Readonly<Record<string, string>> {
  const s: Record<string, string> = { '--sheet-max-h': `${g.maxHeight}px`, '--sheet-kb': `${g.keyboardInset}px`, '--sheet-safe': g.safeArea };
  if (g.top !== null) s['--sheet-top'] = `${g.top}px`;
  return s;
}
