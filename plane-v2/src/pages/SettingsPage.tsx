import { useCallback, useEffect, useMemo, useState } from 'react';
import { ProjectSettings } from '@ds/project-settings/ProjectSettings';
import { WorkspaceSettings } from '@ds/workspace-settings/WorkspaceSettings';
import { useApp } from '../app/context';
import { getActiveProjectId, persistActiveProjectId } from '../app/activeProject';
import type { NavigateOptions } from '../app/router';
import { usePlane } from '../app/workspace';
import {
  archiveProject,
  createEstimatePoint,
  createProjectEstimate,
  createProjectLabel,
  createProjectState,
  deleteEstimatePoint,
  deleteProjectEstimate,
  deleteProjectLabel,
  deleteProjectState,
  getInvitations,
  getProjectCore,
  getProjectEstimates,
  getTicketTypes,
  invalidateProjectCache,
  updateEstimatePoint,
  updateProject,
  updateProjectEstimate,
  updateProjectLabel,
  updateProjectState,
  updateWorkspace,
  unarchiveProject,
} from '../api/data';
import type { PlaneEstimate, PlaneInvitation, PlaneLabel, PlaneProject, PlaneState, PlaneTicketType } from '../api/types';
import { ErrorBlock } from '../components/ui';
import { GitHubIntegrationPanel } from '../components/GitHubIntegrationPanel';

const LABEL_COLORS = ['#2563eb', '#16a34a', '#d97706', '#dc2626', '#7c3aed', '#0891b2', '#db2777', '#64748b'];

const FEATURE_FIELDS: Record<string, 'cycle_view' | 'module_view' | 'page_view' | 'inbox_view'> = {
  'f-cycles': 'cycle_view',
  'f-modules': 'module_view',
  'f-pages': 'page_view',
  'f-intake': 'inbox_view',
};

const WORKSPACE_BASE = {
  workspaceName: 'Workspace',
  activeSection: 'general',
  readOnly: false,
  loading: false,
  error: false,
  disabled: false,
  deleteConfirmValue: '',
  general: { name: '', slug: '', description: '', timezone: 'UTC' },
  members: [],
  invitations: [],
  ticketTypes: [],
  webhooks: [],
  integrations: [],
  exports: [],
  onSectionChange: () => undefined,
  onSaveGeneral: () => undefined,
  onMemberRoleChange: () => undefined,
  onRemoveMember: () => undefined,
  onInvite: () => undefined,
  onRevokeInvitation: () => undefined,
  onCreateTicketType: () => undefined,
  onDeleteTicketType: () => undefined,
  onToggleWebhook: () => undefined,
  onDeleteWebhook: () => undefined,
  onToggleIntegration: () => undefined,
  onExport: () => undefined,
  onDeleteWorkspace: () => undefined,
};

const PROJECT_BASE = {
  projectName: 'Project',
  activeCategory: 'general',
  locale: 'en-US',
  readOnly: false,
  loading: false,
  error: false,
  disabled: false,
  general: { name: '', identifier: '', description: '' },
  features: [],
  labels: [],
  states: [],
  estimates: [],
  automationRules: [],
  onCategoryChange: () => undefined,
  onSaveGeneral: () => undefined,
  onToggleFeature: () => undefined,
  onCreateLabel: () => undefined,
  onDeleteLabel: () => undefined,
  onCreateState: () => undefined,
  onDeleteState: () => undefined,
  onCreateEstimate: () => undefined,
  onDeleteEstimate: () => undefined,
  onToggleAutomation: () => undefined,
  onSaveAutomation: () => undefined,
  onDeleteAutomation: () => undefined,
};

const PROJECT_CATEGORIES = [
  { id: 'general', label: 'General' },
  { id: 'features', label: 'Features' },
  { id: 'labels', label: 'Labels' },
  { id: 'states', label: 'States' },
  { id: 'estimates', label: 'Estimates' },
  { id: 'automation', label: 'Automation' },
  { id: 'integrations', label: 'Integrations' },
];
const PROJECT_CATEGORY_IDS = new Set(PROJECT_CATEGORIES.map((category) => category.id));

function queryParam(path: string, name: string): string | null {
  const index = path.indexOf('?');
  if (index < 0) return null;
  try {
    return new URLSearchParams(path.slice(index + 1)).get(name);
  } catch {
    return null;
  }
}

const ROLE_LABEL: Record<number, string> = { 20: 'Owner', 15: 'Admin', 5: 'Member' };

function roleForWorkspace(role: number): string {
  if (role === 20) return 'owner';
  if (role === 15) return 'admin';
  return 'member';
}

export function SettingsPage() {
  const { path, previewState, setPreviewState, navigate } = useApp();
  const { workspace, projects, members, refresh, user, setProjects } = usePlane();
  const isProject = path.startsWith('/app/settings/project');

  if (!workspace) {
    return (
      <div className="page">
        <ErrorBlock message="Workspace is not loaded yet." onRetry={() => { void refresh(); }} />
      </div>
    );
  }

  return isProject ? (
    <ProjectSettingsPage
      workspaceSlug={workspace.slug}
      workspaceRole={workspace.role}
      path={path}
      projects={projects}
      lastProjectId={user?.last_project_id ?? null}
      previewState={previewState}
      setPreviewState={setPreviewState}
      navigate={navigate}
      setProjects={setProjects}
    />
  ) : (
    <WorkspaceSettingsPage
      workspaceSlug={workspace.slug}
      workspaceName={workspace.name}
      workspaceTimezone={workspace.timezone || 'UTC'}
      members={members}
      previewState={previewState}
      setPreviewState={setPreviewState}
      refresh={refresh}
    />
  );
}

function WorkspaceSettingsPage({
  workspaceSlug,
  workspaceName,
  workspaceTimezone,
  members,
  previewState,
  setPreviewState,
  refresh,
}: {
  workspaceSlug: string;
  workspaceName: string;
  workspaceTimezone: string;
  members: ReturnType<typeof usePlane>['members'];
  previewState: string;
  setPreviewState: (state: 'ready') => void;
  refresh: () => Promise<void>;
}) {
  const [section, setSection] = useState('general');
  const [ticketTypes, setTicketTypes] = useState<PlaneTicketType[]>([]);
  const [invitations, setInvitations] = useState<PlaneInvitation[]>([]);
  const [loading, setLoading] = useState(true);
  const [failure, setFailure] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setFailure(null);
    try {
      const [types, invites] = await Promise.all([getTicketTypes(workspaceSlug), getInvitations(workspaceSlug)]);
      setTicketTypes(types);
      setInvitations(invites);
    } catch (err) {
      setFailure(err instanceof Error ? err.message : 'Could not load workspace settings.');
    } finally {
      setLoading(false);
    }
  }, [workspaceSlug]);

  useEffect(() => {
    void load();
  }, [load]);

  const mappedMembers = useMemo(
    () =>
      members.map((entry) => ({
        id: entry.member.id,
        name: entry.member.display_name || `${entry.member.first_name ?? ''} ${entry.member.last_name ?? ''}`.trim() || entry.member.email || entry.member.id,
        email: entry.member.email || '',
        role: roleForWorkspace(entry.role),
      })),
    [members],
  );

  const props = {
    ...WORKSPACE_BASE,
    workspaceName,
    activeSection: section,
    general: { name: workspaceName, slug: workspaceSlug, description: '', timezone: workspaceTimezone },
    deleteConfirmValue: workspaceName,
    members: mappedMembers,
    invitations: invitations.map((invite) => ({
      id: invite.id,
      email: invite.email,
      role: invite.role === 20 ? 'admin' : 'member',
      status: invite.accepted ? 'accepted' : 'pending',
    })),
    ticketTypes: ticketTypes.map((type, index) => ({ id: type.id, name: type.name, level: type.level ?? index + 1 })),
    loading: loading || previewState === 'loading',
    error: Boolean(failure) || previewState === 'error',
    onSectionChange: setSection,
    onSaveGeneral: async (general: { name?: string; description?: string; timezone?: string }) => {
      try {
        await updateWorkspace(workspaceSlug, {
          name: general?.name || workspaceName,
          ...(general?.timezone ? { timezone: general.timezone } : {}),
        });
        await refresh();
      } catch (err) {
        setFailure(err instanceof Error ? err.message : 'Could not save workspace settings.');
      }
    },
  };

  if (previewState === 'error' || failure) {
    return (
      <div className="page">
        <ErrorBlock message={failure ?? 'Could not load workspace settings.'} onRetry={() => { setPreviewState('ready'); void load(); }} />
      </div>
    );
  }

  return (
    <div className="page">
      <div className="ds-screen">
        <WorkspaceSettings {...(props as any)} />
      </div>
    </div>
  );
}

function ProjectSettingsPage({
  workspaceSlug,
  workspaceRole,
  path,
  projects,
  lastProjectId,
  previewState,
  setPreviewState,
  navigate,
  setProjects,
}: {
  workspaceSlug: string;
  workspaceRole: number;
  path: string;
  projects: PlaneProject[];
  lastProjectId: string | null;
  previewState: string;
  setPreviewState: (state: 'ready') => void;
  navigate: (path: string, options?: NavigateOptions) => void;
  setProjects: ReturnType<typeof usePlane>['setProjects'];
}) {
  const [projectId, setProjectId] = useState(() => getActiveProjectId(path, projects, lastProjectId) ?? '');
  const [category, setCategory] = useState(() => {
    const requested = queryParam(path, 'category');
    return requested && PROJECT_CATEGORY_IDS.has(requested) ? requested : 'general';
  });
  const [shellKey, setShellKey] = useState(0);
  const [states, setStates] = useState<PlaneState[]>([]);
  const [labels, setLabels] = useState<PlaneLabel[]>([]);
  const [estimates, setEstimates] = useState<PlaneEstimate[]>([]);
  const [loading, setLoading] = useState(true);
  const [failure, setFailure] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [estimatesError, setEstimatesError] = useState<string | null>(null);
  const [archiveBusy, setArchiveBusy] = useState(false);
  const [alwaysShowStatuses, setAlwaysShowStatuses] = useState(false);

  useEffect(() => {
    if (!projectId && projects[0]) setProjectId(projects[0].id);
  }, [projects, projectId]);

  useEffect(() => {
    const requestedCategory = queryParam(path, 'category');
    if (requestedCategory && PROJECT_CATEGORY_IDS.has(requestedCategory) && requestedCategory !== category) {
      setCategory(requestedCategory);
      setShellKey((key) => key + 1);
    }
    const requestedProject = queryParam(path, 'project');
    if (
      requestedProject &&
      requestedProject !== projectId &&
      projects.some((entry) => entry.id === requestedProject)
    ) {
      setProjectId(requestedProject);
    }
  }, [path, projects, category, projectId]);

  const project = projects.find((p) => p.id === projectId) ?? projects[0] ?? null;
  const projectKey = project?.id ?? '';
  const projectArchived = Boolean(project?.archived_at);

  useEffect(() => {
    if (!projectKey) return;
    try {
      const value = localStorage.getItem(`plane:board:always-show-statuses:${projectKey}`);
      setAlwaysShowStatuses(value !== 'false');
    } catch {
      setAlwaysShowStatuses(true);
    }
  }, [projectKey]);

  const fetchEstimates = useCallback(async (force = false) => {
    if (!projectKey) {
      setEstimates([]);
      setEstimatesError(null);
      return;
    }
    try {
      const list = await getProjectEstimates(workspaceSlug, projectKey, true, force);
      const normalized = Array.isArray(list) ? list.filter(Boolean) : [];
      setEstimates(
        normalized.map((estimate) => ({
          ...estimate,
          points: Array.isArray(estimate.points) ? estimate.points.filter(Boolean) : [],
        })),
      );
      setEstimatesError(null);
    } catch (err) {
      setEstimates([]);
      setEstimatesError(err instanceof Error ? err.message : 'Could not load estimates.');
    }
  }, [workspaceSlug, projectKey]);

  const load = useCallback(async () => {
    if (!projectKey) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setFailure(null);
    try {
      const [coreResult] = await Promise.allSettled([
        getProjectCore(workspaceSlug, projectKey),
        fetchEstimates(),
      ]);
      if (coreResult.status === 'fulfilled') {
        setStates(coreResult.value.states);
        setLabels(coreResult.value.labels);
      } else if (!projectArchived) {
        throw coreResult.reason;
      }
    } catch (err) {
      setFailure(err instanceof Error ? err.message : 'Could not load project settings.');
    } finally {
      setLoading(false);
    }
  }, [workspaceSlug, projectKey, projectArchived, fetchEstimates]);

  useEffect(() => {
    void load();
  }, [load]);

  if (!project) {
    return (
      <div className="page">
        <div className="card muted">No project selected. Create a project first.</div>
      </div>
    );
  }

  if (previewState === 'error' || failure) {
    return (
      <div className="page">
        <ErrorBlock message={failure ?? 'Could not load project settings.'} onRetry={() => { setPreviewState('ready'); void load(); }} />
      </div>
    );
  }

  const updateSettingsPath = (nextProjectId: string, nextCategory: string) => {
    persistActiveProjectId(nextProjectId);
    const params = new URLSearchParams();
    params.set('project', nextProjectId);
    params.set('category', nextCategory);
    navigate(`/app/settings/project?${params.toString()}`, { replace: true });
  };
  const canManageGitHub = project.member_role === 20 || workspaceRole === 20 || workspaceRole === 15;

  const patchProject = (projectIdToPatch: string, patch: Partial<PlaneProject>) => {
    setProjects((previous) => previous.map((entry) => (entry.id === projectIdToPatch ? { ...entry, ...patch } : entry)));
  };

  const updateProjectFields = async (patch: Partial<PlaneProject> & Record<string, unknown>, errorMessage: string) => {
    setActionError(null);
    const previous = projects.find((entry) => entry.id === project.id) ?? project;
    patchProject(project.id, patch);
    try {
      const updated = await updateProject(workspaceSlug, project.id, patch);
      if (updated && typeof updated === 'object') patchProject(project.id, updated);
      return true;
    } catch (err) {
      patchProject(project.id, previous);
      setActionError(err instanceof Error ? err.message : errorMessage);
      return false;
    }
  };

  const setProjectArchived = async (deactivate: boolean) => {
    setActionError(null);
    setArchiveBusy(true);
    const previousArchivedAt = project.archived_at ?? null;
    try {
      if (deactivate) {
        const result = await archiveProject(workspaceSlug, project.id);
        patchProject(project.id, { archived_at: result?.archived_at ?? new Date().toISOString() });
      } else {
        await unarchiveProject(workspaceSlug, project.id);
        patchProject(project.id, { archived_at: null });
      }
      invalidateProjectCache(project.id);
    } catch (err) {
      patchProject(project.id, { archived_at: previousArchivedAt });
      setActionError(
        err instanceof Error
          ? err.message
          : deactivate
            ? 'Could not deactivate project.'
            : 'Could not reactivate project.',
      );
    } finally {
      setArchiveBusy(false);
    }
  };

  const reloadEstimates = async () => {
    await fetchEstimates(true);
  };

  const defaultCloseStateId = () =>
    project.default_state ?? states.find((state) => state.group === 'cancelled')?.id ?? null;

  const automationRules = useMemo(() => {
    const archiveIn = Number(project.archive_in ?? 0);
    const closeIn = Number(project.close_in ?? 0);
    const defaultStateId = project.default_state ?? states.find((state) => state.group === 'cancelled')?.id ?? null;
    return [
      {
        id: 'auto-archive',
        type: 'auto-archive' as const,
        title: 'Auto-archive',
        enabled: archiveIn > 0,
        month: archiveIn > 0 ? archiveIn : 1,
      },
      {
        id: 'auto-close',
        type: 'auto-close' as const,
        title: 'Auto-close',
        enabled: closeIn > 0,
        month: closeIn > 0 ? closeIn : 1,
        stateId: defaultStateId,
      },
    ];
  }, [project.archive_in, project.close_in, project.default_state, states]);

  const estimateItems = useMemo(
    () =>
      estimates.map((estimate) => ({
        id: estimate.id,
        name: estimate.name || 'Estimate',
        type: estimate.type,
        points: (Array.isArray(estimate.points) ? estimate.points : []).filter(Boolean).map((point) => ({
          id: point.id,
          key: point.key,
          value: point.value,
          description: point.description,
        })),
        isActive: project.estimate === estimate.id,
      })),
    [estimates, project.estimate],
  );

  const props = {
    ...PROJECT_BASE,
    projectName: project.name,
    activeCategory: category,
    categories: PROJECT_CATEGORIES,
    general: { name: project.name, identifier: project.identifier, description: project.description || '' },
    features: [
      { id: 'f-cycles', label: 'Cycles', flag: 'PROJECT_CYCLES', enabled: Boolean(project.cycle_view), locked: false },
      { id: 'f-modules', label: 'Modules', flag: 'PROJECT_MODULES', enabled: Boolean(project.module_view), locked: false },
      { id: 'f-pages', label: 'Pages', flag: 'PROJECT_PAGES', enabled: Boolean(project.page_view), locked: false },
      { id: 'f-intake', label: 'Intake', flag: 'PROJECT_INTAKE', enabled: Boolean(project.inbox_view ?? project.intake_view), locked: false },
    ],
    labels: labels.map((label) => ({ id: label.id, name: label.name, color: label.color || '#64748b' })),
    states: states.map((state) => ({
      id: state.id,
      name: state.name,
      group: state.group,
      color: state.color,
      sequence: state.sequence ?? state.order,
      default: state.default,
    })),
    alwaysShowStatuses,
    estimates: estimateItems,
    estimatesError,
    onRetryEstimates: () => { void fetchEstimates(); },
    automationRules,
    actionError,
    deactivated: projectArchived,
    deactivating: archiveBusy,
    onDeactivate: () => setProjectArchived(true),
    onReactivate: () => setProjectArchived(false),
    integrations:
      category === 'integrations' ? (
        <GitHubIntegrationPanel
          workspaceSlug={workspaceSlug}
          projectId={project.id}
          canManage={canManageGitHub}
        />
      ) : null,
    loading: loading || previewState === 'loading',
    error: Boolean(failure) || previewState === 'error',
    onCategoryChange: (next: string) => {
      setCategory(next);
      updateSettingsPath(project.id, next);
    },
    onSaveGeneral: async (general: { name?: string; description?: string }) => {
      try {
        await updateProjectFields(
          {
            name: general?.name || project.name,
            description_html: `<p>${(general?.description || '').replace(/</g, '&lt;')}</p>`,
          },
          'Could not save project settings.',
        );
      } catch (err) {
        setFailure(err instanceof Error ? err.message : 'Could not save project settings.');
      }
    },
    onToggleFeature: (id: string, enabled: boolean) => {
      const field = FEATURE_FIELDS[id];
      if (!field) return;
      void updateProjectFields({ [field]: enabled }, 'Could not update feature.');
    },
    onCreateLabel: async (name: string) => {
      const trimmed = name.trim();
      if (!trimmed) {
        setActionError('Enter a label name.');
        return;
      }
      setActionError(null);
      try {
        const color = LABEL_COLORS[labels.length % LABEL_COLORS.length];
        const created = await createProjectLabel(workspaceSlug, project.id, { name: trimmed, color });
        setLabels((previous) => [...previous, created]);
        invalidateProjectCache(project.id);
      } catch (err) {
        setActionError(err instanceof Error ? err.message : 'Could not create label.');
      }
    },
    onDeleteLabel: async (id: string) => {
      setActionError(null);
      try {
        await deleteProjectLabel(workspaceSlug, project.id, id);
        setLabels((previous) => previous.filter((label) => label.id !== id));
        invalidateProjectCache(project.id);
      } catch (err) {
        setActionError(err instanceof Error ? err.message : 'Could not delete label.');
      }
    },
    onUpdateLabel: async (id: string, changes: { name?: string; color?: string }) => {
      if (changes.name !== undefined && !changes.name.trim()) {
        setActionError('Enter a label name.');
        return;
      }
      setActionError(null);
      try {
        const payload = {
          ...(changes.name !== undefined ? { name: changes.name.trim() } : {}),
          ...(changes.color !== undefined ? { color: changes.color } : {}),
        };
        const updated = await updateProjectLabel(workspaceSlug, project.id, id, payload);
        setLabels((previous) =>
          previous.map((label) => (label.id === id ? { ...label, ...payload, ...(updated || {}) } : label)),
        );
        invalidateProjectCache(project.id);
      } catch (err) {
        setActionError(err instanceof Error ? err.message : 'Could not update label.');
      }
    },
    onCreateState: async (payload: { name: string; color: string; group?: string }) => {
      const trimmed = payload.name.trim();
      if (!trimmed) {
        setActionError('Enter a state name.');
        return;
      }
      setActionError(null);
      try {
        const created = await createProjectState(workspaceSlug, project.id, {
          name: trimmed,
          color: payload.color || '#64748b',
          group: payload.group || 'backlog',
        });
        setStates((previous) =>
          [...previous, created].sort(
            (a, b) => (a.sequence ?? a.order ?? 0) - (b.sequence ?? b.order ?? 0),
          ),
        );
        invalidateProjectCache(project.id);
      } catch (err) {
        setActionError(err instanceof Error ? err.message : 'Could not create state.');
      }
    },
    onUpdateState: async (id: string, changes: { name?: string; color?: string; group?: string }) => {
      if (changes.name !== undefined && !changes.name.trim()) {
        setActionError('Enter a state name.');
        return;
      }
      setActionError(null);
      try {
        const payload = {
          ...(changes.name !== undefined ? { name: changes.name.trim() } : {}),
          ...(changes.color !== undefined ? { color: changes.color } : {}),
          ...(changes.group !== undefined ? { group: changes.group } : {}),
        };
        const updated = await updateProjectState(workspaceSlug, project.id, id, payload);
        setStates((previous) => previous.map((state) => (state.id === id ? { ...state, ...payload, ...(updated || {}) } : state)));
        invalidateProjectCache(project.id);
      } catch (err) {
        setActionError(err instanceof Error ? err.message : 'Could not update state.');
      }
    },
    onDeleteState: async (id: string) => {
      setActionError(null);
      try {
        await deleteProjectState(workspaceSlug, project.id, id);
        setStates((previous) => previous.filter((state) => state.id !== id));
        invalidateProjectCache(project.id);
      } catch (err) {
        setActionError(err instanceof Error ? err.message : 'Could not delete state.');
      }
    },
    onReorderStates: async (orderedIds: string[]) => {
      if (orderedIds.length !== states.length) return;
      const nextStates: PlaneState[] = [];
      orderedIds.forEach((id, index) => {
        const current = states.find((state) => state.id === id);
        if (current) nextStates.push({ ...current, sequence: index * 15000 });
      });
      if (nextStates.length !== states.length) return;
      setActionError(null);
      setStates(nextStates);
      try {
        await Promise.all(
          nextStates.map((state) =>
            updateProjectState(workspaceSlug, project.id, state.id, { sequence: state.sequence }),
          ),
        );
        invalidateProjectCache(project.id);
      } catch (err) {
        setActionError(err instanceof Error ? err.message : 'Could not save the state order.');
        try {
          const core = await getProjectCore(workspaceSlug, project.id, true);
          setStates(core.states);
        } catch {
          /* keep the optimistic order */
        }
      }
    },
    onAlwaysShowStatusesChange: (next: boolean) => {
      setAlwaysShowStatuses(next);
      try {
        localStorage.setItem(`plane:board:always-show-statuses:${project.id}`, String(next));
      } catch {
        /* storage unavailable */
      }
    },
    onCreateEstimate: async (name: string, type: string) => {
      const trimmed = name.trim();
      if (!trimmed) {
        setActionError('Enter an estimate name.');
        return;
      }
      setActionError(null);
      try {
        await createProjectEstimate(workspaceSlug, project.id, {
          estimate: { name: trimmed, type: type || 'categories' },
          estimate_points: [],
        });
        await reloadEstimates();
        invalidateProjectCache(project.id);
      } catch (err) {
        setActionError(err instanceof Error ? err.message : 'Could not create estimate.');
      }
    },
    onUpdateEstimate: async (id: string, changes: { name?: string; type?: string }) => {
      if (changes.name !== undefined && !changes.name.trim()) {
        setActionError('Enter an estimate name.');
        return;
      }
      setActionError(null);
      const estimate = estimates.find((entry) => entry.id === id);
      if (!estimate) return;
      const existingPoints = (Array.isArray(estimate.points) ? estimate.points : []).filter(Boolean).map((point) => ({
        id: point.id,
        key: point.key ?? 0,
        value: point.value,
      }));
      // Backend PATCH requires a non-empty estimate_points list even for metadata-only edits;
      // an unmatched UUID satisfies the length guard without touching any point.
      const estimatePointsPayload = existingPoints.length
        ? existingPoints
        : [{ id: '00000000-0000-0000-0000-000000000000', key: 0, value: '' }];
      try {
        const updated = await updateProjectEstimate(workspaceSlug, project.id, id, {
          estimate: {
            ...(changes.name !== undefined ? { name: changes.name.trim() } : {}),
            ...(changes.type !== undefined ? { type: changes.type } : {}),
          },
          estimate_points: estimatePointsPayload,
        });
        if (updated && typeof updated === 'object') {
          setEstimates((previous) => previous.map((entry) => (entry.id === id ? { ...entry, ...updated } : entry)));
        } else {
          await reloadEstimates();
        }
        invalidateProjectCache(project.id);
      } catch (err) {
        setActionError(err instanceof Error ? err.message : 'Could not update estimate.');
      }
    },
    onDeleteEstimate: async (estimateId: string) => {
      setActionError(null);
      try {
        await deleteProjectEstimate(workspaceSlug, project.id, estimateId);
        setEstimates((previous) => previous.filter((estimate) => estimate.id !== estimateId));
        if (project.estimate === estimateId) patchProject(project.id, { estimate: null });
        invalidateProjectCache(project.id);
      } catch (err) {
        setActionError(err instanceof Error ? err.message : 'Could not delete estimate.');
      }
    },
    onAddEstimatePoint: async (estimateId: string, value: string) => {
      const trimmed = value.trim();
      if (!trimmed) {
        setActionError('Enter an estimate point value.');
        return;
      }
      setActionError(null);
      try {
        const estimate = estimates.find((entry) => entry.id === estimateId);
        const keys = (Array.isArray(estimate?.points) ? estimate?.points ?? [] : []).filter(Boolean).map((point) => point.key ?? 0);
        const key = keys.length ? Math.max(...keys) + 1 : 1;
        await createEstimatePoint(workspaceSlug, project.id, estimateId, { key, value: trimmed });
        invalidateProjectCache(project.id);
        await reloadEstimates();
      } catch (err) {
        setActionError(err instanceof Error ? err.message : 'Could not add estimate point.');
      }
    },
    onUpdateEstimatePoint: async (estimateId: string, pointId: string, changes: { value?: string; key?: number }) => {
      if (changes.value !== undefined && !changes.value.trim()) {
        setActionError('Enter an estimate point value.');
        return;
      }
      setActionError(null);
      const payload = {
        ...(changes.value !== undefined ? { value: changes.value.trim() } : {}),
        ...(changes.key !== undefined ? { key: changes.key } : {}),
      };
      try {
        const updated = await updateEstimatePoint(workspaceSlug, project.id, estimateId, pointId, payload);
        invalidateProjectCache(project.id);
        setEstimates((previous) =>
          previous.map((entry) =>
            entry.id === estimateId
              ? {
                  ...entry,
                  points: (Array.isArray(entry.points) ? entry.points : []).map((point) =>
                    point.id === pointId ? { ...point, ...payload, ...(updated || {}) } : point,
                  ),
                }
              : entry,
          ),
        );
      } catch (err) {
        setActionError(err instanceof Error ? err.message : 'Could not update estimate point.');
      }
    },
    onDeleteEstimatePoint: async (estimateId: string, pointId: string) => {
      setActionError(null);
      try {
        await deleteEstimatePoint(workspaceSlug, project.id, estimateId, pointId);
        invalidateProjectCache(project.id);
        await reloadEstimates();
      } catch (err) {
        setActionError(err instanceof Error ? err.message : 'Could not delete estimate point.');
      }
    },
    onSelectEstimate: async (estimateId: string) => {
      await updateProjectFields({ estimate: estimateId }, 'Could not set the active estimate.');
    },
    onToggleAutomation: async (id: string, enabled: boolean) => {
      if (id === 'auto-archive') {
        const month = Number(project.archive_in ?? 0) > 0 ? Number(project.archive_in) : 1;
        await updateProjectFields({ archive_in: enabled ? month : 0 }, 'Could not update automation.');
        return;
      }
      if (id === 'auto-close') {
        const month = Number(project.close_in ?? 0) > 0 ? Number(project.close_in) : 1;
        await updateProjectFields(
          enabled
            ? { close_in: month, default_state: defaultCloseStateId() }
            : { close_in: 0, default_state: null },
          'Could not update automation.',
        );
      }
    },
    onSaveAutomation: async (rule: { id: string; type: string; enabled?: boolean; month?: number | null; stateId?: string | null }) => {
      const month = Math.min(12, Math.max(1, Number(rule.month ?? 1)));
      if (rule.type === 'auto-archive') {
        await updateProjectFields({ archive_in: rule.enabled === false ? 0 : month }, 'Could not update automation.');
        return;
      }
      if (rule.type === 'auto-close') {
        await updateProjectFields(
          {
            close_in: rule.enabled === false ? 0 : month,
            default_state: rule.enabled === false ? null : rule.stateId ?? defaultCloseStateId(),
          },
          'Could not update automation.',
        );
      }
    },
    onDeleteAutomation: async (id: string) => {
      if (id === 'auto-archive') {
        await updateProjectFields({ archive_in: 0 }, 'Could not update automation.');
        return;
      }
      if (id === 'auto-close') {
        await updateProjectFields({ close_in: 0, default_state: null }, 'Could not update automation.');
      }
    },
  };

  return (
    <div className="page">
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <div className="row">
          <span className="muted">Project</span>
          <strong>{project.name}</strong>
          {projectArchived ? <span className="label-chip project-deactivated-badge">Deactivated</span> : null}
        </div>
        <button type="button" className="link-btn" onClick={() => navigate(`/app/projects/${project.id}/work-items`)}>
          Open work items
        </button>
      </div>
      <div className="ds-screen">
        <ProjectSettings key={shellKey} {...(props as any)} />
      </div>
    </div>
  );
}
