/** Story data for PreferencesPanel; generated stories read these exports only. */
export const stateArgs: Record<string, Record<string, unknown>> = {
  default: { timezone: 'America/Sao_Paulo', locale: 'en-US', startOfWeek: 0, scope: 'workspace', saved: false },
  loading: { loading: true },
  saving: { saving: true },
  error: { error: 'Could not save the preferences. Your previous values stay active.' },
};
export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};
export const countriesArgs: Record<string, Record<string, unknown>> = {};
export const stressArgs: Record<string, Record<string, unknown>> = {
  'long-text': { label: 'Workspace preferences for timezone, locale and the first day of the week' },
  emoji: { label: '⚙️ Preferences' },
  diacritics: { label: 'Preferências' },
  rtl: { label: 'التفضيلات' },
};
