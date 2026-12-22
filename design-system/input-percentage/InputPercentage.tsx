/** Percentage input exporting the public InputPercentage component and props. */
import { forwardRef, useCallback, useRef, type InputHTMLAttributes } from 'react';
import type { Emit } from '../core/_kit/core';
import type { FieldProps } from '../core/_shared/field/core';
import { separators } from '../core/_shared/locale/core';
import { core, rate, type IPAction, type IPProps, type IPState } from '../core/input-percentage/core';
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

/** §10 -- a percentage: the value is a number, the percent sign follows it (`35.55%` / `35,55%`), and a
 *  value outside `min`/`max` -- or a text that is not a number at all -- is the red invalid state. */
export interface InputPercentageProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'value' | 'type' | 'disabled' | 'required' | 'min' | 'max'>,
    FieldProps {
  value?: number | null;
  onChange?: (value: number | null) => void;
  precision?: number;
  min?: number | null;
  max?: number | null;
  force_locale?: string | null;
}

export const InputPercentage = forwardRef<HTMLDivElement, InputPercentageProps>(function InputPercentage(
  {
    value = null,
    onChange,
    precision,
    min = 0,
    max = 100,
    force_locale = null,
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
  const props: IPProps = {
    value,
    precision,
    min,
    max,
    force_locale,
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
  const binding = useField<IPProps, IPState, IPAction>(core, props, emit, id);

  const resolved = rate(props);
  const decimal = separators(resolved.locale).decimal;

  useCaret(controlRef, binding.state);
  useSubmitGuard();
  useCustomValidity(controlRef, binding.tone === 'error' ? binding.message : null);

  return (
    <div
      ref={ref}
      {...binding.attrs.root}
      data-ui="input-percentage"
      data-part="root"
      data-dirty={binding.state.text !== '' ? true : undefined}
      className={cn(FIELD_ROOT, ROOT_MOTION, className)}
    >
      <FieldLabel binding={binding} label={label} required={required} />

      {/* Row hugs number and sign; w-full stretched it and stranded the %. */}
      <div className="group relative flex w-fit min-w-0 max-w-full items-center gap-2 ds-field-enter">
        <input
          {...reactAttrs(binding.attrs.control ?? {})}
          {...rest}
          ref={controlRef}
          role="textbox"
          type="text"
          inputMode={resolved.precision === 0 ? 'numeric' : 'decimal'}
          data-part="control"
          // Whole at rest; field-sizing grows it, a min floor stops collapse.
          className={cn(FIELD_CONTROL, 'peer w-auto! min-w-[var(--component-field-height)] max-w-full [field-sizing:content] motion-safe:active:scale-[var(--motion-press-scale)] motion-safe:data-[state~=invalid]:[animation:ds-field-shake_var(--duration-aggressive)_var(--easing-standard)]')}
          value={binding.state.text}
          disabled={disabled === true}
          required={required === true}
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
          onBlur={() => binding.dispatch({ type: 'blur' })}
        />
        {/* Focus underline sweeps in: the ring alone never says "you are editing". */}
        <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-[var(--focus-ring-width)] [transform-origin:var(--origin-inline-start)] scale-x-0 bg-surface-brand motion-safe:transition-transform motion-safe:duration-fast motion-safe:ease-standard peer-" />

        {/* % affix glyph is decoration; sr-only "percent" names the unit. */}
        <span {...binding.attrs.affix} data-part="affix" className={cn(FIELD_AFFIX, 'motion-safe:transition-[rotate] motion-safe:duration-base motion-safe:ease-standard')}>
          <span aria-hidden="true">%</span>
          <span className="sr-only">percent</span>
        </span>
      </div>

      <FieldHelper binding={binding} />
    </div>
  );
});
