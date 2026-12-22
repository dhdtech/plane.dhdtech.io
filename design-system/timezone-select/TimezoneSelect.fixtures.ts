/** Story data for TimezoneSelect; generated stories read these exports only. */
export const stateArgs: Record<string, Record<string, unknown>> = {
  default: { value: 'America/Sao_Paulo', label: 'Timezone' },
  open: { open: true },
  disabled: { disabled: true },
  loading: { loading: true },
  error: { error: 'Could not load the timezone list.' },
  empty: { empty: true },
};
export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};
export const countriesArgs: Record<string, Record<string, unknown>> = {};
export const stressArgs: Record<string, Record<string, unknown>> = {
  'long-text': { label: 'Workspace default timezone for all scheduled notifications' },
  emoji: { label: '🌍 Timezone' },
  diacritics: { label: 'Fuso horário' },
  rtl: { label: 'المنطقة الزمنية' },
};
