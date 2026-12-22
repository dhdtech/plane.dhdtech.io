/** Horizontal divider with optional inline label, variant and inset. */
import { forwardRef, useId, type HTMLAttributes } from 'react';
import './Divider.css';

export type DividerVariant = 'default' | 'subtle';
export type DividerOrientation = 'horizontal' | 'vertical';
export type DividerInset = 'none' | 'start' | 'end' | 'both';

export interface DividerProps extends Omit<HTMLAttributes<HTMLHRElement>, 'children'> {
  variant?: DividerVariant;
  /** The word on the rule. Also the separator's accessible name (the root's `aria-labelledby` to this part). */
  label?: string | null;
  inset?: DividerInset;
  /** horizontal (default) or vertical separator between columns. */
  orientation?: DividerOrientation;
}

// Rule via the root pseudo-element lets the label split it; hr is static.
const ROOT = 'relative block w-full h-[var(--size-6)] border-0 bg-none';

// 1px rule lands on a whole pixel: top-1/2 of the 24px root, not translate-y-1/2.
const RULE =
  "before:content-[''] before:absolute before:top-1/2 before:h-0 " +
  // The `length:` type hint is required: a bare var reads as a COLOUR.
  'before:border-t-[length:var(--divider-rule-width)] before:border-border-default';

const VARIANT: Record<DividerVariant, string> = {
  default: 'before:border-solid',
  // subtle is DASHED, never fainter: the 3:1 border.default pair must hold.
  subtle: 'before:border-dashed',
};

const INSET: Record<DividerInset, string> = {
  none: 'before:inset-x-0',
  start: 'before:end-0 before:start-5',
  end: 'before:start-0 before:end-5',
  both: 'before:inset-x-5',
};

// One-line ellipsis label; aria-labelledby reads its text; margins centre it.
const LABEL = [
  'block w-fit mx-auto truncate px-3 bg-[var(--divider-label-bg,var(--color-surface-default))] text-text-muted text-xs leading-normal',
  '[--divider-label-h:calc(var(--font-size-xs)*var(--line-height-normal))]',
  'max-w-[calc(100%_-_var(--space-6))]',
  'mt-[calc(-0.5_*_(var(--size-6)_+_var(--divider-label-h)))]',
  'mb-[calc(0.5_*_(var(--size-6)_-_var(--divider-label-h)))]',
  // Static: no entrance, no hover lift -- the separator declares no motion.
].join(' ');

export const Divider = forwardRef<HTMLHRElement, DividerProps>(function Divider(
  { variant = 'default', label = null, inset = 'none', orientation = 'horizontal', className, ...rest },
  ref,
) {
  // Caller's data-part wins over this component's default root.
  const declared = (rest as { 'data-part'?: string })['data-part'];
  const shown = typeof label === 'string' && label.length > 0;
  const labelId = useId();

  if (orientation === 'vertical') {
    return (
      <span className="relative inline-flex h-full min-h-[var(--size-6)] items-stretch self-stretch" data-orientation="vertical">
        <hr
          {...rest}
          ref={ref}
          role="separator"
          aria-orientation="vertical"
          aria-label={rest['aria-label'] ?? undefined}
          aria-labelledby={rest['aria-labelledby'] ?? undefined}
          data-ui="divider"
          data-part={declared ?? 'root'}
          data-orientation="vertical"
          className={[
            'mx-2 block h-full min-h-[var(--size-6)] w-0 self-stretch border-0 border-s-[length:var(--divider-rule-width)] border-border-default',
            variant === 'subtle' ? 'border-dashed' : 'border-solid',
            className,
          ].filter(Boolean).join(' ')}
        />
      </span>
    );
  }

  return (
    // One in-flow box: parent gap spaces the divider only, not rule and label.
    <span className="relative block w-full">
      <hr
        {...rest}
        ref={ref}
        role="separator"
        aria-orientation={rest['aria-orientation'] ?? 'horizontal'}
        // label prop names separator via aria-labelledby; a caller's own name wins.
        aria-label={rest['aria-label'] ?? undefined}
        aria-labelledby={rest['aria-labelledby'] ?? (rest['aria-label'] ? undefined : shown ? labelId : undefined)}
        data-ui="divider"
        data-part={declared ?? 'root'}
        className={[ROOT, RULE, VARIANT[variant] ?? VARIANT.default, INSET[inset] ?? INSET.none, className]
          .filter(Boolean)
          .join(' ')}
      />
      {/* Every part is in every frame; an empty label is hidden from all trees. */}
      <span
        data-ui="divider"
        id={labelId}
        data-part="label"
        hidden={!shown}
        title={shown ? (label as string) : undefined}
        aria-hidden="true"
        className={[LABEL, shown ? '' : 'hidden'].filter(Boolean).join(' ')}
      >
        {label}
      </span>
    </span>
  );
});
