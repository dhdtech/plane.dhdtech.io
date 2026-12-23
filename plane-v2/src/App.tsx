import { Component, useCallback, useEffect, useMemo, useState, type ErrorInfo, type ReactNode } from 'react';
import { AppContext, type PreviewState } from './app/context';
import { legacyAuthPathFor, navigate, useHashPath } from './app/router';
import { PlaneWorkspaceProvider, usePlane } from './app/workspace';
import { parseProjectRoute } from './app/util';
import { mapLegacyAnalyticsAddress } from './app/reporting';
import { AppShell } from './components/AppShell';
import { AdminPage } from './pages/AdminPage';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { AuthPage } from './pages/AuthPage';
import { BillingPage } from './pages/BillingPage';
import { CyclesPage } from './pages/CyclesPage';
import { HomePage } from './pages/HomePage';
import { InboxPage } from './pages/InboxPage';
import { IssueDetailPage } from './pages/IssueDetailPage';
import { ModulesPage } from './pages/ModulesPage';
import { NotificationsPage } from './pages/NotificationsPage';
import { OnboardingPage } from './pages/OnboardingPage';
import { PagesPage } from './pages/PagesPage';
import { ProfilePage } from './pages/ProfilePage';
import { ProjectsPage } from './pages/ProjectsPage';
import { ReportsPage } from './pages/ReportsPage';
import { SettingsPage } from './pages/SettingsPage';
import { SpacePage } from './pages/SpacePage';
import { StickiesPage } from './pages/StickiesPage';
import { WorkItemsPage } from './pages/WorkItemsPage';

class ErrorBoundary extends Component<{ children: ReactNode; resetKey: string }, { error: Error | null }> {
  state = { error: null as Error | null };
  static getDerivedStateFromError(error: Error) {
    return { error };
  }
  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Render error', error, info);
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
            <h1 style={{ margin: 0, fontSize: 18, color: 'var(--color-text-heading)' }}>This view could not be rendered</h1>
            <p className="muted" style={{ margin: 0 }}>{this.state.error.message}</p>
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

const AUTH_ROUTES = ['/sign-in', '/sign-up', '/forgot-password', '/reset-password', '/accounts/forgot-password', '/accounts/reset-password', '/accounts/set-password', '/onboarding'];

function isAuthRoute(path: string): boolean {
  return AUTH_ROUTES.includes(path);
}

function isPublicRoute(path: string): boolean {
  return path.startsWith('/spaces/');
}

function pageFor(path: string) {
  if (isAuthRoute(path)) return <AuthPage />;
  if (path === '/admin' || path.startsWith('/admin/')) return <AdminPage />;
  if (path.startsWith('/spaces/')) return <SpacePage />;

  const route = parseProjectRoute(path);
  if (route.isIssue) return <IssueDetailPage />;
  if (route.isWorkItems) return <WorkItemsPage />;

  if (path === '/app/home' || path === '/app' || path === '/') return <HomePage />;
  if (path === '/app/projects') return <ProjectsPage />;
  if (path === '/app/cycles') return <CyclesPage />;
  if (path === '/app/modules') return <ModulesPage />;
  if (path === '/app/pages') return <PagesPage />;
  if (path === '/app/stickies') return <StickiesPage />;
  if (path.startsWith('/app/reports')) return <ReportsPage />;
  if (path === '/app/analytics' || path.startsWith('/app/analytics/')) return <ReportsPage />;
  if (path === '/app/inbox') return <InboxPage />;
  if (path === '/app/notifications') return <NotificationsPage />;
  if (path === '/app/settings/workspace') return <SettingsPage />;
  if (path === '/app/settings/project') return <SettingsPage />;
  if (path === '/app/profile') return <ProfilePage />;
  if (path === '/app/billing') return <BillingPage />;
  return <HomePage />;
}

function AppSplash() {
  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--color-surface-default)' }}>
      <div className="stack" style={{ alignItems: 'center', gap: 14 }}>
        <div className="plane-lockup" style={{ padding: 0, minHeight: 0 }}>
          <img className="logo-light" src="/brand/logo-on-light.svg" alt="Plane" style={{ height: 32 }} />
          <img className="logo-dark" src="/brand/logo-on-dark.svg" alt="Plane" style={{ height: 32 }} />
        </div>
        <span className="muted" role="status">Loading your workspace…</span>
      </div>
    </div>
  );
}

function AuthenticatedApp() {
  const path = useHashPath();
  const { sessionLoading, authenticated, user } = usePlane();
  const [previewState, setPreviewState] = useState<PreviewState>('ready');
  const [createSignal, setCreateSignal] = useState(0);
  const [paletteOpen, setPaletteOpen] = useState(false);

  useEffect(() => {
    if (!window.location.hash && !legacyAuthPathFor(window.location.pathname)) {
      window.location.hash = '#/app/home';
    }
  }, []);

  useEffect(() => {
    const mapping = mapLegacyAnalyticsAddress(path);
    if (mapping && mapping.targetPath !== path) navigate(mapping.targetPath);
  }, [path]);

  useEffect(() => {
    if (sessionLoading) return;
    if (isAuthRoute(path)) {
      if (authenticated && path !== '/onboarding') navigate('/app/home');
      return;
    }
    if (!isPublicRoute(path) && !authenticated) {
      navigate('/sign-in');
    }
  }, [sessionLoading, authenticated, path, user]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [path]);

  const requestCreate = useCallback(() => setCreateSignal((n) => n + 1), []);
  const clearCreateSignal = useCallback(() => setCreateSignal(0), []);

  const value = useMemo(
    () => ({ path, navigate, previewState, setPreviewState, createSignal, requestCreate, clearCreateSignal, paletteOpen, setPaletteOpen }),
    [path, previewState, createSignal, requestCreate, clearCreateSignal, paletteOpen],
  );

  if (sessionLoading) return <AppSplash />;

  const authRoute = isAuthRoute(path);
  const publicRoute = isPublicRoute(path);
  if (authRoute) {
    if (authenticated && path !== '/onboarding') return <AppSplash />;
    if (path === '/onboarding') return <OnboardingPage />;
    return (
      <AppContext.Provider value={value}>
        <ErrorBoundary resetKey={path}>
          <AuthPage />
        </ErrorBoundary>
      </AppContext.Provider>
    );
  }
  if (publicRoute) {
    return (
      <AppContext.Provider value={value}>
        <ErrorBoundary resetKey={path}>
          <SpacePage />
        </ErrorBoundary>
      </AppContext.Provider>
    );
  }
  if (!authenticated) return <AppSplash />;

  return (
    <AppContext.Provider value={value}>
      <ErrorBoundary resetKey={path}>
        <AppShell>
          <ErrorBoundary resetKey={path}>{pageFor(path)}</ErrorBoundary>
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
