/** Story data for MentionView. */
const base = {
  label: 'Ana Ribeiro',
  subtitle: 'ana.ribeiro@example.com',
  kind: 'user' as const,
  avatar: 'https://example.com/avatar.png',
  icon: null,
  removable: true,
  selected: false,
};

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: base,
  selected: { ...base, selected: true },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};

export const countriesArgs: Record<string, Record<string, unknown>> = {};

export const stressArgs: Record<string, Record<string, unknown>> = {
  entity: { ...base, label: 'Northwind', subtitle: 'Customer entity', kind: 'entity', avatar: null, icon: 'building' },
  'work-item': { ...base, label: 'PLANE-4 Rich text editors', subtitle: 'In progress', kind: 'work-item', avatar: null },
};
