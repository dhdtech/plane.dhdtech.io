import { Component, Suspense, useCallback, useEffect, useMemo, useRef, useState, type ErrorInfo, type ReactNode } from "react";
import { AppContext, useApp, type PreviewState } from "./app/context";
import { getActiveProjectId } from "./app/activeProject";
import {
  clearPendingShortPath,
  deepWorkItemsInternalPath,
  navigate,
  prettyKeyFromPathname,
  prettyPathForInternalPath,
  readPath,
  readPendingShortPath,
  registerProjectEntryResolver,
  registerRouteProject,
  registerRouteProjects,
  registerRouteWorkspaceSlug,
  rememberPendingShortPath,
  useHashPath,
  legacyAuthPathFor,
  type PrettyKey,
} from "./app/router";
import { mostViewedProjectPath, projectEntryPath } from "./app/views";
import { PlaneWorkspaceProvider, usePlane } from "./app/workspace";
import { parseProjectRoute } from "./app/util";
import { getIssueByKey } from "./api/data";
import type { PlaneProject } from "./api/types";
import { mapLegacyAnalyticsAddress, parseReportScope } from "./app/reporting";
import { AppShell } from "./components/AppShell";
import {
  AdminPage,
  AuthPage,
  BillingPage,
  CyclesPage,
  HomePage,
  InboxPage,
  IssueDetailPage,
  ModulesPage,
  NotificationsPage,
  OnboardingPage,
  PagesPage,
  preloadCommonPages,
  ProfilePage,
  ProjectsPage,
  ReportsPage,
  scheduleIdle,
  SettingsPage,
  SpacePage,
  StickiesPage,
  WorkItemsPage,
} from "./app/pageLoaders";

registerProjectEntryResolver((projectId) => projectEntryPath(projectId));

class ErrorBoundary extends Component<{ children: ReactNode; resetKey: string }, { error: Error | null }> {
  state = { error: null as Error | null };
  static getDerivedStateFromError(error: Error) {
    return { error };
  }
  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("Render error", error, info);
  }
  componentDidUpdate(prevProps: { resetKey: string }) {
    if (prevProps.resetKey !== this.props.resetKey && this.state.error) {
      this.setState({ error: null });
    }
  }
  render() {
    if (this.state.error) {
      return (
        <div className="page" style={{ padding: 24 }}>
          <div className="card stack" role="alert">
            <h1 style={{ margin: 0, fontSize: 18, color: "var(--color-text-heading)" }}>
              This view could not be rendered
            </h1>
            <p className="muted" style={{ margin: 0 }}>
              {this.state.error.message}
            </p>
            <div>
              <button type="button" className="btn-primary" onClick={() => this.setState({ error: null })}>
                Try again
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

const AUTH_ROUTES = new Set([
  "/sign-in",
  "/sign-up",
  "/forgot-password",
  "/reset-password",
  "/accounts/forgot-password",
  "/accounts/reset-password",
  "/accounts/set-password",
  "/onboarding",
]);

function isAuthRoute(path: string): boolean {
  return AUTH_ROUTES.has(path);
}

function isPublicRoute(path: string): boolean {
  return path.startsWith("/spaces/");
}

function HomeEntryRedirect() {
  const { navigate } = useApp();
  const { projects, user } = usePlane();

  useEffect(() => {
    const targetProjectId = getActiveProjectId("/app/home", projects, user?.last_project_id);
    if (targetProjectId) navigate(`/app/projects/${targetProjectId}/work-items`, { replace: true });
    else navigate("/app/overview", { replace: true });
  }, [navigate, projects, user?.last_project_id]);

  return (
    <div className="page" role="status">
      <span className="muted">Opening your workspace…</span>
    </div>
  );
}

function pageFor(path: string) {
  if (isAuthRoute(path)) return <AuthPage />;
  if (path === "/admin" || path.startsWith("/admin/")) return <AdminPage />;
  if (path.startsWith("/spaces/")) return <SpacePage />;

  const route = parseProjectRoute(path);
  if (route.isIssue) return <IssueDetailPage />;
  if (route.isWorkItems) return <WorkItemsPage />;

  if (parseReportScope(path).projectId !== null) return <ReportsPage />;

  const pathname = path.split("?")[0];
  if (pathname === "/app/overview") return <HomePage />;
  if (pathname === "/app/home" || pathname === "/app" || pathname === "/") return <HomeEntryRedirect />;
  if (pathname === "/app/projects") return <ProjectsPage />;
  if (pathname === "/app/cycles") return <CyclesPage />;
  if (pathname === "/app/modules") return <ModulesPage />;
  if (pathname === "/app/pages") return <PagesPage />;
  if (pathname === "/app/stickies") return <StickiesPage />;
  if (pathname.startsWith("/app/reports")) return <ReportsPage />;
  if (pathname === "/app/analytics" || pathname.startsWith("/app/analytics/")) return <ReportsPage />;
  if (pathname === "/app/inbox") return <InboxPage />;
  if (pathname === "/app/notifications") return <NotificationsPage />;
  if (pathname === "/app/settings/workspace") return <SettingsPage />;
  if (pathname === "/app/settings/project") return <SettingsPage />;
  if (pathname === "/app/profile") return <ProfilePage />;
  if (pathname === "/app/billing") return <BillingPage />;
  return <HomePage />;
}

function AppSplash() {
  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "var(--color-surface-default)",
      }}
    >
      <div className="stack" style={{ alignItems: "center", gap: 14 }}>
        <div className="plane-lockup" style={{ padding: 0, minHeight: 0 }}>
          <img className="logo-light" src="/brand/logo-on-light.svg" alt="Gyro" style={{ height: 32 }} />
          <img className="logo-dark" src="/brand/logo-on-dark.svg" alt="Gyro" style={{ height: 32 }} />
        </div>
        <span className="muted" role="status">
          Loading your workspace…
        </span>
      </div>
    </div>
  );
}

function RouteFallback() {
  return (
    <div className="page" role="status">
      <span className="muted">Loading…</span>
    </div>
  );
}

function currentPrettyKey(): PrettyKey | null {
  const hash = window.location.hash.replace(/^#/, "");
  if (hash && hash !== "/") return null;
  return prettyKeyFromPathname(window.location.pathname, window.location.search);
}

async function resolvePrettyTarget(
  slug: string,
  projects: PlaneProject[],
  key: PrettyKey,
  lastProjectId?: string | null
): Promise<string> {
  if (key.deep && key.workspaceSlug && key.workspaceSlug.toLowerCase() !== slug.toLowerCase()) {
    return "/app/home";
  }
  if (key.kind === "workspace") {
    const project =
      (lastProjectId ? projects.find((entry) => entry.id === lastProjectId) : null) ?? projects[0] ?? null;
    return project ? deepWorkItemsInternalPath(project.id, null, key.search) : "/app/home";
  }
  if (key.kind === "issue") {
    const dash = key.raw.lastIndexOf("-");
    const projectKey = key.raw.slice(0, dash);
    const sequence = key.raw.slice(dash + 1);
    const project = projects.find((entry) => entry.identifier.toLowerCase() === projectKey.toLowerCase());
    if (key.deep) {
      if (!project) return "/app/home";
      return deepWorkItemsInternalPath(project.id, `${project.identifier}-${sequence}`, key.search);
    }
    if (project) {
      return `/app/projects/${project.id}/issues/${encodeURIComponent(`${project.identifier}-${sequence}`)}`;
    }
    try {
      const detail = await getIssueByKey(slug, key.raw);
      if (detail?.project_id) {
        const known = projects.find((entry) => entry.id === detail.project_id);
        if (known) {
          return `/app/projects/${detail.project_id}/issues/${encodeURIComponent(`${known.identifier}-${detail.sequence_id}`)}`;
        }
        registerRouteProject({ id: detail.project_id, identifier: projectKey });
        return `/app/projects/${detail.project_id}/issues/${encodeURIComponent(key.raw)}`;
      }
    } catch {
      /* fall through to home */
    }
    return "/app/home";
  }
  const project = projects.find((entry) => entry.identifier.toLowerCase() === key.raw.toLowerCase());
  if (!project) return "/app/home";
  if (key.deep) return deepWorkItemsInternalPath(project.id, null, key.search);
  if (key.search) return `/app/projects/${project.id}/work-items${key.search}`;
  return mostViewedProjectPath(project.id);
}

function AuthenticatedApp() {
  const path = useHashPath();
  const { sessionLoading, authenticated, user, workspace, projects } = usePlane();
  registerRouteProjects(projects);
  registerRouteWorkspaceSlug(workspace?.slug ?? null);
  const [previewState, setPreviewState] = useState<PreviewState>("ready");
  const [createSignal, setCreateSignal] = useState(0);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [resolvingShortUrl, setResolvingShortUrl] = useState(() =>
    Boolean(currentPrettyKey() ?? readPendingShortPath())
  );
  const resolvingShortRef = useRef(false);

  useEffect(() => {
    const hash = window.location.hash;
    const pretty = prettyKeyFromPathname(window.location.pathname, window.location.search);
    if (!pretty) {
      if (!hash && !legacyAuthPathFor(window.location.pathname)) {
        const directPath = `${window.location.pathname}${window.location.search}`;
        const target = window.location.pathname.startsWith("/app/") ? directPath : "/app/home";
        navigate(target, { replace: true });
      }
      return;
    }
    if (hash && hash !== "#" && hash !== "#/") {
      window.history.replaceState(window.history.state, "", `/${hash}`);
      return;
    }
    rememberPendingShortPath(pretty);
  }, []);

  useEffect(() => {
    if (sessionLoading) return;
    const fromPath = currentPrettyKey();
    const pending = fromPath ?? readPendingShortPath();
    if (!pending) {
      setResolvingShortUrl(false);
      return;
    }
    if (fromPath && path !== "/app/home" && readPath() === path) {
      setResolvingShortUrl(false);
      return;
    }
    if (!authenticated) {
      rememberPendingShortPath(pending);
      return;
    }
    if (resolvingShortRef.current) return;
    if (!workspace) {
      clearPendingShortPath();
      navigate("/app/home", { replace: true });
      setResolvingShortUrl(false);
      return;
    }
    resolvingShortRef.current = true;
    setResolvingShortUrl(true);
    clearPendingShortPath();
    let cancelled = false;
    let completed = false;
    (async () => {
      let target = "/app/home";
      try {
        target = await resolvePrettyTarget(workspace.slug, projects, pending, user?.last_project_id);
      } catch {
        target = "/app/home";
      }
      if (cancelled) return;
      completed = true;
      resolvingShortRef.current = false;
      const targetHref = prettyPathForInternalPath(target);
      const currentRel = `${window.location.pathname}${window.location.search}`;
      if (targetHref !== null && targetHref === currentRel && path === target) {
        setResolvingShortUrl(false);
        return;
      }
      navigate(target, { replace: true });
      setResolvingShortUrl(false);
    })();
    return () => {
      cancelled = true;
      if (!completed) resolvingShortRef.current = false;
    };
  }, [sessionLoading, authenticated, workspace, projects, user?.last_project_id, path]);

  useEffect(() => {
    const mapping = mapLegacyAnalyticsAddress(path);
    if (mapping && mapping.targetPath !== path) navigate(mapping.targetPath);
  }, [path]);

  useEffect(() => {
    if (sessionLoading) return;
    if (isAuthRoute(path)) {
      if (authenticated && path !== "/onboarding") navigate("/app/home");
      return;
    }
    if (!isPublicRoute(path) && !authenticated) {
      const pretty = prettyKeyFromPathname(window.location.pathname, window.location.search);
      if (pretty) rememberPendingShortPath(pretty);
      navigate("/sign-in");
    }
  }, [sessionLoading, authenticated, path, user]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [path]);

  useEffect(() => {
    if (sessionLoading || !authenticated) return;
    return scheduleIdle(() => preloadCommonPages());
  }, [sessionLoading, authenticated]);

  const requestCreate = useCallback(() => setCreateSignal((n) => n + 1), []);
  const clearCreateSignal = useCallback(() => setCreateSignal(0), []);

  const value = useMemo(
    () => ({
      path,
      navigate,
      previewState,
      setPreviewState,
      createSignal,
      requestCreate,
      clearCreateSignal,
      paletteOpen,
      setPaletteOpen,
    }),
    [path, previewState, createSignal, requestCreate, clearCreateSignal, paletteOpen]
  );

  if (sessionLoading) return <AppSplash />;

  const authRoute = isAuthRoute(path);
  const publicRoute = isPublicRoute(path);
  if (authRoute) {
    if (authenticated && path !== "/onboarding") return <AppSplash />;
    if (path === "/onboarding") {
      return (
        <Suspense fallback={<AppSplash />}>
          <OnboardingPage />
        </Suspense>
      );
    }
    return (
      <AppContext.Provider value={value}>
        <ErrorBoundary resetKey={path}>
          <Suspense fallback={<AppSplash />}>
            <AuthPage />
          </Suspense>
        </ErrorBoundary>
      </AppContext.Provider>
    );
  }
  if (publicRoute) {
    return (
      <AppContext.Provider value={value}>
        <ErrorBoundary resetKey={path}>
          <Suspense fallback={<AppSplash />}>
            <SpacePage />
          </Suspense>
        </ErrorBoundary>
      </AppContext.Provider>
    );
  }
  if (resolvingShortUrl) return <AppSplash />;
  if (!authenticated) return <AppSplash />;

  return (
    <AppContext.Provider value={value}>
      <ErrorBoundary resetKey={path}>
        <AppShell>
          <ErrorBoundary resetKey={path}>
            <Suspense fallback={<RouteFallback />}>{pageFor(path)}</Suspense>
          </ErrorBoundary>
        </AppShell>
      </ErrorBoundary>
    </AppContext.Provider>
  );
}

export function App() {
  return (
    <PlaneWorkspaceProvider>
      <AuthenticatedApp />
    </PlaneWorkspaceProvider>
  );
}

export default App;
