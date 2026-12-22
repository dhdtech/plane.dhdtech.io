/** The eight named layout skeleton variants, in registry order. */
export const SKELETON_LAYOUT_VARIANTS = [
  'list',
  'kanban-columns',
  'calendar-grid',
  'gantt-rows',
  'settings',
  'pages',
  'notifications',
  'analytics-panels',
] as const;

/** One of the eight named layout skeletons. */
export type SkeletonLayout = (typeof SKELETON_LAYOUT_VARIANTS)[number];
