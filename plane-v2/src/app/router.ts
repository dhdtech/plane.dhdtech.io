import { useEffect, useState } from "react";
import { parseProjectRoute } from "./util";

const LEGACY_AUTH_PATHS: Record<string, string> = {
  "/sign-in": "/sign-in",
  "/sign-up": "/sign-up",
  "/accounts/forgot-password": "/accounts/forgot-password",
  "/accounts/reset-password": "/accounts/reset-password",
  "/accounts/set-password": "/accounts/set-password",
};

export function legacyAuthPathFor(pathname: string): string | null {
  const normalized = pathname.replace(/\/+$/, "") || "/";
  return LEGACY_AUTH_PATHS[normalized] ?? null;
}

export interface PrettyKey {
  raw: string;
  kind: "issue" | "project";
  search: string;
}

const RESERVED_PRETTY_SEGMENTS = new Set([
  "sign-in",
  "sign-up",
  "accounts",
  "admin",
  "spaces",
  "api",
  "assets",
  "brand",
]);
const ISSUE_KEY_PATTERN = /^[A-Za-z0-9][A-Za-z0-9_]*-\d+$/;
const PROJECT_KEY_PATTERN = /^[A-Za-z][A-Za-z0-9_]*$/;
const SEQUENCE_PATTERN = /^\d+$/;

export function prettyKeyFromPathname(pathname: string, search = ""): PrettyKey | null {
  if (!pathname) return null;
  const segments = pathname.split("/").filter((segment) => segment.length > 0);
  if (segments.length !== 1) return null;
  let raw: string;
  try {
    raw = decodeURIComponent(segments[0]);
  } catch {
    return null;
  }
  if (!raw || raw.includes(".")) return null;
  if (RESERVED_PRETTY_SEGMENTS.has(raw.toLowerCase())) return null;
  const normalizedSearch = search && search.startsWith("?") ? search : "";
  if (ISSUE_KEY_PATTERN.test(raw)) return { raw, kind: "issue", search: normalizedSearch };
  if (PROJECT_KEY_PATTERN.test(raw)) return { raw, kind: "project", search: normalizedSearch };
  return null;
}

interface RouteProject {
  id: string;
  identifier: string;
}

let routeProjects: RouteProject[] = [];
let extraRouteProjects: RouteProject[] = [];

export function registerRouteProjects(projects: readonly RouteProject[]): void {
  routeProjects = projects.map((project) => ({ id: project.id, identifier: project.identifier }));
}

let projectEntryResolver: ((projectId: string) => string | null) | null = null;

export function registerProjectEntryResolver(resolver: ((projectId: string) => string | null) | null): void {
  projectEntryResolver = resolver;
}

export function registerRouteProject(project: RouteProject): void {
  const lower = project.identifier.toLowerCase();
  extraRouteProjects = [
    ...extraRouteProjects.filter((entry) => entry.id !== project.id && entry.identifier.toLowerCase() !== lower),
    { id: project.id, identifier: project.identifier },
  ];
}

function findProjectByIdentifier(identifier: string): RouteProject | undefined {
  const lower = identifier.toLowerCase();
  return (
    routeProjects.find((project) => project.identifier.toLowerCase() === lower) ??
    extraRouteProjects.find((project) => project.identifier.toLowerCase() === lower)
  );
}

function findProjectById(id: string): RouteProject | undefined {
  return routeProjects.find((project) => project.id === id) ?? extraRouteProjects.find((project) => project.id === id);
}

function canonicalIssueKey(rawKey: string, project?: RouteProject): string | null {
  const dash = rawKey.lastIndexOf("-");
  if (dash <= 0) return null;
  const suffix = rawKey.slice(dash + 1);
  if (!SEQUENCE_PATTERN.test(suffix)) return null;
  const prefix = project?.identifier ?? rawKey.slice(0, dash);
  return `${prefix}-${suffix}`;
}

function resolvePrettyInternalPath(pretty: PrettyKey): string | null {
  if (pretty.kind === "issue") {
    const dash = pretty.raw.lastIndexOf("-");
    const project = findProjectByIdentifier(pretty.raw.slice(0, dash));
    const key = canonicalIssueKey(pretty.raw, project);
    if (!project || !key) return null;
    return `/app/projects/${project.id}/issues/${encodeURIComponent(key)}`;
  }
  const project = findProjectByIdentifier(pretty.raw);
  if (!project) return null;
  return `/app/projects/${project.id}/work-items${pretty.search}`;
}

export function prettyPathForInternalPath(path: string): string | null {
  const normalized = path.startsWith("/") ? path : `/${path}`;
  const queryIndex = normalized.indexOf("?");
  const barePath = queryIndex >= 0 ? normalized.slice(0, queryIndex) : normalized;
  const query = queryIndex >= 0 ? normalized.slice(queryIndex) : "";
  const route = parseProjectRoute(barePath);
  if (route.isWorkItems && route.projectId) {
    const project = findProjectById(route.projectId);
    if (!project) return null;
    return `/${encodeURIComponent(project.identifier)}${query}`;
  }
  if (route.isIssue && route.issueKeyValue) {
    const project = route.projectId ? findProjectById(route.projectId) : undefined;
    const key = canonicalIssueKey(route.issueKeyValue, project);
    return key ? `/${encodeURIComponent(key)}` : null;
  }
  return null;
}

export function routeHref(path: string): string {
  const normalized = path.startsWith("/") ? path : `/${path}`;
  return prettyPathForInternalPath(normalized) ?? `/#${normalized}`;
}

export function readPath(): string {
  const raw = window.location.hash.replace(/^#/, "");
  if (raw && raw !== "/") {
    return raw.startsWith("/") ? raw : `/${raw}`;
  }
  const pretty = prettyKeyFromPathname(window.location.pathname, window.location.search);
  if (pretty) {
    return resolvePrettyInternalPath(pretty) ?? "/app/home";
  }
  const legacy = legacyAuthPathFor(window.location.pathname);
  if (legacy) return legacy;
  return "/app/home";
}

const ROUTE_CHANGE_EVENT = "plane:routechange";

export interface NavigateOptions {
  replace?: boolean;
  state?: Record<string, unknown> | null;
}

export function navigate(path: string, options: NavigateOptions = {}): void {
  let normalized = path.startsWith("/") ? path : `/${path}`;
  if (projectEntryResolver && normalized.indexOf("?") < 0) {
    const route = parseProjectRoute(normalized);
    if (route.isWorkItems && route.projectId) {
      const entry = projectEntryResolver(route.projectId);
      if (entry && entry !== normalized) normalized = entry.startsWith("/") ? entry : `/${entry}`;
    }
  }
  const pretty = prettyPathForInternalPath(normalized);
  const targetUrl = pretty ?? `/#${normalized}`;
  const currentUrl = `${window.location.pathname}${window.location.search}${window.location.hash}`;
  if (currentUrl === targetUrl) {
    if (options.state !== undefined) {
      try {
        window.history.replaceState(options.state, "", targetUrl);
      } catch {
        /* history state unavailable */
      }
    }
    window.dispatchEvent(new Event(ROUTE_CHANGE_EVENT));
    return;
  }
  try {
    if (options.replace) {
      window.history.replaceState(options.state ?? null, "", targetUrl);
    } else {
      window.history.pushState(options.state ?? null, "", targetUrl);
    }
  } catch {
    window.location.href = `${window.location.origin}/#${normalized}`;
    return;
  }
  window.dispatchEvent(new Event(ROUTE_CHANGE_EVENT));
}

const WORK_ITEMS_PATH_KEY = "plane:work-items:last-path:";

export function rememberWorkItemsPath(projectId: string, path: string): void {
  const key = `${WORK_ITEMS_PATH_KEY}${projectId}`;
  try {
    window.sessionStorage.setItem(key, path);
  } catch {
    /* storage unavailable */
  }
  try {
    window.localStorage.setItem(key, path);
  } catch {
    /* storage unavailable */
  }
}

export function readWorkItemsPath(projectId: string): string | null {
  const key = `${WORK_ITEMS_PATH_KEY}${projectId}`;
  const prefix = `/app/projects/${projectId}/work-items`;
  const valid = (value: string | null) => (value && value.startsWith(prefix) ? value : null);
  try {
    const sessionValue = valid(window.sessionStorage.getItem(key));
    if (sessionValue) return sessionValue;
  } catch {
    /* storage unavailable */
  }
  try {
    return valid(window.localStorage.getItem(key));
  } catch {
    return null;
  }
}

const PENDING_SHORT_PATH_KEY = "plane:short-url:pending";

export function rememberPendingShortPath(pretty: PrettyKey): void {
  try {
    window.sessionStorage.setItem(
      PENDING_SHORT_PATH_KEY,
      JSON.stringify({ raw: pretty.raw, kind: pretty.kind, search: pretty.search })
    );
  } catch {
    /* storage unavailable */
  }
}

export function readPendingShortPath(): PrettyKey | null {
  try {
    const stored = window.sessionStorage.getItem(PENDING_SHORT_PATH_KEY);
    if (!stored) return null;
    const parsed = JSON.parse(stored) as { raw?: unknown; kind?: unknown; search?: unknown };
    if (typeof parsed?.raw !== "string") return null;
    const raw = parsed.raw;
    if (!ISSUE_KEY_PATTERN.test(raw) && !PROJECT_KEY_PATTERN.test(raw)) return null;
    if (RESERVED_PRETTY_SEGMENTS.has(raw.toLowerCase()) || raw.includes(".")) return null;
    const kind: PrettyKey["kind"] =
      parsed.kind === "issue" || parsed.kind === "project"
        ? parsed.kind
        : ISSUE_KEY_PATTERN.test(raw)
          ? "issue"
          : "project";
    const search = typeof parsed.search === "string" && parsed.search.startsWith("?") ? parsed.search : "";
    return { raw, kind, search };
  } catch {
    return null;
  }
}

export function clearPendingShortPath(): void {
  try {
    window.sessionStorage.removeItem(PENDING_SHORT_PATH_KEY);
  } catch {
    /* storage unavailable */
  }
}

export function useHashPath(): string {
  const [path, setPath] = useState<string>(() => readPath());
  useEffect(() => {
    const onChange = () => setPath(readPath());
    window.addEventListener("hashchange", onChange);
    window.addEventListener("popstate", onChange);
    window.addEventListener(ROUTE_CHANGE_EVENT, onChange);
    return () => {
      window.removeEventListener("hashchange", onChange);
      window.removeEventListener("popstate", onChange);
      window.removeEventListener(ROUTE_CHANGE_EVENT, onChange);
    };
  }, []);
  return path;
}
