/** Story data for BillingPlans. */
const noop = () => undefined;

const FEATURES = {
  core: { id: 'core', label: 'Core issue tracking', detail: 'Unlimited issues, cycles and modules.' },
  automation: { id: 'automation', label: 'Automation rules', detail: 'Auto-archive and auto-close rules.' },
  sso: { id: 'sso', label: 'SSO and SCIM', detail: 'SAML single sign-on with directory sync.' },
};

const base = {
  plans: [
    {
      id: 'free',
      name: 'Free',
      description: 'For small teams getting started.',
      monthlyPrice: 0,
      annualPrice: 0,
      currency: 'USD',
      features: [
        { ...FEATURES.core, included: true },
        { ...FEATURES.automation, included: false },
        { ...FEATURES.sso, included: false },
      ],
      locked: false,
      current: false,
    },
    {
      id: 'pro',
      name: 'Pro',
      description: 'For growing product teams.',
      monthlyPrice: 12,
      annualPrice: 120,
      currency: 'USD',
      features: [
        { ...FEATURES.core, included: true },
        { ...FEATURES.automation, included: true },
        { ...FEATURES.sso, included: false },
      ],
      locked: false,
      current: true,
      badge: 'Most popular',
    },
    {
      id: 'enterprise',
      name: 'Enterprise',
      description: 'Advanced security and controls.',
      monthlyPrice: null,
      annualPrice: null,
      currency: 'USD',
      features: [
        { ...FEATURES.core, included: true },
        { ...FEATURES.automation, included: true },
        { ...FEATURES.sso, included: true },
      ],
      locked: true,
      current: false,
    },
  ],
  frequency: 'monthly',
  selectedPlanId: 'pro',
  locale: 'en-US',
  paywall: false,
  loading: false,
  error: false,
  disabled: false,
  locked: false,
  onFrequencyChange: noop,
  onSelectPlan: noop,
  onUpgrade: noop,
  onCheckout: noop,
};

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: base,
  loading: { loading: true },
  error: { error: true },
  disabled: { disabled: true },
  locked: { locked: true },
  paywall: { paywall: true },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};
export const stressArgs: Record<string, Record<string, unknown>> = {};
