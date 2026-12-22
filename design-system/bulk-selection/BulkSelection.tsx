/** BulkSelection: work-item selection model with shift-click ranges, shift-arrow extension, reload warning and bulk modals. */
import { forwardRef, useRef, useState, type HTMLAttributes, type KeyboardEvent } from 'react';
import { Check, Minus, Plus, Trash2, TriangleAlert } from 'lucide-react';
import { translatorFor } from '../messages';
import { FOCUS, TOUCH, cx, joinStates } from '../core/work-item/ui';
import type { BulkRowEntry } from '../core/work-item/types';

export interface BulkSelectionProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange'> {
  rows?: BulkRowEntry[];
  selectedIds?: string[];
  disabled?: boolean;
  readOnly?: boolean;
  persistent?: boolean;
  onSelectionChange?: (ids: string[]) => void;
  onSelectAll?: () => void;
  onOpenDelete?: () => void;
  onOpenAddExisting?: () => void;
  onDelete?: (ids: string[]) => void;
  onAddExisting?: (ids: string[]) => void;
}

export const BulkSelection = forwardRef<HTMLDivElement, BulkSelectionProps>(function BulkSelection(
  {
    rows = [], selectedIds = [], disabled = false, readOnly = false, persistent = false,
    onSelectionChange, onSelectAll, onOpenDelete, onOpenAddExisting, onDelete, onAddExisting,
    className, ...rest
  },
  ref,
) {
  const t = translatorFor('bulk-selection');
  const [selected, setSelected] = useState<Set<string>>(() => new Set(selectedIds));
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [pendingAdd, setPendingAdd] = useState<Set<string>>(() => new Set());
  const anchorRef = useRef<number>(-1);
  const activeRef = useRef<number>(0);

  const selectable = (row: BulkRowEntry): boolean => !disabled && !readOnly && !row.disabled && !row.readOnly;
  const emit = (next: Set<string>) => {
    setSelected(next);
    onSelectionChange?.(Array.from(next));
  };
  const blockedRows = rows.some((row) => !selectable(row));
  const partial = selected.size > 0 && blockedRows;
  const empty = rows.length === 0;
  const state = joinStates(
    disabled && 'disabled',
    readOnly && 'read-only',
    partial && 'partial',
    empty && 'empty',
  );

  const toggleRow = (row: BulkRowEntry, index: number, shiftKey: boolean) => {
    if (!selectable(row)) return;
    if (shiftKey && anchorRef.current >= 0) {
      const [from, to] = anchorRef.current < index ? [anchorRef.current, index] : [index, anchorRef.current];
      const next = new Set(selected);
      for (let i = from; i <= to; i += 1) {
        const candidate = rows[i];
        if (candidate && selectable(candidate)) next.add(candidate.id);
      }
      emit(next);
      activeRef.current = index;
      return;
    }
    const next = new Set(selected);
    if (next.has(row.id)) next.delete(row.id);
    else next.add(row.id);
    anchorRef.current = index;
    activeRef.current = index;
    emit(next);
  };

  const selectRange = (targetIndex: number) => {
    const anchor = anchorRef.current >= 0 ? anchorRef.current : activeRef.current;
    const [from, to] = anchor < targetIndex ? [anchor, targetIndex] : [targetIndex, anchor];
    const next = new Set(selected);
    for (let i = from; i <= to; i += 1) {
      const candidate = rows[i];
      if (candidate && selectable(candidate)) next.add(candidate.id);
    }
    activeRef.current = targetIndex;
    emit(next);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLUListElement>) => {
    if (event.shiftKey && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
      event.preventDefault();
      const total = rows.length;
      if (total === 0) return;
      let next = activeRef.current;
      const step = event.key === 'ArrowDown' ? 1 : -1;
      for (let tries = 0; tries < total; tries += 1) {
        next = Math.min(total - 1, Math.max(0, next + step));
        const row = rows[next];
        if (row && selectable(row)) break;
      }
      selectRange(next);
    }
  };

  const toggleAll = () => {
    if (disabled || readOnly) return;
    const all = rows.filter(selectable);
    const next = selected.size === all.length && all.every((r) => selected.has(r.id)) ? new Set<string>() : new Set(all.map((r) => r.id));
    emit(next);
    onSelectAll?.();
  };

  const toggleGroup = (group: string) => {
    if (disabled || readOnly) return;
    const groupRows = rows.filter((row) => (row.group ?? '') === group && selectable(row));
    const allOn = groupRows.length > 0 && groupRows.every((row) => selected.has(row.id));
    const next = new Set(selected);
    for (const row of groupRows) {
      if (allOn) next.delete(row.id);
      else next.add(row.id);
    }
    emit(next);
  };

  const togglePendingAdd = (id: string) => {
    setPendingAdd((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const confirmAdd = () => {
    const ids = Array.from(pendingAdd);
    if (ids.length > 0) {
      const next = new Set(selected);
      for (const id of ids) next.add(id);
      emit(next);
      onAddExisting?.(ids);
    }
    setPendingAdd(new Set());
    setAddOpen(false);
  };

  const groups: Array<{ key: string; indices: number[] }> = [];
  rows.forEach((row, index) => {
    const key = row.group ?? '';
    const found = groups.find((g) => g.key === key);
    if (found) found.indices.push(index);
    else groups.push({ key, indices: [index] });
  });
  const candidates = rows.filter((row) => selectable(row) && !selected.has(row.id));

  return (
    <div
      {...rest}
      ref={ref}
      data-ui="bulk-selection"
      data-part="root"
      data-state={state}
      role="region"
      aria-label={t('rootLabel')}
      className={cx('flex w-full min-w-0 flex-col gap-2 rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised p-3 text-body text-text-body', className)}
    >
      <div data-part="toolbar" className="flex min-w-0 flex-wrap items-center gap-2">
        <button
          type="button"
          data-part="select-all"
          disabled={disabled || readOnly}
          onClick={toggleAll}
          className={`${TOUCH} border-[length:var(--border-width-hairline)] border-border-default px-2 text-caption text-text-body disabled:opacity-[var(--opacity-disabled)]`}
        >
          <Check aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />
          {t('selectAll')}
        </button>
        <button
          type="button"
          data-part="delete-open"
          disabled={selected.size === 0 || disabled || readOnly}
          onClick={() => { setDeleteOpen(true); onOpenDelete?.(); }}
          className={`${TOUCH} border-[length:var(--border-width-hairline)] border-border-default px-2 text-caption text-error disabled:opacity-[var(--opacity-disabled)]`}
        >
          <Trash2 aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />
          {t('delete')}
        </button>
        <button
          type="button"
          data-part="add-existing-open"
          disabled={disabled || readOnly}
          onClick={() => { setAddOpen(true); onOpenAddExisting?.(); }}
          className={`${TOUCH} border-[length:var(--border-width-hairline)] border-border-default px-2 text-caption text-text-body disabled:opacity-[var(--opacity-disabled)]`}
        >
          <Plus aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />
          {t('addExisting')}
        </button>
        <span className="min-w-0 text-caption text-text-muted">{t('keyboardHint')}</span>
      </div>

      <div data-part="banner" role="status" aria-live="polite" hidden={selected.size === 0} className="flex flex-wrap items-center gap-2 rounded-sm border-[length:var(--border-width-hairline)] border-border-default bg-surface-selected px-2 py-1 text-caption text-text-body">
        <span>{t('selectedCount', { count: selected.size })}</span>
        {partial && (
          <span data-part="partial-indicator" className="inline-flex items-center gap-1 text-state-partial">
            <TriangleAlert aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />
            {t('partialBanner')}
          </span>
        )}
      </div>
      {persistent && selected.size > 0 && (
        <div data-part="notice" role="status" aria-live="polite" className="rounded-sm border-[length:var(--border-width-hairline)] border-border-default bg-surface-alert px-2 py-1 text-caption text-text-body">
          {t('reloadWarning')}
        </div>
      )}
      {(disabled || readOnly) && (
        <div data-part="notice" role="status" className="text-caption text-text-muted">
          {disabled ? t('disabledNote') : t('readOnlyNote')}
        </div>
      )}

      <ul data-part="list" role="list" aria-label={t('listLabel')} onKeyDown={onKeyDown} className="flex min-w-0 flex-col gap-1">
        {empty && <li data-part="empty" className="text-caption text-text-muted">{t('empty')}</li>}
        {groups.map((group) => (
          <li key={group.key || 'ungrouped'} data-part="group-heading" className="flex min-w-0 items-center gap-2 text-caption text-text-muted">
            {group.key && (
              <>
                <span className="font-medium text-text-heading">{group.key}</span>
                <button
                  type="button"
                  data-part="group-toggle"
                  aria-label={t('groupSelect', { group: group.key })}
                  onClick={() => toggleGroup(group.key)}
                  className={`${TOUCH} border-[length:var(--border-width-hairline)] border-border-default px-2 text-caption text-text-body`}
                >
                  {t('selectGroup')}
                </button>
              </>
            )}
            <ul className="flex min-w-0 flex-col gap-1">
              {group.indices.map((index) => {
                const row = rows[index]!;
                const on = selected.has(row.id);
                const can = selectable(row);
                return (
                  <li
                    key={row.id}
                    data-part="row"
                    data-index={index}
                    data-state={on ? 'selected' : !can ? 'disabled' : undefined}
                    className="flex min-w-0 items-center gap-2 rounded-sm px-1"
                  >
                    <button
                      type="button"
                      role="checkbox"
                      data-part="check"
                      aria-checked={on}
                      aria-label={row.label}
                      disabled={!can}
                      onClick={(e) => toggleRow(row, index, e.shiftKey)}
                      className={`${TOUCH} shrink-0 border-[length:var(--border-width-hairline)] border-border-default px-1 text-text-body disabled:opacity-[var(--opacity-disabled)]`}
                    >
                      {on ? <Check aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" /> : !can ? <Minus aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" /> : null}
                    </button>
                    <span data-part="label" data-text="single" className="min-w-0 flex-1 truncate whitespace-nowrap text-caption text-text-body">{row.label}</span>
                  </li>
                );
              })}
            </ul>
          </li>
        ))}
      </ul>

      {deleteOpen && (
        <div data-part="modal" role="alertdialog" aria-label={t('deleteTitle')} className="flex flex-col gap-2 rounded-sm border-[length:var(--border-width-hairline)] border-border-default bg-surface-alert p-2 text-caption text-text-body">
          <span>{t('deleteConfirm', { count: selected.size })}</span>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" data-part="modal-confirm" onClick={() => { onDelete?.(Array.from(selected)); setDeleteOpen(false); }} className={`${TOUCH} border-[length:var(--border-width-hairline)] border-border-default px-2 text-caption text-error`}>
              {t('confirmDelete')}
            </button>
            <button type="button" data-part="modal-cancel" onClick={() => setDeleteOpen(false)} className={`${TOUCH} border-[length:var(--border-width-hairline)] border-border-default px-2 text-caption`}>
              {t('cancel')}
            </button>
          </div>
        </div>
      )}
      {addOpen && (
        <div data-part="modal" role="dialog" aria-label={t('addExistingTitle')} className="flex flex-col gap-2 rounded-sm border-[length:var(--border-width-hairline)] border-border-default bg-surface-default p-2 text-caption text-text-body">
          <span>{t('addExistingTitle')}</span>
          <div className="flex flex-col gap-1">
            {candidates.map((row) => (
              <button
                key={row.id}
                type="button"
                data-part="modal-option"
                aria-pressed={pendingAdd.has(row.id)}
                onClick={() => togglePendingAdd(row.id)}
                className={`${TOUCH} justify-start border-[length:var(--border-width-hairline)] border-border-default px-2 text-caption ${pendingAdd.has(row.id) ? 'bg-surface-selected' : 'bg-surface-raised'}`}
              >
                {row.label}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" data-part="modal-confirm" onClick={confirmAdd} className={`${TOUCH} border-[length:var(--border-width-hairline)] border-border-default px-2 text-caption`}>
              {t('addExistingConfirm', { count: pendingAdd.size })}
            </button>
            <button type="button" data-part="modal-cancel" onClick={() => { setPendingAdd(new Set()); setAddOpen(false); }} className={`${TOUCH} border-[length:var(--border-width-hairline)] border-border-default px-2 text-caption`}>
              {t('cancel')}
            </button>
          </div>
        </div>
      )}
    </div>
  );
});

