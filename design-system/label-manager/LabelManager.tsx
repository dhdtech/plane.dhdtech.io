/**
 * LabelManager — labels management UI (PLAN-10).
 * Color-aware rows and picker slot, drag handle and drop indicator reorder, inline create/update/delete
 * confirmation, sort-order persistence callback, permission states, empty/loading states and reorderable
 * label chips.
 */
import { Check, GripVertical, Plus } from 'lucide-react';
import {
  forwardRef, useCallback, useEffect, useRef, useState,
  type DragEvent as ReactDragEvent, type FormEvent, type HTMLAttributes, type KeyboardEvent as ReactKeyboardEvent, type ReactNode,
} from 'react';
import { translatorFor } from '../messages';
import type { Option, Slot } from '../types';

export interface LabelItem {
  id: string;
  name: string;
  color: string;
  sortOrder?: number;
}

export interface LabelOrder {
  id: string;
  sortOrder: number;
}

export interface LabelManagerProps extends Omit<HTMLAttributes<HTMLDivElement>, 'id'> {
  id: string;
  labels: ReadonlyArray<LabelItem>;
  colorOptions?: ReadonlyArray<Option>;
  colorPicker?: Slot;
  chips?: ReadonlyArray<LabelItem>;
  readOnly?: boolean;
  loading?: boolean;
  error?: string | null;
  saving?: boolean;
  failed?: boolean;
  success?: boolean;
  conflict?: boolean;
  onCreate?: (payload: { name: string; color: string }) => void;
  onUpdate?: (payload: { id: string; name: string; color: string }) => void;
  onDelete?: (payload: { id: string }) => void;
  onReorder?: (payload: Array<LabelOrder>) => void;
  onChipReorder?: (payload: Array<LabelOrder>) => void;
  onRetry?: () => void;
}

const FOCUS =
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring focus-visible:ring-offset-[length:var(--focus-ring-offset)] focus-visible:ring-offset-surface-default';
const TOUCH = `inline-flex min-h-[var(--component-field-height)] min-w-[var(--component-field-height)] shrink-0 cursor-pointer items-center justify-center gap-2 rounded-md ${FOCUS}`;
const INPUT = `${TOUCH} w-full min-w-0 rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised px-2 text-body text-text-body ${FOCUS}`;
const DEFAULT_COLORS = ['color.state.queued', 'color.state.running', 'color.state.resolved', 'color.state.pending', 'color.state.failed'];

/**
 * Resolve a color key to a CSS variable expression.
 *
 * @param color - Token name or CSS variable.
 * @returns A CSS color value.
 */
const tokenVar = (color: string): string => {
  if (color.startsWith('--')) return `var(${color})`;
  if (/^[a-z0-9.-]+$/i.test(color)) return `var(--${color.replace(/\./g, '-')})`;
  return color;
};

/**
 * Normalise labels into sort order.
 *
 * @param list - Source labels.
 * @returns Labels sorted by sortOrder then input order.
 */
const ordered = (list: ReadonlyArray<LabelItem>): LabelItem[] =>
  list.map((l, i) => ({ ...l, sortOrder: l.sortOrder ?? i })).sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));

export const LabelManager = forwardRef<HTMLDivElement, LabelManagerProps>(function LabelManager(
  {
    id, labels, colorOptions = [], colorPicker, chips, readOnly = false, loading = false,
    error = null, saving = false, failed = false, success = false, conflict = false,
    onCreate, onUpdate, onDelete, onReorder, onChipReorder, onRetry, className, ...rest
  },
  ref,
) {
  const t = translatorFor('label-manager');
  const [local, setLocal] = useState<LabelItem[]>(() => ordered(labels));
  useEffect(() => setLocal(ordered(labels)), [labels]);
  const [localChips, setLocalChips] = useState<LabelItem[]>(() => ordered(chips ?? []));
  useEffect(() => { if (chips) setLocalChips(ordered(chips)); }, [chips]);
  const [drag, setDrag] = useState<string | null>(null);
  const [dropAt, setDropAt] = useState<{ id: string; edge: 'top' | 'bottom' } | null>(null);
  const [chipDrag, setChipDrag] = useState<string | null>(null);
  const [chipDropAt, setChipDropAt] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [createName, setCreateName] = useState('');
  const [createColor, setCreateColor] = useState(colorOptions[0]?.value ?? DEFAULT_COLORS[0]!);
  const [createError, setCreateError] = useState<string | null>(null);
  const [editId, setEditId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editColor, setEditColor] = useState(DEFAULT_COLORS[0]!);
  const [editError, setEditError] = useState<string | null>(null);
  const [pickerFor, setPickerFor] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [announce, setAnnounce] = useState('');
  const rootRef = useRef<HTMLDivElement | null>(null);
  const attach = useCallback((node: HTMLDivElement | null) => {
    rootRef.current = node;
    if (typeof ref === 'function') ref(node);
    else if (ref) (ref as { current: HTMLDivElement | null }).current = node;
  }, [ref]);

  const say = (text: string): void => { setAnnounce(text); };
  const editable = !readOnly;
  const colors = colorOptions.length > 0 ? colorOptions : DEFAULT_COLORS.map((c) => ({ value: c, label: c }));

  const emitOrder = (next: LabelItem[]): LabelOrder[] => next.map((l, i) => ({ id: l.id, sortOrder: i }));

  const reorderTo = (draggedId: string, targetId: string, edge: 'top' | 'bottom'): void => {
    if (!editable || draggedId === targetId) return;
    const from = local.slice();
    const item = from.find((l) => l.id === draggedId);
    if (!item) return;
    const without = from.filter((l) => l.id !== draggedId);
    const targetIndex = without.findIndex((l) => l.id === targetId);
    if (targetIndex < 0) return;
    const insertAt = edge === 'top' ? targetIndex : targetIndex + 1;
    const next = [...without];
    next.splice(insertAt, 0, item);
    const orderedNext = next.map((l, i) => ({ ...l, sortOrder: i }));
    setLocal(orderedNext);
    const payload = emitOrder(orderedNext);
    onReorder?.(payload);
    say(t('reordered', { name: item.name }));
  };

  const moveByKeyboard = (item: LabelItem, delta: number): void => {
    if (!editable) return;
    const at = local.findIndex((l) => l.id === item.id);
    const target = local[at + delta];
    if (!target) return;
    reorderTo(item.id, target.id, delta < 0 ? 'top' : 'bottom');
  };

  const reorderChip = (draggedId: string, targetId: string): void => {
    if (!editable || draggedId === targetId) return;
    const item = localChips.find((c) => c.id === draggedId);
    if (!item) return;
    const without = localChips.filter((c) => c.id !== draggedId);
    const at = without.findIndex((c) => c.id === targetId);
    if (at < 0) return;
    const next = [...without];
    next.splice(at, 0, item);
    const orderedNext = next.map((c, i) => ({ ...c, sortOrder: i }));
    setLocalChips(orderedNext);
    onChipReorder?.(emitOrder(orderedNext));
    say(t('reordered', { name: item.name }));
  };

  const submitCreate = (e: FormEvent): void => {
    e.preventDefault();
    if (!editable || saving) return;
    const name = createName.trim();
    if (name === '') { setCreateError(t('nameRequired')); say(t('nameRequired')); return; }
    const created: LabelItem = { id: `${id}-label-${Date.now()}`, name, color: createColor, sortOrder: local.length };
    setLocal((prev) => [...prev, created]);
    onCreate?.({ name, color: createColor });
    setCreateName('');
    setCreateError(null);
    setCreateOpen(false);
    say(t('created', { name }));
  };

  const submitEdit = (e: FormEvent, labelId: string): void => {
    e.preventDefault();
    if (!editable) return;
    const name = editName.trim();
    if (name === '') { setEditError(t('nameRequired')); say(t('nameRequired')); return; }
    setLocal((prev) => prev.map((l) => (l.id === labelId ? { ...l, name, color: editColor } : l)));
    onUpdate?.({ id: labelId, name, color: editColor });
    setEditId(null);
    setEditError(null);
    say(t('updated', { name }));
  };

  const confirmDelete = (labelId: string): void => {
    const item = local.find((l) => l.id === labelId);
    setLocal((prev) => prev.filter((l) => l.id !== labelId));
    onDelete?.({ id: labelId });
    setDeleteId(null);
    if (item) say(t('deleted', { name: item.name }));
  };

  const onRowKey = (e: ReactKeyboardEvent<HTMLButtonElement>, item: LabelItem): void => {
    if (!e.altKey || e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
    e.preventDefault();
    moveByKeyboard(item, e.key === 'ArrowUp' ? -1 : 1);
  };

  const states = [
    readOnly ? 'read-only' : null,
    loading ? 'loading' : null,
    local.length === 0 && localChips.length === 0 && !loading ? 'empty' : null,
    error !== null ? 'error' : null,
    saving ? 'saving' : null,
    failed ? 'failed' : null,
    success ? 'success' : null,
    conflict ? 'conflicted' : null,
    drag !== null || chipDrag !== null ? 'drop-target' : null,
  ].filter((s): s is string => s !== null);

  const rowNode = (item: LabelItem): ReactNode => (
    <li
      key={item.id}
      data-part="label-row"
      data-label-id={item.id}
      draggable={editable}
      onDragStart={(e: ReactDragEvent<HTMLLIElement>) => {
        if (!editable) { e.preventDefault(); return; }
        setDrag(item.id);
        try { e.dataTransfer?.setData('text/plain', item.id); e.dataTransfer.effectAllowed = 'move'; } catch { /* jsdom */ }
      }}
      onDragEnd={() => { setDrag(null); setDropAt(null); }}
      onDragOver={(e) => {
        if (drag === null) return;
        e.preventDefault();
        const rect = e.currentTarget.getBoundingClientRect();
        setDropAt({ id: item.id, edge: rect.height > 0 && e.clientY < rect.top + rect.height / 2 ? 'top' : 'bottom' });
      }}
      onDrop={(e) => {
        e.preventDefault();
        if (drag !== null && dropAt !== null) reorderTo(drag, item.id, dropAt.edge);
        setDrag(null);
        setDropAt(null);
      }}
      className="relative flex min-w-0 flex-col gap-1 rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised p-1"
    >
      {dropAt?.id === item.id && dropAt.edge === 'top' && (
        <div data-part="drop-indicator" data-edge="top" aria-hidden="true" className="absolute inset-x-0 top-0 h-[var(--border-width-thin)] bg-focus-ring" />
      )}
      {editId === item.id ? (
        <form data-part="edit-form" onSubmit={(e) => submitEdit(e, item.id)} noValidate className="flex min-w-0 flex-col gap-1">
          <input
            data-part="edit-input"
            aria-label={t('labelName')}
            value={editName}
            aria-invalid={editError !== null}
            aria-describedby={editError !== null ? `${id}-${item.id}-edit-error` : undefined}
            onChange={(e) => { setEditName(e.target.value); if (editError) setEditError(null); }}
            className={INPUT}
          />
          {editError !== null && <span id={`${id}-${item.id}-edit-error`} data-part="field-error" role="alert" className="text-caption text-error">{editError}</span>}
          <div className="flex flex-wrap items-center gap-1">
            <select data-part="edit-color-select" aria-label={t('color')} value={editColor} onChange={(e) => setEditColor(e.target.value)} className={INPUT}>
              {colors.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
            <button type="submit" data-part="edit-submit" className={`${TOUCH} rounded-md bg-surface-brand px-2 text-caption text-text-on-brand ${FOCUS}`}>{t('save')}</button>
            <button type="button" data-part="edit-cancel" onClick={() => { setEditId(null); setEditError(null); }} className={`${TOUCH} rounded-md border-[length:var(--border-width-hairline)] border-border-default px-2 text-caption text-text-body ${FOCUS}`}>{t('cancel')}</button>
          </div>
        </form>
      ) : (
        <div className="flex min-w-0 flex-wrap items-center gap-1">
          <span data-part="drag-grip" aria-hidden="true" className="inline-flex shrink-0 text-text-muted">
            <GripVertical className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />
          </span>
          <span data-part="color-swatch" aria-hidden="true" style={{ background: tokenVar(item.color) }} className="h-[var(--icon-size-md)] w-[var(--icon-size-md)] shrink-0 rounded-full border-[length:var(--border-width-hairline)] border-border-default" />
          <button
            type="button"
            data-part="row-trigger"
            aria-disabled={readOnly || undefined}
            onKeyDown={(e) => onRowKey(e, item)}
            className={`${TOUCH} min-w-0 flex-1 justify-start px-1 text-start ${FOCUS}`}
          >
            <span data-part="label-name" className="min-w-0 flex-1 truncate text-body text-text-body">{item.name}</span>
          </button>
          <button
            type="button"
            data-part="color-picker"
            disabled={!editable}
            aria-label={t('pickColor', { name: item.name })}
            aria-expanded={pickerFor === item.id}
            onClick={() => setPickerFor(pickerFor === item.id ? null : item.id)}
            className={`${TOUCH} px-1 text-text-muted ${FOCUS}`}
          >
            {t('color')}
          </button>
          <div data-part="row-actions" role="toolbar" aria-label={t('rowActions')} className="flex shrink-0 flex-wrap items-center gap-1">
            <button
              type="button"
              data-part="row-action"
              data-action="edit"
              disabled={!editable}
              aria-label={t('edit', { name: item.name })}
              onClick={() => { setEditId(item.id); setEditName(item.name); setEditColor(item.color); setEditError(null); }}
              className={`${TOUCH} rounded-md border-[length:var(--border-width-hairline)] border-border-default px-2 text-caption text-text-body ${FOCUS}`}
            >
              {t('edit')}
            </button>
            <button
              type="button"
              data-part="row-action"
              data-action="delete"
              disabled={!editable}
              aria-label={t('delete', { name: item.name })}
              onClick={() => setDeleteId(item.id)}
              className={`${TOUCH} rounded-md border-[length:var(--border-width-hairline)] border-border-default px-2 text-caption text-text-body ${FOCUS}`}
            >
              {t('delete')}
            </button>
          </div>
        </div>
      )}
      {pickerFor === item.id && editable && (
        <div data-part="color-options" role="group" aria-label={t('color')} className="flex flex-wrap items-center gap-1">
          {colorPicker !== undefined && colorPicker !== null ? colorPicker : colors.map((o) => (
            <button
              key={o.value}
              type="button"
              data-part="color-option"
              aria-pressed={item.color === o.value}
              aria-label={o.label}
              onClick={() => {
                setLocal((prev) => prev.map((l) => (l.id === item.id ? { ...l, color: o.value } : l)));
                onUpdate?.({ id: item.id, name: item.name, color: o.value });
                setPickerFor(null);
                say(t('updated', { name: item.name }));
              }}
              className={`${TOUCH} h-[var(--icon-size-md)] w-[var(--icon-size-md)] rounded-full border-[length:var(--border-width-thin)] ${item.color === o.value ? 'border-focus-ring' : 'border-border-default'} ${FOCUS}`}
              style={{ background: tokenVar(o.value) }}
            />
          ))}
        </div>
      )}
      {deleteId === item.id && (
        <div data-part="delete-confirm" role="alertdialog" aria-label={t('deleteTitle')} className="flex flex-wrap items-center gap-2 rounded-sm bg-surface-overlay p-1">
          <span className="min-w-0 flex-1 break-words text-caption text-text-body">{t('deleteConfirm', { name: item.name })}</span>
          <button type="button" data-part="confirm-action" onClick={() => confirmDelete(item.id)} className={`${TOUCH} rounded-md bg-surface-brand px-2 text-caption text-text-on-brand ${FOCUS}`}>{t('confirm')}</button>
          <button type="button" data-part="cancel-action" onClick={() => setDeleteId(null)} className={`${TOUCH} rounded-md border-[length:var(--border-width-hairline)] border-border-default px-2 text-caption text-text-body ${FOCUS}`}>{t('cancel')}</button>
        </div>
      )}
      {dropAt?.id === item.id && dropAt.edge === 'bottom' && (
        <div data-part="drop-indicator" data-edge="bottom" aria-hidden="true" className="absolute inset-x-0 bottom-0 h-[var(--border-width-thin)] bg-focus-ring" />
      )}
    </li>
  );

  return (
    <div
      {...rest}
      ref={attach}
      id={id}
      role="region"
      aria-label={t('labels')}
      aria-busy={loading ? 'true' : undefined}
      aria-readonly={readOnly || undefined}
      data-ui="label-manager"
      data-part="root"
      data-state={states.join(' ')}
      className={`flex w-full min-w-0 flex-col gap-2 rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-default p-3 text-text-body ${className ?? ''}`}
    >
      <div data-part="header" className="flex flex-wrap items-center gap-2">
        <h2 className="min-w-0 flex-1 truncate text-heading text-text-heading">{t('labels')}</h2>
        <button
          type="button"
          data-part="create-button"
          disabled={!editable}
          aria-expanded={createOpen}
          onClick={() => setCreateOpen((o) => !o)}
          className={`${TOUCH} rounded-md bg-surface-brand px-2 text-caption text-text-on-brand ${FOCUS}`}
        >
          <Plus aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />
          <span>{t('createLabel')}</span>
        </button>
      </div>

      {createOpen && editable && (
        <form data-part="create-form" onSubmit={submitCreate} noValidate className="flex min-w-0 flex-wrap items-end gap-2 rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised p-2">
          <div className="flex min-w-[12rem] flex-1 flex-col gap-1">
            <label htmlFor={`${id}-create-name`} className="text-caption text-text-body">{t('labelName')}</label>
            <input
              id={`${id}-create-name`}
              data-part="create-input"
              value={createName}
              aria-invalid={createError !== null}
              aria-describedby={createError !== null ? `${id}-create-error` : undefined}
              onChange={(e) => { setCreateName(e.target.value); if (createError) setCreateError(null); }}
              className={INPUT}
            />
            {createError !== null && <span id={`${id}-create-error`} data-part="field-error" role="alert" className="text-caption text-error">{createError}</span>}
          </div>
          <select data-part="create-color-select" aria-label={t('color')} value={createColor} onChange={(e) => setCreateColor(e.target.value)} className={INPUT}>
            {colors.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
          <button type="submit" data-part="create-submit" disabled={saving || !editable} className={`${TOUCH} rounded-md bg-surface-brand px-2 text-caption text-text-on-brand ${FOCUS}`}>
            {t('create')}
          </button>
        </form>
      )}

      {loading ? (
        <div aria-hidden="true" className="flex flex-col gap-2">
          {[0, 1, 2].map((i) => (
            <span key={i} data-part="skeleton" className="block h-[var(--component-field-height)] w-full rounded-md bg-surface-sunken opacity-[var(--opacity-surface-faint)] ds-pulse" />
          ))}
        </div>
      ) : local.length === 0 ? (
        <div data-part="empty" data-text="wrap" className="flex flex-col items-start gap-2 rounded-md border-[length:var(--border-width-hairline)] border-dashed border-border-default p-4">
          <p className="break-words text-body text-text-muted">{t('empty')}</p>
          {editable && (
            <button type="button" data-part="empty-action" onClick={() => setCreateOpen(true)} className={`${TOUCH} rounded-md bg-surface-brand px-2 text-caption text-text-on-brand ${FOCUS}`}>
              {t('createLabel')}
            </button>
          )}
        </div>
      ) : (
        <ul data-part="label-list" aria-label={t('labels')} className="flex min-w-0 flex-col gap-1">
          {local.map((item) => rowNode(item))}
        </ul>
      )}

      {localChips.length > 0 && (
        <div data-part="chip-list" role="group" aria-label={t('chips')} className="flex min-w-0 flex-wrap items-center gap-1">
          {localChips.map((chip) => (
            <button
              key={chip.id}
              type="button"
              data-part="chip"
              data-label-id={chip.id}
              draggable={editable}
              aria-disabled={readOnly || undefined}
              onDragStart={(e) => { if (!editable) { e.preventDefault(); return; } setChipDrag(chip.id); }}
              onDragEnd={() => { setChipDrag(null); setChipDropAt(null); }}
              onDragOver={(e) => { if (chipDrag !== null) { e.preventDefault(); setChipDropAt(chip.id); } }}
              onDrop={(e) => { e.preventDefault(); if (chipDrag !== null) reorderChip(chipDrag, chip.id); setChipDrag(null); setChipDropAt(null); }}
              onKeyDown={(e) => {
                if (!e.altKey || !editable) return;
                if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
                e.preventDefault();
                const at = localChips.findIndex((c) => c.id === chip.id);
                const target = localChips[at + (e.key === 'ArrowLeft' ? -1 : 1)];
                if (target) reorderChip(chip.id, target.id);
              }}
              className={`${TOUCH} rounded-full border-[length:var(--border-width-hairline)] ${chipDropAt === chip.id ? 'border-focus-ring' : 'border-border-default'} px-2 text-caption text-text-on-brand ${FOCUS}`}
              style={{ background: tokenVar(chip.color) }}
            >
              {chip.name}
            </button>
          ))}
        </div>
      )}

      {error !== null && (
        <div data-part="error" role="alert" data-text="wrap" className="break-words rounded-sm bg-surface-alert p-2 text-body text-error">{error}</div>
      )}
      {failed && (
        <div data-part="error" role="alert" className="flex flex-wrap items-center gap-2 rounded-sm bg-surface-alert p-2 text-caption text-error">
          <span className="min-w-0 flex-1 break-words">{t('saveFailed')}</span>
          <button type="button" data-part="retry" onClick={() => onRetry?.()} className={`${TOUCH} rounded-md border-[length:var(--border-width-hairline)] border-border-default px-2 text-caption text-text-body ${FOCUS}`}>{t('retry')}</button>
        </div>
      )}
      {success && (
        <div data-part="success" role="status" className="flex items-center gap-1 rounded-sm bg-surface-selected p-2 text-caption text-text-body">
          <Check aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />
          <span>{t('saveSuccess')}</span>
        </div>
      )}

      <span data-part="status" role="status" aria-live="polite" className="sr-only">{announce}</span>
    </div>
  );
});
