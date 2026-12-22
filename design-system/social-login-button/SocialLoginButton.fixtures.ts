/**
 * Story data for SocialLoginButton -- the model fills it. The generated stories read these exports only.
 */
export const stateArgs: Record<string, Record<string, unknown>> = {
  // Google is the resting frame at its default appearance, intent and shape.
  default: { provider: 'google' },
  disabled: { disabled: true },
  // `focused` and `pressed` have no prop driver; their play tells the gesture.
  focused: {},
  pressed: {},
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {
  // Every provider file is placed here; `WithMark` is the optional `mark` part.
  mark: { with: {}, without: {} },
};
export const countriesArgs: Record<string, Record<string, unknown>> = {};

export const stressArgs: Record<string, Record<string, unknown>> = {
  'long-text': { provider: 'linkedin', intent: 'signIn' },
  emoji: { provider: 'github', intent: 'signUp' },
  diacritics: { provider: 'facebook', intent: 'signIn' },
  rtl: { provider: 'microsoft', intent: 'signIn' },
};
