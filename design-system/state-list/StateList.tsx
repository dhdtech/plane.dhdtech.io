/**
 * StateList — project states and workflow state list (PLAN-09).
 * Grouped lists (backlog, unstarted, started, completed, canceled, intake, triage), draggable rows with
 * edge drop indicators and group change, color/default/edit/delete operations, mark-default, sequence
 * persistence callback, disabled/read-only states and keyboard reorder.
 */
import { Check, GripVertical, Plus, Star } from 'lucide-react';
import {
  forwardRef, useCallback, useEffect, useMemo, useRef, useState,
  type DragEvent as ReactDragEvent, type FormEvent, type HTMLAttributes, type KeyboardEvent as ReactKeyboardEvent, type ReactNode,
} from 'react';
import { translatorFor } from '../messages';
import type { Option } from '../types';

export interface ProjectStateItem {
  id: string;
  name: string;
  group: string;
  color: string;
  isDefault?: boolean;
  sequence?: number;
}

export interface StateGroupDef {
  id: string;
  label: string;
}

export interface StateMovePayload {
  id: string;
  fromGroup: string;
  toGroup: string;
  sequence: number;
}

export interface StateListProps extends Omit<HTMLAttributes<HTMLDivElement>, 'id'> {
  id: string;
  states: ReadonlyArray<ProjectStateItem>;
  groups?: ReadonlyArray<StateGroupDef>;
  colorOptions?: ReadonlyArray<Option>;
  readOnly?: boolean;
  loading?: boolean;
  error?: string | null;
  saving?: boolean;
  failed?: boolean;
  success?: boolean;
  conflict?: boolean;
  onCreate?: (payload: { name: string; group: string; color: string }) => void;
  onMove?: (payload: StateMovePayload) => void;
  onMarkDefault?: (payload: { id: string }) => void;
  onUpdate?: (payload: { id: string; name: string; color: string }) => void;
  onDelete?: (payload: { id: string }) => void;
  onRetry?: () => void;
}

const FOCUS =
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring focus-visible:ring-offset-[length:var(--focus-ring-offset)] focus-visible:ring-offset-surface-default';
const TOUCH = `inline-flex min-h-[var(--component-field-height)] min-w-[var(--component-field-height)] shrink-0 cursor-pointer items-center justify-center gap-2 rounded-md ${FOCUS}`;
const INPUT = `${TOUCH} w-full min-w-0 rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised px-2 text-body text-text-body ${FOCUS}`;
const DEFAULT_GROUPS: StateGroupDef[] = [
  { id: 'backlog', label: 'Backlog' },
  { id: 'unstarted', label: 'Unstarted' },
  { id: 'started', label: 'Started' },
  { id: 'completed', label: 'Completed' },
  { id: 'canceled', label: 'Canceled' },
  { id: 'intake', label: 'Intake' },
  { id: 'triage', label: 'Triage' },
];
const DEFAULT_COLORS = ['color.state.queued', 'color.state.running', 'color.state.resolved', 'color.state.pending', 'color.state.failed'];

/**
 * Resolve a color key to a CSS variable expression.
 *
 * @param color - Token name, CSS variable or hex fallback.
 * @returns A CSS color value.
 */
const tokenVar = (color: string): string => {
  if (color.startsWith('--')) return `var(${color})`;
  if (/^[a-z0-9.-]+$/i.test(color)) return `var(--${color.replace(/\./g, '-')})`;
  return color;
};

export const StateList = forwardRef<HTMLDivElement, StateListProps>(function StateList(
  {
    id, states, groups = DEFAULT_GROUPS, colorOptions = [], readOnly = false, loading = false,
    error = null, saving = false, failed = false, success = false, conflict = false,
    onCreate, onMove, onMarkDefault, onUpdate, onDelete, onRetry, className, ...rest
  },
  ref,
) {
  const t = translatorFor('state-list');
  const [local, setLocal] = useState<ProjectStateItem[]>(() => [...states]);
  useEffect(() => setLocal([...states]), [states]);
  const [drag, setDrag] = useState<{ id: string; fromGroup: string } | null>(null);
  const [dropTarget, setDropTarget] = useState<{ groupId: string; index: number; edge: 'top' | 'bottom' } | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [createName, setCreateName] = useState('');
  const [createGroup, setCreateGroup] = useState(groups[0]?.id ?? 'backlog');
  const [createColor, setCreateColor] = useState(colorOptions[0]?.value ?? DEFAULT_COLORS[0]!);
  const [createError, setCreateError] = useState<string | null>(null);
  const [editId, setEditId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editColor, setEditColor] = useState(DEFAULT_COLORS[0]!);
  const [editError, setEditError] = useState<string | null>(null);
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
  const colorList = colorOptions.length > 0 ? colorOptions : DEFAULT_COLORS.map((c) => ({ value: c, label: c }));

  const byGroup = useMemo(() => {
    const map = new Map<string, ProjectStateItem[]>();
    for (const g of groups) map.set(g.id, []);
    for (const s of local) {
      const list = map.get(s.group) ?? [];
      list.push(s);
      map.set(s.group, list);
    }
    for (const [, list] of map) list.sort((a, b) => (a.sequence ?? 0) - (b.sequence ?? 0));
    return map;
  }, [local, groups]);

  const moveState = (stateId: string, toGroup: string, index: number): void => {
    if (!editable) return;
    const item = local.find((s) => s.id === stateId);
    if (!item) return;
    const fromGroup = item.group;
    const source = (byGroup.get(fromGroup) ?? []).filter((s) => s.id !== stateId);
    const target = fromGroup === toGroup ? source : [...(byGroup.get(toGroup) ?? [])];
    const at = Math.max(0, Math.min(target.length, index));
    target.splice(at, 0, { ...item, group: toGroup, sequence: at });
    setLocal((prev) => {
      const next = prev.map((s) => {
        if (s.id === stateId) return { ...s, group: toGroup, sequence: at };
        const inTarget = target.filter((x) => x.id !== stateId).findIndex((x) => x.id === s.id);
        if (inTarget >= 0) return { ...s, sequence: inTarget + (inTarget >= at ? 1 : 0) };
        const inSource = source.findIndex((x) => x.id === s.id);
        if (inSource >= 0 && fromGroup !== toGroup) return { ...s, sequence: inSource };
        return s;
      });
      return next;
    });
    onMove?.({ id: stateId, fromGroup, toGroup, sequence: at });
    say(t('moved', { name: item.name, group: groups.find((g) => g.id === toGroup)?.label ?? toGroup, position: at + 1 }));
  };

  const markDefault = (stateId: string): void => {
    if (!editable) return;
    const item = local.find((s) => s.id === stateId);
    setLocal((prev) => prev.map((s) => ({ ...s, isDefault: s.id === stateId })));
    onMarkDefault?.({ id: stateId });
    if (item) say(t('markedDefault', { name: item.name }));
  };

  const submitCreate = (e: FormEvent): void => {
    e.preventDefault();
    if (!editable || saving) return;
    const name = createName.trim();
    if (name === '') { setCreateError(t('nameRequired')); say(t('nameRequired')); return; }
    const groupItems = byGroup.get(createGroup) ?? [];
    const created: ProjectStateItem = { id: `${id}-state-${Date.now()}`, name, group: createGroup, color: createColor, isDefault: false, sequence: groupItems.length };
    setLocal((prev) => [...prev, created]);
    onCreate?.({ name, group: createGroup, color: createColor });
    setCreateName('');
    setCreateError(null);
    setCreateOpen(false);
    say(t('created', { name }));
  };

  const submitEdit = (e: FormEvent, stateId: string): void => {
    e.preventDefault();
    if (!editable) return;
    const name = editName.trim();
    if (name === '') { setEditError(t('nameRequired')); say(t('nameRequired')); return; }
    setLocal((prev) => prev.map((s) => (s.id === stateId ? { ...s, name, color: editColor } : s)));
    onUpdate?.({ id: stateId, name, color: editColor });
    setEditId(null);
    setEditError(null);
    say(t('updated', { name }));
  };

  const confirmDelete = (stateId: string): void => {
    const item = local.find((s) => s.id === stateId);
    setLocal((prev) => prev.filter((s) => s.id !== stateId));
    onDelete?.({ id: stateId });
    setDeleteId(null);
    if (item) say(t('deleted', { name: item.name }));
  };

  const onRowKey = (e: ReactKeyboardEvent<HTMLButtonElement>, item: ProjectStateItem, list: ProjectStateItem[]): void => {
    if (!e.altKey || !e.key.startsWith('Arrow')) return;
    e.preventDefault();
    if (!editable) return;
    const at = list.findIndex((s) => s.id === item.id);
    if (e.key === 'ArrowUp' && at > 0) moveState(item.id, item.group, at - 1);
    else if (e.key === 'ArrowDown' && at < list.length - 1) moveState(item.id, item.group, at + 1);
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      const gi = groups.findIndex((g) => g.id === item.group);
      const target = groups[gi + (e.key === 'ArrowRight' ? 1 : -1)];
      if (target) moveState(item.id, target.id, (byGroup.get(target.id) ?? []).length);
    }
  };

  const statesList = [
    readOnly ? 'read-only' : null,
    loading ? 'loading' : null,
    local.length === 0 && !loading ? 'empty' : null,
    error !== null ? 'error' : null,
    saving ? 'saving' : null,
    failed ? 'failed' : null,
    success ? 'success' : null,
    conflict ? 'conflicted' : null,
    drag !== null ? 'drop-target' : null,
  ].filter((s): s is string => s !== null);

  const rowNode = (item: ProjectStateItem, list: ProjectStateItem[]): ReactNode => (
    <li
      key={item.id}
      data-part="state-row"
      data-state-id={item.id}
      data-state={item.isDefault ? 'selected' : undefined}
      draggable={editable}
      onDragStart={(e: ReactDragEvent<HTMLLIElement>) => {
        if (!editable) { e.preventDefault(); return; }
        setDrag({ id: item.id, fromGroup: item.group });
        try { e.dataTransfer?.setData('text/plain', item.id); e.dataTransfer.effectAllowed = 'move'; } catch { /* jsdom */ }
      }}
      onDragEnd={() => { setDrag(null); setDropTarget(null); }}
      onDragOver={(e) => {
        if (drag === null) return;
        e.preventDefault();
        const rect = e.currentTarget.getBoundingClientRect();
        const edge = rect.height > 0 && e.clientY < rect.top + rect.height / 2 ? 'top' : 'bottom';
        const at = list.findIndex((s) => s.id === item.id);
        setDropTarget({ groupId: item.group, index: edge === 'top' ? at : at + 1, edge });
      }}
      className="relative flex min-w-0 flex-col gap-1 rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised p-1"
    >
      {dropTarget?.groupId === item.group && dropTarget.index === list.findIndex((s) => s.id === item.id) && (
        <div data-part="drop-indicator" data-edge="top" aria-hidden="true" className="absolute inset-x-0 top-0 h-[var(--border-width-thin)] bg-focus-ring" />
      )}
      {editId === item.id ? (
        <form data-part="edit-form" onSubmit={(e) => submitEdit(e, item.id)} noValidate className="flex min-w-0 flex-col gap-1">
          <input
            data-part="edit-input"
            aria-label={t('stateName')}
            value={editName}
            aria-invalid={editError !== null}
            aria-describedby={editError !== null ? `${id}-${item.id}-edit-error` : undefined}
            onChange={(e) => { setEditName(e.target.value); if (editError) setEditError(null); }}
            className={INPUT}
          />
          {editError !== null && <span id={`${id}-${item.id}-edit-error`} data-part="field-error" role="alert" className="text-caption text-error">{editError}</span>}
          <div className="flex flex-wrap items-center gap-1">
            <select data-part="edit-color-select" aria-label={t('color')} value={editColor} onChange={(e) => setEditColor(e.target.value)} className={INPUT}>
              {colorList.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
            <button type="submit" data-part="edit-submit" className={`${TOUCH} rounded-md bg-surface-brand px-2 text-caption text-text-on-brand ${FOCUS}`}>{t('save')}</button>
            <button type="button" data-part="edit-cancel" onClick={() => { setEditId(null); setEditError(null); }} className={`${TOUCH} rounded-md border-[length:var(--border-width-hairline)] border-border-default px-2 text-caption text-text-body ${FOCUS}`}>{t('cancel')}</button>
          </div>
        </form>
      ) : (
        <div className="flex min-w-0 flex-wrap items-center gap-1">
          <span data-part="row-drag-grip" aria-hidden="true" className="inline-flex shrink-0 text-text-muted">
            <GripVertical className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />
          </span>
          <span data-part="color-swatch" aria-hidden="true" style={{ background: tokenVar(item.color) }} className="h-[var(--icon-size-md)] w-[var(--icon-size-md)] shrink-0 rounded-full border-[length:var(--border-width-hairline)] border-border-default" />
          <button
            type="button"
            data-part="row-trigger"
            aria-pressed={item.isDefault === true}
            aria-disabled={readOnly || undefined}
            onKeyDown={(e) => onRowKey(e, item, list)}
            className={`${TOUCH} min-w-0 flex-1 justify-start px-1 text-start ${FOCUS}`}
          >
            <span data-part="state-name" className="min-w-0 flex-1 truncate text-body text-text-body">{item.name}</span>
            {item.isDefault && (
              <span data-part="default-badge" className="inline-flex items-center gap-1 rounded-full bg-surface-selected px-2 text-caption text-text-body">
                <Star aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />
                {t('default')}
              </span>
            )}
          </button>
          <div data-part="row-actions" role="toolbar" aria-label={t('rowActions')} className="flex shrink-0 flex-wrap items-center gap-1">
            <button
              type="button"
              data-part="row-action"
              data-action="default"
              disabled={!editable || item.isDefault === true}
              aria-label={t('markDefault', { name: item.name })}
              onClick={() => markDefault(item.id)}
              className={`${TOUCH} px-1 text-text-muted ${FOCUS}`}
            >
              <Star aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />
            </button>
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
      {deleteId === item.id && (
        <div data-part="delete-confirm" role="alertdialog" aria-label={t('deleteTitle')} className="flex flex-wrap items-center gap-2 rounded-sm bg-surface-overlay p-1">
          <span className="min-w-0 flex-1 break-words text-caption text-text-body">{t('deleteConfirm', { name: item.name })}</span>
          <button type="button" data-part="confirm-action" onClick={() => confirmDelete(item.id)} className={`${TOUCH} rounded-md bg-surface-brand px-2 text-caption text-text-on-brand ${FOCUS}`}>{t('confirm')}</button>
          <button type="button" data-part="cancel-action" onClick={() => setDeleteId(null)} className={`${TOUCH} rounded-md border-[length:var(--border-width-hairline)] border-border-default px-2 text-caption text-text-body ${FOCUS}`}>{t('cancel')}</button>
        </div>
      )}
    </li>
  );

  return (
    <div
      {...rest}
      ref={attach}
      id={id}
      role="region"
      aria-label={t('states')}
      aria-busy={loading ? 'true' : undefined}
      aria-readonly={readOnly || undefined}
      data-ui="state-list"
      data-part="root"
      data-state={statesList.join(' ')}
      className={`flex w-full min-w-0 flex-col gap-2 rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-default p-3 text-text-body ${className ?? ''}`}
    >
      <div data-part="header" className="flex flex-wrap items-center gap-2">
        <h2 className="min-w-0 flex-1 truncate text-heading text-text-heading">{t('states')}</h2>
        <button
          type="button"
          data-part="create-button"
          disabled={!editable}
          aria-expanded={createOpen}
          onClick={() => setCreateOpen((o) => !o)}
          className={`${TOUCH} rounded-md bg-surface-brand px-2 text-caption text-text-on-brand ${FOCUS}`}
        >
          <Plus aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />
          <span>{t('createState')}</span>
        </button>
      </div>

      {createOpen && editable && (
        <form data-part="create-form" onSubmit={submitCreate} noValidate className="flex min-w-0 flex-wrap items-end gap-2 rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised p-2">
          <div className="flex min-w-[12rem] flex-1 flex-col gap-1">
            <label htmlFor={`${id}-create-name`} className="text-caption text-text-body">{t('stateName')}</label>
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
          <select data-part="create-group-select" aria-label={t('group')} value={createGroup} onChange={(e) => setCreateGroup(e.target.value)} className={INPUT}>
            {groups.map((g) => <option key={g.id} value={g.id}>{g.label}</option>)}
          </select>
          <select data-part="create-color-select" aria-label={t('color')} value={createColor} onChange={(e) => setCreateColor(e.target.value)} className={INPUT}>
            {colorList.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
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
      ) : (
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {groups.map((group) => {
            const list = byGroup.get(group.id) ?? [];
            const isOver = dropTarget?.groupId === group.id;
            return (
              <section
                key={group.id}
                data-part="group"
                data-group-id={group.id}
                onDragOver={(e) => {
                  if (drag === null) return;
                  e.preventDefault();
                  if (!isOver || dropTarget?.index === list.length) {
                    const rect = e.currentTarget.getBoundingClientRect();
                    const edge = rect.height > 0 && e.clientY < rect.top + rect.height / 2 ? 'top' : 'bottom';
                    setDropTarget({ groupId: group.id, index: edge === 'top' ? 0 : list.length, edge });
                  }
                }}
                onDragLeave={(e) => {
                  if (!e.currentTarget.contains(e.relatedTarget as Node | null) && dropTarget?.groupId === group.id) setDropTarget(null);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  if (drag === null || dropTarget === null) return;
                  moveState(drag.id, dropTarget.groupId, dropTarget.index);
                  setDrag(null);
                  setDropTarget(null);
                }}
                className={`relative flex min-w-0 flex-col gap-1 rounded-md border-[length:var(--border-width-hairline)] p-2 ${isOver ? 'border-focus-ring bg-surface-selected' : 'border-border-default bg-surface-lane'}`}
              >
                {isOver && dropTarget?.edge === 'top' && (
                  <div data-part="drop-indicator" data-edge="top" aria-hidden="true" className="absolute inset-x-0 top-0 h-[var(--border-width-thin)] bg-focus-ring" />
                )}
                <h3 data-part="group-title" className="text-caption font-semibold text-text-heading">{group.label}</h3>
                <ul data-part="group-list" aria-label={group.label} className="flex min-w-0 flex-col gap-1">
                  {list.map((item) => rowNode(item, list))}
                </ul>
                {list.length === 0 && (
                  <div data-part="empty" data-text="wrap" className="break-words p-2 text-caption text-text-muted">{t('emptyGroup')}</div>
                )}
                {isOver && dropTarget?.edge === 'bottom' && (
                  <div data-part="drop-indicator" data-edge="bottom" aria-hidden="true" className="absolute inset-x-0 bottom-0 h-[var(--border-width-thin)] bg-focus-ring" />
                )}
              </section>
            );
          })}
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
