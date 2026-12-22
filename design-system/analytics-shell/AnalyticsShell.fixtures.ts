/** Story data for AnalyticsShell; the story generator reads these exports. */

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: {
    title: 'Analytics',
    subtitle: 'Workspace overview for the current cycle.',
    headerActions: 'Export',
    tabs: [
      { value: 'overview', label: 'Overview', content: 'Overview analytics panel.' },
      { value: 'work-items', label: 'Work items', content: 'Work items analytics panel.' },
    ],
    tab: 'overview',
    sections: [
      {
        id: 'summary',
        title: 'Summary',
        description: 'Key delivery metrics for the selected scope.',
        actions: 'Filters',
        content: 'Section analytics content.',
      },
    ],
    loading: false,
    error: null,
  },
  loading: { loading: true },
  error: { error: 'Could not load analytics.' },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};

export const countriesArgs: Record<string, Record<string, unknown>> = {};

export const tabLoadingArgs: Record<string, unknown> = {
  ...stateArgs.default,
  tabs: [
    { value: 'overview', label: 'Overview', content: 'Overview panel.' },
    { value: 'work-items', label: 'Work items', content: 'Work items panel.', loading: true },
  ],
  tab: 'work-items',
};

export const stressArgs: Record<string, Record<string, unknown>> = {
  one: { ...stateArgs.default, tabs: [stateArgs.default.tabs && (stateArgs.default.tabs as Array<Record<string, unknown>>)[0]], sections: [] },
  many: {
    ...stateArgs.default,
    tabs: Array.from({ length: 12 }, (_, i) => ({ value: `tab-${i}`, label: `Analytics tab ${i + 1}`, content: `Panel ${i + 1}` })),
    sections: Array.from({ length: 8 }, (_, i) => ({ id: `s-${i}`, title: `Section ${i + 1}`, content: `Content ${i + 1}` })),
  },
  'long-text': { ...stateArgs.default, title: 'Workspace analytics with a considerably longer title that has to wrap' },
  emoji: { ...stateArgs.default, title: '📊 Analytics' },
  diacritics: { ...stateArgs.default, title: 'Análise de entregas — ação' },
  rtl: { ...stateArgs.default, title: 'تحليلات مساحة العمل' },
};
