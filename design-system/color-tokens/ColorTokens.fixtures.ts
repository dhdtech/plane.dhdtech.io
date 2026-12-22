/** Story data for ColorTokens: state args and colour-token helpers for the generated stories. */
import { tokens } from '../contract.json' with { type: 'json' };
import { PAINT, buildGroups, type ColorToken } from './groups';

/**
 * The entry declares no props, no events, no optional parts and no states: the resting frame IS the whole
 * surface, so `default: {}` is the truthful frame rather than an unfilled stub -- there is no arg that
 * could put this component in another one. The three remaining maps are empty for the same reason: no
 * optional part, nothing country-dependent, and no stress surface a story could reach by args.
 */
export const stateArgs: Record<string, Record<string, unknown>> = {
  default: {},
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};

export const countriesArgs: Record<string, Record<string, unknown>> = {};

export const stressArgs: Record<string, Record<string, unknown>> = {};

/**
 * Every colour token the contract carries, in contract order: the story must render exactly these -- none
 * dropped, none invented. Read from the contract so the list cannot drift from the token set.
 */
export const colorTokenNames: string[] = Object.entries(tokens)
  .filter(([, token]) => PAINT.test(String(token.value)))
  .map(([name]) => name);

/** The swatch group headings the resting frame must render, in order. */
export const groupHeadings: string[] = buildGroups(tokens as Record<string, ColorToken>).map((group) => group.heading);

/**
 * The token's own custom property, as `tokens.css` declares it: `color.brand.500` -> `--color-brand-500`.
 *
 * @param name - The token name.
 * @returns The CSS var() reference.
 */
export const cssVar = (name: string): string => `var(--${name.replace(/\./g, '-')})`;

/**
 * The contract's declared value for a token -- what its `caption` must render, word for word.
 *
 * @param name - The token name.
 * @returns The declared value.
 */
export const tokenValue = (name: string): string => String((tokens as Record<string, { value: string }>)[name].value);

/**
 * The contract's declared dark value, or null where the theme does not change the token.
 *
 * @param name - The token name.
 * @returns The dark value or null.
 */
export const tokenDark = (name: string): string | null =>
  (tokens as Record<string, { dark: string | null }>)[name].dark;
