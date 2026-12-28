import { useCallback, useEffect, useMemo, useState } from 'react';
import { ProfilePages } from '@ds/profile-pages/ProfilePages';
import { useApp } from '../app/context';
import { issueKey, priorityLabel, userName } from '../app/util';
import { usePlane } from '../app/workspace';
import { loadAllProjectCores, type ProjectCore } from '../api/data';
import type { PlaneIssue, PlaneProject } from '../api/types';
import { ErrorBlock, LoadingBlock } from '../components/ui';
import { TicketTypeIcon } from '../components/TicketTypeIcon';
import { ApiTokensPanel, ChangePasswordPanel, NotificationPreferencesPanel } from '../components/ProfileSettingsPanels';

export function ProfilePage() {
  const { previewState, setPreviewState } = useApp();
  const { user, workspace, projects, ticketTypesById, refresh } = usePlane();
  const [activeSection, setActiveSection] = useState('profile');
  const [cores, setCores] = useState<Array<{ project: PlaneProject; core: ProjectCore }>>([]);
  const [loading, setLoading] = useState(true);
  const [failure, setFailure] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!workspace || !projects.length) {
      setCores([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setFailure(null);
    try {
      setCores(await loadAllProjectCores(workspace.slug, projects));
    } catch (err) {
      setFailure(err instanceof Error ? err.message : 'Could not load profile data.');
    } finally {
      setLoading(false);
    }
  }, [workspace, projects]);

  useEffect(() => {
    void load();
  }, [load]);

  const myIssues = useMemo(() => {
    if (!user) return [] as Array<{ project: PlaneProject; issue: PlaneIssue; stateName: string }>;
    const rows: Array<{ project: PlaneProject; issue: PlaneIssue; stateName: string }> = [];
    for (const { project, core } of cores) {
      const stateMap = new Map(core.states.map((s) => [s.id, s]));
      for (const issue of core.issues) {
        if ((issue.assignee_ids ?? []).includes(user.id) || issue.created_by === user.id) {
          rows.push({ project, issue, stateName: stateLabel(stateMap.get(issue.state_id)) });
        }
      }
    }
    return rows.sort((a, b) => new Date(b.issue.updated_at).getTime() - new Date(a.issue.updated_at).getTime());
  }, [cores, user]);

  const assigned = myIssues.filter((row) => (row.issue.assignee_ids ?? []).includes(user?.id ?? ''));
  const completedCount = assigned.filter((row) => row.issue.state__group === 'completed').length;
  const pendingCount = assigned.filter((row) => row.issue.state__group !== 'completed' && row.issue.state__group !== 'cancelled').length;

  const stateOrder = useMemo(() => {
    const order = new Map<string, number>();
    let index = 0;
    for (const { core } of cores) {
      for (const state of core.states) {
        if (!order.has(state.name)) order.set(state.name, index++);
      }
    }
    return order;
  }, [cores]);

  const stateDistribution = useMemo(() => {
    const counts = new Map<string, number>();
    for (const row of assigned) counts.set(row.stateName, (counts.get(row.stateName) ?? 0) + 1);
    return Array.from(counts.entries())
      .sort((a, b) => (stateOrder.get(a[0]) ?? Number.MAX_SAFE_INTEGER) - (stateOrder.get(b[0]) ?? Number.MAX_SAFE_INTEGER))
      .map(([label, count]) => ({ label, count }));
  }, [assigned, stateOrder]);

  const priorityDistribution = useMemo(() => {
    const counts = new Map<string, number>();
    for (const row of assigned) {
      const label = priorityLabel(row.issue.priority);
      counts.set(label, (counts.get(label) ?? 0) + 1);
    }
    return Array.from(counts.entries()).map(([label, count]) => ({ label, count }));
  }, [assigned]);

  const roleName = workspace?.role === 20 ? 'Workspace admin' : workspace?.role === 15 ? 'Workspace member' : 'Workspace guest';

  const props = useMemo(
    () => ({
      mode: 'page',
      profile: {
        name: userName(user),
        email: user?.email ?? '',
        avatarUrl: user?.avatar_url ?? null,
        title: roleName,
        timezone: workspace?.timezone || user?.user_timezone || 'UTC',
        joinedAt: user?.date_joined ?? new Date().toISOString(),
      },
      activeSection,
      stats: [
        { id: 's1', label: 'Issues assigned', value: assigned.length },
        { id: 's2', label: 'Completed', value: completedCount },
        { id: 's3', label: 'Projects', value: projects.length },
        { id: 's4', label: 'Open assigned', value: pendingCount },
      ],
      activity: assigned.slice(0, 12).map(({ project, issue, stateName }) => ({
        id: issue.id,
        title: `${issueKey(project, issue)} · ${issue.name} — ${stateName}`,
        timestamp: issue.updated_at,
        project: project.name,
        icon: <TicketTypeIcon typeId={issue.type_id} ticketTypesById={ticketTypesById} size={14} />,
      })),
      empty: assigned.length === 0,
      workload: [
        { label: 'Assigned', count: assigned.length },
        { label: 'In progress', count: assigned.filter((row) => row.issue.state__group === 'started').length },
      ],
      stateDistribution: stateDistribution.length ? stateDistribution : [{ label: 'No work items', count: 0 }],
      priorityDistribution: priorityDistribution.length ? priorityDistribution : [{ label: 'None', count: 0 }],
      notificationPreferences: [],
      notificationForm: <NotificationPreferencesPanel />,
      securityForm: (
        <ChangePasswordPanel
          isPasswordAutoset={user?.is_password_autoset}
          onChanged={() => { void refresh(); }}
        />
      ),
      apiTokenForm: <ApiTokensPanel />,
      loading,
      error: Boolean(failure),
      disabled: false,
      onSectionChange: setActiveSection,
      onDownloadActivity: () => undefined,
      onToggleNotification: () => undefined,
      onClose: () => undefined,
    }),
    [user, workspace, roleName, activeSection, assigned, completedCount, pendingCount, projects.length, stateDistribution, priorityDistribution, loading, failure, ticketTypesById, refresh],
  );

  if (previewState === 'loading' || loading) {
    return (
      <div className="page">
        <LoadingBlock label="Loading profile…" rows={6} />
      </div>
    );
  }

  if (previewState === 'error' || failure) {
    return (
      <div className="page">
        <ErrorBlock message={failure ?? 'Could not load your profile.'} onRetry={() => { setPreviewState('ready'); void load(); }} />
      </div>
    );
  }

  return (
    <div className="page">
      <div className="ds-screen">
        <ProfilePages {...(props as any)} />
      </div>
    </div>
  );
}

function stateLabel(state: { name: string } | undefined): string {
  return state?.name ?? 'Backlog';
}
