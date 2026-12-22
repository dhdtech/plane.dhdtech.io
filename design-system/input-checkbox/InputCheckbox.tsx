/**
 * InputCheckbox component: checkbox with label, helper, validation and states.
 */
import { forwardRef, useEffect, useId, useRef, useState, type ChangeEvent, type InputHTMLAttributes } from 'react';
import { Icon } from '../icon/Icon';
import { Label, type LabelProps } from '../label/Label';
import { helperLine, requiredError, type Touch } from '../core/_shared/required/core';
import { ChoiceFieldHelper, ChoiceFieldStatus, FIELD_CHOICE_ROOT, useSubmitGuard } from '../input-text/useField';
import { translatorFor } from '../messages';

/** Every checkbox is named: by its visible `label`, or -- for a box the page draws bare, whose name the
 *  surrounding cell already carries -- by an explicit `aria-label`. One of the two is required, so a
 *  box can never reach the DOM with a 28px target and no accessible name. */
type NamedCheckbox = { label: string } | { 'aria-label': string };

/** A checkbox with a checked, mixed, error and disabled state; the label is clickable. */
export type InputCheckboxProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  'onChange' | 'value' | 'type' | 'disabled' | 'required' | 'children' | 'defaultChecked' | 'aria-label' | 'size'
> &
  NamedCheckbox & {
    value?: boolean;
    indeterminate?: boolean;
    label?: string | null;
    helper?: string | null;
    error?: string | null;
    success?: string | null;
    disabled?: boolean;
    required?: boolean;
    /** Visual box mode; `true-transparent` removes the frame while keeping the check mark. */
    mode?: 'primary' | 'transparent' | 'true-transparent';
    /** Box size scale. */
    size?: 'xs' | 'sm' | 'md';
    onChange?: (value: boolean) => void;
    /** The label this control carries is the page's own data, not an invented one: the geometric passes'
     *  "label from the story args" arm cannot see a value a custom `render` closes over. */
    'data-part-label'?: string;
  };

/** The composed label hook: the input's label element IS the `label` component's root, so one node
 *  carries both `data-ui="label"` and `data-part="label"` (contract-reference §3). */
const LABEL_PART = { 'data-part': 'label' } as LabelProps;

/** The whole row -- box plus choice -- is the target, so the control is stretched across it. `isolate`
 *  keeps the stretched control's stacking inside the row, so it can never paint over a sticky bar the
 *  page sits above it. The 44px floor is on the ROW, so a label-less box is a 44x44 target too. */
const FIELD_ROW = 'relative isolate flex min-h-[var(--component-field-height)] min-w-[var(--component-field-height)] items-center gap-2';
const FIELD_LABEL = 'min-h-[var(--component-field-height)] min-w-0 items-center cursor-pointer motion-safe:transition-transform duration-fast ease-standard motion-safe:peer-active:translate-x-[var(--border-width-thin)]';
// Box is token-sized; tick slot matches it; radius token avoids circle shape.
const BOX =
  'flex size-[var(--icon-size-md)] shrink-0 items-center justify-center rounded-[var(--component-checkbox-radius)] border-[length:var(--border-width-hairline)] ' +
  'transition-[background-color,border-color,box-shadow,filter] duration-fast ease-standard';
const TICK = 'size-full motion-safe:transition-[opacity,transform] motion-safe:duration-fast motion-safe:ease-standard';

export const InputCheckbox = forwardRef<HTMLInputElement, InputCheckboxProps>(function InputCheckbox(
  {
    value,
    indeterminate = false,
    label = null,
    helper = null,
    error = null,
    success = null,
    disabled = false,
    required = false,
    mode = 'primary',
    size = 'md',
    onChange,
    id,
    className,
    'data-part': callerPart,
    'aria-label': callerLabel,
    'aria-describedby': callerDescribedBy,
    ...rest
  }: InputCheckboxProps & { 'data-part'?: string; label?: string | null; 'aria-label'?: string },
  ref,
) {
  const t = translatorFor('input-checkbox');
  const baseId = useId().replace(/[^a-zA-Z0-9]/g, '');
  const controlId = id ?? `${baseId}-control`;
  const labelId = `${baseId}-label`;
  const helperId = `${baseId}-helper`;
  const statusId = `${baseId}-status`;
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [inner, setInner] = useState(false);
  const [touch, setTouch] = useState<Touch>({ touched: false, submitted: false });
  useSubmitGuard();

  const controlled = value !== undefined;
  const checked = controlled ? Boolean(value) : inner;
  // Validated on blur or submit, never pristine: unchecked stays valid until touched.
  const validation = requiredError(required, checked ? true : null, touch, t('required'));
  const invalid = Boolean(error) || Boolean(validation);
  // Helper holds error else validation else helper; status holds success once.
  const line = helperLine({ error, validation, helper });
  const state = [
    checked && !indeterminate ? 'checked' : '',
    indeterminate ? 'mixed' : '',
    disabled ? 'disabled' : '',
    invalid ? 'invalid' : '',
    error ? 'error' : '',
  ]
    .filter(Boolean)
    .join(' ');

  // `indeterminate` is a property, never an attribute: React cannot render it from JSX.
  useEffect(() => {
    const el = inputRef.current!;
    el.indeterminate = Boolean(indeterminate);
  }, [indeterminate, checked, disabled]);

  // Submit timing: one document listener catches the form the control moved into.
  useEffect(() => {
    const onSubmit = (event: Event) => {
      const form = event.target;
      if (!(form instanceof HTMLFormElement)) return;
      if (!inputRef.current || !form.contains(inputRef.current)) return;
      setTouch((s) => (s.submitted ? s : { ...s, submitted: true }));
    };
    document.addEventListener('submit', onSubmit, true);
    return () => document.removeEventListener('submit', onSubmit, true);
  }, []);

  const describedBy = [line ? helperId : '', success ? statusId : ''].filter(Boolean).join(' ') || undefined;

  const toggle = (event: ChangeEvent<HTMLInputElement>) => {
    if (disabled) return;
    const next = event.target.checked;
    if (!controlled) setInner(next);
    onChange?.(next);
  };

  const labelLess = label === null;

  return (
    <div data-ui="input-checkbox" data-part="root" data-state={state || undefined} data-mode={mode} data-size={size} className={[
      FIELD_CHOICE_ROOT,
      // The field enters once on mount; the press kick belongs to the control alone.
      'motion-safe:[animation:ds-field-enter_var(--duration-aggressive)_var(--easing-standard)_backwards]',
      'motion-safe:[animation:ds-field-enter_var(--duration-aggressive)_var(--easing-standard)_backwards]',
      className,
    ].filter(Boolean).join(' ')}>
      {/* Disabled opacity lives on the row, so box and label dim together. */}
      <div className={[FIELD_ROW, labelLess ? 'justify-center' : '', disabled ? 'opacity-[var(--opacity-disabled)]' : ''].filter(Boolean).join(' ')}>
        {/* z-10 keeps covering input above decorative stacking (measured). */}
        <input
          {...rest}
          ref={(node) => {
            inputRef.current = node;
            if (typeof ref === 'function') ref(node);
            else if (ref) (ref as { current: HTMLInputElement | null }).current = node;
          }}
          id={controlId}
          type="checkbox"
          data-part={callerPart ?? 'control'}
          data-state={state || undefined}
          data-mode={mode}
          data-size={size}
          className="peer absolute inset-0 z-10 m-0 size-full cursor-pointer appearance-none opacity-0 disabled:cursor-not-allowed"
          checked={checked}
          disabled={disabled}
          required={required}
          aria-label={callerLabel ?? label ?? undefined}
          aria-checked={indeterminate ? 'mixed' : checked}
          aria-invalid={invalid ? 'true' : undefined}
          aria-required={required ? 'true' : undefined}
          aria-describedby={callerDescribedBy ?? describedBy}
          onChange={toggle}
          onBlur={(event) => {
            setTouch((s) => (s.touched ? s : { ...s, touched: true }));
            rest.onBlur?.(event);
          }}
        />
        <span
          aria-hidden="true"
          className={[
            BOX,
            size === 'xs' ? 'size-[var(--size-4)]' : size === 'sm' ? 'size-[var(--size-6)]' : 'size-[var(--icon-size-md)]',
            mode === 'transparent' ? 'bg-transparent [border:var(--component-field-border)]' : mode === 'true-transparent' ? 'border-transparent bg-transparent' : '',
            mode === 'primary' ? (checked || indeterminate ? 'bg-surface-brand text-text-on-brand shadow-sm' : 'bg-surface-sunken') : '',
            mode !== 'primary' && (checked || indeterminate) ? 'text-surface-brand' : '',
            // Invalid border outranks chosen, so a checked error box keeps its ring.
            invalid ? 'border-error' : checked || indeterminate ? 'border-transparent' : 'border-border-control',
            // Hover/press lift fill; disabled boxes carry no pointer state at all.
            !disabled && (checked || indeterminate) ? 'peer-hover:brightness-110 peer-active:brightness-95' : '',
            !disabled && !(checked || indeterminate) ? 'peer-hover:border-border-default peer-hover:bg-surface-hover peer-active:bg-surface-pressed' : '',
            // The box kicks on press and shakes once when invalid — never a loop.
            'motion-safe:transition-[scale] duration-fast ease-standard motion-safe:peer-active:scale-[var(--motion-press-scale)]',
            invalid ? 'ds-error-shake' : '',
            'peer-focus-visible:ring-[length:var(--focus-ring-width)] peer-focus-visible:ring-focus-ring peer-focus-visible:ring-offset-[length:var(--focus-ring-offset)] peer-focus-visible:ring-offset-surface-default',
          ]
            .filter(Boolean)
            .join(' ')}
        >
          <span className="flex size-[var(--icon-size-sm)] items-center justify-center">
            {/* Glyph stays mounted, faded unchecked, so box size never changes. */}
            <Icon
              name={indeterminate ? 'minus' : 'check'}
              size="sm"
              data-part="icon"
              aria-hidden="true"
              className={[TICK, checked || indeterminate ? 'opacity-100 ds-check-pop' : 'opacity-0'].join(' ')}
            />
          </span>
        </span>
        <Label {...LABEL_PART} htmlFor={controlId} id={labelId} required={required} marker="symbol" title={label ?? undefined} className={FIELD_LABEL}>
          {/* Whole text wraps in a narrow row rather than ellipsising or scrolling. */}
          <span data-part="choice" data-text="wrap" className={['min-w-0 whitespace-normal', disabled ? 'text-text-muted' : ''].filter(Boolean).join(' ')}>
            {label}
          </span>
        </Label>
      </div>
      <ChoiceFieldHelper id={helperId} line={line} />
      <ChoiceFieldStatus id={statusId} success={success} />
    </div>
  );
});
