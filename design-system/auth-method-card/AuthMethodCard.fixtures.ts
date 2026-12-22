/** Story data for AuthMethodCard -- consumed by the generated stories. */
export const toggles: boolean[] = [];
export const configurations: string[] = [];

const base = {
  name: 'Single sign-on',
  description: 'Let members sign in through your identity provider.',
  configured: true,
  enabled: true,
  onEnabledChange: (enabled: boolean) => {
    toggles.push(enabled);
  },
  onConfigure: (name: string) => {
    configurations.push(name);
  },
};

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: base,
  configured: { ...base, configured: true, unconfigured: false, unavailable: false, disabled: false, enabled: false },
  unconfigured: { ...base, configured: false, unconfigured: true, unavailable: false, disabled: false, enabled: false },
  unavailable: { ...base, configured: false, unconfigured: false, unavailable: true, disabled: false, enabled: false },
  disabled: { ...base, configured: false, unconfigured: false, unavailable: false, disabled: true, enabled: false },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};
