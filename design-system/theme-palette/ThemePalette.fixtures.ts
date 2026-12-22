/** Story data for ThemePalette: resting populated frame, first-use empty, error and success states. */
import type { ThemePaletteValue } from '../theme-switcher/themeRuntime';

export const SAMPLE_PALETTE: ThemePaletteValue = {
  primary: '#4f46e5',
  background: '#f5f5f4',
  dark: { primary: '#818cf8', background: '#0a0a0a' },
};

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: { palette: SAMPLE_PALETTE },
  empty: { palette: null, empty: true },
  error: { palette: SAMPLE_PALETTE, error: 'Enter a valid hex color, for example #4f46e5.' },
  success: { palette: SAMPLE_PALETTE, success: 'Palette applied.' },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};

export const countriesArgs: Record<string, Record<string, unknown>> = {};

export const stressArgs: Record<string, Record<string, unknown>> = {
  'long-text': {
    palette: {
      primary: '#4f46e5',
      background: '#f5f5f4',
      dark: { primary: '#818cf8', background: '#0a0a0a' },
    },
    error: 'Não foi possível aplicar a paleta personalizada porque o valor informado não é uma cor hexadecimal válida.',
  },
};
