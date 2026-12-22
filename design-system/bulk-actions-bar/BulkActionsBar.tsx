/** BulkActionsBar: bulk-operation banner with selected count, partial notice and action buttons. */
import { forwardRef, type HTMLAttributes } from 'react';
import { TriangleAlert, X } from 'lucide-react';
import { translatorFor } from '../messages';
import { TOUCH, cx, joinStates } from '../core/work-item/ui';
import type { BulkAction } from '../core/work-item/types';

export interface BulkActionsBarProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange'> {
  selectedCount?: number;
  totalCount?: number;
  actions?: BulkAction[];
  partial?: boolean;
  loading?: boolean;
  disabled?: boolean;
  readOnly?: boolean;
  onAction?: (id: string) => void;
  onClear?: () => void;
}

export const BulkActionsBar = forwardRef<HTMLDivElement, BulkActionsBarProps>(function BulkActionsBar(
  {
    selectedCount = 0, totalCount = 0, actions = [], partial = false, loading = false, disabled = false,
    readOnly = false, onAction, onClear, className, ...rest
  },
  ref,
) {
  const t = translatorFor('bulk-actions-bar');
  const gated = disabled || readOnly || loading;
  const state = joinStates(
    loading && 'loading',
    disabled && 'disabled',
    readOnly && 'read-only',
    partial && 'partial',
  );

  return (
    <div
      {...rest}
      ref={ref}
      data-ui="bulk-actions-bar"
      data-part="root"
      data-state={state}
      role="toolbar"
      aria-label={t('rootLabel')}
      className={cx('flex w-full min-w-0 flex-wrap items-center gap-2 rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised p-2 text-caption text-text-body', className)}
    >
      <div data-part="toolbar" className="flex min-w-0 flex-wrap items-center gap-2">
        <span data-part="count" className="whitespace-nowrap font-medium text-text-heading">
          {t('count', { selected: selectedCount, total: totalCount })}
        </span>
        {partial && (
          <span data-part="notice" role="status" aria-live="polite" className="inline-flex items-center gap-1 text-state-partial">
            <TriangleAlert aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />
            {t('partialNotice')}
          </span>
        )}
        <div data-part="actions" className="flex min-w-0 flex-wrap items-center gap-1">
          {actions.map((action) => (
            <button
              key={action.id}
              type="button"
              data-part="action"
              data-action={action.id}
              disabled={gated || selectedCount === 0}
              aria-disabled={gated || selectedCount === 0 || undefined}
              onClick={() => { if (!gated && selectedCount > 0) onAction?.(action.id); }}
              className={`${TOUCH} border-[length:var(--border-width-hairline)] border-border-default px-2 text-caption ${action.tone === 'danger' ? 'text-error' : 'text-text-body'} disabled:opacity-[var(--opacity-disabled)]`}
            >
              {action.label}
            </button>
          ))}
        </div>
        <button
          type="button"
          data-part="clear"
          aria-label={t('clearSelection')}
          disabled={gated || selectedCount === 0}
          onClick={() => { if (!gated && selectedCount > 0) onClear?.(); }}
          className={`${TOUCH} border-[length:var(--border-width-hairline)] border-border-default px-2 text-text-body disabled:opacity-[var(--opacity-disabled)]`}
        >
          <X aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />
          {t('clear')}
        </button>
      </div>
    </div>
  );
});

