/**
 * Floating action button with an optional action dial, built on Button with token-based sizing.
 */
import { cloneElement, forwardRef, isValidElement, useEffect, useId, useRef, useState, type ButtonHTMLAttributes, type ReactElement, type ReactNode } from 'react';
import { Button } from '../button/Button';
import { translatorFor } from '../messages';
import type { MenuItem } from '../types';

export type FabButtonShape = 'default' | 'extended';
export type FabButtonPosition = 'static' | 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';
export type FabButtonSize = 'sm' | 'md' | 'lg';
/** One tone vocabulary for the button family: `default` is the brand surface, and `danger`/`warning` are
 *  the semantic roles the sibling icon-button already names — never a set of its own (§4). */
export type FabButtonTone = 'default' | 'danger' | 'warning';
export type FabButtonElevation = 'none' | 'sm' | 'md' | 'lg';

export interface FabButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'onClick' | 'children'> {
  shape?: FabButtonShape;
  size?: FabButtonSize;
  tone?: FabButtonTone;
  iconOnly?: boolean;
  elevation?: FabButtonElevation;
  position?: FabButtonPosition;
  /** The accessible name. Mandatory: an icon-only FAB has no visible text to name it (§3). */
  label: string;
  actions?: Array<MenuItem>;
  disabled?: boolean;
  onActivate?: () => void;
  onAction?: (id: string) => void;
  children?: ReactNode;
}

// Sizing uses the token scale: the floor is the touch target, each step a size token.
const SIZE: Record<FabButtonSize, string> = {
  sm: 'min-h-[var(--component-button-height-sm)] min-w-[var(--component-button-height-sm)] p-[var(--space-2)] text-caption gap-2',
  md: 'min-h-[var(--size-12)] min-w-[var(--size-12)] p-[var(--space-3)] text-body gap-2',
  lg: 'min-h-[calc(var(--size-12)+var(--space-2))] min-w-[calc(var(--size-12)+var(--space-2))] p-[var(--space-4)] text-body gap-3',
};

const TONE: Record<FabButtonTone, string> = {
  default: 'bg-surface-brand text-text-on-brand',
  danger: 'bg-error text-text-inverse',
  warning: 'bg-warning text-text-on-brand',
};

const ELEVATION: Record<FabButtonElevation, string> = {
  none: 'shadow-none',
  sm: 'shadow-sm',
  md: 'shadow-md',
  lg: 'shadow-lg',
};

// Corner anchors are logical: start/end flip bottom-right under RTL; insets clear.
const CORNER: Record<FabButtonPosition, string> = {
  static: 'static',
  'top-left': 'fixed top-4 start-4 ms-[env(safe-area-inset-left)]',
  'top-right': 'fixed top-4 end-4 me-[env(safe-area-inset-right)]',
  'bottom-left': 'fixed bottom-4 start-4 mb-[env(safe-area-inset-bottom)] ms-[env(safe-area-inset-left)]',
  'bottom-right': 'fixed bottom-4 end-4 mb-[env(safe-area-inset-bottom)] me-[env(safe-area-inset-right)]',
};

// The dial opens above the button, inside the viewport, on the same logical corner.
const DIAL: Record<FabButtonPosition, string> = {
  static: 'absolute end-0 bottom-full mb-2',
  'top-left': 'fixed start-4 top-4 ms-[env(safe-area-inset-left)] mt-[calc(var(--size-12)+var(--space-2))]',
  'top-right': 'fixed end-4 top-4 me-[env(safe-area-inset-right)] mt-[calc(var(--size-12)+var(--space-2))]',
  'bottom-left': 'fixed start-4 bottom-4 ms-[env(safe-area-inset-left)] mb-[calc(var(--size-12)+var(--space-2)+env(safe-area-inset-bottom))]',
  'bottom-right': 'fixed end-4 bottom-4 me-[env(safe-area-inset-right)] mb-[calc(var(--size-12)+var(--space-2)+env(safe-area-inset-bottom))]',
};

// No relative: Tailwind emits .fixed before .relative, so corner anchors never pinned.
const ROOT =
  'isolate inline-flex select-none items-center justify-center font-medium ' +
  'transition-[transform,box-shadow,background-color,filter] duration-fast ease-standard ' +
  'hover:brightness-110 ' +
  // The pressed paint is not motion-gated: reduced motion loses scale, not feedback.
  'active:brightness-90 data-[state=active]:brightness-90 ' +
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring focus-visible:ring-offset-[length:var(--focus-ring-offset)] ' +
  'focus-visible:ring-offset-surface-default cursor-pointer disabled:cursor-not-allowed aria-disabled:cursor-not-allowed';

/**
 * The scoped motion, applied to the FAB ITSELF in both forms -- never to the wrapper div the static form
 * renders around it: a region that holds the control must not scale when the control is pressed. The idle
 * ambient is OPACITY only -- a transform or filter here would make the node the containing block for the
 * dial it opens -- and the press kick is the transform half, so the two never contend for a property.
 */
const MOTION =
  'ds-flag-breathe motion-safe:transition-transform motion-safe:duration-[var(--duration-base)] ' +
  'ease-[var(--easing-standard)] motion-safe:active:scale-[var(--motion-press-scale)]';

const ACTION =
  'inline-flex min-h-[var(--component-button-height-sm)] min-w-[var(--component-button-height-sm)] select-none items-center justify-center gap-2 rounded-full ' +
  'bg-surface-raised px-3 text-caption font-medium text-text-body shadow-md ' +
  'hover:bg-surface-hover ' +
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring focus-visible:ring-offset-[length:var(--focus-ring-offset)] ' +
  'focus-visible:ring-offset-surface-default disabled:cursor-not-allowed';

export const FabButton = forwardRef<HTMLButtonElement, FabButtonProps>(function FabButton(
  {
    shape = 'default',
    size = 'md',
    tone = 'default',
    iconOnly = false,
    elevation = 'lg',
    position = 'static',
    label,
    actions,
    disabled = false,
    onActivate,
    onAction,
    children,
    className,
    ...rest
  },
  ref,
) {
  const [open, setOpen] = useState(false);
  const [pressed, setPressed] = useState(false);
  const t = translatorFor('fab-button');
  const rootRef = useRef<HTMLButtonElement | null>(null);
  const dialRef = useRef<HTMLDivElement | null>(null);
  const dialId = useId();
  const items = (actions ?? []).filter((a) => !a.separator);
  // The label gives way, never the icon: an icon-only FAB names itself from label (§4).
  const showLabel = shape === 'extended' && !iconOnly;
  const anchor = position in CORNER ? position : 'static';
  // open is its own token, separate from active: it drives data-state and expanded.
  const state = [disabled ? 'disabled' : '', pressed ? 'active' : '', open ? 'open' : ''].filter(Boolean).join(' ') || undefined;

  const setRefs = (node: HTMLButtonElement | null) => {
    rootRef.current = node;
    if (typeof ref === 'function') ref(node);
    else if (ref) (ref as { current: HTMLButtonElement | null }).current = node;
  };

  // Escape closes the dial and returns focus; a tap outside closes it too (§4).
  useEffect(() => {
    if (!open) return;
    const doc = rootRef.current!.ownerDocument;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        rootRef.current?.focus();
      }
    };
    const onDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (dialRef.current?.contains(target) || rootRef.current?.contains(target)) return;
      setOpen(false);
    };
    doc.addEventListener('keydown', onKey);
    doc.addEventListener('pointerdown', onDown);
    return () => {
      doc.removeEventListener('keydown', onKey);
      doc.removeEventListener('pointerdown', onDown);
    };
  }, [open]);

  const rootClassName = [
    ROOT,
    TONE[tone],
    ELEVATION[elevation],
    SIZE[size],
    showLabel ? 'rounded-lg px-5' : 'rounded-full',
    CORNER[anchor],
    MOTION,
    className,
  ]
    .filter(Boolean)
    .join(' ');

  const glyphs = Array.isArray(children) ? children : [children];

  const body = (
    <>
      <Button
        bare
        {...rest}
        ref={setRefs}
        type={rest.type ?? 'button'}
        className={rootClassName}
        data-ui="fab-button"
        data-part="root"
        data-state={state}
        disabled={disabled}
        aria-disabled={disabled || undefined}
        aria-label={showLabel ? undefined : label}
        aria-expanded={items.length ? open : undefined}
        aria-controls={items.length ? dialId : undefined}
        onPointerDown={() => !disabled && setPressed(true)}
        onPointerUp={() => setPressed(false)}
        onPointerLeave={() => setPressed(false)}
        onPointerCancel={() => setPressed(false)}
        onBlur={() => setPressed(false)}
        onClick={() => {
          onActivate?.();
          if (items.length) setOpen((v) => !v);
        }}
      >
        {glyphs.map((child, i) =>
          child === null || child === undefined || child === false ? null : (
            <span
              key={i}
              data-part="icon"
              aria-hidden="true"
              className={`inline-flex size-[var(--icon-size-md)] shrink-0 items-center justify-center [&>svg]:size-full motion-safe:transition-transform motion-safe:duration-[var(--duration-slow)] ease-[var(--easing-standard)] ${open ? 'motion-safe:rotate-45' : ''}`}
            >
              {isValidElement(child)
                ? cloneElement(child as ReactElement<Record<string, unknown>>, { 'aria-hidden': true, focusable: false })
                : child}
            </span>
          ),
        )}
        {/* label is always present, hidden when the FAB is icon-only. */}
        <span data-part="label" hidden={!showLabel} className="whitespace-nowrap">
          {label}
        </span>
      </Button>
      {items.length > 0 && (
        <div
          ref={dialRef}
          id={dialId}
          hidden={!open}
          role="group"
          data-part="dial"
          data-state={open ? 'open' : 'closed'}
          aria-label={t('moreActions')}
          // Alignment follows the anchor: actions flush to the FAB's start or end edge.
          className={`z-[var(--layer-popover)] flex flex-col gap-2 ${anchor === 'top-left' || anchor === 'bottom-left' ? 'items-start' : 'items-end'} ${DIAL[anchor]}`}
        >
          {items.map((a, i) => (
            <Button
              bare
              key={a.id}
              type="button"
              data-part="action"
              className={`${ACTION} ds-node-enter`}
              style={{ '--i': Math.min(i, 8) } as Record<string, number>}
              disabled={a.disabled}
              onClick={() => {
                setOpen(false);
                rootRef.current?.focus();
                onAction?.(a.id);
              }}
            >
              <span data-part="action-label" className="whitespace-nowrap">
                {a.label}
              </span>
            </Button>
          ))}
        </div>
      )}
    </>
  );

  return anchor === 'static' ? <div className="relative inline-flex">{body}</div> : body;
});
