/** Story data for EditionBadge; the generated stories read these exports only. */
import type { EditionBadgeProps } from './EditionBadge';

export const upgrades: Array<number> = [];
export const reset = () => {
  upgrades.length = 0;
};

export const onUpgrade = () => {
  upgrades.push(1);
};

const base: Record<string, unknown> = {
  edition: 'pro',
  upgrade: true,
  label: null,
  onUpgrade,
} satisfies Partial<EditionBadgeProps>;

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: base,
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};
export const countriesArgs: Record<string, Record<string, unknown>> = {};
export const stressArgs: Record<string, Record<string, unknown>> = {};
