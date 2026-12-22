import { BillingPlans } from '@ds/billing-plans/BillingPlans';
import { stateArgs as BILLING_ARGS } from '@ds/billing-plans/BillingPlans.fixtures';
import { useApp } from '../app/context';
import { PageHeader } from '../components/ui';

export function BillingPage() {
  const { previewState } = useApp();
  const base = BILLING_ARGS.default as Record<string, unknown>;
  const props = {
    ...base,
    loading: previewState === 'loading',
    error: previewState === 'error',
    disabled: previewState === 'loading',
  };
  return (
    <div className="page">
      <PageHeader
        eyebrow="Billing"
        title="Billing & plans"
        subtitle="Choose the plan that fits your team. Upgrade, downgrade or switch billing frequency at any time."
      />
      <div className="ds-screen billing-view">
        <BillingPlans {...(props as any)} />
      </div>
    </div>
  );
}
