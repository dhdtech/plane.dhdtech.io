/**
 * Story data for SocialLoginGroup; the generated stories read these exports and nothing else.
 */
export const stateArgs: Record<string, Record<string, unknown>> = {
  // Five of six providers; Facebook excluded by its declared 4.23:1 contrast exception.
  default: {
    providers: [{ id: 'google' }, { id: 'microsoft' }, { id: 'apple' }, { id: 'github' }, { id: 'linkedin' }],
  },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};

export const countriesArgs: Record<string, Record<string, unknown>> = {};

export const stressArgs: Record<string, Record<string, unknown>> = {};
