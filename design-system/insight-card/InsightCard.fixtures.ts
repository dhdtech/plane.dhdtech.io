/** Story data for InsightCard; the story generator reads these exports. */

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: {
    label: 'Completed work items',
    value: 128,
    formatting: 'number',
    size: 'md',
    trend: 12,
    trendVariant: 'simple',
    trendIconVisible: true,
    status: 'on-track',
    layout: 'card',
    loading: false,
  },
  loading: { loading: true },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};

export const countriesArgs: Record<string, Record<string, unknown>> = {};

export const variantArgs: Record<string, Record<string, unknown>> = {
  simple: { ...stateArgs.default, trendVariant: 'simple' },
  outlined: { ...stateArgs.default, trendVariant: 'outlined' },
  tinted: { ...stateArgs.default, trendVariant: 'tinted' },
};

export const sizeArgs: Record<string, Record<string, unknown>> = {
  xs: { ...stateArgs.default, size: 'xs' },
  sm: { ...stateArgs.default, size: 'sm' },
  md: { ...stateArgs.default, size: 'md' },
  lg: { ...stateArgs.default, size: 'lg' },
};

export const statusArgs: Record<string, Record<string, unknown>> = {
  'on-track': { ...stateArgs.default, status: 'on-track' },
  'off-track': { ...stateArgs.default, status: 'off-track', trend: -4 },
  'at-risk': { ...stateArgs.default, status: 'at-risk', trend: -18 },
};

export const gridArgs: Record<string, unknown> = { ...stateArgs.default, layout: 'grid' };

export const stressArgs: Record<string, Record<string, unknown>> = {
  'long-text': { ...stateArgs.default, label: 'Work items completed within the committed cycle scope across all selected projects' },
  'huge-number': { ...stateArgs.default, value: 1234567890.12 },
  emoji: { ...stateArgs.default, label: '📈 Completed work items' },
  diacritics: { ...stateArgs.default, label: 'Itens concluídos — ação' },
  rtl: { ...stateArgs.default, label: 'عناصر العمل المكتملة' },
};
