import { useCallback, useEffect, useMemo, useState, type MouseEvent as ReactMouseEvent } from "react";
import { ArrowUpRight } from "lucide-react";
import { useApp } from "../app/context";
import { routeHref } from "../app/router";
import { formatRelative, issueKey, memberName, priorityLabel } from "../app/util";
import { mostViewedProjectTarget } from "../app/views";
import { usePlane } from "../app/workspace";
import { loadAllProjectCores, type ProjectCore } from "../api/data";
import type { PlaneIssue, PlaneProject, PlaneState } from "../api/types";
import { TicketTypeIcon } from "../components/TicketTypeIcon";
import {
  AvatarChip,
  EmptyBlock,
  ErrorBlock,
  LoadingBlock,
  PageHeader,
  PriorityBadge,
  SectionCard,
  StatusBadge,
} from "../components/ui";

interface LoadedProject {
  project: PlaneProject;
  core: ProjectCore;
}

interface ActivityRow {
  project: PlaneProject;
  issue: PlaneIssue;
  state?: PlaneState;
}

const PROJECT_ACCENTS = [
  "linear-gradient(135deg, #6366f1 0%, #4f46e5 55%, #3730a3 100%)",
  "linear-gradient(135deg, #0ea5e9 0%, #2563eb 60%, #1e3a8a 100%)",
  "linear-gradient(135deg, #10b981 0%, #059669 60%, #064e3b 100%)",
  "linear-gradient(135deg, #f59e0b 0%, #ea580c 60%, #7c2d12 100%)",
  "linear-gradient(135deg, #8b5cf6 0%, #6366f1 60%, #312e81 100%)",
];

function timeOf(value: string | null | undefined): number {
  if (!value) return 0;
  const parsed = new Date(value).getTime();
  return Number.isFinite(parsed) ? parsed : 0;
}

export function HomePage() {
  const { previewState, navigate, setPreviewState } = useApp();
  const { workspace, projects, membersById, ticketTypesById } = usePlane();
  const [data, setData] = useState<LoadedProject[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [failure, setFailure] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!workspace || !projects.length) {
      setData([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setFailure(null);
    try {
      const loaded = await loadAllProjectCores(workspace.slug, projects);
      setData(loaded);
    } catch (err) {
      setFailure(err instanceof Error ? err.message : "Could not load workspace overview.");
    } finally {
      setLoading(false);
    }
  }, [workspace, projects]);

  useEffect(() => {
    void load();
  }, [load]);

  const recentProjects = useMemo(() => {
    if (previewState === "empty") return [];
    const entries = (data ?? []).map(({ project, core }) => {
      let activityAt = Math.max(timeOf(project.updated_at), timeOf(project.created_at));
      for (const issue of core.issues) {
        const updated = timeOf(issue.updated_at);
        if (updated > activityAt) activityAt = updated;
      }
      const total = core.issues.length;
      const done = core.issues.filter((issue) => issue.state__group === "completed").length;
      const open = core.issues.filter(
        (issue) => issue.state__group !== "completed" && issue.state__group !== "cancelled"
      ).length;
      return {
        project,
        total,
        open,
        progress: total ? Math.round((done / total) * 100) : 0,
        activityAt,
        target: mostViewedProjectTarget(project.id),
      };
    });
    return entries
      .toSorted((a, b) => b.activityAt - a.activityAt || a.project.name.localeCompare(b.project.name))
      .slice(0, 3)
      .map((entry, index) => ({ ...entry, accent: PROJECT_ACCENTS[index % PROJECT_ACCENTS.length] }));
  }, [data, previewState]);

  const activity = useMemo<ActivityRow[]>(() => {
    if (previewState === "empty") return [];
    const rows: ActivityRow[] = [];
    for (const { project, core } of data ?? []) {
      const stateMap = new Map(core.states.map((state) => [state.id, state]));
      for (const issue of core.issues) rows.push({ project, issue, state: stateMap.get(issue.state_id) });
    }
    return rows.toSorted((a, b) => timeOf(b.issue.updated_at) - timeOf(a.issue.updated_at)).slice(0, 10);
  }, [data, previewState]);

  const openLink = (event: ReactMouseEvent<HTMLAnchorElement>, path: string) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
    event.preventDefault();
    navigate(path);
  };

  const header = (
    <PageHeader
      eyebrow={workspace?.name ?? "Workspace"}
      title="Control room"
      subtitle="Recent projects and ticket activity."
    />
  );

  if (previewState === "loading" || (loading && !data)) {
    return (
      <div className="page">
        {header}
        <div className="project-grid">
          <LoadingBlock rows={2} />
          <LoadingBlock rows={2} />
          <LoadingBlock rows={2} />
        </div>
        <LoadingBlock label="Loading recent ticket activity…" rows={6} />
      </div>
    );
  }

  if (previewState === "error" || failure) {
    return (
      <div className="page">
        {header}
        <ErrorBlock
          message={failure ?? "The workspace overview could not be loaded."}
          onRetry={() => {
            setPreviewState("ready");
            void load();
          }}
        />
      </div>
    );
  }

  return (
    <div className="page">
      {header}

      <SectionCard
        title="Recent projects"
        subtitle="The three projects with the latest activity"
        action={
          <button type="button" className="link-btn" onClick={() => navigate("/app/projects")}>
            All projects
          </button>
        }
      >
        {recentProjects.length === 0 ? (
          <EmptyBlock
            compact
            title="No projects yet"
            description="Create a project to start tracking work."
            actionLabel="Go to projects"
            onAction={() => navigate("/app/projects")}
          />
        ) : (
          <div className="project-grid">
            {recentProjects.map(({ project, total, open, progress, activityAt, accent, target }) => (
              <article key={project.id} className="project-card">
                <button
                  type="button"
                  className="project-cover"
                  style={{ background: accent }}
                  onClick={() => navigate(target.path)}
                  aria-label={`Open ${project.name}`}
                >
                  <span className="project-cover-mark" aria-hidden="true">
                    {project.identifier.slice(0, 2)}
                  </span>
                  <span className="project-cover-id mono" aria-hidden="true">
                    {project.identifier}
                  </span>
                </button>
                <div className="project-body">
                  <div className="section-row" style={{ marginBottom: 2 }}>
                    <h2
                      style={{
                        margin: 0,
                        fontSize: 15,
                        fontWeight: 650,
                        color: "var(--color-text-heading)",
                        letterSpacing: "-0.01em",
                      }}
                    >
                      {project.name}
                    </h2>
                  </div>
                  <p className="muted" style={{ margin: 0, lineHeight: 1.5 }}>
                    {project.description || `${project.identifier} project in ${workspace?.name ?? "your workspace"}.`}
                  </p>
                  <div>
                    <div className="section-row" style={{ marginBottom: 5 }}>
                      <span className="muted">Progress</span>
                      <span className="muted mono">
                        {progress}% · {open} open · {total} total
                      </span>
                    </div>
                    <div className="progress-track">
                      <span
                        className="progress-fill"
                        style={{ width: `${progress}%`, background: "var(--color-brand-500)" }}
                      />
                    </div>
                  </div>
                  <div className="project-foot">
                    <span className="muted">
                      Updated {activityAt ? formatRelative(new Date(activityAt).toISOString()) : "—"}
                    </span>
                    <button type="button" className="link-btn" onClick={() => navigate(target.path)}>
                      Open {target.label} <ArrowUpRight size={13} aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </SectionCard>

      <SectionCard title="Recent ticket activity" subtitle="The 10 most recently updated work items">
        {activity.length === 0 ? (
          <EmptyBlock
            compact
            title="No recent ticket activity"
            description="Updates to work items will show up here."
          />
        ) : (
          <div className="table-wrap">
            <table className="wi-table" aria-label="Recent ticket activity">
              <thead>
                <tr>
                  <th>Ticket</th>
                  <th>Title</th>
                  <th>Project</th>
                  <th>State</th>
                  <th>Priority</th>
                  <th>Assignee</th>
                  <th>Updated</th>
                </tr>
              </thead>
              <tbody>
                {activity.map(({ project, issue, state }) => {
                  const key = issueKey(project, issue);
                  const issuePath = `/app/projects/${project.id}/issues/${key}`;
                  const assigneeId = (issue.assignee_ids ?? [])[0];
                  const member = assigneeId ? membersById[assigneeId] : undefined;
                  const assigneeName = memberName(member);
                  return (
                    <tr
                      key={issue.id}
                      style={{ cursor: "pointer" }}
                      onClick={(event) => {
                        if ((event.target as HTMLElement).closest("a, button")) return;
                        navigate(issuePath);
                      }}
                    >
                      <td className="mono" style={{ fontSize: 11, whiteSpace: "nowrap" }}>
                        <span className="ticket-key">
                          <TicketTypeIcon typeId={issue.type_id} ticketTypesById={ticketTypesById} size={14} />
                          <a
                            href={routeHref(issuePath)}
                            onClick={(event) => openLink(event, issuePath)}
                            style={{ color: "var(--color-text-heading)", textDecoration: "none" }}
                          >
                            {key}
                          </a>
                        </span>
                      </td>
                      <td>
                        <a
                          href={routeHref(issuePath)}
                          title={issue.name}
                          onClick={(event) => openLink(event, issuePath)}
                          style={{
                            display: "block",
                            maxWidth: 420,
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                            whiteSpace: "nowrap",
                            color: "var(--color-text-heading)",
                            fontWeight: 500,
                            textDecoration: "none",
                          }}
                        >
                          {issue.name}
                        </a>
                      </td>
                      <td>
                        <span className="muted" style={{ fontSize: 12 }}>
                          {project.name}
                        </span>
                      </td>
                      <td>
                        <StatusBadge status={state?.name ?? issue.state__group ?? "Backlog"} color={state?.color} />
                      </td>
                      <td>
                        <PriorityBadge priority={priorityLabel(issue.priority)} />
                      </td>
                      <td>
                        {member ? (
                          <span className="row" style={{ gap: 6, flexWrap: "nowrap" }}>
                            <AvatarChip name={assigneeName} />
                            <span style={{ fontSize: 12 }}>{assigneeName}</span>
                          </span>
                        ) : (
                          <span className="muted">Unassigned</span>
                        )}
                      </td>
                      <td className="mono" style={{ fontSize: 11, whiteSpace: "nowrap" }}>
                        {formatRelative(issue.updated_at)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </SectionCard>
    </div>
  );
}
