/** Story data for CountChip; the generated stories read these exports only. */
import type { CountChipProps } from './CountChip';

const base: Record<string, unknown> = {
  count: 1234,
  compact: true,
  locale: 'en-US',
  label: null,
} satisfies Partial<CountChipProps>;

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: base,
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};
export const countriesArgs: Record<string, Record<string, unknown>> = {};
export const stressArgs: Record<string, Record<string, unknown>> = {
  'huge-number': { ...base, count: 1234567890 },
};
