/** Button primitive with variants, sizes, loading state, and bare mode. */
import { Children, cloneElement, forwardRef, isValidElement, useState, type ButtonHTMLAttributes, type ReactElement, type ReactNode } from 'react';
import { translatorFor } from '../messages';
import type { Slot } from '../types';

/** The state a frame carries, one at a time: loading wins over disabled, which wins over pressed. */
export type ButtonVariant =
  | 'primary'
  | 'secondary'
  | 'outline'
  | 'ghost'
  | 'danger'
  | 'error-fill'
  | 'error-outline'
  | 'tertiary'
  | 'link';

/** `onClick` is allowed and chained after `onActivate`: a consumer that must see the event — a Radix
 *  `asChild` trigger, a `preventDefault()` — passes it here and this primitive delivers it. */
export interface ButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  variant?: ButtonVariant;
  size?: string;
  loading?: boolean;
  disabled?: boolean;
  block?: boolean;
  /** `bare` yields the DOM to the caller: no `indicator` slot, no `label` wrapper, no variant or size
   *  frame — the caller's own `data-part` and `className` are the whole control. A composite whose
   *  declared part must keep ITS layout (a flex row, a multi-line clamp, a cell) adopts the behaviour
   *  this way; without it the wrapper collapses those children into one non-flex span. */
  bare?: boolean;
  /** Leading decorative icon slot; stays visible in loading and disabled frames beside the label. */
  leadingIcon?: Slot;
  /** Trailing decorative icon slot, after the label. */
  trailingIcon?: Slot;
  onActivate?: () => void;
  children?: ReactNode;
}

/**
 * Detect whether a child node is an icon element.
 *
 * @param node - Child node to inspect.
 * @returns True when the node is an icon element.
 */
const isIconElement = (node: ReactNode): node is ReactElement =>
  isValidElement(node) &&
  (node.type === 'svg' ||
    // Glyphs use data-icon on any node, data-part="icon" on components only.
    (node.props != null &&
      ('data-icon' in (node.props as Record<string, unknown>) ||
        (typeof node.type !== 'string' && (node.props as Record<string, unknown>)['data-part'] === 'icon'))));

/**
 * The icon parts are the children that ARE glyphs; everything else is the label.
 *
 * @param children - Button children.
 * @returns Split icon and label nodes.
 */
function splitChildren(children: ReactNode): { icons: ReactElement[]; trailing: ReactElement[]; label: ReactNode[] } {
  const icons: ReactElement[] = [];
  const trailing: ReactElement[] = [];
  const label: ReactNode[] = [];
  let seenContent = false;
  Children.forEach(children, (child) => {
    if (isIconElement(child)) {
      if (seenContent) trailing.push(child);
      else icons.push(child);
    } else {
      if (child !== null && child !== undefined && child !== false) seenContent = true;
      label.push(child);
    }
  });
  return { icons, trailing, label };
}

// One scale: variants share slot names; `none` is the smallest inset, never 0.
const VARIANT: Record<ButtonVariant, string> = {
  primary:
    'bg-surface-brand text-text-on-brand border-[length:var(--border-width-hairline)] border-transparent hover:bg-brand-600 hover:border-brand-600',
  secondary:
    'bg-surface-raised text-text-body border-[length:var(--border-width-hairline)] border-border-default hover:bg-surface-hover',
  outline:
    'bg-transparent text-text-body border-[length:var(--border-width-hairline)] border-border-default hover:bg-surface-hover',
  ghost:
    'bg-transparent text-text-body border-[length:var(--border-width-hairline)] border-transparent hover:bg-surface-hover',
  danger:
    'bg-transparent text-error border-[length:var(--border-width-hairline)] border-[color:color-mix(in_srgb,var(--color-error)_45%,transparent)] hover:bg-[color:color-mix(in_srgb,var(--color-error)_14%,transparent)]',
  'error-fill':
    'bg-error text-text-inverse border-[length:var(--border-width-hairline)] border-transparent hover:brightness-110',
  'error-outline':
    'bg-transparent text-error border-[length:var(--border-width-hairline)] border-[color:color-mix(in_srgb,var(--color-error)_45%,transparent)] hover:bg-[color:color-mix(in_srgb,var(--color-error)_14%,transparent)]',
  tertiary:
    'bg-surface-hover text-text-body border-[length:var(--border-width-hairline)] border-transparent hover:bg-surface-pressed',
  link:
    'bg-transparent text-text-link border-[length:var(--border-width-hairline)] border-transparent underline underline-offset-2 hover:no-underline',
};

// sm stops at the 44px floor on mobile; heights read tokens, never literals.
const SIZE: Record<string, string> = {
  sm: 'min-h-[var(--component-button-height-sm)] px-3 text-caption gap-2',
  base: 'min-h-[var(--component-button-height-md)] px-4 text-body gap-2',
  md: 'min-h-[var(--component-button-height-md)] px-4 text-body gap-2',
  lg: 'min-h-[var(--component-button-height-lg)] px-6 text-body gap-3',
  xl: 'min-h-[calc(var(--component-button-height-lg)_+_var(--space-2))] px-8 text-body gap-3',
};

const ROOT =
  'group relative isolate inline-flex select-none items-center justify-center whitespace-nowrap rounded-[var(--component-button-radius)]! font-medium ' +
  'transition-[transform,box-shadow,background-color,filter] duration-fast ease-standard ' +
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring focus-visible:ring-offset-[length:var(--focus-ring-offset)] ' +
  'cursor-pointer focus-visible:ring-offset-surface-default disabled:cursor-not-allowed aria-disabled:cursor-not-allowed ' +
  'disabled:opacity-[var(--opacity-disabled)] aria-disabled:opacity-[var(--opacity-disabled)] disabled:shadow-none ' +
  'motion-safe:active:scale-[var(--motion-press-scale)]';

// bare keeps semantics only; caller's class and data-part shape the look.
const BARE =
  'group select-none cursor-pointer focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring focus-visible:ring-offset-[length:var(--focus-ring-offset)] ' +
  'focus-visible:ring-offset-surface-default disabled:cursor-not-allowed aria-disabled:cursor-not-allowed ' +
  'disabled:opacity-[var(--opacity-disabled)] aria-disabled:opacity-[var(--opacity-disabled)] disabled:shadow-none';

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'primary', size = 'md', loading = false, disabled = false, block = false, bare = false, leadingIcon, trailingIcon, onActivate, children, className, ...rest },
  ref,
) {
  // Caller's data-part wins over the default root.
  const declared = (rest as { 'data-part'?: string })['data-part'];
  // Caller's data-state also wins over the default state.
  const declaredState = (rest as { 'data-state'?: string })['data-state'];
  // Caller's data-ui wins; `button` stays the default, not a claim on the node.
  const declaredUi = (rest as { 'data-ui'?: string })['data-ui'];
  const isDisabled = disabled || loading;
  const [pressed, setPressed] = useState(false);
  const state = loading ? 'loading' : disabled ? 'disabled' : pressed ? 'active' : undefined;
  const { icons, trailing, label } = splitChildren(children);
  const t = translatorFor('button');

  const release = () => setPressed(false);
  // Icon slots are decoration: the label remains the button's accessible name.
  const slotContent = (node: Slot) =>
    isValidElement(node)
      ? cloneElement(node as ReactElement<Record<string, unknown>>, { 'aria-hidden': true, focusable: false })
      : node;
  const iconSlot = (part: 'leading-icon' | 'trailing-icon', node: Slot) =>
    node != null ? (
      <span
        data-part={part}
        aria-hidden="true"
        className="inline-flex size-[var(--icon-size-sm)] shrink-0 items-center justify-center [&>svg]:size-full"
      >
        {slotContent(node)}
      </span>
    ) : (
      <span data-part={part} hidden aria-hidden="true" className="hidden" />
    );
  const rootClassName = bare
    ? [BARE, className].filter(Boolean).join(' ')
    : [ROOT, VARIANT[variant] ?? VARIANT.primary, SIZE[size] ?? SIZE.md, block ? 'flex w-full' : '', className]
        .filter(Boolean)
        .join(' ');

  return (
    <button
      {...rest}
      ref={ref}
      type={rest.type ?? 'button'}
      className={rootClassName}
      data-ui={declaredUi ?? 'button'}
      data-part={declared ?? 'root'}
      data-state={declaredState ?? state}
      disabled={isDisabled}
      aria-busy={loading || undefined}
      // Caller handlers still run after onActivate; never drop a supplied handler.
      onClick={(event) => {
        onActivate?.();
        rest.onClick?.(event);
      }}
      onPointerDown={(event) => {
        if (!isDisabled) setPressed(true);
        rest.onPointerDown?.(event);
      }}
      onPointerUp={(event) => {
        release();
        rest.onPointerUp?.(event);
      }}
      onPointerLeave={(event) => {
        release();
        rest.onPointerLeave?.(event);
      }}
      onPointerCancel={(event) => {
        release();
        rest.onPointerCancel?.(event);
      }}
      onBlur={(event) => {
        release();
        rest.onBlur?.(event);
      }}
    >
      {bare ? (
        children
      ) : (
        <>
          {/* Indicator slot stays in frame at rest, sized to icon while busy. */}
          <span className="ds-sp-in inline-flex items-center gap-2" data-part="indicator" hidden={!loading}>
            <span
              aria-hidden="true"
              className="size-[var(--icon-size-sm)] shrink-0 ds-spin rounded-full border-[length:var(--border-width-thin)] border-current border-t-transparent"
            />
            {loading && <span className="sr-only">{t('loading')}</span>}
          </span>
          {iconSlot('leading-icon', leadingIcon)}
          {(!loading || variant === 'error-fill') &&
            icons.map((icon, i) => (
              <span className="inline-flex size-[var(--icon-size-sm)] shrink-0 items-center justify-center [&>svg]:size-full motion-safe:transition-transform motion-safe:duration-fast motion-safe:ease-standard " data-part="icon" key={i}>
                {cloneElement(icon as ReactElement<Record<string, unknown>>, { 'aria-hidden': true, focusable: false })}
              </span>
            ))}
          {/* Label stays one full line; no truncate, ellipsis means giving way. */}
          <span className="inline-flex min-w-0 items-center gap-2 whitespace-nowrap" data-part="label">
            {label}
          </span>
          {(!loading || variant === 'error-fill') &&
            trailing.map((icon, i) => (
              <span className="inline-flex size-[var(--icon-size-sm)] shrink-0 items-center justify-center [&>svg]:size-full" data-part="icon" key={`t-${i}`}>
                {cloneElement(icon as ReactElement<Record<string, unknown>>, { 'aria-hidden': true, focusable: false })}
              </span>
            ))}
          {iconSlot('trailing-icon', trailingIcon)}
        </>
      )}
    </button>
  );
});
