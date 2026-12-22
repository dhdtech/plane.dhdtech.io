/** Legacy ToggleSwitch compatibility component mapped onto the shared switch anatomy. */
import { forwardRef, useId, useState, type ButtonHTMLAttributes, type HTMLAttributes } from 'react';
import { Button } from '../button/Button';
import { Label, type LabelProps } from '../label/Label';
import { helperLine } from '../core/_shared/required/core';
import { ChoiceFieldHelper, ChoiceFieldStatus, FIELD_CHOICE_ROOT, FIELD_FOCUS_RING, useSubmitGuard } from '../input-text/useField';
import { translatorFor } from '../messages';

export interface ToggleSwitchProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'onChange' | 'value' | 'type' | 'disabled' | 'required' | 'children' | 'defaultValue'> {
  value?: boolean;
  loading?: boolean;
  label?: string | null;
  helper?: string | null;
  error?: string | null;
  success?: string | null;
  disabled?: boolean;
  required?: boolean;
  layout?: 'between' | 'inline';
  size?: 'sm' | 'md' | 'lg';
  onChange?: (value: boolean) => void;
}

const LABEL_PART = { 'data-part': 'label' } as LabelProps;
const FIELD_ROW = 'flex min-w-0 items-center justify-between gap-2';
const FIELD_ROW_INLINE = 'flex w-fit max-w-full min-w-0 items-center gap-2';
const FIELD_LABEL = 'min-h-[var(--component-field-height)] min-w-0 items-center';
const CONTROL = 'inline-flex min-h-[var(--component-field-height)] min-w-[var(--component-field-height)] shrink-0 cursor-pointer disabled:cursor-not-allowed items-center justify-center gap-2 rounded-full px-1 ' + FIELD_FOCUS_RING;
const TRACK = 'relative inline-flex h-[var(--size-6)] w-[var(--size-10)] shrink-0 items-center rounded-full border-[length:var(--border-width-hairline)] motion-safe:transition-colors motion-safe:duration-fast motion-safe:ease-standard ';
const KNOB = 'absolute top-1/2 size-[var(--icon-size-sm)] -translate-y-1/2 rounded-full shadow-sm motion-safe:transition-[left,scale] motion-safe:duration-[var(--duration-aggressive)] motion-safe:ease-[var(--easing-standard)]';

function sizesOf(size: 'sm' | 'md' | 'lg'): { track: string; knob: string } {
  if (size === 'sm') {
    return { track: TRACK.replace('h-[var(--size-6)] w-[var(--size-10)]', 'h-[var(--size-4)] w-[var(--size-8)]'), knob: KNOB.replace('size-[var(--icon-size-sm)]', 'size-[var(--size-2)]') };
  }
  if (size === 'lg') {
    return { track: TRACK.replace('h-[var(--size-6)] w-[var(--size-10)]', 'h-[var(--size-8)] w-[var(--size-12)]'), knob: KNOB.replace('size-[var(--icon-size-sm)]', 'size-[var(--size-4)]') };
  }
  return { track: TRACK, knob: KNOB };
}

export const ToggleSwitch = forwardRef<HTMLButtonElement, ToggleSwitchProps>(function ToggleSwitch(
  { value, loading = false, label = null, helper = null, error = null, success = null, disabled = false, required = false, layout = 'between', size = 'md', onChange, id, className, ...rest },
  ref,
) {
  const t = translatorFor('toggle-switch');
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
  const state = [checked ? 'checked' : '', disabled ? 'disabled' : '', busy ? 'loading' : '', invalid ? 'invalid' : '', error ? 'error' : ''].filter(Boolean).join(' ');
  const describedBy = [line ? helperId : '', success ? statusId : ''].filter(Boolean).join(' ') || undefined;

  const toggle = () => {
    const next = !checked;
    if (!controlled) setInner(next);
    onChange?.(next);
  };

  return (
    <div {...(rest as unknown as HTMLAttributes<HTMLDivElement>)} data-ui="toggle-switch" data-part="root" data-state={state || undefined} data-size={size} className={[FIELD_CHOICE_ROOT, layout === 'between' ? 'w-full!' : '', 'ds-suspends', className].filter(Boolean).join(' ')}>
      <div className={layout === 'inline' ? FIELD_ROW_INLINE : FIELD_ROW}>
        <Label {...LABEL_PART} htmlFor={controlId} id={labelId} required={required} title={label ?? undefined} className={FIELD_LABEL}>
          <span data-part="choice" className="whitespace-nowrap">{label}</span>
        </Label>
        <Button
          bare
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
          <span className="whitespace-nowrap text-caption text-text-muted max-sm:hidden">{checked ? t('on') : t('off')}</span>
          <span aria-hidden="true" className={[sizesOf(size).track, checked ? 'border-transparent bg-surface-brand' : 'border-border-control bg-surface-sunken'].join(' ')}>
            <span className={[sizesOf(size).knob, checked ? `start-[calc(100%-${size === 'lg' ? 'var(--size-4)' : size === 'sm' ? 'var(--size-2)' : 'var(--icon-size-sm)'})] bg-surface-raised` : 'start-[var(--border-width-thin)] bg-text-body'].join(' ')} />
          </span>
          <span data-part="indicator" aria-hidden={!busy} className={['inline-flex shrink-0 items-center justify-center', busy ? '' : 'invisible'].join(' ')}>
            <span aria-hidden="true" className="size-[var(--icon-size-sm)] shrink-0 motion-safe:animate-spin rounded-full border-[length:var(--border-width-thin)] border-current border-t-transparent" />
            {busy && <span className="sr-only">{t('loading')}</span>}
          </span>
        </Button>
      </div>
      <ChoiceFieldHelper id={helperId} line={line} />
      <ChoiceFieldStatus id={statusId} success={success} />
    </div>
  );
});
