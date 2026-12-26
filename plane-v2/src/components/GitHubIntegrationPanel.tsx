import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { Check, Copy, ExternalLink, GitPullRequest, RefreshCw, Trash2 } from "lucide-react";
import { Badge } from "@ds/badge/Badge";
import { Button } from "@ds/button/Button";
import { InlineAlert } from "@ds/inline-alert/InlineAlert";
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
  type GitHubLinkRepositoryResponse,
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

interface PanelNotice {
  tone: "success" | "warning" | "error";
  title?: string;
  text: string;
}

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
  const [disconnecting, setDisconnecting] = useState(false);

  const [notice, setNotice] = useState<PanelNotice | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [syncingId, setSyncingId] = useState<string | null>(null);
  const [syncingAll, setSyncingAll] = useState(false);
  const [unlinkingId, setUnlinkingId] = useState<string | null>(null);
  const [syncResults, setSyncResults] = useState<GitHubSyncRepositoryResult[] | null>(null);

  const [addOpen, setAddOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [searchNonce, setSearchNonce] = useState(0);
  const [available, setAvailable] = useState<GitHubAvailableRepository[] | null>(null);
  const [availableLoading, setAvailableLoading] = useState(false);
  const [availableError, setAvailableError] = useState<string | null>(null);
  const [selectedRepoKey, setSelectedRepoKey] = useState<string | null>(null);
  const [linkBusy, setLinkBusy] = useState(false);
  const [linkError, setLinkError] = useState<string | null>(null);
  const [linkResult, setLinkResult] = useState<GitHubLinkRepositoryResponse | null>(null);
  const availableSeq = useRef(0);

  const [automationDraft, setAutomationDraft] = useState<AutomationDraft>(() => toAutomationDraft(null));
  const [savingAutomation, setSavingAutomation] = useState(false);
  const [automationError, setAutomationError] = useState<string | null>(null);
  const [automationSaved, setAutomationSaved] = useState(false);
  const automationServerRef = useRef("");

  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const copyTimer = useRef<number | null>(null);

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
        const message = err instanceof Error ? err.message : "Could not load GitHub integration.";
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
    setNotice(null);
    setActionError(null);
    setSyncResults(null);
    setAddOpen(false);
    setSearch("");
    setAvailable(null);
    setAvailableError(null);
    setSelectedRepoKey(null);
    setLinkError(null);
    setLinkResult(null);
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
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      if (copyTimer.current) window.clearTimeout(copyTimer.current);
      copyTimer.current = window.setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      setActionError("Could not copy to clipboard.");
    }
  };

  const handleConnect = async (event: FormEvent) => {
    event.preventDefault();
    const value = token.trim();
    if (!value) {
      setConnectError("Enter a GitHub personal access token.");
      return;
    }
    setConnecting(true);
    setConnectError(null);
    try {
      const next = await connectGitHub(workspaceSlug, projectId, value);
      setStatus(next);
      automationServerRef.current = "";
      setToken("");
      setNotice({ tone: "success", text: "GitHub connected." });
    } catch (err) {
      setConnectError(err instanceof Error ? err.message : "Could not connect GitHub.");
    } finally {
      setConnecting(false);
    }
  };

  const handleUpdateToken = async (event: FormEvent) => {
    event.preventDefault();
    const value = tokenEditValue.trim();
    if (!value) {
      setTokenEditError("Enter a GitHub personal access token.");
      return;
    }
    setTokenSaving(true);
    setTokenEditError(null);
    try {
      const next = await connectGitHub(workspaceSlug, projectId, value);
      setStatus(next);
      setTokenEditOpen(false);
      setTokenEditValue("");
      setNotice({ tone: "success", text: "GitHub token updated." });
    } catch (err) {
      setTokenEditError(err instanceof Error ? err.message : "Could not update token.");
    } finally {
      setTokenSaving(false);
    }
  };

  const handleDisconnect = async () => {
    const confirmed = window.confirm(
      "Disconnect GitHub from this project?\n\nThis removes the stored token, unlinks the project's repositories, and stops syncing pull requests, commits and branches. Existing links on work items stay as recorded.",
    );
    if (!confirmed) return;
    setDisconnecting(true);
    setActionError(null);
    setNotice(null);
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
      setTokenEditOpen(false);
      setSyncResults(null);
      setLinkResult(null);
      setNotice({ tone: "success", text: "GitHub disconnected from this project." });
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Could not disconnect GitHub.");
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
      setSyncResults(rows);
      const failed = rows.filter((row) => row.error);
      if (failed.length) {
        setNotice({
          tone: "warning",
          title: "Sync completed with errors",
          text: failed.map((row) => `${row.full_name}: ${row.error}`).join(" "),
        });
      } else {
        setNotice({
          tone: "success",
          text: repo ? `Synced ${repo.full_name}.` : "Synced all linked repositories.",
        });
      }
      await load(true);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Could not sync repositories.");
    } finally {
      if (repo) setSyncingId(null);
      else setSyncingAll(false);
    }
  };

  const handleUnlinkRepo = async (repo: GitHubRepositoryLink) => {
    const confirmed = window.confirm(
      `Unlink ${repo.full_name}?\n\nSync for this repository stops. Work item links to its pull requests, commits and branches stay as recorded.`,
    );
    if (!confirmed) return;
    setUnlinkingId(repo.id);
    setActionError(null);
    setNotice(null);
    try {
      await unlinkGitHubRepository(workspaceSlug, projectId, repo.id);
      setStatus((prev) =>
        prev ? { ...prev, repositories: prev.repositories.filter((entry) => entry.id !== repo.id) } : prev,
      );
      setSyncResults((prev) => (prev ? prev.filter((row) => row.id !== repo.id) : prev));
      setNotice({ tone: "success", text: `${repo.full_name} unlinked.` });
      await load(true);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Could not unlink repository.");
    } finally {
      setUnlinkingId(null);
    }
  };

  const selectedRepo =
    available?.find((repo) => repoOptionKey(repo) === selectedRepoKey) ?? null;

  const handleLinkRepo = async (event: FormEvent) => {
    event.preventDefault();
    if (!selectedRepo) {
      setLinkError("Select a repository to link.");
      return;
    }
    setLinkBusy(true);
    setLinkError(null);
    setLinkResult(null);
    setNotice(null);
    setActionError(null);
    try {
      const result = await linkGitHubRepository(workspaceSlug, projectId, {
        repo_id: selectedRepo.repo_id,
        owner: selectedRepo.owner,
        name: selectedRepo.name,
      });
      setLinkResult(result);
      setSelectedRepoKey(null);
      setAddOpen(false);
      setAvailable(null);
      if (!result.webhook_error && !result.manual_webhook) {
        setNotice({ tone: "success", text: `${selectedRepo.full_name} linked. Webhook configured.` });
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
      setAutomationError(err instanceof Error ? err.message : "Could not save automation settings.");
    } finally {
      setSavingAutomation(false);
    }
  };

  const stateSelect = (
    id: string,
    label: string,
    value: string,
    onChange: (next: string) => void,
    states: GitHubIntegrationStatus["available_states"],
  ) => (
    <div className="form-field">
      <label htmlFor={id}>{label}</label>
      <select
        id={id}
        className="state-select gh-select-full"
        value={value}
        onChange={(event) => onChange(event.target.value)}
      >
        <option value="">No automatic change</option>
        {states.map((state) => (
          <option key={state.id} value={state.id}>
            {state.name}
          </option>
        ))}
      </select>
    </div>
  );

  const manualWebhook = linkResult?.manual_webhook ?? null;
  const needsManualWebhook = Boolean(linkResult && (linkResult.webhook_error || manualWebhook));
  const linkedRepos = status?.repositories ?? [];
  const availableStates = status?.available_states ?? [];

  return (
    <section className="card stack gh-panel" aria-labelledby="gh-panel-title">
      <div className="section-row gh-panel-head">
        <div>
          <h2 className="card-title" id="gh-panel-title">
            <GitPullRequest size={16} aria-hidden="true" /> GitHub
          </h2>
          <p className="card-sub">Connect GitHub to link commits and pull requests to work items in this project.</p>
        </div>
        {canManage && status?.connected ? (
          <Button
            variant="secondary"
            size="sm"
            disabled={refreshing}
            onClick={() => {
              void load(true);
            }}
          >
            <RefreshCw size={14} aria-hidden="true" /> {refreshing ? "Refreshing…" : "Refresh"}
          </Button>
        ) : null}
      </div>

      {!canManage ? (
        <InlineAlert
          tone="info"
          title="Admin access required"
          description="Only project admins can connect GitHub or change integration settings. Ask a project admin to manage this integration."
        />
      ) : loading && !status ? (
        <p className="muted gh-loading" role="status" aria-busy="true">
          Loading GitHub integration…
        </p>
      ) : loadError && !status ? (
        <div className="stack" style={{ gap: 10 }}>
          <InlineAlert tone="error" title="Could not load GitHub integration" description={loadError} />
          <div>
            <Button
              variant="secondary"
              onClick={() => {
                void load();
              }}
            >
              <RefreshCw size={14} aria-hidden="true" /> Retry
            </Button>
          </div>
        </div>
      ) : status ? (
        <>
          {notice ? <InlineAlert tone={notice.tone} title={notice.title} description={notice.text} /> : null}
          {actionError ? <InlineAlert tone="error" title="GitHub action failed" description={actionError} /> : null}
          {status.last_error ? (
            <InlineAlert tone="warning" title="GitHub reported an error" description={status.last_error} />
          ) : null}

          {!status.connected ? (
            <div className="gh-disconnected stack">
              <p className="gh-intro">
                Connect a GitHub account to auto-link commits and pull requests to work items in this project.
              </p>
              <form className="stack gh-form" onSubmit={handleConnect}>
                <div className="form-field">
                  <label htmlFor="gh-token-input">GitHub personal access token</label>
                  <input
                    id="gh-token-input"
                    className="field-input"
                    type="password"
                    autoComplete="off"
                    spellCheck={false}
                    placeholder="ghp_…"
                    value={token}
                    disabled={connecting}
                    aria-describedby="gh-token-help"
                    aria-invalid={connectError ? true : undefined}
                    onChange={(event) => setToken(event.target.value)}
                  />
                </div>
                <div className="gh-help" id="gh-token-help">
                  <p className="gh-help-title">Required token permissions</p>
                  <ul className="gh-permissions">
                    <li>
                      <strong>Contents:</strong> read/write (branch creation)
                    </li>
                    <li>
                      <strong>Pull requests:</strong> read
                    </li>
                    <li>
                      <strong>Checks</strong> and <strong>Commit statuses:</strong> read
                    </li>
                    <li>
                      <strong>Webhooks:</strong> read/write
                    </li>
                    <li>
                      <strong>Metadata:</strong> read
                    </li>
                  </ul>
                </div>
                {connectError ? (
                  <InlineAlert tone="error" title="Could not connect GitHub" description={connectError} />
                ) : null}
                <div className="row">
                  <Button type="submit" loading={connecting} disabled={connecting || !token.trim()}>
                    Connect GitHub
                  </Button>
                </div>
              </form>
            </div>
          ) : (
            <>
              <div className="gh-account-row">
                <span className="gh-avatar" aria-hidden="true">
                  {initialsOf(status.account?.name || status.account?.login || "GitHub")}
                </span>
                <div className="gh-account-main">
                  <strong>{status.account?.login ?? "GitHub account"}</strong>
                  {status.account?.name ? <span className="muted">{status.account.name}</span> : null}
                  {status.token_masked ? (
                    <span className="muted">
                      Token <code className="mono gh-token-mask">{status.token_masked}</code>
                    </span>
                  ) : null}
                </div>
                <div className="gh-account-actions">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      setTokenEditOpen((open) => !open);
                      setTokenEditError(null);
                    }}
                  >
                    {tokenEditOpen ? "Close" : "Update token"}
                  </Button>
                  <Button
                    variant="danger"
                    size="sm"
                    loading={disconnecting}
                    disabled={disconnecting}
                    onClick={() => {
                      void handleDisconnect();
                    }}
                  >
                    Disconnect
                  </Button>
                </div>
              </div>

              {tokenEditOpen ? (
                <form className="stack gh-inline-form" onSubmit={handleUpdateToken}>
                  <div className="form-field">
                    <label htmlFor="gh-token-update">New GitHub personal access token</label>
                    <input
                      id="gh-token-update"
                      className="field-input"
                      type="password"
                      autoComplete="off"
                      spellCheck={false}
                      placeholder="ghp_…"
                      value={tokenEditValue}
                      disabled={tokenSaving}
                      aria-invalid={tokenEditError ? true : undefined}
                      onChange={(event) => setTokenEditValue(event.target.value)}
                    />
                  </div>
                  {tokenEditError ? (
                    <InlineAlert tone="error" title="Could not update token" description={tokenEditError} />
                  ) : null}
                  <div className="row">
                    <Button type="submit" loading={tokenSaving} disabled={tokenSaving || !tokenEditValue.trim()}>
                      Save token
                    </Button>
                    <Button
                      variant="secondary"
                      disabled={tokenSaving}
                      onClick={() => {
                        setTokenEditOpen(false);
                        setTokenEditValue("");
                        setTokenEditError(null);
                      }}
                    >
                      Cancel
                    </Button>
                  </div>
                </form>
              ) : null}

              <div className="gh-section stack">
                <div className="section-row">
                  <div>
                    <h3 className="gh-section-title">Repositories</h3>
                    <p className="card-sub">Repositories whose commits, branches and pull requests sync to this project.</p>
                  </div>
                  <div className="row gh-repo-actions">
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
                        <RefreshCw size={14} aria-hidden="true" /> {syncingAll ? "Syncing…" : "Sync all"}
                      </Button>
                    ) : null}
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => {
                        setAddOpen((open) => !open);
                        setLinkError(null);
                        setSearch("");
                      }}
                    >
                      {addOpen ? "Close" : "Add repository"}
                    </Button>
                  </div>
                </div>

                {needsManualWebhook && linkResult ? (
                  <div className="gh-manual-webhook stack">
                    <InlineAlert
                      tone="warning"
                      title="Webhook needs manual setup"
                      description={
                        linkResult.webhook_error ||
                        `Automatic webhook creation for ${linkResult.repository?.full_name ?? "this repository"} failed. Add the webhook in GitHub to receive pull request and commit updates.`
                      }
                      dismissible
                      onDismiss={() => setLinkResult(null)}
                    />
                    {manualWebhook ? (
                      <div className="stack gh-webhook-details">
                        <p className="gh-help">
                          In <strong>{linkResult.repository?.full_name}</strong>, open Settings → Webhooks → Add
                          webhook and use these values:
                        </p>
                        <div className="gh-code-field">
                          <span className="gh-code-label">Payload URL</span>
                          <code className="mono gh-code-value">{manualWebhook.endpoint}</code>
                          <Button
                            variant="secondary"
                            size="sm"
                            aria-label="Copy webhook URL"
                            onClick={() => {
                              void copyValue("endpoint", manualWebhook.endpoint);
                            }}
                          >
                            {copiedKey === "endpoint" ? (
                              <Check size={14} aria-hidden="true" />
                            ) : (
                              <Copy size={14} aria-hidden="true" />
                            )}
                            {copiedKey === "endpoint" ? "Copied" : "Copy"}
                          </Button>
                        </div>
                        <div className="gh-code-field">
                          <span className="gh-code-label">Secret</span>
                          <code className="mono gh-code-value">{manualWebhook.secret}</code>
                          <Button
                            variant="secondary"
                            size="sm"
                            aria-label="Copy webhook secret"
                            onClick={() => {
                              void copyValue("secret", manualWebhook.secret);
                            }}
                          >
                            {copiedKey === "secret" ? (
                              <Check size={14} aria-hidden="true" />
                            ) : (
                              <Copy size={14} aria-hidden="true" />
                            )}
                            {copiedKey === "secret" ? "Copied" : "Copy"}
                          </Button>
                        </div>
                        <div>
                          <span className="gh-code-label">Events</span>
                          <div className="row gh-events">
                            {(manualWebhook.events ?? []).map((event) => (
                              <Badge key={event} tone="neutral" variant="outlined" size="sm" label={event} />
                            ))}
                          </div>
                        </div>
                        <p className="gh-help">Set Content type to application/json and keep SSL verification enabled.</p>
                      </div>
                    ) : null}
                  </div>
                ) : null}

                {addOpen ? (
                  <form className="stack gh-add-repo" onSubmit={handleLinkRepo}>
                    <div className="gh-search-row">
                      <div className="form-field gh-search-field">
                        <label htmlFor="gh-repo-search">Search repositories</label>
                        <input
                          id="gh-repo-search"
                          className="field-input"
                          type="search"
                          placeholder="Search by repo or owner…"
                          value={search}
                          onChange={(event) => setSearch(event.target.value)}
                        />
                      </div>
                      <Button
                        variant="secondary"
                        size="sm"
                        loading={availableLoading}
                        disabled={availableLoading}
                        aria-label="Refresh repository list"
                        onClick={() => setSearchNonce((value) => value + 1)}
                      >
                        <RefreshCw size={14} aria-hidden="true" /> Refresh
                      </Button>
                    </div>
                    {availableError ? (
                      <InlineAlert tone="error" title="Could not load repositories" description={availableError} />
                    ) : null}
                    {availableLoading && !available ? (
                      <p className="muted" role="status">
                        Loading repositories…
                      </p>
                    ) : available && available.length === 0 ? (
                      <p className="muted gh-available-empty">
                        {search.trim() ? `No repositories match “${search.trim()}”.` : "No repositories available on this GitHub account."}
                      </p>
                    ) : available ? (
                      <fieldset className="gh-available-list">
                        <legend className="gh-code-label">Available repositories</legend>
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
                                    <Badge tone="success" variant="subtle" size="sm" label="Already linked" />
                                  ) : null}
                                </span>
                                {repo.description ? (
                                  <span className="muted gh-repo-description">{repo.description}</span>
                                ) : null}
                                <span className="muted gh-repo-meta">
                                  Default branch <span className="mono">{repo.default_branch}</span>
                                </span>
                              </span>
                            </label>
                          );
                        })}
                      </fieldset>
                    ) : null}
                    {linkError ? (
                      <InlineAlert tone="error" title="Could not link repository" description={linkError} />
                    ) : null}
                    <div className="row">
                      <Button type="submit" loading={linkBusy} disabled={linkBusy || !selectedRepo}>
                        Link repository
                      </Button>
                      <Button
                        variant="secondary"
                        disabled={linkBusy}
                        onClick={() => {
                          setAddOpen(false);
                          setLinkError(null);
                          setSelectedRepoKey(null);
                        }}
                      >
                        Cancel
                      </Button>
                    </div>
                  </form>
                ) : null}

                {linkedRepos.length === 0 ? (
                  <p className="muted gh-empty">No repositories linked yet. Add a repository to start syncing GitHub activity.</p>
                ) : (
                  <ul className="gh-repo-list">
                    {linkedRepos.map((repo) => {
                      const href = safeExternalUrl(repo.html_url);
                      return (
                        <li key={repo.id} className="gh-repo-row">
                          <div className="gh-repo-main">
                            <div className="gh-repo-title">
                              {href ? (
                                <a href={href} target="_blank" rel="noreferrer noopener" className="gh-repo-link">
                                  <span className="mono">{repo.full_name}</span>
                                  <ExternalLink size={12} aria-hidden="true" />
                                </a>
                              ) : (
                                <span className="mono">{repo.full_name}</span>
                              )}
                              {repo.webhook_active ? (
                                <Badge tone="success" variant="subtle" size="sm" label="Webhook active" />
                              ) : (
                                <Badge tone="warning" variant="subtle" size="sm" label="Webhook not configured" />
                              )}
                            </div>
                            <div className="gh-repo-meta">
                              <span>
                                Default branch <span className="mono">{repo.default_branch}</span>
                              </span>
                              <span>
                                {repo.last_synced_at
                                  ? `Synced ${formatRelative(repo.last_synced_at)}`
                                  : "Never synced"}
                              </span>
                            </div>
                            {repo.last_error ? (
                              <p className="gh-repo-error" role="status">
                                {repo.last_error}
                              </p>
                            ) : null}
                          </div>
                          <div className="gh-repo-actions">
                            <Button
                              variant="secondary"
                              size="sm"
                              loading={syncingId === repo.id}
                              disabled={syncingId !== null || syncingAll}
                              onClick={() => {
                                void handleSync(repo);
                              }}
                            >
                              <RefreshCw size={14} aria-hidden="true" />
                              {syncingId === repo.id ? "Syncing…" : "Sync now"}
                            </Button>
                            <Button
                              variant="danger"
                              size="sm"
                              loading={unlinkingId === repo.id}
                              disabled={unlinkingId !== null}
                              aria-label={`Unlink ${repo.full_name}`}
                              onClick={() => {
                                void handleUnlinkRepo(repo);
                              }}
                            >
                              <Trash2 size={14} aria-hidden="true" /> Unlink
                            </Button>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}

                {syncResults && syncResults.length > 0 ? (
                  <ul className="gh-sync-results" aria-label="Last sync results">
                    {syncResults.map((row) => (
                      <li key={row.id} className="gh-sync-row">
                        <span className="mono">{row.full_name}</span>
                        {row.error ? (
                          <span className="gh-repo-error">{row.error}</span>
                        ) : (
                          <span className="muted">
                            {row.pull_requests} PRs · {row.commits} commits · {row.branches} branches ·{" "}
                            {row.checks} checks
                          </span>
                        )}
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>

              <div className="gh-section stack">
                <div>
                  <h3 className="gh-section-title">Automation</h3>
                  <p className="card-sub">Move linked work items automatically as pull requests change state.</p>
                </div>
                <form className="stack gh-form" onSubmit={handleSaveAutomation}>
                  <div className="gh-automation-grid">
                    {stateSelect(
                      "gh-pr-open-state",
                      "When a pull request opens",
                      automationDraft.on_pr_open_state_id,
                      (next) => updateAutomation({ on_pr_open_state_id: next }),
                      availableStates,
                    )}
                    {stateSelect(
                      "gh-pr-merge-state",
                      "When a pull request is merged",
                      automationDraft.on_pr_merge_state_id,
                      (next) => updateAutomation({ on_pr_merge_state_id: next }),
                      availableStates,
                    )}
                    {stateSelect(
                      "gh-pr-close-state",
                      "When a pull request closes without merging",
                      automationDraft.on_pr_close_state_id,
                      (next) => updateAutomation({ on_pr_close_state_id: next }),
                      availableStates,
                    )}
                  </div>

                  <label className="gh-checkbox-row" htmlFor="gh-smart-commands">
                    <input
                      id="gh-smart-commands"
                      type="checkbox"
                      checked={automationDraft.smart_commands_enabled}
                      onChange={(event) => updateAutomation({ smart_commands_enabled: event.target.checked })}
                    />
                    <span>
                      <strong>Smart commit commands</strong>
                      <span className="gh-hint">
                        Include <code className="mono">#start</code> or <code className="mono">#close</code> in a
                        commit or pull request text to move the linked work item.
                      </span>
                    </span>
                  </label>

                  <div className="form-field">
                    <label htmlFor="gh-branch-template">Branch name template</label>
                    <input
                      id="gh-branch-template"
                      className="field-input mono"
                      type="text"
                      placeholder="{key}-{slug}"
                      value={automationDraft.branch_template}
                      aria-describedby="gh-branch-template-hint"
                      onChange={(event) => updateAutomation({ branch_template: event.target.value })}
                    />
                    <span className="gh-hint" id="gh-branch-template-hint">
                      Tokens: <code className="mono">{"{key}"}</code>, <code className="mono">{"{slug}"}</code>,{" "}
                      <code className="mono">{"{title}"}</code>. Default <code className="mono">{"{key}-{slug}"}</code>.
                    </span>
                  </div>

                  {automationError ? (
                    <InlineAlert tone="error" title="Could not save automation" description={automationError} />
                  ) : null}
                  {automationSaved ? (
                    <p className="gh-saved" role="status">
                      <Check size={14} aria-hidden="true" /> Automation settings saved.
                    </p>
                  ) : null}
                  <div className="row">
                    <Button type="submit" loading={savingAutomation} disabled={savingAutomation}>
                      Save automation
                    </Button>
                  </div>
                </form>
              </div>
            </>
          )}
        </>
      ) : null}
    </section>
  );
}
