/**
 * The flag tile, shared by every component that draws a country flag:
 * one box, one src builder. Flags are bundled SVGs from ./flags,
 * never emoji (emoji flags render as two letters on Windows).
 */
import type { Country } from './core';
import { FLAG_SVG } from './flags';

/** The `image` part's box: one size, one radius, no crop -- the same tile every flag surface draws. */
export const FLAG = 'pointer-events-none relative h-auto w-[var(--icon-size-lg)] rounded-sm';

/**
 * The bundled SVG markup as an `<img>` src. The media type is the `;utf8` form.
 *
 * @param country - Country code whose flag SVG is encoded.
 * @returns Data URL for the bundled flag image.
 */
export const flagSrc = (country: Country): string => `data:image/svg+xml;utf8,${encodeURIComponent(FLAG_SVG[country])}`;
