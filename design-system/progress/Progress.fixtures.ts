/** Story data for Progress, consumed by the generated stories. */
export const stateArgs: Record<string, Record<string, unknown>> = {
  // The entry's own declared observable: `value=40` on a 0-100 scale.
  default: { value: 40, 'aria-label': 'Uploading attachment' },
  loading: { indeterminate: true, 'aria-label': 'Uploading attachment' },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {
  value: { with: { value: 65 }, without: { indeterminate: true } },
  size: { with: { size: 'lg' }, without: { size: 'md' } },
  tone: { with: { tone: 'inverse' }, without: { tone: 'default' } },
};

export const countriesArgs: Record<string, Record<string, unknown>> = {};

// The label carries the stress copies; the percentage is a message and never grows.
export const stressArgs: Record<string, Record<string, unknown>> = {
  'long-text': { value: 40, 'aria-label': 'Uploading the quarterly evidence bundle for the audit' },
  emoji: { value: 40, 'aria-label': '📄 Uploading evidence' },
  diacritics: { value: 40, 'aria-label': 'Carregando evidências — ação' },
  rtl: { value: 40, 'aria-label': 'جارٍ تحميل الأدلة' },
};

/** PRIM-08 circular/radial shapes and segmented data segments. */
export const shapeArgs: Record<string, Record<string, unknown>> = {
  circular: { value: 60, shape: 'circular', 'aria-label': 'Upload progress' },
  radial: { value: 60, shape: 'radial', 'aria-label': 'Upload progress' },
};
export const segmentArgs: Record<string, Record<string, unknown>> = {
  segmented: {
    value: 100,
    'aria-label': 'Storage usage',
    segments: [
      { label: 'Documents', value: 50 },
      { label: 'Media', value: 30 },
      { label: 'Other', value: 20 },
    ],
  },
};
