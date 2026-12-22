/** Story data for Spinner -- the model fills it. The generated stories read these exports. */

/** The resting frame is already loading: indeterminate progress has no other state. */
export const stateArgs: Record<string, Record<string, unknown>> = {
  default: {},
  'loading': {},
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};

export const countriesArgs: Record<string, Record<string, unknown>> = {};

// Only non-string stress props live here; size and tone use sweep string data.
export const stressArgs: Record<string, Record<string, unknown>> = {};
