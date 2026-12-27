import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import {
  CheckCircle2,
  Clock,
  ExternalLink,
  GitBranch,
  GitCommit,
  GitMerge,
  GitPullRequest,
  GitPullRequestClosed,
  GitPullRequestDraft,
  Link2,
  RefreshCw,
  Rocket,
  Trash2,
  XCircle,
} from "lucide-react";
import { Badge, type BadgeTone } from "@ds/badge/Badge";
import { Button } from "@ds/button/Button";
import { InlineAlert } from "@ds/inline-alert/InlineAlert";
import { useApp } from "../app/context";
import { formatRelative, safeExternalUrl } from "../app/util";
import { usePlane } from "../app/workspace";
import { TicketTypeIcon } from "./TicketTypeIcon";
import {
  createIssueBranch,
  getIssueGitHub,
  linkIssuePullRequest,
  unlinkIssueGitHub,
  type GitHubBranch,
  type GitHubCheckRun,
  type GitHubCommit,
  type GitHubDeployment,
  type GitHubDeploymentRef,
  type GitHubIssueDevelopment,
  type GitHubIssueDevelopmentSummary,
  type GitHubLinkKind,
  type GitHubPullRequest,
} from "../api/github";

const COMMIT_PAGE_SIZE = 5;

interface DevNotice {
  tone: "success" | "error";
  title?: string;
  text: string;
  link?: { href: string; label: string };
}

function norm(value: string | null | undefined): string {
  return (value ?? "").trim().toLowerCase().replace(/[\s-]+/g, "_");
}

function titleCase(value: string | null | undefined): string {
  if (!value) return "Unknown";
  return value.replace(/[_-]+/g, " ").replace(/\b\w/g, (char) => char.toUpperCase());
}

type PrStateKind = "open" | "merged" | "closed" | "draft";

function prStateKind(pr: GitHubPullRequest): PrStateKind {
  if (pr.merged || norm(pr.state) === "merged") return "merged";
  if (pr.is_draft && norm(pr.state) === "open") return "draft";
  if (norm(pr.state) === "open") return "open";
  return "closed";
}

function isTerminalPr(pr: GitHubPullRequest): boolean {
  const kind = prStateKind(pr);
  return kind === "merged" || kind === "closed";
}

function prStateMeta(pr: GitHubPullRequest): {
  label: string;
  kind: PrStateKind;
  icon: typeof GitPullRequest;
} {
  switch (prStateKind(pr)) {
    case "merged":
      return { label: "Merged", kind: "merged", icon: GitMerge };
    case "draft":
      return { label: "Draft", kind: "draft", icon: GitPullRequestDraft };
    case "open":
      return { label: "Open", kind: "open", icon: GitPullRequest };
    default:
      return { label: "Closed", kind: "closed", icon: GitPullRequestClosed };
  }
}

function reviewDecisionMeta(decision: string | null | undefined): { label: string; tone: BadgeTone } | null {
  switch (norm(decision)) {
    case "approved":
      return { label: "Approved", tone: "success" };
    case "changes_requested":
      return { label: "Changes requested", tone: "error" };
    case "review_required":
      return { label: "Review required", tone: "warning" };
    case "pending":
    case "":
      return null;
    default:
      return { label: titleCase(decision), tone: "neutral" };
  }
}

type ChecksState = "failing" | "pending" | "neutral" | "passing";

interface ChecksMeta {
  label: string;
  tone: BadgeTone;
  state: ChecksState;
}

const CHECK_FAILURE_STATES = ["failure", "failed", "error", "cancelled", "timed_out", "action_required"];
const CHECK_PENDING_STATES = ["pending", "queued", "in_progress", "inprogress", "requested", "waiting"];

function checksStatusMeta(
  status: string | null | undefined,
  checks?: GitHubCheckRun[] | null,
): ChecksMeta | null {
  let value = norm(status);
  if (!value && checks && checks.length) {
    const states = checks.map((check) => norm(check.conclusion || check.status));
    if (states.some((state) => CHECK_FAILURE_STATES.includes(state))) {
      value = "failing";
    } else if (states.some((state) => !state || CHECK_PENDING_STATES.includes(state))) {
      value = "pending";
    } else if (states.every((state) => ["success", "neutral", "skipped"].includes(state))) {
      value = "passing";
    }
  }
  switch (value) {
    case "passing":
    case "success":
      return { label: "Checks passing", tone: "success", state: "passing" };
    case "failing":
    case "failure":
    case "error":
      return { label: "Checks failing", tone: "error", state: "failing" };
    case "pending":
    case "in_progress":
      return { label: "Checks pending", tone: "warning", state: "pending" };
    case "neutral":
      return { label: "Checks neutral", tone: "neutral", state: "neutral" };
    case "":
      return null;
    default:
      return { label: titleCase(value), tone: "neutral", state: "neutral" };
  }
}

function summarizeChecks(pullRequests: GitHubPullRequest[]): { label: string; tone: BadgeTone } | null {
  const active = pullRequests.filter((pr) => !isTerminalPr(pr));
  if (!active.length) return null;
  const metas: ChecksMeta[] = [];
  for (const pr of active) {
    const meta = checksStatusMeta(pr.checks_status, pr.checks);
    if (meta) metas.push(meta);
  }
  if (!metas.length) return null;
  const worst =
    metas.find((meta) => meta.state === "failing") ??
    metas.find((meta) => meta.state === "pending") ??
    metas.find((meta) => meta.state === "neutral") ??
    metas[0];
  return { label: worst.label, tone: worst.tone };
}

function checkRunTone(check: GitHubCheckRun): BadgeTone {
  const value = norm(check.conclusion || check.status);
  if (value === "success") return "success";
  if (["neutral", "skipped"].includes(value)) return "neutral";
  if (CHECK_FAILURE_STATES.includes(value)) return "error";
  if (!value || CHECK_PENDING_STATES.includes(value)) return "warning";
  return "neutral";
}

function deploymentTone(state: string): BadgeTone {
  switch (norm(state)) {
    case "success":
    case "active":
    case "ready":
      return "success";
    case "failure":
    case "error":
      return "error";
    case "in_progress":
    case "inprogress":
    case "pending":
    case "queued":
      return "warning";
    default:
      return "neutral";
  }
}

function firstLine(message: string | null | undefined): string {
  return (message ?? "").split(/\r?\n/)[0] || "No commit message";
}

function computeSummaryFallback(
  pullRequests: GitHubPullRequest[],
  commits: GitHubCommit[],
  branches: GitHubBranch[],
  deployments: GitHubDeployment[],
): GitHubIssueDevelopmentSummary {
  return {
    pull_requests: pullRequests.length,
    open_pull_requests: pullRequests.filter((pr) => norm(pr.state) === "open" && !pr.merged).length,
    merged_pull_requests: pullRequests.filter((pr) => pr.merged).length,
    checks_status: null,
    commits: commits.length,
    branches: branches.length,
    deployments: deployments.length,
  };
}

function DeploymentInline({ deployment }: { deployment: GitHubDeploymentRef }) {
  const href = safeExternalUrl(deployment.html_url);
  return (
    <span className="gh-deploy-inline">
      <Rocket size={12} aria-hidden="true" />
      <span className="gh-deploy-env">{deployment.environment}</span>
      <Badge tone={deploymentTone(deployment.state)} variant="subtle" size="xs" label={titleCase(deployment.state)} />
      {href ? (
        <a
          href={href}
          target="_blank"
          rel="noreferrer noopener"
          aria-label={`Open ${deployment.environment} deployment on GitHub`}
        >
          <ExternalLink size={12} aria-hidden="true" />
        </a>
      ) : null}
    </span>
  );
}

export function GitHubDevelopmentPanel({
  workspaceSlug,
  projectId,
  issueId,
  issueKeyValue,
  typeId,
}: {
  workspaceSlug: string;
  projectId: string;
  issueId: string;
  issueKeyValue: string;
  typeId?: string | null;
}) {
  const { navigate } = useApp();
  const { ticketTypesById } = usePlane();
  const enabled = Boolean(workspaceSlug && projectId && issueId);
  const requestSeq = useRef(0);

  const [data, setData] = useState<GitHubIssueDevelopment | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [notice, setNotice] = useState<DevNotice | null>(null);

  const [linkFormOpen, setLinkFormOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState("");
  const [linkError, setLinkError] = useState<string | null>(null);
  const [linkBusy, setLinkBusy] = useState(false);

  const [branchFormOpen, setBranchFormOpen] = useState(false);
  const [branchName, setBranchName] = useState("");
  const [branchRepoId, setBranchRepoId] = useState("");
  const [branchError, setBranchError] = useState<string | null>(null);
  const [branchBusy, setBranchBusy] = useState(false);

  const [commitLimit, setCommitLimit] = useState(COMMIT_PAGE_SIZE);

  const load = useCallback(
    async (silent = false) => {
      if (!enabled) {
        setLoading(false);
        return;
      }
      const reqId = ++requestSeq.current;
      if (silent) setRefreshing(true);
      else setLoading(true);
      if (!silent) setError(null);
      try {
        const payload = await getIssueGitHub(workspaceSlug, projectId, issueId);
        if (reqId !== requestSeq.current) return;
        setData(payload);
        setError(null);
      } catch (err) {
        if (reqId !== requestSeq.current) return;
        const message = err instanceof Error ? err.message : "Could not load development links.";
        if (silent) setNotice({ tone: "error", title: "Could not refresh", text: message });
        else setError(message);
      } finally {
        if (reqId === requestSeq.current) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [enabled, workspaceSlug, projectId, issueId],
  );

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    setLinkFormOpen(false);
    setLinkUrl("");
    setLinkError(null);
    setBranchFormOpen(false);
    setBranchName("");
    setBranchRepoId("");
    setBranchError(null);
    setNotice(null);
    setCommitLimit(COMMIT_PAGE_SIZE);
  }, [workspaceSlug, projectId, issueId]);

  const pullRequests = data?.pull_requests ?? [];
  const branches = data?.branches ?? [];
  const commits = data?.commits ?? [];
  const deployments = data?.deployments ?? [];
  const summary = data?.summary ?? computeSummaryFallback(pullRequests, commits, branches, deployments);
  const summaryChecks = summarizeChecks(pullRequests);
  const SummaryCheckIcon =
    summaryChecks?.tone === "success" ? CheckCircle2 : summaryChecks?.tone === "error" ? XCircle : Clock;

  const linkedRepos = useMemo(() => {
    const map = new Map<string, { id: string; full_name: string }>();
    const add = (repo: { id: string; full_name: string } | null | undefined) => {
      if (repo?.id && !map.has(repo.id)) map.set(repo.id, { id: repo.id, full_name: repo.full_name });
    };
    data?.branches?.forEach((branch) => add(branch.repository));
    data?.pull_requests?.forEach((pr) => add(pr.repository));
    data?.commits?.forEach((commit) => add(commit.repository));
    data?.deployments?.forEach((deployment) => add(deployment.repository));
    return Array.from(map.values());
  }, [data]);

  if (!enabled) return null;

  const refresh = () => {
    void load(true);
  };

  const openBranchForm = () => {
    setBranchFormOpen((open) => !open);
    setLinkFormOpen(false);
    setBranchError(null);
    setLinkError(null);
    setBranchRepoId(linkedRepos[0]?.id ?? "");
  };

  const openLinkForm = () => {
    setLinkFormOpen((open) => !open);
    setBranchFormOpen(false);
    setBranchError(null);
    setLinkError(null);
  };

  const handleUnlink = async (kind: GitHubLinkKind, id: string, label: string) => {
    const key = `unlink:${kind}:${id}`;
    setBusyKey(key);
    setNotice(null);
    try {
      await unlinkIssueGitHub(workspaceSlug, projectId, issueId, kind, id);
      setNotice({ tone: "success", text: `${label} unlinked.` });
      await load(true);
    } catch (err) {
      setNotice({
        tone: "error",
        title: "Could not unlink",
        text: err instanceof Error ? err.message : "Could not unlink this item.",
      });
    } finally {
      setBusyKey(null);
    }
  };

  const handleLinkPullRequest = async (event: FormEvent) => {
    event.preventDefault();
    const url = linkUrl.trim();
    if (!url) {
      setLinkError("Enter a GitHub pull request URL.");
      return;
    }
    try {
      const parsed = new URL(url);
      if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
        setLinkError("Enter a full http(s) GitHub pull request URL.");
        return;
      }
    } catch {
      setLinkError("Enter a valid GitHub pull request URL.");
      return;
    }
    setLinkBusy(true);
    setLinkError(null);
    setNotice(null);
    try {
      const created = await linkIssuePullRequest(workspaceSlug, projectId, issueId, url);
      setLinkFormOpen(false);
      setLinkUrl("");
      const href = safeExternalUrl(created.html_url);
      setNotice({
        tone: "success",
        title: "Pull request linked",
        text: `#${created.number} ${created.title}`,
        link: href ? { href, label: `Open #${created.number} on GitHub` } : undefined,
      });
      await load(true);
    } catch (err) {
      setLinkError(err instanceof Error ? err.message : "Could not link pull request.");
    } finally {
      setLinkBusy(false);
    }
  };

  const handleCreateBranch = async (event: FormEvent) => {
    event.preventDefault();
    const name = branchName.trim();
    const body: { repository_id?: string; name?: string } = {};
    const repoId = linkedRepos.length > 1 ? branchRepoId || linkedRepos[0]?.id : linkedRepos[0]?.id;
    if (repoId) body.repository_id = repoId;
    if (name) body.name = name;
    setBranchBusy(true);
    setBranchError(null);
    setNotice(null);
    try {
      const created = await createIssueBranch(workspaceSlug, projectId, issueId, body);
      setBranchFormOpen(false);
      setBranchName("");
      const href = safeExternalUrl(created.html_url);
      setNotice({
        tone: "success",
        title: "Branch created",
        text: `${created.name} is ready in ${created.repository?.full_name ?? "the repository"}.`,
        link: href ? { href, label: created.name } : undefined,
      });
      await load(true);
    } catch (err) {
      setBranchError(err instanceof Error ? err.message : "Could not create branch.");
    } finally {
      setBranchBusy(false);
    }
  };

  const allEmpty =
    pullRequests.length === 0 && branches.length === 0 && commits.length === 0 && deployments.length === 0;
  const visibleCommits = commits.slice(0, commitLimit);
  const busy = busyKey !== null;

  return (
    <section className="card stack gh-dev-panel" aria-labelledby="gh-dev-title">
      <div className="section-row gh-dev-head">
        <h2 className="card-title" id="gh-dev-title">
          <GitPullRequest size={14} aria-hidden="true" /> Development
        </h2>
        <Button
          variant="ghost"
          size="sm"
          aria-label="Refresh development links"
          title="Refresh"
          loading={refreshing}
          disabled={refreshing || loading}
          onClick={refresh}
        >
          <RefreshCw size={14} aria-hidden="true" />
        </Button>
      </div>

      {loading && !data ? (
        <p className="muted gh-loading" role="status" aria-busy="true">
          Loading development…
        </p>
      ) : error && !data ? (
        <div className="stack" style={{ gap: 8 }}>
          <InlineAlert tone="error" title="Could not load development" description={error} />
          <div>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                void load();
              }}
            >
              <RefreshCw size={14} aria-hidden="true" /> Retry
            </Button>
          </div>
        </div>
      ) : data ? (
        !data.integration_connected ? (
          <div className="gh-empty stack">
            <p className="gh-empty-title">GitHub is not connected for this project.</p>
            <p className="muted">
              Connect GitHub in project settings to link pull requests, commits, branches and deployments to work
              items.
            </p>
            <div>
              <Button
                variant="secondary"
                size="sm"
                onClick={() =>
                  navigate(
                    `/app/settings/project?project=${encodeURIComponent(projectId)}&category=integrations`,
                  )
                }
              >
                <GitPullRequest size={14} aria-hidden="true" /> Open project settings
              </Button>
            </div>
          </div>
        ) : (
          <>
            {notice ? (
              <div className="gh-notice stack">
                <InlineAlert tone={notice.tone} title={notice.title} description={notice.text} />
                {notice.link ? (
                  <a
                    className="gh-notice-link"
                    href={notice.link.href}
                    target="_blank"
                    rel="noreferrer noopener"
                  >
                    {notice.link.label} <ExternalLink size={12} aria-hidden="true" />
                  </a>
                ) : null}
              </div>
            ) : null}

            <div className="gh-summary" aria-label="Development summary">
              <div className="gh-stat">
                <GitPullRequest size={14} aria-hidden="true" />
                <span className="gh-stat-body">
                  <strong>{summary.pull_requests}</strong>
                  <span className="gh-stat-label">Pull requests</span>
                  <span className="gh-stat-sub">
                    {summary.open_pull_requests} open · {summary.merged_pull_requests} merged
                  </span>
                </span>
              </div>
              <div className="gh-stat">
                <SummaryCheckIcon size={14} aria-hidden="true" />
                <span className="gh-stat-body">
                  <span className="gh-stat-label">Checks</span>
                  {summaryChecks ? (
                    <Badge tone={summaryChecks.tone} variant="subtle" size="sm" label={summaryChecks.label} />
                  ) : (
                    <span className="muted">None</span>
                  )}
                </span>
              </div>
              <div className="gh-stat">
                <GitCommit size={14} aria-hidden="true" />
                <span className="gh-stat-body">
                  <strong>{summary.commits}</strong>
                  <span className="gh-stat-label">Commits</span>
                </span>
              </div>
              <div className="gh-stat">
                <GitBranch size={14} aria-hidden="true" />
                <span className="gh-stat-body">
                  <strong>{summary.branches}</strong>
                  <span className="gh-stat-label">Branches</span>
                </span>
              </div>
              {summary.deployments > 0 ? (
                <div className="gh-stat">
                  <Rocket size={14} aria-hidden="true" />
                  <span className="gh-stat-body">
                    <strong>{summary.deployments}</strong>
                    <span className="gh-stat-label">Deployments</span>
                  </span>
                </div>
              ) : null}
            </div>

            {allEmpty ? (
              <div className="gh-empty stack">
                <p className="gh-empty-title">
                  Nothing from GitHub is linked to{" "}
                  <span className="ticket-key">
                    <TicketTypeIcon typeId={typeId} ticketTypesById={ticketTypesById} size={14} />
                    <span className="mono">{issueKeyValue}</span>
                  </span>{" "}
                  yet.
                </p>
                <p className="muted">
                  Create a branch or link a pull request to connect this work item with GitHub activity.
                </p>
                <div className="row">
                  <Button variant="secondary" size="sm" disabled={busy} onClick={openBranchForm}>
                    <GitBranch size={14} aria-hidden="true" />{" "}
                    {branchFormOpen ? "Close branch form" : "Create branch"}
                  </Button>
                  <Button variant="secondary" size="sm" disabled={busy} onClick={openLinkForm}>
                    <Link2 size={14} aria-hidden="true" />{" "}
                    {linkFormOpen ? "Close link form" : "Link pull request"}
                  </Button>
                </div>
              </div>
            ) : (
              <div className="row gh-actions">
                <Button variant="secondary" size="sm" disabled={busy} onClick={openBranchForm}>
                  <GitBranch size={14} aria-hidden="true" />{" "}
                  {branchFormOpen ? "Close branch form" : "Create branch"}
                </Button>
                <Button variant="secondary" size="sm" disabled={busy} onClick={openLinkForm}>
                  <Link2 size={14} aria-hidden="true" />{" "}
                  {linkFormOpen ? "Close link form" : "Link pull request"}
                </Button>
              </div>
            )}

            {linkFormOpen ? (
              <form className="stack gh-inline-form" onSubmit={handleLinkPullRequest}>
                <div className="form-field">
                  <label htmlFor="gh-pr-url">Pull request URL</label>
                  <input
                    id="gh-pr-url"
                    className="field-input"
                    type="text"
                    inputMode="url"
                    autoComplete="off"
                    spellCheck={false}
                    placeholder="https://github.com/owner/repo/pull/123"
                    value={linkUrl}
                    disabled={linkBusy}
                    aria-invalid={linkError ? true : undefined}
                    aria-describedby={linkError ? "gh-pr-url-error" : undefined}
                    onChange={(event) => setLinkUrl(event.target.value)}
                  />
                </div>
                {linkError ? (
                  <p className="field-error" id="gh-pr-url-error" role="alert">
                    {linkError}
                  </p>
                ) : null}
                <div className="row">
                  <Button type="submit" loading={linkBusy} disabled={linkBusy || !linkUrl.trim()}>
                    Link pull request
                  </Button>
                  <Button
                    variant="secondary"
                    disabled={linkBusy}
                    onClick={() => {
                      setLinkFormOpen(false);
                      setLinkUrl("");
                      setLinkError(null);
                    }}
                  >
                    Cancel
                  </Button>
                </div>
              </form>
            ) : null}

            {branchFormOpen ? (
              <form className="stack gh-inline-form" onSubmit={handleCreateBranch}>
                {linkedRepos.length > 1 ? (
                  <div className="form-field">
                    <label htmlFor="gh-branch-repo">Repository</label>
                    <select
                      id="gh-branch-repo"
                      className="state-select gh-select-full"
                      value={branchRepoId || linkedRepos[0]?.id || ""}
                      disabled={branchBusy}
                      onChange={(event) => setBranchRepoId(event.target.value)}
                    >
                      {linkedRepos.map((repo) => (
                        <option key={repo.id} value={repo.id}>
                          {repo.full_name}
                        </option>
                      ))}
                    </select>
                  </div>
                ) : null}
                <div className="form-field">
                  <label htmlFor="gh-branch-name">Branch name (optional)</label>
                  <input
                    id="gh-branch-name"
                    className="field-input mono"
                    type="text"
                    autoComplete="off"
                    spellCheck={false}
                    placeholder={`${issueKeyValue}-short-title`}
                    value={branchName}
                    disabled={branchBusy}
                    aria-invalid={branchError ? true : undefined}
                    aria-describedby="gh-branch-name-hint"
                    onChange={(event) => setBranchName(event.target.value)}
                  />
                  <span className="gh-hint" id="gh-branch-name-hint">
                    Leave blank to use the project&apos;s branch template.
                  </span>
                </div>
                {branchError ? (
                  <p className="field-error" role="alert">
                    {branchError}
                  </p>
                ) : null}
                <div className="row">
                  <Button type="submit" loading={branchBusy} disabled={branchBusy}>
                    Create branch
                  </Button>
                  <Button
                    variant="secondary"
                    disabled={branchBusy}
                    onClick={() => {
                      setBranchFormOpen(false);
                      setBranchName("");
                      setBranchError(null);
                    }}
                  >
                    Cancel
                  </Button>
                </div>
              </form>
            ) : null}

            {pullRequests.length > 0 ? (
              <div className="gh-section stack">
                <h3 className="gh-section-title">Pull requests</h3>
                <ul className="gh-list">
                  {pullRequests.map((pr) => {
                    const state = prStateMeta(pr);
                    const StateIcon = state.icon;
                    const terminal = state.kind === "merged" || state.kind === "closed";
                    const review = terminal ? null : reviewDecisionMeta(pr.review_decision);
                    const checks = terminal ? null : checksStatusMeta(pr.checks_status, pr.checks);
                    const checkList = pr.checks ?? [];
                    const visibleChecks = terminal
                      ? checkList.filter((check) => checkRunTone(check) !== "warning")
                      : checkList;
                    const href = safeExternalUrl(pr.html_url);
                    const unlinkKey = `unlink:pull_request:${pr.id}`;
                    const branchFlow =
                      pr.head_ref || pr.base_ref
                        ? `${pr.head_ref ?? "—"} → ${pr.base_ref ?? "—"}`
                        : null;
                    return (
                      <li key={pr.id} className="gh-item">
                        <div className="gh-item-head">
                          <div className="row gh-item-badges">
                            <span
                              className={`gh-pr-state gh-pr-state-${state.kind}`}
                              role="status"
                              aria-label={state.label}
                            >
                              <StateIcon size={12} aria-hidden="true" focusable="false" />
                              <span>{state.label}</span>
                            </span>
                            {review ? (
                              <Badge tone={review.tone} variant="outlined" size="sm" label={review.label} />
                            ) : null}
                            {checks ? (
                              <Badge tone={checks.tone} variant="subtle" size="sm" label={checks.label} />
                            ) : null}
                          </div>
                          <Button
                            variant="ghost"
                            size="sm"
                            aria-label={`Unlink pull request #${pr.number}`}
                            title="Unlink pull request"
                            loading={busyKey === unlinkKey}
                            disabled={busy && busyKey !== unlinkKey}
                            onClick={() => {
                              void handleUnlink("pull_request", pr.id, `Pull request #${pr.number}`);
                            }}
                          >
                            <Trash2 size={14} aria-hidden="true" />
                          </Button>
                        </div>
                        {href ? (
                          <a
                            className="gh-item-title"
                            href={href}
                            target="_blank"
                            rel="noreferrer noopener"
                            title={`${pr.repository?.full_name ?? "Repository"}#${pr.number} ${pr.title}`}
                          >
                            <span className="mono muted">
                              {pr.repository?.full_name}#{pr.number}
                            </span>{" "}
                            <span>{pr.title}</span>{" "}
                            <ExternalLink size={12} aria-hidden="true" />
                          </a>
                        ) : (
                          <span className="gh-item-title">
                            <span className="mono muted">
                              {pr.repository?.full_name}#{pr.number}
                            </span>{" "}
                            <span>{pr.title}</span>
                          </span>
                        )}
                        <div className="gh-item-meta">
                          {branchFlow ? (
                            <span className="mono gh-branch-flow" title={branchFlow}>
                              {branchFlow}
                            </span>
                          ) : null}
                          {pr.author_login ? <span>@{pr.author_login}</span> : null}
                          {pr.github_updated_at ? (
                            <span title={pr.github_updated_at}>{formatRelative(pr.github_updated_at)}</span>
                          ) : null}
                          <span className="gh-pr-stats">
                            <span className="gh-add">+{pr.additions ?? 0}</span>{" "}
                            <span className="gh-del">-{pr.deletions ?? 0}</span> · {pr.changed_files ?? 0} files ·{" "}
                            {pr.commits_count ?? 0} commits
                          </span>
                        </div>
                        {visibleChecks.length > 0 ? (
                          <details className="gh-checks">
                            <summary>Checks ({visibleChecks.length})</summary>
                            <ul className="gh-check-list">
                              {visibleChecks.map((check) => {
                                const checkHref = safeExternalUrl(check.html_url);
                                const checkLabel = titleCase(check.conclusion || check.status);
                                return (
                                  <li key={check.id} className="gh-check-row">
                                    <Badge
                                      tone={checkRunTone(check)}
                                      variant="subtle"
                                      size="xs"
                                      label={checkLabel}
                                    />
                                    {checkHref ? (
                                      <a
                                        href={checkHref}
                                        target="_blank"
                                        rel="noreferrer noopener"
                                        className="gh-check-name"
                                      >
                                        {check.name}
                                      </a>
                                    ) : (
                                      <span className="gh-check-name">{check.name}</span>
                                    )}
                                  </li>
                                );
                              })}
                            </ul>
                          </details>
                        ) : null}
                        {(pr.deployments?.length ?? 0) > 0 ? (
                          <div className="gh-deploy-list">
                            {pr.deployments.map((deployment) => (
                              <DeploymentInline key={deployment.id} deployment={deployment} />
                            ))}
                          </div>
                        ) : null}
                      </li>
                    );
                  })}
                </ul>
              </div>
            ) : null}

            {branches.length > 0 ? (
              <div className="gh-section stack">
                <h3 className="gh-section-title">Branches</h3>
                <ul className="gh-list">
                  {branches.map((branch) => {
                    const href = safeExternalUrl(branch.html_url);
                    const unlinkKey = `unlink:branch:${branch.id}`;
                    return (
                      <li key={branch.id} className="gh-row">
                        <div className="gh-row-main">
                          <div className="gh-row-title">
                            <GitBranch size={14} aria-hidden="true" />
                            {href ? (
                              <a
                                href={href}
                                target="_blank"
                                rel="noreferrer noopener"
                                className="mono gh-link-wrap"
                                title={branch.name}
                              >
                                {branch.name}
                              </a>
                            ) : (
                              <span className="mono gh-link-wrap">{branch.name}</span>
                            )}
                            {branch.is_default ? (
                              <Badge tone="info" variant="outlined" size="sm" label="Default" />
                            ) : null}
                          </div>
                          <div className="gh-row-meta">
                            <span className="mono gh-meta-truncate" title={branch.repository?.full_name}>
                              {branch.repository?.full_name}
                            </span>
                          </div>
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          aria-label={`Unlink branch ${branch.name}`}
                          title="Unlink branch"
                          loading={busyKey === unlinkKey}
                          disabled={busy && busyKey !== unlinkKey}
                          onClick={() => {
                            void handleUnlink("branch", branch.id, `Branch ${branch.name}`);
                          }}
                        >
                          <Trash2 size={14} aria-hidden="true" />
                        </Button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ) : null}

            {commits.length > 0 ? (
              <div className="gh-section stack">
                <h3 className="gh-section-title">Commits</h3>
                <ul className="gh-list">
                  {visibleCommits.map((commit) => {
                    const href = safeExternalUrl(commit.html_url);
                    const unlinkKey = `unlink:commit:${commit.id}`;
                    const author =
                      commit.author_name ||
                      (commit.author_login ? `@${commit.author_login}` : null) ||
                      commit.author_email ||
                      "Unknown author";
                    return (
                      <li key={commit.id} className="gh-row">
                        <div className="gh-row-main">
                          <div className="gh-row-title">
                            {href ? (
                              <a
                                href={href}
                                target="_blank"
                                rel="noreferrer noopener"
                                className="mono gh-sha"
                                title={`${commit.sha} — open on GitHub`}
                              >
                                {commit.short_sha}
                              </a>
                            ) : (
                              <span className="mono gh-sha">{commit.short_sha}</span>
                            )}
                            <span className="gh-commit-msg" title={commit.message}>
                              {firstLine(commit.message)}
                            </span>
                          </div>
                          <div className="gh-row-meta">
                            <span>{author}</span>
                            {commit.branch ? <span className="mono">{commit.branch}</span> : null}
                            {commit.committed_at ? (
                              <span title={commit.committed_at}>{formatRelative(commit.committed_at)}</span>
                            ) : null}
                            <span className="mono gh-meta-truncate" title={commit.repository?.full_name}>
                              {commit.repository?.full_name}
                            </span>
                          </div>
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          aria-label={`Unlink commit ${commit.short_sha}`}
                          title="Unlink commit"
                          loading={busyKey === unlinkKey}
                          disabled={busy && busyKey !== unlinkKey}
                          onClick={() => {
                            void handleUnlink("commit", commit.id, `Commit ${commit.short_sha}`);
                          }}
                        >
                          <Trash2 size={14} aria-hidden="true" />
                        </Button>
                      </li>
                    );
                  })}
                </ul>
                {commits.length > visibleCommits.length ? (
                  <div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setCommitLimit((limit) => limit + COMMIT_PAGE_SIZE)}
                    >
                      Show more ({commits.length - visibleCommits.length} remaining)
                    </Button>
                  </div>
                ) : null}
              </div>
            ) : null}

            {deployments.length > 0 ? (
              <div className="gh-section stack">
                <h3 className="gh-section-title">Deployments</h3>
                <ul className="gh-list">
                  {deployments.map((deployment) => {
                    const href = safeExternalUrl(deployment.html_url);
                    const unlinkKey = `unlink:deployment:${deployment.id}`;
                    return (
                      <li key={deployment.id} className="gh-row">
                        <div className="gh-row-main">
                          <div className="gh-row-title">
                            <Rocket size={14} aria-hidden="true" />
                            <strong className="gh-deploy-env">{deployment.environment}</strong>
                            <Badge
                              tone={deploymentTone(deployment.state)}
                              variant="subtle"
                              size="sm"
                              label={titleCase(deployment.state)}
                            />
                            {href ? (
                              <a
                                href={href}
                                target="_blank"
                                rel="noreferrer noopener"
                                className="gh-ext-link"
                                aria-label={`Open ${deployment.environment} deployment on GitHub`}
                              >
                                <ExternalLink size={12} aria-hidden="true" />
                              </a>
                            ) : null}
                          </div>
                          {deployment.description ? (
                            <p className="gh-row-desc">{deployment.description}</p>
                          ) : null}
                          <div className="gh-row-meta">
                            <span className="mono gh-meta-truncate" title={deployment.repository?.full_name}>
                              {deployment.repository?.full_name}
                            </span>
                            {deployment.ref ? <span className="mono">{deployment.ref}</span> : null}
                            {deployment.sha ? (
                              <span className="mono">{deployment.sha.slice(0, 7)}</span>
                            ) : null}
                          </div>
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          aria-label={`Unlink deployment to ${deployment.environment}`}
                          title="Unlink deployment"
                          loading={busyKey === unlinkKey}
                          disabled={busy && busyKey !== unlinkKey}
                          onClick={() => {
                            void handleUnlink(
                              "deployment",
                              deployment.id,
                              `${deployment.environment} deployment`,
                            );
                          }}
                        >
                          <Trash2 size={14} aria-hidden="true" />
                        </Button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ) : null}
          </>
        )
      ) : null}
    </section>
  );
}
