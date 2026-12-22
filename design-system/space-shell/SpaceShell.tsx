/** SpaceShell: public board shell with logo, title, controls slot, footer and adaptive states. */
import { forwardRef, useId, type HTMLAttributes, type ReactNode } from 'react';
import { Button, type ButtonProps } from '../button/Button';
import { Icon } from '../icon/Icon';
import { useTranslator } from '../messages';

export interface SpaceShellProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
  projectName: string;
  logoUrl?: string | null;
  ownerName?: string | null;
  ownerAvatar?: string | null;
  embedded?: boolean;
  loading?: boolean;
  error?: string | null;
  notFound?: boolean;
  homeHref?: string;
  poweredBy?: string | null;
  poweredByHref?: string | null;
  controls?: ReactNode;
  children?: ReactNode;
  onRetry?: () => void;
}

const FOCUS =
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring ' +
  'focus-visible:ring-offset-[length:var(--focus-ring-offset)] focus-visible:ring-offset-surface-default';

const ROOT = 'relative flex w-full min-w-0 max-w-full flex-col gap-4 bg-surface-default p-4 text-text-body sm:p-6';
const HEADER = 'flex w-full min-w-0 flex-col gap-3 sm:flex-row sm:items-center sm:justify-between';
const BRAND = 'flex min-w-0 items-center gap-3';
const LOGO = 'inline-flex size-[var(--icon-size-lg)] shrink-0 items-center justify-center text-text-heading';
const TITLE = 'min-w-0 break-words text-heading font-semibold text-text-heading';
const AVATAR = 'inline-flex size-[var(--component-avatar-size-md,2rem)] shrink-0 items-center justify-center overflow-hidden rounded-full bg-surface-sunken text-caption font-semibold text-text-body';
const CONTROLS = 'flex min-w-0 flex-wrap items-center gap-2';
const MAIN = 'flex w-full min-w-0 flex-col gap-4';
const SKIP =
  'sr-only focus:not-sr-only focus:absolute focus:start-2 focus:top-2 focus:z-[var(--layer-dialog)] inline-flex items-center ' +
  'min-h-[44px] min-w-[44px] rounded-md bg-surface-raised px-3 text-body text-text-body ';
const PANEL =
  'flex w-full min-w-0 flex-col gap-3 rounded-md border-[length:var(--border-width-hairline)] border-border-card bg-surface-raised p-4';
const FOOTER =
  'flex w-full min-w-0 flex-col gap-2 border-t-[length:var(--border-width-hairline)] border-border-default pt-3 ' +
  'text-caption text-text-muted sm:flex-row sm:items-center sm:justify-between';
const LINK =
  'inline-flex min-h-[44px] min-w-[44px] items-center rounded-sm text-text-link underline-offset-2 hover:underline ' + FOCUS;
const RETRY = 'w-full sm:w-auto';
const TARGET = 'min-h-[44px] min-w-[44px]';
const LOADING_LOGO =
  'inline-flex min-h-[44px] min-w-[44px] items-center gap-2 text-body text-text-muted';

/** In-product or web URL only; `//`, `javascript:` and other protocols are rejected. */
function safeUrl(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const value = raw.trim();
  if (!value || value.startsWith('//') || value.startsWith('\\')) return null;
  if (value.startsWith('/') || value.startsWith('#')) return value;
  try {
    const parsed = new URL(value);
    return ['http:', 'https:', 'mailto:', 'tel:'].includes(parsed.protocol) ? value : null;
  } catch {
    return null;
  }
}

/** Image sources allow web URLs and in-product paths, never script or data URLs. */
function safeImage(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const value = raw.trim();
  if (!value || value.startsWith('//') || value.startsWith('\\')) return null;
  if (value.startsWith('/')) return value;
  try {
    const parsed = new URL(value);
    return ['http:', 'https:'].includes(parsed.protocol) ? value : null;
  } catch {
    return null;
  }
}

const PART = (part: string) => ({ 'data-part': part }) as ButtonProps;

/** Initials for a display name, kept grapheme-safe for common names. */
function initialsOf(name: string | null | undefined): string {
  const words = (name ?? '').trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return '';
  const first = [...words[0]!][0] ?? '';
  const last = words.length > 1 ? ([...words[words.length - 1]!][0] ?? '') : '';
  return `${first}${last}`.toUpperCase();
}

export const SpaceShell = forwardRef<HTMLDivElement, SpaceShellProps>(function SpaceShell(
  {
    projectName,
    logoUrl = null,
    ownerName = null,
    ownerAvatar = null,
    embedded = false,
    loading = false,
    error = null,
    notFound = false,
    homeHref = '/',
    poweredBy = null,
    poweredByHref = null,
    controls = null,
    children = null,
    onRetry,
    className,
    'aria-labelledby': callerLabelledBy,
    ...rest
  },
  ref,
) {
  const t = useTranslator('space-shell');
  const titleId = useId();
  const imageSrc = safeImage(logoUrl);
  const avatarSrc = safeImage(ownerAvatar);
  const errorText = typeof error === 'string' && error.trim() ? error : error ? t('errorFallback') : '';
  const hasError = Boolean(error);
  const safeHome = safeUrl(homeHref) ?? '/';
  const safePoweredHref = safeUrl(poweredByHref);
  const states = [loading ? 'loading' : '', hasError ? 'error' : ''].filter(Boolean);
  const rootClassName = [ROOT, className].filter(Boolean).join(' ');
  const showAvatar = !embedded && Boolean(ownerName);

  return (
    <div
      {...rest}
      ref={ref}
      role="region"
      aria-labelledby={callerLabelledBy ?? titleId}
      aria-busy={loading || undefined}
      data-ui="space-shell"
      data-part="root"
      data-state={states.join(' ') || undefined}
      className={rootClassName}
    >
      <a data-part="skip-link" href="#space-shell-content" className={[SKIP, FOCUS, TARGET].join(' ')}>
        {t('skipToContent')}
      </a>

      <header data-part="header" className={HEADER}>
        <div className={BRAND}>
          <span data-part="logo" className={LOGO}>
            {imageSrc ? <img src={imageSrc} alt="" className="size-full object-contain" /> : null}
            <Icon
              name="layout-grid"
              size="md"
              data-part="icon"
              aria-hidden="true"
              className={imageSrc ? 'hidden' : undefined}
            />
          </span>
          <h1 id={titleId} data-part="title" className={TITLE}>
            {projectName}
          </h1>
          {showAvatar ? (
            <span
              data-part="avatar"
              role="img"
              aria-label={ownerName ?? ''}
              className={AVATAR}
            >
              {avatarSrc ? (
                <img src={avatarSrc} alt="" className="size-full object-cover" />
              ) : (
                <span aria-hidden="true">{initialsOf(ownerName)}</span>
              )}
            </span>
          ) : null}
        </div>
        <div data-part="controls" className={CONTROLS}>
          {controls}
        </div>
      </header>

      <main id="space-shell-content" data-part="content" className={MAIN}>
        <p data-part="status" role="status" aria-live="polite" className="text-body text-text-muted">
          {loading ? t('loading') : ''}
        </p>

        <span data-part="loading-logo" hidden={!loading} aria-hidden="true" className={LOADING_LOGO}>
          <Icon name="layout-grid" size="lg" aria-hidden="true" />
          <span>{t('loadingLogo')}</span>
        </span>

        <div
          data-part="error"
          role={hasError ? 'alert' : undefined}
          hidden={!hasError}
          className={PANEL}
        >
          <p className="text-body text-error">{errorText}</p>
          <Button
            {...PART('retry')}
            variant="primary"
            className={RETRY}
            onActivate={() => onRetry?.()}
          >
            {t('retry')}
          </Button>
        </div>

        <div data-part="not-found" hidden={!notFound} className={PANEL}>
          <p className="text-body text-text-body">{t('notFound')}</p>
          <a data-part="recovery" href={safeHome} className={[LINK, TARGET].join(' ')}>
            {t('recover')}
          </a>
        </div>

        <div hidden={notFound || hasError} className="flex min-w-0 flex-col gap-4">
          {children}
        </div>
      </main>

      <footer data-part="footer" className={FOOTER}>
        <span data-part="project-footer">
          {t('projectFooter', { project: projectName })}
        </span>
        <span data-part="powered-by">
          {poweredBy ? (
            safePoweredHref ? (
              <a
                href={safePoweredHref}
                className={LINK}
                target="_blank"
                rel="noopener noreferrer"
              >
                {t('poweredBy', { provider: poweredBy })}
              </a>
            ) : (
              t('poweredBy', { provider: poweredBy })
            )
          ) : (
            t('poweredByPublic')
          )}
        </span>
      </footer>
    </div>
  );
});
