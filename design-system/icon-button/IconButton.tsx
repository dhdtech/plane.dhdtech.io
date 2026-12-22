/** Icon-only button with sizes, tones, loading state and a portaled tooltip. */
import { cloneElement, forwardRef, isValidElement, useCallback, useLayoutEffect, useRef, useState, type ButtonHTMLAttributes, type ReactElement, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { translatorFor } from '../messages';
import { Icon } from '../icon/Icon';

export type IconButtonSize = 'sm' | 'md' | 'lg' | 'xl';
export type IconButtonStyle = 'solid' | 'ghost' | 'outline';
export type IconButtonTone = 'default' | 'danger' | 'warning' | 'success';
/** Named appearance variants: the primary family plus error, secondary, tertiary and ghost. */
export type IconButtonVariant = 'primary' | 'error-fill' | 'error-outline' | 'secondary' | 'tertiary' | 'ghost';

/** `onClick` is allowed and chained after `onActivate`: an icon-only control that must see the event —
 *  a `stopPropagation()` that keeps a press inside a row, a Radix `asChild` trigger — passes it here. */
export interface IconButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'style' | 'children'> {
  size?: IconButtonSize;
  style?: IconButtonStyle;
  tone?: IconButtonTone;
  /** Named variant; when set it wins over style/tone. */
  variant?: IconButtonVariant;
  /** Exact glyph box in pixels (20, 24, 28 or 32); the hit area keeps its 44px floor. */
  iconSize?: number | null;
  /** Registry glyph name rendered inside the icon slot; children remain supported. */
  icon?: string | null;
  loading?: boolean;
  disabled?: boolean;
  /** The accessible name. Mandatory: an icon-only control has no visible text to name it (§3). */
  label: string;
  /** Where the tooltip anchors: below the control, or beside it at its inline-start edge, vertically centred. */
  tooltipPlacement?: 'bottom' | 'start';
  onActivate?: () => void;
  children?: ReactNode;
}

// Every rung keeps the 44px touch floor; the icon box steps 20/24/28/32 px.
const HIT = 'min-h-[var(--component-field-height)] min-w-[var(--component-field-height)] p-[var(--space-2)]';
const SIZE: Record<IconButtonSize, string> = {
  sm: HIT,
  md: HIT,
  lg: HIT,
  xl: HIT,
};

// Each named size maps to one exact icon box; the slot never grows with its glyph.
const SLOT: Record<IconButtonSize, string> = {
  sm: 'size-[20px]',
  md: 'size-[24px]',
  lg: 'size-[28px]',
  xl: 'size-[32px]',
};
const SLOT_PX: Record<IconButtonSize, number> = { sm: 20, md: 24, lg: 28, xl: 32 };
// Legacy default (no size supplied) keeps the 20px icon-size-md token for parity with shipped frames.
const LEGACY_SLOT = 'size-[var(--icon-size-md)]';

const VARIANT: Record<IconButtonVariant, string> = {
  primary:
    'bg-surface-brand text-text-on-brand border-[length:var(--border-width-hairline)] border-transparent shadow-sm hover:brightness-110',
  'error-fill':
    'bg-error text-text-inverse border-[length:var(--border-width-hairline)] border-transparent shadow-sm hover:brightness-110',
  'error-outline':
    'bg-transparent text-error border-[length:var(--border-width-hairline)] border-[color:color-mix(in_srgb,var(--color-error)_45%,transparent)] hover:bg-[color:color-mix(in_srgb,var(--color-error)_14%,transparent)]',
  secondary:
    'bg-surface-raised text-text-body border-[length:var(--border-width-hairline)] border-border-default hover:bg-surface-hover',
  tertiary:
    'bg-surface-hover text-text-body border-[length:var(--border-width-hairline)] border-transparent hover:bg-surface-pressed',
  ghost:
    'border-[length:var(--border-width-hairline)] border-transparent bg-transparent hover:bg-surface-hover',
};

const STYLE: Record<IconButtonStyle, string> = {
  solid: 'border-[length:var(--border-width-hairline)] border-transparent shadow-sm hover:brightness-110',
  ghost: 'border-[length:var(--border-width-hairline)] border-transparent bg-transparent hover:bg-surface-hover',
  outline: 'border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised hover:bg-surface-hover',
};

// Tone is one token per column: solid changes surface, ghost/outline ink.
const SOLID_TONE: Record<IconButtonTone, string> = {
  default: 'bg-surface-brand text-text-on-brand',
  danger: 'bg-error text-text-on-brand',
  warning: 'bg-warning text-text-on-brand',
  success: 'bg-success text-text-on-brand',
};

const INK_TONE: Record<IconButtonTone, string> = {
  default: 'text-text-body',
  danger: 'text-error',
  warning: 'text-warning',
  success: 'text-success',
};

// No isolate: a stacking context would confine the tooltip z-index under the table.
const ROOT =
  'relative inline-flex select-none items-center justify-center rounded-[var(--component-button-radius)]! ' +
  'transition-[transform,background-color,box-shadow,filter] duration-fast ease-standard ' +
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring focus-visible:ring-offset-[length:var(--focus-ring-offset)] ' +
  'focus-visible:ring-offset-surface-default cursor-pointer disabled:cursor-not-allowed aria-disabled:cursor-not-allowed ' +
  'data-[state~=disabled]:opacity-[var(--opacity-disabled)] ' +
  'motion-safe:active:scale-[var(--motion-press-scale)]';

const TOOLTIP_BASE =
  'pointer-events-none z-[var(--layer-popover)] ds-list-enter whitespace-normal break-words ' +
  'w-max max-w-[var(--component-tooltip-width-max)] rounded-md bg-[var(--component-tooltip-bg)] px-2 py-1 ' +
  'text-caption text-[var(--component-tooltip-fg)] shadow-md';
const TOOLTIP_PLACEMENT: Record<'bottom' | 'start', string> = {
  bottom: 'start-1/2 top-full mt-2 -translate-x-1/2',
  start: 'end-full top-1/2 me-[var(--component-tooltip-offset)] -translate-y-1/2',
};

type TooltipPosition = { left: number; top: number; translate: string };

/**
 * Read a CSS pixel property, falling back when unset.
 *
 * @param styles - The computed style source.
 * @param name - The CSS property name.
 * @param fallback - The value when unset.
 * @returns The parsed pixel value.
 */
const readPx = (styles: CSSStyleDeclaration, name: string, fallback: number): number => {
  const value = parseFloat(styles.getPropertyValue(name));
  return Number.isFinite(value) ? value : fallback;
};

const LONG_PRESS_MS = 500;

/**
 * Hide an icon from assistive technology and focus.
 *
 * @param node - The icon node.
 * @returns The decorated node.
 */
const asIcon = (node: ReactNode): ReactNode =>
  isValidElement(node)
    ? cloneElement(node as ReactElement<Record<string, unknown>>, { 'aria-hidden': true, focusable: false })
    : node;

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  { size, style = 'solid', tone = 'default', variant, iconSize, icon, loading = false, disabled = false, label, tooltipPlacement = 'bottom', onActivate, children, className, ...rest },
  ref,
) {
  // Caller's data-part and data-state win over this component's defaults.
  const declared = rest as { 'data-part'?: string; 'data-state'?: string; 'data-ui'?: string };
  const isDisabled = disabled || loading;
  const [pressed, setPressed] = useState(false);
  // Tooltip is decoration; the root's aria-label names the control.
  const [tooltip, setTooltip] = useState(false);
  const [position, setPosition] = useState<TooltipPosition | null>(null);
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const press = useRef<ReturnType<typeof setTimeout> | null>(null);
  const state = [loading ? 'loading' : '', disabled ? 'disabled' : '', pressed ? 'active' : ''].filter(Boolean).join(' ') || undefined;
  const t = translatorFor('icon-button');
  const slot = size ? (SLOT[size] ?? SLOT.md) : iconSize != null ? '' : LEGACY_SLOT;
  const resolvedPx = iconSize != null && Number.isFinite(iconSize) ? iconSize : size ? SLOT_PX[size] ?? 20 : undefined;
  const slotStyle = resolvedPx != undefined ? { width: resolvedPx, height: resolvedPx } : undefined;

  const setButtonRef = useCallback(
    (node: HTMLButtonElement | null) => {
      buttonRef.current = node;
      if (typeof ref === 'function') ref(node);
      else if (ref) (ref as { current: HTMLButtonElement | null }).current = node;
    },
    [ref],
  );

  // Tooltip is portaled to body: inline it was clipped in dialogs and collapsed.
  const placeTooltip = useCallback((): TooltipPosition | null => {
    const el = buttonRef.current;
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    const rootStyle = getComputedStyle(document.documentElement);
    if (tooltipPlacement === 'start') {
      const offset = readPx(rootStyle, '--component-tooltip-offset', 8);
      const rtl = getComputedStyle(el).direction === 'rtl';
      return {
        left: rtl ? rect.right + offset : rect.left - offset,
        top: rect.top + rect.height / 2,
        translate: rtl ? '0 -50%' : '-100% -50%',
      };
    }
    const rem = parseFloat(rootStyle.fontSize) || 16;
    return { left: rect.left + rect.width / 2, top: rect.bottom + 0.5 * rem, translate: '-50% 0' };
  }, [tooltipPlacement]);

  useLayoutEffect(() => {
    if (!tooltip) {
      setPosition(null);
      return;
    }
    const update = () => setPosition(placeTooltip());
    update();
    window.addEventListener('scroll', update, true);
    window.addEventListener('resize', update);
    return () => {
      window.removeEventListener('scroll', update, true);
      window.removeEventListener('resize', update);
    };
  }, [tooltip, placeTooltip]);

  const clearPress = () => {
    if (press.current !== null) {
      clearTimeout(press.current);
      press.current = null;
    }
  };
  const release = () => {
    clearPress();
    setPressed(false);
  };

  const appearance = variant
    ? VARIANT[variant] ?? VARIANT.primary
    : [STYLE[style] ?? STYLE.solid, style === 'solid' ? SOLID_TONE[tone] ?? SOLID_TONE.default : INK_TONE[tone] ?? INK_TONE.default].join(' ');
  const rootClassName = [
    ROOT,
    appearance,
    SIZE[size ?? 'md'] ?? SIZE.md,
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    // Tooltip is a sibling: button styles create stacking contexts that bury it.
    <span className="relative inline-flex">
    <button
      {...rest}
      ref={setButtonRef}
      type={rest.type ?? 'button'}
      className={rootClassName}
      data-ui={declared['data-ui'] ?? 'icon-button'}
      data-part={declared['data-part'] ?? 'root'}
      data-variant={variant}
      data-size={size}
      data-icon-size={iconSize ?? undefined}
      data-state={declared['data-state'] ?? state}
      disabled={disabled}
      aria-disabled={isDisabled || undefined}
      aria-busy={loading || undefined}
      aria-label={label}
      // Caller's onClick still runs after onActivate, never dropped.
      onClick={(event) => {
        if (isDisabled) return;
        onActivate?.();
        rest.onClick?.(event);
      }}
      onPointerEnter={(e) => {
        if (e.pointerType === 'mouse') setTooltip(true);
      }}
      onPointerLeave={(e) => {
        if (e.pointerType === 'mouse') setTooltip(false);
        clearPress();
      }}
      // Only :focus-visible opens the tooltip; programmatic focus does not.
      onFocus={(event) => {
        let visible = true;
        try {
          visible = event.currentTarget.matches(':focus-visible');
        } catch {
          visible = true;
        }
        if (visible) setTooltip(true);
      }}
      onBlur={() => {
        setTooltip(false);
        release();
      }}
      onPointerDown={(e) => {
        if (isDisabled) return;
        setPressed(true);
        // Long press reveals tooltip on touch; the activating tap never does.
        if (e.pointerType !== 'mouse') {
          clearPress();
          press.current = setTimeout(() => setTooltip(true), LONG_PRESS_MS);
        }
      }}
      onPointerUp={() => {
        release();
        setTooltip(false);
      }}
      onPointerCancel={release}
    >
      {/* Indicator slot is always present; its loading text is hidden at rest. */}
      <span className={`inline-flex shrink-0 items-center justify-center ${slot}`} style={slotStyle} data-part="indicator" hidden={!loading}>
        <span aria-hidden="true" className="size-full ds-spin rounded-full border-[length:var(--border-width-thin)] border-current border-t-transparent" />
        {loading && <span className="sr-only" role="status" aria-live="polite">{t('loading')}</span>}
      </span>
      {!loading &&
        (icon
          ? (
            <span className={`inline-flex shrink-0 items-center justify-center [&>svg]:size-full ${slot}`} style={slotStyle} data-part="icon" data-icon-size={resolvedPx} data-icon-name={icon}>
              <Icon name={icon} size="md" className="size-full" data-part="icon" aria-hidden="true" focusable="false" />
            </span>
          )
          : (Array.isArray(children) ? children : [children]).map((child, i) =>
              child === null || child === undefined || child === false ? null : (
                <span key={i} className={`inline-flex shrink-0 items-center justify-center [&>svg]:size-full ${slot}`} style={slotStyle} data-part="icon" data-icon-size={resolvedPx}>
                  {asIcon(child)}
                </span>
              ),
            ))}
    </button>
      {/* Tooltip slot is always present; painted copy stays out of textContent. */}
      <span
        data-part="tooltip"
        data-tooltip={label}
        role="tooltip"
        aria-label={label}
        hidden
        className={`${TOOLTIP_BASE} absolute ${TOOLTIP_PLACEMENT[tooltipPlacement] ?? TOOLTIP_PLACEMENT.bottom}`}
      />
      {tooltip && position
        ? createPortal(
            <span
              data-part="tooltip"
              data-tooltip={label}
              role="tooltip"
              aria-label={label}
              className={`${TOOLTIP_BASE} fixed`}
              style={{ left: position.left, top: position.top, translate: position.translate }}
            />,
            document.body,
          )
        : null}
    </span>
  );
});
