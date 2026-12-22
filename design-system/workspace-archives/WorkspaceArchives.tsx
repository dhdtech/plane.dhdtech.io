/**
 * WorkspaceArchives — workspace active cycles and archives tabs (PLAN-13).
 * Tabs for active cycles (upgrade card and action) and archive navigation flows for cycles, modules
 * and work items (archived list, confirmation modal, restore/delete and view shells).
 */
import { Archive, Check, Plus, RotateCcw, Trash2 } from 'lucide-react';
import {
  forwardRef, useCallback, useEffect, useRef, useState,
  type HTMLAttributes, type ReactNode,
} from 'react';
import { translatorFor } from '../messages';
import type { Slot } from '../types';

export interface ArchivedItem {
  id: string;
  label: string;
  date?: string | null;
  meta?: string | null;
}

export interface WorkspaceArchivesProps extends Omit<HTMLAttributes<HTMLDivElement>, 'id' | 'onSelect'> {
  id: string;
  activeTab?: string;
  activeCycles?: ReadonlyArray<ArchivedItem>;
  archivedCycles?: ReadonlyArray<ArchivedItem>;
  archivedModules?: ReadonlyArray<ArchivedItem>;
  activeModules?: ReadonlyArray<ArchivedItem>;
  archivedWorkItems?: ReadonlyArray<ArchivedItem>;
  selectedId?: string | null;
  restoringId?: string | null;
  failedRestoreId?: string | null;
  failedMessage?: string | null;
  viewShell?: Slot;
  upgradeTitle?: string | null;
  upgradeDescription?: string | null;
  loading?: boolean;
  error?: string | null;
  failed?: boolean;
  success?: boolean;
  loadingMore?: boolean;
  hasMore?: boolean;
  onTabChange?: (tab: string) => void;
  onUpgrade?: () => void;
  onSelect?: (id: string) => void;
  onRestore?: (payload: { id: string }) => void;
  onDelete?: (payload: { id: string }) => void;
  onRetry?: (payload: { id: string }) => void;
  onLoadMore?: (payload: { kind: string }) => void;
}

const TABS = ['cycles', 'modules', 'work-items'] as const;
type TabId = (typeof TABS)[number];

const FOCUS =
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring focus-visible:ring-offset-[length:var(--focus-ring-offset)] focus-visible:ring-offset-surface-default';
const TOUCH = `inline-flex min-h-[var(--component-field-height)] min-w-[var(--component-field-height)] shrink-0 cursor-pointer items-center justify-center gap-2 rounded-md ${FOCUS}`;

/**
 * Focus-trapping confirmation modal with Escape dismissal.
 *
 * @param props - Open flag, title, close callback and content.
 * @returns The dialog element, or null when closed.
 */
function Modal({ open, title, onClose, children }: { open: boolean; title: string; onClose: () => void; children: ReactNode }) {
  const panelRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    if (!open) return;
    const panel = panelRef.current;
    const focusables = (): HTMLElement[] => Array.from(
      panel?.querySelectorAll<HTMLElement>('button, input, select, textarea, [href], [tabindex]:not([tabindex="-1"])') ?? [],
    ).filter((el) => !el.hasAttribute('disabled'));
    focusables()[0]?.focus();
    const onKey = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') { e.preventDefault(); onClose(); return; }
      if (e.key !== 'Tab') return;
      const list = focusables();
      if (list.length === 0) return;
      const first = list[0]!;
      const last = list[list.length - 1]!;
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    panel?.addEventListener('keydown', onKey);
    return () => panel?.removeEventListener('keydown', onKey);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[var(--layer-modal,var(--layer-overlay))] flex items-center justify-center bg-surface-scrim p-3">
      <div
        ref={panelRef}
        data-part="confirm-modal"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="flex max-h-[90vh] w-full max-w-md min-w-0 flex-col gap-2 overflow-y-auto rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-overlay p-3 shadow-lg"
      >
        <h3 className="text-heading text-text-heading">{title}</h3>
        {children}
      </div>
    </div>
  );
}

export const WorkspaceArchives = forwardRef<HTMLDivElement, WorkspaceArchivesProps>(function WorkspaceArchives(
  {
    id, activeTab = 'cycles', activeCycles = [], archivedCycles = [], archivedModules = [],
    activeModules = [], archivedWorkItems = [], selectedId = null, restoringId = null,
    failedRestoreId = null, failedMessage = null, viewShell, upgradeTitle = null,
    upgradeDescription = null, loading = false, error = null, failed = false, success = false,
    loadingMore = false, hasMore = false, onTabChange, onUpgrade, onSelect, onRestore, onDelete,
    onRetry, onLoadMore, className, ...rest
  },
  ref,
) {
  const t = translatorFor('workspace-archives');
  const [tab, setTab] = useState<TabId>(TABS.includes(activeTab as TabId) ? activeTab as TabId : 'cycles');
  useEffect(() => { if (TABS.includes(activeTab as TabId)) setTab(activeTab as TabId); }, [activeTab]);
  const [lCycles, setLCycles] = useState<ArchivedItem[]>(() => [...archivedCycles]);
  const [lModules, setLModules] = useState<ArchivedItem[]>(() => [...archivedModules]);
  const [lWork, setLWork] = useState<ArchivedItem[]>(() => [...archivedWorkItems]);
  const [aModules, setAModules] = useState<ArchivedItem[]>(() => [...activeModules]);
  const [aCycles, setACycles] = useState<ArchivedItem[]>(() => [...activeCycles]);
  useEffect(() => setLCycles([...archivedCycles]), [archivedCycles]);
  useEffect(() => setLModules([...archivedModules]), [archivedModules]);
  useEffect(() => setLWork([...archivedWorkItems]), [archivedWorkItems]);
  useEffect(() => setAModules([...activeModules]), [activeModules]);
  useEffect(() => setACycles([...activeCycles]), [activeCycles]);
  const [picked, setPicked] = useState<string | null>(selectedId);
  useEffect(() => { if (selectedId !== null) setPicked(selectedId); }, [selectedId]);
  const [modal, setModal] = useState<{ kind: 'restore' | 'delete'; tab: TabId; item: ArchivedItem } | null>(null);
  const [announce, setAnnounce] = useState('');
  const modalTrigger = useRef<HTMLElement | null>(null);
  const wasOpen = useRef(false);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const attach = useCallback((node: HTMLDivElement | null) => {
    rootRef.current = node;
    if (typeof ref === 'function') ref(node);
    else if (ref) (ref as { current: HTMLDivElement | null }).current = node;
  }, [ref]);

  const say = (text: string): void => { setAnnounce(text); };
  useEffect(() => {
    if (modal === null && wasOpen.current) modalTrigger.current?.focus();
    wasOpen.current = modal !== null;
  }, [modal]);

  // A host-reported restore failure returns the item to its archived list and preserves selection.
  useEffect(() => {
    if (failedRestoreId === null) return;
    const movedModule = aModules.find((x) => x.id === failedRestoreId);
    if (movedModule) {
      setAModules((prev) => prev.filter((x) => x.id !== failedRestoreId));
      setLModules((prev) => (prev.some((x) => x.id === failedRestoreId) ? prev : [...prev, movedModule]));
    }
    const movedCycle = aCycles.find((x) => x.id === failedRestoreId);
    if (movedCycle) {
      setACycles((prev) => prev.filter((x) => x.id !== failedRestoreId));
      setLCycles((prev) => (prev.some((x) => x.id === failedRestoreId) ? prev : [...prev, movedCycle]));
    }
    if (failedMessage !== null) say(failedMessage);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [failedRestoreId, failedMessage]);

  const lists: Record<TabId, ArchivedItem[]> = { cycles: lCycles, modules: lModules, 'work-items': lWork };
  const list = lists[tab];

  const selectTab = (next: TabId): void => {
    setTab(next);
    onTabChange?.(next);
  };

  const runModal = (): void => {
    if (modal === null) return;
    const { kind, tab: kindTab, item } = modal;
    if (kind === 'restore') {
      if (kindTab === 'modules') {
        setLModules((prev) => prev.filter((x) => x.id !== item.id));
        setAModules((prev) => [...prev, item]);
      } else if (kindTab === 'cycles') {
        setLCycles((prev) => prev.filter((x) => x.id !== item.id));
        setACycles((prev) => [...prev, item]);
      } else {
        setLWork((prev) => prev.filter((x) => x.id !== item.id));
      }
      onRestore?.({ id: item.id });
      setPicked(item.id);
      say(t('restored', { name: item.label }));
    } else {
      if (kindTab === 'modules') setLModules((prev) => prev.filter((x) => x.id !== item.id));
      else if (kindTab === 'cycles') setLCycles((prev) => prev.filter((x) => x.id !== item.id));
      else setLWork((prev) => prev.filter((x) => x.id !== item.id));
      onDelete?.({ id: item.id });
      say(t('deleted', { name: item.label }));
    }
    setModal(null);
  };

  const row = (item: ArchivedItem, kindTab: TabId): ReactNode => (
    <li key={item.id} data-part="archived-row" data-item-id={item.id} data-state={picked === item.id ? 'selected' : undefined} className={`flex min-w-0 flex-wrap items-center gap-1 rounded-md border-[length:var(--border-width-hairline)] border-border-default p-1 ${picked === item.id ? 'bg-surface-selected' : 'bg-surface-raised'}`}>
      <button
        type="button"
        data-part="archived-select"
        aria-pressed={picked === item.id}
        disabled={restoringId === item.id}
        onClick={() => { setPicked(item.id); onSelect?.(item.id); }}
        className={`${TOUCH} min-w-0 flex-1 justify-start px-2 text-start ${FOCUS}`}
      >
        <span data-part="archived-label" className="min-w-0 flex-1 truncate text-body text-text-body">{item.label}</span>
        {item.date ? <span data-part="archived-meta" className="shrink-0 text-caption text-text-muted">{item.date}</span> : null}
        {item.meta ? <span data-part="archived-meta" className="shrink-0 text-caption text-text-muted">{item.meta}</span> : null}
      </button>
      <button
        type="button"
        data-part="restore-action"
        disabled={restoringId === item.id}
        aria-label={t('restoreItem', { name: item.label })}
        onClick={(e) => { modalTrigger.current = e.currentTarget; setModal({ kind: 'restore', tab: kindTab, item }); }}
        className={`${TOUCH} px-1 text-text-muted ${FOCUS}`}
      >
        <RotateCcw aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />
      </button>
      <button
        type="button"
        data-part="delete-action"
        disabled={restoringId === item.id}
        aria-label={t('deleteItem', { name: item.label })}
        onClick={(e) => { modalTrigger.current = e.currentTarget; setModal({ kind: 'delete', tab: kindTab, item }); }}
        className={`${TOUCH} px-1 text-text-muted ${FOCUS}`}
      >
        <Trash2 aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />
      </button>
    </li>
  );

  const states = [
    loading ? 'loading' : null,
    list.length === 0 && !loading ? 'empty' : null,
    error !== null ? 'error' : null,
    failed ? 'failed' : null,
    success ? 'success' : null,
    loadingMore ? 'loading-more' : null,
    picked !== null ? 'selected' : null,
  ].filter((s): s is string => s !== null);

  return (
    <div
      {...rest}
      ref={attach}
      id={id}
      role="region"
      aria-label={t('archives')}
      aria-busy={loading ? 'true' : undefined}
      data-ui="workspace-archives"
      data-part="root"
      data-state={states.join(' ')}
      className={`flex w-full min-w-0 flex-col gap-2 rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-default p-3 text-text-body ${className ?? ''}`}
    >
      <div data-part="tabs" role="tablist" aria-label={t('archives')} className="flex flex-wrap items-center gap-1">
        {TABS.map((idTab) => (
          <button
            key={idTab}
            type="button"
            role="tab"
            data-part="tab"
            data-tab={idTab}
            aria-selected={tab === idTab}
            aria-controls={`${id}-${idTab}-panel`}
            tabIndex={tab === idTab ? 0 : -1}
            onClick={() => selectTab(idTab)}
            onKeyDown={(e) => {
              if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
              e.preventDefault();
              const at = TABS.indexOf(tab);
              const next = TABS[(at + (e.key === 'ArrowRight' ? 1 : TABS.length - 1)) % TABS.length]!;
              selectTab(next);
            }}
            className={`${TOUCH} rounded-md border-[length:var(--border-width-hairline)] border-border-default px-2 text-caption ${tab === idTab ? 'bg-surface-selected text-text-heading' : 'text-text-body'} ${FOCUS}`}
          >
            {t(`tab_${idTab}`)}
          </button>
        ))}
      </div>

      <div id={`${id}-${tab}-panel`} role="tabpanel" aria-label={t(`tab_${tab}`)} className="flex min-w-0 flex-col gap-2">
        {tab === 'cycles' && (
          <section data-part="upgrade-card" aria-label={t('upgradeTitle')} className="flex min-w-0 flex-col gap-2 rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised p-3">
            <h3 className="text-heading text-text-heading">{upgradeTitle ?? t('upgradeTitle')}</h3>
            <p data-text="wrap" className="break-words text-body text-text-muted">{upgradeDescription ?? t('upgradeDescription')}</p>
            <button
              type="button"
              data-part="upgrade-action"
              onClick={() => { onUpgrade?.(); say(t('upgradeStarted')); }}
              className={`${TOUCH} self-start rounded-md bg-surface-brand px-2 text-caption text-text-on-brand ${FOCUS}`}
            >
              <Plus aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />
              <span>{t('upgradeAction')}</span>
            </button>
          </section>
        )}

        {tab === 'cycles' && aCycles.length > 0 && (
          <div data-part="active-list" aria-label={t('activeCycles')} className="flex min-w-0 flex-col gap-1">
            <h4 className="text-caption font-semibold text-text-heading">{t('activeCycles')}</h4>
            <ul className="flex min-w-0 flex-col gap-1">
              {aCycles.map((c) => (
                <li key={c.id} data-part="archived-row" data-item-id={c.id} className="flex min-w-0 items-center gap-2 rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised p-1">
                  <span data-part="archived-label" className="min-w-0 flex-1 truncate text-body text-text-body">{c.label}</span>
                  {c.date ? <span data-part="archived-meta" className="text-caption text-text-muted">{c.date}</span> : null}
                </li>
              ))}
            </ul>
          </div>
        )}

        {tab === 'modules' && aModules.length > 0 && (
          <div data-part="active-list" aria-label={t('activeModules')} className="flex min-w-0 flex-col gap-1">
            <h4 className="text-caption font-semibold text-text-heading">{t('activeModules')}</h4>
            <ul className="flex min-w-0 flex-col gap-1">
              {aModules.map((m) => (
                <li key={m.id} data-part="archived-row" data-item-id={m.id} className="flex min-w-0 items-center gap-2 rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised p-1">
                  <span data-part="archived-label" className="min-w-0 flex-1 truncate text-body text-text-body">{m.label}</span>
                  {m.date ? <span data-part="archived-meta" className="text-caption text-text-muted">{m.date}</span> : null}
                </li>
              ))}
            </ul>
          </div>
        )}

        {loading ? (
          <div aria-hidden="true" className="flex flex-col gap-2">
            {[0, 1, 2].map((i) => (
              <span key={i} data-part="skeleton" className="block h-[var(--component-field-height)] w-full rounded-md bg-surface-sunken opacity-[var(--opacity-surface-faint)] ds-pulse" />
            ))}
          </div>
        ) : list.length === 0 ? (
          <div data-part="empty" data-text="wrap" className="break-words rounded-md border-[length:var(--border-width-hairline)] border-dashed border-border-default p-4 text-center text-body text-text-muted">
            {t('emptyArchive')}
          </div>
        ) : (
          <ul data-part="archived-list" aria-label={t(`tab_${tab}`)} className="flex min-w-0 flex-col gap-1">
            {list.map((item) => row(item, tab))}
          </ul>
        )}

        {hasMore && (
          <button
            type="button"
            data-part="load-more"
            disabled={loadingMore}
            onClick={() => onLoadMore?.({ kind: tab })}
            className={`${TOUCH} w-full justify-center rounded-md border-[length:var(--border-width-hairline)] border-border-default px-2 text-caption text-text-body ${FOCUS}`}
          >
            {loadingMore ? t('loadingMore') : t('loadMore')}
          </button>
        )}
      </div>

      {failedRestoreId !== null && (
        <div data-part="error" role="alert" className="flex flex-wrap items-center gap-2 rounded-sm bg-surface-alert p-2 text-caption text-error">
          <span className="min-w-0 flex-1 break-words">{failedMessage ?? t('restoreFailed')}</span>
          <button
            type="button"
            data-part="retry"
            onClick={() => onRetry?.({ id: failedRestoreId })}
            className={`${TOUCH} rounded-md border-[length:var(--border-width-hairline)] border-border-default px-2 text-caption text-text-body ${FOCUS}`}
          >
            {t('retry')}
          </button>
        </div>
      )}
      {error !== null && (
        <div data-part="error" role="alert" data-text="wrap" className="break-words rounded-sm bg-surface-alert p-2 text-body text-error">{error}</div>
      )}
      {failed && failedRestoreId === null && (
        <div data-part="error" role="alert" className="flex flex-wrap items-center gap-2 rounded-sm bg-surface-alert p-2 text-caption text-error">
          <span className="min-w-0 flex-1 break-words">{t('restoreFailed')}</span>
          <button type="button" data-part="retry" onClick={() => onRetry?.({ id: picked ?? '' })} className={`${TOUCH} rounded-md border-[length:var(--border-width-hairline)] border-border-default px-2 text-caption text-text-body ${FOCUS}`}>
            {t('retry')}
          </button>
        </div>
      )}

      {viewShell !== undefined && viewShell !== null && (
        <section data-part="view-shell" aria-label={t('viewShell')} className="min-w-0 rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised p-2">
          {viewShell}
        </section>
      )}

      <Modal
        open={modal !== null}
        title={modal?.kind === 'delete' ? t('deleteTitle') : t('restoreTitle')}
        onClose={() => setModal(null)}
      >
        {modal !== null && (
          <>
            <p className="break-words text-body text-text-body">
              {modal.kind === 'delete' ? t('deleteConfirm', { name: modal.item.label }) : t('restoreConfirm', { name: modal.item.label })}
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <button type="button" data-part="confirm-action" data-kind={modal.kind} onClick={runModal} className={`${TOUCH} rounded-md bg-surface-brand px-2 text-caption text-text-on-brand ${FOCUS}`}>
                {t('confirm')}
              </button>
              <button type="button" data-part="cancel-action" onClick={() => setModal(null)} className={`${TOUCH} rounded-md border-[length:var(--border-width-hairline)] border-border-default px-2 text-caption text-text-body ${FOCUS}`}>
                {t('cancel')}
              </button>
            </div>
          </>
        )}
      </Modal>

      {success && (
        <div data-part="success" role="status" className="flex items-center gap-1 rounded-sm bg-surface-selected p-2 text-caption text-text-body">
          <Check aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />
          <span>{t('done')}</span>
        </div>
      )}

      <span data-part="status" role="status" aria-live="polite" className="sr-only">{announce}</span>
    </div>
  );
});
