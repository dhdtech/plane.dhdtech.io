/** Web root shell: providers status, route auth redirect slots, error/not-found/loading routes and portal hosts. */
import { forwardRef, type HTMLAttributes, type ReactNode } from 'react';
import { Badge } from '../badge/Badge';
import { Button } from '../button/Button';
import { EmptyState } from '../empty-state/EmptyState';
import { ErrorState } from '../error-state/ErrorState';
import { Skeleton } from '../skeleton/Skeleton';
import { translatorFor } from '../messages';

export type AppTheme = 'light' | 'dark';

export interface AppProviderStatus {
  id: string;
  label: string;
  ready: boolean;
}

export interface AppPortalHosts {
  fullScreen?: ReactNode;
  contextMenu?: ReactNode;
  editor?: ReactNode;
  toast?: ReactNode;
}

export interface AppRootShellProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
  /** App name shown in the shell brand region. */
  appName?: string;
  theme?: AppTheme;
  locale?: string;
  /** Provider declarations rendered by the shell (theme, toast, locale, data, state). */
  providers?: Array<AppProviderStatus>;
  /** Optional top navigation slot. */
  nav?: ReactNode;
  /** Protected-route contract: unauthenticated requests show the redirect slot. */
  requiresAuth?: boolean;
  authenticated?: boolean;
  onSignIn?: () => void;
  loading?: boolean;
  error?: boolean;
  notFound?: boolean;
  disabled?: boolean;
  errorMessage?: string;
  notFoundTitle?: string;
  notFoundDescription?: string;
  onRetry?: () => void;
  onNavigateHome?: () => void;
  /** Overlay portal hosts layered above base content. */
  portalHosts?: AppPortalHosts;
  children?: ReactNode;
}

const EN: Record<string, string> = {
  brand: 'App',
  providersLabel: 'App providers',
  ready: 'Ready',
  pending: 'Pending',
  loading: 'Loading content',
  errorMessage: 'Something went wrong while loading this screen.',
  retry: 'Retry',
  notFoundTitle: 'Page not found',
  notFoundDescription: 'The page you are looking for does not exist or has moved.',
  goHome: 'Go home',
  redirect: 'You need to sign in to view this page.',
  signIn: 'Sign in',
  skip: 'Skip to content',
  content: 'Main content',
  toastHost: 'Notifications',
  portalHost: 'Overlay host',
  fullScreen: 'Full-screen overlay',
  contextMenu: 'Context menu',
  editor: 'Editor overlay',
};

const FOCUS =
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring focus-visible:ring-offset-[length:var(--focus-ring-offset)] focus-visible:ring-offset-surface-default';
const ROOT = 'relative flex w-full min-w-0 max-w-full flex-col gap-4 text-text-body';
const HEADER = 'flex w-full min-w-0 flex-wrap items-center justify-between gap-2 border-b-[length:var(--border-width-hairline)] border-border-default pb-3';
const BRAND = 'inline-flex min-w-0 items-center gap-2 text-heading font-semibold text-text-heading';
const PROVIDERS = 'm-0 flex list-none flex-wrap gap-2 p-0';
const PROVIDER = 'inline-flex items-center gap-2 text-caption text-text-muted';
const CONTENT = 'flex min-h-0 w-full min-w-0 flex-1 flex-col gap-3';
const REDIRECT = 'flex flex-wrap items-center justify-between gap-2 rounded-md border-[length:var(--border-width-hairline)] border-border-card bg-surface-raised p-4';
const TOAST_HOST = 'flex w-full min-w-0 flex-col gap-2';
const PORTAL_HOST = 'w-full';
const LAYER = 'flex min-h-[var(--component-field-height)] min-w-[var(--component-field-height)] items-start';
const SKIP = `sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-[var(--layer-sticky)] focus:rounded-md focus:bg-surface-raised focus:px-3 focus:py-2 ${FOCUS}`;

/**
 * Root shell composing providers, route wrappers and global portal hosts.
 */
export const AppRootShell = forwardRef<HTMLDivElement, AppRootShellProps>(function AppRootShell(
  {
    appName = '',
    theme,
    locale,
    providers = [],
    nav = null,
    requiresAuth = false,
    authenticated = true,
    onSignIn,
    loading = false,
    error = false,
    notFound = false,
    disabled = false,
    errorMessage,
    notFoundTitle,
    notFoundDescription,
    onRetry,
    onNavigateHome,
    portalHosts,
    children,
    className,
    ...rest
  },
  ref,
) {
  const source = translatorFor('app-root-shell');
  const t = (key: string, params?: Record<string, string | number>) => {
    const v = source(key);
    if (v !== key) return source(key, params);
    let out = EN[key] ?? key;
    if (params) for (const [k, val] of Object.entries(params)) out = out.replaceAll(`{${k}}`, String(val));
    return out;
  };
  const states = [loading && 'loading', error && 'error', disabled && 'disabled'].filter(Boolean).join(' ');
  const needsRedirect = requiresAuth && !authenticated;

  return (
    <div
      {...rest}
      ref={ref}
      data-ui="app-root-shell"
      data-part="root"
      data-state={states || undefined}
      data-theme={theme}
      lang={locale}
      role="region"
      aria-label={appName || t('brand')}
      aria-disabled={disabled || undefined}
      aria-busy={loading || undefined}
      className={[ROOT, className].filter(Boolean).join(' ')}
    >
      <a href="#app-root-main" className={SKIP} onClick={(e) => e.preventDefault()}>
        {t('skip')}
      </a>
      <header data-part="header" className={HEADER}>
        <span data-part="brand" className={BRAND}>{appName || t('brand')}</span>
        {nav ? <nav data-part="nav" aria-label={t('content')}>{nav}</nav> : null}
      </header>

      <ul data-part="providers" aria-label={t('providersLabel')} className={PROVIDERS}>
        {providers.map((provider) => (
          <li key={provider.id} data-part="provider" className={PROVIDER}>
            <span>{provider.label}</span>
            <Badge tone={provider.ready ? 'success' : 'neutral'} label={provider.ready ? t('ready') : t('pending')} />
          </li>
        ))}
      </ul>

      <div data-part="content" id="app-root-main" className={CONTENT}>
        <div data-part="redirect" hidden={!needsRedirect} role="status" className={REDIRECT}>
          <p className="m-0 text-body text-text-body">{t('redirect')}</p>
          <Button data-part="sign-in" onClick={() => onSignIn?.()} disabled={disabled}>
            {t('signIn')}
          </Button>
        </div>

        <div data-part="route-loading" hidden={!loading} aria-live="polite" className="flex w-full flex-col gap-2">
          <Skeleton variant="menu" />
          <span className="sr-only">{t('loading')}</span>
        </div>

        <div data-part="route-error" hidden={!error}>
          <ErrorState
            message={errorMessage ?? t('errorMessage')}
            onRetry={onRetry}
            retryPart="retry"
          />
        </div>

        <div data-part="route-not-found" hidden={!notFound || loading || error}>
          <EmptyState
            title={notFoundTitle ?? t('notFoundTitle')}
            description={notFoundDescription ?? t('notFoundDescription')}
            action={onNavigateHome}
            actionLabel={onNavigateHome ? t('goHome') : null}
          />
        </div>

        <div data-part="route-content" hidden={loading || error || notFound}>
          {children}
        </div>
      </div>

      <div data-part="toast-host" role="status" aria-live="polite" aria-label={t('toastHost')} className={TOAST_HOST}>
        {portalHosts?.toast}
      </div>

      <div data-part="portal-host" aria-label={t('portalHost')} className={PORTAL_HOST}>
        {portalHosts?.fullScreen ? (
          <div data-part="portal-fullscreen" aria-label={t('fullScreen')} className={LAYER}>
            {portalHosts.fullScreen}
          </div>
        ) : null}
        {portalHosts?.contextMenu ? (
          <div data-part="portal-context-menu" aria-label={t('contextMenu')} className={LAYER}>
            {portalHosts.contextMenu}
          </div>
        ) : null}
        {portalHosts?.editor ? (
          <div data-part="portal-editor" aria-label={t('editor')} className={LAYER}>
            {portalHosts.editor}
          </div>
        ) : null}
      </div>
    </div>
  );
});
