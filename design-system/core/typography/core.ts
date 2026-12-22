/** Typography specimen core naming the type-scale tokens each variant reads. */
import { CONTRACT_VERSION, step, type Core, type Host } from '../_kit/core';

export type Variant = 'display' | 'heading' | 'body' | 'caption' | 'mono';
export const VARIANTS: readonly Variant[] = ['display', 'heading', 'body', 'caption', 'mono'];
export interface TYProps extends Host { variant?: Variant | null }

const MESSAGES = {} as const;

/**
 * Resolve the contract token paths for one typography variant.
 * @param v - Typography variant whose tokens are read.
 * @returns Object holding size, narrow size and line-height token paths.
 */
export const specimenTokens = (v: Variant) => ({
  size: `type.${v}.size`, sizeNarrow: `type.${v}.size.narrow`, lineHeight: `type.${v}.line-height`,
});
/**
 * Choose the specimens to render: the requested variant or the whole scale.
 * @param p - Component props carrying the optional variant.
 * @returns List of variant and token pairs to render.
 */
export const specimens = (p: TYProps): { variant: Variant; tokens: ReturnType<typeof specimenTokens> }[] =>
  (p.variant ? [p.variant] : VARIANTS).map((variant) => ({ variant, tokens: specimenTokens(variant) }));

export const core: Core<TYProps, Record<string, never>, never> = {
  id: 'typography', contractVersion: CONTRACT_VERSION, messages: MESSAGES,
  init: () => ({}), reduce: (s) => step(s), states: () => [], keyboard: {},
  attrs: (_s, p) => ({ root: { 'data-variant': p.variant ?? undefined } }),
  persistKeys: () => [],
};
