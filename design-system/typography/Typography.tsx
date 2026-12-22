/**
 * Typography specimen grid rendering one row per type style from the contract.
 */
import { forwardRef, type CSSProperties, type HTMLAttributes } from 'react';
import { tokens } from '../contract.json' with { type: 'json' };
import { specimens, type Variant } from '../core/typography/core';

/**
 * §2 — one specimen per type style: display, heading, body, caption and mono, each rendering its own
 * sample line and naming the four metrics it reads (size, weight, line-height, letter-spacing).
 *
 * The styles come from the component's core, so the scale and the tokens each specimen reads are
 * declared once; this binding only resolves them to utilities. The additive `section` prop exposes the
 * extended FND-02 foundations: the 9-40 px size ramp and 300-800 weight matrix, heading levels 1-6,
 * caption md/sm/xs tokens, a prose specimen and an icon-font specimen.
 */
export type TypographySection = 'scale' | 'headings' | 'captions' | 'prose' | 'icon';

export interface TypographyProps extends HTMLAttributes<HTMLElement> {
  /** The style to render; omitted, the whole scale renders. */
  variant?: Variant | null;
  /** The extended foundations specimen to render alongside the base scale. */
  section?: TypographySection | null;
}

/** The region's accessible name. The contract declares no `messages` key for this entry, so the one name
 *  §2's `accessibleNameFrom` asks for ("the specimen grid's aria-label") is stated here. */
const GRID_LABEL = 'Type scale';

const STYLE_LABEL: Record<Variant, string> = {
  display: 'Display',
  heading: 'Heading',
  body: 'Body',
  caption: 'Caption',
  mono: 'Mono',
};

const STYLE_SAMPLE: Record<Variant, string> = {
  display: 'Design System',
  heading: 'Section heading',
  body: 'The quick brown fox jumps over the lazy dog.',
  caption: 'Secondary detail and supporting metadata.',
  mono: 'authz_epoch',
};

/**
 * The specimen's own style, read from the tokens the core names: the size steps one `font.size.*` step
 * down at or below `breakpoint.sm` for display and heading (M2, M5), and body, caption and mono keep
 * theirs. The `--text-*` theme entries the token pipeline emits carry all four metrics (size, weight,
 * line-height, letter-spacing), so each style class alone paints the specimen.
 */
const SAMPLE = 'font-display text-display max-sm:text-display-narrow';
const SAMPLE_STYLE: Record<Variant, string> = {
  display: SAMPLE,
  heading: 'font-display text-heading max-sm:text-heading-narrow',
  body: 'font-sans text-body',
  caption: 'font-sans text-caption',
  mono: 'font-mono text-mono',
};

const T = tokens as Record<string, { value: string }>;
/** A token's custom property, back to the token that declares it — `--font-size-2xl` is `font.size.2xl`. */
const BY_VAR = new Map(Object.keys(T).map((name) => [`--${name.replace(/\./g, '-')}`, name]));

/**
 * Resolves a style token one var() hop so captions show the rendered value.
 *
 * @param name - Dot-separated token name.
 * @returns Resolved value, or null when unresolvable.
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
const METRICS = ['size', 'weight', 'line-height', 'letter-spacing'] as const;

/** One caption: its text, and — for a metric that steps at `breakpoint.sm` — the width it draws at. */
type Caption = { text: string; width?: 'narrow' | 'wide' };
const WIDTH_CLASS: Record<'all' | 'narrow' | 'wide', string> = {
  all: '',
  narrow: 'sm:hidden',
  wide: 'hidden sm:inline',
};

/**
 * Builds metric captions for one style, stating narrow and wide size values separately.
 *
 * @param variant - Type style variant.
 * @returns Caption entries for the style's metrics.
 */
const metricCaptionsFor = (variant: string): Caption[] =>
  METRICS.flatMap((metric) => {
    const value = resolvedValue(`type.${variant}.${metric}`);
    if (value === null) return [{ text: metric }];
    const narrow = metric === 'size' ? resolvedValue(`type.${variant}.size.narrow`) : null;
    if (narrow !== null && narrow !== value) {
      return [
        { text: metric },
        { text: narrow, width: 'narrow' as const },
        { text: value, width: 'wide' as const },
      ];
    }
    return [{ text: metric }, { text: value }];
  });

/**
 * Captions for a raw token: its name and its resolved value.
 *
 * @param name - Token name.
 * @returns Caption entries.
 */
const tokenCaption = (name: string): Caption[] => {
  const value = resolvedValue(name);
  return value === null ? [{ text: name }] : [{ text: name }, { text: value }];
};

type ExtendedRow = {
  key: string;
  label: string;
  sample: string;
  className: string;
  captions: Caption[];
};

const SIZE_STEPS: Array<{ token: string; px: string; className: string }> = [
  { token: 'font.size.3xs', px: '9 px', className: 'text-[length:var(--font-size-3xs)]' },
  { token: 'font.size.2xs', px: '10 px', className: 'text-[length:var(--font-size-2xs)]' },
  { token: 'font.size.xs', px: '12 px', className: 'text-[length:var(--font-size-xs)]' },
  { token: 'font.size.sm', px: '14 px', className: 'text-[length:var(--font-size-sm)]' },
  { token: 'font.size.base', px: '16 px', className: 'text-[length:var(--font-size-base)]' },
  { token: 'font.size.lg', px: '18 px', className: 'text-[length:var(--font-size-lg)]' },
  { token: 'font.size.20', px: '20 px', className: 'text-[length:var(--font-size-20)]' },
  { token: 'font.size.xl', px: '22 px', className: 'text-[length:var(--font-size-xl)]' },
  { token: 'font.size.24', px: '24 px', className: 'text-[length:var(--font-size-24)]' },
  { token: 'font.size.2xl', px: '28 px', className: 'text-[length:var(--font-size-2xl)]' },
  { token: 'font.size.32', px: '32 px', className: 'text-[length:var(--font-size-32)]' },
  { token: 'font.size.36', px: '36 px', className: 'text-[length:var(--font-size-36)]' },
  { token: 'font.size.40', px: '40 px', className: 'text-[length:var(--font-size-40)]' },
];

const WEIGHT_STEPS: Array<{ token: string; weight: string; className: string }> = [
  { token: 'font.weight.light', weight: '300', className: '[font-weight:var(--font-weight-light)]' },
  { token: 'font.weight.regular', weight: '400', className: '[font-weight:var(--font-weight-regular)]' },
  { token: 'font.weight.medium', weight: '500', className: '[font-weight:var(--font-weight-medium)]' },
  { token: 'font.weight.semibold', weight: '600', className: '[font-weight:var(--font-weight-semibold)]' },
  { token: 'font.weight.bold', weight: '700', className: '[font-weight:var(--font-weight-bold)]' },
  { token: 'font.weight.extrabold', weight: '800', className: '[font-weight:var(--font-weight-extrabold)]' },
];

const HEADING_STEPS: Array<{ key: string; label: string; className: string }> = [
  { key: 'heading-1', label: 'Heading 1', className: 'font-display text-heading-1 max-sm:text-heading-1-narrow' },
  { key: 'heading-2', label: 'Heading 2', className: 'font-display text-heading-2 max-sm:text-heading-2-narrow' },
  { key: 'heading-3', label: 'Heading 3', className: 'font-display text-heading-3 max-sm:text-heading-3-narrow' },
  { key: 'heading-4', label: 'Heading 4', className: 'font-display text-heading-4 max-sm:text-heading-4-narrow' },
  { key: 'heading-5', label: 'Heading 5', className: 'font-display text-heading-5 max-sm:text-heading-5-narrow' },
  { key: 'heading-6', label: 'Heading 6', className: 'font-display text-heading-6 max-sm:text-heading-6-narrow' },
];

const CAPTION_STEPS: Array<{ key: string; label: string; className: string }> = [
  { key: 'caption-md', label: 'Caption md', className: 'font-sans text-caption-md' },
  { key: 'caption-sm', label: 'Caption sm', className: 'font-sans text-caption-sm' },
  { key: 'caption-xs', label: 'Caption xs', className: 'font-sans text-caption-xs' },
];

/**
 * Builds the specimen rows for one extended foundations section.
 *
 * @param section - Extended section requested.
 * @returns Rows to render.
 */
const extendedRows = (section: TypographySection): ExtendedRow[] => {
  if (section === 'scale') {
    return [
      ...SIZE_STEPS.map((step) => ({
        key: `size-${step.px.replace(' ', '')}`,
        label: `Size ${step.px}`,
        sample: `Size ${step.px}`,
        className: `font-sans [line-height:var(--line-height-normal)] ${step.className}`,
        captions: tokenCaption(step.token),
      })),
      ...WEIGHT_STEPS.map((step) => ({
        key: `weight-${step.weight}`,
        label: `Weight ${step.weight}`,
        sample: `Weight ${step.weight}`,
        className: `font-sans text-[length:var(--font-size-base)] [line-height:var(--line-height-normal)] ${step.className}`,
        captions: tokenCaption(step.token),
      })),
    ];
  }
  if (section === 'headings') {
    return HEADING_STEPS.map((step) => ({
      key: step.key,
      label: step.label,
      sample: `Heading level ${step.key.slice(-1)}`,
      className: step.className,
      captions: metricCaptionsFor(step.key),
    }));
  }
  if (section === 'captions') {
    return CAPTION_STEPS.map((step) => ({
      key: step.key,
      label: step.label,
      sample: 'Secondary detail and supporting metadata.',
      className: step.className,
      captions: metricCaptionsFor(step.key),
    }));
  }
  if (section === 'prose') {
    return [
      {
        key: 'prose',
        label: 'Prose',
        sample: 'Long-form body text reads at the relaxed prose line-height with its declared size and weight.',
        className: 'font-sans text-prose',
        captions: metricCaptionsFor('prose'),
      },
    ];
  }
  return [
    {
      key: 'icon',
      label: 'Icon font',
      sample: 'settings',
      className: 'font-icon text-icon-md',
      captions: [
        ...tokenCaption('font.family.icon'),
        ...tokenCaption('font.size.icon.md'),
        ...tokenCaption('font.family.icon-fallback'),
      ],
    },
  ];
};

const ROOT = 'flex w-full flex-col gap-5 ds-suspends';
/** Phone first: label, specimen and metrics stack; ≥ breakpoint.md the label and the metrics sit beside it. */
const ITEM = 'group flex flex-col gap-2 md:grid md:grid-cols-[auto_1fr_auto] md:items-baseline md:gap-4 ';
const METRICS_ROW = 'flex flex-wrap items-baseline gap-x-3 motion-safe:transition-transform motion-safe:duration-fast motion-safe:ease-standard ';

export const Typography = forwardRef<HTMLElement, TypographyProps>(function Typography(
  { variant, section = null, className, ...rest },
  ref,
) {
  const rows: ExtendedRow[] = section !== null
    ? extendedRows(section)
    : specimens({ variant }).map(({ variant: style }) => ({
        key: style,
        label: STYLE_LABEL[style],
        sample: STYLE_SAMPLE[style],
        className: SAMPLE_STYLE[style],
        captions: metricCaptionsFor(style),
      }));

  return (
    <section
      {...rest}
      ref={ref}
      role="region"
      aria-label={GRID_LABEL}
      data-ui="typography"
      data-part="root"
      data-variant={variant ?? undefined}
      className={[ROOT, className].filter(Boolean).join(' ')}
    >
      {rows.map((row, index) => (
        <div key={row.key} data-part="item" data-variant={row.key} style={{ '--i': index } as CSSProperties} className={`${ITEM} ds-field-enter [animation-delay:calc(var(--i)*var(--stagger-step))]`}>
          {/* label: whole — the style's own name, one line in full. */}
          <span data-part="label" className="ds-row-enter whitespace-nowrap text-caption font-medium text-text-heading">
            {row.label}
          </span>
          {/* specimen: wrap — sample line breaks at spaces, styled by its token. */}
          <p
            data-part="specimen"
            data-text="wrap"
            className={['min-w-0 break-words text-text-heading', row.className].join(' ')}
          >
            {row.sample}
            {row.key === 'mono' ? <span aria-hidden="true" className="ds-caret ms-0.5 inline-block h-[1em] w-[1ch] bg-current align-middle" /> : null}
          </p>
          {/* caption: whole — each metric is one token, wrapped between. */}
          <span className={METRICS_ROW}>
            {row.captions.map((caption, i) => (
              <span key={`${caption.text}.${caption.width ?? 'all'}`} data-part="caption" style={{ '--i': Math.min(i, 8) } as CSSProperties} className={['ds-flag-pop whitespace-nowrap font-mono text-caption text-text-muted', WIDTH_CLASS[caption.width ?? 'all']].filter(Boolean).join(' ')}>
                {caption.text}
              </span>
            ))}
          </span>
        </div>
      ))}
    </section>
  );
});
