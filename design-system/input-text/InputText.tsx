/** Labelled free-text input with helper, error, success and trailing-action support. */
import { forwardRef, useCallback, useRef, type InputHTMLAttributes, type ReactNode } from 'react';
import type { Emit } from '../core/_kit/core';
import type { FieldAction, FieldProps, FieldState } from '../core/_shared/field/core';
import { core, type ITProps } from '../core/input-text/core';
import {
  cn,
  FieldHelper,
  FieldLabel,
  FIELD_CONTROL,
  FIELD_FOCUS_RING,
  FIELD_ROOT,
  useCaret,
  useCustomValidity,
  useField,
  reactAttrs,
  useSubmitGuard,
} from './useField';

/** §10 -- free text with label, helper, error and success, validated on blur or submit, never on a
 *  pristine field. A required field left empty is invalid and the platform refuses the form's submit. */
export interface InputTextProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'value' | 'type' | 'disabled' | 'required' | 'size'>,
    FieldProps {
  value?: string | null;
  onChange?: (value: string) => void;
  /** Visual field mode: `primary` fills the box, `transparent` keeps the border only, `true-transparent` removes both. */
  mode?: 'primary' | 'transparent' | 'true-transparent';
  /** Field size scale; `md` keeps the 44px field height. */
  size?: 'xs' | 'sm' | 'md';
  /** Optional control rendered inside the field's trailing edge, vertically centred with the input. */
  trailingAction?: ReactNode;
}

/** Builds the control class for a mode/size pair while keeping the default frame identical. */
function controlClass(mode: 'primary' | 'transparent' | 'true-transparent', size: 'xs' | 'sm' | 'md'): string {
  const base =
    'block w-full min-w-0 max-w-full rounded-md text-text-body placeholder:text-text-muted outline-none ' +
    'disabled:cursor-not-allowed disabled:bg-surface-disabled disabled:text-text-muted ' +
    'motion-safe:transition-[border-color,box-shadow] motion-safe:duration-fast motion-safe:ease-standard';
  const focus = FIELD_FOCUS_RING;
  const box =
    mode === 'primary'
      ? 'bg-surface-sunken [border:var(--component-field-border)]'
      : mode === 'transparent'
        ? 'bg-transparent [border:var(--component-field-border)]'
        : 'bg-transparent border-transparent [border-width:var(--border-width-hairline)]';
  const sizing =
    size === 'xs'
      ? 'min-h-[var(--size-8)] px-2 text-caption'
      : size === 'sm'
        ? 'min-h-[var(--size-10)] px-2 text-caption'
        : 'min-h-[var(--component-field-height)] px-2 text-body';
  const invalid = 'aria-[invalid=true]:[border:var(--component-field-border-invalid)]';
  return cn(base, sizing, box, invalid, focus);
}

export const InputText = forwardRef<HTMLDivElement, InputTextProps>(function InputText(
  {
    value = null,
    onChange,
    label = null,
    helper = null,
    error = null,
    success = null,
    disabled = false,
    required = false,
    mode = 'primary',
    size = 'md',
    trailingAction = null,
    id,
    className,
    'data-part': callerPart,
    ...rest
  }: InputTextProps & { 'data-part'?: string },
  ref,
) {
  const controlRef = useRef<HTMLInputElement | null>(null);
  const emit = useCallback(
    (event: Emit) => {
      if (event.name === 'onChange') onChange?.(String(event.payload ?? ''));
    },
    [onChange],
  );
  const binding = useField<ITProps, FieldState<string>, FieldAction<string>>(
    core,
    { value, label, helper, error, success, disabled, required },
    emit,
    id,
  );

  useCaret(controlRef, binding.state);
  useSubmitGuard();
  // The browser refuses submit on an invalid control and focuses the first invalid.
  useCustomValidity(controlRef, binding.tone === 'error' ? binding.message : null);

  const control = (
    <input
      {...reactAttrs(binding.attrs.control ?? {})}
      {...rest}
      ref={controlRef}
      role="textbox"
      type="text"
      inputMode="text"
      data-part={callerPart ?? 'control'}
      // text: single -- one line, and a value too long for the box ends in an ellipsis.
      data-mode={mode}
      data-size={size}
      className={cn(
        mode === 'primary' && size === 'md' ? FIELD_CONTROL : controlClass(mode, size),
        'text-ellipsis',
        'ds-field-enter motion-safe:ease-[var(--easing-standard)]',
        binding.tone === 'error' ? 'ds-error-shake' : '',
        trailingAction ? 'pe-[calc(var(--component-field-height)+var(--space-2))]!' : '',
      )}
      value={binding.state.text}
      disabled={disabled === true}
      required={required === true}
      onChange={(event) => binding.dispatch({ type: 'input', text: event.target.value })}
      onBlur={() => binding.dispatch({ type: 'blur' })}
    />
  );

  return (
    <div ref={ref} {...binding.attrs.root} data-ui="input-text" data-part="root" className={cn(FIELD_ROOT, 'ds-suspends', className)}>
      <FieldLabel binding={binding} label={label} required={required} />

      {trailingAction ? (
        <span className="relative flex w-full min-w-0 items-center">
          {control}
          <span data-part="indicator" className="absolute end-[var(--space-1)] top-1/2 flex -translate-y-1/2 items-center">
            {trailingAction}
          </span>
        </span>
      ) : (
        control
      )}

      <FieldHelper binding={binding} />
    </div>
  );
});
