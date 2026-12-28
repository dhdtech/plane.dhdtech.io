import { useCallback, useEffect, useMemo, useState } from 'react';
import { BarChart3, Download, Layers, PieChart, Table2 } from 'lucide-react';
import { AnalyticsTable } from '@ds/analytics-table/AnalyticsTable';
import { ProjectInsights } from '@ds/project-insights/ProjectInsights';
import { WorkItemCharts } from '@ds/work-item-charts/WorkItemCharts';
import { useApp } from '../app/context';
import { priorityLabel } from '../app/util';
import { usePlane } from '../app/workspace';
import { loadAllProjectCores, type ProjectCore } from '../api/data';
import type { PlaneIssue, PlaneProject, PlaneState } from '../api/types';
import { TicketTypeIcon } from '../components/TicketTypeIcon';
import { EmptyBlock, ErrorBlock, LoadingBlock, PageHeader } from '../components/ui';

const TABS = [
  { id: 'overview', label: 'Overview', icon: <BarChart3 size={13} aria-hidden="true" /> },
  { id: 'work-items', label: 'Work items', icon: <Layers size={13} aria-hidden="true" /> },
  { id: 'insights', label: 'Project insights', icon: <PieChart size={13} aria-hidden="true" /> },
  { id: 'table', label: 'Breakdown', icon: <Table2 size={13} aria-hidden="true" /> },
] as const;

interface Row {
  project: PlaneProject;
  issue: PlaneIssue;
  state?: PlaneState;
}

export function AnalyticsPage() {
  const { previewState, setPreviewState } = useApp();
  const { workspace, projects, ticketTypesById } = usePlane();
  const [tab, setTab] = useState<(typeof TABS)[number]['id']>('overview');
  const [loaded, setLoaded] = useState<Array<{ project: PlaneProject; core: ProjectCore }> | null>(null);
  const [loading, setLoading] = useState(true);
  const [failure, setFailure] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!workspace || !projects.length) {
      setLoaded([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setFailure(null);
    try {
      setLoaded(await loadAllProjectCores(workspace.slug, projects));
    } catch (err) {
      setFailure(err instanceof Error ? err.message : 'Could not load analytics.');
    } finally {
      setLoading(false);
    }
  }, [workspace, projects]);

  useEffect(() => {
    void load();
  }, [load]);

  const rows = useMemo<Row[]>(() => {
    if (!loaded) return [];
    const out: Row[] = [];
    for (const entry of loaded) {
      const stateMap = new Map(entry.core.states.map((s) => [s.id, s]));
      for (const issue of entry.core.issues) out.push({ project: entry.project, issue, state: stateMap.get(issue.state_id) });
    }
    return out;
  }, [loaded]);

  const chartData = useMemo(() => {
    const buckets = new Map<string, { date: string; created: number; resolved: number; priority: string; state: string }>();
    for (const { issue } of rows) {
      const created = new Date(issue.created_at);
      if (!Number.isNaN(created.getTime())) {
        const key = `${created.getFullYear()}-${String(created.getMonth() + 1).padStart(2, '0')}-01`;
        const bucket = buckets.get(key) ?? { date: key, created: 0, resolved: 0, priority: 'medium', state: 'started' };
        bucket.created += 1;
        buckets.set(key, bucket);
      }
      if (issue.completed_at) {
        const done = new Date(issue.completed_at);
        if (!Number.isNaN(done.getTime())) {
          const key = `${done.getFullYear()}-${String(done.getMonth() + 1).padStart(2, '0')}-01`;
          const bucket = buckets.get(key) ?? { date: key, created: 0, resolved: 0, priority: 'medium', state: 'started' };
          bucket.resolved += 1;
          buckets.set(key, bucket);
        }
      }
    }
    return Array.from(buckets.values()).sort((a, b) => a.date.localeCompare(b.date));
  }, [rows]);

  const stateCounts = useMemo(() => {
    const counts = new Map<string, { name: string; count: number; color: string }>();
    const order: string[] = [];
    for (const entry of loaded ?? []) {
      for (const state of entry.core.states) {
        if (!counts.has(state.name)) {
          counts.set(state.name, { name: state.name, count: 0, color: state.color || 'var(--color-brand-500)' });
          order.push(state.name);
        }
      }
    }
    for (const { issue, state } of rows) {
      const name = state?.name ?? 'Backlog';
      const item = counts.get(name) ?? { name, count: 0, color: state?.color || 'var(--color-brand-500)' };
      if (!counts.has(name)) order.push(name);
      item.count += 1;
      counts.set(name, item);
    }
    return order.map((name) => counts.get(name)!);
  }, [loaded, rows]);

  const projectInsights = useMemo(() => {
    if (!loaded) return [];
    return loaded.map(({ project, core }) => {
      const total = core.issues.length;
      const done = core.issues.filter((i) => i.state__group === 'completed').length;
      return {
        projectId: project.id,
        label: project.name,
        value: total ? Math.round((done / total) * 100) : 0,
        max: 100,
      };
    });
  }, [loaded]);

  const insightProjects = useMemo(
    () =>
      (loaded ?? []).map(({ project, core }) => {
        const latest = core.issues.reduce<string | null>((acc, issue) => (!acc || issue.updated_at > acc ? issue.updated_at : acc), null);
        return { id: project.id, name: project.name, avatarSrc: null, lastActivity: latest ?? project.updated_at ?? new Date().toISOString() };
      }),
    [loaded],
  );

  const tableRows = useMemo(
    () =>
      rows.slice(0, 100).map(({ project, issue, state }) => ({
        id: issue.id,
        typeId: issue.type_id ?? null,
        name: `${project.identifier}-${issue.sequence_id} ${issue.name}`,
        state: state?.name ?? 'Backlog',
        priority: priorityLabel(issue.priority),
        estimate: issue.estimate_point ? String(issue.estimate_point) : '—',
      })),
    [rows],
  );

  const exportCsv = () => {
    const header = ['ID', 'Title', 'Project', 'State', 'Priority'];
    const lines = rows.map(({ project, issue, state }) => [
      `${project.identifier}-${issue.sequence_id}`,
      issue.name,
      project.name,
      state?.name ?? 'Backlog',
      priorityLabel(issue.priority),
    ].map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','));
    const blob = new Blob([[header.join(','), ...lines].join('\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${workspace?.slug ?? 'workspace'}-work-items.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (previewState === 'loading' || loading) {
    return (
      <div className="page">
        <PageHeader eyebrow={workspace?.name ?? 'Analytics'} title="Analytics" subtitle="Delivery metrics across projects and work items." />
        <LoadingBlock label="Loading analytics…" rows={6} />
      </div>
    );
  }

  if (previewState === 'error' || failure) {
    return (
      <div className="page">
        <PageHeader eyebrow={workspace?.name ?? 'Analytics'} title="Analytics" subtitle="Delivery metrics across projects and work items." />
        <ErrorBlock message={failure ?? 'Could not load analytics.'} onRetry={() => { setPreviewState('ready'); void load(); }} />
      </div>
    );
  }

  if (previewState === 'empty' || rows.length === 0) {
    return (
      <div className="page">
        <PageHeader eyebrow={workspace?.name ?? 'Analytics'} title="Analytics" subtitle="Delivery metrics across projects and work items." />
        <EmptyBlock title="No work item data yet" description="Analytics appear once projects have work items with activity." />
      </div>
    );
  }

  const chartBase = {
    data: chartData,
    xAxis: 'date',
    yAxis: 'created',
    groupBy: 'priority',
    dateGrouping: 'month',
    model: 'basic',
    view: 'created-resolved',
    seriesKeys: null,
    loading: false,
    error: null,
    partial: false,
  };

  const completed = rows.filter((r) => r.issue.state__group === 'completed').length;
  const started = rows.filter((r) => r.issue.state__group === 'started').length;
  const open = rows.length - completed;

  return (
    <div className="page">
      <PageHeader
        eyebrow={workspace?.name ?? 'Analytics'}
        title="Analytics"
        subtitle="Delivery metrics across projects and work items — live from your workspace."
        actions={
          <button type="button" className="btn-secondary" onClick={exportCsv}>
            <Download size={14} aria-hidden="true" /> Export CSV
          </button>
        }
      />

      <div className="view-tabs" role="tablist" aria-label="Analytics views">
        {TABS.map((t) => (
          <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} className="view-tab" data-active={tab === t.id ? 'true' : undefined} onClick={() => setTab(t.id)}>
            {t.icon} {t.label}
          </button>
        ))}
      </div>

      {tab === 'overview' ? (
        <>
          <div className="grid-2">
            <section className="card" style={{ padding: 14 }}>
              <WorkItemCharts
                {...(chartBase as any)}
                title="Created vs resolved"
                summary="Work items per month across all projects"
              />
            </section>
            <section className="card stack">
              <div>
                <h2 className="card-title">Work item distribution</h2>
                <p className="card-sub">Live counts by state across {projects.length} project{projects.length === 1 ? '' : 's'}</p>
              </div>
              <div className="stack">
                {stateCounts.map((state) => (
                  <div key={state.name}>
                    <div className="section-row" style={{ marginBottom: 6 }}>
                      <span style={{ fontSize: 12, color: 'var(--color-text-body)' }}>{state.name}</span>
                      <span className="muted mono">{state.count} / {rows.length}</span>
                    </div>
                    <div className="progress-track">
                      <span className="progress-fill" style={{ width: `${(state.count / rows.length) * 100}%`, background: state.color }} />
                    </div>
                  </div>
                ))}
              </div>
              <div className="divider" style={{ margin: '10px 0 4px' }} />
              <div className="grid-3">
                <div><span className="muted">Total items</span><br /><strong className="stat-value" style={{ fontSize: 22 }}>{rows.length}</strong></div>
                <div><span className="muted">Completed</span><br /><strong className="stat-value" style={{ fontSize: 22 }}>{completed}</strong></div>
                <div><span className="muted">Open</span><br /><strong className="stat-value" style={{ fontSize: 22 }}>{open}</strong></div>
              </div>
            </section>
          </div>
          <ProjectInsights
            {...({
              title: 'Project insights',
              insights: projectInsights,
              projects: insightProjects,
              summary: 'Completion percentage by project, computed from live work items.',
              columns: 5,
              loading: false,
              error: null,
            } as any)}
          />
        </>
      ) : null}

      {tab === 'work-items' ? (
        <section className="card" style={{ padding: 14 }}>
          <WorkItemCharts
            {...(chartBase as any)}
            title="Work items over time"
            summary="Created and resolved per month"
          />
        </section>
      ) : null}

      {tab === 'insights' ? (
        <ProjectInsights
          {...({
            title: 'Project insights',
            insights: projectInsights,
            projects: insightProjects,
            summary: 'Completion percentage by project, computed from live work items.',
            columns: 5,
            loading: false,
            error: null,
          } as any)}
        />
      ) : null}

      {tab === 'table' ? (
        <AnalyticsTable
          {...({
            columns: [
              { key: 'name', label: 'Work item' },
              { key: 'state', label: 'State' },
              { key: 'priority', label: 'Priority' },
              { key: 'estimate', label: 'Estimate', numeric: true },
            ],
            rows: tableRows,
            headerText: 'Work items breakdown',
            caption: `Work items across ${projects.length} projects`,
            search: '',
            selectedColumns: null,
            selectable: true,
            loading: false,
            error: null,
            expanded: false,
            renderCell: (column: { key: string }, value: unknown, row: Record<string, unknown>) =>
              column.key === 'name' ? (
                <span className="ticket-key">
                  <TicketTypeIcon
                    typeId={typeof row.typeId === 'string' ? row.typeId : null}
                    ticketTypesById={ticketTypesById}
                    size={14}
                  />
                  <span>{String(value ?? '')}</span>
                </span>
              ) : undefined,
          } as any)}
        />
      ) : null}
    </div>
  );
}
