/** Illustration registry for EmptyState: 20 compact and 20 detailed assets, each with light and dark variants. */
export type EmptyStateIllustrationTheme = 'light' | 'dark';
export type EmptyStateIllustrationVariant = 'compact' | 'detailed';

export interface EmptyStateIllustrationAsset {
  key: string;
  label: string;
  light: string;
  dark: string;
}

/** The twenty compact illustration asset keys. */
export const EMPTY_STATE_COMPACT_KEYS = [
  'inbox', 'search', 'folder', 'document', 'task', 'project', 'cycle', 'module', 'filter', 'notification',
  'team', 'calendar', 'chart', 'board', 'timeline', 'comment', 'label', 'attachment', 'archive', 'lock',
] as const;

/** The twenty detailed illustration asset keys. */
export const EMPTY_STATE_DETAILED_KEYS = [
  'inbox', 'search', 'folder', 'document', 'task', 'project', 'cycle', 'module', 'filter', 'notification',
  'team', 'calendar', 'chart', 'board', 'timeline', 'comment', 'label', 'attachment', 'archive', 'lock',
] as const;

/** Asset keys for each variant, in registry order. */
export const EMPTY_STATE_ILLUSTRATION_KEYS: Record<EmptyStateIllustrationVariant, readonly string[]> = {
  compact: EMPTY_STATE_COMPACT_KEYS,
  detailed: EMPTY_STATE_DETAILED_KEYS,
};

const PALETTE: Record<EmptyStateIllustrationTheme, { ink: string; tint: string; card: string }> = {
  light: { ink: '#4f46e5', tint: '#e0e7ff', card: '#ffffff' },
  dark: { ink: '#a5b4fc', tint: '#312e81', card: '#1e1b4b' },
};

/**
 * Build one deterministic data-URI illustration for a key, variant and theme.
 *
 * @param key - Asset key.
 * @param index - Registry index used to vary the geometry.
 * @param variant - compact or detailed artboard.
 * @param theme - light or dark palette.
 * @returns An inline SVG data URI.
 */
function asset(key: string, index: number, variant: EmptyStateIllustrationVariant, theme: EmptyStateIllustrationTheme): string {
  const p = PALETTE[theme];
  const w = variant === 'compact' ? 96 : 160;
  const h = variant === 'compact' ? 96 : 120;
  const r = 12 + (index % 5) * 4;
  const cx = w / 2;
  const cy = h / 2;
  const bars = variant === 'detailed'
    ? `<rect x="${cx - 38}" y="${cy + 22}" width="76" height="8" rx="4" fill="${p.tint}"/><rect x="${cx - 26}" y="${cy + 36}" width="52" height="6" rx="3" fill="${p.tint}"/>`
    : `<rect x="${cx - 20}" y="${cy + 20}" width="40" height="6" rx="3" fill="${p.tint}"/>`;
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="presentation">` +
    `<rect x="4" y="4" width="${w - 8}" height="${h - 8}" rx="${variant === 'detailed' ? 16 : 12}" fill="${p.card}"/>` +
    `<circle cx="${cx}" cy="${cy - 8}" r="${r}" fill="${p.tint}" stroke="${p.ink}" stroke-width="3"/>` +
    `<path d="M${cx - r / 2} ${cy - 8} l${r / 2} ${r / 2} l${r / 2} ${-r / 2}" fill="none" stroke="${p.ink}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>` +
    bars +
    `</svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

function buildRegistry(variant: EmptyStateIllustrationVariant): Record<string, EmptyStateIllustrationAsset> {
  const keys = variant === 'compact' ? EMPTY_STATE_COMPACT_KEYS : EMPTY_STATE_DETAILED_KEYS;
  return Object.fromEntries(
    keys.map((key, index) => [
      key,
      {
        key,
        label: key.replace(/-/g, ' '),
        light: asset(key, index, variant, 'light'),
        dark: asset(key, index, variant, 'dark'),
      },
    ]),
  );
}

/** The registry: 20 compact and 20 detailed assets, each carrying light and dark sources. */
export const EMPTY_STATE_ILLUSTRATIONS: Record<EmptyStateIllustrationVariant, Record<string, EmptyStateIllustrationAsset>> = {
  compact: buildRegistry('compact'),
  detailed: buildRegistry('detailed'),
};

/**
 * Resolve one asset by variant, key and theme.
 *
 * @param variant - compact or detailed.
 * @param key - asset key, or null.
 * @param theme - light or dark.
 * @returns The asset, or null when the key is missing from the registry.
 */
export function resolveEmptyStateIllustration(
  variant: EmptyStateIllustrationVariant,
  key: string | null | undefined,
  theme: EmptyStateIllustrationTheme,
): (EmptyStateIllustrationAsset & { src: string }) | null {
  if (!key) return null;
  const hit = EMPTY_STATE_ILLUSTRATIONS[variant]?.[key];
  return hit ? { ...hit, src: hit[theme] } : null;
}
