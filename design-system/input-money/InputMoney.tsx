/**
 * InputMoney component: numeric money field that formats keystrokes with Intl and keeps the caret.
 */
import { forwardRef, useCallback, useRef, type InputHTMLAttributes } from 'react';
import type { Emit } from '../core/_kit/core';
import type { Country } from '../core/_shared/locale/core';
import { separators } from '../core/_shared/locale/core';
import type { FieldProps } from '../core/_shared/field/core';
import { core, money, type IMProps } from '../core/input-money/core';
import type { NumAction, NumState } from '../core/input-number/core';
import {
  cn,
  FieldHelper,
  FieldLabel,
  FIELD_AFFIX,
  FIELD_CONTROL,
  FIELD_ROOT,
  retype,
  useCaret,
  useCustomValidity,
  useField,
  useLocaleChain,
  reactAttrs,
  useSubmitGuard,
} from '../input-text/useField';

/** The root is a region, not a control: it carries no press kick. */
const ROOT_MOTION =
  'ds-suspends data-[dirty=true]:[animation-play-state:paused] data-[state~=focused]:[animation-play-state:paused]';

/** §10 -- a money field: the value is a number, the formatted text is presentation only. It formats on
 *  every keystroke and keeps the caret where the reader put it; a text that does not round-trip at
 *  `precision` decimals is the red error state. */
export interface InputMoneyProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'value' | 'type' | 'disabled' | 'required'>,
    FieldProps {
  value?: number | null;
  onChange?: (value: number | null) => void;
  precision?: number;
  force_locale?: string | null;
  country?: Country | null;
  currency?: string | null;
}

export const InputMoney = forwardRef<HTMLDivElement, InputMoneyProps>(function InputMoney(
  {
    value = null,
    onChange,
    // Unset on purpose: the currency's minor digits apply when `precision` is absent.
    precision,
    force_locale = null,
    country = 'US',
    currency = null,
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
  const chain = useLocaleChain();
  const props: IMProps = {
    value,
    precision,
    force_locale,
    country,
    currency,
    stored: chain.stored,
    browser: chain.browser,
    label,
    helper,
    error,
    success,
    disabled,
    required,
  };
  const emit = useCallback(
    (event: Emit) => {
      if (event.name === 'onChange') onChange?.((event.payload ?? null) as number | null);
    },
    [onChange],
  );
  const binding = useField<IMProps, NumState, NumAction>(core, props, emit, id);

  const resolved = money(props);
  const decimal = separators(resolved.locale).decimal;

  useCaret(controlRef, binding.state);
  useSubmitGuard();
  useCustomValidity(controlRef, binding.tone === 'error' ? binding.message : null);

  return (
    <div ref={ref} {...binding.attrs.root} data-ui="input-money" data-part="root" data-dirty={binding.state.text !== '' ? true : undefined} className={cn(FIELD_ROOT, ROOT_MOTION, className)}>
      <FieldLabel binding={binding} label={label} required={required} />

      {/* The row hugs the number and its ISO code; w-full strands the code. */}
      <div className="group relative flex w-fit min-w-0 max-w-full items-center gap-2 ds-field-enter">
        <input
          {...rest}
          {...reactAttrs(binding.attrs.control ?? {})}
          ref={controlRef}
          role="textbox"
          // Decimal keyboard in the locale separator; typed text parses back.
          type="text"
          inputMode={Number.isInteger(resolved.precision) && resolved.precision === 0 ? 'numeric' : 'decimal'}
          data-part="control"
          // A money value is never partial; content sizing fits long amounts, 5ch min.
          className={cn(FIELD_CONTROL, 'peer w-auto! min-w-[5ch] max-w-full [field-sizing:content] motion-safe:active:scale-[var(--motion-press-scale)] motion-safe:data-[state~=invalid]:[animation:ds-field-shake_var(--duration-aggressive)_var(--easing-standard)]')}
          value={binding.state.text}
          disabled={disabled === true}
          required={required === true}
          // The field owns aria-invalid/describedby; callers may only add to it.
          aria-describedby={rest['aria-describedby'] ?? (binding.attrs.control?.['aria-describedby'] as string | undefined)}
          onChange={(event) => {
            const control = event.currentTarget;
            const typed = retype(
              binding.state.text,
              control.value,
              control.selectionStart ?? control.value.length,
              decimal,
              resolved.precision,
            );
            binding.dispatch({ type: 'input', text: typed.text, caret: typed.caret });
          }}
          // Focus is the machine action; a controlled parent echo must not overwrite.
          onFocus={(event) => { binding.dispatch({ type: 'focus' }); rest.onFocus?.(event); }}
          onBlur={(event) => { binding.dispatch({ type: 'blur' }); rest.onBlur?.(event); }}
        />
        {/* Focus underline sweeps in under the control while editing. */}
        <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-[var(--focus-ring-width)] [transform-origin:var(--origin-inline-start)] scale-x-0 bg-surface-brand motion-safe:transition-transform motion-safe:duration-aggressive motion-safe:ease-standard peer-" />

        {/* The ISO code, never a second symbol beside the Intl one. */}
        <span {...binding.attrs.affix} data-part="affix" className={cn(FIELD_AFFIX, 'motion-safe:transition-[rotate] motion-safe:duration-base motion-safe:ease-standard')}>
          {/* The dot marks the currency and holds still, never pulsing at rest. */}
          <span
            aria-hidden="true"
            className="me-1 inline-block size-2 shrink-0 rounded-full align-middle bg-current"
          />
          {resolved.currency}
        </span>
      </div>

      <FieldHelper binding={binding} />
    </div>
  );
});
