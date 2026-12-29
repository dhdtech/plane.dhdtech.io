import { apiDelete, apiGet, apiPatch, apiPost } from './client';

export interface GitHubAccount {
  login: string;
  name: string | null;
  avatar_url: string | null;
}

export interface GitHubAutomation {
  on_pr_open_state_id: string | null;
  on_pr_merge_state_id: string | null;
  on_pr_close_state_id: string | null;
  smart_commands_enabled: boolean;
  branch_template: string;
}

export interface GitHubRepositoryLink {
  id: string;
  repo_id: string | number;
  owner: string;
  name: string;
  full_name: string;
  html_url: string;
  default_branch: string;
  webhook_id: string | number | null;
  webhook_active: boolean;
  webhook_url: string | null;
  last_synced_at: string | null;
  last_error: string | null;
  is_active: boolean;
}

export interface GitHubAvailableState {
  id: string;
  name: string;
  group: string;
  color: string;
}

export interface GitHubIntegrationStatus {
  connected: boolean;
  account: GitHubAccount | null;
  token_masked: string | null;
  repositories: GitHubRepositoryLink[];
  automation: GitHubAutomation;
  available_states: GitHubAvailableState[];
  webhook_endpoint: string | null;
  webhook_secret: string | null;
  last_error: string;
}

export interface GitHubAvailableRepository {
  repo_id: string | number;
  owner: string;
  name: string;
  full_name: string;
  html_url: string;
  default_branch: string;
  private: boolean;
  description: string | null;
  already_linked: boolean;
}

export interface GitHubManualWebhook {
  endpoint: string;
  secret: string;
  events: string[];
}

export interface GitHubLinkRepositoryResponse {
  repository: GitHubRepositoryLink;
  webhook_error: string | null;
  manual_webhook?: GitHubManualWebhook;
}

export interface GitHubSyncRepositoryResult {
  id: string;
  full_name: string;
  pull_requests: number;
  commits: number;
  branches: number;
  checks: number;
  error: string | null;
}

export interface GitHubSyncResult {
  repositories: GitHubSyncRepositoryResult[];
}

export interface GitHubRepositoryRef {
  id: string;
  full_name: string;
  html_url: string;
}

export interface GitHubCheckRun {
  id: string;
  name: string;
  status: string;
  conclusion: string | null;
  html_url: string | null;
}

export interface GitHubDeploymentRef {
  id: string;
  environment: string;
  state: string;
  description: string | null;
  html_url: string | null;
}

export interface GitHubPullRequest {
  id: string;
  number: number;
  title: string;
  state: string;
  is_draft: boolean;
  merged: boolean;
  html_url: string;
  author_login: string | null;
  author_avatar_url: string | null;
  head_ref: string | null;
  base_ref: string | null;
  repository: GitHubRepositoryRef;
  commits_count: number;
  additions: number;
  deletions: number;
  changed_files: number;
  review_decision: string | null;
  checks_status: string | null;
  checks: GitHubCheckRun[];
  deployments: GitHubDeploymentRef[];
  github_created_at: string | null;
  github_updated_at: string | null;
  merged_at: string | null;
  closed_at: string | null;
}

export interface GitHubCommit {
  id: string;
  sha: string;
  short_sha: string;
  message: string;
  author_name: string | null;
  author_email: string | null;
  author_login: string | null;
  author_avatar_url: string | null;
  html_url: string;
  branch: string | null;
  committed_at: string | null;
  repository: GitHubRepositoryRef;
}

export interface GitHubBranch {
  id: string;
  name: string;
  html_url: string;
  head_sha: string | null;
  is_default: boolean;
  repository: GitHubRepositoryRef;
}

export interface GitHubDeployment {
  id: string;
  environment: string;
  state: string;
  description: string | null;
  html_url: string | null;
  sha: string | null;
  ref: string | null;
  repository: GitHubRepositoryRef;
}

export interface GitHubIssueDevelopmentSummary {
  pull_requests: number;
  open_pull_requests: number;
  merged_pull_requests: number;
  checks_status: string | null;
  commits: number;
  branches: number;
  deployments: number;
}

export interface GitHubIssueDevelopment {
  integration_connected: boolean;
  pull_requests: GitHubPullRequest[];
  commits: GitHubCommit[];
  branches: GitHubBranch[];
  deployments: GitHubDeployment[];
  summary: GitHubIssueDevelopmentSummary;
}

function projectBase(slug: string, projectId: string): string {
  return `/api/workspaces/${encodeURIComponent(slug)}/projects/${encodeURIComponent(projectId)}/github/`;
}

function issueBase(slug: string, projectId: string, issueId: string): string {
  return `/api/workspaces/${encodeURIComponent(slug)}/projects/${encodeURIComponent(projectId)}/issues/${encodeURIComponent(issueId)}/github/`;
}

export function getGitHubIntegration(slug: string, projectId: string): Promise<GitHubIntegrationStatus> {
  return apiGet<GitHubIntegrationStatus>(projectBase(slug, projectId));
}

export function connectGitHub(slug: string, projectId: string, token: string): Promise<GitHubIntegrationStatus> {
  return apiPost<GitHubIntegrationStatus>(`${projectBase(slug, projectId)}connect/`, { token });
}

export function disconnectGitHub(slug: string, projectId: string): Promise<void> {
  return apiDelete<void>(projectBase(slug, projectId));
}

export function getAvailableGitHubRepos(
  slug: string,
  projectId: string,
  query = '',
): Promise<{ repositories: GitHubAvailableRepository[] }> {
  return apiGet<{ repositories: GitHubAvailableRepository[] }>(
    `${projectBase(slug, projectId)}repositories/?q=${encodeURIComponent(query)}`,
  );
}

export function linkGitHubRepository(
  slug: string,
  projectId: string,
  body: { repo_id: string | number; owner: string; name: string },
): Promise<GitHubLinkRepositoryResponse> {
  return apiPost<GitHubLinkRepositoryResponse>(`${projectBase(slug, projectId)}repositories/`, body);
}

export function unlinkGitHubRepository(slug: string, projectId: string, linkId: string): Promise<void> {
  return apiDelete<void>(`${projectBase(slug, projectId)}repositories/${encodeURIComponent(linkId)}/`);
}

export function updateGitHubAutomation(
  slug: string,
  projectId: string,
  automation: Partial<GitHubAutomation>,
): Promise<GitHubIntegrationStatus> {
  return apiPatch<GitHubIntegrationStatus>(projectBase(slug, projectId), { automation });
}

export function syncGitHub(slug: string, projectId: string, repositoryId?: string): Promise<GitHubSyncResult> {
  return apiPost<GitHubSyncResult>(
    `${projectBase(slug, projectId)}sync/`,
    repositoryId ? { repository_id: repositoryId } : {},
  );
}

export function getIssueGitHub(slug: string, projectId: string, issueId: string): Promise<GitHubIssueDevelopment> {
  return apiGet<GitHubIssueDevelopment>(issueBase(slug, projectId, issueId));
}

export function linkIssuePullRequest(
  slug: string,
  projectId: string,
  issueId: string,
  url: string,
): Promise<GitHubPullRequest> {
  return apiPost<GitHubPullRequest>(`${issueBase(slug, projectId, issueId)}links/`, { url });
}

export type GitHubLinkKind = 'pull_request' | 'commit' | 'branch' | 'deployment';

export function unlinkIssueGitHub(
  slug: string,
  projectId: string,
  issueId: string,
  kind: GitHubLinkKind,
  id: string,
): Promise<void> {
  return apiDelete<void>(
    `${issueBase(slug, projectId, issueId)}links/?kind=${encodeURIComponent(kind)}&id=${encodeURIComponent(id)}`,
  );
}

export function createIssueBranch(
  slug: string,
  projectId: string,
  issueId: string,
  body: { repository_id?: string; name?: string },
): Promise<GitHubBranch> {
  return apiPost<GitHubBranch>(`${issueBase(slug, projectId, issueId)}branches/`, body);
}


export type GitHubIssuePrStatus = 'open' | 'merged' | 'closed';

export interface GitHubIssuePrStatusEntry {
  status: GitHubIssuePrStatus;
  number?: number | null;
  title?: string | null;
  url?: string | null;
}

export type GitHubIssuePrStatusMap = Record<string, GitHubIssuePrStatusEntry>;

interface GitHubIssuePrStatusResponse {
  integration_connected: boolean;
  issue_pr_statuses: Record<
    string,
    {
      status: string;
      number?: number | null;
      html_url?: string | null;
    }
  >;
}

function normalizeIssuePrStatus(value: unknown): GitHubIssuePrStatus | null {
  if (typeof value !== 'string') return null;
  const normalized = value.trim().toLowerCase();
  if (normalized === 'open') return 'open';
  if (normalized === 'merged') return 'merged';
  if (normalized === 'closed') return 'closed';
  return null;
}

/**
 * Project-level map of issue id -> linked pull request status. Returns an empty map when the
 * integration is disconnected, the endpoint fails, or the payload is malformed, so board indicators hide cleanly.
 */
export async function getProjectIssuePrStatus(
  slug: string,
  projectId: string,
): Promise<GitHubIssuePrStatusMap> {
  try {
    const payload = await apiGet<GitHubIssuePrStatusResponse>(
      `${projectBase(slug, projectId)}issue-pr-status/`,
    );
    if (!payload || payload.integration_connected !== true) return {};
    const statuses = payload.issue_pr_statuses;
    if (!statuses || typeof statuses !== 'object') return {};
    const out: GitHubIssuePrStatusMap = {};
    for (const [issueId, raw] of Object.entries(statuses)) {
      if (!raw || typeof raw !== 'object') continue;
      const status = normalizeIssuePrStatus(raw.status);
      if (!status) continue;
      out[issueId] = {
        status,
        number: typeof raw.number === 'number' ? raw.number : null,
        url: typeof raw.html_url === 'string' ? raw.html_url : null,
      };
    }
    return out;
  } catch {
    return {};
  }
}
