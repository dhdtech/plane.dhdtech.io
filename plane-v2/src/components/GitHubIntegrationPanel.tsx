import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { BookOpen, Check, Copy, ExternalLink, RefreshCw } from "lucide-react";
import { Badge } from "@ds/badge/Badge";
import { Button } from "@ds/button/Button";
import { ConfirmDialog } from "@ds/confirm-dialog/ConfirmDialog";
import { Dialog } from "@ds/dialog/Dialog";
import { EmptyState } from "@ds/empty-state/EmptyState";
import { IconButton } from "@ds/icon-button/IconButton";
import { InlineAlert } from "@ds/inline-alert/InlineAlert";
import { InputSelect } from "@ds/input-select/InputSelect";
import { InputText } from "@ds/input-text/InputText";
import { PasswordField } from "@ds/password-field/PasswordField";
import { ToggleSwitch } from "@ds/toggle-switch/ToggleSwitch";
import { formatRelative, initialsOf, safeExternalUrl } from "../app/util";
import {
  connectGitHub,
  disconnectGitHub,
  getAvailableGitHubRepos,
  getGitHubIntegration,
  linkGitHubRepository,
  syncGitHub,
  unlinkGitHubRepository,
  updateGitHubAutomation,
  type GitHubAutomation,
  type GitHubAvailableRepository,
  type GitHubIntegrationStatus,
  type GitHubRepositoryLink,
  type GitHubSyncRepositoryResult,
} from "../api/github";

interface AutomationDraft {
  on_pr_open_state_id: string;
  on_pr_merge_state_id: string;
  on_pr_close_state_id: string;
  smart_commands_enabled: boolean;
  branch_template: string;
}

interface WebhookSetup {
  repoName: string;
  endpoint: string;
  secret: string;
  events: string[];
}

interface SyncNotice {
  tone: "success" | "warning";
  text: string;
}

const WEBHOOK_EVENTS = [
  "push",
  "pull_request",
  "pull_request_review",
  "check_run",
  "check_suite",
  "workflow_run",
  "deployment_status",
  "deployment",
  "create",
];

function toAutomationDraft(automation: Partial<GitHubAutomation> | null | undefined): AutomationDraft {
  return {
    on_pr_open_state_id: automation?.on_pr_open_state_id ?? "",
    on_pr_merge_state_id: automation?.on_pr_merge_state_id ?? "",
    on_pr_close_state_id: automation?.on_pr_close_state_id ?? "",
    smart_commands_enabled: Boolean(automation?.smart_commands_enabled),
    branch_template: automation?.branch_template || "{key}-{slug}",
  };
}

function repoOptionKey(repo: GitHubAvailableRepository): string {
  return String(repo.repo_id);
}

export function GitHubIntegrationPanel({
  workspaceSlug,
  projectId,
  canManage,
}: {
  workspaceSlug: string;
  projectId: string;
  canManage: boolean;
}) {
  const [status, setStatus] = useState<GitHubIntegrationStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const requestSeq = useRef(0);

  const [token, setToken] = useState("");
  const [connecting, setConnecting] = useState(false);
  const [connectError, setConnectError] = useState<string | null>(null);

  const [tokenEditOpen, setTokenEditOpen] = useState(false);
  const [tokenEditValue, setTokenEditValue] = useState("");
  const [tokenSaving, setTokenSaving] = useState(false);
  const [tokenEditError, setTokenEditError] = useState<string | null>(null);

  const [disconnectOpen, setDisconnectOpen] = useState(false);
  const [disconnectError, setDisconnectError] = useState<string | null>(null);
  const [disconnecting, setDisconnecting] = useState(false);

  const [notice, setNotice] = useState<SyncNotice | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [syncingId, setSyncingId] = useState<string | null>(null);
  const [syncingAll, setSyncingAll] = useState(false);
  const [syncOutcomes, setSyncOutcomes] = useState<Record<string, GitHubSyncRepositoryResult>>({});

  const [unlinkTarget, setUnlinkTarget] = useState<GitHubRepositoryLink | null>(null);
  const [unlinkError, setUnlinkError] = useState<string | null>(null);
  const [unlinkingId, setUnlinkingId] = useState<string | null>(null);

  const [addOpen, setAddOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [searchNonce, setSearchNonce] = useState(0);
  const [available, setAvailable] = useState<GitHubAvailableRepository[] | null>(null);
  const [availableLoading, setAvailableLoading] = useState(false);
  const [availableError, setAvailableError] = useState<string | null>(null);
  const [selectedRepoKey, setSelectedRepoKey] = useState<string | null>(null);
  const [linkBusy, setLinkBusy] = useState(false);
  const [linkError, setLinkError] = useState<string | null>(null);
  const availableSeq = useRef(0);

  const [webhookSetup, setWebhookSetup] = useState<WebhookSetup | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [copyError, setCopyError] = useState(false);
  const copyTimer = useRef<number | null>(null);

  const [automationDraft, setAutomationDraft] = useState<AutomationDraft>(() => toAutomationDraft(null));
  const [savingAutomation, setSavingAutomation] = useState(false);
  const [automationError, setAutomationError] = useState<string | null>(null);
  const [automationSaved, setAutomationSaved] = useState(false);
  const automationServerRef = useRef("");

  const load = useCallback(
    async (silent = false) => {
      if (!canManage || !workspaceSlug || !projectId) {
        setLoading(false);
        return;
      }
      const reqId = ++requestSeq.current;
      if (silent) setRefreshing(true);
      else setLoading(true);
      if (!silent) setLoadError(null);
      try {
        const payload = await getGitHubIntegration(workspaceSlug, projectId);
        if (reqId !== requestSeq.current) return;
        setStatus(payload);
        setLoadError(null);
      } catch (err) {
        if (reqId !== requestSeq.current) return;
        const message = err instanceof Error ? err.message : "Could not load GitHub.";
        if (silent) setActionError(message);
        else setLoadError(message);
      } finally {
        if (reqId === requestSeq.current) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [canManage, workspaceSlug, projectId],
  );

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    setStatus(null);
    setToken("");
    setConnectError(null);
    setTokenEditOpen(false);
    setTokenEditValue("");
    setTokenEditError(null);
    setDisconnectOpen(false);
    setDisconnectError(null);
    setNotice(null);
    setActionError(null);
    setSyncOutcomes({});
    setUnlinkTarget(null);
    setUnlinkError(null);
    setAddOpen(false);
    setSearch("");
    setAvailable(null);
    setAvailableError(null);
    setSelectedRepoKey(null);
    setLinkError(null);
    setWebhookSetup(null);
    setCopyError(false);
    setAutomationError(null);
    setAutomationSaved(false);
    automationServerRef.current = "";
    setAutomationDraft(toAutomationDraft(null));
  }, [workspaceSlug, projectId]);

  useEffect(() => {
    if (!status?.automation) return;
    const serverKey = JSON.stringify(status.automation);
    if (automationServerRef.current === serverKey) return;
    automationServerRef.current = serverKey;
    setAutomationDraft(toAutomationDraft(status.automation));
  }, [status]);

  useEffect(
    () => () => {
      if (copyTimer.current) window.clearTimeout(copyTimer.current);
    },
    [],
  );

  const loadAvailable = useCallback(
    async (query: string) => {
      const reqId = ++availableSeq.current;
      setAvailableLoading(true);
      setAvailableError(null);
      try {
        const payload = await getAvailableGitHubRepos(workspaceSlug, projectId, query);
        if (reqId !== availableSeq.current) return;
        setAvailable(Array.isArray(payload?.repositories) ? payload.repositories : []);
      } catch (err) {
        if (reqId !== availableSeq.current) return;
        setAvailableError(err instanceof Error ? err.message : "Could not load repositories.");
      } finally {
        if (reqId === availableSeq.current) setAvailableLoading(false);
      }
    },
    [workspaceSlug, projectId],
  );

  useEffect(() => {
    if (!addOpen) return;
    const timer = window.setTimeout(
      () => {
        void loadAvailable(search);
      },
      search ? 350 : 0,
    );
    return () => window.clearTimeout(timer);
  }, [addOpen, search, searchNonce, loadAvailable]);

  const copyValue = async (key: string, value: string) => {
    setCopyError(false);
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      if (copyTimer.current) window.clearTimeout(copyTimer.current);
      copyTimer.current = window.setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      setCopyError(true);
    }
  };

  const closeAddDialog = () => {
    setAddOpen(false);
    setSearch("");
    setSelectedRepoKey(null);
    setLinkError(null);
    setAvailable(null);
    setAvailableError(null);
  };

  const closeTokenDialog = () => {
    setTokenEditOpen(false);
    setTokenEditValue("");
    setTokenEditError(null);
  };

  const openWebhookForRepo = (repo: GitHubRepositoryLink) => {
    setCopiedKey(null);
    setCopyError(false);
    setWebhookSetup({
      repoName: repo.full_name,
      endpoint: status?.webhook_endpoint ?? "",
      secret: status?.webhook_secret ?? "",
      events: WEBHOOK_EVENTS,
    });
  };

  const handleConnect = async (event: FormEvent) => {
    event.preventDefault();
    const value = token.trim();
    if (!value) {
      setConnectError("Enter a personal access token.");
      return;
    }
    setConnecting(true);
    setConnectError(null);
    try {
      const next = await connectGitHub(workspaceSlug, projectId, value);
      setStatus(next);
      automationServerRef.current = "";
      setToken("");
    } catch (err) {
      setConnectError(err instanceof Error ? err.message : "Could not connect.");
    } finally {
      setConnecting(false);
    }
  };

  const handleUpdateToken = async () => {
    const value = tokenEditValue.trim();
    if (!value) {
      setTokenEditError("Enter a personal access token.");
      return;
    }
    setTokenSaving(true);
    setTokenEditError(null);
    try {
      const next = await connectGitHub(workspaceSlug, projectId, value);
      setStatus(next);
      closeTokenDialog();
    } catch (err) {
      setTokenEditError(err instanceof Error ? err.message : "Could not save token.");
    } finally {
      setTokenSaving(false);
    }
  };

  const handleDisconnect = async () => {
    setDisconnectError(null);
    setDisconnecting(true);
    try {
      await disconnectGitHub(workspaceSlug, projectId);
      setStatus((prev) =>
        prev
          ? {
              ...prev,
              connected: false,
              account: null,
              token_masked: null,
              repositories: [],
              automation: {
                on_pr_open_state_id: null,
                on_pr_merge_state_id: null,
                on_pr_close_state_id: null,
                smart_commands_enabled: false,
                branch_template: "{key}-{slug}",
              },
              last_error: "",
            }
          : prev,
      );
      automationServerRef.current = "";
      closeTokenDialog();
      setSyncOutcomes({});
      setWebhookSetup(null);
      closeAddDialog();
      setUnlinkTarget(null);
      setNotice(null);
      setDisconnectOpen(false);
    } catch (err) {
      setDisconnectError(err instanceof Error ? err.message : "Could not disconnect.");
    } finally {
      setDisconnecting(false);
    }
  };

  const handleSync = async (repo?: GitHubRepositoryLink) => {
    setActionError(null);
    setNotice(null);
    if (repo) setSyncingId(repo.id);
    else setSyncingAll(true);
    try {
      const result = await syncGitHub(workspaceSlug, projectId, repo?.id);
      const rows = Array.isArray(result?.repositories) ? result.repositories : [];
      setSyncOutcomes((prev) => {
        const next = { ...prev };
        for (const row of rows) next[row.id] = row;
        return next;
      });
      const failed = rows.filter((row) => row.error);
      if (failed.length) {
        setNotice({
          tone: "warning",
          text: `Sync finished with ${failed.length} ${failed.length === 1 ? "error" : "errors"}`,
        });
      } else {
        setNotice({
          tone: "success",
          text: `Synced ${rows.length} ${rows.length === 1 ? "repository" : "repositories"}`,
        });
      }
      await load(true);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Could not sync.");
    } finally {
      if (repo) setSyncingId(null);
      else setSyncingAll(false);
    }
  };

  const handleUnlinkRepo = async (repo: GitHubRepositoryLink) => {
    setUnlinkingId(repo.id);
    setUnlinkError(null);
    try {
      await unlinkGitHubRepository(workspaceSlug, projectId, repo.id);
      setStatus((prev) =>
        prev ? { ...prev, repositories: prev.repositories.filter((entry) => entry.id !== repo.id) } : prev,
      );
      setSyncOutcomes((prev) => {
        if (!(repo.id in prev)) return prev;
        const next = { ...prev };
        delete next[repo.id];
        return next;
      });
      setUnlinkTarget(null);
      await load(true);
    } catch (err) {
      setUnlinkError(err instanceof Error ? err.message : "Could not unlink.");
    } finally {
      setUnlinkingId(null);
    }
  };

  const selectedRepo =
    available?.find((repo) => repoOptionKey(repo) === selectedRepoKey) ?? null;

  const handleLinkRepo = async () => {
    if (!selectedRepo) {
      setLinkError("Select a repository.");
      return;
    }
    setLinkBusy(true);
    setLinkError(null);
    setActionError(null);
    try {
      const result = await linkGitHubRepository(workspaceSlug, projectId, {
        repo_id: selectedRepo.repo_id,
        owner: selectedRepo.owner,
        name: selectedRepo.name,
      });
      closeAddDialog();
      if (result.webhook_error || result.manual_webhook) {
        const manual = result.manual_webhook;
        setCopiedKey(null);
        setCopyError(false);
        setWebhookSetup({
          repoName: result.repository?.full_name ?? selectedRepo.full_name,
          endpoint: manual?.endpoint ?? status?.webhook_endpoint ?? "",
          secret: manual?.secret ?? status?.webhook_secret ?? "",
          events: manual?.events ?? WEBHOOK_EVENTS,
        });
      }
      await load(true);
    } catch (err) {
      setLinkError(err instanceof Error ? err.message : "Could not link repository.");
    } finally {
      setLinkBusy(false);
    }
  };

  const updateAutomation = (patch: Partial<AutomationDraft>) => {
    setAutomationDraft((prev) => ({ ...prev, ...patch }));
    setAutomationSaved(false);
    setAutomationError(null);
  };

  const handleSaveAutomation = async (event: FormEvent) => {
    event.preventDefault();
    if (!status) return;
    setSavingAutomation(true);
    setAutomationError(null);
    setAutomationSaved(false);
    try {
      const updated = await updateGitHubAutomation(workspaceSlug, projectId, {
        on_pr_open_state_id: automationDraft.on_pr_open_state_id || null,
        on_pr_merge_state_id: automationDraft.on_pr_merge_state_id || null,
        on_pr_close_state_id: automationDraft.on_pr_close_state_id || null,
        smart_commands_enabled: automationDraft.smart_commands_enabled,
        branch_template: automationDraft.branch_template.trim() || "{key}-{slug}",
      });
      setStatus(updated);
      setAutomationSaved(true);
    } catch (err) {
      setAutomationError(err instanceof Error ? err.message : "Could not save changes.");
    } finally {
      setSavingAutomation(false);
    }
  };

  const handleResetAutomation = () => {
    setAutomationDraft(toAutomationDraft(status?.automation));
    setAutomationError(null);
    setAutomationSaved(false);
  };

  const serverAutomation = toAutomationDraft(status?.automation);
  const automationDirty =
    automationDraft.on_pr_open_state_id !== serverAutomation.on_pr_open_state_id ||
    automationDraft.on_pr_merge_state_id !== serverAutomation.on_pr_merge_state_id ||
    automationDraft.on_pr_close_state_id !== serverAutomation.on_pr_close_state_id ||
    automationDraft.smart_commands_enabled !== serverAutomation.smart_commands_enabled ||
    automationDraft.branch_template !== serverAutomation.branch_template;

  const stateOptions = [
    { value: "", label: "No change" },
    ...(status?.available_states ?? []).map((state) => ({ value: state.id, label: state.name })),
  ];
  const linkedRepos = status?.repositories ?? [];
  const webhookIssues = linkedRepos.filter((repo) => !repo.webhook_active).length;
  const latestSync = linkedRepos.reduce<string | null>((latest, repo) => {
    if (!repo.last_synced_at) return latest;
    if (!latest) return repo.last_synced_at;
    return Date.parse(repo.last_synced_at) > Date.parse(latest) ? repo.last_synced_at : latest;
  }, null);
  const lastSyncShort = latestSync ? formatRelative(latestSync).replace(" ago", "") : "—";

  if (!canManage) {
    return (
      <section className="gh-panel" aria-label="GitHub">
        <InlineAlert tone="info" title="Project admin access is required to manage GitHub." />
      </section>
    );
  }

  return (
    <section className="gh-panel" aria-label="GitHub">
      {loading && !status ? (
        <p className="muted gh-loading" role="status" aria-busy="true">
          Loading GitHub…
        </p>
      ) : loadError && !status ? (
        <div className="flex flex-col items-start gap-3">
          <InlineAlert tone="error" title="Couldn't load GitHub" description={loadError} />
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              void load();
            }}
          >
            Retry
          </Button>
        </div>
      ) : status ? (
        <div className="gh-console">
          <aside className="gh-rail" aria-label="GitHub connection">
            <div className="gh-rail-card">
              <div className="gh-acct-head">
                <div className="gh-brand">
                  <span className="gh-brand-logo" aria-hidden="true">
                    <svg
                      viewBox="0 0 24 24"
                      width="18"
                      height="18"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M9 19c-5 1.5-5-2.5-7-3m14 6v-3.87a3.37 3.37 0 0 0-.94-2.61c3.14-.35 6.44-1.54 6.44-7A5.44 5.44 0 0 0 20 4.77 5.07 5.07 0 0 0 19.91 1S18.73.65 16 2.48a13.38 13.38 0 0 0-7 0C6.27.65 5.09 1 5.09 1A5.07 5.07 0 0 0 5 4.77a5.44 5.44 0 0 0-1.5 3.78c0 5.42 3.3 6.61 6.44 7A3.37 3.37 0 0 0 9 18.13V22" />
                    </svg>
                  </span>
                  GitHub
                </div>
                <Badge
                  tone={status.connected ? "success" : "neutral"}
                  size="sm"
                  label={status.connected ? "Connected" : "Not connected"}
                />
              </div>

              {status.connected ? (
                <>
                  <div className="gh-user-card">
                    <span className="gh-avatar" aria-hidden="true">
                      {initialsOf(status.account?.name || status.account?.login || "GitHub")}
                    </span>
                    <div className="gh-account-main">
                      <strong>{status.account?.login ?? "GitHub"}</strong>
                      <span>{status.account?.name || "GitHub account"}</span>
                    </div>
                  </div>
                  {status.token_masked ? (
                    <div className="gh-token-line">
                      <span>Token</span>
                      <span className="mono">{status.token_masked}</span>
                    </div>
                  ) : null}
                  <div className="gh-rail-actions">
                    <Button
                      variant="secondary"
                      block
                      onClick={() => {
                        closeTokenDialog();
                        setTokenEditOpen(true);
                      }}
                    >
                      Edit token
                    </Button>
                    <Button
                      variant="danger"
                      block
                      loading={disconnecting}
                      disabled={disconnecting}
                      onClick={() => {
                        setDisconnectError(null);
                        setDisconnectOpen(true);
                      }}
                    >
                      Disconnect
                    </Button>
                  </div>
                  <div className="gh-rail-metrics">
                    <div>
                      <strong>{linkedRepos.length}</strong>
                      <span>Repos</span>
                    </div>
                    <div>
                      <strong>{webhookIssues}</strong>
                      <span>Alerts</span>
                    </div>
                    <div>
                      <strong>{lastSyncShort}</strong>
                      <span>Last sync</span>
                    </div>
                  </div>
                </>
              ) : null}
            </div>
            <div className="gh-rail-card gh-rail-note">
              Connecting GitHub syncs commits, branches and pull request status onto linked work items.
            </div>
          </aside>

          <main className="gh-main">
            {!status.connected ? (
              <>
                <div className="gh-hero">
                  <div>
                    <h1>Connection</h1>
                    <p>Connect GitHub to sync commits and pull requests.</p>
                  </div>
                </div>
                <section className="gh-auto-card" aria-labelledby="gh-connection-title">
                  <div className="gh-sec-title gh-auto-title">
                    <h2 id="gh-connection-title">Connect account</h2>
                    <Badge tone="neutral" size="sm" label="Not connected" />
                  </div>
                  <form className="gh-form" onSubmit={handleConnect}>
                    <PasswordField
                      label="Personal access token"
                      value={token}
                      onChange={setToken}
                      helper="Needs repository, pull request, checks, status, and webhook access."
                      confirm={false}
                      criteria={[]}
                      autoComplete="off"
                      disabled={connecting}
                    />
                    <details className="gh-disclosure">
                      <summary>Required permissions</summary>
                      <ul className="gh-permissions">
                        <li>Repository contents: read/write</li>
                        <li>Pull requests: read</li>
                        <li>Checks and commit statuses: read</li>
                        <li>Webhooks: read/write</li>
                        <li>Metadata: read</li>
                      </ul>
                    </details>
                    {connectError ? (
                      <InlineAlert tone="error" title="Couldn't connect" description={connectError} />
                    ) : null}
                    <div className="gh-form-actions">
                      <Button type="submit" variant="primary" loading={connecting} disabled={connecting || !token.trim()}>
                        Connect
                      </Button>
                    </div>
                  </form>
                </section>
                <p className="muted gh-connect-note">Repositories and automation will appear after connecting.</p>
              </>
            ) : (
              <>
                <div className="gh-hero">
                  <div>
                    <h1>Repositories</h1>
                    <p>Link repositories to sync commits and pull requests.</p>
                  </div>
                </div>

                <section aria-labelledby="gh-repositories-title">
                  <div className="gh-sec-head">
                    <div className="gh-sec-title">
                      <h2 id="gh-repositories-title">Linked repositories</h2>
                      <Badge tone="neutral" size="sm" label={`${linkedRepos.length} linked`} />
                    </div>
                    <div className="gh-toolbar">
                      <div className="gh-action-pair">
                        {linkedRepos.length > 1 ? (
                          <Button
                            variant="secondary"
                            size="sm"
                            loading={syncingAll}
                            disabled={syncingAll || syncingId !== null}
                            onClick={() => {
                              void handleSync();
                            }}
                          >
                            Sync all
                          </Button>
                        ) : null}
                        <Button
                          variant="primary"
                          size="sm"
                          onClick={() => {
                            setLinkError(null);
                            setAddOpen(true);
                          }}
                        >
                          Add repo
                        </Button>
                      </div>
                    </div>
                  </div>

                  {actionError ? (
                    <InlineAlert tone="error" title="Couldn't sync" description={actionError} />
                  ) : null}
                  {notice ? <InlineAlert tone={notice.tone} title={notice.text} /> : null}

                  {linkedRepos.length === 0 ? (
                    <EmptyState
                      variant="compact"
                      title="No repositories linked"
                      description="Add a repository to start syncing commits and pull requests."
                      action={() => {
                        setLinkError(null);
                        setAddOpen(true);
                      }}
                      actionLabel="Add repo"
                    />
                  ) : (
                    <ul className="gh-repo-list">
                      {linkedRepos.map((repo) => {
                        const href = safeExternalUrl(repo.html_url);
                        const outcome = syncOutcomes[repo.id];
                        const error = outcome?.error ?? repo.last_error;
                        return (
                          <li key={repo.id} className="gh-repo-row">
                            <div className="gh-repo-main">
                              <div className="gh-repo-title">
                                <BookOpen size={14} aria-hidden="true" />
                                {href ? (
                                  <a href={href} target="_blank" rel="noreferrer noopener" className="gh-repo-link">
                                    <span className="mono">{repo.full_name}</span>
                                    <ExternalLink size={12} aria-hidden="true" />
                                    <span className="sr-only"> (opens in new tab)</span>
                                  </a>
                                ) : (
                                  <span className="mono">{repo.full_name}</span>
                                )}
                              </div>
                              <div className="gh-meta">
                                <span className="gh-chip">{repo.default_branch}</span>
                                <span className="gh-chip">
                                  {repo.last_synced_at ? `Synced ${formatRelative(repo.last_synced_at)}` : "Never synced"}
                                </span>
                                <Badge
                                  tone={repo.webhook_active ? "success" : "warning"}
                                  variant="subtle"
                                  size="sm"
                                  label={repo.webhook_active ? "Webhook active" : "Webhook missing"}
                                />
                                {!error && outcome ? (
                                  <span className="gh-chip">
                                    {outcome.pull_requests} PRs · {outcome.commits} commits
                                  </span>
                                ) : null}
                                {!repo.webhook_active ? (
                                  <button
                                    type="button"
                                    className="gh-link-btn"
                                    onClick={() => openWebhookForRepo(repo)}
                                  >
                                    Set up webhook
                                  </button>
                                ) : null}
                              </div>
                              {error ? (
                                <p className="gh-repo-error" role="status">
                                  {error}
                                </p>
                              ) : null}
                            </div>
                            <div className="gh-repo-actions">
                              <div className="gh-action-pair">
                                <Button
                                  variant="secondary"
                                  size="sm"
                                  loading={syncingId === repo.id}
                                  disabled={syncingId !== null || syncingAll}
                                  aria-label={`Sync ${repo.full_name}`}
                                  onClick={() => {
                                    void handleSync(repo);
                                  }}
                                >
                                  Sync
                                </Button>
                                <Button
                                  variant="danger"
                                  size="sm"
                                  loading={unlinkingId === repo.id}
                                  disabled={unlinkingId !== null}
                                  aria-label={`Unlink ${repo.full_name}`}
                                  onClick={() => {
                                    setUnlinkError(null);
                                    setUnlinkTarget(repo);
                                  }}
                                >
                                  Unlink
                                </Button>
                              </div>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </section>

                <section className="gh-auto-card" aria-labelledby="gh-automation-title">
                  <div className="gh-sec-title gh-auto-title">
                    <h2 id="gh-automation-title">Automation</h2>
                    <Badge tone="neutral" size="sm" label="On changes" />
                  </div>
                  <form className="gh-form" onSubmit={handleSaveAutomation}>
                    <div className="gh-automation-grid">
                      <InputSelect
                        label="Pull request opened"
                        options={stateOptions}
                        value={automationDraft.on_pr_open_state_id}
                        disabled={savingAutomation}
                        onChange={(value) => updateAutomation({ on_pr_open_state_id: String(value ?? "") })}
                      />
                      <InputSelect
                        label="Pull request merged"
                        options={stateOptions}
                        value={automationDraft.on_pr_merge_state_id}
                        disabled={savingAutomation}
                        onChange={(value) => updateAutomation({ on_pr_merge_state_id: String(value ?? "") })}
                      />
                      <InputSelect
                        label="Pull request closed"
                        options={stateOptions}
                        value={automationDraft.on_pr_close_state_id}
                        disabled={savingAutomation}
                        onChange={(value) => updateAutomation({ on_pr_close_state_id: String(value ?? "") })}
                      />
                    </div>

                    <div className="gh-auto-row">
                      <ToggleSwitch
                        label="Smart commands"
                        helper="Use #start or #close in commits and pull request descriptions."
                        value={automationDraft.smart_commands_enabled}
                        disabled={savingAutomation}
                        onChange={(next) => updateAutomation({ smart_commands_enabled: next })}
                      />
                    </div>

                    <InputText
                      label="Branch template"
                      value={automationDraft.branch_template}
                      disabled={savingAutomation}
                      helper="Tokens: {key} · {slug} · {title}"
                      onChange={(value) => updateAutomation({ branch_template: value })}
                    />

                    {automationError ? (
                      <InlineAlert tone="error" title="Couldn't save changes" description={automationError} />
                    ) : null}

                    <div className="gh-save-row">
                      <span className="gh-saved" role="status" aria-live="polite">
                        {automationSaved && !automationDirty ? "Changes saved" : ""}
                      </span>
                      <div className="gh-action-pair">
                        {automationDirty ? (
                          <Button
                            type="button"
                            variant="secondary"
                            size="sm"
                            disabled={savingAutomation}
                            onClick={handleResetAutomation}
                          >
                            Reset
                          </Button>
                        ) : null}
                        <Button type="submit" size="sm" loading={savingAutomation} disabled={!automationDirty || savingAutomation}>
                          Save changes
                        </Button>
                      </div>
                    </div>
                  </form>
                </section>
              </>
            )}
          </main>
        </div>
      ) : null}

      <Dialog
        open={tokenEditOpen}
        onOpenChange={(open) => {
          if (!open) closeTokenDialog();
        }}
        title="Replace token"
        content={
          <div className="flex w-full min-w-0 flex-col gap-3">
            <PasswordField
              label="New personal access token"
              value={tokenEditValue}
              onChange={setTokenEditValue}
              confirm={false}
              criteria={[]}
              autoComplete="off"
              disabled={tokenSaving}
            />
            {tokenEditError ? (
              <InlineAlert tone="error" title="Couldn't save token" description={tokenEditError} />
            ) : null}
          </div>
        }
        footer={
          <div className="gh-action-pair">
            <Button variant="secondary" size="sm" disabled={tokenSaving} onClick={closeTokenDialog}>
              Cancel
            </Button>
            <Button
              size="sm"
              loading={tokenSaving}
              disabled={tokenSaving || !tokenEditValue.trim()}
              onClick={() => {
                void handleUpdateToken();
              }}
            >
              Save token
            </Button>
          </div>
        }
      />

      <Dialog
        open={addOpen}
        onOpenChange={(open) => {
          if (!open) closeAddDialog();
        }}
        title="Add repository"
        content={
          <div className="flex w-full min-w-0 flex-col gap-3">
            <div className="gh-field-action-row">
              <div className="gh-grow">
                <InputText
                  label="Search repositories"
                  placeholder="Owner or name"
                  value={search}
                  disabled={linkBusy}
                  onChange={setSearch}
                />
              </div>
              <IconButton
                label="Refresh repositories"
                style="outline"
                size="sm"
                loading={availableLoading}
                disabled={availableLoading}
                onActivate={() => setSearchNonce((value) => value + 1)}
              >
                <RefreshCw size={14} aria-hidden="true" />
              </IconButton>
            </div>
            {availableError ? (
              <InlineAlert tone="error" title="Couldn't load repositories" description={availableError} />
            ) : null}
            {availableLoading && !available ? (
              <p className="muted" role="status">
                Loading repositories…
              </p>
            ) : available && available.length === 0 ? (
              <p className="muted gh-empty">
                {search.trim() ? `No repositories match “${search.trim()}”.` : "No repositories found."}
              </p>
            ) : available ? (
              <fieldset className="gh-available-list">
                <legend className="sr-only">Repositories</legend>
                {available.map((repo) => {
                  const key = repoOptionKey(repo);
                  const disabled = repo.already_linked || linkBusy;
                  return (
                    <label
                      key={key}
                      className={`gh-repo-option${disabled ? " is-disabled" : ""}${selectedRepoKey === key ? " is-selected" : ""}`}
                    >
                      <input
                        type="radio"
                        name="gh-available-repo"
                        value={key}
                        checked={selectedRepoKey === key}
                        disabled={disabled}
                        onChange={() => setSelectedRepoKey(key)}
                      />
                      <span className="gh-repo-option-main">
                        <span className="gh-repo-option-title">
                          <span className="mono">{repo.full_name}</span>
                          {repo.private ? (
                            <Badge tone="neutral" variant="outlined" size="sm" label="Private" />
                          ) : null}
                          {repo.already_linked ? (
                            <Badge tone="success" variant="subtle" size="sm" label="Linked" />
                          ) : null}
                        </span>
                        {repo.description ? (
                          <span className="muted gh-repo-description">{repo.description}</span>
                        ) : null}
                        <span className="muted gh-repo-meta">
                          <span className="mono">{repo.default_branch}</span>
                        </span>
                      </span>
                    </label>
                  );
                })}
              </fieldset>
            ) : null}
            {linkError ? <InlineAlert tone="error" title="Couldn't link repository" description={linkError} /> : null}
          </div>
        }
        footer={
          <div className="gh-action-pair">
            <Button variant="secondary" size="sm" disabled={linkBusy} onClick={closeAddDialog}>
              Cancel
            </Button>
            <Button
              size="sm"
              loading={linkBusy}
              disabled={linkBusy || !selectedRepo}
              onClick={() => {
                void handleLinkRepo();
              }}
            >
              Link repository
            </Button>
          </div>
        }
      />

      <Dialog
        open={webhookSetup !== null}
        onOpenChange={(open) => {
          if (!open) {
            setWebhookSetup(null);
            setCopiedKey(null);
            setCopyError(false);
          }
        }}
        title={webhookSetup ? `Set up webhook for ${webhookSetup.repoName}` : "Set up webhook"}
        content={
          webhookSetup ? (
            <div className="flex w-full min-w-0 flex-col gap-3">
              <p className="gh-intro">
                Automatic setup failed. In GitHub, open the repository, then Settings → Webhooks → Add webhook.
              </p>
              <div className="gh-code-field">
                <span className="gh-code-label">Payload URL</span>
                <div className="gh-field-action-row">
                  <code className="mono gh-code-value gh-grow">{webhookSetup.endpoint}</code>
                  <Button
                    variant="secondary"
                    size="sm"
                    aria-label="Copy payload URL"
                    onClick={() => {
                      void copyValue("endpoint", webhookSetup.endpoint);
                    }}
                  >
                    {copiedKey === "endpoint" ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
                    {copiedKey === "endpoint" ? "Copied" : "Copy"}
                  </Button>
                </div>
              </div>
              <div className="gh-code-field">
                <span className="gh-code-label">Secret</span>
                <div className="gh-field-action-row">
                  <code className="mono gh-code-value gh-grow">{webhookSetup.secret}</code>
                  <Button
                    variant="secondary"
                    size="sm"
                    aria-label="Copy secret"
                    onClick={() => {
                      void copyValue("secret", webhookSetup.secret);
                    }}
                  >
                    {copiedKey === "secret" ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
                    {copiedKey === "secret" ? "Copied" : "Copy"}
                  </Button>
                </div>
              </div>
              <div>
                <span className="gh-code-label">Events</span>
                <div className="flex flex-wrap gap-1">
                  {webhookSetup.events.map((event) => (
                    <Badge key={event} tone="neutral" variant="outlined" size="sm" label={event} />
                  ))}
                </div>
              </div>
              <p className="gh-hint">Content type: application/json. SSL verification: on.</p>
              {copyError ? (
                <InlineAlert tone="error" title="Couldn't copy" description="Select the value and copy it manually." />
              ) : null}
              <span className="sr-only" role="status" aria-live="polite">
                {copiedKey ? "Copied" : ""}
              </span>
            </div>
          ) : null
        }
        footer={
          <div className="gh-action-pair">
            <Button
              size="sm"
              onClick={() => {
                setWebhookSetup(null);
                setCopiedKey(null);
                setCopyError(false);
              }}
            >
              Done
            </Button>
          </div>
        }
      />

      <ConfirmDialog
        open={disconnectOpen}
        variant="delete"
        title="Disconnect GitHub?"
        description="Repositories will be unlinked and syncing will stop. Automation settings will be reset."
        confirmLabel="Disconnect"
        cancelLabel="Cancel"
        loading={disconnecting}
        error={disconnectError}
        onOpenChange={(open) => {
          if (!open && !disconnecting) {
            setDisconnectOpen(false);
            setDisconnectError(null);
          }
        }}
        onCancel={() => {
          setDisconnectOpen(false);
          setDisconnectError(null);
        }}
        onConfirm={() => {
          void handleDisconnect();
        }}
      />

      <ConfirmDialog
        open={unlinkTarget !== null}
        variant="delete"
        title={unlinkTarget ? `Unlink ${unlinkTarget.full_name}?` : "Unlink repository?"}
        description="Syncing will stop for this repository. Existing work items are kept."
        confirmLabel="Unlink"
        cancelLabel="Cancel"
        loading={unlinkingId !== null}
        error={unlinkError}
        onOpenChange={(open) => {
          if (!open && unlinkingId === null) {
            setUnlinkTarget(null);
            setUnlinkError(null);
          }
        }}
        onCancel={() => {
          setUnlinkTarget(null);
          setUnlinkError(null);
        }}
        onConfirm={() => {
          if (unlinkTarget) void handleUnlinkRepo(unlinkTarget);
        }}
      />
    </section>
  );
}
