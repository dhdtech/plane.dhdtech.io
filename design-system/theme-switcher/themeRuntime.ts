/**
 * Shared theme runtime: theme mode persistence, custom palette persistence/validation,
 * high-contrast token values and the precedence between them.
 *
 * Precedence (FND-03): a persisted mode choice wins, system mode follows the OS scheme,
 * an active custom palette applies for the resolved mode, and high-contrast theme values
 * override any active custom palette.
 */
import { tokens } from '../contract.json' with { type: 'json' };

export type ThemeMode = 'light' | 'dark' | 'system';
export type ResolvedTheme = 'light' | 'dark';
export type ThemePaletteDark = { primary: string; background: string };
export type ThemePaletteValue = { primary: string; background: string; dark: ThemePaletteDark };

/** The theme-mode key declared by ThemeSwitcher. */
export const THEME_KEY = 'ui:theme:mode';
/** The custom-palette key declared by ThemePalette. */
export const PALETTE_KEY = 'ui:theme:palette';

const TOKEN_TABLE = tokens as Record<string, { value: string | null; dark: string | null }>;
const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;

/** Whether a consumed value is a hex colour the palette accepts (3 or 6 digits). */
export const isHexColor = (value: unknown): value is string =>
  typeof value === 'string' && HEX.test(value.trim());

/** Canonicalises a valid hex colour to lower-case 6-digit form. */
export const normalizeHex = (value: string): string => {
  const raw = value.trim().toLowerCase();
  if (raw.length === 4) return `#${raw[1]}${raw[1]}${raw[2]}${raw[2]}${raw[3]}${raw[3]}`;
  return raw;
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const exactKeys = (value: Record<string, unknown>, keys: Array<string>): boolean =>
  Object.keys(value).length === keys.length && keys.every((key) => key in value);

/**
 * Parses a complete palette shape; partial, malformed or invalid input returns null.
 */
export function parsePalette(value: unknown): ThemePaletteValue | null {
  if (!isRecord(value) || !exactKeys(value, ['primary', 'background', 'dark'])) return null;
  if (!isHexColor(value.primary) || !isHexColor(value.background)) return null;
  const dark = value.dark;
  if (!isRecord(dark) || !exactKeys(dark, ['primary', 'background'])) return null;
  if (!isHexColor(dark.primary) || !isHexColor(dark.background)) return null;
  return {
    primary: normalizeHex(value.primary),
    background: normalizeHex(value.background),
    dark: {
      primary: normalizeHex(dark.primary),
      background: normalizeHex(dark.background),
    },
  };
}

/** Serialises a palette losslessly as the exported configuration JSON. */
export const serializePalette = (palette: ThemePaletteValue): string => JSON.stringify(palette, null, 2);

/** Reads the persisted custom palette, or null when absent or invalid. */
export function readStoredPalette(): ThemePaletteValue | null {
  try {
    const raw = localStorage.getItem(PALETTE_KEY);
    if (raw === null) return null;
    return parsePalette(JSON.parse(raw));
  } catch {
    return null;
  }
}

/** Persists (or clears, with null) the custom palette under ui:theme:palette. */
export function persistPalette(palette: ThemePaletteValue | null): void {
  try {
    if (palette === null) localStorage.removeItem(PALETTE_KEY);
    else localStorage.setItem(PALETTE_KEY, JSON.stringify(palette));
  } catch {
    /* storage can be blocked; the applied variables are what paint. */
  }
}

/** Narrows a consumed value to a theme mode. */
export const isThemeMode = (value: unknown): value is ThemeMode =>
  value === 'light' || value === 'dark' || value === 'system';

/** Reads the persisted chosen mode. */
export function readStoredMode(): ThemeMode | null {
  try {
    const raw = localStorage.getItem(THEME_KEY);
    return isThemeMode(raw) ? raw : null;
  } catch {
    return null;
  }
}

/** Writes the chosen mode, never the resolved value. */
export function writeStoredMode(mode: ThemeMode): void {
  try {
    localStorage.setItem(THEME_KEY, mode);
  } catch {
    /* storage can be blocked; the attribute is what paints. */
  }
}

/** The OS colour scheme, or light where matchMedia is unavailable. */
export const systemMode = (): ResolvedTheme =>
  typeof matchMedia === 'function' && matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';

/** Resolves a chosen mode to its concrete light or dark value. */
export const resolveMode = (mode: ThemeMode): ResolvedTheme =>
  mode === 'system' ? systemMode() : mode;

const cssVar = (name: string): string => `--${name.replace(/\./g, '-')}`;
const paletteVars = new Set<string>();
const contrastVars = new Set<string>();

const documentRoot = (): HTMLElement | null =>
  typeof document === 'undefined' ? null : document.documentElement;

const clearVars = (keys: Set<string>): void => {
  const root = documentRoot();
  if (root) for (const key of keys) root.style.removeProperty(key);
  keys.clear();
};

/** Removes any inline variables the active custom palette applied. */
export const clearPaletteVars = (): void => clearVars(paletteVars);

/** Removes any inline variables the active high-contrast theme applied. */
export const clearContrastVars = (): void => clearVars(contrastVars);

/** Whether high contrast is the theme currently applied to the document. */
export const isContrastTheme = (): boolean => {
  const root = documentRoot();
  return root?.dataset.theme === 'light-contrast' || root?.dataset.theme === 'dark-contrast';
};

/**
 * Applies the custom palette for one resolved mode. The palette gives the brand surface and the page surface.
 */
export function applyPaletteVars(palette: ThemePaletteValue, resolved: ResolvedTheme): void {
  const root = documentRoot();
  if (!root) return;
  clearVars(paletteVars);
  const primary = resolved === 'dark' ? palette.dark.primary : palette.primary;
  const background = resolved === 'dark' ? palette.dark.background : palette.background;
  const entries: Array<[string, string]> = [
    ['--color-surface-brand', primary],
    ['--color-surface-accent', primary],
    ['--color-surface-default', background],
  ];
  for (const [key, value] of entries) {
    root.style.setProperty(key, value);
    paletteVars.add(key);
  }
}

/**
 * Applies the high-contrast token values for one resolved mode.
 *
 * In dark contrast every token that declares a dark value is written inline, because the generated
 * stylesheet's dark block matches `[data-theme="dark"]` only; the high-contrast `color.hc.*` tokens then
 * override the semantic roles they name (`color.hc.surface.default` -> `--color-surface-default`).
 */
export function applyContrastVars(resolved: ResolvedTheme): void {
  const root = documentRoot();
  if (!root) return;
  clearVars(contrastVars);
  if (resolved === 'dark') {
    for (const [name, token] of Object.entries(TOKEN_TABLE)) {
      if (name.startsWith('color.hc.')) continue;
      if (token.dark === null || token.dark === undefined) continue;
      const key = cssVar(name);
      root.style.setProperty(key, String(token.dark));
      contrastVars.add(key);
    }
  }
  for (const [name, token] of Object.entries(TOKEN_TABLE)) {
    if (!name.startsWith('color.hc.')) continue;
    const target = cssVar(`color.${name.slice('color.hc.'.length)}`);
    const value = resolved === 'dark' && token.dark !== null && token.dark !== undefined ? token.dark : token.value;
    if (value === null || value === undefined) continue;
    root.style.setProperty(target, String(value));
    contrastVars.add(target);
  }
}

const resolvedFromDocument = (): ResolvedTheme => {
  const theme = documentRoot()?.dataset.theme;
  if (theme === 'dark' || theme === 'dark-contrast') return 'dark';
  if (theme === 'light' || theme === 'light-contrast') return 'light';
  return resolveMode(readStoredMode() ?? systemMode());
};

/** Applies the chosen mode and high-contrast flag, persisting the chosen mode when `persist` is not false. */
export function applyThemeState(
  mode: ThemeMode,
  options: { contrast?: boolean; persist?: boolean } = {},
): void {
  const root = documentRoot();
  if (!root) return;
  const resolved = resolveMode(mode);
  if (options.contrast) {
    // High contrast overrides any active custom palette.
    clearPaletteVars();
    applyContrastVars(resolved);
    root.dataset.theme = resolved === 'dark' ? 'dark-contrast' : 'light-contrast';
  } else {
    clearContrastVars();
    const palette = readStoredPalette();
    if (palette) applyPaletteVars(palette, resolved);
    else clearPaletteVars();
    root.dataset.theme = resolved;
  }
  root.style.colorScheme = resolved;
  if (options.persist !== false) writeStoredMode(mode);
}

/**
 * Applies (or clears) a custom palette now, respecting the high-contrast override.
 * With high contrast active the palette stays stored but is not painted until high contrast is released.
 */
export function applyPaletteNow(palette: ThemePaletteValue | null): void {
  if (isContrastTheme()) {
    clearPaletteVars();
    return;
  }
  if (palette === null) {
    clearPaletteVars();
    return;
  }
  applyPaletteVars(palette, resolvedFromDocument());
}
