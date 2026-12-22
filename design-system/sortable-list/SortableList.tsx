/** SortableList: pointer and keyboard reorderable list with shared drag handle, drop indicator, preview and live announcements. */
import {
  forwardRef,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type HTMLAttributes,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import { DragHandle } from '../drag-handle/DragHandle';
import { DropIndicator, type DropPosition } from '../drop-indicator/DropIndicator';
import { translatorFor } from '../messages';
import type { Slot } from '../types';

export interface SortableItem {
  id: string;
  label: string;
  disabled?: boolean;
}

export type SortableDropZone = 'closest-edge' | 'tree-item';

export interface SortableListProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  items?: SortableItem[];
  /** closest-edge targets before/after; tree-item targets inside. */
  dropZone?: SortableDropZone;
  /** ArrowUp/ArrowDown reorder alternative on the focused handle. */
  keyboardReorder?: boolean;
  /** Custom drag preview node for the dragged item. */
  renderPreview?: (item: SortableItem) => Slot;
  /** Alias for renderPreview. */
  dragPreview?: (item: SortableItem) => Slot;
  /** Called with the reordered list on a valid drop or keyboard move. */
  onReorder?: (items: SortableItem[]) => void;
}

type DragState = {
  id: string;
  pointerId: number;
  targetId: string | null;
  position: DropPosition | null;
  x: number;
  y: number;
  preview: boolean;
};

const ROOT = 'flex w-full list-none flex-col gap-1';
const ITEM = 'relative flex w-full flex-col rounded-[var(--radius-sm)]';

/**
 * Move one item relative to a target.
 *
 * @param list - Current order.
 * @param id - Dragged item id.
 * @param targetId - Target item id.
 * @param position - before, after or inside (treated as after in the flat list).
 * @returns The reordered list, or null when the move is invalid.
 */
function moveItem(list: SortableItem[], id: string, targetId: string, position: DropPosition): SortableItem[] | null {
  const from = list.findIndex((item) => item.id === id);
  if (from < 0 || id === targetId || !list.some((item) => item.id === targetId)) return null;
  const next = [...list];
  const [moved] = next.splice(from, 1);
  if (!moved) return null;
  const targetIndex = next.findIndex((item) => item.id === targetId);
  if (targetIndex < 0) return null;
  const insertAt = position === 'before' ? targetIndex : targetIndex + 1;
  next.splice(insertAt, 0, moved);
  return next;
}

export const SortableList = forwardRef<HTMLDivElement, SortableListProps>(function SortableList(
  { items, dropZone = 'closest-edge', keyboardReorder = true, renderPreview, dragPreview, onReorder, className, ...rest },
  ref,
) {
  const t = translatorFor('sortable-list');
  const [itemsState, setItemsState] = useState<SortableItem[]>(() => items ?? []);
  const [drag, setDrag] = useState<DragState | null>(null);
  const [announcement, setAnnouncement] = useState('');
  const itemsRef = useRef<SortableItem[]>(itemsState);
  const dragRef = useRef<DragState | null>(null);
  const handleRefs = useRef<Map<string, HTMLButtonElement | null>>(new Map());
  const pendingFocus = useRef<string | null>(null);
  itemsRef.current = itemsState;

  useEffect(() => {
    setItemsState(items ?? []);
    itemsRef.current = items ?? [];
  }, [items]);

  const setDragState = (next: DragState | null) => {
    dragRef.current = next;
    setDrag(next);
  };

  const restoreFocus = (id: string) => {
    const focus = () => {
      const node = handleRefs.current.get(id);
      if (node) node.focus();
    };
    focus();
    if (typeof setTimeout === 'function') setTimeout(focus, 0);
  };

  useEffect(() => {
    if (!pendingFocus.current) return;
    const id = pendingFocus.current;
    pendingFocus.current = null;
    restoreFocus(id);
  }, [itemsState]);

  const cancelDrag = (current: DragState, kind: 'cancelled' | 'interrupted') => {
    setDragState(null);
    setAnnouncement(t(kind));
    restoreFocus(current.id);
  };

  const finishDrop = (current: DragState) => {
    const list = itemsRef.current;
    if (!current.targetId || !current.position) {
      setDragState(null);
      setAnnouncement(t('rejected'));
      restoreFocus(current.id);
      return;
    }
    const next = moveItem(list, current.id, current.targetId, current.position);
    setDragState(null);
    if (!next || next.every((item, i) => item.id === list[i]?.id)) {
      setAnnouncement(t('rejected'));
      restoreFocus(current.id);
      return;
    }
    setItemsState(next);
    itemsRef.current = next;
    onReorder?.(next);
    const moved = next.find((item) => item.id === current.id);
    const position = next.findIndex((item) => item.id === current.id) + 1;
    pendingFocus.current = current.id;
    setAnnouncement(t('reordered', { label: moved?.label ?? '', position, total: next.length }));
    restoreFocus(current.id);
  };

  const active = drag !== null;
  useEffect(() => {
    if (!active) return undefined;
    const targetOf = (event: PointerEvent): HTMLElement | null => {
      const direct = (event.target as Element | null)?.closest?.('[data-part="item"]') as HTMLElement | null;
      if (direct) return direct;
      for (const el of Array.from(document.querySelectorAll<HTMLElement>('[data-part="item"]'))) {
        const rect = el.getBoundingClientRect();
        if (rect.height > 0 && event.clientX >= rect.left && event.clientX <= rect.right && event.clientY >= rect.top && event.clientY <= rect.bottom) return el;
      }
      return null;
    };
    const onMove = (event: PointerEvent) => {
      const current = dragRef.current;
      if (!current) return;
      const targetEl = targetOf(event);
      const targetId = targetEl?.getAttribute('data-id') ?? null;
      if (!targetId || targetId === current.id) {
        setDragState({ ...current, targetId: null, position: null, x: event.clientX || current.x, y: event.clientY || current.y });
        return;
      }
      let position: DropPosition;
      if (dropZone === 'tree-item') {
        position = 'inside';
      } else {
        const rect = targetEl?.getBoundingClientRect();
        const mid = rect ? rect.top + rect.height / 2 : 0;
        position = event.clientY && event.clientY >= mid ? 'after' : 'before';
      }
      setDragState({ ...current, targetId, position, x: event.clientX || current.x, y: event.clientY || current.y });
    };
    const onUp = () => {
      const current = dragRef.current;
      if (!current) return;
      finishDrop(current);
    };
    const onCancel = () => {
      const current = dragRef.current;
      if (!current) return;
      cancelDrag(current, 'cancelled');
    };
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      const current = dragRef.current;
      if (!current) return;
      event.preventDefault();
      cancelDrag(current, 'cancelled');
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onCancel);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onCancel);
      window.removeEventListener('keydown', onKey);
    };
  }, [active, dropZone]);

  const startDrag = (event: ReactPointerEvent<HTMLButtonElement>, item: SortableItem) => {
    if (item.disabled) return;
    try {
      (event.currentTarget as HTMLElement).setPointerCapture?.(event.pointerId);
    } catch {
      // Pointer capture is optional in non-browser test environments.
    }
    const next: DragState = {
      id: item.id,
      pointerId: event.pointerId ?? 0,
      targetId: null,
      position: null,
      x: event.clientX ?? 0,
      y: event.clientY ?? 0,
      preview: true,
    };
    setDragState(next);
    setAnnouncement(t('grabbed', { label: item.label }));
  };

  const onHandleKey = (event: KeyboardEvent<HTMLButtonElement>, item: SortableItem) => {
    if (!keyboardReorder || (event.key !== 'ArrowUp' && event.key !== 'ArrowDown')) return;
    const list = itemsRef.current;
    const index = list.findIndex((entry) => entry.id === item.id);
    const destination = event.key === 'ArrowUp' ? index - 1 : index + 1;
    if (index < 0 || destination < 0 || destination >= list.length) return;
    event.preventDefault();
    const next = [...list];
    const a = next[index];
    const b = next[destination];
    if (!a || !b || a.disabled || b.disabled) return;
    next[index] = b;
    next[destination] = a;
    setItemsState(next);
    itemsRef.current = next;
    onReorder?.(next);
    pendingFocus.current = item.id;
    setAnnouncement(t('reordered', { label: item.label, position: destination + 1, total: next.length }));
    restoreFocus(item.id);
  };

  const draggedItem = drag ? itemsState.find((item) => item.id === drag.id) ?? null : null;

  const indicator = (item: SortableItem) => {
    if (!drag || drag.targetId !== item.id || !drag.position) return null;
    return <DropIndicator data-part="drop-indicator" position={drag.position} orientation="horizontal" />;
  };

  const rootProps = rest as { 'aria-label'?: string };
  return (
    <div
      {...rest}
      ref={ref}
      role="list"
      aria-label={rootProps['aria-label'] ?? t('list')}
      data-ui="sortable-list"
      data-part="root"
      data-drop-zone={dropZone}
      data-dragging={drag ? 'true' : 'false'}
      className={[ROOT, className].filter(Boolean).join(' ')}
    >
      {itemsState.map((item, index) => (
        <div
          key={item.id}
          role="listitem"
          data-part="item"
          data-id={item.id}
          data-dragging={drag?.id === item.id ? 'true' : undefined}
          data-disabled={item.disabled ? 'true' : undefined}
          className={[ITEM, drag?.id === item.id ? 'opacity-[var(--opacity-muted)]' : ''].filter(Boolean).join(' ')}
          style={{ '--i': Math.min(index, 8) } as CSSProperties}
        >
          {drag?.targetId === item.id && drag.position === 'before' ? indicator(item) : null}
          <div className="flex w-full items-center gap-2 rounded-[var(--radius-sm)] border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised px-2 py-1">
            <DragHandle
              ref={(node) => { handleRefs.current.set(item.id, node); }}
              data-part="handle"
              label={t('handleFor', { label: item.label })}
              disabled={item.disabled}
              onPointerDown={(event) => startDrag(event, item)}
              onKeyDown={(event) => onHandleKey(event, item)}
              onLostPointerCapture={() => {
                const current = dragRef.current;
                if (current && current.id === item.id) cancelDrag(current, 'interrupted');
              }}
              onPointerCancel={() => {
                const current = dragRef.current;
                if (current && current.id === item.id) cancelDrag(current, 'cancelled');
              }}
            />
            <span data-part="label" className="min-w-0 flex-1 truncate text-body text-text-body">{item.label}</span>
          </div>
          {drag?.targetId === item.id && drag.position === 'after' ? indicator(item) : null}
          {drag?.targetId === item.id && drag.position === 'inside' ? indicator(item) : null}
        </div>
      ))}
      <span data-part="status" role="status" aria-live="polite" className="sr-only">{announcement}</span>
      {drag && draggedItem ? (
        <div
          data-part="drag-preview"
          data-preview-for={drag.id}
          aria-hidden="true"
          className="pointer-events-none fixed z-[var(--layer-popover)] rounded-md border border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised px-3 py-2 text-body text-text-body shadow-md"
          style={{ left: drag.x, top: drag.y }}
        >
          {(renderPreview ?? dragPreview) ? (renderPreview ?? dragPreview)!(draggedItem) : draggedItem.label}
        </div>
      ) : null}
    </div>
  );
});
