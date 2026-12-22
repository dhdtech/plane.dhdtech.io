/** WorkItemDetail: full work-item detail layout with editable title, properties sidebar, widgets and quick actions. */
import { forwardRef, useState, type HTMLAttributes, type ReactNode } from 'react';
import { ChevronLeft, ChevronRight, Copy, Lock, Pencil, RefreshCw, ShieldAlert, Trash2 } from 'lucide-react';
import { translatorFor } from '../messages';
import { FOCUS, TOUCH, cx, joinStates } from '../core/work-item/ui';
import type { WorkItemPropertyValue } from '../core/work-item/types';

export interface WorkItemDetailProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'title'> {
  identifier?: string;
  title?: string;
  descriptionSlot?: ReactNode;
  properties?: WorkItemPropertyValue[];
  widgetsSlot?: ReactNode;
  archived?: boolean;
  readOnly?: boolean;
  loading?: boolean;
  error?: string | null;
  sidebarCollapsed?: boolean;
  onSidebarToggle?: () => void;
  onQuickAction?: (action: string) => void;
  onTitleChange?: (title: string) => void;
  onRetry?: () => void;
}

const QUICK_ACTIONS: Array<{ id: string; key: string; danger?: boolean }> = [
  { id: 'edit', key: 'quickEdit' },
  { id: 'copy-link', key: 'quickCopyLink' },
  { id: 'delete', key: 'quickDelete', danger: true },
];

export const WorkItemDetail = forwardRef<HTMLDivElement, WorkItemDetailProps>(function WorkItemDetail(
  {
    identifier = 'PROJECT-123', title: titleProp = '', descriptionSlot, properties = [], widgetsSlot,
    archived = false, readOnly = false, loading = false, error = null, sidebarCollapsed = false,
    onSidebarToggle, onQuickAction, onTitleChange, onRetry, className, ...rest
  },
  ref,
) {
  const t = translatorFor('work-item-detail');
  const [title, setTitle] = useState(titleProp);
  const gated = archived || readOnly;
  const state = joinStates(
    archived && 'archived',
    readOnly && 'read-only',
    loading && 'loading',
    Boolean(error) && 'error',
    sidebarCollapsed && 'collapsed',
  );

  return (
    <div
      {...rest}
      ref={ref}
      data-ui="work-item-detail"
      data-part="root"
      data-state={state}
      role="region"
      aria-label={t('rootLabel', { identifier })}
      className={cx('flex w-full min-w-0 flex-col gap-3 bg-surface-default p-3 text-body text-text-body', className)}
    >
      <header data-part="header" className="flex min-w-0 flex-wrap items-center gap-2">
        <span className="whitespace-nowrap text-caption font-medium text-text-muted">{identifier}</span>
        <input
          data-part="title"
          aria-label={t('titleLabel')}
          value={title}
          readOnly={gated}
          disabled={gated}
          onChange={(e) => { if (!gated) { setTitle(e.target.value); onTitleChange?.(e.target.value); } }}
          placeholder={t('titlePlaceholder')}
          className={`${FOCUS} min-h-[var(--component-field-height)] min-w-0 flex-1 rounded-sm border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised px-2 text-subtitle font-medium text-text-heading disabled:opacity-[var(--opacity-disabled)]`}
        />
        <div data-part="quick-actions" className="flex flex-wrap items-center gap-1">
          {QUICK_ACTIONS.map((action) => (
            <button
              key={action.id}
              type="button"
              data-part="quick-action"
              aria-label={t(action.key)}
              disabled={gated}
              onClick={() => { if (!gated) onQuickAction?.(action.id); }}
              className={`${TOUCH} border-[length:var(--border-width-hairline)] border-border-default px-2 text-caption ${action.danger ? 'text-error' : 'text-text-body'} disabled:opacity-[var(--opacity-disabled)]`}
            >
              {action.id === 'edit' && <Pencil aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />}
              {action.id === 'copy-link' && <Copy aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />}
              {action.id === 'delete' && <Trash2 aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />}
              <span className="whitespace-nowrap">{t(action.key)}</span>
            </button>
          ))}
        </div>
      </header>

      {gated && (
        <div data-part="banner" role="status" className="flex items-center gap-2 rounded-sm bg-surface-alert px-3 py-2 text-caption text-text-body">
          {archived ? <ShieldAlert aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" /> : <Lock aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />}
          {archived ? t('archivedBanner') : t('readOnlyBanner')}
        </div>
      )}
      {loading && (
        <div role="status" aria-live="polite" className="flex items-center gap-2 text-caption text-text-muted">
          <RefreshCw aria-hidden="true" className="motion-safe:animate-spin h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />
          {t('loading')}
        </div>
      )}
      {error && (
        <div data-part="error" role="alert" className="flex flex-wrap items-center gap-2 rounded-sm border-[length:var(--border-width-hairline)] border-border-default p-2 text-caption text-error">
          <span>{error}</span>
          <button type="button" onClick={() => onRetry?.()} className={`${TOUCH} border-[length:var(--border-width-hairline)] border-border-default px-2 text-caption`}>
            {t('retry')}
          </button>
        </div>
      )}

      <div className="flex min-w-0 flex-col gap-3 md:flex-row">
        <aside
          data-part="sidebar"
          aria-label={t('properties')}
          hidden={sidebarCollapsed}
          className="flex w-full shrink-0 flex-col gap-2 rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised p-3 md:w-64"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-caption font-medium text-text-heading">{t('properties')}</h2>
            <button
              type="button"
              data-part="sidebar-toggle"
              aria-expanded={!sidebarCollapsed}
              aria-label={sidebarCollapsed ? t('expandSidebar') : t('collapseSidebar')}
              onClick={() => onSidebarToggle?.()}
              className={`${TOUCH} border-[length:var(--border-width-hairline)] border-border-default px-2 text-caption text-text-body`}
            >
              {sidebarCollapsed ? <ChevronRight aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" /> : <ChevronLeft aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />}
            </button>
          </div>
          <div data-part="properties" className="flex min-w-0 flex-col gap-1">
            {properties.map((p) => (
              <span
                key={p.kind}
                data-part="property"
                data-state={p.overdue ? 'overdue' : undefined}
                className={`flex min-w-0 items-center justify-between gap-2 text-caption ${p.overdue ? 'text-state-overdue' : 'text-text-body'}`}
              >
                <span className="text-text-muted">{p.label}</span>
                <span className="min-w-0 truncate">{p.value}</span>
              </span>
            ))}
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col gap-3">
          <div data-part="description" data-text="wrap" className="min-w-0 break-words rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised p-3 text-body text-text-body">
            {descriptionSlot ?? t('descriptionFallback')}
          </div>
          <section data-part="widgets" className="flex min-w-0 flex-col gap-2">
            {widgetsSlot ?? <span className="text-caption text-text-muted">{t('widgetsFallback')}</span>}
          </section>
        </div>
      </div>
    </div>
  );
});

