/** Legacy 15-variant badge compatibility mapping (prefix rule: base -> solid, accent- -> subtle, outline- -> outlined). */
export type LegacyBadgeTone = 'primary' | 'neutral' | 'success' | 'warning' | 'destructive';
export type LegacyBadgeVariantName =
  | 'primary' | 'accent-primary' | 'outline-primary'
  | 'neutral' | 'accent-neutral' | 'outline-neutral'
  | 'success' | 'accent-success' | 'outline-success'
  | 'warning' | 'accent-warning' | 'outline-warning'
  | 'destructive' | 'accent-destructive' | 'outline-destructive';

export interface ModernBadgeMapping {
  tone: 'primary' | 'neutral' | 'success' | 'warning' | 'danger';
  variant: 'solid' | 'subtle' | 'outlined';
}

const BASE_TONE: Record<LegacyBadgeTone, ModernBadgeMapping['tone']> = {
  primary: 'primary',
  neutral: 'neutral',
  success: 'success',
  warning: 'warning',
  destructive: 'danger',
};

/** Maps all 15 legacy badge variants to a modern tone and variant. */
export const LEGACY_BADGE_VARIANT_MAP: Record<LegacyBadgeVariantName, ModernBadgeMapping> = {
  'primary': { tone: BASE_TONE.primary, variant: 'solid' },
  'accent-primary': { tone: BASE_TONE.primary, variant: 'subtle' },
  'outline-primary': { tone: BASE_TONE.primary, variant: 'outlined' },
  'neutral': { tone: BASE_TONE.neutral, variant: 'solid' },
  'accent-neutral': { tone: BASE_TONE.neutral, variant: 'subtle' },
  'outline-neutral': { tone: BASE_TONE.neutral, variant: 'outlined' },
  'success': { tone: BASE_TONE.success, variant: 'solid' },
  'accent-success': { tone: BASE_TONE.success, variant: 'subtle' },
  'outline-success': { tone: BASE_TONE.success, variant: 'outlined' },
  'warning': { tone: BASE_TONE.warning, variant: 'solid' },
  'accent-warning': { tone: BASE_TONE.warning, variant: 'subtle' },
  'outline-warning': { tone: BASE_TONE.warning, variant: 'outlined' },
  'destructive': { tone: BASE_TONE.destructive, variant: 'solid' },
  'accent-destructive': { tone: BASE_TONE.destructive, variant: 'subtle' },
  'outline-destructive': { tone: BASE_TONE.destructive, variant: 'outlined' },
};

/** Legacy size mapping: sm -> sm, md -> base, lg -> lg, xl -> xl. */
export const LEGACY_BADGE_SIZE_MAP = {
  sm: 'sm',
  md: 'base',
  lg: 'lg',
  xl: 'xl',
} as const;

/** The full ordered legacy variant list. */
export const LEGACY_BADGE_VARIANTS: LegacyBadgeVariantName[] = Object.keys(LEGACY_BADGE_VARIANT_MAP) as LegacyBadgeVariantName[];
