/** Built-in theme palettes and the default palette shown on first use. */
import type { ThemePaletteValue } from '../theme-switcher/themeRuntime';

export const DEFAULT_PALETTE: ThemePaletteValue = {
  primary: '#4f46e5',
  background: '#f5f5f4',
  dark: { primary: '#818cf8', background: '#0a0a0a' },
};

export type ThemePreset = {
  id: string;
  labelKey: string;
  palette: ThemePaletteValue;
};

export const PRESETS: Array<ThemePreset> = [
  { id: 'default', labelKey: 'presetDefault', palette: DEFAULT_PALETTE },
  {
    id: 'ocean',
    labelKey: 'presetOcean',
    palette: {
      primary: '#0369a1',
      background: '#f0f9ff',
      dark: { primary: '#7dd3fc', background: '#082f49' },
    },
  },
  {
    id: 'sunset',
    labelKey: 'presetSunset',
    palette: {
      primary: '#c2410c',
      background: '#fff7ed',
      dark: { primary: '#fdba74', background: '#1c1917' },
    },
  },
  {
    id: 'forest',
    labelKey: 'presetForest',
    palette: {
      primary: '#166534',
      background: '#f0fdf4',
      dark: { primary: '#86efac', background: '#052e16' },
    },
  },
];
