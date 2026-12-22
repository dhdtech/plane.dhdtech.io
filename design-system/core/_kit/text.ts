/**
 * Text-rule contract: `whole` is one line, `single` keeps an ellipsis and title,
 * `wrap` breaks between words, and `clamp:N` truncates after N lines.
 */
import type { CSSProperties } from 'react';
import type { ColumnText } from '../paginated-table/core';

export interface TextRule { className: string; title?: string; style?: CSSProperties }

/**
 * Resolve a column text rule into its class name and title/style overrides.
 *
 * @param rule - The column text rule.
 * @param value - The full cell value.
 * @returns The class name plus optional title and inline style.
 */
export function textRule(rule: ColumnText | undefined, value: string): TextRule {
  if (rule === 'whole') return { className: 'whitespace-nowrap' };
  if (rule === 'wrap') return { className: 'break-words' };
  const clamp = typeof rule === 'string' && rule.startsWith('clamp:') ? Number.parseInt(rule.slice(6), 10) : NaN;
  if (Number.isFinite(clamp)) {
    return {
      className: 'overflow-hidden',
      title: value,
      style: { display: '-webkit-box', WebkitLineClamp: clamp, WebkitBoxOrient: 'vertical', overflow: 'hidden' },
    };
  }
  return { className: 'block max-w-full truncate', title: value };
}
