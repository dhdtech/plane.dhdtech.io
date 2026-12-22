/**
 * §PLANE-CHART-7 — analytics selector: a labelled set of parameter selects bound to an analytics
 * parameter state object, with a reset control and host-disabled/loading states. The library never
 * evaluates authorization; host-disabled controls stay visible and inactive.
 */
import { forwardRef, useId, useState, type HTMLAttributes } from 'react';
import { translatorFor } from '../messages';
import type { Option } from '../types';

/** One analytics selector parameter: an id, label, current value and option list. */
export interface AnalyticsParameter {
  key: string;
  label: string;
  value: string;
  options: Array<Option>;
  disabled?: boolean;
}

export interface AnalyticsSelectorProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange'> {
  /** Names the group of selectors. */
  label?: string;
  /** The controlled parameter state, keyed by parameter key. */
  params?: Record<string, string>;
  parameters: Array<AnalyticsParameter>;
  disabled?: boolean;
  loading?: boolean;
  onParamsChange?: (value: Record<string, string>) => void;
  onReset?: () => void;
}

const ROOT = 'flex w-full min-w-0 flex-col gap-3 text-text-body';
const FIELDS = 'flex w-full min-w-0 flex-wrap items-end gap-3';
const FIELD = 'flex min-w-0 flex-1 basis-40 flex-col gap-1';
const LABEL = 'whitespace-normal break-words text-caption text-text-muted';
const CONTROL =
  'min-h-[44px] w-full min-w-0 rounded-md border-[length:var(--border-width-hairline)] border-border-control bg-surface-raised px-3 text-body text-text-body ' +
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring ' +
  'aria-disabled:cursor-not-allowed disabled:cursor-not-allowed disabled:[opacity:var(--opacity-disabled)]';
const RESET =
  'inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised px-3 text-body text-text-body ' +
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring ' +
  'disabled:cursor-not-allowed disabled:[opacity:var(--opacity-disabled)]';
const INDICATOR = 'flex min-h-11 w-full items-center justify-center gap-2 text-caption text-text-muted';
const SPINNER = 'size-[var(--icon-size-md)] shrink-0 rounded-full border-[length:var(--border-width-thin)] border-current border-t-transparent ds-spin';

export const AnalyticsSelector = forwardRef<HTMLDivElement, AnalyticsSelectorProps>(function AnalyticsSelector(
  {
    label, params, parameters, disabled = false, loading = false, onParamsChange, onReset,
    className, ...rest
  },
  ref,
) {
  const t = translatorFor('analytics-selector');
  const baseId = useId();
  const [internal, setInternal] = useState<Record<string, string>>({});
  const current: Record<string, string> = {};
  for (const parameter of parameters) {
    current[parameter.key] = params?.[parameter.key] ?? internal[parameter.key] ?? parameter.value;
  }
  const states = [disabled ? 'disabled' : null, loading ? 'loading' : null].filter(Boolean).join(' ');
  const fieldId = (key: string) => `${baseId}-${key}`;

  const change = (key: string, value: string) => {
    const next = { ...current, [key]: value };
    setInternal((prev) => ({ ...prev, [key]: value }));
    onParamsChange?.(next);
  };

  return (
    <div
      {...rest}
      ref={ref}
      data-ui="analytics-selector"
      data-part="root"
      data-state={states || undefined}
      aria-busy={loading || undefined}
      aria-disabled={disabled || undefined}
      role="group"
      aria-label={label ?? t('label')}
      className={[ROOT, className].filter(Boolean).join(' ')}
    >
      <div className={FIELDS}>
        {parameters.map((parameter) => {
          const id = fieldId(parameter.key);
          const value = current[parameter.key] ?? '';
          const off = disabled || Boolean(parameter.disabled);
          return (
            <div key={parameter.key} data-part="field" className={FIELD}>
              <label data-part="field-label" htmlFor={id} className={LABEL}>
                {parameter.label}
              </label>
              <select
                id={id}
                data-part="control"
                data-parameter={parameter.key}
                value={value}
                disabled={off}
                aria-disabled={off || undefined}
                onChange={(event) => change(parameter.key, event.target.value)}
                className={CONTROL}
              >
                {parameter.options.map((option) => (
                  <option key={option.value} value={option.value} disabled={option.disabled}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
          );
        })}
        <button
          type="button"
          data-part="reset"
          disabled={disabled}
          aria-disabled={disabled || undefined}
          onClick={() => onReset?.()}
          className={RESET}
        >
          {t('reset')}
        </button>
      </div>

      <div data-part="indicator" hidden={!loading} role="status" className={INDICATOR}>
        <span aria-hidden="true" className={SPINNER} />
        <span>{t('loading')}</span>
      </div>
    </div>
  );
});
