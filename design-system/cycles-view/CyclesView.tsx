/**
 * CyclesView — cycles management UI (PLAN-07).
 * Groups cycles by date (active, upcoming, completed), validates the create/edit form, shows the
 * active cycle header and progress stats, analytics side panel slot, transfer-issues modal, cycle
 * peek overview, archive/restore/delete flows and status filters.
 */
import { Archive, CalendarClock, Check, RotateCcw, Trash2, Users } from 'lucide-react';
import {
  forwardRef, useCallback, useEffect, useRef, useState,
  type FormEvent, type HTMLAttributes, type ReactNode,
} from 'react';
import { translatorFor } from '../messages';
import type { Slot } from '../types';

export interface CycleItem {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
  description?: string | null;
  progress?: number | null;
  total?: number;
  completed?: number;
}

export interface CycleIssue {
  id: string;
  label: string;
  cycleId?: string | null;
}

export interface CycleFormInput {
  name: string;
  startDate: string;
  endDate: string;
  description: string;
}

export interface CyclesViewProps extends Omit<HTMLAttributes<HTMLDivElement>, 'id'> {
  id: string;
  cycles: ReadonlyArray<CycleItem>;
  archivedCycles?: ReadonlyArray<CycleItem>;
  referenceDate?: string | null;
  issues?: ReadonlyArray<CycleIssue>;
  statusFilter?: string;
  analytics?: Slot;
  selectedCycleId?: string | null;
  loading?: boolean;
  error?: string | null;
  saving?: boolean;
  failed?: boolean;
  success?: boolean;
  conflict?: boolean;
  hasMore?: boolean;
  loadingMore?: boolean;
  onCreate?: (payload: CycleFormInput) => void;
  onArchive?: (payload: { id: string }) => void;
  onRestore?: (payload: { id: string }) => void;
  onDelete?: (payload: { id: string }) => void;
  onTransfer?: (payload: { cycleId: string; issueIds: Array<string> }) => void;
  onRetry?: () => void;
  onStatusFilterChange?: (payload: string) => void;
  onLoadMore?: (payload: { groupId: string }) => void;
}

const FOCUS =
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring focus-visible:ring-offset-[length:var(--focus-ring-offset)] focus-visible:ring-offset-surface-default';
const TOUCH = `inline-flex min-h-[var(--component-field-height)] min-w-[var(--component-field-height)] shrink-0 cursor-pointer items-center justify-center gap-2 rounded-md ${FOCUS}`;
const INPUT = `${TOUCH} w-full min-w-0 rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised px-2 text-body text-text-body ${FOCUS}`;

/**
 * Group a cycle by its dates relative to the page clock.
 *
 * @param cycle - Cycle record.
 * @param today - ISO day.
 * @returns active, upcoming or completed.
 */
function groupOf(cycle: CycleItem, today: string): 'active' | 'upcoming' | 'completed' {
  if (today < cycle.startDate) return 'upcoming';
  if (today > cycle.endDate) return 'completed';
  return 'active';
}

/**
 * A focus-trapping modal dialog with Escape dismissal.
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
        data-part="transfer-modal"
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

export const CyclesView = forwardRef<HTMLDivElement, CyclesViewProps>(function CyclesView(
  {
    id, cycles, archivedCycles = [], referenceDate = null, issues = [], statusFilter = 'all', analytics,
    selectedCycleId = null, loading = false, error = null, saving = false, failed = false,
    success = false, conflict = false, hasMore = false, loadingMore = false, onCreate, onArchive,
    onRestore, onDelete, onTransfer, onRetry, onStatusFilterChange, onLoadMore, className, ...rest
  },
  ref,
) {
  const t = translatorFor('cycles-view');
  const clock = referenceDate ?? new Date().toISOString().slice(0, 10);
  const [localCycles, setLocalCycles] = useState<CycleItem[]>(() => [...cycles]);
  const [localArchived, setLocalArchived] = useState<CycleItem[]>(() => [...archivedCycles]);
  useEffect(() => setLocalCycles([...cycles]), [cycles]);
  useEffect(() => setLocalArchived([...archivedCycles]), [archivedCycles]);
  const [activeFilter, setActiveFilter] = useState(statusFilter);
  useEffect(() => setActiveFilter(statusFilter), [statusFilter]);
  const [selected, setSelected] = useState<string | null>(selectedCycleId);
  useEffect(() => { if (selectedCycleId !== null) setSelected(selectedCycleId); }, [selectedCycleId]);
  const [confirm, setConfirm] = useState<{ kind: 'archive' | 'delete' | 'restore'; id: string } | null>(null);
  const [transferFor, setTransferFor] = useState<string | null>(null);
  const [transferPicked, setTransferPicked] = useState<ReadonlySet<string>>(() => new Set());
  const transferTrigger = useRef<HTMLElement | null>(null);
  const wasTransferOpen = useRef(false);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<CycleFormInput>({ name: '', startDate: '', endDate: '', description: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState<CycleFormInput | null>(null);
  const [announce, setAnnounce] = useState('');
  const rootRef = useRef<HTMLDivElement | null>(null);
  const attach = useCallback((node: HTMLDivElement | null) => {
    rootRef.current = node;
    if (typeof ref === 'function') ref(node);
    else if (ref) (ref as { current: HTMLDivElement | null }).current = node;
  }, [ref]);

  const say = (text: string): void => { setAnnounce(text); };
  useEffect(() => {
    if (transferFor === null && wasTransferOpen.current) transferTrigger.current?.focus();
    wasTransferOpen.current = transferFor !== null;
  }, [transferFor]);
  useEffect(() => { if (success) say(t('saveSuccess')); }, [success]);

  const peekCycle = selected === null ? null : [...localCycles, ...localArchived].find((c) => c.id === selected) ?? null;
  const filtered = activeFilter === 'all' ? localCycles : localCycles.filter((c) => groupOf(c, clock) === activeFilter);
  const groups: Array<{ id: 'active' | 'upcoming' | 'completed'; label: string }> = [
    { id: 'active', label: t('active') },
    { id: 'upcoming', label: t('upcoming') },
    { id: 'completed', label: t('completed') },
  ];
  const shownGroups = groups
    .map((g) => ({ ...g, items: filtered.filter((c) => groupOf(c, clock) === g.id) }))
    .filter((g) => activeFilter === 'all' || g.id === activeFilter);
  const activeCycle = localCycles.find((c) => groupOf(c, clock) === 'active') ?? null;

  const changeFilter = (next: string): void => {
    setActiveFilter(next);
    onStatusFilterChange?.(next);
  };

  const submit = (e: FormEvent): void => {
    e.preventDefault();
    if (saving) return;
    const nextErrors: Record<string, string> = {};
    if (form.name.trim() === '') nextErrors.name = t('nameRequired');
    if (form.startDate === '') nextErrors.startDate = t('startRequired');
    if (form.endDate === '') nextErrors.endDate = t('endRequired');
    if (form.startDate !== '' && form.endDate !== '' && form.endDate < form.startDate) nextErrors.endDate = t('endBeforeStart');
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      const first = Object.keys(nextErrors)[0]!;
      rootRef.current?.querySelector<HTMLElement>(`[data-field="${first}"]`)?.focus();
      say(t('formInvalid'));
      return;
    }
    const payload = { ...form, name: form.name.trim() };
    setSubmitted(payload);
    onCreate?.(payload);
    const created: CycleItem = { id: `${id}-cycle-${Date.now()}`, name: payload.name, startDate: payload.startDate, endDate: payload.endDate, description: payload.description, progress: 0, total: 0, completed: 0 };
    setLocalCycles((prev) => [...prev, created]);
    setForm({ name: '', startDate: '', endDate: '', description: '' });
    setFormOpen(false);
    say(t('saveSuccess'));
  };

  const runConfirm = (): void => {
    if (!confirm) return;
    const target = localCycles.find((c) => c.id === confirm.id) ?? localArchived.find((c) => c.id === confirm.id);
    if (!target) { setConfirm(null); return; }
    if (confirm.kind === 'archive') {
      setLocalCycles((prev) => prev.filter((c) => c.id !== target.id));
      setLocalArchived((prev) => [...prev, target]);
      onArchive?.({ id: target.id });
      say(t('archivedMessage', { name: target.name }));
    } else if (confirm.kind === 'restore') {
      setLocalArchived((prev) => prev.filter((c) => c.id !== target.id));
      setLocalCycles((prev) => [...prev, target]);
      onRestore?.({ id: target.id });
      say(t('restored', { name: target.name }));
    } else {
      setLocalCycles((prev) => prev.filter((c) => c.id !== target.id));
      setLocalArchived((prev) => prev.filter((c) => c.id !== target.id));
      onDelete?.({ id: target.id });
      say(t('deleted', { name: target.name }));
    }
    setConfirm(null);
  };

  const openTransfer = (cycleId: string, trigger: HTMLElement): void => {
    transferTrigger.current = trigger;
    setTransferPicked(new Set());
    setTransferFor(cycleId);
  };
  const toggleTransferIssue = (issueId: string): void => {
    setTransferPicked((prev) => {
      const next = new Set(prev);
      if (next.has(issueId)) next.delete(issueId); else next.add(issueId);
      return next;
    });
  };

  const cycleRow = (cycle: CycleItem, archived: boolean): ReactNode => {
    const total = cycle.total ?? 0;
    const completed = cycle.completed ?? 0;
    const pct = cycle.progress ?? (total > 0 ? Math.round((completed / total) * 100) : 0);
    return (
      <article key={cycle.id} data-part="cycle-row" data-cycle-id={cycle.id} className="flex min-w-0 flex-col gap-2 rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised p-2">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <button
            type="button"
            data-part="cycle-trigger"
            aria-pressed={selected === cycle.id}
            onClick={() => setSelected(cycle.id)}
            className={`${TOUCH} min-w-0 flex-1 justify-start px-2 text-start ${FOCUS}`}
          >
            <span data-part="cycle-name" className="min-w-0 flex-1 truncate text-body text-text-body">{cycle.name}</span>
          </button>
          <span data-part="cycle-dates" className="text-caption text-text-muted">{cycle.startDate} – {cycle.endDate}</span>
          <div className="flex flex-wrap items-center gap-1">
            <button
              type="button"
              data-part="row-action"
              data-action="transfer"
              disabled={archived}
              aria-label={t('transferFor', { name: cycle.name })}
              onClick={(e) => openTransfer(cycle.id, e.currentTarget)}
              className={`${TOUCH} px-1 text-text-muted ${FOCUS}`}
            >
              <Users aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />
            </button>
            {archived ? (
              <button
                type="button"
                data-part="restore-action"
                data-action="restore"
                aria-label={t('restore', { name: cycle.name })}
                onClick={() => setConfirm({ kind: 'restore', id: cycle.id })}
                className={`${TOUCH} px-1 text-text-muted ${FOCUS}`}
              >
                <RotateCcw aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />
              </button>
            ) : (
              <button
                type="button"
                data-part="row-action"
                data-action="archive"
                aria-label={t('archive', { name: cycle.name })}
                onClick={() => setConfirm({ kind: 'archive', id: cycle.id })}
                className={`${TOUCH} px-1 text-text-muted ${FOCUS}`}
              >
                <Archive aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />
              </button>
            )}
            <button
              type="button"
              data-part="row-action"
              data-action="delete"
              aria-label={t('delete', { name: cycle.name })}
              onClick={() => setConfirm({ kind: 'delete', id: cycle.id })}
              className={`${TOUCH} px-1 text-text-muted ${FOCUS}`}
            >
              <Trash2 aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />
            </button>
          </div>
        </div>
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <div
            data-part="cycle-progress"
            role="progressbar"
            aria-label={t('progressLabel', { name: cycle.name })}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.max(0, Math.min(100, pct))}
            className="h-[var(--space-2)] min-w-[6rem] flex-1 overflow-hidden rounded-full bg-surface-hover"
          >
            <div data-part="cycle-progress-bar" style={{ width: `${Math.max(0, Math.min(100, pct))}%` }} className="h-full rounded-full bg-surface-brand" />
          </div>
          <span data-part="cycle-stat" className="text-caption tabular-nums text-text-muted">{t('progressStat', { completed, total, pct })}</span>
        </div>
      </article>
    );
  };

  const states = [
    loading ? 'loading' : null,
    localCycles.length === 0 && localArchived.length === 0 && !loading ? 'empty' : null,
    error !== null ? 'error' : null,
    saving ? 'saving' : null,
    failed ? 'failed' : null,
    success ? 'success' : null,
    conflict ? 'conflicted' : null,
    activeFilter !== 'all' ? 'filtered' : null,
    peekCycle !== null ? 'selected' : null,
    loadingMore ? 'loading-more' : null,
  ].filter((s): s is string => s !== null);

  return (
    <div
      {...rest}
      ref={attach}
      id={id}
      role="region"
      aria-label={t('cycles')}
      aria-busy={loading ? 'true' : undefined}
      data-ui="cycles-view"
      data-part="root"
      data-state={states.join(' ')}
      className={`flex w-full min-w-0 flex-col gap-2 rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-default p-3 text-text-body ${className ?? ''}`}
    >
      <div data-part="header" className="flex flex-wrap items-center gap-2">
        <h2 className="min-w-0 flex-1 truncate text-heading text-text-heading">{t('cycles')}</h2>
        <div className="flex flex-wrap items-center gap-1" role="group" aria-label={t('filters')}>
          {(['all', 'active', 'upcoming', 'completed'] as const).map((f) => (
            <button
              key={f}
              type="button"
              data-part="status-filter"
              data-filter={f}
              aria-pressed={activeFilter === f}
              onClick={() => changeFilter(f)}
              className={`${TOUCH} rounded-md border-[length:var(--border-width-hairline)] border-border-default px-2 text-caption ${activeFilter === f ? 'bg-surface-selected text-text-heading' : 'text-text-body'} ${FOCUS}`}
            >
              {t(f)}
            </button>
          ))}
        </div>
        <button
          type="button"
          data-part="create-button"
          onClick={() => setFormOpen((o) => !o)}
          className={`${TOUCH} rounded-md bg-surface-brand px-2 text-caption text-text-on-brand ${FOCUS}`}
        >
          {t('createCycle')}
        </button>
      </div>

      {activeCycle !== null && (
        <section data-part="active-header" aria-label={t('activeCycle')} className="flex min-w-0 flex-col gap-2 rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised p-2">
          <div className="flex flex-wrap items-center gap-2">
            <CalendarClock aria-hidden="true" className="h-[var(--icon-size-md)] w-[var(--icon-size-md)] shrink-0 text-text-muted" />
            <span className="min-w-0 flex-1 truncate text-body font-semibold text-text-heading">{activeCycle.name}</span>
            <span className="text-caption text-text-muted">{activeCycle.startDate} – {activeCycle.endDate}</span>
          </div>
          <span data-part="cycle-stat" className="text-caption text-text-body">
            {t('activeStats', { completed: activeCycle.completed ?? 0, total: activeCycle.total ?? 0 })}
          </span>
        </section>
      )}

      {formOpen && (
        <form data-part="form" onSubmit={submit} noValidate className="flex min-w-0 flex-col gap-2 rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised p-2">
          <h3 className="text-heading text-text-heading">{t('newCycle')}</h3>
          {(['name', 'startDate', 'endDate', 'description'] as const).map((field) => (
            <div key={field} className="flex min-w-0 flex-col gap-1">
              <label htmlFor={`${id}-${field}`} className="text-caption text-text-body">{t(`field_${field}`)}</label>
              <input
                id={`${id}-${field}`}
                data-field={field}
                data-part="field-input"
                type={field === 'startDate' || field === 'endDate' ? 'date' : 'text'}
                value={form[field]}
                aria-invalid={errors[field] !== undefined}
                aria-describedby={errors[field] !== undefined ? `${id}-${field}-error` : undefined}
                onChange={(e) => { setForm((prev) => ({ ...prev, [field]: e.target.value })); if (errors[field]) setErrors((prev) => ({ ...prev, [field]: '' })); }}
                className={INPUT}
              />
              {errors[field] ? (
                <span id={`${id}-${field}-error`} data-part="field-error" role="alert" className="text-caption text-error">{errors[field]}</span>
              ) : null}
            </div>
          ))}
          <div className="flex flex-wrap items-center gap-2">
            <button type="submit" data-part="form-submit" disabled={saving} aria-busy={saving || undefined} className={`${TOUCH} rounded-md bg-surface-brand px-2 text-caption text-text-on-brand ${FOCUS}`}>
              {saving ? t('saving') : t('save')}
            </button>
            <button type="button" data-part="form-cancel" onClick={() => setFormOpen(false)} className={`${TOUCH} rounded-md border-[length:var(--border-width-hairline)] border-border-default px-2 text-caption text-text-body ${FOCUS}`}>
              {t('cancel')}
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <div aria-hidden="true" className="flex flex-col gap-2">
          {[0, 1, 2].map((i) => (
            <span key={i} data-part="skeleton" className="block h-[var(--component-field-height)] w-full rounded-md bg-surface-sunken opacity-[var(--opacity-surface-faint)] ds-pulse" />
          ))}
        </div>
      ) : (
        <div className="flex min-w-0 flex-col gap-2">
          {shownGroups.map((group) => (
            <section key={group.id} data-part="group" data-group-id={group.id} className="flex min-w-0 flex-col gap-1">
              <h3 data-part="group-title" className="text-caption font-semibold text-text-heading">{group.label}</h3>
              {group.items.map((c) => cycleRow(c, false))}
              {group.items.length === 0 && (
                <p data-part="empty" data-text="wrap" className="break-words p-2 text-caption text-text-muted">{t('emptyGroup')}</p>
              )}
            </section>
          ))}
        </div>
      )}

      {hasMore && (
        <button type="button" data-part="load-more" disabled={loadingMore} onClick={() => onLoadMore?.({ groupId: '' })} className={`${TOUCH} w-full justify-center rounded-md border-[length:var(--border-width-hairline)] border-border-default px-2 text-caption text-text-body ${FOCUS}`}>
          {loadingMore ? t('loadingMore') : t('loadMore')}
        </button>
      )}

      <section data-part="archive-list" aria-label={t('archived')} className="flex min-w-0 flex-col gap-1">
        <h3 data-part="group-title" className="text-caption font-semibold text-text-heading">{t('archived')}</h3>
        {localArchived.map((c) => cycleRow(c, true))}
        {localArchived.length === 0 && (
          <p data-part="empty" data-text="wrap" className="break-words p-2 text-caption text-text-muted">{t('emptyArchived')}</p>
        )}
      </section>

      {analytics !== undefined && analytics !== null && (
        <aside data-part="analytics" aria-label={t('analytics')} className="min-w-0 rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised p-2">
          {analytics}
        </aside>
      )}

      {peekCycle !== null && (
        <section data-part="peek" role="region" aria-label={t('peek')} className="flex min-w-0 flex-col gap-1 rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-overlay p-3 shadow-md">
          <div className="flex flex-wrap items-center gap-2">
            <h3 data-part="peek-title" className="min-w-0 flex-1 truncate text-heading text-text-heading">{peekCycle.name}</h3>
            <button type="button" data-part="peek-close" onClick={() => setSelected(null)} className={`${TOUCH} rounded-md border-[length:var(--border-width-hairline)] border-border-default px-2 text-caption text-text-body ${FOCUS}`}>
              {t('close')}
            </button>
          </div>
          <span className="text-caption text-text-muted">{peekCycle.startDate} – {peekCycle.endDate}</span>
          {peekCycle.description ? <p className="break-words text-body text-text-body">{peekCycle.description}</p> : null}
          <span data-part="cycle-stat" className="text-caption text-text-body">
            {t('progressStat', { completed: peekCycle.completed ?? 0, total: peekCycle.total ?? 0, pct: peekCycle.progress ?? 0 })}
          </span>
        </section>
      )}

      {confirm !== null && (
        <div data-part="confirm" role="alertdialog" aria-label={t('confirmTitle')} className="flex flex-wrap items-center gap-2 rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-overlay p-2">
          <span className="min-w-0 flex-1 break-words text-body text-text-body">{t(`confirm_${confirm.kind}`)}</span>
          <button
            type="button"
            data-part="confirm-action"
            data-kind={confirm.kind}
            onClick={runConfirm}
            className={`${TOUCH} rounded-md bg-surface-brand px-2 text-caption text-text-on-brand ${FOCUS}`}
          >
            {t('confirm')}
          </button>
          <button type="button" data-part="cancel-action" onClick={() => setConfirm(null)} className={`${TOUCH} rounded-md border-[length:var(--border-width-hairline)] border-border-default px-2 text-caption text-text-body ${FOCUS}`}>
            {t('cancel')}
          </button>
        </div>
      )}

      <Modal open={transferFor !== null} title={t('transferTitle')} onClose={() => setTransferFor(null)}>
        <div className="flex min-w-0 flex-col gap-1">
          {issues.map((issue) => (
            <label key={issue.id} className="flex min-h-[var(--component-field-height)] items-center gap-2 text-body text-text-body">
              <input
                type="checkbox"
                data-part="transfer-option"
                checked={transferPicked.has(issue.id)}
                onChange={() => toggleTransferIssue(issue.id)}
                className="h-[var(--icon-size-md)] w-[var(--icon-size-md)]"
              />
              <span className="min-w-0 truncate">{issue.label}</span>
            </label>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            data-part="transfer-confirm"
            disabled={transferFor === null}
            onClick={() => {
              if (transferFor !== null) onTransfer?.({ cycleId: transferFor, issueIds: [...transferPicked] });
              say(t('transferred'));
              setTransferFor(null);
            }}
            className={`${TOUCH} rounded-md bg-surface-brand px-2 text-caption text-text-on-brand ${FOCUS}`}
          >
            {t('transfer')}
          </button>
          <button type="button" data-part="transfer-cancel" onClick={() => setTransferFor(null)} className={`${TOUCH} rounded-md border-[length:var(--border-width-hairline)] border-border-default px-2 text-caption text-text-body ${FOCUS}`}>
            {t('cancel')}
          </button>
        </div>
      </Modal>

      {error !== null && (
        <div data-part="error" role="alert" data-text="wrap" className="break-words rounded-sm bg-surface-alert p-2 text-body text-error">{error}</div>
      )}
      {failed && (
        <div data-part="error" role="alert" className="flex flex-wrap items-center gap-2 rounded-sm bg-surface-alert p-2 text-caption text-error">
          <span className="min-w-0 flex-1 break-words">{t('saveFailed')}</span>
          <button type="button" data-part="retry" onClick={() => onRetry?.()} className={`${TOUCH} rounded-md border-[length:var(--border-width-hairline)] border-border-default px-2 text-caption text-text-body ${FOCUS}`}>
            {t('retry')}
          </button>
        </div>
      )}
      {conflict && (
        <div data-part="conflict" role="alert" className="flex flex-wrap items-center gap-2 rounded-sm bg-surface-alert p-2 text-caption text-error">
          <span className="min-w-0 flex-1 break-words">{t('conflict')}</span>
          <button type="button" data-part="recovery" onClick={() => onRetry?.()} className={`${TOUCH} rounded-md border-[length:var(--border-width-hairline)] border-border-default px-2 text-caption text-text-body ${FOCUS}`}>
            {t('refresh')}
          </button>
        </div>
      )}
      {success && (
        <div data-part="success" role="status" className="flex items-center gap-1 rounded-sm bg-surface-selected p-2 text-caption text-text-body">
          <Check aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />
          <span>{t('saveSuccess')}</span>
          {submitted ? <span className="min-w-0 truncate">{submitted.name}</span> : null}
        </div>
      )}

      <span data-part="status" role="status" aria-live="polite" className="sr-only">{announce}</span>
    </div>
  );
});
