/** Form field wrapper composing label, helper, validation message and the control slot. */
import { Children, cloneElement, forwardRef, isValidElement, useId, type HTMLAttributes, type ReactElement, type ReactNode } from 'react';
import { Label } from '../label/Label';
import { translatorFor } from '../messages';

export interface FormFieldProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  /** Visible field label bound to the control through `labelFor` or a cloned control id. */
  label?: string | null;
  /** Helper copy shown under the control when no error is present. */
  helper?: string | null;
  /** Error message; sets aria-invalid and announces the error. */
  error?: string | null;
  /** Validation message used when no explicit error is set. */
  validation?: string | null;
  /** Success message shown when valid. */
  success?: string | null;
  required?: boolean;
  disabled?: boolean;
  invalid?: boolean;
  /** Id of the control the label describes. Also used as the control id when cloning a child. */
  controlId?: string | null;
  children?: ReactNode;
}

const ROOT = 'flex w-full min-w-0 max-w-full flex-col gap-1 text-text-body';
const LABEL = 'w-full max-w-full text-caption font-medium text-text-body';
const HELPER = 'm-0 block w-full max-w-full break-words text-caption text-text-muted data-[tone=error]:text-error data-[tone=success]:text-success';
const CONTENT = 'flex w-full min-w-0 flex-col gap-1';

export const FormField = forwardRef<HTMLDivElement, FormFieldProps>(function FormField(
  {
    label = null,
    helper = null,
    error = null,
    validation = null,
    success = null,
    required = false,
    disabled = false,
    invalid = false,
    controlId = null,
    children = null,
    className,
    ...rest
  },
  ref,
) {
  const t = translatorFor('form-field');
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const baseId = controlId ?? `form-field-${uid}`;
  const labelId = `${baseId}-label`;
  const helperId = `${baseId}-helper`;
  const bad = Boolean(error || validation || invalid);
  const line = error ?? validation ?? (!bad ? success : null) ?? helper;
  const tone = bad ? 'error' : success && !bad ? 'success' : 'helper';
  const states = [disabled ? 'disabled' : '', bad ? 'error' : '', bad ? 'invalid' : '', success && !bad ? 'success' : '']
    .filter(Boolean)
    .join(' ');
  // Compose the control attributes onto a single React element child when one is supplied.
  const only = Children.count(children) === 1 && isValidElement(children) ? (children as ReactElement<Record<string, unknown>>) : null;
  const control = only
    ? cloneElement(only, {
        id: only.props.id ?? baseId,
        'aria-describedby': only.props['aria-describedby'] ?? helperId,
        'aria-invalid': bad ? 'true' : only.props['aria-invalid'],
        'aria-required': required ? 'true' : only.props['aria-required'],
        disabled: disabled || only.props.disabled,
        required: required || only.props.required,
      })
    : children;

  return (
    <div
      {...rest}
      ref={ref}
      data-ui="form-field"
      data-part="root"
      data-state={states || undefined}
      role="group"
      aria-labelledby={label ? labelId : undefined}
      aria-disabled={disabled ? 'true' : undefined}
      className={[ROOT, className].filter(Boolean).join(' ')}
    >
      <Label
        id={labelId}
        htmlFor={baseId}
        data-part="label"
        marker="symbol"
        required={required}
        bare={!label}
        hidden={!label}
        className={label ? LABEL : 'hidden'}
      >
        {label ?? ''}
      </Label>
      <div data-part="content" className={CONTENT}>
        {control}
        <p id={helperId} data-part="helper" data-tone={tone} hidden={!line} className={HELPER}>
          {line ? <span role={bad ? 'alert' : success ? 'status' : undefined}>{line}</span> : null}
        </p>
      </div>
    </div>
  );
});
