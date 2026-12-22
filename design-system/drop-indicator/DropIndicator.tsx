/** DropIndicator: line or edge marker showing a drag target position. */
import { forwardRef, type HTMLAttributes } from 'react';
import { translatorFor } from '../messages';

export type DropPosition = 'before' | 'after' | 'inside';
export type DropOrientation = 'horizontal' | 'vertical';

export interface DropIndicatorProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  position?: DropPosition;
  orientation?: DropOrientation;
  label?: string | null;
}

const ROOT = 'pointer-events-none flex w-full items-center justify-center';

const LINE: Record<DropOrientation, string> = {
  horizontal: 'block h-[length:var(--border-width-thick,2px)] w-full rounded-full bg-surface-brand',
  vertical: 'block h-full min-h-[var(--size-6)] w-[length:var(--border-width-thick,2px)] rounded-full bg-surface-brand',
};

const INSIDE = 'block h-full min-h-[var(--size-6)] w-full rounded-[var(--radius-md)] border-[length:var(--border-width-thick,2px)] border-surface-brand bg-transparent';

export const DropIndicator = forwardRef<HTMLDivElement, DropIndicatorProps>(function DropIndicator(
  { position = 'before', orientation = 'horizontal', label, className, ...rest },
  ref,
) {
  const t = translatorFor('drop-indicator');
  const declared = rest as { 'data-part'?: string };
  const key = position === 'before' ? 'dropBefore' : position === 'after' ? 'dropAfter' : 'dropInside';
  return (
    <div
      {...rest}
      ref={ref}
      role="status"
      aria-label={rest['aria-label'] ?? (label ?? t(key))}
      data-ui="drop-indicator"
      data-part={declared['data-part'] ?? 'root'}
      data-position={position}
      data-orientation={orientation}
      className={[ROOT, className].filter(Boolean).join(' ')}
    >
      <span data-part="line" aria-hidden="true" className={position === 'inside' ? INSIDE : LINE[orientation] ?? LINE.horizontal} />
    </div>
  );
});
