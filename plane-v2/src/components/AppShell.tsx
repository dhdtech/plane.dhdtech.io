import { useEffect, useState, type ReactNode } from "react";
import {
  BarChart3,
  Bell,
  Boxes,
  Building2,
  ChevronDown,
  Command,
  CreditCard,
  FileText,
  FolderKanban,
  Home,
  Inbox,
  LayoutGrid,
  ListTodo,
  Menu,
  Moon,
  MoreHorizontal,
  Plus,
  RefreshCw,
  Search,
  Settings,
  Shield,
  StickyNote,
  Sun,
  User,
  X,
} from "lucide-react";
import { CommandPaletteScreen } from "@ds/command-palette-screen/CommandPaletteScreen";
import { useApp } from "../app/context";
import { REPORT_TITLES, parseReportScope } from "../app/reporting";
import { parseProjectRoute, userInitials, userName } from "../app/util";
import { usePlane } from "../app/workspace";
import { Dropdown, LogoLockup } from "./ui";

interface NavItem {
  href: string;
  label: string;
  icon: ReactNode;
  count?: number;
  badge?: boolean;
}

const TITLES: Array<[string, string]> = [
  ["/app/home", "Home"],
  ["/app/inbox", "Inbox"],
  ["/app/notifications", "Notifications"],
  ["/app/projects", "Projects"],
  ["/app/cycles", "Cycles"],
  ["/app/modules", "Modules"],
  ["/app/pages", "Pages"],
  ["/app/stickies", "Stickies"],
  ["/app/reports/developed", "Developed report"],
  ["/app/reports/velocity", "Velocity report"],
  ["/app/reports/distribution", "Distribution report"],
  ["/app/reports", "Reports"],
  ["/app/settings/workspace", "Workspace settings"],
  ["/app/settings/project", "Project settings"],
  ["/app/profile", "Profile"],
  ["/app/billing", "Billing & plans"],
  ["/admin", "Admin console"],
  ["/spaces/", "Public space"],
];

export function routeTitle(path: string): string {
  const route = parseProjectRoute(path);
  if (route.isIssue) return route.issueKeyValue ?? "Work item";
  if (route.isWorkItems) return "Work items";
  const reportScope = parseReportScope(path);
  if (reportScope.projectId) return `${REPORT_TITLES[reportScope.kind]} report`;
  const hit = TITLES.find(([prefix]) => path.startsWith(prefix));
  if (hit) return hit[1];
  return "Plane";
}

function readTheme(): "light" | "dark" {
  return document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light";
}

export function AppShell({ children }: { children: ReactNode }) {
  const { path, navigate, requestCreate, paletteOpen, setPaletteOpen } = useApp();
  const { workspace, workspaces, projects, user, signOut, switchWorkspace } = usePlane();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [theme, setTheme] = useState<"light" | "dark">(readTheme);
  const [paletteQuery, setPaletteQuery] = useState("");

  const route = parseProjectRoute(path);
  const reportScope = parseReportScope(path);
  const currentProject = projects.find((p) => p.id === route.projectId) ?? projects[0] ?? null;
  const reportProject = reportScope.projectId ? (projects.find((p) => p.id === reportScope.projectId) ?? null) : null;
  const topbarProject = reportScope.projectId
    ? reportProject
    : route.isWorkItems || route.isIssue
      ? currentProject
      : null;
  const workItemsHref = currentProject ? `/app/projects/${currentProject.id}/work-items` : "/app/projects";
  const projectReportsBase = currentProject ? `/app/projects/${currentProject.id}/reports` : null;
  const projectReportsHref = projectReportsBase ? `${projectReportsBase}/developed` : "/app/projects";
  const workspaceName = workspace?.name ?? "Workspace";

  useEffect(() => {
    setSidebarOpen(false);
    setMoreOpen(false);
  }, [path]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setPaletteOpen(!paletteOpen);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [paletteOpen, setPaletteOpen]);

  const toggleTheme = () => {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    document.documentElement.setAttribute("data-theme", next);
    try {
      localStorage.setItem("ui:theme:mode", next);
    } catch {
      /* storage unavailable */
    }
  };

  const go = (href: string) => {
    setSidebarOpen(false);
    navigate(href);
  };

  const active = (href: string) => {
    if (href === workItemsHref && workItemsHref !== "/app/projects") {
      return route.isWorkItems || route.isIssue || path === "/app/work-items";
    }
    if (href === projectReportsHref && projectReportsBase) return path.startsWith(projectReportsBase);
    if (href === "/app/projects") return path === "/app/projects";
    if (href === "/app/settings/project") return path.startsWith("/app/settings/project");
    if (href === "/app/settings/workspace") return path.startsWith("/app/settings/workspace");
    return path === href;
  };

  const primaryNav: NavItem[] = [
    { href: "/app/home", label: "Home", icon: <Home size={16} aria-hidden="true" /> },
    { href: "/app/inbox", label: "Inbox", icon: <Inbox size={16} aria-hidden="true" /> },
    { href: "/app/notifications", label: "Notifications", icon: <Bell size={16} aria-hidden="true" /> },
    { href: "/app/projects", label: "Projects", icon: <FolderKanban size={16} aria-hidden="true" /> },
    { href: workItemsHref, label: "Work items", icon: <ListTodo size={16} aria-hidden="true" /> },
    { href: "/app/cycles", label: "Cycles", icon: <RefreshCw size={16} aria-hidden="true" /> },
    { href: "/app/modules", label: "Modules", icon: <Boxes size={16} aria-hidden="true" /> },
    { href: "/app/pages", label: "Pages", icon: <FileText size={16} aria-hidden="true" /> },
    { href: "/app/stickies", label: "Stickies", icon: <StickyNote size={16} aria-hidden="true" /> },
  ];

  const reportsNav: NavItem[] = [
    { href: "/app/reports/developed", label: "Developed", icon: <BarChart3 size={16} aria-hidden="true" /> },
    { href: "/app/reports/velocity", label: "Velocity", icon: <RefreshCw size={16} aria-hidden="true" /> },
    { href: "/app/reports/distribution", label: "Distribution", icon: <LayoutGrid size={16} aria-hidden="true" /> },
  ];

  const manageNav: NavItem[] = [
    { href: "/app/settings/workspace", label: "Workspace settings", icon: <Settings size={16} aria-hidden="true" /> },
    { href: "/app/profile", label: "Profile", icon: <User size={16} aria-hidden="true" /> },
    { href: "/app/billing", label: "Billing & plans", icon: <CreditCard size={16} aria-hidden="true" /> },
    { href: "/admin", label: "Admin console", icon: <Shield size={16} aria-hidden="true" /> },
    { href: "/spaces/website-redesign", label: "Public space", icon: <LayoutGrid size={16} aria-hidden="true" /> },
  ];

  const navList = (items: NavItem[]) =>
    items.map((item) => (
      <button
        key={item.label}
        type="button"
        className="nav-item"
        data-active={active(item.href) ? "true" : undefined}
        aria-current={active(item.href) ? "page" : undefined}
        onClick={() => go(item.href)}
      >
        {item.icon}
        <span>{item.label}</span>
        {item.count ? <span className="nav-count">{item.count}</span> : null}
        {item.badge ? <span className="nav-badge" aria-label="Unread" /> : null}
      </button>
    ));

  const paletteCommands = [
    {
      id: "new-issue",
      label: "New work item",
      group: "Create",
      shortcut: "N",
      keywords: ["issue", "task", "create"],
      description: "Create a work item in the current project",
    },
    { id: "/app/home", label: "Go to Home", group: "Navigate", shortcut: "G H", keywords: ["dashboard"] },
    { id: "/app/inbox", label: "Go to Inbox", group: "Navigate", shortcut: "G I", keywords: ["requests"] },
    { id: "/app/notifications", label: "Go to Notifications", group: "Navigate", keywords: ["alerts"] },
    { id: "/app/projects", label: "Go to Projects", group: "Navigate", keywords: ["portfolio"] },
    { id: workItemsHref, label: "Go to Work items", group: "Navigate", keywords: ["issues", "board"] },
    ...projects.map((p) => ({
      id: `/app/projects/${p.id}/work-items`,
      label: `Project: ${p.name}`,
      group: "Projects",
      keywords: [p.identifier.toLowerCase(), p.name.toLowerCase()],
      description: p.identifier,
    })),
    { id: "/app/cycles", label: "Go to Cycles", group: "Navigate", keywords: ["sprints"] },
    { id: "/app/modules", label: "Go to Modules", group: "Navigate" },
    { id: "/app/pages", label: "Go to Pages", group: "Navigate", keywords: ["docs", "wiki"] },
    { id: "/app/stickies", label: "Go to Stickies", group: "Navigate", keywords: ["notes"] },
    {
      id: "/app/reports/developed",
      label: "Go to Developed report",
      group: "Reports",
      keywords: ["reports", "developed"],
    },
    {
      id: "/app/reports/velocity",
      label: "Go to Velocity report",
      group: "Reports",
      keywords: ["reports", "velocity"],
    },
    {
      id: "/app/reports/distribution",
      label: "Go to Distribution report",
      group: "Reports",
      keywords: ["reports", "distribution"],
    },
    ...(currentProject
      ? [
          {
            id: `/app/projects/${currentProject.id}/reports/developed`,
            label: `Project reports: ${currentProject.name}`,
            group: "Reports",
            keywords: [
              "reports",
              "analytics",
              currentProject.identifier.toLowerCase(),
              currentProject.name.toLowerCase(),
            ],
            description: currentProject.identifier,
          },
        ]
      : []),
    {
      id: "/app/settings/workspace",
      label: "Open workspace settings",
      group: "Workspace",
      keywords: ["members", "webhooks"],
    },
    { id: "/app/settings/project", label: "Open project settings", group: "Workspace", keywords: ["labels", "states"] },
    { id: "/app/profile", label: "Open profile", group: "Account" },
    { id: "/app/billing", label: "Open billing & plans", group: "Account" },
    { id: "/admin", label: "Open admin console", group: "Workspace" },
    { id: "/spaces/website-redesign", label: "Open public space", group: "Workspace" },
    { id: "toggle-theme", label: "Toggle light / dark theme", group: "Preferences", shortcut: "T" },
    { id: "sign-out", label: "Sign out", group: "Account" },
  ];

  const onSelectCommand = async (id: string) => {
    setPaletteOpen(false);
    setPaletteQuery("");
    if (id === "new-issue") {
      navigate(workItemsHref);
      requestCreate();
      return;
    }
    if (id === "toggle-theme") {
      toggleTheme();
      return;
    }
    if (id === "sign-out") {
      await signOut();
      navigate("/sign-in");
      return;
    }
    if (id.startsWith("/")) navigate(id);
  };

  const paletteResults = paletteQuery.trim()
    ? [
        ...projects
          .filter((p) => `${p.name} ${p.identifier}`.toLowerCase().includes(paletteQuery.trim().toLowerCase()))
          .slice(0, 6)
          .map((p) => ({
            id: `/app/projects/${p.id}/work-items`,
            title: p.name,
            subtitle: `${p.identifier} · Project`,
          })),
        ...(currentProject
          ? [
              {
                id: `/app/projects/${currentProject.id}/work-items`,
                title: `${currentProject.name} work items`,
                subtitle: "Open board",
              },
            ]
          : []),
        ...(currentProject
          ? [
              {
                id: `/app/projects/${currentProject.id}/reports/developed`,
                title: `${currentProject.name} reports`,
                subtitle: "Developed, Velocity, Distribution",
              },
            ]
          : []),
      ]
    : [];

  return (
    <div className="app-frame" data-sidebar-open={sidebarOpen ? "true" : undefined}>
      <div className="sidebar-scrim" onClick={() => setSidebarOpen(false)} aria-hidden="true" />
      <aside className="app-sidebar" aria-label="Primary navigation">
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <LogoLockup href="#/app/home" />
          <button
            type="button"
            className="icon-btn mobile-only"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close navigation"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        <Dropdown
          width={236}
          trigger={() => (
            <button type="button" className="ws-switch" aria-label="Switch workspace">
              <span className="ws-avatar" aria-hidden="true">
                {userInitials({ display_name: workspaceName })}
              </span>
              <span className="ws-meta">
                <strong>{workspaceName}</strong>
                <span>
                  {workspace
                    ? `${workspace.total_members} member${workspace.total_members === 1 ? "" : "s"}`
                    : "Workspace"}
                </span>
              </span>
              <ChevronDown
                size={14}
                aria-hidden="true"
                style={{ marginLeft: "auto", color: "var(--color-text-muted)" }}
              />
            </button>
          )}
        >
          {(close) => (
            <>
              {workspaces.map((w) => (
                <button
                  key={w.id}
                  type="button"
                  onClick={async () => {
                    close();
                    if (w.slug !== workspace?.slug) {
                      await switchWorkspace(w);
                      navigate("/app/home");
                    }
                  }}
                >
                  <span className="ws-avatar" style={{ width: 22, height: 22, fontSize: 10 }} aria-hidden="true">
                    {userInitials({ display_name: w.name })}
                  </span>
                  {w.name}{" "}
                  {w.slug === workspace?.slug ? (
                    <span className="muted" style={{ marginLeft: "auto" }}>
                      current
                    </span>
                  ) : null}
                </button>
              ))}
              <div className="sep" />
              <button
                type="button"
                onClick={() => {
                  close();
                  go("/app/settings/workspace");
                }}
              >
                <Settings size={14} aria-hidden="true" /> Workspace settings
              </button>
              <button
                type="button"
                onClick={() => {
                  close();
                  go("/app/billing");
                }}
              >
                <CreditCard size={14} aria-hidden="true" /> Billing &amp; plans
              </button>
              <button
                type="button"
                onClick={() => {
                  close();
                  go("/app/projects");
                }}
              >
                <Plus size={14} aria-hidden="true" /> New project
              </button>
            </>
          )}
        </Dropdown>

        <div className="nav-section">
          <span className="nav-label">Workspace</span>
          {navList(primaryNav)}
        </div>

        {currentProject ? (
          <div className="nav-section">
            <span className="nav-label">Project · {currentProject.name}</span>
            {navList([
              { href: workItemsHref, label: "Work items", icon: <ListTodo size={16} aria-hidden="true" /> },
              { href: projectReportsHref, label: "Reports", icon: <BarChart3 size={16} aria-hidden="true" /> },
              {
                href: "/app/settings/project",
                label: "Project settings",
                icon: <Settings size={16} aria-hidden="true" />,
              },
            ])}
          </div>
        ) : null}

        <div className="nav-section nav-reports">
          <span className="nav-label">Reports · workspace</span>
          <div className="nav-nested">{navList(reportsNav)}</div>
        </div>

        <div className="nav-section">
          <span className="nav-label">Manage</span>
          {navList(manageNav)}
        </div>

        <div className="sidebar-spacer" />

        <div className="sidebar-foot">
          <Dropdown
            width={230}
            trigger={() => (
              <button type="button" className="user-chip" aria-label="Account menu">
                <span className="avatar-fallback" aria-hidden="true">
                  {userInitials(user)}
                </span>
                <span className="user-meta">
                  <strong>{userName(user)}</strong>
                  <span>{user?.email ?? ""}</span>
                </span>
                <ChevronDown
                  size={14}
                  aria-hidden="true"
                  style={{ marginLeft: "auto", color: "var(--color-text-muted)" }}
                />
              </button>
            )}
          >
            {(close) => (
              <>
                <button
                  type="button"
                  onClick={() => {
                    close();
                    go("/app/profile");
                  }}
                >
                  <User size={14} aria-hidden="true" /> Profile
                </button>
                <button
                  type="button"
                  onClick={() => {
                    close();
                    go("/app/settings/workspace");
                  }}
                >
                  <Settings size={14} aria-hidden="true" /> Workspace settings
                </button>
                <button
                  type="button"
                  onClick={() => {
                    close();
                    go("/app/billing");
                  }}
                >
                  <CreditCard size={14} aria-hidden="true" /> Billing
                </button>
                <button
                  type="button"
                  onClick={() => {
                    close();
                    go("/admin");
                  }}
                >
                  <Shield size={14} aria-hidden="true" /> Admin console
                </button>
                <div className="sep" />
                <button
                  type="button"
                  onClick={async () => {
                    close();
                    await signOut();
                    navigate("/sign-in");
                  }}
                >
                  Sign out
                </button>
              </>
            )}
          </Dropdown>
        </div>
      </aside>

      <div className="app-main">
        <header className="app-topbar">
          <button
            type="button"
            className="icon-btn mobile-only"
            onClick={() => setSidebarOpen(true)}
            aria-label="Open navigation"
          >
            <Menu size={16} aria-hidden="true" />
          </button>
          <div className="topbar-context">
            <span>{workspaceName}</span>
            {topbarProject ? (
              <>
                <span aria-hidden="true">/</span>
                <span>{topbarProject.name}</span>
                <span aria-hidden="true">/</span>
                {route.isIssue ? <span>Work items</span> : null}
              </>
            ) : null}
            <span aria-hidden="true">/</span>
            <strong>{routeTitle(path)}</strong>
          </div>
          <button
            type="button"
            className="topbar-search"
            onClick={() => setPaletteOpen(true)}
            aria-label="Search or jump to…"
          >
            <Search size={14} aria-hidden="true" />
            <span className="search-label">Search or jump to…</span>
            <kbd>
              <Command size={9} aria-hidden="true" style={{ display: "inline", verticalAlign: "-1px" }} />K
            </kbd>
          </button>
          <div className="topbar-actions">
            <button
              type="button"
              className="icon-btn"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
            >
              {theme === "dark" ? <Sun size={16} aria-hidden="true" /> : <Moon size={16} aria-hidden="true" />}
            </button>
            <button
              type="button"
              className="btn-primary"
              onClick={() => {
                navigate(workItemsHref);
                requestCreate();
              }}
            >
              <Plus size={14} aria-hidden="true" /> <span className="hide-xs">New work item</span>
            </button>
          </div>
        </header>

        <main className="app-content">{children}</main>
      </div>

      <button
        type="button"
        className="mobile-fab"
        aria-label="New work item"
        onClick={() => {
          navigate(workItemsHref);
          requestCreate();
        }}
      >
        <Plus size={20} aria-hidden="true" />
      </button>

      <nav className="bottom-nav" aria-label="Mobile navigation">
        <button
          type="button"
          className="bottom-nav-item"
          data-active={path === "/app/home" ? "true" : undefined}
          onClick={() => go("/app/home")}
        >
          <Home size={18} aria-hidden="true" />
          <span>Home</span>
        </button>
        <button
          type="button"
          className="bottom-nav-item"
          data-active={route.isWorkItems || route.isIssue ? "true" : undefined}
          onClick={() => go(workItemsHref)}
        >
          <ListTodo size={18} aria-hidden="true" />
          <span>Work items</span>
        </button>
        <button
          type="button"
          className="bottom-nav-item"
          data-active={path === "/app/projects" ? "true" : undefined}
          onClick={() => go("/app/projects")}
        >
          <FolderKanban size={18} aria-hidden="true" />
          <span>Projects</span>
        </button>
        <button
          type="button"
          className="bottom-nav-item"
          data-active={path === "/app/inbox" ? "true" : undefined}
          onClick={() => go("/app/inbox")}
        >
          <Inbox size={18} aria-hidden="true" />
          <span>Inbox</span>
        </button>
        <button type="button" className="bottom-nav-item" aria-expanded={moreOpen} onClick={() => setMoreOpen(true)}>
          <MoreHorizontal size={18} aria-hidden="true" />
          <span>More</span>
        </button>
      </nav>

      {moreOpen ? (
        <div className="more-sheet-wrap">
          <div className="more-sheet-scrim" onClick={() => setMoreOpen(false)} aria-hidden="true" />
          <div className="more-sheet" role="dialog" aria-modal="true" aria-label="More destinations">
            <div className="section-row">
              <h2 className="card-title">More</h2>
              <button type="button" className="icon-btn" aria-label="Close More" onClick={() => setMoreOpen(false)}>
                <X size={16} aria-hidden="true" />
              </button>
            </div>
            <button type="button" className="more-sheet-item" onClick={() => go("/app/settings/workspace")}>
              <Settings size={16} aria-hidden="true" /> Workspace settings
            </button>
            <button type="button" className="more-sheet-item" onClick={() => go("/app/settings/project")}>
              <Settings size={16} aria-hidden="true" /> Project settings
            </button>
            <button type="button" className="more-sheet-item" onClick={() => go("/app/reports/developed")}>
              <BarChart3 size={16} aria-hidden="true" /> Reports
            </button>
            <div className="more-sheet-nested">
              <button type="button" className="more-sheet-item" onClick={() => go("/app/reports/developed")}>
                Developed
              </button>
              <button type="button" className="more-sheet-item" onClick={() => go("/app/reports/velocity")}>
                Velocity
              </button>
              <button type="button" className="more-sheet-item" onClick={() => go("/app/reports/distribution")}>
                Distribution
              </button>
            </div>
            <button type="button" className="more-sheet-item" onClick={() => go("/app/profile")}>
              <User size={16} aria-hidden="true" /> Profile
            </button>
            <button
              type="button"
              className="more-sheet-item"
              onClick={() => {
                toggleTheme();
              }}
            >
              {theme === "dark" ? <Sun size={16} aria-hidden="true" /> : <Moon size={16} aria-hidden="true" />} Toggle
              theme
            </button>
          </div>
        </div>
      ) : null}

      {paletteOpen ? (
        <div className="cmdk-wrap">
          <CommandPaletteScreen
            open={paletteOpen}
            onOpenChange={setPaletteOpen}
            context={workspaceName}
            query={paletteQuery}
            onQueryChange={setPaletteQuery}
            commands={paletteCommands}
            pages={[]}
            results={paletteResults}
            sequences={[{ id: "goto-inbox", keys: ["g", "i"], label: "Go to inbox" }]}
            onSelectCommand={onSelectCommand}
            onSelectResult={(id) => {
              setPaletteOpen(false);
              setPaletteQuery("");
              if (id.startsWith("/")) navigate(id);
            }}
            onSequence={(id) => {
              if (id === "goto-inbox") {
                setPaletteOpen(false);
                setPaletteQuery("");
                navigate("/app/inbox");
              }
            }}
            onClose={() => {
              setPaletteOpen(false);
              setPaletteQuery("");
            }}
          />
        </div>
      ) : null}
    </div>
  );
}
