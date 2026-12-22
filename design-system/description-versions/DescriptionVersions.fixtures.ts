/** Story data for DescriptionVersions. */
export const VERSIONS = [
  { id: 'v1', author: 'Dana Alves', createdAt: '2026-03-01T10:00:00.000Z', summary: 'Initial description' },
  { id: 'v2', author: 'Rui Pinto', createdAt: '2026-03-02T10:00:00.000Z', summary: 'Clarified acceptance criteria', current: true },
];

export const ACTIVITY = {
  id: 'a1', actor: 'Dana Alves', createdAt: '2026-03-02T11:00:00.000Z', assetIds: ['asset-1'],
  text: 'Restored description with uploaded attachment',
};

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: { versions: VERSIONS, description: 'Current description', activity: ACTIVITY, mode: 'modal' },
  open: { open: true, mode: 'dropdown' },
  loading: { loading: true },
  error: { error: 'Could not load description versions.' },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};

export const countriesArgs: Record<string, Record<string, unknown>> = {};

export const stressArgs: Record<string, Record<string, unknown>> = {};
