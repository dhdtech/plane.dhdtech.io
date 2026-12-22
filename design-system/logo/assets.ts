import { createContext } from 'react';
import markOnLight from '../assets/mark.svg';
import markOnDark from '../assets/mark-dark.svg';
import type { Surface } from '../core/_kit/theme';
import type { LogoVariant } from './Logo';

/** The cuts the run supplied, keyed by form and by the surface each ink was chosen for. A form or a surface
 *  the run did not supply is absent from the registry, and the chain below decides what renders instead. */
export type LogoAssets = Partial<Record<LogoVariant, Partial<Record<Surface, string>>>>;

/**
 * The cuts the run drew, keyed by the surface each ink was chosen for: the same geometry, the light
 * surface's ink on one and the dark surface's ink on the other. The full form is the supplied mark beside
 * the app name; the mark form is the mark alone. No separate wordmark asset was supplied, so that form
 * falls back to the full lockup as the chain below decides.
 */
export const LOGO_ASSETS: LogoAssets = {
  mark: { light: markOnLight, dark: markOnDark },
  full: { light: markOnLight, dark: markOnDark },
};

/** The registry as a value a frame can replace: a frame renders the `fallback` state by supplying none. */
export const LogoAssetsContext = createContext<LogoAssets>(LOGO_ASSETS);
