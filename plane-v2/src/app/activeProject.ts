import { useCallback, useEffect, useState } from 'react';
import type { PlaneProject } from '../api/types';
import { useApp } from './context';
import { parseProjectRoute } from './util';
import { usePlane } from './workspace';

export const LAST_PROJECT_KEY = 'plane:last-project-id';

const PROJECT_ACCENTS = ['#4f46e5', '#0ea5e9', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899'];

export function queryParam(path: string, name: string): string | null {
  const index = path.indexOf('?');
  if (index < 0) return null;
  try {
    return new URLSearchParams(path.slice(index + 1)).get(name);
  } catch {
    return null;
  }
}

export function readLastProjectId(): string | null {
  try {
    return window.localStorage.getItem(LAST_PROJECT_KEY);
  } catch {
    return null;
  }
}

export function persistActiveProjectId(projectId: string): void {
  try {
    window.localStorage.setItem(LAST_PROJECT_KEY, projectId);
  } catch {
    /* storage unavailable */
  }
}

export function getActiveProjectId(
  path: string,
  projects: readonly PlaneProject[],
  preferredLastProjectId?: string | null,
): string | null {
  if (!projects.length) return null;
  const known = (candidate: string | null | undefined): string | null => {
    if (!candidate) return null;
    return projects.some((project) => project.id === candidate) ? candidate : null;
  };
  return (
    known(parseProjectRoute(path).projectId) ??
    known(queryParam(path, 'project')) ??
    known(preferredLastProjectId) ??
    known(readLastProjectId()) ??
    projects[0].id
  );
}

export function projectAccent(project: Pick<PlaneProject, 'id' | 'identifier'>): string {
  const seed = project.identifier || project.id || '';
  let hash = 0;
  for (let index = 0; index < seed.length; index += 1) {
    hash = (hash * 31 + seed.charCodeAt(index)) >>> 0;
  }
  return PROJECT_ACCENTS[hash % PROJECT_ACCENTS.length];
}

export function projectInitials(project: Pick<PlaneProject, 'name' | 'identifier'>): string {
  const identifier = (project.identifier ?? '').trim();
  if (identifier) return identifier.slice(0, 3).toUpperCase();
  const words = (project.name ?? '').trim().split(/\s+/).filter(Boolean);
  if (!words.length) return 'PR';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[words.length - 1][0]}`.toUpperCase();
}

/**
 * Project id for project-scoped pages: ?project= (or route) -> persisted last project -> first project.
 * Selecting a project persists it and mirrors it into the URL so the shell rail and topbar stay in sync.
 */
export function useSelectedProjectId(): [string, (projectId: string) => void] {
  const { path, navigate } = useApp();
  const { projects, user } = usePlane();
  const activeId = getActiveProjectId(path, projects, user?.last_project_id) ?? '';
  const [projectId, setProjectId] = useState(activeId);

  useEffect(() => {
    setProjectId((current) => (activeId && activeId !== current ? activeId : current));
  }, [activeId]);

  const selectProject = useCallback(
    (nextId: string) => {
      setProjectId(nextId);
      persistActiveProjectId(nextId);
      const pathname = path.split('?')[0];
      const params = new URLSearchParams(path.includes('?') ? path.slice(path.indexOf('?') + 1) : '');
      params.set('project', nextId);
      navigate(`${pathname}?${params.toString()}`, { replace: true });
    },
    [path, navigate],
  );

  return [projectId, selectProject];
}
