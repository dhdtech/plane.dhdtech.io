import { useEffect, useMemo, useState } from 'react';
import {
  CalendarDays,
  ChevronRight,
  Filter,
  GanttChart as GanttIcon,
  LayoutGrid,
  List,
  Plus,
  Rows3,
  Search,
  SlidersHorizontal,
  Table2,
  X,
} from 'lucide-react';
import { KanbanBoard } from '@ds/kanban-board/KanbanBoard';
import { COLUMNS, LANES, CARDS, applyMove, type DragMove } from '@ds/kanban-board/KanbanBoard.fixtures';
import type { BoardCard, BoardColumn } from '@ds/core/kanban-board/core';
import { CalendarLayout } from '@ds/calendar-layout/CalendarLayout';
import { ISSUES as CALENDAR_ISSUES } from '@ds/calendar-layout/CalendarLayout.fixtures';
import { GanttChart } from '@ds/gantt-chart/GanttChart';
import { stateArgs as GANTT_ARGS } from '@ds/gantt-chart/GanttChart.fixtures';
import { useApp } from '../app/context';
import {
  AvatarChip,
  EmptyBlock,
  ErrorBlock,
  LoadingBlock,
  PageHeader,
  PriorityBadge,
  StatusBadge,
} from '../components/ui';

type ViewMode = 'board' | 'list' | 'calendar' | 'timeline' | 'table';

interface WorkItem {
  id: string;
  key: string;
  title: string;
  status: string;
  priority: string;
  assignee: string;
  due: string;
  estimate: number;
  labels: string[];
  cycle: string;
  module: string;
  description: string;
}

const ITEMS: WorkItem[] = [
  { id: 'wi-1', key: 'WEB-124', title: 'Fix login redirect on expired session', status: 'Backlog', priority: 'High', assignee: 'Ada Lovelace', due: '2026-02-16', estimate: 3, labels: ['Bug', 'Auth'], cycle: 'Sprint 12', module: 'Core platform', description: 'When a session expires, the middleware bounces the user to the marketing page instead of the sign-in screen. Redirect to `/sign-in?next=` and restore the intended destination after login.' },
  { id: 'wi-2', key: 'WEB-125', title: 'Handle expired session gracefully', status: 'Backlog', priority: 'Medium', assignee: 'Rui Pinto', due: '2026-02-18', estimate: 2, labels: ['Bug'], cycle: 'Sprint 12', module: 'Core platform', description: 'Show a non-blocking notice when the session expires in an open tab, keep local drafts and refresh the token silently.' },
  { id: 'wi-3', key: 'WEB-126', title: 'Add dark mode toggle to workspace', status: 'Backlog', priority: 'Medium', assignee: 'Inês Costa', due: '2026-02-20', estimate: 3, labels: ['Feature', 'Design'], cycle: 'Sprint 12', module: 'Design system', description: 'Persist the theme preference per user and follow the OS scheme when no explicit choice has been made.' },
  { id: 'wi-4', key: 'WEB-127', title: 'Migrate billing tables to new schema', status: 'Backlog', priority: 'High', assignee: 'Dana Alves', due: '2026-02-22', estimate: 5, labels: ['Backend'], cycle: 'Sprint 12', module: 'Billing migration', description: 'Move invoices, line items and credits into the v2 schema with a dual-write window and backfill job.' },
  { id: 'wi-5', key: 'WEB-131', title: 'Build onboarding checklist', status: 'Started', priority: 'High', assignee: 'Ada Lovelace', due: '2026-02-17', estimate: 3, labels: ['Feature'], cycle: 'Sprint 12', module: 'Onboarding', description: 'Guide new workspace admins through inviting teammates, creating a project and setting up their first cycle.' },
  { id: 'wi-6', key: 'WEB-132', title: 'Refactor cycle rollover', status: 'Started', priority: 'Medium', assignee: 'Rui Pinto', due: '2026-02-19', estimate: 5, labels: ['Backend'], cycle: 'Sprint 12', module: 'Core platform', description: 'Carry unfinished work items into the next cycle without losing estimates, relations or activity.' },
  { id: 'wi-7', key: 'WEB-133', title: 'Sync issue links with GitHub PRs', status: 'Started', priority: 'Medium', assignee: 'Inês Costa', due: '2026-02-24', estimate: 3, labels: ['Integration'], cycle: 'Sprint 12', module: 'Integrations', description: 'Link pull requests to issues using the identifier in the PR title and show PR state on the issue detail view.' },
  { id: 'wi-8', key: 'WEB-135', title: 'Design settings sidebar', status: 'In review', priority: 'High', assignee: 'Ada Lovelace', due: '2026-02-18', estimate: 2, labels: ['Design'], cycle: 'Sprint 12', module: 'Design system', description: 'Collapse secondary settings groups and expose workspace switcher at the top of the sidebar.' },
  { id: 'wi-9', key: 'WEB-136', title: 'Public space peek layout', status: 'In review', priority: 'Low', assignee: 'Rui Pinto', due: '2026-02-20', estimate: 2, labels: ['Feature', 'Design'], cycle: 'Sprint 12', module: 'Public space', description: 'Open work items in a side peek on desktop and full-screen sheet on mobile, preserving filters.' },
  { id: 'wi-10', key: 'WEB-118', title: 'Ship Q4 roadmap page', status: 'Completed', priority: 'Low', assignee: 'Dana Alves', due: '2026-02-10', estimate: 3, labels: ['Docs'], cycle: 'Sprint 11', module: 'Roadmap', description: 'Publish the Q4 roadmap with outcomes, themes and quarterly milestones.' },
  { id: 'wi-11', key: 'WEB-120', title: 'Export analytics table to CSV', status: 'Completed', priority: 'Medium', assignee: 'Inês Costa', due: '2026-02-12', estimate: 2, labels: ['Analytics'], cycle: 'Sprint 11', module: 'Analytics', description: 'Allow selecting columns and exporting the filtered insight table as CSV with a download notification.' },
  { id: 'wi-12', key: 'WEB-121', title: 'Keyboard shortcuts for board moves', status: 'Completed', priority: 'Medium', assignee: 'Ada Lovelace', due: '2026-02-13', estimate: 3, labels: ['Accessibility', 'Feature'], cycle: 'Sprint 11', module: 'Design system', description: 'Support lift, shift, drop and cancel with announced positions and focus restoration.' },
];

const STATUS_COLUMNS = ['Backlog', 'Started', 'In review', 'Completed'];
const COLUMN_TO_STATUS: Record<string, string> = {
  backlog: 'Backlog',
  doing: 'Started',
  review: 'In review',
  done: 'Completed',
};
const STATUS_TO_COLUMN: Record<string, string> = {
  Backlog: 'backlog',
  Started: 'doing',
  'In review': 'review',
  Completed: 'done',
};
const STATUS_GROUP_ICON: Record<string, string> = {
  Backlog: '○',
  Started: '◐',
  'In review': '◑',
  Completed: '●',
};

const VIEWS: Array<{ id: ViewMode; label: string; icon: React.ReactNode }> = [
  { id: 'board', label: 'Board', icon: <LayoutGrid size={13} aria-hidden="true" /> },
  { id: 'list', label: 'List', icon: <List size={13} aria-hidden="true" /> },
  { id: 'table', label: 'Spreadsheet', icon: <Table2 size={13} aria-hidden="true" /> },
  { id: 'calendar', label: 'Calendar', icon: <CalendarDays size={13} aria-hidden="true" /> },
  { id: 'timeline', label: 'Timeline', icon: <GanttIcon size={13} aria-hidden="true" /> },
];

export function WorkItemsPage() {
  const { previewState, navigate, createSignal, clearCreateSignal, setPreviewState } = useApp();
  const [view, setView] = useState<ViewMode>('board');
  const [items, setItems] = useState<WorkItem[]>(ITEMS);
  const [query, setQuery] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [assigneeFilter, setAssigneeFilter] = useState('all');
  const [createOpen, setCreateOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [selectedRow, setSelectedRow] = useState<string | null>(null);

  const [columns, setColumns] = useState<BoardColumn[]>(COLUMNS.map((c) => ({ ...c })));
  const [cards, setCards] = useState<BoardCard[]>(CARDS.map((c) => ({ ...c })));

  const [calendarView, setCalendarView] = useState<'month' | 'week'>('month');
  const [ganttZoom, setGanttZoom] = useState<'day' | 'week' | 'month'>('day');

  useEffect(() => {
    if (createSignal > 0) {
      setCreateOpen(true);
      clearCreateSignal();
    }
  }, [createSignal, clearCreateSignal]);

  useEffect(() => {
    if (!notice) return;
    const t = window.setTimeout(() => setNotice(null), 3200);
    return () => window.clearTimeout(t);
  }, [notice]);

  const filtered = useMemo(
    () =>
      items.filter((item) => {
        const q = query.trim().toLowerCase();
        if (q && !`${item.key} ${item.title} ${item.labels.join(' ')}`.toLowerCase().includes(q)) return false;
        if (priorityFilter !== 'all' && item.priority.toLowerCase() !== priorityFilter) return false;
        if (statusFilter !== 'all' && item.status !== statusFilter) return false;
        if (assigneeFilter !== 'all' && item.assignee !== assigneeFilter) return false;
        return true;
      }),
    [items, query, priorityFilter, statusFilter, assigneeFilter],
  );

  const openIssue = (keyOrId: string) => {
    const item = items.find((i) => i.key === keyOrId || i.id === keyOrId);
    const key = item?.key ?? keyOrId;
    navigate(`/app/projects/website-redesign/issues/${key}`);
  };

  const handleMove = (moved: DragMove) => {
    const next = applyMove(cards, moved);
    setCards(next);
    setColumns((prev) => prev.map((col) => ({ ...col, count: next.filter((c) => c.columnId === col.id).length })));
  };

  const cardToItem = (card: BoardCard): WorkItem => {
    const key = card.id.startsWith('c') ? `WEB-${120 + Number(card.id.slice(1)) * 3}` : `WEB-${140 + card.id.length}`;
    const existing = items.find((i) => i.title.toLowerCase().startsWith(card.label.toLowerCase().slice(0, 14)));
    if (existing) return existing;
    return {
      id: card.id,
      key,
      title: card.label,
      status: COLUMN_TO_STATUS[card.columnId] ?? 'Backlog',
      priority: card.overdue ? 'High' : 'Medium',
      assignee: (card.actor as { name?: string } | null)?.name ?? 'Unassigned',
      due: '2026-02-24',
      estimate: 2,
      labels: card.blocked ? ['Blocked'] : ['Feature'],
      cycle: 'Sprint 12',
      module: 'Core platform',
      description: 'Work item details synced from the board.',
    };
  };

  const resetFilters = () => {
    setQuery('');
    setPriorityFilter('all');
    setStatusFilter('all');
    setAssigneeFilter('all');
  };

  const hasFilters = query !== '' || priorityFilter !== 'all' || statusFilter !== 'all' || assigneeFilter !== 'all';
  const assignees = Array.from(new Set(items.map((i) => i.assignee)));

  const submitCreate = (form: { title: string; description: string; status: string; priority: string; assignee: string }) => {
    const nextNum = 150 + items.length;
    const item: WorkItem = {
      id: `wi-${nextNum}`,
      key: `WEB-${nextNum}`,
      title: form.title,
      status: form.status,
      priority: form.priority,
      assignee: form.assignee,
      due: '2026-02-28',
      estimate: 2,
      labels: ['Feature'],
      cycle: 'Sprint 12',
      module: 'Core platform',
      description: form.description || 'No description provided yet.',
    };
    setItems((prev) => [item, ...prev]);
    setCards((prev) => [
      ...prev,
      {
        id: `c${prev.length + 1}`,
        label: item.title,
        columnId: STATUS_TO_COLUMN[item.status] ?? 'backlog',
        laneId: 'dana',
        order: prev.filter((c) => c.columnId === (STATUS_TO_COLUMN[item.status] ?? 'backlog')).length + 1,
        actor: { id: item.assignee, name: item.assignee, avatar: null },
        overdue: false,
        blocked: false,
      },
    ]);
    setCreateOpen(false);
    setNotice(`Created ${item.key} — ${item.title}`);
  };

  if (previewState === 'loading') {
    return (
      <div className="page">
        <PageHeader eyebrow="Website Redesign" title="Work items" subtitle="Track, triage and ship work across the project." />
        <LoadingBlock label="Loading work items…" rows={8} />
      </div>
    );
  }

  if (previewState === 'error') {
    return (
      <div className="page">
        <PageHeader eyebrow="Website Redesign" title="Work items" subtitle="Track, triage and ship work across the project." />
        <ErrorBlock message="Work items could not be loaded. Check your connection and try again." onRetry={() => setPreviewState('ready')} />
      </div>
    );
  }

  if (previewState === 'empty') {
    return (
      <div className="page">
        <PageHeader eyebrow="Website Redesign" title="Work items" subtitle="Track, triage and ship work across the project." />
        <EmptyBlock
          title="No work items yet"
          description="Create the first work item for Website Redesign, or import issues from another tracker."
          actionLabel="Create work item"
          onAction={() => setCreateOpen(true)}
        />
        {createOpen ? <CreateWorkItemModal onClose={() => setCreateOpen(false)} onSubmit={submitCreate} /> : null}
      </div>
    );
  }

  const filteredColumns: BoardColumn[] = columns.map((col) => ({
    ...col,
    count: cards.filter((c) => c.columnId === col.id && matchesFilter(c, cardToItem(c), query, priorityFilter, assigneeFilter)).length,
  }));
  const filteredCards = cards.filter((c) => matchesFilter(c, cardToItem(c), query, priorityFilter, assigneeFilter));

  return (
    <div className="page">
      <PageHeader
        eyebrow="Website Redesign · WEB"
        title="Work items"
        subtitle="Board, list, calendar and timeline views of every issue in the project."
        actions={
          <>
            <button type="button" className="btn-secondary" onClick={() => setView('calendar')}>
              <CalendarDays size={14} aria-hidden="true" /> Calendar
            </button>
            <button type="button" className="btn-primary" onClick={() => setCreateOpen(true)}>
              <Plus size={14} aria-hidden="true" /> New work item
            </button>
          </>
        }
      />

      {notice ? (
        <div className="notice-bar" role="status">
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice(null)} aria-label="Dismiss notice"><X size={14} aria-hidden="true" /></button>
        </div>
      ) : null}

      <div className="toolbar-row">
        <div className="view-tabs" role="tablist" aria-label="Work item views">
          {VIEWS.map((v) => (
            <button key={v.id} type="button" role="tab" aria-selected={view === v.id} className="view-tab" data-active={view === v.id ? 'true' : undefined} onClick={() => setView(v.id)}>
              {v.icon} {v.label}
            </button>
          ))}
        </div>
        <div className="toolbar">
          <label className="search-field">
            <Search size={14} aria-hidden="true" />
            <span className="sr-only" style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)' }}>Search work items</span>
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search work items…" />
          </label>
          <select className="state-select" aria-label="Filter by priority" value={priorityFilter} onChange={(e) => setPriorityFilter(e.target.value)}>
            <option value="all">Priority: All</option>
            <option value="urgent">Urgent</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
          <select className="state-select" aria-label="Filter by status" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="all">Status: All</option>
            {STATUS_COLUMNS.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          <select className="state-select" aria-label="Filter by assignee" value={assigneeFilter} onChange={(e) => setAssigneeFilter(e.target.value)}>
            <option value="all">Assignee: All</option>
            {assignees.map((a) => <option key={a} value={a}>{a}</option>)}
          </select>
          <button type="button" className="icon-btn" aria-label="Display options" title="Display options">
            <SlidersHorizontal size={15} aria-hidden="true" />
          </button>
        </div>
      </div>

      {hasFilters ? (
        <div className="row">
          {query ? <span className="filter-chip">Search: {query} <button type="button" aria-label="Remove search filter" onClick={() => setQuery('')}><X size={12} aria-hidden="true" /></button></span> : null}
          {priorityFilter !== 'all' ? <span className="filter-chip">Priority: {priorityFilter} <button type="button" aria-label="Remove priority filter" onClick={() => setPriorityFilter('all')}><X size={12} aria-hidden="true" /></button></span> : null}
          {statusFilter !== 'all' ? <span className="filter-chip">Status: {statusFilter} <button type="button" aria-label="Remove status filter" onClick={() => setStatusFilter('all')}><X size={12} aria-hidden="true" /></button></span> : null}
          {assigneeFilter !== 'all' ? <span className="filter-chip">Assignee: {assigneeFilter} <button type="button" aria-label="Remove assignee filter" onClick={() => setAssigneeFilter('all')}><X size={12} aria-hidden="true" /></button></span> : null}
          <button type="button" className="link-btn" onClick={resetFilters}>Clear all</button>
          <span className="muted" style={{ marginLeft: 'auto' }}>{filtered.length} of {items.length} items</span>
        </div>
      ) : (
        <div className="row">
          <span className="muted"><Filter size={12} aria-hidden="true" style={{ display: 'inline', verticalAlign: '-2px', marginRight: 4 }} /> Showing {items.length} work items · Cycle Sprint 12</span>
        </div>
      )}

      {view === 'board' ? (
        <div className="board-wrap">
          {filteredCards.length === 0 && hasFilters ? (
            <EmptyBlock compact title="No matching work items" description="Try adjusting or clearing your filters." actionLabel="Clear filters" onAction={resetFilters} />
          ) : (
            <KanbanBoard
              id="work-items-board"
              columns={filteredColumns}
              cards={filteredCards}
              lanes={LANES}
              quickAdd
              onMove={handleMove}
              onCardOpen={(card) => openIssue(cardToItem(card).key)}
              onQuickAdd={({ columnId, label }) => {
                const form = {
                  title: label,
                  description: '',
                  status: COLUMN_TO_STATUS[columnId] ?? 'Backlog',
                  priority: 'Medium',
                  assignee: 'Ada Lovelace',
                };
                submitCreate(form);
              }}
            />
          )}
        </div>
      ) : null}

      {view === 'list' ? (
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          {STATUS_COLUMNS.map((status) => {
            const group = filtered.filter((i) => i.status === status);
            return (
              <div key={status} className="list-group">
                <div className="list-group-head">
                  <span aria-hidden="true" style={{ color: 'var(--color-brand-500)' }}>{STATUS_GROUP_ICON[status]}</span>
                  <strong>{status}</strong>
                  <span className="muted">{group.length}</span>
                </div>
                {group.length === 0 ? (
                  <div className="muted" style={{ padding: '10px 16px' }}>No work items in this state.</div>
                ) : (
                  group.map((item) => (
                    <button key={item.id} type="button" className="wi-row" onClick={() => openIssue(item.key)}>
                      <ChevronRight size={14} aria-hidden="true" className="wi-chevron" />
                      <span className="mono muted" style={{ width: 58, flex: 'none', fontSize: 11 }}>{item.key}</span>
                      <span className="row-title" style={{ flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.title}</span>
                      <span className="row" style={{ gap: 4, flex: 'none' }}>
                        {item.labels.slice(0, 2).map((l) => <span key={l} className="label-chip">{l}</span>)}
                      </span>
                      <PriorityBadge priority={item.priority} />
                      <span className="muted" style={{ width: 64, flex: 'none', fontSize: 11 }}>{item.due.slice(5)}</span>
                      <AvatarChip name={item.assignee} />
                    </button>
                  ))
                )}
              </div>
            );
          })}
        </div>
      ) : null}

      {view === 'table' ? (
        <div className="table-wrap">
          <table className="wi-table">
            <thead>
              <tr>
                <th style={{ width: 34 }} />
                <th>ID</th>
                <th>Title</th>
                <th>Status</th>
                <th>Priority</th>
                <th>Assignee</th>
                <th>Due date</th>
                <th>Estimate</th>
                <th>Cycle</th>
                <th>Module</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr><td colSpan={10} style={{ padding: 24, textAlign: 'center' }}><span className="muted">No work items match these filters.</span></td></tr>
              ) : (
                filtered.map((item) => (
                  <tr
                    key={item.id}
                    className={selectedRow === item.id ? 'is-selected' : undefined}
                    onClick={() => setSelectedRow(item.id)}
                    onDoubleClick={() => openIssue(item.key)}
                  >
                    <td><input type="checkbox" aria-label={`Select ${item.key}`} checked={selectedRow === item.id} onChange={() => setSelectedRow(selectedRow === item.id ? null : item.id)} /></td>
                    <td className="mono" style={{ fontSize: 11 }}>{item.key}</td>
                    <td>
                      <button type="button" className="table-title-btn" onClick={(e) => { e.stopPropagation(); openIssue(item.key); }}>
                        {item.title}
                      </button>
                    </td>
                    <td><StatusBadge status={item.status} /></td>
                    <td><PriorityBadge priority={item.priority} /></td>
                    <td>
                      <span className="row" style={{ gap: 6 }}>
                        <AvatarChip name={item.assignee} />
                        <span style={{ fontSize: 12 }}>{item.assignee}</span>
                      </span>
                    </td>
                    <td className="mono" style={{ fontSize: 11 }}>{item.due}</td>
                    <td className="mono" style={{ fontSize: 11 }}>{item.estimate} pt</td>
                    <td>{item.cycle}</td>
                    <td>{item.module}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      ) : null}

      {view === 'calendar' ? (
        <div className="ds-screen">
          <CalendarLayout
            id="work-items-calendar"
            date="2026-02-16"
            selectedDate="2026-02-16"
            view={calendarView}
            showWeekends
            todayDate="2026-02-16"
            issues={CALENDAR_ISSUES}
            disabledDates={['2026-02-19']}
            quickAdd
            onViewChange={(next) => setCalendarView(next === 'week' ? 'week' : 'month')}
            onIssueSelect={({ id }) => {
              const map: Record<string, string> = { c1: 'WEB-124', c2: 'WEB-135', c3: 'WEB-126', c4: 'WEB-127' };
              openIssue(map[id] ?? 'WEB-124');
            }}
          />
        </div>
      ) : null}

      {view === 'timeline' ? (
        <div className="ds-screen">
          <div className="row" style={{ marginBottom: 10 }}>
            <span className="muted">Zoom</span>
            {(['day', 'week', 'month'] as const).map((z) => (
              <button key={z} type="button" className="view-tab" data-active={ganttZoom === z ? 'true' : undefined} onClick={() => setGanttZoom(z)} style={{ minHeight: 28 }}>
                {z[0].toUpperCase() + z.slice(1)}
              </button>
            ))}
          </div>
          <GanttChart
            {...({ ...(GANTT_ARGS.default as Record<string, unknown>), zoom: ganttZoom } as any)}
            onBarSelect={(record) => {
              const id = (record as { id?: string } | null)?.id;
              if (id === 'r1') openIssue('WEB-124');
              else if (id === 'r2') openIssue('WEB-131');
              else if (id === 'r3') openIssue('WEB-134');
            }}
          />
        </div>
      ) : null}

      {createOpen ? <CreateWorkItemModal onClose={() => setCreateOpen(false)} onSubmit={submitCreate} /> : null}
    </div>
  );
}

function matchesFilter(card: BoardCard, item: WorkItem, query: string, priority: string, assignee: string) {
  const q = query.trim().toLowerCase();
  if (q && !`${item.key} ${item.title} ${card.label} ${item.labels.join(' ')}`.toLowerCase().includes(q)) return false;
  if (priority !== 'all' && item.priority.toLowerCase() !== priority) return false;
  if (assignee !== 'all' && item.assignee !== assignee) return false;
  return true;
}

function CreateWorkItemModal({
  onClose,
  onSubmit,
}: {
  onClose: () => void;
  onSubmit: (form: { title: string; description: string; status: string; priority: string; assignee: string }) => void;
}) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState('Backlog');
  const [priority, setPriority] = useState('Medium');
  const [assignee, setAssignee] = useState('Ada Lovelace');
  const [touched, setTouched] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const titleError = touched && title.trim().length === 0;

  return (
    <div className="modal-scrim" role="presentation" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal-panel" role="dialog" aria-modal="true" aria-labelledby="create-work-item-title">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setTouched(true);
            if (title.trim().length === 0) return;
            onSubmit({ title: title.trim(), description: description.trim(), status, priority, assignee });
          }}
        >
          <div className="sheet-head">
            <div style={{ flex: 1 }}>
              <div className="eyebrow" style={{ marginBottom: 2 }}>Website Redesign</div>
              <h2 id="create-work-item-title" style={{ margin: 0, fontSize: 16, color: 'var(--color-text-heading)' }}>New work item</h2>
            </div>
            <button type="button" className="icon-btn" onClick={onClose} aria-label="Close dialog"><X size={16} aria-hidden="true" /></button>
          </div>
          <div className="sheet-body">
            <div className="form-field">
              <label htmlFor="wi-title">Title <span aria-hidden="true">*</span></label>
              <input
                id="wi-title"
                className="field-input"
                value={title}
                autoFocus
                aria-invalid={titleError}
                aria-describedby={titleError ? 'wi-title-error' : undefined}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Add keyboard navigation to cycle board"
              />
              {titleError ? <span id="wi-title-error" className="field-error">A title is required.</span> : null}
            </div>
            <div className="form-field">
              <label htmlFor="wi-desc">Description</label>
              <textarea
                id="wi-desc"
                className="field-input"
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Add context, acceptance criteria or links…"
              />
            </div>
            <div className="form-grid">
              <div className="form-field">
                <label htmlFor="wi-status">State</label>
                <select id="wi-status" className="field-input" value={status} onChange={(e) => setStatus(e.target.value)}>
                  {STATUS_COLUMNS.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-field">
                <label htmlFor="wi-priority">Priority</label>
                <select id="wi-priority" className="field-input" value={priority} onChange={(e) => setPriority(e.target.value)}>
                  {['Urgent', 'High', 'Medium', 'Low', 'None'].map((p) => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
              <div className="form-field">
                <label htmlFor="wi-assignee">Assignee</label>
                <select id="wi-assignee" className="field-input" value={assignee} onChange={(e) => setAssignee(e.target.value)}>
                  {['Ada Lovelace', 'Rui Pinto', 'Inês Costa', 'Dana Alves'].map((a) => <option key={a} value={a}>{a}</option>)}
                </select>
              </div>
              <div className="form-field">
                <label htmlFor="wi-cycle">Cycle</label>
                <select id="wi-cycle" className="field-input" defaultValue="Sprint 12">
                  <option>Sprint 12</option>
                  <option>Sprint 13</option>
                  <option>No cycle</option>
                </select>
              </div>
            </div>
          </div>
          <div className="sheet-foot">
            <span className="muted">Work item will be added to Website Redesign.</span>
            <span className="row">
              <button type="button" className="btn-secondary" onClick={onClose}>Cancel</button>
              <button type="submit" className="btn-primary"><Plus size={14} aria-hidden="true" /> Create work item</button>
            </span>
          </div>
        </form>
      </div>
    </div>
  );
}
