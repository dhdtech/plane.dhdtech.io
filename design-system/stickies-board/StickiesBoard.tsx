/** Stickies board: note cards, masonry/infinite/truncated/list layouts, 8-color palette, reorder, all-stickies modal and debounced save. */
import { forwardRef, useEffect, useRef, useState, type HTMLAttributes } from 'react';
import { Button } from '../button/Button';
import { Dialog } from '../dialog/Dialog';
import { EmptyState } from '../empty-state/EmptyState';
import { InlineAlert } from '../inline-alert/InlineAlert';
import { InputSearch } from '../input-search/InputSearch';
import { InputTextarea } from '../input-textarea/InputTextarea';
import { translatorFor } from '../messages';

export type StickyColor = 'yellow' | 'orange' | 'red' | 'pink' | 'purple' | 'blue' | 'green' | 'gray';
export type StickyLayout = 'masonry' | 'infinite' | 'truncated' | 'list';

export interface StickyNote {
  id: string;
  content: string;
  color: StickyColor;
  updatedAt?: string;
}

export interface StickiesBoardProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title' | 'onChange'> {
  layout?: StickyLayout;
  stickies?: Array<StickyNote>;
  readOnly?: boolean;
  maxItems?: number;
  hasMore?: boolean;
  onLoadMore?: () => void;
  saveDelayMs?: number;
  onSave?: (id: string, content: string) => void;
  onColorChange?: (id: string, color: StickyColor) => void;
  onReorder?: (ids: Array<string>) => void;
  onMove?: (id: string, direction: 'up' | 'down') => void;
  onCreate?: () => void;
  onRequestDelete?: (id: string) => void;
  onDelete?: (id: string) => void;
  onOpenAll?: () => void;
  editor?: import('react').ReactNode;
  loading?: boolean;
  error?: boolean;
  disabled?: boolean;
}

const EN: Record<string, string> = {
  title: 'Stickies',
  emptyTitle: 'No stickies yet',
  emptyBody: 'Create a sticky to capture a quick note for your workspace.',
  createSticky: 'New sticky',
  recent: 'Recent: {content}',
  recentEmpty: 'No recent sticky',
  expandBar: 'Show sticky actions',
  collapseBar: 'Hide sticky actions',
  allStickies: 'All stickies',
  colorPalette: 'Sticky color',
  yellow: 'Yellow',
  orange: 'Orange',
  red: 'Red',
  pink: 'Pink',
  purple: 'Purple',
  blue: 'Blue',
  green: 'Green',
  gray: 'Gray',
  content: 'Sticky content',
  expand: 'Edit sticky',
  collapse: 'Collapse sticky',
  delete: 'Delete',
  moveUp: 'Move sticky up',
  moveDown: 'Move sticky down',
  dragHandle: 'Drag to reorder sticky',
  saving: 'Saving…',
  allStickiesTitle: 'All stickies',
  searchStickies: 'Search stickies',
  noResults: 'No stickies match your search.',
  close: 'Close',
  deleteTitle: 'Delete sticky',
  deleteBody: 'This sticky will be removed. This action cannot be undone.',
  cancel: 'Cancel',
  confirmDelete: 'Delete sticky',
  loadMore: 'Load more',
  loading: 'Loading stickies',
  error: 'Could not load stickies.',
  readOnly: 'These stickies are read-only.',
  truncatedNote: 'Showing {shown} of {total} stickies',
  saveError: 'This sticky is read-only.',
  stickyList: 'Sticky notes',
};

const COLOR_CLASS: Record<StickyColor, string> = {
  yellow: 'bg-[color-mix(in_srgb,var(--color-warning)_16%,var(--color-surface-raised))]',
  orange: 'bg-[color-mix(in_srgb,var(--color-amber-500)_16%,var(--color-surface-raised))]',
  red: 'bg-[color-mix(in_srgb,var(--color-error)_16%,var(--color-surface-raised))]',
  pink: 'bg-[color-mix(in_srgb,var(--color-brand-500)_16%,var(--color-surface-raised))]',
  purple: 'bg-[color-mix(in_srgb,var(--color-accent-500)_16%,var(--color-surface-raised))]',
  blue: 'bg-[color-mix(in_srgb,var(--color-info)_16%,var(--color-surface-raised))]',
  green: 'bg-[color-mix(in_srgb,var(--color-success)_16%,var(--color-surface-raised))]',
  gray: 'bg-[color-mix(in_srgb,var(--color-neutral-400)_16%,var(--color-surface-raised))]',
};
const PALETTE: Array<StickyColor> = ['yellow', 'orange', 'red', 'pink', 'purple', 'blue', 'green', 'gray'];

const FOCUS =
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring focus-visible:ring-offset-[length:var(--focus-ring-offset)] focus-visible:ring-offset-surface-default';
const ROOT = 'flex w-full min-w-0 max-w-full flex-col gap-4 text-text-body';
const HEADER = 'flex w-full min-w-0 flex-wrap items-center justify-between gap-2';
const TITLE = 'm-0 text-heading font-semibold text-text-heading';
const ACTION_BAR = 'flex w-full min-w-0 flex-col gap-2 rounded-lg border-[length:var(--border-width-hairline)] border-border-card bg-surface-raised p-3';
const BAR_ROW = 'flex w-full min-w-0 flex-wrap items-center justify-between gap-2';
const RECENT = 'min-w-0 flex-1 truncate text-caption text-text-muted';
const BOARD = 'w-full min-w-0';
const BOARD_MASONRY = 'columns-1 gap-4 sm:columns-2 lg:columns-3 [&>*]:mb-4 [&>*]:break-inside-avoid';
const BOARD_LIST = 'flex flex-col gap-3';
const BOARD_SCROLL = 'flex max-h-[70vh] flex-col gap-3 overflow-y-auto';
const STICKY = 'flex w-full min-w-0 flex-col gap-2 rounded-lg border-[length:var(--border-width-hairline)] border-border-card p-3 text-text-body';
const STICKY_TOP = 'flex w-full min-w-0 items-start gap-2';
const HANDLE = `inline-flex min-h-[var(--component-field-height)] min-w-[var(--component-field-height)] shrink-0 cursor-grab items-center justify-center rounded-md text-text-muted ${FOCUS}`;
const CONTENT = 'min-w-0 flex-1 text-body text-text-body break-words whitespace-pre-wrap';
const TOOLBAR = 'flex w-full min-w-0 flex-wrap items-center gap-1';
const SWATCH = `inline-flex size-[var(--component-field-height)] shrink-0 items-center justify-center rounded-md border-[length:var(--border-width-thin)] border-border-default ${FOCUS}`;
const ROW = 'flex w-full min-w-0 flex-wrap items-center gap-2';
const SAVING = 'text-caption text-text-muted';
const DIALOG_LIST = 'm-0 flex w-full list-none flex-col gap-2 p-0';
const DIALOG_ROW = 'flex min-h-[var(--component-field-height)] w-full min-w-0 flex-wrap items-center gap-2 rounded-md border-[length:var(--border-width-hairline)] border-border-default p-2';

/**
 * Stickies board with note editing, color palette, drag/keyboard reorder and all-stickies search modal.
 */
export const StickiesBoard = forwardRef<HTMLDivElement, StickiesBoardProps>(function StickiesBoard(
  {
    layout = 'masonry',
    stickies = [],
    readOnly = false,
    maxItems = 6,
    hasMore = false,
    onLoadMore,
    saveDelayMs = 600,
    onSave,
    onColorChange,
    onReorder,
    onMove,
    onCreate,
    onRequestDelete,
    onDelete,
    onOpenAll,
    editor,
    loading = false,
    error = false,
    disabled = false,
    className,
    ...rest
  },
  ref,
) {
  const source = translatorFor('stickies-board');
  const t = (key: string, params?: Record<string, string | number>) => {
    const v = source(key);
    if (v !== key) return source(key, params);
    let out = EN[key] ?? key;
    if (params) for (const [k, val] of Object.entries(params)) out = out.replaceAll(`{${k}}`, String(val));
    return out;
  };
  const blocked = readOnly || disabled;
  const states = [readOnly && 'read-only', loading && 'loading', error && 'error', disabled && 'disabled'].filter(Boolean).join(' ');
  const [notes, setNotes] = useState<Array<StickyNote>>(stickies);
  const [expandedId, setExpandedId] = useState<string | null>(stickies[0]?.id ?? null);
  const [barOpen, setBarOpen] = useState(false);
  const [allOpen, setAllOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [pendingSave, setPendingSave] = useState<Array<string>>([]);
  const timers = useRef<Record<string, ReturnType<typeof setTimeout>>>({});

  useEffect(() => {
    const current = timers.current;
    return () => {
      for (const key of Object.keys(current)) clearTimeout(current[key]);
    };
  }, []);

  const scheduleSave = (id: string, value: string) => {
    if (timers.current[id]) clearTimeout(timers.current[id]);
    setPendingSave((prev) => (prev.includes(id) ? prev : [...prev, id]));
    timers.current[id] = setTimeout(() => {
      setPendingSave((prev) => prev.filter((x) => x !== id));
      onSave?.(id, value);
    }, saveDelayMs);
  };

  const editNote = (id: string, value: string) => {
    if (blocked) return;
    setNotes((prev) => prev.map((note) => (note.id === id ? { ...note, content: value } : note)));
    scheduleSave(id, value);
  };

  const changeColor = (id: string, color: StickyColor) => {
    if (blocked) return;
    setNotes((prev) => prev.map((note) => (note.id === id ? { ...note, color } : note)));
    onColorChange?.(id, color);
  };

  const reorder = (fromId: string, toId: string) => {
    if (blocked || fromId === toId) return;
    const ids = notes.map((n) => n.id);
    const next = ids.filter((x) => x !== fromId);
    const at = next.indexOf(toId);
    next.splice(at < 0 ? next.length : at, 0, fromId);
    const ordered = next.map((id) => notes.find((n) => n.id === id)).filter((n): n is StickyNote => n !== undefined);
    setNotes(ordered);
    onReorder?.(next);
  };

  const move = (id: string, direction: 'up' | 'down') => {
    if (blocked) return;
    const ids = notes.map((n) => n.id);
    const index = ids.indexOf(id);
    const target = direction === 'up' ? index - 1 : index + 1;
    if (index < 0 || target < 0 || target >= ids.length) return;
    const next = [...ids];
    const [item] = next.splice(index, 1);
    if (item !== undefined) next.splice(target, 0, item);
    const ordered = next.map((nid) => notes.find((n) => n.id === nid)).filter((n): n is StickyNote => n !== undefined);
    setNotes(ordered);
    onReorder?.(next);
    onMove?.(id, direction);
  };

  const confirmDelete = () => {
    if (!pendingDeleteId) return;
    const id = pendingDeleteId;
    setNotes((prev) => prev.filter((note) => note.id !== id));
    onDelete?.(id);
    setPendingDeleteId(null);
  };

  const visibleNotes = layout === 'truncated' ? notes.slice(0, maxItems) : notes;
  const recentNote = notes[0] ?? null;
  const filteredAll = query
    ? notes.filter((note) => note.content.toLowerCase().includes(query.toLowerCase()))
    : notes;
  const boardClass =
    layout === 'list' ? BOARD_LIST : layout === 'infinite' ? BOARD_SCROLL : BOARD_MASONRY;

  return (
    <div
      {...rest}
      ref={ref}
      data-ui="stickies-board"
      data-part="root"
      data-state={states || undefined}
      data-layout={layout}
      role="region"
      aria-label={t('title')}
      aria-busy={loading || undefined}
      aria-disabled={disabled || undefined}
      className={[ROOT, className].filter(Boolean).join(' ')}
    >
      <header data-part="header" className={HEADER}>
        <h2 data-part="title" className={TITLE}>{t('title')}</h2>
        <Button variant="secondary" data-part="all-stickies" onClick={() => { setAllOpen(true); onOpenAll?.(); }}>
          {t('allStickies')}
        </Button>
      </header>

      {loading ? <span className="sr-only" role="status">{t('loading')}</span> : null}
      {error ? <InlineAlert tone="error" title={t('error')} /> : null}
      {readOnly ? <InlineAlert tone="info" title={t('readOnly')} /> : null}

      <div data-part="action-bar" className={ACTION_BAR}>
        <div className={BAR_ROW}>
          <span data-part="recent" className={RECENT}>
            {recentNote ? t('recent', { content: recentNote.content }) : t('recentEmpty')}
          </span>
          <Button
            variant="ghost"
            data-part="action-bar-toggle"
            aria-expanded={barOpen}
            onClick={() => setBarOpen((v) => !v)}
          >
            {barOpen ? t('collapseBar') : t('expandBar')}
          </Button>
        </div>
        <div className={ROW} hidden={!barOpen}>
          <Button data-part="new-sticky" disabled={blocked} onClick={() => onCreate?.()}>
            {t('createSticky')}
          </Button>
        </div>
      </div>

      <div data-part="empty-state" hidden={notes.length > 0}>
        <EmptyState
          title={t('emptyTitle')}
          description={t('emptyBody')}
          action={onCreate}
          actionLabel={onCreate ? t('createSticky') : null}
        />
      </div>

      <div data-part="board" hidden={notes.length === 0} aria-label={t('stickyList')} className={[BOARD, boardClass].filter(Boolean).join(' ')}>
        {visibleNotes.map((note, index) => {
          const expanded = expandedId === note.id;
          return (
            <article
              key={note.id}
              data-part="sticky"
              data-color={note.color}
              className={[STICKY, COLOR_CLASS[note.color]].join(' ')}
              draggable={!blocked}
              onDragStart={() => setDraggingId(note.id)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => {
                if (draggingId) reorder(draggingId, note.id);
                setDraggingId(null);
              }}
            >
              <div className={STICKY_TOP}>
                <span
                  data-part="drag-handle"
                  aria-label={t('dragHandle')}
                  role="img"
                  draggable={!blocked}
                  className={HANDLE}
                >
                  ⋮⋮
                </span>
                <div data-part="sticky-content" className={CONTENT}>{note.content}</div>
                {pendingSave.includes(note.id) ? <span data-part="saving" role="status" className={SAVING}>{t('saving')}</span> : null}
              </div>

              {expanded ? (
                <div data-part="editor" className="flex w-full min-w-0 flex-col gap-2">
                  {editor ?? (
                    <InputTextarea
                      label={t('content')}
                      value={note.content}
                      disabled={blocked}
                      rows={3}
                      onChange={(value) => editNote(note.id, value)}
                    />
                  )}
                </div>
              ) : null}

              <div data-part="sticky-toolbar" role="group" aria-label={t('colorPalette')} className={TOOLBAR}>
                {expanded
                  ? PALETTE.map((color) => (
                      <button
                        key={color}
                        type="button"
                        data-part="color-option"
                        data-color={color}
                        aria-label={t(color)}
                        aria-pressed={note.color === color}
                        disabled={blocked}
                        className={[SWATCH, COLOR_CLASS[color], note.color === color ? 'ring-[length:var(--focus-ring-width)] ring-focus-ring' : ''].filter(Boolean).join(' ')}
                        onClick={() => changeColor(note.id, color)}
                      />
                    ))
                  : null}
              </div>

              <div data-part="actions" className={ROW}>
                <Button variant="secondary" data-part="expand" aria-expanded={expanded} onClick={() => setExpandedId(expanded ? null : note.id)}>
                  {expanded ? t('collapse') : t('expand')}
                </Button>
                <Button
                  variant="ghost"
                  data-part="move-up"
                  aria-label={t('moveUp')}
                  disabled={blocked || index === 0}
                  onClick={() => move(note.id, 'up')}
                >
                  ↑
                </Button>
                <Button
                  variant="ghost"
                  data-part="move-down"
                  aria-label={t('moveDown')}
                  disabled={blocked || index === visibleNotes.length - 1}
                  onClick={() => move(note.id, 'down')}
                >
                  ↓
                </Button>
                <Button
                  variant="danger"
                  data-part="delete"
                  disabled={blocked}
                  onClick={() => {
                    setPendingDeleteId(note.id);
                    onRequestDelete?.(note.id);
                  }}
                >
                  {t('delete')}
                </Button>
              </div>
            </article>
          );
        })}
      </div>

      {layout === 'truncated' && notes.length > maxItems ? (
        <span className="text-caption text-text-muted">{t('truncatedNote', { shown: maxItems, total: notes.length })}</span>
      ) : null}

      <Button variant="secondary" data-part="load-more" hidden={layout !== 'infinite' || !hasMore} onClick={() => onLoadMore?.()}>
        {t('loadMore')}
      </Button>

      <Dialog
        open={allOpen}
        onOpenChange={setAllOpen}
        title={t('allStickiesTitle')}
        content={
          <div className="flex w-full min-w-0 flex-col gap-3">
            <InputSearch label={t('searchStickies')} value={query} onSearch={setQuery} />
            {filteredAll.length === 0 && notes.length > 0 ? (
              <p data-part="no-results" role="status" className="m-0 text-body text-text-muted">{t('noResults')}</p>
            ) : (
              <ul data-part="all-list" className={DIALOG_LIST}>
                {filteredAll.map((note) => (
                  <li key={note.id} data-part="all-sticky" className={DIALOG_ROW}>
                    <span className={[SWATCH, COLOR_CLASS[note.color]].join(' ')} aria-hidden="true" />
                    <span className="min-w-0 flex-1 text-body text-text-body break-words whitespace-pre-wrap">{note.content}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        }
        footer={
          <Button variant="secondary" onClick={() => setAllOpen(false)}>
            {t('close')}
          </Button>
        }
      />

      <Dialog
        open={pendingDeleteId !== null}
        onOpenChange={(open) => {
          if (!open) setPendingDeleteId(null);
        }}
        title={t('deleteTitle')}
        content={<p className="m-0 text-body text-text-body">{t('deleteBody')}</p>}
        footer={
          <div className={ROW}>
            <Button variant="secondary" onClick={() => setPendingDeleteId(null)}>
              {t('cancel')}
            </Button>
            <Button variant="danger" onClick={confirmDelete}>
              {t('confirmDelete')}
            </Button>
          </div>
        }
      />
    </div>
  );
});
