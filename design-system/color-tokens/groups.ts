/** Grouping of the contract token set for the ColorTokens swatch grid. */
export type ColorToken = { value: string; dark: string | null };

/** A colour resolves through a paint function, never through a length, a shadow or a gradient. */
export const PAINT = /^(#|rgb|hsl|hwb|lab|lch|oklch|oklab|color\()/i;

/** The swatch grid's group headings, in display order. */
export const HEADINGS = [
  'Brand',
  'Neutral',
  'Semantic',
  'Priority',
  'Label',
  'Alpha',
  'Extended',
  'High contrast',
  'Legacy',
  'Text',
  'Border',
  'Surface',
  'Surface overrides',
  'Component',
] as const;

export type GroupHeading = (typeof HEADINGS)[number];

/**
 * Maps a token name to its swatch grid group.
 *
 * @param name - Dot-separated token name.
 * @returns Group heading name.
 */
export const groupOf = (name: string): GroupHeading => {
  if (/^(accent\.|color\.(brand|accent)\b)/.test(name)) return 'Brand';
  if (/^color\.(neutral|white|black)\b/.test(name)) return 'Neutral';
  if (/^color\.hc\./.test(name)) return 'High contrast';
  if (/^color\.priority\./.test(name)) return 'Priority';
  if (/^color\.label\./.test(name)) return 'Label';
  if (/^color\.alpha\./.test(name)) return 'Alpha';
  if (/^color\.extended\./.test(name)) return 'Extended';
  if (/^legacy\./.test(name)) return 'Legacy';
  if (/^color\.surface\.(editor|sticky|progress)\./.test(name)) return 'Surface overrides';
  if (/^(color\.text|color\.syntax)\b/.test(name)) return 'Text';
  if (/^color\.border\b/.test(name)) return 'Border';
  if (/^color\.surface\b/.test(name)) return 'Surface';
  if (/^component\./.test(name)) return 'Component';
  return 'Semantic';
};

/** Builds the non-empty swatch groups from a contract token table. */
export const buildGroups = (
  tokenSet: Record<string, ColorToken>,
): Array<{ heading: GroupHeading; swatches: Array<{ name: string; value: string; dark: string | null }> }> => {
  const buckets = new Map<string, Array<{ name: string; value: string; dark: string | null }>>(
    HEADINGS.map((heading) => [heading, []]),
  );
  for (const [name, token] of Object.entries(tokenSet)) {
    const entry = { name, value: String(token.value), dark: token.dark };
    if (!PAINT.test(entry.value)) continue;
    buckets.get(groupOf(name))!.push(entry);
  }
  return HEADINGS.map((heading) => ({ heading, swatches: buckets.get(heading)! })).filter(
    (group) => group.swatches.length > 0,
  );
};
