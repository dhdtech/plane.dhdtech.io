import { Component, useCallback, useEffect, useMemo, useState, type ErrorInfo, type ReactNode } from 'react';
import { AppContext, type PreviewState } from './app/context';
import { navigate, useHashPath } from './app/router';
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

function pageFor(path: string) {
  if (path === '/sign-in' || path === '/sign-up' || path === '/forgot-password' || path === '/reset-password') return <AuthPage />;
  if (path === '/onboarding') return <OnboardingPage />;
  if (path === '/admin' || path.startsWith('/admin/')) return <AdminPage />;
  if (path.startsWith('/spaces/')) return <SpacePage />;

  if (path === '/app/home' || path === '/app') return <HomePage />;
  if (path === '/app/projects') return <ProjectsPage />;
  if (path === '/app/projects/website-redesign/work-items' || path === '/app/work-items' || path === '/app/projects/website-redesign') return <WorkItemsPage />;
  if (path.startsWith('/app/projects/website-redesign/issues/')) return <IssueDetailPage />;
  if (path === '/app/cycles') return <CyclesPage />;
  if (path === '/app/modules') return <ModulesPage />;
  if (path === '/app/pages') return <PagesPage />;
  if (path === '/app/stickies') return <StickiesPage />;
  if (path === '/app/analytics') return <AnalyticsPage />;
  if (path === '/app/inbox') return <InboxPage />;
  if (path === '/app/notifications') return <NotificationsPage />;
  if (path === '/app/settings/workspace') return <SettingsPage />;
  if (path === '/app/settings/project') return <SettingsPage />;
  if (path === '/app/profile') return <ProfilePage />;
  if (path === '/app/billing') return <BillingPage />;
  return <HomePage />;
}

const STANDALONE = (path: string) =>
  path === '/sign-in' ||
  path === '/sign-up' ||
  path === '/forgot-password' ||
  path === '/reset-password' ||
  path === '/onboarding' ||
  path === '/admin' ||
  path.startsWith('/admin/') ||
  path.startsWith('/spaces/');

export function App() {
  const path = useHashPath();
  const [previewState, setPreviewState] = useState<PreviewState>('ready');
  const [createSignal, setCreateSignal] = useState(0);
  const [paletteOpen, setPaletteOpen] = useState(false);

  useEffect(() => {
    if (!window.location.hash) window.location.hash = '#/app/home';
  }, []);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [path]);

  const requestCreate = useCallback(() => setCreateSignal((n) => n + 1), []);
  const clearCreateSignal = useCallback(() => setCreateSignal(0), []);

  const value = useMemo(
    () => ({ path, navigate, previewState, setPreviewState, createSignal, requestCreate, clearCreateSignal, paletteOpen, setPaletteOpen }),
    [path, previewState, createSignal, requestCreate, clearCreateSignal, paletteOpen],
  );

  const standalone = STANDALONE(path);
  const page = pageFor(path);

  return (
    <AppContext.Provider value={value}>
      <ErrorBoundary resetKey={path}>
        {standalone ? (
          page
        ) : (
          <AppShell>
            <ErrorBoundary resetKey={path}>{page}</ErrorBoundary>
          </AppShell>
        )}
      </ErrorBoundary>
    </AppContext.Provider>
  );
}

export default App;
