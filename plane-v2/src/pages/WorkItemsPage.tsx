import { Fragment, lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Bug,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  FileText,
  Filter,
  GanttChart as GanttIcon,
  LayoutGrid,
  List,
  Palette,
  Plus,
  Save,
  Search,
  SlidersHorizontal,
  Sparkles,
  Table2,
  Wrench,
  X,
} from "lucide-react";
import { KanbanBoard, type QuickAddTypeOption } from "@ds/kanban-board/KanbanBoard";
import type { BoardCard, BoardColumn } from "@ds/core/kanban-board/core";
import { CalendarLayout } from "@ds/calendar-layout/CalendarLayout";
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
import { IssueDetailPage, preloadIssueDetailPage, scheduleIdle } from "../app/pageLoaders";
import { TicketTypeIcon, resolveTicketType } from "../components/TicketTypeIcon";
import {
  formatRelative,
  groupBySameStateParent,
  isOverdue,
  issueKey,
  parseProjectRoute,
  priorityLabel,
} from "../app/util";
import { usePlane } from "../app/workspace";
import { getProjectIssuePrStatus, type GitHubIssuePrStatusEntry } from "../api/github";
import {
  createEstimatePoint,
  createIssue,
  getProjectCore,
  getProjectEstimates,
  getProjectMembers,
  invalidateProjectCache,
  patchIssue,
  prefetchIssueByKey,
  prefetchIssueRelated,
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
  PlaneTicketType,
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

const GanttChart = lazy(() =>
  import("@ds/gantt-chart/GanttChart").then((module) => ({ default: module.GanttChart }))
);

function parseScoreNumber(value: string | number | null | undefined): number | null {
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  if (value === null || value === undefined) return null;
  const cleaned = String(value)
    .replace(/\s*(?:pts|points?)\s*$/i, "")
    .trim()
    .replace(/,/g, "");
  if (!cleaned) return null;
  const parsed = Number(cleaned);
  return Number.isFinite(parsed) ? parsed : null;
}

function formatScoreNumber(value: number): string {
  if (Number.isInteger(value)) return String(value);
  return String(Number(value.toFixed(2)));
}

function scoreLabelFromPointValue(value: string | number | null | undefined): string | null {
  if (value === null || value === undefined) return null;
  const raw = String(value).replace(/\s*(?:pts|points?)\s*$/i, "").trim();
  if (!raw) return null;
  const numeric = parseScoreNumber(raw);
  return numeric !== null ? formatScoreNumber(numeric) : raw;
}

const RIBBON_TYPE_COLORS: Record<string, string> = {
  bug: "#ef4444",
  feature: "#3b82f6",
  design: "#a855f7",
  docs: "#10b981",
  chore: "#f59e0b",
  improvement: "#06b6d4",
};

function ribbonTypeMeta(
  typeId: string | null | undefined,
  ticketTypesById: Record<string, PlaneTicketType>,
): { color: string; icon: React.ReactNode } {
  const resolved = resolveTicketType(typeId, ticketTypesById);
  const name = resolved.name.trim().toLowerCase();
  const type = typeId ? ticketTypesById?.[typeId] : undefined;
  const rawLogoColor = (type?.logo_props as { icon?: { color?: unknown } } | null | undefined)?.icon?.color;
  const logoColor =
    typeof rawLogoColor === "string" && /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(rawLogoColor.trim())
      ? rawLogoColor.trim()
      : null;
  let key: keyof typeof RIBBON_TYPE_COLORS | "generic" = "generic";
  if (name.includes("bug")) key = "bug";
  else if (name.includes("feature")) key = "feature";
  else if (name.includes("design")) key = "design";
  else if (name.includes("doc")) key = "docs";
  else if (name.includes("chore")) key = "chore";
  else if (name.includes("improvement")) key = "improvement";
  const color = (key !== "generic" ? RIBBON_TYPE_COLORS[key] : null) ?? logoColor ?? resolved.color;
  let icon: React.ReactNode = <List size={10} aria-hidden="true" />;
  if (key === "bug") icon = <Bug size={10} aria-hidden="true" />;
  else if (key === "design") icon = <Palette size={10} aria-hidden="true" />;
  else if (key === "docs") icon = <FileText size={10} aria-hidden="true" />;
  else if (key === "chore") icon = <Wrench size={10} aria-hidden="true" />;
  else if (key === "improvement") icon = <Sparkles size={10} aria-hidden="true" />;
  return { color, icon };
}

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
  const peekKey = params.get("peek")?.trim() || null;
  const fallbackView: ViewMode = peekKey
    ? "board"
    : typeof window !== "undefined" && window.matchMedia("(max-width: 760px)").matches
      ? "list"
      : "board";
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
    peekKey,
    reporterFilter: params.get("reporter") ?? "all",
    qaEngineerFilter: params.get("qa") ?? params.get("qa_engineer") ?? "all",
    sortBy: validSort,
    sortDir: validDir,
    display,
  };
}

export function WorkItemsPage() {
  const { path, previewState, navigate, createSignal, clearCreateSignal, setPreviewState } = useApp();
  const { workspace, projects, membersById, ticketTypes, ticketTypesById } = usePlane();
  const route = parseProjectRoute(path);
  const projectId = route.projectId ?? projects[0]?.id ?? null;
  const project = projects.find((p) => p.id === projectId) ?? projects[0] ?? null;

  const activeTicketTypes = useMemo(
    () => ticketTypes.filter((type) => !type.is_deleted && type.is_active !== false),
    [ticketTypes]
  );
  const quickAddTypes = useMemo<QuickAddTypeOption[]>(
    () =>
      activeTicketTypes.map((type) => ({
        id: type.id,
        label: type.name || "Work item",
        isDefault: type.is_default === true,
        icon: <TicketTypeIcon typeId={type.id} ticketTypesById={ticketTypesById} size={14} />,
      })),
    [activeTicketTypes, ticketTypesById]
  );
  const quickAddDefaultTypeId = useMemo(
    () => activeTicketTypes.find((type) => type.is_default)?.id ?? null,
    [activeTicketTypes]
  );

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
  const [reporterFilter, setReporterFilter] = useState(initialAddress.reporterFilter);
  const [qaEngineerFilter, setQaEngineerFilter] = useState(initialAddress.qaEngineerFilter);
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
  const [sortBy, setSortBy] = useState<SortField>(initialAddress.sortBy);
  const [sortDir, setSortDir] = useState<"asc" | "desc">(initialAddress.sortDir);
  const [issuePrStatus, setIssuePrStatus] = useState<Record<string, GitHubIssuePrStatusEntry>>({});
  const [alwaysShowStatuses, setAlwaysShowStatuses] = useState(() => {
    try {
      return localStorage.getItem("plane:board:always-show-statuses") !== "false";
    } catch {
      return true;
    }
  });
  const [expandedEmptyStatuses, setExpandedEmptyStatuses] = useState<Set<string>>(() => new Set());
  const [savedViews, setSavedViews] = useState<SavedWorkItemView[]>(() => readSavedViews(projectId));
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
    if (initialAddress.peekKey) return initialAddress.peekKey;
    if (typeof window === "undefined") return null;
    const state = window.history.state as { planePeekKey?: string } | null;
    return typeof state?.planePeekKey === "string" ? state.planePeekKey : null;
  });
  const [peekInUrl, setPeekInUrl] = useState(() => initialAddress.peekKey !== null);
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
    if (peekInUrl) params.set("view", view);
    else if (view !== defaultView) params.set("view", view);
    if (query) params.set("q", query);
    if (priorityFilter !== "all") params.set("priority", priorityFilter);
    if (statusFilter !== "all") params.set("status", statusFilter);
    if (assigneeFilter !== "all") params.set("assignee", assigneeFilter);
    if (reporterFilter !== "all") params.set("reporter", reporterFilter);
    if (qaEngineerFilter !== "all") params.set("qa", qaEngineerFilter);
    if (sortBy !== "updated") params.set("sort", sortBy);
    if (sortDir !== "desc") params.set("dir", sortDir);
    const displayFlags: string[] = [];
    if (display.showPriority) displayFlags.push("priority");
    if (display.showAssignee) displayFlags.push("assignee");
    if (display.showEstimate) displayFlags.push("estimate");
    if (display.showTargetDate) displayFlags.push("target");
    if (display.showTags) displayFlags.push("labels");
    if (display.density === "compact") displayFlags.push("compact");
    const displayValue = displayFlags.join(",");
    if (displayValue !== "priority,assignee,estimate,target") params.set("display", displayValue);
    if (peekInUrl && peekKey) params.set("peek", peekKey);
    const queryString = params.toString();
    const nextPath = `/app/projects/${project.id}/work-items${queryString ? `?${queryString}` : ""}`;
    const rememberParams = new URLSearchParams(params);
    rememberParams.delete("peek");
    const rememberQuery = rememberParams.toString();
    rememberWorkItemsPath(
      project.id,
      `/app/projects/${project.id}/work-items${rememberQuery ? `?${rememberQuery}` : ""}`
    );
    const viewState = {
      view,
      query,
      priorityFilter,
      statusFilter,
      assigneeFilter,
      reporterFilter,
      qaEngineerFilter,
      sortBy,
      sortDir,
      display,
    };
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
  }, [project, path, view, query, priorityFilter, statusFilter, assigneeFilter, reporterFilter, qaEngineerFilter, sortBy, sortDir, display, navigate, isMobile, peekInUrl, peekKey]);

  useEffect(() => {
    if (!parseProjectRoute(path).isWorkItems) return;
    if (statePathRef.current === path) return;
    const address = parseAddressState(path);
    setView(address.view);
    setQuery(address.query);
    setPriorityFilter(address.priorityFilter);
    setStatusFilter(address.statusFilter);
    setAssigneeFilter(address.assigneeFilter);
    setReporterFilter(address.reporterFilter);
    setQaEngineerFilter(address.qaEngineerFilter);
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
      setMobileSheet(null);
    }
    const historyPeek = (window.history.state as { planePeekKey?: string } | null)?.planePeekKey;
    if (address.peekKey) {
      setPeekKey(address.peekKey);
      setPeekInUrl(true);
    } else {
      setPeekKey(typeof historyPeek === "string" ? historyPeek : null);
      setPeekInUrl(false);
    }
    statePathRef.current = path;
  }, [path, projectId]);

  useEffect(() => {
    const syncPeekFromHistory = () => {
      const currentPath = readPath();
      if (!parseProjectRoute(currentPath).isWorkItems) return;
      const address = parseAddressState(currentPath);
      const state = window.history.state as Record<string, unknown> | null;
      const statePeek = typeof state?.planePeekKey === "string" ? state.planePeekKey : null;
      const nextPeek = address.peekKey ?? statePeek;
      if (!nextPeek && state && ("planePeekKey" in state || "planeReturnTo" in state)) {
        const { planePeekKey: _peek, planeReturnTo: _returnTo, ...rest } = state;
        window.history.replaceState(Object.keys(rest).length ? rest : null, "");
      }
      setPeekInUrl(address.peekKey !== null);
      setPeekKey(nextPeek);
    };
    syncPeekFromHistory();
    window.addEventListener("popstate", syncPeekFromHistory);
    return () => window.removeEventListener("popstate", syncPeekFromHistory);
  }, []);

  useEffect(() => {
    if (!workspace || !peekKey) return;
    preloadIssueDetailPage();
    prefetchIssueByKey(workspace.slug, peekKey);
    if (!project) return;
    const match = issues.find(
      (issue) => issueKey(project, issue).toLowerCase() === peekKey.toLowerCase()
    );
    if (match) prefetchIssueRelated(workspace.slug, match.project_id, match.id);
  }, [workspace, project, peekKey, issues]);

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
      const [core, memberList, projectEstimates] = await Promise.all([
        getProjectCore(workspace.slug, project.id),
        getProjectMembers(workspace.slug, project.id).catch(() => [] as PlaneProjectMember[]),
        getProjectEstimates(workspace.slug, project.id),
      ]);
      setBundle({
        states: core.states,
        issues: core.issues,
        labels: core.labels ?? [],
        members: memberList,
        cycles: [],
        modules: [],
        pages: [],
      });
      setEstimates(projectEstimates);
      setIssues(core.issues);
      setSavedViews(readSavedViews(project.id));
      const issueDates = core.issues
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

  const prStatusProjectRef = useRef<string | null>(null);
  const currentProjectIdRef = useRef<string | null>(project?.id ?? null);
  currentProjectIdRef.current = project?.id ?? null;

  useEffect(() => {
    setIssuePrStatus({});
  }, [project?.id]);

  useEffect(() => {
    if (!workspace || !project || view !== "board") return;
    if (prStatusProjectRef.current === project.id) return;
    prStatusProjectRef.current = project.id;
    getProjectIssuePrStatus(workspace.slug, project.id)
      .then((map) => {
        if (currentProjectIdRef.current === project.id) setIssuePrStatus(map);
      })
      .catch(() => {
        if (currentProjectIdRef.current === project.id) {
          prStatusProjectRef.current = null;
          setIssuePrStatus({});
        }
      });
  }, [workspace, project, view]);

  useEffect(() => scheduleIdle(preloadIssueDetailPage), []);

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
      if (!matches) setMobileSheet(null);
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
  const activeEstimate = useMemo(() => {
    if (!estimates.length) return null;
    return (
      estimates.find((estimate) => estimate.id === project?.estimate) ??
      estimates.find((estimate) => estimate.last_used) ??
      estimates[0] ??
      null
    );
  }, [estimates, project?.estimate]);
  const scoreDisplayFor = useCallback(
    (issue: PlaneIssue): string | null => {
      const raw = issue.estimate_point;
      if (raw === null || raw === undefined || raw === "") return null;
      if (typeof raw === "number") return Number.isFinite(raw) ? formatScoreNumber(raw) : null;
      const point = estimatePointById.get(raw);
      if (point) return scoreLabelFromPointValue(point.value);
      const numeric = parseScoreNumber(raw);
      if (numeric !== null) return formatScoreNumber(numeric);
      const trimmed = raw.trim();
      if (!trimmed || /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(trimmed)) {
        return null;
      }
      return trimmed;
    },
    [estimatePointById]
  );
  const scoreNumericFor = useCallback(
    (issue: PlaneIssue): number | null => {
      const raw = issue.estimate_point;
      if (raw === null || raw === undefined || raw === "") return null;
      if (typeof raw === "number") return Number.isFinite(raw) ? raw : null;
      const point = estimatePointById.get(raw);
      if (point) return parseScoreNumber(point.value);
      return parseScoreNumber(raw);
    },
    [estimatePointById]
  );
  const allChildrenByParent = useMemo(() => {
    const map = new Map<string, PlaneIssue[]>();
    for (const issue of issues) {
      if (!issue.parent_id) continue;
      const list = map.get(issue.parent_id);
      if (list) list.push(issue);
      else map.set(issue.parent_id, [issue]);
    }
    return map;
  }, [issues]);
  const scoreRollups = useMemo(() => {
    const map = new Map<string, { value: string; count: number; title: string }>();
    for (const [parentId, children] of allChildrenByParent) {
      let total = 0;
      for (const child of children) {
        const value = scoreNumericFor(child);
        if (value !== null) total += value;
      }
      map.set(parentId, {
        value: formatScoreNumber(total),
        count: children.length,
        title: `Rollup of ${children.length} sub-issue${children.length === 1 ? "" : "s"}`,
      });
    }
    return map;
  }, [allChildrenByParent, scoreNumericFor]);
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
  const issuePersonName = useCallback(
    (
      detail: PlaneIssue["created_by_detail"] | PlaneIssue["qa_engineer_detail"] | undefined,
      fallbackId: string | null | undefined
    ) => {
      const fromDetail = detail
        ? detail.display_name || `${detail.first_name ?? ""} ${detail.last_name ?? ""}`.trim() || detail.email || ""
        : "";
      if (fromDetail) return fromDetail;
      if (fallbackId) return memberNameFor(fallbackId) || membersById[fallbackId]?.member.display_name || "";
      return "";
    },
    [memberNameFor, membersById]
  );
  const reporterNameFor = useCallback(
    (issue: PlaneIssue) =>
      issuePersonName(issue.created_by_detail, issue.created_by ?? issue.created_by_detail?.id ?? null),
    [issuePersonName]
  );
  const qaNameFor = useCallback(
    (issue: PlaneIssue) =>
      issuePersonName(issue.qa_engineer_detail, issue.qa_engineer_id ?? issue.qa_engineer_detail?.id ?? null),
    [issuePersonName]
  );
  const reporterIdOf = useCallback(
    (issue: PlaneIssue) => issue.created_by ?? issue.created_by_detail?.id ?? null,
    []
  );
  const qaIdOf = useCallback(
    (issue: PlaneIssue) => issue.qa_engineer_id ?? issue.qa_engineer_detail?.id ?? null,
    []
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
        if (reporterFilter !== "all") {
          const reporterId = reporterIdOf(issue);
          if (reporterFilter === "none" ? Boolean(reporterId) : reporterId !== reporterFilter) return false;
        }
        if (qaEngineerFilter !== "all") {
          const qaId = qaIdOf(issue);
          if (qaEngineerFilter === "none" ? Boolean(qaId) : qaId !== qaEngineerFilter) return false;
        }
        return true;
      }),
    [
      issues,
      query,
      priorityFilter,
      statusFilter,
      assigneeFilter,
      reporterFilter,
      qaEngineerFilter,
      project,
      reporterIdOf,
      qaIdOf,
    ]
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

  const prefetchIssue = useCallback(
    (issue: PlaneIssue | null | undefined) => {
      if (!workspace || !project || !issue) return;
      preloadIssueDetailPage();
      prefetchIssueByKey(workspace.slug, issueKey(project, issue));
      prefetchIssueRelated(workspace.slug, issue.project_id, issue.id);
    },
    [workspace, project]
  );

  const openIssue = (issue: PlaneIssue) => {
    if (!project) return;
    const key = issueKey(project, issue);
    preloadIssueDetailPage();
    if (workspace) {
      prefetchIssueByKey(workspace.slug, key);
      prefetchIssueRelated(workspace.slug, issue.project_id, issue.id);
    }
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
    if (peekInUrl) {
      setPeekKey(null);
      setPeekInUrl(false);
      if (state && ("planePeekKey" in state || "planeReturnTo" in state)) {
        const { planePeekKey: _peek, planeReturnTo: _returnTo, ...rest } = state;
        window.history.replaceState(Object.keys(rest).length ? rest : null, "");
      }
      return;
    }
    setPeekKey(null);
    if (state?.planePeekKey && window.history.length > 1) {
      window.history.back();
      return;
    }
    if (state && ("planePeekKey" in state || "planeReturnTo" in state)) {
      const { planePeekKey: _peek, planeReturnTo: _returnTo, ...rest } = state;
      window.history.replaceState(Object.keys(rest).length ? rest : null, "");
    }
  }, [peekInUrl]);

  useEffect(() => {
    const onLabelUpdated = (event: Event) => {
      const detail = (event as CustomEvent<{ projectId?: string; label?: PlaneLabel }>).detail;
      if (!detail?.label || !project || detail.projectId !== project.id) return;
      const nextLabel = detail.label;
      setBundle((previous) => {
        if (!previous) return previous;
        if (previous.labels.some((entry) => entry.id === nextLabel.id)) return previous;
        return { ...previous, labels: [...previous.labels, nextLabel] };
      });
    };
    window.addEventListener("plane:project-labels-updated", onLabelUpdated);
    return () => window.removeEventListener("plane:project-labels-updated", onLabelUpdated);
  }, [project]);

  const toggleParent = (issueId: string) => {
    setExpandedParents((prev) => {
      const next = new Set(prev);
      if (next.has(issueId)) next.delete(issueId);
      else next.add(issueId);
      return next;
    });
  };

  const moveCard = async (moved: {
    cardId: string;
    fromColumnId: string;
    toColumnId: string;
    index: number;
  }) => {
    if (!workspace || !project) return;
    const issue = issues.find((entry) => entry.id === moved.cardId);
    if (!issue) return;
    const targetState = stateMap.get(moved.toColumnId);
    const sameLane = issue.state_id === moved.toColumnId;
    const targetCards = issues
      .filter((entry) => entry.id !== issue.id && entry.state_id === moved.toColumnId)
      .sort(
        (a, b) =>
          (a.sort_order ?? 0) - (b.sort_order ?? 0) || (a.sequence_id ?? 0) - (b.sequence_id ?? 0)
      );
    const safeIndex = Math.max(0, Math.min(moved.index, targetCards.length));
    const orderedTarget = [
      ...targetCards.slice(0, safeIndex),
      issue,
      ...targetCards.slice(safeIndex),
    ];
    const nextOrderById = new Map<string, number>();
    orderedTarget.forEach((entry, index) => {
      nextOrderById.set(entry.id, index * 1000);
    });
    const movedOrder = nextOrderById.get(issue.id) ?? safeIndex * 1000;
    const changedSiblings = targetCards.filter(
      (entry) => entry.sort_order !== nextOrderById.get(entry.id)
    );

    type IssueSnapshot = Pick<PlaneIssue, "state_id" | "state__group" | "sort_order">;
    type IssueUpdate = Partial<IssueSnapshot>;
    const previous = new Map<string, IssueSnapshot>();
    const optimistic = new Map<string, IssueUpdate>();
    const record = (targetIssue: PlaneIssue, update: IssueUpdate) => {
      if (!previous.has(targetIssue.id)) {
        previous.set(targetIssue.id, {
          state_id: targetIssue.state_id,
          state__group: targetIssue.state__group,
          sort_order: targetIssue.sort_order,
        });
      }
      optimistic.set(targetIssue.id, { ...(optimistic.get(targetIssue.id) ?? {}), ...update });
    };
    record(issue, {
      ...(sameLane ? {} : { state_id: moved.toColumnId, state__group: targetState?.group }),
      sort_order: movedOrder,
    });
    for (const sibling of changedSiblings) {
      record(sibling, { sort_order: nextOrderById.get(sibling.id) });
    }
    if (!sameLane) {
      for (const child of issues.filter((entry) => entry.parent_id === issue.id)) {
        record(child, { state_id: moved.toColumnId, state__group: targetState?.group });
      }
    }

    setIssues((prev) =>
      prev.map((entry) => {
        const update = optimistic.get(entry.id);
        return update ? { ...entry, ...update } : entry;
      })
    );
    setSavingMessage(`Updating ${issueKey(project, issue)}…`);
    try {
      const requests: Array<Promise<void>> = [];
      const movedPatch: Partial<PlaneIssue> = { sort_order: movedOrder };
      if (!sameLane) movedPatch.state_id = moved.toColumnId;
      requests.push(patchIssue(workspace.slug, project.id, issue.id, movedPatch));
      for (const sibling of changedSiblings) {
        requests.push(
          patchIssue(workspace.slug, project.id, sibling.id, {
            sort_order: nextOrderById.get(sibling.id),
          })
        );
      }
      await Promise.all(requests);
      invalidateProjectCache(project.id);
      setNotice(
        sameLane
          ? `${issueKey(project, issue)} reordered`
          : `${issueKey(project, issue)} moved to ${targetState?.name ?? "new state"}`
      );
    } catch (err) {
      setIssues((prev) =>
        prev.map((entry) => {
          const snapshot = previous.get(entry.id);
          return snapshot ? { ...entry, ...snapshot } : entry;
        })
      );
      setNotice(
        `Could not move ${issueKey(project, issue)}: ${err instanceof Error ? err.message : "request failed"}`
      );
    } finally {
      setSavingMessage(null);
    }
  };

  const quickAdd = async (payload: { columnId: string; label: string; typeId?: string | null }) => {
    if (!workspace || !project) return;
    const label = payload.label.trim();
    if (!label) return;
    const state = stateMap.get(payload.columnId);
    const typeId = payload.typeId !== undefined ? payload.typeId : quickAddDefaultTypeId;
    try {
      const created = await createIssue(workspace.slug, project.id, {
        name: label,
        state_id: payload.columnId,
        priority: "none",
        ...(typeId ? { type_id: typeId } : {}),
      });
      if (!created || !created.id) {
        await load();
        setNotice(`Created ${label} — refreshed the board.`);
        return;
      }
      const fallbackSequence = Math.max(0, ...issues.map((issue) => issue.sequence_id || 0)) + 1;
      const now = new Date().toISOString();
      const next: PlaneIssue = {
        ...created,
        name: created.name || label,
        sequence_id:
          typeof created.sequence_id === "number" && created.sequence_id > 0
            ? created.sequence_id
            : fallbackSequence,
        project_id: created.project_id || project.id,
        state_id: payload.columnId,
        state__group: state?.group ?? created.state__group,
        priority: created.priority || "none",
        parent_id: created.parent_id ?? null,
        type_id: created.type_id ?? typeId ?? null,
        assignee_ids: created.assignee_ids ?? [],
        label_ids: created.label_ids ?? [],
        module_ids: created.module_ids ?? [],
        created_at: created.created_at || now,
        updated_at: created.updated_at || created.created_at || now,
      };
      setIssues((prev) => [next, ...prev]);
      invalidateProjectCache(project.id);
      setNotice(`Created ${issueKey(project, next)} — ${next.name}`);
    } catch (err) {
      setNotice(`Could not create work item: ${err instanceof Error ? err.message : "request failed"}`);
    }
  };

  const updateIssueScore = async (issueId: string, rawValue: string | null): Promise<boolean> => {
    if (!workspace || !project) return false;
    const issue = issues.find((entry) => entry.id === issueId);
    if (!issue) return false;
    const keyLabel = issueKey(project, issue);
    if ((allChildrenByParent.get(issueId) ?? []).length > 0) {
      setNotice(`${keyLabel} score rolls up from its sub-issues.`);
      return false;
    }
    const previous = issue.estimate_point ?? null;
    const trimmed = rawValue === null ? "" : rawValue.trim();
    const applyOptimistic = (next: string | number | null) => {
      setIssues((prev) =>
        prev.map((entry) => (entry.id === issueId ? { ...entry, estimate_point: next } : entry))
      );
    };
    const rollback = () => {
      setIssues((prev) =>
        prev.map((entry) => (entry.id === issueId ? { ...entry, estimate_point: previous } : entry))
      );
    };
    if (trimmed === "") {
      applyOptimistic(null);
      try {
        await patchIssue(workspace.slug, project.id, issueId, { estimate_point: null });
        invalidateProjectCache(project.id);
        setNotice(`Score cleared for ${keyLabel}.`);
        return true;
      } catch (err) {
        rollback();
        setNotice(`Could not clear score: ${err instanceof Error ? err.message : "request failed"}`);
        return false;
      }
    }
    const numeric = parseScoreNumber(trimmed);
    if (numeric === null || numeric < 0) {
      setNotice(`Enter a non-negative number to score ${keyLabel}.`);
      return false;
    }
    const numericText = formatScoreNumber(numeric);
    const existingPoint =
      activeEstimate?.points?.find((point) => parseScoreNumber(point.value) === numeric) ??
      estimatePoints.find((point) => parseScoreNumber(point.value) === numeric) ??
      null;
    let pointId: string | null = existingPoint?.id ?? null;
    if (!pointId) {
      if (!activeEstimate) {
        setNotice("Create a project estimate before scoring work items.");
        return false;
      }
      applyOptimistic(numeric);
      try {
        const keys = (activeEstimate.points ?? []).map((point) => point.key ?? 0);
        const nextKey = keys.length ? Math.max(...keys) + 1 : 1;
        const created = await createEstimatePoint(workspace.slug, project.id, activeEstimate.id, {
          key: nextKey,
          value: numericText,
        });
        if (!created || created.id === undefined || created.id === null || String(created.id) === "") {
          throw new Error("The estimate point was not created.");
        }
        const newPoint: PlaneEstimatePoint = {
          ...created,
          id: String(created.id),
          key: created.key ?? nextKey,
          value: created.value ?? numericText,
          estimate: created.estimate ?? activeEstimate.id,
          project_id: created.project_id ?? project.id,
        };
        pointId = newPoint.id;
        setEstimates((prev) =>
          prev.map((estimate) =>
            estimate.id === activeEstimate.id
              ? {
                  ...estimate,
                  points: [
                    ...(estimate.points ?? []).filter((point) => point.id !== newPoint.id),
                    newPoint,
                  ],
                }
              : estimate
          )
        );
        invalidateProjectCache(project.id);
        applyOptimistic(newPoint.id);
      } catch (err) {
        rollback();
        setNotice(`Could not create estimate point: ${err instanceof Error ? err.message : "request failed"}`);
        return false;
      }
    } else {
      applyOptimistic(pointId);
    }
    try {
      await patchIssue(workspace.slug, project.id, issueId, { estimate_point: pointId });
      invalidateProjectCache(project.id);
      setNotice(`Score set to ${numericText} for ${keyLabel}.`);
      return true;
    } catch (err) {
      rollback();
      setNotice(`Could not update score: ${err instanceof Error ? err.message : "request failed"}`);
      return false;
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
    setReporterFilter("all");
    setQaEngineerFilter("all");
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
      reporterFilter,
      qaEngineerFilter,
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
    setReporterFilter(entry.reporterFilter ?? "all");
    setQaEngineerFilter(entry.qaEngineerFilter ?? "all");
    setSortBy(entry.sortBy);
    setSortDir(entry.sortDir);
    setDisplay({ ...DEFAULT_DISPLAY, ...entry.display });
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

  const hasFilters =
    query !== "" ||
    priorityFilter !== "all" ||
    statusFilter !== "all" ||
    assigneeFilter !== "all" ||
    reporterFilter !== "all" ||
    qaEngineerFilter !== "all";
  const activeFilterCount =
    (priorityFilter !== "all" ? 1 : 0) +
    (statusFilter !== "all" ? 1 : 0) +
    (assigneeFilter !== "all" ? 1 : 0) +
    (reporterFilter !== "all" ? 1 : 0) +
    (qaEngineerFilter !== "all" ? 1 : 0);
  const clearMobileFilters = () => {
    setPriorityFilter("all");
    setStatusFilter("all");
    setAssigneeFilter("all");
    setReporterFilter("all");
    setQaEngineerFilter("all");
  };
  const filterPersonLabel = (id: string) => (id === "none" ? "None" : memberNameFor(id) || membersById[id]?.member.display_name || id);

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
        />
        <EmptyBlock
          title="No work items yet"
          description={`Create the first work item for ${project.name}.`}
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
    color: state.color,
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
    const pr = issuePrStatus[issue.id];
    const typeMeta = ribbonTypeMeta(issue.type_id, ticketTypesById);
    const rollup = scoreRollups.get(issue.id);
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
      ...(display.showEstimate
        ? {
            score: rollup ? rollup.value : scoreDisplayFor(issue),
            scoreRollup: Boolean(rollup),
            scoreTitle: rollup?.title ?? null,
            scoreEditable: !rollup,
          }
        : {}),
      typeColor: typeMeta.color,
      typeIcon: typeMeta.icon,
      keyLabel: `${project.identifier}-${issue.sequence_id}`,
      prStatus: pr?.status ?? null,
      prLabel: pr
        ? `Pull request${pr.number ? ` #${pr.number}` : ""} ${pr.status}${pr.title ? ` · ${pr.title}` : ""}`
        : null,
    };
  });
  const boardSubIssues = boardGroups.visible.flatMap((parent) =>
    (boardGroups.childrenByParent.get(parent.id) ?? []).map((child) => ({
      id: child.id,
      parentId: parent.id,
      label: `${project.identifier}-${child.sequence_id} ${child.name}`,
      done: stateMap.get(child.state_id)?.group === "completed",
      leading: ticketIcon(child.type_id, 14),
      ...(display.showEstimate ? { score: scoreDisplayFor(child) } : {}),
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
    <div className="page wi-page" data-view={view}>
      <PageHeader title={project.name} />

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
              {reporterFilter !== "all" ? (
                <span className="filter-chip wi-mobile-chip">
                  Reporter: {filterPersonLabel(reporterFilter)}
                  <button
                    type="button"
                    aria-label="Remove reporter filter"
                    onClick={() => setReporterFilter("all")}
                  >
                    <X size={12} aria-hidden="true" />
                  </button>
                </span>
              ) : null}
              {qaEngineerFilter !== "all" ? (
                <span className="filter-chip wi-mobile-chip">
                  QA Engineer: {filterPersonLabel(qaEngineerFilter)}
                  <button
                    type="button"
                    aria-label="Remove QA Engineer filter"
                    onClick={() => setQaEngineerFilter("all")}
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
                              const reporterName = reporterNameFor(issue);
                              const qaName = qaNameFor(issue);
                              const estimate = display.showEstimate ? scoreDisplayFor(issue) : null;
                              return (
                                <article key={issue.id} className="mobile-card">
                                  <button
                                    type="button"
                                    className="mobile-card-main"
                                    onPointerEnter={() => prefetchIssue(issue)}
                                    onFocus={() => prefetchIssue(issue)}
                                    onClick={() => openIssue(issue)}
                                  >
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
                                      {reporterName ? (
                                        <span className="muted" style={{ fontSize: 11 }}>
                                          Reporter: {reporterName}
                                        </span>
                                      ) : null}
                                      {qaName ? (
                                        <span className="muted" style={{ fontSize: 11 }}>
                                          QA: {qaName}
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
                                            index: 0,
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
              quickAddTypes={quickAddTypes}
              quickAddDefaultTypeId={quickAddDefaultTypeId}
              fillHeight
              ribbon
              onMove={(moved) => {
                void moveCard(moved);
              }}
              onCardOpen={(card) => {
                const issue = issues.find((i) => i.id === card.id);
                if (issue) openIssue(issue);
              }}
              onCardPrefetch={(card) => {
                const issue = issues.find((i) => i.id === card.id);
                prefetchIssue(issue);
              }}
              onCardScoreChange={(cardId, value) => updateIssueScore(cardId, value)}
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
                      const reporterName = reporterNameFor(item);
                      const qaName = qaNameFor(item);
                      return (
                        <button
                          type="button"
                          className={className}
                          onPointerEnter={() => prefetchIssue(item)}
                          onFocus={() => prefetchIssue(item)}
                          onClick={onOpen}
                        >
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
                          {display.showAssignee && itemName ? (
                            <span className="wi-person" title={`Assignee: ${itemName}`}>
                              <span className="sr-only">Assignee: {itemName}</span>
                              <AvatarChip name={itemName} />
                            </span>
                          ) : null}
                          {reporterName ? (
                            <span className="wi-person" title={`Reporter: ${reporterName}`}>
                              <span className="sr-only">Reporter: {reporterName}</span>
                              <AvatarChip name={reporterName} />
                            </span>
                          ) : null}
                          {qaName ? (
                            <span className="wi-person" title={`QA Engineer: ${qaName}`}>
                              <span className="sr-only">QA Engineer: {qaName}</span>
                              <AvatarChip name={qaName} />
                            </span>
                          ) : null}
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
                <th>Reporter</th>
                <th>QA Engineer</th>
                {display.showTargetDate ? <th>Target date</th> : null}
                <th>Created</th>
              </tr>
            </thead>
            <tbody>
              {sortedFiltered.length === 0 ? (
                <tr>
                  <td colSpan={11} style={{ padding: 24, textAlign: "center" }}>
                    <span className="muted">No work items match these filters.</span>
                  </td>
                </tr>
              ) : (
                sortedFiltered.map((issue) => {
                  const state = stateMap.get(issue.state_id);
                  const name = memberNameFor((issue.assignee_ids ?? [])[0]);
                  const reporterName = reporterNameFor(issue);
                  const qaName = qaNameFor(issue);
                  return (
                    <tr
                      key={issue.id}
                      tabIndex={0}
                      className={
                        `${selectedRow === issue.id ? "is-selected" : ""} ${display.density === "compact" ? "is-compact" : ""}`.trim() ||
                        undefined
                      }
                      onPointerEnter={() => prefetchIssue(issue)}
                      onFocus={() => prefetchIssue(issue)}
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
                      <td>
                        {reporterName ? (
                          <span className="row" style={{ gap: 6 }}>
                            <AvatarChip name={reporterName} />
                            <span style={{ fontSize: 12 }}>{reporterName}</span>
                          </span>
                        ) : (
                          <span className="muted">None</span>
                        )}
                      </td>
                      <td>
                        {qaName ? (
                          <span className="row" style={{ gap: 6 }}>
                            <AvatarChip name={qaName} />
                            <span style={{ fontSize: 12 }}>{qaName}</span>
                          </span>
                        ) : (
                          <span className="muted">None</span>
                        )}
                      </td>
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
              <Suspense fallback={<LoadingBlock label="Loading timeline…" rows={4} />}>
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
              </Suspense>
            </>
          )}
        </div>
      ) : null}

      {mobileSheet ? (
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
                  <section className="wi-sheet-group">
                    <div className="wi-sheet-group-label">Reporter</div>
                    <div className="wi-sheet-opt-grid" role="group" aria-label="Reporter">
                      <button
                        type="button"
                        className="wi-sheet-opt"
                        aria-pressed={reporterFilter === "all"}
                        onClick={() => setReporterFilter("all")}
                      >
                        All
                      </button>
                      <button
                        type="button"
                        className="wi-sheet-opt"
                        aria-pressed={reporterFilter === "none"}
                        onClick={() => setReporterFilter("none")}
                      >
                        None
                      </button>
                      {assignees.map((entry) => {
                        const name =
                          entry.member.display_name ||
                          `${entry.member.first_name ?? ""} ${entry.member.last_name ?? ""}`.trim() ||
                          entry.member.email ||
                          entry.member.id;
                        return (
                          <button
                            key={`reporter-${entry.member.id}`}
                            type="button"
                            className="wi-sheet-opt"
                            aria-pressed={reporterFilter === entry.member.id}
                            onClick={() => setReporterFilter(entry.member.id)}
                          >
                            {name}
                          </button>
                        );
                      })}
                    </div>
                  </section>
                  <section className="wi-sheet-group">
                    <div className="wi-sheet-group-label">QA Engineer</div>
                    <div className="wi-sheet-opt-grid" role="group" aria-label="QA Engineer">
                      <button
                        type="button"
                        className="wi-sheet-opt"
                        aria-pressed={qaEngineerFilter === "all"}
                        onClick={() => setQaEngineerFilter("all")}
                      >
                        All
                      </button>
                      <button
                        type="button"
                        className="wi-sheet-opt"
                        aria-pressed={qaEngineerFilter === "none"}
                        onClick={() => setQaEngineerFilter("none")}
                      >
                        None
                      </button>
                      {assignees.map((entry) => {
                        const name =
                          entry.member.display_name ||
                          `${entry.member.first_name ?? ""} ${entry.member.last_name ?? ""}`.trim() ||
                          entry.member.email ||
                          entry.member.id;
                        return (
                          <button
                            key={`qa-${entry.member.id}`}
                            type="button"
                            className="wi-sheet-opt"
                            aria-pressed={qaEngineerFilter === entry.member.id}
                            onClick={() => setQaEngineerFilter(entry.member.id)}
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
            <Suspense fallback={<LoadingBlock label="Loading work item…" rows={6} />}>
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
            </Suspense>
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
