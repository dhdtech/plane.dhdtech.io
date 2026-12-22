import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Bell,
  CalendarClock,
  CheckCircle2,
  CircleDot,
  Clock,
  FolderKanban,
  ListTodo,
  Plus,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { WorkItemCharts } from '@ds/work-item-charts/WorkItemCharts';
import { useApp } from '../app/context';
import { formatRelative, isOverdue, issueKey, priorityLabel, statusLabel } from '../app/util';
import { usePlane } from '../app/workspace';
import { loadAllProjectCores, type ProjectCore } from '../api/data';
import type { PlaneIssue, PlaneProject, PlaneState } from '../api/types';
import {
  AvatarChip,
  EmptyBlock,
  ErrorBlock,
  KpiCard,
  LoadingBlock,
  PageHeader,
  PriorityBadge,
  SectionCard,
  StatusBadge,
} from '../components/ui';

interface LoadedProject {
  project: PlaneProject;
  core: ProjectCore;
}

const PROJECT_COLORS = [
  'var(--color-brand-500)',
  'var(--color-chart-series-2)',
  'var(--color-chart-series-3)',
  'var(--color-chart-series-4)',
  'var(--color-chart-series-5)',
];

export function HomePage() {
  const { previewState, navigate, setPreviewState } = useApp();
  const { user, workspace, projects, membersById } = usePlane();
  const [data, setData] = useState<LoadedProject[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [failure, setFailure] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!workspace || !projects.length) {
      setData([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setFailure(null);
    try {
      const loaded = await loadAllProjectCores(workspace.slug, projects);
      setData(loaded);
    } catch (err) {
      setFailure(err instanceof Error ? err.message : 'Could not load workspace overview.');
    } finally {
      setLoading(false);
    }
  }, [workspace, projects]);

  useEffect(() => {
    void load();
  }, [load]);

  const allEntries = useMemo(() => {
    if (!data) return [] as Array<{ project: PlaneProject; issue: PlaneIssue; state?: PlaneState }>;
    const rows: Array<{ project: PlaneProject; issue: PlaneIssue; state?: PlaneState }> = [];
    for (const entry of data) {
      const stateMap = new Map(entry.core.states.map((s) => [s.id, s]));
      for (const issue of entry.core.issues) rows.push({ project: entry.project, issue, state: stateMap.get(issue.state_id) });
    }
    return rows;
  }, [data]);

  const stats = useMemo(() => {
    const open = allEntries.filter(({ issue }) => issue.state__group !== 'completed' && issue.state__group !== 'cancelled');
    const inProgress = allEntries.filter(({ issue }) => issue.state__group === 'started');
    const completed = allEntries.filter(({ issue }) => issue.state__group === 'completed');
    const overdue = allEntries.filter(({ issue }) => isOverdue(issue));
    return { total: allEntries.length, open: open.length, inProgress: inProgress.length, completed: completed.length, overdue: overdue.length };
  }, [allEntries]);

  const myWork = useMemo(() => {
    if (!user) return [];
    return allEntries
      .filter(({ issue }) => (issue.assignee_ids ?? []).includes(user.id))
      .sort((a, b) => new Date(b.issue.updated_at).getTime() - new Date(a.issue.updated_at).getTime())
      .slice(0, 6);
  }, [allEntries, user]);

  const recent = useMemo(
    () => [...allEntries].sort((a, b) => new Date(b.issue.updated_at).getTime() - new Date(a.issue.updated_at).getTime()).slice(0, 6),
    [allEntries],
  );

  const chartData = useMemo(() => {
    const buckets = new Map<string, { date: string; created: number; resolved: number }>();
    for (const { issue } of allEntries) {
      const created = new Date(issue.created_at);
      if (!Number.isNaN(created.getTime())) {
        const key = `${created.getFullYear()}-${String(created.getMonth() + 1).padStart(2, '0')}-01`;
        const bucket = buckets.get(key) ?? { date: key, created: 0, resolved: 0 };
        bucket.created += 1;
        buckets.set(key, bucket);
      }
      if (issue.completed_at) {
        const done = new Date(issue.completed_at);
        if (!Number.isNaN(done.getTime())) {
          const key = `${done.getFullYear()}-${String(done.getMonth() + 1).padStart(2, '0')}-01`;
          const bucket = buckets.get(key) ?? { date: key, created: 0, resolved: 0 };
          bucket.resolved += 1;
          buckets.set(key, bucket);
        }
      }
    }
    return Array.from(buckets.values())
      .sort((a, b) => a.date.localeCompare(b.date))
      .map((bucket, index) => ({
        ...bucket,
        priority: index % 2 === 0 ? 'medium' : 'high',
        state: 'started',
      }));
  }, [allEntries]);

  const projectSummaries = useMemo(() => {
    const source = data ?? [];
    return source.map(({ project, core }, index) => {
      const total = core.issues.length;
      const done = core.issues.filter((i) => i.state__group === 'completed').length;
      const open = core.issues.filter((i) => i.state__group !== 'completed' && i.state__group !== 'cancelled').length;
      return {
        project,
        total,
        done,
        open,
        progress: total ? Math.round((done / total) * 100) : 0,
        color: PROJECT_COLORS[index % PROJECT_COLORS.length],
      };
    });
  }, [data]);

  const firstName = user?.first_name || user?.display_name || 'there';
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  const todayLabel = new Intl.DateTimeFormat(undefined, { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date());

  if (previewState === 'loading' || (loading && !data)) {
    return (
      <div className="page">
        <PageHeader eyebrow={workspace?.name ?? 'Workspace'} title={`${greeting}, ${firstName}`} subtitle="Loading your workspace overview…" />
        <div className="grid-4">
          <LoadingBlock rows={2} />
          <LoadingBlock rows={2} />
          <LoadingBlock rows={2} />
          <LoadingBlock rows={2} />
        </div>
        <div className="grid-2">
          <LoadingBlock rows={6} />
          <LoadingBlock rows={6} />
        </div>
      </div>
    );
  }

  if (previewState === 'error' || failure) {
    return (
      <div className="page">
        <PageHeader eyebrow={workspace?.name ?? 'Workspace'} title={`${greeting}, ${firstName}`} subtitle="Here is what is moving across your workspace today." />
        <ErrorBlock message={failure ?? 'The workspace overview could not be loaded.'} onRetry={() => { setPreviewState('ready'); void load(); }} />
      </div>
    );
  }

  const noData = previewState === 'empty' || (!projects.length && !loading);
  if (noData) {
    return (
      <div className="page">
        <PageHeader eyebrow={workspace?.name ?? 'Workspace'} title={`${greeting}, ${firstName}`} subtitle="Here is what is moving across your workspace today." />
        <EmptyBlock
          title="Your workspace is ready for its first project"
          description="Create a project and work items to see activity, progress and charts here."
          actionLabel="Create a project"
          onAction={() => navigate('/app/projects')}
        />
      </div>
    );
  }

  return (
    <div className="page">
      <PageHeader
        eyebrow={`${workspace?.name ?? 'Workspace'} · ${todayLabel}`}
        title={`${greeting}, ${firstName}`}
        subtitle="Here is what is moving across your workspace today."
        actions={
          <>
            <button type="button" className="btn-secondary" onClick={() => navigate('/app/analytics')}>
              <TrendingUp size={14} aria-hidden="true" /> View analytics
            </button>
            <button
              type="button"
              className="btn-primary"
              onClick={() => navigate(projects[0] ? `/app/projects/${projects[0].id}/work-items` : '/app/projects')}
            >
              <Plus size={14} aria-hidden="true" /> New work item
            </button>
          </>
        }
      />

      <div className="grid-4">
        <KpiCard label="Open work items" value={String(stats.open)} delta={`${stats.total} total across ${projects.length} project${projects.length === 1 ? '' : 's'}`} icon={<ListTodo size={15} aria-hidden="true" />} />
        <KpiCard label="In progress" value={String(stats.inProgress)} delta={`${stats.inProgress ? 'Active right now' : 'Nothing started yet'}`} icon={<CircleDot size={15} aria-hidden="true" />} />
        <KpiCard label="Completed" value={String(stats.completed)} delta={`${stats.total ? Math.round((stats.completed / stats.total) * 100) : 0}% of all work items`} icon={<CheckCircle2 size={15} aria-hidden="true" />} />
        <KpiCard label="Overdue" value={String(stats.overdue)} delta={stats.overdue ? 'Past target date' : 'Nothing overdue'} icon={<Clock size={15} aria-hidden="true" />} />
      </div>

      <div className="grid-2">
        <section className="card" style={{ padding: 14 }}>
          <div className="section-row" style={{ marginBottom: 4 }}>
            <div>
              <h2 className="card-title">Delivery velocity</h2>
              <p className="card-sub">Work items created and completed across the workspace</p>
            </div>
            <button type="button" className="link-btn" onClick={() => navigate('/app/analytics')}>
              Details <ArrowUpRight size={13} aria-hidden="true" />
            </button>
          </div>
          {chartData.length ? (
            <WorkItemCharts
              data={chartData}
              title="Created vs resolved"
              xAxis="date"
              yAxis="created"
              groupBy="priority"
              dateGrouping="month"
              model="basic"
              view="created-resolved"
              seriesKeys={null}
              summary="Per month"
              loading={false}
              error={null}
              partial={false}
            />
          ) : (
            <EmptyBlock compact title="No work item history yet" description="Charts appear once work items are created and completed." />
          )}
        </section>

        <SectionCard
          title="My work"
          subtitle="Work items assigned to you"
          action={
            projects[0] ? (
              <button type="button" className="link-btn" onClick={() => navigate(`/app/projects/${projects[0].id}/work-items`)}>
                All items
              </button>
            ) : null
          }
        >
          {myWork.length === 0 ? (
            <EmptyBlock compact title="Nothing assigned to you yet" description="When a teammate assigns you a work item, it appears here." />
          ) : (
            <div className="stack" style={{ gap: 2 }}>
              {myWork.map(({ project, issue, state }) => (
                <button
                  key={issue.id}
                  type="button"
                  className="list-row work-row"
                  onClick={() => navigate(`/app/projects/${project.id}/issues/${issueKey(project, issue)}`)}
                >
                  <span className="mono muted" style={{ fontSize: 11, width: 70, flex: 'none' }}>{issueKey(project, issue)}</span>
                  <span className="row-main">
                    <span className="row-title">{issue.name}</span>
                    <span className="row-meta">{project.name} · {issue.target_date ? `Due ${issue.target_date}` : formatRelative(issue.updated_at)}</span>
                  </span>
                  <PriorityBadge priority={priorityLabel(issue.priority)} />
                  <StatusBadge status={statusLabel(state)} />
                </button>
              ))}
            </div>
          )}
        </SectionCard>
      </div>

      <div className="grid-2">
        <SectionCard
          title="Active projects"
          subtitle="Progress across every project you can access"
          action={
            <button type="button" className="link-btn" onClick={() => navigate('/app/projects')}>
              All projects
            </button>
          }
        >
          {projectSummaries.length === 0 ? (
            <EmptyBlock compact title="No projects yet" description="Create a project to start tracking work." />
          ) : (
            <div className="project-list">
              {projectSummaries.map(({ project, progress, open, total, color }) => (
                <button
                  type="button"
                  key={project.id}
                  className="project-row work-row"
                  onClick={() => navigate(`/app/projects/${project.id}/work-items`)}
                  style={{ textAlign: 'left', background: 'transparent', border: 0 }}
                >
                  <span className="project-mark" style={{ background: color }} aria-hidden="true">{project.identifier.slice(0, 2)}</span>
                  <span className="row-main">
                    <span className="section-row" style={{ marginBottom: 6 }}>
                      <span className="row-title">{project.name}</span>
                      <span className="muted">{progress}%</span>
                    </span>
                    <span className="progress-track" aria-hidden="true">
                      <span className="progress-fill" style={{ width: `${progress}%`, background: color }} />
                    </span>
                    <span className="row-meta" style={{ marginTop: 6 }}>{open} open · {total} total · {project.identifier}</span>
                  </span>
                </button>
              ))}
            </div>
          )}
        </SectionCard>

        <div className="stack">
          <SectionCard title="Recent activity" subtitle="Latest work item updates across your workspace">
            {recent.length === 0 ? (
              <EmptyBlock compact title="No recent activity" description="Updates to work items will show up here." />
            ) : (
              <div className="stack" style={{ gap: 0 }}>
                {recent.map(({ project, issue, state }) => {
                  const assignee = (issue.assignee_ids ?? [])[0];
                  const member = assignee ? membersById[assignee] : undefined;
                  const actorName = member ? (member.member.display_name || `${member.member.first_name ?? ''} ${member.member.last_name ?? ''}`.trim()) : 'Someone';
                  return (
                    <button
                      key={issue.id}
                      type="button"
                      className="feed-row work-row"
                      style={{ background: 'transparent', border: '0', borderBottom: '1px solid color-mix(in srgb, var(--color-border-default) 45%, transparent)', textAlign: 'left', width: '100%' }}
                      onClick={() => navigate(`/app/projects/${project.id}/issues/${issueKey(project, issue)}`)}
                    >
                      <AvatarChip name={actorName} />
                      <span className="row-main">
                        <span className="feed-text">
                          <strong>{issueKey(project, issue)}</strong> {issue.name}
                        </span>
                        <span className="row-meta">{project.name} · {statusLabel(state)} · {formatRelative(issue.updated_at)}</span>
                      </span>
                      <StatusBadge status={statusLabel(state)} />
                    </button>
                  );
                })}
              </div>
            )}
          </SectionCard>

          <SectionCard title="Quick actions">
            <div className="quick-grid">
              <button type="button" className="quick-link" onClick={() => navigate(projects[0] ? `/app/projects/${projects[0].id}/work-items` : '/app/projects')}>
                <Plus size={14} aria-hidden="true" /> <span>Open work items</span>
              </button>
              <button type="button" className="quick-link" onClick={() => navigate('/app/inbox')}>
                <Bell size={14} aria-hidden="true" /> <span>My inbox</span>
              </button>
              <button type="button" className="quick-link" onClick={() => navigate('/app/cycles')}>
                <CalendarClock size={14} aria-hidden="true" /> <span>Cycles</span>
              </button>
              <button type="button" className="quick-link" onClick={() => navigate('/app/analytics')}>
                <TrendingUp size={14} aria-hidden="true" /> <span>Analytics</span>
              </button>
            </div>
          </SectionCard>
        </div>
      </div>

      <SectionCard title="Workspace pulse" subtitle="Live highlights from your projects">
        <div className="grid-3">
          <div className="pulse-tile">
            <span className="stat-icon" aria-hidden="true"><Sparkles size={15} aria-hidden="true" /></span>
            <div>
              <strong>{stats.completed} completed out of {stats.total} work items</strong>
              <p className="muted">{stats.inProgress} currently in progress across {projects.length} project{projects.length === 1 ? '' : 's'}.</p>
            </div>
          </div>
          <div className="pulse-tile">
            <span className="stat-icon" aria-hidden="true"><FolderKanban size={15} aria-hidden="true" /></span>
            <div>
              <strong>{projects.length} active project{projects.length === 1 ? '' : 's'}</strong>
              <p className="muted">{projectSummaries.length ? `${projectSummaries.reduce((n, p) => n + p.open, 0)} open work items in total.` : 'Create a project to get started.'}</p>
            </div>
          </div>
          <div className="pulse-tile">
            <span className="stat-icon" aria-hidden="true"><Bell size={15} aria-hidden="true" /></span>
            <div>
              <strong>{stats.overdue ? `${stats.overdue} overdue work item${stats.overdue === 1 ? '' : 's'}` : 'No overdue work items'}</strong>
              <p className="muted">Keep target dates current so the team stays ahead of delivery.</p>
            </div>
          </div>
        </div>
      </SectionCard>
    </div>
  );
}
