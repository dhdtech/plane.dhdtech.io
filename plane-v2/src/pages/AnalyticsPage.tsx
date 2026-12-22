import { useState } from 'react';
import { BarChart3, Download, Layers, PieChart, Table2 } from 'lucide-react';
import { AnalyticsTable } from '@ds/analytics-table/AnalyticsTable';
import { stateArgs as TABLE_ARGS } from '@ds/analytics-table/AnalyticsTable.fixtures';
import { ProjectInsights } from '@ds/project-insights/ProjectInsights';
import { stateArgs as INSIGHT_ARGS } from '@ds/project-insights/ProjectInsights.fixtures';
import { WorkItemCharts } from '@ds/work-item-charts/WorkItemCharts';
import { stateArgs as CHART_ARGS } from '@ds/work-item-charts/WorkItemCharts.fixtures';
import { useApp } from '../app/context';
import { PageHeader, SectionCard } from '../components/ui';

const TABS = [
  { id: 'overview', label: 'Overview', icon: <BarChart3 size={13} aria-hidden="true" /> },
  { id: 'work-items', label: 'Work items', icon: <Layers size={13} aria-hidden="true" /> },
  { id: 'insights', label: 'Project insights', icon: <PieChart size={13} aria-hidden="true" /> },
  { id: 'table', label: 'Breakdown', icon: <Table2 size={13} aria-hidden="true" /> },
] as const;

export function AnalyticsPage() {
  const { previewState } = useApp();
  const [tab, setTab] = useState<(typeof TABS)[number]['id']>('overview');
  const loading = previewState === 'loading';
  const error = previewState === 'error';
  const empty = previewState === 'empty';

  const chartBase = CHART_ARGS.default as Record<string, unknown>;
  const insightBase = INSIGHT_ARGS.default as Record<string, unknown>;
  const tableBase = TABLE_ARGS.default as Record<string, unknown>;

  return (
    <div className="page">
      <PageHeader
        eyebrow="Analytics"
        title="Analytics"
        subtitle="Delivery metrics across projects, cycles and work items — updated in real time."
        actions={
          <button type="button" className="btn-secondary">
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
              <WorkItemCharts {...({ ...chartBase, title: 'Created vs resolved', summary: 'Work items per month by priority', loading, error: error ? 'Could not load work item analytics.' : null, data: empty ? [] : chartBase.data } as any)} />
            </section>
            <SectionCard title="Cycle progress" subtitle="Completion across the active cycle">
              <div className="stack">
                {[
                  { label: 'Completed', value: 31, total: 42, color: 'var(--color-success)' },
                  { label: 'In progress', value: 7, total: 42, color: 'var(--color-info)' },
                  { label: 'In review', value: 3, total: 42, color: 'var(--color-warning)' },
                  { label: 'Backlog', value: 1, total: 42, color: 'var(--color-text-muted)' },
                ].map((row) => (
                  <div key={row.label}>
                    <div className="section-row" style={{ marginBottom: 6 }}>
                      <span style={{ fontSize: 12, color: 'var(--color-text-body)' }}>{row.label}</span>
                      <span className="muted mono">{empty ? 0 : row.value} / {row.total}</span>
                    </div>
                    <div className="progress-track">
                      <span className="progress-fill" style={{ width: empty ? '0%' : `${(row.value / row.total) * 100}%`, background: row.color }} />
                    </div>
                  </div>
                ))}
              </div>
              <div className="divider" style={{ margin: '16px 0 12px' }} />
              <div className="grid-3">
                <div><span className="muted">Avg cycle time</span><br /><strong className="stat-value" style={{ fontSize: 22 }}>3.4d</strong></div>
                <div><span className="muted">Throughput</span><br /><strong className="stat-value" style={{ fontSize: 22 }}>9.2/wk</strong></div>
                <div><span className="muted">Estimate accuracy</span><br /><strong className="stat-value" style={{ fontSize: 22 }}>86%</strong></div>
              </div>
            </SectionCard>
          </div>
          <ProjectInsights {...({ ...insightBase, loading, error: error ? 'Could not load project insights.' : null, insights: empty ? [] : insightBase.insights } as any)} />
        </>
      ) : null}

      {tab === 'work-items' ? (
        <section className="card" style={{ padding: 14 }}>
          <WorkItemCharts {...({ ...chartBase, title: 'Work items over time', summary: 'Created, started and resolved per period', loading, error: error ? 'Could not load work item analytics.' : null, data: empty ? [] : chartBase.data } as any)} />
        </section>
      ) : null}

      {tab === 'insights' ? (
        <ProjectInsights {...({ ...insightBase, loading, error: error ? 'Could not load project insights.' : null, insights: empty ? [] : insightBase.insights } as any)} />
      ) : null}

      {tab === 'table' ? (
        <AnalyticsTable {...({ ...tableBase, loading, error: error ? 'Could not load the insight table.' : null, rows: empty ? [] : tableBase.rows } as any)} />
      ) : null}
    </div>
  );
}
