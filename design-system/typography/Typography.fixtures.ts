/** Story data for Typography, filled by the model and read by generated stories. */
import { tokens } from '../contract.json' with { type: 'json' };

/**
 * The entry declares one prop (`variant`), no events, no optional parts and no states: the resting frame is
 * the whole scale, so `default: {}` is that frame — the one arg the prop takes would narrow the frame, not
 * put it in a state. The three remaining maps are empty for the same reason: no optional part, nothing
 * country-dependent, and no stress surface a story could reach by args.
 */
export const stateArgs: Record<string, Record<string, unknown>> = {
  default: {},
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};

export const countriesArgs: Record<string, Record<string, unknown>> = {};

export const stressArgs: Record<string, Record<string, unknown>> = {};

/** The scale, in contract order — the styles the resting frame must render. */
export const styleOrder = ['display', 'heading', 'body', 'caption', 'mono'] as const;
export type StyleName = (typeof styleOrder)[number];

const T = tokens as Record<string, { value: string }>;
/** A token's custom property, back to the token that declares it — `--font-size-2xl` is `font.size.2xl`. */
const BY_VAR = new Map(Object.keys(T).map((name) => [`--${name.replace(/\./g, '-')}`, name]));

/**
 * The value a style token resolves to, read from the CONTRACT — deliberately not from the component, so a
 * play that compares the two is comparing the rendering against the contract and not against itself.
 *
 * @param name - Contract token name.
 * @returns Resolved token value, or null when unavailable.
 */
const resolvedValue = (name: string): string | null => {
  const raw = T[name]?.value;
  if (typeof raw !== 'string') return null;
  const ref = /^var\(--([a-z0-9-]+)\)$/i.exec(raw);
  if (!ref) return raw;
  const base = BY_VAR.get(`--${ref[1]}`);
  const value = base ? T[base]?.value : undefined;
  return value !== undefined && !/^var\(/.test(value) ? value : null;
};

/** §2's four metrics, in §2's own words. */
export const METRICS = ['size', 'weight', 'line-height', 'letter-spacing'] as const;

/**
 * The captions one style must render: each metric's name, then the value its token resolves to — and,
 * for a size the component steps down at `breakpoint.sm`, both values, narrow first, in the component's
 * own order (`Typography.tsx` `metricCaptions`).
 *
 * @param style - Style name in the type scale.
 * @returns Expected metric captions for the style.
 */
export const expectedMetrics = (style: StyleName): string[] =>
  METRICS.flatMap((metric) => {
    const value = resolvedValue(`type.${style}.${metric}`);
    if (value === null) return [metric];
    const narrow = metric === 'size' ? resolvedValue(`type.${style}.size.narrow`) : null;
    if (narrow !== null && narrow !== value) return [metric, narrow, value];
    return [metric, value];
  });

/**
 * The token each style's sample reads for its size.
 *
 * @param style - Style name in the type scale.
 * @returns CSS custom property name for the style size.
 */
export const sizeToken = (style: StyleName): string => `--type-${style}-size`;
/**
 * The size token the specimen steps down to at or below `breakpoint.sm`.
 *
 * @param style - Style name in the type scale.
 * @returns CSS custom property name for the narrow size.
 */
export const sizeNarrowToken = (style: StyleName): string => `--type-${style}-size-narrow`;
/**
 * The weight token each style's sample reads.
 *
 * @param style - Style name in the type scale.
 * @returns CSS custom property name for the style weight.
 */
export const weightToken = (style: StyleName): string => `--type-${style}-weight`;
/**
 * The line-height token each style's sample reads.
 *
 * @param style - Style name in the type scale.
 * @returns CSS custom property name for the style line height.
 */
export const lineHeightToken = (style: StyleName): string => `--type-${style}-line-height`;
