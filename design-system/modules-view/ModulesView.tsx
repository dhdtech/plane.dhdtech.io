/**
 * ModulesView — modules management UI (PLAN-08).
 * Module cards, property selects (composition props), module links create/update/list, module peek,
 * archived list and modal, module timeline sidebar/blocks, progress widgets and lifecycle confirmations.
 */
import { Archive, Check, ExternalLink, Link as LinkIcon, RotateCcw, Trash2 } from 'lucide-react';
import {
  forwardRef, useCallback, useEffect, useRef, useState,
  type FormEvent, type HTMLAttributes, type ReactNode,
} from 'react';
import { translatorFor } from '../messages';
import type { Option, Slot } from '../types';

export interface ModuleLink {
  id: string;
  label: string;
  url: string;
}

export interface ModuleItem {
  id: string;
  name: string;
  description?: string | null;
  status?: string | null;
  leadId?: string | null;
  memberIds?: ReadonlyArray<string>;
  startDate?: string | null;
  endDate?: string | null;
  total?: number;
  completed?: number;
  links?: ReadonlyArray<ModuleLink>;
}

export interface ModuleTimelineBlock {
  id: string;
  label: string;
  startDate: string;
  endDate: string;
  moduleId: string;
}

export interface ModulesViewProps extends Omit<HTMLAttributes<HTMLDivElement>, 'id'> {
  id: string;
  modules: ReadonlyArray<ModuleItem>;
  archivedModules?: ReadonlyArray<ModuleItem>;
  statusOptions?: ReadonlyArray<Option>;
  leadOptions?: ReadonlyArray<Option>;
  memberOptions?: ReadonlyArray<Option>;
  statusSelect?: Slot;
  leadSelect?: Slot;
  memberSelect?: Slot;
  dateSelect?: Slot;
  timeline?: ReadonlyArray<ModuleTimelineBlock>;
  selectedModuleId?: string | null;
  loading?: boolean;
  error?: string | null;
  saving?: boolean;
  failed?: boolean;
  success?: boolean;
  conflict?: boolean;
  readOnly?: boolean;
  onStatusChange?: (payload: { id: string; status: string }) => void;
  onLeadChange?: (payload: { id: string; leadId: string }) => void;
  onMemberChange?: (payload: { id: string; memberIds: Array<string> }) => void;
  onDatesChange?: (payload: { id: string; startDate: string; endDate: string }) => void;
  onAddLink?: (payload: { moduleId: string; label: string; url: string }) => void;
  onRemoveLink?: (payload: { moduleId: string; linkId: string }) => void;
  onArchive?: (payload: { id: string }) => void;
  onRestore?: (payload: { id: string }) => void;
  onDelete?: (payload: { id: string }) => void;
  onRetry?: () => void;
}

const FOCUS =
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring focus-visible:ring-offset-[length:var(--focus-ring-offset)] focus-visible:ring-offset-surface-default';
const TOUCH = `inline-flex min-h-[var(--component-field-height)] min-w-[var(--component-field-height)] shrink-0 cursor-pointer items-center justify-center gap-2 rounded-md ${FOCUS}`;
const INPUT = `${TOUCH} w-full min-w-0 rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised px-2 text-body text-text-body ${FOCUS}`;

/**
 * Validate a link target against the allowed schemes.
 *
 * @param url - Candidate URL.
 * @returns True for http, https, mailto and tel.
 */
function safeUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return ['http:', 'https:', 'mailto:', 'tel:'].includes(parsed.protocol);
  } catch { return false; }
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
        data-part="archived-modal"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="flex max-h-[90vh] w-full max-w-lg min-w-0 flex-col gap-2 overflow-y-auto rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-overlay p-3 shadow-lg"
      >
        <h3 className="text-heading text-text-heading">{title}</h3>
        {children}
      </div>
    </div>
  );
}

export const ModulesView = forwardRef<HTMLDivElement, ModulesViewProps>(function ModulesView(
  {
    id, modules, archivedModules = [], statusOptions = [], leadOptions = [], memberOptions = [],
    statusSelect, leadSelect, memberSelect, dateSelect, timeline = [], selectedModuleId = null,
    loading = false, error = null, saving = false, failed = false, success = false, conflict = false,
    readOnly = false, onStatusChange, onLeadChange, onMemberChange, onDatesChange, onAddLink,
    onRemoveLink, onArchive, onRestore, onDelete, onRetry, className, ...rest
  },
  ref,
) {
  const t = translatorFor('modules-view');
  const [local, setLocal] = useState<ModuleItem[]>(() => modules.map((m) => ({ ...m, links: [...(m.links ?? [])] })));
  const [localArchived, setLocalArchived] = useState<ModuleItem[]>(() => archivedModules.map((m) => ({ ...m, links: [...(m.links ?? [])] })));
  useEffect(() => setLocal(modules.map((m) => ({ ...m, links: [...(m.links ?? [])] }))), [modules]);
  useEffect(() => setLocalArchived(archivedModules.map((m) => ({ ...m, links: [...(m.links ?? [])] }))), [archivedModules]);
  const [selected, setSelected] = useState<string | null>(selectedModuleId);
  useEffect(() => { if (selectedModuleId !== null) setSelected(selectedModuleId); }, [selectedModuleId]);
  const [archivedOpen, setArchivedOpen] = useState(false);
  const [confirm, setConfirm] = useState<{ kind: 'archive' | 'restore' | 'delete'; id: string } | null>(null);
  const [linkFor, setLinkFor] = useState<string | null>(null);
  const [linkLabel, setLinkLabel] = useState('');
  const [linkUrl, setLinkUrl] = useState('');
  const [linkError, setLinkError] = useState<string | null>(null);
  const [announce, setAnnounce] = useState('');
  const rootRef = useRef<HTMLDivElement | null>(null);
  const archivedTrigger = useRef<HTMLElement | null>(null);
  const wasModalOpen = useRef(false);
  const attach = useCallback((node: HTMLDivElement | null) => {
    rootRef.current = node;
    if (typeof ref === 'function') ref(node);
    else if (ref) (ref as { current: HTMLDivElement | null }).current = node;
  }, [ref]);

  const say = (text: string): void => { setAnnounce(text); };
  const editable = !readOnly;
  useEffect(() => {
    if (!archivedOpen && wasModalOpen.current) archivedTrigger.current?.focus();
    wasModalOpen.current = archivedOpen;
  }, [archivedOpen]);
  useEffect(() => { if (success) say(t('saveSuccess')); }, [success]);

  const all = [...local, ...localArchived];
  const peek = selected === null ? null : all.find((m) => m.id === selected) ?? null;
  const updateModule = (moduleId: string, patch: Partial<ModuleItem>): void => {
    setLocal((prev) => prev.map((m) => (m.id === moduleId ? { ...m, ...patch } : m)));
  };
  const updateArchived = (moduleId: string, patch: Partial<ModuleItem>): void => {
    setLocalArchived((prev) => prev.map((m) => (m.id === moduleId ? { ...m, ...patch } : m)));
  };

  const runConfirm = (): void => {
    if (!confirm) return;
    const active = local.find((m) => m.id === confirm.id);
    const archived = localArchived.find((m) => m.id === confirm.id);
    const target = active ?? archived;
    if (!target) { setConfirm(null); return; }
    if (confirm.kind === 'archive' && active) {
      setLocal((prev) => prev.filter((m) => m.id !== target.id));
      setLocalArchived((prev) => [...prev, active]);
      onArchive?.({ id: target.id });
      say(t('archivedMessage', { name: target.name }));
    } else if (confirm.kind === 'restore' && archived) {
      setLocalArchived((prev) => prev.filter((m) => m.id !== target.id));
      setLocal((prev) => [...prev, archived]);
      onRestore?.({ id: target.id });
      say(t('restoredMessage', { name: target.name }));
    } else {
      setLocal((prev) => prev.filter((m) => m.id !== target.id));
      setLocalArchived((prev) => prev.filter((m) => m.id !== target.id));
      onDelete?.({ id: target.id });
      say(t('deletedMessage', { name: target.name }));
    }
    setConfirm(null);
  };

  const submitLink = (e: FormEvent, moduleId: string): void => {
    e.preventDefault();
    if (!editable) return;
    const label = linkLabel.trim();
    const url = linkUrl.trim();
    if (url === '' || !safeUrl(url)) {
      setLinkError(t('linkInvalid'));
      say(t('linkInvalid'));
      return;
    }
    const link: ModuleLink = { id: `${id}-link-${Date.now()}`, label: label === '' ? url : label, url };
    updateModule(moduleId, { links: [...(local.find((m) => m.id === moduleId)?.links ?? []), link] });
    onAddLink?.({ moduleId, label: link.label, url });
    setLinkFor(null);
    setLinkLabel('');
    setLinkUrl('');
    setLinkError(null);
    say(t('linkAdded', { label: link.label }));
  };

  const selectNode = (name: 'status' | 'lead' | 'members' | 'date', module: ModuleItem): ReactNode => {
    if (name === 'status' && statusSelect !== undefined && statusSelect !== null) {
      return <div data-part="status-select">{statusSelect}</div>;
    }
    if (name === 'lead' && leadSelect !== undefined && leadSelect !== null) {
      return <div data-part="lead-select">{leadSelect}</div>;
    }
    if (name === 'members' && memberSelect !== undefined && memberSelect !== null) {
      return <div data-part="members-select">{memberSelect}</div>;
    }
    if (name === 'date' && dateSelect !== undefined && dateSelect !== null) {
      return <div data-part="date-select">{dateSelect}</div>;
    }
    if (name === 'status') {
      return (
        <div
          data-part="status-select"
          onChange={(e) => {
            const status = (e.target as unknown as HTMLSelectElement).value;
            updateModule(module.id, { status });
            onStatusChange?.({ id: module.id, status });
          }}
          className="min-w-0"
        >
          <select aria-label={t('status')} value={module.status ?? ''} disabled={!editable} className={INPUT}>
            {statusOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </div>
      );
    }
    if (name === 'lead') {
      return (
        <div
          data-part="lead-select"
          onChange={(e) => {
            const leadId = (e.target as unknown as HTMLSelectElement).value;
            updateModule(module.id, { leadId });
            onLeadChange?.({ id: module.id, leadId });
          }}
          className="min-w-0"
        >
          <select aria-label={t('lead')} value={module.leadId ?? ''} disabled={!editable} className={INPUT}>
            {leadOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </div>
      );
    }
    if (name === 'members') {
      return (
        <div
          data-part="members-select"
          onChange={(e) => {
            const value = (e.target as unknown as HTMLSelectElement).value;
            const current = new Set(module.memberIds ?? []);
            if (current.has(value)) current.delete(value); else current.add(value);
            const memberIds = [...current];
            updateModule(module.id, { memberIds });
            onMemberChange?.({ id: module.id, memberIds });
          }}
          className="min-w-0"
        >
          <select aria-label={t('members')} value="" disabled={!editable} className={INPUT}>
            <option value="">{t('addMember')}</option>
            {memberOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </div>
      );
    }
    return (
      <div
        data-part="date-select"
        onChange={(e) => {
          const target = e.target as HTMLInputElement;
          const field = target.getAttribute('data-field');
          const startDate = field === 'start' ? target.value : module.startDate ?? '';
          const endDate = field === 'end' ? target.value : module.endDate ?? '';
          updateModule(module.id, { startDate, endDate });
          onDatesChange?.({ id: module.id, startDate, endDate });
        }}
        className="flex min-w-0 flex-wrap gap-1"
      >
        <input type="date" data-field="start" aria-label={t('startDate')} value={module.startDate ?? ''} disabled={!editable} className={INPUT} />
        <input type="date" data-field="end" aria-label={t('endDate')} value={module.endDate ?? ''} disabled={!editable} className={INPUT} />
      </div>
    );
  };

  const moduleCard = (module: ModuleItem, archived: boolean): ReactNode => {
    const total = module.total ?? 0;
    const completed = module.completed ?? 0;
    const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
    const links = module.links ?? [];
    const blocks = timeline.filter((b) => b.moduleId === module.id);
    const members = (module.memberIds ?? []).map((mid) => memberOptions.find((o) => o.value === mid)?.label ?? mid);
    const lead = leadOptions.find((o) => o.value === module.leadId)?.label ?? module.leadId ?? '';
    const status = statusOptions.find((o) => o.value === module.status)?.label ?? module.status ?? '';
    return (
      <article key={module.id} data-part="module-card" data-module-id={module.id} className="flex min-w-0 flex-col gap-2 rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised p-2">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <button
            type="button"
            data-part="module-trigger"
            aria-pressed={selected === module.id}
            onClick={() => setSelected(module.id)}
            className={`${TOUCH} min-w-0 flex-1 justify-start px-2 text-start ${FOCUS}`}
          >
            <span data-part="module-name" className="min-w-0 flex-1 truncate text-body font-semibold text-text-heading">{module.name}</span>
          </button>
          {status && <span data-part="module-status" className="rounded-full bg-surface-hover px-2 text-caption text-text-body">{status}</span>}
          <div className="flex flex-wrap items-center gap-1">
            {editable && !archived && (
              <button type="button" data-part="row-action" data-action="archive" aria-label={t('archive', { name: module.name })} onClick={() => setConfirm({ kind: 'archive', id: module.id })} className={`${TOUCH} px-1 text-text-muted ${FOCUS}`}>
                <Archive aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />
              </button>
            )}
            {archived && (
              <>
                <button type="button" data-part="restore-action" data-action="restore" aria-label={t('restore', { name: module.name })} onClick={() => setConfirm({ kind: 'restore', id: module.id })} className={`${TOUCH} px-1 text-text-muted ${FOCUS}`}>
                  <RotateCcw aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />
                </button>
                <button type="button" data-part="delete-action" data-action="delete" aria-label={t('delete', { name: module.name })} onClick={() => setConfirm({ kind: 'delete', id: module.id })} className={`${TOUCH} px-1 text-text-muted ${FOCUS}`}>
                  <Trash2 aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />
                </button>
              </>
            )}
          </div>
        </div>
        {module.description ? <p data-part="module-description" data-text="wrap" className="break-words text-caption text-text-body">{module.description}</p> : null}
        {lead && <span data-part="module-lead" className="text-caption text-text-muted">{t('leadLabel', { lead })}</span>}
        {members.length > 0 && (
          <span data-part="module-members" className="flex flex-wrap items-center gap-1 text-caption text-text-muted">
            {members.map((m) => <span key={m} data-part="member" className="rounded-full bg-surface-hover px-2 text-caption text-text-body">{m}</span>)}
          </span>
        )}
        {(module.startDate || module.endDate) && (
          <span data-part="module-dates" className="text-caption text-text-muted">{module.startDate ?? ''} – {module.endDate ?? ''}</span>
        )}
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {selectNode('status', module)}
          {selectNode('lead', module)}
          {selectNode('members', module)}
          {selectNode('date', module)}
        </div>
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <div data-part="progress" role="progressbar" aria-label={t('progressLabel', { name: module.name })} aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} className="h-[var(--space-2)] min-w-[6rem] flex-1 overflow-hidden rounded-full bg-surface-hover">
            <div data-part="progress-bar" style={{ width: `${pct}%` }} className="h-full rounded-full bg-surface-brand" />
          </div>
          <span data-part="module-stat" className="text-caption tabular-nums text-text-muted">{t('progressStat', { completed, total, pct })}</span>
        </div>
        {blocks.length > 0 && (
          <div data-part="timeline" className="flex min-w-0 flex-col gap-1">
            {blocks.map((b) => (
              <div key={b.id} data-part="timeline-block" className="flex min-w-0 items-center gap-2 rounded-sm bg-surface-lane px-2 py-1 text-caption text-text-body">
                <span className="min-w-0 flex-1 truncate">{b.label}</span>
                <span className="shrink-0 text-text-muted">{b.startDate} – {b.endDate}</span>
              </div>
            ))}
          </div>
        )}
        <ul className="flex min-w-0 flex-col gap-1">
          {links.map((link) => (
            <li key={link.id} className="flex min-w-0 items-center gap-1">
              {safeUrl(link.url) ? (
                <a data-part="module-link" href={link.url} target="_blank" rel="noreferrer noopener" className={`inline-flex min-h-[var(--component-field-height)] min-w-0 flex-1 items-center gap-1 truncate text-body text-text-link ${FOCUS}`}>
                  <ExternalLink aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)] shrink-0" />
                  <span className="truncate">{link.label}</span>
                </a>
              ) : (
                <span data-part="module-link" className="min-w-0 flex-1 truncate text-body text-text-body">{link.label}</span>
              )}
              {editable && (
                <button
                  type="button"
                  data-part="link-remove"
                  aria-label={t('removeLink', { label: link.label })}
                  onClick={() => {
                    updateModule(module.id, { links: links.filter((x) => x.id !== link.id) });
                    onRemoveLink?.({ moduleId: module.id, linkId: link.id });
                  }}
                  className={`${TOUCH} px-1 text-text-muted ${FOCUS}`}
                >
                  <Trash2 aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />
                </button>
              )}
            </li>
          ))}
        </ul>
        {editable && !archived && linkFor === module.id ? (
          <form data-part="link-form" onSubmit={(e) => submitLink(e, module.id)} noValidate className="flex min-w-0 flex-col gap-1">
            <input data-part="link-label-input" aria-label={t('linkLabel')} value={linkLabel} placeholder={t('linkLabel')} onChange={(e) => setLinkLabel(e.target.value)} className={INPUT} />
            <input data-part="link-url-input" type="url" aria-label={t('linkUrl')} value={linkUrl} placeholder="https://" aria-invalid={linkError !== null} aria-describedby={linkError !== null ? `${id}-${module.id}-link-error` : undefined} onChange={(e) => { setLinkUrl(e.target.value); if (linkError) setLinkError(null); }} className={INPUT} />
            {linkError !== null && <span id={`${id}-${module.id}-link-error`} data-part="link-error" role="alert" className="text-caption text-error">{linkError}</span>}
            <div className="flex flex-wrap items-center gap-2">
              <button type="submit" data-part="add-link-submit" className={`${TOUCH} rounded-md bg-surface-brand px-2 text-caption text-text-on-brand ${FOCUS}`}>{t('addLink')}</button>
              <button type="button" onClick={() => { setLinkFor(null); setLinkError(null); }} className={`${TOUCH} rounded-md border-[length:var(--border-width-hairline)] border-border-default px-2 text-caption text-text-body ${FOCUS}`}>{t('cancel')}</button>
            </div>
          </form>
        ) : editable && !archived ? (
          <button
            type="button"
            data-part="add-link-button"
            onClick={() => { setLinkFor(module.id); setLinkLabel(''); setLinkUrl(''); setLinkError(null); }}
            className={`${TOUCH} w-full justify-center rounded-md border-[length:var(--border-width-hairline)] border-border-default px-2 text-caption text-text-body ${FOCUS}`}
          >
            <LinkIcon aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />
            <span>{t('addLink')}</span>
          </button>
        ) : null}
      </article>
    );
  };

  const states = [
    selected !== null ? 'selected' : null,
    loading ? 'loading' : null,
    local.length === 0 && localArchived.length === 0 && !loading ? 'empty' : null,
    error !== null ? 'error' : null,
    saving ? 'saving' : null,
    failed ? 'failed' : null,
    success ? 'success' : null,
    conflict ? 'conflicted' : null,
    readOnly ? 'read-only' : null,
  ].filter((s): s is string => s !== null);

  return (
    <div
      {...rest}
      ref={attach}
      id={id}
      role="region"
      aria-label={t('modules')}
      aria-busy={loading ? 'true' : undefined}
      aria-readonly={readOnly || undefined}
      data-ui="modules-view"
      data-part="root"
      data-state={states.join(' ')}
      className={`flex w-full min-w-0 flex-col gap-2 rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-default p-3 text-text-body ${className ?? ''}`}
    >
      <div data-part="header" className="flex flex-wrap items-center gap-2">
        <h2 className="min-w-0 flex-1 truncate text-heading text-text-heading">{t('modules')}</h2>
        <button
          type="button"
          data-part="archived-toggle"
          aria-haspopup="dialog"
          onClick={(e) => { archivedTrigger.current = e.currentTarget; setArchivedOpen(true); }}
          className={`${TOUCH} rounded-md border-[length:var(--border-width-hairline)] border-border-default px-2 text-caption text-text-body ${FOCUS}`}
        >
          {t('archived')} ({localArchived.length})
        </button>
      </div>

      {loading ? (
        <div aria-hidden="true" className="flex flex-col gap-2">
          {[0, 1, 2].map((i) => (
            <span key={i} data-part="skeleton" className="block h-[var(--component-field-height)] w-full rounded-md bg-surface-sunken opacity-[var(--opacity-surface-faint)] ds-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {local.map((m) => moduleCard(m, false))}
        </div>
      )}

      {local.length === 0 && localArchived.length === 0 && !loading && (
        <div data-part="empty" data-text="wrap" className="break-words p-4 text-center text-body text-text-muted">{t('empty')}</div>
      )}

      {peek !== null && (
        <section data-part="peek" role="region" aria-label={t('peek')} className="flex min-w-0 flex-col gap-1 rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-overlay p-3 shadow-md">
          <div className="flex flex-wrap items-center gap-2">
            <h3 data-part="peek-title" className="min-w-0 flex-1 truncate text-heading text-text-heading">{peek.name}</h3>
            <button type="button" data-part="peek-close" onClick={() => setSelected(null)} className={`${TOUCH} rounded-md border-[length:var(--border-width-hairline)] border-border-default px-2 text-caption text-text-body ${FOCUS}`}>
              {t('close')}
            </button>
          </div>
          <span data-part="module-stat" className="text-caption text-text-body">
            {t('progressStat', { completed: peek.completed ?? 0, total: peek.total ?? 0, pct: (peek.total ?? 0) > 0 ? Math.round(((peek.completed ?? 0) / (peek.total ?? 1)) * 100) : 0 })}
          </span>
          {peek.description ? <p className="break-words text-body text-text-body">{peek.description}</p> : null}
          {timeline.filter((b) => b.moduleId === peek.id).length > 0 && (
            <div data-part="timeline" className="flex min-w-0 flex-col gap-1">
              {timeline.filter((b) => b.moduleId === peek.id).map((b) => (
                <div key={b.id} data-part="timeline-block" className="flex min-w-0 items-center gap-2 rounded-sm bg-surface-lane px-2 py-1 text-caption text-text-body">
                  <span className="min-w-0 flex-1 truncate">{b.label}</span>
                  <span className="shrink-0 text-text-muted">{b.startDate} – {b.endDate}</span>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {confirm !== null && (
        <div data-part="confirm" role="alertdialog" aria-label={t('confirmTitle')} className="flex flex-wrap items-center gap-2 rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-overlay p-2">
          <span className="min-w-0 flex-1 break-words text-body text-text-body">{t(`confirm_${confirm.kind}`)}</span>
          <button type="button" data-part="confirm-action" data-kind={confirm.kind} onClick={runConfirm} className={`${TOUCH} rounded-md bg-surface-brand px-2 text-caption text-text-on-brand ${FOCUS}`}>
            {t('confirm')}
          </button>
          <button type="button" data-part="cancel-action" onClick={() => setConfirm(null)} className={`${TOUCH} rounded-md border-[length:var(--border-width-hairline)] border-border-default px-2 text-caption text-text-body ${FOCUS}`}>
            {t('cancel')}
          </button>
        </div>
      )}

      <Modal open={archivedOpen} title={t('archivedTitle')} onClose={() => setArchivedOpen(false)}>
        {localArchived.map((m) => (
          <div key={m.id} data-part="archived-row" data-module-id={m.id} className="flex flex-wrap items-center gap-2 rounded-md border-[length:var(--border-width-hairline)] border-border-default p-2">
            <span className="min-w-0 flex-1 truncate text-body text-text-body">{m.name}</span>
            <button type="button" data-part="restore-action" onClick={() => { setArchivedOpen(false); setConfirm({ kind: 'restore', id: m.id }); }} className={`${TOUCH} rounded-md border-[length:var(--border-width-hairline)] border-border-default px-2 text-caption text-text-body ${FOCUS}`}>
              {t('restore')}
            </button>
            <button type="button" data-part="delete-action" onClick={() => { setArchivedOpen(false); setConfirm({ kind: 'delete', id: m.id }); }} className={`${TOUCH} rounded-md border-[length:var(--border-width-hairline)] border-border-default px-2 text-caption text-text-body ${FOCUS}`}>
              {t('delete')}
            </button>
          </div>
        ))}
        {localArchived.length === 0 && <p className="text-body text-text-muted">{t('emptyArchived')}</p>}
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
