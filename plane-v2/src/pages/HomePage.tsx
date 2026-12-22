import type { ReactNode } from 'react';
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
import { stateArgs as CHART_ARGS } from '@ds/work-item-charts/WorkItemCharts.fixtures';
import { useApp } from '../app/context';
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

interface MyWorkItem {
  id: string;
  key: string;
  title: string;
  status: string;
  priority: string;
  project: string;
  due: string;
  assignee: string;
}

const MY_WORK: MyWorkItem[] = [
  { id: '1', key: 'WEB-124', title: 'Fix login redirect on expired session', status: 'In progress', priority: 'High', project: 'Website Redesign', due: 'Today', assignee: 'AL' },
  { id: '2', key: 'WEB-131', title: 'Polish responsive board columns', status: 'In review', priority: 'Medium', project: 'Website Redesign', due: 'Tomorrow', assignee: 'RP' },
  { id: '3', key: 'WEB-118', title: 'Draft release notes for February', status: 'Done', priority: 'Low', project: 'Website Redesign', due: 'Feb 14', assignee: 'IC' },
  { id: '4', key: 'WEB-140', title: 'Audit colour contrast in dark theme', status: 'In progress', priority: 'High', project: 'Website Redesign', due: 'Feb 21', assignee: 'AL' },
];

const PROJECTS = [
  { name: 'Website Redesign', identifier: 'WEB', progress: 68, open: 24, lead: 'Ada Lovelace', tone: 'var(--color-brand-500)' },
  { name: 'Mobile App', identifier: 'MOB', progress: 42, open: 18, lead: 'Rui Pinto', tone: 'var(--color-chart-series-2)' },
  { name: 'Billing Revamp', identifier: 'BILL', progress: 86, open: 9, lead: 'Inês Costa', tone: 'var(--color-chart-series-3)' },
  { name: 'Q4 Roadmap', identifier: 'Q4', progress: 21, open: 31, lead: 'Dana Alves', tone: 'var(--color-chart-series-4)' },
];

const ACTIVITY: Array<{ id: string; actor: string; action: ReactNode; time: string }> = [
  { id: 'a1', actor: 'Rui Pinto', action: <>moved <strong>WEB-131</strong> to In review</>, time: '12 min ago' },
  { id: 'a2', actor: 'Inês Costa', action: <>commented on <strong>WEB-118</strong></>, time: '48 min ago' },
  { id: 'a3', actor: 'Dana Alves', action: <>completed cycle <strong>Sprint 11</strong></>, time: '2 hr ago' },
  { id: 'a4', actor: 'Ada Lovelace', action: <>created module <strong>Billing migration</strong></>, time: 'Yesterday' },
  { id: 'a5', actor: 'Grace Hopper', action: <>opened intake request <strong>CSV import</strong></>, time: 'Yesterday' },
];

const QUICK_LINKS = [
  { label: 'New work item', icon: <Plus size={14} aria-hidden="true" />, path: '/app/projects/website-redesign/work-items' },
  { label: 'My inbox', icon: <Bell size={14} aria-hidden="true" />, path: '/app/inbox' },
  { label: 'Current cycle', icon: <CalendarClock size={14} aria-hidden="true" />, path: '/app/cycles' },
  { label: 'Analytics', icon: <TrendingUp size={14} aria-hidden="true" />, path: '/app/analytics' },
];

export function HomePage() {
  const { previewState, navigate, setPreviewState } = useApp();

  if (previewState === 'loading') {
    return (
      <div className="page">
        <PageHeader eyebrow="Acme Studio" title="Good morning, Ada" subtitle="Here is what is moving across your workspace today." />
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

  if (previewState === 'error') {
    return (
      <div className="page">
        <PageHeader eyebrow="Acme Studio" title="Good morning, Ada" subtitle="Here is what is moving across your workspace today." />
        <ErrorBlock message="The workspace overview could not be loaded." onRetry={() => setPreviewState('ready')} />
      </div>
    );
  }

  if (previewState === 'empty') {
    return (
      <div className="page">
        <PageHeader eyebrow="Acme Studio" title="Good morning, Ada" subtitle="Here is what is moving across your workspace today." />
        <EmptyBlock
          title="Your workspace is quiet"
          description="Create your first project and work items to see activity, progress and charts here."
          actionLabel="Create a project"
          onAction={() => navigate('/app/projects')}
        />
      </div>
    );
  }

  const chartProps = { ...(CHART_ARGS.default as Record<string, unknown>), title: 'Velocity', summary: 'Created and resolved work items per month across the workspace.' };

  return (
    <div className="page">
      <PageHeader
        eyebrow="Acme Studio · Monday, 16 February"
        title="Good morning, Ada"
        subtitle="Here is what is moving across your workspace today."
        actions={
          <>
            <button type="button" className="btn-secondary" onClick={() => navigate('/app/analytics')}>
              <TrendingUp size={14} aria-hidden="true" /> View analytics
            </button>
            <button type="button" className="btn-primary" onClick={() => navigate('/app/projects/website-redesign/work-items')}>
              <Plus size={14} aria-hidden="true" /> New work item
            </button>
          </>
        }
      />

      <div className="grid-4">
        <KpiCard label="Open work items" value="82" delta="+12 this week" icon={<ListTodo size={15} aria-hidden="true" />} />
        <KpiCard label="In progress" value="24" delta="6 due this week" icon={<CircleDot size={15} aria-hidden="true" />} />
        <KpiCard label="Completed in cycle" value="31" delta="+9 vs last cycle" icon={<CheckCircle2 size={15} aria-hidden="true" />} />
        <KpiCard label="Overdue" value="4" delta="−2 since Friday" icon={<Clock size={15} aria-hidden="true" />} />
      </div>

      <div className="grid-2">
        <section className="card" style={{ padding: 14 }}>
          <div className="section-row" style={{ marginBottom: 4 }}>
            <div>
              <h2 className="card-title">Delivery velocity</h2>
              <p className="card-sub">Created vs resolved work items across the workspace</p>
            </div>
            <button type="button" className="link-btn" onClick={() => navigate('/app/analytics')}>
              Details <ArrowUpRight size={13} aria-hidden="true" />
            </button>
          </div>
          <WorkItemCharts {...({ ...chartProps, title: 'Created vs resolved', summary: 'Per month, grouped by priority.' } as any)} />
        </section>

        <SectionCard
          title="My work"
          subtitle="Assigned to you across projects"
          action={
            <button type="button" className="link-btn" onClick={() => navigate('/app/projects/website-redesign/work-items')}>
              All items
            </button>
          }
        >
          <div className="stack" style={{ gap: 2 }}>
            {MY_WORK.map((item) => (
              <button
                key={item.id}
                type="button"
                className="list-row work-row"
                onClick={() => navigate(`/app/projects/website-redesign/issues/${item.key}`)}
              >
                <span className="mono muted" style={{ fontSize: 11, width: 58, flex: 'none' }}>{item.key}</span>
                <span className="row-main">
                  <span className="row-title">{item.title}</span>
                  <span className="row-meta">{item.project} · Due {item.due}</span>
                </span>
                <PriorityBadge priority={item.priority} />
                <StatusBadge status={item.status} />
              </button>
            ))}
          </div>
        </SectionCard>
      </div>

      <div className="grid-2">
        <SectionCard
          title="Active projects"
          subtitle="Progress and open work per project"
          action={
            <button type="button" className="link-btn" onClick={() => navigate('/app/projects')}>
              All projects
            </button>
          }
        >
          <div className="project-list">
            {PROJECTS.map((p) => (
              <div key={p.name} className="project-row">
                <span className="project-mark" style={{ background: p.tone }} aria-hidden="true">{p.identifier.slice(0, 2)}</span>
                <div className="row-main">
                  <div className="section-row" style={{ marginBottom: 6 }}>
                    <span className="row-title">{p.name}</span>
                    <span className="muted">{p.progress}%</span>
                  </div>
                  <div className="progress-track" aria-hidden="true">
                    <span className="progress-fill" style={{ width: `${p.progress}%`, background: p.tone }} />
                  </div>
                  <span className="row-meta" style={{ marginTop: 6 }}>{p.open} open items · Lead {p.lead}</span>
                </div>
              </div>
            ))}
          </div>
        </SectionCard>

        <div className="stack">
          <SectionCard title="Recent activity" subtitle="Updates across your workspace">
            <div className="stack" style={{ gap: 0 }}>
              {ACTIVITY.map((a) => (
                <div key={a.id} className="feed-row">
                  <AvatarChip name={a.actor} />
                  <div className="row-main">
                    <span className="feed-text"><strong>{a.actor}</strong> {a.action}</span>
                    <span className="row-meta">{a.time}</span>
                  </div>
                </div>
              ))}
            </div>
          </SectionCard>

          <SectionCard title="Quick actions">
            <div className="quick-grid">
              {QUICK_LINKS.map((q) => (
                <button key={q.label} type="button" className="quick-link" onClick={() => navigate(q.path)}>
                  {q.icon}
                  <span>{q.label}</span>
                </button>
              ))}
            </div>
          </SectionCard>
        </div>
      </div>

      <SectionCard title="Workspace pulse" subtitle="Highlights from the current week">
        <div className="grid-3">
          <div className="pulse-tile">
            <span className="stat-icon" aria-hidden="true"><Sparkles size={15} aria-hidden="true" /></span>
            <div>
              <strong>Cycle completion at 74%</strong>
              <p className="muted">Sprint 12 ends in 4 days with 7 items still in review.</p>
            </div>
          </div>
          <div className="pulse-tile">
            <span className="stat-icon" aria-hidden="true"><FolderKanban size={15} aria-hidden="true" /></span>
            <div>
              <strong>4 active projects</strong>
              <p className="muted">Billing Revamp is leading delivery at 86% complete.</p>
            </div>
          </div>
          <div className="pulse-tile">
            <span className="stat-icon" aria-hidden="true"><Bell size={15} aria-hidden="true" /></span>
            <div>
              <strong>2 new inbox requests</strong>
              <p className="muted">Customer intake is waiting for triage from the owner.</p>
            </div>
          </div>
        </div>
      </SectionCard>
    </div>
  );
}
