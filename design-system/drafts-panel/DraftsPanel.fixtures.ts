/** Story data for DraftsPanel. */
export const DRAFTS = [
  {
    id: 'd1', title: 'Draft: billing migration', description: 'Migrate billing records', project: 'Web App',
    updatedAt: '2026-03-02T10:00:00.000Z', status: 'draft', moving: false, moveError: null, assetCount: 2,
  },
  {
    id: 'd2', title: 'Draft: payment retries', description: 'Retry failed payments', project: 'Mobile App',
    updatedAt: '2026-03-03T10:00:00.000Z', status: 'moving', moving: true, moveError: null, assetCount: 1,
  },
];

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: { drafts: DRAFTS, projectOptions: ['Web App', 'Mobile App'], draftEnabled: true, createMore: false },
  loading: { loading: true },
  error: { error: 'Could not load drafts.' },
  empty: { drafts: [] },
  cleared: { drafts: [], cleared: true },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};

export const countriesArgs: Record<string, Record<string, unknown>> = {};

export const stressArgs: Record<string, Record<string, unknown>> = {};
