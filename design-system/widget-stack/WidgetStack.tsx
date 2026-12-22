/** Collapsible detail widget stack with host-supplied visibility/collapse state and action row. */
import {
  forwardRef,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type HTMLAttributes,
  type ReactNode,
} from 'react';
import { Button } from '../button/Button';
import { translatorFor } from '../messages';

export interface WidgetItem {
  id: string;
  title: string;
  count: number;
  collapsed: boolean;
  serviceType: 'work-item' | 'epic' | 'any';
}

export interface WidgetStackProps extends Omit<HTMLAttributes<HTMLElement>, 'title'> {
  label?: string | null;
  widgets: Array<WidgetItem>;
  visibleIds?: Array<string> | null;
  serviceType?: 'work-item' | 'epic';
  modal?: ReactNode;
  modalOpen?: boolean;
  loading?: boolean;
  error?: string | null;
  renderWidget?: (widget: WidgetItem) => ReactNode;
  onCollapseChange?: (event: { id: string; collapsed: boolean }) => void;
  onVisibilityChange?: (ids: Array<string>) => void;
  onReset?: () => void;
  onAddExisting?: () => void;
  onCreate?: () => void;
  onRetry?: () => void;
  onModalClose?: () => void;
}

const RING =
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring focus-visible:ring-offset-[length:var(--focus-ring-offset)] focus-visible:ring-offset-surface-raised';
const ROOT = 'relative flex w-full min-w-0 flex-col gap-3 text-text-body';
const HEADER = 'flex w-full min-w-0 flex-wrap items-center justify-between gap-2';
const TITLE = 'text-body font-semibold text-text-heading';
const ACTION_ROW = 'flex flex-wrap items-center gap-2';
const BTN =
  'min-h-[var(--component-field-height)] min-w-[var(--component-field-height)] cursor-pointer rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised px-3 text-caption text-text-body hover:bg-surface-hover disabled:cursor-not-allowed disabled:opacity-[var(--opacity-disabled)]';
const GHOST =
  'min-h-[var(--component-field-height)] min-w-[var(--component-field-height)] cursor-pointer rounded-md px-2 text-caption text-text-muted hover:bg-surface-hover disabled:cursor-not-allowed disabled:opacity-[var(--opacity-disabled)]';
const WIDGET =
  'flex w-full min-w-0 flex-col gap-2 rounded-lg border-[length:var(--border-width-hairline)] border-border-card bg-surface-raised p-3';
const WIDGET_HEAD = 'flex w-full min-w-0 items-center gap-2';
const WIDGET_TITLE = 'min-w-0 flex-1 truncate text-caption font-semibold text-text-heading';
const COUNT =
  'inline-flex min-h-[var(--size-8)] min-w-[var(--size-8)] items-center justify-center rounded-[var(--component-badge-radius)] bg-surface-sunken px-2 text-caption text-text-body';
const CONTENT = 'text-caption text-text-body';
const HIDDEN_SECTION = 'flex w-full min-w-0 flex-col gap-2 rounded-lg border-[length:var(--border-width-hairline)] border-border-default bg-surface-sunken p-3';
const HIDDEN_ROW = 'flex w-full min-w-0 items-center justify-between gap-2';
const HIDDEN_TITLE = 'min-w-0 truncate text-caption text-text-body';
const MODAL_WRAP = 'fixed inset-0 z-[var(--layer-dialog)] items-center justify-center bg-scrim p-4';
const MODAL_PANEL =
  'flex w-full max-w-[var(--component-dialog-width-md)] flex-col gap-3 rounded-lg border-[length:var(--border-width-hairline)] border-border-card bg-surface-raised p-4 text-text-body shadow-lg';
const EMPTY_WRAP = 'mx-auto flex w-full max-w-[min(100%,var(--size-message-max))] flex-col items-center gap-2 p-4 text-center';
const SKELETON = 'h-4 w-full rounded-sm bg-surface-mask';

/**
 * Keeps the visible set aligned with the host's visibleIds when supplied, else with count-based eligibility.
 *
 * @param eligible - Widgets eligible for the current service type.
 * @param visibleIds - Host-restored visible set, or null.
 * @returns Visible widget ids.
 */
function deriveVisible(eligible: Array<WidgetItem>, visibleIds: Array<string> | null | undefined): Array<string> {
  const ids = new Set(eligible.map((widget) => widget.id));
  if (Array.isArray(visibleIds)) return visibleIds.filter((id) => ids.has(id));
  return eligible.filter((widget) => widget.count > 0).map((widget) => widget.id);
}

export const WidgetStack = forwardRef<HTMLElement, WidgetStackProps>(function WidgetStack(
  {
    label = null,
    widgets = [],
    visibleIds = null,
    serviceType = 'work-item',
    modal = null,
    modalOpen = false,
    loading = false,
    error = null,
    renderWidget,
    onCollapseChange,
    onVisibilityChange,
    onReset,
    onAddExisting,
    onCreate,
    onRetry,
    onModalClose,
    className,
    ...rest
  },
  ref,
) {
  const t = useMemo(() => translatorFor('widget-stack'), []);
  const baseId = useId().replace(/[^a-zA-Z0-9]/g, '');
  const modalTitleId = `${baseId}-modal-title`;

  const eligible = useMemo(
    () => widgets.filter((widget) => widget.serviceType === 'any' || widget.serviceType === serviceType),
    [serviceType, widgets],
  );
  const eligibleKey = eligible.map((widget) => `${widget.id}:${widget.count}:${widget.serviceType}`).join('|');
  const collapseKey = widgets.map((widget) => `${widget.id}:${widget.collapsed ? 1 : 0}`).join('|');

  const [visible, setVisible] = useState<Array<string>>(() => deriveVisible(eligible, visibleIds));
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(widgets.map((widget) => [widget.id, widget.collapsed])),
  );
  const [modalShown, setModalShown] = useState(modalOpen);
  const [announcement, setAnnouncement] = useState('');
  const modalOpener = useRef<HTMLElement | null>(null);
  const modalRef = useRef<HTMLDivElement | null>(null);

  // Re-sync host-restored visibility when the host props change.
  useEffect(() => {
    const next = deriveVisible(eligible, visibleIds);
    setVisible((prev) => (prev.length === next.length && prev.every((id, index) => id === next[index]) ? prev : next));
  }, [eligibleKey, visibleIds, eligible]);

  // Re-sync host-restored collapse state when the host props change.
  useEffect(() => {
    setCollapsed((prev) => {
      const next = Object.fromEntries(widgets.map((widget) => [widget.id, widget.collapsed]));
      const same = Object.keys(next).length === Object.keys(prev).length && Object.keys(next).every((key) => next[key] === prev[key]);
      return same ? prev : next;
    });
  }, [collapseKey, widgets]);

  useEffect(() => {
    setModalShown(modalOpen);
  }, [modalOpen]);

  // Modal: trap focus, close on Escape, and return focus to the opener.
  useEffect(() => {
    if (!modalShown) return;
    const panel = modalRef.current;
    const doc = panel?.ownerDocument ?? document;
    const focusables = () =>
      Array.from(
        panel?.querySelectorAll<HTMLElement>('button:not([disabled]), [href], input, select, textarea, [tabindex]:not([tabindex="-1"])') ?? [],
      );
    focusables()[0]?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        setModalShown(false);
        onModalClose?.();
        return;
      }
      if (event.key !== 'Tab') return;
      const items = focusables();
      if (!items.length) return;
      const first = items[0]!;
      const last = items[items.length - 1]!;
      const inside = panel?.contains(doc.activeElement) ?? false;
      if (event.shiftKey && (!inside || doc.activeElement === first)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (!inside || doc.activeElement === last)) {
        event.preventDefault();
        first.focus();
      }
    };
    doc.addEventListener('keydown', onKey, true);
    return () => {
      doc.removeEventListener('keydown', onKey, true);
      modalOpener.current?.focus();
    };
  }, [modalShown, onModalClose]);

  const visibleWidgets = eligible.filter((widget) => visible.includes(widget.id));
  const hiddenWidgets = eligible.filter((widget) => !visible.includes(widget.id));
  const isEmpty = !loading && !error && eligible.length === 0;
  const stateList = [
    visibleWidgets.some((widget) => collapsed[widget.id]) ? 'collapsed' : null,
    loading ? 'loading' : null,
    error ? 'error' : null,
    isEmpty ? 'empty' : null,
  ].filter(Boolean) as Array<string>;

  const setVisibility = (next: Array<string>) => {
    setVisible(next);
    onVisibilityChange?.(next);
  };

  const toggleCollapse = (widget: WidgetItem) => {
    const next = !collapsed[widget.id];
    setCollapsed((prev) => ({ ...prev, [widget.id]: next }));
    onCollapseChange?.({ id: widget.id, collapsed: next });
    setAnnouncement(next ? t('collapsedAnnouncement', { title: widget.title }) : t('expandedAnnouncement', { title: widget.title }));
  };

  const reset = () => {
    const next = deriveVisible(eligible, null);
    setVisible(next);
    setCollapsed(Object.fromEntries(widgets.map((widget) => [widget.id, false])));
    onVisibilityChange?.(next);
    onReset?.();
  };

  return (
    <section
      {...rest}
      ref={ref}
      data-ui="widget-stack"
      data-part="root"
      data-service-type={serviceType}
      data-state={stateList.length ? stateList.join(' ') : undefined}
      role="region"
      aria-label={label ?? t('label')}
      aria-busy={loading || undefined}
      className={[ROOT, className].filter(Boolean).join(' ')}
    >
      <header data-part="header" className={HEADER}>
        <span data-part="title" className={TITLE}>
          {label ?? t('title')}
        </span>
        <Button bare data-part="reset" className={GHOST} disabled={!onReset} onActivate={reset}>
          {t('reset')}
        </Button>
      </header>

      <div data-part="action-row" className={ACTION_ROW}>
        <Button bare data-part="add-existing" className={BTN} disabled={!onAddExisting} onActivate={() => onAddExisting?.()}>
          {t('addExisting')}
        </Button>
        <Button bare data-part="create" className={BTN} disabled={!onCreate} onActivate={() => onCreate?.()}>
          {t('create')}
        </Button>
      </div>

      {loading ? (
        <div className="flex w-full flex-col gap-2" aria-hidden="true">
          {[0, 1, 2].map((index) => (
            <div key={index} data-part="skeleton" className={SKELETON} />
          ))}
        </div>
      ) : null}

      {!loading && !error
        ? visibleWidgets.map((widget) => {
            const isCollapsed = Boolean(collapsed[widget.id]);
            const contentId = `${baseId}-${widget.id}-content`;
            return (
              <section
                key={widget.id}
                data-part="widget"
                data-widget={widget.id}
                data-state={isCollapsed ? 'collapsed' : 'expanded'}
                className={WIDGET}
                aria-labelledby={`${baseId}-${widget.id}-title`}
              >
                <div className={WIDGET_HEAD}>
                  <Button
                    bare
                    data-part="collapse"
                    className={GHOST}
                    aria-expanded={!isCollapsed}
                    aria-controls={contentId}
                    aria-label={t(isCollapsed ? 'expand' : 'collapse', { title: widget.title })}
                    onActivate={() => toggleCollapse(widget)}
                  >
                    <span aria-hidden="true">{isCollapsed ? '▸' : '▾'}</span>
                  </Button>
                  <span id={`${baseId}-${widget.id}-title`} data-part="widget-title" className={WIDGET_TITLE} title={widget.title}>
                    {widget.title}
                  </span>
                  <span data-part="count" className={COUNT} aria-label={t('countAria', { count: widget.count })}>
                    {widget.count}
                  </span>
                  <Button
                    bare
                    data-part="hide"
                    className={GHOST}
                    aria-label={t('hide', { title: widget.title })}
                    onActivate={() => setVisibility(visible.filter((id) => id !== widget.id))}
                  >
                    <span aria-hidden="true">×</span>
                  </Button>
                </div>
                <div id={contentId} data-part="content" className={CONTENT} hidden={isCollapsed}>
                  {!isCollapsed ? (
                    renderWidget ? (
                      renderWidget(widget)
                    ) : (
                      <p>{t('widgetCount', { title: widget.title, count: widget.count })}</p>
                    )
                  ) : null}
                </div>
              </section>
            );
          })
        : null}

      {!loading && !error && hiddenWidgets.length ? (
        <div data-part="hidden-list" className={HIDDEN_SECTION}>
          <span className="text-caption font-semibold text-text-heading">{t('hiddenTitle')}</span>
          {hiddenWidgets.map((widget) => (
            <div key={widget.id} className={HIDDEN_ROW}>
              <span className={HIDDEN_TITLE}>{widget.title}</span>
              <Button
                bare
                data-part="hidden-toggle"
                className={BTN}
                aria-label={t('show', { title: widget.title })}
                onActivate={() => setVisibility([...visible, widget.id])}
              >
                {t('showAction')}
              </Button>
            </div>
          ))}
        </div>
      ) : null}

      <div data-part="empty" hidden={!isEmpty} className="w-full">
        {isEmpty ? (
          <div className={EMPTY_WRAP}>
            <p className="text-body font-semibold text-text-heading">{t('emptyTitle')}</p>
            <p className="text-caption text-text-muted">{t('emptyDescription')}</p>
          </div>
        ) : null}
      </div>

      <div data-part="error" hidden={!error} className="w-full p-4">
        <div role="alert" className={EMPTY_WRAP}>
          <p className="text-caption text-text-body">{error ?? t('errorFallback')}</p>
          <Button bare data-part="retry" className={BTN} disabled={!onRetry} onActivate={() => onRetry?.()}>
            {t('retry')}
          </Button>
        </div>
      </div>

      <div
        data-part="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby={modalTitleId}
        hidden={!modalShown}
        className={modalShown ? `flex ${MODAL_WRAP}` : 'hidden'}
        onClick={() => {
          setModalShown(false);
          onModalClose?.();
        }}
      >
        <div ref={modalRef} className={MODAL_PANEL} onClick={(event) => event.stopPropagation()}>
          <h2 id={modalTitleId} className="text-body font-semibold text-text-heading">
            {t('modalTitle')}
          </h2>
          {modalShown ? modal : null}
          <div className="flex justify-end gap-2">
            <Button
              bare
              data-part="close"
              className={BTN}
              onClick={(event) => event.stopPropagation()}
              onActivate={() => {
                setModalShown(false);
                onModalClose?.();
              }}
            >
              {t('close')}
            </Button>
          </div>
        </div>
      </div>

      <span data-part="state" role="status" aria-live="polite" className="sr-only">
        {loading ? t('loading') : error ? error : isEmpty ? t('emptyTitle') : announcement}
      </span>
    </section>
  );
});
