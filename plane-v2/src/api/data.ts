import { apiDelete, apiGet, apiPatch, apiPost } from './client';
import type {
  PlaneActivityItem,
  PlaneApiToken,
  PlaneComment,
  PlaneCycle,
  PlaneEstimate,
  PlaneEstimatePoint,
  PlaneInstanceConfig,
  PlaneInvitation,
  PlaneIssue,
  PlaneIssueAttachment,
  PlaneIssueDetail,
  PlaneLabel,
  PlaneModule,
  PlaneNotification,
  PlaneNotificationPreference,
  PlanePage,
  PlaneProject,
  PlaneProjectMember,
  PlaneRelations,
  PlaneState,
  PlaneStatusHistoryEntry,
  PlaneSticky,
  PlaneTicketType,
  PlaneUserStats,
  PlaneWorkspaceMember,
} from './types';

export interface ProjectCore {
  states: PlaneState[];
  issues: PlaneIssue[];
  labels: PlaneLabel[];
}

const coreCache = new Map<string, Promise<ProjectCore>>();
const membersCache = new Map<string, Promise<PlaneProjectMember[]>>();
const estimatesCache = new Map<string, Promise<PlaneEstimate[]>>();
const issueDetailCache = new Map<string, PlaneIssueDetail>();
const issueDetailRequests = new Map<string, Promise<PlaneIssueDetail>>();
export interface IssueRelatedRequests {
  comments: Promise<PlaneComment[]>;
  relations: Promise<PlaneRelations>;
  attachments: Promise<PlaneIssueAttachment[]>;
}
const issueRelatedPrefetch = new Map<string, IssueRelatedRequests>();

function issueRelatedKey(slug: string, projectId: string, issueId: string): string {
  return `${slug}:${projectId}:${issueId}`;
}

function createIssueRelatedRequests(slug: string, projectId: string, issueId: string): IssueRelatedRequests {
  return {
    comments: apiGet<PlaneComment[]>(
      `/api/workspaces/${slug}/projects/${projectId}/issues/${issueId}/comments/`,
    ).catch(() => [] as PlaneComment[]),
    relations: apiGet<PlaneRelations>(
      `/api/workspaces/${slug}/projects/${projectId}/issues/${issueId}/issue-relation/`,
    ).catch(() => ({} as PlaneRelations)),
    attachments: apiGet<PlaneIssueAttachment[]>(
      `/api/workspaces/${slug}/projects/${projectId}/issues/${issueId}/attachments/`,
    ).catch(() => [] as PlaneIssueAttachment[]),
  };
}

export function prefetchIssueRelated(slug: string, projectId: string, issueId: string): void {
  if (!slug || !projectId || !issueId) return;
  const key = issueRelatedKey(slug, projectId, issueId);
  if (issueRelatedPrefetch.has(key)) return;
  if (issueRelatedPrefetch.size >= 30) {
    const oldest = issueRelatedPrefetch.keys().next().value;
    if (oldest) issueRelatedPrefetch.delete(oldest);
  }
  issueRelatedPrefetch.set(key, createIssueRelatedRequests(slug, projectId, issueId));
}

export function takeIssueRelated(slug: string, projectId: string, issueId: string): IssueRelatedRequests {
  const key = issueRelatedKey(slug, projectId, issueId);
  const prefetched = issueRelatedPrefetch.get(key);
  if (prefetched) {
    issueRelatedPrefetch.delete(key);
    return prefetched;
  }
  return createIssueRelatedRequests(slug, projectId, issueId);
}

function issueDetailCacheKey(slug: string, key: string): string {
  return `${slug}:${key.trim().toUpperCase()}`;
}

function requestIssueDetail(slug: string, key: string, cacheKey: string): Promise<PlaneIssueDetail> {
  const pending = issueDetailRequests.get(cacheKey);
  if (pending) return pending;
  const promise = apiGet<PlaneIssueDetail>(
    `/api/workspaces/${slug}/work-items/${encodeURIComponent(key)}/`,
  )
    .then((detail) => {
      issueDetailCache.set(cacheKey, detail);
      return detail;
    })
    .finally(() => {
      if (issueDetailRequests.get(cacheKey) === promise) issueDetailRequests.delete(cacheKey);
    });
  issueDetailRequests.set(cacheKey, promise);
  return promise;
}

function issueListPath(slug: string, projectId: string): string {
  return `/api/workspaces/${slug}/projects/${projectId}/issues/?per_page=100&order_by=-created_at`;
}

export function getProjectCore(slug: string, projectId: string, force = false): Promise<ProjectCore> {
  const key = `${slug}:${projectId}`;
  if (!force && coreCache.has(key)) return coreCache.get(key)!;
  const promise = Promise.all([
    apiGet<PlaneState[]>(`/api/workspaces/${slug}/projects/${projectId}/states/`),
    apiGet<{ results?: PlaneIssue[] } | PlaneIssue[]>(issueListPath(slug, projectId)),
    apiGet<PlaneLabel[]>(`/api/workspaces/${slug}/projects/${projectId}/issue-labels/`).catch(() => [] as PlaneLabel[]),
  ]).then(([states, issuePayload, labels]) => {
    const issues = Array.isArray(issuePayload) ? issuePayload : (issuePayload?.results ?? []);
    return {
      states: [...states].sort((a, b) => (a.sequence ?? a.order ?? 0) - (b.sequence ?? b.order ?? 0)),
      issues,
      labels: Array.isArray(labels) ? labels : [],
    };
  });
  coreCache.set(key, promise);
  promise.catch(() => coreCache.delete(key));
  return promise;
}

export async function loadAllProjectCores(slug: string, projects: PlaneProject[]): Promise<Array<{ project: PlaneProject; core: ProjectCore }>> {
  return Promise.all(projects.map(async (project) => ({ project, core: await getProjectCore(slug, project.id) })));
}

export function getProjectMembers(slug: string, projectId: string): Promise<PlaneProjectMember[]> {
  const key = `${slug}:${projectId}`;
  if (membersCache.has(key)) return membersCache.get(key)!;
  const promise = apiGet<PlaneProjectMember[]>(`/api/workspaces/${slug}/projects/${projectId}/members/`);
  membersCache.set(key, promise);
  promise.catch(() => membersCache.delete(key));
  return promise;
}

export function getWorkspaceMembers(slug: string): Promise<PlaneWorkspaceMember[]> {
  return apiGet<PlaneWorkspaceMember[]>(`/api/workspaces/${slug}/members/`);
}

export function getProjectBundle(slug: string, projectId: string) {
  return Promise.all([
    getProjectCore(slug, projectId),
    getProjectMembers(slug, projectId).catch(() => [] as PlaneProjectMember[]),
    apiGet<PlaneCycle[]>(`/api/workspaces/${slug}/projects/${projectId}/cycles/`).catch(() => [] as PlaneCycle[]),
    apiGet<PlaneModule[]>(`/api/workspaces/${slug}/projects/${projectId}/modules/`).catch(() => [] as PlaneModule[]),
    apiGet<PlanePage[]>(`/api/workspaces/${slug}/projects/${projectId}/pages/`).catch(() => [] as PlanePage[]),
  ]).then(([core, members, cycles, modules, pages]) => ({ ...core, members, cycles, modules, pages }));
}

export function getIssueByKey(
  slug: string,
  key: string,
  options: { force?: boolean } = {},
): Promise<PlaneIssueDetail> {
  const cacheKey = issueDetailCacheKey(slug, key);
  if (!options.force) {
    const cached = issueDetailCache.get(cacheKey);
    if (cached) return Promise.resolve(cached);
  }
  return requestIssueDetail(slug, key, cacheKey);
}

export function peekIssueByKey(slug: string, key: string): PlaneIssueDetail | null {
  return issueDetailCache.get(issueDetailCacheKey(slug, key)) ?? null;
}

export function prefetchIssueByKey(slug: string, key: string): void {
  const cacheKey = issueDetailCacheKey(slug, key);
  if (issueDetailCache.has(cacheKey) || issueDetailRequests.has(cacheKey)) return;
  void requestIssueDetail(slug, key, cacheKey).catch(() => undefined);
}

export function updateCachedIssueDetail(slug: string, key: string, patch: Partial<PlaneIssueDetail>): void {
  const cacheKey = issueDetailCacheKey(slug, key);
  const existing = issueDetailCache.get(cacheKey);
  if (!existing) return;
  issueDetailCache.set(cacheKey, {
    ...existing,
    ...patch,
    description_html: patch.description_html ?? existing.description_html,
  });
}

export function getIssueComments(slug: string, projectId: string, issueId: string): Promise<PlaneComment[]> {
  return apiGet<PlaneComment[]>(`/api/workspaces/${slug}/projects/${projectId}/issues/${issueId}/comments/`);
}

export function getIssueRelations(slug: string, projectId: string, issueId: string): Promise<PlaneRelations> {
  return apiGet<PlaneRelations>(`/api/workspaces/${slug}/projects/${projectId}/issues/${issueId}/issue-relation/`).catch(
    () => ({}),
  );
}

export function patchIssue(slug: string, projectId: string, issueId: string, data: Partial<PlaneIssue>): Promise<void> {
  return apiPatch<void>(`/api/workspaces/${slug}/projects/${projectId}/issues/${issueId}/`, data).then(() => {
    for (const [cacheKey, detail] of issueDetailCache) {
      if (detail.id !== issueId || detail.project_id !== projectId) continue;
      issueDetailCache.set(cacheKey, {
        ...detail,
        ...data,
        description_html: data.description_html ?? detail.description_html,
      });
    }
  });
}

export function createIssue(slug: string, projectId: string, data: Record<string, unknown>): Promise<PlaneIssue> {
  return apiPost<PlaneIssue>(`/api/workspaces/${slug}/projects/${projectId}/issues/`, data);
}

export function createIssueComment(slug: string, projectId: string, issueId: string, commentHtml: string): Promise<PlaneComment> {
  return apiPost<PlaneComment>(`/api/workspaces/${slug}/projects/${projectId}/issues/${issueId}/comments/`, {
    comment_html: commentHtml,
  });
}

export function createProject(slug: string, data: Record<string, unknown>): Promise<PlaneProject> {
  return apiPost<PlaneProject>(`/api/workspaces/${slug}/projects/`, data);
}

export function updateWorkspace(slug: string, data: Record<string, unknown>): Promise<unknown> {
  return apiPatch<unknown>(`/api/workspaces/${slug}/`, data);
}

export function updateProject(slug: string, projectId: string, data: Record<string, unknown>): Promise<PlaneProject> {
  return apiPatch<PlaneProject>(`/api/workspaces/${slug}/projects/${projectId}/`, data);
}

export function getWorkspaceStickies(slug: string): Promise<PlaneSticky[]> {
  return apiGet<{ results?: PlaneSticky[] } | PlaneSticky[]>(
    `/api/workspaces/${slug}/stickies/?cursor=30:0:0&per_page=30&query=`,
  ).then((payload) => (Array.isArray(payload) ? payload : (payload?.results ?? [])));
}

export function getNotifications(slug: string): Promise<PlaneNotification[]> {
  return apiGet<PlaneNotification[] | { results?: PlaneNotification[] }>(`/api/workspaces/${slug}/users/notifications/?per_page=50`).then(
    (payload) => (Array.isArray(payload) ? payload : (payload?.results ?? [])),
  );
}

export function getTicketTypes(slug: string): Promise<PlaneTicketType[]> {
  return apiGet<PlaneTicketType[]>(`/api/workspaces/${slug}/ticket-types/?include_deleted=true`).catch(() => []);
}

export function getInvitations(slug: string): Promise<PlaneInvitation[]> {
  return apiGet<PlaneInvitation[]>(`/api/workspaces/${slug}/invitations/`).catch(() => []);
}

export function getUserStats(slug: string, userId: string): Promise<PlaneUserStats> {
  return apiGet<PlaneUserStats>(`/api/workspaces/${slug}/user-stats/${userId}/`);
}

export function getUserActivity(slug: string, userId: string): Promise<PlaneActivityItem[]> {
  return apiGet<{ results?: PlaneActivityItem[] } | PlaneActivityItem[]>(
    `/api/workspaces/${slug}/user-activity/${userId}/?per_page=50`,
  ).then((payload) => (Array.isArray(payload) ? payload : (payload?.results ?? [])));
}

export function invalidateProjectCache(projectId: string): void {
  for (const key of [...coreCache.keys()]) {
    if (key.endsWith(`:${projectId}`)) coreCache.delete(key);
  }
  for (const key of [...membersCache.keys()]) {
    if (key.endsWith(`:${projectId}`)) membersCache.delete(key);
  }
  for (const key of [...estimatesCache.keys()]) {
    if (key.endsWith(`:${projectId}`)) estimatesCache.delete(key);
  }
}

export function htmlToText(html: string | null | undefined): string {
  if (!html) return '';
  if (typeof DOMParser !== 'undefined') {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    return (doc.body.textContent ?? '').replace(/\s+\n/g, '\n').trim();
  }
  return html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

export function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function textToHtml(text: string): string {
  return text
    .split(/\n{2,}/)
    .map((para) => `<p>${escapeHtml(para).replace(/\n/g, '<br>')}</p>`)
    .join('');
}

export function stateGroupLabel(group: string | undefined): string {
  switch (group) {
    case 'backlog':
      return 'Backlog';
    case 'unstarted':
      return 'Todo';
    case 'started':
      return 'In progress';
    case 'completed':
      return 'Done';
    case 'cancelled':
      return 'Cancelled';
    default:
      return 'Backlog';
  }
}


export async function getInstanceConfig(): Promise<PlaneInstanceConfig> {
  const payload = await apiGet<{ config?: PlaneInstanceConfig }>('/api/instances/');
  return payload?.config ?? {};
}

export function getProjectEstimates(
  slug: string,
  projectId: string,
  strict = false,
  force = false,
): Promise<PlaneEstimate[]> {
  const key = `${slug}:${projectId}`;
  let request = !force ? estimatesCache.get(key) : undefined;
  if (!request) {
    request = apiGet<PlaneEstimate[] | { results?: PlaneEstimate[] }>(
      `/api/workspaces/${slug}/projects/${projectId}/estimates/`,
    ).then((payload) => (Array.isArray(payload) ? payload : payload?.results ?? []));
    estimatesCache.set(key, request);
    request.catch(() => {
      if (estimatesCache.get(key) === request) estimatesCache.delete(key);
    });
  }
  return strict ? request : request.catch(() => [] as PlaneEstimate[]);
}

export function createProjectLabel(
  slug: string,
  projectId: string,
  data: { name: string; color?: string },
): Promise<PlaneLabel> {
  return apiPost<PlaneLabel>(`/api/workspaces/${slug}/projects/${projectId}/issue-labels/`, data);
}

export function updateProjectLabel(
  slug: string,
  projectId: string,
  labelId: string,
  data: { name?: string; color?: string },
): Promise<PlaneLabel> {
  return apiPatch<PlaneLabel>(`/api/workspaces/${slug}/projects/${projectId}/issue-labels/${labelId}/`, data);
}

export function deleteProjectLabel(slug: string, projectId: string, labelId: string): Promise<void> {
  return apiDelete<void>(`/api/workspaces/${slug}/projects/${projectId}/issue-labels/${labelId}/`);
}

export function createProjectState(
  slug: string,
  projectId: string,
  data: { name: string; color: string; group?: string; sequence?: number },
): Promise<PlaneState> {
  return apiPost<PlaneState>(`/api/workspaces/${slug}/projects/${projectId}/states/`, data);
}

export function deleteProjectState(slug: string, projectId: string, stateId: string): Promise<void> {
  return apiDelete<void>(`/api/workspaces/${slug}/projects/${projectId}/states/${stateId}/`);
}

export function createProjectEstimate(
  slug: string,
  projectId: string,
  payload: {
    estimate: { name: string; type?: string };
    estimate_points?: Array<{ key: number; value: string; description?: string }>;
  },
): Promise<PlaneEstimate> {
  return apiPost<PlaneEstimate>(`/api/workspaces/${slug}/projects/${projectId}/estimates/`, payload);
}

export function updateProjectEstimate(
  slug: string,
  projectId: string,
  estimateId: string,
  payload: {
    estimate?: { name?: string; type?: string };
    estimate_points: Array<{ id: string; key?: number; value: string }>;
  },
): Promise<PlaneEstimate> {
  return apiPatch<PlaneEstimate>(
    `/api/workspaces/${slug}/projects/${projectId}/estimates/${estimateId}/`,
    payload,
  );
}

export function deleteProjectEstimate(slug: string, projectId: string, estimateId: string): Promise<void> {
  return apiDelete<void>(`/api/workspaces/${slug}/projects/${projectId}/estimates/${estimateId}/`);
}

export function createEstimatePoint(
  slug: string,
  projectId: string,
  estimateId: string,
  data: { key: number; value: string; description?: string },
): Promise<PlaneEstimatePoint> {
  return apiPost<PlaneEstimatePoint>(
    `/api/workspaces/${slug}/projects/${projectId}/estimates/${estimateId}/estimate-points/`,
    data,
  );
}

export function updateEstimatePoint(
  slug: string,
  projectId: string,
  estimateId: string,
  pointId: string,
  data: { key?: number; value?: string },
): Promise<PlaneEstimatePoint> {
  return apiPatch<PlaneEstimatePoint>(
    `/api/workspaces/${slug}/projects/${projectId}/estimates/${estimateId}/estimate-points/${pointId}/`,
    data,
  );
}

export function deleteEstimatePoint(
  slug: string,
  projectId: string,
  estimateId: string,
  pointId: string,
): Promise<unknown> {
  return apiDelete<unknown>(
    `/api/workspaces/${slug}/projects/${projectId}/estimates/${estimateId}/estimate-points/${pointId}/`,
  );
}

export function createIssueRelation(
  slug: string,
  projectId: string,
  issueId: string,
  relationType: string,
  relatedIssueId: string,
): Promise<unknown> {
  return apiPost<unknown>(`/api/workspaces/${slug}/projects/${projectId}/issues/${issueId}/issue-relation/`, {
    relation_type: relationType,
    issues: [relatedIssueId],
  });
}

export function removeIssueRelation(
  slug: string,
  projectId: string,
  issueId: string,
  relationType: string,
  relatedIssueId: string,
): Promise<unknown> {
  return apiPost<unknown>(`/api/workspaces/${slug}/projects/${projectId}/issues/${issueId}/remove-relation/`, {
    relation_type: relationType,
    related_issue: relatedIssueId,
  });
}

export function getIssueAttachments(slug: string, projectId: string, issueId: string): Promise<PlaneIssueAttachment[]> {
  return apiGet<PlaneIssueAttachment[]>(
    `/api/assets/v2/workspaces/${slug}/projects/${projectId}/issues/${issueId}/attachments/`,
  ).catch(() => [] as PlaneIssueAttachment[]);
}

export async function uploadIssueAttachment(
  slug: string,
  projectId: string,
  issueId: string,
  file: File,
): Promise<PlaneIssueAttachment> {
  const signed = await apiPost<{
    upload_data?: { url?: string; fields?: Record<string, string> };
    asset_id?: string;
    attachment?: PlaneIssueAttachment;
  }>(`/api/assets/v2/workspaces/${slug}/projects/${projectId}/issues/${issueId}/attachments/`, {
    name: file.name,
    type: file.type || 'application/octet-stream',
    size: file.size,
  });
  if (signed.upload_data?.url) {
    const form = new FormData();
    for (const [key, value] of Object.entries(signed.upload_data.fields ?? {})) form.append(key, value);
    form.append('file', file);
    const upload = await fetch(signed.upload_data.url, { method: 'POST', body: form });
    if (!upload.ok) throw new Error('Attachment upload failed.');
  }
  if (signed.asset_id) {
    await apiPatch<unknown>(
      `/api/assets/v2/workspaces/${slug}/projects/${projectId}/issues/${issueId}/attachments/${signed.asset_id}/`,
    );
  }
  return signed.attachment ?? ({
    id: signed.asset_id ?? file.name,
    asset: '',
    attributes: { name: file.name, type: file.type, size: file.size },
  });
}

export function updateProjectState(slug: string, projectId: string, stateId: string, data: Partial<PlaneState>): Promise<PlaneState> {
  return apiPatch<PlaneState>(`/api/workspaces/${slug}/projects/${projectId}/states/${stateId}/`, data);
}

export async function getWorkspaceStatusHistory(slug: string, projectIds?: string[]): Promise<PlaneStatusHistoryEntry[]> {
  const query = projectIds && projectIds.length ? `?project_ids=${encodeURIComponent(projectIds.join(','))}` : '';
  const payload = await apiGet<{ results?: PlaneStatusHistoryEntry[] } | PlaneStatusHistoryEntry[]>(
    `/api/workspaces/${slug}/status-history/${query}`,
  );
  const rows = Array.isArray(payload) ? payload : payload?.results;
  if (!Array.isArray(rows)) throw new Error('Status history response was incomplete.');
  return rows;
}

export function getNotificationPreferences(): Promise<PlaneNotificationPreference> {
  return apiGet<PlaneNotificationPreference>('/api/users/me/notification-preferences/');
}

export function updateNotificationPreferences(
  data: Partial<PlaneNotificationPreference>,
): Promise<PlaneNotificationPreference> {
  return apiPatch<PlaneNotificationPreference>('/api/users/me/notification-preferences/', data);
}

export function changePassword(data: { old_password?: string; new_password: string }): Promise<{ message?: string }> {
  return apiPost<{ message?: string }>('/auth/change-password/', data);
}

export function getApiTokens(): Promise<PlaneApiToken[]> {
  return apiGet<PlaneApiToken[] | { results?: PlaneApiToken[] }>('/api/users/api-tokens/').then((payload) =>
    Array.isArray(payload) ? payload : payload?.results ?? [],
  );
}

export function createApiToken(data: {
  label: string;
  description?: string;
  expired_at?: string | null;
}): Promise<PlaneApiToken> {
  return apiPost<PlaneApiToken>('/api/users/api-tokens/', data);
}

export function updateApiToken(
  id: string,
  data: { label?: string; description?: string },
): Promise<PlaneApiToken> {
  return apiPatch<PlaneApiToken>(`/api/users/api-tokens/${id}/`, data);
}

export function deleteApiToken(id: string): Promise<void> {
  return apiDelete<void>(`/api/users/api-tokens/${id}/`);
}

export function archiveProject(slug: string, projectId: string): Promise<{ archived_at?: string }> {
  return apiPost<{ archived_at?: string }>(`/api/workspaces/${slug}/projects/${projectId}/archive/`);
}

export function unarchiveProject(slug: string, projectId: string): Promise<void> {
  return apiDelete<void>(`/api/workspaces/${slug}/projects/${projectId}/archive/`);
}
