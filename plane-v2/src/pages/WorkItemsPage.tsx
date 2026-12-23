import { Fragment, useCallback, useEffect, useMemo, useState } from 'react';
import {
  CalendarDays,
  ChevronRight,
  Filter,
  GanttChart as GanttIcon,
  LayoutGrid,
  List,
  Plus,
  Search,
  SlidersHorizontal,
  Table2,
  X,
} from 'lucide-react';
import { KanbanBoard } from '@ds/kanban-board/KanbanBoard';
import type { BoardCard, BoardColumn } from '@ds/core/kanban-board/core';
import { CalendarLayout } from '@ds/calendar-layout/CalendarLayout';
import { GanttChart } from '@ds/gantt-chart/GanttChart';
import { useApp } from '../app/context';
import { formatRelative, groupBySameStateParent, isOverdue, issueKey, parseProjectRoute, priorityLabel } from '../app/util';
import { usePlane } from '../app/workspace';
import { createIssue, getProjectBundle, invalidateProjectCache, patchIssue, textToHtml } from '../api/data';
import type { PlaneCycle, PlaneIssue, PlaneModule, PlanePage, PlaneProjectMember, PlaneState } from '../api/types';
import {
  AvatarChip,
  EmptyBlock,
  ErrorBlock,
  LoadingBlock,
  PageHeader,
  PriorityBadge,
  StatusBadge,
} from '../components/ui';

type ViewMode = 'board' | 'list' | 'table' | 'calendar' | 'timeline';

const VIEWS: Array<{ id: ViewMode; label: string; icon: React.ReactNode }> = [
  { id: 'board', label: 'Board', icon: <LayoutGrid size={13} aria-hidden="true" /> },
  { id: 'list', label: 'List', icon: <List size={13} aria-hidden="true" /> },
  { id: 'table', label: 'Spreadsheet', icon: <Table2 size={13} aria-hidden="true" /> },
  { id: 'calendar', label: 'Calendar', icon: <CalendarDays size={13} aria-hidden="true" /> },
  { id: 'timeline', label: 'Timeline', icon: <GanttIcon size={13} aria-hidden="true" /> },
];

interface BundleState {
  states: PlaneState[];
  issues: PlaneIssue[];
  members: PlaneProjectMember[];
  cycles: PlaneCycle[];
  modules: PlaneModule[];
  pages: PlanePage[];
}

export function WorkItemsPage() {
  const { path, previewState, navigate, createSignal, clearCreateSignal, setPreviewState } = useApp();
  const { workspace, projects, membersById } = usePlane();
  const route = parseProjectRoute(path);
  const projectId = route.projectId ?? projects[0]?.id ?? null;
  const project = projects.find((p) => p.id === projectId) ?? projects[0] ?? null;

  const [bundle, setBundle] = useState<BundleState | null>(null);
  const [loading, setLoading] = useState(true);
  const [failure, setFailure] = useState<string | null>(null);
  const [issues, setIssues] = useState<PlaneIssue[]>([]);
  const [view, setView] = useState<ViewMode>('board');
  const [query, setQuery] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [assigneeFilter, setAssigneeFilter] = useState('all');
  const [createOpen, setCreateOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [savingMessage, setSavingMessage] = useState<string | null>(null);
  const [selectedRow, setSelectedRow] = useState<string | null>(null);
  const [expandedParents, setExpandedParents] = useState<Set<string>>(() => new Set());
  const [calendarView, setCalendarView] = useState<'month' | 'week'>('month');
  const [calendarDate, setCalendarDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [ganttZoom, setGanttZoom] = useState<'day' | 'week' | 'month'>('week');

  const load = useCallback(async () => {
    if (!workspace || !project) {
      setBundle(null);
      setIssues([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setFailure(null);
    try {
      const data = await getProjectBundle(workspace.slug, project.id);
      setBundle({ states: data.states, issues: data.issues, members: data.members, cycles: data.cycles, modules: data.modules, pages: data.pages });
      setIssues(data.issues);
      const issueDates = data.issues
        .map((issue) => (issue.target_date || issue.start_date || issue.created_at || '').slice(0, 10))
        .filter((value) => /^\d{4}-\d{2}-\d{2}$/.test(value))
        .sort();
      if (issueDates.length) setCalendarDate(issueDates[issueDates.length - 1]);
    } catch (err) {
      setFailure(err instanceof Error ? err.message : 'Could not load work items.');
    } finally {
      setLoading(false);
    }
  }, [workspace, project]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (createSignal > 0) {
      setCreateOpen(true);
      clearCreateSignal();
    }
  }, [createSignal, clearCreateSignal]);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 3600);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const states = bundle?.states ?? [];
  const stateMap = useMemo(() => new Map(states.map((s) => [s.id, s])), [states]);
  const projectMembers = useMemo(() => {
    if (!bundle) return [];
    const ids = new Set(bundle.members.map((m) => m.member));
    return Object.values(membersById).filter((m) => ids.has(m.member.id));
  }, [bundle, membersById]);
  const assignees = projectMembers.length ? projectMembers : Object.values(membersById);

  const filtered = useMemo(
    () =>
      issues.filter((issue) => {
        const q = query.trim().toLowerCase();
        const key = project ? issueKey(project, issue) : '';
        if (q && !`${key} ${issue.name}`.toLowerCase().includes(q)) return false;
        if (priorityFilter !== 'all' && (issue.priority ?? 'none').toLowerCase() !== priorityFilter) return false;
        if (statusFilter !== 'all' && issue.state_id !== statusFilter) return false;
        if (assigneeFilter !== 'all' && !(issue.assignee_ids ?? []).includes(assigneeFilter)) return false;
        return true;
      }),
    [issues, query, priorityFilter, statusFilter, assigneeFilter, project],
  );
  const boardGroups = useMemo(() => groupBySameStateParent(filtered), [filtered]);

  const openIssue = (issue: PlaneIssue) => {
    if (!project) return;
    navigate(`/app/projects/${project.id}/issues/${issueKey(project, issue)}`);
  };

  const toggleParent = (issueId: string) => {
    setExpandedParents((prev) => {
      const next = new Set(prev);
      if (next.has(issueId)) next.delete(issueId);
      else next.add(issueId);
      return next;
    });
  };

  const moveCard = async (moved: { cardId: string; fromColumnId: string; toColumnId: string }) => {
    if (!workspace || !project) return;
    const issue = issues.find((i) => i.id === moved.cardId);
    if (!issue || issue.state_id === moved.toColumnId) return;
    const previousStateId = issue.state_id;
    const targetState = stateMap.get(moved.toColumnId);
    setIssues((prev) => prev.map((i) => (i.id === issue.id ? { ...i, state_id: moved.toColumnId, state__group: targetState?.group } : i)));
    setSavingMessage(`Updating ${issueKey(project, issue)}…`);
    try {
      await patchIssue(workspace.slug, project.id, issue.id, { state_id: moved.toColumnId });
      invalidateProjectCache(project.id);
      setNotice(`${issueKey(project, issue)} moved to ${targetState?.name ?? 'new state'}`);
    } catch (err) {
      setIssues((prev) => prev.map((i) => (i.id === issue.id ? { ...i, state_id: previousStateId, state__group: stateMap.get(previousStateId)?.group } : i)));
      setNotice(`Could not move ${issueKey(project, issue)}: ${err instanceof Error ? err.message : 'request failed'}`);
    } finally {
      setSavingMessage(null);
    }
  };

  const quickAdd = async (payload: { columnId: string; label: string }) => {
    if (!workspace || !project) return;
    const label = payload.label.trim();
    if (!label) return;
    const state = stateMap.get(payload.columnId);
    try {
      const created = await createIssue(workspace.slug, project.id, { name: label, state_id: payload.columnId, priority: 'none' });
      const next: PlaneIssue = {
        ...created,
        state_id: payload.columnId,
        state__group: state?.group,
        assignee_ids: created.assignee_ids ?? [],
        label_ids: created.label_ids ?? [],
        module_ids: created.module_ids ?? [],
      };
      setIssues((prev) => [next, ...prev]);
      invalidateProjectCache(project.id);
      setNotice(`Created ${issueKey(project, next)} — ${next.name}`);
    } catch (err) {
      setNotice(`Could not create work item: ${err instanceof Error ? err.message : 'request failed'}`);
    }
  };

  const submitCreate = async (form: { title: string; description: string; stateId: string; priority: string; assigneeId: string | null }) => {
    if (!workspace || !project) return;
    try {
      const created = await createIssue(workspace.slug, project.id, {
        name: form.title,
        description_html: textToHtml(form.description) || '<p></p>',
        state_id: form.stateId,
        priority: form.priority,
        assignee_ids: form.assigneeId ? [form.assigneeId] : [],
      });
      const next: PlaneIssue = {
        ...created,
        state_id: form.stateId,
        state__group: stateMap.get(form.stateId)?.group,
        assignee_ids: form.assigneeId ? [form.assigneeId] : [],
      };
      setIssues((prev) => [next, ...prev]);
      invalidateProjectCache(project.id);
      setCreateOpen(false);
      setNotice(`Created ${issueKey(project, next)} — ${next.name}`);
    } catch (err) {
      setNotice(`Could not create work item: ${err instanceof Error ? err.message : 'request failed'}`);
    }
  };

  const resetFilters = () => {
    setQuery('');
    setPriorityFilter('all');
    setStatusFilter('all');
    setAssigneeFilter('all');
  };

  const hasFilters = query !== '' || priorityFilter !== 'all' || statusFilter !== 'all' || assigneeFilter !== 'all';

  if (previewState === 'loading' || loading) {
    return (
      <div className="page">
        <PageHeader eyebrow={project?.name ?? 'Project'} title="Work items" subtitle="Track, triage and ship work across the project." />
        <LoadingBlock label="Loading work items…" rows={8} />
      </div>
    );
  }

  if (!project) {
    return (
      <div className="page">
        <PageHeader eyebrow={workspace?.name ?? 'Workspace'} title="Work items" />
        <EmptyBlock title="No project selected" description="Create a project first to start tracking work items." actionLabel="Go to projects" onAction={() => navigate('/app/projects')} />
      </div>
    );
  }

  if (previewState === 'error' || failure) {
    return (
      <div className="page">
        <PageHeader eyebrow={project.name} title="Work items" subtitle="Track, triage and ship work across the project." />
        <ErrorBlock message={failure ?? 'Work items could not be loaded.'} onRetry={() => { setPreviewState('ready'); void load(); }} />
      </div>
    );
  }

  if (previewState === 'empty' || (!loading && issues.length === 0 && !hasFilters)) {
    return (
      <div className="page">
        <PageHeader
          eyebrow={`${workspace?.name ?? "Workspace"} · ${project.name}`}
          title="Work items"
          subtitle="Track, triage and ship work across the project."
          actions={
            <button type="button" className="btn-primary" onClick={() => setCreateOpen(true)}>
              <Plus size={14} aria-hidden="true" /> New work item
            </button>
          }
        />
        <EmptyBlock
          title="No work items yet"
          description={`Create the first work item for ${project.name}.`}
          actionLabel="Create work item"
          onAction={() => setCreateOpen(true)}
        />
        {createOpen ? (
          <CreateWorkItemModal
            states={states}
            members={assignees}
            membersById={membersById}
            onClose={() => setCreateOpen(false)}
            onSubmit={submitCreate}
          />
        ) : null}
      </div>
    );
  }

  const columns: BoardColumn[] = states.map((state) => ({
    id: state.id,
    label: state.name,
    state: state.group === 'backlog' ? 'queued' : state.group === 'started' ? 'running' : '',
    wipLimit: null,
    collapsed: false,
    count: filtered.filter((i) => i.state_id === state.id).length,
  }));

  const cards: BoardCard[] = boardGroups.visible.map((issue) => {
    const assigneeId = (issue.assignee_ids ?? [])[0];
    const member = assigneeId ? membersById[assigneeId] : undefined;
    const name = member ? (member.member.display_name || `${member.member.first_name ?? ''} ${member.member.last_name ?? ''}`.trim() || member.member.email) : null;
    return {
      id: issue.id,
      label: issue.name,
      columnId: issue.state_id,
      laneId: null,
      order: issue.sort_order ?? 0,
      actor: member && name ? { id: member.member.id, name, avatar: null } : null,
      overdue: isOverdue(issue),
      blocked: false,
    };
  });
  const boardSubIssues = boardGroups.visible.flatMap((parent) =>
    (boardGroups.childrenByParent.get(parent.id) ?? []).map((child) => ({
      id: child.id,
      parentId: parent.id,
      label: `${project.identifier}-${child.sequence_id} ${child.name}`,
      done: stateMap.get(child.state_id)?.group === 'completed',
    })),
  );

  const calendarIssues = filtered
    .map((issue) => {
      const dateValue = (issue.target_date || issue.start_date || issue.created_at || '').slice(0, 10);
      return { id: issue.id, label: `${project.identifier}-${issue.sequence_id} ${issue.name}`, date: dateValue };
    })
    .filter((i) => /^\d{4}-\d{2}-\d{2}$/.test(i.date));

  const ganttIssues = filtered.map((issue) => {
    const created = (issue.created_at || new Date().toISOString()).slice(0, 10);
    const start = (issue.start_date || created).slice(0, 10);
    const endBase = issue.target_date || new Date(new Date(`${start}T00:00:00Z`).getTime() + 3 * 86400000).toISOString().slice(0, 10);
    const end = endBase < start ? start : endBase;
    return { issue, start: `${start}T00:00:00.000Z`, end: `${end}T00:00:00.000Z` };
  });
  const ganttWindow = (() => {
    if (!ganttIssues.length) {
      const now = Date.now();
      return { start: new Date(now - 7 * 86400000).toISOString(), end: new Date(now + 14 * 86400000).toISOString() };
    }
    const starts = ganttIssues.map((g) => Date.parse(g.start)).filter((n) => Number.isFinite(n));
    const ends = ganttIssues.map((g) => Date.parse(g.end)).filter((n) => Number.isFinite(n));
    const min = Math.min(...starts) - 3 * 86400000;
    const max = Math.max(...ends) + 3 * 86400000;
    return { start: new Date(min).toISOString(), end: new Date(max).toISOString() };
  })();

  return (
    <div className="page">
      <PageHeader
        eyebrow={`${project.name} · ${project.identifier}`}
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
      {savingMessage ? (
        <div className="notice-bar" role="status"><span>{savingMessage}</span></div>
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
            <option value="none">None</option>
          </select>
          <select className="state-select" aria-label="Filter by status" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="all">Status: All</option>
            {states.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
          <select className="state-select" aria-label="Filter by assignee" value={assigneeFilter} onChange={(e) => setAssigneeFilter(e.target.value)}>
            <option value="all">Assignee: All</option>
            {assignees.map((entry) => {
              const name = entry.member.display_name || `${entry.member.first_name ?? ''} ${entry.member.last_name ?? ''}`.trim() || entry.member.email || entry.member.id;
              return <option key={entry.member.id} value={entry.member.id}>{name}</option>;
            })}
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
          {statusFilter !== 'all' ? <span className="filter-chip">Status: {stateMap.get(statusFilter)?.name ?? statusFilter} <button type="button" aria-label="Remove status filter" onClick={() => setStatusFilter('all')}><X size={12} aria-hidden="true" /></button></span> : null}
          {assigneeFilter !== 'all' ? <span className="filter-chip">Assignee: {membersById[assigneeFilter]?.member.display_name ?? assigneeFilter} <button type="button" aria-label="Remove assignee filter" onClick={() => setAssigneeFilter('all')}><X size={12} aria-hidden="true" /></button></span> : null}
          <button type="button" className="link-btn" onClick={resetFilters}>Clear all</button>
          <span className="muted" style={{ marginLeft: 'auto' }}>{filtered.length} of {issues.length} items</span>
        </div>
      ) : (
        <div className="row">
          <span className="muted"><Filter size={12} aria-hidden="true" style={{ display: 'inline', verticalAlign: '-2px', marginRight: 4 }} /> Showing {issues.length} work items</span>
        </div>
      )}

      {view === 'board' ? (
        <div className="board-wrap">
          {filtered.length === 0 && hasFilters ? (
            <EmptyBlock compact title="No matching work items" description="Try adjusting or clearing your filters." actionLabel="Clear filters" onAction={resetFilters} />
          ) : (
            <KanbanBoard
              id={`project-board-${project.id}`}
              columns={columns}
              cards={cards}
              subIssues={boardSubIssues}
              quickAdd
              onMove={(moved) => { void moveCard(moved); }}
              onCardOpen={(card) => {
                const issue = issues.find((i) => i.id === card.id);
                if (issue) openIssue(issue);
              }}
              onQuickAdd={(payload) => { void quickAdd(payload); }}
            />
          )}
        </div>
      ) : null}

      {view === 'list' ? (
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          {states.map((state) => {
            const group = boardGroups.visible.filter((i) => i.state_id === state.id);
            const groupCount = filtered.filter((i) => i.state_id === state.id).length;
            return (
              <div key={state.id} className="list-group">
                <div className="list-group-head">
                  <span aria-hidden="true" style={{ width: 9, height: 9, borderRadius: 99, background: state.color || 'var(--color-brand-500)', display: 'inline-block' }} />
                  <strong>{state.name}</strong>
                  <span className="muted">{groupCount}</span>
                </div>
                {group.length === 0 ? (
                  <div className="muted" style={{ padding: '10px 16px' }}>No work items in this state.</div>
                ) : (
                  group.map((issue) => {
                    const children = boardGroups.childrenByParent.get(issue.id) ?? [];
                    const expanded = expandedParents.has(issue.id);
                    const row = (item: PlaneIssue, className: string, onOpen: () => void) => {
                      const itemAssignee = (item.assignee_ids ?? [])[0] ? membersById[(item.assignee_ids ?? [])[0]] : undefined;
                      const itemName = itemAssignee ? (itemAssignee.member.display_name || `${itemAssignee.member.first_name ?? ''} ${itemAssignee.member.last_name ?? ''}`.trim() || itemAssignee.member.email || '') : '';
                      return (
                        <button type="button" className={className} onClick={onOpen}>
                          <span className="mono muted" style={{ width: 78, flex: 'none', fontSize: 11 }}>{project.identifier}-{item.sequence_id}</span>
                          <span className="row-title" style={{ flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.name}</span>
                          <PriorityBadge priority={priorityLabel(item.priority)} />
                          <span className="muted" style={{ width: 74, flex: 'none', fontSize: 11 }}>{item.target_date ? item.target_date.slice(5) : '—'}</span>
                          {itemName ? <AvatarChip name={itemName} /> : null}
                        </button>
                      );
                    };
                    return (
                      <div key={issue.id}>
                        <div className="wi-row-wrap">
                          {children.length ? (
                            <button
                              type="button"
                              className="wi-expand-btn"
                              aria-expanded={expanded}
                              aria-label={`${expanded ? 'Collapse' : 'Expand'} sub-issues for ${issue.name}`}
                              onClick={() => toggleParent(issue.id)}
                            >
                              <ChevronRight size={14} aria-hidden="true" className={`wi-chevron ${expanded ? 'wi-chevron-open' : ''}`} />
                            </button>
                          ) : (
                            <span className="wi-chevron-spacer" aria-hidden="true" />
                          )}
                          {row(issue, 'wi-row wi-row-main', () => openIssue(issue))}
                        </div>
                        {expanded
                          ? children.map((child) => (
                              <Fragment key={child.id}>{row(child, 'wi-row wi-row-child', () => openIssue(child))}</Fragment>
                            ))
                          : null}
                      </div>
                    );
                  })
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
                <th>State</th>
                <th>Priority</th>
                <th>Assignee</th>
                <th>Target date</th>
                <th>Created</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr><td colSpan={8} style={{ padding: 24, textAlign: 'center' }}><span className="muted">No work items match these filters.</span></td></tr>
              ) : (
                filtered.map((issue) => {
                  const state = stateMap.get(issue.state_id);
                  const assignee = (issue.assignee_ids ?? [])[0] ? membersById[(issue.assignee_ids ?? [])[0]] : undefined;
                  const name = assignee ? (assignee.member.display_name || `${assignee.member.first_name ?? ''} ${assignee.member.last_name ?? ''}`.trim() || assignee.member.email || '') : '';
                  return (
                    <tr
                      key={issue.id}
                      className={selectedRow === issue.id ? 'is-selected' : undefined}
                      onClick={() => setSelectedRow(issue.id)}
                      onDoubleClick={() => openIssue(issue)}
                    >
                      <td><input type="checkbox" aria-label={`Select ${project.identifier}-${issue.sequence_id}`} checked={selectedRow === issue.id} onChange={() => setSelectedRow(selectedRow === issue.id ? null : issue.id)} /></td>
                      <td className="mono" style={{ fontSize: 11 }}>{project.identifier}-{issue.sequence_id}</td>
                      <td>
                        <button type="button" className="table-title-btn" onClick={(e) => { e.stopPropagation(); openIssue(issue); }}>
                          {issue.name}
                        </button>
                      </td>
                      <td><StatusBadge status={state?.name ?? 'Backlog'} /></td>
                      <td><PriorityBadge priority={priorityLabel(issue.priority)} /></td>
                      <td>
                        {name ? (
                          <span className="row" style={{ gap: 6 }}>
                            <AvatarChip name={name} />
                            <span style={{ fontSize: 12 }}>{name}</span>
                          </span>
                        ) : (
                          <span className="muted">Unassigned</span>
                        )}
                      </td>
                      <td className="mono" style={{ fontSize: 11 }}>{issue.target_date ? issue.target_date.slice(0, 10) : '—'}</td>
                      <td className="mono" style={{ fontSize: 11 }}>{formatRelative(issue.created_at)}</td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      ) : null}

      {view === 'calendar' ? (
        <div className="ds-screen">
          {calendarIssues.length === 0 ? (
            <EmptyBlock compact title="No dated work items" description="Work items appear on the calendar once they have a start or target date." />
          ) : (
            <CalendarLayout
              id={`calendar-${project.id}`}
              date={calendarDate}
              selectedDate={calendarDate}
              view={calendarView}
              showWeekends
              todayDate={new Date().toISOString().slice(0, 10)}
              issues={calendarIssues}
              onViewChange={(next) => setCalendarView(next === 'week' ? 'week' : 'month')}
              onDateSelect={(next) => setCalendarDate(next)}
              onIssueSelect={({ id }) => {
                const issue = issues.find((i) => i.id === id);
                if (issue) openIssue(issue);
              }}
            />
          )}
        </div>
      ) : null}

      {view === 'timeline' ? (
        <div className="ds-screen">
          {ganttIssues.length === 0 ? (
            <EmptyBlock compact title="No work items to plot" description="Adjust your filters to see work items on the timeline." />
          ) : (
            <>
              <div className="row" style={{ marginBottom: 10 }}>
                <span className="muted">Zoom</span>
                {(['day', 'week', 'month'] as const).map((z) => (
                  <button key={z} type="button" className="view-tab" data-active={ganttZoom === z ? 'true' : undefined} onClick={() => setGanttZoom(z)} style={{ minHeight: 28 }}>
                    {z[0].toUpperCase() + z.slice(1)}
                  </button>
                ))}
              </div>
              <GanttChart
                id={`timeline-${project.id}`}
                rows={ganttIssues.map(({ issue, start, end }) => ({
                  id: issue.id,
                  label: `${project.identifier}-${issue.sequence_id} — ${issue.name}`,
                  start,
                  end,
                  laneId: 'work',
                }))}
                lanes={[{ id: 'work', name: 'Work items' }]}
                window={ganttWindow}
                zoom={ganttZoom}
                now={Date.now()}
                legend={[{ label: 'Work items', color: 'color.chart.series.1', value: ganttIssues.length }]}
                onBarSelect={(record) => {
                  const id = (record as { id?: string } | null)?.id;
                  const issue = issues.find((i) => i.id === id);
                  if (issue) openIssue(issue);
                }}
              />
            </>
          )}
        </div>
      ) : null}

      {createOpen ? (
        <CreateWorkItemModal
          states={states}
          members={assignees}
          membersById={membersById}
          onClose={() => setCreateOpen(false)}
          onSubmit={submitCreate}
        />
      ) : null}
    </div>
  );
}

interface MemberLike {
  member: { id: string; display_name?: string; first_name?: string; last_name?: string; email?: string };
}

function CreateWorkItemModal({
  states,
  members,
  membersById,
  onClose,
  onSubmit,
}: {
  states: PlaneState[];
  members: MemberLike[];
  membersById: Record<string, MemberLike>;
  onClose: () => void;
  onSubmit: (form: { title: string; description: string; stateId: string; priority: string; assigneeId: string | null }) => Promise<void>;
}) {
  const defaultState = states.find((s) => s.group === 'backlog') ?? states[0];
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [stateId, setStateId] = useState(defaultState?.id ?? '');
  const [priority, setPriority] = useState('medium');
  const [assigneeId, setAssigneeId] = useState('');
  const [touched, setTouched] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const titleError = touched && title.trim().length === 0;
  const stateError = touched && !stateId;

  return (
    <div className="modal-scrim" role="presentation" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal-panel" role="dialog" aria-modal="true" aria-labelledby="create-work-item-title">
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            setTouched(true);
            if (!title.trim() || !stateId) return;
            setSubmitting(true);
            try {
              await onSubmit({ title: title.trim(), description: description.trim(), stateId, priority, assigneeId: assigneeId || null });
            } finally {
              setSubmitting(false);
            }
          }}
        >
          <div className="sheet-head">
            <div style={{ flex: 1 }}>
              <div className="eyebrow" style={{ marginBottom: 2 }}>Work item</div>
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
                <select id="wi-status" className="field-input" value={stateId} aria-invalid={stateError} onChange={(e) => setStateId(e.target.value)}>
                  {states.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
                {stateError ? <span className="field-error">Select a state.</span> : null}
              </div>
              <div className="form-field">
                <label htmlFor="wi-priority">Priority</label>
                <select id="wi-priority" className="field-input" value={priority} onChange={(e) => setPriority(e.target.value)}>
                  {['urgent', 'high', 'medium', 'low', 'none'].map((p) => <option key={p} value={p}>{priorityLabel(p)}</option>)}
                </select>
              </div>
              <div className="form-field">
                <label htmlFor="wi-assignee">Assignee</label>
                <select id="wi-assignee" className="field-input" value={assigneeId} onChange={(e) => setAssigneeId(e.target.value)}>
                  <option value="">Unassigned</option>
                  {members.map((entry) => {
                    const m = entry.member;
                    const name = membersById[m.id]?.member.display_name || `${m.first_name ?? ''} ${m.last_name ?? ''}`.trim() || m.email || m.id;
                    return <option key={m.id} value={m.id}>{name}</option>;
                  })}
                </select>
              </div>
            </div>
          </div>
          <div className="sheet-foot">
            <span className="muted">Work item will be created in the current project.</span>
            <span className="row">
              <button type="button" className="btn-secondary" onClick={onClose}>Cancel</button>
              <button type="submit" className="btn-primary" disabled={submitting}>
                <Plus size={14} aria-hidden="true" /> {submitting ? 'Creating…' : 'Create work item'}
              </button>
            </span>
          </div>
        </form>
      </div>
    </div>
  );
}
