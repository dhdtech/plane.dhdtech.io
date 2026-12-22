/** Story data for LinksWidget. */
export const LINKS = [
  { id: 'l1', title: 'Design spec', url: 'https://example.com/spec', createdAt: '2026-03-01T10:00:00.000Z' },
  { id: 'l2', title: 'Rollout checklist', url: 'https://example.com/checklist', createdAt: '2026-03-02T10:00:00.000Z' },
];

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: { links: LINKS, cleared: false },
  loading: { loading: true },
  error: { error: 'Could not load links.' },
  empty: { links: [], cleared: false },
  'read-only': { readOnly: true },
  cleared: { links: [], cleared: true },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};

export const countriesArgs: Record<string, Record<string, unknown>> = {};

export const stressArgs: Record<string, Record<string, unknown>> = {};
