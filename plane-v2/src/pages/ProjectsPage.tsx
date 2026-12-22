import { useEffect, useState } from 'react';
import { ArrowUpRight, FolderKanban, Globe, Lock, Plus, Search, Users, X } from 'lucide-react';
import { useApp } from '../app/context';
import { AvatarChip, EmptyBlock, ErrorBlock, LoadingBlock, PageHeader, StatusBadge } from '../components/ui';

interface ProjectItem {
  id: string;
  name: string;
  identifier: string;
  description: string;
  status: 'published' | 'draft';
  access: 'workspace' | 'private';
  network: string;
  role: string;
  members: string[];
  open: number;
  progress: number;
  accent: string;
}

const PROJECTS: ProjectItem[] = [
  {
    id: 'p1', name: 'Website Redesign', identifier: 'WEB', description: 'Customer-facing marketing site and public space refresh.',
    status: 'published', access: 'workspace', network: 'GitHub', role: 'admin', members: ['Ada Lovelace', 'Rui Pinto', 'Inês Costa'],
    open: 24, progress: 68, accent: 'linear-gradient(135deg, #6366f1 0%, #4f46e5 55%, #3730a3 100%)',
  },
  {
    id: 'p2', name: 'Mobile App', identifier: 'MOB', description: 'iOS and Android companion app with offline issue tracking.',
    status: 'published', access: 'workspace', network: 'GitHub', role: 'member', members: ['Rui Pinto', 'Dana Alves'],
    open: 18, progress: 42, accent: 'linear-gradient(135deg, #0ea5e9 0%, #2563eb 60%, #1e3a8a 100%)',
  },
  {
    id: 'p3', name: 'Billing Revamp', identifier: 'BILL', description: 'Billing migration, invoicing and subscription management.',
    status: 'published', access: 'private', network: 'Linear', role: 'member', members: ['Inês Costa', 'Dana Alves'],
    open: 9, progress: 86, accent: 'linear-gradient(135deg, #10b981 0%, #059669 60%, #064e3b 100%)',
  },
  {
    id: 'p4', name: 'Q4 Roadmap', identifier: 'Q4', description: 'Planning, themes and quarterly outcome tracking.',
    status: 'draft', access: 'private', network: 'None', role: 'admin', members: ['Dana Alves', 'Ada Lovelace'],
    open: 31, progress: 21, accent: 'linear-gradient(135deg, #f59e0b 0%, #ea580c 60%, #7c2d12 100%)',
  },
];

const FILTERS = ['all', 'published', 'draft'] as const;

export function ProjectsPage() {
  const { previewState, navigate, setPreviewState } = useApp();
  const [projects, setProjects] = useState<ProjectItem[]>(PROJECTS);
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>('all');
  const [query, setQuery] = useState('');
  const [createOpen, setCreateOpen] = useState(false);

  const visible = projects.filter((p) => {
    if (filter !== 'all' && p.status !== filter) return false;
    const q = query.trim().toLowerCase();
    if (q && !`${p.name} ${p.identifier} ${p.description}`.toLowerCase().includes(q)) return false;
    return true;
  });

  if (previewState === 'loading') {
    return (
      <div className="page">
        <PageHeader eyebrow="Portfolio" title="Projects" subtitle="Plan and track work across every team initiative." />
        <LoadingBlock label="Loading projects…" rows={6} />
      </div>
    );
  }

  if (previewState === 'error') {
    return (
      <div className="page">
        <PageHeader eyebrow="Portfolio" title="Projects" subtitle="Plan and track work across every team initiative." />
        <ErrorBlock message="Could not load projects." onRetry={() => setPreviewState('ready')} />
      </div>
    );
  }

  return (
    <div className="page">
      <PageHeader
        eyebrow="Portfolio"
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
          {FILTERS.map((f) => (
            <button key={f} type="button" className="view-tab" role="tab" aria-selected={filter === f} data-active={filter === f ? 'true' : undefined} onClick={() => setFilter(f)}>
              {f === 'all' ? `All projects · ${projects.length}` : f === 'published' ? 'Published' : `Drafts · ${projects.filter((p) => p.status === 'draft').length}`}
            </button>
          ))}
        </div>
        <label className="search-field">
          <Search size={14} aria-hidden="true" />
          <input aria-label="Search projects" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search projects…" />
        </label>
      </div>

      {previewState === 'empty' || visible.length === 0 ? (
        <EmptyBlock
          compact
          title={projects.length === 0 ? 'No projects yet' : 'No matching projects'}
          description={projects.length === 0 ? 'Create your first project to start planning work with your team.' : 'Try a different search or filter.'}
          actionLabel={projects.length === 0 ? 'Create project' : 'Clear filters'}
          onAction={() => {
            if (projects.length === 0) setCreateOpen(true);
            else { setQuery(''); setFilter('all'); }
          }}
        />
      ) : (
        <div className="project-grid">
          {visible.map((p) => (
            <article key={p.id} className="project-card">
              <button
                type="button"
                className="project-cover"
                style={{ background: p.accent }}
                onClick={() => navigate('/app/projects/website-redesign/work-items')}
                aria-label={`Open ${p.name}`}
              >
                <span className="project-cover-mark" aria-hidden="true">{p.identifier.slice(0, 2)}</span>
                <span className="project-cover-id mono" aria-hidden="true">{p.identifier}</span>
              </button>
              <div className="project-body">
                <div className="section-row" style={{ marginBottom: 2 }}>
                  <h2 style={{ margin: 0, fontSize: 15, fontWeight: 650, color: 'var(--color-text-heading)', letterSpacing: '-0.01em' }}>{p.name}</h2>
                  <StatusBadge status={p.status} />
                </div>
                <p className="muted" style={{ margin: 0, lineHeight: 1.5 }}>{p.description}</p>
                <div className="row" style={{ gap: 6 }}>
                  <span className="label-chip">{p.role}</span>
                  <span className="label-chip"><Globe size={10} aria-hidden="true" /> {p.access}</span>
                  <span className="label-chip">{p.network}</span>
                </div>
                <div>
                  <div className="section-row" style={{ marginBottom: 5 }}>
                    <span className="muted">Progress</span>
                    <span className="muted mono">{p.progress}% · {p.open} open</span>
                  </div>
                  <div className="progress-track"><span className="progress-fill" style={{ width: `${p.progress}%`, background: 'var(--color-brand-500)' }} /></div>
                </div>
                <div className="project-foot">
                  <span className="row" style={{ gap: 4 }}>
                    {p.members.slice(0, 3).map((m) => <AvatarChip key={m} name={m} />)}
                    <span className="muted" style={{ marginLeft: 4 }}>{p.members.length} members</span>
                  </span>
                  <button type="button" className="link-btn" onClick={() => navigate('/app/projects/website-redesign/work-items')}>
                    Open project <ArrowUpRight size={13} aria-hidden="true" />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {createOpen ? (
        <CreateProjectModal
          onClose={() => setCreateOpen(false)}
          onCreate={(input) => {
            const id = `p${projects.length + 1}`;
            setProjects((prev) => [
              {
                id,
                name: input.name,
                identifier: input.identifier.toUpperCase().slice(0, 6),
                description: input.description || 'No description yet.',
                status: 'draft',
                access: input.access,
                network: 'None',
                role: 'admin',
                members: ['Ada Lovelace'],
                open: 0,
                progress: 0,
                accent: 'linear-gradient(135deg, #8b5cf6 0%, #6366f1 60%, #312e81 100%)',
              },
              ...prev,
            ]);
            setCreateOpen(false);
          }}
        />
      ) : null}
    </div>
  );
}

function CreateProjectModal({ onClose, onCreate }: { onClose: () => void; onCreate: (input: { name: string; identifier: string; description: string; access: 'workspace' | 'private' }) => void }) {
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
  const idError = touched && !/^[A-Za-z0-9]{2,6}$/.test(identifier.trim());

  return (
    <div className="modal-scrim" role="presentation" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal-panel" role="dialog" aria-modal="true" aria-labelledby="create-project-title">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setTouched(true);
            if (!name.trim() || !/^[A-Za-z0-9]{2,6}$/.test(identifier.trim())) return;
            onCreate({ name: name.trim(), identifier: identifier.trim(), description: description.trim(), access });
          }}
        >
          <div className="sheet-head">
            <div style={{ flex: 1 }}>
              <div className="eyebrow" style={{ marginBottom: 2 }}><FolderKanban size={12} aria-hidden="true" /> Portfolio</div>
              <h2 id="create-project-title" style={{ margin: 0, fontSize: 16, color: 'var(--color-text-heading)' }}>New project</h2>
            </div>
            <button type="button" className="icon-btn" onClick={onClose} aria-label="Close dialog"><X size={16} aria-hidden="true" /></button>
          </div>
          <div className="sheet-body">
            <div className="form-field">
              <label htmlFor="proj-name">Name <span aria-hidden="true">*</span></label>
              <input id="proj-name" className="field-input" autoFocus value={name} aria-invalid={nameError} onChange={(e) => setName(e.target.value)} placeholder="e.g. Website Redesign" />
              {nameError ? <span className="field-error">A project name is required.</span> : null}
            </div>
            <div className="form-field">
              <label htmlFor="proj-id">Identifier <span aria-hidden="true">*</span></label>
              <input id="proj-id" className="field-input mono" value={identifier} aria-invalid={idError} onChange={(e) => setIdentifier(e.target.value)} placeholder="WEB" maxLength={6} />
              {idError ? <span className="field-error">2–6 letters or numbers, shown on work items (e.g. WEB-124).</span> : <span className="muted">Used as the work item prefix.</span>}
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
                  <span><strong><Users size={13} aria-hidden="true" /> Workspace</strong><span className="muted">Everyone in Acme Studio can see this project.</span></span>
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
              <button type="submit" className="btn-primary"><Plus size={14} aria-hidden="true" /> Create project</button>
            </span>
          </div>
        </form>
      </div>
    </div>
  );
}
