/** Story data for ImagePicker; generated stories read these exports only. */
export const ASSETS = [
  { id: 'mountains', label: 'Mountains', url: 'https://images.example/mountains.png' },
  { id: 'ocean', label: 'Ocean', url: 'https://images.example/ocean.png' },
];
export const BUILT_IN = [{ id: 'gradient', label: 'Gradient', url: 'https://images.example/gradient.png' }];

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: {
    context: 'cover',
    tab: 'stock',
    assets: ASSETS,
    builtIn: BUILT_IN,
    value: ASSETS[0],
    file: { name: 'cover.png', size: 1024, type: 'image/png' },
    accept: 'image/png,image/jpeg',
    maxBytes: 5 * 1024 * 1024,
    progress: 0,
  },
  disabled: { disabled: true },
  loading: { loading: true, progress: 50 },
  error: { error: 'Upload failed. Try again.' },
};
export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};
export const countriesArgs: Record<string, Record<string, unknown>> = {};
export const stressArgs: Record<string, Record<string, unknown>> = {
  'long-text': { assets: [{ id: 'long', label: 'A very long stock image label that must stay readable', url: 'https://images.example/long.png' }] },
  emoji: { assets: [{ id: 'emoji', label: '🏞️ Landscape', url: 'https://images.example/landscape.png' }] },
  diacritics: { assets: [{ id: 'diacritics', label: 'Montanhas', url: 'https://images.example/montanhas.png' }] },
  rtl: { assets: [{ id: 'rtl', label: 'صور جبلية', url: 'https://images.example/jabal.png' }] },
};
