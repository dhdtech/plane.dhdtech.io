import { lazy } from "react";

export const loadAdminPage = () => import("../pages/AdminPage");
export const loadAuthPage = () => import("../pages/AuthPage");
export const loadBillingPage = () => import("../pages/BillingPage");
export const loadCyclesPage = () => import("../pages/CyclesPage");
export const loadHomePage = () => import("../pages/HomePage");
export const loadInboxPage = () => import("../pages/InboxPage");
export const loadIssueDetailPage = () => import("../pages/IssueDetailPage");
export const loadModulesPage = () => import("../pages/ModulesPage");
export const loadNotificationsPage = () => import("../pages/NotificationsPage");
export const loadOnboardingPage = () => import("../pages/OnboardingPage");
export const loadPagesPage = () => import("../pages/PagesPage");
export const loadProfilePage = () => import("../pages/ProfilePage");
export const loadProjectsPage = () => import("../pages/ProjectsPage");
export const loadReportsPage = () => import("../pages/ReportsPage");
export const loadSettingsPage = () => import("../pages/SettingsPage");
export const loadSpacePage = () => import("../pages/SpacePage");
export const loadStickiesPage = () => import("../pages/StickiesPage");
export const loadWorkItemsPage = () => import("../pages/WorkItemsPage");

export const AdminPage = lazy(() => loadAdminPage().then((module) => ({ default: module.AdminPage })));
export const AuthPage = lazy(() => loadAuthPage().then((module) => ({ default: module.AuthPage })));
export const BillingPage = lazy(() => loadBillingPage().then((module) => ({ default: module.BillingPage })));
export const CyclesPage = lazy(() => loadCyclesPage().then((module) => ({ default: module.CyclesPage })));
export const HomePage = lazy(() => loadHomePage().then((module) => ({ default: module.HomePage })));
export const InboxPage = lazy(() => loadInboxPage().then((module) => ({ default: module.InboxPage })));
export const IssueDetailPage = lazy(() => loadIssueDetailPage().then((module) => ({ default: module.IssueDetailPage })));
export const ModulesPage = lazy(() => loadModulesPage().then((module) => ({ default: module.ModulesPage })));
export const NotificationsPage = lazy(() =>
  loadNotificationsPage().then((module) => ({ default: module.NotificationsPage }))
);
export const OnboardingPage = lazy(() => loadOnboardingPage().then((module) => ({ default: module.OnboardingPage })));
export const PagesPage = lazy(() => loadPagesPage().then((module) => ({ default: module.PagesPage })));
export const ProfilePage = lazy(() => loadProfilePage().then((module) => ({ default: module.ProfilePage })));
export const ProjectsPage = lazy(() => loadProjectsPage().then((module) => ({ default: module.ProjectsPage })));
export const ReportsPage = lazy(() => loadReportsPage().then((module) => ({ default: module.ReportsPage })));
export const SettingsPage = lazy(() => loadSettingsPage().then((module) => ({ default: module.SettingsPage })));
export const SpacePage = lazy(() => loadSpacePage().then((module) => ({ default: module.SpacePage })));
export const StickiesPage = lazy(() => loadStickiesPage().then((module) => ({ default: module.StickiesPage })));
export const WorkItemsPage = lazy(() => loadWorkItemsPage().then((module) => ({ default: module.WorkItemsPage })));

export function preloadIssueDetailPage(): void {
  void loadIssueDetailPage().catch(() => undefined);
}

export function preloadCommonPages(): void {
  const loaders = [
    loadWorkItemsPage,
    loadIssueDetailPage,
    loadProjectsPage,
    loadHomePage,
    loadCyclesPage,
    loadModulesPage,
    loadPagesPage,
    loadSettingsPage,
  ];
  for (const loader of loaders) void loader().catch(() => undefined);
}

export function scheduleIdle(callback: () => void, timeout = 2500): () => void {
  if (typeof window === "undefined") return () => undefined;
  if (typeof window.requestIdleCallback === "function") {
    const id = window.requestIdleCallback(callback, { timeout });
    return () => window.cancelIdleCallback(id);
  }
  const id = window.setTimeout(callback, 1);
  return () => window.clearTimeout(id);
}
