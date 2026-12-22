/** Shared 2-D grid cursor focus movement helpers. */
// Grid cursor: shared 2-D focus move for analytical grids; no wrap, clamped to bounds.
export interface Pos { row: number; col: number }
/**
 * Move a grid cursor by a delta while clamping to the grid bounds.
 * @param pos - Current cursor position.
 * @param by - Row and column delta to apply.
 * @param size - Grid row and column counts.
 * @returns Clamped cursor position.
 */
export function gridMove(pos: Pos, by: Pos, size: { rows: number; cols: number }): Pos {
  return { row: Math.min(size.rows - 1, Math.max(0, pos.row + by.row)), col: Math.min(size.cols - 1, Math.max(0, pos.col + by.col)) };
}
