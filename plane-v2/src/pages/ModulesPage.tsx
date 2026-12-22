import { useCallback, useEffect, useState } from 'react';
import { Boxes, RefreshCw } from 'lucide-react';
import { useApp } from '../app/context';
import { usePlane } from '../app/workspace';
import { getProjectBundle } from '../api/data';
import type { PlaneModule } from '../api/types';
import { AvatarChip, EmptyBlock, ErrorBlock, LoadingBlock, PageHeader, StatusBadge } from '../components/ui';
import { formatDate } from '../app/util';

export function ModulesPage() {
  const { previewState, navigate, setPreviewState } = useApp();
  const { workspace, projects, membersById } = usePlane();
  const [projectId, setProjectId] = useState<string>(projects[0]?.id ?? '');
  const [modules, setModules] = useState<PlaneModule[]>([]);
  const [loading, setLoading] = useState(true);
  const [failure, setFailure] = useState<string | null>(null);

  useEffect(() => {
    if (!projectId && projects[0]) setProjectId(projects[0].id);
  }, [projects, projectId]);

  const load = useCallback(async () => {
    if (!workspace || !projectId) {
      setModules([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setFailure(null);
    try {
      const bundle = await getProjectBundle(workspace.slug, projectId);
      setModules(bundle.modules);
    } catch (err) {
      setFailure(err instanceof Error ? err.message : 'Could not load modules.');
    } finally {
      setLoading(false);
    }
  }, [workspace, projectId]);

  useEffect(() => {
    void load();
  }, [load]);

  const project = projects.find((p) => p.id === projectId) ?? projects[0] ?? null;

  if (previewState === 'loading' || loading) {
    return (
      <div className="page">
        <PageHeader eyebrow={project?.name ?? 'Modules'} title="Modules" subtitle="Group related work into milestones and initiatives." />
        <LoadingBlock label="Loading modules…" rows={4} />
      </div>
    );
  }

  if (previewState === 'error' || failure) {
    return (
      <div className="page">
        <PageHeader eyebrow={project?.name ?? 'Modules'} title="Modules" subtitle="Group related work into milestones and initiatives." />
        <ErrorBlock message={failure ?? 'Could not load modules.'} onRetry={() => { setPreviewState('ready'); void load(); }} />
      </div>
    );
  }

  return (
    <div className="page">
      <PageHeader
        eyebrow={project ? `${project.name} · ${project.identifier}` : (workspace?.name ?? 'Workspace')}
        title="Modules"
        subtitle="Group related work into milestones and initiatives, with live progress from work items."
        actions={
          <>
            {projects.length > 1 ? (
              <select className="state-select" aria-label="Select project" value={projectId} onChange={(e) => setProjectId(e.target.value)}>
                {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            ) : null}
            <button type="button" className="btn-secondary" onClick={() => { void load(); }}>
              <RefreshCw size={14} aria-hidden="true" /> Refresh
            </button>
          </>
        }
      />

      {previewState === 'empty' || modules.length === 0 ? (
        <EmptyBlock
          title="No modules in this project yet"
          description={project ? `${project.name} has no modules. Group related work items into modules in Plane to track milestones here.` : 'Select a project to see its modules.'}
          actionLabel={project ? 'Open work items' : undefined}
          onAction={project ? () => navigate(`/app/projects/${project.id}/work-items`) : undefined}
        />
      ) : (
        <div className="project-grid">
          {modules.map((module) => {
            const total = module.total_issues ?? 0;
            const completed = module.completed_issues ?? 0;
            const progress = total ? Math.round((completed / total) * 100) : 0;
            const lead = module.lead_id ? membersById[module.lead_id] : undefined;
            const leadName = lead ? (lead.member.display_name || `${lead.member.first_name ?? ''} ${lead.member.last_name ?? ''}`.trim() || lead.member.email || '') : null;
            return (
              <article key={module.id} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div className="section-row" style={{ marginBottom: 0 }}>
                  <h2 className="card-title" style={{ fontSize: 15 }}><Boxes size={15} aria-hidden="true" /> {module.name}</h2>
                  <StatusBadge status={module.status ? module.status.replace(/-/g, ' ') : 'Backlog'} />
                </div>
                {module.description ? <p className="muted" style={{ margin: 0, lineHeight: 1.5 }}>{module.description}</p> : null}
                <div className="row" style={{ gap: 6 }}>
                  {module.start_date || module.target_date ? (
                    <span className="label-chip">{formatDate(module.start_date)} – {formatDate(module.target_date)}</span>
                  ) : null}
                  {leadName ? (
                    <span className="row" style={{ gap: 5 }}><AvatarChip name={leadName} /><span className="muted">{leadName}</span></span>
                  ) : null}
                </div>
                <div>
                  <div className="section-row" style={{ marginBottom: 5 }}>
                    <span className="muted">Progress</span>
                    <span className="muted mono">{completed} of {total} · {progress}%</span>
                  </div>
                  <div className="progress-track"><span className="progress-fill" style={{ width: `${progress}%`, background: 'var(--color-brand-500)' }} /></div>
                </div>
                <div className="row" style={{ gap: 6, flexWrap: 'wrap' }}>
                  <span className="label-chip">{module.started_issues ?? 0} in progress</span>
                  <span className="label-chip">{module.backlog_issues ?? 0} backlog</span>
                  {module.cancelled_issues ? <span className="label-chip">{module.cancelled_issues} cancelled</span> : null}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
