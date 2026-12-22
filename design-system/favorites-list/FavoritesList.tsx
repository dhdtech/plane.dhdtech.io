/** Favorites and favorite folders: drag/keyboard reorder and move, drop guidance and quick actions. */
import {
  forwardRef,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type DragEvent,
  type FormEvent,
  type HTMLAttributes,
  type KeyboardEvent,
} from 'react';
import { ChevronDown, ChevronRight, GripVertical, MoreHorizontal, Plus } from 'lucide-react';
import { EmptyState } from '../empty-state/EmptyState';
import { Icon } from '../icon/Icon';
import { useTranslator } from '../messages';
import { clearPreference, readPreference, writePreference } from '../resizable-sidebar/preferences';

/** One favorite row. */
export interface Favorite {
  id: string;
  label: string;
  icon: string | null;
  href: string | null;
  folderId: string | null;
}

/** One favorite folder. */
export interface FavoriteFolder {
  id: string;
  name: string;
}

export interface FavoritesListProps extends Omit<HTMLAttributes<HTMLDivElement>, 'id' | 'onReorder'> {
  /** Stable list id; interpolates the persisted favorites/folders key. */
  id: string;
  folders?: Array<FavoriteFolder>;
  favorites?: Array<Favorite>;
  loading?: boolean;
  error?: boolean;
  disabled?: boolean;
  onReorder?: (favorites: Array<Favorite>) => void;
  onMove?: (payload: { id: string; folderId: string | null }) => void;
  onFolderChange?: (folders: Array<FavoriteFolder>) => void;
  onQuickAction?: (payload: { action: string; id: string }) => void;
  onOpen?: (id: string) => void;
  onRetry?: () => void;
}

interface FavoritesPrefs {
  v: 1;
  folders: Array<FavoriteFolder>;
  favorites: Array<Favorite>;
}

interface MenuAction {
  key: string;
  label: string;
}

type FormMode = { mode: 'create' } | { mode: 'rename'; folderId: string } | null;

const DEFAULT_FAVORITES: Array<Favorite> = [];
const DEFAULT_FOLDERS: Array<FavoriteFolder> = [];
const FOCUS =
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring focus-visible:ring-offset-[length:var(--focus-ring-offset)] focus-visible:ring-offset-surface-default';
const TARGET = 'min-h-[var(--component-field-height)] min-w-[var(--component-field-height)]';
const ROW = `flex min-w-0 cursor-pointer items-center gap-2 rounded-md px-2 text-body text-text-body hover:bg-surface-hover data-[active=true]:bg-surface-selected data-[dragover=true]:ring-2 data-[dragover=true]:ring-focus-ring disabled:cursor-not-allowed disabled:[opacity:var(--opacity-disabled)] ${TARGET} ${FOCUS}`;
const CONTROL = `inline-flex ${TARGET} cursor-pointer items-center justify-center gap-2 rounded-md px-2 text-body text-text-body hover:bg-surface-hover disabled:cursor-not-allowed disabled:[opacity:var(--opacity-disabled)] ${FOCUS}`;
const PANEL =
  'absolute end-2 top-10 z-[var(--layer-popover)] flex min-w-[var(--size-widget-min)] flex-col gap-1 rounded-md border-[length:var(--border-width-hairline)] border-border-card bg-surface-overlay p-1 shadow-lg';
const ACTION = `flex w-full min-w-0 cursor-pointer items-center gap-2 rounded-md px-2 text-start text-body text-text-body hover:bg-surface-hover ${TARGET} ${FOCUS}`;
const FIELD =
  'min-h-[var(--component-field-height)] min-w-0 flex-1 rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised px-2 text-body text-text-body';

/**
 * Validate a stored favorites/folders snapshot.
 *
 * @param raw - Parsed storage value.
 * @returns Accepted preferences or null.
 */
function validatePrefs(raw: unknown): FavoritesPrefs | null {
  if (!raw || typeof raw !== 'object') return null;
  const value = raw as Record<string, unknown>;
  if (value.v !== 1 || !Array.isArray(value.folders) || !Array.isArray(value.favorites)) return null;
  const folders: Array<FavoriteFolder> = [];
  for (const entry of value.folders) {
    if (!entry || typeof entry !== 'object') return null;
    const row = entry as Record<string, unknown>;
    if (typeof row.id !== 'string' || typeof row.name !== 'string') return null;
    folders.push({ id: row.id, name: row.name });
  }
  const favorites: Array<Favorite> = [];
  for (const entry of value.favorites) {
    if (!entry || typeof entry !== 'object') return null;
    const row = entry as Record<string, unknown>;
    if (
      typeof row.id !== 'string' ||
      typeof row.label !== 'string' ||
      !(typeof row.icon === 'string' || row.icon === null) ||
      !(typeof row.href === 'string' || row.href === null) ||
      !(typeof row.folderId === 'string' || row.folderId === null)
    ) {
      return null;
    }
    favorites.push({
      id: row.id,
      label: row.label,
      icon: row.icon,
      href: row.href,
      folderId: row.folderId,
    });
  }
  return { v: 1, folders, favorites };
}

/**
 * §NAV-04 — favorites and favorite folders with pointer drag reorder/move, keyboard reorder and cross-folder
 * move, visible and announced drop guidance, a quick-actions menu, folder create/rename/delete and a
 * favorites-specific empty state. Preferences persist per browser; failures fall back with a notice.
 */
export const FavoritesList = forwardRef<HTMLDivElement, FavoritesListProps>(function FavoritesList(
  {
    id,
    folders: foldersProp = DEFAULT_FOLDERS,
    favorites: favoritesProp = DEFAULT_FAVORITES,
    loading = false,
    error = false,
    disabled = false,
    onReorder,
    onMove,
    onFolderChange,
    onQuickAction,
    onOpen,
    onRetry,
    className,
    ...rest
  },
  ref,
) {
  const t = useTranslator('favorites-list');
  const prefsKey = `ui:favorites-list:prefs:${id}`;
  const initial = useMemo(() => readPreference(prefsKey, validatePrefs), [prefsKey]);
  const [folders, setFolders] = useState<Array<FavoriteFolder>>(() => initial.value?.folders ?? foldersProp);
  const [favorites, setFavorites] = useState<Array<Favorite>>(() => initial.value?.favorites ?? favoritesProp);
  const [failed, setFailed] = useState<boolean>(initial.failed);
  const [expanded, setExpanded] = useState<Record<string, boolean>>(() =>
    Object.fromEntries((initial.value?.folders ?? foldersProp).map((folder) => [folder.id, true])),
  );
  const [menuTarget, setMenuTarget] = useState<{ kind: 'folder' | 'favorite'; id: string } | null>(null);
  const [form, setForm] = useState<FormMode>(null);
  const [formValue, setFormValue] = useState('');
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dropFolderId, setDropFolderId] = useState<string | null>(null);
  const [live, setLive] = useState('');
  const rootRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const droppedRef = useRef(false);
  const folderCounter = useRef(1);

  const persist = useCallback(
    (nextFolders: Array<FavoriteFolder>, nextFavorites: Array<Favorite>) => {
      const prefs: FavoritesPrefs = { v: 1, folders: nextFolders, favorites: nextFavorites };
      if (!writePreference(prefsKey, prefs)) setFailed(true);
    },
    [prefsKey],
  );

  const commitFolders = useCallback(
    (next: Array<FavoriteFolder>, nextFavorites = favorites) => {
      setFolders(next);
      persist(next, nextFavorites);
      onFolderChange?.(next);
      return next;
    },
    [favorites, persist, onFolderChange],
  );

  const commitFavorites = useCallback(
    (next: Array<Favorite>, nextFolders = folders) => {
      setFavorites(next);
      persist(nextFolders, next);
      onReorder?.(next);
      return next;
    },
    [folders, persist, onReorder],
  );

  useEffect(() => {
    if (!form) return;
    inputRef.current?.focus({ preventScroll: true });
  }, [form]);

  useEffect(() => {
    if (!menuTarget) return;
    const onDown = (event: Event) => {
      const target = event.target as Node | null;
      if (target && rootRef.current?.contains(target)) return;
      setMenuTarget(null);
    };
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setMenuTarget(null);
      triggerRef.current?.focus({ preventScroll: true });
    };
    document.addEventListener('pointerdown', onDown, true);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown, true);
      document.removeEventListener('keydown', onKey);
    };
  }, [menuTarget]);

  const openMenu = (target: { kind: 'folder' | 'favorite'; id: string }, trigger: HTMLElement) => {
    triggerRef.current = trigger;
    setMenuTarget((current) =>
      current && current.kind === target.kind && current.id === target.id ? null : target,
    );
  };

  const closeMenu = () => {
    setMenuTarget(null);
    triggerRef.current?.focus({ preventScroll: true });
  };

  const moveFavorite = useCallback(
    (favoriteId: string, folderId: string | null) => {
      const favorite = favorites.find((entry) => entry.id === favoriteId);
      if (!favorite) return;
      const next = favorites.map((entry) => (entry.id === favoriteId ? { ...entry, folderId } : entry));
      commitFavorites(next);
      onMove?.({ id: favoriteId, folderId });
      const folderName = folderId ? folders.find((folder) => folder.id === folderId)?.name ?? '' : t('unfiled');
      setLive(t('movedToFolder', { label: favorite.label, folder: folderName }));
    },
    [favorites, folders, commitFavorites, onMove, t],
  );

  const reorderFavorite = useCallback(
    (favoriteId: string, delta: number) => {
      const favorite = favorites.find((entry) => entry.id === favoriteId);
      if (!favorite) return;
      const siblings = favorites.filter((entry) => entry.folderId === favorite.folderId);
      const siblingIndex = siblings.findIndex((entry) => entry.id === favoriteId);
      const targetSibling = siblings[siblingIndex + delta];
      if (!targetSibling) return;
      const from = favorites.findIndex((entry) => entry.id === favoriteId);
      const to = favorites.findIndex((entry) => entry.id === targetSibling.id);
      const next = [...favorites];
      const [moved] = next.splice(from, 1);
      next.splice(to, 0, moved);
      commitFavorites(next);
      setLive(t('orderAnnounced', { label: favorite.label, position: siblingIndex + delta + 1 }));
    },
    [favorites, commitFavorites, t],
  );

  const onGripKey = (event: KeyboardEvent<HTMLButtonElement>, favorite: Favorite) => {
    if (disabled) return;
    if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      event.preventDefault();
      reorderFavorite(favorite.id, event.key === 'ArrowUp' ? -1 : 1);
      return;
    }
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      event.preventDefault();
      const sequence: Array<string | null> = [null, ...folders.map((folder) => folder.id)];
      const current = sequence.indexOf(favorite.folderId);
      const targetIndex = event.key === 'ArrowRight' ? current + 1 : current - 1;
      if (targetIndex < 0 || targetIndex >= sequence.length) return;
      moveFavorite(favorite.id, sequence[targetIndex]);
    }
  };

  const startForm = (next: FormMode, value: string) => {
    setForm(next);
    setFormValue(value);
  };

  const submitForm = (event?: FormEvent) => {
    event?.preventDefault();
    if (!form) return;
    const name = formValue.trim();
    if (!name) return;
    if (form.mode === 'create') {
      let folderId = `folder-${folderCounter.current++}`;
      while (folders.some((folder) => folder.id === folderId)) folderId = `folder-${folderCounter.current++}`;
      const next = [...folders, { id: folderId, name }];
      commitFolders(next);
      setExpanded((previous) => ({ ...previous, [folderId]: true }));
      setLive(t('folderCreated', { name }));
    } else {
      const next = folders.map((folder) => (folder.id === form.folderId ? { ...folder, name } : folder));
      commitFolders(next);
      setLive(t('folderRenamed', { name }));
    }
    setForm(null);
    setFormValue('');
  };

  const applyAction = (action: string) => {
    if (!menuTarget) return;
    const target = menuTarget;
    closeMenu();
    if (action.startsWith('move:')) {
      const folderId = action.slice(5);
      moveFavorite(target.id, folderId === 'unfiled' ? null : folderId);
      onQuickAction?.({ action, id: target.id });
      return;
    }
    if (action === 'rename') {
      const folder = folders.find((entry) => entry.id === target.id);
      startForm({ mode: 'rename', folderId: target.id }, folder?.name ?? '');
      onQuickAction?.({ action, id: target.id });
      return;
    }
    if (action === 'delete') {
      const folder = folders.find((entry) => entry.id === target.id);
      const nextFavorites = favorites.map((entry) => (entry.folderId === target.id ? { ...entry, folderId: null } : entry));
      setFavorites(nextFavorites);
      commitFolders(folders.filter((entry) => entry.id !== target.id), nextFavorites);
      if (folder) setLive(t('folderDeleted', { name: folder.name }));
      onQuickAction?.({ action, id: target.id });
      return;
    }
    if (action === 'remove') {
      const favorite = favorites.find((entry) => entry.id === target.id);
      commitFavorites(favorites.filter((entry) => entry.id !== target.id));
      if (favorite) setLive(t('favoriteRemoved', { label: favorite.label }));
      onQuickAction?.({ action, id: target.id });
      return;
    }
    onQuickAction?.({ action, id: target.id });
  };

  const retry = () => {
    onRetry?.();
    if (!failed) return;
    const next = readPreference(prefsKey, validatePrefs);
    if (next.failed) {
      setFailed(true);
      setLive(t('retryFailed'));
      return;
    }
    setFailed(false);
    if (next.value) {
      setFolders(next.value.folders);
      setFavorites(next.value.favorites);
    }
    setLive(t('retried'));
  };

  const resetAll = () => {
    setFolders(foldersProp);
    setFavorites(favoritesProp);
    setFailed(false);
    clearPreference(prefsKey);
    setLive(t('resetDone'));
  };

  const effectiveTarget = menuTarget ?? (folders[0] ? { kind: 'folder' as const, id: folders[0].id } : null);
  const panelActions: Array<MenuAction> =
    effectiveTarget?.kind === 'folder'
      ? [
          { key: 'rename', label: t('renameFolder') },
          { key: 'delete', label: t('deleteFolder') },
        ]
      : [
          ...folders.map((folder) => ({ key: `move:${folder.id}`, label: t('moveTo', { folder: folder.name }) })),
          { key: 'move:unfiled', label: t('moveToUnfiled') },
          { key: 'remove', label: t('removeFavorite') },
        ];

  const dropFolder = folders.find((folder) => folder.id === dropFolderId) ?? null;
  const isEmpty = favorites.length === 0 && folders.length === 0 && !loading && !error;
  const states = [loading ? 'loading' : null, error ? 'error' : null, disabled ? 'disabled' : null]
    .filter(Boolean)
    .join(' ');

  const renderFavorite = (favorite: Favorite) => (
    <div key={favorite.id} className="flex min-w-0 items-center gap-1 ps-4">
      <button
        type="button"
        data-part="favorite"
        draggable={!disabled}
        disabled={disabled}
        aria-current={false}
        onClick={() => {
          if (!disabled) onOpen?.(favorite.id);
        }}
        onDragStart={(event: DragEvent<HTMLButtonElement>) => {
          if (disabled) {
            event.preventDefault();
            return;
          }
          droppedRef.current = false;
          setDraggedId(favorite.id);
          setLive(t('dragStarted', { label: favorite.label }));
          try {
            event.dataTransfer.setData('text/plain', favorite.id);
            event.dataTransfer.effectAllowed = 'move';
          } catch {
            /* the dragged id is held in state */
          }
        }}
        onDragEnd={() => {
          if (!droppedRef.current && draggedId) setLive(t('cancelled'));
          setDraggedId(null);
          setDropFolderId(null);
        }}
        className={`${ROW} min-w-0 flex-1 justify-start`}
      >
        {favorite.icon ? (
          <Icon name={favorite.icon} size="sm" data-part="icon" aria-hidden="true" className="shrink-0" />
        ) : null}
        <span data-part="label" className="min-w-0 flex-1 truncate">
          {favorite.label}
        </span>
      </button>
      <button
        type="button"
        data-part="trigger"
        aria-label={t('actionsFor', { label: favorite.label })}
        aria-haspopup="menu"
        aria-expanded={menuTarget?.kind === 'favorite' && menuTarget.id === favorite.id}
        disabled={disabled}
        onClick={(event) => openMenu({ kind: 'favorite', id: favorite.id }, event.currentTarget)}
        className={CONTROL}
      >
        <MoreHorizontal aria-hidden="true" className="size-[var(--icon-size-md)]" />
      </button>
      <button
        type="button"
        data-part="grip"
        aria-label={t('reorder', { label: favorite.label })}
        aria-keyshortcuts="ArrowUp ArrowDown ArrowLeft ArrowRight"
        disabled={disabled}
        onKeyDown={(event) => onGripKey(event, favorite)}
        className={CONTROL}
      >
        <GripVertical aria-hidden="true" className="size-[var(--icon-size-md)]" />
      </button>
    </div>
  );

  return (
    <div
      {...rest}
      ref={(node) => {
        rootRef.current = node;
        if (node) {
          if (typeof ref === 'function') ref(node);
          else if (ref) ref.current = node;
        }
      }}
      data-ui="favorites-list"
      data-part="root"
      data-state={states || undefined}
      role="region"
      aria-label={(rest['aria-label'] as string | undefined) ?? t('title')}
      aria-busy={loading || undefined}
      className={['relative flex w-full flex-col gap-2', className].filter(Boolean).join(' ')}
    >
      <div data-part="header" className="flex flex-wrap items-center gap-2">
        <h2 data-part="title" className="min-w-0 flex-1 text-heading font-semibold text-text-heading">
          {t('title')}
        </h2>
        <button
          type="button"
          data-part="new-folder"
          disabled={disabled}
          onClick={() => startForm({ mode: 'create' }, '')}
          className={CONTROL}
        >
          <Plus aria-hidden="true" className="size-[var(--icon-size-md)] shrink-0" />
          <span>{t('newFolder')}</span>
        </button>
      </div>

      <div data-part="notice" role="status" hidden={!failed} className="rounded-md border border-border-default px-2 py-1 text-caption text-text-muted">
        {t('notice')}
      </div>
      <div data-part="error" role="alert" hidden={!error} className="rounded-md border border-border-default px-2 py-1 text-caption text-error">
        {t('error')}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          data-part="retry"
          hidden={!(error || failed)}
          onClick={retry}
          className={CONTROL}
        >
          {t('retry')}
        </button>
        <button
          type="button"
          data-part="reset"
          hidden={!failed}
          onClick={resetAll}
          className={CONTROL}
        >
          {t('reset')}
        </button>
      </div>

      <div data-part="skeleton" hidden={!loading} aria-hidden="true" className="flex flex-col gap-2">
        <span className="h-[var(--component-field-height)] w-full rounded-md bg-surface-raised" />
        <span className="h-[var(--component-field-height)] w-full rounded-md bg-surface-raised" />
        <span className="h-[var(--component-field-height)] w-full rounded-md bg-surface-raised" />
      </div>

      <div data-part="drop-indicator" hidden={!dropFolder} className="rounded-md bg-surface-selected px-2 py-1 text-caption text-text-heading">
        {t('dropHere', { folder: dropFolder?.name ?? '' })}
      </div>

      <div hidden={!form} className="flex flex-wrap items-center gap-2">
        <input
          ref={inputRef}
          data-part="control"
          type="text"
          value={formValue}
          onChange={(event) => setFormValue(event.target.value)}
          aria-label={form?.mode === 'rename' ? t('renameFolder') : t('folderName')}
          placeholder={t('folderName')}
          disabled={disabled}
          className={FIELD}
        />
        <button type="button" data-part="confirm" aria-label={t('confirm')} disabled={disabled} onClick={() => submitForm()} className={CONTROL}>
          {t('confirm')}
        </button>
        <button
          type="button"
          data-part="cancel"
          aria-label={t('cancel')}
          disabled={disabled}
          onClick={() => {
            setForm(null);
            setFormValue('');
          }}
          className={CONTROL}
        >
          {t('cancel')}
        </button>
      </div>

      {isEmpty ? (
        <EmptyState
          icon="star"
          title={t('emptyTitle')}
          description={t('emptyDescription')}
          actionLabel={t('newFolder')}
          action={() => startForm({ mode: 'create' }, '')}
        />
      ) : null}

      <div data-part="group" hidden={loading || error || isEmpty} className="flex flex-col gap-1">
        {folders.map((folder) => {
          const isOpen = expanded[folder.id] !== false;
          const folderFavorites = favorites.filter((favorite) => favorite.folderId === folder.id);
          return (
            <div key={folder.id} className="flex flex-col gap-1">
              <div
                className="flex min-w-0 items-center gap-1"
                onDragOver={(event) => {
                  if (!draggedId || disabled) return;
                  event.preventDefault();
                  if (dropFolderId !== folder.id) {
                    setDropFolderId(folder.id);
                    setLive(t('dropTarget', { folder: folder.name }));
                  }
                }}
                onDragLeave={(event) => {
                  if (!(event.currentTarget as HTMLElement).contains(event.relatedTarget as Node | null)) {
                    if (dropFolderId === folder.id) setDropFolderId(null);
                  }
                }}
                onDrop={(event) => {
                  event.preventDefault();
                  let source = draggedId;
                  try {
                    const transferred = event.dataTransfer.getData('text/plain');
                    if (transferred) source = transferred;
                  } catch {
                    /* fall back to dragged id */
                  }
                  droppedRef.current = true;
                  setDropFolderId(null);
                  setDraggedId(null);
                  if (source) moveFavorite(source, folder.id);
                }}
              >
                <button
                  type="button"
                  data-part="folder"
                  data-dragover={dropFolderId === folder.id ? 'true' : undefined}
                  aria-expanded={isOpen}
                  disabled={disabled}
                  onClick={() =>
                    setExpanded((previous) => ({ ...previous, [folder.id]: !(previous[folder.id] !== false) }))
                  }
                  className={`${ROW} min-w-0 flex-1 justify-start`}
                >
                  <Icon name="folder" size="sm" data-part="icon" aria-hidden="true" className="shrink-0" />
                  {isOpen ? (
                    <ChevronDown aria-hidden="true" className="size-[var(--icon-size-sm)] shrink-0" />
                  ) : (
                    <ChevronRight aria-hidden="true" className="size-[var(--icon-size-sm)] shrink-0" />
                  )}
                  <span data-part="label" className="min-w-0 flex-1 truncate">
                    {folder.name}
                  </span>
                </button>
                <button
                  type="button"
                  data-part="trigger"
                  aria-label={t('actionsFor', { label: folder.name })}
                  aria-haspopup="menu"
                  aria-expanded={menuTarget?.kind === 'folder' && menuTarget.id === folder.id}
                  disabled={disabled}
                  onClick={(event) => openMenu({ kind: 'folder', id: folder.id }, event.currentTarget)}
                  className={CONTROL}
                >
                  <MoreHorizontal aria-hidden="true" className="size-[var(--icon-size-md)]" />
                </button>
              </div>
              {isOpen ? <div className="flex flex-col gap-1">{folderFavorites.map(renderFavorite)}</div> : null}
            </div>
          );
        })}
        {favorites
          .filter((favorite) => favorite.folderId === null)
          .map(renderFavorite)}
      </div>

      <div
        data-part="panel"
        role="menu"
        aria-label={t('quickActions')}
        hidden={!menuTarget}
        className={PANEL}
      >
        {panelActions.map((action) => (
          <button
            key={action.key}
            type="button"
            role="menuitem"
            data-part="action"
            disabled={disabled}
            onClick={() => applyAction(action.key)}
            className={ACTION}
          >
            {action.label}
          </button>
        ))}
      </div>

      <span data-part="status" role="status" aria-live="polite" className="sr-only">
        {live}
      </span>
    </div>
  );
});
