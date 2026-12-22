/** Story data for LayoutSkeleton; the generated stories read these exports only. */
import type { LayoutSkeletonProps } from './LayoutSkeleton';

const base: Record<string, unknown> = {
  layout: 'list',
  rows: 4,
  columns: 3,
  label: null,
} satisfies Partial<LayoutSkeletonProps>;

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: base,
  loading: {},
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};
export const countriesArgs: Record<string, Record<string, unknown>> = {};
export const stressArgs: Record<string, Record<string, unknown>> = {
  many: { ...base, layout: 'calendar-grid', rows: 6 },
};
