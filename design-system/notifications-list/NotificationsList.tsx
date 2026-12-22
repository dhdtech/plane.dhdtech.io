/** Notifications list: phone sheet and wide popover with unread, loading, empty and error frames. */
import {
  forwardRef,
  useCallback,
  useEffect,
  useRef,
  useState,
  type HTMLAttributes,
} from 'react';
import { createPortal } from 'react-dom';
import { Bell, CircleAlert, CircleCheck, TriangleAlert, X } from 'lucide-react';
import { Button, type ButtonProps } from '../button/Button';
import { EmptyState } from '../empty-state/EmptyState';
import { ErrorState } from '../error-state/ErrorState';
import { IconButton, type IconButtonProps } from '../icon-button/IconButton';
import { useTranslator } from '../messages';
import { Skeleton } from '../skeleton/Skeleton';
import type { Notification, NotificationSeverity } from '../types';

export interface NotificationsListProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onClose'> {
  /** The page's rows. `null` is the page's load having failed: the frame is the error one, with retry. */
  notifications?: Array<Notification> | null;
  unreadCount?: number;
  open?: boolean;
  loading?: boolean;
  /** Whether more pages of rows exist beyond the rendered rows. */
  hasMore?: boolean;
  /** Whether a further page is in flight; the footer announces the progress. */
  loadingMore?: boolean;
  onMarkAllRead?: () => void;
  onNotificationClick?: (notification: Notification) => void;
  onClose?: () => void;
  onRetry?: () => void;
  onLoadMore?: () => void;
}

/** The category's own glyph. The category is also a word, so the tone is never the icon's colour alone. */
const GLYPH: Record<Notification['category'], typeof CircleAlert> = {
  info: Bell,
  success: CircleCheck,
  warning: TriangleAlert,
  error: CircleAlert,
};

const TONE: Record<Notification['category'], string> = {
  info: 'text-info',
  success: 'text-success',
  warning: 'text-warning',
  error: 'text-error',
};

/** Severity dot colour; the severity word renders beside it so the tone is never colour alone. */
const SEVERITY_DOT: Record<NotificationSeverity, string> = {
  Low: 'bg-info',
  Medium: 'bg-warning',
  High: 'bg-error',
  Critical: 'bg-critical',
};

const FOCUS_RING =
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring focus-visible:ring-offset-[length:var(--focus-ring-offset)] ' +
  'focus-visible:ring-offset-surface-raised';

const CONTROL = `inline-flex min-h-[var(--component-field-height)] min-w-[var(--component-field-height)] shrink-0 items-center justify-center rounded-sm ${FOCUS_RING}`;

/** Above this the count renders `99+`; the exact number stays in the accessible name (badge/Badge.tsx). */
const COUNT_MAX = 99;

/** The rows the loading skeleton stands in for -- the resting list's own shape and count. */
const SKELETON_ROWS = 4;

/** Every control in the panel is §12's Button, each carrying the part it was declared to own. */
const TRIGGER_PART = { 'data-part': 'mark-all' } as ButtonProps;

/** One row's own clock: the browser locale decides the format, never a hand-built string. */
const formatter = new Intl.DateTimeFormat(undefined, { dateStyle: 'short', timeStyle: 'short' });

/**
 * Formats an ISO timestamp in the browser locale, or returns it raw when invalid.
 * @param value - ISO timestamp string.
 * @returns Formatted or raw timestamp.
 */
function readTimestamp(value: string): string {
  const at = new Date(value);
  return Number.isNaN(at.getTime()) ? value : formatter.format(at);
}

/**
 * `breakpoint.sm` as the phone boundary, read from the token the theme ships -- never a JS literal, so a
 * re-skin that moves the breakpoint moves the sheet with every `sm:` utility it already follows.
 * @returns Breakpoint width in pixels.
 */
function breakpointPx(): number {
  if (typeof document === 'undefined') return 640;
  const px = Number.parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--breakpoint-sm'));
  return Number.isFinite(px) && px > 0 ? px : 640;
}

export const NotificationsList = forwardRef<HTMLDivElement, NotificationsListProps>(function NotificationsList(
  {
    notifications,
    unreadCount = 0,
    open = false,
    loading = false,
    hasMore = false,
    loadingMore = false,
    onMarkAllRead,
    onNotificationClick,
    onClose,
    onRetry,
    onLoadMore,
    className,
    ...rest
  },
  ref,
) {
  const t = useTranslator('notifications-list');
  /** The close part: icon-only, so its name is the catalogue's word and never visible text. */
  const closePart = { 'data-part': 'close', label: t('close') } as IconButtonProps;
  const [narrow, setNarrow] = useState(false);
  // The entrance is one-shot: the panel settles once and never re-enters at rest.
  const [entered, setEntered] = useState(false);
  const markRef = useRef<HTMLButtonElement>(null);
  const firstItemRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const sentinelRef = useRef<HTMLSpanElement>(null);
  const returnRef = useRef<Element | null>(null);

  // null is the failed load; an absent prop or [] simply has nothing to show yet.
  const failed = notifications === null;
  const rows = Array.isArray(notifications) ? notifications : [];
  const isEmpty = !loading && !failed && rows.length === 0;
  const isOpen = open;
  const state = [
    isOpen ? 'open' : 'closed',
    loading ? 'loading' : '',
    loadingMore ? 'loading-more' : '',
    isEmpty ? 'empty' : '',
    failed ? 'error' : '',
  ]
    .filter(Boolean)
    .join(' ');
  const showFooter = !loading && !failed && !isEmpty && (hasMore || loadingMore);

  useEffect(() => setEntered(true), []);

  // Phone form is a modal sheet; wide form is a non-modal popover.
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const view = window.matchMedia(`(max-width: ${breakpointPx()}px)`);
    const sync = () => setNarrow(view.matches);
    sync();
    view.addEventListener('change', sync);
    return () => view.removeEventListener('change', sync);
  }, []);

  // focus.entry: mark-all or first item. focus.return: whatever opened the panel.
  useEffect(() => {
    if (!isOpen) return;
    returnRef.current = document.activeElement;
    // Focus mark-all or first item, else retry or close; a hidden control is skipped.
    const panel = panelRef.current;
    const retry = panel?.querySelector('[data-part="retry"]') as HTMLElement | null;
    const visible = (el: HTMLElement | null): el is HTMLElement => !!el && !el.hidden && el.offsetParent !== null;
    const candidates: Array<HTMLElement | null> = [markRef.current, firstItemRef.current, retry, closeRef.current];
    candidates.find(visible)?.focus();
    return () => {
      const back = returnRef.current;
      if (back instanceof HTMLElement && back.isConnected) back.focus();
    };
  }, [isOpen]);

  // open is controlled: a dismissal emits onClose and never hides the panel itself.
  const close = useCallback(() => {
    onClose?.();
  }, [onClose]);

  // The phone sheet is modal: the page behind it does not scroll while it stands.
  useEffect(() => {
    if (!isOpen || !narrow) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, [isOpen, narrow]);

  // The sentinel asks for the next page when it enters view; one request at a time.
  useEffect(() => {
    if (!isOpen || !hasMore || loadingMore || !onLoadMore) return;
    if (typeof IntersectionObserver === 'undefined') return;
    const sentinel = sentinelRef.current;
    if (!sentinel) return;
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) onLoadMore();
    });
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [isOpen, hasMore, loadingMore, onLoadMore]);

  // A press outside the panel dismisses it, except the control that opened it.
  useEffect(() => {
    if (!isOpen) return;
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null;
      const panel = panelRef.current;
      if (!target || !panel || panel.contains(target)) return;
      // Exempt only a real opener: <body> contains every target and blocks dismissal.
      const opener = returnRef.current;
      const isOpener =
        opener instanceof HTMLElement &&
        opener !== document.body &&
        opener !== document.documentElement &&
        (opener === target || opener.contains(target));
      if (isOpener) return;
      close();
    };
    document.addEventListener('pointerdown', onPointerDown, true);
    return () => document.removeEventListener('pointerdown', onPointerDown, true);
  }, [isOpen, close]);

  // Tab cycles focus inside the panel; else the aria-modal sheet handles the page.
  const trapTab = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'Tab' || !isOpen) return;
    const panel = panelRef.current!;
    const focusables = Array.from(
      panel.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
      ),
    ).filter((el) => !el.hidden && el.offsetParent !== null);
    if (focusables.length === 0) return;
    const first = focusables[0]!;
    const last = focusables[focusables.length - 1]!;
    const active = document.activeElement as HTMLElement | null;
    const inside = !!active && panel.contains(active);
    const wraps = event.shiftKey ? active === first || !inside : active === last || !inside;
    if (wraps) {
      event.preventDefault();
      (event.shiftKey ? last : first).focus();
    }
  };

  const select = useCallback(
    (row: Notification) => {
      onNotificationClick?.(row);
    },
    [onNotificationClick],
  );

  const layerRoot = typeof document === 'undefined' ? null : document.body;
  if (!layerRoot) return null;

  const panelClassName = [
    'pointer-events-auto flex w-full flex-col bg-surface-raised text-text-body shadow-lg',
    // The panel travels in and overshoots; reduce snaps it in with no offset.
    'motion-safe:transition-transform motion-safe:duration-[var(--duration-aggressive)] motion-safe:ease-[var(--easing-standard)]',
    entered ? 'translate-y-0' : 'motion-safe:translate-x-4 motion-safe:opacity-0',
    narrow ? 'h-full' : 'mt-2 h-auto max-w-[var(--component-popover-width-max)] rounded-[var(--component-panel-radius)] border-[length:var(--border-width-hairline)] border-border-default',
  ].join(' ');

  return createPortal(
    <div
      {...rest}
      ref={ref}
      className={[
        'fixed inset-0 z-[var(--layer-notifications)] flex flex-col items-stretch overflow-y-auto overscroll-contain',
        'pt-[var(--component-header-height)]',
        // Wide form is a non-modal popover: the layer is the anchor, not a wall.
        narrow ? '' : 'pointer-events-none sm:items-end sm:px-4',
        isOpen ? '' : 'hidden',
        // No rest-time loop; the press kick rides scale so it composes with transform.
        'ds-suspends',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      data-ui="notifications-list"
      data-part="root"
      data-state={state}
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          close();
          return;
        }
        trapTab(event);
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal={narrow ? true : undefined}
        aria-label={t('title')}
        className={panelClassName}
        data-part="panel"
      >
        {/* text: whole -- the heading and both controls are one line, in full. */}
        <div className="flex items-center gap-1 border-b-[length:var(--border-width-hairline)] border-border-default px-3 py-3" data-part="header">
          <span className="min-w-0 flex-1 truncate text-body font-semibold">{t('title')}</span>
          {/* "Mark all as read" is a real button, and the unread count rides on it. */}
          <Button
            {...TRIGGER_PART}
            variant="ghost"
            {...(unreadCount > 0 ? {} : { hidden: true })}
            ref={markRef}
            className={`${CONTROL} rounded-[var(--component-button-radius)] px-2 text-caption font-medium whitespace-nowrap`}
            onActivate={() => onMarkAllRead?.()}
          >
            {t('markAllRead')}
            <span
              key={unreadCount}
              aria-live="polite"
              aria-label={unreadCount > COUNT_MAX ? String(unreadCount) : undefined}
              className="ms-1 inline-flex min-w-[var(--space-5)] items-center justify-center rounded-[var(--component-badge-radius)] bg-surface-brand px-2 text-caption font-semibold text-text-on-brand whitespace-nowrap ds-digit-roll"
              data-part="badge"
            >
              {unreadCount > COUNT_MAX ? `${COUNT_MAX}+` : unreadCount}
            </span>
          </Button>
          {/* close is icon-only: its name is the built-in word, never visible text. */}
          <IconButton
            {...closePart}
            ref={closeRef}
            style="ghost"
            className="w-[var(--component-field-height)]"
            onActivate={close}
          >
            <X aria-hidden="true" focusable="false" className="size-[var(--icon-size-md)]" />
          </IconButton>
        </div>

        {/* role=list with li rows; an empty list is hidden, never left bare. */}
        <div
          role="list"
          className="flex flex-1 flex-col"
          data-part="body"
          hidden={!loading && (failed || isEmpty)}
          aria-busy={loading || undefined}
        >
          {/* loading -> skeleton rows inside the list it stands in for. */}
          {loading && (
            <li className="list-none">
              {/* Skeleton wears the row shape so loading height matches it. */}
              <div data-part="skeleton">
                {Array.from({ length: SKELETON_ROWS }).map((_, row) => (
                  <div
                    key={row}
                    className="ds-row-enter flex min-h-[var(--component-field-height)] items-start gap-3 border-b-[length:var(--border-width-hairline)] border-border-default p-3 last:border-b-0"
                    style={{ '--i': row } as React.CSSProperties}
                  >
                    <span className="mt-0.5 inline-flex size-[var(--icon-size-md)] shrink-0 items-center justify-center">
                      <Skeleton
                        variant="line"
                        className="size-full [&>[data-part=skeleton]]:size-full [&>[data-part=skeleton]]:rounded-full"
                      />
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col gap-1">
                      <Skeleton variant="line" className="w-3/4" />
                      <Skeleton variant="line" className="w-full" />
                      <Skeleton variant="line" className="w-1/2" />
                    </span>
                  </div>
                ))}
              </div>
            </li>
          )}
          {!loading &&
            rows.map((row, index) => {
            const unread = row.read === false;
            const Glyph = GLYPH[row.category] ?? GLYPH.info;
            return (
              <li
                key={row.id}
                className="group flex list-none border-b-[length:var(--border-width-hairline)] border-border-default last:border-b-0 ds-list-enter"
                data-part="item"
                data-state={unread ? 'unread' : undefined}
                style={{ '--i': Math.min(index, 8) } as React.CSSProperties}
              >
                <Button
                  bare
                  ref={index === 0 ? firstItemRef : undefined}
                  className={`flex min-h-[var(--component-field-height)] w-full items-start justify-start gap-3 rounded-none p-3 text-start text-text-body whitespace-normal hover:bg-surface-hover motion-safe:transition-transform motion-safe:duration-fast motion-safe:ease-standard motion-safe:active:scale-[var(--motion-press-scale)] ${FOCUS_RING}`}
                  onActivate={() => select(row)}
                >
                  <span className="mt-0.5 inline-flex size-[var(--icon-size-md)] shrink-0 items-center justify-center">
                    <Glyph
                      data-part="icon"
                      aria-hidden="true"
                      focusable="false"
                      className={`size-full ${TONE[row.category] ?? TONE.info}`}
                    />
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col gap-1">
                    <span className="flex items-center gap-2">
                      {/* text: single -- one line, ellipsis, whole value on title. */}
                      <span
                        className={`min-w-0 flex-1 truncate ${unread ? 'font-semibold' : ''}`}
                        data-part="title"
                        title={row.title}
                      >
                        {row.title}
                      </span>
                      {/* Unread is never colour alone: the badge carries a word. */}
                      <span
                        {...(unread ? {} : { hidden: true })}
                        className="inline-flex shrink-0 items-center gap-1.5 rounded-[var(--component-badge-radius)] bg-surface-selected px-2 text-caption font-medium text-text-body whitespace-nowrap"
                        data-part="badge"
                      >
                        {/* Only the dot pulses; the word stays at full strength. */}
                        <span
                          aria-hidden="true"
                          className={`inline-block size-2 shrink-0 rounded-full bg-indicator-unread ${unread ? 'ds-unread-beacon group-hover:[animation-play-state:paused] group-focus-within:[animation-play-state:paused]' : ''}`}
                        />
                        {t('unread')}
                      </span>
                    </span>
                    {/* text: wrap -- breaks between words, never cut. */}
                    <span className="text-caption break-words whitespace-normal" data-part="description" hidden={!row.description}>
                      {row.description}
                    </span>
                    <span className="flex flex-wrap items-center gap-2 text-caption text-text-muted">
                      {row.severity ? (
                        <span
                          className="inline-flex items-center gap-1 whitespace-nowrap"
                          data-severity={row.severity}
                        >
                          <span
                            aria-hidden="true"
                            className={`inline-block size-2 shrink-0 rounded-full ${SEVERITY_DOT[row.severity] ?? SEVERITY_DOT.Low}`}
                          />
                          {row.severity}
                        </span>
                      ) : null}
                      <span className="whitespace-nowrap" data-part="category">
                        {t(row.category === 'error' ? 'errorCategory' : row.category)}
                      </span>
                      <span className="whitespace-nowrap" data-part="timestamp">
                        {readTimestamp(row.timestamp)}
                      </span>
                    </span>
                  </span>
                </Button>
              </li>
            );
          })}
        </div>

        {/* empty -> one line, in full. */}
        <div className="p-4 ds-total-roll" data-part="empty" hidden={!isEmpty}>
          <EmptyState title={t('empty')} />
        </div>

        {/* footer -> infinite-scroll sentinel, load control and live progress. */}
        <div
          className="flex flex-col items-center gap-2 border-t-[length:var(--border-width-hairline)] border-border-default p-3"
          hidden={!showFooter}
        >
          <span ref={sentinelRef} aria-hidden="true" className="h-px w-full" />
          {loadingMore ? (
            <span role="status" aria-live="polite" className="text-caption text-text-muted">
              {t('loadingMore')}
            </span>
          ) : hasMore ? (
            <Button
              variant="ghost"
              size="sm"
              className={`${CONTROL} px-3 text-caption`}
              onActivate={() => onLoadMore?.()}
            >
              {t('loadMore')}
            </Button>
          ) : null}
        </div>

        {/* error -> the message wraps and offers its retry. */}
        <div className="p-4 ds-total-roll" data-part="error" hidden={!failed}>
          <ErrorState message={t('error')} retryPart="retry" onRetry={() => onRetry?.()} />
        </div>
      </div>
    </div>,
    layerRoot,
  );
});
