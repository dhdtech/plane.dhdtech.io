/** Story data for PermissionMatrix; the generated stories read these exports only. */
import type { Grant } from '../core/permission-matrix/core';
import type { Option, RecordRef } from '../types';
import type { PermissionMatrixProps } from './PermissionMatrix';

export const ROLE: RecordRef = { id: 'role-editor', kind: 'record', label: 'Editor' };

export const RESOURCES: RecordRef[] = [
  { id: 'invoices', kind: 'record', label: 'Invoices' },
  { id: 'customers', kind: 'record', label: 'Customers' },
  { id: 'reports', kind: 'record', label: 'Reports' },
];

export const PERMISSIONS: Option[] = [
  { value: 'view', label: 'View' },
  { value: 'create', label: 'Create' },
  { value: 'update', label: 'Update' },
  { value: 'delete', label: 'Delete' },
];

/** `invoices` carries one grant that comes from a parent group: inherited is never flattened into explicit. */
export const GRANTS: Grant[] = [
  { resourceId: 'invoices', permission: 'view', state: 'granted', inheritedFrom: null },
  { resourceId: 'invoices', permission: 'create', state: 'denied', inheritedFrom: null },
  { resourceId: 'invoices', permission: 'update', state: 'inherited', inheritedFrom: 'Records group' },
  { resourceId: 'invoices', permission: 'delete', state: 'denied', inheritedFrom: null },
  { resourceId: 'customers', permission: 'view', state: 'granted', inheritedFrom: null },
  { resourceId: 'customers', permission: 'create', state: 'denied', inheritedFrom: null },
  { resourceId: 'customers', permission: 'update', state: 'denied', inheritedFrom: null },
  { resourceId: 'customers', permission: 'delete', state: 'denied', inheritedFrom: null },
  { resourceId: 'reports', permission: 'view', state: 'granted', inheritedFrom: null },
  { resourceId: 'reports', permission: 'create', state: 'granted', inheritedFrom: null },
  { resourceId: 'reports', permission: 'update', state: 'denied', inheritedFrom: null },
  { resourceId: 'reports', permission: 'delete', state: 'denied', inheritedFrom: null },
];

/** Resolves immediately; the save succeeds. */
export const onSave = async (): Promise<void> => {};
/** Never resolves: the frame stays saving. */
export const pendingSave = (): Promise<void> => new Promise<void>(() => {});

/** The payload the page sends the instant another session moved `invoices|create` under an open draft:
 *  the same grant set with that one server value flipped. */
export const GRANTS_MOVED: Grant[] = GRANTS.map((g) =>
  g.resourceId === 'invoices' && g.permission === 'create' ? { ...g, state: 'granted' } : g);

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: { id: 'pm-default', role: ROLE, resources: RESOURCES, permissions: PERMISSIONS, grants: GRANTS, onSave } satisfies Partial<PermissionMatrixProps>,
  // Distinct id per frame: view state persists under ui:permission-matrix:view:<id>.
  'loading': { id: 'pm-loading', status: ['loading'] },
  'empty': { id: 'pm-empty', resources: [] },
  'error': { id: 'pm-error', status: ['error'] },
  'checked': { id: 'pm-checked' },
  'mixed': { id: 'pm-mixed' },
  'dirty': { id: 'pm-dirty' },
  'saving': { id: 'pm-saving', onSave: pendingSave },
  'committed': { id: 'pm-committed' },
  // conflicted/changed: host channel reports them, like loading; no prop driver.
  'conflicted': { id: 'pm-conflicted', status: ['conflicted'] },
  'added': { id: 'pm-added' },
  'removed': { id: 'pm-removed' },
  'changed': { id: 'pm-changed', status: ['changed'] },
  'unchanged': { id: 'pm-unchanged' },
  'read-only': { id: 'pm-read-only', status: ['read-only'] },
  'disabled': { id: 'pm-disabled', status: ['disabled'] },
  'selected': { id: 'pm-selected' },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};
export const countriesArgs: Record<string, Record<string, unknown>> = {};
export const stressArgs: Record<string, Record<string, unknown>> = {};
// Fixture API base; this matrix issues no request, so no MSW handler answers it.
export const apiBase = '/api';
export const handlers: Record<string, unknown[]> = { data: [], loading: [], empty: [], error: [] };
