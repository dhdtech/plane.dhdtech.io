/** Story data for ProjectsView. */
import type { Option } from '../types';
import type { ProjectCardItem } from './ProjectsView';

export const MEMBERS: Option[] = [
  { value: 'Dana Alves', label: 'Dana Alves' },
  { value: 'Rui Pinto', label: 'Rui Pinto' },
  { value: 'Inês Costa', label: 'Inês Costa' },
];

export const ACCESS: Option[] = [
  { value: 'workspace', label: 'Workspace' },
  { value: 'private', label: 'Private' },
];

export const NETWORKS: Option[] = [
  { value: 'github', label: 'GitHub' },
  { value: 'linear', label: 'Linear' },
];

export const PROJECTS: ProjectCardItem[] = [
  {
    id: 'p1', name: 'Billing revamp', identifier: 'BILL', description: 'Billing migration and invoicing',
    cover: 'https://example.com/cover.png', logo: 'https://example.com/logo.png', network: 'github',
    memberDefaults: ['Dana Alves', 'Rui Pinto'], role: 'admin', access: 'workspace', published: true,
    joined: true, status: 'published',
  },
  {
    id: 'p2', name: 'Onboarding', identifier: 'ONBO', description: null, cover: null, logo: null,
    network: 'linear', memberDefaults: ['Rui Pinto'], role: 'member', access: 'private', published: false,
    joined: false, status: 'draft',
  },
];

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: {
    id: 'projects-default', projects: PROJECTS, permission: 'full', memberOptions: MEMBERS,
    accessOptions: ACCESS, networkOptions: NETWORKS, loading: false, error: null, saving: false,
    failed: false, success: false, conflict: false,
  },
  'read-only': { id: 'projects-read-only', permission: 'read' },
  loading: { id: 'projects-loading', loading: true },
  empty: { id: 'projects-empty', projects: [] },
  error: { id: 'projects-error', error: 'Could not load projects.' },
  saving: { id: 'projects-saving', saving: true },
  failed: { id: 'projects-failed', failed: true },
  success: { id: 'projects-success', success: true },
  conflicted: { id: 'projects-conflicted', conflict: true },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};
export const countriesArgs: Record<string, Record<string, unknown>> = {};
export const stressArgs: Record<string, Record<string, unknown>> = {};
