/** Story data for CustomThemeEditor; generated stories read these exports only. */
export const PALETTE = { primary: '#2563eb', background: '#ffffff', darkBackground: '#111827' };

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: {
    palette: PALETTE,
    importText: JSON.stringify(PALETTE),
    label: 'Custom theme palette',
  },
  disabled: { disabled: true },
  saving: { saving: true },
  error: { error: 'Could not apply the palette.' },
};
export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};
export const countriesArgs: Record<string, Record<string, unknown>> = {};
export const stressArgs: Record<string, Record<string, unknown>> = {
  'long-text': { label: 'Custom theme palette for the workspace light and dark surfaces' },
  emoji: { label: '🎨 Custom theme palette' },
  diacritics: { label: 'Paleta do tema personalizado' },
  rtl: { label: 'لوحة السمة المخصصة' },
};
