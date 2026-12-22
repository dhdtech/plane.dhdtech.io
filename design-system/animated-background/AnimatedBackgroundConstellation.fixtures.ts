// Story data for AnimatedBackgroundConstellation -- the model fills it. The generated stories read these exports and nothing else.
export const stateArgs: Record<string, Record<string, unknown>> = {
  default: {},
  'running': {},
  'paused': { paused: true },
  // static-frame is entered by the platform's prefers-reduced-motion setting, never by an arg:
  // the ReducedMotion story stubs the media query and proves the state there.
  'static-frame': {},
};
export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {
};
export const countriesArgs: Record<string, Record<string, unknown>> = {
};
export const stressArgs: Record<string, Record<string, unknown>> = {};
