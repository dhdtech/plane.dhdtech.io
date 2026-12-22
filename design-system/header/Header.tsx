/** Application header: brand, navigation and actions, sticky at layer.sticky. */
import { forwardRef, useEffect, useRef, useState, type CSSProperties, type HTMLAttributes, type ReactNode } from 'react';
import { Bell, Menu as MenuGlyph, MoreHorizontal } from 'lucide-react';
import { Button } from '../button/Button';
import { Logo } from '../logo/Logo';
import { MenuBar } from '../menu-bar/MenuBar';
import { translatorFor } from '../messages';
import type { MenuItem } from '../types';

/** §25 — the header's three surface variants. `primary` is the default sticky app chrome. */
export type HeaderVariant = 'primary' | 'secondary' | 'tertiary';

/**
 * §25 — the app header: the brand, the nav and the actions, sticky at `layer.sticky`. Its nav is a
 * §41 bar at the top placement, never a second header-nav implementation.
 */
export interface HeaderProps extends Omit<HTMLAttributes<HTMLElement>, 'children'> {
  /** Surface variant: primary (app chrome), secondary (raised section header) or tertiary (transparent). */
  variant?: HeaderVariant;
  /** With `menuToggle` the collapsed menu opens the §40 sidebar through `onMenuToggle`. */
  menuToggle?: boolean;
  /** The brand link's accessible name; unset, it comes from the composed logo's own alt. */
  brandLabel?: string;
  /** The caller's nav links (`data-part="item"`) and extra controls, composed into the header. */
  children?: ReactNode;
  onMenuToggle?: (open: boolean) => void;
  /** The nav links the composed §41 bar renders; empty, the bar draws no items. */
  items?: MenuItem[];
  /** The unread count the notifications trigger carries; `0` (the default) hides the badge. */
  unreadCount?: number;
}

// Padded at top: sticky row owns the notch; never grows past one row.
const ROOT = [
  'sticky top-0 z-[var(--layer-sticky)] flex min-h-[var(--component-header-height)] w-full max-w-full items-center gap-2',
  'border-b-[length:var(--border-width-hairline)] border-border-default bg-[var(--color-surface-overlay)] px-3 pt-[env(safe-area-inset-top)]',
  // Header travels down on mount; rest brightness breath is opt-in.
  'ds-action-breathe [animation-duration:var(--duration-cinematic)]',
].join(' ');
const VARIANT: Record<HeaderVariant, string> = {
  primary: ROOT,
  secondary: ROOT.replace('bg-[var(--color-surface-overlay)]', 'bg-[var(--color-surface-raised)]'),
  tertiary: ROOT.replace('border-b-[length:var(--border-width-hairline)] border-border-default bg-[var(--color-surface-overlay)]', 'border-b-0 bg-transparent'),
};
const BODY = 'flex min-h-[var(--component-field-height)] w-full min-w-0 flex-1 items-center gap-2';
const BRAND = [
  // Brand keeps the 44x44 floor whatever the logo's own width is.
  'inline-flex min-h-[var(--component-field-height)] min-w-[var(--component-field-height)] shrink-0 items-center justify-center rounded-md text-text-heading',
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring focus-visible:ring-offset-[length:var(--focus-ring-offset)]',
  'focus-visible:ring-offset-surface-default',
  'motion-safe:transition-transform duration-fast ease-standard  motion-safe:active:scale-[var(--motion-press-scale)]',
].join(' ');
// Nav is never hidden: below sm the §41 bar owns its own phone sheet.
const GROUP = 'flex min-w-0 flex-1 items-center gap-1';
const ACTIONS = 'ms-auto flex shrink-0 items-center gap-2';
// Controls are the library's ghost button; only a width floor is added.
const CONTROL = 'min-w-[var(--component-field-height)] shrink-0 cursor-pointer';
// The icon part is a real slot in every frame, sized to the glyph.
const ICON_SLOT = 'inline-flex size-[var(--size-6)] shrink-0 items-center justify-center';
const ICON = 'size-[var(--icon-size-md)] shrink-0';
const BADGE = [
  // Box and leading come from size and type tokens, not literals.
  'absolute -end-0.5 -top-0.5 inline-flex min-h-[var(--component-badge-size)] min-w-[var(--component-badge-size)] items-center justify-center rounded-[var(--component-badge-radius)]',
  // Count is the brand pill; text-badge carries its type size and line-height.
  'bg-surface-brand px-1 text-badge font-semibold text-text-on-brand',
  // The count lands with an overshoot: `scale(0) -> 1.25 -> 1`, then holds.
  'ds-check-pop',
].join(' ');

let headerInstances = 0;

/** `breakpoint.sm` as the phone boundary, read from the token the theme ships.
 *
 * @returns Phone breakpoint in pixels.
 */
function breakpointPx(): number {
  if (typeof document === 'undefined') return 640;
  const px = Number.parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--breakpoint-sm'));
  return Number.isFinite(px) && px > 0 ? px : 640;
}

/** The narrow frame, where the brand switches to the mark. The FIRST paint already knows the frame --
 *  a post-paint correction would flash the full wordmark and collapse it at every mobile width.
 *
 * @returns Whether the viewport is below the phone breakpoint.
 */
function useNarrow(): boolean {
  const [narrow, setNarrow] = useState(
    () => typeof window !== 'undefined' && window.matchMedia(`(max-width: ${breakpointPx()}px)`).matches,
  );
  useEffect(() => {
    const mql = window.matchMedia(`(max-width: ${breakpointPx()}px)`);
    const onChange = () => setNarrow(mql.matches);
    onChange();
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }, []);
  return narrow;
}

export const Header = forwardRef<HTMLElement, HeaderProps>(function Header(
  { variant = 'primary', menuToggle = false, brandLabel, children, onMenuToggle, items = [], unreadCount = 0, className, ...rest },
  ref,
) {
  const t = translatorFor('header');
  const narrow = useNarrow();
  const [menuOpen, setMenuOpen] = useState(false);
  // Each region is a real disclosure; its open state backs aria-expanded.
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  // One id per instance so aria-controls never collides across headers.
  const instanceId = useRef<string | null>(null);
  if (instanceId.current === null) instanceId.current = `header-${(headerInstances += 1)}`;
  const sidebarId = `${instanceId.current}-sidebar`;
  const notificationsId = `${instanceId.current}-notifications`;
  const moreId = `${instanceId.current}-more`;
  // Brand alt: brandLabel, else document title; never invented.
  const brandName = brandLabel ?? (typeof document === 'undefined' ? '' : document.title);
  const rootClassName = [VARIANT[variant], className].filter(Boolean).join(' ');

  return (
    <header {...rest} ref={ref} data-ui="header" data-part="root" data-variant={variant} role="banner" className={rootClassName}>
      {/* First in reading order when the page supplies the toggle. */}
      {menuToggle && (
        <Button
          variant="ghost"
          size="sm"
          data-part="menu-toggle"
          aria-label={t('menu')}
          aria-expanded={menuOpen}
          aria-controls={sidebarId}
          className={`${CONTROL} ds-row-enter`}
          style={{ '--i': 0 } as CSSProperties}
          onActivate={() => {
            const next = !menuOpen;
            setMenuOpen(next);
            onMenuToggle?.(next);
          }}
        >
          <span data-part="icon" className={ICON_SLOT}>
            <MenuGlyph aria-hidden="true" className={ICON} focusable={false} />
          </span>
        </Button>
      )}

      <div data-part="body" className={BODY}>
        {/* Logo renders full on wide, mark on narrow, with its text fallback. */}
        <a data-part="brand" href="/" aria-label={brandLabel} className={BRAND}>
          <Logo variant={narrow ? 'mark' : 'full'} alt={brandName} />
        </a>

        {/* Plain shell, not a landmark: the §41 bar is the one navigation landmark. */}
        <div data-part="group" className={GROUP}>
          {/* Bar renders at every width and owns its own sheet and landmark name. */}
          {/* Empty bar would still consume room and squeeze caller children. */}
          {items.length > 0 ? <MenuBar placement="top" items={items} aria-label={t('menu')} className="pt-0!" /> : null}
          {children}
        </div>

        <div data-part="actions" className={ACTIONS}>
          {/* The active held state is the Button primitive's own. */}
          <Button
            variant="ghost"
            size="sm"
            data-part="trigger"
            aria-label={unreadCount > 0 ? `${t('notifications')}, ${unreadCount}` : t('notifications')}
            aria-expanded={notificationsOpen}
            aria-controls={notificationsId}
            className={`${CONTROL} ds-row-enter`}
            style={{ '--i': 2 } as CSSProperties}
            onActivate={() => setNotificationsOpen((open) => !open)}
          >
            <span data-part="icon" className={ICON_SLOT}>
              <Bell aria-hidden="true" className={ICON} focusable={false} />
            </span>
            <span data-part="badge" className={BADGE} hidden={unreadCount === 0}>
              {unreadCount}
            </span>
          </Button>
          <Button
            variant="ghost"
            size="sm"
            data-part="trigger"
            aria-label={t('more')}
            aria-expanded={moreOpen}
            aria-controls={moreId}
            className={`${CONTROL} ds-row-enter`}
            style={{ '--i': 3 } as CSSProperties}
            onActivate={() => setMoreOpen((open) => !open)}
          >
            <span data-part="icon" className={ICON_SLOT}>
              <MoreHorizontal aria-hidden="true" className={ICON} focusable={false} />
            </span>
          </Button>
        </div>
      </div>

      {/* aria-controls targets real regions; the page mounts its content. */}
      <div id={sidebarId} hidden={!menuOpen} />
      <div id={notificationsId} hidden={!notificationsOpen} />
      <div id={moreId} hidden={!moreOpen} />
    </header>
  );
});
