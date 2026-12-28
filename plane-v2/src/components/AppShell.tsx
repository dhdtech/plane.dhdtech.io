import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
} from "react";
import {
  ArrowLeft,
  BarChart3,
  Bell,
  Boxes,
  Building2,
  Check,
  ChevronRight,
  Command,
  CreditCard,
  Ellipsis,
  FileText,
  FolderKanban,
  Globe,
  Home,
  Inbox,
  ListTodo,
  LogOut,
  Moon,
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
import {
  CommandPaletteScreen,
  type CommandItem,
  type CommandResult,
  type CommandResultSection,
  type CommandScope,
} from "@ds/command-palette-screen/CommandPaletteScreen";
import { getActiveProjectId, persistActiveProjectId, projectAccent } from "../app/activeProject";
import { useApp } from "../app/context";
import { issueKey, parseProjectRoute, priorityLabel, priorityTone, statusTone, userInitials, userName } from "../app/util";
import { usePlane } from "../app/workspace";
import { getProjectCore, stateGroupLabel, type ProjectCore } from "../api/data";
import type { PlaneIssue, PlaneProject, PlaneUser, PlaneWorkspace } from "../api/types";
import { TicketTypeIcon } from "./TicketTypeIcon";
import { LogoLockup } from "./ui";

interface PopoverAnchor {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

function readTheme(): "light" | "dark" {
  return document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light";
}

function isProjectScopedPath(path: string): boolean {
  const pathname = path.split("?")[0];
  if (parseProjectRoute(path).projectId) return true;
  return (
    pathname === "/app/cycles" ||
    pathname === "/app/modules" ||
    pathname === "/app/pages" ||
    pathname === "/app/stickies" ||
    pathname === "/app/settings/project"
  );
}

function workspacePageTitle(path: string): string {
  const pathname = path.split("?")[0];
  if (pathname === "/app" || pathname === "/app/home" || pathname === "/app/overview" || pathname === "/") {
    return "Overview";
  }
  if (pathname === "/app/projects") return "Projects";
  if (pathname === "/app/inbox") return "Inbox";
  if (pathname === "/app/notifications") return "Notifications";
  if (pathname === "/app/settings/workspace") return "Workspace settings";
  if (pathname === "/app/profile") return "Profile";
  if (pathname === "/app/billing") return "Billing & plans";
  if (pathname === "/admin" || pathname.startsWith("/admin/")) return "Admin console";
  if (pathname.startsWith("/app/analytics")) return "Analytics";
  if (pathname.startsWith("/app/reports")) {
    const kind = pathname.split("/")[3];
    return kind ? `${kind[0].toUpperCase()}${kind.slice(1)}` : "Reports";
  }
  return "Workspace";
}

function PopoverLayer({
  label,
  anchor,
  align = "left",
  width = 320,
  onClose,
  children,
}: {
  label: string;
  anchor: PopoverAnchor;
  align?: "left" | "right";
  width?: number;
  onClose: () => void;
  children: ReactNode;
}) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const margin = 8;
  const viewportWidth = typeof window === "undefined" ? 1280 : window.innerWidth;
  const viewportHeight = typeof window === "undefined" ? 800 : window.innerHeight;
  let left = align === "right" ? anchor.right - width : anchor.left;
  left = Math.min(Math.max(margin, left), Math.max(margin, viewportWidth - width - margin));
  const spaceBelow = viewportHeight - anchor.bottom - margin;
  const openAbove = spaceBelow < 300 && anchor.top > spaceBelow;
  const style = {
    "--pop-x": `${left}px`,
    "--pop-y": openAbove ? "auto" : `${anchor.bottom + 8}px`,
    "--pop-bottom": openAbove ? `${viewportHeight - anchor.top + 8}px` : "auto",
    "--pop-w": `${width}px`,
  } as CSSProperties;

  return (
    <>
      <div className="app-popover-scrim" onClick={onClose} aria-hidden="true" />
      <div className="app-popover" role="dialog" aria-modal="true" aria-label={label} style={style}>
        {children}
      </div>
    </>
  );
}

function AccountMenu({
  user,
  theme,
  anchor,
  onClose,
  onProfile,
  onToggleTheme,
  onSignOut,
}: {
  user: PlaneUser | null;
  theme: "light" | "dark";
  anchor: PopoverAnchor;
  onClose: () => void;
  onProfile: () => void;
  onToggleTheme: () => void;
  onSignOut: () => void;
}) {
  return (
    <PopoverLayer label="Account menu" anchor={anchor} align="right" width={268} onClose={onClose}>
      <div className="app-sheet-head">
        <h2>Account</h2>
        <button type="button" className="icon-btn" onClick={onClose} aria-label="Close account menu">
          <X size={16} aria-hidden="true" />
        </button>
      </div>
      <div className="account-head">
        <span className="account-avatar" aria-hidden="true">
          {userInitials(user)}
        </span>
        <span className="account-copy">
          <strong>{userName(user)}</strong>
          <span>{user?.email ?? ""}</span>
        </span>
      </div>
      <button
        type="button"
        className="popover-row"
        onClick={() => {
          onClose();
          onProfile();
        }}
      >
        <User size={14} aria-hidden="true" />
        <span>Profile</span>
      </button>
      <button type="button" className="popover-row" onClick={onToggleTheme}>
        {theme === "dark" ? <Sun size={14} aria-hidden="true" /> : <Moon size={14} aria-hidden="true" />}
        <span>Switch to {theme === "dark" ? "light" : "dark"} theme</span>
      </button>
      <div className="popover-sep" />
      <button
        type="button"
        className="popover-row danger"
        onClick={() => {
          onClose();
          onSignOut();
        }}
      >
        <LogOut size={14} aria-hidden="true" />
        <span>Sign out</span>
      </button>
    </PopoverLayer>
  );
}

interface MoreSheetItem {
  id: string;
  label: string;
  icon: ReactNode;
  href: string;
  active?: boolean;
}

interface MoreSheetSection {
  label: string;
  items: MoreSheetItem[];
}

function MoreSheet({
  title,
  sections,
  onClose,
  onNavigate,
}: {
  title: string;
  sections: MoreSheetSection[];
  onClose: () => void;
  onNavigate: (href: string) => void;
}) {
  const sheetRef = useRef<HTMLDivElement | null>(null);
  const restoreRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    restoreRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    sheetRef.current?.querySelector<HTMLElement>("button")?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      restoreRef.current?.focus?.();
    };
  }, [onClose]);

  const onSheetKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key !== "Tab") return;
    const sheet = sheetRef.current;
    if (!sheet) return;
    const focusable = Array.from(
      sheet.querySelectorAll<HTMLElement>('button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])'),
    ).filter((element) => element.offsetParent !== null);
    if (!focusable.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  return (
    <div
      className="app-more-scrim"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={sheetRef}
        className="app-more-sheet"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onKeyDown={onSheetKeyDown}
      >
        <div className="app-more-grabber" aria-hidden="true" />
        <div className="app-more-head">
          <h2>{title}</h2>
          <button type="button" className="icon-btn app-more-close" onClick={onClose} aria-label="Close more menu">
            <X size={16} aria-hidden="true" />
          </button>
        </div>
        <div className="app-more-list">
          {sections.map((section) => (
            <div key={section.label} className="app-more-group" role="group" aria-label={section.label}>
              <div className="app-more-section">{section.label}</div>
              {section.items.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className="app-more-item"
                  data-active={item.active ? "true" : undefined}
                  aria-current={item.active ? "page" : undefined}
                  onClick={() => {
                    onClose();
                    onNavigate(item.href);
                  }}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

interface LauncherItem {
  id: string;
  label: string;
  description: string;
  icon: ReactNode;
  active?: boolean;
  run: () => void;
}

interface LauncherGroup {
  label: string;
  items: LauncherItem[];
}

function WorkspaceLauncher({
  path,
  workspace,
  workspaces,
  onClose,
  onNavigate,
  onSwitchWorkspace,
}: {
  path: string;
  workspace: PlaneWorkspace | null;
  workspaces: PlaneWorkspace[];
  onClose: () => void;
  onNavigate: (href: string) => void;
  onSwitchWorkspace: (workspace: PlaneWorkspace) => void;
}) {
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const restoreRef = useRef<HTMLElement | null>(null);

  const pathname = path.split("?")[0];
  const analyticsActive = pathname.startsWith("/app/reports") || pathname.startsWith("/app/analytics");

  const groups: LauncherGroup[] = [
    {
      label: "Workspace",
      items: [
        {
          id: "overview",
          label: "Overview",
          description: "Recent projects and activity",
          icon: <Home size={16} aria-hidden="true" />,
          active: pathname === "/app/overview",
          run: () => onNavigate("/app/overview"),
        },
        {
          id: "projects",
          label: "Projects",
          description: "All projects in the workspace",
          icon: <FolderKanban size={16} aria-hidden="true" />,
          active: pathname === "/app/projects",
          run: () => onNavigate("/app/projects"),
        },
        {
          id: "inbox",
          label: "Inbox",
          description: "Intake requests waiting",
          icon: <Inbox size={16} aria-hidden="true" />,
          active: pathname === "/app/inbox",
          run: () => onNavigate("/app/inbox"),
        },
        {
          id: "notifications",
          label: "Notifications",
          description: "Mentions and assignments",
          icon: <Bell size={16} aria-hidden="true" />,
          active: pathname === "/app/notifications",
          run: () => onNavigate("/app/notifications"),
        },
        {
          id: "analytics",
          label: "Workspace analytics",
          description: "Delivery health across projects",
          icon: <BarChart3 size={16} aria-hidden="true" />,
          active: analyticsActive,
          run: () => onNavigate("/app/reports/developed"),
        },
      ],
    },
    {
      label: "Manage workspace",
      items: [
        {
          id: "workspace-settings",
          label: "Workspace settings",
          description: workspace?.name ?? "Workspace",
          icon: <Settings size={16} aria-hidden="true" />,
          active: pathname === "/app/settings/workspace",
          run: () => onNavigate("/app/settings/workspace"),
        },
        {
          id: "billing",
          label: "Billing & plans",
          description: "Plan, billing and invoices",
          icon: <CreditCard size={16} aria-hidden="true" />,
          active: pathname === "/app/billing",
          run: () => onNavigate("/app/billing"),
        },
        {
          id: "admin",
          label: "Admin console",
          description: "Instance administration",
          icon: <Shield size={16} aria-hidden="true" />,
          active: pathname === "/admin" || pathname.startsWith("/admin/"),
          run: () => onNavigate("/admin"),
        },
        {
          id: "public",
          label: "Public space",
          description: "Share a public view",
          icon: <Globe size={16} aria-hidden="true" />,
          active: pathname.startsWith("/spaces/"),
          run: () => onNavigate("/spaces/website-redesign"),
        },
      ],
    },
    {
      label: "Switch workspace",
      items: workspaces.map((entry) => ({
        id: `workspace-${entry.id}`,
        label: entry.name,
        description: `${entry.total_members} member${entry.total_members === 1 ? "" : "s"}`,
        icon: <Building2 size={16} aria-hidden="true" />,
        active: entry.slug === workspace?.slug,
        run: () => onSwitchWorkspace(entry),
      })),
    },
  ];

  const needle = query.trim().toLowerCase();
  const visibleGroups = groups
    .map((group) => ({
      ...group,
      items: needle
        ? group.items.filter((item) => `${item.label} ${item.description}`.toLowerCase().includes(needle))
        : group.items,
    }))
    .filter((group) => group.items.length > 0);
  const flatItems = visibleGroups.flatMap((group) => group.items);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    restoreRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    inputRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      restoreRef.current?.focus?.();
    };
  }, [onClose]);

  const onInputKeyDown = (event: ReactKeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      if (flatItems.length) setActiveIndex((index) => (index + 1) % flatItems.length);
      return;
    }
    if (event.key === "ArrowUp") {
      event.preventDefault();
      if (flatItems.length) setActiveIndex((index) => (index - 1 + flatItems.length) % flatItems.length);
      return;
    }
    if (event.key === "Enter") {
      const item = flatItems[activeIndex] ?? flatItems[0];
      if (item) {
        event.preventDefault();
        item.run();
      }
    }
  };

  const onPanelKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key !== "Tab") return;
    const panel = panelRef.current;
    if (!panel) return;
    const focusable = Array.from(
      panel.querySelectorAll<HTMLElement>(
        'button:not([disabled]), input:not([disabled]), [href], [tabindex]:not([tabindex="-1"])',
      ),
    ).filter((element) => element.offsetParent !== null);
    if (!focusable.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  return (
    <div
      className="app-launcher-backdrop"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={panelRef}
        className="app-launcher-panel"
        role="dialog"
        aria-modal="true"
        aria-label="Workspace launcher"
        onKeyDown={onPanelKeyDown}
      >
        <div className="app-launcher-search">
          <Search size={17} aria-hidden="true" />
          <input
            ref={inputRef}
            autoFocus
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={onInputKeyDown}
            placeholder="Jump to workspace…"
            aria-label="Search workspace destinations"
            aria-controls="workspace-launcher-list"
          />
          <kbd>Esc</kbd>
          <button type="button" className="app-launcher-close" onClick={onClose} aria-label="Close workspace launcher">
            <X size={16} aria-hidden="true" />
          </button>
        </div>
        <div className="app-launcher-scroll" id="workspace-launcher-list" role="listbox" aria-label="Workspace destinations">
          {visibleGroups.map((group) => (
            <div key={group.label} className="app-launcher-group">
              <div className="app-launcher-label">{group.label}</div>
              {group.items.map((item) => {
                const index = flatItems.indexOf(item);
                const selected = index === activeIndex;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="option"
                    aria-selected={selected}
                    className="app-launcher-item"
                    data-active={selected ? "true" : undefined}
                    data-current={item.active ? "true" : undefined}
                    onMouseEnter={() => setActiveIndex(index)}
                    onClick={() => item.run()}
                  >
                    {item.icon}
                    <span className="li-copy">
                      <strong>{item.label}</strong>
                      <span>{item.description}</span>
                    </span>
                    {item.active ? <Check size={14} aria-hidden="true" /> : null}
                  </button>
                );
              })}
            </div>
          ))}
          {flatItems.length === 0 ? (
            <p className="app-launcher-empty">No destinations match “{query.trim()}”.</p>
          ) : null}
        </div>
        <div className="app-launcher-foot">
          <span>Workspace lives in this launcher</span>
          <span>⌘⇧W to open · Esc to close</span>
        </div>
      </div>
    </div>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const { path, navigate, requestCreate, paletteOpen, setPaletteOpen } = useApp();
  const { workspace, workspaces, projects, user, signOut, switchWorkspace, recordLastProject, membersById, ticketTypesById } =
    usePlane();
  const [popoverAnchor, setPopoverAnchor] = useState<PopoverAnchor | null>(null);
  const [launcherOpen, setLauncherOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [theme, setTheme] = useState<"light" | "dark">(readTheme);
  const [paletteQuery, setPaletteQuery] = useState("");
  const [paletteScope, setPaletteScope] = useState<CommandScope>("current");
  const [paletteCores, setPaletteCores] = useState<Record<string, ProjectCore>>({});
  const [paletteLoading, setPaletteLoading] = useState(false);
  const [paletteError, setPaletteError] = useState(false);
  const recordedProjectRef = useRef<string | null>(null);

  const pathname = path.split("?")[0];
  const route = parseProjectRoute(path);
  const projectShell = isProjectScopedPath(path);
  const activeProjectId = getActiveProjectId(path, projects, user?.last_project_id);
  const activeProject = projects.find((project) => project.id === activeProjectId) ?? projects[0] ?? null;
  const workItemsHref = activeProject ? `/app/projects/${activeProject.id}/work-items` : "/app/projects";
  const cyclesHref = activeProject ? `/app/cycles?project=${activeProject.id}` : "/app/cycles";
  const pagesHref = activeProject ? `/app/pages?project=${activeProject.id}` : "/app/pages";
  const modulesHref = activeProject ? `/app/modules?project=${activeProject.id}` : "/app/modules";
  const stickiesHref = activeProject ? `/app/stickies?project=${activeProject.id}` : "/app/stickies";
  const reportsHref = activeProject
    ? `/app/projects/${activeProject.id}/reports/developed`
    : "/app/reports/developed";
  const workspaceName = workspace?.name ?? "Workspace";
  const paletteScopeProjects = useMemo(
    () => (paletteScope === "workspace" ? projects : activeProject ? [activeProject] : []),
    [paletteScope, projects, activeProject],
  );
  const workspaceSlug = workspace?.slug;

  useEffect(() => {
    if (!paletteOpen) {
      setPaletteQuery("");
      setPaletteScope("current");
    }
  }, [paletteOpen]);

  useEffect(() => {
    if (!paletteOpen || !workspaceSlug) return;
    const targets = paletteScopeProjects;
    if (!targets.length) {
      setPaletteLoading(false);
      setPaletteError(false);
      return;
    }
    let cancelled = false;
    setPaletteLoading(true);
    setPaletteError(false);
    const timer = window.setTimeout(() => {
      if (cancelled) return;
      Promise.all(
        targets.map(async (project) => {
          try {
            return { projectId: project.id, core: await getProjectCore(workspaceSlug, project.id) };
          } catch {
            return { projectId: project.id, core: null };
          }
        }),
      )
        .then((loadedResults) => {
          if (cancelled) return;
          const loaded = loadedResults.filter(
            (entry): entry is { projectId: string; core: ProjectCore } => entry.core !== null,
          );
          if (!loaded.length) {
            setPaletteError(true);
            return;
          }
          setPaletteCores((previous) => {
            const next = { ...previous };
            for (const entry of loaded) next[entry.projectId] = entry.core;
            return next;
          });
        })
        .catch(() => {
          if (!cancelled) setPaletteError(true);
        })
        .finally(() => {
          if (!cancelled) setPaletteLoading(false);
        });
    }, 120);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [paletteOpen, workspaceSlug, paletteScopeProjects]);

  const paletteWorkItemEntries = useMemo(() => {
    const entries: Array<{
      project: PlaneProject;
      issue: PlaneIssue;
      result: CommandResult;
      haystack: string;
      updatedAt: string;
    }> = [];
    for (const project of paletteScopeProjects) {
      const core = paletteCores[project.id];
      if (!core) continue;
      const stateById = new Map(core.states.map((state) => [state.id, state]));
      for (const issue of core.issues) {
        const state = stateById.get(issue.state_id);
        const key = issueKey(project, issue);
        const statusName = state?.name ?? stateGroupLabel(issue.state__group) ?? "Backlog";
        const priority = priorityLabel(issue.priority);
        const assigneeId = issue.assignee_ids?.[0];
        const member = assigneeId ? membersById[assigneeId] : undefined;
        const assigneeName = member
          ? member.member.display_name ||
            [member.member.first_name, member.member.last_name].filter(Boolean).join(" ") ||
            member.member.email ||
            null
          : null;
        const meta: string[] = [];
        if (paletteScope === "workspace") meta.push(project.name);
        if (assigneeName) meta.push(assigneeName);
        const result: CommandResult = {
          id: `/app/projects/${project.id}/issues/${key}`,
          title: issue.name,
          kind: "item",
          key,
          icon: <TicketTypeIcon typeId={issue.type_id} ticketTypesById={ticketTypesById} size={24} />,
          badges: [
            { label: statusName, tone: statusTone(state?.group ?? issue.state__group) },
            { label: priority, tone: priorityTone(issue.priority) },
          ],
          meta,
        };
        const haystack =
          `${key} ${issue.name} ${statusName} ${priority} ${project.name} ${project.identifier} ${assigneeName ?? ""}`.toLowerCase();
        entries.push({ project, issue, result, haystack, updatedAt: issue.updated_at ?? issue.created_at ?? "" });
      }
    }
    return entries;
  }, [paletteScopeProjects, paletteCores, membersById, ticketTypesById, paletteScope]);

  const paletteNeedle = paletteQuery.trim().toLowerCase();
  const paletteRecentSection = useMemo<CommandResultSection | null>(() => {
    if (paletteNeedle) return null;
    if (!paletteScopeProjects.length) return null;
    const recent = [...paletteWorkItemEntries]
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
      .slice(0, 3)
      .map((entry) => entry.result);
    return {
      id: "recent",
      title:
        paletteScope === "workspace"
          ? "Recent in the workspace"
          : `Recent in ${activeProject?.name ?? "current project"}`,
      hint: recent.length > 0 ? `${recent.length} ${recent.length === 1 ? "item" : "items"}` : null,
      results: recent,
    };
  }, [paletteNeedle, paletteScopeProjects.length, paletteWorkItemEntries, paletteScope, activeProject?.name]);

  const paletteSearchSections = useMemo<Array<CommandResultSection>>(() => {
    if (!paletteNeedle) return [];
    const sections: Array<CommandResultSection> = [];
    const matches = paletteWorkItemEntries.filter((entry) => entry.haystack.includes(paletteNeedle));
    if (matches.length > 0) {
      sections.push({
        id: "work-items",
        title: "Work items",
        hint: `${matches.length} ${matches.length === 1 ? "result" : "results"}`,
        results: matches.slice(0, 10).map((entry) => entry.result),
      });
    }
    if (paletteScope === "workspace") {
      const projectMatches = projects.filter((project) =>
        `${project.name} ${project.identifier} ${project.description ?? ""}`.toLowerCase().includes(paletteNeedle),
      );
      if (projectMatches.length > 0) {
        sections.push({
          id: "projects",
          title: "Projects",
          hint: `${projectMatches.length} ${projectMatches.length === 1 ? "result" : "results"}`,
          results: projectMatches.slice(0, 6).map((project) => ({
            id: `/app/projects/${project.id}/work-items`,
            title: project.name,
            kind: "project",
            key: project.identifier.slice(0, 3).toUpperCase(),
            color: projectAccent(project),
            description: project.description || `${project.identifier} · Project`,
          })),
        });
      }
    }
    return sections;
  }, [paletteNeedle, paletteWorkItemEntries, paletteScope, projects]);

  useEffect(() => {
    setPopoverAnchor(null);
    setLauncherOpen(false);
    setMoreOpen(false);
  }, [path]);

  useEffect(() => {
    if (activeProjectId) persistActiveProjectId(activeProjectId);
  }, [activeProjectId]);

  useEffect(() => {
    if (!projectShell || !activeProjectId) return;
    if (recordedProjectRef.current === activeProjectId) return;
    recordedProjectRef.current = activeProjectId;
    recordLastProject(activeProjectId);
  }, [projectShell, activeProjectId, recordLastProject]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const modifier = event.metaKey || event.ctrlKey;
      if (!modifier) return;
      if (!event.shiftKey && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setPaletteOpen(!paletteOpen);
        return;
      }
      if (event.shiftKey && event.key.toLowerCase() === "w") {
        event.preventDefault();
        setPopoverAnchor(null);
        setLauncherOpen((open) => !open);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [paletteOpen, setPaletteOpen]);

  const closePopover = useCallback(() => setPopoverAnchor(null), []);
  const closeLauncher = useCallback(() => setLauncherOpen(false), []);
  const closeMore = useCallback(() => setMoreOpen(false), []);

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

  const openPopover = (element: HTMLElement) => {
    const rect = element.getBoundingClientRect();
    setPopoverAnchor({ left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom });
  };

  const openLauncher = () => {
    setPopoverAnchor(null);
    setLauncherOpen(true);
  };

  const handleSignOut = async () => {
    setPopoverAnchor(null);
    await signOut();
    navigate("/sign-in");
  };

  const launcherNavigate = useCallback(
    (href: string) => {
      setLauncherOpen(false);
      navigate(href);
    },
    [navigate],
  );

  const launcherSwitchWorkspace = useCallback(
    async (target: PlaneWorkspace) => {
      setLauncherOpen(false);
      await switchWorkspace(target);
      navigate("/app/home");
    },
    [navigate, switchWorkspace],
  );

  const railItems = activeProject
    ? [
        {
          id: "work-items",
          label: "Work items",
          icon: <ListTodo size={18} aria-hidden="true" />,
          href: `/app/projects/${activeProject.id}/work-items`,
          active: route.isWorkItems || route.isIssue || pathname === "/app/work-items",
        },
        {
          id: "cycles",
          label: "Cycles",
          icon: <RefreshCw size={18} aria-hidden="true" />,
          href: `/app/cycles?project=${activeProject.id}`,
          active: pathname === "/app/cycles",
        },
        {
          id: "modules",
          label: "Modules",
          icon: <Boxes size={18} aria-hidden="true" />,
          href: `/app/modules?project=${activeProject.id}`,
          active: pathname === "/app/modules",
        },
        {
          id: "pages",
          label: "Pages",
          icon: <FileText size={18} aria-hidden="true" />,
          href: `/app/pages?project=${activeProject.id}`,
          active: pathname === "/app/pages",
        },
        {
          id: "stickies",
          label: "Stickies",
          icon: <StickyNote size={18} aria-hidden="true" />,
          href: `/app/stickies?project=${activeProject.id}`,
          active: pathname === "/app/stickies",
        },
        {
          id: "reports",
          label: "Reports",
          icon: <BarChart3 size={18} aria-hidden="true" />,
          href: `/app/projects/${activeProject.id}/reports/developed`,
          active: /^\/app\/projects\/[^/]+\/reports(?:\/|$)/.test(pathname),
        },
      ]
    : [];

  const settingsHref = activeProject ? `/app/settings/project?project=${activeProject.id}` : "/app/settings/project";
  const settingsActive = pathname === "/app/settings/project";

  const moreNavigate = useCallback(
    (href: string) => {
      setMoreOpen(false);
      navigate(href);
    },
    [navigate],
  );

  const dockItems = [
    {
      id: "work-items",
      label: "Work items",
      icon: <ListTodo size={19} aria-hidden="true" />,
      href: workItemsHref,
      active: route.isWorkItems || route.isIssue || pathname === "/app/work-items",
    },
    {
      id: "cycles",
      label: "Cycles",
      icon: <RefreshCw size={19} aria-hidden="true" />,
      href: cyclesHref,
      active: pathname === "/app/cycles",
    },
    {
      id: "pages",
      label: "Pages",
      icon: <FileText size={19} aria-hidden="true" />,
      href: pagesHref,
      active: pathname === "/app/pages",
    },
  ];
  const moreActive = !dockItems.some((item) => item.active);
  const moreSections: MoreSheetSection[] = [
    {
      label: "Project",
      items: [
        {
          id: "modules",
          label: "Modules",
          icon: <Boxes size={16} aria-hidden="true" />,
          href: modulesHref,
          active: pathname === "/app/modules",
        },
        {
          id: "stickies",
          label: "Stickies",
          icon: <StickyNote size={16} aria-hidden="true" />,
          href: stickiesHref,
          active: pathname === "/app/stickies",
        },
        {
          id: "reports",
          label: "Reports",
          icon: <BarChart3 size={16} aria-hidden="true" />,
          href: reportsHref,
          active: /^\/app\/projects\/[^/]+\/reports(?:\/|$)/.test(pathname),
        },
        {
          id: "settings",
          label: "Project settings",
          icon: <Settings size={16} aria-hidden="true" />,
          href: settingsHref,
          active: settingsActive,
        },
      ],
    },
    {
      label: "Workspace",
      items: [
        {
          id: "projects",
          label: "Projects",
          icon: <FolderKanban size={16} aria-hidden="true" />,
          href: "/app/projects",
        },
      ],
    },
  ];

  const paletteCommands: Array<CommandItem> = [
    {
      id: "new-issue",
      label: "New work item",
      group: "Create",
      shortcut: "N",
      keywords: ["issue", "task", "create"],
      description: `Create a work item in ${activeProject?.name ?? "the current project"}`,
      icon: <Plus size={16} aria-hidden="true" />,
    },
    {
      id: "/app/overview",
      label: "Go to Overview",
      group: "Navigate",
      shortcut: "G H",
      keywords: ["dashboard", "home", "control room"],
      description: "Workspace home and recent activity",
      icon: <Home size={16} aria-hidden="true" />,
    },
    {
      id: "/app/inbox",
      label: "Go to Inbox",
      group: "Navigate",
      shortcut: "G I",
      keywords: ["requests"],
      description: "Intake requests waiting for triage",
      icon: <Inbox size={16} aria-hidden="true" />,
    },
    {
      id: "/app/notifications",
      label: "Go to Notifications",
      group: "Navigate",
      keywords: ["alerts"],
      description: "Mentions, assignments and updates",
      icon: <Bell size={16} aria-hidden="true" />,
    },
    {
      id: "/app/projects",
      label: "Go to Projects",
      group: "Navigate",
      keywords: ["portfolio"],
      description: "Choose a project to work on",
      icon: <FolderKanban size={16} aria-hidden="true" />,
    },
    {
      id: workItemsHref,
      label: "Go to Work items",
      group: "Navigate",
      keywords: ["issues", "board"],
      description: `Open the ${activeProject?.name ?? "current"} work items board`,
      icon: <ListTodo size={16} aria-hidden="true" />,
    },
    ...projects.map((project) => ({
      id: `/app/projects/${project.id}/work-items`,
      label: `Project: ${project.name}`,
      group: "Projects",
      keywords: [project.identifier.toLowerCase(), project.name.toLowerCase()],
      description: project.identifier,
      icon: <FolderKanban size={16} aria-hidden="true" />,
    })),
    {
      id: activeProject ? `/app/cycles?project=${activeProject.id}` : "/app/cycles",
      label: "Go to Cycles",
      group: "Navigate",
      keywords: ["sprints"],
      description: "Track sprints and active cycles",
      icon: <RefreshCw size={16} aria-hidden="true" />,
    },
    {
      id: activeProject ? `/app/modules?project=${activeProject.id}` : "/app/modules",
      label: "Go to Modules",
      group: "Navigate",
      description: "Group related work into modules",
      icon: <Boxes size={16} aria-hidden="true" />,
    },
    {
      id: activeProject ? `/app/pages?project=${activeProject.id}` : "/app/pages",
      label: "Go to Pages",
      group: "Navigate",
      keywords: ["docs", "wiki"],
      description: "Project documents and notes",
      icon: <FileText size={16} aria-hidden="true" />,
    },
    {
      id: activeProject ? `/app/stickies?project=${activeProject.id}` : "/app/stickies",
      label: "Go to Stickies",
      group: "Navigate",
      keywords: ["notes"],
      description: "Capture quick notes and ideas",
      icon: <StickyNote size={16} aria-hidden="true" />,
    },
    {
      id: "/app/reports/developed",
      label: "Go to Developed report",
      group: "Reports",
      keywords: ["reports", "developed"],
      description: "Completed work over time",
      icon: <BarChart3 size={16} aria-hidden="true" />,
    },
    {
      id: "/app/reports/velocity",
      label: "Go to Velocity report",
      group: "Reports",
      keywords: ["reports", "velocity"],
      description: "Team throughput per cycle",
      icon: <BarChart3 size={16} aria-hidden="true" />,
    },
    {
      id: "/app/reports/distribution",
      label: "Go to Distribution report",
      group: "Reports",
      keywords: ["reports", "distribution"],
      description: "Work mix by state or type",
      icon: <BarChart3 size={16} aria-hidden="true" />,
    },
    ...(activeProject
      ? [
          {
            id: `/app/projects/${activeProject.id}/reports/developed`,
            label: `Project reports: ${activeProject.name}`,
            group: "Reports",
            keywords: [
              "reports",
              "analytics",
              activeProject.identifier.toLowerCase(),
              activeProject.name.toLowerCase(),
            ],
            description: `Reports for ${activeProject.name}`,
            icon: <BarChart3 size={16} aria-hidden="true" />,
          },
        ]
      : []),
    {
      id: "/app/settings/workspace",
      label: "Open workspace settings",
      group: "Workspace",
      keywords: ["members", "webhooks"],
      description: "Members, webhooks and workspace defaults",
      icon: <Settings size={16} aria-hidden="true" />,
    },
    {
      id: settingsHref,
      label: "Open project settings",
      group: "Workspace",
      keywords: ["labels", "states"],
      description: "Labels, states and project defaults",
      icon: <Settings size={16} aria-hidden="true" />,
    },
    {
      id: "/app/profile",
      label: "Open profile",
      group: "Account",
      description: "Your name, avatar and timezone",
      icon: <User size={16} aria-hidden="true" />,
    },
    {
      id: "/app/billing",
      label: "Open billing & plans",
      group: "Account",
      description: "Plan, billing and invoices",
      icon: <CreditCard size={16} aria-hidden="true" />,
    },
    {
      id: "/admin",
      label: "Open admin console",
      group: "Workspace",
      description: "Manage your workspace instance",
      icon: <Shield size={16} aria-hidden="true" />,
    },
    {
      id: "/spaces/website-redesign",
      label: "Open public space",
      group: "Workspace",
      description: "Open the shared public space",
      icon: <Globe size={16} aria-hidden="true" />,
    },
    {
      id: "toggle-theme",
      label: "Toggle light / dark theme",
      group: "Preferences",
      shortcut: "T",
      description: "Switch between light and dark appearance",
      icon: <Moon size={16} aria-hidden="true" />,
    },
    {
      id: "sign-out",
      label: "Sign out",
      group: "Account",
      description: "End your session on this device",
      icon: <LogOut size={16} aria-hidden="true" />,
    },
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

  return (
    <div className="app-frame" data-shell={projectShell ? "project" : "workspace"}>
      {projectShell ? (
        <aside className="app-rail" aria-label="Project navigation">
          <nav className="app-rail-nav" aria-label="Project pages">
            {railItems.map((item) => (
              <button
                key={item.id}
                type="button"
                className="app-rail-btn"
                data-active={item.active ? "true" : undefined}
                aria-current={item.active ? "page" : undefined}
                aria-label={item.label}
                title={item.label}
                onClick={() => navigate(item.href)}
              >
                {item.icon}
              </button>
            ))}
          </nav>
          <div className="app-rail-spacer" />
          <button
            type="button"
            className="app-rail-btn"
            data-active={settingsActive ? "true" : undefined}
            aria-current={settingsActive ? "page" : undefined}
            aria-label="Project settings"
            title="Project settings"
            onClick={() => navigate(settingsHref)}
          >
            <Settings size={18} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="app-rail-workspace"
            aria-label="Workspace launcher · ⌘⇧W"
            title="Workspace launcher · ⌘⇧W"
            onClick={openLauncher}
          >
            <Building2 size={18} aria-hidden="true" />
            <span className="app-rail-shortcut" aria-hidden="true">
              ⌘⇧W
            </span>
          </button>
        </aside>
      ) : null}

      <div className="app-main">
        {projectShell ? (
          <header className="app-topbar project-topbar">
            <div className="topbar-logo">
              <LogoLockup />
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
                className="btn-primary topbar-new-item"
                aria-label="New work item"
                title="New work item"
                onClick={() => {
                  navigate(workItemsHref);
                  requestCreate();
                }}
              >
                <Plus size={14} aria-hidden="true" />
                <span className="topbar-new-label">New work item</span>
              </button>
              <button
                type="button"
                className="topbar-launcher-btn project-topbar-launcher"
                aria-label="Workspace launcher · ⌘⇧W"
                title="Workspace launcher · ⌘⇧W"
                onClick={openLauncher}
              >
                <Building2 size={17} aria-hidden="true" />
              </button>
              <button
                type="button"
                className="topbar-avatar-btn"
                aria-label="Account menu"
                title={userName(user)}
                aria-haspopup="dialog"
                aria-expanded={Boolean(popoverAnchor)}
                onClick={(event) => openPopover(event.currentTarget)}
              >
                {userInitials(user)}
              </button>
            </div>
          </header>
        ) : (
          <header className="app-topbar workspace-topbar">
            <div className="topbar-logo topbar-desktop">
              <LogoLockup />
            </div>
            <button
              type="button"
              className="topbar-back topbar-desktop"
              aria-label={activeProject ? `Back to ${activeProject.name}` : "Back to projects"}
              onClick={() => navigate(workItemsHref)}
            >
              <ArrowLeft size={14} aria-hidden="true" />
              <span>Back</span>
            </button>
            <div className="topbar-crumb topbar-desktop">
              <strong>{workspaceName}</strong>
              <ChevronRight size={12} aria-hidden="true" />
              <span>{workspacePageTitle(path)}</span>
            </div>
            <button
              type="button"
              className="topbar-search topbar-desktop"
              onClick={() => setPaletteOpen(true)}
              aria-label="Search or jump to…"
            >
              <Search size={14} aria-hidden="true" />
              <span className="search-label">Search or jump to…</span>
              <kbd>
                <Command size={9} aria-hidden="true" style={{ display: "inline", verticalAlign: "-1px" }} />K
              </kbd>
            </button>
            <button
              type="button"
              className="topbar-back-square"
              aria-label={activeProject ? `Back to ${activeProject.name}` : "Back to projects"}
              onClick={() => navigate(workItemsHref)}
            >
              <ArrowLeft size={17} aria-hidden="true" />
            </button>
            <span className="topbar-mobile-title">{workspaceName}</span>
            <div className="topbar-actions">
              <button
                type="button"
                className="topbar-launcher-btn"
                aria-label="Workspace launcher · ⌘⇧W"
                title="Workspace launcher · ⌘⇧W"
                onClick={openLauncher}
              >
                <Building2 size={17} aria-hidden="true" />
              </button>
              <button
                type="button"
                className="topbar-avatar-btn"
                aria-label="Account menu"
                title={userName(user)}
                aria-haspopup="dialog"
                aria-expanded={Boolean(popoverAnchor)}
                onClick={(event) => openPopover(event.currentTarget)}
              >
                {userInitials(user)}
              </button>
            </div>
          </header>
        )}

        <main className="app-content">{children}</main>
      </div>

      {projectShell ? (
        <>
          <nav className="app-dock" aria-label="Project navigation">
            {dockItems.map((item) => (
              <button
                key={item.id}
                type="button"
                className="app-dock-btn"
                data-active={item.active ? "true" : undefined}
                aria-current={item.active ? "page" : undefined}
                onClick={() => navigate(item.href)}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            ))}
            <button
              type="button"
              className="app-dock-btn"
              data-active={moreActive ? "true" : undefined}
              aria-haspopup="dialog"
              aria-expanded={moreOpen}
              onClick={() => setMoreOpen(true)}
            >
              <Ellipsis size={19} aria-hidden="true" />
              <span>More</span>
            </button>
          </nav>
          {moreOpen ? (
            <MoreSheet
              title={activeProject ? `${activeProject.name} · More` : "More"}
              sections={moreSections}
              onClose={closeMore}
              onNavigate={moreNavigate}
            />
          ) : null}
        </>
      ) : null}

      {popoverAnchor ? (
        <AccountMenu
          user={user}
          theme={theme}
          anchor={popoverAnchor}
          onClose={closePopover}
          onProfile={() => navigate("/app/profile")}
          onToggleTheme={toggleTheme}
          onSignOut={handleSignOut}
        />
      ) : null}

      {launcherOpen ? (
        <WorkspaceLauncher
          path={path}
          workspace={workspace}
          workspaces={workspaces}
          onClose={closeLauncher}
          onNavigate={launcherNavigate}
          onSwitchWorkspace={launcherSwitchWorkspace}
        />
      ) : null}

      {paletteOpen ? (
        <div className="cmdk-wrap">
          <CommandPaletteScreen
            variant="search"
            open={paletteOpen}
            onOpenChange={setPaletteOpen}
            context={workspaceName}
            title="Search & commands"
            placeholder="Search items, commands…"
            logo={
              <>
                <img className="logo-light" src="/brand/logo-on-light.svg" alt="Plane" />
                <img className="logo-dark" src="/brand/logo-on-dark.svg" alt="Plane" />
              </>
            }
            query={paletteQuery}
            onQueryChange={setPaletteQuery}
            commands={paletteCommands}
            pages={[]}
            scope={paletteScope}
            onScopeChange={setPaletteScope}
            scopeProject={
              activeProject
                ? { name: activeProject.name, identifier: activeProject.identifier, color: projectAccent(activeProject) }
                : null
            }
            recentSection={paletteRecentSection}
            resultSections={paletteSearchSections}
            resultsLoading={paletteLoading}
            resultsError={paletteError}
            sequences={[{ id: "goto-inbox", keys: ["g", "i"], label: "Go to inbox" }]}
            onSelectCommand={onSelectCommand}
            onSelectResult={(id) => {
              setPaletteOpen(false);
              setPaletteQuery("");
              setPaletteScope("current");
              if (id.startsWith("/")) navigate(id);
            }}
            onSequence={(id) => {
              if (id === "goto-inbox") {
                setPaletteOpen(false);
                setPaletteQuery("");
                setPaletteScope("current");
                navigate("/app/inbox");
              }
            }}
            onClose={() => {
              setPaletteOpen(false);
              setPaletteQuery("");
              setPaletteScope("current");
            }}
          />
        </div>
      ) : null}
    </div>
  );
}
