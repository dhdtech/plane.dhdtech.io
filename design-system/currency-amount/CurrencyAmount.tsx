/**
 * A variant of the input-money field: the amount entered, the rate applied and the derived
 * base-currency amount together. Rules live in core/currency-amount/core.ts; this file is
 * the React binding. Intl.NumberFormat decides symbol, side and separators.
 */
import { forwardRef, useRef, type InputHTMLAttributes } from 'react';
import { Icon } from '../icon/Icon';
import { Label } from '../label/Label';
import type { Country } from '../core/_shared/locale/core';
import { helperText } from '../core/_shared/field/core';
import { useTranslator } from '../messages';
import {
  cn,
  FieldHelper,
  FieldLabel,
  FIELD_CONTROL,
  FIELD_FOCUS_RING,
  FIELD_ROOT,
  useCaret,
  useField,
  useLocaleChain,
} from '../input-text/useField';
import { core, view, type CAAction, type CAProps, type CAState } from '../core/currency-amount/core';
import { toReactAttrs as dom } from '../core/_kit/attrs';

export interface CurrencyAmountProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'onRateChange' | 'value' | 'type' | 'disabled' | 'required' | 'country'> {
  value?: number | null;
  /** The transaction currency: it labels the `control`. */
  currency: string;
  /** The ledger's currency: it labels the derived `value`. */
  baseCurrency: string;
  rate?: number | null;
  rateLocked?: boolean;
  precision?: number;
  force_locale?: string | null;
  country?: Country | null;
  /** The API's base amount, where the page has one. `value * rate` is only the local preview. */
  serverBase?: number | null;
  rateRefused?: boolean;
  label?: string | null;
  helper?: string | null;
  error?: string | null;
  success?: string | null;
  disabled?: boolean | null;
  required?: boolean;
  onChange?: (value: number | null) => void;
  onRateChange?: (rate: number) => void;
}

/** The amount's box is the field family's own: its border, height, focus ring and transition have one
 *  owner (input-text/useField.tsx). Only the read-only paint is this variant's, so a re-skin reaches it. */
const CONTROL = cn(FIELD_CONTROL, 'read-only:bg-surface-hover');

/** `sizing: intrinsic`, and `fill` at ≤ breakpoint.sm: the root never tracks a wide container. The shared
 *  root carries `w-full`, so the contract's intrinsic mode is stated here -- `w-fit` at rest, the token's
 *  own breakpoint at ≤ sm -- and both are forced, because a plain `w-fit` loses to the shared `w-full` in
 *  the cascade (measured: `.w-full` is emitted after `.w-fit`). */
const ROOT = cn(FIELD_ROOT, 'w-fit! max-sm:w-full!');

/** The rate row: this variant's own -- the lock beside the rate. */
const FIELD =
  'flex min-h-[var(--component-field-height)] w-full min-w-0 max-w-full flex-wrap items-center gap-2 ' +
  'rounded-md bg-surface-raised px-2 text-sm text-text-body';

/** The rate field: the amount's own box at the shared number-input width, so its basis is the token. */
const RATE_INPUT =
  'min-h-[var(--component-field-height)] min-w-0 flex-1 basis-[var(--component-number-input-width-min)] rounded-md border-[length:var(--border-width-hairline)] border-border-default ' +
  `bg-surface-raised px-2 text-base text-text-body ${FIELD_FOCUS_RING} read-only:bg-surface-hover`;

const ROW = 'm-0 flex w-full min-w-0 max-w-full flex-wrap items-center gap-2';
const WHOLE = 'shrink-0 whitespace-nowrap';

/**
 * A negative amount is signalled by its sign, never by a tint alone: the sign is a character in the text.
 *
 * @param s - Current core state.
 * @param p - Component props.
 * @returns True when the current amount is negative.
 */
const negatives = (s: CAState, p: CAProps): boolean => (s.value ?? p.value ?? 0) < 0;

export const CurrencyAmount = forwardRef<HTMLDivElement, CurrencyAmountProps>(function CurrencyAmount(
  {
    value = null,
    currency,
    baseCurrency,
    rate = null,
    rateLocked = false,
    precision = 2,
    force_locale = null,
    country = 'US',
    serverBase = null,
    rateRefused = false,
    label = null,
    helper = null,
    error = null,
    success = null,
    disabled = false,
    required = false,
    onChange,
    onRateChange,
    id,
    className,
    ...rest
  },
  ref,
) {
  const controlRef = useRef<HTMLInputElement | null>(null);
  const chain = useLocaleChain();
  const t = useTranslator('currency-amount');
  // A refused rate owns the error surface; the core still raises the error state.
  const props: CAProps = {
    value, currency, baseCurrency, rate, rateLocked, precision, force_locale, country, serverBase, rateRefused,
    label, helper, error: rateRefused ? null : error, success, disabled, required,
    stored: chain.stored, browser: chain.browser,
  };
  const binding = useField<CAProps, CAState, CAAction>(core, props, (event) => {
    if (event.name === 'onChange') onChange?.((event.payload ?? null) as number | null);
    if (event.name === 'onRateChange') onRateChange?.(event.payload as number);
  }, id);
  const { attrs, state } = binding;

  useCaret(controlRef, state);

  const parts = view(state, props, { baseId: binding.controlId.replace(/-control$/, ''), t });
  const tone = attrs.helper?.['data-tone'] as string | undefined;
  const rateId = attrs.rate?.['id'] as string | undefined;
  // The rate stays editable only while the record may still be edited; posted is text.
  const editable = !rateLocked && !disabled;

  return (
    <div
      ref={ref}
      className={cn(ROOT, 'motion-safe:active:animate-[ds-save-pop_var(--duration-slow)_var(--easing-standard)]', className)}
      data-ui="currency-amount"
      data-part="root"
      {...attrs.root}
    >
      <FieldLabel binding={binding} label={label} required={required} />

      <input
        {...dom(attrs.control)}
        {...rest}
        ref={controlRef}
        data-part="control"
        data-negative={negatives(state, props) ? 'true' : undefined}
        className={CONTROL}
        type="text"
        inputMode={precision === 0 ? 'numeric' : 'decimal'}
        autoComplete={rest.autoComplete ?? 'off'}
        enterKeyHint={rest.enterKeyHint ?? 'done'}
        disabled={disabled === true}
        required={required === true}
        value={state.text}
        onChange={(event) =>
          binding.dispatch({ type: 'input', text: event.currentTarget.value, caret: event.currentTarget.selectionStart ?? event.currentTarget.value.length })
        }
        onBlur={() => binding.dispatch({ type: 'blur' })}
      />

      {/* One node carries the rate part: input while editable, text once posted. */}
      <div {...dom({ ...attrs.field, 'aria-readonly': undefined })} data-part="field" className={FIELD}>
        {/* Glyph box at icon.size.sm; caller's data-part keeps the declared name. */}
        <Icon
          {...dom(attrs.lock)}
          name="lock"
          size="sm"
          data-part="lock"
          aria-hidden="true"
          focusable={false}
          className="shrink-0 text-text-muted"
        />
        {/* A posted rate is text; label binds to a control only while one exists. */}
        <Label bare data-part="rate-label" htmlFor={editable ? rateId : undefined} className="shrink-0 whitespace-nowrap text-sm text-text-muted">{t('rate')}</Label>
        {editable ? (
          <input
            {...dom(attrs.rate)}
            data-part="rate"
            className={RATE_INPUT}
            type="text"
            inputMode="decimal"
            autoComplete="off"
            enterKeyHint="done"
            value={state.rateText}
            onChange={(event) => binding.dispatch({ type: 'rate', text: event.currentTarget.value })}
          />
        ) : (
          <span {...dom(attrs.rate)} data-part="rate" className={WHOLE}>
            {parts.rate}
          </span>
        )}
      </div>

      {/* One live region on the row announces changes; value remounts on its key. */}
      <p className={ROW} aria-live="polite">
        <span
          {...dom(attrs.value)}
          key={parts.base ?? ''}
          data-part="value"
          data-negative={parts.base !== null && /[-−]/.test(parts.base) ? 'true' : undefined}
          className={`ds-digit-roll ${WHOLE} font-medium text-text-heading`}
        >
          {parts.base}
        </span>
        {/* De-emphasis is color.text.muted, never opacity (fades drop below 4.5:1). */}
        <span
          {...dom(attrs.source)}
          data-part="source"
          className={`${WHOLE} text-sm text-text-muted`}
        >
          {serverBase === null ? (
            <span
              aria-hidden="true"
              className="me-1.5 inline-block size-2 rounded-full bg-surface-brand align-middle"
            />
          ) : null}
          {parts.source}
        </span>
      </p>

      {/* The refusal keeps the entry: the server declined the rate, not the amount. */}
      <p {...dom(attrs.refusal)} data-part="refusal" data-text="wrap" className="m-0 block w-full max-w-full text-sm text-error break-words">
        {parts.refusal}
      </p>

      <FieldHelper binding={{ attrs, message: helperText(state, props), tone }} />
    </div>
  );
});
