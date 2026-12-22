/** Top navigation bar: workspace, search, inbox, help, GitHub and account triggers with context slots. */
import { forwardRef, useRef, useState, type HTMLAttributes, type ReactNode } from 'react';
import { Bell, ChevronDown, Code2, HelpCircle, Menu as MenuGlyph, Search } from 'lucide-react';
import { Icon } from '../icon/Icon';
import { Menu } from '../menu/Menu';
import { useTranslator } from '../messages';
import type { MenuItem } from '../types';
import type { UserProfile } from '../workspace-menu/WorkspaceMenu';

export type TopNavVariant = 'page' | 'mobile';

export interface TopNavProps extends Omit<HTMLAttributes<HTMLElement>, 'title'> {
  workspaceName?: string | null;
  workspaceItems?: Array<MenuItem>;
  helpItems?: Array<MenuItem>;
  accountItems?: Array<MenuItem>;
  user?: UserProfile | null;
  unreadCount?: number;
  githubUrl?: string | null;
  /** Host-supplied context slot rendered beside the page title. */
  context?: ReactNode;
  title?: string | null;
  /** `page` is the desktop bar; `mobile` shows the menu toggle and hides verbose labels. */
  variant?: TopNavVariant;
  /** Compact icon-only mode: every label stays in the accessible name. */
  compact?: boolean;
  menuToggle?: boolean;
  onWorkspace?: () => void;
  onSearch?: () => void;
  onInbox?: () => void;
  onMenuToggle?: (open: boolean) => void;
}

const DEFAULT_MENU_ITEMS: Array<MenuItem> = [];
const FOCUS =
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring focus-visible:ring-offset-[length:var(--focus-ring-offset)] focus-visible:ring-offset-surface-default';
const TARGET = 'min-h-[var(--component-field-height)] min-w-[var(--component-field-height)]';
const CONTROL = `inline-flex ${TARGET} min-w-0 cursor-pointer items-center justify-center gap-2 rounded-md px-2 text-body text-text-body hover:bg-surface-hover disabled:cursor-not-allowed disabled:[opacity:var(--opacity-disabled)] ${FOCUS}`;
const LABEL = 'min-w-0 truncate text-start';

/**
 * Accept only safe link destinations: relative paths and http(s)/mailto/tel.
 *
 * @param href - Caller destination.
 * @returns The destination or undefined when rejected.
 */
function safeHref(href: string | null | undefined): string | undefined {
  if (!href) return undefined;
  if (/^[/#?]/.test(href)) return href;
  try {
    const url = new URL(href);
    return ['http:', 'https:', 'mailto:', 'tel:'].includes(url.protocol) ? href : undefined;
  } catch {
    return undefined;
  }
}

/**
 * §NAV-05 — the top navigation bar. It composes the library Menu for the workspace, help and account
 * triggers, renders the search and inbox triggers (with an accessible unread dot hidden at zero), a safe
 * GitHub link, host-supplied context and title slots, a mobile header contract and a compact icon-only mode.
 */
export const TopNav = forwardRef<HTMLElement, TopNavProps>(function TopNav(
  {
    workspaceName = null,
    workspaceItems = DEFAULT_MENU_ITEMS,
    helpItems = DEFAULT_MENU_ITEMS,
    accountItems = DEFAULT_MENU_ITEMS,
    user = null,
    unreadCount = 0,
    githubUrl = null,
    context = null,
    title = null,
    variant = 'page',
    compact = false,
    menuToggle = false,
    onWorkspace,
    onSearch,
    onInbox,
    onMenuToggle,
    className,
    ...rest
  },
  ref,
) {
  const t = useTranslator('top-nav');
  const [menuOpen, setMenuOpen] = useState(false);
  const toggleRef = useRef<HTMLButtonElement | null>(null);
  const showToggle = menuToggle || variant === 'mobile';
  const iconOnly = compact || variant === 'mobile';
  const github = safeHref(githubUrl);
  const inboxLabel = unreadCount > 0 ? t('inboxUnread', { count: unreadCount }) : t('inbox');
  const accountLabel = t('account', { name: user?.name ?? '' });

  return (
    <header
      {...rest}
      ref={ref}
      data-ui="top-nav"
      data-part="root"
      data-variant={variant}
      data-compact={compact ? 'true' : undefined}
      role="banner"
      aria-label={(rest['aria-label'] as string | undefined) ?? t('label')}
      className={[
        'sticky top-0 z-[var(--layer-sticky)] flex min-h-[var(--component-header-height)] w-full max-w-full flex-wrap items-center gap-2 border-b-[length:var(--border-width-hairline)] border-border-default bg-[var(--color-surface-overlay)] px-3',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <button
        ref={toggleRef}
        type="button"
        data-part="menu-toggle"
        hidden={!showToggle}
        aria-label={t('menu')}
        aria-expanded={menuOpen}
        onClick={() => {
          const next = !menuOpen;
          setMenuOpen(next);
          onMenuToggle?.(next);
        }}
        className={CONTROL}
      >
        <MenuGlyph data-part="icon" aria-hidden="true" className="size-[var(--icon-size-md)] shrink-0" />
        <span className={iconOnly ? 'sr-only' : ''}>{t('menu')}</span>
      </button>

      <Menu
        items={workspaceItems}
        label={t('workspace')}
        trigger={(binding) => (
          <button
            {...binding}
            type="button"
            data-part="workspace"
            aria-label={t('workspaceButton', { name: workspaceName ?? t('workspace') })}
            className={CONTROL}
            onClick={() => {
              binding.onClick();
              onWorkspace?.();
            }}
          >
            <Icon name="layout-grid" size="md" data-part="icon" aria-hidden="true" className="shrink-0" />
            <span data-part="label" className={iconOnly ? 'sr-only' : LABEL}>
              {workspaceName ?? t('workspace')}
            </span>
            <ChevronDown aria-hidden="true" className="size-[var(--icon-size-sm)] shrink-0" />
          </button>
        )}
      />

      {title ? (
        <span data-part="title" className={iconOnly ? 'sr-only' : 'min-w-0 truncate text-heading font-semibold text-text-heading'}>
          {title}
        </span>
      ) : (
        <span data-part="title" className="sr-only" aria-hidden="true" />
      )}

      <div data-part="content" className="flex min-w-0 flex-1 items-center gap-2">
        {context}
      </div>

      <div className="ms-auto flex shrink-0 items-center gap-1">
        <button
          type="button"
          data-part="search"
          aria-label={t('search')}
          onClick={onSearch}
          className={CONTROL}
        >
          <Search data-part="icon" aria-hidden="true" className="size-[var(--icon-size-md)] shrink-0" />
          <span data-part="label" className={iconOnly ? 'sr-only' : LABEL}>
            {t('search')}
          </span>
        </button>

        <button
          type="button"
          data-part="inbox"
          aria-label={inboxLabel}
          onClick={onInbox}
          className={`${CONTROL} relative`}
        >
          <Bell data-part="icon" aria-hidden="true" className="size-[var(--icon-size-md)] shrink-0" />
          <span data-part="label" className={iconOnly ? 'sr-only' : LABEL}>
            {t('inbox')}
          </span>
          <span
            data-part="indicator"
            aria-hidden="true"
            hidden={unreadCount <= 0}
            className="absolute end-1 top-1 size-[var(--component-badge-size)] rounded-full bg-surface-brand"
          />
        </button>

        <Menu
          items={helpItems}
          label={t('help')}
          trigger={(binding) => (
            <button
              {...binding}
              type="button"
              data-part="help"
              aria-label={t('help')}
              className={CONTROL}
              onClick={() => binding.onClick()}
            >
              <HelpCircle data-part="icon" aria-hidden="true" className="size-[var(--icon-size-md)] shrink-0" />
              <span data-part="label" className={iconOnly ? 'sr-only' : LABEL}>
                {t('help')}
              </span>
            </button>
          )}
        />

        <a
          data-part="link"
          href={github}
          hidden={!github}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="GitHub"
          className={CONTROL}
        >
          <Code2 data-part="icon" aria-hidden="true" className="size-[var(--icon-size-md)] shrink-0" />
          <span data-part="label" className={iconOnly ? 'sr-only' : LABEL}>
            GitHub
          </span>
        </a>

        <Menu
          items={accountItems}
          label={accountLabel}
          trigger={(binding) => (
            <button
              {...binding}
              type="button"
              data-part="account"
              aria-label={accountLabel}
              className={CONTROL}
              onClick={() => binding.onClick()}
            >
              <span
                aria-hidden="true"
                className="inline-flex size-[var(--space-8)] shrink-0 items-center justify-center rounded-full bg-surface-raised text-caption font-semibold text-text-heading"
              >
                {(user?.name ?? t('account'))
                  .split(/\s+/)
                  .filter(Boolean)
                  .slice(0, 2)
                  .map((word) => word[0]?.toUpperCase() ?? '')
                  .join('')}
              </span>
              <span data-part="label" className={iconOnly ? 'sr-only' : LABEL}>
                {user?.name ?? t('account')}
              </span>
              <ChevronDown aria-hidden="true" className="size-[var(--icon-size-sm)] shrink-0" />
            </button>
          )}
        />
      </div>

      <span data-part="status" role="status" aria-live="polite" className="sr-only">
        {unreadCount > 0 ? t('unreadStatus', { count: unreadCount }) : ''}
      </span>
    </header>
  );
});
