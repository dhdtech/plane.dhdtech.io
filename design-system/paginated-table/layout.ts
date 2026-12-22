/**
 * Pure layout helpers for PaginatedTable: desktop harmonic width allocation and mobile
 * character truncation. Not re-exported from the component module: the contract allows
 * exactly one runtime export there.
 */
import type { Column } from '../types';

/** Mobile card title clamp, in characters, before the ellipsis. */
export const MOBILE_TITLE_TRUNCATE_CHARS = 64;
/** Mobile card field/inline value clamp, in characters, before the ellipsis. */
export const MOBILE_VALUE_TRUNCATE_CHARS = 48;
/** A table cell's horizontal padding: px-3 on both sides (12 + 12). */
export const CELL_PADDING_X = 24;
/** Default minimum desktop column width in CSS px; never above the column's natural width. */
export const DEFAULT_MIN_COLUMN_WIDTH = 88;
/** Absolute minimum a column may be scaled to when even the minimums exceed the room available. */
export const ABSOLUTE_MIN_COLUMN_WIDTH = 48;

/**
 * Unicode-safe character truncation with an ellipsis: `limit` code points are kept before `…`.
 *
 * @param text - Text to truncate.
 * @param limit - Maximum code points to keep, or null/undefined for no limit.
 * @returns The original or truncated text.
 */
export function truncateChars(text: string, limit: number | null | undefined): string {
  if (limit === null || limit === undefined || !Number.isFinite(limit)) return text;
  const max = Math.max(0, Math.floor(limit));
  const chars = Array.from(text);
  if (chars.length <= max) return text;
  return `${chars.slice(0, max).join('')}…`;
}

/**
 * Apply a column's mobile truncation rule; omitted/null falls back to the DS default for the slot.
 *
 * @param column - Column definition carrying the mobile rule.
 * @param text - Cell text to clamp.
 * @param fallbackLimit - DS default limit for the slot.
 * @returns The clamped text.
 */
export function mobileClamp(column: Column, text: string, fallbackLimit: number): string {
  const rule = column.truncate?.mobile;
  if (rule === 'none') return text;
  if (typeof rule === 'number') return truncateChars(text, rule);
  return truncateChars(text, fallbackLimit);
}

export interface ColumnWidthInput {
  /** Measured single-line natural width in CSS px, including cell padding. */
  natural: number;
  /** Desktop minimum width in CSS px; omitted = DS floor. */
  min?: number | null;
  /** Desktop preferred max width in CSS px, or `'none'` to never shrink. */
  desktop?: number | 'none' | null;
  /** Whole-text column (`WHOLE_BY_TYPE` or `text: 'whole'`): fixed at natural width. */
  whole?: boolean;
}

/**
 * Harmonic desktop width allocation.
 * - Protected columns (whole text or `desktop: 'none'`) stay at natural width.
 * - Numeric `desktop` caps a column's effective natural width at `desktop + padding`.
 * - Minimum is `min` (or 88px), never above natural and never below 48px for an unprotected column.
 * - If the naturals fit, they are returned untouched (the table stretches to w-full).
 * - Otherwise columns start at their minimum and the remaining room is split proportionally to each
 *   column's `(natural - min)` deficit, so short columns keep their natural width and long columns
 *   share the deficit. When even the minimums exceed the room, they scale proportionally to fit.
 *
 * @param inputs - Column natural width constraints.
 * @param available - Horizontal room available to the table.
 * @returns The allocated width for each column.
 */
export function allocateWidths(inputs: ReadonlyArray<ColumnWidthInput>, available: number): Array<number> {
  const prepared = inputs.map((input) => {
    const desktop = input.desktop ?? null;
    const protectedColumn = Boolean(input.whole) || desktop === 'none';
    let natural = Math.max(0, Math.ceil(input.natural));
    if (!protectedColumn && typeof desktop === 'number' && Number.isFinite(desktop)) {
      natural = Math.min(natural, Math.max(0, Math.ceil(desktop + CELL_PADDING_X)));
    }
    const requestedFloor = input.min === null || input.min === undefined
      ? DEFAULT_MIN_COLUMN_WIDTH
      : Math.max(ABSOLUTE_MIN_COLUMN_WIDTH, Math.ceil(input.min));
    const min = protectedColumn ? natural : Math.min(natural, requestedFloor);
    return { natural, min };
  });

  const totalNatural = prepared.reduce((sum, column) => sum + column.natural, 0);
  if (!(available > 0) || totalNatural <= available) {
    return prepared.map((column) => column.natural);
  }

  const totalMin = prepared.reduce((sum, column) => sum + column.min, 0);
  if (totalMin >= available) {
    return prepared.map((column) => Math.floor((column.min * available) / totalMin));
  }

  const remaining = available - totalMin;
  const totalDeficit = prepared.reduce((sum, column) => sum + (column.natural - column.min), 0);
  return prepared.map((column) =>
    Math.min(column.natural, Math.floor(column.min + (remaining * (column.natural - column.min)) / totalDeficit)),
  );
}
