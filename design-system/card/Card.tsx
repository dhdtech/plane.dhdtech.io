/** Card: surface container with shadow/no-shadow, row/column direction and small/large spacing. */
import { forwardRef, type HTMLAttributes, type ReactNode } from 'react';

export type CardDirection = 'row' | 'column';
export type CardSpacing = 'small' | 'large';

export interface CardProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  /** Elevation: true paints shadow-sm, false is flat with a border only. */
  shadow?: boolean;
  direction?: CardDirection;
  spacing?: CardSpacing;
  children?: ReactNode;
}

const DIRECTION: Record<CardDirection, string> = {
  row: 'flex-row',
  column: 'flex-col',
};

const SPACING: Record<CardSpacing, string> = {
  small: 'gap-[var(--space-2)] p-[var(--space-3)]',
  large: 'gap-[var(--space-4)] p-[var(--space-5)]',
};

const ROOT =
  'flex w-full rounded-[var(--component-panel-radius,var(--radius-md))] border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised';

export const Card = forwardRef<HTMLDivElement, CardProps>(function Card(
  { shadow = true, direction = 'column', spacing = 'small', children, className, ...rest },
  ref,
) {
  return (
    <div
      {...rest}
      ref={ref}
      role="group"
      data-ui="card"
      data-part="root"
      data-shadow={shadow ? 'shadow' : 'no-shadow'}
      data-direction={direction}
      data-spacing={spacing}
      className={[ROOT, shadow ? 'shadow-sm' : 'shadow-none', DIRECTION[direction] ?? DIRECTION.column, SPACING[spacing] ?? SPACING.small, className]
        .filter(Boolean)
        .join(' ')}
    >
      <div data-part="content" className="flex min-w-0 flex-1 flex-col gap-2">
        {children}
      </div>
    </div>
  );
});
