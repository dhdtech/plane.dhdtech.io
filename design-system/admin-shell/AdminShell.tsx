/** Admin shell composition: navigation rail, header, breadcrumbs, page wrapper, access states and density. */
import { forwardRef, useEffect, useId, useRef, useState, type HTMLAttributes, type ReactNode } from 'react';
import { Menu, PanelLeftClose, PanelLeftOpen, X } from 'lucide-react';
import type { BreadcrumbItem } from '../types';
import { translatorFor } from '../messages';

/** A leaf entry in the admin navigation rail. */
export interface AdminNavItem {
  id: string;
  label: string;
  current?: boolean;
}

export interface AdminShellProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title' | 'children'> {
  navItems: Array<AdminNavItem>;
  navLabel?: string | null;
  title?: string | null;
  breadcrumbs?: Array<BreadcrumbItem> | null;
  children?: ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  collapsed?: boolean;
  onCollapsedChange?: (collapsed: boolean) => void;
  loading?: boolean;
  denied?: boolean;
  denyTitle?: string | null;
  denyDescription?: string | null;
  redirectHref?: string | null;
  redirectLabel?: string | null;
  redirectTargetId?: string | null;
  onNavigate?: (id: string) => void;
  density?: 'comfortable' | 'compact';
  skipLabel?: string | null;
}

const FOCUS =
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring ' +
  'focus-visible:ring-offset-[length:var(--focus-ring-offset)] focus-visible:ring-offset-surface-default';
const BTN =
  `inline-flex min-h-[var(--component-field-height)] min-w-[var(--component-field-height)] shrink-0 items-center justify-center ` +
  `rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised px-2 text-body text-text-body ${FOCUS} ` +
  'disabled:cursor-not-allowed disabled:opacity-[var(--opacity-disabled)]';
const ITEM =
  `flex min-h-[var(--component-field-height)] w-full min-w-0 items-center gap-2 rounded-md px-3 text-start text-body ${FOCUS} ` +
  'aria-[current=page]:bg-surface-selected aria-[current=page]:font-medium';
const LINK =
  `inline-flex min-h-[var(--component-field-height)] items-center rounded-md px-3 text-body text-text-link underline ${FOCUS}`;

/**
 * Only safe link protocols leave the component as an href: http, https, mailto or tel, plus same-origin paths.
 * @param href - Candidate redirect target.
 * @returns The trimmed href when safe, otherwise null.
 */
function safeHref(href: string | null | undefined): string | null {
  const value = href?.trim();
  if (!value) return null;
  if (value.startsWith('/') || value.startsWith('#')) return value;
  try {
    const url = new URL(value);
    return ['http:', 'https:', 'mailto:', 'tel:'].includes(url.protocol) ? value : null;
  } catch {
    return null;
  }
}

export const AdminShell = forwardRef<HTMLDivElement, AdminShellProps>(function AdminShell(
  {
    navItems = [],
    navLabel = null,
    title = null,
    breadcrumbs = null,
    children,
    open,
    onOpenChange,
    collapsed,
    onCollapsedChange,
    loading = false,
    denied = false,
    denyTitle = null,
    denyDescription = null,
    redirectHref = null,
    redirectLabel = null,
    redirectTargetId = null,
    onNavigate,
    density = 'comfortable',
    skipLabel = null,
    className,
    ...rest
  },
  ref,
) {
  const t = translatorFor('admin-shell');
  const baseId = useId().replace(/[^a-zA-Z0-9]/g, '');
  const navId = `${baseId}-nav`;
  const mainId = `${baseId}-main`;
  const [innerOpen, setInnerOpen] = useState(false);
  const [innerCollapsed, setInnerCollapsed] = useState(false);
  const isOpen = open !== undefined ? open : innerOpen;
  const isCollapsed = collapsed !== undefined ? collapsed : innerCollapsed;
  const railRef = useRef<HTMLElement | null>(null);
  const menuToggleRef = useRef<HTMLButtonElement | null>(null);
  const deniedHeadingRef = useRef<HTMLHeadingElement | null>(null);

  const changeOpen = (next: boolean) => {
    if (open === undefined) setInnerOpen(next);
    onOpenChange?.(next);
  };
  const changeCollapsed = (next: boolean) => {
    if (collapsed === undefined) setInnerCollapsed(next);
    onCollapsedChange?.(next);
  };

  // Mobile sidebar: outside click and Escape close it and return focus to the menu toggle.
  useEffect(() => {
    if (!isOpen) return;
    const outside = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (!target) return;
      if (railRef.current?.contains(target) || menuToggleRef.current?.contains(target)) return;
      if (open === undefined) setInnerOpen(false);
      onOpenChange?.(false);
      menuToggleRef.current?.focus({ preventScroll: true });
    };
    const key = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      if (open === undefined) setInnerOpen(false);
      onOpenChange?.(false);
      menuToggleRef.current?.focus({ preventScroll: true });
    };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('keydown', key);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('keydown', key);
    };
  }, [isOpen, open, onOpenChange]);

  // Access denied: focus the host-provided target when present, otherwise the denial heading.
  useEffect(() => {
    if (!denied) return;
    const target = redirectTargetId ? document.getElementById(redirectTargetId) : null;
    if (target && typeof (target as HTMLElement).focus === 'function') {
      (target as HTMLElement).focus({ preventScroll: true });
      return;
    }
    deniedHeadingRef.current?.focus({ preventScroll: true });
  }, [denied, redirectTargetId]);

  const states = [
    loading ? 'loading' : '',
    denied ? 'denied' : '',
    isCollapsed ? 'collapsed' : '',
    isOpen ? 'open' : '',
  ]
    .filter(Boolean)
    .join(' ');
  const compact = density === 'compact';
  const href = safeHref(redirectHref);
  const lastCrumb = (breadcrumbs ?? []).length - 1;
  const railClass = [
    'flex min-w-0 shrink-0 flex-col gap-[var(--space-2)] border-e-[length:var(--border-width-hairline)] border-border-default bg-surface-raised',
    compact ? 'p-[var(--space-1)]' : 'p-[var(--space-2)]',
    isCollapsed ? 'md:w-[var(--component-sidebar-size-collapsed)]' : 'md:w-[var(--component-sidebar-size-expanded)]',
    isOpen
      ? 'max-md:fixed max-md:inset-y-0 max-md:start-0 max-md:z-[var(--layer-drawer)] max-md:w-[var(--component-sidebar-size-expanded)] max-md:max-w-full max-md:shadow-lg'
      : 'max-md:hidden',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div
      {...rest}
      ref={ref}
      role="region"
      aria-label={t('regionLabel')}
      data-ui="admin-shell"
      data-part="root"
      data-state={states || undefined}
      data-density={density}
      className={[
        'flex min-h-screen w-full min-w-0 flex-col bg-surface-default text-text-body',
        compact ? 'gap-[var(--space-1)]' : 'gap-[var(--space-2)]',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <a
        href={`#${mainId}`}
        data-part="skip-link"
        className={`sr-only focus:not-sr-only focus:static focus:inline-flex focus:min-h-[var(--component-field-height)] focus:items-center focus:rounded-md focus:bg-surface-raised focus:px-3 focus:text-text-link focus:underline ${FOCUS}`}
      >
        {skipLabel ?? t('skipToContent')}
      </a>

      <header
        data-part="header"
        className={[
          'flex w-full min-w-0 items-center gap-2 border-b-[length:var(--border-width-hairline)] border-border-default bg-surface-raised',
          compact ? 'px-[var(--space-2)] py-[var(--space-1)]' : 'px-[var(--space-4)] py-[var(--space-2)]',
        ].join(' ')}
      >
        <button
          ref={menuToggleRef}
          type="button"
          data-part="menu-toggle"
          className={`${BTN} md:hidden`}
          aria-label={isOpen ? t('closeMenu') : t('openMenu')}
          aria-expanded={isOpen}
          aria-controls={navId}
          onClick={() => changeOpen(!isOpen)}
        >
          {isOpen ? <X aria-hidden="true" focusable="false" className="size-[var(--icon-size-md)]" /> : <Menu aria-hidden="true" focusable="false" className="size-[var(--icon-size-md)]" />}
        </button>
        <h1 data-part="title" className="min-w-0 break-words text-heading font-semibold">
          {title}
        </h1>
      </header>

      <div className="flex min-h-0 w-full min-w-0 flex-1">
        <nav ref={railRef} id={navId} data-part="rail" aria-label={navLabel ?? t('navigation')} className={railClass}>
          <div className="flex items-center justify-between gap-1">
            <button
              type="button"
              data-part="toggle"
              className={BTN}
              aria-label={isCollapsed ? t('expandNav') : t('collapseNav')}
              aria-expanded={!isCollapsed}
              onClick={() => changeCollapsed(!isCollapsed)}
            >
              {isCollapsed ? (
                <PanelLeftOpen aria-hidden="true" focusable="false" className="size-[var(--icon-size-md)]" />
              ) : (
                <PanelLeftClose aria-hidden="true" focusable="false" className="size-[var(--icon-size-md)]" />
              )}
            </button>
          </div>
          <ul className="flex min-w-0 flex-col gap-1">
            {navItems.map((item) => (
              <li key={item.id} className="min-w-0">
                <button
                  type="button"
                  data-part="item"
                  aria-current={item.current ? 'page' : undefined}
                  aria-label={item.label}
                  className={ITEM}
                  onClick={() => onNavigate?.(item.id)}
                >
                  <span data-part="label" className={isCollapsed ? 'sr-only' : 'min-w-0 break-words'}>
                    {item.label}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex min-w-0 flex-1 flex-col">
          <nav
            data-part="breadcrumbs"
            aria-label={t('breadcrumb')}
            className={compact ? 'px-[var(--space-2)] py-[var(--space-1)]' : 'px-[var(--space-4)] py-[var(--space-2)]'}
          >
            <ol className="flex min-w-0 flex-wrap items-center gap-1 text-caption text-text-muted">
              {(breadcrumbs ?? []).map((crumb, index) => (
                <li
                  key={`${crumb.label}-${index}`}
                  data-part="path-item"
                  aria-current={index === lastCrumb ? 'page' : undefined}
                  className="min-w-0 break-words"
                >
                  {index > 0 ? (
                    <span aria-hidden="true" className="px-1">
                      /
                    </span>
                  ) : null}
                  {crumb.href && index !== lastCrumb && safeHref(crumb.href) ? (
                    <a href={safeHref(crumb.href) ?? undefined} className={`rounded-sm text-text-link underline ${FOCUS}`}>
                      {crumb.label}
                    </a>
                  ) : (
                    <span className="break-words">{crumb.label}</span>
                  )}
                </li>
              ))}
            </ol>
          </nav>

          {denied ? (
            <section
              data-part="denied"
              role="alert"
              className="m-[var(--space-4)] flex min-w-0 flex-col items-start gap-[var(--space-3)] rounded-lg border-[length:var(--border-width-hairline)] border-border-default bg-surface-default p-[var(--space-4)]"
            >
              <h2
                ref={deniedHeadingRef}
                tabIndex={-1}
                className="m-0 break-words text-heading font-semibold outline-none"
              >
                {denyTitle ?? t('deniedTitle')}
              </h2>
              <p className="m-0 break-words text-body">{denyDescription ?? t('deniedDescription')}</p>
              {href ? (
                <a href={href} className={LINK}>
                  {redirectLabel ?? t('redirect')}
                </a>
              ) : null}
            </section>
          ) : loading ? (
            <div
              data-part="skeleton"
              role="status"
              aria-live="polite"
              className="flex min-h-[var(--size-12)] w-full flex-col gap-[var(--space-2)] p-[var(--space-4)]"
            >
              <span aria-hidden="true" className="h-[var(--space-4)] w-1/2 rounded-md bg-surface-sunken" />
              <span aria-hidden="true" className="h-[var(--space-4)] w-full rounded-md bg-surface-sunken" />
              <span className="sr-only">{t('loading')}</span>
            </div>
          ) : (
            <main
              id={mainId}
              data-part="content"
              className={compact ? 'min-w-0 flex-1 p-[var(--space-2)]' : 'min-w-0 flex-1 p-[var(--space-4)]'}
            >
              {children}
            </main>
          )}
        </div>
      </div>
    </div>
  );
});
