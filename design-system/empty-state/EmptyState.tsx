/**
 * EmptyState renders an icon, a title, a description and an optional action
 * for pages, tables, KPI cards or any card.
 */
import { forwardRef, useId, type HTMLAttributes, type ReactNode } from 'react';
import { Button, type ButtonProps } from '../button/Button';
import { Icon } from '../icon/Icon';
import { translatorFor } from '../messages';
import { resolveEmptyStateIllustration, type EmptyStateIllustrationTheme, type EmptyStateIllustrationVariant } from './illustrations';

/** §19 — an icon, a title, a description and an optional action; a page, a table, a KPI card or any card. */
export interface EmptyStateProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
  icon?: string;
  title?: string;
  description?: string;
  action?: () => void;
  actionLabel?: string | null;
  /** compact or detailed layout; default keeps the shipped empty state. */
  variant?: 'default' | 'compact' | 'detailed';
  /** Illustration asset key from the registry; missing keys fall back to text-only. */
  illustration?: string | null;
  /** Theme selecting the light or dark illustration asset; unset reads the active theme. */
  theme?: EmptyStateIllustrationTheme | null;
  /** Secondary action slot, reachable with a 44px target beside the primary action. */
  secondaryAction?: () => void;
  secondaryActionLabel?: string | null;
  /** Fires when the secondary action is activated. */
  onSecondaryAction?: () => void;
  /** Wraps the content in a comic-box container. */
  comicBox?: boolean;
  comicContent?: ReactNode;
  /** Image props: render the provided image in place of the illustration asset. */
  imageSrc?: string | null;
  imageAlt?: string | null;
  /** Alternative image prop: a source string or a { src, alt } object. */
  image?: string | { src: string; alt?: string } | null;
}

/** The composed parts: `trigger` is §12's Button and the `icon` part is §29's Icon. */
const TRIGGER_PART = { 'data-part': 'trigger' } as ButtonProps;
// The icon part draws through Icon, so the pack's vocabulary and size scale apply.
const ICON = 'text-text-muted';
// Animation rides a span frame: rest-freeze disarms it, not the svg glyph.
const ICON_FRAME = 'inline-flex shrink-0 items-center justify-center ds-check-pop';

const ROOT =
  // Sizing: bounded message column that can shrink inside its parent.
  'mx-auto flex w-full min-w-0 max-w-[min(100%,var(--size-message-max))] flex-col items-center gap-3 text-center';

const HEADER =
  // Text wraps rather than truncating and shares the body's inset.
  'w-full text-heading font-semibold text-text-heading ds-link-enter [animation-delay:calc(var(--i)*var(--stagger-step)*2)]';

const BODY = 'w-full text-body text-text-muted ds-link-enter [animation-delay:calc(var(--i)*var(--stagger-step)*2)]';

/** The root's scoped motion: an ambient opacity breath and the press kick, distinct signals. */
const ROOT_MOTION =
  'ds-flag-breathe motion-safe:transition-transform motion-safe:duration-[var(--duration-base)] ' +
  'ease-[var(--easing-standard)]';

// Button primary owns frame styling; min 44px, max-w-full, label may wrap.
const TRIGGER =
  'w-full max-w-full cursor-pointer sm:w-auto min-h-11 min-w-11 [&_[data-part=label]]:whitespace-normal';

export const EmptyState = forwardRef<HTMLDivElement, EmptyStateProps>(function EmptyState(
  {
    icon, title, description, action, actionLabel, variant = 'default', illustration, theme,
    secondaryAction, secondaryActionLabel, onSecondaryAction, comicBox = false, comicContent,
    imageSrc, imageAlt, image, className, ...rest
  },
  ref,
) {
  const t = translatorFor('empty-state');
  const headerId = useId();
  const hasTitle = title != null && title !== '';
  const hasAction = typeof action === 'function';
  const hasSecondary = typeof secondaryAction === 'function' || typeof onSecondaryAction === 'function';
  const label = actionLabel ?? t('action');
  const secondaryLabel = secondaryActionLabel ?? t('secondaryAction');
  const activeTheme: EmptyStateIllustrationTheme =
    theme ?? (typeof document !== 'undefined' && document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light');
  const illustrationVariant: EmptyStateIllustrationVariant = variant === 'compact' ? 'compact' : 'detailed';
  const resolved = illustration ? resolveEmptyStateIllustration(illustrationVariant, illustration, activeTheme) : null;
  const missingIllustration = Boolean(illustration) && resolved === null;
  const effectiveImageSrc = imageSrc ?? (typeof image === 'string' ? image : image?.src ?? null);
  const effectiveImageAlt = imageAlt ?? (typeof image === 'object' && image !== null ? image.alt ?? '' : '');
  const hasImage = Boolean(effectiveImageSrc);
  const showIllustration = !hasImage && resolved !== null;
  const comicNode = typeof comicBox === 'object' && comicBox !== null ? (comicBox as unknown as ReactNode) : null;
  const comicEnabled = Boolean(comicBox);
  const compact = variant === 'compact';
  const detailed = variant === 'detailed';

  return (
    <div
      {...rest}
      ref={ref}
      className={[ROOT, ROOT_MOTION, className].filter(Boolean).join(' ')}
      data-ui="empty-state"
      data-part="root"
      data-variant={variant}
      data-fallback={missingIllustration ? 'text-only' : undefined}
      // The state is what this component IS, never something a caller passes in.
      data-state="empty"
      role="status"
      // The declared naming channel: the title names the state.
      aria-labelledby={hasTitle ? headerId : undefined}
    >
      <div
        data-part="comic-box"
        data-comic-box={comicEnabled ? 'true' : 'false'}
        className={comicEnabled ? 'flex w-full flex-col items-center gap-3 rounded-lg border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised p-4' : 'contents'}
      >
      {/* Parts stay real nodes; hidden ones leave hit-testing, tab order and tree. */}
      <span
        className={ICON_FRAME}
        {...(icon ? {} : { style: { display: 'none' as const } })}
      >
        <Icon name={icon ?? ''} size="lg" data-part="icon" aria-hidden className={ICON} />
      </span>

      <img
        data-part="illustration"
        hidden={!showIllustration}
        src={resolved?.src ?? undefined}
        alt=""
        aria-hidden="true"
        data-asset-key={illustration ?? undefined}
        data-theme={activeTheme}
        data-variant={illustrationVariant}
        className={compact ? 'h-16 w-16 shrink-0 object-contain' : detailed ? 'h-28 w-40 shrink-0 object-contain' : 'hidden'}
      />
      <img
        data-part="image"
        hidden={!hasImage}
        src={effectiveImageSrc ?? undefined}
        alt={effectiveImageAlt}
        className="max-h-40 w-auto shrink-0 object-contain"
      />

      <h2
        id={headerId}
        data-part="header"
        data-text="wrap"
        className={compact ? HEADER + ' text-body' : detailed ? HEADER + ' text-heading' : HEADER}
        style={{ '--i': 1 } as Record<string, number>}
        hidden={hasTitle ? undefined : true}
      >
        {title}
      </h2>

      <p data-part="body" data-text="wrap" className={BODY} style={{ '--i': 2 } as Record<string, number>}>
        {description}
      </p>

      {missingIllustration ? (
        <span role="status" aria-live="polite" className="sr-only">
          {t('illustrationMissing')}
        </span>
      ) : null}

      {/* Unset actionLabel falls back to the messages catalogue, not a literal. */}
      <div className="flex flex-wrap items-center justify-center gap-2">
      <Button
        {...TRIGGER_PART}
        variant="primary"
        className={TRIGGER}
        hidden={hasAction ? undefined : true}
        onActivate={() => action?.()}
      >
        {label}
      </Button>
      <Button
        data-part="secondary"
        variant="secondary"
        className={TRIGGER}
        hidden={hasSecondary ? undefined : true}
        onActivate={() => {
          secondaryAction?.();
          onSecondaryAction?.();
        }}
      >
        {secondaryLabel}
      </Button>
      </div>
      {comicEnabled ? <div data-content="comic">{comicContent ?? comicNode}</div> : null}
      </div>
    </div>
  );
});
