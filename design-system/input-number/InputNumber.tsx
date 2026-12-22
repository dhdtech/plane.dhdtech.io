/** Number input with formatted presentation, steppers and locale-aware parsing. */
import { ChevronDown, ChevronUp } from 'lucide-react';
import { forwardRef, useEffect, useId, useLayoutEffect, useMemo, useRef, type InputHTMLAttributes } from 'react';
import { Button } from '../button/Button';
import { core as numberCore, triggerAttrs, type INProps, type NumericKind } from '../core/input-number/core';
import { useCore } from '../core/_kit/use-store';
import type { Env } from '../core/_kit/core';
import type { Country } from '../core/_shared/locale/core';
import { helperLine } from '../core/_shared/required/core';
import { Label, type LabelProps } from '../label/Label';
import { borderOf, FIELD_BOX, FIELD_FOCUS_RING, FIELD_HELPER } from '../input-text/useField';
import { translatorFor } from '../messages';
import { toReactAttrs as dom } from '../core/_kit/attrs';

/** The root is a region, not a control: it carries no press kick. */
const ROOT_MOTION =
  'ds-suspends data-[dirty=true]:[animation-play-state:paused] data-[state~=focused]:[animation-play-state:paused]';

/** A numeric field: the value is a number, the formatted text is presentation only. */
export interface InputNumberProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'defaultValue' | 'onChange' | 'min' | 'max' | 'step' | 'size'> {
  value?: number | null;
  min?: number | null;
  max?: number | null;
  step?: number;
  precision?: number | null;
  /** How the value reads: `number` groups (1,999.00), `plain` does not (1000), `money` and
   *  `percentage` carry their sign. */
  presentation?: NumericKind;
  /** The currency `presentation: 'money'` prints. */
  currency?: string | null;
  /** The up/down steppers. On by default; a field that is one bound of a RANGE turns them off, because the
   *  pair is already two controls and four arrows in one filter read as noise. `trigger` is declared `many`,
   *  so a frame with none is legal. */
  steppers?: boolean;
  country?: Country | null;
  force_locale?: string | null;
  label?: string | null;
  helper?: string | null;
  error?: string | null;
  success?: string | null;
  disabled?: boolean;
  required?: boolean;
  /** Horizontal alignment of the value inside the control. */
  align?: 'start' | 'center' | 'end';
  /** Narrow the numeric control to this CSS width (e.g. `8rem`) with its steppers beside it; unset
   *  leaves the control fluid across the field's full width. */
  controlWidth?: string | null;
  onChange?: (value: number | null) => void;
}

/** The composed label hook: the input's label element IS the `label` component's root, so one node
 *  carries both `data-ui="label"` and `data-part="label"` (contract-reference §3). */
const LABEL_PART = { 'data-part': 'label' } as LabelProps;

const FIELD_ROOT = 'relative flex w-full max-w-full flex-col gap-2';
const FIELD_ROW = 'flex w-full min-w-0 items-center gap-2';
const TARGET_44 = 'min-h-[var(--component-field-height)] min-w-[var(--component-field-height)]';
// Only the shrink-proof box and row width/height remain; Button carries the rest.
const TRIGGER = `shrink-0 cursor-pointer ${TARGET_44}`;
const ALIGN: Record<NonNullable<InputNumberProps['align']>, string> = {
  start: 'text-start',
  center: 'text-center',
  end: 'text-end',
};

/**
 * Build the control class list from state tokens and extra classes.
 * @param states - Active state tokens.
 * @param extra - Extra classes appended to the list.
 * @returns Space-joined class string.
 */
const boxClass = (states: readonly string[], extra = ''): string =>
  [FIELD_BOX, FIELD_FOCUS_RING, TARGET_44, borderOf(states), extra].filter(Boolean).join(' ');

export const InputNumber = forwardRef<HTMLInputElement, InputNumberProps>(function InputNumber(
  {
    value = null, min = null, max = null, step, precision = null, presentation = 'number', currency = null, country = 'US', force_locale = null,
    label = null, helper = null, error = null, success = null, disabled = false, required = false,
    steppers = true, align = 'end', controlWidth = null,
    onChange, className,
    'data-part': callerPart, 'aria-describedby': callerDescribedBy, ...rest }: InputNumberProps & { 'data-part'?: string },
  ref,
) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const controlId = `${useId().replace(/[^a-zA-Z0-9]/g, '')}-control`;
  const env = useMemo<Env>(() => ({ baseId: controlId.slice(0, -'-control'.length), t: translatorFor('input-number') }), [controlId]);
  const coreProps: INProps = { value, min, max, step, precision: precision ?? undefined, presentation, currency, country, force_locale, label, helper, error, success, disabled, required };
  const store = useCore(numberCore, coreProps, env, (e) => {
    if (e.name === 'onChange') onChange?.(e.payload as number | null);
  });
  // A changed value prop pushes into the core so a controlled field follows.
  const seen = useRef(value);
  useEffect(() => {
    if (value === seen.current) return;
    seen.current = value;
    store.dispatch({ type: 'value', value });
  }, [store, value]);
  const state = store.get();
  const attrs = numberCore.attrs(state, coreProps, env);
  const states = numberCore.states(state, coreProps);
  // input-number declares no status part, so success renders in the helper line.
  const line = helperLine({ error, validation: state.validation, success, helper });

  // Caret restores by position in the reformatted text, never by character count.
  useLayoutEffect(() => {
    const el = inputRef.current;
    if (!el || state.caret === null) return;
    el.setSelectionRange(state.caret, state.caret);
  }, [state.caret, state.text]);

  return (
    <div
      data-ui="input-number"
      data-part="root"
      data-state={states.join(' ') || undefined}
      data-dirty={state.text !== '' ? true : undefined}
      className={[FIELD_ROOT, ROOT_MOTION, className].filter(Boolean).join(' ')}
    >
      <Label {...LABEL_PART} for={controlId} id={`${env.baseId}-label`} required={required}>
        {label}
      </Label>
      <div className={`${controlWidth ? 'flex w-fit max-w-full min-w-0 items-center gap-2' : FIELD_ROW} group relative ds-field-enter`}>
        {/* Number at 320: one trigger each side, 44x44, 8px clear of the control. */}
        {steppers ? (
        <Button
          variant="outline"
          size="sm"
          data-part="trigger"
          data-part-label=""
          data-dir="down"
          {...dom(triggerAttrs('down', coreProps, env))}
          className={`${TRIGGER} ds-suspends motion-safe:active:scale-[var(--motion-press-scale)] `}
          onActivate={() => store.dispatch({ type: 'step', by: -1 })}
        >
          <ChevronDown aria-hidden focusable={false} className="size-[var(--icon-size-md)]" />
        </Button>
        ) : null}
        <input
          {...rest}
          ref={(node) => {
            inputRef.current = node;
            if (typeof ref === 'function') ref(node);
            else if (ref) (ref as { current: HTMLInputElement | null }).current = node;
          }}
          {...dom(attrs.control)}
          data-part={callerPart ?? 'control'}
          required={required}
          aria-describedby={callerDescribedBy ?? (attrs.control?.['aria-describedby'] as string | undefined)}
          autoComplete={rest.autoComplete ?? 'off'}
          value={state.text}
          onChange={(e) => store.dispatch({ type: 'input', text: e.target.value, caret: e.target.selectionStart ?? undefined })}
          onBlur={(e) => { store.dispatch({ type: 'blur' }); rest.onBlur?.(e); }}
          onFocus={(e) => { store.dispatch({ type: 'focus' }); rest.onFocus?.(e); }}
          onKeyDown={(e) => {
            if (!e.altKey && !e.ctrlKey && !e.metaKey && store.key(e.key)) e.preventDefault();
            rest.onKeyDown?.(e);
          }}
          style={controlWidth ? { ...rest.style, width: controlWidth } : rest.style}
          className={boxClass(states, `peer px-3 min-w-[var(--component-number-input-width-min)] ${controlWidth ? '' : 'flex-1'} whitespace-nowrap ${ALIGN[align]} motion-safe:active:scale-[var(--motion-press-scale)] motion-safe:data-[state~=invalid]:[animation:ds-field-shake_var(--duration-aggressive)_var(--easing-standard)]`)}
        />
        {/* A focus underline sweeps in: the ring alone never says editing. */}
        <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-[var(--focus-ring-width)] [transform-origin:var(--origin-inline-start)] scale-x-0 bg-surface-brand motion-safe:transition-transform motion-safe:duration-fast motion-safe:ease-standard peer-" />
        {steppers ? (
        <Button
          variant="outline"
          size="sm"
          data-part="trigger"
          data-part-label=""
          data-dir="up"
          {...dom(triggerAttrs('up', coreProps, env))}
          className={`${TRIGGER} ds-suspends motion-safe:active:scale-[var(--motion-press-scale)] `}
          onActivate={() => store.dispatch({ type: 'step', by: 1 })}
        >
          <ChevronUp aria-hidden focusable={false} className="size-[var(--icon-size-md)]" />
        </Button>
        ) : null}
      </div>
      {/* Helper is the aria-live region; key the inner span so it never remounts. */}
      <p {...dom(attrs.helper)} data-part="helper" hidden={!line} className={FIELD_HELPER}>
        <span key={line?.text ?? ''} className="block ds-field-enter">{line?.text ?? ''}</span>
      </p>
    </div>
  );
});
