/**
 * AccessSpecifier: host-driven private/public access selector for comment surfaces.
 * It reports a choice and never enforces access.
 */
import { forwardRef, useEffect, useMemo, useState, type HTMLAttributes } from 'react';
import type { Option } from '../types';
import { useTranslator } from '../messages';
import { FOCUS, TARGET } from '../editor-shell/styles';

export interface AccessSpecifierProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange'> {
  value?: string;
  defaultValue?: string;
  options?: Array<Option>;
  onChange?: (value: string) => void;
  disabled?: boolean;
  variant?: 'space' | 'web';
  ariaLabel?: string;
}

const GLYPH: Record<string, string> = { private: '\u{1F512}', public: '\u{1F310}' };

export const AccessSpecifier = forwardRef<HTMLDivElement, AccessSpecifierProps>(function AccessSpecifier(
  {
    value,
    defaultValue,
    options,
    onChange,
    disabled = false,
    variant = 'web',
    ariaLabel,
    className,
    ...rest
  },
  ref,
) {
  const t = useTranslator('access-specifier');
  const list = useMemo<Array<Option>>(
    () =>
      options ?? [
        { value: 'private', label: t('private'), icon: 'lock', disabled: false },
        { value: 'public', label: t('public'), icon: 'globe', disabled: false },
      ],
    [options, t],
  );
  const [own, setOwn] = useState(value ?? defaultValue ?? list[0]?.value ?? 'private');
  useEffect(() => {
    if (value !== undefined) setOwn(value);
  }, [value]);
  const current = value ?? own;
  const states = disabled ? 'disabled' : undefined;

  return (
    <div
      {...rest}
      ref={ref}
      role="radiogroup"
      aria-label={ariaLabel ?? t('ariaLabel')}
      aria-disabled={disabled || undefined}
      data-ui="access-specifier"
      data-part="root"
      data-state={states}
      data-variant={variant}
      className={[variant === 'space' ? 'flex w-full min-w-0 flex-col gap-1' : 'flex w-full min-w-0 flex-wrap flex-row items-center gap-1', 'max-w-full text-text-body', className].filter(Boolean).join(' ')}
    >
      {list.map((option) => {
        const selected = option.value === current;
        const isDisabled = disabled || Boolean(option.disabled);
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={selected}
            aria-disabled={isDisabled || undefined}
            disabled={isDisabled}
            data-part="choice"
            data-value={option.value}
            data-state={selected ? 'selected' : undefined}
            className={[
              'inline-flex items-center gap-1 rounded-[var(--radius-full)] border-[length:var(--border-width-hairline)] px-3 text-[length:var(--font-size-sm)] cursor-pointer disabled:cursor-not-allowed disabled:opacity-[var(--opacity-disabled)]',
              selected
                ? 'border-border-selected bg-surface-selected font-medium text-text-body'
                : 'border-border-default bg-surface-raised text-text-body hover:bg-surface-hover',
              TARGET,
              FOCUS,
            ].join(' ')}
            onClick={() => {
              if (isDisabled) return;
              setOwn(option.value);
              onChange?.(option.value);
            }}
          >
            <span aria-hidden="true">{GLYPH[option.value] ?? '•'}</span>
            <span data-part="label">{option.label}</span>
          </button>
        );
      })}
    </div>
  );
});
