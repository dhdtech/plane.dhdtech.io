/** Switch input with on, off, disabled, loading, invalid and error states. */
import { forwardRef, useId, useState, type ButtonHTMLAttributes } from 'react';
import { Label, type LabelProps } from '../label/Label';
import { Button } from '../button/Button';
import { helperLine } from '../core/_shared/required/core';
import { ChoiceFieldHelper, ChoiceFieldStatus, FIELD_CHOICE_ROOT, FIELD_FOCUS_RING, useSubmitGuard } from '../input-text/useField';
import { translatorFor } from '../messages';

/** A switch with on, off, disabled, loading, invalid and error states. */
export interface InputToggleProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'onChange' | 'value' | 'type' | 'disabled' | 'required' | 'children' | 'defaultValue'> {
  value?: boolean;
  loading?: boolean;
  label?: string | null;
  helper?: string | null;
  error?: string | null;
  success?: string | null;
  disabled?: boolean;
  required?: boolean;
  /** `between` spreads the label and switch across the row; `inline` keeps them adjacent, sized to their content. */
  layout?: 'between' | 'inline';
  /** Switch size scale; `md` keeps the shared switch dimensions. */
  size?: 'sm' | 'md' | 'lg';
  onChange?: (value: boolean) => void;
}

/** Track and knob class pair for one switch size. */
function switchSizes(size: 'sm' | 'md' | 'lg'): { track: string; knob: string } {
  if (size === 'sm') {
    return {
      track: 'relative inline-flex h-[var(--size-4)] w-[var(--size-8)] shrink-0 items-center rounded-full border-[length:var(--border-width-hairline)] transition-colors duration-fast ease-standard motion-safe:transition-transform ',
      knob: KNOB.replace('size-[var(--icon-size-sm)]', 'size-[var(--size-2)]'),
    };
  }
  if (size === 'lg') {
    return {
      track: 'relative inline-flex h-[var(--size-8)] w-[var(--size-12)] shrink-0 items-center rounded-full border-[length:var(--border-width-hairline)] transition-colors duration-fast ease-standard motion-safe:transition-transform ',
      knob: KNOB.replace('size-[var(--icon-size-sm)]', 'size-[var(--size-4)]'),
    };
  }
  return { track: TRACK, knob: KNOB };
}

/** The composed label hook: the switch's label element IS the `label` component's root, so one node
 *  carries both `data-ui="label"` and `data-part="label"` (contract-reference §3). */
const LABEL_PART = { 'data-part': 'label' } as LabelProps;

/** The switch sits at the row's end with its label beside it, and the row is the target. */
const FIELD_ROW = 'flex min-w-0 items-center justify-between gap-2';
const FIELD_ROW_INLINE = 'flex w-fit max-w-full min-w-0 items-center gap-2';
const FIELD_LABEL = 'min-h-[var(--component-field-height)] min-w-0 items-center';
// The switch is its own 44x44 target; track and knob keep their token sizes inside it.
const CONTROL = 'inline-flex min-h-[var(--component-field-height)] min-w-[var(--component-field-height)] shrink-0 cursor-pointer disabled:cursor-not-allowed items-center justify-center gap-2 rounded-full px-1 ' + FIELD_FOCUS_RING;
const TRACK = 'relative inline-flex h-[var(--size-6)] w-[var(--size-10)] shrink-0 items-center rounded-full border-[length:var(--border-width-hairline)] transition-colors duration-fast ease-standard motion-safe:transition-transform ';
// No fill of its own: the knob colour is a role that inverts against its track.
const KNOB =
  'absolute top-1/2 size-[var(--icon-size-sm)] -translate-y-1/2 rounded-full shadow-sm ' +
  'motion-safe:transition-[left,scale] motion-safe:duration-[var(--duration-aggressive)] motion-safe:ease-[var(--easing-standard)]';

export const InputToggle = forwardRef<HTMLButtonElement, InputToggleProps>(function InputToggle(
  {
    value,
    loading = false,
    label = null,
    helper = null,
    error = null,
    success = null,
    disabled = false,
    required = false,
    layout = 'between',
    size = 'md',
    onChange,
    id,
    className,
    ...rest
  },
  ref,
) {
  const t = translatorFor('input-toggle');
  const baseId = useId().replace(/[^a-zA-Z0-9]/g, '');
  const controlId = id ?? `${baseId}-control`;
  const labelId = `${baseId}-label`;
  const helperId = `${baseId}-helper`;
  const statusId = `${baseId}-status`;
  const [inner, setInner] = useState(false);
  useSubmitGuard();

  const controlled = value !== undefined;
  const checked = controlled ? Boolean(value) : inner;
  const validation = required && !checked ? t('required') : null;
  const invalid = Boolean(error) || Boolean(validation);
  const line = helperLine({ error, validation, helper });
  const busy = loading;
  const state = [
    checked ? 'checked' : '',
    disabled ? 'disabled' : '',
    busy ? 'loading' : '',
    invalid ? 'invalid' : '',
    error ? 'error' : '',
  ]
    .filter(Boolean)
    .join(' ');

  const describedBy = [line ? helperId : '', success ? statusId : ''].filter(Boolean).join(' ') || undefined;

  const toggle = () => {
    const next = !checked;
    if (!controlled) setInner(next);
    onChange?.(next);
  };

  return (
    <div data-ui="input-toggle" data-part="root" data-state={state || undefined} data-size={size} className={[FIELD_CHOICE_ROOT, layout === 'between' ? 'w-full!' : '', 'ds-suspends', className].filter(Boolean).join(' ')}>
      <div className={layout === 'inline' ? FIELD_ROW_INLINE : FIELD_ROW}>
        <Label {...LABEL_PART} htmlFor={controlId} id={labelId} required={required} title={label ?? undefined} className={FIELD_LABEL}>
          {/* text: whole -- a short, closed choice, never wrapped. */}
          <span data-part="choice" className="whitespace-nowrap">
            {label}
          </span>
        </Label>
        <Button
          bare
          {...rest}
          ref={ref}
          id={controlId}
          type="button"
          role="switch"
          data-part="control"
          data-state={state || undefined}
          className={[CONTROL, disabled ? 'opacity-[var(--opacity-disabled)]' : ''].filter(Boolean).join(' ')}
          aria-checked={checked}
          aria-label={label ?? undefined}
          aria-invalid={invalid ? 'true' : undefined}
          aria-required={required ? 'true' : undefined}
          aria-describedby={describedBy}
          loading={busy}
          disabled={disabled || busy}
          onClick={toggle}
        >
          {/* The word shows where there is room and drops at 320 (§10 toggle). */}
          <span className="whitespace-nowrap text-caption text-text-muted max-sm:hidden">{checked ? t('on') : t('off')}</span>
          <span
            aria-hidden="true"
            className={[switchSizes(size).track, checked ? 'border-transparent bg-surface-brand' : 'border-border-control bg-surface-sunken'].join(' ')}
          >
            {/* The knob inverts roles between the resting and the chosen tracks. */}
            <span className={[switchSizes(size).knob, checked ? `start-[calc(100%-${size === 'lg' ? 'var(--size-4)' : size === 'sm' ? 'var(--size-2)' : 'var(--icon-size-sm)'}-var(--border-width-thin))] bg-surface-raised` : 'start-[var(--border-width-thin)] bg-text-body'].join(' ')} />
          </span>
          {/* `invisible` keeps the box; `data-ui` marks the toggle's own part. */}
          <span data-ui="input-toggle" data-part="indicator" aria-hidden={!busy} className={['inline-flex shrink-0 items-center justify-center', busy ? '' : 'invisible'].filter(Boolean).join(' ')}>
            <span aria-hidden="true" className="size-[var(--icon-size-sm)] shrink-0 ds-spin motion-reduce:animate-none rounded-full border-[length:var(--border-width-thin)] border-current border-t-transparent" />
            {busy && <span className="sr-only">{t('loading')}</span>}
          </span>
        </Button>
      </div>
      <ChoiceFieldHelper id={helperId} line={line} />
      <ChoiceFieldStatus id={statusId} success={success} />
    </div>
  );
});
