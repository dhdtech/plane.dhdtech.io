/** Story data for AccessSpecifier. */
import type { Option } from '../types';

const OPTIONS: Array<Option> = [
  { value: 'private', label: 'Private', icon: 'lock', disabled: false },
  { value: 'public', label: 'Public', icon: 'globe', disabled: false },
];

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: { options: OPTIONS, defaultValue: 'private', variant: 'web', ariaLabel: 'Comment access' },
  disabled: { options: OPTIONS, defaultValue: 'private', variant: 'web', disabled: true, ariaLabel: 'Comment access' },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};

export const countriesArgs: Record<string, Record<string, unknown>> = {};

export const stressArgs: Record<string, Record<string, unknown>> = {};
