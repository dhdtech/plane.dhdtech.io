/** Workspace, user and help menu surface: switcher, profile, command trigger, inbox badge and nav items. */
import {
  forwardRef,
  useEffect,
  useMemo,
  useRef,
  useState,
  type HTMLAttributes,
  type MouseEvent,
} from 'react';
import { Check, ChevronDown, HelpCircle, Inbox } from 'lucide-react';
import { Icon } from '../icon/Icon';
import { Menu } from '../menu/Menu';
import { useTranslator } from '../messages';
import type { MenuItem } from '../types';

/** One workspace the host offers in the switcher; `entitled` is the host's access flag, never inferred. */
export interface WorkspaceOption {
  id: string;
  name: string;
  icon: string | null;
  active: boolean;
  entitled: boolean;
}

/** The signed-in user's profile block. */
export interface UserProfile {
  name: string;
  email: string;
  avatar: string | null;
}

export interface WorkspaceMenuProps extends HTMLAttributes<HTMLDivElement> {
  workspace?: WorkspaceOption | null;
  workspaces?: Array<WorkspaceOption>;
  user?: UserProfile | null;
  userItems?: Array<MenuItem>;
  helpItems?: Array<MenuItem>;
  unreadCount?: number;
  activeId?: string | null;
  disabled?: boolean;
  /** Host-supplied entitlement map keyed by item id; `false` hides the item without library inference. */
  entitlements?: Record<string, boolean>;
  onCommand?: () => void;
  onInbox?: () => void;
  onNavigate?: (id: string) => void;
  onSwitchWorkspace?: (id: string) => void;
}

const DEFAULT_WORKSPACES: Array<WorkspaceOption> = [];
const DEFAULT_MENU_ITEMS: Array<MenuItem> = [];
const FOCUS =
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring focus-visible:ring-offset-[length:var(--focus-ring-offset)] focus-visible:ring-offset-surface-default';
const TARGET = 'min-h-[var(--component-field-height)] min-w-[var(--component-field-height)]';
const ROW = `flex w-full min-w-0 cursor-pointer items-center gap-2 rounded-md px-2 text-body text-text-body hover:bg-surface-hover aria-current:bg-surface-selected aria-current:font-medium aria-current:text-text-heading aria-disabled:cursor-not-allowed aria-disabled:[opacity:var(--opacity-disabled)] ${TARGET} ${FOCUS}`;
const CONTROL = `inline-flex ${TARGET} min-w-0 cursor-pointer items-center justify-center gap-2 rounded-md px-2 text-body text-text-body hover:bg-surface-hover disabled:cursor-not-allowed disabled:[opacity:var(--opacity-disabled)] ${FOCUS}`;
const PANEL =
  'relative flex flex-col gap-1 rounded-md border-[length:var(--border-width-hairline)] border-border-card bg-surface-raised p-1 shadow-md';
const BADGE =
  'ms-auto inline-flex min-h-[var(--component-badge-size)] min-w-[var(--component-badge-size)] items-center justify-center rounded-[var(--component-badge-radius)] bg-surface-brand px-1 text-badge font-semibold text-text-on-brand';

/**
 * Accept only safe destinations: relative paths and http(s)/mailto/tel.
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
 * §NAV-03 — the workspace/user/help menu surface. It composes the library Menu for the help entries and
 * renders the workspace switcher, profile, command trigger, inbox trigger with an unread badge (hidden at
 * zero), and active/disabled/hover navigation rows. Entitlements and access flags are host-supplied.
 */
export const WorkspaceMenu = forwardRef<HTMLDivElement, WorkspaceMenuProps>(function WorkspaceMenu(
  {
    workspace = null,
    workspaces = DEFAULT_WORKSPACES,
    user = null,
    userItems = DEFAULT_MENU_ITEMS,
    helpItems = DEFAULT_MENU_ITEMS,
    unreadCount = 0,
    activeId = null,
    disabled = false,
    entitlements,
    onCommand,
    onInbox,
    onNavigate,
    onSwitchWorkspace,
    className,
    ...rest
  },
  ref,
) {
  const t = useTranslator('workspace-menu');
  const rootRef = useRef<HTMLDivElement | null>(null);
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [live, setLive] = useState('');

  useEffect(() => {
    if (!switcherOpen && unreadCount <= 0) return;
    setLive(unreadCount > 0 ? t('unreadStatus', { count: unreadCount }) : '');
  }, [unreadCount, switcherOpen, t]);

  useEffect(() => {
    if (!switcherOpen) return;
    const onDown = (event: Event) => {
      const target = event.target as Node | null;
      if (target && rootRef.current?.contains(target)) return;
      setSwitcherOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setSwitcherOpen(false);
    };
    document.addEventListener('pointerdown', onDown, true);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown, true);
      document.removeEventListener('keydown', onKey);
    };
  }, [switcherOpen]);

  const allowed = (id: string): boolean => entitlements?.[id] !== false;
  const visibleUserItems = useMemo(() => userItems.filter((item) => allowed(item.id)), [userItems, entitlements]);
  const visibleHelpItems = useMemo(() => helpItems.filter((item) => allowed(item.id)), [helpItems, entitlements]);
  const active = activeId !== null;
  const states = [active ? 'active' : null, disabled ? 'disabled' : null].filter(Boolean).join(' ');

  const openItem = (event: MouseEvent<HTMLAnchorElement>, item: MenuItem) => {
    if (item.disabled || disabled) {
      event.preventDefault();
      return;
    }
    const href = safeHref(item.href);
    if (!href) event.preventDefault();
    onNavigate?.(item.id);
  };

  return (
    <div
      {...rest}
      ref={(node) => {
        rootRef.current = node;
        if (typeof ref === 'function') ref(node);
        else if (ref) ref.current = node;
      }}
      data-ui="workspace-menu"
      data-part="root"
      data-state={states || undefined}
      className={['relative flex w-full flex-col gap-2 p-2', className].filter(Boolean).join(' ')}
    >
      <nav role="navigation" aria-label={(rest['aria-label'] as string | undefined) ?? t('label')} className="flex flex-col gap-2">
        <div data-part="group" className="flex flex-col gap-1">
          <button
            type="button"
            data-part="trigger"
            aria-label={t('workspaceButton', { name: workspace?.name ?? t('workspace') })}
            aria-haspopup="listbox"
            aria-expanded={switcherOpen}
            disabled={disabled}
            onClick={() => setSwitcherOpen((open) => !open)}
            className={CONTROL}
          >
            {workspace?.icon ? (
              <Icon name={workspace.icon} size="md" data-part="icon" aria-hidden="true" className="shrink-0" />
            ) : null}
            <span data-part="label" className="min-w-0 flex-1 truncate text-start">
              {workspace?.name ?? t('workspace')}
            </span>
            <ChevronDown aria-hidden="true" className="size-[var(--icon-size-sm)] shrink-0" />
          </button>

          <div data-part="panel" role="listbox" aria-label={t('switchWorkspace')} hidden={!switcherOpen} className={PANEL}>
            {workspaces.map((option) => {
              const entitled = option.entitled;
              return (
                <button
                  key={option.id}
                  type="button"
                  data-part="choice"
                  role="option"
                  aria-selected={option.active}
                  aria-disabled={!entitled || disabled ? true : undefined}
                  disabled={!entitled || disabled}
                  onClick={() => {
                    setSwitcherOpen(false);
                    onSwitchWorkspace?.(option.id);
                  }}
                  className={ROW}
                >
                  {option.icon ? (
                    <Icon name={option.icon} size="md" data-part="icon" aria-hidden="true" className="shrink-0" />
                  ) : null}
                  <span data-part="label" className="min-w-0 flex-1 truncate text-start">
                    {option.name}
                  </span>
                  {option.active ? <Check aria-hidden="true" className="size-[var(--icon-size-sm)] shrink-0" /> : null}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            data-part="search"
            aria-label={t('command')}
            disabled={disabled}
            onClick={onCommand}
            className={CONTROL}
          >
            <Icon name="search" size="md" data-part="icon" aria-hidden="true" className="shrink-0" />
            <span data-part="label" className="min-w-0 flex-1 truncate text-start">
              {t('command')}
            </span>
          </button>

          <button
            type="button"
            data-part="inbox"
            aria-label={unreadCount > 0 ? t('inboxUnread', { count: unreadCount }) : t('inbox')}
            disabled={disabled}
            onClick={onInbox}
            className={CONTROL}
          >
            <Inbox aria-hidden="true" className="size-[var(--icon-size-md)] shrink-0" />
            <span data-part="label" className="min-w-0 flex-1 truncate text-start">
              {t('inbox')}
            </span>
            <span data-part="badge" aria-hidden="true" hidden={unreadCount <= 0} className={BADGE}>
              {unreadCount > 99 ? '99+' : unreadCount}
            </span>
          </button>
          <span data-part="status" role="status" aria-live="polite" className="sr-only">
            {live}
          </span>
        </div>

        <div data-part="group" className="flex flex-col gap-1 border-t border-border-default pt-2">
          <div className="flex min-h-[var(--component-field-height)] items-center gap-2 px-2">
            <span
              aria-hidden="true"
              className="inline-flex size-[var(--space-8)] shrink-0 items-center justify-center rounded-full bg-surface-raised text-caption font-semibold text-text-heading"
            >
              {(user?.name ?? t('user'))
                .split(/\s+/)
                .filter(Boolean)
                .slice(0, 2)
                .map((word) => word[0]?.toUpperCase() ?? '')
                .join('')}
            </span>
            <span className="flex min-w-0 flex-1 flex-col">
              <span data-part="label" className="min-w-0 truncate text-body font-medium text-text-heading">
                {user?.name ?? t('user')}
              </span>
              {user?.email ? (
                <span data-part="label" className="min-w-0 truncate text-caption text-text-muted">
                  {user.email}
                </span>
              ) : null}
            </span>
          </div>

          {visibleUserItems.map((item) => {
            const href = !item.disabled && !disabled ? safeHref(item.href) : undefined;
            const itemActive = item.id === activeId;
            return (
              <a
                key={item.id}
                data-part="item"
                data-state={[itemActive ? 'active' : null, item.disabled || disabled ? 'disabled' : null]
                  .filter(Boolean)
                  .join(' ') || undefined}
                href={href}
                aria-current={itemActive ? 'page' : undefined}
                aria-disabled={item.disabled || disabled ? true : undefined}
                tabIndex={item.disabled || disabled ? -1 : 0}
                onClick={(event) => openItem(event, item)}
                className={ROW}
              >
                {item.icon ? (
                  <Icon name={item.icon} size="md" data-part="icon" aria-hidden="true" className="shrink-0" />
                ) : null}
                <span data-part="label" className="min-w-0 flex-1 truncate">
                  {item.label}
                </span>
                {item.shortcut ? <span className="shrink-0 text-caption text-text-muted">{item.shortcut}</span> : null}
              </a>
            );
          })}

          <Menu
            items={visibleHelpItems}
            label={t('help')}
            trigger={(binding) => (
              <button
                {...binding}
                type="button"
                data-part="trigger"
                className={CONTROL}
                onClick={() => binding.onClick()}
              >
                <HelpCircle aria-hidden="true" className="size-[var(--icon-size-md)] shrink-0" />
                <span data-part="label" className="min-w-0 flex-1 truncate text-start">
                  {t('help')}
                </span>
              </button>
            )}
          />
        </div>
      </nav>
    </div>
  );
});
