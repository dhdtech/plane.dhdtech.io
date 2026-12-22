import { useCallback, useEffect, useState } from 'react';
import { CalendarRange, RefreshCw } from 'lucide-react';
import { useApp } from '../app/context';
import { usePlane } from '../app/workspace';
import { getProjectBundle } from '../api/data';
import type { PlaneCycle, PlaneIssue, PlaneState } from '../api/types';
import { EmptyBlock, ErrorBlock, LoadingBlock, PageHeader, StatusBadge } from '../components/ui';
import { formatDate } from '../app/util';

export function CyclesPage() {
  const { previewState, navigate, setPreviewState } = useApp();
  const { workspace, projects } = usePlane();
  const [projectId, setProjectId] = useState<string>(projects[0]?.id ?? '');
  const [cycles, setCycles] = useState<PlaneCycle[]>([]);
  const [issues, setIssues] = useState<PlaneIssue[]>([]);
  const [states, setStates] = useState<PlaneState[]>([]);
  const [loading, setLoading] = useState(true);
  const [failure, setFailure] = useState<string | null>(null);

  useEffect(() => {
    if (!projectId && projects[0]) setProjectId(projects[0].id);
  }, [projects, projectId]);

  const load = useCallback(async () => {
    if (!workspace || !projectId) {
      setCycles([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setFailure(null);
    try {
      const bundle = await getProjectBundle(workspace.slug, projectId);
      setCycles(bundle.cycles);
      setIssues(bundle.issues);
      setStates(bundle.states);
    } catch (err) {
      setFailure(err instanceof Error ? err.message : 'Could not load cycles.');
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
        <PageHeader eyebrow={project?.name ?? 'Cycles'} title="Cycles" subtitle="Time-boxed sprints for the selected project." />
        <LoadingBlock label="Loading cycles…" rows={4} />
      </div>
    );
  }

  if (previewState === 'error' || failure) {
    return (
      <div className="page">
        <PageHeader eyebrow={project?.name ?? 'Cycles'} title="Cycles" subtitle="Time-boxed sprints for the selected project." />
        <ErrorBlock message={failure ?? 'Could not load cycles.'} onRetry={() => { setPreviewState('ready'); void load(); }} />
      </div>
    );
  }

  return (
    <div className="page">
      <PageHeader
        eyebrow={project ? `${project.name} · ${project.identifier}` : (workspace?.name ?? 'Workspace')}
        title="Cycles"
        subtitle="Time-boxed sprints for the selected project, with live progress from work items."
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

      {previewState === 'empty' || cycles.length === 0 ? (
        <EmptyBlock
          title="No cycles in this project yet"
          description={project ? `${project.name} has no cycles. Create cycles in Plane to plan time-boxed sprints.` : 'Select a project to see its cycles.'}
          actionLabel={project ? 'Open work items' : undefined}
          onAction={project ? () => navigate(`/app/projects/${project.id}/work-items`) : undefined}
        />
      ) : (
        <div className="stack">
          {cycles.map((cycle) => {
            const cycleIssues = issues.filter((i) => i.cycle_id === cycle.id);
            const completed = cycleIssues.filter((i) => i.state__group === 'completed').length;
            const total = cycleIssues.length;
            const progress = total ? Math.round((completed / total) * 100) : 0;
            return (
              <section key={cycle.id} className="card">
                <div className="section-row">
                  <div>
                    <h2 className="card-title" style={{ fontSize: 15 }}><CalendarRange size={15} aria-hidden="true" /> {cycle.name}</h2>
                    <p className="card-sub">
                      {cycle.start_date ? formatDate(cycle.start_date) : 'No start date'} – {cycle.end_date ? formatDate(cycle.end_date) : 'No end date'}
                    </p>
                  </div>
                  <StatusBadge status={cycle.status || (progress === 100 && total > 0 ? 'Completed' : cycle.start_date && new Date(cycle.start_date) <= new Date() ? 'Active' : 'Upcoming')} />
                </div>
                {cycle.description ? <p className="muted" style={{ margin: '0 0 10px' }}>{cycle.description}</p> : null}
                <div className="section-row" style={{ marginBottom: 5 }}>
                  <span className="muted">Progress</span>
                  <span className="muted mono">{completed} of {total} completed · {progress}%</span>
                </div>
                <div className="progress-track"><span className="progress-fill" style={{ width: `${progress}%`, background: 'var(--color-brand-500)' }} /></div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
