/** Web-only label width measurement helpers for the tab selector. */

/**
 * Measure the natural single-line width of every trigger label for stripForm().
 *
 * @param triggers - Trigger elements exposing their scroll width.
 * @returns Rounded single-line width for each trigger label.
 */
export function measureLabels(triggers: readonly { scrollWidth: number }[]): number[] {
  return triggers.map((t) => Math.ceil(t.scrollWidth));
}
