import { apiGet } from "../api/client";
import {
  getProjectCore,
  getProjectEstimates,
  getTicketTypes,
  getWorkspaceStatusHistory,
  type ProjectCore,
} from "../api/data";
import type {
  PlaneCycle,
  PlaneEstimatePoint,
  PlaneIssue,
  PlaneLabel,
  PlaneStatusHistoryEntry,
  PlaneProject,
  PlaneState,
  PlaneTicketType,
} from "../api/types";

export type ReportKind = "developed" | "velocity" | "distribution";

export const REPORT_PATHS: Record<ReportKind, string> = {
  developed: "/app/reports/developed",
  velocity: "/app/reports/velocity",
  distribution: "/app/reports/distribution",
};

export const REPORT_TITLES: Record<ReportKind, string> = {
  developed: "Developed",
  velocity: "Velocity",
  distribution: "Distribution",
};

export function reportKindFromPath(path: string): ReportKind {
  const pathname = path.split("?")[0].replace(/\/+$/, "");
  if (pathname.endsWith("/velocity")) return "velocity";
  if (pathname.endsWith("/distribution")) return "distribution";
  if (pathname.endsWith("/developed")) return "developed";
  const query = path.includes("?") ? path.slice(path.indexOf("?") + 1) : "";
  if (/breakdown=(status|state)/i.test(query)) return "distribution";
  if (/^\/app\/projects\/[^/]+\/reports$/.test(pathname)) return "developed";
  if (/velocity/i.test(pathname)) return "velocity";
  if (/distribution/i.test(pathname)) return "distribution";
  return "developed";
}

export interface ReportScope {
  projectId: string | null;
  kind: ReportKind;
}

const PROJECT_REPORT_PATTERN = /^\/app\/projects\/([^/]+)\/reports(?:\/([^/]+))?$/;

export function parseReportScope(path: string): ReportScope {
  const pathname = path.split("?")[0].replace(/\/+$/, "");
  const match = PROJECT_REPORT_PATTERN.exec(pathname);
  if (match) {
    let projectId = match[1];
    try {
      projectId = decodeURIComponent(projectId);
    } catch {
      /* keep the raw segment */
    }
    const rawKind = (match[2] ?? "").toLowerCase();
    const kind: ReportKind =
      rawKind === "velocity" || rawKind === "distribution" || rawKind === "developed" ? rawKind : "developed";
    return { projectId, kind };
  }
  return { projectId: null, kind: reportKindFromPath(path) };
}

export function reportPathsFor(projectId: string | null | undefined): Record<ReportKind, string> {
  if (!projectId) return REPORT_PATHS;
  const base = `/app/projects/${encodeURIComponent(projectId)}/reports`;
  return {
    developed: `${base}/developed`,
    velocity: `${base}/velocity`,
    distribution: `${base}/distribution`,
  };
}

export type PeriodPreset =
  | "last_7_days"
  | "last_30_days"
  | "last_month"
  | "last_quarter"
  | "last_3_months"
  | "last_6_months"
  | "year_to_date"
  | "last_12_months"
  | "previous_year"
  | "custom";

export const PERIOD_PRESET_OPTIONS: Array<{ value: PeriodPreset; label: string }> = [
  { value: "last_7_days", label: "Last 7 days" },
  { value: "last_30_days", label: "Last 30 days" },
  { value: "last_month", label: "Last month" },
  { value: "last_quarter", label: "Last quarter" },
  { value: "last_3_months", label: "Last 3 months" },
  { value: "last_6_months", label: "Last 6 months" },
  { value: "year_to_date", label: "Year to date" },
  { value: "last_12_months", label: "Last 12 months" },
  { value: "previous_year", label: "Previous year" },
  { value: "custom", label: "Custom" },
];

export const PERIOD_LABELS: Record<PeriodPreset, string> = Object.fromEntries(
  PERIOD_PRESET_OPTIONS.map((option) => [option.value, option.label])
) as Record<PeriodPreset, string>;

const PERIOD_ALIASES: Record<string, PeriodPreset> = {
  last_7_days: "last_7_days",
  last_7days: "last_7_days",
  l7d: "last_7_days",
  last_30_days: "last_30_days",
  last_30days: "last_30_days",
  l30d: "last_30_days",
  last_month: "last_month",
  last_quarter: "last_quarter",
  last_3_months: "last_3_months",
  last_6_months: "last_6_months",
  year_to_date: "year_to_date",
  ytd: "year_to_date",
  last_12_months: "last_12_months",
  previous_year: "previous_year",
  custom: "custom",
};

export type DateBasis = "status_entry" | "created";
export type Metric = "points" | "tickets";
export type VelocityView = "cycle" | "period";
export type DistributionDimension = "ticket_type" | "assignee" | "tags";

export const DATE_BASIS_LABELS: Record<DateBasis, string> = {
  status_entry: "Status entry",
  created: "Created",
};

export const METRIC_LABELS: Record<Metric, string> = {
  points: "Points",
  tickets: "Work item count",
};

export const VELOCITY_VIEW_LABELS: Record<VelocityView, string> = {
  cycle: "By cycle",
  period: "By period",
};

export const DISTRIBUTION_DIMENSION_LABELS: Record<DistributionDimension, string> = {
  ticket_type: "Work item type",
  assignee: "Assignee",
  tags: "Tags",
};

export const PRIORITY_VALUES = ["urgent", "high", "medium", "low", "none"] as const;

export const RETIRED_VIEW_NOTICES: Record<string, string> = {
  created_vs_resolved:
    "Created-vs-resolved is no longer available. Use Velocity to compare work distribution by cycle or period.",
  state_distribution:
    "State distribution is no longer available. Use Distribution to break down work items by Work item type, Assignee or Tags.",
};

export const NOTICE_RESET_DEFAULTS = "Some report settings were reset to defaults.";
export const NOTICE_FILTERS_REMOVED = "Some filter values were removed because they are not available to you.";

export type StatusSelection = "default" | "all" | string[];

export interface ReportFilters {
  period: PeriodPreset;
  customStart: string;
  customEnd: string;
  dateBasis: DateBasis;
  statuses: StatusSelection;
  assignees: string[];
  reporters: string[];
  qaEngineers: string[];
  tags: string[];
  ticketTypes: string[];
  priorities: string[];
  metric: Metric;
  velocityView: VelocityView;
  distributionDimension: DistributionDimension;
}

export function defaultReportFilters(): ReportFilters {
  return {
    period: "last_30_days",
    customStart: "",
    customEnd: "",
    dateBasis: "status_entry",
    statuses: "default",
    assignees: [],
    reporters: [],
    qaEngineers: [],
    tags: [],
    ticketTypes: [],
    priorities: [],
    metric: "points",
    velocityView: "cycle",
    distributionDimension: "ticket_type",
  };
}

export interface DateRange {
  start: string;
  end: string;
}

export interface ZonedParts {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
}

const partsFormatters = new Map<string, Intl.DateTimeFormat>();

function partsFormatter(timeZone: string): Intl.DateTimeFormat {
  let formatter = partsFormatters.get(timeZone);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat("en-US", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23",
    });
    partsFormatters.set(timeZone, formatter);
  }
  return formatter;
}

export function isValidTimeZone(timeZone: string | null | undefined): boolean {
  if (!timeZone) return false;
  try {
    partsFormatter(timeZone).format(new Date());
    return true;
  } catch {
    return false;
  }
}

export function getZonedParts(date: Date, timeZone: string): ZonedParts {
  const parts = partsFormatter(timeZone).formatToParts(date);
  const read = (type: string): number => {
    const found = parts.find((part) => part.type === type);
    return found ? Number.parseInt(found.value, 10) : 0;
  };
  return {
    year: read("year"),
    month: read("month"),
    day: read("day"),
    hour: read("hour") % 24,
    minute: read("minute"),
    second: read("second"),
  };
}

export function localDateForInstant(value: Date | string, timeZone: string): string | null {
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return null;
  const parts = getZonedParts(date, timeZone);
  return `${pad4(parts.year)}-${pad2(parts.month)}-${pad2(parts.day)}`;
}

export function todayInTimeZone(timeZone: string, now: Date = new Date()): string {
  const parts = getZonedParts(now, timeZone);
  return `${pad4(parts.year)}-${pad2(parts.month)}-${pad2(parts.day)}`;
}

function pad2(value: number): string {
  return String(value).padStart(2, "0");
}

function pad4(value: number): string {
  return String(value).padStart(4, "0");
}

export function isValidDateString(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split("-").map((part) => Number.parseInt(part, 10));
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

export function localDateToUtcDate(value: string): Date {
  const [year, month, day] = value.split("-").map((part) => Number.parseInt(part, 10));
  return new Date(Date.UTC(year, month - 1, day));
}

export function formatLocalDate(value: Date): string {
  return `${pad4(value.getUTCFullYear())}-${pad2(value.getUTCMonth() + 1)}-${pad2(value.getUTCDate())}`;
}

export function addDays(value: string, days: number): string {
  const date = localDateToUtcDate(value);
  date.setUTCDate(date.getUTCDate() + days);
  return formatLocalDate(date);
}

export function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

export function addMonthsClamped(value: string, deltaMonths: number): string {
  const [year, month, day] = value.split("-").map((part) => Number.parseInt(part, 10));
  const totalMonths = year * 12 + (month - 1) + deltaMonths;
  const targetYear = Math.floor(totalMonths / 12);
  const targetMonth = (((totalMonths % 12) + 12) % 12) + 1;
  const targetDay = Math.min(day, daysInMonth(targetYear, targetMonth));
  return `${pad4(targetYear)}-${pad2(targetMonth)}-${pad2(targetDay)}`;
}

export function inclusiveSpanDays(start: string, end: string): number {
  const diff = localDateToUtcDate(end).getTime() - localDateToUtcDate(start).getTime();
  return Math.round(diff / 86_400_000) + 1;
}

export function validateCustomRange(start: string, end: string): { valid: boolean; message: string | null } {
  if (!isValidDateString(start) || !isValidDateString(end)) {
    return { valid: false, message: "Enter valid start and end dates." };
  }
  if (end < start) {
    return { valid: false, message: "End date must be on or after start date." };
  }
  return { valid: true, message: null };
}

export function resolvePeriod(
  preset: PeriodPreset,
  customStart: string,
  customEnd: string,
  timeZone: string,
  now: Date = new Date()
): DateRange {
  const today = todayInTimeZone(timeZone, now);
  const [year, month] = today.split("-").map((part) => Number.parseInt(part, 10));

  switch (preset) {
    case "last_7_days":
      return { start: addDays(today, -6), end: today };
    case "last_30_days":
      return { start: addDays(today, -29), end: today };
    case "last_month": {
      const prevMonthTotal = year * 12 + (month - 1) - 1;
      const targetYear = Math.floor(prevMonthTotal / 12);
      const targetMonth = (((prevMonthTotal % 12) + 12) % 12) + 1;
      return {
        start: `${pad4(targetYear)}-${pad2(targetMonth)}-01`,
        end: `${pad4(targetYear)}-${pad2(targetMonth)}-${pad2(daysInMonth(targetYear, targetMonth))}`,
      };
    }
    case "last_quarter": {
      const quarterStartMonth = Math.floor((month - 1) / 3) * 3 + 1;
      let prevStartMonth = quarterStartMonth - 3;
      let targetYear = year;
      if (prevStartMonth <= 0) {
        prevStartMonth += 12;
        targetYear -= 1;
      }
      const prevEndMonth = prevStartMonth + 2;
      return {
        start: `${pad4(targetYear)}-${pad2(prevStartMonth)}-01`,
        end: `${pad4(targetYear)}-${pad2(prevEndMonth)}-${pad2(daysInMonth(targetYear, prevEndMonth))}`,
      };
    }
    case "last_3_months":
      return { start: addMonthsClamped(today, -3), end: today };
    case "last_6_months":
      return { start: addMonthsClamped(today, -6), end: today };
    case "year_to_date":
      return { start: `${pad4(year)}-01-01`, end: today };
    case "last_12_months":
      return { start: addMonthsClamped(today, -12), end: today };
    case "previous_year":
      return { start: `${pad4(year - 1)}-01-01`, end: `${pad4(year - 1)}-12-31` };
    case "custom":
    default: {
      const check = validateCustomRange(customStart, customEnd);
      if (check.valid) return { start: customStart, end: customEnd };
      return { start: addDays(today, -29), end: today };
    }
  }
}

function timeZoneOffsetMs(date: Date, timeZone: string): number {
  const parts = getZonedParts(date, timeZone);
  const asUtc = Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second);
  return asUtc - date.getTime();
}

export function zonedDateTimeToInstant(dateValue: string, timeZone: string): Date {
  const [year, month, day] = dateValue.split("-").map((part) => Number.parseInt(part, 10));
  const targetUtc = Date.UTC(year, month - 1, day, 0, 0, 0);
  let candidate = targetUtc;
  for (let i = 0; i < 4; i += 1) {
    const offset = timeZoneOffsetMs(new Date(candidate), timeZone);
    const next = targetUtc - offset;
    if (next === candidate) break;
    candidate = next;
  }
  return new Date(candidate);
}

export interface PeriodBounds {
  startMs: number;
  endMsExclusive: number;
}

export function periodBounds(range: DateRange, timeZone: string): PeriodBounds {
  return {
    startMs: zonedDateTimeToInstant(range.start, timeZone).getTime(),
    endMsExclusive: zonedDateTimeToInstant(addDays(range.end, 1), timeZone).getTime(),
  };
}

export type BucketGranularity = "day" | "week" | "month";

export interface DateBucket {
  key: string;
  start: string;
  endExclusive: string;
  granularity: BucketGranularity;
}

export function developedGranularity(range: DateRange): BucketGranularity {
  const span = inclusiveSpanDays(range.start, range.end);
  if (span <= 31) return "day";
  if (span <= 90) return "week";
  return "month";
}

export function velocityPeriodGranularity(range: DateRange): "week" | "month" {
  return inclusiveSpanDays(range.start, range.end) <= 90 ? "week" : "month";
}

export function bucketStartForDate(localDate: string, granularity: BucketGranularity): string {
  if (granularity === "day") return localDate;
  if (granularity === "month") return `${localDate.slice(0, 7)}-01`;
  const utc = localDateToUtcDate(localDate);
  const daysSinceMonday = (utc.getUTCDay() + 6) % 7;
  return addDays(localDate, -daysSinceMonday);
}

export function buildDateBuckets(range: DateRange, granularity: BucketGranularity): DateBucket[] {
  const buckets: DateBucket[] = [];
  let cursor = bucketStartForDate(range.start, granularity);
  let guard = 0;
  while (cursor <= range.end && guard < 5000) {
    let next: string;
    if (granularity === "day") next = addDays(cursor, 1);
    else if (granularity === "week") next = addDays(cursor, 7);
    else next = addMonthsClamped(cursor, 1);
    buckets.push({ key: cursor, start: cursor, endExclusive: next, granularity });
    cursor = next;
    guard += 1;
  }
  return buckets;
}

export function formatCalendarDate(value: string): string {
  if (!isValidDateString(value)) return value;
  const date = localDateToUtcDate(value);
  return new Intl.DateTimeFormat(undefined, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(
    date
  );
}

export function formatCalendarDateShort(value: string): string {
  if (!isValidDateString(value)) return value;
  const date = localDateToUtcDate(value);
  return new Intl.DateTimeFormat(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

export function formatRangeLabel(range: DateRange): string {
  return `${formatCalendarDate(range.start)} to ${formatCalendarDate(range.end)}`;
}

export function formatRangeCaption(range: DateRange): string {
  const start = localDateToUtcDate(range.start);
  const end = localDateToUtcDate(range.end);
  const sameMonth = start.getUTCFullYear() === end.getUTCFullYear() && start.getUTCMonth() === end.getUTCMonth();
  if (sameMonth) {
    return new Intl.DateTimeFormat(undefined, { month: "long", year: "numeric", timeZone: "UTC" }).format(start);
  }
  const sameYear = start.getUTCFullYear() === end.getUTCFullYear();
  if (
    sameYear &&
    range.start === `${start.getUTCFullYear()}-01-01` &&
    range.end === `${start.getUTCFullYear()}-12-31`
  ) {
    return String(start.getUTCFullYear());
  }
  return formatRangeLabel(range);
}

export function formatClockInTimeZone(value: string | Date, timeZone: string): string {
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return "";
  try {
    return new Intl.DateTimeFormat(undefined, {
      hour: "2-digit",
      minute: "2-digit",
      timeZone,
    }).format(date);
  } catch {
    return "";
  }
}

export function pluralize(count: number, singular: string, plural?: string): string {
  return `${formatNumber(count)} ${count === 1 ? singular : (plural ?? `${singular}s`)}`;
}

export function formatNumber(value: number): string {
  try {
    return new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 }).format(value);
  } catch {
    return String(value);
  }
}

// ── Data loading ───────────────────────────────────────────────────────────

export interface ReportProjectData {
  project: PlaneProject;
  core: ProjectCore;
  cycles: PlaneCycle[] | null;
  cyclesError: string | null;
  estimatePoints: PlaneEstimatePoint[];
}

export interface ReportDataset {
  projects: ReportProjectData[];
  ticketTypes: PlaneTicketType[];
  failedProjectCount: number;
  failedProjectIds: string[];
  cyclesFailedCount: number;
  partial: boolean;
  loadedAt: string;
  estimatePointsById: Record<string, number>;
  statusHistory: Record<string, PlaneStatusHistoryEntry[]> | null;
  statusHistoryError: string | null;
}

function normalizeList<T>(payload: T[] | { results?: T[] } | null | undefined): T[] {
  if (Array.isArray(payload)) return payload;
  if (payload && Array.isArray(payload.results)) return payload.results;
  return [];
}

export async function loadReportDataset(slug: string, projects: PlaneProject[], force = true): Promise<ReportDataset> {
  if (projects.length === 0) {
    const ticketTypes = await getTicketTypes(slug).catch(() => [] as PlaneTicketType[]);
    return {
      projects: [],
      ticketTypes,
      failedProjectCount: 0,
      failedProjectIds: [],
      cyclesFailedCount: 0,
      partial: false,
      loadedAt: new Date().toISOString(),
      estimatePointsById: {},
      statusHistory: {},
      statusHistoryError: null,
    };
  }

  const [settled, ticketTypes, historyResult] = await Promise.all([
    Promise.allSettled(
      projects.map(async (project) => {
        const corePromise = getProjectCore(slug, project.id, force);
        const cyclesPromise = apiGet<PlaneCycle[] | { results?: PlaneCycle[] }>(
          `/api/workspaces/${slug}/projects/${project.id}/cycles/`
        )
          .then((payload) => ({ cycles: normalizeList<PlaneCycle>(payload), cyclesError: null as string | null }))
          .catch((err) => ({
            cycles: null as PlaneCycle[] | null,
            cyclesError: err instanceof Error ? err.message : "Cycle data could not be loaded.",
          }));
        const estimatesPromise = getProjectEstimates(slug, project.id).catch(() => [] as PlaneEstimatePoint[]);
        const [core, cycleResult, estimates] = await Promise.all([corePromise, cyclesPromise, estimatesPromise]);
        return {
          project,
          core,
          cycles: cycleResult.cycles,
          cyclesError: cycleResult.cyclesError,
          estimatePoints: estimates.flatMap((estimate) => estimate.points ?? []),
        };
      })
    ),
    getTicketTypes(slug).catch(() => [] as PlaneTicketType[]),
    getWorkspaceStatusHistory(
      slug,
      projects.map((project) => project.id)
    )
      .then((rows) => ({ rows, error: null as string | null }))
      .catch((err) => ({
        rows: null as PlaneStatusHistoryEntry[] | null,
        error: err instanceof Error ? err.message : "Status history could not be loaded.",
      })),
  ]);

  const loaded: ReportProjectData[] = [];
  const failedProjectIds: string[] = [];
  let fatal: unknown = null;

  for (let index = 0; index < settled.length; index += 1) {
    const result = settled[index];
    if (result.status === "fulfilled") {
      loaded.push(result.value);
    } else {
      const reason = result.reason as { status?: number } | null;
      if (reason && (reason.status === 401 || reason.status === 403)) fatal = result.reason;
      failedProjectIds.push(projects[index].id);
    }
  }

  if (fatal) throw fatal;
  if (loaded.length === 0) {
    const firstFailure = settled.find((entry) => entry.status === "rejected") as PromiseRejectedResult | undefined;
    throw firstFailure?.reason instanceof Error ? firstFailure.reason : new Error("Report could not load.");
  }

  const estimatePointsById: Record<string, number> = {};
  for (const projectData of loaded) {
    for (const point of projectData.estimatePoints) {
      if (!point || !point.id) continue;
      const parsed = Number.parseFloat(String(point.value));
      if (Number.isFinite(parsed)) estimatePointsById[point.id] = parsed;
    }
  }

  const statusHistoryByIssue: Record<string, PlaneStatusHistoryEntry[]> = {};
  if (historyResult.rows) {
    const loadedIds = new Set(loaded.map((entry) => entry.project.id));
    for (const row of historyResult.rows) {
      if (!row || !row.issue_id || !loadedIds.has(row.project_id)) continue;
      const list = statusHistoryByIssue[row.issue_id];
      if (list) list.push(row);
      else statusHistoryByIssue[row.issue_id] = [row];
    }
    for (const list of Object.values(statusHistoryByIssue)) {
      list.sort((a, b) => {
        const ta = parseIssueInstant(a.transitioned_at, "UTC");
        const tb = parseIssueInstant(b.transitioned_at, "UTC");
        return (ta ?? 0) - (tb ?? 0);
      });
    }
  }

  return {
    projects: loaded,
    ticketTypes,
    failedProjectCount: failedProjectIds.length,
    failedProjectIds,
    cyclesFailedCount: loaded.filter((entry) => entry.cyclesError).length,
    partial: failedProjectIds.length > 0,
    loadedAt: new Date().toISOString(),
    estimatePointsById,
    statusHistory: historyResult.rows ? statusHistoryByIssue : null,
    statusHistoryError: historyResult.error,
  };
}

export function datasetToSerializable(dataset: ReportDataset): ReportDataset {
  return dataset;
}

// ── Option builders ────────────────────────────────────────────────────────

export interface StatusFilterOption {
  id: string;
  name: string;
  group: string;
  color?: string;
  projectId: string;
  projectName: string;
  label: string;
}

export function collectStatusOptions(dataset: ReportDataset | null): StatusFilterOption[] {
  if (!dataset) return [];
  const raw: StatusFilterOption[] = [];
  for (const projectData of dataset.projects) {
    for (const state of projectData.core.states) {
      raw.push({
        id: state.id,
        name: state.name,
        group: state.group,
        color: state.color,
        projectId: projectData.project.id,
        projectName: projectData.project.name,
        label: state.name,
      });
    }
  }
  const nameCounts = new Map<string, number>();
  for (const option of raw) nameCounts.set(option.name, (nameCounts.get(option.name) ?? 0) + 1);
  // Preserve project order and each project's configured state sequence.
  return raw.map((option) => ({
    ...option,
    label: (nameCounts.get(option.name) ?? 0) > 1 ? `${option.name} · ${option.projectName}` : option.name,
  }));
}

export function defaultCompletedStatusIds(options: StatusFilterOption[]): string[] {
  return options.filter((option) => option.group === "completed").map((option) => option.id);
}

export interface SimpleOption {
  id: string;
  label: string;
  color?: string;
}

export function collectTagOptions(dataset: ReportDataset | null): SimpleOption[] {
  if (!dataset) return [];
  const map = new Map<string, SimpleOption>();
  for (const projectData of dataset.projects) {
    for (const label of projectData.core.labels as PlaneLabel[]) {
      if (!label || !label.id) continue;
      map.set(label.id, { id: label.id, label: label.name || label.id, color: label.color });
    }
  }
  return Array.from(map.values()).sort((a, b) => a.label.localeCompare(b.label));
}

export function collectTicketTypeOptions(dataset: ReportDataset | null): SimpleOption[] {
  if (!dataset) return [];
  const typeIds = new Set<string>();
  for (const projectData of dataset.projects) {
    for (const issue of projectData.core.issues) {
      if (issue.type_id) typeIds.add(issue.type_id);
    }
  }
  const names = new Map<string, string>();
  for (const type of dataset.ticketTypes) {
    if (type && type.id) names.set(type.id, type.name || type.id);
  }
  return Array.from(typeIds)
    .map((id) => ({ id, label: names.get(id) ?? id }))
    .sort((a, b) => a.label.localeCompare(b.label));
}

export function collectAccessibleAssigneeIds(dataset: ReportDataset | null): string[] {
  if (!dataset) return [];
  const ids = new Set<string>();
  for (const projectData of dataset.projects) {
    for (const issue of projectData.core.issues) {
      if (issue.archived_at) continue;
      for (const id of issue.assignee_ids ?? []) ids.add(id);
    }
  }
  return Array.from(ids);
}

export function collectAccessibleReporterIds(dataset: ReportDataset | null): string[] {
  if (!dataset) return [];
  const ids = new Set<string>();
  for (const projectData of dataset.projects) {
    for (const issue of projectData.core.issues) {
      if (issue.archived_at) continue;
      const id = issue.created_by ?? issue.created_by_detail?.id;
      if (id) ids.add(id);
    }
  }
  return Array.from(ids);
}

export function collectAccessibleQaEngineerIds(dataset: ReportDataset | null): string[] {
  if (!dataset) return [];
  const ids = new Set<string>();
  for (const projectData of dataset.projects) {
    for (const issue of projectData.core.issues) {
      if (issue.archived_at) continue;
      const id = issue.qa_engineer_id ?? issue.qa_engineer_detail?.id;
      if (id) ids.add(id);
    }
  }
  return Array.from(ids);
}

export function resolveSelectedStatusIds(filters: ReportFilters, options: StatusFilterOption[]): Set<string> {
  const defaultIds = defaultCompletedStatusIds(options);
  if (filters.statuses === "default") return new Set(defaultIds);
  if (filters.statuses === "all") return new Set(options.map((option) => option.id));
  return new Set(filters.statuses ?? []);
}

export function filtersAreDefaults(filters: ReportFilters): boolean {
  return (
    filters.period === "last_30_days" &&
    filters.dateBasis === "status_entry" &&
    filters.statuses === "default" &&
    filters.assignees.length === 0 &&
    filters.reporters.length === 0 &&
    filters.qaEngineers.length === 0 &&
    filters.tags.length === 0 &&
    filters.ticketTypes.length === 0 &&
    filters.priorities.length === 0
  );
}

export function hasNarrowingFilters(filters: ReportFilters): boolean {
  return (
    Array.isArray(filters.statuses) ||
    filters.assignees.length > 0 ||
    filters.reporters.length > 0 ||
    filters.qaEngineers.length > 0 ||
    filters.tags.length > 0 ||
    filters.ticketTypes.length > 0 ||
    filters.priorities.length > 0
  );
}

// ── Counting engine ────────────────────────────────────────────────────────

export interface QualifyingItem {
  project: PlaneProject;
  issue: PlaneIssue;
  state: PlaneState | undefined;
  localDate: string;
  timestamp: number;
  points: number | null;
}

export interface QualifyContext {
  range: DateRange;
  bounds: PeriodBounds;
  items: QualifyingItem[];
  selectedStatusIds: Set<string>;
  selectedHasCompleted: boolean;
  totalAccessibleIssues: number;
  dataHistoryApproximate: boolean;
}

export function resolveIssuePoints(issue: PlaneIssue, estimatePointsById: Record<string, number>): number | null {
  const raw = issue.estimate_point;
  if (raw === null || raw === undefined || raw === "") return null;
  if (typeof raw === "number") return Number.isFinite(raw) ? raw : null;
  const key = String(raw);
  if (Object.prototype.hasOwnProperty.call(estimatePointsById, key)) return estimatePointsById[key];
  const parsed = Number.parseFloat(key);
  return Number.isFinite(parsed) ? parsed : null;
}

function parseInstant(value: string | null | undefined): number | null {
  if (!value) return null;
  if (isValidDateString(value)) {
    const [year, month, day] = value.split("-").map((part) => Number.parseInt(part, 10));
    return Date.UTC(year, month - 1, day);
  }
  const ms = Date.parse(value);
  return Number.isFinite(ms) ? ms : null;
}

function parseIssueInstant(value: string | null | undefined, timeZone: string): number | null {
  if (!value) return null;
  if (isValidDateString(value)) return zonedDateTimeToInstant(value, timeZone).getTime();
  return parseInstant(value);
}

export function calendarDateOf(value: string | null | undefined, timeZone: string): string | null {
  if (!value) return null;
  if (isValidDateString(value)) return value;
  if (/^\d{4}-\d{2}-\d{2}T/.test(value)) return localDateForInstant(value, timeZone);
  return null;
}

export function qualifyReportItems(
  dataset: ReportDataset,
  filters: ReportFilters,
  timeZone: string,
  options: { cutoffByReportEnd?: boolean; now?: Date } = {}
): QualifyContext {
  const now = options.now ?? new Date();
  const cutoffByReportEnd = options.cutoffByReportEnd ?? false;
  const range = resolvePeriod(filters.period, filters.customStart, filters.customEnd, timeZone, now);
  const bounds = periodBounds(range, timeZone);
  const statusOptions = collectStatusOptions(dataset);
  const selectedStatusIds = resolveSelectedStatusIds(filters, statusOptions);
  const selectedHasCompleted = statusOptions.some(
    (option) => selectedStatusIds.has(option.id) && option.group === "completed"
  );
  const assigneeFilter = new Set(filters.assignees);
  const reporterFilter = new Set(filters.reporters);
  const qaEngineerFilter = new Set(filters.qaEngineers);
  const tagFilter = new Set(filters.tags);
  const ticketTypeFilter = new Set(filters.ticketTypes);
  const priorityFilter = new Set(filters.priorities.map((value) => value.toLowerCase()));
  const items: QualifyingItem[] = [];
  let totalAccessibleIssues = 0;
  const historyMap = dataset.statusHistory;
  const useStatusHistory = historyMap !== null;
  let missingHistoryCount = 0;

  for (const projectData of dataset.projects) {
    const stateMap = new Map(projectData.core.states.map((state) => [state.id, state]));
    for (const issue of projectData.core.issues) {
      if (issue.archived_at) continue;
      totalAccessibleIssues += 1;

      const state = stateMap.get(issue.state_id);
      if (assigneeFilter.size > 0) {
        const ids = issue.assignee_ids ?? [];
        if (!ids.some((id) => assigneeFilter.has(id))) continue;
      }
      if (reporterFilter.size > 0) {
        const reporterId = issue.created_by ?? issue.created_by_detail?.id;
        if (!reporterId || !reporterFilter.has(reporterId)) continue;
      }
      if (qaEngineerFilter.size > 0) {
        const qaId = issue.qa_engineer_id ?? issue.qa_engineer_detail?.id;
        if (!qaId || !qaEngineerFilter.has(qaId)) continue;
      }
      if (tagFilter.size > 0) {
        const ids = issue.label_ids ?? [];
        if (!ids.some((id) => tagFilter.has(id))) continue;
      }
      if (ticketTypeFilter.size > 0) {
        if (!issue.type_id || !ticketTypeFilter.has(issue.type_id)) continue;
      }
      if (priorityFilter.size > 0) {
        if (!priorityFilter.has((issue.priority ?? "none").toLowerCase())) continue;
      }

      let applicableMs: number | null = null;

      if (useStatusHistory) {
        const transitions = historyMap[issue.id] ?? [];
        if (transitions.length === 0) {
          missingHistoryCount += 1;
          continue;
        }
        const qualifyingTransitions = transitions
          .map((transition) => ({ transition, ms: parseIssueInstant(transition.transitioned_at, timeZone) }))
          .filter(
            (entry): entry is { transition: PlaneStatusHistoryEntry; ms: number } =>
              selectedStatusIds.has(entry.transition.to_state_id) && entry.ms !== null
          );

        if (filters.dateBasis === "created") {
          const enteredByEnd = cutoffByReportEnd
            ? qualifyingTransitions.some(({ ms }) => ms < bounds.endMsExclusive)
            : qualifyingTransitions.length > 0;
          if (!enteredByEnd) continue;
          applicableMs = parseIssueInstant(issue.created_at, timeZone);
        } else {
          if (qualifyingTransitions.length === 0) continue;
          applicableMs = qualifyingTransitions[qualifyingTransitions.length - 1].ms;
        }
        if (applicableMs === null) continue;
      } else {
        const currentSelected = selectedStatusIds.has(issue.state_id);
        const completedEvidence = selectedHasCompleted ? parseIssueInstant(issue.completed_at, timeZone) : null;
        const everEnteredSelected = currentSelected || completedEvidence !== null;

        if (filters.dateBasis === "created") {
          if (!everEnteredSelected) continue;
          if (cutoffByReportEnd) {
            let entryMs: number | null = null;
            if (currentSelected) {
              entryMs =
                (state?.group === "completed" ? parseIssueInstant(issue.completed_at, timeZone) : null) ??
                parseIssueInstant(issue.completed_at, timeZone) ??
                parseIssueInstant(issue.updated_at, timeZone) ??
                parseIssueInstant(issue.created_at, timeZone);
            } else {
              entryMs = completedEvidence;
            }
            if (entryMs === null || entryMs >= bounds.endMsExclusive) continue;
          }
          applicableMs = parseIssueInstant(issue.created_at, timeZone);
          if (applicableMs === null && isValidDateString(issue.created_at)) {
            applicableMs = zonedDateTimeToInstant(issue.created_at, timeZone).getTime();
          }
        } else {
          if (currentSelected) {
            if ((state?.group === "completed" || selectedHasCompleted) && issue.completed_at) {
              applicableMs = parseIssueInstant(issue.completed_at, timeZone);
            }
            if (applicableMs === null) {
              applicableMs =
                parseIssueInstant(issue.updated_at, timeZone) ??
                parseIssueInstant(issue.completed_at, timeZone) ??
                parseIssueInstant(issue.created_at, timeZone);
            }
          } else if (completedEvidence !== null) {
            applicableMs = completedEvidence;
          }
          if (applicableMs === null) continue;
        }
      }

      if (applicableMs < bounds.startMs || applicableMs >= bounds.endMsExclusive) continue;
      const localDate = localDateForInstant(new Date(applicableMs), timeZone);
      if (!localDate) continue;

      items.push({
        project: projectData.project,
        issue,
        state,
        localDate,
        timestamp: applicableMs,
        points: resolveIssuePoints(issue, dataset.estimatePointsById),
      });
    }
  }

  return {
    range,
    bounds,
    items,
    selectedStatusIds,
    selectedHasCompleted,
    totalAccessibleIssues,
    dataHistoryApproximate: !useStatusHistory || missingHistoryCount > 0,
  };
}

export interface ReportBucketValue {
  key: string;
  label: string;
  itemCount: number;
  points: number;
  notEstimated: number;
  value: number;
  kind?: "cycle" | "outside" | "period" | "dimension";
  sublabel?: string;
}

export interface SeriesReportResult {
  kind: "developed" | "velocity-period" | "velocity-cycle";
  report: ReportKind;
  range: DateRange;
  metric: Metric;
  buckets: ReportBucketValue[];
  totalItems: number;
  totalPoints: number;
  totalTickets: number;
  totalValue: number;
  totalNotEstimated: number;
  granularity?: BucketGranularity;
  noDatedCycles: boolean;
  datedCycleCount: number;
  omittedCycleCount: number;
  outsideCount: number;
  omittedDisclosure: string | null;
  outsideDisclosure: string | null;
  dataHistoryApproximate: boolean;
  totalAccessibleIssues: number;
}

export interface DistributionReportResult {
  kind: "distribution";
  report: "distribution";
  range: DateRange;
  dimension: DistributionDimension;
  buckets: ReportBucketValue[];
  totalItems: number;
  totalCounts: number;
  totalValue: number;
  multiplicityNote: string | null;
  dataHistoryApproximate: boolean;
  totalAccessibleIssues: number;
}

function aggregateBucket(acc: { itemCount: number; points: number; notEstimated: number }, item: QualifyingItem) {
  acc.itemCount += 1;
  if (item.points === null) acc.notEstimated += 1;
  else acc.points += item.points;
}

function metricValue(acc: { itemCount: number; points: number }, metric: Metric): number {
  return metric === "points" ? acc.points : acc.itemCount;
}

export function computeDevelopedReport(
  dataset: ReportDataset,
  filters: ReportFilters,
  timeZone: string,
  now: Date = new Date()
): SeriesReportResult {
  const context = qualifyReportItems(dataset, filters, timeZone, { cutoffByReportEnd: false, now });
  const granularity = developedGranularity(context.range);
  const buckets = buildDateBuckets(context.range, granularity);
  const accMap = new Map<string, { itemCount: number; points: number; notEstimated: number }>();
  for (const bucket of buckets) accMap.set(bucket.key, { itemCount: 0, points: 0, notEstimated: 0 });

  for (const item of context.items) {
    const key = bucketStartForDate(item.localDate, granularity);
    let acc = accMap.get(key);
    if (!acc) {
      acc = { itemCount: 0, points: 0, notEstimated: 0 };
      accMap.set(key, acc);
    }
    aggregateBucket(acc, item);
  }

  const metric = filters.metric;
  const resultBuckets: ReportBucketValue[] = buckets.map((bucket) => {
    const acc = accMap.get(bucket.key) ?? { itemCount: 0, points: 0, notEstimated: 0 };
    return {
      key: bucket.key,
      label: formatCalendarDate(bucket.start),
      itemCount: acc.itemCount,
      points: acc.points,
      notEstimated: acc.notEstimated,
      value: metricValue(acc, metric),
      kind: "period",
      sublabel:
        bucket.granularity === "week"
          ? `${formatCalendarDateShort(bucket.start)} – ${formatCalendarDateShort(addDays(bucket.endExclusive, -1))}`
          : undefined,
    };
  });

  const totalItems = resultBuckets.reduce((sum, bucket) => sum + bucket.itemCount, 0);
  const totalPoints = resultBuckets.reduce((sum, bucket) => sum + bucket.points, 0);
  const totalNotEstimated = resultBuckets.reduce((sum, bucket) => sum + bucket.notEstimated, 0);

  return {
    kind: "developed",
    report: "developed",
    range: context.range,
    metric,
    buckets: resultBuckets,
    totalItems,
    totalPoints,
    totalTickets: totalItems,
    totalValue: metric === "points" ? totalPoints : totalItems,
    totalNotEstimated,
    granularity,
    noDatedCycles: false,
    datedCycleCount: 0,
    omittedCycleCount: 0,
    outsideCount: 0,
    omittedDisclosure: null,
    outsideDisclosure: null,
    dataHistoryApproximate: context.dataHistoryApproximate,
    totalAccessibleIssues: context.totalAccessibleIssues,
  };
}

export function computeVelocityPeriodReport(
  dataset: ReportDataset,
  filters: ReportFilters,
  timeZone: string,
  now: Date = new Date()
): SeriesReportResult {
  const context = qualifyReportItems(dataset, filters, timeZone, {
    cutoffByReportEnd: filters.dateBasis === "created",
    now,
  });
  const granularity = velocityPeriodGranularity(context.range);
  const buckets = buildDateBuckets(context.range, granularity);
  const accMap = new Map<string, { itemCount: number; points: number; notEstimated: number }>();
  for (const bucket of buckets) accMap.set(bucket.key, { itemCount: 0, points: 0, notEstimated: 0 });

  for (const item of context.items) {
    const key = bucketStartForDate(item.localDate, granularity);
    let acc = accMap.get(key);
    if (!acc) {
      acc = { itemCount: 0, points: 0, notEstimated: 0 };
      accMap.set(key, acc);
    }
    aggregateBucket(acc, item);
  }

  const metric = filters.metric;
  const resultBuckets: ReportBucketValue[] = buckets.map((bucket) => {
    const acc = accMap.get(bucket.key) ?? { itemCount: 0, points: 0, notEstimated: 0 };
    return {
      key: bucket.key,
      label: formatCalendarDate(bucket.start),
      itemCount: acc.itemCount,
      points: acc.points,
      notEstimated: acc.notEstimated,
      value: metricValue(acc, metric),
      kind: "period",
      sublabel:
        bucket.granularity === "week"
          ? `${formatCalendarDateShort(bucket.start)} – ${formatCalendarDateShort(addDays(bucket.endExclusive, -1))}`
          : undefined,
    };
  });

  const totalItems = resultBuckets.reduce((sum, bucket) => sum + bucket.itemCount, 0);
  const totalPoints = resultBuckets.reduce((sum, bucket) => sum + bucket.points, 0);
  const totalNotEstimated = resultBuckets.reduce((sum, bucket) => sum + bucket.notEstimated, 0);

  return {
    kind: "velocity-period",
    report: "velocity",
    range: context.range,
    metric,
    buckets: resultBuckets,
    totalItems,
    totalPoints,
    totalTickets: totalItems,
    totalValue: metric === "points" ? totalPoints : totalItems,
    totalNotEstimated,
    granularity,
    noDatedCycles: false,
    datedCycleCount: 0,
    omittedCycleCount: 0,
    outsideCount: 0,
    omittedDisclosure: null,
    outsideDisclosure: null,
    dataHistoryApproximate: context.dataHistoryApproximate,
    totalAccessibleIssues: context.totalAccessibleIssues,
  };
}

interface DatedCycle {
  key: string;
  projectId: string;
  projectName: string;
  cycleId: string;
  label: string;
  start: string;
  end: string;
}

export function computeVelocityCycleReport(
  dataset: ReportDataset,
  filters: ReportFilters,
  timeZone: string,
  now: Date = new Date()
): SeriesReportResult {
  const context = qualifyReportItems(dataset, filters, timeZone, {
    cutoffByReportEnd: filters.dateBasis === "created",
    now,
  });
  const datedCycles: DatedCycle[] = [];
  let omittedCycleCount = 0;

  for (const projectData of dataset.projects) {
    for (const cycle of projectData.cycles ?? []) {
      const start = calendarDateOf(cycle.start_date, timeZone);
      const end = calendarDateOf(cycle.end_date, timeZone);
      if (!start || !end) {
        omittedCycleCount += 1;
        continue;
      }
      datedCycles.push({
        key: `${projectData.project.id}:${cycle.id}`,
        projectId: projectData.project.id,
        projectName: projectData.project.name,
        cycleId: cycle.id,
        label: `${projectData.project.name} · ${cycle.name}`,
        start,
        end,
      });
    }
  }

  datedCycles.sort(
    (a, b) =>
      a.start.localeCompare(b.start) || a.projectName.localeCompare(b.projectName) || a.label.localeCompare(b.label)
  );

  const omittedDisclosure =
    omittedCycleCount > 0 ? `Cycles without a start or end date are omitted: ${omittedCycleCount}.` : null;

  if (datedCycles.length === 0) {
    return {
      kind: "velocity-cycle",
      report: "velocity",
      range: context.range,
      metric: filters.metric,
      buckets: [],
      totalItems: 0,
      totalPoints: 0,
      totalTickets: 0,
      totalValue: 0,
      totalNotEstimated: 0,
      noDatedCycles: true,
      datedCycleCount: 0,
      omittedCycleCount,
      outsideCount: 0,
      omittedDisclosure,
      outsideDisclosure: null,
      dataHistoryApproximate: context.dataHistoryApproximate,
      totalAccessibleIssues: context.totalAccessibleIssues,
    };
  }

  const cyclesByProject = new Map<string, DatedCycle[]>();
  for (const cycle of datedCycles) {
    const list = cyclesByProject.get(cycle.projectId);
    if (list) list.push(cycle);
    else cyclesByProject.set(cycle.projectId, [cycle]);
  }

  const accMap = new Map<string, { itemCount: number; points: number; notEstimated: number }>();
  for (const cycle of datedCycles) accMap.set(cycle.key, { itemCount: 0, points: 0, notEstimated: 0 });
  const outsideAcc = { itemCount: 0, points: 0, notEstimated: 0 };

  for (const item of context.items) {
    const projectCycles = cyclesByProject.get(item.project.id) ?? [];
    let chosen: DatedCycle | null = null;
    for (const cycle of projectCycles) {
      if (item.localDate < cycle.start || item.localDate > cycle.end) continue;
      if (!chosen || cycle.start > chosen.start) chosen = cycle;
    }
    if (chosen) {
      const acc = accMap.get(chosen.key)!;
      aggregateBucket(acc, item);
    } else {
      aggregateBucket(outsideAcc, item);
    }
  }

  const metric = filters.metric;
  const resultBuckets: ReportBucketValue[] = datedCycles.map((cycle) => {
    const acc = accMap.get(cycle.key) ?? { itemCount: 0, points: 0, notEstimated: 0 };
    return {
      key: cycle.key,
      label: cycle.label,
      itemCount: acc.itemCount,
      points: acc.points,
      notEstimated: acc.notEstimated,
      value: metricValue(acc, metric),
      kind: "cycle",
      sublabel: `${formatCalendarDateShort(cycle.start)} – ${formatCalendarDateShort(cycle.end)}`,
    };
  });

  const outsideCount = outsideAcc.itemCount;
  if (outsideCount > 0) {
    resultBuckets.push({
      key: "__outside__",
      label: "Outside cycles",
      itemCount: outsideAcc.itemCount,
      points: outsideAcc.points,
      notEstimated: outsideAcc.notEstimated,
      value: metricValue(outsideAcc, metric),
      kind: "outside",
      sublabel: "Not in any dated cycle",
    });
  }

  const totalItems = resultBuckets.reduce((sum, bucket) => sum + bucket.itemCount, 0);
  const totalPoints = resultBuckets.reduce((sum, bucket) => sum + bucket.points, 0);
  const totalNotEstimated = resultBuckets.reduce((sum, bucket) => sum + bucket.notEstimated, 0);

  return {
    kind: "velocity-cycle",
    report: "velocity",
    range: context.range,
    metric,
    buckets: resultBuckets,
    totalItems,
    totalPoints,
    totalTickets: totalItems,
    totalValue: metric === "points" ? totalPoints : totalItems,
    totalNotEstimated,
    noDatedCycles: false,
    datedCycleCount: datedCycles.length,
    omittedCycleCount,
    outsideCount,
    omittedDisclosure,
    outsideDisclosure:
      outsideCount > 0
        ? `Outside cycles contains ${pluralize(outsideCount, "work item")} not in any dated cycle.`
        : null,
    dataHistoryApproximate: context.dataHistoryApproximate,
    totalAccessibleIssues: context.totalAccessibleIssues,
  };
}

export function computeDistributionReport(
  dataset: ReportDataset,
  filters: ReportFilters,
  timeZone: string,
  dimension: DistributionDimension,
  memberNames: Record<string, string>,
  now: Date = new Date()
): DistributionReportResult {
  const context = qualifyReportItems(dataset, filters, timeZone, {
    cutoffByReportEnd: filters.dateBasis === "created",
    now,
  });

  const ticketTypesById = new Map<string, string>();
  for (const type of dataset.ticketTypes) {
    if (type && type.id) ticketTypesById.set(type.id, type.name || type.id);
  }
  const labelsById = new Map<string, string>();
  for (const projectData of dataset.projects) {
    for (const label of projectData.core.labels) {
      if (label && label.id) labelsById.set(label.id, label.name || label.id);
    }
  }

  const bucketCounts = new Map<string, { label: string; count: number }>();
  const increment = (key: string, label: string) => {
    const existing = bucketCounts.get(key);
    if (existing) existing.count += 1;
    else bucketCounts.set(key, { label, count: 1 });
  };

  for (const item of context.items) {
    if (dimension === "ticket_type") {
      if (item.issue.type_id) {
        increment(item.issue.type_id, ticketTypesById.get(item.issue.type_id) ?? "Unknown work item type");
      } else {
        increment("__untyped__", "Untyped");
      }
    } else if (dimension === "assignee") {
      const ids = Array.from(new Set(item.issue.assignee_ids ?? []));
      if (ids.length === 0) {
        increment("__unassigned__", "Unassigned");
      } else {
        for (const id of ids) {
          increment(id, memberNames[id] ?? "Unknown assignee");
        }
      }
    } else {
      const ids = Array.from(new Set(item.issue.label_ids ?? []));
      if (ids.length === 0) {
        increment("__untagged__", "Untagged");
      } else {
        for (const id of ids) {
          increment(id, labelsById.get(id) ?? "Unknown tag");
        }
      }
    }
  }

  const buckets: ReportBucketValue[] = Array.from(bucketCounts.entries())
    .map(([key, entry]) => ({
      key,
      label: entry.label,
      itemCount: entry.count,
      points: 0,
      notEstimated: 0,
      value: entry.count,
      kind: "dimension" as const,
    }))
    .sort((a, b) => b.value - a.value || a.label.localeCompare(b.label));

  const totalCounts = buckets.reduce((sum, bucket) => sum + bucket.value, 0);
  const totalItems = context.items.length;
  let multiplicityNote: string | null = null;
  if (dimension === "tags") {
    multiplicityNote = `${pluralize(totalCounts, "tag count")} across ${pluralize(totalItems, "work item")}; work items with multiple tags count under each tag`;
  } else if (dimension === "assignee") {
    multiplicityNote = `${pluralize(totalCounts, "assignee count")} across ${pluralize(totalItems, "work item")}; work items with multiple assignees count under each assignee`;
  }

  return {
    kind: "distribution",
    report: "distribution",
    range: context.range,
    dimension,
    buckets,
    totalItems,
    totalCounts,
    totalValue: totalCounts,
    multiplicityNote,
    dataHistoryApproximate: context.dataHistoryApproximate,
    totalAccessibleIssues: context.totalAccessibleIssues,
  };
}

// ── Query / address state ──────────────────────────────────────────────────

export interface ParsedReportQuery {
  rawQuery: string;
  filters: ReportFilters;
  notices: string[];
  retiredNotice: string | null;
  hadFilterValues: boolean;
  hadCustomInvalid: boolean;
}

function parseListValue(params: URLSearchParams, keys: string[]): string[] | null {
  const values: string[] = [];
  let found = false;
  for (const key of keys) {
    for (const raw of params.getAll(key)) {
      if (!raw) continue;
      found = true;
      for (const part of raw.split(",")) {
        const trimmed = part.trim();
        if (trimmed) values.push(trimmed);
      }
    }
  }
  return found ? values : null;
}

export function parseReportQuery(pathOrQuery: string): ParsedReportQuery {
  const rawQuery = pathOrQuery.includes("?") ? pathOrQuery.slice(pathOrQuery.indexOf("?") + 1) : "";
  const params = new URLSearchParams(rawQuery);
  const filters = defaultReportFilters();
  const notices: string[] = [];
  let retiredNotice: string | null = null;
  let hadFilterValues = false;
  let hadCustomInvalid = false;

  const periodRaw = params.get("period");
  if (periodRaw) {
    const mapped = PERIOD_ALIASES[periodRaw.toLowerCase()];
    if (mapped) filters.period = mapped;
    else notices.push("Selection reset to default: Last 30 days.");
  }

  const startRaw = params.get("start") ?? "";
  const endRaw = params.get("end") ?? "";
  if (filters.period === "custom" || startRaw || endRaw) {
    if (filters.period === "custom") {
      const check = validateCustomRange(startRaw, endRaw);
      if (check.valid) {
        filters.customStart = startRaw;
        filters.customEnd = endRaw;
      } else {
        hadCustomInvalid = true;
        filters.period = "last_30_days";
        notices.push(NOTICE_RESET_DEFAULTS);
      }
    }
  }

  const metricRaw = params.get("metric");
  if (metricRaw) {
    const lower = metricRaw.toLowerCase();
    if (lower === "points" || lower === "tickets") filters.metric = lower;
    else notices.push("Selection reset to default: Points.");
  }

  const basisRaw = params.get("date_basis") ?? params.get("dateBasis") ?? params.get("basis");
  if (basisRaw) {
    const normalized = basisRaw.toLowerCase().replace(/-/g, "_");
    if (normalized === "status_entry" || normalized === "created") filters.dateBasis = normalized;
    else notices.push(NOTICE_RESET_DEFAULTS);
  }

  const statusesRaw = parseListValue(params, ["statuses", "status"]);
  if (statusesRaw) {
    hadFilterValues = true;
    if (statusesRaw.length === 1 && statusesRaw[0].toLowerCase() === "all") {
      filters.statuses = "all";
    } else {
      filters.statuses = statusesRaw;
    }
  }

  const assigneesRaw = parseListValue(params, ["assignees", "assignee"]);
  if (assigneesRaw) {
    hadFilterValues = true;
    filters.assignees = assigneesRaw;
  }
  const reportersRaw = parseListValue(params, ["reporters", "reporter", "created_by"]);
  if (reportersRaw) {
    hadFilterValues = true;
    filters.reporters = reportersRaw;
  }
  const qaEngineersRaw = parseListValue(params, ["qa_engineers", "qa_engineer", "qa"]);
  if (qaEngineersRaw) {
    hadFilterValues = true;
    filters.qaEngineers = qaEngineersRaw;
  }
  const tagsRaw = parseListValue(params, ["tags", "tag"]);
  if (tagsRaw) {
    hadFilterValues = true;
    filters.tags = tagsRaw;
  }
  const ticketTypesRaw = parseListValue(params, ["work_item_types", "work_item_type", "issue_types"]);
  if (ticketTypesRaw) {
    hadFilterValues = true;
    filters.ticketTypes = ticketTypesRaw;
  }
  const prioritiesRaw = parseListValue(params, ["priority", "priorities"]);
  if (prioritiesRaw) {
    hadFilterValues = true;
    filters.priorities = prioritiesRaw;
  }

  const viewRaw = params.get("view") ?? params.get("velocity_view");
  if (viewRaw) {
    const normalized = viewRaw.toLowerCase().replace(/-/g, "_");
    if (normalized === "cycle" || normalized === "by_cycle") filters.velocityView = "cycle";
    else if (normalized === "period" || normalized === "by_period") filters.velocityView = "period";
    else notices.push("Selection reset to default: By cycle.");
  }

  const breakdownRaw = params.get("breakdown") ?? params.get("group_by");
  if (breakdownRaw) {
    const normalized = breakdownRaw.toLowerCase().replace(/-/g, "_");
    if (normalized === "assignee") filters.distributionDimension = "assignee";
    else if (normalized === "tags" || normalized === "tag" || normalized === "labels")
      filters.distributionDimension = "tags";
    else if (normalized === "ticket_type" || normalized === "type" || normalized === "ticket_type_id") {
      filters.distributionDimension = "ticket_type";
    } else if (normalized === "status" || normalized === "state") {
      filters.distributionDimension = "ticket_type";
      retiredNotice = RETIRED_VIEW_NOTICES.state_distribution;
    } else {
      notices.push("Selection reset to default: Work item type.");
    }
  }

  const noticeRaw = params.get("notice") ?? params.get("retired");
  if (noticeRaw) {
    const normalized = noticeRaw.toLowerCase().replace(/-/g, "_");
    if (normalized.includes("state") && normalized.includes("distribution")) {
      retiredNotice = RETIRED_VIEW_NOTICES.state_distribution;
    } else if (normalized.includes("created")) {
      retiredNotice = RETIRED_VIEW_NOTICES.created_vs_resolved;
    }
  }

  if (params.get("created_vs_resolved") === "true" && !retiredNotice) {
    retiredNotice = RETIRED_VIEW_NOTICES.created_vs_resolved;
  }

  return {
    rawQuery,
    filters,
    notices,
    retiredNotice,
    hadFilterValues,
    hadCustomInvalid,
  };
}

export function serializeReportQuery(filters: ReportFilters): string {
  const params = new URLSearchParams();
  if (filters.period !== "last_30_days") params.set("period", filters.period);
  if (filters.period === "custom") {
    if (filters.customStart) params.set("start", filters.customStart);
    if (filters.customEnd) params.set("end", filters.customEnd);
  }
  if (filters.dateBasis !== "status_entry") params.set("date_basis", filters.dateBasis);
  if (filters.statuses === "all") params.set("statuses", "all");
  else if (Array.isArray(filters.statuses)) params.set("statuses", filters.statuses.join(","));
  if (filters.assignees.length) params.set("assignees", filters.assignees.join(","));
  if (filters.reporters.length) params.set("reporters", filters.reporters.join(","));
  if (filters.qaEngineers.length) params.set("qa_engineers", filters.qaEngineers.join(","));
  if (filters.tags.length) params.set("tags", filters.tags.join(","));
  if (filters.ticketTypes.length) params.set("work_item_types", filters.ticketTypes.join(","));
  if (filters.priorities.length) params.set("priority", filters.priorities.join(","));
  if (filters.metric !== "points") params.set("metric", filters.metric);
  if (filters.velocityView !== "cycle") params.set("view", filters.velocityView);
  if (filters.distributionDimension !== "ticket_type") params.set("breakdown", filters.distributionDimension);
  return params.toString();
}

export interface LegacyAnalyticsMapping {
  targetPath: string;
  notices: string[];
}

export function mapLegacyAnalyticsAddress(inputPath: string): LegacyAnalyticsMapping | null {
  const pathname = inputPath.split("?")[0];
  const isAnalytics =
    pathname === "/app/analytics" ||
    pathname.startsWith("/app/analytics/") ||
    /^\/workspaces\/[^/]+\/analytics(?:\/|$)/.test(pathname) ||
    /^\/workspaces\/[^/]+\/projects\/[^/]+\/analytics(?:\/|$)/.test(pathname) ||
    /^\/projects\/[^/]+\/analytics(?:\/|$)/.test(pathname);
  if (!isAnalytics) return null;

  const query = inputPath.includes("?") ? inputPath.slice(inputPath.indexOf("?") + 1) : "";
  const params = new URLSearchParams(query);
  const parsed = parseReportQuery(`?${query}`);
  const notices = [...parsed.notices];
  let retiredNotice = parsed.retiredNotice;

  const breakdownRaw = (params.get("breakdown") ?? params.get("group_by") ?? "").toLowerCase();
  const viewRaw = (params.get("view") ?? params.get("tab") ?? "").toLowerCase();
  const isStateDistribution =
    breakdownRaw === "status" ||
    breakdownRaw === "state" ||
    viewRaw.includes("state") ||
    pathname.toLowerCase().includes("distribution");
  const isCreatedVsResolved =
    viewRaw.includes("created") ||
    params.get("created_vs_resolved") === "true" ||
    pathname.toLowerCase().includes("created");
  const isWorkspaceRoot =
    pathname === "/app/analytics" ||
    pathname === "/app/analytics/" ||
    /^\/workspaces\/[^/]+\/analytics\/?$/.test(pathname);

  if (isStateDistribution) {
    retiredNotice = RETIRED_VIEW_NOTICES.state_distribution;
    const outParams = new URLSearchParams(
      serializeReportQuery({ ...parsed.filters, distributionDimension: parsed.filters.distributionDimension })
    );
    outParams.set("notice", "state_distribution");
    return {
      targetPath: `${REPORT_PATHS.distribution}?${outParams.toString()}`,
      notices: retiredNotice ? [...notices, retiredNotice] : notices,
    };
  }

  if (isCreatedVsResolved || isWorkspaceRoot) {
    retiredNotice = RETIRED_VIEW_NOTICES.created_vs_resolved;
  }

  const outParams = new URLSearchParams(serializeReportQuery(parsed.filters));
  if (retiredNotice) outParams.set("notice", "created_vs_resolved");
  const finalQuery = outParams.toString();
  return {
    targetPath: `${REPORT_PATHS.developed}${finalQuery ? `?${finalQuery}` : ""}`,
    notices: retiredNotice ? [...notices, retiredNotice] : notices,
  };
}
