/**
 * InputEmail component: styled email text field with validation and shared field states.
 */
import { forwardRef, useCallback, useRef, type InputHTMLAttributes } from 'react';
import type { Emit } from '../core/_kit/core';
import type { FieldAction, FieldProps, FieldState } from '../core/_shared/field/core';
import { core, type IEProps } from '../core/input-email/core';
import {
  cn,
  FieldHelper,
  FieldLabel,
  FIELD_CONTROL,
  FIELD_ROOT,
  useCaret,
  useCustomValidity,
  useField,
  reactAttrs,
  useSubmitGuard,
} from '../input-text/useField';

/** The root is a region, not a control: it carries no press kick. */
const ROOT_MOTION =
  'ds-suspends data-[dirty=true]:[animation-play-state:paused] data-[state~=focused]:[animation-play-state:paused]';

/** §10 -- a styled text field validated as an email address. An invalid address renders the red error
 *  state on blur or submit and refuses the form's submit; the value stays a string. */
export interface InputEmailProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'value' | 'type' | 'disabled' | 'required'>,
    FieldProps {
  value?: string | null;
  onChange?: (value: string) => void;
}

export const InputEmail = forwardRef<HTMLDivElement, InputEmailProps>(function InputEmail(
  {
    value = null,
    onChange,
    label = null,
    helper = null,
    error = null,
    success = null,
    disabled = false,
    required = false,
    id,
    className,
    ...rest
  },
  ref,
) {
  const controlRef = useRef<HTMLInputElement | null>(null);
  const emit = useCallback(
    (event: Emit) => {
      if (event.name === 'onChange') onChange?.(String(event.payload ?? ''));
    },
    [onChange],
  );
  const binding = useField<IEProps, FieldState<string>, FieldAction<string>>(
    core,
    { value, label, helper, error, success, disabled, required },
    emit,
    id,
  );

  useCaret(controlRef, binding.state);
  useSubmitGuard();
  useCustomValidity(controlRef, binding.tone === 'error' ? binding.message : null);

  return (
    <div ref={ref} {...binding.attrs.root} data-ui="input-email" data-part="root" data-dirty={binding.state.text !== '' ? true : undefined} className={cn(FIELD_ROOT, ROOT_MOTION, className)}>
      <FieldLabel binding={binding} label={label} required={required} />

      <div className="group relative flex w-full min-w-0 items-center ds-field-enter">
        <input
          {...reactAttrs(binding.attrs.control ?? {})}
          {...rest}
          ref={controlRef}
          role="textbox"
          // Real email type, autofill hint, no autocorrect over a spelled-out address.
          type="email"
          inputMode="email"
          autoComplete={rest.autoComplete ?? 'email'}
          autoCapitalize={rest.autoCapitalize ?? 'none'}
          spellCheck={rest.spellCheck ?? false}
          data-part="control"
          className={cn(FIELD_CONTROL, 'peer text-ellipsis motion-safe:active:scale-[var(--motion-press-scale)] motion-safe:data-[state~=invalid]:[animation:ds-field-shake_var(--duration-aggressive)_var(--easing-standard)]')}
          value={binding.state.text}
          disabled={disabled === true}
          required={required === true}
          onChange={(event) => binding.dispatch({ type: 'input', text: event.target.value })}
          onBlur={() => binding.dispatch({ type: 'blur' })}
        />
        {/* Focus underline sweeps in; the ring alone never says editing is active. */}
        <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-[var(--focus-ring-width)] [transform-origin:var(--origin-inline-start)] scale-x-0 bg-surface-brand motion-safe:transition-transform motion-safe:duration-aggressive motion-safe:ease-standard peer-" />
      </div>

      <FieldHelper binding={binding} />
    </div>
  );
});
