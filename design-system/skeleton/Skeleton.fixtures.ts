/**
 * Story data for Skeleton, filled by the model and read by the generated stories.
 */
export const stateArgs: Record<string, Record<string, unknown>> = {
  default: { variant: 'menu' },
  // A skeleton is the loading state; its play marks it (see Skeleton.plays.ts).
  loading: {},
  // The two shapes the graph family asks for: graph cards and legend rows.
  graph: { variant: 'graph' },
  legend: { variant: 'legend' },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {
  variant: { with: { variant: 'table' }, without: { variant: 'menu' } },
};

export const countriesArgs: Record<string, Record<string, unknown>> = {};

// Every declared part is text: none; placeholder bars never measure text.
export const stressArgs: Record<string, Record<string, unknown>> = {};

/** PRIM-08 named layout skeleton samples. */
export const layoutArgs: Record<string, Record<string, unknown>> = {
  list: { layout: 'list' },
  'kanban-columns': { layout: 'kanban-columns' },
  'calendar-grid': { layout: 'calendar-grid' },
  'gantt-rows': { layout: 'gantt-rows' },
  settings: { layout: 'settings' },
  pages: { layout: 'pages' },
  notifications: { layout: 'notifications' },
  'analytics-panels': { layout: 'analytics-panels' },
};
