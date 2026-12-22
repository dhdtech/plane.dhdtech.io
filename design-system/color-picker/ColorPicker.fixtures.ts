/** Story data for ColorPicker; generated stories read these exports only. */
export const stateArgs: Record<string, Record<string, unknown>> = {
  default: {
    value: '#2563eb',
    alpha: 1,
    label: 'Accent color',
    presets: ['#0f766e', '#2563eb', '#7c3aed', '#dc2626', '#f59e0b'],
    swatches: ['#111827', '#f3f4f6'],
  },
  open: { open: true },
  disabled: { disabled: true },
  error: { error: 'Enter a valid hex color.' },
};
export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};
export const countriesArgs: Record<string, Record<string, unknown>> = {};
export const stressArgs: Record<string, Record<string, unknown>> = {
  'long-text': { label: 'Accent color for the workspace sidebar highlight and selected chips' },
  emoji: { label: '🎨 Accent color' },
  diacritics: { label: 'Cor de destaque' },
  rtl: { label: 'لون التمييز' },
};
