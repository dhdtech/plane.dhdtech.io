/** Badge component for compact status labels, counts, and toggles. */
import { forwardRef, useState, type ElementType, type HTMLAttributes, type KeyboardEvent, type ReactNode } from 'react';
import { Check, Circle, CircleAlert, CircleDot, Info, Sparkles, TriangleAlert, X } from 'lucide-react';
import { Button } from '../button/Button';
import { translatorFor } from '../messages';

/** The pack's own component type: its props are the pack's business, not this module's. */
type Glyph = ElementType;

export type BadgeTone = 'info' | 'success' | 'warning' | 'error' | 'danger' | 'neutral' | 'brand' | 'primary';
export type BadgeVariant = 'subtle' | 'solid' | 'outlined';
export type BadgeSize = 'xs' | 'sm' | 'base' | 'lg' | 'xl';

export interface BadgeProps extends Omit<HTMLAttributes<HTMLSpanElement>, 'onChange' | 'children'> {
  tone?: BadgeTone;
  variant?: BadgeVariant;
  /** Ordered badge size scale xs < sm < base < lg < xl; unset keeps the shipped base chip. */
  size?: BadgeSize;
  /** The badge renders as a dot and no text at all; the dot's tone glyph and the accessible name carry the status. */
  dot?: boolean;
  /** The count renders as a compact round counter with no tone glyph and no label. */
  round?: boolean;
  /** Above the display maximum the short form from `messages` renders and the exact count becomes the accessible name. */
  count?: number;
  /** The close control, whose activation emits `onDelete`. */
  dismissible?: boolean;
  /** The root becomes the toggle: focusable, activated by click and by Enter/Space, emitting `onChange`. */
  selectable?: boolean;
  selected?: boolean;
  /** The whole label, in one line. It is also the badge's accessible name. */
  label?: string;
  disabled?: boolean;
  onDelete?: () => void;
  onChange?: (selected: boolean) => void;
  /** Inline action rendered inside the badge (e.g. retry on a failed status); named by `actionLabel`. */
  actionLabel?: string;
  actionIcon?: ReactNode;
  onAction?: () => void;
}

/** The tone's glyph. §14 forbids a badge whose status is colour alone, and the declared `icon` part
 *  has no prop naming a glyph — so the tone is its only available source. */
const GLYPH: Record<BadgeTone, Glyph> = {
  info: Info,
  success: Check,
  warning: TriangleAlert,
  error: CircleAlert,
  danger: CircleAlert,
  neutral: Circle,
  brand: Sparkles,
  primary: CircleDot,
};

/** `solid` fills with the tone and inks with the inverse pair the entry declares. */
const SOLID: Record<BadgeTone, string> = {
  info: 'bg-info text-text-inverse border-transparent',
  success: 'bg-success text-text-inverse border-transparent',
  warning: 'bg-warning text-text-inverse border-transparent',
  error: 'bg-error text-text-inverse border-transparent',
  danger: 'bg-error text-text-inverse border-transparent',
  neutral: 'bg-surface-inverse text-text-inverse border-transparent',
  brand: 'bg-brand-500 text-text-inverse border-transparent',
  primary: 'bg-surface-brand text-text-on-brand border-transparent',
};

/** `subtle` inks with the TONE over a tinted surface and border, matching the Obsidian status pills. The
 *  tint is mixed from the tone token, so every tone clears 4.5:1 on its own surface in both themes. */
const SUBTLE: Record<BadgeTone, string> = {
  info: 'text-info border-[color:color-mix(in_srgb,var(--color-info)_40%,transparent)] bg-[var(--component-badge-bg)]',
  success: 'text-success border-[color:color-mix(in_srgb,var(--color-success)_40%,transparent)] bg-[var(--component-badge-bg)]',
  warning: 'text-warning border-[color:color-mix(in_srgb,var(--color-warning)_40%,transparent)] bg-[var(--component-badge-bg)]',
  error: 'text-error border-[color:color-mix(in_srgb,var(--color-error)_40%,transparent)] bg-[var(--component-badge-bg)]',
  danger: 'text-error border-[color:color-mix(in_srgb,var(--color-error)_40%,transparent)] bg-[var(--component-badge-bg)]',
  neutral: 'text-[var(--component-badge-fg)] border-border-strong bg-[var(--component-badge-bg)]',
  brand: 'text-brand-600 border-[color:color-mix(in_srgb,var(--color-brand-500)_40%,transparent)] bg-[var(--component-badge-bg)]',
  primary: 'text-text-link border-[color:color-mix(in_srgb,var(--color-brand-500)_40%,transparent)] bg-[var(--component-badge-bg)]',
};

/** `outlined` keeps the surface transparent and outlines it in the tone's ink. */
const OUTLINED: Record<BadgeTone, string> = {
  info: 'bg-transparent text-info border-info',
  success: 'bg-transparent text-success border-success',
  warning: 'bg-transparent text-warning border-warning',
  error: 'bg-transparent text-error border-error',
  danger: 'bg-transparent text-error border-error',
  neutral: 'bg-transparent text-[var(--component-badge-fg)] border-border-strong',
  brand: 'bg-transparent text-brand-600 border-brand-500',
  primary: 'bg-transparent text-text-link border-surface-brand',
};

/** Ordered badge size scale; `base` is the shipped 18px chip. */
const SIZE: Record<BadgeSize, string> = {
  xs: 'min-h-4 gap-0.5 px-1 text-[10px]',
  sm: 'min-h-[var(--component-badge-size)] gap-1 px-1.5 text-caption',
  base: 'min-h-[var(--component-badge-size)] gap-1 px-1.5',
  lg: 'min-h-6 gap-1.5 px-2 text-body',
  xl: 'min-h-7 gap-1.5 px-2.5 text-body',
};

/** The dot's fill is a background role in every tone — never a foreground/text token applied as a
 *  fill. `solid` uses the inverse instead, so the dot never paints the fill its own root carries. */
const DOT_FILL: Record<BadgeTone, string> = {
  info: 'bg-info',
  success: 'bg-success',
  warning: 'bg-warning',
  error: 'bg-error',
  danger: 'bg-error',
  neutral: 'bg-surface-inverse',
  brand: 'bg-brand-500',
  primary: 'bg-surface-brand',
};

/** Above this the count renders `99+`; the exact number stays in the accessible name. */
const COUNT_MAX = 99;

// Badges are compact chips: 18px floor, never the 44px target, with max-w.
const ROOT = [
  'group relative inline-flex min-h-[var(--component-badge-size)] min-w-[var(--component-badge-size)] max-w-full select-none items-center justify-center',
  'gap-1 border-[length:var(--border-width-hairline)] rounded-[var(--component-badge-radius)] text-badge font-mono font-semibold uppercase leading-none tracking-[0.05em] align-middle',
  'motion-safe:transition-[background-color,color,box-shadow,transform,scale,translate] motion-safe:duration-fast motion-safe:ease-standard',
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring focus-visible:ring-offset-[length:var(--focus-ring-offset)]',
  'focus-visible:ring-offset-surface-default',
].join(' ');

const ICON = 'shrink-0 w-[var(--icon-size-sm)] h-[var(--icon-size-sm)]';
const ACTION_ICON = 'shrink-0 w-3 h-3';
const COUNT = 'shrink-0 whitespace-nowrap tabular-nums';
const DOT_BOX = 'shrink-0 w-[var(--icon-size-sm)] h-[var(--icon-size-sm)] items-center justify-center rounded-full';
const LABEL = 'whitespace-nowrap';

// Phones get a 44px transparent hit area around the compact chip's visual.
const HIT_AREA =
  "max-md:after:content-[''] max-md:after:absolute max-md:after:left-1/2 max-md:after:top-1/2 max-md:after:size-[var(--component-field-height)] max-md:after:-translate-x-1/2 max-md:after:-translate-y-1/2";
const HIT_SPACE = 'max-md:m-[calc((var(--component-field-height)-var(--icon-size-sm))/2)]';

// Close is a 16px control on an 18px chip; -me-1 puts its glyph on the padding.
const CLOSE = [
  `relative shrink-0 -me-1 inline-flex h-[var(--icon-size-sm)] w-[var(--icon-size-sm)] min-h-[var(--icon-size-sm)] min-w-[var(--icon-size-sm)] p-0 items-center justify-center rounded-[var(--component-badge-radius)] ${HIT_AREA}`,
  'border-[length:var(--border-width-hairline)] border-transparent bg-transparent text-inherit hover:bg-surface-hover cursor-pointer',
  'motion-safe:active:scale-[var(--motion-press-scale)] motion-safe:transition-[background-color,transform,scale] motion-safe:duration-fast motion-safe:ease-standard',
].join(' ');

/**
 * A part that carries its own `display` utility overrides the UA's `[hidden]`, so a hidden part
 * carries this too and the attribute stays for the readers that look for it.
 *
 * @param visible - Whether the part is shown.
 * @param classes - Base class list.
 * @param display - Display utility when visible.
 * @returns Combined class list.
 */
const shown = (visible: boolean, classes: string, display: string) => [classes, visible ? display : 'hidden'].join(' ');

export const Badge = forwardRef<HTMLSpanElement, BadgeProps>(function Badge(
  {
    tone = 'neutral',
    variant = 'subtle',
    size,
    dot = false,
    round = false,
    count,
    dismissible = false,
    selectable = false,
    selected,
    label,
    disabled = false,
    onDelete,
    onChange,
    actionLabel,
    actionIcon,
    onAction,
    className,
    ...rest
  },
  ref,
) {
  const t = translatorFor('badge');
  const [own, setOwn] = useState(false);
  const [pressed, setPressed] = useState(false);

  // `selected` follows the caller when passed, otherwise the badge toggles itself.
  const isSelected = selected ?? own;
  // Root toggles only when selectable and not dismissible; disabled chips stay inert.
  const operable = selectable && !dismissible && !disabled;

  // A button inside a button is a nested-interactive axe failure; close owns keyboard.
  const toggleable = selectable && !dismissible;
  const hasLabel = typeof label === 'string' && label.length > 0;
  const showLabel = hasLabel && !dot;
  const showCount = !dot && typeof count === 'number';
  const overflow = showCount && (count as number) > COUNT_MAX;
  const Glyph = GLYPH[tone] ?? GLYPH.neutral;

  const state = [
    isSelected ? 'selected' : '',
    disabled ? 'disabled' : '',
    pressed ? 'active' : '',
  ].filter(Boolean).join(' ');

  const activate = () => {
    const next = !isSelected;
    if (selected === undefined) setOwn(next);
    onChange?.(next);
  };

  const toggle = (event: { preventDefault: () => void }) => {
    activate();
    event.preventDefault();
  };

  const onKeyDown = (event: KeyboardEvent<HTMLSpanElement>) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    activate();
  };

  const release = () => setPressed(false);
  // data-part/data-state arrive under HTML names; a caller's own win over defaults.
  const declared = rest as { 'data-part'?: string; 'data-state'?: string; 'data-ui'?: string };
  const paint = disabled
    ? 'bg-surface-hover text-text-muted border-border-card cursor-not-allowed'
    : pressed
      ? 'bg-surface-pressed border-border-default'
      : isSelected
        ? 'bg-surface-selected text-text-body border-border-selected'
        : variant === 'solid'
          ? SOLID[tone] ?? SOLID.neutral
          : variant === 'outlined'
            ? OUTLINED[tone] ?? OUTLINED.neutral
            : SUBTLE[tone] ?? SUBTLE.neutral;

  return (
    <span
      {...rest}
      ref={ref}
      role={toggleable ? 'button' : 'status'}
      tabIndex={operable ? 0 : undefined}
      aria-pressed={toggleable ? isSelected : undefined}
      aria-disabled={disabled || undefined}
      aria-label={rest['aria-label'] ?? (hasLabel ? label : undefined)}
      data-ui={declared['data-ui'] ?? 'badge'}
      data-part={declared['data-part'] ?? 'root'}
      data-size={size}
      data-state={declared['data-state'] ?? (state || undefined)}
      onClick={operable ? toggle : undefined}
      onKeyDown={operable ? onKeyDown : undefined}
      onPointerDown={() => !disabled && setPressed(true)}
      onPointerUp={release}
      onPointerLeave={release}
      onPointerCancel={release}
      onBlur={release}
      className={[
        ROOT,
        size ? SIZE[size] ?? SIZE.base : '',
        round ? 'rounded-full' : '',
        dot ? 'p-0' : round ? 'px-1' : 'px-1.5',
        paint,
        operable ? `cursor-pointer ${HIT_AREA}` : '',
        operable || dismissible || Boolean(actionLabel && onAction) ? HIT_SPACE : '',
        className,
      ].filter(Boolean).join(' ')}
    >
      <Glyph
        key={tone}
        data-part="icon"
        aria-hidden="true"
        focusable="false"
        hidden={dot || round}
        className={shown(!dot && !round, ICON, 'inline-block') + ' ds-flag-pop'}
      />

      <span key={isSelected ? 'selected' : 'rest'} data-part="label" hidden={!showLabel} className={shown(showLabel, LABEL, 'block') + (isSelected ? ' ds-check-pop' : '')}>
        {label}
      </span>

      <span
        key={count}
        data-part="badge"
        hidden={!dot && !showCount}
        aria-label={overflow ? String(count) : undefined}
        className={shown(
          dot || showCount,
          dot
            ? DOT_BOX + ' ' + (variant === 'solid' ? 'bg-text-inverse' : DOT_FILL[tone] ?? DOT_FILL.neutral) + ' ds-badge-dot-pulse group-focus-within:[animation-play-state:paused]'
            : COUNT + ' ds-save-pop',
          'inline-flex',
        )}
      >
        {dot ? (
          /* §14: dot shows tone glyph, not colour alone; shape reads without hue. */
          <Glyph
            aria-hidden="true"
            focusable="false"
            className={ICON + ' ' + (variant === 'solid' ? SUBTLE[tone] ?? SUBTLE.neutral : 'text-text-inverse')}
          />
        ) : showCount ? displayOf(count as number, t) : null}
      </span>

      {/* Dismiss inside a selectable chip must not bubble to the root toggle. */}
      {/* Close renders only when dismissible: otherwise every Badge nests a button. */}
      {dismissible && !actionLabel && (
        <span className="contents" onClick={(event) => event.stopPropagation()}>
          <Button
            bare
            data-part="close"
            aria-label={t('remove')}
            aria-disabled={disabled || undefined}
            /* Compact close inks from its chip, overriding the primitive's radius. */
            className={CLOSE}
            onActivate={() => {
              if (disabled) return;
              onDelete?.();
            }}
          >
            <X aria-hidden="true" focusable="false" className={ACTION_ICON} />
          </Button>
        </span>
      )}

      {actionLabel && onAction && (
        <span className="contents" onClick={(event) => event.stopPropagation()}>
          <Button
            bare
            data-part="close"
            aria-label={actionLabel}
            aria-disabled={disabled || undefined}
            className={CLOSE}
            onActivate={() => {
              if (disabled) return;
              onAction();
            }}
          >
            {actionIcon ? (
              <span className="inline-flex size-3 shrink-0 items-center justify-center [&>svg]:size-full">{actionIcon}</span>
            ) : (
              <X aria-hidden="true" focusable="false" className={ACTION_ICON} />
            )}
          </Button>
        </span>
      )}
    </span>
  );
});

/**
 * The count's short form: above the display maximum the `messages` overflow string renders, and the
 * exact number is left to the accessible name.
 *
 * @param value - Count to display.
 * @param t - Message translator for the badge namespace.
 * @returns Display text for the count.
 */
function displayOf(value: number, t: (key: string, params?: Record<string, string | number>) => string): string {
  return value > COUNT_MAX ? t('overflow', { max: COUNT_MAX }) : String(value);
}
