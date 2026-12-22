/**
 * ProjectsView — projects list, creation and management modals (PLAN-12).
 * Project cards with cover/logo/network icon/member defaults, a multi-section create-project modal,
 * join/leave/member/role/access/publish/invite/archive/delete modal composition, filters and order-by,
 * empty/loading states and host-provided permissions.
 */
import { Check, Globe, Plus, Users } from 'lucide-react';
import {
  forwardRef, useCallback, useEffect, useMemo, useRef, useState,
  type FormEvent, type HTMLAttributes, type ReactNode,
} from 'react';
import { translatorFor } from '../messages';
import type { Option, Slot } from '../types';

export interface ProjectCardItem {
  id: string;
  name: string;
  identifier?: string | null;
  description?: string | null;
  cover?: string | null;
  logo?: string | null;
  network?: string | null;
  memberDefaults?: ReadonlyArray<string>;
  role?: string | null;
  access?: string | null;
  published?: boolean;
  joined?: boolean;
  status?: string | null;
}

export interface ProjectFormInput {
  name: string;
  identifier: string;
  description: string;
  cover: string;
  logo: string;
  network: string;
  memberDefaults: Array<string>;
  access: string;
  published: boolean;
}

export interface ProjectsViewProps extends Omit<HTMLAttributes<HTMLDivElement>, 'id'> {
  id: string;
  projects: ReadonlyArray<ProjectCardItem>;
  permission?: 'full' | 'edit' | 'read';
  filterOptions?: ReadonlyArray<Option>;
  orderByOptions?: ReadonlyArray<Option>;
  memberOptions?: ReadonlyArray<Option>;
  accessOptions?: ReadonlyArray<Option>;
  networkOptions?: ReadonlyArray<Option>;
  modalSlot?: Slot;
  loading?: boolean;
  error?: string | null;
  saving?: boolean;
  failed?: boolean;
  success?: boolean;
  conflict?: boolean;
  onCreate?: (payload: ProjectFormInput) => void;
  onJoin?: (payload: { id: string }) => void;
  onLeave?: (payload: { id: string }) => void;
  onMemberChange?: (payload: { id: string; memberDefaults: Array<string> }) => void;
  onRoleChange?: (payload: { id: string; role: string }) => void;
  onAccessChange?: (payload: { id: string; access: string }) => void;
  onPublishChange?: (payload: { id: string; published: boolean }) => void;
  onInvite?: (payload: { id: string; email: string }) => void;
  onArchive?: (payload: { id: string }) => void;
  onDelete?: (payload: { id: string }) => void;
  onRetry?: () => void;
  onFilterChange?: (payload: string) => void;
  onOrderByChange?: (payload: string) => void;
}

type ModalKind = 'join' | 'leave' | 'invite' | 'archive' | 'delete';

const FOCUS =
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring focus-visible:ring-offset-[length:var(--focus-ring-offset)] focus-visible:ring-offset-surface-default';
const TOUCH = `inline-flex min-h-[var(--component-field-height)] min-w-[var(--component-field-height)] shrink-0 cursor-pointer items-center justify-center gap-2 rounded-md ${FOCUS}`;
const INPUT = `${TOUCH} w-full min-w-0 rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised px-2 text-body text-text-body ${FOCUS}`;
const FILTER_DEFAULTS: Option[] = [
  { value: 'all', label: 'All projects' },
  { value: 'published', label: 'Published' },
  { value: 'draft', label: 'Draft' },
];
const ORDER_DEFAULTS: Option[] = [
  { value: 'name', label: 'Name' },
  { value: 'identifier', label: 'Identifier' },
];

/**
 * Validate a URL to http/https only.
 *
 * @param url - Candidate URL.
 * @returns True when usable as an image source.
 */
function safeImage(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch { return false; }
}

/**
 * Focus-trapping modal dialog with Escape dismissal.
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
        data-part="modal"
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

export const ProjectsView = forwardRef<HTMLDivElement, ProjectsViewProps>(function ProjectsView(
  {
    id, projects, permission = 'full', filterOptions = FILTER_DEFAULTS, orderByOptions = ORDER_DEFAULTS,
    memberOptions = [], accessOptions = [], networkOptions = [], modalSlot, loading = false,
    error = null, saving = false, failed = false, success = false, conflict = false,
    onCreate, onJoin, onLeave, onMemberChange, onRoleChange, onAccessChange, onPublishChange,
    onInvite, onArchive, onDelete, onRetry, onFilterChange, onOrderByChange, className, ...rest
  },
  ref,
) {
  const t = translatorFor('projects-view');
  const [local, setLocal] = useState<ProjectCardItem[]>(() => projects.map((p) => ({ ...p, memberDefaults: [...(p.memberDefaults ?? [])] })));
  useEffect(() => setLocal(projects.map((p) => ({ ...p, memberDefaults: [...(p.memberDefaults ?? [])] }))), [projects]);
  const [filter, setFilter] = useState('all');
  const [orderBy, setOrderBy] = useState('name');
  const [createOpen, setCreateOpen] = useState(false);
  const [modal, setModal] = useState<{ kind: ModalKind; id: string } | null>(null);
  const [inviteEmail, setInviteEmail] = useState('');
  const [announce, setAnnounce] = useState('');
  const [form, setForm] = useState<ProjectFormInput>({
    name: '', identifier: '', description: '', cover: '', logo: '', network: '', memberDefaults: [], access: '', published: false,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState<ProjectFormInput | null>(null);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const modalTrigger = useRef<HTMLElement | null>(null);
  const wasModalOpen = useRef(false);
  const attach = useCallback((node: HTMLDivElement | null) => {
    rootRef.current = node;
    if (typeof ref === 'function') ref(node);
    else if (ref) (ref as { current: HTMLDivElement | null }).current = node;
  }, [ref]);

  const canManage = permission === 'full';
  const canEdit = permission !== 'read';
  const readOnly = !canEdit;
  const say = (text: string): void => { setAnnounce(text); };

  useEffect(() => {
    if (modal === null && !createOpen && wasModalOpen.current) modalTrigger.current?.focus();
    wasModalOpen.current = modal !== null || createOpen;
  }, [modal, createOpen]);
  useEffect(() => { if (success) say(t('saveSuccess')); }, [success]);

  const shown = useMemo(() => {
    const filtered = local.filter((p) => {
      if (filter === 'all') return true;
      if (filter === 'published') return p.published === true;
      if (filter === 'draft') return p.published !== true;
      return p.status === filter || p.access === filter || p.role === filter;
    });
    return [...filtered].sort((a, b) => {
      if (orderBy === 'identifier') return (a.identifier ?? '').localeCompare(b.identifier ?? '');
      return a.name.localeCompare(b.name);
    });
  }, [local, filter, orderBy]);

  const update = (projectId: string, patch: Partial<ProjectCardItem>): void => {
    setLocal((prev) => prev.map((p) => (p.id === projectId ? { ...p, ...patch } : p)));
  };

  const changeFilter = (value: string): void => {
    setFilter(value);
    onFilterChange?.(value);
  };
  const changeOrder = (value: string): void => {
    setOrderBy(value);
    onOrderByChange?.(value);
  };

  const submitCreate = (e: FormEvent): void => {
    e.preventDefault();
    if (saving || !canEdit) return;
    const next: Record<string, string> = {};
    if (form.name.trim() === '') next.name = t('nameRequired');
    if (form.identifier.trim() === '') next.identifier = t('identifierRequired');
    else if (!/^[A-Z0-9]{2,10}$/.test(form.identifier.trim())) next.identifier = t('identifierInvalid');
    setErrors(next);
    if (Object.keys(next).length > 0) {
      const first = Object.keys(next)[0]!;
      rootRef.current?.querySelector<HTMLElement>(`[data-field="${first}"]`)?.focus();
      say(t('formInvalid'));
      return;
    }
    const payload: ProjectFormInput = { ...form, name: form.name.trim(), identifier: form.identifier.trim() };
    setSubmitted(payload);
    onCreate?.(payload);
    const created: ProjectCardItem = {
      id: `${id}-project-${Date.now()}`, name: payload.name, identifier: payload.identifier,
      description: payload.description, cover: payload.cover || null, logo: payload.logo || null,
      network: payload.network || null, memberDefaults: payload.memberDefaults, access: payload.access || null,
      published: payload.published, joined: true, role: 'admin', status: payload.published ? 'published' : 'draft',
    };
    setLocal((prev) => [...prev, created]);
    setCreateOpen(false);
    setErrors({});
    say(t('savedProject', { name: payload.name }));
  };

  const runModal = (): void => {
    if (modal === null) return;
    const project = local.find((p) => p.id === modal.id);
    if (!project) { setModal(null); return; }
    if (modal.kind === 'join') {
      update(project.id, { joined: true });
      onJoin?.({ id: project.id });
      say(t('joined', { name: project.name }));
    } else if (modal.kind === 'leave') {
      update(project.id, { joined: false });
      onLeave?.({ id: project.id });
      say(t('left', { name: project.name }));
    } else if (modal.kind === 'invite') {
      if (inviteEmail.trim() === '') { say(t('inviteInvalid')); return; }
      onInvite?.({ id: project.id, email: inviteEmail.trim() });
      say(t('invited', { email: inviteEmail.trim() }));
    } else if (modal.kind === 'archive') {
      setLocal((prev) => prev.filter((p) => p.id !== project.id));
      onArchive?.({ id: project.id });
      say(t('archived', { name: project.name }));
    } else {
      setLocal((prev) => prev.filter((p) => p.id !== project.id));
      onDelete?.({ id: project.id });
      say(t('deleted', { name: project.name }));
    }
    if (modal.kind === 'invite') setInviteEmail('');
    setModal(null);
  };

  const openModal = (kind: ModalKind, projectId: string, trigger: HTMLElement): void => {
    if (!canEdit) return;
    modalTrigger.current = trigger;
    setInviteEmail('');
    setModal({ kind, id: projectId });
  };

  const states = [
    loading ? 'loading' : null,
    local.length === 0 && !loading ? 'empty' : null,
    error !== null ? 'error' : null,
    saving ? 'saving' : null,
    failed ? 'failed' : null,
    success ? 'success' : null,
    conflict ? 'conflicted' : null,
    readOnly ? 'read-only' : null,
  ].filter((s): s is string => s !== null);

  const card = (project: ProjectCardItem): ReactNode => {
    const coverImage = typeof project.cover === 'string' && safeImage(project.cover);
    const logoImage = typeof project.logo === 'string' && safeImage(project.logo);
    const members = project.memberDefaults ?? [];
    return (
      <li key={project.id} data-part="project-card" data-project-id={project.id} className="flex min-w-0 flex-col gap-2 rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised p-2 shadow-sm">
        <div data-part="cover" className="relative flex min-h-[var(--size-12)] w-full items-center justify-center overflow-hidden rounded-sm bg-surface-lane">
          {coverImage ? <img src={project.cover ?? ''} alt="" className="h-full w-full object-cover" /> : <span className="text-caption text-text-muted">{t('noCover')}</span>}
          <span data-part="logo" className="absolute bottom-1 start-1 inline-flex h-[var(--icon-size-lg)] w-[var(--icon-size-lg)] items-center justify-center rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-overlay text-caption text-text-heading">
            {logoImage ? <img src={project.logo ?? ''} alt="" className="h-full w-full object-cover" /> : (project.identifier ?? project.name.slice(0, 2)).slice(0, 2).toUpperCase()}
          </span>
        </div>
        <div className="flex min-w-0 flex-wrap items-center gap-1">
          <span data-part="project-name" className="min-w-0 flex-1 truncate text-body font-semibold text-text-heading">{project.name}</span>
          {project.identifier ? <span data-part="project-identifier" className="rounded-sm bg-surface-hover px-1 text-caption text-text-muted">{project.identifier}</span> : null}
        </div>
        {project.description ? <p data-part="project-description" data-text="wrap" className="break-words text-caption text-text-body">{project.description}</p> : null}
        <div className="flex min-w-0 flex-wrap items-center gap-1">
          {project.network ? (
            <span data-part="network-icon" className="inline-flex items-center gap-1 rounded-full bg-surface-hover px-2 text-caption text-text-body">
              <Globe aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />
              {networkOptions.find((o) => o.value === project.network)?.label ?? project.network}
            </span>
          ) : null}
          {project.role ? <span data-part="role-badge" className="rounded-full bg-surface-hover px-2 text-caption text-text-body">{project.role}</span> : null}
          {project.access ? <span data-part="access-badge" className="rounded-full bg-surface-hover px-2 text-caption text-text-body">{project.access}</span> : null}
          <span data-part="member" className="inline-flex items-center gap-1 rounded-full bg-surface-hover px-2 text-caption text-text-body">
            <Users aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />
            {members.length > 0 ? members.join(', ') : t('noMembers')}
          </span>
        </div>
        {canEdit && (
          <div className="grid grid-cols-1 gap-1 sm:grid-cols-2">
            {memberOptions.length > 0 && (
              <select
                data-part="member-select"
                aria-label={t('members')}
                value=""
                disabled={!canEdit}
                onChange={(e) => {
                  const value = e.target.value;
                  if (value === '') return;
                  const current = new Set(members);
                  if (current.has(value)) current.delete(value); else current.add(value);
                  const memberDefaults = [...current];
                  update(project.id, { memberDefaults });
                  onMemberChange?.({ id: project.id, memberDefaults });
                }}
                className={INPUT}
              >
                <option value="">{t('addMember')}</option>
                {memberOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            )}
            <select
              data-part="role-select"
              aria-label={t('role')}
              value={project.role ?? ''}
              disabled={!canManage}
              onChange={(e) => { update(project.id, { role: e.target.value }); onRoleChange?.({ id: project.id, role: e.target.value }); }}
              className={INPUT}
            >
              <option value="">{t('role')}</option>
              {['member', 'admin', 'viewer'].map((r) => <option key={r} value={r}>{r}</option>)}
              {project.role && !['member', 'admin', 'viewer'].includes(project.role) && <option value={project.role}>{project.role}</option>}
            </select>
            <select
              data-part="access-select"
              aria-label={t('access')}
              value={project.access ?? ''}
              disabled={!canEdit}
              onChange={(e) => { update(project.id, { access: e.target.value }); onAccessChange?.({ id: project.id, access: e.target.value }); }}
              className={INPUT}
            >
              <option value="">{t('access')}</option>
              {(accessOptions.length ? accessOptions : [{ value: 'workspace', label: t('workspace') }, { value: 'private', label: t('private') }]).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
            <label className="flex min-h-[var(--component-field-height)] items-center gap-2 text-caption text-text-body">
              <input
                type="checkbox"
                data-part="publish-toggle"
                checked={project.published === true}
                disabled={!canEdit}
                onChange={(e) => { update(project.id, { published: e.target.checked }); onPublishChange?.({ id: project.id, published: e.target.checked }); }}
                className="h-[var(--icon-size-md)] w-[var(--icon-size-md)]"
              />
              <span>{t('publish')}</span>
            </label>
          </div>
        )}
        <div data-part="card-actions" role="toolbar" aria-label={t('projectActions')} className="flex flex-wrap items-center gap-1">
          {canEdit && (project.joined ? (
            <button type="button" data-part="card-action" data-action="leave" aria-label={t('leave', { name: project.name })} onClick={(e) => openModal('leave', project.id, e.currentTarget)} className={`${TOUCH} rounded-md border-[length:var(--border-width-hairline)] border-border-default px-2 text-caption text-text-body ${FOCUS}`}>
              {t('leave')}
            </button>
          ) : (
            <button type="button" data-part="card-action" data-action="join" aria-label={t('join', { name: project.name })} onClick={(e) => openModal('join', project.id, e.currentTarget)} className={`${TOUCH} rounded-md bg-surface-brand px-2 text-caption text-text-on-brand ${FOCUS}`}>
              {t('join')}
            </button>
          ))}
          {canEdit && (
            <button type="button" data-part="card-action" data-action="invite" aria-label={t('invite', { name: project.name })} onClick={(e) => openModal('invite', project.id, e.currentTarget)} className={`${TOUCH} rounded-md border-[length:var(--border-width-hairline)] border-border-default px-2 text-caption text-text-body ${FOCUS}`}>
              {t('invite')}
            </button>
          )}
          {canManage && (
            <>
              <button type="button" data-part="card-action" data-action="archive" aria-label={t('archive', { name: project.name })} onClick={(e) => openModal('archive', project.id, e.currentTarget)} className={`${TOUCH} rounded-md border-[length:var(--border-width-hairline)] border-border-default px-2 text-caption text-text-body ${FOCUS}`}>
                {t('archive')}
              </button>
              <button type="button" data-part="card-action" data-action="delete" aria-label={t('delete', { name: project.name })} onClick={(e) => openModal('delete', project.id, e.currentTarget)} className={`${TOUCH} rounded-md border-[length:var(--border-width-hairline)] border-border-default px-2 text-caption text-text-body ${FOCUS}`}>
                {t('delete')}
              </button>
            </>
          )}
        </div>
      </li>
    );
  };

  const modalProject = modal === null ? null : local.find((p) => p.id === modal.id) ?? null;
  const createdField = (field: 'name' | 'identifier' | 'description' | 'cover' | 'logo', label: string): ReactNode => (
    <div data-part="modal-section" className="flex min-w-0 flex-col gap-1">
      <label htmlFor={`${id}-${field}`} className="text-caption text-text-body">{label}</label>
      <input
        id={`${id}-${field}`}
        data-field={field}
        data-part="modal-input"
        value={form[field]}
        aria-invalid={errors[field] !== undefined}
        aria-describedby={errors[field] !== undefined ? `${id}-${field}-error` : undefined}
        onChange={(e) => { setForm((prev) => ({ ...prev, [field]: e.target.value })); if (errors[field]) setErrors((prev) => ({ ...prev, [field]: '' })); }}
        className={INPUT}
      />
      {errors[field] ? <span id={`${id}-${field}-error`} data-part="modal-error" role="alert" className="text-caption text-error">{errors[field]}</span> : null}
    </div>
  );

  return (
    <div
      {...rest}
      ref={attach}
      id={id}
      role="region"
      aria-label={t('projects')}
      aria-busy={loading ? 'true' : undefined}
      aria-readonly={readOnly || undefined}
      data-ui="projects-view"
      data-part="root"
      data-state={states.join(' ')}
      className={`flex w-full min-w-0 flex-col gap-2 rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-default p-3 text-text-body ${className ?? ''}`}
    >
      <div data-part="header" className="flex flex-wrap items-center gap-2">
        <h2 className="min-w-0 flex-1 truncate text-heading text-text-heading">{t('projects')}</h2>
        <select data-part="filter-select" aria-label={t('filter')} value={filter} onChange={(e) => changeFilter(e.target.value)} className={INPUT}>
          {filterOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          {!filterOptions.some((o) => o.value === filter) && <option value={filter}>{filter}</option>}
        </select>
        <select data-part="order-select" aria-label={t('orderBy')} value={orderBy} onChange={(e) => changeOrder(e.target.value)} className={INPUT}>
          {orderByOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
        {canEdit && (
          <button
            type="button"
            data-part="create-button"
            onClick={(e) => { modalTrigger.current = e.currentTarget; setCreateOpen(true); }}
            className={`${TOUCH} rounded-md bg-surface-brand px-2 text-caption text-text-on-brand ${FOCUS}`}
          >
            <Plus aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />
            <span>{t('createProject')}</span>
          </button>
        )}
      </div>

      {loading ? (
        <div aria-hidden="true" className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {[0, 1, 2].map((i) => (
            <span key={i} data-part="skeleton" className="block h-[calc(var(--component-field-height)*2)] w-full rounded-md bg-surface-sunken opacity-[var(--opacity-surface-faint)] ds-pulse" />
          ))}
        </div>
      ) : shown.length === 0 ? (
        <div data-part="empty" data-text="wrap" className="flex flex-col items-start gap-2 rounded-md border-[length:var(--border-width-hairline)] border-dashed border-border-default p-4">
          <p className="break-words text-body text-text-muted">{local.length === 0 ? t('empty') : t('noResults')}</p>
          {canEdit && local.length === 0 && (
            <button type="button" data-part="empty-action" onClick={(e) => { modalTrigger.current = e.currentTarget; setCreateOpen(true); }} className={`${TOUCH} rounded-md bg-surface-brand px-2 text-caption text-text-on-brand ${FOCUS}`}>
              {t('createProject')}
            </button>
          )}
        </div>
      ) : (
        <ul data-part="project-list" aria-label={t('projects')} className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {shown.map((p) => card(p))}
        </ul>
      )}

      <Modal
        open={createOpen}
        title={t('createProject')}
        onClose={() => { setCreateOpen(false); setErrors({}); }}
      >
        {modalSlot !== undefined && modalSlot !== null ? modalSlot : (
          <form onSubmit={submitCreate} noValidate className="flex min-w-0 flex-col gap-2">
            <section data-part="modal-section" aria-label={t('basics')} className="flex min-w-0 flex-col gap-2">
              <h4 className="text-caption font-semibold text-text-heading">{t('basics')}</h4>
              {createdField('name', t('name'))}
              {createdField('identifier', t('identifier'))}
              {createdField('description', t('description'))}
            </section>
            <section data-part="modal-section" aria-label={t('appearance')} className="flex min-w-0 flex-col gap-2">
              <h4 className="text-caption font-semibold text-text-heading">{t('appearance')}</h4>
              {createdField('cover', t('cover'))}
              {createdField('logo', t('logo'))}
              <div className="flex min-w-0 flex-col gap-1">
                <label htmlFor={`${id}-network`} className="text-caption text-text-body">{t('network')}</label>
                <select
                  id={`${id}-network`}
                  data-part="modal-select"
                  value={form.network}
                  onChange={(e) => setForm((prev) => ({ ...prev, network: e.target.value }))}
                  className={INPUT}
                >
                  <option value="">{t('network')}</option>
                  {networkOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
              </div>
            </section>
            <section data-part="modal-section" aria-label={t('members')} className="flex min-w-0 flex-col gap-2">
              <h4 className="text-caption font-semibold text-text-heading">{t('members')}</h4>
              {memberOptions.length > 0 ? (
                <select
                  data-part="modal-select"
                  aria-label={t('members')}
                  value=""
                  onChange={(e) => {
                    const value = e.target.value;
                    if (value === '') return;
                    setForm((prev) => {
                      const current = new Set(prev.memberDefaults);
                      if (current.has(value)) current.delete(value); else current.add(value);
                      return { ...prev, memberDefaults: [...current] };
                    });
                  }}
                  className={INPUT}
                >
                  <option value="">{t('addMember')}</option>
                  {memberOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
              ) : null}
              <span className="text-caption text-text-muted">{form.memberDefaults.length > 0 ? form.memberDefaults.join(', ') : t('noMembers')}</span>
            </section>
            <section data-part="modal-section" aria-label={t('access')} className="flex min-w-0 flex-col gap-2">
              <h4 className="text-caption font-semibold text-text-heading">{t('access')}</h4>
              <select
                data-part="modal-select"
                aria-label={t('access')}
                value={form.access}
                onChange={(e) => setForm((prev) => ({ ...prev, access: e.target.value }))}
                className={INPUT}
              >
                <option value="">{t('access')}</option>
                {(accessOptions.length ? accessOptions : [{ value: 'workspace', label: t('workspace') }, { value: 'private', label: t('private') }]).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
              <label className="flex min-h-[var(--component-field-height)] items-center gap-2 text-caption text-text-body">
                <input
                  type="checkbox"
                  data-part="publish-toggle"
                  checked={form.published}
                  onChange={(e) => setForm((prev) => ({ ...prev, published: e.target.checked }))}
                  className="h-[var(--icon-size-md)] w-[var(--icon-size-md)]"
                />
                <span>{t('publish')}</span>
              </label>
            </section>
            {failed && (
              <div role="alert" className="flex flex-wrap items-center gap-2 rounded-sm bg-surface-alert p-2 text-caption text-error">
                <span className="min-w-0 flex-1 break-words">{t('saveFailed')}</span>
                <button type="button" data-part="retry" onClick={() => onRetry?.()} className={`${TOUCH} rounded-md border-[length:var(--border-width-hairline)] border-border-default px-2 text-caption text-text-body ${FOCUS}`}>
                  {t('retry')}
                </button>
              </div>
            )}
            {conflict && (
              <div role="alert" className="flex flex-wrap items-center gap-2 rounded-sm bg-surface-alert p-2 text-caption text-error">
                <span className="min-w-0 flex-1 break-words">{t('conflict')}</span>
                <button type="button" data-part="recovery" onClick={() => onRetry?.()} className={`${TOUCH} rounded-md border-[length:var(--border-width-hairline)] border-border-default px-2 text-caption text-text-body ${FOCUS}`}>
                  {t('refresh')}
                </button>
              </div>
            )}
            <div className="flex flex-wrap items-center gap-2">
              <button type="submit" data-part="modal-submit" disabled={saving || !canEdit} aria-busy={saving || undefined} className={`${TOUCH} rounded-md bg-surface-brand px-2 text-caption text-text-on-brand ${FOCUS}`}>
                {saving ? t('saving') : t('create')}
              </button>
              <button type="button" data-part="modal-cancel" onClick={() => { setCreateOpen(false); setErrors({}); }} className={`${TOUCH} rounded-md border-[length:var(--border-width-hairline)] border-border-default px-2 text-caption text-text-body ${FOCUS}`}>
                {t('cancel')}
              </button>
            </div>
          </form>
        )}
      </Modal>

      <Modal
        open={modal !== null}
        title={t(`modal_${modal?.kind ?? 'join'}`)}
        onClose={() => { setModal(null); setInviteEmail(''); }}
      >
        {modalProject !== null && (
          <>
            {modal?.kind === 'invite' ? (
              <input
                data-part="invite-input"
                type="email"
                aria-label={t('inviteEmail')}
                placeholder={t('inviteEmail')}
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                className={INPUT}
              />
            ) : (
              <p className="break-words text-body text-text-body">{t(`confirm_${modal?.kind ?? 'join'}`, { name: modalProject.name })}</p>
            )}
            <div className="flex flex-wrap items-center gap-2">
              <button type="button" data-part="modal-confirm" onClick={runModal} className={`${TOUCH} rounded-md bg-surface-brand px-2 text-caption text-text-on-brand ${FOCUS}`}>
                {modal?.kind === 'invite' ? t('sendInvite') : t('confirm')}
              </button>
              <button type="button" data-part="modal-cancel" onClick={() => { setModal(null); setInviteEmail(''); }} className={`${TOUCH} rounded-md border-[length:var(--border-width-hairline)] border-border-default px-2 text-caption text-text-body ${FOCUS}`}>
                {t('cancel')}
              </button>
            </div>
          </>
        )}
      </Modal>

      {error !== null && (
        <div data-part="error" role="alert" data-text="wrap" className="break-words rounded-sm bg-surface-alert p-2 text-body text-error">{error}</div>
      )}
      {failed && !createOpen && (
        <div data-part="error" role="alert" className="flex flex-wrap items-center gap-2 rounded-sm bg-surface-alert p-2 text-caption text-error">
          <span className="min-w-0 flex-1 break-words">{t('saveFailed')}</span>
          <button type="button" data-part="retry" onClick={() => onRetry?.()} className={`${TOUCH} rounded-md border-[length:var(--border-width-hairline)] border-border-default px-2 text-caption text-text-body ${FOCUS}`}>{t('retry')}</button>
        </div>
      )}
      {conflict && !createOpen && (
        <div data-part="conflict" role="alert" className="flex flex-wrap items-center gap-2 rounded-sm bg-surface-alert p-2 text-caption text-error">
          <span className="min-w-0 flex-1 break-words">{t('conflict')}</span>
          <button type="button" data-part="recovery" onClick={() => onRetry?.()} className={`${TOUCH} rounded-md border-[length:var(--border-width-hairline)] border-border-default px-2 text-caption text-text-body ${FOCUS}`}>{t('refresh')}</button>
        </div>
      )}
      {success && (
        <div data-part="success" role="status" className="flex items-center gap-1 rounded-sm bg-surface-selected p-2 text-caption text-text-body">
          <Check aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />
          <span>{t('saveSuccess')}</span>
          {submitted ? <span className="min-w-0 truncate">{submitted.name} ({submitted.identifier})</span> : null}
        </div>
      )}

      <span data-part="status" role="status" aria-live="polite" className="sr-only">{announce}</span>
    </div>
  );
});
