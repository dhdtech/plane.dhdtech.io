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
  kind: "issue" | "project" | "workspace";
  search: string;
  workspaceSlug?: string;
  deep?: boolean;
  trailingSlash?: boolean;
}

export interface DeepBrowseRoute {
  workspaceSlug: string;
  kind: "issue" | "project" | "workspace";
  key: string;
  search: string;
  trailingSlash: boolean;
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

export function deepBrowseRouteFromPathname(pathname: string, search = ""): DeepBrowseRoute | null {
  if (!pathname) return null;
  const segments = pathname.split("/").filter((segment) => segment.length > 0);
  if (segments.length < 2 || segments.length > 3 || segments[1].toLowerCase() !== "browse") return null;
  let workspaceSlug: string;
  let key = "";
  try {
    workspaceSlug = decodeURIComponent(segments[0]);
    if (segments.length === 3) key = decodeURIComponent(segments[2]);
  } catch {
    return null;
  }
  if (!workspaceSlug || workspaceSlug.includes(".") || RESERVED_PRETTY_SEGMENTS.has(workspaceSlug.toLowerCase())) {
    return null;
  }
  const normalizedSearch = search && search.startsWith("?") ? search : "";
  const trailingSlash = pathname.endsWith("/");
  if (segments.length === 2) {
    return { workspaceSlug, kind: "workspace", key: "", search: normalizedSearch, trailingSlash };
  }
  if (!key || key.includes(".")) return null;
  if (ISSUE_KEY_PATTERN.test(key)) {
    return { workspaceSlug, kind: "issue", key, search: normalizedSearch, trailingSlash };
  }
  if (PROJECT_KEY_PATTERN.test(key)) {
    return { workspaceSlug, kind: "project", key, search: normalizedSearch, trailingSlash };
  }
  return null;
}

export function prettyKeyFromPathname(pathname: string, search = ""): PrettyKey | null {
  if (!pathname) return null;
  const normalizedSearch = search && search.startsWith("?") ? search : "";
  const deep = deepBrowseRouteFromPathname(pathname, search);
  if (deep) {
    return {
      raw: deep.key,
      kind: deep.kind,
      search: normalizedSearch,
      workspaceSlug: deep.workspaceSlug,
      deep: true,
      trailingSlash: deep.trailingSlash,
    };
  }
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
let routeWorkspaceSlug: string | null = null;

export function registerRouteProjects(projects: readonly RouteProject[]): void {
  routeProjects = projects.map((project) => ({ id: project.id, identifier: project.identifier }));
}

export function registerRouteWorkspaceSlug(slug: string | null): void {
  routeWorkspaceSlug = slug ? slug.trim() : null;
}

function workspaceSlugMatches(workspaceSlug: string | undefined): boolean {
  if (!workspaceSlug) return true;
  if (!routeWorkspaceSlug) return true;
  return routeWorkspaceSlug.toLowerCase() === workspaceSlug.toLowerCase();
}

export function deepWorkItemsInternalPath(projectId: string, peekKey: string | null, search = ""): string {
  const source = new URLSearchParams(search.startsWith("?") ? search.slice(1) : search);
  const params = new URLSearchParams();
  const requestedView = source.get("view");
  if (peekKey) params.set("view", "board");
  else if (requestedView) params.set("view", requestedView);
  for (const [key, value] of source.entries()) {
    if (key === "view" || key === "peek") continue;
    params.append(key, value);
  }
  if (peekKey) params.set("peek", peekKey);
  const qs = params.toString();
  return `/app/projects/${projectId}/work-items${qs ? `?${qs}` : ""}`;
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
  if (pretty.deep && !workspaceSlugMatches(pretty.workspaceSlug)) return null;
  if (pretty.kind === "workspace") {
    return pretty.deep ? "/app/home" : null;
  }
  if (pretty.kind === "issue") {
    const dash = pretty.raw.lastIndexOf("-");
    const project = findProjectByIdentifier(pretty.raw.slice(0, dash));
    const key = canonicalIssueKey(pretty.raw, project);
    if (!project || !key) return null;
    if (pretty.deep) return deepWorkItemsInternalPath(project.id, key, pretty.search);
    return `/app/projects/${project.id}/issues/${encodeURIComponent(key)}`;
  }
  const project = findProjectByIdentifier(pretty.raw);
  if (!project) return null;
  if (pretty.deep) return deepWorkItemsInternalPath(project.id, null, pretty.search);
  return `/app/projects/${project.id}/work-items${pretty.search}`;
}

function currentDeepBrowseRoute(): DeepBrowseRoute | null {
  if (typeof window === "undefined" || !window.location) return null;
  return deepBrowseRouteFromPathname(window.location.pathname, window.location.search);
}

function deepRouteMatchesProject(route: DeepBrowseRoute | null, project: RouteProject, workspaceSlug: string): boolean {
  if (!route) return false;
  if (route.workspaceSlug.toLowerCase() !== workspaceSlug.toLowerCase()) return false;
  if (route.kind === "workspace") return true;
  if (route.kind === "project") return route.key.toLowerCase() === project.identifier.toLowerCase();
  const dash = route.key.lastIndexOf("-");
  return dash > 0 && route.key.slice(0, dash).toLowerCase() === project.identifier.toLowerCase();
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
    const params = new URLSearchParams(query.startsWith("?") ? query.slice(1) : query);
    const peekRaw = params.get("peek")?.trim() || null;
    const currentDeep = currentDeepBrowseRoute();
    const workspaceSlug = routeWorkspaceSlug ?? currentDeep?.workspaceSlug ?? null;
    const prefix = peekRaw ? peekRaw.slice(0, peekRaw.lastIndexOf("-")) : "";
    const peekValid = Boolean(
      peekRaw && peekRaw.lastIndexOf("-") > 0 && prefix.toLowerCase() === project.identifier.toLowerCase()
    );
    const deepStyle = Boolean(
      workspaceSlug &&
        (peekValid ||
          deepRouteMatchesProject(currentDeep, project, workspaceSlug))
    );
    if (deepStyle && workspaceSlug) {
      const out = new URLSearchParams();
      for (const [key, value] of params.entries()) {
        if (key === "peek") continue;
        if (key === "view" && value === "board") continue;
        if (key === "display" && value === "priority,assignee,estimate,target") continue;
        out.set(key, value);
      }
      const suffix = out.toString() ? `?${out.toString()}` : "";
      const keySegment = peekValid && peekRaw ? canonicalIssueKey(peekRaw, project) ?? project.identifier : project.identifier;
      return `/${encodeURIComponent(workspaceSlug)}/browse/${encodeURIComponent(keySegment)}/${suffix}`;
    }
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
      JSON.stringify({
        raw: pretty.raw,
        kind: pretty.kind,
        search: pretty.search,
        workspaceSlug: pretty.workspaceSlug,
        deep: pretty.deep,
        trailingSlash: pretty.trailingSlash,
      })
    );
  } catch {
    /* storage unavailable */
  }
}

export function readPendingShortPath(): PrettyKey | null {
  try {
    const stored = window.sessionStorage.getItem(PENDING_SHORT_PATH_KEY);
    if (!stored) return null;
    const parsed = JSON.parse(stored) as {
      raw?: unknown;
      kind?: unknown;
      search?: unknown;
      workspaceSlug?: unknown;
      deep?: unknown;
      trailingSlash?: unknown;
    };
    if (typeof parsed?.raw !== "string") return null;
    const raw = parsed.raw;
    const search = typeof parsed.search === "string" && parsed.search.startsWith("?") ? parsed.search : "";
    const deep = parsed.deep === true;
    const workspaceSlug =
      typeof parsed.workspaceSlug === "string" && parsed.workspaceSlug.trim()
        ? parsed.workspaceSlug.trim()
        : undefined;
    if (deep && workspaceSlug) {
      const kind: PrettyKey["kind"] =
        parsed.kind === "issue" || parsed.kind === "project" || parsed.kind === "workspace"
          ? parsed.kind
          : raw && ISSUE_KEY_PATTERN.test(raw)
            ? "issue"
            : raw && PROJECT_KEY_PATTERN.test(raw)
              ? "project"
              : "workspace";
      if (kind === "workspace") {
        if (raw) return null;
      } else if (!raw || (!ISSUE_KEY_PATTERN.test(raw) && !PROJECT_KEY_PATTERN.test(raw))) {
        return null;
      }
      if (raw.includes(".")) return null;
      return {
        raw: kind === "workspace" ? "" : raw,
        kind,
        search,
        workspaceSlug,
        deep: true,
        trailingSlash: parsed.trailingSlash === true,
      };
    }
    if (!ISSUE_KEY_PATTERN.test(raw) && !PROJECT_KEY_PATTERN.test(raw)) return null;
    if (RESERVED_PRETTY_SEGMENTS.has(raw.toLowerCase()) || raw.includes(".")) return null;
    const kind: PrettyKey["kind"] =
      parsed.kind === "issue" || parsed.kind === "project"
        ? parsed.kind
        : ISSUE_KEY_PATTERN.test(raw)
          ? "issue"
          : "project";
    return { raw, kind, search };
  } catch {
    return null;
  }
}

export function prettyHrefForPendingKey(key: PrettyKey): string | null {
  const slash = key.trailingSlash ? "/" : "";
  if (key.deep && key.workspaceSlug) {
    const base = `/${encodeURIComponent(key.workspaceSlug)}/browse`;
    if (key.kind === "workspace") return `${base}${slash}${key.search}`;
    return `${base}/${encodeURIComponent(key.raw)}${slash}${key.search}`;
  }
  if (key.kind === "workspace") return null;
  return `/${encodeURIComponent(key.raw)}${key.search}`;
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
