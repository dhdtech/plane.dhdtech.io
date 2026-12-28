import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowDownUp,
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Filter,
  GanttChart as GanttIcon,
  LayoutGrid,
  List,
  Plus,
  Save,
  Search,
  SlidersHorizontal,
  Table2,
  Trash2,
  X,
} from "lucide-react";
import { KanbanBoard } from "@ds/kanban-board/KanbanBoard";
import type { BoardCard, BoardColumn } from "@ds/core/kanban-board/core";
import { CalendarLayout } from "@ds/calendar-layout/CalendarLayout";
import { GanttChart } from "@ds/gantt-chart/GanttChart";
import { useApp } from "../app/context";
import { readPath, rememberWorkItemsPath } from "../app/router";
import {
  DEFAULT_DISPLAY,
  matchingSavedView,
  readSavedViews,
  recordViewUsage,
  savedViewUsageKey,
  viewStateKey,
  type DisplayOptions,
  type SavedWorkItemView,
  type SortField,
  type ViewMode,
} from "../app/views";
import { IssueDetailPage } from "./IssueDetailPage";
import { TicketTypeIcon } from "../components/TicketTypeIcon";
import {
  formatRelative,
  groupBySameStateParent,
  isOverdue,
  issueKey,
  parseProjectRoute,
  priorityLabel,
} from "../app/util";
import { usePlane } from "../app/workspace";
import {
  createIssue,
  getProjectBundle,
  getProjectEstimates,
  invalidateProjectCache,
  patchIssue,
  textToHtml,
} from "../api/data";
import type {
  PlaneCycle,
  PlaneEstimate,
  PlaneEstimatePoint,
  PlaneIssue,
  PlaneLabel,
  PlaneModule,
  PlanePage,
  PlaneProjectMember,
  PlaneState,
} from "../api/types";
import {
  AvatarChip,
  EmptyBlock,
  ErrorBlock,
  LoadingBlock,
  PageHeader,
  PriorityBadge,
  StatusBadge,
} from "../components/ui";

const VIEWS: Array<{ id: ViewMode; label: string; icon: React.ReactNode }> = [
  { id: "board", label: "Board", icon: <LayoutGrid size={13} aria-hidden="true" /> },
  { id: "list", label: "List", icon: <List size={13} aria-hidden="true" /> },
  { id: "table", label: "Spreadsheet", icon: <Table2 size={13} aria-hidden="true" /> },
  { id: "calendar", label: "Calendar", icon: <CalendarDays size={13} aria-hidden="true" /> },
  { id: "timeline", label: "Timeline", icon: <GanttIcon size={13} aria-hidden="true" /> },
];

interface BundleState {
  states: PlaneState[];
  issues: PlaneIssue[];
  labels: PlaneLabel[];
  members: PlaneProjectMember[];
  cycles: PlaneCycle[];
  modules: PlaneModule[];
  pages: PlanePage[];
}

const PRIORITY_ORDER: Record<string, number> = { urgent: 0, high: 1, medium: 2, low: 3, none: 4 };
const SORT_OPTIONS: Array<{ value: SortField; label: string }> = [
  { value: "updated", label: "Last updated" },
  { value: "title", label: "Title" },
  { value: "priority", label: "Priority" },
  { value: "assignee", label: "Assignee" },
  { value: "estimate", label: "Points" },
];

function parseAddressState(address: string) {
  const raw = typeof window === "undefined" ? "" : address;
  const queryIndex = raw.indexOf("?");
  const params = new URLSearchParams(queryIndex >= 0 ? raw.slice(queryIndex + 1) : "");
  const viewValue = params.get("view");
  const sortValue = params.get("sort");
  const dirValue = params.get("dir");
  const fallbackView: ViewMode =
    typeof window !== "undefined" && window.matchMedia("(max-width: 760px)").matches ? "list" : "board";
  const validView = VIEWS.some((entry) => entry.id === viewValue) ? (viewValue as ViewMode) : fallbackView;
  const validSort = SORT_OPTIONS.some((entry) => entry.value === sortValue) ? (sortValue as SortField) : "updated";
  const validDir: "asc" | "desc" = dirValue === "asc" ? "asc" : "desc";
  const displayParam = params.get("display");
  let display = DEFAULT_DISPLAY;
  if (displayParam) {
    const flags = new Set(displayParam.split(",").filter(Boolean));
    display = {
      showPriority: flags.has("priority"),
      showAssignee: flags.has("assignee"),
      showEstimate: flags.has("estimate"),
      showTargetDate: flags.has("target"),
      showTags: flags.has("labels"),
      density: flags.has("compact") ? "compact" : "comfortable",
    };
  }
  return {
    view: validView,
    query: params.get("q") ?? "",
    priorityFilter: params.get("priority") ?? "all",
    statusFilter: params.get("status") ?? "all",
    assigneeFilter: params.get("assignee") ?? "all",
    sortBy: validSort,
    sortDir: validDir,
    display,
  };
}

export function WorkItemsPage() {
  const { path, previewState, navigate, createSignal, clearCreateSignal, setPreviewState } = useApp();
  const { workspace, projects, membersById, ticketTypesById } = usePlane();
  const route = parseProjectRoute(path);
  const projectId = route.projectId ?? projects[0]?.id ?? null;
  const project = projects.find((p) => p.id === projectId) ?? projects[0] ?? null;

  const initialAddress = useRef(parseAddressState(path)).current;
  const [bundle, setBundle] = useState<BundleState | null>(null);
  const [loading, setLoading] = useState(true);
  const [failure, setFailure] = useState<string | null>(null);
  const [issues, setIssues] = useState<PlaneIssue[]>([]);
  const [estimates, setEstimates] = useState<PlaneEstimate[]>([]);
  const [view, setView] = useState<ViewMode>(initialAddress.view);
  const [query, setQuery] = useState(initialAddress.query);
  const [priorityFilter, setPriorityFilter] = useState(initialAddress.priorityFilter);
  const [statusFilter, setStatusFilter] = useState(initialAddress.statusFilter);
  const [assigneeFilter, setAssigneeFilter] = useState(initialAddress.assigneeFilter);
  const [createOpen, setCreateOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [savingMessage, setSavingMessage] = useState<string | null>(null);
  const [selectedRow, setSelectedRow] = useState<string | null>(null);
  const [selection, setSelection] = useState<Set<string>>(() => new Set());
  const [expandedParents, setExpandedParents] = useState<Set<string>>(() => new Set());
  const [calendarView, setCalendarView] = useState<"month" | "week">("month");
  const [calendarDate, setCalendarDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [ganttZoom, setGanttZoom] = useState<"day" | "week" | "month">("week");
  const [display, setDisplay] = useState<DisplayOptions>(initialAddress.display);
  const [displayOpen, setDisplayOpen] = useState(false);
  const [sortBy, setSortBy] = useState<SortField>(initialAddress.sortBy);
  const [sortDir, setSortDir] = useState<"asc" | "desc">(initialAddress.sortDir);
  const [alwaysShowStatuses, setAlwaysShowStatuses] = useState(() => {
    try {
      return localStorage.getItem("plane:board:always-show-statuses") !== "false";
    } catch {
      return true;
    }
  });
  const [expandedEmptyStatuses, setExpandedEmptyStatuses] = useState<Set<string>>(() => new Set());
  const [savedViews, setSavedViews] = useState<SavedWorkItemView[]>(() => readSavedViews(projectId));
  const [viewsOpen, setViewsOpen] = useState(false);
  const [viewName, setViewName] = useState("");
  const [bulkBusy, setBulkBusy] = useState(false);
  const [isMobile, setIsMobile] = useState(
    () => typeof window !== "undefined" && window.matchMedia("(max-width: 760px)").matches
  );
  const [mobileSheet, setMobileSheet] = useState<null | "filters" | "options">(null);
  const [mobileOptionsTab, setMobileOptionsTab] = useState<"sort" | "display" | "views">("sort");
  const [mobileLane, setMobileLane] = useState(0);
  const [expandedMobileParents, setExpandedMobileParents] = useState<Set<string>>(() => new Set());
  const [peekKey, setPeekKey] = useState<string | null>(() => {
    if (typeof window === "undefined") return null;
    const state = window.history.state as { planePeekKey?: string } | null;
    return typeof state?.planePeekKey === "string" ? state.planePeekKey : null;
  });
  const settingsProjectRef = useRef<string | null>(null);
  const lastUsageKeyRef = useRef<string | null>(null);
  const statePathRef = useRef(path);
  const pathSyncProjectRef = useRef(projectId);

  useEffect(() => {
    if (!project) return;
    // Wait for path-sync to rehydrate state when the URL changed externally (Back/Forward, project switch).
    if (statePathRef.current !== path) return;
    const params = new URLSearchParams();
    const defaultView: ViewMode = isMobile ? "list" : "board";
    if (view !== defaultView) params.set("view", view);
    if (query) params.set("q", query);
    if (priorityFilter !== "all") params.set("priority", priorityFilter);
    if (statusFilter !== "all") params.set("status", statusFilter);
    if (assigneeFilter !== "all") params.set("assignee", assigneeFilter);
    if (sortBy !== "updated") params.set("sort", sortBy);
    if (sortDir !== "desc") params.set("dir", sortDir);
    const displayFlags: string[] = [];
    if (display.showPriority) displayFlags.push("priority");
    if (display.showAssignee) displayFlags.push("assignee");
    if (display.showEstimate) displayFlags.push("estimate");
    if (display.showTargetDate) displayFlags.push("target");
    if (display.showTags) displayFlags.push("labels");
    if (display.density === "compact") displayFlags.push("compact");
    params.set("display", displayFlags.join(","));
    const queryString = params.toString();
    const nextPath = `/app/projects/${project.id}/work-items${queryString ? `?${queryString}` : ""}`;
    rememberWorkItemsPath(project.id, nextPath);
    const viewState = { view, query, priorityFilter, statusFilter, assigneeFilter, sortBy, sortDir, display };
    const matched = matchingSavedView(project.id, viewState);
    const usageKey = matched ? savedViewUsageKey(matched.id) : viewStateKey(viewState);
    const dedupeKey = `${project.id}:${usageKey}`;
    if (lastUsageKeyRef.current !== dedupeKey) {
      lastUsageKeyRef.current = dedupeKey;
      recordViewUsage(project.id, usageKey);
    }
    if (readPath() !== nextPath) {
      statePathRef.current = nextPath;
      navigate(nextPath, { replace: true });
    }
  }, [project, path, view, query, priorityFilter, statusFilter, assigneeFilter, sortBy, sortDir, display, navigate, isMobile]);

  useEffect(() => {
    if (!parseProjectRoute(path).isWorkItems) return;
    if (statePathRef.current === path) return;
    const address = parseAddressState(path);
    setView(address.view);
    setQuery(address.query);
    setPriorityFilter(address.priorityFilter);
    setStatusFilter(address.statusFilter);
    setAssigneeFilter(address.assigneeFilter);
    setSortBy(address.sortBy);
    setSortDir(address.sortDir);
    setDisplay(address.display);
    setSelection(new Set());
    setSelectedRow(null);
    setExpandedParents(new Set());
    setExpandedMobileParents(new Set());
    if (pathSyncProjectRef.current !== projectId) {
      pathSyncProjectRef.current = projectId;
      setMobileLane(0);
      setViewsOpen(false);
      setDisplayOpen(false);
      setMobileSheet(null);
    }
    const historyPeek = (window.history.state as { planePeekKey?: string } | null)?.planePeekKey;
    setPeekKey(typeof historyPeek === "string" ? historyPeek : null);
    statePathRef.current = path;
  }, [path, projectId]);

  useEffect(() => {
    const syncPeekFromHistory = () => {
      if (!parseProjectRoute(readPath()).isWorkItems) return;
      const state = window.history.state as Record<string, unknown> | null;
      const nextPeek = typeof state?.planePeekKey === "string" ? state.planePeekKey : null;
      if (!nextPeek && state && ("planePeekKey" in state || "planeReturnTo" in state)) {
        const { planePeekKey: _peek, planeReturnTo: _returnTo, ...rest } = state;
        window.history.replaceState(Object.keys(rest).length ? rest : null, "");
      }
      setPeekKey(nextPeek);
    };
    syncPeekFromHistory();
    window.addEventListener("popstate", syncPeekFromHistory);
    return () => window.removeEventListener("popstate", syncPeekFromHistory);
  }, []);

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
      const [data, projectEstimates] = await Promise.all([
        getProjectBundle(workspace.slug, project.id),
        getProjectEstimates(workspace.slug, project.id),
      ]);
      setBundle({
        states: data.states,
        issues: data.issues,
        labels: data.labels ?? [],
        members: data.members,
        cycles: data.cycles,
        modules: data.modules,
        pages: data.pages,
      });
      setEstimates(projectEstimates);
      setIssues(data.issues);
      setSavedViews(readSavedViews(project.id));
      const issueDates = data.issues
        .map((issue) => (issue.target_date || issue.start_date || issue.created_at || "").slice(0, 10))
        .filter((value) => /^\d{4}-\d{2}-\d{2}$/.test(value))
        .toSorted();
      if (issueDates.length) setCalendarDate(issueDates[issueDates.length - 1]);
    } catch (err) {
      setFailure(err instanceof Error ? err.message : "Could not load work items.");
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

  useEffect(() => {
    const media = window.matchMedia("(max-width: 760px)");
    const onChange = () => {
      const matches = media.matches;
      setIsMobile(matches);
      if (matches) {
        setDisplayOpen(false);
        setViewsOpen(false);
      } else {
        setMobileSheet(null);
      }
    };
    onChange();
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    if (!mobileSheet) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileSheet(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mobileSheet]);

  useEffect(() => {
    if (!project) return;
    try {
      const stored = localStorage.getItem(`plane:board:always-show-statuses:${project.id}`);
      if (stored !== null) setAlwaysShowStatuses(stored !== "false");
      settingsProjectRef.current = project.id;
    } catch {
      settingsProjectRef.current = project.id;
    }
  }, [project]);

  useEffect(() => {
    if (!project || settingsProjectRef.current !== project.id) return;
    try {
      localStorage.setItem("plane:board:always-show-statuses", String(alwaysShowStatuses));
      localStorage.setItem(`plane:board:always-show-statuses:${project.id}`, String(alwaysShowStatuses));
    } catch {
      /* storage unavailable */
    }
  }, [alwaysShowStatuses, project]);

  const states = bundle?.states ?? [];

  useEffect(() => {
    setMobileLane((current) => Math.max(0, Math.min(current, Math.max(0, states.length - 1))));
  }, [states.length]);

  useEffect(() => {
    setMobileLane(0);
  }, [view]);

  const labels = bundle?.labels ?? [];
  const labelMap = useMemo(() => new Map(labels.map((label) => [label.id, label.name])), [labels]);
  const stateMap = useMemo(() => new Map(states.map((s) => [s.id, s])), [states]);
  const projectMembers = useMemo(() => {
    if (!bundle) return [];
    const ids = new Set(bundle.members.map((m) => m.member));
    return Object.values(membersById).filter((m) => ids.has(m.member.id));
  }, [bundle, membersById]);
  const assignees = projectMembers.length ? projectMembers : Object.values(membersById);

  const estimatePoints = useMemo<PlaneEstimatePoint[]>(
    () => estimates.flatMap((estimate) => estimate.points ?? []),
    [estimates]
  );
  const estimatePointById = useMemo(() => new Map(estimatePoints.map((point) => [point.id, point])), [estimatePoints]);
  const memberNameFor = useCallback(
    (memberId: string | undefined) => {
      if (!memberId) return "";
      const entry = membersById[memberId];
      if (!entry) return "";
      const m = entry.member;
      return m.display_name || `${m.first_name ?? ""} ${m.last_name ?? ""}`.trim() || m.email || "";
    },
    [membersById]
  );
  const estimateText = useCallback(
    (issue: PlaneIssue) => {
      const raw = issue.estimate_point;
      if (raw === null || raw === undefined || raw === "") return "No points";
      if (typeof raw === "number") return Number.isFinite(raw) ? `${raw} pts` : "No points";
      const point = estimatePointById.get(raw);
      if (point?.value !== undefined && point.value !== null && String(point.value).trim() !== "") {
        return `${point.value} pts`;
      }
      const trimmed = raw.trim();
      return trimmed !== "" && Number.isFinite(Number(trimmed)) ? `${trimmed} pts` : "No points";
    },
    [estimatePointById]
  );
  const boardEstimate = useCallback(
    (issue: PlaneIssue) => {
      if (!display.showEstimate) return undefined;
      const text = estimateText(issue);
      return text === "No points" ? undefined : text;
    },
    [display.showEstimate, estimateText]
  );
  const ticketIcon = (typeId: string | null | undefined, size = 14) => (
    <TicketTypeIcon typeId={typeId} ticketTypesById={ticketTypesById} size={size} />
  );
  const estimatePointValue = useCallback(
    (issue: PlaneIssue) => {
      const raw = issue.estimate_point;
      if (raw === null || raw === undefined || raw === "") return -1;
      const point = typeof raw === "string" ? estimatePointById.get(raw) : undefined;
      const parsed = Number.parseFloat(point?.value ?? String(raw));
      return Number.isFinite(parsed) ? parsed : -1;
    },
    [estimatePointById]
  );

  const filtered = useMemo(
    () =>
      issues.filter((issue) => {
        const q = query.trim().toLowerCase();
        const key = project ? issueKey(project, issue) : "";
        if (q && !`${key} ${issue.name}`.toLowerCase().includes(q)) return false;
        if (priorityFilter !== "all" && (issue.priority ?? "none").toLowerCase() !== priorityFilter) return false;
        if (statusFilter !== "all" && issue.state_id !== statusFilter) return false;
        if (assigneeFilter !== "all" && !(issue.assignee_ids ?? []).includes(assigneeFilter)) return false;
        return true;
      }),
    [issues, query, priorityFilter, statusFilter, assigneeFilter, project]
  );

  const sortedFiltered = useMemo(() => {
    const dir = sortDir === "asc" ? 1 : -1;
    const priorityOf = (issue: PlaneIssue) =>
      PRIORITY_ORDER[(issue.priority ?? "none").toLowerCase()] ?? PRIORITY_ORDER.none;
    const assigneeOf = (issue: PlaneIssue) => memberNameFor((issue.assignee_ids ?? [])[0]).toLowerCase();
    return [...filtered].toSorted((a, b) => {
      let diff = 0;
      if (sortBy === "title") diff = a.name.localeCompare(b.name);
      else if (sortBy === "priority") diff = priorityOf(a) - priorityOf(b);
      else if (sortBy === "assignee") diff = assigneeOf(a).localeCompare(assigneeOf(b));
      else if (sortBy === "estimate") diff = estimatePointValue(a) - estimatePointValue(b);
      else diff = (a.updated_at ?? "").localeCompare(b.updated_at ?? "");
      if (diff === 0) diff = (a.sequence_id ?? 0) - (b.sequence_id ?? 0);
      return diff * dir;
    });
  }, [filtered, sortBy, sortDir, memberNameFor, estimatePointValue]);

  const boardGroups = useMemo(() => groupBySameStateParent(sortedFiltered), [sortedFiltered]);

  const openIssue = (issue: PlaneIssue) => {
    if (!project) return;
    const key = issueKey(project, issue);
    const currentPath = readPath() || `/app/projects/${project.id}/work-items`;
    const issuePath = `/app/projects/${project.id}/issues/${key}`;
    const canPeek =
      typeof window !== "undefined" && window.matchMedia("(pointer: fine) and (min-width: 768px)").matches && !isMobile;
    if (canPeek) {
      if (peekKey === key) return;
      const nextState = {
        ...(window.history.state ?? {}),
        planePeekKey: key,
        planeReturnTo: currentPath,
      };
      if (peekKey) {
        window.history.replaceState(nextState, "");
      } else {
        window.history.pushState(nextState, "", window.location.href);
      }
      setPeekKey(key);
    } else {
      navigate(issuePath, { state: { planeReturnTo: currentPath, planeReturnDepth: 0 } });
    }
  };

  const closePeek = useCallback(() => {
    const state = window.history.state as { planePeekKey?: string; planeReturnTo?: string } | null;
    setPeekKey(null);
    if (state?.planePeekKey && window.history.length > 1) {
      window.history.back();
      return;
    }
    if (state && ("planePeekKey" in state || "planeReturnTo" in state)) {
      const { planePeekKey: _peek, planeReturnTo: _returnTo, ...rest } = state;
      window.history.replaceState(Object.keys(rest).length ? rest : null, "");
    }
  }, []);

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
    const targetState = stateMap.get(moved.toColumnId);
    const affectedIds = new Set([issue.id, ...issues.filter((i) => i.parent_id === issue.id).map((i) => i.id)]);
    const previousStates = new Map(
      issues
        .filter((i) => affectedIds.has(i.id))
        .map((i) => [i.id, { state_id: i.state_id, state__group: i.state__group }] as const)
    );
    setIssues((prev) =>
      prev.map((i) =>
        affectedIds.has(i.id) ? { ...i, state_id: moved.toColumnId, state__group: targetState?.group } : i
      )
    );
    setSavingMessage(`Updating ${issueKey(project, issue)}…`);
    try {
      await patchIssue(workspace.slug, project.id, issue.id, { state_id: moved.toColumnId });
      invalidateProjectCache(project.id);
      setNotice(`${issueKey(project, issue)} moved to ${targetState?.name ?? "new state"}`);
    } catch (err) {
      setIssues((prev) =>
        prev.map((i) => {
          const previous = previousStates.get(i.id);
          return previous ? { ...i, ...previous } : i;
        })
      );
      setNotice(`Could not move ${issueKey(project, issue)}: ${err instanceof Error ? err.message : "request failed"}`);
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
      const created = await createIssue(workspace.slug, project.id, {
        name: label,
        state_id: payload.columnId,
        priority: "none",
      });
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
      setNotice(`Could not create work item: ${err instanceof Error ? err.message : "request failed"}`);
    }
  };

  const submitCreate = async (form: {
    title: string;
    description: string;
    stateId: string;
    priority: string;
    assigneeId: string | null;
    estimateId: string | null;
  }) => {
    if (!workspace || !project) return;
    try {
      const created = await createIssue(workspace.slug, project.id, {
        name: form.title,
        description_html: textToHtml(form.description) || "<p></p>",
        state_id: form.stateId,
        priority: form.priority,
        assignee_ids: form.assigneeId ? [form.assigneeId] : [],
        estimate_point: form.estimateId || null,
      });
      const next: PlaneIssue = {
        ...created,
        state_id: form.stateId,
        state__group: stateMap.get(form.stateId)?.group,
        assignee_ids: form.assigneeId ? [form.assigneeId] : [],
        estimate_point: form.estimateId,
      };
      setIssues((prev) => [next, ...prev]);
      invalidateProjectCache(project.id);
      setCreateOpen(false);
      setNotice(`Created ${issueKey(project, next)} — ${next.name}`);
    } catch (err) {
      setNotice(`Could not create work item: ${err instanceof Error ? err.message : "request failed"}`);
    }
  };

  const resetFilters = () => {
    setQuery("");
    setPriorityFilter("all");
    setStatusFilter("all");
    setAssigneeFilter("all");
  };

  const resetView = () => {
    resetFilters();
    setView("board");
    setSortBy("updated");
    setSortDir("desc");
    setDisplay(DEFAULT_DISPLAY);
  };

  const saveView = () => {
    if (!project) return;
    const name = viewName.trim();
    if (!name) {
      setNotice("Enter a name for the saved view.");
      return;
    }
    const next: SavedWorkItemView = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      name,
      view,
      query,
      priorityFilter,
      statusFilter,
      assigneeFilter,
      sortBy,
      sortDir,
      display,
    };
    const updated = [...savedViews.filter((entry) => entry.name !== name), next];
    setSavedViews(updated);
    try {
      localStorage.setItem(`plane:work-items:views:${project.id}`, JSON.stringify(updated));
    } catch {
      /* storage unavailable */
    }
    setViewName("");
    setNotice(`Saved view “${name}”.`);
  };

  const applyView = (entry: SavedWorkItemView) => {
    if (project) {
      const usageKey = savedViewUsageKey(entry.id);
      lastUsageKeyRef.current = `${project.id}:${usageKey}`;
      recordViewUsage(project.id, usageKey);
    }
    setView(entry.view);
    setQuery(entry.query);
    setPriorityFilter(entry.priorityFilter);
    setStatusFilter(entry.statusFilter);
    setAssigneeFilter(entry.assigneeFilter);
    setSortBy(entry.sortBy);
    setSortDir(entry.sortDir);
    setDisplay({ ...DEFAULT_DISPLAY, ...entry.display });
    setViewsOpen(false);
    setMobileSheet(null);
    setNotice(`Applied view “${entry.name}”.`);
  };

  const deleteView = (entryId: string) => {
    if (!project) return;
    const updated = savedViews.filter((entry) => entry.id !== entryId);
    setSavedViews(updated);
    try {
      localStorage.setItem(`plane:work-items:views:${project.id}`, JSON.stringify(updated));
    } catch {
      /* storage unavailable */
    }
  };

  const toggleSelection = (issueId: string) => {
    setSelection((prev) => {
      const next = new Set(prev);
      if (next.has(issueId)) next.delete(issueId);
      else next.add(issueId);
      return next;
    });
  };

  const toggleSelectAll = () => {
    setSelection((prev) =>
      prev.size === sortedFiltered.length ? new Set() : new Set(sortedFiltered.map((issue) => issue.id))
    );
  };

  const applyBulk = async (patch: Partial<PlaneIssue>, message: string) => {
    if (!workspace || !project || selection.size === 0) return;
    const ids = [...selection];
    setBulkBusy(true);
    let succeeded = 0;
    let failed = 0;
    const succeededIds = new Set<string>();
    for (const id of ids) {
      try {
        await patchIssue(workspace.slug, project.id, id, patch);
        succeeded += 1;
        succeededIds.add(id);
      } catch {
        failed += 1;
      }
    }
    const nextState = patch.state_id ? stateMap.get(patch.state_id) : null;
    setIssues((prev) => {
      const cascadedParents = new Set(prev.filter((issue) => succeededIds.has(issue.id)).map((issue) => issue.id));
      return prev.map((issue) => {
        if (succeededIds.has(issue.id)) {
          return patch.state_id ? { ...issue, ...patch, state__group: nextState?.group } : { ...issue, ...patch };
        }
        if (patch.state_id && issue.parent_id && cascadedParents.has(issue.parent_id)) {
          return { ...issue, state_id: patch.state_id, state__group: nextState?.group };
        }
        return issue;
      });
    });
    invalidateProjectCache(project.id);
    setSelection(new Set());
    setBulkBusy(false);
    setNotice(failed ? `${message}: ${succeeded} updated, ${failed} failed.` : `${message}: ${succeeded} updated.`);
  };

  const hasFilters = query !== "" || priorityFilter !== "all" || statusFilter !== "all" || assigneeFilter !== "all";
  const activeFilterCount =
    (priorityFilter !== "all" ? 1 : 0) + (statusFilter !== "all" ? 1 : 0) + (assigneeFilter !== "all" ? 1 : 0);
  const clearMobileFilters = () => {
    setPriorityFilter("all");
    setStatusFilter("all");
    setAssigneeFilter("all");
  };

  if (previewState === "loading" || loading) {
    return (
      <div className="page">
        <PageHeader
          eyebrow={project?.name ?? "Project"}
          title="Work items"
          subtitle="Track, triage and ship work across the project."
        />
        <LoadingBlock label="Loading work items…" rows={8} />
      </div>
    );
  }

  if (!project) {
    return (
      <div className="page">
        <PageHeader eyebrow={workspace?.name ?? "Workspace"} title="Work items" />
        <EmptyBlock
          title="No project selected"
          description="Create a project first to start tracking work items."
          actionLabel="Go to projects"
          onAction={() => navigate("/app/projects")}
        />
      </div>
    );
  }

  if (previewState === "error" || failure) {
    return (
      <div className="page">
        <PageHeader
          eyebrow={project.name}
          title="Work items"
          subtitle="Track, triage and ship work across the project."
        />
        <ErrorBlock
          message={failure ?? "Work items could not be loaded."}
          onRetry={() => {
            setPreviewState("ready");
            void load();
          }}
        />
      </div>
    );
  }

  if (previewState === "empty" || (!loading && issues.length === 0 && !hasFilters)) {
    return (
      <div className="page">
        <PageHeader
          eyebrow={project.name}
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
            estimatePoints={estimatePoints}
            onClose={() => setCreateOpen(false)}
            onSubmit={submitCreate}
          />
        ) : null}
      </div>
    );
  }

  const allColumns: BoardColumn[] = states.map((state) => ({
    id: state.id,
    label: state.name,
    state: state.group === "backlog" ? "queued" : state.group === "started" ? "running" : "",
    wipLimit: null,
    collapsed: false,
    count: sortedFiltered.filter((i) => i.state_id === state.id).length,
  }));
  const columns = allColumns.filter(
    (column) => alwaysShowStatuses || column.count > 0 || expandedEmptyStatuses.has(column.id)
  );
  const hiddenEmptyColumns = alwaysShowStatuses
    ? []
    : allColumns.filter((column) => column.count === 0 && !expandedEmptyStatuses.has(column.id));

  const cards: BoardCard[] = boardGroups.visible.map((issue) => {
    const assigneeId = (issue.assignee_ids ?? [])[0];
    const member = assigneeId ? membersById[assigneeId] : undefined;
    const name = member
      ? member.member.display_name ||
        `${member.member.first_name ?? ""} ${member.member.last_name ?? ""}`.trim() ||
        member.member.email
      : null;
    return {
      id: issue.id,
      label: issue.name,
      columnId: issue.state_id,
      laneId: null,
      order: issue.sort_order ?? 0,
      actor: member && name ? { id: member.member.id, name, avatar: null } : null,
      overdue: isOverdue(issue),
      blocked: false,
      leading: ticketIcon(issue.type_id, 16),
      estimate: boardEstimate(issue),
    };
  });
  const boardSubIssues = boardGroups.visible.flatMap((parent) =>
    (boardGroups.childrenByParent.get(parent.id) ?? []).map((child) => ({
      id: child.id,
      parentId: parent.id,
      label: `${project.identifier}-${child.sequence_id} ${child.name}`,
      done: stateMap.get(child.state_id)?.group === "completed",
      leading: ticketIcon(child.type_id, 14),
      estimate: boardEstimate(child),
    }))
  );

  const calendarIssues = sortedFiltered
    .map((issue) => {
      const dateValue = (issue.target_date || issue.start_date || issue.created_at || "").slice(0, 10);
      return {
        id: issue.id,
        label: `${project.identifier}-${issue.sequence_id} ${issue.name}`,
        date: dateValue,
        icon: ticketIcon(issue.type_id, 14),
      };
    })
    .filter((i) => /^\d{4}-\d{2}-\d{2}$/.test(i.date));

  const ganttIssues = sortedFiltered.map((issue) => {
    const created = (issue.created_at || new Date().toISOString()).slice(0, 10);
    const start = (issue.start_date || created).slice(0, 10);
    const endBase =
      issue.target_date || new Date(new Date(`${start}T00:00:00Z`).getTime() + 3 * 86400000).toISOString().slice(0, 10);
    const end = endBase < start ? start : endBase;
    return { issue, start: `${start}T00:00:00.000Z`, end: `${end}T00:00:00.000Z` };
  });
  const ganttRowIcons: Record<string, React.ReactNode> = {};
  const ganttBarLabels: Record<string, string> = {};
  for (const { issue } of ganttIssues) {
    ganttRowIcons[issue.id] = ticketIcon(issue.type_id, 14);
    ganttBarLabels[issue.id] = issue.name;
  }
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
    <div className="page wi-page">
      <PageHeader
        eyebrow={project.name}
        title="Work items"
        subtitle="Board, list, spreadsheet, calendar and timeline views of work items in the project."
        actions={
          <button type="button" className="btn-primary" onClick={() => setCreateOpen(true)}>
            <Plus size={14} aria-hidden="true" /> New work item
          </button>
        }
      />

      {notice ? (
        <div className="notice-bar" role="status">
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice(null)} aria-label="Dismiss notice">
            <X size={14} aria-hidden="true" />
          </button>
        </div>
      ) : null}
      {savingMessage ? (
        <div className="notice-bar" role="status">
          <span>{savingMessage}</span>
        </div>
      ) : null}

      {isMobile ? (
        <div className="wi-mobile-bar" role="group" aria-label="Work item toolbar">
          <div className="wi-mobile-row">
            <label className="wi-mobile-search">
              <Search size={16} aria-hidden="true" />
              <span className="sr-only" style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0 0 0 0)" }}>
                Search work items
              </span>
              <input
                type="search"
                aria-label="Search work items"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search work items…"
              />
              {query ? (
                <button
                  type="button"
                  className="wi-mobile-search-clear"
                  aria-label="Clear search"
                  onClick={() => setQuery("")}
                >
                  <X size={14} aria-hidden="true" />
                </button>
              ) : null}
            </label>
            <button
              type="button"
              className="wi-mobile-icon-btn"
              aria-label="Filters"
              title="Filters"
              aria-haspopup="dialog"
              aria-expanded={mobileSheet === "filters"}
              onClick={() => setMobileSheet("filters")}
            >
              <Filter size={17} aria-hidden="true" />
              {activeFilterCount > 0 ? (
                <span className="wi-mobile-badge" aria-hidden="true">
                  {activeFilterCount}
                </span>
              ) : null}
            </button>
            <button
              type="button"
              className="wi-mobile-icon-btn"
              aria-label="Options"
              title="Options"
              aria-haspopup="dialog"
              aria-expanded={mobileSheet === "options"}
              onClick={() => {
                setMobileOptionsTab("sort");
                setMobileSheet("options");
              }}
            >
              <SlidersHorizontal size={17} aria-hidden="true" />
            </button>
          </div>
          {activeFilterCount > 0 ? (
            <div className="wi-mobile-chips" role="group" aria-label="Active filters">
              {priorityFilter !== "all" ? (
                <span className="filter-chip wi-mobile-chip">
                  Priority: {priorityLabel(priorityFilter)}
                  <button
                    type="button"
                    aria-label="Remove priority filter"
                    onClick={() => setPriorityFilter("all")}
                  >
                    <X size={12} aria-hidden="true" />
                  </button>
                </span>
              ) : null}
              {statusFilter !== "all" ? (
                <span className="filter-chip wi-mobile-chip">
                  Status: {stateMap.get(statusFilter)?.name ?? statusFilter}
                  <button
                    type="button"
                    aria-label="Remove status filter"
                    onClick={() => setStatusFilter("all")}
                  >
                    <X size={12} aria-hidden="true" />
                  </button>
                </span>
              ) : null}
              {assigneeFilter !== "all" ? (
                <span className="filter-chip wi-mobile-chip">
                  Assignee: {membersById[assigneeFilter]?.member.display_name ?? assigneeFilter}
                  <button
                    type="button"
                    aria-label="Remove assignee filter"
                    onClick={() => setAssigneeFilter("all")}
                  >
                    <X size={12} aria-hidden="true" />
                  </button>
                </span>
              ) : null}
              <button type="button" className="filter-chip wi-mobile-chip-clear" onClick={clearMobileFilters}>
                Clear all
              </button>
            </div>
          ) : null}
        </div>
      ) : (
      <div className="wi-toolbar" role="group" aria-label="Work item toolbar">
        <div className="wi-toolbar-top">
          <div className="view-tabs wi-views" role="tablist" aria-label="Work item views">
            {VIEWS.map((v) => (
              <button
                key={v.id}
                type="button"
                role="tab"
                aria-selected={view === v.id}
                className="view-tab"
                data-active={view === v.id ? "true" : undefined}
                onClick={() => setView(v.id)}
              >
                {v.icon} {v.label}
              </button>
            ))}
          </div>
          <label className="wi-search">
            <Search size={16} aria-hidden="true" />
            <span
              className="sr-only"
              style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0 0 0 0)" }}
            >
              Search work items
            </span>
            <input
              type="text"
              aria-label="Search work items"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search work items…"
            />
            {query ? (
              <button type="button" className="wi-search-clear" aria-label="Clear search" onClick={() => setQuery("")}>
                <X size={14} aria-hidden="true" />
              </button>
            ) : null}
          </label>
          <div className="wi-actions" role="group" aria-label="View options">
            <button
              type="button"
              className="wi-control wi-action-btn"
              aria-expanded={displayOpen}
              onClick={() => {
                setDisplayOpen((v) => !v);
                setViewsOpen(false);
              }}
            >
              <SlidersHorizontal size={16} aria-hidden="true" /> Display
            </button>
            <button
              type="button"
              className="wi-control wi-action-btn"
              aria-expanded={viewsOpen}
              onClick={() => {
                setViewsOpen((v) => !v);
                setDisplayOpen(false);
              }}
            >
              <Save size={16} aria-hidden="true" /> Views
            </button>
          </div>
        </div>
        <div className="wi-toolbar-bottom">
          <div className="wi-filters" role="group" aria-label="Filter work items">
            <label className="wi-field">
              <span className="wi-field-label">Priority</span>
              <span className="wi-select-wrap">
                <select
                  className="wi-select"
                  aria-label="Filter by priority"
                  value={priorityFilter}
                  onChange={(e) => setPriorityFilter(e.target.value)}
                >
                  <option value="all">All priorities</option>
                  <option value="urgent">Urgent</option>
                  <option value="high">High</option>
                  <option value="medium">Medium</option>
                  <option value="low">Low</option>
                  <option value="none">None</option>
                </select>
                <ChevronDown className="wi-select-chevron" size={16} aria-hidden="true" />
              </span>
            </label>
            <label className="wi-field">
              <span className="wi-field-label">Status</span>
              <span className="wi-select-wrap">
                <select
                  className="wi-select"
                  aria-label="Filter by status"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                >
                  <option value="all">All statuses</option>
                  {states.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
                <ChevronDown className="wi-select-chevron" size={16} aria-hidden="true" />
              </span>
            </label>
            <label className="wi-field">
              <span className="wi-field-label">Assignee</span>
              <span className="wi-select-wrap">
                <select
                  className="wi-select"
                  aria-label="Filter by assignee"
                  value={assigneeFilter}
                  onChange={(e) => setAssigneeFilter(e.target.value)}
                >
                  <option value="all">All assignees</option>
                  {assignees.map((entry) => {
                    const name =
                      entry.member.display_name ||
                      `${entry.member.first_name ?? ""} ${entry.member.last_name ?? ""}`.trim() ||
                      entry.member.email ||
                      entry.member.id;
                    return (
                      <option key={entry.member.id} value={entry.member.id}>
                        {name}
                      </option>
                    );
                  })}
                </select>
                <ChevronDown className="wi-select-chevron" size={16} aria-hidden="true" />
              </span>
            </label>
          </div>
          <div className="wi-sort" role="group" aria-label="Sort work items">
            <label className="wi-field wi-sort-field">
              <span className="wi-field-label">Sort by</span>
              <span className="wi-select-wrap">
                <select
                  className="wi-select"
                  aria-label="Sort work items by"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortField)}
                >
                  {SORT_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
                <ChevronDown className="wi-select-chevron" size={16} aria-hidden="true" />
              </span>
            </label>
            <button
              type="button"
              className="wi-control wi-icon-control"
              aria-label={`Sort ${sortDir === "asc" ? "descending" : "ascending"}`}
              title="Reverse sort order"
              onClick={() => setSortDir((d) => (d === "asc" ? "desc" : "asc"))}
            >
              <ArrowDownUp size={16} aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
      )}

      {!isMobile && displayOpen ? (
        <div className="card stack" style={{ gap: 10 }}>
          <div className="row" style={{ justifyContent: "space-between" }}>
            <strong style={{ fontSize: 12 }}>Display options</strong>
            <button
              type="button"
              className="icon-btn"
              aria-label="Close display options"
              onClick={() => setDisplayOpen(false)}
            >
              <X size={14} aria-hidden="true" />
            </button>
          </div>
          <div className="row" style={{ gap: 14, flexWrap: "wrap" }}>
            <label className="row" style={{ gap: 6 }}>
              <input
                type="checkbox"
                checked={display.showPriority}
                onChange={(e) => setDisplay((d) => ({ ...d, showPriority: e.target.checked }))}
              />{" "}
              Show priority
            </label>
            <label className="row" style={{ gap: 6 }}>
              <input
                type="checkbox"
                checked={display.showAssignee}
                onChange={(e) => setDisplay((d) => ({ ...d, showAssignee: e.target.checked }))}
              />{" "}
              Show assignee
            </label>
            <label className="row" style={{ gap: 6 }}>
              <input
                type="checkbox"
                checked={display.showEstimate}
                onChange={(e) => setDisplay((d) => ({ ...d, showEstimate: e.target.checked }))}
              />{" "}
              Show points
            </label>
            <label className="row" style={{ gap: 6 }}>
              <input
                type="checkbox"
                checked={display.showTargetDate}
                onChange={(e) => setDisplay((d) => ({ ...d, showTargetDate: e.target.checked }))}
              />{" "}
              Show target date
            </label>
            <label className="row" style={{ gap: 6 }}>
              <input
                type="checkbox"
                checked={display.showTags}
                onChange={(e) => setDisplay((d) => ({ ...d, showTags: e.target.checked }))}
              />{" "}
              Show labels
            </label>
          </div>
          <div className="row" style={{ gap: 14, flexWrap: "wrap" }}>
            <label className="row" style={{ gap: 6 }}>
              Density
              <select
                className="state-select"
                value={display.density}
                onChange={(e) => setDisplay((d) => ({ ...d, density: e.target.value as DisplayOptions["density"] }))}
              >
                <option value="comfortable">Comfortable</option>
                <option value="compact">Compact</option>
              </select>
            </label>
            <label className="row" style={{ gap: 6 }}>
              <input
                type="checkbox"
                checked={alwaysShowStatuses}
                onChange={(e) => setAlwaysShowStatuses(e.target.checked)}
              />{" "}
              Always show statuses even if empty
            </label>
          </div>
        </div>
      ) : null}

      {!isMobile && viewsOpen ? (
        <div className="card stack" style={{ gap: 10 }}>
          <div className="row" style={{ justifyContent: "space-between" }}>
            <strong style={{ fontSize: 12 }}>Saved views</strong>
            <button
              type="button"
              className="icon-btn"
              aria-label="Close saved views"
              onClick={() => setViewsOpen(false)}
            >
              <X size={14} aria-hidden="true" />
            </button>
          </div>
          <div className="row" style={{ gap: 8, flexWrap: "wrap" }}>
            <input
              className="field-input"
              style={{ maxWidth: 260 }}
              aria-label="Saved view name"
              placeholder="View name"
              value={viewName}
              onChange={(e) => setViewName(e.target.value)}
            />
            <button type="button" className="btn-primary" onClick={saveView}>
              <Save size={14} aria-hidden="true" /> Save current view
            </button>
            <button type="button" className="btn-secondary" onClick={resetView}>
              Reset view
            </button>
          </div>
          {savedViews.length === 0 ? (
            <span className="muted">
              No saved views yet. Save the current view, filters, sort and display to reuse it.
            </span>
          ) : (
            <div className="stack" style={{ gap: 6 }}>
              {savedViews.map((entry) => (
                <div key={entry.id} className="row" style={{ justifyContent: "space-between", gap: 8 }}>
                  <button type="button" className="link-btn" onClick={() => applyView(entry)}>
                    {entry.name}
                  </button>
                  <button
                    type="button"
                    className="icon-btn"
                    aria-label={`Delete saved view ${entry.name}`}
                    onClick={() => deleteView(entry.id)}
                  >
                    <Trash2 size={14} aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : null}

      {selection.size > 0 ? (
        <div className="card row" style={{ gap: 8, flexWrap: "wrap", alignItems: "center" }}>
          <strong style={{ fontSize: 12 }}>{selection.size} selected</strong>
          <select
            className="state-select"
            aria-label="Bulk set status"
            disabled={bulkBusy}
            defaultValue=""
            onChange={(e) => {
              if (e.target.value) {
                void applyBulk({ state_id: e.target.value }, "Updated status");
                e.target.value = "";
              }
            }}
          >
            <option value="">Set status…</option>
            {states.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
          <select
            className="state-select"
            aria-label="Bulk set priority"
            disabled={bulkBusy}
            defaultValue=""
            onChange={(e) => {
              if (e.target.value) {
                void applyBulk({ priority: e.target.value }, "Updated priority");
                e.target.value = "";
              }
            }}
          >
            <option value="">Set priority…</option>
            {["urgent", "high", "medium", "low", "none"].map((p) => (
              <option key={p} value={p}>
                {priorityLabel(p)}
              </option>
            ))}
          </select>
          <select
            className="state-select"
            aria-label="Bulk set assignee"
            disabled={bulkBusy}
            defaultValue=""
            onChange={(e) => {
              const value = e.target.value;
              e.target.value = "";
              if (!value) return;
              if (value === "__unassigned__") {
                if (
                  !window.confirm(
                    `Remove assignee from ${selection.size} selected work item${selection.size === 1 ? "" : "s"}?`
                  )
                )
                  return;
                void applyBulk({ assignee_ids: [] }, "Cleared assignee");
                return;
              }
              void applyBulk({ assignee_ids: [value] }, "Updated assignee");
            }}
          >
            <option value="">Set assignee…</option>
            <option value="__unassigned__">Unassigned</option>
            {assignees.map((entry) => (
              <option key={entry.member.id} value={entry.member.id}>
                {memberNameFor(entry.member.id) || entry.member.id}
              </option>
            ))}
          </select>
          <select
            className="state-select"
            aria-label="Bulk set points"
            disabled={bulkBusy}
            defaultValue=""
            onChange={(e) => {
              if (e.target.value) {
                void applyBulk({ estimate_point: e.target.value }, "Updated points");
                e.target.value = "";
              }
            }}
          >
            <option value="">Set points…</option>
            {estimatePoints.map((point) => (
              <option key={point.id} value={point.id}>
                {point.value} pts
              </option>
            ))}
          </select>
          <button
            type="button"
            className="btn-secondary"
            disabled={bulkBusy}
            onClick={() => {
              if (
                !window.confirm(
                  `Clear points from ${selection.size} selected work item${selection.size === 1 ? "" : "s"}?`
                )
              )
                return;
              void applyBulk({ estimate_point: null }, "Cleared points");
            }}
          >
            Clear points
          </button>
          <button type="button" className="link-btn" onClick={() => setSelection(new Set())}>
            Clear selection
          </button>
        </div>
      ) : null}

      {!isMobile ? (
      hasFilters ? (
        <div className="row wi-filter-summary">
          {query ? (
            <span className="filter-chip">
              Search: {query}{" "}
              <button type="button" aria-label="Remove search filter" onClick={() => setQuery("")}>
                <X size={12} aria-hidden="true" />
              </button>
            </span>
          ) : null}
          {priorityFilter !== "all" ? (
            <span className="filter-chip">
              Priority: {priorityFilter}{" "}
              <button type="button" aria-label="Remove priority filter" onClick={() => setPriorityFilter("all")}>
                <X size={12} aria-hidden="true" />
              </button>
            </span>
          ) : null}
          {statusFilter !== "all" ? (
            <span className="filter-chip">
              Status: {stateMap.get(statusFilter)?.name ?? statusFilter}{" "}
              <button type="button" aria-label="Remove status filter" onClick={() => setStatusFilter("all")}>
                <X size={12} aria-hidden="true" />
              </button>
            </span>
          ) : null}
          {assigneeFilter !== "all" ? (
            <span className="filter-chip">
              Assignee: {membersById[assigneeFilter]?.member.display_name ?? assigneeFilter}{" "}
              <button type="button" aria-label="Remove assignee filter" onClick={() => setAssigneeFilter("all")}>
                <X size={12} aria-hidden="true" />
              </button>
            </span>
          ) : null}
          <button type="button" className="link-btn" onClick={resetFilters}>
            Clear filters
          </button>
          <span className="muted" style={{ marginLeft: "auto" }}>
            {sortedFiltered.length} of {issues.length} items
          </span>
        </div>
      ) : (
        <div className="row">
          <span className="muted">
            <Filter size={12} aria-hidden="true" style={{ display: "inline", verticalAlign: "-2px", marginRight: 4 }} />{" "}
            Showing {issues.length} work items
          </span>
        </div>
      )
      ) : null}

      {!isMobile && hiddenEmptyColumns.length > 0 ? (
        <div className="row" style={{ gap: 6, flexWrap: "wrap" }}>
          <span className="muted" style={{ fontSize: 11 }}>
            Empty statuses:
          </span>
          {hiddenEmptyColumns.map((column) => (
            <button
              key={column.id}
              type="button"
              className="report-chip"
              onClick={() => setExpandedEmptyStatuses((prev) => new Set(prev).add(column.id))}
            >
              {column.label} (0)
            </button>
          ))}
        </div>
      ) : null}

      {view === "board" ? (
        <div className="board-wrap">
          {sortedFiltered.length === 0 && hasFilters ? (
            <EmptyBlock
              compact
              title="No matching work items"
              description="Try adjusting or clearing your filters."
              actionLabel="Clear filters"
              onAction={resetFilters}
            />
          ) : isMobile ? (
            <div className="mobile-board" role="region" aria-label="Work items board">
              {columns.length === 0 ? (
                <EmptyBlock
                  compact
                  title="No statuses to show"
                  description="Turn on Always show statuses or add a work item."
                />
              ) : (
                <>
                  {(() => {
                    const activeIndex = Math.max(0, Math.min(mobileLane, columns.length - 1));
                    const activeColumn = columns[activeIndex];
                    const laneIssues = boardGroups.visible.filter((issue) => issue.state_id === activeColumn.id);
                    const childMap = boardGroups.childrenByParent;
                    const laneLabel = `${String(activeIndex + 1).padStart(2, "0")} / ${String(columns.length).padStart(2, "0")} · ${activeColumn.label}`;
                    return (
                      <>
                        <div className="row" style={{ justifyContent: "space-between", gap: 8 }}>
                          <select
                            className="state-select"
                            aria-label="Select status lane"
                            value={activeColumn.id}
                            onChange={(e) =>
                              setMobileLane(
                                Math.max(
                                  0,
                                  columns.findIndex((c) => c.id === e.target.value)
                                )
                              )
                            }
                          >
                            {columns.map((column) => (
                              <option key={column.id} value={column.id}>
                                {column.label} ({column.count})
                              </option>
                            ))}
                          </select>
                          <div className="row" style={{ gap: 6 }}>
                            <button
                              type="button"
                              className="icon-btn"
                              aria-label="Previous status lane"
                              disabled={activeIndex === 0}
                              onClick={() => setMobileLane(activeIndex - 1)}
                            >
                              <ChevronLeft size={16} aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              className="icon-btn"
                              aria-label="Next status lane"
                              disabled={activeIndex === columns.length - 1}
                              onClick={() => setMobileLane(activeIndex + 1)}
                            >
                              <ChevronRight size={16} aria-hidden="true" />
                            </button>
                          </div>
                        </div>
                        <div
                          className="row"
                          style={{ justifyContent: "center", gap: 6 }}
                          role="status"
                          aria-live="polite"
                        >
                          <strong style={{ fontSize: 12 }}>{laneLabel}</strong>
                        </div>
                        <div className="row" style={{ justifyContent: "center", gap: 6 }} aria-label="Status lanes">
                          {columns.map((column, index) => (
                            <button
                              key={column.id}
                              type="button"
                              className="mobile-lane-dot"
                              aria-label={`Go to ${column.label}`}
                              aria-current={index === activeIndex ? "true" : undefined}
                              onClick={() => setMobileLane(index)}
                            />
                          ))}
                        </div>
                        <section className="mobile-lane" aria-label={activeColumn.label}>
                          {laneIssues.length === 0 ? (
                            <span className="muted">No work items in this status.</span>
                          ) : (
                            laneIssues.map((issue) => {
                              const childIssues = childMap.get(issue.id) ?? [];
                              const expanded = expandedMobileParents.has(issue.id);
                              const assignee = memberNameFor((issue.assignee_ids ?? [])[0]);
                              const estimate = boardEstimate(issue);
                              return (
                                <article key={issue.id} className="mobile-card">
                                  <button type="button" className="mobile-card-main" onClick={() => openIssue(issue)}>
                                    <span className="mono muted ticket-key" style={{ fontSize: 10 }}>
                                      {ticketIcon(issue.type_id, 14)}
                                      {project.identifier}-{issue.sequence_id}
                                    </span>
                                    <span className="row-title" style={{ fontSize: 13, fontWeight: 600 }}>
                                      {issue.name}
                                    </span>
                                    <span className="row" style={{ gap: 6, flexWrap: "wrap" }}>
                                      {display.showPriority ? (
                                        <PriorityBadge priority={priorityLabel(issue.priority)} />
                                      ) : null}
                                      {estimate ? (
                                        <span className="muted" style={{ fontSize: 11 }}>
                                          {estimate}
                                        </span>
                                      ) : null}
                                      {display.showAssignee && assignee ? (
                                        <span className="muted" style={{ fontSize: 11 }}>
                                          {assignee}
                                        </span>
                                      ) : null}
                                    </span>
                                  </button>
                                  <div className="row" style={{ justifyContent: "space-between", gap: 8 }}>
                                    {childIssues.length > 0 ? (
                                      <button
                                        type="button"
                                        className="link-btn"
                                        aria-expanded={expanded}
                                        onClick={() =>
                                          setExpandedMobileParents((prev) => {
                                            const next = new Set(prev);
                                            if (next.has(issue.id)) next.delete(issue.id);
                                            else next.add(issue.id);
                                            return next;
                                          })
                                        }
                                      >
                                        {expanded ? "Hide" : "Show"} {childIssues.length} sub-issue
                                        {childIssues.length === 1 ? "" : "s"}
                                      </button>
                                    ) : (
                                      <span />
                                    )}
                                    <select
                                      className="state-select"
                                      aria-label={`Move ${project.identifier}-${issue.sequence_id} to status`}
                                      value={issue.state_id}
                                      onChange={(e) => {
                                        const target = allColumns.find((c) => c.id === e.target.value);
                                        if (target)
                                          void moveCard({
                                            cardId: issue.id,
                                            fromColumnId: issue.state_id,
                                            toColumnId: target.id,
                                          });
                                      }}
                                    >
                                      {allColumns.map((column) => (
                                        <option key={column.id} value={column.id}>
                                          {column.label}
                                        </option>
                                      ))}
                                    </select>
                                  </div>
                                  {expanded
                                    ? childIssues.map((child) => (
                                        <button
                                          key={child.id}
                                          type="button"
                                          className="mobile-sub-issue"
                                          onClick={() => openIssue(child)}
                                        >
                                          <span className="mono muted ticket-key" style={{ fontSize: 10 }}>
                                            {ticketIcon(child.type_id, 14)}
                                            {project.identifier}-{child.sequence_id}
                                          </span>
                                          <span>{child.name}</span>
                                        </button>
                                      ))
                                    : null}
                                </article>
                              );
                            })
                          )}
                        </section>
                      </>
                    );
                  })()}
                </>
              )}
            </div>
          ) : (
            <KanbanBoard
              id={`project-board-${project.id}`}
              columns={columns}
              cards={cards}
              subIssues={boardSubIssues}
              quickAdd
              onMove={(moved) => {
                void moveCard(moved);
              }}
              onCardOpen={(card) => {
                const issue = issues.find((i) => i.id === card.id);
                if (issue) openIssue(issue);
              }}
              onQuickAdd={(payload) => {
                void quickAdd(payload);
              }}
            />
          )}
        </div>
      ) : null}

      {view === "list" ? (
        <div className="card" style={{ padding: 0, overflow: "hidden" }}>
          {states.map((state) => {
            const group = boardGroups.visible.filter((i) => i.state_id === state.id);
            const groupCount = sortedFiltered.filter((i) => i.state_id === state.id).length;
            return (
              <div key={state.id} className="list-group">
                <div className="list-group-head">
                  <span
                    aria-hidden="true"
                    style={{
                      width: 9,
                      height: 9,
                      borderRadius: 99,
                      background: state.color || "var(--color-brand-500)",
                      display: "inline-block",
                    }}
                  />
                  <strong>{state.name}</strong>
                  <span className="muted">{groupCount}</span>
                </div>
                {group.length === 0 ? (
                  <div className="muted" style={{ padding: "10px 16px" }}>
                    No work items in this state.
                  </div>
                ) : (
                  group.map((issue) => {
                    const children = boardGroups.childrenByParent.get(issue.id) ?? [];
                    const expanded = expandedParents.has(issue.id);
                    const row = (item: PlaneIssue, className: string, onOpen: () => void) => {
                      const itemName = memberNameFor((item.assignee_ids ?? [])[0]);
                      return (
                        <button type="button" className={className} onClick={onOpen}>
                          <span className="mono muted ticket-key" style={{ minWidth: 78, flex: "none", fontSize: 11 }}>
                            {ticketIcon(item.type_id, 14)}
                            {project.identifier}-{item.sequence_id}
                          </span>
                          <span className="row-title wi-row-title">
                            {item.name}
                          </span>
                          {display.showPriority ? <PriorityBadge priority={priorityLabel(item.priority)} /> : null}
                          {display.showEstimate ? (
                            <span className="muted" style={{ fontSize: 11, whiteSpace: "nowrap" }}>
                              {estimateText(item)}
                            </span>
                          ) : null}
                          {display.showTargetDate ? (
                            <span className="muted" style={{ width: 74, flex: "none", fontSize: 11 }}>
                              {item.target_date ? item.target_date.slice(5) : "—"}
                            </span>
                          ) : null}
                          {display.showTags && (item.label_ids ?? []).length ? (
                            <span className="muted" style={{ fontSize: 11, whiteSpace: "nowrap" }}>
                              {(item.label_ids ?? []).map((id) => labelMap.get(id) ?? "Unavailable label").join(", ")}
                            </span>
                          ) : null}
                          {display.showAssignee && itemName ? <AvatarChip name={itemName} /> : null}
                        </button>
                      );
                    };
                    return (
                      <div key={issue.id}>
                        <div className="wi-row-wrap">
                          <input
                            type="checkbox"
                            className="wi-row-check"
                            aria-label={`Select ${project.identifier}-${issue.sequence_id}`}
                            checked={selection.has(issue.id)}
                            onChange={() => toggleSelection(issue.id)}
                          />
                          {children.length ? (
                            <button
                              type="button"
                              className="wi-expand-btn"
                              aria-expanded={expanded}
                              aria-label={`${expanded ? "Collapse" : "Expand"} sub-issues for ${issue.name}`}
                              onClick={() => toggleParent(issue.id)}
                            >
                              <ChevronRight
                                size={14}
                                aria-hidden="true"
                                className={`wi-chevron ${expanded ? "wi-chevron-open" : ""}`}
                              />
                            </button>
                          ) : (
                            <span className="wi-chevron-spacer" aria-hidden="true" />
                          )}
                          {row(issue, `wi-row wi-row-main ${display.density === "compact" ? "is-compact" : ""}`, () =>
                            openIssue(issue)
                          )}
                        </div>
                        {expanded
                          ? children.map((child) => (
                              <Fragment key={child.id}>
                                {row(
                                  child,
                                  `wi-row wi-row-child ${display.density === "compact" ? "is-compact" : ""}`,
                                  () => openIssue(child)
                                )}
                              </Fragment>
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

      {view === "table" ? (
        <div className="table-wrap">
          <table className="wi-table">
            <thead>
              <tr>
                <th style={{ width: 34 }}>
                  <input
                    type="checkbox"
                    aria-label="Select all work items"
                    checked={sortedFiltered.length > 0 && selection.size === sortedFiltered.length}
                    onChange={toggleSelectAll}
                  />
                </th>
                <th>ID</th>
                <th>Title</th>
                <th>State</th>
                {display.showPriority ? <th>Priority</th> : null}
                {display.showEstimate ? <th>Points</th> : null}
                {display.showAssignee ? <th>Assignee</th> : null}
                {display.showTargetDate ? <th>Target date</th> : null}
                <th>Created</th>
              </tr>
            </thead>
            <tbody>
              {sortedFiltered.length === 0 ? (
                <tr>
                  <td colSpan={9} style={{ padding: 24, textAlign: "center" }}>
                    <span className="muted">No work items match these filters.</span>
                  </td>
                </tr>
              ) : (
                sortedFiltered.map((issue) => {
                  const state = stateMap.get(issue.state_id);
                  const name = memberNameFor((issue.assignee_ids ?? [])[0]);
                  return (
                    <tr
                      key={issue.id}
                      tabIndex={0}
                      className={
                        `${selectedRow === issue.id ? "is-selected" : ""} ${display.density === "compact" ? "is-compact" : ""}`.trim() ||
                        undefined
                      }
                      onClick={() => {
                        setSelectedRow(issue.id);
                        openIssue(issue);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          openIssue(issue);
                        }
                      }}
                    >
                      <td>
                        <input
                          type="checkbox"
                          aria-label={`Select ${project.identifier}-${issue.sequence_id}`}
                          checked={selection.has(issue.id)}
                          onChange={() => toggleSelection(issue.id)}
                          onClick={(e) => e.stopPropagation()}
                        />
                      </td>
                      <td className="mono" style={{ fontSize: 11 }}>
                        <span className="ticket-key">
                          {ticketIcon(issue.type_id, 14)}
                          {project.identifier}-{issue.sequence_id}
                        </span>
                      </td>
                      <td>
                        <button
                          type="button"
                          className="table-title-btn"
                          onClick={(e) => {
                            e.stopPropagation();
                            openIssue(issue);
                          }}
                        >
                          {issue.name}
                        </button>
                      </td>
                      <td>
                        <StatusBadge status={state?.name ?? "Backlog"} color={state?.color} />
                      </td>
                      {display.showPriority ? (
                        <td>
                          <PriorityBadge priority={priorityLabel(issue.priority)} />
                        </td>
                      ) : null}
                      {display.showEstimate ? (
                        <td className="mono" style={{ fontSize: 11 }}>
                          {estimateText(issue)}
                        </td>
                      ) : null}
                      {display.showAssignee ? (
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
                      ) : null}
                      {display.showTargetDate ? (
                        <td className="mono" style={{ fontSize: 11 }}>
                          {issue.target_date ? issue.target_date.slice(0, 10) : "—"}
                        </td>
                      ) : null}
                      <td className="mono" style={{ fontSize: 11 }}>
                        {formatRelative(issue.created_at)}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      ) : null}

      {view === "calendar" ? (
        <div className="ds-screen">
          {calendarIssues.length === 0 ? (
            <EmptyBlock
              compact
              title="No dated work items"
              description="Work items appear on the calendar once they have a start or target date."
            />
          ) : (
            <CalendarLayout
              id={`calendar-${project.id}`}
              date={calendarDate}
              selectedDate={calendarDate}
              view={calendarView}
              showWeekends
              todayDate={new Date().toISOString().slice(0, 10)}
              issues={calendarIssues}
              onViewChange={(next) => setCalendarView(next === "week" ? "week" : "month")}
              onDateSelect={(next) => setCalendarDate(next)}
              onIssueSelect={({ id }) => {
                const issue = issues.find((i) => i.id === id);
                if (issue) openIssue(issue);
              }}
            />
          )}
        </div>
      ) : null}

      {view === "timeline" ? (
        <div className="ds-screen">
          {ganttIssues.length === 0 ? (
            <EmptyBlock
              compact
              title="No work items to plot"
              description="Adjust your filters to see work items on the timeline."
            />
          ) : (
            <>
              <div className="row" style={{ marginBottom: 10 }}>
                <span className="muted">Zoom</span>
                {(["day", "week", "month"] as const).map((z) => (
                  <button
                    key={z}
                    type="button"
                    className="view-tab"
                    data-active={ganttZoom === z ? "true" : undefined}
                    onClick={() => setGanttZoom(z)}
                    style={{ minHeight: 28 }}
                  >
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
                  laneId: "work",
                }))}
                lanes={[{ id: "work", name: "Work items" }]}
                window={ganttWindow}
                rowIcons={ganttRowIcons}
                barLabels={ganttBarLabels}
                zoom={ganttZoom}
                now={Date.now()}
                legend={[{ label: "Work items", color: "color.chart.series.1", value: ganttIssues.length }]}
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

      {isMobile && mobileSheet ? (
        <div
          className="wi-sheet-scrim"
          role="presentation"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMobileSheet(null);
          }}
        >
          <section
            className="wi-sheet"
            role="dialog"
            aria-modal="true"
            aria-label={mobileSheet === "filters" ? "Filters" : "Options"}
          >
            <div className="wi-sheet-grabber" aria-hidden="true" />
            <div className="wi-sheet-head">
              <div style={{ minWidth: 0 }}>
                <h2>{mobileSheet === "filters" ? "Filters" : "Options"}</h2>
                <p>
                  {sortedFiltered.length} item{sortedFiltered.length === 1 ? "" : "s"} shown
                </p>
              </div>
              <button
                type="button"
                className="icon-btn wi-sheet-close"
                aria-label="Close"
                onClick={() => setMobileSheet(null)}
              >
                <X size={17} aria-hidden="true" />
              </button>
            </div>

            {mobileSheet === "filters" ? (
              <>
                <div className="wi-sheet-body">
                  <section className="wi-sheet-group">
                    <div className="wi-sheet-group-label">Priority</div>
                    <div className="wi-sheet-opt-grid" role="group" aria-label="Priority">
                      {[
                        { value: "all", label: "All" },
                        { value: "urgent", label: "Urgent" },
                        { value: "high", label: "High" },
                        { value: "medium", label: "Medium" },
                        { value: "low", label: "Low" },
                        { value: "none", label: "None" },
                      ].map((option) => (
                        <button
                          key={option.value}
                          type="button"
                          className="wi-sheet-opt"
                          aria-pressed={priorityFilter === option.value}
                          onClick={() => setPriorityFilter(option.value)}
                        >
                          {option.label}
                        </button>
                      ))}
                    </div>
                  </section>
                  <section className="wi-sheet-group">
                    <div className="wi-sheet-group-label">Status</div>
                    <div className="wi-sheet-opt-grid" role="group" aria-label="Status">
                      <button
                        type="button"
                        className="wi-sheet-opt"
                        aria-pressed={statusFilter === "all"}
                        onClick={() => setStatusFilter("all")}
                      >
                        All
                      </button>
                      {states.map((s) => (
                        <button
                          key={s.id}
                          type="button"
                          className="wi-sheet-opt"
                          aria-pressed={statusFilter === s.id}
                          onClick={() => setStatusFilter(s.id)}
                        >
                          {s.name}
                        </button>
                      ))}
                    </div>
                  </section>
                  <section className="wi-sheet-group">
                    <div className="wi-sheet-group-label">Assignee</div>
                    <div className="wi-sheet-opt-grid" role="group" aria-label="Assignee">
                      <button
                        type="button"
                        className="wi-sheet-opt"
                        aria-pressed={assigneeFilter === "all"}
                        onClick={() => setAssigneeFilter("all")}
                      >
                        All
                      </button>
                      {assignees.map((entry) => {
                        const name =
                          entry.member.display_name ||
                          `${entry.member.first_name ?? ""} ${entry.member.last_name ?? ""}`.trim() ||
                          entry.member.email ||
                          entry.member.id;
                        return (
                          <button
                            key={entry.member.id}
                            type="button"
                            className="wi-sheet-opt"
                            aria-pressed={assigneeFilter === entry.member.id}
                            onClick={() => setAssigneeFilter(entry.member.id)}
                          >
                            {name}
                          </button>
                        );
                      })}
                    </div>
                  </section>
                </div>
                <div className="wi-sheet-footer">
                  {activeFilterCount > 0 ? (
                    <button type="button" className="btn-secondary" onClick={clearMobileFilters}>
                      Clear all
                    </button>
                  ) : null}
                  <button
                    type="button"
                    className="btn-primary wi-sheet-show"
                    onClick={() => setMobileSheet(null)}
                  >
                    Show {sortedFiltered.length} item{sortedFiltered.length === 1 ? "" : "s"}
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="wi-sheet-tabs" role="tablist" aria-label="Options sections">
                  {(
                    [
                      ["sort", "Sort"],
                      ["display", "Display"],
                      ["views", "Views"],
                    ] as const
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      role="tab"
                      className="wi-sheet-tab"
                      aria-selected={mobileOptionsTab === id}
                      onClick={() => setMobileOptionsTab(id)}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <div className="wi-sheet-body" role="tabpanel" aria-label="Options">
                  {mobileOptionsTab === "sort" ? (
                    <>
                      <section className="wi-sheet-group">
                        <div className="wi-sheet-group-label">Sort by</div>
                        <select
                          className="wi-sheet-select"
                          aria-label="Sort by"
                          value={sortBy}
                          onChange={(e) => setSortBy(e.target.value as SortField)}
                        >
                          {SORT_OPTIONS.map((option) => (
                            <option key={option.value} value={option.value}>
                              {option.label}
                            </option>
                          ))}
                        </select>
                      </section>
                      <section className="wi-sheet-group">
                        <div className="wi-sheet-group-label">Direction</div>
                        <div className="wi-sheet-seg" role="group" aria-label="Sort direction">
                          <button
                            type="button"
                            aria-pressed={sortDir === "asc"}
                            onClick={() => setSortDir("asc")}
                          >
                            Ascending
                          </button>
                          <button
                            type="button"
                            aria-pressed={sortDir === "desc"}
                            onClick={() => setSortDir("desc")}
                          >
                            Descending
                          </button>
                        </div>
                      </section>
                    </>
                  ) : null}
                  {mobileOptionsTab === "display" ? (
                    <>
                      <section className="wi-sheet-group">
                        <div className="wi-sheet-group-label">Show on cards</div>
                        <div className="wi-sheet-check-list">
                          <label className="wi-sheet-check-row">
                            <span>Show priority</span>
                            <input
                              type="checkbox"
                              checked={display.showPriority}
                              onChange={(e) =>
                                setDisplay((d) => ({ ...d, showPriority: e.target.checked }))
                              }
                            />
                          </label>
                          <label className="wi-sheet-check-row">
                            <span>Show assignee</span>
                            <input
                              type="checkbox"
                              checked={display.showAssignee}
                              onChange={(e) =>
                                setDisplay((d) => ({ ...d, showAssignee: e.target.checked }))
                              }
                            />
                          </label>
                          <label className="wi-sheet-check-row">
                            <span>Show points</span>
                            <input
                              type="checkbox"
                              checked={display.showEstimate}
                              onChange={(e) =>
                                setDisplay((d) => ({ ...d, showEstimate: e.target.checked }))
                              }
                            />
                          </label>
                          <label className="wi-sheet-check-row">
                            <span>Show target date</span>
                            <input
                              type="checkbox"
                              checked={display.showTargetDate}
                              onChange={(e) =>
                                setDisplay((d) => ({ ...d, showTargetDate: e.target.checked }))
                              }
                            />
                          </label>
                          <label className="wi-sheet-check-row">
                            <span>Show labels</span>
                            <input
                              type="checkbox"
                              checked={display.showTags}
                              onChange={(e) =>
                                setDisplay((d) => ({ ...d, showTags: e.target.checked }))
                              }
                            />
                          </label>
                        </div>
                      </section>
                      <section className="wi-sheet-group">
                        <div className="wi-sheet-group-label">Density</div>
                        <div className="wi-sheet-seg" role="group" aria-label="Density">
                          <button
                            type="button"
                            aria-pressed={display.density === "comfortable"}
                            onClick={() => setDisplay((d) => ({ ...d, density: "comfortable" }))}
                          >
                            Comfortable
                          </button>
                          <button
                            type="button"
                            aria-pressed={display.density === "compact"}
                            onClick={() => setDisplay((d) => ({ ...d, density: "compact" }))}
                          >
                            Compact
                          </button>
                        </div>
                      </section>
                      <section className="wi-sheet-group">
                        <div className="wi-sheet-group-label">Statuses</div>
                        <div className="wi-sheet-check-list">
                          <label className="wi-sheet-check-row">
                            <span>Always show statuses even if empty</span>
                            <input
                              type="checkbox"
                              checked={alwaysShowStatuses}
                              onChange={(e) => setAlwaysShowStatuses(e.target.checked)}
                            />
                          </label>
                        </div>
                      </section>
                    </>
                  ) : null}
                  {mobileOptionsTab === "views" ? (
                    <>
                      <section className="wi-sheet-group">
                        <div className="wi-sheet-group-label">View</div>
                        <div className="wi-sheet-opt-grid" role="group" aria-label="View">
                          {VIEWS.map((v) => (
                            <button
                              key={v.id}
                              type="button"
                              className="wi-sheet-opt"
                              aria-pressed={view === v.id}
                              onClick={() => setView(v.id)}
                            >
                              {v.icon} {v.label}
                            </button>
                          ))}
                        </div>
                      </section>
                      <section className="wi-sheet-group">
                        <div className="wi-sheet-group-label">Saved views</div>
                        <div className="wi-sheet-saved-form">
                          <input
                            className="wi-sheet-input"
                            aria-label="Saved view name"
                            placeholder="View name"
                            value={viewName}
                            onChange={(e) => setViewName(e.target.value)}
                          />
                          <div className="wi-sheet-saved-buttons">
                            <button type="button" className="btn-primary" onClick={saveView}>
                              <Save size={14} aria-hidden="true" /> Save current view
                            </button>
                            <button type="button" className="btn-secondary" onClick={resetView}>
                              Reset view
                            </button>
                          </div>
                        </div>
                        {savedViews.length === 0 ? (
                          <span className="muted wi-sheet-saved-empty">
                            No saved views yet. Save the current view, filters, sort and display to reuse it.
                          </span>
                        ) : (
                          <div className="wi-sheet-saved-list">
                            {savedViews.map((entry) => (
                              <div key={entry.id} className="wi-sheet-saved-row">
                                <span>{entry.name}</span>
                                <span className="wi-sheet-saved-actions">
                                  <button
                                    type="button"
                                    className="wi-sheet-saved-btn"
                                    onClick={() => applyView(entry)}
                                  >
                                    Apply
                                  </button>
                                  <button
                                    type="button"
                                    className="wi-sheet-saved-btn danger"
                                    aria-label={`Delete saved view ${entry.name}`}
                                    onClick={() => deleteView(entry.id)}
                                  >
                                    Delete
                                  </button>
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </section>
                    </>
                  ) : null}
                </div>
                <div className="wi-sheet-footer">
                  <button
                    type="button"
                    className="btn-primary wi-sheet-show"
                    onClick={() => setMobileSheet(null)}
                  >
                    Show {sortedFiltered.length} item{sortedFiltered.length === 1 ? "" : "s"}
                  </button>
                </div>
              </>
            )}
          </section>
        </div>
      ) : null}

      {createOpen ? (
        <CreateWorkItemModal
          states={states}
          members={assignees}
          membersById={membersById}
          estimatePoints={estimatePoints}
          onClose={() => setCreateOpen(false)}
          onSubmit={submitCreate}
        />
      ) : null}

      {peekKey ? (
        <>
          <div className="detail-peek-backdrop" onClick={closePeek} aria-hidden="true" />
          <aside className="detail-peek" aria-label="Work item detail">
            <IssueDetailPage
              issueKeyOverride={peekKey}
              peek
              onClose={closePeek}
              onStateChanged={(issueId, stateId, group) =>
                setIssues((prev) =>
                  prev.map((i) =>
                    i.id === issueId || i.parent_id === issueId ? { ...i, state_id: stateId, state__group: group } : i
                  )
                )
              }
            />
          </aside>
        </>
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
  estimatePoints,
  onClose,
  onSubmit,
}: {
  states: PlaneState[];
  members: MemberLike[];
  membersById: Record<string, MemberLike>;
  estimatePoints: PlaneEstimatePoint[];
  onClose: () => void;
  onSubmit: (form: {
    title: string;
    description: string;
    stateId: string;
    priority: string;
    assigneeId: string | null;
    estimateId: string | null;
  }) => Promise<void>;
}) {
  const defaultState = states.find((s) => s.group === "backlog") ?? states[0];
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [stateId, setStateId] = useState(defaultState?.id ?? "");
  const [priority, setPriority] = useState("medium");
  const [assigneeId, setAssigneeId] = useState("");
  const [estimateId, setEstimateId] = useState("");
  const [touched, setTouched] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const titleError = touched && title.trim().length === 0;
  const stateError = touched && !stateId;

  return (
    <div
      className="modal-scrim"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-panel" role="dialog" aria-modal="true" aria-labelledby="create-work-item-title">
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            setTouched(true);
            if (!title.trim() || !stateId) return;
            setSubmitting(true);
            try {
              await onSubmit({
                title: title.trim(),
                description: description.trim(),
                stateId,
                priority,
                assigneeId: assigneeId || null,
                estimateId: estimateId || null,
              });
            } finally {
              setSubmitting(false);
            }
          }}
        >
          <div className="sheet-head">
            <div style={{ flex: 1 }}>
              <div className="eyebrow" style={{ marginBottom: 2 }}>
                Work item
              </div>
              <h2 id="create-work-item-title" style={{ margin: 0, fontSize: 16, color: "var(--color-text-heading)" }}>
                New work item
              </h2>
            </div>
            <button type="button" className="icon-btn" onClick={onClose} aria-label="Close dialog">
              <X size={16} aria-hidden="true" />
            </button>
          </div>
          <div className="sheet-body">
            <div className="form-field">
              <label htmlFor="wi-title">
                Title <span aria-hidden="true">*</span>
              </label>
              <input
                id="wi-title"
                className="field-input"
                value={title}
                autoFocus
                aria-invalid={titleError}
                aria-describedby={titleError ? "wi-title-error" : undefined}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Add keyboard navigation to cycle board"
              />
              {titleError ? (
                <span id="wi-title-error" className="field-error">
                  A title is required.
                </span>
              ) : null}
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
                <select
                  id="wi-status"
                  className="field-input"
                  value={stateId}
                  aria-invalid={stateError}
                  onChange={(e) => setStateId(e.target.value)}
                >
                  {states.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
                {stateError ? <span className="field-error">Select a state.</span> : null}
              </div>
              <div className="form-field">
                <label htmlFor="wi-priority">Priority</label>
                <select
                  id="wi-priority"
                  className="field-input"
                  value={priority}
                  onChange={(e) => setPriority(e.target.value)}
                >
                  {["urgent", "high", "medium", "low", "none"].map((p) => (
                    <option key={p} value={p}>
                      {priorityLabel(p)}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-field">
                <label htmlFor="wi-assignee">Assignee</label>
                <select
                  id="wi-assignee"
                  className="field-input"
                  value={assigneeId}
                  onChange={(e) => setAssigneeId(e.target.value)}
                >
                  <option value="">Unassigned</option>
                  {members.map((entry) => {
                    const m = entry.member;
                    const name =
                      membersById[m.id]?.member.display_name ||
                      `${m.first_name ?? ""} ${m.last_name ?? ""}`.trim() ||
                      m.email ||
                      m.id;
                    return (
                      <option key={m.id} value={m.id}>
                        {name}
                      </option>
                    );
                  })}
                </select>
              </div>
              <div className="form-field">
                <label htmlFor="wi-estimate">Points</label>
                <select
                  id="wi-estimate"
                  className="field-input"
                  value={estimateId}
                  onChange={(e) => setEstimateId(e.target.value)}
                >
                  <option value="">No points</option>
                  {estimatePoints.map((point) => (
                    <option key={point.id} value={point.id}>
                      {point.value} pts
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
          <div className="sheet-foot">
            <span className="muted">Work item will be created in the current project.</span>
            <span className="row">
              <button type="button" className="btn-secondary" onClick={onClose}>
                Cancel
              </button>
              <button type="submit" className="btn-primary" disabled={submitting}>
                <Plus size={14} aria-hidden="true" /> {submitting ? "Creating…" : "Create work item"}
              </button>
            </span>
          </div>
        </form>
      </div>
    </div>
  );
}
