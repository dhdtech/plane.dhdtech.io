/** DescriptionVersions: description editor with version history, restore selection, diff slot and activity bridge. */
import { forwardRef, useState, type HTMLAttributes, type ReactNode } from 'react';
import { History, RotateCcw, X } from 'lucide-react';
import { translatorFor } from '../messages';
import { FOCUS, TOUCH, cx, formatDateTime, joinStates } from '../core/work-item/ui';
import type { DescriptionActivityEntry, DescriptionVersionEntry } from '../core/work-item/types';

export interface DescriptionVersionsProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange'> {
  versions?: DescriptionVersionEntry[];
  description?: string;
  descriptionSlot?: ReactNode;
  diffSlot?: ReactNode;
  activity?: DescriptionActivityEntry | null;
  mode?: 'dropdown' | 'modal';
  open?: boolean;
  loading?: boolean;
  error?: string | null;
  selectedVersionId?: string | null;
  onRestore?: (versionId: string) => void;
  onSelectVersion?: (versionId: string) => void;
  onDescriptionChange?: (value: string) => void;
  onClose?: () => void;
}

export const DescriptionVersions = forwardRef<HTMLDivElement, DescriptionVersionsProps>(function DescriptionVersions(
  {
    versions = [], description = '', descriptionSlot, diffSlot, activity = null, mode = 'modal', open = true,
    loading = false, error = null, selectedVersionId = null, onRestore, onSelectVersion, onDescriptionChange,
    onClose, className, ...rest
  },
  ref,
) {
  const t = translatorFor('description-versions');
  const initialSelection = selectedVersionId ?? versions.find((v) => !v.current)?.id ?? versions[0]?.id ?? null;
  const [selected, setSelected] = useState<string | null>(initialSelection);
  const [text, setText] = useState(description);
  const selectedVersion = versions.find((v) => v.id === selected) ?? null;
  const current = versions.find((v) => v.current) ?? versions[0] ?? null;
  const state = joinStates(open && 'open', loading && 'loading', Boolean(error) && 'error');

  const pick = (id: string) => {
    setSelected(id);
    onSelectVersion?.(id);
  };

  const restore = () => {
    if (!selected) return;
    onRestore?.(selected);
  };

  return (
    <div
      {...rest}
      ref={ref}
      data-ui="description-versions"
      data-part="root"
      data-state={state}
      data-mode={mode}
      role="region"
      aria-label={t('rootLabel')}
      className={cx('flex w-full min-w-0 flex-col gap-3 rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised p-3 text-body text-text-body', className)}
    >
      <header data-part="header" className="flex min-w-0 items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-subtitle font-medium text-text-heading">
          <History aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />
          {t('title')}
        </h2>
        <button
          type="button"
          data-part="close"
          aria-label={t('close')}
          onClick={() => onClose?.()}
          className={`${TOUCH} border-[length:var(--border-width-hairline)] border-border-default px-2 text-text-body`}
        >
          <X aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />
        </button>
      </header>

      <div data-part="editor" data-text="wrap" className="min-w-0">
        {descriptionSlot ?? (
          <textarea
            aria-label={t('descriptionLabel')}
            value={text}
            onChange={(e) => { setText(e.target.value); onDescriptionChange?.(e.target.value); }}
            rows={4}
            className={`${FOCUS} min-h-[var(--component-field-height)] w-full resize-y rounded-sm border-[length:var(--border-width-hairline)] border-border-default bg-surface-default p-2 text-body text-text-body`}
          />
        )}
      </div>

      {loading && (
        <div role="status" aria-live="polite" className="text-caption text-text-muted">{t('loading')}</div>
      )}
      {error && (
        <div data-part="error" role="alert" className="break-words text-caption text-error">{error}</div>
      )}

      <div data-part="list" role="list" aria-label={t('versionListLabel')} className="flex min-w-0 flex-col gap-1">
        {versions.length === 0 && !loading && (
          <div data-part="empty" className="text-caption text-text-muted">{t('empty')}</div>
        )}
        {versions.map((version) => {
          const active = version.id === selected;
          return (
            <button
              key={version.id}
              type="button"
              role="listitem"
              data-part="version"
              data-state={active ? 'selected' : undefined}
              aria-pressed={active}
              onClick={() => pick(version.id)}
              className={`${FOCUS} flex min-h-[var(--component-field-height)] w-full min-w-0 flex-wrap items-center gap-2 rounded-sm border-[length:var(--border-width-hairline)] border-border-default px-2 text-left text-caption ${active ? 'border-border-selected bg-surface-selected' : 'bg-surface-default'}`}
            >
              <span data-part="author" data-text="single" className="min-w-0 truncate whitespace-nowrap font-medium text-text-heading">{version.author}</span>
              <time data-part="timestamp" data-text="whole" dateTime={version.createdAt} className="whitespace-nowrap text-text-muted">
                {formatDateTime(version.createdAt)}
              </time>
              {version.current && <span className="rounded-sm bg-surface-sunken px-1 text-caption text-text-muted">{t('current')}</span>}
              {version.summary && <span className="min-w-0 truncate whitespace-nowrap text-text-muted">{version.summary}</span>}
            </button>
          );
        })}
      </div>

      <div data-part="diff" data-text="wrap" className="min-w-0 rounded-sm border-[length:var(--border-width-hairline)] border-border-default bg-surface-default p-2 text-caption text-text-body">
        {diffSlot ?? (
          <span className="break-words">
            {t('diffFallback', {
              from: selectedVersion?.summary ?? selectedVersion?.author ?? t('none'),
              to: current?.summary ?? current?.author ?? t('none'),
            })}
          </span>
        )}
      </div>

      <div data-part="activity" className="flex min-w-0 flex-wrap items-center gap-2 rounded-sm border-[length:var(--border-width-hairline)] border-border-default bg-surface-default p-2 text-caption text-text-body">
        {activity ? (
          <>
            <span className="font-medium text-text-heading">{activity.actor}</span>
            <time className="whitespace-nowrap text-text-muted">{formatDateTime(activity.createdAt)}</time>
            {activity.text && <span className="min-w-0 break-words">{activity.text}</span>}
            {(activity.assetIds ?? []).map((assetId) => (
              <span key={assetId} data-part="asset" className="rounded-sm bg-surface-selected px-1 text-caption text-text-body">{assetId}</span>
            ))}
          </>
        ) : (
          <span className="text-text-muted">{t('noActivity')}</span>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-end gap-2">
        <button
          type="button"
          data-part="restore"
          disabled={!selected || loading}
          aria-disabled={!selected || loading || undefined}
          onClick={restore}
          className={`${TOUCH} border-[length:var(--border-width-hairline)] border-border-default bg-surface-brand px-3 text-caption text-text-on-brand disabled:opacity-[var(--opacity-disabled)]`}
        >
          <RotateCcw aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />
          {t('restore')}
        </button>
      </div>
    </div>
  );
});

