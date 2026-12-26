import { useCallback, useEffect, useMemo, useState } from 'react';
import { ProjectSettings } from '@ds/project-settings/ProjectSettings';
import { WorkspaceSettings } from '@ds/workspace-settings/WorkspaceSettings';
import { useApp } from '../app/context';
import type { NavigateOptions } from '../app/router';
import { usePlane } from '../app/workspace';
import {
  getInvitations,
  getProjectCore,
  getTicketTypes,
  updateProject,
  updateProjectState,
  updateWorkspace,
} from '../api/data';
import type { PlaneInvitation, PlaneLabel, PlaneProject, PlaneState, PlaneTicketType } from '../api/types';
import { ErrorBlock } from '../components/ui';
import { GitHubIntegrationPanel } from '../components/GitHubIntegrationPanel';

const STATUS_PALETTE: Array<{ name: string; value: string }> = [
  { name: 'Slate', value: '#64748b' },
  { name: 'Blue', value: '#2563eb' },
  { name: 'Cyan', value: '#0891b2' },
  { name: 'Green', value: '#16a34a' },
  { name: 'Amber', value: '#d97706' },
  { name: 'Red', value: '#dc2626' },
  { name: 'Purple', value: '#7c3aed' },
  { name: 'Pink', value: '#db2777' },
];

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
  const { workspace, projects, members, refresh } = usePlane();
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
      previewState={previewState}
      setPreviewState={setPreviewState}
      navigate={navigate}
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
  previewState,
  setPreviewState,
  navigate,
}: {
  workspaceSlug: string;
  workspaceRole: number;
  path: string;
  projects: PlaneProject[];
  previewState: string;
  setPreviewState: (state: 'ready') => void;
  navigate: (path: string, options?: NavigateOptions) => void;
}) {
  const [projectId, setProjectId] = useState(() => {
    const requested = queryParam(path, 'project');
    return requested && projects.some((entry) => entry.id === requested) ? requested : (projects[0]?.id ?? '');
  });
  const [category, setCategory] = useState(() => {
    const requested = queryParam(path, 'category');
    return requested && PROJECT_CATEGORY_IDS.has(requested) ? requested : 'general';
  });
  const [shellKey, setShellKey] = useState(0);
  const [states, setStates] = useState<PlaneState[]>([]);
  const [labels, setLabels] = useState<PlaneLabel[]>([]);
  const [loading, setLoading] = useState(true);
  const [failure, setFailure] = useState<string | null>(null);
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

  useEffect(() => {
    if (!project) return;
    try {
      const value = localStorage.getItem(`plane:board:always-show-statuses:${project.id}`);
      setAlwaysShowStatuses(value !== 'false');
    } catch {
      setAlwaysShowStatuses(true);
    }
  }, [project]);

  const load = useCallback(async () => {
    if (!project) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setFailure(null);
    try {
      const core = await getProjectCore(workspaceSlug, project.id);
      setStates(core.states);
      setLabels(core.labels);
    } catch (err) {
      setFailure(err instanceof Error ? err.message : 'Could not load project settings.');
    } finally {
      setLoading(false);
    }
  }, [workspaceSlug, project]);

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
    const params = new URLSearchParams();
    params.set('project', nextProjectId);
    params.set('category', nextCategory);
    navigate(`/app/settings/project?${params.toString()}`, { replace: true });
  };
  const canManageGitHub = project.member_role === 20 || workspaceRole === 20 || workspaceRole === 15;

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
      { id: 'f-intake', label: 'Intake', flag: 'PROJECT_INTAKE', enabled: Boolean(project.inbox_view), locked: false },
    ],
    labels: labels.map((label) => ({ id: label.id, name: label.name, color: label.color || 'gray' })),
    states: states.map((state) => ({ id: state.id, name: state.name, group: state.group })),
    estimates: [],
    automationRules: [],
    loading: loading || previewState === 'loading',
    error: Boolean(failure) || previewState === 'error',
    onCategoryChange: (next: string) => {
      setCategory(next);
      updateSettingsPath(project.id, next);
    },
    onSaveGeneral: async (general: { name?: string; description?: string }) => {
      try {
        await updateProject(workspaceSlug, project.id, { name: general?.name || project.name, description_html: `<p>${(general?.description || '').replace(/</g, '&lt;')}</p>` });
      } catch (err) {
        setFailure(err instanceof Error ? err.message : 'Could not save project settings.');
      }
    },
    onToggleFeature: async (feature: { flag: string }, enabled: boolean) => {
      const fieldMap: Record<string, string> = {
        PROJECT_CYCLES: 'cycle_view',
        PROJECT_MODULES: 'module_view',
        PROJECT_PAGES: 'page_view',
        PROJECT_INTAKE: 'inbox_view',
      };
      const field = fieldMap[feature.flag];
      if (!field) return;
      try {
        await updateProject(workspaceSlug, project.id, { [field]: enabled });
      } catch (err) {
        setFailure(err instanceof Error ? err.message : 'Could not update feature.');
      }
    },
  };

  return (
    <div className="page">
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <div className="row">
          <span className="muted">Project</span>
          <select
            className="state-select"
            aria-label="Select project"
            value={projectId}
            onChange={(e) => {
              const next = e.target.value;
              setProjectId(next);
              updateSettingsPath(next, category);
            }}
          >
            {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </div>
        <button type="button" className="link-btn" onClick={() => navigate(`/app/projects/${project.id}/work-items`)}>
          Open work items
        </button>
      </div>
      <div className="ds-screen">
        <ProjectSettings key={shellKey} {...(props as any)} />
      </div>
      {category === 'states' ? (
        <div className="card stack" style={{ gap: 12 }}>
          <div>
            <h2 className="card-title">Status display and colors</h2>
            <p className="card-sub">Choose accessible status colors from the predefined palette and control empty status visibility on the board.</p>
          </div>
          <label className="row" style={{ gap: 8 }}>
            <input
              type="checkbox"
              checked={alwaysShowStatuses}
              onChange={(e) => {
                const next = e.target.checked;
                setAlwaysShowStatuses(next);
                try {
                  localStorage.setItem(`plane:board:always-show-statuses:${project.id}`, String(next));
                } catch {
                  /* storage unavailable */
                }
              }}
            />
            Always show statuses even if empty
          </label>
          <div className="state-color-list">
            {states.map((state) => (
              <div key={state.id} className="state-color-row">
                <strong style={{ minWidth: 120, fontSize: 12 }}>{state.name}</strong>
                <span className="row" style={{ gap: 6, flexWrap: 'wrap' }}>
                  {STATUS_PALETTE.map((swatch) => (
                    <button
                      key={swatch.value}
                      type="button"
                      className="state-color-swatch"
                      style={{ background: swatch.value }}
                      aria-label={`${swatch.name} for ${state.name}`}
                      aria-pressed={state.color?.toLowerCase() === swatch.value}
                      onClick={async () => {
                        try {
                          const updated = await updateProjectState(workspaceSlug, project.id, state.id, { color: swatch.value });
                          setStates((prev) => prev.map((entry) => (entry.id === state.id ? { ...entry, ...updated, color: swatch.value } : entry)));
                        } catch (err) {
                          setFailure(err instanceof Error ? err.message : 'Could not update status color.');
                        }
                      }}
                    />
                  ))}
                </span>
              </div>
            ))}
          </div>
        </div>
      ) : null}
      {category === 'integrations' ? (
        <GitHubIntegrationPanel
          workspaceSlug={workspaceSlug}
          projectId={project.id}
          canManage={canManageGitHub}
        />
      ) : null}
    </div>
  );
}
