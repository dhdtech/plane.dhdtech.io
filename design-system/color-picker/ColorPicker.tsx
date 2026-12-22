/** Color picker and color input with native color trigger, popover, hex validation, presets and sticky palette. */
import { forwardRef, useId, useState, type HTMLAttributes } from 'react';
import { useTranslator } from '../messages';

export interface ColorPickerProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange'> {
  value?: string | null;
  alpha?: number;
  presets?: Array<string> | null;
  swatches?: Array<string> | null;
  open?: boolean;
  disabled?: boolean;
  error?: string | null;
  label?: string | null;
  onChange?: (hex: string) => void;
  onOpenChange?: (open: boolean) => void;
  onSwatchSelect?: (hex: string) => void;
  onStickySelect?: (hex: string) => void;
}

const DEFAULT_PRESETS = ['#0f766e', '#2563eb', '#7c3aed', '#dc2626', '#f59e0b'];
const ROOT = 'flex w-full min-w-0 max-w-full flex-col gap-2 text-text-body';
const ROW = 'flex w-full min-w-0 flex-wrap items-center gap-2';
const TRIGGER =
  'inline-flex min-h-[var(--component-field-height)] min-w-[var(--component-field-height)] cursor-pointer items-center gap-2 rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised px-2 text-caption text-text-body ' +
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring disabled:cursor-not-allowed disabled:opacity-[var(--opacity-disabled)]';
const PREVIEW = 'inline-block size-[var(--size-6)] shrink-0 rounded-sm border-[length:var(--border-width-hairline)] border-border-default';
const NATIVE = 'size-[var(--component-field-height)] cursor-pointer rounded-md border-0 bg-transparent';
const PANEL =
  'flex w-full min-w-0 flex-col gap-3 rounded-md border-[length:var(--border-width-hairline)] border-border-card bg-surface-raised p-3 shadow-md';
const GRID = 'flex w-full min-w-0 flex-wrap gap-2';
const SWATCH =
  'inline-flex size-[var(--component-field-height)] cursor-pointer items-center justify-center rounded-md border-[length:var(--border-width-hairline)] border-border-default ' +
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring disabled:cursor-not-allowed disabled:opacity-[var(--opacity-disabled)]';
const INPUT =
  'block w-full min-w-0 rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-sunken px-3 py-2 min-h-[var(--component-field-height)] text-body text-text-body outline-none disabled:cursor-not-allowed disabled:opacity-[var(--opacity-disabled)]';
const FEEDBACK = 'm-0 text-caption text-text-muted';
const NOTE = 'm-0 text-caption text-warning';
const ERROR = 'm-0 text-caption text-error';

function normalizeHex(input: string): string | null {
  const match = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(input.trim());
  if (!match) return null;
  const h = match[1]!.toLowerCase();
  return `#${h.length === 3 ? h.split('').map((c) => c + c).join('') : h}`;
}

function luminance(hex: string): number {
  const h = normalizeHex(hex) ?? '#000000';
  const rgb = [1, 3, 5]
    .map((i) => parseInt(h.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)));
  return 0.2126 * rgb[0]! + 0.7152 * rgb[1]! + 0.0722 * rgb[2]!;
}

function contrastOnWhite(hex: string): number {
  return 1.05 / (luminance(hex) + 0.05);
}

export const ColorPicker = forwardRef<HTMLDivElement, ColorPickerProps>(function ColorPicker(
  {
    value = '#0f766e',
    alpha = 1,
    presets = null,
    swatches = null,
    open: openProp = null,
    disabled = false,
    error = null,
    label = null,
    onChange,
    onOpenChange,
    onSwatchSelect,
    onStickySelect,
    className,
    ...rest
  },
  ref,
) {
  const t = useTranslator('color-picker');
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const [color, setColor] = useState(normalizeHex(value ?? '') ?? '#0f766e');
  const [hexText, setHexText] = useState(normalizeHex(value ?? '') ?? '#0f766e');
  const [hexError, setHexError] = useState<string | null>(null);
  const [innerOpen, setInnerOpen] = useState(false);
  const [innerAlpha, setInnerAlpha] = useState(alpha);
  const [sticky, setSticky] = useState<Array<string>>(swatches ?? []);
  const presetList = presets ?? DEFAULT_PRESETS;
  const isOpen = openProp ?? innerOpen;
  const isAlpha = Math.max(0, Math.min(1, innerAlpha));
  const bad = Boolean(error || hexError);
  const states = [isOpen ? 'open' : '', disabled ? 'disabled' : '', bad ? 'error' : ''].filter(Boolean).join(' ');
  const ratio = contrastOnWhite(color);
  const low = ratio < 3;
  const panelId = `${uid}-panel`;
  const errorId = `${uid}-error`;

  const commit = (next: string, source: 'preset' | 'swatch' | 'sticky' | 'native' | 'hex') => {
    const hex = normalizeHex(next);
    if (!hex) {
      setHexError(t('invalidHex'));
      return;
    }
    setColor(hex);
    setHexText(hex);
    setHexError(null);
    if (source === 'swatch' || source === 'preset') {
      setSticky((prev) => (prev.includes(hex) ? prev : [...prev, hex].slice(-8)));
    }
    if (source === 'sticky') onStickySelect?.(hex);
    if (source === 'swatch') onSwatchSelect?.(hex);
    onChange?.(hex);
  };

  const toggle = () => {
    if (disabled) return;
    const next = !isOpen;
    if (openProp === null) setInnerOpen(next);
    onOpenChange?.(next);
  };

  const changeAlpha = (next: number) => {
    const clamped = Math.max(0, Math.min(1, next));
    setInnerAlpha(clamped);
  };

  return (
    <div
      {...rest}
      ref={ref}
      data-ui="color-picker"
      data-part="root"
      data-state={states || undefined}
      role="group"
      aria-label={label ?? t('label')}
      className={[ROOT, className].filter(Boolean).join(' ')}
    >
      <div className={ROW} role="group" aria-label={label ?? t('label')}>
        <button
          type="button"
          data-part="trigger"
          className={TRIGGER}
          aria-expanded={isOpen}
          aria-controls={panelId}
          aria-label={t('triggerLabel', { color })}
          disabled={disabled}
          onClick={toggle}
        >
          <span data-part="preview" className={PREVIEW} style={{ backgroundColor: color, opacity: isAlpha }} aria-hidden="true" />
          <span className="truncate">{color}</span>
        </button>
        <input
          data-part="color-input"
          type="color"
          aria-label={t('nativeLabel')}
          className={NATIVE}
          value={color}
          disabled={disabled}
          onChange={(event) => commit(event.target.value, 'native')}
        />
      </div>

      <div id={panelId} data-part="panel" hidden={!isOpen} role="dialog" aria-label={t('panelLabel')} className={PANEL}>
        <div className={GRID}>
          {presetList.map((preset) => (
            <button
              key={`preset-${preset}`}
              type="button"
              data-part="preset"
              data-color={preset}
              aria-label={t('presetNamed', { color: preset })}
              aria-pressed={normalizeHex(preset) === color}
              className={SWATCH}
              style={{ backgroundColor: preset }}
              disabled={disabled}
              onClick={() => commit(preset, 'preset')}
            />
          ))}
        </div>
        <div className={GRID}>
          {(swatches ?? []).map((swatch) => (
            <button
              key={`swatch-${swatch}`}
              type="button"
              data-part="swatch"
              data-color={swatch}
              aria-label={t('swatchNamed', { color: swatch })}
              className={SWATCH}
              style={{ backgroundColor: swatch }}
              disabled={disabled}
              onClick={() => commit(swatch, 'swatch')}
            />
          ))}
        </div>
        <div className={GRID} aria-label={t('stickyLabel')}>
          {sticky.map((stickyColor) => (
            <button
              key={`sticky-${stickyColor}`}
              type="button"
              data-part="sticky"
              data-color={stickyColor}
              aria-label={t('stickyNamed', { color: stickyColor })}
              className={SWATCH}
              style={{ backgroundColor: stickyColor }}
              disabled={disabled}
              onClick={() => commit(stickyColor, 'sticky')}
            />
          ))}
        </div>
        <div className="flex w-full min-w-0 flex-col gap-1">
          <input
            data-part="hex-input"
            type="text"
            aria-label={t('hexLabel')}
            placeholder="#0f766e"
            aria-describedby={errorId}
            aria-invalid={bad ? 'true' : undefined}
            className={INPUT}
            value={hexText}
            disabled={disabled}
            onChange={(event) => {
              setHexText(event.target.value);
              const hex = normalizeHex(event.target.value);
              if (!hex) { setHexError(t('invalidHex')); return; }
              setHexError(null);
              setColor(hex);
              onChange?.(hex);
            }}
          />
        </div>
        <div className="flex w-full min-w-0 items-center gap-2">
          <input
            data-part="alpha"
            type="range"
            min={0}
            max={1}
            step={0.01}
            aria-label={t('alphaLabel')}
            value={isAlpha}
            disabled={disabled}
            className="w-full"
            onChange={(event) => changeAlpha(Number(event.target.value))}
          />
          <span className="shrink-0 text-caption text-text-muted">{Math.round(isAlpha * 100)}%</span>
        </div>
        <p data-part="contrast-feedback" aria-live="polite" className={FEEDBACK}>
          {t('contrastFeedback', { ratio: ratio.toFixed(2) })}
        </p>
        <p data-part="note" role="status" hidden={!low} className={NOTE}>
          {low ? t('contrastNote', { ratio: ratio.toFixed(2) }) : ''}
        </p>
        <p id={errorId} data-part="error" role={bad ? 'alert' : undefined} hidden={!bad} className={ERROR}>{hexError ?? error ?? ''}</p>
      </div>
    </div>
  );
});
