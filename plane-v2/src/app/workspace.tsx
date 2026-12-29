import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { apiGet, apiPatch, signIn as apiSignIn, signOut as apiSignOut } from '../api/client';
import { getTicketTypes, getWorkspaceMembers } from '../api/data';
import type { PlaneProject, PlaneTicketType, PlaneUser, PlaneWorkspace, PlaneWorkspaceMember } from '../api/types';

interface PlaneWorkspaceContextValue {
  sessionLoading: boolean;
  authenticated: boolean;
  user: PlaneUser | null;
  workspaces: PlaneWorkspace[];
  workspace: PlaneWorkspace | null;
  projects: PlaneProject[];
  members: PlaneWorkspaceMember[];
  membersById: Record<string, PlaneWorkspaceMember>;
  ticketTypes: PlaneTicketType[];
  ticketTypesById: Record<string, PlaneTicketType>;
  refreshing: boolean;
  error: string | null;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  refresh: () => Promise<void>;
  setProjects: (updater: PlaneProject[] | ((previous: PlaneProject[]) => PlaneProject[])) => void;
  switchWorkspace: (workspace: PlaneWorkspace) => Promise<void>;
  recordLastProject: (projectId: string) => void;
}

const PlaneWorkspaceContext = createContext<PlaneWorkspaceContextValue>({
  sessionLoading: true,
  authenticated: false,
  user: null,
  workspaces: [],
  workspace: null,
  projects: [],
  members: [],
  membersById: {},
  ticketTypes: [],
  ticketTypesById: {},
  refreshing: false,
  error: null,
  signIn: async () => undefined,
  signOut: async () => undefined,
  refresh: async () => undefined,
  setProjects: () => undefined,
  switchWorkspace: async () => undefined,
  recordLastProject: () => undefined,
});

export function usePlane(): PlaneWorkspaceContextValue {
  return useContext(PlaneWorkspaceContext);
}

export function PlaneWorkspaceProvider({ children }: { children: ReactNode }) {
  const [sessionLoading, setSessionLoading] = useState(true);
  const [user, setUser] = useState<PlaneUser | null>(null);
  const [workspaces, setWorkspaces] = useState<PlaneWorkspace[]>([]);
  const [workspace, setWorkspace] = useState<PlaneWorkspace | null>(null);
  const [projects, setProjectsState] = useState<PlaneProject[]>([]);
  const [members, setMembers] = useState<PlaneWorkspaceMember[]>([]);
  const [ticketTypes, setTicketTypes] = useState<PlaneTicketType[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const userRef = useRef<PlaneUser | null>(null);
  const lastRequestedRef = useRef<string | null>(null);
  const lastProjectTimerRef = useRef<number | null>(null);
  const workspaceRequestRef = useRef(0);
  userRef.current = user;

  useEffect(
    () => () => {
      if (lastProjectTimerRef.current !== null) window.clearTimeout(lastProjectTimerRef.current);
    },
    [],
  );

  const loadWorkspaceData = useCallback(async (target: PlaneWorkspace) => {
    const requestId = ++workspaceRequestRef.current;
    const projectPromise = apiGet<PlaneProject[]>(`/api/workspaces/${target.slug}/projects/`);
    const memberPromise = getWorkspaceMembers(target.slug).catch(() => [] as PlaneWorkspaceMember[]);
    const ticketTypePromise = getTicketTypes(target.slug).catch(() => [] as PlaneTicketType[]);
    memberPromise.then((memberList) => {
      if (workspaceRequestRef.current === requestId) setMembers(memberList);
    });
    ticketTypePromise.then((ticketTypeList) => {
      if (workspaceRequestRef.current === requestId) {
        setTicketTypes(ticketTypeList.filter((type) => !type.is_deleted && type.is_active !== false));
      }
    });
    const projectList = await projectPromise;
    if (workspaceRequestRef.current !== requestId) return;
    setWorkspace(target);
    setProjectsState(projectList);
  }, []);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    setError(null);
    try {
      const [me, workspaceList] = await Promise.all([
        apiGet<PlaneUser>('/api/users/me/'),
        apiGet<PlaneWorkspace[]>('/api/users/me/workspaces/'),
      ]);
      setUser(me);
      setWorkspaces(workspaceList);
      const current = workspaceList.find((w) => w.slug === workspace?.slug) ?? workspaceList[0] ?? null;
      if (current) await loadWorkspaceData(current);
      else {
        setWorkspace(null);
        setProjectsState([]);
        setMembers([]);
        setTicketTypes([]);
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Could not load your workspace.';
      setError(message);
    } finally {
      setRefreshing(false);
    }
  }, [loadWorkspaceData, workspace?.slug]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [me, workspaceList] = await Promise.all([
          apiGet<PlaneUser>('/api/users/me/'),
          apiGet<PlaneWorkspace[]>('/api/users/me/workspaces/'),
        ]);
        if (!active) return;
        setUser(me);
        setWorkspaces(workspaceList);
        const current = workspaceList[0] ?? null;
        if (current) {
          await loadWorkspaceData(current);
        } else {
          setWorkspace(null);
          setProjectsState([]);
          setMembers([]);
          setTicketTypes([]);
        }
      } catch {
        if (active) {
          workspaceRequestRef.current += 1;
          setUser(null);
          setWorkspace(null);
          setWorkspaces([]);
          setProjectsState([]);
          setMembers([]);
          setTicketTypes([]);
        }
      } finally {
        if (active) setSessionLoading(false);
      }
    })();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const signIn = useCallback(
    async (email: string, password: string) => {
      setError(null);
      const me = await apiSignIn(email, password);
      const typedUser = me as unknown as PlaneUser;
      const workspaceList = await apiGet<PlaneWorkspace[]>('/api/users/me/workspaces/');
      const current = workspaceList[0] ?? null;
      if (current) {
        await loadWorkspaceData(current);
      } else {
        setWorkspace(null);
        setProjectsState([]);
        setMembers([]);
        setTicketTypes([]);
      }
      setWorkspaces(workspaceList);
      setUser(typedUser);
    },
    [loadWorkspaceData],
  );

  const recordLastProject = useCallback((projectId: string) => {
    if (!projectId) return;
    const current = userRef.current;
    if (current?.last_project_id === projectId || lastRequestedRef.current === projectId) return;
    lastRequestedRef.current = projectId;
    setUser((previous) => (previous ? { ...previous, last_project_id: projectId } : previous));
    if (lastProjectTimerRef.current !== null) window.clearTimeout(lastProjectTimerRef.current);
    lastProjectTimerRef.current = window.setTimeout(() => {
      lastProjectTimerRef.current = null;
      void apiPatch('/api/users/me/profile/', { last_project_id: projectId }).catch(() => undefined);
    }, 300);
  }, []);

  const signOut = useCallback(async () => {
    await apiSignOut();
    workspaceRequestRef.current += 1;
    if (lastProjectTimerRef.current !== null) {
      window.clearTimeout(lastProjectTimerRef.current);
      lastProjectTimerRef.current = null;
    }
    lastRequestedRef.current = null;
    setUser(null);
    setWorkspaces([]);
    setWorkspace(null);
    setProjectsState([]);
    setMembers([]);
    setTicketTypes([]);
    setError(null);
  }, []);

  const switchWorkspace = useCallback(
    async (target: PlaneWorkspace) => {
      setRefreshing(true);
      try {
        await loadWorkspaceData(target);
      } finally {
        setRefreshing(false);
      }
    },
    [loadWorkspaceData],
  );

  const setProjects = useCallback(
    (updater: PlaneProject[] | ((previous: PlaneProject[]) => PlaneProject[])) => {
      setProjectsState((previous) => (typeof updater === 'function' ? updater(previous) : updater));
    },
    [],
  );

  const membersById = useMemo(() => {
    const map: Record<string, PlaneWorkspaceMember> = {};
    for (const entry of members) map[entry.member.id] = entry;
    return map;
  }, [members]);

  const ticketTypesById = useMemo(() => {
    const map: Record<string, PlaneTicketType> = {};
    for (const type of ticketTypes) map[type.id] = type;
    return map;
  }, [ticketTypes]);

  const value = useMemo(
    () => ({
      sessionLoading,
      authenticated: Boolean(user),
      user,
      workspaces,
      workspace,
      projects,
      members,
      membersById,
      ticketTypes,
      ticketTypesById,
      refreshing,
      error,
      signIn,
      signOut,
      refresh,
      setProjects,
      switchWorkspace,
      recordLastProject,
    }),
    [sessionLoading, user, workspaces, workspace, projects, members, membersById, ticketTypes, ticketTypesById, refreshing, error, signIn, signOut, refresh, setProjects, switchWorkspace, recordLastProject],
  );

  return <PlaneWorkspaceContext.Provider value={value}>{children}</PlaneWorkspaceContext.Provider>;
}
