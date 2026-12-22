/** Story data for MetricDataBadge; generated stories read these exports only. */

/** §22: the value is a NUMBER in the props and only becomes text at render, in the locale's money form. */
export const VALUE = 1284.5;
export const DELTA = 12;

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: {
    label: 'Cycle budget',
    value: VALUE,
    formatting: 'money',
    trend: 'up',
    delta: DELTA,
    icon: 'trending-up',
  },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {
  trend: { with: { trend: 'up', delta: DELTA }, without: {} },
  icon: { with: { icon: 'trending-up' }, without: {} },
  formatting: { with: { formatting: 'percentage', value: 42.5 }, without: {} },
};

/** A named country pins the money form to its own currency -- BR renders R$ in pt-BR, never a $. */
export const countriesArgs: Record<string, Record<string, unknown>> = {
  BR: { label: 'Orçamento do ciclo', value: VALUE, formatting: 'money', country: 'BR', trend: 'up', delta: DELTA },
};

// PROP -> KIND -> replacement value for one prop, never a whole arg object.
export const stressArgs: Record<string, Record<string, unknown>> = {
  label: {
    'long-text': 'Receita recorrente mensal da região sudeste — comparada com o mesmo período do ano anterior',
    emoji: '💸 Revenue',
    diacritics: 'Receita — ação',
    rtl: 'الإيرادات',
  },
  value: { 'huge-number': 1234567890.12 },
  delta: { 'huge-number': -987654321 },
};
