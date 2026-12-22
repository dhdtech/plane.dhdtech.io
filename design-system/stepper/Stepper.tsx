/** Stepper component showing numbered progress across ordered steps. */
import { forwardRef, useId, useState, type CSSProperties, type HTMLAttributes, type KeyboardEvent } from 'react';
import { Check, CircleAlert } from 'lucide-react';
import { Button } from '../button/Button';
import { Progress } from '../progress/Progress';
import { translatorFor } from '../messages';
import type { Step } from '../types';

/** §34 -- the axis the run is laid out on: across, or down. */
export type StepperOrientation = 'horizontal' | 'vertical';

export interface StepperProps extends Omit<HTMLAttributes<HTMLOListElement>, 'onChange' | 'children'> {
  steps?: Step[];
  orientation?: StepperOrientation;
  clickable?: boolean;
  currentStep?: number;
  onChange?: (index: number) => void;
}

const DEFAULT_ORIENTATION: StepperOrientation = 'horizontal';
const DEFAULT_STEPS: Step[] = [];
const DEFAULT_CLICKABLE = false;

/** Above this many steps the run is summarised rather than read in full (§34). */
const SUMMARY_FROM = 4;

const FOCUS =
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring focus-visible:ring-offset-[length:var(--focus-ring-offset)] ' +
  'focus-visible:ring-offset-surface-default';

/** One status map, read by the marker's state, its glyph and its word -- never three chains that can disagree. */
const MARKER_STATE: Record<string, string> = {
  current: 'current',
  error: 'error',
  disabled: 'disabled',
};

// cursor follows the clickable prop, not the marker look: no false affordance.
const MARKER =
  'inline-flex min-h-[var(--component-field-height)] min-w-[var(--component-field-height)] shrink-0 items-center justify-center rounded-full border-[length:var(--border-width-hairline)] aria-disabled:cursor-not-allowed ' +
  'border-border-default bg-surface-raised text-caption font-semibold whitespace-nowrap text-text-heading ' +
  `${FOCUS} motion-safe:transition-[background-color,border-color,color,transform] motion-safe:duration-base motion-safe:ease-standard motion-safe:active:scale-[var(--motion-press-scale)] ` +
  'data-[state~=current]:border-surface-brand data-[state~=current]:bg-surface-brand data-[state~=current]:text-text-on-brand ' +
  'data-[state~=error]:border-error data-[state~=error]:text-error ' +
  'data-[state~=disabled]:border-border-default data-[state~=disabled]:text-text-muted ' +
  'data-[state~=disabled]:[opacity:var(--opacity-disabled)] data-[state~=active]:bg-surface-pressed';

/** The connector between two steps follows the run's axis -- "the separators run vertically" (§34/contract). */
const SEPARATOR_H = 'hidden h-px flex-1 self-center bg-border-default sm:block';
const SEPARATOR_V = 'w-px shrink-0 self-stretch min-h-[var(--space-4)] bg-border-default';

/**
 * Clamp a step index into the valid range for the given total.
 *
 * @param value - Requested step index.
 * @param total - Total number of steps.
 * @returns The clamped index, or zero when empty.
 */
const clampIndex = (value: number, total: number) => Math.min(Math.max(value, 0), Math.max(total - 1, 0));

/**
 * §34 -- numbered progress across steps. The marker carries the number, or the status glyph where the
 * status has one, and the status word travels beside it, because a glyph or a tint alone is not a status.
 *
 * The summary row (`step-count`, `progress`, `step-list`) is the phone form of a long run: it is declared
 * `optional` where it is not owed by every set of steps, and a run longer than three steps is the one that
 * needs it. `orientation` decides the block's axis; the phone frame stacks a horizontal run by itself.
 */
export const Stepper = forwardRef<HTMLOListElement, StepperProps>(function Stepper(
  {
    steps = DEFAULT_STEPS,
    orientation = DEFAULT_ORIENTATION,
    clickable = DEFAULT_CLICKABLE,
    currentStep,
    onChange,
    className,
    ...rest
  },
  ref,
) {
  const base = useId();
  const t = translatorFor('stepper');
  const [pressed, setPressed] = useState<number | null>(null);
  const [listOpen, setListOpen] = useState(false);

  const total = steps.length;
  const marked = currentStep === undefined ? 0 : clampIndex(currentStep, total);
  const summarised = total >= SUMMARY_FROM;
  const vertical = orientation === 'vertical';
  const listId = `${base}-list`;
  const position = t('stepOf', { step: marked + 1, steps: total });

  const activate = (index: number) => {
    if (!clickable) return;
    if (steps[index]?.status === 'disabled') return;
    onChange?.(index);
  };

  /* Exactly the keys the entry binds, and only where it binds them. */
  const onMarkerKey = (event: KeyboardEvent<HTMLSpanElement>, index: number) => {
    if (!clickable) return;
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    activate(index);
  };

  return (
    <ol
      {...rest}
      ref={ref}
      data-ui="stepper"
      data-part="root"
      data-orientation={orientation}
      data-clickable={clickable ? 'true' : undefined}
      className={[
        // No flex-wrap: a rail never breaks rows; connectors shorten instead (§34).
        'm-0 flex w-full list-none items-start gap-2 p-0 ds-suspends',
        vertical ? 'flex-col' : 'flex-col sm:flex-row',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {total === 0 ? (
        // A run with no steps renders the message alone, never "Step 1 of 0".
        <li className="w-full text-body text-text-muted ds-list-enter">{t('empty')}</li>
      ) : (
        <>
          {/* text: whole, above the label -- the phone form of a short run. */}
          {!summarised && (
            <li className="w-full sm:hidden ds-list-enter">
              <span data-part="step-count" className="block text-caption whitespace-nowrap text-text-muted">
                {position}
              </span>
            </li>
          )}

          {/* Progress bar; part on wrapper: primitive root declares data-part root. */}
          {summarised && (
            <li className="w-full sm:hidden">
              <div data-part="progress">
                <Progress size="sm" value={((marked + 1) / total) * 100} aria-label={position} />
              </div>
            </li>
          )}

          {/* The whole run, opened in place; keeps intrinsic width on wide form. */}
          {summarised && (
            <li className="flex w-full flex-col gap-2 sm:w-auto">
              <Button
                variant="outline"
                size="sm"
                block
                data-part="step-list"
                aria-expanded={listOpen}
                aria-controls={listId}
                className={`cursor-pointer items-center justify-between! gap-2 rounded-md border-border-default! bg-surface-raised! px-3 text-body text-text-body sm:w-auto! ${FOCUS}`}
                onActivate={() => setListOpen((was) => !was)}
              >
                {steps[marked]!.label}
              </Button>
              {/* The whole run as a list: summarises, never hides a step. */}
              <ul id={listId} hidden={!listOpen} className="m-0 flex list-none flex-col gap-2 p-0">
                {steps.map((step, index) => (
                  <li key={`${base}-row-${index}`} className="flex items-center justify-between gap-2 text-body text-text-body">
                    <span className="truncate">{step.label}</span>
                    <span className="whitespace-nowrap text-caption text-text-muted">
                      {t(step.status === 'disabled' ? 'disabled' : step.status)}
                    </span>
                  </li>
                ))}
              </ul>
            </li>
          )}

          {steps.map((step, index) => {
            const declared = step.status;
            // currentStep marks the current step; a declared status renders the same.
            const isCurrent = index === marked;
            const isDisabled = declared === 'disabled';
            const markerState =
              [
                ...new Set([
                  ...(pressed === index ? ['active'] : []),
                  ...(isCurrent || declared === 'current' ? ['current'] : []),
                  ...(MARKER_STATE[declared] ? [MARKER_STATE[declared]] : []),
                ]),
              ].join(' ') || undefined;
            const glyph = declared === 'complete' ? Check : declared === 'error' ? CircleAlert : null;
            const labelId = `${base}-label-${index}`;
            const optionalId = `${base}-optional-${index}`;
            // Marker name comes from the label and optional node ids, never fragments.
            const markerLabelledBy = clickable
              ? [labelId, step.optional ? optionalId : null].filter(Boolean).join(' ')
              : undefined;
            return (
              <li
                key={`${base}-step-${index}`}
                data-part="item"
                data-state={isCurrent ? 'current' : undefined}
                data-status={declared}
                aria-current={isCurrent ? 'step' : undefined}
                className={`${
                  vertical ? 'flex w-full flex-col items-start' : 'flex w-full items-center sm:w-auto sm:flex-1'
                } gap-2 ds-row-enter [animation-duration:var(--duration-aggressive)]`}
                style={{ '--i': Math.min(index, 8) } as CSSProperties}
              >
                <span
                  data-part="step-marker"
                  data-state={markerState}
                  tabIndex={clickable && !isDisabled ? 0 : undefined}
                  role={clickable ? 'button' : undefined}
                  aria-disabled={isDisabled || undefined}
                  aria-labelledby={markerLabelledBy}
                  className={`${MARKER}${clickable ? ' cursor-pointer' : ' cursor-default'}${isCurrent ? ' ds-st-current ds-suspends' : ''}`}
                  onClick={() => activate(index)}
                  onKeyDown={(event) => onMarkerKey(event, index)}
                  onPointerDown={() => setPressed(index)}
                  onPointerUp={() => setPressed(null)}
                  onPointerLeave={() => setPressed(null)}
                  onBlur={() => setPressed(null)}
                >
                  {glyph ? (
                    <>
                      {glyph === Check ? (
                        <Check aria-hidden="true" className="size-4" />
                      ) : (
                        <CircleAlert aria-hidden="true" className="size-4" />
                      )}
                      {/* The number is not lost when the glyph replaces it. */}
                      <span className="sr-only">{index + 1}</span>
                    </>
                  ) : (
                    index + 1
                  )}
                </span>
                <span className="flex min-w-0 flex-col">
                  <span data-part="label" id={labelId} className={`text-body text-text-body${isCurrent ? ' font-semibold' : ''}`}>
                    {step.label}
                  </span>
                  <span data-part="caption" className="text-caption text-text-muted">
                    {t('stepOf', { step: index + 1, steps: total })}
                  </span>
                  {step.optional && (
                    <span id={optionalId} className="text-caption text-text-muted">
                      {t('optional')}
                    </span>
                  )}
                </span>
                {/* Status is a word beside the marker, never glyph or tint alone. */}
                <span data-part="status" className="whitespace-nowrap text-caption text-text-muted">
                  {t(declared === 'disabled' ? 'disabled' : declared)}
                </span>
                {index < total - 1 && (
                  <span
                    aria-hidden="true"
                    data-part="separator"
                    className={`${vertical ? SEPARATOR_V : SEPARATOR_H}${declared === 'complete' ? ' ds-active-wash' : ''}`}
                  />
                )}
              </li>
            );
          })}
        </>
      )}
    </ol>
  );
});
