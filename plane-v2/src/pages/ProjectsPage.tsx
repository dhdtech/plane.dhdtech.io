import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, FolderKanban, Globe, Lock, Plus, Search, Users, X } from 'lucide-react';
import { useApp } from '../app/context';
import { usePlane } from '../app/workspace';
import { createProject, loadAllProjectCores, textToHtml, type ProjectCore } from '../api/data';
import type { PlaneProject } from '../api/types';
import { ToggleSwitch } from '@ds/toggle-switch/ToggleSwitch';
import { EmptyBlock, ErrorBlock, LoadingBlock, PageHeader, StatusBadge } from '../components/ui';

const ACCENTS = [
  'linear-gradient(135deg, #6366f1 0%, #4f46e5 55%, #3730a3 100%)',
  'linear-gradient(135deg, #0ea5e9 0%, #2563eb 60%, #1e3a8a 100%)',
  'linear-gradient(135deg, #10b981 0%, #059669 60%, #064e3b 100%)',
  'linear-gradient(135deg, #f59e0b 0%, #ea580c 60%, #7c2d12 100%)',
  'linear-gradient(135deg, #8b5cf6 0%, #6366f1 60%, #312e81 100%)',
];

type RoleFilter = 'all' | 'admin' | 'member';

export function ProjectsPage() {
  const { path, previewState, navigate, setPreviewState } = useApp();
  const { workspace, projects, setProjects, refresh, refreshing } = usePlane();
  const [filter, setFilter] = useState<RoleFilter>('all');
  const [query, setQuery] = useState('');
  const [showDeactivated, setShowDeactivated] = useState(false);
  const wantsCreate = /[?&]new=1(?:&|$)/.test(path);
  const [createOpen, setCreateOpen] = useState(wantsCreate);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [cores, setCores] = useState<Record<string, ProjectCore>>({});
  const [loadingStats, setLoadingStats] = useState(false);

  const activeProjects = useMemo(() => projects.filter((project) => !project.archived_at), [projects]);

  const loadStats = useCallback(async () => {
    if (!workspace || !activeProjects.length) {
      setCores({});
      return;
    }
    setLoadingStats(true);
    try {
      const loaded = await loadAllProjectCores(workspace.slug, activeProjects);
      const next: Record<string, ProjectCore> = {};
      for (const entry of loaded) next[entry.project.id] = entry.core;
      setCores(next);
    } catch {
      /* project cards still render without live counts */
    } finally {
      setLoadingStats(false);
    }
  }, [workspace, activeProjects]);

  useEffect(() => {
    void loadStats();
  }, [loadStats]);

  useEffect(() => {
    if (wantsCreate) setCreateOpen(true);
  }, [wantsCreate]);

  const closeCreate = () => {
    setCreateOpen(false);
    setCreateError(null);
    if (wantsCreate) navigate('/app/projects', { replace: true });
  };

  const statusScoped = useMemo(
    () =>
      projects.filter((project) => {
        if (Boolean(project.archived_at) !== showDeactivated) return false;
        const q = query.trim().toLowerCase();
        if (q && !`${project.name} ${project.identifier}`.toLowerCase().includes(q)) return false;
        return true;
      }),
    [projects, showDeactivated, query],
  );

  const visible = useMemo(
    () =>
      statusScoped.filter((project) => {
        if (filter === 'admin' && project.member_role !== 20) return false;
        if (filter === 'member' && project.member_role === 20) return false;
        return true;
      }),
    [statusScoped, filter],
  );

  if (previewState === 'loading' || (refreshing && !projects.length)) {
    return (
      <div className="page">
        <PageHeader eyebrow={workspace?.name ?? 'Workspace'} title="Projects" subtitle="Plan and track work across every team initiative." />
        <LoadingBlock label="Loading projects…" rows={6} />
      </div>
    );
  }

  if (previewState === 'error') {
    return (
      <div className="page">
        <PageHeader eyebrow={workspace?.name ?? 'Workspace'} title="Projects" subtitle="Plan and track work across every team initiative." />
        <ErrorBlock message="Could not load projects." onRetry={() => { setPreviewState('ready'); void refresh(); }} />
      </div>
    );
  }

  return (
    <div className="page">
      <PageHeader
        eyebrow={workspace?.name ?? 'Portfolio'}
        title="Projects"
        subtitle="Plan and track work across every team initiative."
        actions={
          <>
            <button type="button" className="btn-secondary" onClick={() => navigate('/app/analytics')}>Portfolio analytics</button>
            <button type="button" className="btn-primary" onClick={() => setCreateOpen(true)}>
              <Plus size={14} aria-hidden="true" /> New project
            </button>
          </>
        }
      />

      <div className="toolbar-row">
        <div className="view-tabs" role="tablist" aria-label="Filter projects">
          {(['all', 'admin', 'member'] as RoleFilter[]).map((f) => (
            <button key={f} type="button" className="view-tab" role="tab" aria-selected={filter === f} data-active={filter === f ? 'true' : undefined} onClick={() => setFilter(f)}>
              {f === 'all' ? `All projects · ${statusScoped.length}` : f === 'admin' ? `Admin · ${statusScoped.filter((p) => p.member_role === 20).length}` : `Member · ${statusScoped.filter((p) => p.member_role !== 20).length}`}
            </button>
          ))}
        </div>
        <div className="row" style={{ gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          <label className="search-field">
            <Search size={14} aria-hidden="true" />
            <input aria-label="Search projects" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search projects…" />
          </label>
          <ToggleSwitch
            size="sm"
            layout="inline"
            label="Show only deactivated"
            value={showDeactivated}
            onChange={setShowDeactivated}
          />
        </div>
      </div>

      {previewState === 'empty' || visible.length === 0 ? (
        <EmptyBlock
          compact
          title={
            projects.length === 0
              ? 'No projects yet'
              : statusScoped.length === 0
                ? query.trim()
                  ? 'No matching projects'
                  : showDeactivated
                    ? 'No deactivated projects'
                    : 'No active projects'
                : 'No matching projects'
          }
          description={
            projects.length === 0
              ? 'Create your first project to start planning work with your team.'
              : statusScoped.length === 0 && !query.trim()
                ? showDeactivated
                  ? 'Projects you deactivate appear here. Turn off the filter to see active projects.'
                  : 'All projects are deactivated. Turn on “Show only deactivated” or reactivate one from project settings.'
                : 'Try a different search or filter.'
          }
          actionLabel={
            projects.length === 0
              ? 'Create project'
              : statusScoped.length === 0 && !query.trim()
                ? showDeactivated
                  ? 'Show active projects'
                  : 'Show only deactivated'
                : 'Clear filters'
          }
          onAction={() => {
            if (projects.length === 0) setCreateOpen(true);
            else if (statusScoped.length === 0 && !query.trim()) setShowDeactivated(!showDeactivated);
            else {
              setQuery('');
              setFilter('all');
            }
          }}
        />
      ) : (
        <div className="project-grid">
          {visible.map((project, index) => {
            const core = cores[project.id];
            const deactivated = Boolean(project.archived_at);
            const total = core?.issues.length ?? 0;
            const done = core?.issues.filter((i) => i.state__group === 'completed').length ?? 0;
            const open = core?.issues.filter((i) => i.state__group !== 'completed' && i.state__group !== 'cancelled').length ?? 0;
            const progress = total ? Math.round((done / total) * 100) : 0;
            const role = project.member_role === 20 ? 'admin' : project.member_role === 15 ? 'member' : project.member_role === 5 ? 'guest' : 'no access';
            const settingsHref = `/app/settings/project?project=${project.id}&category=general`;
            return (
              <article
                key={project.id}
                className={`project-card${deactivated ? ' project-card--deactivated' : ''}`}
                data-deactivated={deactivated ? 'true' : undefined}
              >
                <button
                  type="button"
                  className="project-cover"
                  style={{ background: ACCENTS[index % ACCENTS.length] }}
                  onClick={() => navigate(deactivated ? settingsHref : `/app/projects/${project.id}/work-items`)}
                  aria-label={deactivated ? `Open settings for deactivated project ${project.name}` : `Open ${project.name}`}
                >
                  <span className="project-cover-mark" aria-hidden="true">{project.identifier.slice(0, 2)}</span>
                  <span className="project-cover-id mono" aria-hidden="true">{project.identifier}</span>
                </button>
                <div className="project-body">
                  <div className="section-row" style={{ marginBottom: 2 }}>
                    <h2 style={{ margin: 0, fontSize: 15, fontWeight: 650, color: 'var(--color-text-heading)', letterSpacing: '-0.01em' }}>{project.name}</h2>
                    {deactivated ? <span className="label-chip project-deactivated-badge">Deactivated</span> : <StatusBadge status="Published" />}
                  </div>
                  <p className="muted" style={{ margin: 0, lineHeight: 1.5 }}>
                    {project.description || `${project.identifier} project in ${workspace?.name ?? 'your workspace'}.`}
                  </p>
                  <div className="row" style={{ gap: 6 }}>
                    <span className="label-chip">{role}</span>
                    <span className="label-chip"><Globe size={10} aria-hidden="true" /> workspace</span>
                    {project.cycle_view ? <span className="label-chip">Cycles</span> : null}
                    {project.module_view ? <span className="label-chip">Modules</span> : null}
                    {project.page_view ? <span className="label-chip">Pages</span> : null}
                  </div>
                  {deactivated ? (
                    <p className="muted" style={{ margin: 0, lineHeight: 1.5 }}>
                      This project is deactivated. Reactivate it from project settings to resume work.
                    </p>
                  ) : (
                    <div>
                      <div className="section-row" style={{ marginBottom: 5 }}>
                        <span className="muted">{loadingStats && !core ? 'Loading progress…' : 'Progress'}</span>
                        <span className="muted mono">{progress}% · {open} open · {total} total</span>
                      </div>
                      <div className="progress-track"><span className="progress-fill" style={{ width: `${progress}%`, background: 'var(--color-brand-500)' }} /></div>
                    </div>
                  )}
                  <div className="project-foot">
                    <span className="row" style={{ gap: 4 }}>
                      <Users size={13} aria-hidden="true" style={{ color: 'var(--color-text-muted)' }} />
                      <span className="muted">Identifier {project.identifier}</span>
                    </span>
                    <button
                      type="button"
                      className="link-btn"
                      onClick={() => navigate(deactivated ? settingsHref : `/app/projects/${project.id}/work-items`)}
                    >
                      {deactivated ? 'Project settings' : 'Open project'} <ArrowUpRight size={13} aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {createOpen && workspace ? (
        <CreateProjectModal
          workspaceSlug={workspace.slug}
          onClose={closeCreate}
          creating={creating}
          error={createError}
          onCreate={async (input) => {
            setCreating(true);
            setCreateError(null);
            try {
              const created = await createProject(workspace.slug, {
                name: input.name,
                identifier: input.identifier,
                ...(input.description ? { description_html: textToHtml(input.description) } : {}),
                network: 2,
                cycle_view: true,
                module_view: true,
                page_view: true,
                issue_views_view: true,
                inbox_view: true,
              });
              setProjects((prev) => [...prev, created]);
              setCreateOpen(false);
            } catch (err) {
              setCreateError(err instanceof Error ? err.message : 'Could not create project.');
            } finally {
              setCreating(false);
            }
          }}
        />
      ) : null}
    </div>
  );
}

function CreateProjectModal({
  workspaceSlug,
  onClose,
  onCreate,
  creating,
  error,
}: {
  workspaceSlug: string;
  onClose: () => void;
  onCreate: (input: { name: string; identifier: string; description: string; access: 'workspace' | 'private' }) => Promise<void>;
  creating: boolean;
  error: string | null;
}) {
  const [name, setName] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [description, setDescription] = useState('');
  const [access, setAccess] = useState<'workspace' | 'private'>('workspace');
  const [touched, setTouched] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const nameError = touched && !name.trim();
  const idError = touched && !/^[A-Za-z0-9_-]{2,12}$/.test(identifier.trim());

  return (
    <div className="modal-scrim" role="presentation" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal-panel" role="dialog" aria-modal="true" aria-labelledby="create-project-title">
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            setTouched(true);
            if (!name.trim() || !/^[A-Za-z0-9_-]{2,12}$/.test(identifier.trim())) return;
            await onCreate({ name: name.trim(), identifier: identifier.trim().toUpperCase(), description: description.trim(), access });
          }}
        >
          <div className="sheet-head">
            <div style={{ flex: 1 }}>
              <div className="eyebrow" style={{ marginBottom: 2 }}><FolderKanban size={12} aria-hidden="true" /> {workspaceSlug}</div>
              <h2 id="create-project-title" style={{ margin: 0, fontSize: 16, color: 'var(--color-text-heading)' }}>New project</h2>
            </div>
            <button type="button" className="icon-btn" onClick={onClose} aria-label="Close dialog"><X size={16} aria-hidden="true" /></button>
          </div>
          <div className="sheet-body">
            {error ? <div className="notice-bar" role="alert" style={{ borderColor: 'var(--color-error)' }}>{error}</div> : null}
            <div className="form-field">
              <label htmlFor="proj-name">Name <span aria-hidden="true">*</span></label>
              <input id="proj-name" className="field-input" autoFocus value={name} aria-invalid={nameError} onChange={(e) => setName(e.target.value)} placeholder="e.g. Website Redesign" />
              {nameError ? <span className="field-error">A project name is required.</span> : null}
            </div>
            <div className="form-field">
              <label htmlFor="proj-id">Identifier <span aria-hidden="true">*</span></label>
              <input id="proj-id" className="field-input mono" value={identifier} aria-invalid={idError} onChange={(e) => setIdentifier(e.target.value)} placeholder="WEB" maxLength={12} />
              {idError ? <span className="field-error">2–12 letters or numbers, shown on work items (e.g. WEB-123).</span> : <span className="muted">Used as the work item prefix.</span>}
            </div>
            <div className="form-field">
              <label htmlFor="proj-desc">Description</label>
              <textarea id="proj-desc" className="field-input" rows={3} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="What is this project about?" />
            </div>
            <fieldset className="form-field" style={{ border: 0, padding: 0, margin: 0 }}>
              <legend className="form-field" style={{ fontSize: 11, fontWeight: 600, color: 'var(--color-text-muted)', marginBottom: 5 }}>Access</legend>
              <div className="row" style={{ gap: 8 }}>
                <label className="choice-card">
                  <input type="radio" name="access" checked={access === 'workspace'} onChange={() => setAccess('workspace')} />
                  <span><strong><Users size={13} aria-hidden="true" /> Workspace</strong><span className="muted">Everyone in the workspace can see this project.</span></span>
                </label>
                <label className="choice-card">
                  <input type="radio" name="access" checked={access === 'private'} onChange={() => setAccess('private')} />
                  <span><strong><Lock size={13} aria-hidden="true" /> Private</strong><span className="muted">Only invited members can access it.</span></span>
                </label>
              </div>
            </fieldset>
          </div>
          <div className="sheet-foot">
            <span className="muted">You can change these settings later.</span>
            <span className="row">
              <button type="button" className="btn-secondary" onClick={onClose}>Cancel</button>
              <button type="submit" className="btn-primary" disabled={creating}>
                <Plus size={14} aria-hidden="true" /> {creating ? 'Creating…' : 'Create project'}
              </button>
            </span>
          </div>
        </form>
      </div>
    </div>
  );
}
