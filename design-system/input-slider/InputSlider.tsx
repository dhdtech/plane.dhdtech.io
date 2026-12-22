/**
 * InputSlider component: single or ranged value control on a track with ticks and a readout.
 */
import { forwardRef, useEffect, useId, useState, type HTMLAttributes } from 'react';
import * as Slider from '@radix-ui/react-slider';
import { Label, type LabelProps } from '../label/Label';
import { helperLine } from '../core/_shared/required/core';
import { useSubmitGuard } from '../input-text/useField';
import { translatorFor } from '../messages';

export type SliderValue = number | [number, number];

/** A single value or a range on a track; the ranged form renders two thumbs. */
export interface InputSliderProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'children' | 'defaultValue'> {
  value?: SliderValue;
  min?: number;
  max?: number;
  step?: number;
  ticks?: boolean;
  labels?: boolean;
  label?: string | null;
  helper?: string | null;
  error?: string | null;
  success?: string | null;
  disabled?: boolean;
  required?: boolean;
  onChange?: (value: SliderValue) => void;
}

/** The composed label hook: the slider's label element IS the `label` component's root, so one node
 *  carries both `data-ui="label"` and `data-part="label"` (contract-reference §3). */
const LABEL_PART = { 'data-part': 'label' } as LabelProps;

const FIELD_ROOT = 'flex w-full min-w-[var(--size-widget-min)] max-w-full flex-col gap-2';
const FIELD_HELPER = 'w-full text-caption leading-normal text-text-muted data-[tone=error]:text-error data-[tone=success]:text-success';
const FOCUS_RING = 'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring focus-visible:ring-offset-[length:var(--focus-ring-offset)] focus-visible:ring-offset-surface-default';
/** The track declares `touch-action: pan-y`: a vertical swipe scrolls the page, a horizontal one drags. */
const CONTROL = 'relative flex w-full min-w-0 touch-pan-y select-none items-center min-h-[var(--component-field-height)]';
/** The readout is `whole` and rides above the thumb being dragged, because the finger covers it. */
const READOUT = 'pointer-events-none absolute top-0 -translate-x-1/2 whitespace-nowrap text-caption text-text-body ds-list-enter';
const THUMB = 'flex min-h-[var(--component-field-height)] min-w-[var(--component-field-height)] cursor-pointer items-center justify-center rounded-full ' + FOCUS_RING;
/** The tick row never crowds the track: at most one mark per tick token's worth of the span. */
const MAX_TICKS = 21;

export const InputSlider = forwardRef<HTMLDivElement, InputSliderProps>(function InputSlider(
  {
    value,
    min = 0,
    max = 100,
    step = 1,
    ticks = false,
    labels = false,
    label = null,
    helper = null,
    error = null,
    success = null,
    disabled = false,
    required = false,
    onChange,
    id,
    className,
    ...rest
  },
  ref,
) {
  const { dir, ...sliderRest } = rest;
  const t = translatorFor('input-slider');
  const baseId = useId().replace(/[^a-zA-Z0-9]/g, '');
  const controlId = id ?? `${baseId}-control`;
  const labelId = `${baseId}-label`;
  const helperId = `${baseId}-helper`;
  const [inner, setInner] = useState<SliderValue>(min);
  const [active, setActive] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  useSubmitGuard();

  const controlled = value !== undefined;
  const current = controlled ? value : inner;
  const pair = Array.isArray(current) ? current : [current];
  // A required slider with no finite value is invalid; the value decides, not a flag.
  const validation = required && pair.some((n) => !Number.isFinite(n)) ? t('required') : null;
  const invalid = Boolean(error) || Boolean(validation);
  // No `status` part is declared, so success renders in the helper line.
  const line = helperLine({ error, validation, success, helper });
  const state = [disabled ? 'disabled' : '', active ? 'active' : '', invalid ? 'invalid' : '', error ? 'error' : '']
    .filter(Boolean)
    .join(' ');

  // Active ends on pointer release anywhere; a drag leaving the track still ends.
  useEffect(() => {
    if (!active) return;
    const doc = window.document;
    const release = () => setActive(false);
    doc.addEventListener('pointerup', release, true);
    doc.addEventListener('pointercancel', release, true);
    return () => {
      doc.removeEventListener('pointerup', release, true);
      doc.removeEventListener('pointercancel', release, true);
    };
  }, [active]);

  const describedBy = line ? helperId : undefined;
  // Absent values read as the em dash, and Radix gets a finite seat to keep the track.
  const shown = (n: number) => (Number.isFinite(n) ? String(n) : '—');
  const readout = Array.isArray(current) ? `${shown(current[0])} – ${shown(current[1])}` : shown(current);
  const seat = pair.map((n) => (Number.isFinite(n) ? Math.min(Math.max(n, min), max) : min));
  const seatIndex = Math.min(activeIndex, seat.length - 1);
  const band = max > min ? ((seat[seatIndex]! - min) / (max - min)) * 100 : 0;
  const stride = Math.max(1, Math.ceil((max - min) / step / MAX_TICKS));
  const marks: number[] = [];
  if (ticks && max > min) for (let at = min; at <= max; at += step * stride) marks.push(at);

  const emit = (next: Array<number>) => {
    const moved = next.findIndex((n, i) => n !== seat[i]);
    if (moved >= 0) setActiveIndex(moved);
    const out: SliderValue = Array.isArray(current) ? [next[0]!, next[1]!] : next[0]!;
    if (!controlled) setInner(out);
    onChange?.(out);
  };

  return (
    <div data-ui="input-slider" data-part="root" data-state={state || undefined} className={[FIELD_ROOT, 'ds-suspends', 'motion-safe:active:scale-[var(--motion-press-scale)]', className].filter(Boolean).join(' ')}>
      <Label {...LABEL_PART} htmlFor={controlId} id={labelId} required={required}>
        {label}
      </Label>
      <div
        className="relative w-full pt-6"
        onPointerDownCapture={() => !disabled && setActive(true)}
        onPointerUpCapture={() => setActive(false)}
        onPointerCancelCapture={() => setActive(false)}
      >
        <span data-part="value" hidden={!active && !invalid} className={READOUT} style={{ left: `${band}%` }}>
          {readout}
        </span>
        <Slider.Root
          {...sliderRest}
          dir={dir === 'rtl' ? 'rtl' : dir === 'ltr' ? 'ltr' : undefined}
          ref={ref}
          asChild
          min={min}
          max={max}
          step={step}
          disabled={disabled}
          value={seat}
          onValueChange={emit}
          onBlur={() => setActive(false)}
        >
          <div
            id={controlId}
            data-part="control"
            data-state={state || undefined}
            className={CONTROL}
            aria-invalid={invalid ? 'true' : undefined}
            aria-describedby={describedBy}
          >
            <Slider.Track asChild>
              <div
                data-part="track"
                className="relative h-[var(--size-2)] grow rounded-full bg-surface-sunken ds-active-wash"
              >
                <Slider.Range asChild>
                  <div
                    data-part="indicator"
                    className={[
                      'absolute h-full rounded-full motion-safe:transition-[background-color] motion-safe:duration-fast',
                      invalid ? 'bg-error' : 'bg-surface-brand',
                    ].join(' ')}
                  />
                </Slider.Range>
                {marks.map((mark) => (
                  <span
                    key={mark}
                    data-part="tick"
                    className="absolute top-0 h-full w-px -translate-x-1/2 bg-text-muted"
                    style={{ left: `${((mark - min) / (max - min)) * 100}%` }}
                  />
                ))}
              </div>
            </Slider.Track>
            {seat.map((_seat, index) => (
              <Slider.Thumb
                key={index}
                asChild
                // A lone thumb takes the label; a range names each end itself.
                aria-labelledby={label != null && seat.length === 1 ? labelId : undefined}
                aria-label={seat.length > 1 ? `${label ?? ''} ${t(index === 0 ? 'lower' : 'upper')}`.trim() : (label ?? undefined)}
                aria-describedby={describedBy}
                // Invalid/required rides the focusable element the user is on.
                aria-invalid={invalid ? 'true' : undefined}
                aria-required={required ? 'true' : undefined}
                // Readout and announced value use `current`, not the clamped seat.
                aria-valuetext={Array.isArray(current) ? shown(current[index]!) : shown(current)}
              >
                {/* 44x44: hit area is the thumb box; the knob span sits inside. */}
                <span data-part="thumb" className={THUMB}>
                  <span
                    aria-hidden="true"
                    className={[
                      'size-[var(--icon-size-md)] rounded-full border-[length:var(--border-width-hairline)] shadow-sm motion-safe:transition-[background-color,border-color,transform] motion-safe:duration-[var(--duration-base)] motion-safe:ease-[var(--easing-standard)]',
                      disabled ? 'border-border-strong bg-surface-pressed' : 'border-transparent bg-surface-brand',
                    ].join(' ')}
                  />
                </span>
              </Slider.Thumb>
            ))}
          </div>
        </Slider.Root>
        {labels ? (
          <div className="flex items-center justify-between">
            <span data-part="bound" className="whitespace-nowrap text-caption text-text-muted">
              {min}
            </span>
            <span data-part="bound" className="whitespace-nowrap text-caption text-text-muted">
              {max}
            </span>
          </div>
        ) : null}
      </div>
      <p id={helperId} data-part="helper" data-tone={line?.tone} hidden={!line} className={FIELD_HELPER}>
        {line ? <span role={line.tone === 'error' ? 'alert' : line.tone === 'success' ? 'status' : undefined}>{line.text}</span> : null}
      </p>
    </div>
  );
});
