import { readWorkItemsPath } from "./router";

export type ViewMode = "board" | "list" | "table" | "calendar" | "timeline";
export type SortField = "title" | "priority" | "assignee" | "estimate" | "updated";

export interface DisplayOptions {
  showPriority: boolean;
  showAssignee: boolean;
  showEstimate: boolean;
  showTargetDate: boolean;
  showTags: boolean;
  density: "comfortable" | "compact";
}

export interface SavedWorkItemView {
  id: string;
  name: string;
  view: ViewMode;
  query: string;
  priorityFilter: string;
  statusFilter: string;
  assigneeFilter: string;
  reporterFilter: string;
  qaEngineerFilter: string;
  sortBy: SortField;
  sortDir: "asc" | "desc";
  display: DisplayOptions;
  shared?: boolean;
}

export interface WorkItemsViewState {
  view: ViewMode;
  query: string;
  priorityFilter: string;
  statusFilter: string;
  assigneeFilter: string;
  reporterFilter: string;
  qaEngineerFilter: string;
  sortBy: SortField;
  sortDir: "asc" | "desc";
  display: DisplayOptions;
}

export interface ProjectViewTarget {
  path: string;
  label: string;
}

export const DEFAULT_DISPLAY: DisplayOptions = {
  showPriority: true,
  showAssignee: true,
  showEstimate: true,
  showTargetDate: true,
  showTags: false,
  density: "comfortable",
};

export const VIEW_LABELS: Record<ViewMode, string> = {
  board: "Board",
  list: "List",
  table: "Spreadsheet",
  calendar: "Calendar",
  timeline: "Timeline",
};

const VIEWS_STORAGE_PREFIX = "plane:work-items:views:";
const USAGE_STORAGE_PREFIX = "plane:work-items:view-usage:";

export function readSavedViews(projectId: string | null): SavedWorkItemView[] {
  if (!projectId) return [];
  try {
    const raw = localStorage.getItem(`${VIEWS_STORAGE_PREFIX}${projectId}`);
    const parsed = raw ? (JSON.parse(raw) as SavedWorkItemView[]) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function readViewUsage(projectId: string): Record<string, number> {
  try {
    const raw = localStorage.getItem(`${USAGE_STORAGE_PREFIX}${projectId}`);
    const parsed = raw ? (JSON.parse(raw) as Record<string, number>) : {};
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
    const usage: Record<string, number> = {};
    for (const [key, value] of Object.entries(parsed)) {
      if (typeof value === "number" && Number.isFinite(value)) usage[key] = value;
    }
    return usage;
  } catch {
    return {};
  }
}

function writeViewUsage(projectId: string, usage: Record<string, number>): void {
  try {
    localStorage.setItem(`${USAGE_STORAGE_PREFIX}${projectId}`, JSON.stringify(usage));
  } catch {
    /* storage unavailable */
  }
}

export function savedViewUsageKey(viewId: string): string {
  return `saved:${viewId}`;
}

export function viewStateKey(state: WorkItemsViewState): string {
  return `view:${JSON.stringify([
    state.view,
    state.query,
    state.priorityFilter,
    state.statusFilter,
    state.assigneeFilter,
    state.reporterFilter,
    state.qaEngineerFilter,
    state.sortBy,
    state.sortDir,
    state.display,
  ])}`;
}

export function recordViewUsage(projectId: string, key: string): void {
  const usage = readViewUsage(projectId);
  usage[key] = (usage[key] ?? 0) + 1;
  writeViewUsage(projectId, usage);
}

export function savedViewToState(entry: SavedWorkItemView): WorkItemsViewState {
  return {
    view: entry.view ?? "board",
    query: entry.query ?? "",
    priorityFilter: entry.priorityFilter ?? "all",
    statusFilter: entry.statusFilter ?? "all",
    assigneeFilter: entry.assigneeFilter ?? "all",
    reporterFilter: entry.reporterFilter ?? "all",
    qaEngineerFilter: entry.qaEngineerFilter ?? "all",
    sortBy: entry.sortBy ?? "updated",
    sortDir: entry.sortDir === "asc" ? "asc" : "desc",
    display: { ...DEFAULT_DISPLAY, ...entry.display },
  };
}

function sameDisplay(a: DisplayOptions, b: DisplayOptions): boolean {
  return (
    a.showPriority === b.showPriority &&
    a.showAssignee === b.showAssignee &&
    a.showEstimate === b.showEstimate &&
    a.showTargetDate === b.showTargetDate &&
    a.showTags === b.showTags &&
    a.density === b.density
  );
}

export function sameViewState(a: WorkItemsViewState, b: WorkItemsViewState): boolean {
  return (
    a.view === b.view &&
    a.query === b.query &&
    a.priorityFilter === b.priorityFilter &&
    a.statusFilter === b.statusFilter &&
    a.assigneeFilter === b.assigneeFilter &&
    a.reporterFilter === b.reporterFilter &&
    a.qaEngineerFilter === b.qaEngineerFilter &&
    a.sortBy === b.sortBy &&
    a.sortDir === b.sortDir &&
    sameDisplay(a.display, b.display)
  );
}

export function matchingSavedView(projectId: string, state: WorkItemsViewState): SavedWorkItemView | null {
  return readSavedViews(projectId).find((entry) => sameViewState(savedViewToState(entry), state)) ?? null;
}

export function buildWorkItemsPath(projectId: string, state: WorkItemsViewState): string {
  const params = new URLSearchParams();
  if (state.view !== "board") params.set("view", state.view);
  if (state.query) params.set("q", state.query);
  if (state.priorityFilter !== "all") params.set("priority", state.priorityFilter);
  if (state.statusFilter !== "all") params.set("status", state.statusFilter);
  if (state.assigneeFilter !== "all") params.set("assignee", state.assigneeFilter);
  if (state.reporterFilter !== "all") params.set("reporter", state.reporterFilter);
  if (state.qaEngineerFilter !== "all") params.set("qa", state.qaEngineerFilter);
  if (state.sortBy !== "updated") params.set("sort", state.sortBy);
  if (state.sortDir !== "desc") params.set("dir", state.sortDir);
  const displayFlags: string[] = [];
  if (state.display.showPriority) displayFlags.push("priority");
  if (state.display.showAssignee) displayFlags.push("assignee");
  if (state.display.showEstimate) displayFlags.push("estimate");
  if (state.display.showTargetDate) displayFlags.push("target");
  if (state.display.showTags) displayFlags.push("labels");
  if (state.display.density === "compact") displayFlags.push("compact");
  params.set("display", displayFlags.join(","));
  const queryString = params.toString();
  return `/app/projects/${projectId}/work-items${queryString ? `?${queryString}` : ""}`;
}

function viewModeFromPath(path: string): ViewMode {
  const queryIndex = path.indexOf("?");
  if (queryIndex < 0) return "board";
  const view = new URLSearchParams(path.slice(queryIndex + 1)).get("view");
  if (view === "list" || view === "table" || view === "calendar" || view === "timeline" || view === "board")
    return view;
  return "board";
}

export function mostViewedProjectTarget(projectId: string): ProjectViewTarget {
  const usage = readViewUsage(projectId);
  const saved = readSavedViews(projectId);
  let best: { entry: SavedWorkItemView; count: number } | null = null;
  for (const entry of saved) {
    const count = usage[savedViewUsageKey(entry.id)] ?? 0;
    if (count > 0 && (!best || count > best.count)) best = { entry, count };
  }
  if (best) {
    return {
      path: buildWorkItemsPath(projectId, savedViewToState(best.entry)),
      label: best.entry.name,
    };
  }
  const last = readWorkItemsPath(projectId);
  if (last) {
    return { path: last, label: VIEW_LABELS[viewModeFromPath(last)] };
  }
  return { path: `/app/projects/${projectId}/work-items`, label: VIEW_LABELS.board };
}

export function mostViewedProjectPath(projectId: string): string {
  return mostViewedProjectTarget(projectId).path;
}

export function projectEntryPath(projectId: string): string {
  return readWorkItemsPath(projectId) ?? mostViewedProjectPath(projectId);
}
