/** Billing and plans UI: plan comparison cards, monthly/annual toggle, feature comparison, paywall and checkout states. */
import { Fragment, forwardRef, useState, type HTMLAttributes } from 'react';
import { Badge } from '../badge/Badge';
import { Button } from '../button/Button';
import { InlineAlert } from '../inline-alert/InlineAlert';
import { Skeleton } from '../skeleton/Skeleton';
import { translatorFor } from '../messages';

export type BillingFrequency = 'monthly' | 'annual';

export interface BillingFeature {
  id: string;
  label: string;
  included: boolean;
  detail?: string | null;
}

export interface BillingPlan {
  id: string;
  name: string;
  description?: string | null;
  monthlyPrice: number | null;
  annualPrice?: number | null;
  currency?: string;
  features?: Array<BillingFeature>;
  locked?: boolean;
  current?: boolean;
  badge?: string | null;
}

export interface BillingPlansProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title' | 'onSelect'> {
  plans?: Array<BillingPlan>;
  frequency?: BillingFrequency;
  onFrequencyChange?: (frequency: BillingFrequency) => void;
  selectedPlanId?: string | null;
  locale?: string;
  onSelectPlan?: (planId: string) => void;
  onUpgrade?: (planId: string) => void;
  onCheckout?: (planId: string) => void;
  paywall?: boolean;
  paywallMessage?: string;
  loading?: boolean;
  error?: boolean;
  disabled?: boolean;
  locked?: boolean;
}

const EN: Record<string, string> = {
  title: 'Plans and billing',
  monthly: 'Monthly',
  annual: 'Annual',
  frequencyLabel: 'Billing frequency',
  choosePlan: 'Choose plan',
  currentPlan: 'Current plan',
  upgrade: 'Upgrade',
  checkout: 'Continue to checkout',
  perMonth: '{price} / month',
  perYear: '{price} / year',
  customPrice: 'Custom',
  included: 'Included',
  notIncluded: 'Not included',
  lockedFeature: '{feature} is not included in this plan.',
  featureDetails: '{feature} details',
  comparison: 'Feature comparison',
  feature: 'Feature',
  paywallTitle: 'Upgrade to unlock this feature',
  paywallMessage: 'The selected feature is available on a higher plan. Upgrade to continue.',
  lockedPlan: 'This plan is locked. Upgrade to enable it.',
  selected: 'Selected plan: {plan}',
  noPlanSelected: 'No plan selected',
  loading: 'Loading plans',
  error: 'Could not load billing plans.',
  empty: 'No plans available',
  badgeCurrent: 'Current',
  annualSavings: 'Billed annually',
  plansLabel: 'Available plans',
};

const FOCUS =
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring focus-visible:ring-offset-[length:var(--focus-ring-offset)] focus-visible:ring-offset-surface-default';
const ROOT = 'flex w-full min-w-0 max-w-full flex-col gap-4 text-text-body';
const HEADER = 'flex w-full min-w-0 flex-wrap items-center justify-between gap-2';
const TITLE = 'm-0 text-heading font-semibold text-text-heading';
const FREQ = 'inline-flex gap-1 rounded-md border-[length:var(--border-width-hairline)] border-border-default p-1';
const FREQ_OPTION = `inline-flex min-h-[var(--component-field-height)] min-w-[var(--component-field-height)] items-center justify-center rounded-md px-3 text-body text-text-body aria-pressed:bg-surface-selected ${FOCUS}`;
const CONTENT = 'flex w-full min-w-0 flex-col gap-4';
const GRID = 'grid w-full min-w-0 grid-cols-1 gap-4 md:grid-cols-3';
const CARD = 'flex min-w-0 flex-col gap-3 rounded-lg border-[length:var(--border-width-hairline)] border-border-card bg-surface-raised p-4';
const CARD_NAME = 'm-0 text-body font-semibold text-text-heading';
const PRICE = 'text-heading font-semibold text-text-heading';
const MUTED = 'text-caption text-text-muted';
const LIST = 'm-0 flex w-full list-none flex-col gap-1 p-0';
const ROW = 'flex min-h-[var(--component-field-height)] w-full min-w-0 items-center justify-between gap-2';
const ACTIONS = 'flex w-full min-w-0 flex-wrap items-center gap-2';
const TABLE = 'w-full min-w-0 border-collapse text-body text-text-body';
const CELL = 'border-b-[length:var(--border-width-hairline)] border-border-default px-2 py-2 text-start align-top';
const RESTRICTED = 'flex w-full min-w-0 flex-wrap items-center justify-between gap-2 rounded-lg border-[length:var(--border-width-hairline)] border-border-card bg-surface-raised p-4';

/**
 * Format a numeric price per locale, never hand-built.
 * @param value - Numeric amount.
 * @param currency - ISO currency code.
 * @param locale - Optional locale.
 * @returns The formatted currency string.
 */
function formatPrice(value: number, currency: string, locale?: string): string {
  try {
    return new Intl.NumberFormat(locale, { style: 'currency', currency }).format(value);
  } catch {
    return `${currency} ${value}`;
  }
}

/**
 * Billing plans UI with comparison cards, feature table, paywall and billing-dependent actions.
 */
export const BillingPlans = forwardRef<HTMLDivElement, BillingPlansProps>(function BillingPlans(
  {
    plans = [],
    frequency: initialFrequency = 'monthly',
    onFrequencyChange,
    selectedPlanId,
    locale,
    onSelectPlan,
    onUpgrade,
    onCheckout,
    paywall = false,
    paywallMessage,
    loading = false,
    error = false,
    disabled = false,
    locked = false,
    className,
    ...rest
  },
  ref,
) {
  const source = translatorFor('billing-plans');
  const t = (key: string, params?: Record<string, string | number>) => {
    const v = source(key);
    if (v !== key) return source(key, params);
    let out = EN[key] ?? key;
    if (params) for (const [k, val] of Object.entries(params)) out = out.replaceAll(`{${k}}`, String(val));
    return out;
  };
  const states = [loading && 'loading', error && 'error', disabled && 'disabled', locked && 'locked', paywall && 'paywall'].filter(Boolean).join(' ');
  const [frequency, setFrequency] = useState<BillingFrequency>(initialFrequency);
  const [selected, setSelected] = useState<string | null>(() => selectedPlanId ?? plans.find((p) => p.current)?.id ?? null);
  const [expanded, setExpanded] = useState<Array<string>>([]);
  const blocked = disabled || loading;

  const featureRows: Array<{ id: string; label: string; detail: string | null }> = [];
  for (const plan of plans) {
    for (const feature of plan.features ?? []) {
      if (featureRows.some((row) => row.id === feature.id)) continue;
      const detail = plans
        .flatMap((p) => p.features ?? [])
        .find((f) => f.id === feature.id && f.detail)?.detail ?? null;
      featureRows.push({ id: feature.id, label: feature.label, detail });
    }
  }
  const selectedPlan = selected ? plans.find((p) => p.id === selected) ?? null : null;
  const checkedOut = selectedPlan && !selectedPlan.locked && !locked ? selectedPlan.id : null;

  const changeFrequency = (next: BillingFrequency) => {
    setFrequency(next);
    onFrequencyChange?.(next);
  };

  const toggleFeature = (id: string) => {
    setExpanded((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  return (
    <div
      {...rest}
      ref={ref}
      data-ui="billing-plans"
      data-part="root"
      data-state={states || undefined}
      data-frequency={frequency}
      role="region"
      aria-label={t('title')}
      aria-busy={loading || undefined}
      aria-disabled={disabled || undefined}
      className={[ROOT, className].filter(Boolean).join(' ')}
    >
      <header data-part="header" className={HEADER}>
        <h2 data-part="title" className={TITLE}>{t('title')}</h2>
        <div data-part="frequency-toggle" role="group" aria-label={t('frequencyLabel')} className={FREQ}>
          {(['monthly', 'annual'] as const).map((option) => (
            <button
              key={option}
              type="button"
              data-part="frequency-option"
              aria-pressed={frequency === option}
              disabled={blocked}
              className={FREQ_OPTION}
              onClick={() => changeFrequency(option)}
            >
              {option === 'monthly' ? t('monthly') : t('annual')}
            </button>
          ))}
        </div>
      </header>

      {loading ? <div data-part="skeleton" className="w-full"><Skeleton variant="kpi" /><span className="sr-only" role="status">{t('loading')}</span></div> : null}
      {error ? <InlineAlert tone="error" title={t('error')} /> : null}

      <div data-part="content" className={CONTENT}>
        <div data-part="paywall" hidden={!paywall} className={RESTRICTED} role="status">
          <InlineAlert tone="warning" title={t('paywallTitle')} description={paywallMessage ?? t('paywallMessage')} />
          <Button data-part="paywall-upgrade" disabled={disabled} onClick={() => onUpgrade?.(checkedOut ?? plans.find((p) => p.locked)?.id ?? '')}>
            {t('upgrade')}
          </Button>
        </div>

        {plans.length === 0 ? (
          <p className="m-0 text-body text-text-muted">{t('empty')}</p>
        ) : (
          <>
            <div data-part="plans" aria-label={t('plansLabel')} className={GRID}>
              {plans.map((plan) => {
                const price = frequency === 'monthly' ? plan.monthlyPrice : plan.annualPrice ?? plan.monthlyPrice;
                const currency = plan.currency ?? 'USD';
                const priceText =
                  price === null ? t('customPrice') : formatPrice(price, currency, locale);
                const isLocked = Boolean(plan.locked) || locked;
                return (
                  <article key={plan.id} data-part="plan-card" data-state={[plan.current && 'current', isLocked && 'locked'].filter(Boolean).join(' ') || undefined} className={CARD}>
                    <div className="flex w-full min-w-0 flex-wrap items-center justify-between gap-2">
                      <h3 data-part="plan-name" className={CARD_NAME}>{plan.name}</h3>
                      {plan.current || plan.badge ? (
                        <span data-part="plan-badge">
                          <Badge tone={plan.current ? 'success' : 'info'} label={plan.current ? t('badgeCurrent') : (plan.badge ?? '')} />
                        </span>
                      ) : null}
                    </div>
                    {plan.description ? <p className="m-0 text-body text-text-muted">{plan.description}</p> : null}
                    <span data-part="plan-price" className={PRICE}>
                      {price === null ? priceText : t(frequency === 'monthly' ? 'perMonth' : 'perYear', { price: priceText })}
                    </span>
                    {frequency === 'annual' ? <span className={MUTED}>{t('annualSavings')}</span> : null}
                    <ul data-part="plan-feature-list" className={LIST}>
                      {(plan.features ?? []).map((feature) => (
                        <li key={feature.id} data-part="plan-feature" className={ROW}>
                          <span>{feature.label}</span>
                          <span className={MUTED}>{feature.included ? t('included') : t('notIncluded')}</span>
                        </li>
                      ))}
                    </ul>
                    {isLocked ? <p className="m-0 text-caption text-text-muted">{t('lockedPlan')}</p> : null}
                    <div data-part="actions" className={ACTIONS}>
                      <Button
                        data-part="plan-action"
                        disabled={blocked || Boolean(plan.current)}
                        onClick={() => {
                          if (isLocked) {
                            onUpgrade?.(plan.id);
                            return;
                          }
                          setSelected(plan.id);
                          onSelectPlan?.(plan.id);
                        }}
                      >
                        {plan.current ? t('currentPlan') : isLocked ? t('upgrade') : t('choosePlan')}
                      </Button>
                    </div>
                  </article>
                );
              })}
            </div>

            <table data-part="comparison" aria-label={t('comparison')} className={TABLE}>
              <thead>
                <tr>
                  <th className={CELL} scope="col">{t('feature')}</th>
                  {plans.map((plan) => (
                    <th key={plan.id} className={CELL} scope="col">{plan.name}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {featureRows.map((feature) => {
                  const open = expanded.includes(feature.id);
                  return (
                    <Fragment key={feature.id}>
                      <tr data-part="feature-row">
                        <td className={CELL}>
                          <Button
                            variant="ghost"
                            data-part="feature-toggle"
                            aria-expanded={open}
                            aria-label={t('featureDetails', { feature: feature.label })}
                            disabled={!feature.detail}
                            onClick={() => toggleFeature(feature.id)}
                          >
                            {feature.label}
                          </Button>
                        </td>
                        {plans.map((plan) => {
                          const included = (plan.features ?? []).find((f) => f.id === feature.id)?.included ?? false;
                          return (
                            <td key={plan.id} data-part="feature-cell" className={CELL}>
                              {included ? (
                                <span aria-label={t('included')}>✓</span>
                              ) : (
                                <span className="flex flex-col gap-1">
                                  <Button
                                    data-part="feature-upgrade"
                                    disabled={blocked}
                                    onClick={() => onUpgrade?.(plan.id)}
                                  >
                                    {t('upgrade')}
                                  </Button>
                                  <span className={MUTED}>{t('lockedFeature', { feature: feature.label })}</span>
                                </span>
                              )}
                            </td>
                          );
                        })}
                      </tr>
                      {open && feature.detail ? (
                        <tr data-part="feature-detail">
                          <td className={CELL} colSpan={plans.length + 1}>{feature.detail}</td>
                        </tr>
                      ) : null}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </>
        )}

        <div data-part="summary" className={RESTRICTED}>
          <span className="text-body text-text-body">
            {selectedPlan ? t('selected', { plan: selectedPlan.name }) : t('noPlanSelected')}
          </span>
          <Button
            data-part="checkout"
            disabled={blocked || checkedOut === null}
            onClick={() => {
              if (checkedOut) onCheckout?.(checkedOut);
            }}
          >
            {t('checkout')}
          </Button>
        </div>
      </div>
    </div>
  );
});
