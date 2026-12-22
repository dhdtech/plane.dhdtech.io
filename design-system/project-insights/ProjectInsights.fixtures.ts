/** Story data for ProjectInsights; the story generator reads these exports. */

export const insights = [
  { projectId: 'p-1', label: 'Payments', value: 8, max: 10 },
  { projectId: 'p-2', label: 'Onboarding', value: 6, max: 10 },
  { projectId: 'p-3', label: 'Reporting', value: 4, max: 10 },
];

export const projects = [
  { id: 'p-1', name: 'Payments', avatarSrc: null, lastActivity: '2026-03-12T10:30:00Z' },
  { id: 'p-2', name: 'Onboarding', avatarSrc: null, lastActivity: '2026-03-10T08:15:00Z' },
  { id: 'p-3', name: 'Reporting', avatarSrc: null, lastActivity: '2026-03-08T16:45:00Z' },
];

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: {
    title: 'Project insights',
    insights,
    projects,
    summary: 'Project health radar across payments, onboarding and reporting.',
    columns: 5,
    loading: false,
    error: null,
  },
  loading: { loading: true },
  error: { error: 'Could not load project insights.' },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};

export const countriesArgs: Record<string, Record<string, unknown>> = {};

export const stressArgs: Record<string, Record<string, unknown>> = {
  many: {
    ...stateArgs.default,
    insights: Array.from({ length: 12 }, (_, i) => ({ projectId: `p-${i}`, label: `Project ${i + 1}`, value: (i % 10) + 1 })),
    projects: Array.from({ length: 12 }, (_, i) => ({
      id: `p-${i}`,
      name: `Project ${i + 1}`,
      avatarSrc: null,
      lastActivity: '2026-03-12T10:30:00Z',
    })),
  },
  'long-text': { ...stateArgs.default, title: 'Project insights across a considerably longer workspace title that wraps' },
  emoji: { ...stateArgs.default, title: '📊 Project insights' },
  diacritics: { ...stateArgs.default, title: 'Insights do projeto — ação' },
  rtl: { ...stateArgs.default, title: 'رؤى المشروع' },
};
