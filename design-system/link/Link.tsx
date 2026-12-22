/** Inline and stand-alone link primitive with variants, external glyph and href-less role. */
import { forwardRef, useState, type AnchorHTMLAttributes, type FocusEvent, type KeyboardEvent, type PointerEvent } from 'react';
import { ExternalLink } from 'lucide-react';
import { translatorFor } from '../messages';

/** §8 — inline and stand-alone; the variant decides the affordance, `inline` decides the target floor. */
export type LinkVariant = 'default' | 'muted' | 'underline-on-hover' | 'external' | 'row';

export interface LinkProps extends AnchorHTMLAttributes<HTMLAnchorElement> {
  /** Optional: a link-shaped control that only emits `onActivate` is legal, because the primitive
   *  carries `role="link"` itself and keeps the href-less control focusable and Enter/Space-operable.
   *  Required-when-you-navigate, not required-to-render. */
  href?: string;
  variant?: LinkVariant;
  inline?: boolean;
  onActivate?: (href: string) => void;
  /** Opt out of the primitive's trailing external-link glyph. A caller that composes Link inside a row
   *  carrying its own `icon` part (a breadcrumb item) sets this so `[data-part="icon"]` resolves to one
   *  node -- the caller's own -- and not to the primitive's hidden glyph underneath it. */
  hideExternalIcon?: boolean;
}

const DEFAULT_VARIANT: LinkVariant = 'default';

// underline-on-hover also underlines on touch; base first, variants after.
const VARIANT: Record<LinkVariant, string> = {
  default: 'text-text-link underline',
  muted: 'text-text-muted underline',
  'underline-on-hover':
    'text-text-link no-underline hover:underline focus-visible:underline [@media(hover:none)]:underline',
  external: 'text-text-link underline',
  // A row variant adds no colour or underline, so callers own the row ink.
  row: 'text-inherit no-underline',
};

const ROOT =
  'relative max-w-full cursor-pointer break-words underline-offset-[var(--component-link-underline-offset)] transition-colors ' +
  'duration-[var(--duration-fast)] ease-[var(--easing-standard)] ' +
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring ' +
  'focus-visible:ring-offset-[length:var(--focus-ring-offset)] ' +
  'focus-visible:ring-offset-surface-default';

// Row drops this block: it rests at row colour and never bobs, travels or scales.
const LINK_AFFORDANCE =
  'visited:text-text-visited data-[state=active]:text-text-heading ' +
  'motion-safe:active:scale-[var(--motion-press-scale)] ';

// Stand-alone gets the 44x44 floor; inline takes the WCAG 2.5.8 inline exception.
const STANDALONE = 'inline-flex flex-wrap items-center gap-1 min-h-[var(--component-field-height)] min-w-[var(--component-field-height)]';
const INLINE = 'inline';

/**
 * §8. The icon slot and the hint are declared `one`, so both are in every frame — an external link is
 * the only one that has anything to say, and every other variant hides them with a utility class
 * rather than the `hidden` attribute: preflight gives `svg` a `display: block`, which beats the user
 * agent's `[hidden]` rule. The one exception is a caller composing its own `icon` part: it drops the
 * primitive's glyph with `hideExternalIcon`, so `[data-part="icon"]` stays attributable to it.
 */
export const Link = forwardRef<HTMLAnchorElement, LinkProps>(function Link(
  { href, variant = DEFAULT_VARIANT, inline = false, onActivate, hideExternalIcon = false, className, children, rel, ...rest },
  ref,
) {
  // data-part arrives under its HTML name; a caller's own part wins over root.
  const declared = (rest as { 'data-part'?: string })['data-part'];
  const external = variant === 'external';
  const isRow = variant === 'row';
  const [pressed, setPressed] = useState(false);
  const t = translatorFor('link');

  const release = () => setPressed(false);
  const disabled = (rest as { 'aria-disabled'?: boolean | string })['aria-disabled'] === true
    || (rest as { 'aria-disabled'?: boolean | string })['aria-disabled'] === 'true';
  const rootClassName = [ROOT, isRow ? null : LINK_AFFORDANCE, VARIANT[variant] ?? VARIANT[DEFAULT_VARIANT], inline ? INLINE : STANDALONE, className]
    .filter(Boolean)
    .join(' ');

  return (
    <a
      {...rest}
      ref={ref}
      role="link"
      href={href}
      tabIndex={rest.tabIndex ?? (href ? undefined : 0)}
      className={rootClassName}
      data-ui="link"
      data-part={declared ?? 'root'}
      data-state={(rest as { 'data-state'?: string })['data-state'] ?? (pressed ? 'active' : undefined)}
      data-variant={variant}
      rel={external ? 'noopener noreferrer' : rel}
      target={external ? '_blank' : rest.target}
      // The caller's own onClick runs too: a Radix asChild trigger arrives as onClick.
      onClick={(event) => {
        if (href) onActivate?.(href);
        else if (!disabled) onActivate?.('');
        rest.onClick?.(event);
      }}
      onPointerDown={(event: PointerEvent<HTMLAnchorElement>) => {
        setPressed(true);
        rest.onPointerDown?.(event);
      }}
      onPointerUp={(event: PointerEvent<HTMLAnchorElement>) => {
        release();
        rest.onPointerUp?.(event);
      }}
      onPointerCancel={(event: PointerEvent<HTMLAnchorElement>) => {
        release();
        rest.onPointerCancel?.(event);
      }}
      onPointerLeave={(event: PointerEvent<HTMLAnchorElement>) => {
        release();
        rest.onPointerLeave?.(event);
      }}
      onKeyDown={(event: KeyboardEvent<HTMLAnchorElement>) => {
        if (event.key === 'Enter' || event.key === ' ') {
          setPressed(true);
          // An <a> with no href needs Enter/Space to emit the same activation.
          if (!href) {
            event.preventDefault();
            if (!disabled) onActivate?.('');
          }
        }
        rest.onKeyDown?.(event);
      }}
      onKeyUp={(event: KeyboardEvent<HTMLAnchorElement>) => {
        release();
        rest.onKeyUp?.(event);
      }}
      onBlur={(event: FocusEvent<HTMLAnchorElement>) => {
        release();
        rest.onBlur?.(event);
      }}
    >
      {children}
      {hideExternalIcon ? null : (
        <ExternalLink
          data-part="icon"
          aria-hidden="true"
          focusable="false"
          className={
            'size-[var(--icon-size-sm)] shrink-0 rtl:-scale-x-100 ' + (external ? 'inline-block align-middle' : 'hidden')
          }
        />
      )}
      {/* text: whole -- one line; hidden textContent still leaks into the name. */}
      <span
        data-part="external-hint"
        className={'whitespace-nowrap ds-icon-travel-in [animation-delay:var(--stagger-step)] ' + (external ? 'inline-block' : 'hidden')}
      >
        {external ? t('opensInNewTab') : null}
      </span>
    </a>
  );
});
